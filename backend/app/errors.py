"""Domain exceptions mapped cleanly to HTTP responses."""

from __future__ import annotations


class WillowError(Exception):
    """Base error for Willow HQ backend domain failures."""

    status_code: int = 400

    def __init__(self, message: str, *, code: str = "willow_error") -> None:
        super().__init__(message)
        self.message = message
        self.code = code


class NotFoundError(WillowError):
    """Raised when a requested agent, task, or workstation does not exist."""

    status_code = 404

    def __init__(self, message: str, *, code: str = "not_found") -> None:
        super().__init__(message, code=code)


class ConflictError(WillowError):
    """Raised on workstation double-booking or invalid state transitions."""

    status_code = 409

    def __init__(self, message: str, *, code: str = "conflict") -> None:
        super().__init__(message, code=code)


class BadRequestError(WillowError):
    """Raised when caller supplies an invalid domain argument."""

    status_code = 400

    def __init__(self, message: str, *, code: str = "bad_request") -> None:
        super().__init__(message, code=code)
