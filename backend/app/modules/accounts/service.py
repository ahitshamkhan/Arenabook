import hmac
import math
from datetime import UTC, datetime, timedelta

from fastapi import BackgroundTasks, status
from sqlalchemy import func, select, update
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.email import send_email
from app.core.errors import AppError
from app.core.security import (
    hash_code,
    hash_password,
    hash_token,
    new_code,
    new_token,
    verify_password,
)
from app.modules.accounts.emails import VERIFICATION_SUBJECT, verification_email
from app.modules.accounts.models import (
    EmailVerificationToken,
    LoginAttempt,
    User,
    UserSession,
    VerificationKind,
    VerificationResend,
)
from app.modules.accounts.schemas import LoginIn, RegisterIn, UpdateMeIn

VERIFICATION_TTL = timedelta(hours=24)
CODE_TTL = timedelta(minutes=10)
MAX_CODE_ATTEMPTS = 5
MAX_RESENDS = 5
RESEND_WINDOW = timedelta(hours=1)
SESSION_TTL = timedelta(days=7)
MAX_FAILED_LOGINS = 5
FAILED_LOGIN_WINDOW = timedelta(minutes=15)

# Checked when the email is unknown, so that login takes as long as it does for
# a real account and the timing doesn't reveal which emails exist.
_DUMMY_PASSWORD_HASH = hash_password("no account has this password")


def register(db: Session, data: RegisterIn, background: BackgroundTasks) -> User:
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
    code = _add_verification_code(db, user)
    db.commit()
    _send_verification(background, user.email, raw_token, code)
    return user


def verify_email(db: Session, raw_token: str) -> User:
    now = datetime.now(UTC)
    token = db.scalar(
        select(EmailVerificationToken).where(
            EmailVerificationToken.kind == VerificationKind.LINK,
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


def verify_email_code(db: Session, email: str, code: str) -> User:
    now = datetime.now(UTC)
    sent_hash = hash_code(email, code)
    # Locked, so guesses sent at the same time are counted one after another.
    user = _find_user(db, email, lock=True)
    if user is None:
        raise _invalid_code()
    active = db.scalar(
        select(EmailVerificationToken).where(
            EmailVerificationToken.user_id == user.id,
            EmailVerificationToken.kind == VerificationKind.CODE,
            EmailVerificationToken.used_at.is_(None),
            EmailVerificationToken.expires_at > now,
        )
    )
    if active is None:
        raise _invalid_code()

    if not hmac.compare_digest(active.token_hash, sent_hash):
        active.attempts += 1
        out_of_attempts = active.attempts >= MAX_CODE_ATTEMPTS
        if out_of_attempts:
            active.used_at = now
        # Commit before raising, or the wrong guess would not be counted.
        db.commit()
        if out_of_attempts:
            raise AppError(
                "TOO_MANY_ATTEMPTS",
                "Too many incorrect codes. Please request a new one.",
                status.HTTP_429_TOO_MANY_REQUESTS,
            )
        raise _invalid_code()

    active.used_at = now
    user.email_verified_at = now
    db.commit()
    return user


def resend_verification(
    db: Session, email: str, background: BackgroundTasks
) -> None:
    _count_resend(db, email)
    # Locked, so this waits for any code check in progress for the same user.
    user = _find_user(db, email, lock=True)
    if user is None or user.email_verified:
        db.commit()  # Keeps the resend count.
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
    code = _add_verification_code(db, user)
    db.commit()
    _send_verification(background, user.email, raw_token, code)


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


def _invalid_code() -> AppError:
    # One answer for every case, so it never reveals whether the email exists.
    return AppError(
        "INVALID_CODE",
        "This code is incorrect or has expired.",
        status.HTTP_400_BAD_REQUEST,
    )


def _find_user(db: Session, email: str, *, lock: bool = False) -> User | None:
    """With lock=True, other requests that lock this user wait for our commit."""
    query = select(User).where(User.email == email)
    return db.scalar(query.with_for_update() if lock else query)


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


def _count_resend(db: Session, email: str) -> None:
    """Record this request, or raise 429 if the email is over the limit.

    Runs before looking for the user, so every email is treated the same.
    """
    # One resend per email at a time until we commit, so parallel requests can't
    # slip past the limit. A row lock won't do: unknown emails have no row.
    db.execute(select(func.pg_advisory_xact_lock(func.hashtextextended(email, 0))))
    now = datetime.now(UTC)
    recent = db.scalars(
        select(VerificationResend.requested_at)
        .where(
            VerificationResend.email == email,
            VerificationResend.requested_at > now - RESEND_WINDOW,
        )
        .order_by(VerificationResend.requested_at)
    ).all()
    if len(recent) >= MAX_RESENDS:
        # A place frees up when the oldest request leaves the window.
        wait = recent[0] + RESEND_WINDOW - now
        raise AppError(
            "TOO_MANY_ATTEMPTS",
            "Too many verification emails requested. Please try again later.",
            status.HTTP_429_TOO_MANY_REQUESTS,
            {"retry_after_seconds": math.ceil(wait.total_seconds())},
        )
    db.add(VerificationResend(email=email, requested_at=now))


def _add_verification_token(db: Session, user: User) -> str:
    raw_token, token_hash = new_token()
    db.add(
        EmailVerificationToken(
            user_id=user.id,
            kind=VerificationKind.LINK,
            token_hash=token_hash,
            expires_at=datetime.now(UTC) + VERIFICATION_TTL,
        )
    )
    return raw_token


def _add_verification_code(db: Session, user: User) -> str:
    code, code_hash = new_code(user.email)
    # token_hash is unique, and a user can draw the same 6 digits twice.
    while db.scalar(
        select(EmailVerificationToken.id).where(
            EmailVerificationToken.token_hash == code_hash
        )
    ):
        code, code_hash = new_code(user.email)
    db.add(
        EmailVerificationToken(
            user_id=user.id,
            kind=VerificationKind.CODE,
            token_hash=code_hash,
            expires_at=datetime.now(UTC) + CODE_TTL,
        )
    )
    return code


def _send_verification(
    background: BackgroundTasks, email: str, raw_token: str, code: str
) -> None:
    link = f"{settings.frontend_url.rstrip('/')}/verify-email?token={raw_token}"
    if settings.is_development:
        # Lets sign-up work without email settings. Never in production, where
        # anyone who can read the logs could use these.
        print(f"VERIFY: {link}", flush=True)
        print(f"OTP for {email}: {code}", flush=True)

    valid_minutes = int(CODE_TTL.total_seconds() // 60)
    text, html = verification_email(code, link, valid_minutes)
    # Runs after the response is sent, so a slow mail server delays nobody.
    background.add_task(send_email, email, VERIFICATION_SUBJECT, text, html)
