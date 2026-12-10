import logging
from typing import Any

from fastapi import FastAPI, Request, status
from fastapi.encoders import jsonable_encoder
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException as StarletteHTTPException

logger = logging.getLogger(__name__)


class AppError(Exception):
    """Raise this from app code for an expected, client-facing error."""

    def __init__(
        self,
        code: str,
        message: str,
        status_code: int = status.HTTP_400_BAD_REQUEST,
        details: dict[str, Any] = {},  # noqa: B006 - copied below, never mutated
    ) -> None:
        super().__init__(message)
        self.code = code
        self.message = message
        self.status_code = status_code
        # Copy so one error's details can never leak into the shared default.
        self.details: dict[str, Any] = dict(details)


def error_response(
    status_code: int,
    code: str,
    message: str,
    details: dict[str, Any] = {},  # noqa: B006 - only read, never mutated
    headers: dict[str, str] | None = None,
) -> JSONResponse:
    # ADR-003: "details" is always an object (never null), so clients can read
    # error.details.x without a null check.
    return JSONResponse(
        status_code=status_code,
        content={
            "error": {
                "code": code,
                "message": message,
                "details": jsonable_encoder(details),
            }
        },
        headers=headers,
    )


async def app_error_handler(request: Request, exc: AppError) -> JSONResponse:
    return error_response(exc.status_code, exc.code, exc.message, exc.details)


async def validation_error_handler(
    request: Request, exc: RequestValidationError
) -> JSONResponse:
    # Never return "input" or "ctx": they repeat what was sent, passwords included.
    errors = [
        {"loc": error["loc"], "msg": error["msg"], "type": error["type"]}
        for error in exc.errors()
    ]
    return error_response(
        status.HTTP_422_UNPROCESSABLE_CONTENT,
        "VALIDATION_ERROR",
        "Request validation failed.",
        {"errors": errors},
    )


async def http_error_handler(
    request: Request, exc: StarletteHTTPException
) -> JSONResponse:
    is_not_found = exc.status_code == status.HTTP_404_NOT_FOUND
    return error_response(
        exc.status_code,
        "NOT_FOUND" if is_not_found else "HTTP_ERROR",
        exc.detail,
        details={},
        headers=getattr(exc, "headers", None),
    )


async def unhandled_error_handler(request: Request, exc: Exception) -> JSONResponse:
    logger.exception("Unhandled error on %s %s", request.method, request.url.path)
    return error_response(
        status.HTTP_500_INTERNAL_SERVER_ERROR,
        "INTERNAL_ERROR",
        "An unexpected error occurred.",
        details={},
    )


def register_error_handlers(app: FastAPI) -> None:
    # app.exception_handler(...) accepts handlers typed for a specific exception
    # class; add_exception_handler's type hints only accept `Exception`.
    app.exception_handler(AppError)(app_error_handler)
    app.exception_handler(RequestValidationError)(validation_error_handler)
    app.exception_handler(StarletteHTTPException)(http_error_handler)
    app.exception_handler(Exception)(unhandled_error_handler)
