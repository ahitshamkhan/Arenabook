import re
import uuid
from datetime import UTC, datetime
from typing import Annotated

from pydantic import AfterValidator, BaseModel, ConfigDict, EmailStr, StringConstraints
from pydantic_core import PydanticCustomError

from app.modules.accounts.models import Role

PHONE_PATTERN = re.compile(r"\+[1-9][0-9]{7,14}")


def _check_phone(value: str) -> str:
    if not PHONE_PATTERN.fullmatch(value):
        # The frontend shows this message next to the field.
        raise PydanticCustomError(
            "phone_format", "Enter a phone number with country code, e.g. +923001234567"
        )
    return value


Email = Annotated[EmailStr, AfterValidator(str.lower)]
FullName = Annotated[
    str, StringConstraints(strip_whitespace=True, min_length=1, max_length=120)
]
Phone = Annotated[
    str, StringConstraints(strip_whitespace=True), AfterValidator(_check_phone)
]
# Postgres returns times in the server's zone; the contract wants UTC ("...Z").
UtcDatetime = Annotated[datetime, AfterValidator(lambda value: value.astimezone(UTC))]


class RegisterIn(BaseModel):
    full_name: FullName
    email: Email
    phone: Phone
    # Strength is checked in the service, because it has its own error code.
    password: str


class VerifyEmailIn(BaseModel):
    token: str


class ResendVerificationIn(BaseModel):
    email: Email


class LoginIn(BaseModel):
    email: Email
    password: str


class UpdateMeIn(BaseModel):
    full_name: FullName | None = None
    phone: Phone | None = None


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    full_name: str
    email: str
    phone: str
    role: Role
    email_verified: bool
    created_at: UtcDatetime
