"""Optional shared API key guard for remote LAN / Tailscale worker calls.

When WILLOW_API_KEY is unset (default in local development), requests are
permitted without credentials. When configured, mutating worker/management
routes verify either `X-Willow-API-Key` or `Authorization: Bearer <key>`
using constant-time comparison.
"""

from __future__ import annotations

import hmac

from fastapi import Header, HTTPException, Request, status


async def verify_api_key(
    request: Request,
    x_willow_api_key: str | None = Header(default=None, alias="X-Willow-API-Key"),
    authorization: str | None = Header(default=None, alias="Authorization"),
) -> None:
    expected: str | None = request.app.state.settings.api_key
    if not expected:
        return

    provided = x_willow_api_key
    if not provided and authorization:
        scheme, _, token = authorization.partition(" ")
        if scheme.lower() == "bearer" and token.strip():
            provided = token.strip()

    if not provided or not hmac.compare_digest(provided, expected):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or missing Willow API key.",
        )
