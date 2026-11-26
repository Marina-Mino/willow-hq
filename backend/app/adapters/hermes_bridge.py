"""Read-Only Hermes Bridge Adapter Architecture (completed in Milestone 2.4).

Engineering guardrail (from docs/PHASE2_HANDOFF.md):
- Never fabricate Hermes agents, fake statuses, or modify Hermes internals blindly.
- In Milestone 2.4, after inspecting the user's real Hermes setup on their old
  laptop (OS, directory layout, CLI/HTTP/process/log outputs, LAN/Tailscale URL),
  implement a concrete `HermesSource` subclass that reads real Hermes state and
  syncs it truthfully to Willow HQ via `ReadOnlyHermesBridge`.
"""

from __future__ import annotations

from abc import ABC, abstractmethod
import asyncio
from dataclasses import dataclass, field
import logging
from typing import Any

from app.adapters.base import WillowBackendClient
from app.models import AgentStatus, DepartmentId

logger = logging.getLogger(__name__)


@dataclass(slots=True)
class HermesAgentObservation:
    """Truthful point-in-time snapshot of a single real Hermes agent."""

    external_id: str
    display_name: str
    role: str = "Hermes Researcher"
    department_id: DepartmentId = "research"
    status: AgentStatus = "idle"
    observable_activity: str | None = None
    model_provider: str | None = None
    model_id: str | None = None
    capabilities: list[str] = field(default_factory=lambda: ["research", "hermes"])
    is_online: bool = True
    metadata: dict[str, Any] = field(default_factory=dict)

    @property
    def willow_agent_id(self) -> str:
        safe = self.external_id.strip().lower().replace(" ", "-")
        return safe if safe.startswith("hermes-") else f"hermes-{safe}"


class HermesSource(ABC):
    """Read-only probe interface implemented in Milestone 2.4 after inspecting the Hermes laptop."""

    @abstractmethod
    async def read_agents(self) -> list[HermesAgentObservation]:
        """Inspect the real Hermes runtime without mutating it and return current agent states."""


class ReadOnlyHermesBridge:
    """Syncs real Hermes agent observations into Willow HQ over LAN or Tailscale (read-only)."""

    def __init__(
        self,
        source: HermesSource,
        client: WillowBackendClient,
        *,
        poll_interval_sec: float = 10.0,
    ) -> None:
        self.source = source
        self.client = client
        self.poll_interval_sec = poll_interval_sec
        self._registered_ids: set[str] = set()
        self._online_ids: set[str] = set()
        self._stop_event = asyncio.Event()

    def request_stop(self) -> None:
        self._stop_event.set()

    async def sync_once(self) -> int:
        """Read current Hermes states once and mirror them truthfully to Willow HQ."""
        observations = await self.source.read_agents()
        seen_ids: set[str] = set()

        for obs in observations:
            agent_id = obs.willow_agent_id
            seen_ids.add(agent_id)
            effective_status: AgentStatus = obs.status if obs.is_online else "offline"

            if agent_id not in self._registered_ids:
                await self.client.register_agent(
                    {
                        "id": agent_id,
                        "displayName": obs.display_name,
                        "role": obs.role,
                        "description": "Connected read-only via Willow Hermes Bridge.",
                        "departmentId": obs.department_id,
                        "runtimeType": "hermes",
                        "modelProvider": obs.model_provider,
                        "modelId": obs.model_id,
                        "capabilities": obs.capabilities,
                        "status": effective_status,
                        "observableActivity": obs.observable_activity,
                        "isSimulated": False,
                        "metadata": {"bridgeMode": "read_only", **obs.metadata},
                    }
                )
                self._registered_ids.add(agent_id)
                if obs.is_online:
                    self._online_ids.add(agent_id)
            elif not obs.is_online:
                if agent_id in self._online_ids:
                    await self.client.disconnect_agent(
                        agent_id,
                        reason=obs.observable_activity or "Hermes process offline",
                    )
                    self._online_ids.discard(agent_id)
            else:
                await self.client.heartbeat(
                    agent_id,
                    status=effective_status,
                    observable_activity=obs.observable_activity,
                    metadata=obs.metadata,
                )
                self._online_ids.add(agent_id)

        # Any previously online Hermes agent missing from current probe is marked offline once
        disappeared = self._online_ids - seen_ids
        for missing_id in disappeared:
            await self.client.disconnect_agent(
                missing_id, reason="Not reported by Hermes source"
            )
            self._online_ids.discard(missing_id)

        return len(observations)

    async def run_forever(self) -> None:
        self._stop_event.clear()
        while not self._stop_event.is_set():
            try:
                await self.sync_once()
            except Exception:
                logger.exception("Hermes bridge sync iteration failed")

            try:
                await asyncio.wait_for(
                    self._stop_event.wait(), timeout=self.poll_interval_sec
                )
            except asyncio.TimeoutError:
                continue
