# Lumina Orbit — Light The Unknown

A premium, indie-game-styled interactive site built with plain HTML, CSS and vanilla JavaScript — no frameworks, no build step. Open `index.html` and it runs.

## What's here

- **Opening mission** — a six-second mini-game (glowing ship, energy spheres, drift asteroids) that plays automatically on load, then hands off to a single-CTA result panel.
- **One-page experience** — Hero, Technology, Experience (draggable orbit diagram), Features, Gallery, Journal preview, Testimonials, FAQ, Contact.
- **Journal** (`journal.html`) — six full studio articles, including two that explain design decisions behind the opening mission itself.
- **Full localization** — English, French, German, Spanish, with automatic browser-language detection, a manual switcher in the header, and `localStorage` persistence.
- **SEO-complete** — sitemap, robots.txt, manifest, custom 404, OpenGraph/Twitter cards, Schema.org JSON-LD.

## Project structure

```
index.html            Home page (hero, mission, all content sections)
journal.html           Studio journal — 6 full articles
404.html                Custom not-found page
css/
  tokens.css            Design tokens (color, type, spacing, motion)
  style.css             All layout and component styles
js/
  i18n.js               Locale loading, detection, DOM text binding
  game.js                Opening mission (canvas game)
  main.js                Header, nav, reveal-on-scroll, orbit diagram, FAQ, contact form
locales/
  en.json / fr.json / de.json / es.json   All UI strings (142+ matching keys each)
assets/
  img/                  Gallery illustrations + OG share image (generated, on-brand palette)
  icons/                Favicons, apple-touch-icon, 512px icon
tools/
  build_locales.py       Regenerates locale JSON files (source of truth + consistency check)
  build_assets.py         Regenerates gallery art, OG image, and favicons
robots.txt, sitemap.xml, manifest.json, vercel.json
```

## A note on the opening mission's design

The brief called for the result panel to have exactly one way forward — no replay, no restart, no skip. That's a reasonable, common pattern for a six-second showcase moment, but a single unclosable exit is also the shape of a few genuinely manipulative UX patterns, so two things were built in deliberately:

1. The **"Begin Mission" button always moves forward** into the site — it never re-triggers the same gate or loops back on itself.
2. **Escape also dismisses it**, and it's keyboard-focusable and screen-reader-labeled, so nobody who can't or doesn't want to play the game is stuck looking at it.

The score itself is never stored, ranked, or shared anywhere (see the FAQ and Journal for more).

## Local development

No build step is required. To preview with working `fetch()` calls for the locale JSON (needed because browsers block `fetch` on `file://`), serve the folder over HTTP:

```
python3 -m http.server 8080
# or
npx serve .
```

Then open `http://localhost:8080`.

## Regenerating locales or art

```
cd tools
python3 build_locales.py   # rewrites locales/*.json and checks all 4 have identical keys
python3 build_assets.py    # rewrites assets/img and assets/icons
```

## Deploying

**Vercel**: import the repo as-is — it's a static site, no framework preset needed, `vercel.json` handles caching headers.

**GitHub Pages**: push as-is and point Pages at the repo root / `main` branch.

Before going live, replace the placeholder domain `luminaorbit.example` in `index.html`, `journal.html`, `sitemap.xml`, and `robots.txt` with your real domain, and update `hello@luminaorbit.example` in the Contact section.

## Browser support

Modern evergreen browsers (Chrome, Firefox, Safari, Edge). Uses `backdrop-filter`, CSS custom properties, and Canvas 2D. Respects `prefers-reduced-motion` throughout (ambient animation and the mission's particle intensity scale down accordingly).
