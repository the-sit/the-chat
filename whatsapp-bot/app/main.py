"""FastAPI webhook service for the WhatsApp Cloud API keyword bot."""

from __future__ import annotations

import hmac
import json
import logging
import time
from typing import Any, Iterator

from fastapi import BackgroundTasks, FastAPI, HTTPException, Request
from fastapi.responses import PlainTextResponse

from . import processor
from .config import Settings
from .faq import Faq
from .signatures import verify_signature
from .whatsapp import WhatsAppClient

logger = logging.getLogger(__name__)

SEEN_TTL_SECONDS = 600.0  # forget message ids after 10 minutes
SEEN_MAX = 5000           # hard cap so memory stays bounded


def _iter_messages(payload: Any) -> Iterator[dict]:
    """Yield every message object from a Cloud API webhook payload."""
    if not isinstance(payload, dict):
        return
    for entry in payload.get("entry", []):
        if not isinstance(entry, dict):
            continue
        for change in entry.get("changes", []):
            if not isinstance(change, dict):
                continue
            value = change.get("value")
            if not isinstance(value, dict):
                continue
            for msg in value.get("messages", []):
                if isinstance(msg, dict):
                    yield msg


def create_app(
    settings: Settings | None = None,
    sender: WhatsAppClient | None = None,
    faq: Faq | None = None,
) -> FastAPI:
    """Build the app; inject *settings*/*sender*/*faq* to test without I/O."""
    settings = settings or Settings.from_env()
    logging.basicConfig(
        level=getattr(logging, settings.log_level, logging.INFO),
        format="%(asctime)s %(levelname)s %(name)s: %(message)s",
    )
    sender = sender or WhatsAppClient(settings)
    faq = faq or Faq.load(settings.faq_file)

    seen: dict[str, float] = {}  # message id → monotonic timestamp
    app = FastAPI(title="WhatsApp FAQ bot", version="1.0.0")
    app.state.settings = settings
    app.state.sender = sender
    app.state.faq = faq

    @app.get("/health")
    async def health() -> dict[str, Any]:
        return {
            "status": "ok",
            "faq_rules": len(faq.rules),
            "missing_credentials": settings.missing_credentials,
        }

    @app.get("/webhook", response_class=PlainTextResponse)
    async def verify_webhook(request: Request) -> str:
        """One-time handshake Meta performs when you register the webhook URL."""
        params = request.query_params
        mode = params.get("hub.mode", "")
        token = params.get("hub.verify_token", "")
        challenge = params.get("hub.challenge", "")
        if mode == "subscribe" and token and hmac.compare_digest(token, settings.verify_token):
            logger.info("Webhook verification accepted")
            return challenge
        logger.warning("Webhook verification rejected")
        raise HTTPException(status_code=403, detail="Verification failed")

    @app.post("/webhook")
    async def receive_webhook(request: Request, background: BackgroundTasks) -> dict[str, Any]:
        raw = await request.body()

        if not verify_signature(settings.app_secret, raw, request.headers.get("x-hub-signature-256")):
            logger.warning("Webhook rejected: bad X-Hub-Signature-256")
            raise HTTPException(status_code=403, detail="Invalid signature")

        try:
            payload = json.loads(raw)
        except json.JSONDecodeError:
            raise HTTPException(status_code=400, detail="Invalid JSON")

        now = time.monotonic()
        for stale in [k for k, ts in seen.items() if now - ts > SEEN_TTL_SECONDS]:
            seen.pop(stale, None)

        accepted = 0
        for msg in _iter_messages(payload):
            mid = msg.get("id")
            if not mid or mid in seen:
                continue
            if len(seen) >= SEEN_MAX:
                seen.pop(next(iter(seen)))  # drop the oldest entry
            seen[mid] = now
            # Answer Meta with 200 immediately; reply after the response is sent.
            background.add_task(processor.handle_message, msg, faq, sender, settings)
            accepted += 1

        logger.info("Webhook accepted %d new message(s)", accepted)
        return {"status": "ok", "accepted": accepted}

    return app


app = create_app()
