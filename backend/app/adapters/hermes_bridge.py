"""Read-Only Hermes Bridge Adapter for CachyOS Linux & Willow Headquarters (Milestone 2.4).

Engineering & Privacy Guardrails:
- Strictly READ-ONLY: never writes to Hermes files, never modifies Hermes behavior,
  never scrapes private chat transcripts, and spends ZERO LLM/Gemini API quota.
- Secret-safe: skips .env, *key*, *token*, *secret*, and *credential* files completely.
- Truthful state:
  * If Hermes Desktop is not running on CachyOS -> truthfully reports `offline`.
  * If Hermes Desktop is running with no recent activity -> `idle` (Daily Buddy ready).
  * If Hermes Desktop is actively updating local state/session files (or fresh status hint) ->
    `working` (triggers 3D typing + keyboard audio at the 3rd-Floor CEO PA desk!).
  * Reflects observed dynamic buddy-personas (Daily / Academic / Tech / Work Buddy) and
    skills (arxiv, competitor-news-monitor, grounded-citations, etc.) only when actually
    observed — never fabricates fake personas or fake researcher teams.

Usage (on CachyOS Linux):
    # 1. Inspect locally first (zero network traffic, zero file writes):
    python -m app.adapters.hermes_bridge --inspect

    # 2. Run live read-only bridge pointing at Willow HQ (localhost or Tailscale IP):
    python -m app.adapters.hermes_bridge --backend-url http://127.0.0.1:8000
"""

from __future__ import annotations

from abc import ABC, abstractmethod
import argparse
import asyncio
from dataclasses import dataclass, field
import json
import logging
import os
from pathlib import Path
import re
import signal
import socket
import time
from typing import Any

from dotenv import load_dotenv
import httpx

from app.adapters.base import WillowBackendClient
from app.config import BACKEND_ROOT
from app.models import AgentStatus, DepartmentId

logger = logging.getLogger(__name__)

# Filenames/patterns strictly ignored so API keys, config.yaml, tokens, or personal journal entries are NEVER read
_SENSITIVE_NAME_RE = re.compile(
    r"(^|/|\.)(env|config\.(ya?ml|json|toml)|secret|secrets|token|tokens|key|keys|credential|credentials|auth|oauth|password|passwd|private|journal|diary|mood)",
    re.IGNORECASE,
)

# Bridge/willow processes excluded from /proc matching so the bridge never detects itself!
_SELF_EXCLUDE_MARKERS = (
    "hermes_bridge",
    "willow-hq",
    "willow_hq",
    "willow-hermes-bridge",
)

DEFAULT_BUDDY_PERSONAS: tuple[str, ...] = (
    "Daily Buddy",
    "Academic Buddy",
    "Tech Buddy",
    "Work Buddy",
)

DEFAULT_HERMES_SKILLS: tuple[str, ...] = (
    "web_search",
    "web_extract",
    "memory",
    "buddy-personas",
    "arxiv",
    "competitor-news-monitor",
    "grounded-citations",
    "willow-gateway",
    "discord",
    "tailscale",
    "web-search",
)

DEFAULT_PROCESS_PATTERNS: tuple[str, ...] = (
    "hermes-desktop",
    "hermes_desktop",
    "hermes-agent",
    "hermes_agent",
    "hermes",
)

DEFAULT_HERMES_CANDIDATE_DIRS: tuple[str, ...] = (
    ".hermes",
    ".config/hermes-desktop",
    ".config/hermes-agent",
    ".config/hermes",
    ".local/share/hermes-desktop",
    ".local/share/hermes-agent",
    ".local/share/hermes",
)

DEFAULT_GATEWAY_HOST = "127.0.0.1"
DEFAULT_GATEWAY_PORT = 8642


@dataclass(slots=True)
class HermesAgentObservation:
    """Truthful point-in-time snapshot of a real Hermes instance."""

    external_id: str
    display_name: str
    role: str = "CEO Personal Assistant (Hermes)"
    department_id: DepartmentId = "executive"
    workstation_id: str | None = None
    status: AgentStatus = "idle"
    observable_activity: str | None = None
    model_provider: str | None = "openrouter"
    model_id: str | None = "nous"
    capabilities: list[str] = field(
        default_factory=lambda: [
            "personal-assistant",
            "daily-buddy",
            "tech-buddy",
            "academic-buddy",
            "work-buddy",
            "web_search",
            "web_extract",
            "memory",
            "no_mcp",
            "willow-gateway",
            "discord-personas",
        ]
    )
    is_online: bool = True
    metadata: dict[str, Any] = field(default_factory=dict)

    @property
    def willow_agent_id(self) -> str:
        safe = self.external_id.strip().lower().replace(" ", "-")
        return safe if safe.startswith("hermes-") else f"hermes-{safe}"


@dataclass(slots=True)
class CachyOSHermesConfig:
    """Read-only observation configuration for a single CachyOS Hermes Desktop instance."""

    external_id: str = "daily-buddy"
    display_name: str = "Daily Buddy (Hermes)"
    role: str = "CEO Personal Assistant (Hermes)"
    department_id: DepartmentId = "executive"
    workstation_id: str | None = "ws-ceo-pa-01"
    model_provider: str | None = "openrouter"
    model_id: str | None = "nous"

    # Local Hermes OpenAI-compatible runtime port (pure TCP liveness probe, 0 HTTP chat calls, 0 tokens!)
    gateway_host: str = DEFAULT_GATEWAY_HOST
    gateway_port: int | None = DEFAULT_GATEWAY_PORT
    gateway_probe_timeout_sec: float = 0.25
    chat_endpoint_path: str = "/v1/chat"
    # Strictly opt-in controlled task execution (OFF by default -> 100% read-only, 0 tokens!)
    # Even when enabled, Willow HQ only releases tasks explicitly APPROVED by the CEO.
    enable_task_execution: bool = False
    task_execution_timeout_sec: float = 120.0

    hermes_home: Path | None = None
    home_dir: Path = field(default_factory=Path.home)
    proc_root: Path = field(default_factory=lambda: Path("/proc"))
    status_hint_file: Path | None = None

    process_patterns: tuple[str, ...] = DEFAULT_PROCESS_PATTERNS
    known_personas: tuple[str, ...] = DEFAULT_BUDDY_PERSONAS
    known_skills: tuple[str, ...] = DEFAULT_HERMES_SKILLS

    active_window_sec: float = 15.0
    hint_ttl_sec: float = 120.0
    cpu_active_delta_jiffies: int = 8

    def resolved_hint_file(self) -> Path:
        if self.status_hint_file is not None:
            return self.status_hint_file
        if self.external_id == "daily-buddy":
            return self.home_dir / ".willow-hq" / "hermes-status.json"
        safe = self.external_id.strip().lower().replace(" ", "-")
        return self.home_dir / ".willow-hq" / f"hermes-status-{safe}.json"

    @property
    def willow_agent_id(self) -> str:
        safe = self.external_id.strip().lower().replace(" ", "-")
        return safe if safe.startswith("hermes-") else f"hermes-{safe}"

    @classmethod
    def from_profile_dict(cls, raw: dict[str, Any]) -> CachyOSHermesConfig:
        raw_port = raw.get("gatewayPort", DEFAULT_GATEWAY_PORT)
        port = int(raw_port) if raw_port is not None and int(raw_port) > 0 else None
        raw_patterns = raw.get("processPatterns")
        if isinstance(raw_patterns, list):
            patterns = tuple(str(p).strip() for p in raw_patterns if str(p).strip())
        elif isinstance(raw_patterns, str) and raw_patterns.strip():
            patterns = tuple(p.strip() for p in raw_patterns.split(",") if p.strip())
        else:
            patterns = DEFAULT_PROCESS_PATTERNS

        return cls(
            external_id=str(raw.get("externalId") or "daily-buddy").strip(),
            display_name=str(raw.get("displayName") or "Daily Buddy (Hermes)").strip(),
            role=str(raw.get("role") or "CEO Personal Assistant (Hermes)").strip(),
            department_id=raw.get("departmentId", "executive"),
            workstation_id=str(raw["workstationId"]).strip()
            if raw.get("workstationId")
            else None,
            model_provider=str(raw["modelProvider"]).strip()
            if raw.get("modelProvider")
            else "openrouter",
            model_id=str(raw["modelId"]).strip() if raw.get("modelId") else "nous",
            gateway_host=str(raw.get("gatewayHost") or DEFAULT_GATEWAY_HOST).strip(),
            gateway_port=port,
            chat_endpoint_path=str(raw.get("chatEndpointPath") or "/v1/chat").strip(),
            enable_task_execution=bool(raw.get("enableTaskExecution", False)),
            hermes_home=Path(str(raw["hermesHome"])).expanduser()
            if raw.get("hermesHome")
            else None,
            process_patterns=patterns or DEFAULT_PROCESS_PATTERNS,
            active_window_sec=float(raw.get("activeWindowSec", 15.0)),
        )


@dataclass(slots=True)
class ProcMatch:
    pid: int
    comm: str
    cmdline: str
    cpu_jiffies: int
    is_gui_helper: bool = False


_GUI_HELPER_MARKERS = (
    "chrome_crashpad",
    "--type=renderer",
    "--type=gpu-process",
    "--type=utility",
    "--type=zygote",
    "--type=crashpad-handler",
)


class HermesSource(ABC):
    """Read-only probe interface producing truthful HermesAgentObservation snapshots."""

    @abstractmethod
    async def read_agents(self) -> list[HermesAgentObservation]:
        """Inspect the real Hermes runtime without mutating it and return current agent states."""


def _is_sensitive_path(path: Path) -> bool:
    return bool(_SENSITIVE_NAME_RE.search(path.name))


def _scan_linux_proc(
    proc_root: Path,
    patterns: tuple[str, ...],
    *,
    exclude_pids: set[int] | None = None,
) -> list[ProcMatch]:
    """Read-only scan of Linux /proc for running Hermes Desktop / hermes-agent processes."""
    if not proc_root.is_dir():
        return []

    excluded = set(exclude_pids or set())
    lowered_patterns = tuple(p.strip().lower() for p in patterns if p.strip())
    matches: list[ProcMatch] = []

    try:
        entries = list(proc_root.iterdir())
    except OSError:
        return []

    for entry in entries:
        if not entry.name.isdigit():
            continue
        pid = int(entry.name)
        if pid in excluded:
            continue

        try:
            comm = (entry / "comm").read_text(encoding="utf-8", errors="ignore").strip()
            raw_cmd = (entry / "cmdline").read_bytes()
            cmdline = raw_cmd.replace(b"\x00", b" ").decode("utf-8", errors="ignore").strip()
        except OSError:
            continue

        haystack = f"{comm} {cmdline}".lower()
        if any(marker in haystack for marker in _SELF_EXCLUDE_MARKERS):
            continue

        if not any(pat in haystack for pat in lowered_patterns):
            continue

        is_gui_helper = any(marker in haystack for marker in _GUI_HELPER_MARKERS)

        cpu_jiffies = 0
        try:
            stat_text = (entry / "stat").read_text(encoding="utf-8", errors="ignore")
            rparen = stat_text.rfind(")")
            if rparen != -1:
                fields = stat_text[rparen + 2 :].split()
                # fields[11] = utime, fields[12] = stime in Linux /proc/[pid]/stat
                if len(fields) > 12:
                    cpu_jiffies = int(fields[11]) + int(fields[12])
        except (OSError, ValueError):
            cpu_jiffies = 0

        matches.append(
            ProcMatch(
                pid=pid,
                comm=comm or "hermes",
                cmdline=cmdline[:240],
                cpu_jiffies=cpu_jiffies,
                is_gui_helper=is_gui_helper,
            )
        )

    matches.sort(key=lambda m: m.pid)
    return matches


def _discover_hermes_dirs(config: CachyOSHermesConfig) -> list[Path]:
    """Discover existing read-only Hermes data directories on CachyOS Linux."""
    found: list[Path] = []
    seen: set[Path] = set()

    candidates: list[Path] = []
    if config.hermes_home is not None:
        candidates.append(config.hermes_home)
    else:
        for rel in DEFAULT_HERMES_CANDIDATE_DIRS:
            candidates.append(config.home_dir / rel)

    for candidate in candidates:
        try:
            if candidate.is_dir():
                resolved = candidate.resolve()
                if resolved not in seen:
                    seen.add(resolved)
                    found.append(resolved)
        except OSError:
            continue
    return found


def _inspect_recent_files(
    dirs: list[Path],
    *,
    max_depth: int = 3,
    max_files: int = 250,
) -> tuple[Path | None, float | None, int]:
    """Find the most recently modified non-secret runtime file across discovered Hermes dirs."""
    newest_path: Path | None = None
    newest_mtime: float | None = None
    scanned = 0

    for root in dirs:
        stack: list[tuple[Path, int]] = [(root, 0)]
        while stack and scanned < max_files:
            current, depth = stack.pop()
            try:
                children = list(current.iterdir())
            except OSError:
                continue

            for child in children:
                if scanned >= max_files:
                    break
                if _is_sensitive_path(child):
                    continue
                try:
                    if child.is_symlink():
                        continue
                    if child.is_dir():
                        if depth < max_depth and child.name not in {".git", "node_modules", "__pycache__", ".venv", "venv"}:
                            stack.append((child, depth + 1))
                        continue
                    if not child.is_file():
                        continue
                    scanned += 1
                    mtime = child.stat().st_mtime
                    if newest_mtime is None or mtime > newest_mtime:
                        newest_mtime = mtime
                        newest_path = child
                except OSError:
                    continue

    return newest_path, newest_mtime, scanned


def _detect_persona_and_skill_from_tail(
    path: Path,
    personas: tuple[str, ...],
    skills: tuple[str, ...],
    *,
    max_tail_bytes: int = 4096,
) -> tuple[str | None, str | None]:
    """Read only the last few KB of a non-secret text/log/JSONL file for known persona/skill labels.

    Never returns raw file text or user messages — only matched allowlisted label names.
    """
    if _is_sensitive_path(path):
        return None, None
    if path.suffix.lower() not in {".json", ".jsonl", ".log", ".txt", ".md", ".yaml", ".yml"}:
        return None, None

    try:
        size = path.stat().st_size
        with path.open("rb") as fh:
            if size > max_tail_bytes:
                fh.seek(size - max_tail_bytes)
            chunk = fh.read(max_tail_bytes).decode("utf-8", errors="ignore")
    except OSError:
        return None, None

    lowered = chunk.lower()
    detected_persona: str | None = None
    last_persona_pos = -1
    for persona in personas:
        pos = lowered.rfind(persona.lower())
        if pos > last_persona_pos:
            last_persona_pos = pos
            detected_persona = persona

    detected_skill: str | None = None
    last_skill_pos = -1
    for skill in skills:
        pos = lowered.rfind(skill.lower())
        if pos > last_skill_pos:
            last_skill_pos = pos
            detected_skill = skill

    return detected_persona, detected_skill


def _read_status_hint(
    hint_file: Path, *, now: float, ttl_sec: float
) -> dict[str, Any] | None:
    """Read optional zero-token status hint file (~/.willow-hq/hermes-status.json) if fresh."""
    try:
        if not hint_file.is_file():
            return None
        age = now - hint_file.stat().st_mtime
        if age > ttl_sec:
            return None
        raw = json.loads(hint_file.read_text(encoding="utf-8"))
        return raw if isinstance(raw, dict) else None
    except (OSError, json.JSONDecodeError):
        return None


def _probe_local_tcp(host: str, port: int | None, timeout_sec: float = 0.25) -> bool:
    """Pure read-only TCP liveness check (0 HTTP requests, 0 LLM calls, 0 tokens)."""
    if port is None or port <= 0:
        return False
    try:
        with socket.create_connection((host, port), timeout=timeout_sec):
            return True
    except OSError:
        return False


class CachyOSHermesSource(HermesSource):
    """Read-only CachyOS Linux probe for a single Hermes Agent instance (Daily Buddy).

    Combines 4 truthful, zero-LLM-quota signals without ever reading Willow Journal entries or secrets:
    1. Pure local TCP liveness probe on `127.0.0.1:8642` (zero HTTP /v1/chat requests, zero tokens)
    2. Linux `/proc` process presence + CPU activity delta (truthful online vs offline)
    3. Optional fresh `~/.willow-hq/hermes-status.json` hint (persona / skill / activity)
    4. Read-only `~/.hermes/` file mtime + allowlisted persona/skill label matching (skips config.yaml & secrets)
    """

    def __init__(self, config: CachyOSHermesConfig | None = None) -> None:
        self.config = config or CachyOSHermesConfig()
        self._last_cpu_totals: dict[int, int] = {}

    def _probe_gateway(self) -> bool:
        return _probe_local_tcp(
            self.config.gateway_host,
            self.config.gateway_port,
            timeout_sec=self.config.gateway_probe_timeout_sec,
        )

    def inspect_diagnostics(self, *, now: float | None = None) -> dict[str, Any]:
        """Return a secret-free diagnostic summary for `--inspect` CLI output."""
        ref_now = now if now is not None else time.time()
        exclude_pids = {os.getpid(), os.getppid()}
        gateway_reachable = self._probe_gateway()
        procs = _scan_linux_proc(
            self.config.proc_root,
            self.config.process_patterns,
            exclude_pids=exclude_pids,
        )
        dirs = _discover_hermes_dirs(self.config)
        newest_path, newest_mtime, scanned = _inspect_recent_files(dirs)
        hint_path = self.config.resolved_hint_file()
        hint = _read_status_hint(hint_path, now=ref_now, ttl_sec=self.config.hint_ttl_sec)
        observation = self._build_observation(
            gateway_reachable=gateway_reachable,
            procs=procs,
            dirs=dirs,
            newest_path=newest_path,
            newest_mtime=newest_mtime,
            hint=hint,
            now=ref_now,
        )
        gateway_endpoint = (
            f"{self.config.gateway_host}:{self.config.gateway_port}"
            if self.config.gateway_port and self.config.gateway_port > 0
            else None
        )
        return {
            "os": "linux-cachyos",
            "gatewayEndpoint": gateway_endpoint,
            "gatewayReachable": gateway_reachable,
            "matchedProcesses": [{"pid": p.pid, "comm": p.comm} for p in procs],
            "discoveredHermesDirs": [str(d) for d in dirs],
            "scannedNonSecretFiles": scanned,
            "newestFile": newest_path.name if newest_path else None,
            "newestFileAgeSec": round(max(0.0, ref_now - newest_mtime), 1)
            if newest_mtime is not None
            else None,
            "statusHintFile": str(hint_path),
            "statusHintActive": hint is not None,
            "observation": {
                "id": observation.willow_agent_id,
                "displayName": observation.display_name,
                "role": observation.role,
                "departmentId": observation.department_id,
                "workstationId": observation.workstation_id,
                "isOnline": observation.is_online,
                "status": observation.status,
                "observableActivity": observation.observable_activity,
                "modelProvider": observation.model_provider,
                "modelId": observation.model_id,
                "metadata": observation.metadata,
            },
        }

    async def read_agents(self) -> list[HermesAgentObservation]:
        ref_now = time.time()
        exclude_pids = {os.getpid(), os.getppid()}
        gateway_reachable = await asyncio.to_thread(self._probe_gateway)
        procs = _scan_linux_proc(
            self.config.proc_root,
            self.config.process_patterns,
            exclude_pids=exclude_pids,
        )
        dirs = _discover_hermes_dirs(self.config)
        newest_path, newest_mtime, _ = _inspect_recent_files(dirs)
        hint = _read_status_hint(
            self.config.resolved_hint_file(),
            now=ref_now,
            ttl_sec=self.config.hint_ttl_sec,
        )
        return [
            self._build_observation(
                gateway_reachable=gateway_reachable,
                procs=procs,
                dirs=dirs,
                newest_path=newest_path,
                newest_mtime=newest_mtime,
                hint=hint,
                now=ref_now,
            )
        ]

    def _build_observation(
        self,
        *,
        gateway_reachable: bool,
        procs: list[ProcMatch],
        dirs: list[Path],
        newest_path: Path | None,
        newest_mtime: float | None,
        hint: dict[str, Any] | None,
        now: float,
    ) -> HermesAgentObservation:
        # Secondary Hermes profiles (e.g. Tech Buddy on :8643) isolate liveness strictly to their own port
        if self.config.gateway_port is not None and self.config.external_id != "daily-buddy":
            is_running = gateway_reachable
        else:
            is_running = gateway_reachable or len(procs) > 0

        cpu_delta = 0
        next_totals: dict[int, int] = {}
        for p in procs:
            if p.is_gui_helper:
                continue
            next_totals[p.pid] = p.cpu_jiffies
            prev = self._last_cpu_totals.get(p.pid)
            if prev is not None and p.cpu_jiffies > prev:
                cpu_delta += p.cpu_jiffies - prev
        self._last_cpu_totals = next_totals

        file_age = (now - newest_mtime) if newest_mtime is not None else None
        recent_file_activity = (
            file_age is not None and file_age <= self.config.active_window_sec
        )
        cpu_active = cpu_delta >= self.config.cpu_active_delta_jiffies

        persona: str | None = None
        skill: str | None = None
        hint_status: AgentStatus | None = None
        hint_activity: str | None = None

        if hint is not None:
            raw_persona = hint.get("persona")
            if isinstance(raw_persona, str) and raw_persona.strip():
                persona = raw_persona.strip()[:60]
            raw_skill = hint.get("skill")
            if isinstance(raw_skill, str) and raw_skill.strip():
                skill = raw_skill.strip()[:60]
            raw_activity = hint.get("activity")
            if isinstance(raw_activity, str) and raw_activity.strip():
                hint_activity = raw_activity.strip()[:140]
            raw_status = hint.get("status")
            if raw_status in {"idle", "working", "waiting", "blocked", "paused", "error", "offline"}:
                hint_status = raw_status

        if newest_path is not None and (persona is None or skill is None):
            f_persona, f_skill = _detect_persona_and_skill_from_tail(
                newest_path,
                self.config.known_personas,
                self.config.known_skills,
            )
            persona = persona or f_persona
            skill = skill or f_skill

        default_persona = (
            "Daily Buddy"
            if self.config.external_id == "daily-buddy"
            else self.config.display_name.replace(" (Hermes)", "")
        )
        active_persona = persona or default_persona

        if not is_running and hint is None:
            status: AgentStatus = "offline"
            activity = "Hermes Agent not running"
            is_online = False
        elif hint_status == "offline":
            status = "offline"
            activity = hint_activity or "Hermes offline"
            is_online = False
        else:
            is_online = True
            if hint_status is not None:
                status = hint_status
            elif recent_file_activity or cpu_active:
                status = "working"
            else:
                status = "idle"

            if hint_activity:
                activity = hint_activity
            elif status == "working":
                activity = (
                    f"{active_persona} · {skill}"
                    if skill
                    else f"{active_persona} · Active"
                )
            else:
                activity = f"{active_persona} · Ready"

        if hint is not None:
            signal_source = "status_hint"
        elif gateway_reachable and dirs:
            signal_source = "gateway+files"
        elif gateway_reachable:
            signal_source = "gateway_port"
        elif dirs:
            signal_source = "proc+files"
        else:
            signal_source = "proc_only"

        bridge_mode = (
            "controlled_execution" if self.config.enable_task_execution else "read_only"
        )
        metadata: dict[str, Any] = {
            "hostOs": "cachyos-linux",
            "bridgeMode": bridge_mode,
            "taskExecutionEnabled": self.config.enable_task_execution,
            "singleInstance": self.config.external_id == "daily-buddy",
            "journalPrivacy": "status_only_never_reads_journal",
            "toolsets": ["web", "memory", "no_mcp"],
            "gatewayReachable": gateway_reachable,
            "gatewayPort": self.config.gateway_port,
            "activePersona": active_persona,
            "detectedSkill": skill,
            "processCount": len(procs),
            "hermesDirsDetected": len(dirs),
            "signalSource": signal_source,
        }

        return HermesAgentObservation(
            external_id=self.config.external_id,
            display_name=self.config.display_name,
            role=self.config.role,
            department_id=self.config.department_id,
            workstation_id=self.config.workstation_id,
            status=status,
            observable_activity=activity,
            model_provider=self.config.model_provider,
            model_id=self.config.model_id,
            is_online=is_online,
            metadata=metadata,
        )


class MultiProfileHermesSource(HermesSource):
    """Combines multiple independent CachyOSHermesSource probes (e.g., Daily Buddy + future Tech Buddy)."""

    def __init__(self, sources: list[CachyOSHermesSource]) -> None:
        self.sources = sources

    def inspect_diagnostics(self, *, now: float | None = None) -> dict[str, Any]:
        return {
            "os": "linux-cachyos",
            "multiProfile": True,
            "profileCount": len(self.sources),
            "profiles": [src.inspect_diagnostics(now=now) for src in self.sources],
        }

    async def read_agents(self) -> list[HermesAgentObservation]:
        all_obs: list[HermesAgentObservation] = []
        for src in self.sources:
            all_obs.extend(await src.read_agents())
        return all_obs


def load_hermes_profiles(path: Path) -> list[CachyOSHermesConfig]:
    """Load enabled Hermes profile configurations from a JSON manifest (hermes_profiles.json)."""
    raw = json.loads(path.read_text(encoding="utf-8"))
    profiles_raw = raw.get("profiles") if isinstance(raw, dict) else raw
    if not isinstance(profiles_raw, list):
        raise ValueError("Hermes profiles config must contain a JSON array under 'profiles'.")

    configs: list[CachyOSHermesConfig] = []
    seen_ids: set[str] = set()
    for item in profiles_raw:
        if not isinstance(item, dict):
            continue
        if not item.get("enabled", True):
            continue
        cfg = CachyOSHermesConfig.from_profile_dict(item)
        if cfg.willow_agent_id in seen_ids:
            raise ValueError(f"Duplicate Hermes profile id '{cfg.willow_agent_id}' in {path}.")
        seen_ids.add(cfg.willow_agent_id)
        configs.append(cfg)
    return configs


def _extract_hermes_reply(payload: Any) -> str:
    """Extract assistant reply text from Hermes local OpenAI-compatible or custom JSON responses."""
    if isinstance(payload, dict):
        choices = payload.get("choices")
        if isinstance(choices, list) and choices:
            first = choices[0]
            if isinstance(first, dict):
                msg = first.get("message")
                if isinstance(msg, dict) and isinstance(msg.get("content"), str):
                    return msg["content"].strip()
                if isinstance(first.get("text"), str):
                    return first["text"].strip()
        for key in ("response", "reply", "content", "text", "output", "message"):
            val = payload.get(key)
            if isinstance(val, str) and val.strip():
                return val.strip()
    return ""


class ReadOnlyHermesBridge:
    """Syncs real Hermes observations into Willow HQ (strictly read-only by default).

    Optional opt-in controlled execution:
    - Only active for profiles explicitly configured with `enable_task_execution=True`.
    - Only claims tasks directly assigned to that Hermes agent AND explicitly approved by the CEO
      (`approvalState == "approved"`, enforced by both the backend and this bridge).
    """

    def __init__(
        self,
        source: HermesSource,
        client: WillowBackendClient,
        *,
        poll_interval_sec: float = 5.0,
        execution_configs: list[CachyOSHermesConfig] | None = None,
        hermes_transport: httpx.AsyncBaseTransport | None = None,
    ) -> None:
        self.source = source
        self.client = client
        self.poll_interval_sec = poll_interval_sec
        self._registered_ids: set[str] = set()
        self._online_ids: set[str] = set()
        self._active_exec_tasks: dict[str, asyncio.Task[bool]] = {}
        self._stop_event = asyncio.Event()
        self._hermes_transport = hermes_transport
        self._execution_targets: dict[str, CachyOSHermesConfig] = {
            cfg.willow_agent_id: cfg
            for cfg in (execution_configs or [])
            if cfg.enable_task_execution and cfg.gateway_port is not None
        }

    def request_stop(self) -> None:
        self._stop_event.set()

    def _is_executing_task(self, agent_id: str) -> bool:
        task = self._active_exec_tasks.get(agent_id)
        if task is None:
            return False
        if task.done():
            self._active_exec_tasks.pop(agent_id, None)
            return False
        return True

    async def await_executions(self) -> None:
        """Wait for any in-flight controlled Hermes task executions to finish."""
        pending = [t for t in self._active_exec_tasks.values() if not t.done()]
        if pending:
            await asyncio.gather(*pending, return_exceptions=True)
        self._active_exec_tasks.clear()

    async def _register_observation(self, obs: HermesAgentObservation) -> None:
        agent_id = obs.willow_agent_id
        effective_status: AgentStatus = obs.status if obs.is_online else "offline"
        exec_enabled = agent_id in self._execution_targets
        bridge_mode = "controlled_execution" if exec_enabled else "read_only"
        description = (
            "Hermes Agent on CachyOS Linux with opt-in CEO-approved task execution."
            if exec_enabled
            else (
                "Hermes Agent on CachyOS Linux synced strictly read-only "
                "(zero extra LLM tokens). Dynamically assumes Daily, Academic, Tech, "
                "and Work Buddy personas."
            )
        )
        payload: dict[str, Any] = {
            "id": agent_id,
            "displayName": obs.display_name,
            "role": obs.role,
            "description": description,
            "departmentId": obs.department_id,
            "autoAssignWorkstation": obs.workstation_id is None,
            "runtimeType": "hermes",
            "modelProvider": obs.model_provider,
            "modelId": obs.model_id,
            "capabilities": obs.capabilities,
            "status": effective_status,
            "observableActivity": obs.observable_activity,
            "isSimulated": False,
            "metadata": {
                "bridgeMode": bridge_mode,
                "taskExecutionEnabled": exec_enabled,
                **obs.metadata,
            },
        }
        if obs.workstation_id is not None:
            payload["workstationId"] = obs.workstation_id

        await self.client.register_agent(payload)
        self._registered_ids.add(agent_id)
        if obs.is_online:
            self._online_ids.add(agent_id)
        else:
            self._online_ids.discard(agent_id)

    async def _poll_and_execute_approved_task(
        self, agent_id: str, cfg: CachyOSHermesConfig
    ) -> bool:
        """Opt-in only: claim & execute a single CEO-approved task assigned to this Hermes agent."""
        if not cfg.enable_task_execution or cfg.gateway_port is None:
            return False

        task = await self.client.claim_next_task(
            agent_id,
            department_id=cfg.department_id,
            observable_activity=f"{cfg.display_name} · Claimed approved task",
        )
        if task is None:
            return False

        # Double guardrail: refuse unless explicitly approved by CEO!
        if task.approval_state != "approved":
            await self.client.update_task(
                task.id,
                status="failed",
                errorMessage="Refused unapproved Hermes task execution.",
            )
            return False

        path = cfg.chat_endpoint_path if cfg.chat_endpoint_path.startswith("/") else f"/{cfg.chat_endpoint_path}"
        base = f"http://{cfg.gateway_host}:{cfg.gateway_port}"
        candidate_endpoints = [f"{base}{path}"]
        if path == "/v1/chat":
            candidate_endpoints.append(f"{base}/v1/chat/completions")
        elif path == "/v1/chat/completions":
            candidate_endpoints.append(f"{base}/v1/chat")

        prompt = f"Task from Willow Headquarters CEO:\nTitle: {task.title}\n"
        if task.description:
            prompt += f"\nInstructions:\n{task.description}\n"
        prompt += "\nProvide a concise summary first, followed by clear actionable details."

        try:
            await self.client.update_task(
                task.id,
                progressPercent=30,
                observableActivity=f"Hermes working on: {task.title}",
            )
            used_endpoint = candidate_endpoints[0]
            resp: httpx.Response | None = None
            async with httpx.AsyncClient(
                timeout=cfg.task_execution_timeout_sec,
                transport=self._hermes_transport,
            ) as http_client:
                for idx, endpoint in enumerate(candidate_endpoints):
                    used_endpoint = endpoint
                    resp = await http_client.post(
                        endpoint,
                        json={
                            "model": cfg.model_id or "nous",
                            "message": prompt,
                            "messages": [{"role": "user", "content": prompt}],
                        },
                    )
                    if resp.status_code in {404, 405} and idx + 1 < len(candidate_endpoints):
                        continue
                    break

            assert resp is not None
            if resp.status_code >= 400:
                raise RuntimeError(
                    f"Hermes local endpoint ({used_endpoint}) returned HTTP {resp.status_code}"
                )

            try:
                body_data = resp.json()
                text = _extract_hermes_reply(body_data) or resp.text.strip() or "Completed by Hermes."
            except ValueError:
                text = resp.text.strip() or "Completed by Hermes."

            first_line = next(
                (ln.strip("#* -") for ln in text.splitlines() if ln.strip()),
                f"Completed: {task.title}",
            )
            try:
                await self.client.update_task(
                    task.id,
                    status="completed",
                    progressPercent=100,
                    outputSummary=first_line[:240],
                    outputDetail=text,
                    metadata={"executedBy": agent_id, "endpoint": used_endpoint},
                )
            except httpx.HTTPStatusError as exc:
                if exc.response.status_code != 409:
                    raise
            return True
        except asyncio.CancelledError:
            raise
        except Exception as exc:
            try:
                await self.client.update_task(
                    task.id,
                    status="failed",
                    errorMessage=f"Hermes execution failed: {exc}"[:500],
                )
            except Exception:
                logger.debug("Could not mark Hermes task '%s' failed", task.id, exc_info=True)
            return True

    async def sync_once(self, *, wait_for_executions: bool = True) -> int:
        """Read current Hermes states once and mirror them truthfully to Willow HQ."""
        observations = await self.source.read_agents()
        seen_ids: set[str] = set()

        for obs in observations:
            agent_id = obs.willow_agent_id
            seen_ids.add(agent_id)
            effective_status: AgentStatus = obs.status if obs.is_online else "offline"
            currently_executing = self._is_executing_task(agent_id)

            if agent_id not in self._registered_ids:
                await self._register_observation(obs)
            elif not obs.is_online:
                if agent_id in self._online_ids:
                    try:
                        await self.client.disconnect_agent(
                            agent_id,
                            reason=obs.observable_activity or "Hermes Agent not running",
                        )
                    except httpx.HTTPStatusError as exc:
                        if exc.response.status_code == 404:
                            self._registered_ids.discard(agent_id)
                        else:
                            raise
                    self._online_ids.discard(agent_id)
            else:
                try:
                    # Preserve 'working' status while an approved task is actively running!
                    await self.client.heartbeat(
                        agent_id,
                        status=None if currently_executing else effective_status,
                        observable_activity=None if currently_executing else obs.observable_activity,
                        metadata=obs.metadata,
                    )
                    self._online_ids.add(agent_id)
                except httpx.HTTPStatusError as exc:
                    if exc.response.status_code == 404:
                        # Backend restarted with a fresh DB — re-register seamlessly
                        self._registered_ids.discard(agent_id)
                        await self._register_observation(obs)
                    else:
                        raise

            # Strictly opt-in: kick off one CEO-approved task without blocking sibling profiles
            exec_cfg = self._execution_targets.get(agent_id)
            if exec_cfg is not None and obs.is_online and not currently_executing:
                if wait_for_executions:
                    await self._poll_and_execute_approved_task(agent_id, exec_cfg)
                else:
                    self._active_exec_tasks[agent_id] = asyncio.create_task(
                        self._poll_and_execute_approved_task(agent_id, exec_cfg),
                        name=f"willow-hermes-exec-{agent_id}",
                    )

        # Any previously online Hermes agent missing from current probe is marked offline once
        disappeared = self._online_ids - seen_ids
        for missing_id in disappeared:
            try:
                await self.client.disconnect_agent(
                    missing_id, reason="Not reported by Hermes source"
                )
            except httpx.HTTPStatusError as exc:
                if exc.response.status_code == 404:
                    self._registered_ids.discard(missing_id)
                else:
                    raise
            self._online_ids.discard(missing_id)

        return len(observations)

    async def run_forever(self, *, install_signal_handlers: bool = True) -> None:
        self._stop_event.clear()
        if install_signal_handlers:
            loop = asyncio.get_running_loop()
            for sig in (signal.SIGINT, signal.SIGTERM):
                try:
                    loop.add_signal_handler(sig, self.request_stop)
                except NotImplementedError:
                    pass

        try:
            while not self._stop_event.is_set():
                try:
                    await self.sync_once(wait_for_executions=False)
                except Exception:
                    logger.exception("Hermes bridge sync iteration failed")

                try:
                    await asyncio.wait_for(
                        self._stop_event.wait(), timeout=self.poll_interval_sec
                    )
                except asyncio.TimeoutError:
                    continue
        finally:
            for exec_task in list(self._active_exec_tasks.values()):
                if not exec_task.done():
                    exec_task.cancel()
            await self.await_executions()
            for online_id in list(self._online_ids):
                try:
                    await self.client.disconnect_agent(
                        online_id, reason="Hermes bridge stopped"
                    )
                except Exception:
                    logger.debug("Bridge shutdown disconnect skipped", exc_info=True)
            self._online_ids.clear()


def _build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        description=(
            "Read-only CachyOS Linux bridge mirroring your Hermes Agent instance(s) "
            "(Daily Buddy, plus optional multi-profile Tech Buddy) into Willow Headquarters."
        )
    )
    parser.add_argument(
        "--inspect",
        action="store_true",
        help="Run a local read-only inspection on CachyOS and print the detected status (no network calls)",
    )
    parser.add_argument(
        "--once",
        action="store_true",
        help="Sync observed Hermes status once to Willow HQ and exit",
    )
    parser.add_argument(
        "--profiles-config",
        default=os.getenv("HERMES_PROFILES_CONFIG") or None,
        help="Optional JSON manifest for multi-profile Hermes setups (see backend/hermes_profiles.example.json)",
    )
    parser.add_argument(
        "--backend-url",
        default=os.getenv("WILLOW_BACKEND_URL", "http://127.0.0.1:8000"),
        help="Willow HQ backend URL (localhost or Tailscale IP, e.g. http://100.x.y.z:8000)",
    )
    parser.add_argument(
        "--name",
        default=os.getenv("HERMES_DISPLAY_NAME", "Daily Buddy (Hermes)"),
        help="Display name inside Willow HQ (single-profile mode)",
    )
    parser.add_argument(
        "--department",
        default=os.getenv("HERMES_DEPARTMENT", "executive"),
        help="Target Willow HQ department (default: executive for 3rd-Floor CEO Master Office)",
    )
    parser.add_argument(
        "--workstation",
        default=os.getenv("HERMES_WORKSTATION", "ws-ceo-pa-01"),
        help="Target workstation ID (default: ws-ceo-pa-01, CEO Personal Assistant desk)",
    )
    parser.add_argument(
        "--model-provider",
        default=os.getenv("HERMES_MODEL_PROVIDER", "openrouter"),
        help="Displayed model provider label in Willow HQ (default: openrouter)",
    )
    parser.add_argument(
        "--model-id",
        default=os.getenv("HERMES_MODEL_ID", "nous"),
        help="Displayed model name in Willow HQ (default: nous)",
    )
    parser.add_argument(
        "--gateway-host",
        default=os.getenv("HERMES_GATEWAY_HOST", DEFAULT_GATEWAY_HOST),
        help="Local Hermes API host for read-only TCP liveness check (default: 127.0.0.1)",
    )
    parser.add_argument(
        "--gateway-port",
        type=int,
        default=int(os.getenv("HERMES_GATEWAY_PORT", str(DEFAULT_GATEWAY_PORT))),
        help="Local Hermes API port for read-only TCP liveness check (default: 8642; 0 disables)",
    )
    parser.add_argument(
        "--hermes-home",
        default=os.getenv("HERMES_HOME") or None,
        help="Optional explicit Hermes state directory (auto-discovers ~/.hermes by default)",
    )
    parser.add_argument(
        "--process-patterns",
        default=os.getenv("HERMES_PROCESS_PATTERNS", ",".join(DEFAULT_PROCESS_PATTERNS)),
        help="Comma-separated Linux process patterns identifying Hermes Desktop / hermes-agent",
    )
    parser.add_argument(
        "--enable-task-execution",
        action="store_true",
        help="Opt-in: allow executing ONLY explicitly CEO-approved Willow tasks via local Hermes /v1/chat (OFF by default)",
    )
    parser.add_argument(
        "--poll-sec",
        type=float,
        default=float(os.getenv("HERMES_POLL_SEC", "5.0")),
        help="Read-only local poll interval in seconds",
    )
    parser.add_argument(
        "--active-window-sec",
        type=float,
        default=float(os.getenv("HERMES_ACTIVE_WINDOW_SEC", "15.0")),
        help="Seconds since last local file activity to consider Hermes actively 'working'",
    )
    return parser


async def _main() -> None:
    load_dotenv(BACKEND_ROOT / ".env")
    load_dotenv()
    logging.basicConfig(
        level=logging.INFO,
        format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
    )

    args = _build_parser().parse_args()

    if args.profiles_config:
        configs = load_hermes_profiles(Path(args.profiles_config).expanduser())
        if not configs:
            raise SystemExit(f"No enabled Hermes profiles found in {args.profiles_config}.")
        if args.enable_task_execution:
            for cfg in configs:
                cfg.enable_task_execution = True
        source: HermesSource = MultiProfileHermesSource(
            [CachyOSHermesSource(cfg) for cfg in configs]
        )
        if args.inspect:
            assert isinstance(source, MultiProfileHermesSource)
            print(json.dumps(source.inspect_diagnostics(), indent=2))
            return
    else:
        patterns = tuple(p.strip() for p in args.process_patterns.split(",") if p.strip())
        department: DepartmentId = args.department
        workstation = args.workstation.strip() if args.workstation else None
        gateway_port = args.gateway_port if args.gateway_port and args.gateway_port > 0 else None

        single_cfg = CachyOSHermesConfig(
            display_name=args.name,
            department_id=department,
            workstation_id=workstation or None,
            model_provider=args.model_provider.strip() or None,
            model_id=args.model_id.strip() or None,
            gateway_host=args.gateway_host.strip() or DEFAULT_GATEWAY_HOST,
            gateway_port=gateway_port,
            enable_task_execution=bool(args.enable_task_execution),
            hermes_home=Path(args.hermes_home).expanduser() if args.hermes_home else None,
            process_patterns=patterns or DEFAULT_PROCESS_PATTERNS,
            active_window_sec=args.active_window_sec,
        )
        configs = [single_cfg]
        single_source = CachyOSHermesSource(single_cfg)
        source = single_source
        if args.inspect:
            print(json.dumps(single_source.inspect_diagnostics(), indent=2))
            return

    async with WillowBackendClient(
        base_url=args.backend_url,
        api_key=os.getenv("WILLOW_API_KEY") or None,
    ) as client:
        bridge = ReadOnlyHermesBridge(
            source,
            client,
            poll_interval_sec=args.poll_sec,
            execution_configs=configs,
        )
        if args.once:
            await bridge.sync_once()
            logger.info("Synced Hermes observation(s) once to %s", args.backend_url)
            return
        exec_count = sum(1 for c in configs if c.enable_task_execution)
        logger.info(
            "Starting CachyOS Hermes Bridge -> %s (profiles=%d, controlled_exec=%d, poll=%ss)",
            args.backend_url,
            len(configs),
            exec_count,
            args.poll_sec,
        )
        await bridge.run_forever()


if __name__ == "__main__":
    asyncio.run(_main())
