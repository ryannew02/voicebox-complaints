# WhatsApp intake (Meta test number) — setup

OndaClara accepts anonymous reports over WhatsApp through the Meta WhatsApp Cloud API.
Code: [`whatsappBot.js`](../whatsappBot.js), routes `GET/POST /webhooks/whatsapp` in [`server.js`](../server.js).
The webhook returns **404 until all four env vars below are set**.

## Environment variables (names only — never commit values)

| Name | Where to get it |
|---|---|
| `WHATSAPP_PHONE_NUMBER_ID` | Meta app → WhatsApp → API Setup → "Phone number ID" (of the test number) |
| `WHATSAPP_ACCESS_TOKEN` | Same page → "Generate access token" (24 h) — or a System User token for longer demos |
| `WHATSAPP_APP_SECRET` | Meta app → App settings → Basic → "App secret" (used to verify webhook signatures) |
| `WHATSAPP_VERIFY_TOKEN` | Any random string you choose; paste the same value into the webhook config |

## Meta setup (≈15 min)

1. <https://developers.facebook.com> → **Create app** → type **Business** → add the **WhatsApp** product.
2. **WhatsApp → API Setup**: note the test number's *Phone number ID*; under *To*, add up to **5 recipient phone numbers** (each verifies with a code).
3. **WhatsApp → Configuration → Webhook**: Callback URL `https://ondaclara-water.cloud.run/webhooks/whatsapp`, Verify token = your `WHATSAPP_VERIFY_TOKEN`, then **Verify and save** and subscribe to the **`messages`** field.
4. Set the four env vars on the Cloud Run service `complaint-board` and redeploy.
5. From an allow-listed phone, message the test number: `hi`.

## Conversation flow

`hi` → language buttons (EN/PT/ES) → category list (4 water categories) → optional text and up to 4 photos/videos (10 MB total) → **Send report**. Out-of-scope text gets the same short "water issues only" reply as the website. `menu`/`reset` restarts; **Cancel** aborts. Voice notes are declined (not transcribed or stored).

## Privacy & limits

- The sender's number is used only to reply and as an in-memory, salted-hash key for the 30-minute session and the 5-reports/hour limit. It is never written to Firestore or logs.
- Webhook calls must carry a valid `X-Hub-Signature-256` (HMAC of the raw body with the app secret); media is downloaded only from Meta-owned hosts, size/type/magic-byte checked like web uploads.
- Reports follow the normal 30-day retention. WhatsApp/Meta still see the sender's number — the bot says reports are anonymous *to the public*, not to Meta.
- Test-number limits: only allow-listed recipients can chat; a temporary token expires in 24 h.
