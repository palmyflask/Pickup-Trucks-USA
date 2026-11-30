# Features — Pickup Trucks USA

## What works now

Verified by reading the code and testing the live site:

- **Search** — live text search across truck name, brand, size class, fuel string, and the "known for" description. Try "diesel", "Raptor", "electric".
- **Size-class filter pills** — All / Compact / Midsize / Full-size / Heavy Duty / Electric, with pressed state.
- **Brand filter** — tap a brand card to show only that brand's trucks; tap again to clear; auto-scrolls to the lineup.
- **Sort** — Name A–Z, Most towing, Most payload.
- **Truck cards** — brand, name, class + fuel badges, max towing, max payload, "known for" line, add-to-compare button. Result count ("N of 26 trucks") and an empty-state message.
- **Compare** — add up to 3 trucks (adding a 4th drops the oldest); tray shows the slots; "Compare trucks" enables at 2+ and opens a modal table comparing Size class, Power, Max towing, Max payload, Known for.
- **Photo lightbox** — tap a truck photo to open it enlarged with a caption. Works for the 10 trucks that have photos.
- **Responsive layout** — one responsive site with two distinct layouts:
  desktop (≥1024px: full horizontal nav, 3-column truck grid, 4-column
  brands, buying guide + history side by side) and mobile (≤640px:
  hamburger menu, single-column trucks, 2-column brands, full-width
  search with horizontally scrolling pills, compare tray as a fixed
  bottom bar with a count, 44px touch targets, no horizontal overflow);
  tablet (641–1023px) sits between with a 2-column truck grid and a
  condensed nav. All responsive rules live in `css/responsive.css`.
- **Site header + footer** — shared header (wordmark, real site nav:
  Trucks, Manufacturers, Compare, Customization, Color Vault, Videos,
  Gallery, About, Contact — each pointing at the matching homepage
  section anchor until its real page is built in Phase 4) and footer
  (site links, Gabe Farrell Productions, disclaimer). Reusable snippets
  in `components/header.html` / `components/footer.html`.
- **Dark mode** — follows the system `prefers-color-scheme` setting.
- **User accounts (dormant until Supabase is set up)** — sign-up, login,
  My Account, saved trucks/comparisons/builds/favorites. The pages and
  API exist (`pages/login.html`, `pages/signup.html`, `pages/account.html`,
  `api/auth.js`, `api/saved.js`); they say plainly they are not turned on
  yet until the Supabase env vars are set in Vercel (see
  `backend/SETUP.md`).
- **Admin dashboard (dormant until Supabase is set up)** — `admin/index.html`
  (view-only for now) + `api/admin.js`. It also reads the chat and help-desk
  tables.
- **Backend (dormant until Supabase is set up)** — Vercel Serverless
  Functions in `api/` + Supabase schema in `backend/schema.sql` (11 tables
  + chat/help tables). Works only on the Vercel deployment, never on
  GitHub Pages. `/api/trucks` falls back to the static `data/trucks.json`
  until the database is live.
- **Community chat (dormant until Supabase is set up)** — floating
  "Community chat" button opens a real chat panel; messages are stored in
  Supabase (`chat_messages`) and shown to everyone. Signed-in users can
  post; signed-out visitors see "sign in to chat" with a login link. When
  the backend is not configured the panel says so plainly instead of
  faking a chat.
- **AI help desk (dormant until a free Gemini key is set)** — floating
  "Help desk" button (also in the header nav and footer) opens a help-desk
  panel with two tabs: **Ask AI** — a real AI that answers from the site's
  real truck data via `api/helpdesk.js` (Google Gemini, `GEMINI_API_KEY`
  env var, Vercel only) and says when it does not know, never inventing
  specs or prices — and **Message the team** — a real ticket stored in
  Supabase (`support_messages`) for an admin to read/reply to later, plus
  help/FAQ links. No fake instant auto-replies.
- **Tidio live chat (optional, off until a key is added)** — a third-party
  live-chat bubble (Tidio free tier) that appears bottom-left once a real
  public key is pasted into `TIDIO_PUBLIC_KEY` in `js/chat.js`. Until then
  it stays hidden and the built-in AI help desk is what visitors use.
  See `backend/SETUP.md` step 8.
- **Static content** — size-class explainers, 5-step buying guide, American pickup history timeline (1917–today), Gabe Farrell Productions banner linking to https://youtube.com/@gabefarrellproductions, footer disclaimer.

## What does NOT exist yet

Do not claim any of these work — they are planned, not built:

- **Manufacturer pages** — brands exist only as cards on the homepage. No `pages/manufacturers.html` yet.
- **Per-truck detail pages** — trucks exist only as cards. No detail pages.
- **3D truck builder** — no Three.js, no model, no configurator.
- **GFP Truck Color Vault** — no color data of any kind in the project.
- **Video directory** — one external YouTube link only; no embeds, no video pages.
- **Photo gallery page** — only per-truck photos plus the lightbox. Only 10 of 26 trucks have a photo.
- **Customization center** — no wheels, tires, lift kits, or accessories data.
- **Admin edit forms** — the admin dashboard is view-only for now; the API already supports insert/update/delete.
- **Color Vault submission + approve/reject** — schema exists, no form yet.
- **Password reset** — Supabase supports it; no page wired up yet.
- **JSON data loading** — `data/*.json` are mirrors only; the live page loads `js/data.js`, not the JSON files.
- **Global search** — the existing search covers trucks and brands only (name, brand, class, fuel, description). It does not search wheels, colors, videos, or builds, and there is no search-results page.
- **More truck specs** — per truck there is no model year, trim, cab, bed length, engine detail (beyond the fuel string), horsepower, torque, transmission, drivetrain, MSRP, exterior colors, interior options, or factory wheels/tires. See `DATABASE.md`.
