# Project Structure — Pickup Trucks USA

Repository: https://github.com/palmyflask/Pickup-Trucks-USA

A pure static website (HTML + CSS + JavaScript). No framework, no build step, no backend. Open `index.html` in a browser or serve the folder with any static host.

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
│   └── responsive.css          # max-width:640px rules (compare table)
│
├── js/
│   ├── data.js                 # BRANDS (11) and TRUCKS (26) arrays — data source of truth
│   ├── search.js               # State, search, filters, sort, brand + truck rendering
│   ├── compare.js              # Compare tray, add/remove, compare dialog
│   ├── gallery.js              # Photo lightbox (openLightbox)
│   └── script.js               # Init calls only (renderBrands, renderTrucks)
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
- `data/*.json` are mirrors of `js/data.js` only. The live page loads `js/data.js` through a `<script>` tag — it does **not** `fetch()` the JSON files. Do not switch to `fetch()` without verifying on the live GitHub Pages deployment first (`fetch()` fails on `file://`).
- No `pages/`, `components/`, `admin/`, or `backend/` folders exist yet. They are added one at a time in later phases, only when the feature they support is actually built. No empty placeholder files.
