# TC Icons

450 open-source, live stroke-only SVG icons across 14 categories — drawn on a `24×24 px` grid (`20×20 px` live area) with consistent `1.5 px` round strokes, built for **TC | Design System**.

## Features

- **450 Live Stroke-Only SVGs** organized in `icons/[category]/[name].svg` and `public/icons/[category]/[name].svg`
- **Instant Search & Synonym Matching** (search by icon name, category, or related tags like `back`, `arrow`, `previous`, `trash`, `delete`)
- **Category Filtering** across all 14 categories
- **Live Resizing & Stroke Weight Controls** (`1`, `1.5`, `2` px stroke; `16`, `20`, `24`, `32`, `48` px preview & export size)
- **Interactive Preview Modal** with `24×24` pixel grid, clickable tags, **Copy SVG**, **Copy JSX**, and **Download SVG**
- **Download All (.zip)** bundles all 450 SVGs at your chosen stroke width and size
- **Dark & Light Mode** following system preference with persistent override

## Local Development

```bash
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.

## Build for Production (GitHub Pages / Vercel / Cloudflare)

```bash
npm run build
```

## Repository Structure

```text
tc-icons/
├── icons/                # All 450 standalone SVG files organized by category (GitHub-ready)
├── public/icons/         # Static SVG assets served by the web app
├── src/
│   ├── data/icons.json   # Complete icon manifest (name, label, category, tags, svg paths)
│   ├── App.tsx           # Interactive icon browser, search, filter, preview dialog & ZIP export
│   ├── styles.css        # Black-first Light & Dark design system tokens (light-dark())
│   └── main.tsx
├── package.json
├── README.md
└── LICENSE (MIT)
```

## License

MIT — free for personal and commercial use.
