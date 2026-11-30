# Pickup Trucks USA

Pickup Trucks USA — every pickup truck brand in the United States. Browse 26 trucks from 11 brands, compare specs, read buying guides, and explore pickup history.

Live site: https://palmyflask.github.io/Pickup-Trucks-USA/

## Project structure

```
Pickup-Trucks-USA/
├── index.html                  # Homepage (the only page so far)
├── README.md
├── .gitignore
├── css/
│   ├── variables.css           # Design tokens + dark-mode variables
│   ├── style.css               # Component and layout styles
│   └── responsive.css          # Small-screen rules (compare table)
├── js/
│   ├── data.js                 # BRANDS (11) and TRUCKS (26) — data source of truth
│   ├── search.js               # Search, filters, sort, rendering
│   ├── compare.js              # Compare tray + dialog
│   ├── gallery.js              # Photo lightbox
│   └── script.js               # Init calls only
├── data/
│   ├── manufacturers.json      # Mirror of BRANDS
│   └── trucks.json             # Mirror of TRUCKS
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
