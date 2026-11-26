"""Modular LLM Worker Adapter supporting Gemini, OpenAI (ChatGPT), Anthropic (Claude), and OpenRouter.

Security boundary:
- Reads provider API keys strictly from backend/.env or backend/worker environment variables.
- Never logs keys, never places keys in URLs, and never transmits keys to the backend or browser.
- Uses lightweight official REST APIs via httpx with clean provider abstraction.

Usage:
    # Verify key + backend connectivity without staying attached:
    python -m app.adapters.llm_worker --provider gemini --smoke-test

    # Run live Floor 2 AI employees:
    python -m app.adapters.llm_worker --provider gemini --department research --name "Nova Researcher"
    python -m app.adapters.llm_worker --provider openai --department marketing --name "Atlas Marketer"
    python -m app.adapters.llm_worker --provider anthropic --department development --name "Clara Dev"
    python -m app.adapters.llm_worker --provider openrouter --model anthropic/claude-3.7-sonnet --department content
"""

from __future__ import annotations

from abc import ABC, abstractmethod
import argparse
import asyncio
from dataclasses import dataclass
import logging
import os
from typing import Any

from dotenv import load_dotenv
import httpx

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


@dataclass(slots=True)
class LLMResponse:
    text: str
    model: str
    provider: str
    usage: dict[str, Any]


def _extract_provider_error(provider_name: str, resp: httpx.Response) -> RuntimeError:
    """Format a concise, secret-free error message from an upstream LLM HTTP failure."""
    detail = f"HTTP {resp.status_code}"
    try:
        body = resp.json()
        if isinstance(body, dict):
            err = body.get("error")
            if isinstance(err, dict) and err.get("message"):
                detail = f"HTTP {resp.status_code}: {err['message']}"
            elif isinstance(err, str) and err:
                detail = f"HTTP {resp.status_code}: {err}"
            elif body.get("message"):
                detail = f"HTTP {resp.status_code}: {body['message']}"
    except Exception:
        pass
    return RuntimeError(f"{provider_name} API error ({detail})")


class LLMProvider(ABC):
    """Minimal provider protocol so Gemini, OpenAI, Claude, OpenRouter, or Ollama stay swappable."""

    provider_name: str
    default_model: str
    env_var: str

    def __init__(
        self,
        *,
        api_key: str | None = None,
        model: str | None = None,
        timeout_sec: float = 90.0,
        transport: httpx.AsyncBaseTransport | None = None,
    ) -> None:
        self.api_key = (api_key or os.getenv(self.env_var, "")).strip()
        if not self.api_key:
            raise RuntimeError(
                f"Missing API key for provider '{self.provider_name}'. "
                f"Set {self.env_var} in backend/.env (never in the frontend)."
            )
        self.model = model or self.default_model
        self.timeout_sec = timeout_sec
        self.transport = transport

    def _http_client(self) -> httpx.AsyncClient:
        return httpx.AsyncClient(timeout=self.timeout_sec, transport=self.transport)

    @abstractmethod
    async def generate(self, system_prompt: str, user_prompt: str) -> LLMResponse:
        """Send a prompt to the provider and return normalized text + token usage."""


class GeminiProvider(LLMProvider):
    """Official Google AI Gemini REST provider (GOOGLE_API_KEY)."""

    provider_name = "gemini"
    default_model = "gemini-2.5-flash"
    env_var = "GOOGLE_API_KEY"

    async def generate(self, system_prompt: str, user_prompt: str) -> LLMResponse:
        url = (
            f"https://generativelanguage.googleapis.com/v1beta/models/"
            f"{self.model}:generateContent"
        )
        payload = {
            "system_instruction": {"parts": [{"text": system_prompt}]},
            "contents": [{"role": "user", "parts": [{"text": user_prompt}]}],
        }
        async with self._http_client() as client:
            resp = await client.post(
                url,
                headers={"x-goog-api-key": self.api_key},
                json=payload,
            )
            if resp.is_error:
                raise _extract_provider_error(self.provider_name, resp)
            data = resp.json()

        candidates = data.get("candidates") or []
        parts = candidates[0].get("content", {}).get("parts", []) if candidates else []
        text = "\n".join(p.get("text", "") for p in parts if isinstance(p, dict)).strip()
        if not text:
            raise RuntimeError("Gemini returned an empty response.")
        return LLMResponse(
            text=text,
            model=self.model,
            provider=self.provider_name,
            usage=data.get("usageMetadata") or {},
        )


class OpenAIProvider(LLMProvider):
    """Official OpenAI Chat Completions provider (OPENAI_API_KEY)."""

    provider_name = "openai"
    default_model = "gpt-4o-mini"
    env_var = "OPENAI_API_KEY"
    base_url = "https://api.openai.com/v1/chat/completions"
    extra_headers: dict[str, str] = {}

    async def generate(self, system_prompt: str, user_prompt: str) -> LLMResponse:
        payload = {
            "model": self.model,
            "messages": [
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt},
            ],
        }
        headers = {
            "Authorization": f"Bearer {self.api_key}",
            "Content-Type": "application/json",
            **self.extra_headers,
        }
        async with self._http_client() as client:
            resp = await client.post(self.base_url, headers=headers, json=payload)
            if resp.is_error:
                raise _extract_provider_error(self.provider_name, resp)
            data = resp.json()

        choices = data.get("choices") or []
        text = (
            choices[0].get("message", {}).get("content", "").strip() if choices else ""
        )
        if not text:
            raise RuntimeError(f"{self.provider_name} returned an empty response.")
        return LLMResponse(
            text=text,
            model=data.get("model") or self.model,
            provider=self.provider_name,
            usage=data.get("usage") or {},
        )


class OpenRouterProvider(OpenAIProvider):
    """Unified OpenRouter API provider (OPENROUTER_API_KEY)."""

    provider_name = "openrouter"
    default_model = "google/gemini-2.5-flash"
    env_var = "OPENROUTER_API_KEY"
    base_url = "https://openrouter.ai/api/v1/chat/completions"
    extra_headers = {
        "HTTP-Referer": "https://willow-hq.local",
        "X-Title": "Willow Headquarters AI Office",
    }


class AnthropicProvider(LLMProvider):
    """Official Anthropic Messages API provider for Claude (ANTHROPIC_API_KEY)."""

    provider_name = "anthropic"
    default_model = "claude-sonnet-4-20250514"
    env_var = "ANTHROPIC_API_KEY"

    async def generate(self, system_prompt: str, user_prompt: str) -> LLMResponse:
        payload = {
            "model": self.model,
            "max_tokens": 2048,
            "system": system_prompt,
            "messages": [{"role": "user", "content": user_prompt}],
        }
        headers = {
            "x-api-key": self.api_key,
            "anthropic-version": "2023-06-01",
            "content-type": "application/json",
        }
        async with self._http_client() as client:
            resp = await client.post(
                "https://api.anthropic.com/v1/messages",
                headers=headers,
                json=payload,
            )
            if resp.is_error:
                raise _extract_provider_error(self.provider_name, resp)
            data = resp.json()

        blocks = data.get("content") or []
        text = "\n".join(
            block.get("text", "")
            for block in blocks
            if isinstance(block, dict) and block.get("type") == "text"
        ).strip()
        if not text:
            raise RuntimeError("Anthropic returned an empty response.")
        return LLMResponse(
            text=text,
            model=data.get("model") or self.model,
            provider=self.provider_name,
            usage=data.get("usage") or {},
        )


PROVIDER_REGISTRY: dict[str, type[LLMProvider]] = {
    "gemini": GeminiProvider,
    "openai": OpenAIProvider,
    "chatgpt": OpenAIProvider,
    "anthropic": AnthropicProvider,
    "claude": AnthropicProvider,
    "openrouter": OpenRouterProvider,
}


def create_provider(
    provider_name: str,
    *,
    model: str | None = None,
    api_key: str | None = None,
    transport: httpx.AsyncBaseTransport | None = None,
) -> LLMProvider:
    key = provider_name.strip().lower()
    provider_cls = PROVIDER_REGISTRY.get(key)
    if provider_cls is None:
        supported = ", ".join(sorted(PROVIDER_REGISTRY))
        raise ValueError(f"Unsupported provider '{provider_name}'. Supported: {supported}")
    return provider_cls(api_key=api_key, model=model, transport=transport)


def _summarize_text(text: str, max_len: int = 240) -> str:
    first_line = next((line.strip() for line in text.splitlines() if line.strip()), "")
    clean = first_line.lstrip("#*- ").strip()
    if len(clean) <= max_len:
        return clean or "Task completed."
    return clean[: max_len - 1].rstrip() + "…"


class LLMAgentWorker(BaseAgentAdapter):
    """Autonomous Floor 2 AI employee backed by any configured LLMProvider."""

    def __init__(
        self,
        config: AdapterConfig,
        provider: LLMProvider,
        *,
        system_prompt: str | None = None,
        client: WillowBackendClient | None = None,
    ) -> None:
        super().__init__(config, client=client)
        self.provider = provider
        self.system_prompt = system_prompt or (
            f"You are {config.display_name}, a {config.role} in the "
            f"{config.department_id} department at Willow Headquarters. "
            "Produce clear, accurate, actionable, concise markdown deliverables."
        )

    async def execute_task(
        self, task: Task, report_progress: ProgressCallback
    ) -> TaskExecutionResult:
        await report_progress(20, f"Analyzing task with {self.provider.provider_name}")
        prompt = (
            f"Task Title: {task.title}\n"
            f"Priority: {task.priority}\n\n"
            f"Details:\n{task.description or 'No additional details.'}"
        )

        await report_progress(50, f"Generating deliverable ({self.provider.model})")
        response = await self.provider.generate(self.system_prompt, prompt)

        await report_progress(90, "Finalizing output summary")
        return TaskExecutionResult(
            output_summary=_summarize_text(response.text),
            output_detail=response.text,
            metadata={
                "provider": response.provider,
                "model": response.model,
                "usage": response.usage,
            },
        )


def _build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        description="Run a modular Willow HQ AI worker backed by Gemini, OpenAI, Claude, or OpenRouter."
    )
    parser.add_argument(
        "--provider",
        required=True,
        choices=sorted(PROVIDER_REGISTRY.keys()),
        help="AI model provider",
    )
    parser.add_argument("--model", default=None, help="Optional model ID override")
    parser.add_argument("--id", dest="agent_id", default=None, help="Stable agent ID")
    parser.add_argument("--name", default=None, help="Display name")
    parser.add_argument("--role", default="AI Department Specialist", help="Employee role")
    parser.add_argument("--department", default="research", help="Target Floor 2 department")
    parser.add_argument("--workstation", default=None, help="Optional explicit workstation ID")
    parser.add_argument(
        "--capabilities",
        default="research,analysis,writing",
        help="Comma-separated capabilities",
    )
    parser.add_argument(
        "--backend-url",
        default=os.getenv("WILLOW_BACKEND_URL", "http://127.0.0.1:8000"),
        help="Willow HQ backend URL",
    )
    parser.add_argument(
        "--heartbeat-sec",
        type=float,
        default=15.0,
        help="Heartbeat interval in seconds",
    )
    parser.add_argument(
        "--no-graceful-disconnect",
        action="store_true",
        help="Skip graceful disconnect on Ctrl+C (for testing HealthMonitor timeout detection)",
    )
    parser.add_argument(
        "--smoke-test",
        action="store_true",
        help="Verify backend health + one live LLM test prompt, then exit cleanly",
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
    provider = create_provider(args.provider, model=args.model)
    display_name = args.name or f"Willow {provider.provider_name.title()} Specialist"
    department: DepartmentId = args.department
    capabilities = [c.strip() for c in args.capabilities.split(",") if c.strip()]

    if args.smoke_test:
        async with WillowBackendClient(
            base_url=args.backend_url,
            api_key=os.getenv("WILLOW_API_KEY") or None,
        ) as client:
            health = await client.health()
            logger.info(
                "Backend reachable: status=%s, availableFloor2Workstations=%s",
                health.get("status"),
                health.get("stats", {}).get("availableFloor2Workstations"),
            )
        reply = await provider.generate(
            f"You are {display_name} at Willow Headquarters.",
            "Reply with one concise sentence confirming you are online and ready for Floor 2 tasks.",
        )
        logger.info(
            "Provider smoke test OK (%s / %s): %s",
            reply.provider,
            reply.model,
            reply.text,
        )
        return

    config = AdapterConfig(
        agent_id=args.agent_id,
        display_name=display_name,
        role=args.role,
        description=f"Modular Python worker powered by {provider.provider_name} ({provider.model}).",
        department_id=department,
        workstation_id=args.workstation,
        runtime_type="python-worker",
        model_provider=provider.provider_name,
        model_id=provider.model,
        capabilities=capabilities,
        is_simulated=False,
        backend_url=args.backend_url,
        heartbeat_interval_sec=args.heartbeat_sec,
        graceful_disconnect_on_stop=not args.no_graceful_disconnect,
    )
    worker = LLMAgentWorker(config, provider)
    await worker.run_forever()


if __name__ == "__main__":
    asyncio.run(_main())
