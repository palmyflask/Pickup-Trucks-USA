# Pickup Trucks USA

Pickup Trucks USA — every pickup truck brand in the United States. Browse 26 trucks from 11 brands, compare specs, read buying guides, and explore pickup history.

Live site: https://palmyflask.github.io/Pickup-Trucks-USA/ (static) and https://pickup-trucks-usa.vercel.app (static + backend API).

## Backend (Supabase + Vercel Serverless Functions)

User accounts, saved trucks/comparisons/builds, and the admin dashboard run
on Supabase (Postgres + Auth) with API functions in `api/` (see
`backend/README.md` and `api/README.md`). The backend is a foundation: it
needs a Supabase project + env vars in Vercel before logins work — follow
`backend/SETUP.md`. Until then the login/sign-up pages say so plainly
instead of pretending to work. GitHub Pages serves the static site only;
the API runs on Vercel.

## Project structure

```
Pickup-Trucks-USA/
├── index.html                  # Homepage (the only page so far)
├── README.md
├── .gitignore
├── vercel.json                 # Bundles data/trucks.json into api/trucks.js
├── css/
│   ├── variables.css           # Design tokens + dark-mode variables
│   ├── style.css               # Component and layout styles
│   ├── responsive.css          # Small-screen rules (compare table)
│   └── auth.css                # Auth / account / admin page styles
├── js/
│   ├── data.js                 # BRANDS (11) and TRUCKS (26) — data source of truth
│   ├── search.js               # Search, filters, sort, rendering
│   ├── compare.js              # Compare tray + dialog
│   ├── gallery.js              # Photo lightbox
│   ├── auth.js                 # Browser auth helper (Supabase Auth over REST)
│   └── script.js               # Init calls only
├── data/
│   ├── manufacturers.json      # Mirror of BRANDS
│   └── trucks.json             # Mirror of TRUCKS
├── api/                        # Vercel Serverless Functions (backend)
│   ├── _lib.js                 # Shared helpers (not a route)
│   ├── health.js               # GET /api/health
│   ├── config.js               # GET /api/config (public Supabase config)
│   ├── trucks.js               # GET /api/trucks (DB first, static fallback)
│   ├── auth.js                 # POST /api/auth (sign-up / login)
│   ├── saved.js                # GET/POST/DELETE /api/saved
│   ├── admin.js                # GET/POST/DELETE /api/admin (admin only)
│   └── README.md               # Endpoint reference
├── backend/                    # Supabase setup
│   ├── schema.sql              # Tables + RLS + seed data
│   ├── README.md               # How the backend works
│   └── SETUP.md                # Checklist to turn the backend on
├── pages/
│   ├── login.html              # Log in
│   ├── signup.html             # Create an account
│   └── account.html            # Profile + saved items
├── admin/
│   └── index.html              # Admin dashboard (view-only for now)
├── images/                     # Truck photos (image-01..11.jpg)
└── docs/
    ├── PROJECT-STRUCTURE.md
    ├── DEVELOPMENT.md
    ├── FEATURES.md
    └── DATABASE.md
```

See `docs/PROJECT-STRUCTURE.md` for the full layout and `docs/DEVELOPMENT.md` for how to run and edit the site.

## What works now

Search, size-class and brand filters, sort (name / most towing / most payload), truck cards, compare up to 3 trucks, photo lightbox, responsive layout, dark mode. See `docs/FEATURES.md` for the full list and for what does not exist yet.

## Data policy

Towing and payload figures are maximum factory ratings for recent model years, not verified per-trim specs. Do not invent horsepower, torque, MSRP, trim, cab, bed, or color values — leave them blank or mark them unverified. See `docs/DATABASE.md`.
