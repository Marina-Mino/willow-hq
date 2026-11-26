"""Application settings loaded from environment variables / backend/.env."""

from __future__ import annotations

from pathlib import Path
from typing import Annotated

from pydantic import Field, field_validator
from pydantic_settings import BaseSettings, NoDecode, SettingsConfigDict

BACKEND_ROOT = Path(__file__).resolve().parent.parent


class Settings(BaseSettings):
    """Runtime configuration for the Willow HQ backend.

    All credentials (WILLOW_API_KEY and LLM provider keys) stay strictly on
    the backend / worker hosts and are never serialized to frontend responses.
    """

    model_config = SettingsConfigDict(
        env_prefix="WILLOW_",
        env_file=str(BACKEND_ROOT / ".env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    host: str = "0.0.0.0"
    port: int = 8000
    db_path: str = "./willow.db"

    heartbeat_timeout_sec: float = Field(default=45.0, gt=0)
    health_check_interval_sec: float = Field(default=10.0, gt=0)
    ws_keepalive_sec: float = Field(default=25.0, gt=0)
    event_history_limit: int = Field(default=50, ge=1, le=500)

    cors_origins: Annotated[list[str], NoDecode] = Field(
        default_factory=lambda: [
            "http://localhost:5173",
            "http://127.0.0.1:5173",
        ]
    )

    # Optional shared API key for securing remote LAN / Tailscale worker writes.
    # Leave unset for frictionless local development.
    api_key: str | None = None

    @field_validator("cors_origins", mode="before")
    @classmethod
    def parse_cors_origins(cls, value: object) -> list[str]:
        if isinstance(value, str):
            return [item.strip() for item in value.split(",") if item.strip()]
        if isinstance(value, list):
            return [str(item).strip() for item in value if str(item).strip()]
        return ["http://localhost:5173", "http://127.0.0.1:5173"]

    @field_validator("api_key", mode="before")
    @classmethod
    def normalize_empty_api_key(cls, value: object) -> str | None:
        if value is None:
            return None
        cleaned = str(value).strip()
        return cleaned if cleaned else None

    def resolved_db_path(self) -> str:
        """Resolve relative DB paths against the backend directory (keeps :memory: intact)."""
        if self.db_path == ":memory:" or self.db_path.startswith("file:"):
            return self.db_path
        path = Path(self.db_path)
        if not path.is_absolute():
            path = BACKEND_ROOT / path
        return str(path)
