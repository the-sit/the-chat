"""Shared fixtures: a fake sender so tests never touch the network."""

from __future__ import annotations

import hashlib
import hmac
import sys
from pathlib import Path

import pytest

# Make the project root importable regardless of how pytest is invoked.
PROJECT_ROOT = Path(__file__).resolve().parent.parent
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

from app.config import Settings  # noqa: E402
from app.faq import Faq  # noqa: E402


class FakeSender:
    """Records calls instead of calling graph.facebook.com."""

    def __init__(self) -> None:
        self.texts: list[tuple[str, str]] = []
        self.typing: list[str] = []
        self.read: list[str] = []

    async def send_text(self, to: str, body: str) -> bool:
        self.texts.append((to, body))
        return True

    async def send_typing(self, to: str) -> bool:
        self.typing.append(to)
        return True

    async def mark_read(self, message_id: str) -> bool:
        self.read.append(message_id)
        return True

    async def aclose(self) -> None:  # parity with WhatsAppClient
        pass


@pytest.fixture
def settings() -> Settings:
    return Settings(
        verify_token="test-verify-token",
        app_secret="test-app-secret",
        access_token="test-access-token",
        phone_number_id="123456",
        simulate_typing=False,
        reply_delay=0.0,
        mark_read=False,
        faq_file=PROJECT_ROOT / "faq.json",
    )


@pytest.fixture
def sender() -> FakeSender:
    return FakeSender()


@pytest.fixture
def faq() -> Faq:
    return Faq.load(PROJECT_ROOT / "faq.json")


def sign(payload: bytes, secret: str) -> str:
    """Build an X-Hub-Signature-256 header the way Meta does."""
    digest = hmac.new(secret.encode("utf-8"), payload, hashlib.sha256).hexdigest()
    return f"sha256={digest}"


def webhook_payload(text: str, msg_id: str = "wamid.TEST1", from_: str = "255712345678") -> dict:
    return {
        "object": "whatsapp_business_account",
        "entry": [
            {
                "id": "1029384756",
                "changes": [
                    {
                        "value": {
                            "messaging_product": "whatsapp",
                            "metadata": {"display_phone_number": "255700000000", "phone_number_id": "123456"},
                            "messages": [
                                {
                                    "from": from_,
                                    "id": msg_id,
                                    "timestamp": "1766294400",
                                    "type": "text",
                                    "text": {"body": text},
                                }
                            ],
                        },
                        "field": "messages",
                    }
                ],
            }
        ],
    }
