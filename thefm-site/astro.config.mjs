// @ts-check
import { defineConfig, fontProviders } from 'astro/config';

// Canonical production origin. Canonicals, Open Graph URLs, JSON-LD and the sitemap are all built from it.
const SITE = 'https://thefinancialmanager.co.za';

export default defineConfig({
  site: SITE,
  // Clean URLs: /services/tax-returns (no trailing slash, no .html). vercel.json sets cleanUrls to match.
  trailingSlash: 'never',
  build: { format: 'file', inlineStylesheets: 'always' },
  compressHTML: true,
  devToolbar: { enabled: false },
  prefetch: { prefetchAll: true, defaultStrategy: 'hover' },
  // Self-hosted variable font (no third-party request). Astro adds a metric-matched fallback, so text
  // does not shift when the web font arrives, and <Font preload /> in Base.astro preloads the file.
  fonts: [
    {
      provider: fontProviders.local(),
      name: 'Plus Jakarta Sans',
      cssVariable: '--font-sans',
      fallbacks: ['system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
      options: {
        variants: [
          {
            src: ['@fontsource-variable/plus-jakarta-sans/files/plus-jakarta-sans-latin-wght-normal.woff2'],
            weight: '200 800',
            style: 'normal',
            display: 'swap',
          },
        ],
      },
    },
  ],
});
