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
   saved_builds · favorites
```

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
- `api/saved.js` — `GET/POST/DELETE /api/saved`, the signed-in user's saved
  items. Uses the user's token so RLS enforces ownership.
- `api/admin.js` — `GET/POST/DELETE /api/admin`, admin-only content
  management (allowlisted tables).
- `api/README.md` — endpoint reference.
- `js/auth.js` — browser auth helper (no SDK; Supabase Auth over REST).
- `pages/login.html`, `pages/signup.html`, `pages/account.html` — auth pages.
- `admin/index.html` — admin dashboard skeleton (view-only for now).

## Environment variables (Vercel → Project → Settings → Environment Variables)

| Variable | Value | Notes |
| --- | --- | --- |
| `SUPABASE_URL` | `https://<project>.supabase.co` | From Supabase → Settings → API |
| `SUPABASE_ANON_KEY` | anon / public key | From Supabase → Settings → API |
| `SUPABASE_SERVICE_ROLE_KEY` | service_role key | Mark **Sensitive** in Vercel. Never put it in the repo or the browser. |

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

## What is NOT built yet

- Edit forms in the admin dashboard (currently view-only; `api/admin.js`
  already supports insert/update/delete for when the forms land).
- Color Vault submission + approve/reject flow (schema + `status` column
  exist; the submission form does not).
- The 3D truck builder and its saved-build editor (schema has
  `saved_builds.config` ready).
- Password reset email flow (Supabase supports it; no page wired up yet).
- Rate limiting / abuse controls beyond Supabase's own defaults.
