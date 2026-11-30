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
`videos`, `gallery_items`.
- `GET ?table=<name>` → `{ table, count, rows }`; no `table` → counts + rows
  for every table.
- `POST { table, row }` inserts; `POST { table, id, row }` updates.
- `DELETE { table, id }` deletes.

## Errors

Every error is JSON: `{ error: "<code>", message: "<plain words>" }`.
Common codes: `backend_not_configured` (503 — set the env vars),
`unauthorized` (401 — log in), `forbidden` (403 — admin only),
`method_not_allowed` (405), `invalid_*` (400 — bad input).
