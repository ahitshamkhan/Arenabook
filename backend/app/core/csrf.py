from collections.abc import Awaitable, Callable

from fastapi import Request, Response, status

from app.core.config import settings
from app.core.errors import error_response

UNSAFE_METHODS = {"POST", "PUT", "PATCH", "DELETE"}


async def csrf_protect(
    request: Request, call_next: Callable[[Request], Awaitable[Response]]
) -> Response:
    """Block changes sent from other websites, which would carry our cookie.

    Browsers send Origin on these requests. Tools like curl don't, and they
    can't be tricked into using a victim's cookie, so they are let through.
    """
    origin = request.headers.get("origin")
    if (
        request.method in UNSAFE_METHODS
        and origin is not None
        and origin not in settings.cors_origins
    ):
        return error_response(
            status.HTTP_403_FORBIDDEN,
            "FORBIDDEN",
            "Requests from this origin are not allowed.",
        )
    return await call_next(request)
