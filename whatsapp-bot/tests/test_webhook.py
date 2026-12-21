"""End-to-end webhook tests using FastAPI's TestClient (no network)."""

from __future__ import annotations

from fastapi.testclient import TestClient

from app.main import create_app

from .conftest import FakeSender, Settings, sign, webhook_payload


def make_client(settings: Settings, sender: FakeSender, faq) -> TestClient:
    app = create_app(settings=settings, sender=sender, faq=faq)
    return TestClient(app)


# ── verification handshake ─────────────────────────────────────────────────


def test_verify_success(settings, sender, faq):
    client = make_client(settings, sender, faq)
    resp = client.get(
        "/webhook",
        params={
            "hub.mode": "subscribe",
            "hub.verify_token": settings.verify_token,
            "hub.challenge": "94827361",
        },
    )
    assert resp.status_code == 200
    assert resp.text == "94827361"  # echoed back as plain text


def test_verify_rejects_wrong_token(settings, sender, faq):
    client = make_client(settings, sender, faq)
    resp = client.get(
        "/webhook",
        params={"hub.mode": "subscribe", "hub.verify_token": "nope", "hub.challenge": "1"},
    )
    assert resp.status_code == 403


def test_verify_rejects_wrong_mode(settings, sender, faq):
    client = make_client(settings, sender, faq)
    resp = client.get(
        "/webhook",
        params={"hub.mode": "unsubscribe", "hub.verify_token": settings.verify_token},
    )
    assert resp.status_code == 403


# ── inbound messages ───────────────────────────────────────────────────────


def _post(client: TestClient, payload: dict, secret: str):
    body = json_dumps(payload).encode("utf-8")
    return client.post(
        "/webhook",
        content=body,
        headers={"X-Hub-Signature-256": sign(body, secret)},
    )


def json_dumps(obj) -> str:
    import json

    return json.dumps(obj)


def test_text_message_gets_keyword_reply(settings, sender, faq):
    client = make_client(settings, sender, faq)
    resp = _post(client, webhook_payload("PRICE"), settings.app_secret)
    assert resp.status_code == 200
    assert resp.json() == {"status": "ok", "accepted": 1}
    # TestClient runs background tasks before returning → reply is recorded.
    assert len(sender.texts) == 1
    to, body = sender.texts[0]
    assert to == "255712345678"
    assert body != faq.fallback  # "PRICE" must hit the price rule


def test_unknown_text_gets_fallback(settings, sender, faq):
    client = make_client(settings, sender, faq)
    resp = _post(client, webhook_payload("qwerty nonsense"), settings.app_secret)
    assert resp.status_code == 200
    assert len(sender.texts) == 1
    assert sender.texts[0][1] == faq.fallback


def test_bad_signature_is_rejected(settings, sender, faq):
    client = make_client(settings, sender, faq)
    body = json_dumps(webhook_payload("PRICE")).encode("utf-8")
    resp = client.post(
        "/webhook",
        content=body,
        headers={"X-Hub-Signature-256": sign(body, "wrong-secret")},
    )
    assert resp.status_code == 403
    assert sender.texts == []


def test_missing_signature_is_rejected(settings, sender, faq):
    client = make_client(settings, sender, faq)
    resp = client.post(
        "/webhook",
        content=json_dumps(webhook_payload("PRICE")).encode("utf-8"),
    )
    assert resp.status_code == 403
    assert sender.texts == []


def test_invalid_json_is_400(settings, sender, faq):
    client = make_client(settings, sender, faq)
    body = b"{ not json"
    resp = client.post(
        "/webhook",
        content=body,
        headers={"X-Hub-Signature-256": sign(body, settings.app_secret)},
    )
    assert resp.status_code == 400


def test_duplicate_delivery_is_ignored(settings, sender, faq):
    client = make_client(settings, sender, faq)
    payload = webhook_payload("PRICE", msg_id="wamid.SAME")
    assert _post(client, payload, settings.app_secret).status_code == 200
    assert _post(client, payload, settings.app_secret).status_code == 200
    assert len(sender.texts) == 1  # only the first delivery replies


def test_non_text_messages_are_ignored(settings, sender, faq):
    client = make_client(settings, sender, faq)
    payload = webhook_payload("PRICE")
    payload["entry"][0]["changes"][0]["value"]["messages"][0] = {
        "from": "255712345678",
        "id": "wamid.IMG",
        "timestamp": "1766294400",
        "type": "image",
        "image": {"mime_type": "image/jpeg", "sha256": "abc", "id": "media-1"},
    }
    resp = _post(client, payload, settings.app_secret)
    assert resp.status_code == 200
    assert sender.texts == []


def test_multiple_messages_in_one_webhook(settings, sender, faq):
    client = make_client(settings, sender, faq)
    payload = webhook_payload("HELP", msg_id="wamid.A")
    payload["entry"][0]["changes"][0]["value"]["messages"].append(
        {"from": "255700000001", "id": "wamid.B", "timestamp": "1766294401",
         "type": "text", "text": {"body": "hours"}}
    )
    resp = _post(client, payload, settings.app_secret)
    assert resp.json() == {"status": "ok", "accepted": 2}
    assert len(sender.texts) == 2
    recipients = {to for to, _ in sender.texts}
    assert recipients == {"255712345678", "255700000001"}


def test_status_updates_are_harmless(settings, sender, faq):
    client = make_client(settings, sender, faq)
    payload = {
        "object": "whatsapp_business_account",
        "entry": [
            {
                "id": "1029384756",
                "changes": [
                    {
                        "value": {
                            "messaging_product": "whatsapp",
                            "statuses": [
                                {"id": "wamid.OUT", "status": "delivered", "timestamp": "1766294400"}
                            ],
                        },
                        "field": "messages",
                    }
                ],
            }
        ],
    }
    resp = _post(client, payload, settings.app_secret)
    assert resp.status_code == 200
    assert sender.texts == []


# ── health ─────────────────────────────────────────────────────────────────


def test_health_reports_configured_state(settings, sender, faq):
    client = make_client(settings, sender, faq)
    data = client.get("/health").json()
    assert data["status"] == "ok"
    assert data["faq_rules"] == len(faq.rules)
    assert data["missing_credentials"] == []
