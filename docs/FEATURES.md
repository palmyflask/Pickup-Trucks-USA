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
- **Responsive layout** — grids reflow on tablet and mobile; the compare table stacks under 640px.
- **Dark mode** — follows the system `prefers-color-scheme` setting.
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
- **User accounts** — no sign-up, login, profiles, or saved items.
- **Admin dashboard** — no admin pages, no auth, no backend.
- **Backend** — the site is static-only (GitHub Pages cannot run one).
- **JSON data loading** — `data/*.json` are mirrors only; the live page loads `js/data.js`, not the JSON files.
- **Global search** — the existing search covers trucks and brands only (name, brand, class, fuel, description). It does not search wheels, colors, videos, or builds, and there is no search-results page.
- **More truck specs** — per truck there is no model year, trim, cab, bed length, engine detail (beyond the fuel string), horsepower, torque, transmission, drivetrain, MSRP, exterior colors, interior options, or factory wheels/tires. See `DATABASE.md`.
