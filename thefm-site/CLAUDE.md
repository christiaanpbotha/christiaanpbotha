# TheFM website

Public marketing site for The Financial Manager (thefinancialmanager.co.za). Astro 7 static, not the Next.js starter.

- Run: `npm run dev` → :3140 · `npm run build` (runs `scripts/seo-audit.mjs`; SEO errors fail the build)
- Business facts: `src/config/site.ts` only. Copy: `src/content/{services,areas,blog}/*.md`. URLs/menus: `src/data/nav.ts`
- Rules: one primary keyword per page (`npm run keywords`); never state a business fact that is not in `site.ts`; unknowns stay `null` + TODO (hidden in production, red marker in dev)
- Form: `api/contact.ts` (Vercel Function → Resend). Tests: `npm run test:contact`
- Deploy: Vercel, env vars and launch checklist in README.md. No repo of its own yet (staged on `christiaanpbotha/christiaanpbotha` branch `ccr-b2b1fe17-9wj0l3`, folder `thefm-site/`)
- No keyboard shortcuts (public site). Viewport zoom left on for the 95+ Lighthouse target
