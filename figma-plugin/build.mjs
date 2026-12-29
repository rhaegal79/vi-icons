import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as esbuild from '../node_modules/esbuild/lib/main.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataDir = path.join(__dirname, '..', 'src', 'data');
const distDir = path.join(__dirname, 'dist');
fs.mkdirSync(distDir, { recursive: true });

// 1. Bundle Figma sandbox code (ES2017 for maximum QuickJS compatibility)
await esbuild.build({
  entryPoints: [path.join(__dirname, 'src', 'code.ts')],
  bundle: true,
  outfile: path.join(distDir, 'code.js'),
  target: ['es2017'],
  format: 'iife',
  logLevel: 'info'
});

// 2. Load all 7 icon collections (UI Icons + 6 additional asset collections)
const escapeScript = (raw) => raw.replace(/<\/script/gi, '<\\/script');

const iconsJsonRaw = fs.readFileSync(path.join(dataDir, 'icons.json'), 'utf8');
const iconsList = JSON.parse(iconsJsonRaw);

const collectionFiles = {
  'file-types': 'file-types.json',
  'social-ai': 'social-ai.json',
  'app-icons': 'app-icons.json',
  payments: 'payment-icons.json',
  flags: 'country-flags.json',
  cursors: 'cursor-icons.json'
};

const bundledCollections = {};
let otherAssetsCount = 0;
let otherVariantsCount = 0;

for (const [id, file] of Object.entries(collectionFiles)) {
  const raw = fs.readFileSync(path.join(dataDir, file), 'utf8');
  const parsed = JSON.parse(raw);
  bundledCollections[id] = parsed;
  otherAssetsCount += parsed.length;
  for (const item of parsed) {
    otherVariantsCount += Object.keys(item.variants || {}).length;
  }
}

const uiTemplate = fs.readFileSync(path.join(__dirname, 'src', 'ui.html'), 'utf8');
const uiOutput = uiTemplate
  .replace('/*__BUNDLED_ICONS__*/[]', escapeScript(iconsJsonRaw))
  .replace('/*__BUNDLED_COLLECTIONS__*/{}', escapeScript(JSON.stringify(bundledCollections)));

fs.writeFileSync(path.join(distDir, 'ui.html'), uiOutput, 'utf8');
console.log(
  `Built Vi Icons Figma Plugin -> figma-plugin/dist/{code.js, ui.html} (${iconsList.length} UI icons + ${otherAssetsCount} assets / ${otherVariantsCount} variants)`
);
