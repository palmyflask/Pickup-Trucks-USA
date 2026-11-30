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
`unauthorized` (401 — log in), `forbidden` (403 — admin only),
`method_not_allowed` (405), `invalid_*` (400 — bad input).
