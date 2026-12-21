# Clear Icons

450 open-source, live stroke & masked-fill SVG icons across 14 categories — drawn on a `24×24 px` grid (`20×20 px` live area) with consistent `1.5 px` round strokes.

## Features

- **450 Live SVGs** organized in `icons/[category]/[name].svg` and `public/icons/[category]/[name].svg`
- **Stroke & Reversed-Cutout Fill Modes** using true SVG `<mask>` transparent cutouts
- **Instant Search & Synonym Matching** (search by icon name, category, or related tags like `back`, `arrow`, `previous`, `trash`, `delete`)
- **Category Filtering** across all 14 categories
- **Live Resizing & Stroke Weight Controls** (`1`, `1.5`, `2` px stroke; `16`, `20`, `24`, `32` px preview & export size)
- **Interactive Preview Modal** with `24×24` pixel grid, **In UI** context preview, clickable tags, **Copy SVG**, and **Download SVG**
- **Download All (.zip)** bundles all 450 SVGs at your chosen style, stroke width, and size
- **Pure Monochrome Dark & Light Mode**

## Local Development

```bash
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.

## Build for Production

```bash
npm run build
```

## Repository Structure

```text
clear-icons/
├── icons/                # All 450 standalone SVG files organized by category
├── public/icons/         # Static SVG assets served by the web app
├── src/
│   ├── data/icons.json   # Complete icon manifest (name, label, category, tags, svg paths, fillModel)
│   ├── components/       # TopHeader, IconGrid, MorphableIcon, IconPreviewModal, Toast
│   ├── context/          # IconExplorerContext
│   └── styles/           # Pure monochrome Dark & Light tokens and layout CSS
├── package.json
├── README.md
└── LICENSE (MIT)
```

## License

MIT — free for personal and commercial use.
