# Project Structure — Pickup Trucks USA

Repository: https://github.com/palmyflask/Pickup-Trucks-USA

A static website (HTML + CSS + JavaScript) plus a Vercel Serverless
backend (`api/` + Supabase) that is dormant until the owner sets it up
(see `backend/SETUP.md`). No framework, no build step. Open `index.html`
in a browser or serve the folder with any static host.

## Folder layout

```
Pickup-Trucks-USA/
├── index.html                  # Homepage (the only page so far)
├── README.md                   # Project overview
├── .gitignore                  # OS / editor / log files
│
├── css/
│   ├── variables.css           # :root design tokens + dark-mode variables
│   ├── style.css               # All component and layout styles
│   ├── responsive.css          # ALL responsive rules (desktop/tablet/mobile)
│   ├── auth.css                # Auth pages + admin dashboard styles
│   └── chat.css                # Community chat + help desk panels/buttons
│
├── js/
│   ├── data.js                 # BRANDS (11) and TRUCKS (26) arrays — data source of truth
│   ├── search.js               # State, search, filters, sort, brand + truck rendering
│   ├── compare.js              # Compare tray, add/remove, compare dialog
│   ├── gallery.js              # Photo lightbox (openLightbox)
│   ├── auth.js                 # Browser auth helper (Supabase Auth over REST)
│   ├── nav.js                  # Hamburger menu toggle
│   ├── chat.js                 # Community chat + AI help desk UI (+ Tidio loader)
│   └── script.js               # Init calls only (renderBrands, renderTrucks)
│
├── components/
│   ├── header.html             # Reusable header snippet (copy into pages)
│   ├── footer.html             # Reusable footer snippet (copy into pages)
│   └── chat.html               # Reusable chat buttons + panels snippet
│
├── pages/
│   ├── login.html              # Log in (needs the backend turned on)
│   ├── signup.html             # Sign up (needs the backend turned on)
│   └── account.html            # My Account (needs the backend turned on)
│
├── admin/
│   └── index.html              # Admin dashboard, view-only (needs backend)
│
├── api/                        # Vercel Serverless Functions (zero deps)
│   ├── _lib.js                 # Shared helpers (not a route)
│   ├── health.js · config.js · trucks.js · auth.js · saved.js
│   ├── admin.js                # Admin content management (incl. chat/support tables)
│   ├── chat.js                 # Community chat (GET latest 50, POST signed-in)
│   ├── support.js              # Help-desk tickets (POST anyone, GET admin)
│   ├── helpdesk.js             # AI help desk (Google Gemini, GEMINI_API_KEY)
│   └── README.md               # Endpoint reference
│
├── backend/
│   ├── schema.sql              # Whole database: 11 tables + chat_messages + support_messages, RLS, seed data
│   ├── README.md               # How the backend fits together + env vars + Tidio
│   └── SETUP.md                # Phone-friendly checklist to turn it on
│
├── data/
│   ├── manufacturers.json      # Mirror of the BRANDS array (11 brands)
│   └── trucks.json             # Mirror of the TRUCKS array (26 trucks)
│
├── images/                     # Truck photos (image-01..11.jpg)
│
└── docs/
    ├── PROJECT-STRUCTURE.md    # This file
    ├── DEVELOPMENT.md          # How to run and edit the site
    ├── FEATURES.md             # What works now, and what does not exist yet
    └── DATABASE.md             # Data shape and spec-verification policy
```

## Notes

- `images/` still lives at the root. Moving it to `assets/images/` is planned but deferred — it requires updating 12 references and deleting the old folder, which the GitHub push tool cannot do. Do it via the GitHub web UI later, with a full link check afterward.
- The old root `style.css` and `script.js` are still in the repository alongside the new `css/` and `js/` copies (the push tool cannot delete files). `index.html` now loads only the `css/` and `js/` versions. Remove the root copies via the GitHub web UI once the new layout is verified live.
- `data/*.json` are mirrors of `js/data.js` only. The live page loads `js/data.js` through a `<script>` tag — it does **not** `fetch()` the JSON files. Do not switch to `fetch()` without verifying on the live GitHub Pages deployment first (`fetch()` fails on `file://`). (Exception: `api/helpdesk.js` and `api/trucks.js` read the JSON files server-side on Vercel, bundled via `vercel.json` `includeFiles`.)
- `components/*.html` are reference snippets to copy into pages — never `fetch()` them (fails on `file://`).
- The backend (`api/` + `backend/schema.sql`) is dormant until the owner follows `backend/SETUP.md` (Supabase project + 3 env vars in Vercel). Until then the auth pages, community chat, and AI help desk say plainly they are not turned on yet, and `/api/trucks` serves the static fallback. The AI help desk also needs a free Gemini key (`GEMINI_API_KEY`); Tidio live chat needs a real public key in `js/chat.js` (`TIDIO_PUBLIC_KEY`).
- No `pages/` for trucks/manufacturers/compare/customization/color-vault/videos/gallery/about/contact exist yet — the nav links to matching homepage anchors until Phase 4 builds them. No empty placeholder files.
