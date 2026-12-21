"""Environment-driven configuration for the bot."""

from __future__ import annotations

import os
from dataclasses import dataclass
from pathlib import Path

from dotenv import load_dotenv

# Load the project-level .env file (whatsapp-bot/.env) if it exists.
PROJECT_ROOT = Path(__file__).resolve().parent.parent
load_dotenv(PROJECT_ROOT / ".env")


def _as_bool(value: str | None, default: bool) -> bool:
    if value is None or value.strip() == "":
        return default
    return value.strip().lower() in {"1", "true", "yes", "on"}


@dataclass(frozen=True)
class Settings:
    """Runtime settings; build with :meth:`from_env` in production."""

    verify_token: str = "change-me"
    app_secret: str = ""
    access_token: str = ""
    phone_number_id: str = ""
    api_version: str = "v21.0"
    graph_base_url: str = "https://graph.facebook.com"
    simulate_typing: bool = True
    reply_delay: float = 1.0
    mark_read: bool = False
    faq_file: Path = PROJECT_ROOT / "faq.json"
    log_level: str = "INFO"

    @classmethod
    def from_env(cls) -> "Settings":
        faq_default = str(cls.faq_file)
        return cls(
            verify_token=os.getenv("VERIFY_TOKEN", cls.verify_token),
            app_secret=os.getenv("APP_SECRET", cls.app_secret).strip(),
            access_token=os.getenv("ACCESS_TOKEN", cls.access_token).strip(),
            phone_number_id=os.getenv("PHONE_NUMBER_ID", cls.phone_number_id).strip(),
            api_version=os.getenv("API_VERSION", cls.api_version).strip(),
            graph_base_url=os.getenv("GRAPH_BASE_URL", cls.graph_base_url).rstrip("/"),
            simulate_typing=_as_bool(os.getenv("SIMULATE_TYPING"), cls.simulate_typing),
            reply_delay=float(os.getenv("REPLY_DELAY", cls.reply_delay)),
            mark_read=_as_bool(os.getenv("MARK_READ"), cls.mark_read),
            faq_file=Path(os.getenv("FAQ_FILE", faq_default)),
            log_level=os.getenv("LOG_LEVEL", cls.log_level).upper(),
        )

    @property
    def graph_messages_url(self) -> str:
        return f"{self.graph_base_url}/{self.api_version}/{self.phone_number_id}/messages"

    @property
    def missing_credentials(self) -> list[str]:
        """Names of required credentials that are not configured yet."""
        missing: list[str] = []
        if not self.access_token:
            missing.append("ACCESS_TOKEN")
        if not self.phone_number_id:
            missing.append("PHONE_NUMBER_ID")
        return missing
