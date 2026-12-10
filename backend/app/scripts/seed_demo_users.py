"""Create the demo users. Run from backend/: python -m app.scripts.seed_demo_users

The passwords are public, so never run this against a real deployment.
"""

from datetime import UTC, datetime

from sqlalchemy import select

from app.core.db import SessionLocal
from app.core.security import hash_password
from app.modules.accounts.models import Role, User

PHONE = "+923001234567"

# (full_name, email, password, role)
DEMO_USERS = [
    ("Demo Admin", "admin@arenabook.pk", "Admin@123", Role.ADMIN),
    ("Demo Player", "player@arenabook.pk", "Player@123", Role.USER),
    ("Demo Player Two", "player2@arenabook.pk", "Player@123", Role.USER),
]


def main() -> None:
    with SessionLocal() as db:
        for full_name, email, password, role in DEMO_USERS:
            if db.scalar(select(User.id).where(User.email == email)):
                print(f"skipped {email} (already exists)")
                continue
            db.add(
                User(
                    full_name=full_name,
                    email=email,
                    phone=PHONE,
                    password_hash=hash_password(password),
                    role=role,
                    email_verified_at=datetime.now(UTC),
                )
            )
            print(f"created {email} ({role})")
        db.commit()


if __name__ == "__main__":
    main()
