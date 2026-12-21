"""Thin async client for the Meta WhatsApp Cloud API."""

from __future__ import annotations

import logging
import re

import httpx

from .config import Settings

logger = logging.getLogger(__name__)

# WhatsApp text messages max out at 4096 characters.
MAX_TEXT_LENGTH = 4096


class WhatsAppClient:
    """Sends messages through graph.facebook.com using the phone number ID."""

    def __init__(self, settings: Settings, http: httpx.AsyncClient | None = None) -> None:
        self.settings = settings
        self._http = http or httpx.AsyncClient(timeout=10.0)

    async def aclose(self) -> None:
        await self._http.aclose()

    @staticmethod
    def normalize_phone(to: str) -> str:
        """Strip a leading '+' and any formatting; keep digits only."""
        return re.sub(r"\D", "", (to or "").strip().lstrip("+"))

    async def _post(self, payload: dict) -> bool:
        url = self.settings.graph_messages_url
        headers = {"Authorization": f"Bearer {self.settings.access_token}"}
        try:
            resp = await self._http.post(url, json=payload, headers=headers)
        except httpx.HTTPError as exc:
            logger.error("Graph API request failed: %s", exc)
            return False
        if resp.status_code >= 400:
            logger.error("Graph API returned %s: %s", resp.status_code, resp.text[:500])
            return False
        return True

    async def send_text(self, to: str, body: str) -> bool:
        """Send a plain-text message. Returns True when accepted by Meta."""
        return await self._post(
            {
                "messaging_product": "whatsapp",
                "recipient_type": "individual",
                "to": self.normalize_phone(to),
                "type": "text",
                "text": {"preview_url": False, "body": body[:MAX_TEXT_LENGTH]},
            }
        )

    async def send_typing(self, to: str) -> bool:
        """Show the 'typing…' indicator in the chat."""
        return await self._post(
            {
                "messaging_product": "whatsapp",
                "to": self.normalize_phone(to),
                "sender_action": "typing",
            }
        )

    async def mark_read(self, message_id: str) -> bool:
        """Mark an inbound message as read (turns the ticks blue)."""
        return await self._post(
            {
                "messaging_product": "whatsapp",
                "status": "read",
                "message_id": message_id,
            }
        )
