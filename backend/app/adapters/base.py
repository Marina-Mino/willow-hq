"""BaseAgentAdapter & WillowBackendClient for modular Willow HQ workers and bridges.

Keeps Hermes bridges, Gemini/OpenAI/Claude/OpenRouter workers, and local test
workers completely decoupled from the FastAPI server internals so workers can
run either on the same machine or remotely over LAN / Tailscale.
"""

from __future__ import annotations

from abc import ABC, abstractmethod
import asyncio
from dataclasses import dataclass, field
import logging
import os
import signal
from typing import Any, Awaitable, Callable

import httpx

from app.models import (
    Agent,
    AgentStatus,
    DepartmentId,
    RuntimeType,
    Task,
)

logger = logging.getLogger(__name__)

ProgressCallback = Callable[[int, str | None], Awaitable[None]]


@dataclass(slots=True)
class AdapterConfig:
    """Identity and runtime configuration for a Willow HQ agent adapter."""

    agent_id: str | None
    display_name: str
    role: str
    description: str = ""
    department_id: DepartmentId = "research"
    workstation_id: str | None = None
    runtime_type: RuntimeType = "python-worker"
    model_provider: str | None = None
    model_id: str | None = None
    capabilities: list[str] = field(default_factory=list)
    is_simulated: bool = False
    metadata: dict[str, Any] = field(default_factory=dict)

    backend_url: str = field(
        default_factory=lambda: os.getenv("WILLOW_BACKEND_URL", "http://127.0.0.1:8000")
    )
    api_key: str | None = field(default_factory=lambda: os.getenv("WILLOW_API_KEY") or None)
    heartbeat_interval_sec: float = 15.0
    poll_interval_sec: float = 2.0
    graceful_disconnect_on_stop: bool = True


@dataclass(slots=True)
class TaskExecutionResult:
    """Structured output returned by BaseAgentAdapter.execute_task()."""

    output_summary: str
    output_detail: str | None = None
    metadata: dict[str, Any] = field(default_factory=dict)


class WillowBackendClient:
    """Thin async HTTP client communicating with Willow HQ's REST API."""

    def __init__(
        self,
        base_url: str = "http://127.0.0.1:8000",
        *,
        api_key: str | None = None,
        timeout_sec: float = 20.0,
        transport: httpx.AsyncBaseTransport | None = None,
    ) -> None:
        headers: dict[str, str] = {"Accept": "application/json"}
        if api_key:
            headers["X-Willow-API-Key"] = api_key

        self._client = httpx.AsyncClient(
            base_url=base_url.rstrip("/"),
            headers=headers,
            timeout=timeout_sec,
            transport=transport,
        )

    async def close(self) -> None:
        await self._client.aclose()

    async def __aenter__(self) -> WillowBackendClient:
        return self

    async def __aexit__(self, *args: object) -> None:
        await self.close()

    async def health(self) -> dict[str, Any]:
        resp = await self._client.get("/api/health")
        resp.raise_for_status()
        return dict(resp.json())

    async def register_agent(self, payload: dict[str, Any]) -> Agent:
        resp = await self._client.post("/api/agents", json=payload)
        resp.raise_for_status()
        return Agent.model_validate(resp.json())

    async def heartbeat(
        self,
        agent_id: str,
        *,
        status: AgentStatus | None = None,
        observable_activity: str | None = None,
        metadata: dict[str, Any] | None = None,
    ) -> Agent:
        body: dict[str, Any] = {}
        if status is not None:
            body["status"] = status
        if observable_activity is not None:
            body["observableActivity"] = observable_activity
        if metadata is not None:
            body["metadata"] = metadata
        resp = await self._client.post(f"/api/agents/{agent_id}/heartbeat", json=body)
        resp.raise_for_status()
        return Agent.model_validate(resp.json())

    async def update_status(
        self,
        agent_id: str,
        *,
        status: AgentStatus,
        observable_activity: str | None = None,
        current_task_id: str | None = None,
        update_current_task: bool = False,
        metadata: dict[str, Any] | None = None,
    ) -> Agent:
        body: dict[str, Any] = {
            "status": status,
            "updateCurrentTask": update_current_task,
        }
        if observable_activity is not None:
            body["observableActivity"] = observable_activity
        if current_task_id is not None or update_current_task:
            body["currentTaskId"] = current_task_id
        if metadata is not None:
            body["metadata"] = metadata
        resp = await self._client.patch(f"/api/agents/{agent_id}/status", json=body)
        resp.raise_for_status()
        return Agent.model_validate(resp.json())

    async def disconnect_agent(self, agent_id: str, *, reason: str | None = None) -> Agent:
        body = {"reason": reason} if reason else {}
        resp = await self._client.post(f"/api/agents/{agent_id}/disconnect", json=body)
        resp.raise_for_status()
        return Agent.model_validate(resp.json())

    async def claim_next_task(
        self,
        agent_id: str,
        *,
        department_id: DepartmentId | None = None,
        capabilities: list[str] | None = None,
        observable_activity: str | None = None,
    ) -> Task | None:
        body: dict[str, Any] = {"agentId": agent_id}
        if department_id is not None:
            body["departmentId"] = department_id
        if capabilities is not None:
            body["capabilities"] = capabilities
        if observable_activity is not None:
            body["observableActivity"] = observable_activity

        resp = await self._client.post("/api/tasks/claim-next", json=body)
        resp.raise_for_status()
        data = resp.json()
        raw_task = data.get("task")
        return Task.model_validate(raw_task) if raw_task is not None else None

    async def review_task_approval(
        self,
        task_id: str,
        *,
        decision: str,
        approved_by: str = "CEO",
        note: str | None = None,
    ) -> Task:
        body: dict[str, Any] = {"decision": decision, "approvedBy": approved_by}
        if note is not None:
            body["note"] = note
        resp = await self._client.post(f"/api/tasks/{task_id}/approval", json=body)
        resp.raise_for_status()
        return Task.model_validate(resp.json())

    async def update_task(self, task_id: str, **fields: Any) -> Task:
        resp = await self._client.patch(f"/api/tasks/{task_id}", json=fields)
        resp.raise_for_status()
        return Task.model_validate(resp.json())


class BaseAgentAdapter(ABC):
    """Standard lifecycle base class for autonomous Willow HQ task workers."""

    def __init__(
        self,
        config: AdapterConfig,
        *,
        client: WillowBackendClient | None = None,
    ) -> None:
        self.config = config
        self._owns_client = client is None
        self.client = client or WillowBackendClient(
            base_url=config.backend_url,
            api_key=config.api_key,
        )
        self.agent: Agent | None = None
        self._stop_event = asyncio.Event()

    async def register(self) -> Agent:
        payload: dict[str, Any] = {
            "displayName": self.config.display_name,
            "role": self.config.role,
            "description": self.config.description,
            "departmentId": self.config.department_id,
            "runtimeType": self.config.runtime_type,
            "modelProvider": self.config.model_provider,
            "modelId": self.config.model_id,
            "capabilities": self.config.capabilities,
            "status": "idle",
            "observableActivity": "Ready for tasks",
            "isSimulated": self.config.is_simulated,
            "metadata": self.config.metadata,
        }
        if self.config.agent_id:
            payload["id"] = self.config.agent_id
        if self.config.workstation_id:
            payload["workstationId"] = self.config.workstation_id

        self.agent = await self.client.register_agent(payload)
        logger.info(
            "Registered Willow HQ worker '%s' (id=%s, dept=%s, desk=%s)",
            self.agent.display_name,
            self.agent.id,
            self.agent.department_id,
            self.agent.workstation_id,
        )
        return self.agent

    def request_stop(self) -> None:
        self._stop_event.set()

    async def run_once(self) -> Task | None:
        """Claim and execute at most one matching queued task. Useful for tests & batch runs."""
        if self.agent is None:
            await self.register()
        assert self.agent is not None

        task = await self.client.claim_next_task(
            self.agent.id,
            department_id=self.config.department_id,
            capabilities=self.config.capabilities,
        )
        if task is None:
            return None

        async def _report_progress(percent: int, activity: str | None = None) -> None:
            clamped = max(0, min(100, int(percent)))
            patch: dict[str, Any] = {"progressPercent": clamped}
            if activity is not None:
                patch["observableActivity"] = activity
            await self.client.update_task(task.id, **patch)

        try:
            result = await self.execute_task(task, _report_progress)
            return await self.client.update_task(
                task.id,
                status="completed",
                progressPercent=100,
                outputSummary=result.output_summary,
                outputDetail=result.output_detail,
                metadata=result.metadata or None,
            )
        except Exception as exc:
            logger.exception("Worker '%s' failed on task '%s'", self.agent.id, task.id)
            return await self.client.update_task(
                task.id,
                status="failed",
                errorMessage=str(exc)[:1800],
            )

    async def run_forever(self, *, install_signal_handlers: bool = True) -> None:
        """Register, run periodic heartbeats, and poll/execute tasks until stopped."""
        self._stop_event.clear()
        if install_signal_handlers:
            loop = asyncio.get_running_loop()
            for sig in (signal.SIGINT, signal.SIGTERM):
                try:
                    loop.add_signal_handler(sig, self.request_stop)
                except NotImplementedError:
                    pass

        await self.register()
        heartbeat_task = asyncio.create_task(self._heartbeat_loop(), name="worker-heartbeat")
        try:
            while not self._stop_event.is_set():
                try:
                    executed = await self.run_once()
                    if executed is not None:
                        continue
                except Exception:
                    logger.exception("Error during worker poll/execute loop")

                try:
                    await asyncio.wait_for(
                        self._stop_event.wait(), timeout=self.config.poll_interval_sec
                    )
                except asyncio.TimeoutError:
                    continue
        finally:
            heartbeat_task.cancel()
            try:
                await heartbeat_task
            except asyncio.CancelledError:
                pass

            if (
                self.agent is not None
                and self.config.graceful_disconnect_on_stop
            ):
                try:
                    await self.client.disconnect_agent(
                        self.agent.id, reason="Worker stopped cleanly"
                    )
                except Exception:
                    logger.debug("Graceful disconnect failed during shutdown", exc_info=True)

            if self._owns_client:
                await self.client.close()

    async def _heartbeat_loop(self) -> None:
        assert self.agent is not None
        while not self._stop_event.is_set():
            try:
                await asyncio.wait_for(
                    self._stop_event.wait(), timeout=self.config.heartbeat_interval_sec
                )
                break
            except asyncio.TimeoutError:
                try:
                    await self.client.heartbeat(self.agent.id)
                except Exception:
                    logger.warning("Heartbeat failed for worker '%s'", self.agent.id)

    @abstractmethod
    async def execute_task(
        self, task: Task, report_progress: ProgressCallback
    ) -> TaskExecutionResult:
        """Execute a claimed task and return a structured summary + optional detail."""
