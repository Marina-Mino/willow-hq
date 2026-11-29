"""In-process Managed Demo Worker Pool for one-click 3D UI demo employees.

When a user spawns a `local-demo` employee directly from Willow HQ's 3D UI
(`modelProvider == "local-demo"` with `metadata.managedDemo == True`), this pool
runs a lightweight async background loop inside FastAPI that:
1. Emits genuine periodic heartbeats to `AgentRegistry` (monitored by HealthMonitor).
2. Polls `TaskManager.claim_next_task` (respecting the CEO Approval Gate!).
3. Streams realistic progress updates (driving 3D desk typing & keyboard audio),
   then completes with a structured demo deliverable output.
4. Stops immediately when the employee is dismissed (`DELETE /api/agents/{id}`),
   disconnected, or when the server shuts down.
"""

from __future__ import annotations

import asyncio
import logging
import time

from app.errors import ConflictError, NotFoundError
from app.managers.agent_registry import AgentRegistry
from app.managers.task_manager import TaskManager
from app.models import (
    Agent,
    AgentHeartbeatRequest,
    TaskClaimNextRequest,
    TaskUpdateRequest,
)

logger = logging.getLogger(__name__)


def is_managed_demo_agent(agent: Agent) -> bool:
    return (
        not agent.is_simulated
        and (agent.model_provider or "").lower() == "local-demo"
        and bool(agent.metadata.get("managedDemo"))
    )


class ManagedDemoWorkerPool:
    """Supervises zero-token in-process demo employees spawned from the 3D game UI."""

    def __init__(
        self,
        registry: AgentRegistry,
        tasks: TaskManager,
        *,
        heartbeat_interval_sec: float = 10.0,
        poll_interval_sec: float = 1.5,
        step_delay_sec: float = 1.1,
    ) -> None:
        self.registry = registry
        self.tasks = tasks
        self.heartbeat_interval_sec = heartbeat_interval_sec
        self.poll_interval_sec = poll_interval_sec
        self.step_delay_sec = step_delay_sec
        self._loops: dict[str, asyncio.Task[None]] = {}

    @property
    def active_agent_ids(self) -> list[str]:
        return [aid for aid, task in self._loops.items() if not task.done()]

    async def restore_connected_demos(self) -> int:
        """Resume live loops for connected managed-demo agents persisted in SQLite across restarts."""
        agents = await self.registry.list_agents(
            connection_state="connected", include_simulated=False
        )
        restored = 0
        for agent in agents:
            if is_managed_demo_agent(agent) and agent.status != "offline":
                self.start_for_agent(agent)
                restored += 1
        return restored

    def start_for_agent(self, agent: Agent) -> bool:
        if not is_managed_demo_agent(agent):
            return False
        existing = self._loops.get(agent.id)
        if existing is not None and not existing.done():
            return False

        step_delay = float(agent.metadata.get("stepDelaySec", self.step_delay_sec))
        poll_sec = float(agent.metadata.get("pollIntervalSec", self.poll_interval_sec))
        task = asyncio.create_task(
            self._worker_loop(agent.id, step_delay=step_delay, poll_sec=poll_sec),
            name=f"willow-managed-demo-{agent.id}",
        )
        self._loops[agent.id] = task
        logger.info("Started in-process managed demo worker for '%s'", agent.id)
        return True

    async def stop_for_agent(self, agent_id: str) -> None:
        task = self._loops.pop(agent_id, None)
        if task is None or task.done():
            return
        task.cancel()
        try:
            await task
        except asyncio.CancelledError:
            pass
        logger.info("Stopped in-process managed demo worker for '%s'", agent_id)

    async def stop_all(self) -> None:
        ids = list(self._loops.keys())
        for agent_id in ids:
            await self.stop_for_agent(agent_id)

    async def _worker_loop(
        self, agent_id: str, *, step_delay: float, poll_sec: float
    ) -> None:
        last_heartbeat = time.monotonic()
        try:
            while True:
                now_mono = time.monotonic()
                if now_mono - last_heartbeat >= self.heartbeat_interval_sec:
                    try:
                        await self.registry.record_heartbeat(
                            agent_id, AgentHeartbeatRequest()
                        )
                    except NotFoundError:
                        return
                    last_heartbeat = now_mono

                try:
                    claimed = await self.tasks.claim_next_task(
                        TaskClaimNextRequest(
                            agent_id=agent_id,
                            observable_activity="Starting task...",
                        )
                    )
                except NotFoundError:
                    return
                except Exception:
                    logger.debug("Managed demo poll error for %s", agent_id, exc_info=True)
                    claimed = None

                if claimed is None:
                    await asyncio.sleep(poll_sec)
                    continue

                # Execute staged demo workflow while checking for cancellation between steps
                try:
                    agent = await self.registry.get_agent(agent_id)
                except NotFoundError:
                    return

                stages = [
                    (25, f"Reviewing brief: {claimed.title}"),
                    (55, f"Drafting deliverable for {claimed.title}"),
                    (85, f"Polishing summary for {claimed.title}"),
                ]
                aborted = False
                for pct, activity in stages:
                    await asyncio.sleep(step_delay)
                    try:
                        current_task = await self.tasks.get_task(claimed.id)
                        if current_task.status != "in_progress":
                            aborted = True
                            break
                        await self.tasks.update_task(
                            claimed.id,
                            TaskUpdateRequest(
                                progress_percent=pct,
                                observable_activity=activity,
                            ),
                        )
                    except (NotFoundError, ConflictError):
                        aborted = True
                        break

                if aborted:
                    continue

                await asyncio.sleep(step_delay * 0.6)
                summary = (
                    f"Completed demo run for '{claimed.title}' "
                    f"({agent.display_name} · {agent.department_id})."
                )
                detail = (
                    f"# Willow HQ Demo Employee Deliverable\n\n"
                    f"- **Employee:** {agent.display_name} (`{agent.role}`)\n"
                    f"- **Department:** {agent.department_id}\n"
                    f"- **Task:** {claimed.title}\n"
                    f"- **Brief:** {claimed.description or '(no brief provided)'}\n\n"
                    f"Zero API tokens were spent on this practice run. "
                    f"Switch to Gemini, OpenRouter, ChatGPT, or Claude via `team_launcher.py` "
                    f"whenever you want live AI deliverables!"
                )
                try:
                    await self.tasks.update_task(
                        claimed.id,
                        TaskUpdateRequest(
                            status="completed",
                            progress_percent=100,
                            output_summary=summary,
                            output_detail=detail,
                            metadata={"demoCompleted": True, "managedDemo": True},
                        ),
                    )
                except (NotFoundError, ConflictError):
                    pass
                last_heartbeat = time.monotonic()
        except asyncio.CancelledError:
            raise
        finally:
            self._loops.pop(agent_id, None)
