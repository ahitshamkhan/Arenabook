import logging
import re
import smtplib
import ssl
from email.message import EmailMessage

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import Settings, settings
from app.core.email import send_email
from app.modules.accounts import service
from app.modules.accounts.models import User

AUTH = "/api/v1/auth"
EMAIL = "sara@example.com"
REGISTER_BODY = {
    "full_name": "Sara Ahmed",
    "email": EMAIL,
    "phone": "+923001234567",
    "password": "Strong123",
}

SentEmail = tuple[str, str, str, str]  # to, subject, text, html


class FakeSMTP:
    """Records what would have been sent, in order."""

    def __init__(self, host: str, port: int, timeout: float) -> None:
        self.connected_to = (host, port, timeout)
        self.calls: list[tuple] = []

    def __enter__(self) -> "FakeSMTP":
        return self

    def __exit__(self, *args: object) -> None:
        self.calls.append(("quit",))

    def starttls(self, context: ssl.SSLContext) -> None:
        self.calls.append(("starttls", context.verify_mode))

    def login(self, user: str, password: str) -> None:
        self.calls.append(("login", user, password))

    def send_message(self, message: EmailMessage) -> None:
        self.calls.append(("send", message))


@pytest.fixture
def smtp_settings(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(settings, "smtp_host", "smtp.example.com")
    monkeypatch.setattr(settings, "smtp_port", 587)
    monkeypatch.setattr(settings, "smtp_user", "mailer")
    monkeypatch.setattr(settings, "smtp_password", "smtp-secret")
    monkeypatch.setattr(settings, "smtp_from", "ArenaBook <no-reply@example.com>")


@pytest.fixture
def fake_smtp(monkeypatch: pytest.MonkeyPatch) -> list[FakeSMTP]:
    """The connections opened during the test."""
    connections: list[FakeSMTP] = []

    def connect(host: str, port: int, timeout: float) -> FakeSMTP:
        connections.append(FakeSMTP(host, port, timeout))
        return connections[-1]

    monkeypatch.setattr(smtplib, "SMTP", connect)
    return connections


@pytest.fixture
def broken_smtp(monkeypatch: pytest.MonkeyPatch) -> None:
    def refuse(*args: object, **kwargs: object) -> None:
        raise ConnectionRefusedError("mail server is down")

    monkeypatch.setattr(smtplib, "SMTP", refuse)


@pytest.fixture
def sent(monkeypatch: pytest.MonkeyPatch) -> list[SentEmail]:
    """Replaces send_email in the accounts service and records its arguments."""
    emails: list[SentEmail] = []
    monkeypatch.setattr(service, "send_email", lambda *args: emails.append(args))
    return emails


def printed(capsys: pytest.CaptureFixture[str]) -> tuple[str, str]:
    """The (link, code) printed to the console since the last call."""
    out = capsys.readouterr().out
    [link] = re.findall(r"^VERIFY: (\S+)$", out, re.MULTILINE)
    [code] = re.findall(r"^OTP for \S+: (\d{6})$", out, re.MULTILINE)
    return link, code


def assert_verification_email(email: SentEmail, link: str, code: str) -> None:
    to, subject, text, html = email
    assert to == EMAIL
    assert subject == "Your ArenaBook verification code"
    for body in (text, html):
        assert code in body.replace(link, "")
        assert link in body
        assert "valid for 10 minutes" in body


# --- emails sent by the API ---


def test_register_emails_the_printed_code_and_link(
    client: TestClient, sent: list[SentEmail], capsys: pytest.CaptureFixture[str]
) -> None:
    response = client.post(f"{AUTH}/register", json=REGISTER_BODY)

    assert response.status_code == 201
    [email] = sent
    assert_verification_email(email, *printed(capsys))


def test_resend_emails_the_new_code_and_it_works(
    client: TestClient, sent: list[SentEmail], capsys: pytest.CaptureFixture[str]
) -> None:
    client.post(f"{AUTH}/register", json=REGISTER_BODY)
    _, old_code = printed(capsys)
    sent.clear()

    response = client.post(f"{AUTH}/resend-verification", json={"email": EMAIL})

    assert response.status_code == 204
    link, code = printed(capsys)
    [email] = sent
    assert_verification_email(email, link, code)
    assert code != old_code
    verified = client.post(f"{AUTH}/verify-email", json={"email": EMAIL, "code": code})
    assert verified.status_code == 200


@pytest.mark.parametrize(
    "frontend_url", ["https://arenabook.example", "https://arenabook.example/"]
)
def test_email_link_uses_frontend_url(
    client: TestClient,
    sent: list[SentEmail],
    monkeypatch: pytest.MonkeyPatch,
    frontend_url: str,
) -> None:
    monkeypatch.setattr(settings, "frontend_url", frontend_url)

    client.post(f"{AUTH}/register", json=REGISTER_BODY)

    [(_, _, text, html)] = sent
    for body in (text, html):
        assert "https://arenabook.example/verify-email?token=" in body
        assert "localhost" not in body


def test_production_emails_the_code_but_prints_nothing(
    client: TestClient,
    sent: list[SentEmail],
    monkeypatch: pytest.MonkeyPatch,
    capfd: pytest.CaptureFixture[str],
) -> None:
    monkeypatch.setattr(settings, "app_env", "production")

    registered = client.post(f"{AUTH}/register", json=REGISTER_BODY)
    resent = client.post(f"{AUTH}/resend-verification", json={"email": EMAIL})

    assert (registered.status_code, resent.status_code) == (201, 204)
    output = "".join(capfd.readouterr())
    assert len(sent) == 2
    for _, _, text, _ in sent:
        [code] = re.findall(r"code is: (\d{6})$", text, re.MULTILINE)
        [token] = re.findall(r"token=(\S+)", text)
        assert code not in output
        assert token not in output
    assert "VERIFY:" not in output
    assert "OTP for" not in output


def test_no_email_when_nothing_was_issued(
    client: TestClient, sent: list[SentEmail]
) -> None:
    weak = client.post(f"{AUTH}/register", json={**REGISTER_BODY, "password": "x"})
    unknown = client.post(f"{AUTH}/resend-verification", json={"email": EMAIL})

    assert (weak.status_code, unknown.status_code) == (422, 204)
    assert sent == []


def test_api_still_succeeds_when_sending_fails(
    client: TestClient,
    db: Session,
    smtp_settings: None,
    broken_smtp: None,
    caplog: pytest.LogCaptureFixture,
) -> None:
    registered = client.post(f"{AUTH}/register", json=REGISTER_BODY)
    resent = client.post(f"{AUTH}/resend-verification", json={"email": EMAIL})

    assert (registered.status_code, resent.status_code) == (201, 204)
    assert db.scalars(select(User.email)).all() == [EMAIL]
    # Both really tried to send, and failed.
    assert caplog.text.count(f"Could not send email to {EMAIL}") == 2


# --- send_email ---


def test_send_email_encrypts_before_logging_in(
    smtp_settings: None, fake_smtp: list[FakeSMTP]
) -> None:
    send_email(EMAIL, "Hello", "plain body", "<p>html body</p>")

    [smtp] = fake_smtp
    assert smtp.connected_to == ("smtp.example.com", 587, 10)
    assert [call[0] for call in smtp.calls] == ["starttls", "login", "send", "quit"]
    assert smtp.calls[0][1] == ssl.CERT_REQUIRED
    assert smtp.calls[1] == ("login", "mailer", "smtp-secret")
    message = smtp.calls[2][1]
    assert message["To"] == EMAIL
    assert message["From"] == "ArenaBook <no-reply@example.com>"
    assert message["Subject"] == "Hello"
    plain, html = message.iter_parts()
    assert (plain.get_content_type(), html.get_content_type()) == (
        "text/plain",
        "text/html",
    )
    assert "plain body" in plain.get_content()
    assert "html body" in html.get_content()


def test_send_email_does_nothing_without_smtp_settings(
    fake_smtp: list[FakeSMTP], caplog: pytest.LogCaptureFixture
) -> None:
    send_email(EMAIL, "Hello", "text", "<p>html</p>")

    assert fake_smtp == []
    assert caplog.records == []


def test_send_email_logs_a_missing_sender(
    smtp_settings: None,
    fake_smtp: list[FakeSMTP],
    monkeypatch: pytest.MonkeyPatch,
    caplog: pytest.LogCaptureFixture,
) -> None:
    monkeypatch.setattr(settings, "smtp_from", None)

    send_email(EMAIL, "Hello", "text", "<p>html</p>")

    assert fake_smtp == []
    assert "SMTP_FROM" in caplog.text


def test_send_email_logs_errors_without_the_password(
    smtp_settings: None, broken_smtp: None, caplog: pytest.LogCaptureFixture
) -> None:
    send_email(EMAIL, "Hello", "text", "<p>html</p>")

    [record] = caplog.records
    assert record.levelno == logging.ERROR
    assert "mail server is down" in caplog.text
    assert "smtp-secret" not in caplog.text


def test_empty_smtp_settings_mean_not_configured(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    # What you get by copying .env.example without filling it in.
    for name in ("HOST", "PORT", "USER", "PASSWORD", "FROM"):
        monkeypatch.setenv(f"SMTP_{name}", "")

    copied = Settings(_env_file=None, database_url="postgresql+psycopg://x")

    assert copied.smtp_host is None
    assert copied.smtp_port == 587
