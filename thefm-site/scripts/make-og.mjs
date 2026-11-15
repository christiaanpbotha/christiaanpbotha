#!/usr/bin/env node
/**
 * Regenerates the raster brand assets in public/ from the wordmark:
 *   og-default.png (1200×630, Open Graph / Twitter card), logo.png (512×512, schema.org logo),
 *   apple-touch-icon.png (180×180) and favicon-48.png.
 *
 * Needs Playwright with Chromium (`npx playwright install chromium` on a normal machine;
 * already present in Claude cloud sessions). It is not a project dependency because the
 * generated files are committed. Run `npm run og` again after changing the logo or the wording.
 * TODO: once the real logo is supplied, swap the mark below (and public/favicon.svg) for it.
 */
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
let chromium;
try {
  ({ chromium } = require('playwright'));
} catch {
  console.error('Playwright is not installed. Run: npm i -D playwright && npx playwright install chromium');
  process.exit(1);
}

const root = fileURLToPath(new URL('..', import.meta.url));
const font = readFileSync(`${root}node_modules/@fontsource-variable/plus-jakarta-sans/files/plus-jakarta-sans-latin-wght-normal.woff2`).toString('base64');
const fontFace = `@font-face{font-family:'PJS';src:url(data:font/woff2;base64,${font}) format('woff2');font-weight:200 800;}`;
const mark = (size) => `<svg width="${size}" height="${size}" viewBox="0 0 40 40"><rect width="40" height="40" rx="11" fill="#13325a"/><path d="M10 28h20" stroke="#5f7da3" stroke-width="2.2" stroke-linecap="round"/><path d="m12 18.5 5 5 11-11" fill="none" stroke="#2bbf82" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const icon = `<svg width="100%" height="100%" viewBox="0 0 40 40"><rect width="40" height="40" fill="#0c2340"/><path d="M10 28h20" stroke="#5f7da3" stroke-width="2.2" stroke-linecap="round"/><path d="m12 18.5 5 5 11-11" fill="none" stroke="#2bbf82" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

const og = `<!doctype html><html><head><style>${fontFace}
  *{box-sizing:border-box;margin:0}
  body{width:1200px;height:630px;font-family:'PJS',sans-serif;background:#0c2340;color:#fff;position:relative;overflow:hidden}
  .glow{position:absolute;right:-180px;top:-220px;width:720px;height:720px;border-radius:50%;background:radial-gradient(circle,rgba(28,154,105,.5),transparent 68%)}
  .wrap{position:absolute;inset:0;padding:72px 80px;display:flex;flex-direction:column;justify-content:space-between}
  .brand{display:flex;align-items:center;gap:22px;font-size:40px;font-weight:800;letter-spacing:-.02em}
  .brand span{color:#7fd9ad;font-weight:600}
  h1{font-size:76px;line-height:1.06;font-weight:800;letter-spacing:-.03em;max-width:960px}
  h1 em{font-style:normal;color:#7fd9ad}
  .row{display:flex;gap:16px;flex-wrap:wrap}
  .chip{display:flex;align-items:center;gap:12px;padding:14px 26px;border-radius:999px;background:rgba(255,255,255,.1);border:1.5px solid rgba(255,255,255,.2);font-size:27px;font-weight:600}
  .chip svg{flex:none}
</style></head><body><div class="glow"></div><div class="wrap">
  <div class="brand">${mark(76)}<div><span>The</span> Financial Manager</div></div>
  <h1>Accountants and tax practitioners in <em>Randhart, Alberton</em></h1>
  <div class="row">
    <div class="chip"><svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="#7fd9ad" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="m8 12.5 2.8 2.8L16.5 9.5"/></svg>Registered tax practitioner with SARS</div>
    <div class="chip"><svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="#7fd9ad" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="m8 12.5 2.8 2.8L16.5 9.5"/></svg>18+ years' experience</div>
  </div>
</div></body></html>`;

const square = (px) => `<!doctype html><html><head><style>*{margin:0}body{width:${px}px;height:${px}px;overflow:hidden}</style></head><body>${icon}</body></html>`;

const browser = await chromium.launch();
const shoot = async (html, width, height, file) => {
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
  await page.setContent(html, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: `${root}public/${file}`, type: 'png' });
  await page.close();
  console.log('wrote public/' + file);
};
await shoot(og, 1200, 630, 'og-default.png');
await shoot(square(512), 512, 512, 'logo.png');
await shoot(square(180), 180, 180, 'apple-touch-icon.png');
await shoot(square(48), 48, 48, 'favicon-48.png');
await browser.close();
