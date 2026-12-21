# WhatsApp FAQ bot

A small, self-contained **keyword/FAQ bot** for WhatsApp, built on the
official **Meta WhatsApp Cloud API** with **Python + FastAPI**.

Send it a message on WhatsApp → it matches your keywords (`faq.json`) →
it replies with the matching answer (with a short "typing…" delay for a
human feel).

```
WhatsApp user ──▶ Meta Cloud API ──▶ POST /webhook (this bot) ──▶ keyword match
                                     ◀── 200 OK (instant ack)
                                     └──▶ typing… ──▶ reply via Graph API
```

> Not affiliated with WhatsApp / Meta. Uses the official Cloud API, so you
> need a Meta developer account (free tier available).

---

## Features

- **Official Cloud API** — no QR codes, no unofficial libraries, no ban risk
- **Webhook verification** — `hub.verify_token` handshake + `X-Hub-Signature-256`
  HMAC validation of every POST (rejects forged payloads)
- **Editable FAQ** — all rules live in [`faq.json`](faq.json); no code changes
  needed to add answers
- **Smart matching** — case/punctuation-insensitive, word-boundary matching
  ("hi" never fires inside "this"), priority rules, longest-phrase-wins,
  randomized reply variants, friendly fallback for unknown input
- **Natural feel** — optional "typing…" indicator and reply delay
- **Duplicate protection** — replays of the same message id are ignored
- **Health endpoint** — `/health` reports rule count and missing credentials
- **Tested** — 20+ unit/integration tests, zero network I/O

---

## 1. Meta app setup (one time)

1. Create an app at <https://developers.facebook.com/apps> → type **Business**.
2. In the app, add the **WhatsApp** product → note your **Phone number ID**
   (API Setup page) and send yourself the test message if you like.
3. Create a **System User token** (Business Settings → System users) with the
   *whatsapp_business_messaging* permission — or use the temporary token from
   API Setup for quick tests (expires in 24 h).
4. App Dashboard → Settings → Basic → copy the **App secret**.
5. You'll register the webhook URL in step 3 below (it needs your bot running).

## 2. Configure

```bash
cd whatsapp-bot
python3 -m venv venv && source venv/bin/activate
pip install -r requirements.txt
cp .env.example .env    # then edit .env
```

| Variable | Required | Purpose |
| --- | --- | --- |
| `VERIFY_TOKEN` | ✅ | Any string you invent; must match the webhook config in Meta |
| `APP_SECRET` | ✅ prod | Verifies `X-Hub-Signature-256`; empty = skip (dev only) |
| `ACCESS_TOKEN` | ✅ | System User token for the Graph API |
| `PHONE_NUMBER_ID` | ✅ | WhatsApp phone number ID |
| `SIMULATE_TYPING` | – | Show "typing…" before replying (default `true`) |
| `REPLY_DELAY` | – | Seconds the typing indicator shows (default `1.0`) |
| `MARK_READ` | – | Blue-tick inbound messages before replying (default `false`) |
| `FAQ_FILE` | – | Path to the rules file (default `faq.json`) |
| `LOG_LEVEL` | – | `INFO` by default |

## 3. Run it

```bash
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

Your bot needs a **public HTTPS URL** for Meta to reach it:

```bash
ngrok http 8000     # → https://xxxx.ngrok-free.app
```

Then in Meta App Dashboard → WhatsApp → Configuration → Webhook:

- **Callback URL**: `https://xxxx.ngrok-free.app/webhook`
- **Verify token**: the `VERIFY_TOKEN` value from your `.env`
- Subscribe to the **Messages** field.

Send a WhatsApp message to your test number (`HELP`, `PRICE`, `hello`…) and
watch the logs.

## 4. Editing the FAQ

All answers live in [`faq.json`](faq.json):

```jsonc
{
  "fallback": "Shown when nothing matches…",
  "rules": [
    {
      "id": "price",
      "priority": 5,                       // higher wins over lower
      "patterns": ["price", "bei", "how much"],
      "responses": ["Answer A", "Answer B"]  // one is picked at random
    }
  ]
}
```

- **patterns** — matched case-insensitively as whole words/phrases after
  punctuation is stripped (`"PRICE!"` matches `price`).
- **priority** — ties are broken by the *longest* pattern, so
  `"how much does it cost"` beats a stray `hi`.
- Restart the server after editing (rules load at startup).

## Tests

```bash
pytest
```

Tests inject a fake sender, so they run fully offline.

## Docker

```bash
docker build -t whatsapp-faq-bot .
docker run --rm -p 8000:8000 --env-file .env whatsapp-faq-bot
```

## Endpoints

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/webhook` | Meta verification handshake (echoes `hub.challenge`) |
| `POST` | `/webhook` | Inbound messages & delivery statuses |
| `GET` | `/health` | Liveness + config sanity check |

## Notes & limits

- **24-hour window**: WhatsApp only lets you send free-form text within 24 h
  of the user's last message; outside it you must use pre-approved *message
  templates*. Keep the FAQ replies inside the window (or add templates later).
- **State**: dedupe ids are in-memory — run a single instance (or move the
  `seen` set to Redis/Supabase if you scale out).
- **Token expiry**: System User tokens don't expire by default but can be
  revoked; rotate in `.env` when needed.
- Text replies are capped at 4096 characters by WhatsApp.
