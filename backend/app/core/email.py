import logging
import smtplib
import ssl
from email.message import EmailMessage

from app.core.config import settings

logger = logging.getLogger(__name__)

TIMEOUT_SECONDS = 10


def send_email(to: str, subject: str, text: str, html: str) -> None:
    """Send one email. Never raises: a mail problem must not break the request."""
    if not settings.smtp_host:
        return
    if not settings.smtp_from:
        logger.error("Email not sent: SMTP_HOST is set but SMTP_FROM is not")
        return

    try:
        message = EmailMessage()
        message["From"] = settings.smtp_from
        message["To"] = to
        message["Subject"] = subject
        message.set_content(text)
        message.add_alternative(html, subtype="html")

        with smtplib.SMTP(
            settings.smtp_host, settings.smtp_port, timeout=TIMEOUT_SECONDS
        ) as smtp:
            # The context makes it check the server's certificate. Without one,
            # smtplib accepts any server and could hand it our password.
            smtp.starttls(context=ssl.create_default_context())
            if settings.smtp_user and settings.smtp_password:
                smtp.login(settings.smtp_user, settings.smtp_password)
            smtp.send_message(message)
    except Exception:
        logger.exception("Could not send email to %s", to)
