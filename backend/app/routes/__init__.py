"""FastAPI route modules for Willow Headquarters."""

from app.routes.agents import router as agents_router
from app.routes.office import router as office_router
from app.routes.tasks import router as tasks_router
from app.routes.ws import router as ws_router

__all__ = [
    "agents_router",
    "office_router",
    "tasks_router",
    "ws_router",
]
