#!/usr/bin/env node
/**
 * Phone-width check for every page of the built site: no horizontal overflow, no element wider than
 * the screen, tap targets large enough, form inputs at least 16px (so iOS does not zoom on focus).
 *   npm run build && npm run preview &   (serves dist on :3140)
 *   npm run check:mobile
 * Needs Playwright with Chromium (present in Claude cloud sessions; otherwise `npx playwright install chromium`).
 */
import { createRequire } from 'node:module';
import { readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
let chromium;
try {
  ({ chromium } = require('playwright'));
} catch {
  console.error('Playwright is not installed. Run: npm i -D playwright && npx playwright install chromium');
  process.exit(1);
}
const base = process.env.BASE_URL ?? 'http://localhost:3140';
const dist = fileURLToPath(new URL('../dist/', import.meta.url));
const walk = (dir) => readdirSync(dir).flatMap((f) => { const p = join(dir, f); return statSync(p).isDirectory() ? walk(p) : [p]; });
const routes = walk(dist)
  .filter((f) => f.endsWith('.html'))
  .map((f) => '/' + relative(dist, f).replace(/\\/g, '/').replace(/\.html$/, '').replace(/^index$/, ''))
  .sort();

const widths = [320, 360, 390, 430];
const browser = await chromium.launch();
let failures = 0;
for (const width of widths) {
  const ctx = await browser.newContext({ viewport: { width, height: 800 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  const page = await ctx.newPage();
  for (const route of routes) {
    await page.goto(base + route, { waitUntil: 'load' });
    const result = await page.evaluate(() => {
      const vw = document.documentElement.clientWidth;
      const problems = [];
      if (document.documentElement.scrollWidth > vw + 1) problems.push(`page scrolls sideways (${document.documentElement.scrollWidth}px wide)`);
      for (const el of document.querySelectorAll('body *')) {
        const r = el.getBoundingClientRect();
        if (r.width === 0 || r.height === 0) continue;
        const style = getComputedStyle(el);
        if (style.position === 'fixed' && !el.classList.contains('show')) continue;
        // Ignore decorative overflow that an ancestor clips.
        let clipped = false;
        for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
          const o = getComputedStyle(p);
          if (/(hidden|clip|auto|scroll)/.test(o.overflowX)) { clipped = true; break; }
        }
        if (!clipped && (r.right > vw + 1 || r.left < -1) && !el.closest('.hp')) {
          problems.push(`<${el.tagName.toLowerCase()} class="${el.className}"> sticks out (${Math.round(r.left)}–${Math.round(r.right)}px)`);
        }
        if (/^(INPUT|SELECT|TEXTAREA)$/.test(el.tagName) && el.type !== 'hidden' && !el.closest('.hp') && parseFloat(style.fontSize) < 16) problems.push(`<${el.tagName.toLowerCase()}> font-size ${style.fontSize} (iOS will zoom)`);
        // Stand-alone links and buttons: 40px or taller. Links inside running text are exempt, and the
        // map labels (which carry an enlarged invisible hit area) must meet the 24px WCAG 2.2 minimum.
        const minTap = el.closest('.area-map') ? 24 : 40;
        if (/^(A|BUTTON)$/.test(el.tagName) && el.closest('nav.crumbs, .prose, p, small, figcaption') === null && r.height < minTap && style.display !== 'inline') problems.push(`small tap target (${Math.round(r.width)}×${Math.round(r.height)}): "${(el.textContent || '').trim().slice(0, 30)}"`);
      }
      return [...new Set(problems)].slice(0, 8);
    });
    if (result.length) {
      failures += result.length;
      console.log(`✗ ${width}px ${route || '/'}`);
      result.forEach((p) => console.log('    ' + p));
    }
  }
  await ctx.close();
}
await browser.close();
if (failures) { console.error(`\n${failures} problem(s) at phone width.`); process.exit(1); }
console.log(`✓ ${routes.length} pages × ${widths.length} widths: no overflow, inputs ≥16px, tap targets OK.`);
