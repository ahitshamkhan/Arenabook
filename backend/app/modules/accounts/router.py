from typing import Annotated

from fastapi import APIRouter, BackgroundTasks, Depends, Request, Response, status
from sqlalchemy.orm import Session

from app.core.auth import SESSION_COOKIE, CurrentUser
from app.core.config import settings
from app.core.db import get_db
from app.modules.accounts import service
from app.modules.accounts.models import User
from app.modules.accounts.schemas import (
    LoginIn,
    RegisterIn,
    ResendVerificationIn,
    UpdateMeIn,
    UserOut,
    VerifyEmailIn,
)

router = APIRouter(prefix="/auth", tags=["auth"])

Db = Annotated[Session, Depends(get_db)]


@router.post("/register", status_code=status.HTTP_201_CREATED, response_model=UserOut)
def register(data: RegisterIn, db: Db, background: BackgroundTasks) -> User:
    return service.register(db, data, background)


@router.post("/verify-email", response_model=UserOut)
def verify_email(data: VerifyEmailIn, db: Db) -> User:
    if data.email is not None and data.code is not None:
        return service.verify_email_code(db, data.email, data.code)
    assert data.token is not None  # VerifyEmailIn allows only these two ways.
    return service.verify_email(db, data.token)


@router.post("/resend-verification", status_code=status.HTTP_204_NO_CONTENT)
def resend_verification(
    data: ResendVerificationIn, db: Db, background: BackgroundTasks
) -> None:
    service.resend_verification(db, data.email, background)


@router.post("/login", response_model=UserOut)
def login(data: LoginIn, response: Response, db: Db) -> User:
    user, raw_token = service.login(db, data)
    response.set_cookie(
        SESSION_COOKIE,
        raw_token,
        max_age=int(service.SESSION_TTL.total_seconds()),
        path="/",
        httponly=True,
        samesite="lax",
        secure=settings.cookie_secure,
    )
    return user


@router.post("/logout", status_code=status.HTTP_204_NO_CONTENT)
def logout(request: Request, response: Response, db: Db) -> None:
    service.logout(db, request.cookies.get(SESSION_COOKIE))
    response.delete_cookie(
        SESSION_COOKIE,
        path="/",
        httponly=True,
        samesite="lax",
        secure=settings.cookie_secure,
    )


@router.get("/me", response_model=UserOut)
def get_me(user: CurrentUser) -> User:
    return user


@router.patch("/me", response_model=UserOut)
def update_me(data: UpdateMeIn, user: CurrentUser, db: Db) -> User:
    return service.update_profile(db, user, data)
