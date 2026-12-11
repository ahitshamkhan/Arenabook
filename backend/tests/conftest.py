import os
import smtplib
import subprocess
import sys
from collections.abc import Iterator
from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import Engine, create_engine
from sqlalchemy.engine import make_url
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.db import get_db
from app.main import app

BACKEND_DIR = Path(__file__).resolve().parents[1]


@pytest.fixture(autouse=True)
def default_settings(monkeypatch: pytest.MonkeyPatch) -> None:
    """Tests give the same result whatever backend/.env says."""
    monkeypatch.setattr(settings, "app_env", "development")
    monkeypatch.setattr(settings, "frontend_url", "http://localhost:3000")


@pytest.fixture(autouse=True)
def no_real_email(monkeypatch: pytest.MonkeyPatch) -> None:
    """Tests never contact a mail server, even if backend/.env has SMTP settings."""

    def blocked(*args: object, **kwargs: object) -> None:
        raise AssertionError("a test tried to use real SMTP")

    monkeypatch.setattr(smtplib, "SMTP", blocked)
    monkeypatch.setattr(settings, "smtp_host", None)


@pytest.fixture(scope="session")
def test_engine() -> Iterator[Engine]:
    """Migrate the test database once per run, then share one engine."""
    url = settings.test_database_url
    if not url:
        pytest.exit("TEST_DATABASE_URL is not set in backend/.env", returncode=1)

    test_url, dev_url = make_url(url), make_url(settings.database_url)
    if (test_url.host, test_url.port, test_url.database) == (
        dev_url.host,
        dev_url.port,
        dev_url.database,
    ):
        pytest.exit("TEST_DATABASE_URL must not be the dev database", returncode=1)

    # alembic/env.py reads DATABASE_URL, and real environment variables win over
    # .env, so this points Alembic at the test database for this command only.
    result = subprocess.run(
        [sys.executable, "-m", "alembic", "upgrade", "head"],
        cwd=BACKEND_DIR,
        env={**os.environ, "DATABASE_URL": url},
        capture_output=True,
        text=True,
    )
    if result.returncode != 0:
        pytest.exit(f"alembic upgrade head failed:\n{result.stderr}", returncode=1)

    engine = create_engine(url)
    yield engine
    engine.dispose()


@pytest.fixture
def db(test_engine: Engine) -> Iterator[Session]:
    """A session whose changes, even committed ones, vanish after the test."""
    connection = test_engine.connect()
    transaction = connection.begin()
    session = Session(
        bind=connection,
        join_transaction_mode="create_savepoint",
        # Same options as SessionLocal in app/core/db.py.
        autoflush=False,
        expire_on_commit=False,
    )
    try:
        yield session
    finally:
        session.close()
        transaction.rollback()
        connection.close()


@pytest.fixture
def client(db: Session) -> Iterator[TestClient]:
    """An HTTP client for the app that uses the test's own session."""
    app.dependency_overrides[get_db] = lambda: db
    try:
        with TestClient(app) as test_client:
            yield test_client
    finally:
        app.dependency_overrides.pop(get_db, None)
