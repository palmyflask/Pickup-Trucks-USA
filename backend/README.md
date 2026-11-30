# Pickup Trucks USA — Backend

The backend is **Supabase** (Postgres + Auth) with **Vercel Serverless
Functions** in `api/` as the API layer. The frontend stays plain HTML/CSS/
vanilla JS. GitHub Pages serves the static site only — the `api/` folder is
ignored there, so the static site is unaffected.

## How it fits together

```
Browser (pages/login.html, pages/account.html, admin/index.html)
   │  Supabase Auth REST (sign-up / login) — public anon key only
   │  /api/* (our Vercel functions) — session token attached
   ▼
Vercel Serverless Functions (api/*.js, zero dependencies)
   │  service role key (server only) or the user's token (RLS applies)
   ▼
Supabase Postgres (backend/schema.sql)
   profiles · manufacturers · trucks · colors · wheels
   gallery_items · videos · saved_trucks · saved_comparisons
   saved_builds · favorites · chat_messages · support_messages
```

Plus two chat features (see `api/README.md` for endpoints):

- **Community chat** — human-to-human, signed-in users only, stored in
  `chat_messages` (RLS: anyone can read, only signed-in users can post).
- **Help desk** — two entry points that never fight:
  - *Built-in (primary):* the **AI help desk** (`api/helpdesk.js` → Google
    Gemini, free tier, grounded in `data/trucks.json` +
    `data/manufacturers.json`, never invents specs) plus **tickets**
    (`support_messages`, RLS: anyone can send, admins read all, users read
    their own). No fake auto-replies — the AI says when it does not know,
    and tickets are answered by a person later.
  - *Third-party (optional):* **Tidio** live chat. Only loads when a real
    Tidio public key is pasted into `TIDIO_PUBLIC_KEY` in `js/chat.js`.
    Until then the Tidio widget stays hidden and the built-in AI help desk
    is what visitors use. Tidio appears bottom-left, the built-in chat
    buttons bottom-right, so they never overlap.

## Files

- `backend/schema.sql` — the whole database: tables, Row Level Security
  policies, the profile trigger, and seed data (11 manufacturers, 26 trucks).
  Run it once in the Supabase SQL Editor.
- `backend/SETUP.md` — the exact checklist to create the Supabase project
  and wire it into Vercel (written for a phone).
- `api/_lib.js` — shared helpers (JSON responses, env vars, Supabase fetch,
  token verification, admin check). Not a route.
- `api/health.js` — `GET /api/health`, no auth.
- `api/config.js` — `GET /api/config`, returns the public Supabase URL +
  anon key for the browser. Never returns the service role key.
- `api/trucks.js` — `GET /api/trucks`. Database first, static
  `data/trucks.json` fallback (bundled via `vercel.json` `includeFiles`).
- `api/auth.js` — `POST /api/auth` sign-up / login via Supabase Auth.
- `api/telegram-auth.js` — `POST /api/telegram-auth`, "Sign in with
  Telegram": verifies the Telegram login hash against `TELEGRAM_BOT_TOKEN`,
  finds or creates a Supabase user linked by `profiles.telegram_id`, and
  returns a session in the same shape as `POST /api/auth` login. Telegram
  users get a synthetic email (`telegram_<id>@telegram.pickup-trucks-usa.local`)
  and a fresh random password per login — Telegram is the login, the
  password is never stored or shown. Returns 503 `telegram_not_configured`
  without the bot token (or the Supabase keys).
- `backend/migrations/001-telegram-id.sql` — adds `profiles.telegram_id`
  for databases created before Telegram sign-in existed (fresh installs
  get it from `schema.sql`). Safe to re-run.
- `api/saved.js` — `GET/POST/DELETE /api/saved`, the signed-in user's saved
  items. Uses the user's token so RLS enforces ownership.
- `api/admin.js` — `GET/POST/DELETE /api/admin`, admin-only content
  management (allowlisted tables, now including `chat_messages` and
  `support_messages`).
- `api/chat.js` — `GET/POST /api/chat`, community chat (signed-in posting).
- `api/support.js` — `POST/GET /api/support`, help-desk tickets.
- `api/helpdesk.js` — `POST /api/helpdesk`, the AI help desk (Google
  Gemini, key from `GEMINI_API_KEY` env var; Vercel only).
- `js/chat.js` + `css/chat.css` + `components/chat.html` — the community
  chat + AI help desk UI (floating buttons bottom-right, panels, Tidio
  loader with the `TIDIO_PUBLIC_KEY` placeholder).
- `api/README.md` — endpoint reference.
- `js/auth.js` — browser auth helper (no SDK; Supabase Auth over REST).
- `js/telegram.js` — "Sign in with Telegram" button (Telegram Login
  Widget). The bot username is the `TELEGRAM_BOT_USERNAME` constant at the
  top of the file — empty until the owner creates a bot (see
  `backend/SETUP.md` step 9). Until it is set, the button renders disabled
  with a "coming soon" note; once set, the real Telegram widget button
  appears and its callback posts to `/api/telegram-auth`, then signs the
  visitor in through `PTUAuth.setSession` and redirects to the account page.
- `pages/login.html`, `pages/signup.html`, `pages/account.html` — auth pages.
- `admin/index.html` — admin dashboard skeleton (view-only for now).

## Environment variables (Vercel → Project → Settings → Environment Variables)

| Variable | Value | Notes |
| --- | --- | --- |
| `SUPABASE_URL` | `https://<project>.supabase.co` | From Supabase → Settings → API |
| `SUPABASE_ANON_KEY` | anon / public key | From Supabase → Settings → API |
| `SUPABASE_SERVICE_ROLE_KEY` | service_role key | Mark **Sensitive** in Vercel. Never put it in the repo or the browser. |
| `GEMINI_API_KEY` | Google Gemini API key (free tier) | Powers the AI help desk. Get one free at **Google AI Studio** — https://aistudio.google.com/app/apikey — sign in, tap **Create API key**, copy it, add it in Vercel as `GEMINI_API_KEY` (mark **Sensitive**), then redeploy. Without it the AI help desk says plainly it is not turned on yet. The AI help desk only works on Vercel (never on GitHub Pages). |
| `GEMINI_MODEL` | `gemini-3.8-flash` | Optional. Only change if Google renames the model. |
| `TELEGRAM_BOT_TOKEN` | Telegram bot token from @BotFather | Powers "Sign in with Telegram" (`/api/telegram-auth`). The token is the bot's password — mark **Sensitive** in Vercel and never put it in the repo. The bot username goes in `TELEGRAM_BOT_USERNAME` at the top of `js/telegram.js` (a public name, not a secret). Without the token the endpoint returns 503 and the button stays disabled. See `backend/SETUP.md` step 9. |

After adding or changing env vars, redeploy in Vercel (Deployments → ⋯ → Redeploy).

## Security rules

- Passwords are never stored in plain text — Supabase Auth hashes them.
  This repo never sees a password except passing it to Supabase over HTTPS.
- The service role key lives only in Vercel env vars. It bypasses RLS, so it
  must never ship to the browser or be committed.
- Row Level Security is on for every table: public content is readable by
  anyone; saved data is owner-only; content writes are admin-only.
- Admins are set by the owner in SQL only:
  `update public.profiles set is_admin = true where email = 'owner@example.com';`

## Third-party live chat — Tidio (optional)

The built-in AI help desk above is the primary help desk. **Tidio** is an
extra, optional entry point for live human support (Tidio free tier has
live chat and an AI chatbot of its own). It is **off by default** — no key
is stored anywhere and no Tidio account exists yet.

To turn it on (free):

1. Go to **https://www.tidio.com** and create a free account.
2. In Tidio, open **Settings → Channels → Live Chat** (or **Settings →
   Installation**) and copy your **public key** — it is the string in the
   chat widget code, e.g. the `xxxxxx` in
   `//code.tidiochat.com/xxxxxx.js`. This is a public key, not a secret.
3. In the repo, open `js/chat.js` and paste the key into
   `TIDIO_PUBLIC_KEY` (replace the empty `''`).
4. Push the change and let Vercel redeploy (GitHub Pages gets it too).
5. The Tidio bubble then appears **bottom-left** on the site, while the
   built-in community chat and AI help desk buttons stay bottom-right —
   they never overlap. (Position is forced by the `#tidio-chat-iframe`
   rule in `css/chat.css`; if Tidio changes its markup, that rule may
   need updating.)

Until the key is added, Tidio stays hidden and visitors use the built-in
AI help desk. Never paste a real key into a public issue or chat message —
put it only in `js/chat.js` (a public key is meant to be embedded in the
page, but there is no reason to share it anywhere else).

## Sign in with Telegram

The login and sign-up pages have a **Sign in with Telegram** button
(Telegram Login Widget). It is **off by default** — no bot exists yet, so
the button renders disabled with a "coming soon" note and never pretends
to work.

To turn it on (free, see `backend/SETUP.md` step 9):

1. The bot is already created with **@BotFather** in Telegram and named
   **Pickup Trucks USA** (@pickuptrucksusa_bot). Copy the **token**
   BotFather gave for it (if you ever need a new bot: `/newbot`, name
   `Pickup Trucks USA`, username ending in `bot`).
2. In @BotFather, `/setdomain` → `pickup-trucks-usa.vercel.app` (Telegram
   only shows the button on registered domains).
3. Paste the bot username (`pickuptrucksusa_bot` — already set in
   `TELEGRAM_BOT_USERNAME` at the top of `js/telegram.js`; change that
   one line if the bot ever changes) and push.
4. Add `TELEGRAM_BOT_TOKEN` in Vercel (Sensitive) and redeploy.
5. If the database was created before Telegram sign-in existed, run
   `backend/migrations/001-telegram-id.sql` in the Supabase SQL Editor.

How it works: the widget hands the browser a signed auth object; the
browser posts it to `POST /api/telegram-auth`, which verifies the
HMAC-SHA256 hash against the bot token, finds or creates a Supabase user
linked by `profiles.telegram_id`, and returns a session. The bot token
never leaves the server. Telegram sign-in only works on the Vercel
address — never on GitHub Pages, where there is no API.

## What is NOT built yet

- Edit forms in the admin dashboard (currently view-only; `api/admin.js`
  already supports insert/update/delete for when the forms land).
- Color Vault submission + approve/reject flow (schema + `status` column
  exist; the submission form does not).
- The 3D truck builder and its saved-build editor (schema has
  `saved_builds.config` ready).
- Password reset email flow (Supabase supports it; no page wired up yet).
- Rate limiting / abuse controls beyond Supabase's own defaults.
