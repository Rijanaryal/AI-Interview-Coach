"""Outbound email. Uses SMTP when configured; otherwise the caller decides what to do."""

from __future__ import annotations

import logging
import smtplib
from email.message import EmailMessage

from app.core.config import settings

logger = logging.getLogger(__name__)


def smtp_configured() -> bool:
    return bool(settings.SMTP_HOST and settings.SMTP_FROM)


def send_email(to_email: str, subject: str, body: str) -> bool:
    """Send a plain-text email. Returns False when SMTP is not configured or delivery fails."""
    if not smtp_configured():
        return False

    message = EmailMessage()
    message["Subject"] = subject
    message["From"] = settings.SMTP_FROM
    message["To"] = to_email
    message.set_content(body)

    try:
        with smtplib.SMTP(settings.SMTP_HOST, settings.SMTP_PORT, timeout=10) as smtp:
            if settings.SMTP_USE_TLS:
                smtp.starttls()
            if settings.SMTP_USERNAME:
                smtp.login(settings.SMTP_USERNAME, settings.SMTP_PASSWORD or "")
            smtp.send_message(message)
    except Exception:
        logger.exception("Failed to send email")
        return False
    return True


def send_password_reset_email(to_email: str, reset_url: str, expire_minutes: int) -> bool:
    body = (
        "You asked to reset your Interview Coach password.\n\n"
        f"Open this link to choose a new password:\n{reset_url}\n\n"
        f"This link expires in {expire_minutes} minutes. "
        "If you did not request a reset, you can ignore this email.\n"
    )
    return send_email(to_email, "Reset your Interview Coach password", body)
