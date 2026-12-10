"""Login checks for routes: use CurrentUser or AdminUser as a parameter type."""

from datetime import UTC, datetime
from typing import Annotated

from fastapi import Depends, Request, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.db import get_db
from app.core.errors import AppError
from app.core.security import hash_token
from app.modules.accounts.models import Role, User, UserSession

SESSION_COOKIE = "arenabook_session"


def current_user(request: Request, db: Annotated[Session, Depends(get_db)]) -> User:
    raw_token = request.cookies.get(SESSION_COOKIE)
    user = None
    if raw_token:
        user = db.scalar(
            select(User)
            .join(UserSession, UserSession.user_id == User.id)
            .where(
                UserSession.token_hash == hash_token(raw_token),
                UserSession.revoked_at.is_(None),
                UserSession.expires_at > datetime.now(UTC),
            )
        )
    if user is None:
        raise AppError(
            "NOT_AUTHENTICATED",
            "Please sign in to continue.",
            status.HTTP_401_UNAUTHORIZED,
        )
    return user


CurrentUser = Annotated[User, Depends(current_user)]


def require_admin(user: CurrentUser) -> User:
    if user.role != Role.ADMIN:
        raise AppError(
            "FORBIDDEN",
            "You don't have permission to do this.",
            status.HTTP_403_FORBIDDEN,
        )
    return user


AdminUser = Annotated[User, Depends(require_admin)]
