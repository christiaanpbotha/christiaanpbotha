#!/usr/bin/env node
/**
 * Prints the keyword → page map as a Markdown table (the one in README.md) and fails if
 * any primary keyword is mapped to more than one page.
 *   npm run keywords
 * Reads the `keyword` in each content file's frontmatter plus `staticPageKeywords` in src/data/nav.ts.
 * Needs Node 22.18+ (it imports the TypeScript registry directly).
 */
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const { services, areas, staticPageKeywords } = await import(`${root}src/data/nav.ts`);

const front = (file) => {
  const src = readFileSync(file, 'utf8');
  const get = (key) => (src.match(new RegExp(`^${key}: "(.*)"$`, 'm')) ?? [])[1];
  return { keyword: get('keyword'), title: get('title'), h1: get('h1') };
};

const rows = [];
const add = (keyword, url, type, title) => rows.push({ keyword, url, type, title });

const staticTitles = {
  '/': 'Accountant in Alberton | The Financial Manager',
  '/services': 'Accounting Services Alberton | The Financial Manager',
  '/about': 'About Henk Botha | The Financial Manager, Alberton',
  '/contact': 'Contact Us | The Financial Manager, Randhart, Alberton',
  '/blog': 'Tax & Accounting Guides | The Financial Manager',
};
add(staticPageKeywords['/'], '/', 'Home', staticTitles['/']);
add(staticPageKeywords['/services'], '/services', 'Hub', staticTitles['/services']);
for (const s of services) {
  const f = front(`${root}src/content/services/${s.slug}.md`);
  add(f.keyword, s.path, 'Service', f.title);
}
for (const a of areas) {
  const f = front(`${root}src/content/areas/${a.slug}.md`);
  add(f.keyword, `/${a.slug}`, 'Location', f.title);
}
add(staticPageKeywords['/about'], '/about', 'About', staticTitles['/about']);
add(staticPageKeywords['/contact'], '/contact', 'Contact', staticTitles['/contact']);
add(staticPageKeywords['/blog'], '/blog', 'Hub', staticTitles['/blog']);
for (const file of readdirSync(`${root}src/content/blog`).filter((f) => f.endsWith('.md')).sort()) {
  const f = front(`${root}src/content/blog/${file}`);
  add(f.keyword, `/blog/${file.replace(/\.md$/, '')}`, 'Article', f.title);
}

console.log('| Primary keyword | Page | Type | Title tag |');
console.log('|---|---|---|---|');
for (const r of rows) console.log(`| ${r.keyword} | \`${r.url}\` | ${r.type} | ${r.title} |`);

const seen = new Map();
let bad = 0;
for (const r of rows) {
  if (!r.keyword) { console.error(`\n✗ ${r.url} has no primary keyword`); bad++; continue; }
  const k = r.keyword.toLowerCase();
  if (seen.has(k)) { console.error(`\n✗ "${r.keyword}" is mapped to both ${seen.get(k)} and ${r.url}`); bad++; }
  seen.set(k, r.url);
}
if (bad) process.exit(1);
console.error(`\n✓ ${rows.length} pages, each with exactly one primary keyword, none shared.`);
