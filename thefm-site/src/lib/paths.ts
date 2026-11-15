/**
 * With `build.format: 'file'` Astro reports `/about.html` at build time and `/about` in dev.
 * Everything that compares or prints a path goes through here so both agree.
 */
export function cleanPath(url: URL | string): string {
  const p = typeof url === 'string' ? url : url.pathname;
  return p.replace(/\.html$/, '').replace(/\/index$/, '').replace(/(.)\/$/, '$1') || '/';
}
