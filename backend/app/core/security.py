import hashlib
import hmac
import secrets

from argon2 import PasswordHasher
from argon2.exceptions import VerifyMismatchError

from app.core.config import settings

_password_hasher = PasswordHasher()


def hash_password(password: str) -> str:
    return _password_hasher.hash(password)


def verify_password(password: str, password_hash: str) -> bool:
    try:
        return _password_hasher.verify(password_hash, password)
    except VerifyMismatchError:
        return False


def hash_token(raw: str) -> str:
    # Fast SHA-256 is fine here because tokens are long and random. Passwords
    # are guessable, so they need the slow Argon2 hash above.
    return hashlib.sha256(raw.encode()).hexdigest()


def new_token() -> tuple[str, str]:
    """Return (raw_token, sha256_hash). Give out the raw one, store only the hash."""
    raw = secrets.token_urlsafe(32)
    return raw, hash_token(raw)


def hash_code(email: str, code: str) -> str:
    # There are only a million codes, so a plain hash could be reversed by trying
    # them all. Without SECRET_KEY, which isn't in the database, that fails.
    return hmac.new(
        settings.secret_key.encode(), (email + code).encode(), hashlib.sha256
    ).hexdigest()


def new_code(email: str) -> tuple[str, str]:
    """Return (six_digit_code, hash). Give out the code, store only the hash."""
    code = f"{secrets.randbelow(1_000_000):06d}"
    return code, hash_code(email, code)
