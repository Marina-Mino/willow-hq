"""In-process Managed Worker Pool for 1-click 3D UI Demo & Real LLM Employees.

Supports two clean in-process worker modes when hired directly from the 3D game UI:
1. Free Demo Employees (`modelProvider == "local-demo"` with `metadata.managedDemo == True`):
   - Zero API keys, zero LLM tokens, staged demo workflow driving typing & celebration.
2. Real AI Employees (`modelProvider in {"gemini", "openai", "anthropic", "openrouter"}`
   with `metadata.managedWorker == True`):
   - Uses API keys strictly from `backend/.env` (never from the browser!).
   - Validates key presence BEFORE registering so hiring never produces a broken silent bot.
   - Claims matching Floor 2 tasks (respecting Pause & CEO Approval Guardrails!), calls the
     official provider API via `create_provider`, streams progress, and saves real Markdown output.
"""

from __future__ import annotations

import asyncio
import logging
import os
import time

import httpx

from app.adapters.llm_worker import PROVIDER_REGISTRY, create_provider
from app.errors import ConflictError, NotFoundError
from app.managers.agent_registry import AgentRegistry
from app.managers.task_manager import TaskManager
from app.models import (
    Agent,
    AgentHeartbeatRequest,
    AgentRegisterRequest,
    Task,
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


def is_managed_llm_agent(agent: Agent) -> bool:
    provider = (agent.model_provider or "").lower()
    return (
        not agent.is_simulated
        and provider in PROVIDER_REGISTRY
        and bool(agent.metadata.get("managedWorker"))
    )


def is_managed_in_process_agent(agent: Agent) -> bool:
    return is_managed_demo_agent(agent) or is_managed_llm_agent(agent)


def validate_managed_register_request(req: AgentRegisterRequest) -> None:
    """Validate provider API keys upfront when hiring an in-process real LLM worker from the 3D UI."""
    if not req.metadata.get("managedWorker"):
        return
    provider_key = (req.model_provider or "").strip().lower()
    if provider_key == "local-demo":
        return
    provider_cls = PROVIDER_REGISTRY.get(provider_key)
    if provider_cls is None:
        raise ConflictError(
            f"Unsupported managed AI provider '{req.model_provider}'. Choose local-demo, gemini, openai, anthropic, or openrouter.",
            code="unsupported_provider",
        )
    if not os.getenv(provider_cls.env_var, "").strip():
        raise ConflictError(
            f"Cannot start managed '{provider_cls.provider_name}' employee yet: {provider_cls.env_var} is not set in backend/.env.",
            code="missing_provider_api_key",
        )


def _summarize_markdown(text: str, fallback: str) -> str:
    first_line = next((ln.strip("#* -") for ln in text.splitlines() if ln.strip()), "")
    if not first_line:
        return fallback[:240]
    return first_line[:240]


class ManagedDemoWorkerPool:
    """Supervises zero-token demo & real .env-backed AI employees hired directly inside the 3D UI."""

    def __init__(
        self,
        registry: AgentRegistry,
        tasks: TaskManager,
        *,
        heartbeat_interval_sec: float = 10.0,
        poll_interval_sec: float = 1.5,
        step_delay_sec: float = 1.1,
        llm_transport: httpx.AsyncBaseTransport | None = None,
    ) -> None:
        self.registry = registry
        self.tasks = tasks
        self.heartbeat_interval_sec = heartbeat_interval_sec
        self.poll_interval_sec = poll_interval_sec
        self.step_delay_sec = step_delay_sec
        self.llm_transport = llm_transport
        self._loops: dict[str, asyncio.Task[None]] = {}

    @property
    def active_agent_ids(self) -> list[str]:
        return [aid for aid, task in self._loops.items() if not task.done()]

    async def restore_connected_demos(self) -> int:
        """Resume live loops for connected managed workers persisted in SQLite across restarts."""
        agents = await self.registry.list_agents(
            connection_state="connected", include_simulated=False
        )
        restored = 0
        for agent in agents:
            if is_managed_in_process_agent(agent) and agent.status != "offline":
                try:
                    if self.start_for_agent(agent):
                        restored += 1
                except Exception:
                    logger.warning(
                        "Skipping managed worker restore for '%s' (provider key unavailable)",
                        agent.id,
                    )
        return restored

    def start_for_agent(self, agent: Agent) -> bool:
        if not is_managed_in_process_agent(agent):
            return False
        existing = self._loops.get(agent.id)
        if existing is not None and not existing.done():
            return False

        step_delay = float(agent.metadata.get("stepDelaySec", self.step_delay_sec))
        poll_sec = float(agent.metadata.get("pollIntervalSec", self.poll_interval_sec))
        is_llm = is_managed_llm_agent(agent)

        if is_llm:
            provider = create_provider(
                agent.model_provider or "",
                model=agent.model_id,
                transport=self.llm_transport,
            )
            task = asyncio.create_task(
                self._llm_worker_loop(agent.id, provider, poll_sec=poll_sec),
                name=f"willow-managed-llm-{agent.id}",
            )
            logger.info(
                "Started in-process managed LLM worker for '%s' (%s/%s)",
                agent.id,
                provider.provider_name,
                provider.model,
            )
        else:
            task = asyncio.create_task(
                self._demo_worker_loop(agent.id, step_delay=step_delay, poll_sec=poll_sec),
                name=f"willow-managed-demo-{agent.id}",
            )
            logger.info("Started in-process managed demo worker for '%s'", agent.id)

        self._loops[agent.id] = task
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
        logger.info("Stopped in-process managed worker for '%s'", agent_id)

    async def stop_all(self) -> None:
        ids = list(self._loops.keys())
        for agent_id in ids:
            await self.stop_for_agent(agent_id)

    async def _maybe_heartbeat(self, agent_id: str, last_hb: float) -> tuple[bool, float]:
        now_mono = time.monotonic()
        if now_mono - last_hb < self.heartbeat_interval_sec:
            return True, last_hb
        try:
            # Passing empty AgentHeartbeatRequest preserves 'paused' or 'idle' status faithfully!
            await self.registry.record_heartbeat(agent_id, AgentHeartbeatRequest())
            return True, now_mono
        except NotFoundError:
            return False, last_hb

    async def _claim_if_active(self, agent_id: str) -> Task | None:
        try:
            return await self.tasks.claim_next_task(
                TaskClaimNextRequest(
                    agent_id=agent_id,
                    observable_activity="Starting task...",
                )
            )
        except NotFoundError:
            raise
        except Exception:
            logger.debug("Managed worker poll error for %s", agent_id, exc_info=True)
            return None

    async def _llm_worker_loop(
        self, agent_id: str, provider: object, *, poll_sec: float
    ) -> None:
        last_heartbeat = time.monotonic()
        try:
            while True:
                alive, last_heartbeat = await self._maybe_heartbeat(agent_id, last_heartbeat)
                if not alive:
                    return

                try:
                    claimed = await self._claim_if_active(agent_id)
                except NotFoundError:
                    return

                if claimed is None:
                    await asyncio.sleep(poll_sec)
                    continue

                try:
                    agent = await self.registry.get_agent(agent_id)
                except NotFoundError:
                    return

                system_prompt = str(
                    agent.metadata.get("systemPrompt")
                    or (
                        f"You are {agent.display_name}, a {agent.role} in the "
                        f"{agent.department_id} department at Willow Headquarters. "
                        "Deliver accurate, well-structured, concise markdown results."
                    )
                )
                user_prompt = (
                    f"Task Title: {claimed.title}\n"
                    f"Priority: {claimed.priority}\n\n"
                    f"Instructions:\n{claimed.description or 'No additional instructions provided.'}"
                )

                async def _keep_alive() -> None:
                    while True:
                        await asyncio.sleep(self.heartbeat_interval_sec)
                        try:
                            await self.registry.record_heartbeat(
                                agent_id, AgentHeartbeatRequest()
                            )
                        except NotFoundError:
                            return
                        except Exception:
                            logger.debug("Keep-alive heartbeat error for %s", agent_id)

                keepalive_task = asyncio.create_task(
                    _keep_alive(), name=f"willow-keepalive-{agent_id}"
                )
                try:
                    await self.tasks.update_task(
                        claimed.id,
                        TaskUpdateRequest(
                            progress_percent=25,
                            observable_activity=f"Analyzing task ({provider.provider_name})",
                        ),
                    )
                    response = await provider.generate(system_prompt, user_prompt)
                    current_task = await self.tasks.get_task(claimed.id)
                    if current_task.status != "in_progress":
                        continue
                    await self.tasks.update_task(
                        claimed.id,
                        TaskUpdateRequest(
                            progress_percent=90,
                            observable_activity="Finalizing deliverable",
                        ),
                    )
                    summary = _summarize_markdown(response.text, f"Completed: {claimed.title}")
                    await self.tasks.update_task(
                        claimed.id,
                        TaskUpdateRequest(
                            status="completed",
                            progress_percent=100,
                            output_summary=summary,
                            output_detail=response.text,
                            metadata={
                                "provider": response.provider,
                                "model": response.model,
                                "usage": response.usage,
                                "managedWorker": True,
                            },
                        ),
                    )
                except asyncio.CancelledError:
                    raise
                except Exception as exc:
                    try:
                        current_task = await self.tasks.get_task(claimed.id)
                        if current_task.status == "in_progress":
                            await self.tasks.update_task(
                                claimed.id,
                                TaskUpdateRequest(
                                    status="failed",
                                    error_message=str(exc)[:1000],
                                ),
                            )
                    except (NotFoundError, ConflictError):
                        pass
                finally:
                    keepalive_task.cancel()
                    try:
                        await keepalive_task
                    except asyncio.CancelledError:
                        pass

                last_heartbeat = time.monotonic()
        except asyncio.CancelledError:
            raise
        finally:
            self._loops.pop(agent_id, None)

    async def _demo_worker_loop(
        self, agent_id: str, *, step_delay: float, poll_sec: float
    ) -> None:
        last_heartbeat = time.monotonic()
        try:
            while True:
                alive, last_heartbeat = await self._maybe_heartbeat(agent_id, last_heartbeat)
                if not alive:
                    return

                try:
                    claimed = await self._claim_if_active(agent_id)
                except NotFoundError:
                    return

                if claimed is None:
                    await asyncio.sleep(poll_sec)
                    continue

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
                    f"Add an API key in `backend/.env` and pick Gemini, OpenRouter, ChatGPT, or Claude "
                    f"in **Add AI** whenever you want real AI deliverables!"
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
