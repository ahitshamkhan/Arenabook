VERIFICATION_SUBJECT = "Your ArenaBook verification code"


def verification_email(code: str, link: str, valid_minutes: int) -> tuple[str, str]:
    """Return the (text, html) versions. Mail apps show whichever they support."""
    text = f"""Your ArenaBook verification code is: {code}

It is valid for {valid_minutes} minutes.

Or open this link to verify your email:
{link}

If you didn't sign up for ArenaBook, you can ignore this email.
"""
    # Mail apps ignore stylesheets, so the styles are written inline.
    html = f"""<!DOCTYPE html>
<html lang="en">
  <body style="font-family: Arial, sans-serif; color: #1f2937;">
    <p>Your ArenaBook verification code is:</p>
    <p style="font-size: 40px; font-weight: bold; letter-spacing: 8px;">{code}</p>
    <p>It is valid for {valid_minutes} minutes.</p>
    <p>Or <a href="{link}">verify your email with this link</a>.</p>
    <p style="font-size: 12px; color: #6b7280;">
      If you didn't sign up for ArenaBook, you can ignore this email.
    </p>
  </body>
</html>
"""
    return text, html
