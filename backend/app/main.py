"""FastAPI application entrypoint for Willow Headquarters (AI Office)."""

from __future__ import annotations

from contextlib import asynccontextmanager
import logging
from pathlib import Path
from typing import AsyncIterator

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles
from starlette.types import ASGIApp, Receive, Scope, Send

from app import __version__
from app.config import BACKEND_ROOT, Settings
from app.db import Database
from app.errors import WillowError
from app.managers import (
    AgentRegistry,
    EventManager,
    HealthMonitor,
    ManagedDemoWorkerPool,
    TaskManager,
)
from app.routes import agents_router, office_router, tasks_router, ws_router

load_dotenv(BACKEND_ROOT / ".env", override=False)

logger = logging.getLogger(__name__)

FRONTEND_DIST_DIR = BACKEND_ROOT.parent / "frontend" / "dist"


class WillowPrefixAliasMiddleware:
    """Alias /willow-api/* -> /api/* and /willow-ws/* -> /ws/* for reverse proxies that reserve /api."""

    def __init__(self, app: ASGIApp) -> None:
        self.app = app

    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        if scope["type"] in ("http", "websocket"):
            path: str = scope.get("path", "")
            rewritten: str | None = None
            if path == "/willow-api" or path.startswith("/willow-api/"):
                rewritten = "/api" + path[len("/willow-api") :]
            elif path == "/willow-ws" or path.startswith("/willow-ws/"):
                rewritten = "/ws" + path[len("/willow-ws") :]
            if rewritten is not None:
                scope = {**scope, "path": rewritten, "raw_path": rewritten.encode("ascii")}
        await self.app(scope, receive, send)


def _mount_frontend_dist(app: FastAPI, dist_dir: Path) -> None:
    """Serve the built 3D Willow HQ bundle on the same port when frontend/dist exists."""
    index_file = dist_dir / "index.html"
    if not index_file.is_file():
        return

    for sub in ("assets", "sfx"):
        sub_dir = dist_dir / sub
        if sub_dir.is_dir():
            app.mount(f"/{sub}", StaticFiles(directory=str(sub_dir)), name=f"frontend-{sub}")

    @app.get("/", include_in_schema=False)
    async def serve_spa_root() -> FileResponse:
        return FileResponse(index_file)

    @app.get("/{full_path:path}", include_in_schema=False)
    async def serve_spa_fallback(full_path: str) -> FileResponse:
        if full_path.startswith(
            ("api/", "ws/", "willow-api/", "willow-ws/", "docs", "redoc", "openapi.json")
        ) or full_path in {"api", "ws", "willow-api", "willow-ws"}:
            raise HTTPException(status_code=404, detail="Not Found")

        candidate = (dist_dir / full_path).resolve()
        if (
            candidate.is_file()
            and str(candidate).startswith(str(dist_dir.resolve()))
        ):
            return FileResponse(candidate)
        return FileResponse(index_file)


def create_app(
    settings: Settings | None = None,
    *,
    start_health_monitor: bool = True,
    serve_frontend: bool = True,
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
        demo_pool = ManagedDemoWorkerPool(agent_registry, task_manager)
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
        app.state.demo_pool = demo_pool
        app.state.health_monitor = health_monitor

        await demo_pool.restore_connected_demos()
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
            await demo_pool.stop_all()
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

    app.add_middleware(WillowPrefixAliasMiddleware)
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

    if serve_frontend:
        _mount_frontend_dist(app, FRONTEND_DIST_DIR)

    return app


app = create_app()
