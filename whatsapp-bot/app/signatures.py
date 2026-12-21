"""Verify Meta's X-Hub-Signature-256 webhook signature."""

from __future__ import annotations

import hashlib
import hmac
import logging

logger = logging.getLogger(__name__)

SCHEME = "sha256="


def verify_signature(app_secret: str, payload: bytes, signature_header: str | None) -> bool:
    """Check the HMAC-SHA256 signature Meta sends with every webhook POST.

    An empty ``app_secret`` disables verification (local development only).
    """
    if not app_secret:
        logger.warning("APP_SECRET is empty — webhook signature verification is DISABLED")
        return True
    if not signature_header or not signature_header.startswith(SCHEME):
        return False
    expected = SCHEME + hmac.new(app_secret.encode("utf-8"), payload, hashlib.sha256).hexdigest()
    return hmac.compare_digest(expected, signature_header)
