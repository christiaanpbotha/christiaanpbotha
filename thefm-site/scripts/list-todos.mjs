#!/usr/bin/env node
/**
 * Lists everything that still needs the practice's input before launch:
 *   1. TODO comments and <Todo> markers in the source
 *   2. the `verify:` list in each content file (tax figures and local details to check)
 *   npm run todos
 */
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const skip = new Set(['node_modules', 'dist', '.astro', '.vercel', '.git', 'package-lock.json']);
const walk = (dir) =>
  readdirSync(dir).flatMap((f) => {
    if (skip.has(f)) return [];
    const p = join(dir, f);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
const files = walk(root).filter((f) => /\.(astro|ts|mjs|md|json|css|example)$/.test(f) && !f.endsWith('list-todos.mjs') && !f.endsWith('README.md') && !f.endsWith('CLAUDE.md'));

console.log('TODO markers in the source\n==========================');
let todoCount = 0;
for (const file of files) {
  const lines = readFileSync(file, 'utf8').split('\n');
  const hits = [];
  lines.forEach((line, i) => {
    const m = line.match(/TODO:?\s*(.*)/) ?? line.match(/<Todo note=[{"`']+(.*?)["`'}]+\s*\/>/);
    if (!m) return;
    // Join continuation comment lines so each item reads as one sentence.
    let text = m[1].trim();
    let j = i + 1;
    while (j < lines.length && /^\s*(\/\/|\*|#)\s+\S/.test(lines[j]) && !/TODO|^\s*\*\//.test(lines[j]) && text.length < 400) {
      text += ' ' + lines[j].replace(/^\s*(\/\/|\*|#)\s+/, '').trim();
      j++;
    }
    hits.push(`  ${String(i + 1).padStart(4)}  ${text.replace(/\s*\*\/\s*$|-->\s*$/, '')}`);
  });
  if (hits.length) {
    console.log(`\n${relative(root, file)}`);
    hits.forEach((h) => console.log(h));
    todoCount += hits.length;
  }
}

console.log('\n\nFigures and local details to verify\n===================================');
let verifyCount = 0;
for (const file of files.filter((f) => f.includes(`${join('src', 'content')}`) && f.endsWith('.md'))) {
  const src = readFileSync(file, 'utf8');
  const block = (src.match(/^verify:\n([\s\S]*?)^---$/m) ?? [])[1];
  if (!block) continue;
  const items = [...block.matchAll(/- claim: "(.*)"\n\s+source: "(.*)"/g)];
  if (!items.length) continue;
  console.log(`\n${relative(root, file)}`);
  for (const [, claim, source] of items) {
    console.log(`  [ ] ${claim}\n        check: ${source}`);
    verifyCount++;
  }
}
console.log(`\n${todoCount} TODO markers, ${verifyCount} items to verify.`);
