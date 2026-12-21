import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as esbuild from '../node_modules/esbuild/lib/main.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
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

// 2. Build self-contained UI HTML with bundled offline catalog fallback
const uiTemplate = fs.readFileSync(path.join(__dirname, 'src', 'ui.html'), 'utf8');
const iconsJsonRaw = fs.readFileSync(path.join(__dirname, '..', 'src', 'data', 'icons.json'), 'utf8');
const safeJson = iconsJsonRaw.replace(/<\/script/gi, '<\\/script');
const uiOutput = uiTemplate.replace('/*__BUNDLED_ICONS__*/[]', safeJson);

fs.writeFileSync(path.join(distDir, 'ui.html'), uiOutput, 'utf8');
console.log('Built Clear Icons Figma Plugin -> figma-plugin/dist/{code.js, ui.html}');
