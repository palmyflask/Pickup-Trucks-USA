# Development — Pickup Trucks USA

## Run it locally

No build step and no dependencies to install. Any of these works:

```bash
# From this folder:
python3 -m http.server 8000
# then open http://localhost:8000

# or simply open index.html directly in a browser.
# Note: opening index.html from file:// works because data loads
# from js/data.js via a <script> tag, not fetch().
```

## How the code is organized

### CSS (`css/`)

Loaded in this order from `index.html`:

1. `css/variables.css` — `:root` design tokens (colors, shadows) plus the `prefers-color-scheme: dark` variable overrides. Change a color here and it changes everywhere.
2. `css/style.css` — all component and layout styles (hero, toolbar, brand cards, truck cards, compare tray/table, dialogs, info sections, steps, timeline, feature banner, footer).
3. `css/responsive.css` — the `max-width:640px` rules that restack the compare table on small screens. Loaded last so it wins.

### JavaScript (`js/`)

Loaded in this order from `index.html`. Plain `<script>` tags, no modules, no imports. Everything shares globals, so order matters:

1. `js/data.js` — `BRANDS` (11) and `TRUCKS` (26). The single source of truth for data. Edit truck/brand data here.
2. `js/search.js` — `state`, `fmt()`, `filtered()`, `renderBrands()`, `renderTrucks()`, and the search input / sort / class-pill listeners. Rendering lives here.
3. `js/compare.js` — `renderTray()`, `toggleCompare()`, and the Clear / Compare / Close dialog handlers.
4. `js/gallery.js` — `openLightbox(src, cap)` and the lightbox close handler.
5. `js/script.js` — init only: `renderBrands(); renderTrucks();`

Rules for editing:

- Do not rename the globals (`BRANDS`, `TRUCKS`, `state`, `renderBrands`, `renderTrucks`, `toggleCompare`, `openLightbox`, `fmt`) — other files call them by name.
- Do not convert to ES modules or `import`/`export` without changing every `<script>` tag and re-testing.
- Do not switch data loading to `fetch()` of `data/*.json` without verifying on the live GitHub Pages deployment — `fetch()` fails on `file://`.

## Adding a truck or brand

1. Add the object to `TRUCKS` or `BRANDS` in `js/data.js`.
2. Regenerate `data/trucks.json` / `data/manufacturers.json` so the mirrors stay in sync (they are generated from the same arrays).
3. If the truck has a photo, add the JPEG to `images/` as `image-NN.jpg` and set its `img` and `alt` fields. Trucks without `img` render a gradient placeholder card.

## Deployment

The site is deployed with GitHub Pages from the `main` branch, root folder:

Live URL: https://palmyflask.github.io/Pickup-Trucks-USA/

After pushing to `main`, Pages rebuilds in about a minute. Check the live URL after any change that touches `index.html`, `css/`, `js/`, or `images/`.
