import hashlib
import hmac
import re
import secrets
from collections.abc import Callable
from datetime import UTC, datetime, timedelta

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient
from sqlalchemy import func, select, update
from sqlalchemy.orm import Session

from app.core.auth import SESSION_COOKIE, AdminUser
from app.core.config import settings
from app.core.db import get_db
from app.core.errors import register_error_handlers
from app.core.security import hash_password, hash_token
from app.modules.accounts import service
from app.modules.accounts.models import (
    EmailVerificationToken,
    LoginAttempt,
    Role,
    User,
    UserSession,
    VerificationKind,
    VerificationResend,
)

AUTH = "/api/v1/auth"
EMAIL = "sara@example.com"
PASSWORD = "Strong123"
REGISTER_BODY = {
    "full_name": "Sara Ahmed",
    "email": EMAIL,
    "phone": "+923001234567",
    "password": PASSWORD,
}
LOGIN_BODY = {"email": EMAIL, "password": PASSWORD}

MakeUser = Callable[..., User]


@pytest.fixture
def make_user(db: Session) -> MakeUser:
    def _make_user(
        email: str = EMAIL, role: Role = Role.USER, verified: bool = True
    ) -> User:
        user = User(
            full_name="Sara Ahmed",
            email=email,
            phone="+923001234567",
            password_hash=hash_password(PASSWORD),
            role=role,
            email_verified_at=datetime.now(UTC) if verified else None,
        )
        db.add(user)
        db.commit()
        return user

    return _make_user


def assert_error(response, status_code: int, code: str) -> dict:
    assert response.status_code == status_code, response.text
    error = response.json()["error"]
    assert set(error) == {"code", "message", "details"}
    assert error["code"] == code
    return error


def printed_token(capsys: pytest.CaptureFixture[str]) -> str:
    """The token from the one link printed since the last call."""
    links = re.findall(
        r"^VERIFY: http://localhost:3000/verify-email\?token=(\S+)$",
        capsys.readouterr().out,
        re.MULTILINE,
    )
    assert len(links) == 1
    return links[0]


def printed_code(capsys: pytest.CaptureFixture[str], email: str = EMAIL) -> str:
    """The code from the one OTP line printed since the last call."""
    codes = re.findall(
        rf"^OTP for {re.escape(email)}: (\d{{6}})$", capsys.readouterr().out, re.MULTILINE
    )
    assert len(codes) == 1
    return codes[0]


def wrong(code: str) -> str:
    return "000000" if code != "000000" else "000001"


def send_code(client: TestClient, code: str, email: str = EMAIL):
    return client.post(f"{AUTH}/verify-email", json={"email": email, "code": code})


def fail_login(client: TestClient, times: int) -> None:
    for _ in range(times):
        response = client.post(f"{AUTH}/login", json={**LOGIN_BODY, "password": "x"})
        assert_error(response, 401, "INVALID_CREDENTIALS")


# --- full flow ---


def test_full_flow(client: TestClient, capsys: pytest.CaptureFixture[str]) -> None:
    assert client.post(f"{AUTH}/register", json=REGISTER_BODY).status_code == 201
    token = printed_token(capsys)

    verified = client.post(f"{AUTH}/verify-email", json={"token": token})
    assert verified.status_code == 200
    assert verified.json()["email_verified"] is True
    # Verifying the email does not log the user in.
    assert_error(client.get(f"{AUTH}/me"), 401, "NOT_AUTHENTICATED")

    logged_in = client.post(f"{AUTH}/login", json=LOGIN_BODY)
    assert logged_in.status_code == 200
    me = client.get(f"{AUTH}/me")
    assert me.status_code == 200
    assert me.json() == logged_in.json() == verified.json()

    assert client.post(f"{AUTH}/logout").status_code == 204
    assert_error(client.get(f"{AUTH}/me"), 401, "NOT_AUTHENTICATED")


# --- register ---


def test_register_returns_contract_user(client: TestClient, db: Session) -> None:
    response = client.post(
        f"{AUTH}/register", json={**REGISTER_BODY, "email": "Sara@Example.COM"}
    )

    assert response.status_code == 201
    body = response.json()
    user = db.scalars(select(User)).one()
    assert body == {
        "id": str(user.id),
        "full_name": "Sara Ahmed",
        "email": EMAIL,
        "phone": "+923001234567",
        "role": "USER",
        "email_verified": False,
        "created_at": body["created_at"],
    }
    assert body["created_at"].endswith("Z")
    assert datetime.fromisoformat(body["created_at"]) == user.created_at
    assert user.password_hash.startswith("$argon2")


def test_register_stores_hashed_token_for_24_hours(
    client: TestClient, db: Session, capsys: pytest.CaptureFixture[str]
) -> None:
    client.post(f"{AUTH}/register", json=REGISTER_BODY)

    token = db.scalars(
        select(EmailVerificationToken).where(
            EmailVerificationToken.kind == VerificationKind.LINK
        )
    ).one()
    assert token.token_hash == hash_token(printed_token(capsys))
    remaining = token.expires_at - datetime.now(UTC)
    assert timedelta(hours=23, minutes=59) < remaining <= timedelta(hours=24)


def test_register_cannot_choose_admin_role(client: TestClient) -> None:
    response = client.post(f"{AUTH}/register", json={**REGISTER_BODY, "role": "ADMIN"})

    assert response.json()["role"] == "USER"


@pytest.mark.parametrize(
    ("password", "requirements"),
    [
        ("Short1", ["At least 8 characters"]),
        ("lowercase1", ["At least one uppercase letter"]),
        ("UPPERCASE1", ["At least one lowercase letter"]),
        ("NoDigitsHere", ["At least one number"]),
        (
            "",
            [
                "At least 8 characters",
                "At least one uppercase letter",
                "At least one lowercase letter",
                "At least one number",
            ],
        ),
    ],
)
def test_register_weak_password(
    client: TestClient, password: str, requirements: list[str]
) -> None:
    response = client.post(
        f"{AUTH}/register", json={**REGISTER_BODY, "password": password}
    )

    error = assert_error(response, 422, "WEAK_PASSWORD")
    assert error["details"] == {"requirements": requirements}


def test_register_email_taken_ignores_case(
    client: TestClient, make_user: MakeUser
) -> None:
    make_user()

    response = client.post(
        f"{AUTH}/register", json={**REGISTER_BODY, "email": EMAIL.upper()}
    )

    assert_error(response, 409, "EMAIL_TAKEN")


def test_register_weak_password_is_checked_before_email_taken(
    client: TestClient, make_user: MakeUser
) -> None:
    make_user()

    response = client.post(f"{AUTH}/register", json={**REGISTER_BODY, "password": "x"})

    assert_error(response, 422, "WEAK_PASSWORD")


def test_register_email_taken_by_a_simultaneous_request(
    client: TestClient, make_user: MakeUser, monkeypatch: pytest.MonkeyPatch
) -> None:
    make_user()
    # The first check sees nothing, so only the database's unique rule catches it.
    monkeypatch.setattr(service, "_find_user", lambda db, email: None)

    response = client.post(f"{AUTH}/register", json=REGISTER_BODY)

    assert_error(response, 409, "EMAIL_TAKEN")


@pytest.mark.parametrize(
    ("field", "value"),
    [
        ("phone", "03001234567"),
        ("phone", "+1234567"),
        ("phone", "+1234567890123456"),
        ("phone", "+92 300 1234567"),
        ("email", "not-an-email"),
        ("full_name", "   "),
    ],
)
def test_register_invalid_field(client: TestClient, field: str, value: str) -> None:
    response = client.post(f"{AUTH}/register", json={**REGISTER_BODY, field: value})

    error = assert_error(response, 422, "VALIDATION_ERROR")
    assert [e["loc"] for e in error["details"]["errors"]] == [["body", field]]


@pytest.mark.parametrize(
    "body",
    [
        # A missing field: FastAPI's "input" would be the whole body.
        {"full_name": "Sara Ahmed", "email": EMAIL, "password": "Sup3rSecret"},
        # A wrong type: "input" would be the password itself.
        {**REGISTER_BODY, "password": ["Sup3rSecret"]},
        # A custom rule.
        {**REGISTER_BODY, "password": "Sup3rSecret", "phone": "0300"},
    ],
    ids=["missing-field", "wrong-type", "bad-phone"],
)
def test_register_422_never_contains_the_password(
    client: TestClient, body: dict
) -> None:
    response = client.post(f"{AUTH}/register", json=body)

    error = assert_error(response, 422, "VALIDATION_ERROR")
    assert "Sup3rSecret" not in response.text
    assert error["details"]["errors"]
    for item in error["details"]["errors"]:
        assert set(item) == {"loc", "msg", "type"}


@pytest.mark.parametrize("phone", ["+12345678", "+123456789012345"])
def test_register_accepts_shortest_and_longest_phone(
    client: TestClient, phone: str
) -> None:
    response = client.post(f"{AUTH}/register", json={**REGISTER_BODY, "phone": phone})

    assert response.status_code == 201


# --- verify-email ---


def test_verify_unknown_token(client: TestClient) -> None:
    response = client.post(f"{AUTH}/verify-email", json={"token": "nope"})

    assert_error(response, 400, "INVALID_TOKEN")


def test_verify_used_token(
    client: TestClient, capsys: pytest.CaptureFixture[str]
) -> None:
    client.post(f"{AUTH}/register", json=REGISTER_BODY)
    body = {"token": printed_token(capsys)}
    assert client.post(f"{AUTH}/verify-email", json=body).status_code == 200

    assert_error(client.post(f"{AUTH}/verify-email", json=body), 400, "INVALID_TOKEN")


def test_verify_expired_token(
    client: TestClient, db: Session, capsys: pytest.CaptureFixture[str]
) -> None:
    client.post(f"{AUTH}/register", json=REGISTER_BODY)
    db.execute(update(EmailVerificationToken).values(expires_at=datetime.now(UTC)))
    db.commit()

    response = client.post(
        f"{AUTH}/verify-email", json={"token": printed_token(capsys)}
    )

    assert_error(response, 400, "INVALID_TOKEN")
    assert db.scalars(select(User)).one().email_verified is False


def test_verify_token_still_works_after_a_code_was_sent(
    client: TestClient, db: Session, capsys: pytest.CaptureFixture[str]
) -> None:
    client.post(f"{AUTH}/register", json=REGISTER_BODY)

    response = client.post(
        f"{AUTH}/verify-email", json={"token": printed_token(capsys)}
    )

    assert response.status_code == 200
    assert response.json()["email_verified"] is True


# --- verify-email with a code ---


def test_code_verifies_the_email_once_and_does_not_log_in(
    client: TestClient, capsys: pytest.CaptureFixture[str]
) -> None:
    registered = client.post(f"{AUTH}/register", json=REGISTER_BODY).json()
    code = printed_code(capsys)

    response = send_code(client, code, email=EMAIL.upper())

    assert response.status_code == 200
    assert response.json() == {**registered, "email_verified": True}
    assert_error(client.get(f"{AUTH}/me"), 401, "NOT_AUTHENTICATED")
    assert client.post(f"{AUTH}/login", json=LOGIN_BODY).status_code == 200
    assert_error(send_code(client, code), 400, "INVALID_CODE")


def test_code_still_works_after_four_wrong_guesses(
    client: TestClient, db: Session, capsys: pytest.CaptureFixture[str]
) -> None:
    client.post(f"{AUTH}/register", json=REGISTER_BODY)
    code = printed_code(capsys)

    for _ in range(4):
        assert_error(send_code(client, wrong(code)), 400, "INVALID_CODE")

    assert db.scalars(select(User)).one().email_verified is False
    assert send_code(client, code).status_code == 200


def test_fifth_wrong_code_blocks_even_the_right_one(
    client: TestClient, db: Session, capsys: pytest.CaptureFixture[str]
) -> None:
    client.post(f"{AUTH}/register", json=REGISTER_BODY)
    code = printed_code(capsys)

    for _ in range(4):
        assert_error(send_code(client, wrong(code)), 400, "INVALID_CODE")
    assert_error(send_code(client, wrong(code)), 429, "TOO_MANY_ATTEMPTS")

    assert_error(send_code(client, code), 400, "INVALID_CODE")
    assert db.scalars(select(User)).one().email_verified is False
    # A new code starts with a fresh set of guesses.
    client.post(f"{AUTH}/resend-verification", json={"email": EMAIL})
    assert send_code(client, printed_code(capsys)).status_code == 200


def test_expired_code(
    client: TestClient, db: Session, capsys: pytest.CaptureFixture[str]
) -> None:
    client.post(f"{AUTH}/register", json=REGISTER_BODY)
    db.execute(update(EmailVerificationToken).values(expires_at=datetime.now(UTC)))
    db.commit()

    assert_error(send_code(client, printed_code(capsys)), 400, "INVALID_CODE")


def test_resend_invalidates_the_old_code(
    client: TestClient, capsys: pytest.CaptureFixture[str]
) -> None:
    client.post(f"{AUTH}/register", json=REGISTER_BODY)
    old_code = printed_code(capsys)
    client.post(f"{AUTH}/resend-verification", json={"email": EMAIL})
    new_code = printed_code(capsys)

    assert_error(send_code(client, old_code), 400, "INVALID_CODE")
    assert send_code(client, new_code).status_code == 200


def test_resend_never_repeats_an_earlier_code(
    client: TestClient,
    monkeypatch: pytest.MonkeyPatch,
    capsys: pytest.CaptureFixture[str],
) -> None:
    # The second draw repeats the first, which would break the unique token_hash.
    draws = iter([42, 42, 7])
    monkeypatch.setattr(secrets, "randbelow", lambda limit: next(draws))

    client.post(f"{AUTH}/register", json=REGISTER_BODY)
    assert printed_code(capsys) == "000042"
    response = client.post(f"{AUTH}/resend-verification", json={"email": EMAIL})

    assert response.status_code == 204
    assert printed_code(capsys) == "000007"


def test_code_for_unknown_email_looks_like_a_wrong_code(
    client: TestClient, capsys: pytest.CaptureFixture[str]
) -> None:
    client.post(f"{AUTH}/register", json=REGISTER_BODY)
    code = printed_code(capsys)

    unknown = send_code(client, code, email="nobody@example.com")

    assert_error(unknown, 400, "INVALID_CODE")
    assert unknown.json() == send_code(client, wrong(code)).json()


def test_code_is_stored_only_as_hmac_for_10_minutes(
    client: TestClient, db: Session, capsys: pytest.CaptureFixture[str]
) -> None:
    client.post(f"{AUTH}/register", json=REGISTER_BODY)
    code = printed_code(capsys)

    row = db.scalars(
        select(EmailVerificationToken).where(
            EmailVerificationToken.kind == VerificationKind.CODE
        )
    ).one()
    expected = hmac.new(
        settings.secret_key.encode(), f"{EMAIL}{code}".encode(), hashlib.sha256
    ).hexdigest()
    assert row.token_hash == expected
    assert code not in [
        str(getattr(row, column.key)) for column in row.__table__.columns
    ]
    remaining = row.expires_at - datetime.now(UTC)
    assert timedelta(minutes=9) < remaining <= timedelta(minutes=10)


@pytest.mark.parametrize(
    "body",
    [
        {},
        {"email": EMAIL},
        {"code": "123456"},
        {"token": "abc", "email": EMAIL, "code": "123456"},
    ],
    ids=["nothing", "email-only", "code-only", "both-ways"],
)
def test_verify_needs_a_token_or_an_email_and_code(
    client: TestClient, body: dict
) -> None:
    response = client.post(f"{AUTH}/verify-email", json=body)

    assert_error(response, 422, "VALIDATION_ERROR")


# --- resend-verification ---


def test_resend_replaces_the_old_token(
    client: TestClient, capsys: pytest.CaptureFixture[str]
) -> None:
    client.post(f"{AUTH}/register", json=REGISTER_BODY)
    old_token = printed_token(capsys)

    response = client.post(f"{AUTH}/resend-verification", json={"email": EMAIL})
    assert response.status_code == 204
    new_token = printed_token(capsys)

    old = client.post(f"{AUTH}/verify-email", json={"token": old_token})
    assert_error(old, 400, "INVALID_TOKEN")
    new = client.post(f"{AUTH}/verify-email", json={"token": new_token})
    assert new.status_code == 200


@pytest.mark.parametrize("email", ["nobody@example.com", EMAIL])
def test_resend_does_nothing_for_unknown_or_verified_email(
    client: TestClient,
    db: Session,
    make_user: MakeUser,
    capsys: pytest.CaptureFixture[str],
    email: str,
) -> None:
    make_user(verified=True)

    response = client.post(f"{AUTH}/resend-verification", json={"email": email})

    assert response.status_code == 204
    assert capsys.readouterr().out == ""
    assert db.scalar(select(func.count()).select_from(EmailVerificationToken)) == 0


def resend(client: TestClient, email: str = EMAIL):
    return client.post(f"{AUTH}/resend-verification", json={"email": email})


@pytest.mark.parametrize("account", ["none", "unverified", "verified"])
def test_resend_limit_is_the_same_for_every_email(
    client: TestClient, make_user: MakeUser, account: str
) -> None:
    if account != "none":
        make_user(verified=account == "verified")

    for _ in range(5):
        assert resend(client).status_code == 204
    # Changing the case doesn't get around it.
    error = assert_error(resend(client, EMAIL.upper()), 429, "TOO_MANY_ATTEMPTS")

    assert set(error["details"]) == {"retry_after_seconds"}
    assert 3500 < error["details"]["retry_after_seconds"] <= 3600
    assert resend(client, "other@example.com").status_code == 204


def test_resend_over_the_limit_sends_nothing_and_keeps_the_last_code(
    client: TestClient, make_user: MakeUser, capsys: pytest.CaptureFixture[str]
) -> None:
    make_user(verified=False)
    for _ in range(4):
        resend(client)
    capsys.readouterr()
    resend(client)
    last_code = printed_code(capsys)

    assert_error(resend(client), 429, "TOO_MANY_ATTEMPTS")

    assert capsys.readouterr().out == ""
    assert send_code(client, last_code).status_code == 200


def test_resend_allowed_again_once_the_oldest_request_is_an_hour_old(
    client: TestClient, db: Session
) -> None:
    for _ in range(5):
        resend(client)
    oldest = db.scalars(
        select(VerificationResend).order_by(VerificationResend.requested_at)
    ).first()
    assert oldest is not None

    oldest.requested_at = datetime.now(UTC) - timedelta(minutes=50)
    db.commit()
    error = assert_error(resend(client), 429, "TOO_MANY_ATTEMPTS")
    assert 590 < error["details"]["retry_after_seconds"] <= 600

    # Refused requests aren't counted, so only one place is free and then used.
    oldest.requested_at = datetime.now(UTC) - timedelta(hours=1)
    db.commit()
    assert resend(client).status_code == 204
    assert_error(resend(client), 429, "TOO_MANY_ATTEMPTS")


# --- login ---


def test_login_sets_cookie_and_stores_only_the_hash(
    client: TestClient, db: Session, make_user: MakeUser
) -> None:
    make_user()

    response = client.post(
        f"{AUTH}/login", json={"email": EMAIL.upper(), "password": PASSWORD}
    )

    assert response.status_code == 200
    cookie = response.headers["set-cookie"].lower()
    assert cookie.startswith(f"{SESSION_COOKIE}=")
    for attribute in ("httponly", "samesite=lax", "path=/", "max-age=604800"):
        assert attribute in cookie
    assert "; secure" not in cookie
    session = db.scalars(select(UserSession)).one()
    assert session.token_hash == hash_token(response.cookies[SESSION_COOKIE])
    remaining = session.expires_at - datetime.now(UTC)
    assert timedelta(days=6, hours=23) < remaining <= timedelta(days=7)


def test_login_cookie_is_secure_outside_development(
    client: TestClient, make_user: MakeUser, monkeypatch: pytest.MonkeyPatch
) -> None:
    make_user()
    monkeypatch.setattr(settings, "app_env", "production")

    response = client.post(f"{AUTH}/login", json=LOGIN_BODY)

    assert "; secure" in response.headers["set-cookie"].lower()


def test_login_unknown_email_and_wrong_password_look_the_same(
    client: TestClient, db: Session, make_user: MakeUser
) -> None:
    make_user()

    wrong = client.post(f"{AUTH}/login", json={**LOGIN_BODY, "password": "x"})
    unknown = client.post(
        f"{AUTH}/login", json={**LOGIN_BODY, "email": "nobody@example.com"}
    )

    assert_error(wrong, 401, "INVALID_CREDENTIALS")
    assert_error(unknown, 401, "INVALID_CREDENTIALS")
    assert wrong.json() == unknown.json()
    attempts = db.scalars(select(LoginAttempt)).all()
    assert {(a.email, a.succeeded) for a in attempts} == {
        (EMAIL, False),
        ("nobody@example.com", False),
    }


def test_login_unverified_only_revealed_with_correct_password(
    client: TestClient, make_user: MakeUser
) -> None:
    make_user(verified=False)

    wrong = client.post(f"{AUTH}/login", json={**LOGIN_BODY, "password": "x"})
    right = client.post(f"{AUTH}/login", json=LOGIN_BODY)

    assert_error(wrong, 401, "INVALID_CREDENTIALS")
    assert_error(right, 403, "EMAIL_NOT_VERIFIED")
    assert "set-cookie" not in right.headers


def test_login_allowed_after_four_failures(
    client: TestClient, make_user: MakeUser
) -> None:
    make_user()
    fail_login(client, 4)

    assert client.post(f"{AUTH}/login", json=LOGIN_BODY).status_code == 200


def test_login_blocked_after_five_failures(
    client: TestClient, make_user: MakeUser
) -> None:
    make_user()
    make_user(email="other@example.com")
    fail_login(client, 5)

    # Even the correct password is refused, but only for this email.
    blocked = client.post(f"{AUTH}/login", json=LOGIN_BODY)
    assert_error(blocked, 429, "TOO_MANY_ATTEMPTS")
    other = client.post(
        f"{AUTH}/login", json={**LOGIN_BODY, "email": "other@example.com"}
    )
    assert other.status_code == 200


def test_successful_login_resets_the_failure_count(
    client: TestClient, make_user: MakeUser
) -> None:
    make_user()
    fail_login(client, 4)
    assert client.post(f"{AUTH}/login", json=LOGIN_BODY).status_code == 200

    # All five are tried, so the four from before the login no longer count.
    fail_login(client, 5)

    blocked = client.post(f"{AUTH}/login", json=LOGIN_BODY)
    assert_error(blocked, 429, "TOO_MANY_ATTEMPTS")


def test_login_allowed_again_after_15_minutes(
    client: TestClient, db: Session, make_user: MakeUser
) -> None:
    make_user()
    fail_login(client, 5)
    db.execute(
        update(LoginAttempt).values(
            attempted_at=datetime.now(UTC) - timedelta(minutes=15, seconds=1)
        )
    )
    db.commit()

    assert client.post(f"{AUTH}/login", json=LOGIN_BODY).status_code == 200


# --- logout ---


def test_logout_when_logged_out(client: TestClient) -> None:
    assert client.post(f"{AUTH}/logout").status_code == 204


def test_logout_revokes_the_session_and_deletes_the_cookie(
    client: TestClient, make_user: MakeUser
) -> None:
    make_user()
    client.post(f"{AUTH}/login", json=LOGIN_BODY)
    raw_token = client.cookies[SESSION_COOKIE]

    response = client.post(f"{AUTH}/logout")

    assert response.status_code == 204
    assert "max-age=0" in response.headers["set-cookie"].lower()
    assert SESSION_COOKIE not in client.cookies
    # A copy of the old cookie is useless too.
    client.cookies.set(SESSION_COOKIE, raw_token)
    assert_error(client.get(f"{AUTH}/me"), 401, "NOT_AUTHENTICATED")


# --- me ---


@pytest.mark.parametrize("method", ["GET", "PATCH"])
def test_me_requires_login(client: TestClient, method: str) -> None:
    body = {} if method == "PATCH" else None

    response = client.request(method, f"{AUTH}/me", json=body)

    assert_error(response, 401, "NOT_AUTHENTICATED")


def test_me_rejects_unknown_session(client: TestClient) -> None:
    client.cookies.set(SESSION_COOKIE, "made-up")

    assert_error(client.get(f"{AUTH}/me"), 401, "NOT_AUTHENTICATED")


def test_me_rejects_expired_session(
    client: TestClient, db: Session, make_user: MakeUser
) -> None:
    make_user()
    client.post(f"{AUTH}/login", json=LOGIN_BODY)
    db.execute(update(UserSession).values(expires_at=datetime.now(UTC)))
    db.commit()

    assert_error(client.get(f"{AUTH}/me"), 401, "NOT_AUTHENTICATED")


@pytest.mark.parametrize(
    "changes",
    [
        {"full_name": "New Name"},
        {"phone": "+923009999999"},
        {"full_name": "New Name", "phone": "+923009999999"},
        {},
    ],
)
def test_update_me_changes_only_sent_fields(
    client: TestClient, make_user: MakeUser, changes: dict[str, str]
) -> None:
    make_user()
    before = client.post(f"{AUTH}/login", json=LOGIN_BODY).json()

    response = client.patch(f"{AUTH}/me", json=changes)

    assert response.status_code == 200
    assert response.json() == {**before, **changes}
    assert client.get(f"{AUTH}/me").json() == response.json()


def test_update_me_invalid_phone(client: TestClient, make_user: MakeUser) -> None:
    make_user()
    client.post(f"{AUTH}/login", json=LOGIN_BODY)

    response = client.patch(f"{AUTH}/me", json={"phone": "0300"})

    assert_error(response, 422, "VALIDATION_ERROR")


# --- require_admin ---


@pytest.fixture
def admin_client(db: Session) -> TestClient:
    """A tiny app with one admin-only route, since the real app has none yet."""
    admin_app = FastAPI()
    register_error_handlers(admin_app)
    admin_app.dependency_overrides[get_db] = lambda: db

    @admin_app.get("/admin-only")
    def admin_only(user: AdminUser) -> str:
        return user.email

    return TestClient(admin_app)


@pytest.mark.parametrize(("role", "allowed"), [(Role.ADMIN, True), (Role.USER, False)])
def test_require_admin(
    client: TestClient,
    admin_client: TestClient,
    make_user: MakeUser,
    role: Role,
    allowed: bool,
) -> None:
    make_user(role=role)
    client.post(f"{AUTH}/login", json=LOGIN_BODY)
    admin_client.cookies.set(SESSION_COOKIE, client.cookies[SESSION_COOKIE])

    response = admin_client.get("/admin-only")

    if allowed:
        assert response.status_code == 200
    else:
        assert_error(response, 403, "FORBIDDEN")


def test_require_admin_when_logged_out(admin_client: TestClient) -> None:
    assert_error(admin_client.get("/admin-only"), 401, "NOT_AUTHENTICATED")


# --- CSRF ---


@pytest.mark.parametrize("method", ["POST", "PUT", "PATCH", "DELETE"])
@pytest.mark.parametrize("origin", ["https://evil.example", "null"])
def test_csrf_blocks_other_origins(
    client: TestClient, method: str, origin: str
) -> None:
    response = client.request(method, f"{AUTH}/logout", headers={"Origin": origin})

    error = assert_error(response, 403, "FORBIDDEN")
    assert error["details"] == {}


def test_csrf_allows_the_frontend_origin(client: TestClient) -> None:
    origin = settings.cors_origins[0]

    response = client.post(f"{AUTH}/logout", headers={"Origin": origin})

    assert response.status_code == 204
    assert response.headers["access-control-allow-origin"] == origin


def test_csrf_ignores_reads(client: TestClient) -> None:
    response = client.get("/api/v1/health", headers={"Origin": "https://evil.example"})

    assert response.status_code == 200
