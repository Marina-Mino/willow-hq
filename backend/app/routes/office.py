"""Office snapshot, health check, workstations, and event feed endpoints."""

from __future__ import annotations

import os

from fastapi import APIRouter, Query, Request

from app import __version__
from app.blueprint import WILLOW_DEPARTMENTS
from app.models import (
    DepartmentId,
    HealthResponse,
    OfficeEvent,
    OfficeEventType,
    OfficeSnapshot,
    Workstation,
    utc_now_iso,
)

router = APIRouter(prefix="/api", tags=["office"])


def get_configured_providers() -> dict[str, bool]:
    """Return safe boolean availability for each AI provider (NEVER exposes key values)."""
    return {
        "local-demo": True,
        "gemini": bool(os.getenv("GOOGLE_API_KEY", "").strip()),
        "openai": bool(os.getenv("OPENAI_API_KEY", "").strip()),
        "anthropic": bool(os.getenv("ANTHROPIC_API_KEY", "").strip()),
        "openrouter": bool(os.getenv("OPENROUTER_API_KEY", "").strip()),
    }


@router.get("/health", response_model=HealthResponse)
async def get_health(request: Request) -> HealthResponse:
    db = request.app.state.db
    events = request.app.state.event_manager
    settings = request.app.state.settings
    demo_pool = getattr(request.app.state, "demo_pool", None)

    db_ok = await db.ping()
    stats = await db.get_stats()
    return HealthResponse(
        status="ok" if db_ok else "degraded",
        version=__version__,
        database="ok" if db_ok else "error",
        server_time=utc_now_iso(),
        heartbeat_timeout_sec=settings.heartbeat_timeout_sec,
        health_check_interval_sec=settings.health_check_interval_sec,
        websocket_clients=events.client_count,
        auth_enabled=bool(settings.api_key),
        configured_providers=get_configured_providers(),
        managed_workers=len(demo_pool.active_agent_ids) if demo_pool is not None else 0,
        stats=stats,
    )


@router.get("/snapshot", response_model=OfficeSnapshot)
async def get_snapshot(
    request: Request,
    event_limit: int | None = Query(default=None, alias="eventLimit", ge=1, le=200),
    task_limit: int = Query(default=100, alias="taskLimit", ge=1, le=500),
) -> OfficeSnapshot:
    db = request.app.state.db
    agent_registry = request.app.state.agent_registry
    task_manager = request.app.state.task_manager
    event_manager = request.app.state.event_manager
    settings = request.app.state.settings

    limit = event_limit or settings.event_history_limit
    workstations = await db.list_workstations()
    agents = await agent_registry.list_agents()
    tasks = await task_manager.list_tasks(limit=task_limit)
    recent_events = await event_manager.list_recent(limit=limit)
    stats = await db.get_stats()

    return OfficeSnapshot(
        departments=list(WILLOW_DEPARTMENTS),
        workstations=workstations,
        agents=agents,
        tasks=tasks,
        recent_events=recent_events,
        is_simulated=False,
        server_time=utc_now_iso(),
        stats=stats,
    )


@router.get("/workstations", response_model=list[Workstation])
async def list_workstations(
    request: Request,
    department_id: DepartmentId | None = Query(default=None, alias="departmentId"),
    available_only: bool = Query(default=False, alias="availableOnly"),
) -> list[Workstation]:
    db = request.app.state.db
    return await db.list_workstations(
        department_id=department_id,
        available_only=available_only,
    )


@router.get("/events", response_model=list[OfficeEvent])
async def list_events(
    request: Request,
    limit: int = Query(default=50, ge=1, le=500),
    agent_id: str | None = Query(default=None, alias="agentId"),
    task_id: str | None = Query(default=None, alias="taskId"),
    event_type: OfficeEventType | None = Query(default=None, alias="type"),
) -> list[OfficeEvent]:
    event_manager = request.app.state.event_manager
    return await event_manager.list_recent(
        limit=limit,
        agent_id=agent_id,
        task_id=task_id,
        event_type=event_type,
    )
