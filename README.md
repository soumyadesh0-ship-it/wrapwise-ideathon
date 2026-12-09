# wrapwise — SBI Youth Ideathon 2026

A single-page, scroll-driven showcase of **wrapwise** by **Team Crimson (PCCOE, Pune)** for the **SBI Youth Ideathon 2026**.

Built with plain HTML, CSS, and vanilla JavaScript — no framework, no bundler, and no build step.

---

## Folder Structure

```text
wrapwise-ideathon/
├── index.html
├── styles.css
├── script.js
├── README.md
├── data/
│   ├── site.json       # Hero copy and section headings
│   ├── journey.json    # 5-stage "Who it's for" journey strip
│   ├── roadmap.json    # 9-milestone making roadmap
│   ├── gallery.json    # Product, packaging & marketing gallery tabs
│   ├── market.json     # Market statistics and sources
│   ├── costs.json      # Scale & sampling cost tables (INR)
│   ├── team.json       # Team Crimson member cards
│   └── contact.json    # Contact details and footer text
└── assets/
    ├── logo-white.svg
    ├── squiggle-lime.svg
    ├── fonts/          # Drop display.woff2 here (falls back to Shrikhand)
    ├── roadmap/        # step-1.jpg through step-9.jpg
    ├── gallery/
    │   ├── product/
    │   ├── packaging/
    │   └── marketing/
    └── team/           # member-1.jpg through member-4.jpg
```

---

## Editing Content (`/data/*.json`)

All copy, numbers, image paths, and contact details live in `/data/*.json` so you can update the site without editing `index.html`, `styles.css`, or `script.js`.

### Placeholder & Source Badges
- Any field set to `"TBD"` automatically renders a small lime **Placeholder** badge next to it until replaced.
- In `data/market.json`, any card with an empty `"source": ""` automatically shows a lime **Source needed** badge. Add `"source"` and `"sourceUrl"` to display a clickable citation link.

### Images & WebP Support
- Replace the placeholder `.jpg` files in:
  - `assets/roadmap/step-1.jpg` … `step-9.jpg`
  - `assets/gallery/product/`, `assets/gallery/packaging/`, `assets/gallery/marketing/`
  - `assets/team/member-1.jpg` … `member-4.jpg`
- To serve **WebP** with a JPG fallback, add a `.webp` file next to the `.jpg` and set the `"webp"` field in the corresponding JSON entry (e.g., `"webp": "assets/roadmap/step-1.webp"`). When `"webp"` is empty (`""`), the site loads `"image"` directly.
- All below-the-fold images use native `loading="lazy"`.

### Custom Display Font
- Place your hand-drawn bubbly lettering font at `assets/fonts/display.woff2`.
- If `display.woff2` is absent, the stylesheet automatically falls back to Google Fonts **Shrikhand**.

### Cost Tables (`data/costs.json`)
- Enter plain numbers (for example `125000`) to format automatically with Indian digit grouping (`₹1,25,000`).
- In `scaleTable`, setting any `"totals"` cell to `"auto"` multiplies the unit cost by the column volume (`1000`, `5000`, `10000`). Setting `"summaryTotal.totals"` to `"auto"` sums that column's numeric rows.
- In `samplingTable`, setting `"total"` or `"summaryTotal.total"` to `"auto"` calculates `quantity * unitCost` and the grand total automatically.

---

## Local Preview

Because the page loads `/data/*.json` via `fetch()`, open it over a local HTTP server rather than `file://`:

```bash
npx serve .
```

Then open the printed `http://localhost:...` URL in your browser.

---

## Deploying

### GitHub Pages
1. Push this repository to GitHub (`main` branch).
2. Open **Settings → Pages** in your repository.
3. Under **Build and deployment**, select **Deploy from a branch**, choose `main` and `/ (root)`, and click **Save**.
4. Your site will be live at `https://<username>.github.io/<repo-name>/` (all asset and JSON paths are relative, so subpaths work out of the box).

### Netlify
1. Log in to Netlify and click **Add new site → Import an existing project** (or drag and drop the project folder in **Sites**).
2. Leave **Build command** blank and set **Publish directory** to `.` (root).
3. Click **Deploy site**.
