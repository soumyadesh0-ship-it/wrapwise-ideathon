# Assets Folder Guide

- `logo/` — Brand mark (`butterfly.svg`) and wordmark (`wordmark.svg`). Replace both placeholder SVGs with your own files.
- `decor/` — Standalone corner lime squiggle SVGs (`squiggle-lime.svg`, `squiggle-lime-br.svg`, `squiggle-corner.svg`). Each is a separate SVG so you can swap them individually.
- `fonts/` — Optional local font files (`display.woff2`). The Canva theme loads Agbalumo, Archivo Black, and Poppins from Google Fonts.
- `images/` — Drop your own roadmap, product, packaging, marketing, and team photos here, then update their paths in `content/site.js`.
- `video/` — Place a local overview video (e.g. `overview.mp4`) here and point `SITE.video.src` to `assets/video/overview.mp4`.
- `backgrounds/` — Optional background textures/patterns referenced from `styles/theme.css` via `--bg-image`.
