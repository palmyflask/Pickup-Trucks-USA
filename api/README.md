# Pickup Trucks USA — API

Vercel Serverless Functions in `api/`. Each file is one endpoint. They run on
Vercel only — GitHub Pages ignores the `api/` folder, so the static site is
unaffected there. Zero dependencies: Supabase is called over plain `fetch`.

Shared helpers live in `api/_lib.js` (Vercel does not route files starting
with `_`). Environment variables (set in Vercel, never in the repo):

| Variable | Where | Used for |
| --- | --- | --- |
| `SUPABASE_URL` | Vercel env vars | Supabase project URL |
| `SUPABASE_ANON_KEY` | Vercel env vars | Public key (browser + public reads) |
| `SUPABASE_SERVICE_ROLE_KEY` | Vercel env vars (Sensitive) | Server-side admin reads/writes |
| `GEMINI_API_KEY` | Vercel env vars (Sensitive) | Google Gemini API key (free tier) — powers the AI help desk (`/api/helpdesk`). Get one free from Google AI Studio (see `backend/SETUP.md`). Without it the AI help desk says plainly it is not turned on yet and never fakes answers. |
| `GEMINI_MODEL` | Vercel env vars (optional) | Gemini model name, default `gemini-3.8-flash`. |
| `TELEGRAM_BOT_TOKEN` | Vercel env vars (Sensitive) | Telegram bot token from @BotFather — powers "Sign in with Telegram" (`/api/telegram-auth`). The bot username (public, not a secret) is `pickuptrucksusa_bot`, set in `TELEGRAM_BOT_USERNAME` at the top of `js/telegram.js`. Without the token the endpoint returns 503 `telegram_not_configured` and the button stays disabled (see `backend/SETUP.md` step 9). |
| `WHATSAPP_PHONE_NUMBER_ID` | Vercel env vars | WhatsApp Business Phone Number ID (digits) — powers "Sign in with WhatsApp" (`/api/whatsapp-send-code`, `/api/whatsapp-verify-code`). It must belong to the WhatsApp Business number **+1 850-716-5099**, which is the number the codes are sent from. Without it (or the access token) the endpoints return 503 `whatsapp_not_configured` and the button says plainly it is not turned on yet (see `backend/SETUP.md` step 10). |
| `WHATSAPP_ACCESS_TOKEN` | Vercel env vars (Sensitive) | WhatsApp Business permanent access token — same as above. The token that lets the site send WhatsApp messages. Never put it in the repo. |
| `WHATSAPP_TEMPLATE_NAME` | Vercel env vars (optional) | Pre-approved WhatsApp template name (one `{{1}}` body parameter for the code). When set, codes are sent through this template instead of a plain text message — the only way to reach people who have never messaged the business. |

## Endpoints

### `GET /api/health`
No auth. Returns `{ ok: true, timestamp, configured }`. Use it to check the
API is live.

### `GET /api/config`
No auth. Returns the **public** Supabase config the browser needs
(`{ url, anonKey }`). The service role key is never returned. Returns 503
`backend_not_configured` until the env vars are set.

### `GET /api/trucks`
No auth. Lists trucks. Reads the `trucks` table from Supabase when configured
and non-empty; otherwise falls back to the static `data/trucks.json` bundled
with the function (see `vercel.json` `includeFiles`), so the site keeps
working before Supabase is set up. Response: `{ source: "database"|"static", count, trucks }`.

### `POST /api/auth`
Body `{ action, email, password }`.
- `action: "signup"` — creates the account in Supabase Auth. Returns the user
  and, when email confirmation is off, the session. When confirmation is on,
  returns `needs_confirmation: true` and the user must click the email link.
- `action: "login"` — returns `{ user, session: { access_token, refresh_token, expires_in } }`.
- Passwords are never logged or stored here. Errors return 400/401 with a
  plain `message`.

### `POST /api/telegram-auth`
Body: the Telegram Login Widget auth object
`{ id, first_name, last_name, username, photo_url, auth_date, hash }`.
- Verifies the HMAC-SHA256 hash against `TELEGRAM_BOT_TOKEN` (Telegram's
  login-widget check) and rejects data older than 24 hours.
- Finds the Supabase user linked by `profiles.telegram_id` (or by the
  synthetic email `telegram_<id>@telegram.pickup-trucks-usa.local`), or
  creates one (email confirmed, random password the user never sees) and
  links the profile. Returns `{ user, session }` in the same shape as
  `POST /api/auth` login.
- Without `TELEGRAM_BOT_TOKEN` (or the Supabase keys): 503
  `telegram_not_configured`. Bad or stale Telegram data: 401
  `telegram_auth_invalid`. The bot token never leaves the server.
- Only works on Vercel — GitHub Pages has no API, so the button there
  stays disabled.

### `POST /api/whatsapp-send-code`
"Sign in with WhatsApp", step 1. Body `{ phone }` (international format,
e.g. `+1 850 716 5099`).
- Generates a random 6-digit code, stores only its SHA256 hash in
  `whatsapp_codes` (10-minute expiry, single-use), and sends it to the
  visitor in WhatsApp through Meta's WhatsApp Business Cloud API. Codes
  are sent from the WhatsApp Business number **+1 850-716-5099** (the
  sender is whichever number `WHATSAPP_PHONE_NUMBER_ID` belongs to).
  Returns `{ sent: true, expires_in: 600 }`. The code is never returned
  or logged, and the response never says whether a phone number exists.
- Sending is rate-limited to 3 codes per phone number per hour (429
  `rate_limited`). A plain text message is sent by default; when
  `WHATSAPP_TEMPLATE_NAME` is set, the code goes through that
  pre-approved template instead (templates are the only way to reach
  people who have never messaged the business).
- Without `WHATSAPP_PHONE_NUMBER_ID` / `WHATSAPP_ACCESS_TOKEN` (or the
  Supabase keys): 503 `whatsapp_not_configured`. Bad phone number: 400
  `invalid_phone`. Meta rejecting the send (e.g. the number is not on
  WhatsApp): 502 `whatsapp_send_failed`.

### `POST /api/whatsapp-verify-code`
"Sign in with WhatsApp", step 2. Body `{ phone, code }`.
- Verifies the 6-digit code (single-use, 10-minute expiry, 5 attempts —
  after 5 wrong guesses the code is locked). On success, finds the
  Supabase user linked by `profiles.phone` (or by the synthetic email
  `whatsapp_<digits>@whatsapp.pickup-trucks-usa.local`), or creates one
  (email confirmed, random password the user never sees) and links the
  profile. Returns `{ user, session }` in the same shape as
  `POST /api/auth` login.
- Wrong, expired, reused or over-attempted code: 401
  `whatsapp_code_invalid` (the message never says which one, so a code
  cannot be probed). Without the WhatsApp credentials (or the Supabase
  keys): 503 `whatsapp_not_configured`. The access token and the code
  never leave the server.
- Only works on Vercel — GitHub Pages has no API, so the button there
  says it is not turned on yet.

### `GET /api/saved` · `POST /api/saved` · `DELETE /api/saved`
Requires `Authorization: Bearer <access_token>`. The user's saved trucks,
comparisons, builds and favorites. Calls go to Supabase with the **user's**
token, so Row Level Security enforces that a user only touches their own rows.
- `GET` → `{ saved_trucks, saved_comparisons, saved_builds, favorites }`
- `POST { type: "truck", truck_id }` / `{ type: "comparison", name, truck_ids }` /
  `{ type: "build", name, truck_id, config }` / `{ type: "favorite", item_type, item_id }`
- `DELETE { type, id }`

### `GET /api/admin` · `POST /api/admin` · `DELETE /api/admin`
Requires a valid token **and** `is_admin = true` on the profile, otherwise
403. Tables allowlisted: `trucks`, `manufacturers`, `colors`, `wheels`,
`videos`, `gallery_items`, `chat_messages`, `support_messages`.
- `GET ?table=<name>` → `{ table, count, rows }`; no `table` → counts + rows
  for every table.
- `POST { table, row }` inserts; `POST { table, id, row }` updates.
- `DELETE { table, id }` deletes.

### `GET /api/chat` · `POST /api/chat`
Community chat (human-to-human, signed-in users only).
- `GET` → the latest 50 messages `{ messages: [{ id, user_id, author, message, created_at }] }`, oldest first.
- `POST { message }` — requires `Authorization: Bearer <access_token>`.
  The message (1–1000 chars) is stored in `chat_messages`; the author name
  comes from the profile, never from the request. Returns 503
  `backend_not_configured` until Supabase is set up.

### `POST /api/support` · `GET /api/support`
Help-desk tickets ("message the team"). No fake instant reply — a ticket is
stored for an admin to read/reply to later.
- `POST { message, email? }` — anyone. Signed-in users get `user_id` from
  their token; signed-out visitors must include an `email`. Message 1–2000
  chars. Stored in `support_messages` with `status: "open"`.
- `GET ?status=` — admin only (same check as `/api/admin`), latest 100.

### `POST /api/helpdesk` · `GET /api/helpdesk`
The AI help desk (Google Gemini). **Vercel only** — it needs the Gemini key
and the site's data files, neither of which exists on GitHub Pages.
- `POST { question, history? }` — question up to 500 chars, up to 6 past
  exchanges. The serverless function builds a system prompt at runtime from
  `data/trucks.json` + `data/manufacturers.json` (bundled via `vercel.json`
  `includeFiles`) with strict rules: answer only from the provided facts,
  never invent specs/prices/hp/MPG/trims; towing/payload are maximum factory
  ratings — say so and tell the visitor to confirm with the manufacturer; if
  it is not in the data, say so. Calls Gemini
  `generateContent` (`gemini-3.8-flash` by default) with temperature 0.3 and
  a 400-token cap. Returns `{ answer }`.
- `GET` → `{ configured: true|false }` only (never exposes the key).
- Without `GEMINI_API_KEY`: 503 `ai_not_configured` — the help-desk panel
  says plainly the AI is not turned on yet. Gemini errors return 502
  `ai_unavailable`.

### Tidio live chat (third-party, optional)
The built-in AI help desk above is the primary help desk. **Tidio** is a
separate, optional entry point for live human support: it only loads when a
real public key is pasted into `TIDIO_PUBLIC_KEY` in `js/chat.js` (see
`backend/SETUP.md`). Until then the Tidio widget stays hidden. Tidio is
positioned bottom-left (css/chat.css `#tidio-chat-iframe`) so it never
overlaps the built-in chat buttons (bottom-right) or the compare tray. No
Tidio key is hardcoded or stored anywhere — a key only exists after the
owner creates a free Tidio account and pastes it in.

## Errors

Every error is JSON: `{ error: "<code>", message: "<plain words>" }`.
Common codes: `backend_not_configured` (503 — set the env vars),
`telegram_not_configured` (503 — set `TELEGRAM_BOT_TOKEN`),
`whatsapp_not_configured` (503 — set `WHATSAPP_PHONE_NUMBER_ID` and
`WHATSAPP_ACCESS_TOKEN`), `whatsapp_code_invalid` (401 — wrong, expired,
reused or over-attempted WhatsApp code), `rate_limited` (429 — too many
WhatsApp codes sent to one number), `unauthorized` (401 — log in),
`forbidden` (403 — admin only), `method_not_allowed` (405),
`invalid_*` (400 — bad input).
