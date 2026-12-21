"""Turn one inbound WhatsApp message into outbound replies."""

from __future__ import annotations

import asyncio
import logging

from .config import Settings
from .faq import Faq
from .whatsapp import WhatsAppClient

logger = logging.getLogger(__name__)


async def handle_message(
    message: dict,
    faq: Faq,
    sender: WhatsAppClient,
    settings: Settings,
) -> None:
    """Process a single message (runs after the webhook has answered 200)."""
    to = str(message.get("from", "") or "")
    if not to:
        return

    mtype = message.get("type")
    if mtype != "text":
        logger.info("Ignoring %s message from %s", mtype, to)
        return

    text = str((message.get("text") or {}).get("body", "") or "")
    logger.info("Inbound from %s: %r", to, text[:120])

    reply = faq.reply_for(text)

    if settings.mark_read:
        await sender.mark_read(str(message.get("id", "")))
    if settings.simulate_typing and settings.reply_delay > 0:
        await sender.send_typing(to)
        await asyncio.sleep(settings.reply_delay)

    if await sender.send_text(to, reply):
        logger.info("Reply sent to %s", to)
    else:
        logger.error("Reply to %s failed", to)
