#!/usr/bin/env node
/**
 * SEO audit of the built site (dist/). Runs automatically after `npm run build`.
 *
 * Errors fail the build:
 *   - title missing, longer than 60 characters, or used on more than one page
 *   - meta description missing, longer than 155 characters, or used on more than one page
 *   - not exactly one <h1>, or a heading level that skips (h2 → h4)
 *   - canonical missing or not matching the page's clean URL
 *   - <html lang>, Open Graph or Twitter card tags missing
 *   - JSON-LD that does not parse, or a required node missing for the page type
 *   - an <img> without alt text, or a broken internal link
 *   - a service page outside 600–1000 words
 *   - an indexable page missing from sitemap.xml (or a noindex page listed in it)
 *   - leftover placeholder text (lorem ipsum, TODO, example.com ...)
 * Warnings do not fail the build. They are the launch TODOs (map pin, opening hours, ...).
 */
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, relative } from 'node:path';

const DIST = new URL('../dist/', import.meta.url).pathname;
const SITE = 'https://thefinancialmanager.co.za';
if (!existsSync(DIST)) {
  console.error('dist/ not found. Run `npm run build` first.');
  process.exit(1);
}

const walk = (dir) => readdirSync(dir).flatMap((f) => { const p = join(dir, f); return statSync(p).isDirectory() ? walk(p) : [p]; });
const files = walk(DIST);
const htmlFiles = files.filter((f) => f.endsWith('.html'));
const routeOf = (file) => {
  const r = '/' + relative(DIST, file).replace(/\\/g, '/').replace(/\.html$/, '');
  return r === '/index' ? '/' : r.replace(/\/index$/, '');
};
const routes = new Set(htmlFiles.map(routeOf));
const staticFiles = new Set(files.map((f) => '/' + relative(DIST, f).replace(/\\/g, '/')));

const errors = [];
const warnings = [];
const err = (route, msg) => errors.push(`${route}  ${msg}`);
const warn = (msg) => warnings.push(msg);

const decode = (s) => s.replace(/&amp;/g, '&').replace(/&#39;|&#x27;|&apos;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ');
const attr = (tag, name) => { const m = tag.match(new RegExp(`\\s${name}=(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i')); return m ? decode(m[1] ?? m[2] ?? m[3] ?? '') : null; };
const stripTags = (s) => decode(s.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<svg[\s\S]*?<\/svg>/gi, ' ').replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
const words = (s) => (s.match(/[A-Za-z0-9À-ÿ][A-Za-z0-9À-ÿ'’.,/&%-]*/g) ?? []).length;

const titles = new Map();
const descriptions = new Map();
const report = [];
const indexable = new Set();
let businessNode = null;

for (const file of htmlFiles) {
  const route = routeOf(file);
  const html = readFileSync(file, 'utf8');
  const head = html.slice(0, html.indexOf('</head>'));
  const body = html.slice(html.indexOf('<body'));
  const noindex = /<meta[^>]+name="robots"[^>]+noindex/i.test(head);
  if (!noindex) indexable.add(route);

  // --- title and description ---
  const title = decode((head.match(/<title>([\s\S]*?)<\/title>/i) ?? [])[1] ?? '').trim();
  const descTag = head.match(/<meta[^>]+name="description"[^>]*>/i)?.[0] ?? '';
  const description = attr(descTag, 'content') ?? '';
  if (!title) err(route, 'missing <title>');
  if (title.length > 60) err(route, `title is ${title.length} characters (max 60): "${title}"`);
  if (!description) err(route, 'missing meta description');
  if (description.length > 155) err(route, `meta description is ${description.length} characters (max 155)`);
  if (description && description.length < 70) err(route, `meta description is only ${description.length} characters`);
  if (title) titles.set(title, [...(titles.get(title) ?? []), route]);
  if (description) descriptions.set(description, [...(descriptions.get(description) ?? []), route]);

  // --- canonical, lang, social cards ---
  const canonical = attr(head.match(/<link[^>]+rel="canonical"[^>]*>/i)?.[0] ?? '', 'href');
  const expected = route === '/' ? `${SITE}/` : `${SITE}${route}`;
  if (canonical !== expected) err(route, `canonical is "${canonical}", expected "${expected}"`);
  if (!/<html[^>]+lang="en-ZA"/i.test(html)) err(route, 'missing <html lang="en-ZA">');
  if (!/<meta[^>]+name="viewport"/i.test(head)) err(route, 'missing viewport meta');
  for (const p of ['og:title', 'og:description', 'og:url', 'og:image', 'og:type']) if (!new RegExp(`property="${p}"`).test(head)) err(route, `missing ${p}`);
  for (const p of ['twitter:card', 'twitter:title', 'twitter:description', 'twitter:image']) if (!new RegExp(`name="${p}"`).test(head)) err(route, `missing ${p}`);
  const ogImage = attr(head.match(/<meta[^>]+property="og:image"[^>]*>/i)?.[0] ?? '', 'content');
  if (ogImage && ogImage.startsWith(SITE) && !staticFiles.has(ogImage.slice(SITE.length))) err(route, `og:image file not found: ${ogImage}`);

  // --- headings ---
  const headings = [...body.matchAll(/<h([1-6])\b[^>]*>([\s\S]*?)<\/h\1>/gi)].map((m) => ({ level: Number(m[1]), text: stripTags(m[2]) }));
  const h1s = headings.filter((h) => h.level === 1);
  if (h1s.length !== 1) err(route, `${h1s.length} <h1> elements (expected exactly 1)`);
  if (headings.length && headings[0].level !== 1) err(route, `first heading is <h${headings[0].level}>, expected <h1>`);
  headings.forEach((h, i) => { if (i > 0 && h.level > headings[i - 1].level + 1) err(route, `heading order skips from h${headings[i - 1].level} to h${h.level} ("${h.text}")`); });
  headings.forEach((h) => { if (!h.text) err(route, `empty <h${h.level}>`); });

  // --- images ---
  for (const m of body.matchAll(/<img\b[^>]*>/gi)) {
    const alt = attr(m[0], 'alt');
    if (alt === null) err(route, `image without alt attribute: ${m[0].slice(0, 80)}`);
    if (!/\sloading=/.test(m[0])) err(route, `image without loading attribute: ${m[0].slice(0, 80)}`);
    if (!/\swidth=/.test(m[0]) || !/\sheight=/.test(m[0])) err(route, `image without width/height: ${m[0].slice(0, 80)}`);
  }

  // --- internal links ---
  for (const m of html.matchAll(/<a\b[^>]*>/gi)) {
    const href = attr(m[0], 'href');
    if (href === null) { err(route, `link without href: ${m[0].slice(0, 80)}`); continue; }
    if (/^(https?:|mailto:|tel:)/.test(href) || href.startsWith('#')) {
      if (href.startsWith(SITE)) err(route, `internal link written as an absolute URL: ${href}`);
      continue;
    }
    const [pathPart, hash] = href.split('#');
    const target = pathPart.replace(/(.)\/$/, '$1');
    if (pathPart.length > 1 && pathPart.endsWith('/')) err(route, `internal link has a trailing slash: ${href}`);
    if (!routes.has(target) && !staticFiles.has(target)) err(route, `broken internal link: ${href}`);
    else if (hash && routes.has(target)) {
      const targetFile = htmlFiles.find((f) => routeOf(f) === target);
      if (!new RegExp(`\\sid="${hash}"`).test(readFileSync(targetFile, 'utf8'))) err(route, `link points to a missing anchor: ${href}`);
    }
  }
  for (const m of body.matchAll(/<a\b[^>]*target="_blank"[^>]*>/gi)) if (!/rel="[^"]*noopener/.test(m[0])) err(route, `target="_blank" without rel="noopener": ${m[0].slice(0, 80)}`);

  // --- structured data ---
  const types = new Set();
  for (const m of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/gi)) {
    try {
      const data = JSON.parse(m[1]);
      for (const node of data['@graph'] ?? [data]) {
        [].concat(node['@type'] ?? []).forEach((t) => types.add(t));
        if ([].concat(node['@type'] ?? []).includes('AccountingService')) businessNode = node;
      }
    } catch (e) {
      err(route, `JSON-LD does not parse: ${e.message}`);
    }
  }
  const need = (t) => { if (!types.has(t)) err(route, `JSON-LD is missing a ${t} node`); };
  ['AccountingService', 'LocalBusiness', 'WebSite', 'Person'].forEach(need);
  if (route !== '/' && !noindex) need('BreadcrumbList');
  const isService = route.startsWith('/services/') || route === '/xero-accountant-johannesburg';
  const isArea = route.startsWith('/accountant-');
  const isPost = route.startsWith('/blog/');
  if (isService || isArea) { need('Service'); need('FAQPage'); }
  if (isPost) need('Article');
  if (route === '/') need('FAQPage');

  // --- copy checks ---
  const main = (body.match(/<main[\s\S]*<\/main>/i) ?? [''])[0];
  const article = (main.match(/<article[\s\S]*?<\/article>/i) ?? [''])[0];
  const text = stripTags(main);
  const placeholder = text.match(/lorem ipsum|\bTODO\b|\bTBC\b|\bXXX\b|example\.com|placeholder text|coming soon/i);
  if (placeholder) err(route, `placeholder text in the page: "${placeholder[0]}"`);
  if (/Astro v\d|generator/i.test(head.match(/<meta[^>]+name="generator"[^>]*>/i)?.[0] ?? '')) err(route, 'generator meta tag present');
  let count = null;
  if (isService) {
    // Body copy plus FAQ, without the "related" link blocks and the last-updated line.
    const prose = (article.match(/<div class="prose[\s\S]*?<\/div>\s*(?=<section|<p class="updated|<span class="todo|$)/i) ?? [''])[0];
    const faq = (article.match(/<section class="faq[\s\S]*?<\/section>/i) ?? [''])[0];
    count = words(stripTags(prose)) + words(stripTags(faq));
    if (count < 600 || count > 1000) err(route, `service page copy is ${count} words (must be 600–1000 including the FAQ)`);
    if (!/href="#enquiry"/.test(body) || !/wa\.me\//.test(body) || !/href="tel:/.test(body)) err(route, 'service page is missing a consultation, WhatsApp or call button');
  } else if (isArea || isPost) {
    count = words(stripTags(article));
    if (isArea && count < 450) err(route, `area page copy is only ${count} words`);
    if (isPost && count < 700) err(route, `article is only ${count} words`);
  }
  if (isPost && !/Last updated\s*<time/i.test(body)) err(route, 'article has no visible "Last updated" date');
  // NAP must be in the footer of every page, with a click-to-call link.
  const footer = (body.match(/<footer[\s\S]*<\/footer>/i) ?? [''])[0];
  if (!footer.includes('44 Nelson Mandela Avenue, Randhart, Alberton')) err(route, 'footer is missing the street address');
  if (!/href="tel:\+27711339659"/.test(footer)) err(route, 'footer is missing the click-to-call link');
  if (!footer.includes('The Financial Manager')) err(route, 'footer is missing the business name');

  report.push({ route, title: title.length, desc: description.length, h1: h1s[0]?.text ?? '', words: count, noindex });
}

for (const [t, r] of titles) if (r.length > 1) err(r.join(', '), `duplicate title: "${t}"`);
for (const [d, r] of descriptions) if (r.length > 1) err(r.join(', '), `duplicate meta description: "${d.slice(0, 60)}…"`);

// --- sitemap and robots ---
const sitemapPath = join(DIST, 'sitemap.xml');
if (!existsSync(sitemapPath)) err('/sitemap.xml', 'missing');
else {
  const locs = [...readFileSync(sitemapPath, 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].replace(SITE, '').replace(/^$/, '/'));
  const inMap = new Set(locs.map((l) => (l === '/' ? '/' : l.replace(/\/$/, ''))));
  for (const r of indexable) if (!inMap.has(r)) err(r, 'indexable page is missing from sitemap.xml');
  for (const l of inMap) if (!indexable.has(l)) err(l, 'sitemap.xml lists a page that does not exist or is noindex');
}
const robotsPath = join(DIST, 'robots.txt');
if (!existsSync(robotsPath) || !readFileSync(robotsPath, 'utf8').includes(`Sitemap: ${SITE}/sitemap.xml`)) err('/robots.txt', 'missing, or does not point to the sitemap');
for (const f of ['404.html', 'favicon.svg', 'og-default.png', 'apple-touch-icon.png', 'logo.png']) if (!existsSync(join(DIST, f))) err(`/${f}`, 'missing from the build');

// --- launch TODOs (warnings) ---
if (businessNode) {
  if (!businessNode.geo) warn('LocalBusiness schema has no geo coordinates → set `geo` in src/config/site.ts');
  if (!businessNode.openingHoursSpecification) warn('LocalBusiness schema has no opening hours → set `openingHours` in src/config/site.ts');
  if (!businessNode.sameAs) warn('LocalBusiness schema has no sameAs links → add the Google Business Profile and social profiles in src/config/site.ts');
  if (!businessNode.address?.postalCode) warn('LocalBusiness schema has no postal code → set `address.postalCode` in src/config/site.ts');
}
if (!process.env.PUBLIC_GA4_ID) warn('PUBLIC_GA4_ID is not set → no analytics in this build');
if (!process.env.PUBLIC_GSC_VERIFICATION) warn('PUBLIC_GSC_VERIFICATION is not set → no Search Console verification tag in this build (fine if you verify by DNS)');

// --- output ---
const pad = (s, n) => String(s).padEnd(n);
console.log(`\nSEO audit: ${htmlFiles.length} pages\n`);
console.log(pad('Page', 50) + pad('Title', 7) + pad('Desc', 6) + pad('Words', 7) + 'H1');
for (const r of report.sort((a, b) => a.route.localeCompare(b.route))) {
  console.log(pad(r.route + (r.noindex ? ' (noindex)' : ''), 50) + pad(r.title, 7) + pad(r.desc, 6) + pad(r.words ?? '', 7) + r.h1);
}
if (warnings.length) {
  console.log(`\n${warnings.length} launch TODO(s):`);
  warnings.forEach((w) => console.log('  ! ' + w));
}
if (errors.length) {
  console.error(`\n${errors.length} error(s):`);
  errors.forEach((e) => console.error('  ✗ ' + e));
  process.exit(1);
}
console.log('\n✓ No SEO errors.\n');
