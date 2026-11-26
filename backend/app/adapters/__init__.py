"""Modular agent & bridge adapters for Willow Headquarters."""

from app.adapters.base import (
    AdapterConfig,
    BaseAgentAdapter,
    ProgressCallback,
    TaskExecutionResult,
    WillowBackendClient,
)

__all__ = [
    "AdapterConfig",
    "BaseAgentAdapter",
    "ProgressCallback",
    "TaskExecutionResult",
    "WillowBackendClient",
]
