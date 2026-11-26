"""FastAPI application entrypoint for Willow Headquarters (AI Office)."""

from __future__ import annotations

from contextlib import asynccontextmanager
import logging
from typing import AsyncIterator

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app import __version__
from app.config import Settings
from app.db import Database
from app.errors import WillowError
from app.managers import AgentRegistry, EventManager, HealthMonitor, TaskManager
from app.routes import agents_router, office_router, tasks_router, ws_router

logger = logging.getLogger(__name__)


def create_app(
    settings: Settings | None = None,
    *,
    start_health_monitor: bool = True,
) -> FastAPI:
    """Create and wire a Willow HQ FastAPI instance with SQLite, managers, and HealthMonitor."""
    resolved_settings = settings or Settings()

    @asynccontextmanager
    async def lifespan(app: FastAPI) -> AsyncIterator[None]:
        db = Database(resolved_settings.resolved_db_path())
        await db.connect()

        event_manager = EventManager(db)
        agent_registry = AgentRegistry(db, event_manager)
        task_manager = TaskManager(db, event_manager)
        health_monitor = HealthMonitor(
            db,
            event_manager,
            heartbeat_timeout_sec=resolved_settings.heartbeat_timeout_sec,
            check_interval_sec=resolved_settings.health_check_interval_sec,
        )

        app.state.settings = resolved_settings
        app.state.db = db
        app.state.event_manager = event_manager
        app.state.agent_registry = agent_registry
        app.state.task_manager = task_manager
        app.state.health_monitor = health_monitor

        if start_health_monitor:
            await health_monitor.start()

        logger.info(
            "Willow HQ Backend v%s started (db=%s, heartbeat_timeout=%ss)",
            __version__,
            resolved_settings.resolved_db_path(),
            resolved_settings.heartbeat_timeout_sec,
        )
        try:
            yield
        finally:
            await health_monitor.stop()
            await db.close()
            logger.info("Willow HQ Backend shut down cleanly.")

    app = FastAPI(
        title="Willow Headquarters Backend",
        description=(
            "Central Agent Registry, Task Manager, Event Manager, Health Monitor, "
            "and real-time WebSocket hub for Willow Headquarters (AI Office)."
        ),
        version=__version__,
        lifespan=lifespan,
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=resolved_settings.cors_origins,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    @app.exception_handler(WillowError)
    async def handle_willow_error(_request: Request, exc: WillowError) -> JSONResponse:
        return JSONResponse(
            status_code=exc.status_code,
            content={"detail": exc.message, "code": exc.code},
        )

    app.include_router(office_router)
    app.include_router(agents_router)
    app.include_router(tasks_router)
    app.include_router(ws_router)

    return app


app = create_app()
