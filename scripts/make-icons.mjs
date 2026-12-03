// Renders public/favicon.svg to the PNG icons the PWA manifest needs.
// Run with: node scripts/make-icons.mjs   (uses the Playwright Chromium)
import { createRequire } from 'node:module';
// Playwright isn't a project dependency; it's resolved from wherever it's installed.
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
import { readFileSync } from 'node:fs';

const svg = readFileSync(new URL('../public/favicon.svg', import.meta.url), 'utf8');
const out = (f) => new URL(`../public/${f}`, import.meta.url).pathname;

const browser = await chromium.launch();
const page = await browser.newPage();
async function render(file, size, { padding = 0, bg = 'transparent' } = {}) {
  await page.setViewportSize({ width: size, height: size });
  const inner = size - padding * 2;
  await page.setContent(`<html><body style="margin:0;background:${bg};display:grid;place-items:center;height:${size}px">
    <div style="width:${inner}px;height:${inner}px">${svg.replace('<svg ', `<svg width="${inner}" height="${inner}" `)}</div></body></html>`);
  await page.screenshot({ path: out(file), omitBackground: bg === 'transparent' });
}
await render('icon-192.png', 192);
await render('icon-512.png', 512);
// Maskable icons get cropped to a circle on Android, so keep a safe margin.
await render('icon-maskable-512.png', 512, { padding: 52, bg: '#0f1115' });
await render('apple-touch-icon.png', 180, { bg: '#0f1115' });
await browser.close();
console.log('icons written');
