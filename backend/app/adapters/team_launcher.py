"""Multi-Agent Floor 2 Team Launcher for Willow Headquarters (Milestone 2.5).

Runs multiple specialized Floor 2 AI employees (Research, Development, Content, Marketing,
Admin, Operations) concurrently in one lightweight asyncio supervisor using either:
- Official API providers via `LLMAgentWorker` (Gemini, OpenAI/ChatGPT, Anthropic/Claude, OpenRouter)
- Zero-token local verification bots via `DemoTestWorker` (`provider: "demo"`)

Security boundary:
- Team config files (`team.json`) NEVER contain API keys!
- Provider API keys stay strictly in `backend/.env` or backend environment variables.

Usage:
    # 1. Zero-token starter demo team (3 Floor 2 specialists, no API keys needed):
    python -m app.adapters.team_launcher --demo-team

    # 2. Validate your real team config & required .env keys (0 LLM tokens spent):
    python -m app.adapters.team_launcher --config team.json --validate

    # 3. Launch your real Floor 2 AI team:
    python -m app.adapters.team_launcher --config team.json
"""

from __future__ import annotations

import argparse
import asyncio
from dataclasses import dataclass, field
import json
import logging
import os
from pathlib import Path
import signal
import sys
from typing import Any

from dotenv import load_dotenv
import httpx

from app.adapters.base import AdapterConfig, BaseAgentAdapter, WillowBackendClient
from app.adapters.llm_worker import (
    PROVIDER_REGISTRY,
    LLMAgentWorker,
    create_provider,
)
from app.adapters.simulated_worker import DemoTestWorker
from app.config import BACKEND_ROOT
from app.models import DepartmentId

logger = logging.getLogger(__name__)


@dataclass(slots=True)
class TeamMemberSpec:
    """Declarative specification for one Floor 2 AI employee (zero secrets!)."""

    id: str
    display_name: str
    role: str
    department_id: DepartmentId
    provider: str = "demo"
    model: str | None = None
    workstation_id: str | None = None
    capabilities: list[str] = field(default_factory=list)
    system_prompt: str | None = None
    enabled: bool = True
    heartbeat_interval_sec: float = 12.0
    poll_interval_sec: float = 2.5
    demo_duration_sec: float = 4.0

    @classmethod
    def from_dict(cls, raw: dict[str, Any]) -> TeamMemberSpec:
        return cls(
            id=str(raw["id"]).strip(),
            display_name=str(raw["displayName"]).strip(),
            role=str(raw.get("role") or "AI Department Specialist").strip(),
            department_id=raw["departmentId"],
            provider=str(raw.get("provider") or "demo").strip().lower(),
            model=str(raw["model"]).strip() if raw.get("model") else None,
            workstation_id=str(raw["workstationId"]).strip()
            if raw.get("workstationId")
            else None,
            capabilities=[str(c).strip() for c in raw.get("capabilities", []) if str(c).strip()],
            system_prompt=str(raw["systemPrompt"]).strip()
            if raw.get("systemPrompt")
            else None,
            enabled=bool(raw.get("enabled", True)),
            heartbeat_interval_sec=float(raw.get("heartbeatIntervalSec", 12.0)),
            poll_interval_sec=float(raw.get("pollIntervalSec", 2.5)),
            demo_duration_sec=float(raw.get("demoDurationSec", 4.0)),
        )


def default_demo_team() -> list[TeamMemberSpec]:
    """Zero-token Floor 2 multi-agent starter team for instant live verification."""
    return [
        TeamMemberSpec(
            id="demo-research-nova",
            display_name="Nova Demo Researcher",
            role="Research & Intelligence Analyst",
            department_id="research",
            provider="demo",
            capabilities=["research", "analysis", "citations"],
            demo_duration_sec=3.5,
        ),
        TeamMemberSpec(
            id="demo-dev-clara",
            display_name="Clara Demo Engineer",
            role="Full-Stack Software Engineer",
            department_id="development",
            provider="demo",
            capabilities=["python", "typescript", "debugging"],
            demo_duration_sec=4.0,
        ),
        TeamMemberSpec(
            id="demo-content-luna",
            display_name="Luna Demo Creator",
            role="Content & Brand Strategist",
            department_id="content",
            provider="demo",
            capabilities=["writing", "content", "social"],
            demo_duration_sec=3.0,
        ),
    ]


def load_team_manifest(path: Path) -> list[TeamMemberSpec]:
    """Load Floor 2 team member specs from a JSON file (team.json)."""
    raw = json.loads(path.read_text(encoding="utf-8"))
    members_raw = raw.get("members") if isinstance(raw, dict) else raw
    if not isinstance(members_raw, list):
        raise ValueError("Team config must contain a JSON array under 'members'.")

    specs: list[TeamMemberSpec] = []
    seen_ids: set[str] = set()
    for item in members_raw:
        if not isinstance(item, dict):
            continue
        spec = TeamMemberSpec.from_dict(item)
        if spec.id in seen_ids:
            raise ValueError(f"Duplicate team member id '{spec.id}' in {path}.")
        seen_ids.add(spec.id)
        specs.append(spec)
    return specs


def validate_team_specs(specs: list[TeamMemberSpec]) -> dict[str, Any]:
    """Validate member specs and check required provider env vars without spending any tokens."""
    enabled_specs = [s for s in specs if s.enabled]
    results: list[dict[str, Any]] = []
    all_ok = True

    for spec in enabled_specs:
        if spec.provider == "demo":
            results.append(
                {
                    "id": spec.id,
                    "displayName": spec.display_name,
                    "departmentId": spec.department_id,
                    "provider": "demo",
                    "ready": True,
                    "requiredEnvVar": None,
                }
            )
            continue

        provider_cls = PROVIDER_REGISTRY.get(spec.provider)
        if provider_cls is None:
            all_ok = False
            results.append(
                {
                    "id": spec.id,
                    "displayName": spec.display_name,
                    "departmentId": spec.department_id,
                    "provider": spec.provider,
                    "ready": False,
                    "error": f"Unknown provider '{spec.provider}'. Supported: demo, gemini, openai, anthropic, openrouter.",
                }
            )
            continue

        env_var = provider_cls.env_var
        has_key = bool(os.getenv(env_var, "").strip())
        if not has_key:
            all_ok = False
        results.append(
            {
                "id": spec.id,
                "displayName": spec.display_name,
                "departmentId": spec.department_id,
                "provider": provider_cls.provider_name,
                "model": spec.model or provider_cls.default_model,
                "requiredEnvVar": env_var,
                "ready": has_key,
                "error": None if has_key else f"Missing {env_var} in backend/.env",
            }
        )

    return {
        "totalConfigured": len(specs),
        "enabledCount": len(enabled_specs),
        "allReady": all_ok and len(enabled_specs) > 0,
        "members": results,
    }


def build_worker_for_spec(
    spec: TeamMemberSpec,
    client: WillowBackendClient,
    *,
    llm_transport: httpx.AsyncBaseTransport | None = None,
) -> BaseAgentAdapter:
    """Instantiate either a DemoTestWorker or LLMAgentWorker for one team member."""
    if spec.provider == "demo":
        return DemoTestWorker(
            AdapterConfig(
                agent_id=spec.id,
                display_name=spec.display_name,
                role=spec.role,
                department_id=spec.department_id,
                workstation_id=spec.workstation_id,
                runtime_type="python-worker",
                model_provider="local-demo",
                model_id="demo-v1",
                capabilities=spec.capabilities or [spec.department_id],
                heartbeat_interval_sec=spec.heartbeat_interval_sec,
                poll_interval_sec=spec.poll_interval_sec,
                metadata={"launcher": "team_launcher", "mode": "demo"},
            ),
            client=client,
            step_delay_sec=max(0.02, spec.demo_duration_sec / 3.5),
        )

    provider = create_provider(
        spec.provider,
        model=spec.model,
        transport=llm_transport,
    )
    return LLMAgentWorker(
        AdapterConfig(
            agent_id=spec.id,
            display_name=spec.display_name,
            role=spec.role,
            department_id=spec.department_id,
            workstation_id=spec.workstation_id,
            runtime_type="python-worker",
            model_provider=provider.provider_name,
            model_id=provider.model,
            capabilities=spec.capabilities or [spec.department_id],
            heartbeat_interval_sec=spec.heartbeat_interval_sec,
            poll_interval_sec=spec.poll_interval_sec,
            metadata={"launcher": "team_launcher"},
        ),
        provider,
        client=client,
        system_prompt=spec.system_prompt,
    )


class Floor2TeamSupervisor:
    """Runs multiple Floor 2 AI workers concurrently with coordinated graceful shutdown."""

    def __init__(
        self,
        specs: list[TeamMemberSpec],
        *,
        backend_url: str,
        api_key: str | None = None,
        backend_transport: httpx.AsyncBaseTransport | None = None,
        llm_transport: httpx.AsyncBaseTransport | None = None,
    ) -> None:
        self.specs = [s for s in specs if s.enabled]
        self.backend_url = backend_url
        self.api_key = api_key
        self.backend_transport = backend_transport
        self.llm_transport = llm_transport
        self._workers: list[BaseAgentAdapter] = []

    def request_stop(self) -> None:
        for worker in self._workers:
            worker.request_stop()

    async def run_forever(self, *, install_signal_handlers: bool = True) -> None:
        if not self.specs:
            raise RuntimeError("No enabled team members found to launch.")

        async with WillowBackendClient(
            base_url=self.backend_url,
            api_key=self.api_key,
            transport=self.backend_transport,
        ) as client:
            self._workers = [
                build_worker_for_spec(spec, client, llm_transport=self.llm_transport)
                for spec in self.specs
            ]

            if install_signal_handlers:
                loop = asyncio.get_running_loop()
                for sig in (signal.SIGINT, signal.SIGTERM):
                    try:
                        loop.add_signal_handler(sig, self.request_stop)
                    except NotImplementedError:
                        pass

            logger.info(
                "Launching %d Floor 2 AI employee(s) against %s: %s",
                len(self._workers),
                self.backend_url,
                ", ".join(w.config.display_name for w in self._workers),
            )
            await asyncio.gather(
                *(
                    worker.run_forever(install_signal_handlers=False)
                    for worker in self._workers
                )
            )


def _build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        description="Launch a multi-agent Floor 2 AI team in Willow Headquarters."
    )
    parser.add_argument(
        "--config",
        default=None,
        help="Path to team JSON manifest (e.g. team.json copied from team.example.json)",
    )
    parser.add_argument(
        "--demo-team",
        action="store_true",
        help="Launch the zero-token 3-employee Floor 2 demo team (Research, Development, Content)",
    )
    parser.add_argument(
        "--validate",
        action="store_true",
        help="Validate team config & required backend/.env API keys without launching or spending tokens",
    )
    parser.add_argument(
        "--backend-url",
        default=os.getenv("WILLOW_BACKEND_URL", "http://127.0.0.1:8000"),
        help="Willow HQ backend URL (default: http://127.0.0.1:8000)",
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
    if args.demo_team:
        specs = default_demo_team()
    elif args.config:
        specs = load_team_manifest(Path(args.config).expanduser())
    else:
        default_path = BACKEND_ROOT / "team.json"
        if default_path.is_file():
            specs = load_team_manifest(default_path)
        else:
            raise SystemExit(
                "Specify --demo-team or --config <path/to/team.json> "
                "(tip: copy backend/team.example.json to backend/team.json)."
            )

    if args.validate:
        report = validate_team_specs(specs)
        print(json.dumps(report, indent=2))
        if not report["allReady"]:
            sys.exit(1)
        return

    supervisor = Floor2TeamSupervisor(
        specs,
        backend_url=args.backend_url,
        api_key=os.getenv("WILLOW_API_KEY") or None,
    )
    await supervisor.run_forever()


if __name__ == "__main__":
    asyncio.run(_main())
