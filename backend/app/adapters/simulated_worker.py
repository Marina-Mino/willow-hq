"""Local demo test worker for end-to-end Willow HQ verification (Milestone 2.3).

Demonstrates the full live lifecycle without requiring paid LLM API keys:
1. Registers into a Floor 2 department -> auto-assigns an open starter desk.
2. Emits real heartbeats monitored by HealthMonitor.
3. Claims matching queued tasks, streams incremental progress (triggering 3D
   typing animation & mechanical keyboard audio), and completes with output.
4. Supports both clean shutdown and `--no-graceful-disconnect` to test
   HealthMonitor stale-heartbeat detection!

Usage:
    python -m app.adapters.simulated_worker --department research --name "Willow Test Worker"
"""

from __future__ import annotations

import argparse
import asyncio
import logging
import os

from dotenv import load_dotenv

from app.adapters.base import (
    AdapterConfig,
    BaseAgentAdapter,
    ProgressCallback,
    TaskExecutionResult,
    WillowBackendClient,
)
from app.config import BACKEND_ROOT
from app.models import DepartmentId, Task

logger = logging.getLogger(__name__)


class DemoTestWorker(BaseAgentAdapter):
    """Lightweight deterministic worker for verifying Willow HQ live registration & tasks."""

    def __init__(
        self,
        config: AdapterConfig,
        *,
        client: WillowBackendClient | None = None,
        step_delay_sec: float = 1.2,
    ) -> None:
        super().__init__(config, client=client)
        self.step_delay_sec = step_delay_sec

    async def execute_task(
        self, task: Task, report_progress: ProgressCallback
    ) -> TaskExecutionResult:
        stages = [
            (25, f"Reviewing brief: {task.title}"),
            (55, f"Drafting deliverable for {task.title}"),
            (85, f"Verifying output quality for {task.title}"),
        ]
        for percent, activity in stages:
            await asyncio.sleep(self.step_delay_sec)
            await report_progress(percent, activity)

        await asyncio.sleep(self.step_delay_sec * 0.5)
        summary = f"Completed demo run for '{task.title}' in {self.config.department_id}."
        detail = (
            f"# Demo Worker Output\n\n"
            f"- **Worker:** {self.config.display_name}\n"
            f"- **Department:** {self.config.department_id}\n"
            f"- **Task:** {task.title}\n"
            f"- **Brief:** {task.description or '(no description provided)'}\n\n"
            f"All simulated pipeline stages completed cleanly."
        )
        return TaskExecutionResult(
            output_summary=summary,
            output_detail=detail,
            metadata={"workerMode": "local-demo"},
        )


def _build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        description="Run a local Willow HQ demo worker to verify live registration, tasks & heartbeats."
    )
    parser.add_argument("--id", dest="agent_id", default=None, help="Optional stable agent ID")
    parser.add_argument("--name", default="Willow Demo Worker", help="Display name")
    parser.add_argument("--role", default="Local Verification Worker", help="Employee role")
    parser.add_argument(
        "--department",
        default="research",
        help="Target Floor 2 department (research, development, content, marketing, admin, operations, expansion)",
    )
    parser.add_argument("--workstation", default=None, help="Optional explicit workstation ID")
    parser.add_argument(
        "--capabilities",
        default="research,analysis,writing",
        help="Comma-separated capabilities",
    )
    parser.add_argument(
        "--backend-url",
        default=os.getenv("WILLOW_BACKEND_URL", "http://127.0.0.1:8000"),
        help="Willow HQ backend base URL",
    )
    parser.add_argument(
        "--heartbeat-sec",
        type=float,
        default=15.0,
        help="Heartbeat interval in seconds",
    )
    parser.add_argument(
        "--step-delay-sec",
        type=float,
        default=1.2,
        help="Simulated delay per task stage in seconds",
    )
    parser.add_argument(
        "--no-graceful-disconnect",
        action="store_true",
        help="Skip graceful disconnect on Ctrl+C to test HealthMonitor timeout detection",
    )
    return parser


async def _main() -> None:
    load_dotenv(BACKEND_ROOT / ".env")
    load_dotenv()
    logging.basicConfig(
        level=logging.INFO,
        format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
    )
    args = _build_parser().parse_args()
    department: DepartmentId = args.department
    capabilities = [c.strip() for c in args.capabilities.split(",") if c.strip()]

    config = AdapterConfig(
        agent_id=args.agent_id,
        display_name=args.name,
        role=args.role,
        description="Local verification worker for testing live desk spawning, task streaming, and heartbeats.",
        department_id=department,
        workstation_id=args.workstation,
        runtime_type="python-worker",
        model_provider="local-demo",
        model_id="demo-v1",
        capabilities=capabilities,
        is_simulated=False,
        backend_url=args.backend_url,
        heartbeat_interval_sec=args.heartbeat_sec,
        graceful_disconnect_on_stop=not args.no_graceful_disconnect,
    )
    worker = DemoTestWorker(config, step_delay_sec=args.step_delay_sec)
    await worker.run_forever()


if __name__ == "__main__":
    asyncio.run(_main())
