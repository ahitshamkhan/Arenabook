from datetime import UTC, datetime, timedelta

from fastapi import status
from sqlalchemy import func, select, update
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.errors import AppError
from app.core.security import hash_password, hash_token, new_token, verify_password
from app.modules.accounts.models import (
    EmailVerificationToken,
    LoginAttempt,
    User,
    UserSession,
)
from app.modules.accounts.schemas import LoginIn, RegisterIn, UpdateMeIn

VERIFICATION_TTL = timedelta(hours=24)
SESSION_TTL = timedelta(days=7)
MAX_FAILED_LOGINS = 5
FAILED_LOGIN_WINDOW = timedelta(minutes=15)
VERIFY_URL = "http://localhost:3000/verify-email?token="

# Checked when the email is unknown, so that login takes as long as it does for
# a real account and the timing doesn't reveal which emails exist.
_DUMMY_PASSWORD_HASH = hash_password("no account has this password")


def register(db: Session, data: RegisterIn) -> User:
    failed_rules = _failed_password_rules(data.password)
    if failed_rules:
        raise AppError(
            "WEAK_PASSWORD",
            "Choose a stronger password.",
            status.HTTP_422_UNPROCESSABLE_CONTENT,
            {"requirements": failed_rules},
        )
    if _find_user(db, data.email):
        raise _email_taken()

    user = User(
        full_name=data.full_name,
        email=data.email,
        phone=data.phone,
        password_hash=hash_password(data.password),
    )
    db.add(user)
    try:
        db.flush()
    except IntegrityError as exc:
        # Someone else registered this email between the check above and now.
        db.rollback()
        raise _email_taken() from exc

    raw_token = _add_verification_token(db, user)
    db.commit()
    _send_verification_link(raw_token)
    return user


def verify_email(db: Session, raw_token: str) -> User:
    now = datetime.now(UTC)
    token = db.scalar(
        select(EmailVerificationToken).where(
            EmailVerificationToken.token_hash == hash_token(raw_token),
            EmailVerificationToken.used_at.is_(None),
            EmailVerificationToken.expires_at > now,
        )
    )
    if token is None:
        raise AppError(
            "INVALID_TOKEN",
            "This verification link is invalid, has expired or was already used.",
            status.HTTP_400_BAD_REQUEST,
        )
    user = db.get_one(User, token.user_id)
    token.used_at = now
    user.email_verified_at = now
    db.commit()
    return user


def resend_verification(db: Session, email: str) -> None:
    user = _find_user(db, email)
    if user is None or user.email_verified:
        return  # Same answer either way, so callers can't probe for accounts.

    db.execute(
        update(EmailVerificationToken)
        .where(
            EmailVerificationToken.user_id == user.id,
            EmailVerificationToken.used_at.is_(None),
        )
        .values(used_at=datetime.now(UTC))
    )
    raw_token = _add_verification_token(db, user)
    db.commit()
    _send_verification_link(raw_token)


def login(db: Session, data: LoginIn) -> tuple[User, str]:
    """Return the user and the raw session token for the cookie."""
    if _recent_failed_logins(db, data.email) >= MAX_FAILED_LOGINS:
        raise AppError(
            "TOO_MANY_ATTEMPTS",
            "Too many sign-in attempts. Please wait 15 minutes and try again.",
            status.HTTP_429_TOO_MANY_REQUESTS,
        )

    user = _find_user(db, data.email)
    password_hash = user.password_hash if user else _DUMMY_PASSWORD_HASH
    password_ok = verify_password(data.password, password_hash)
    if user is None or not password_ok:
        _record_login_attempt(db, data.email, succeeded=False)
        # Commit before raising, or the failed attempt would be lost.
        db.commit()
        raise AppError(
            "INVALID_CREDENTIALS",
            "Incorrect email or password.",
            status.HTTP_401_UNAUTHORIZED,
        )
    if not user.email_verified:
        raise AppError(
            "EMAIL_NOT_VERIFIED",
            "Please verify your email before signing in.",
            status.HTTP_403_FORBIDDEN,
        )

    raw_token, token_hash = new_token()
    _record_login_attempt(db, data.email, succeeded=True)
    db.add(
        UserSession(
            user_id=user.id,
            token_hash=token_hash,
            expires_at=datetime.now(UTC) + SESSION_TTL,
        )
    )
    db.commit()
    return user, raw_token


def logout(db: Session, raw_token: str | None) -> None:
    if not raw_token:
        return
    db.execute(
        update(UserSession)
        .where(
            UserSession.token_hash == hash_token(raw_token),
            UserSession.revoked_at.is_(None),
        )
        .values(revoked_at=datetime.now(UTC))
    )
    db.commit()


def update_profile(db: Session, user: User, data: UpdateMeIn) -> User:
    if data.full_name is not None:
        user.full_name = data.full_name
    if data.phone is not None:
        user.phone = data.phone
    db.commit()
    return user


def _failed_password_rules(password: str) -> list[str]:
    rules = [
        ("At least 8 characters", len(password) >= 8),
        ("At least one uppercase letter", any(c.isupper() for c in password)),
        ("At least one lowercase letter", any(c.islower() for c in password)),
        ("At least one number", any(c.isdigit() for c in password)),
    ]
    return [text for text, passed in rules if not passed]


def _email_taken() -> AppError:
    return AppError(
        "EMAIL_TAKEN",
        "An account with this email already exists.",
        status.HTTP_409_CONFLICT,
    )


def _find_user(db: Session, email: str) -> User | None:
    return db.scalar(select(User).where(User.email == email))


def _record_login_attempt(db: Session, email: str, *, succeeded: bool) -> None:
    # The time is set here, not by the database, whose now() stays the same for a
    # whole transaction. The failure count depends on the order of attempts.
    db.add(
        LoginAttempt(email=email, succeeded=succeeded, attempted_at=datetime.now(UTC))
    )


def _recent_failed_logins(db: Session, email: str) -> int:
    """Failures in the last 15 minutes, starting over after a successful login."""
    since = datetime.now(UTC) - FAILED_LOGIN_WINDOW
    last_success = db.scalar(
        select(func.max(LoginAttempt.attempted_at)).where(
            LoginAttempt.email == email, LoginAttempt.succeeded.is_(True)
        )
    )
    if last_success is not None:
        since = max(since, last_success)

    count = db.scalar(
        select(func.count())
        .select_from(LoginAttempt)
        .where(
            LoginAttempt.email == email,
            LoginAttempt.succeeded.is_(False),
            LoginAttempt.attempted_at > since,
        )
    )
    return count or 0


def _add_verification_token(db: Session, user: User) -> str:
    raw_token, token_hash = new_token()
    db.add(
        EmailVerificationToken(
            user_id=user.id,
            token_hash=token_hash,
            expires_at=datetime.now(UTC) + VERIFICATION_TTL,
        )
    )
    return raw_token


def _send_verification_link(raw_token: str) -> None:
    # Stands in for a real email (see the contract's dev note).
    print(f"VERIFY: {VERIFY_URL}{raw_token}", flush=True)
