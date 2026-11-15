# The Financial Manager — website

Static Astro site for The Financial Manager (accountants and tax practitioners, 44 Nelson Mandela Avenue, Randhart, Alberton).
Built to rank locally (organic and map pack) for accountant searches in Alberton and the East Rand, and to turn visitors into enquiries.

- **Stack:** Astro 7 (static output, no client framework) · one Vercel Function for the enquiry form · self-hosted variable font
- **Pages (29):** home · 8 service pages · 7 location pages · about · contact · 6 articles + hub · privacy · 404 · thank-you
- **Measured locally (Lighthouse 12, mobile):** 100 performance / 100 accessibility / 100 best practices / 100 SEO on every page type

## Run

```bash
npm install
npm run dev            # http://localhost:3140 (dev shows red TODO markers; production never does)
npm run build          # builds dist/ and then runs the SEO audit; an SEO error fails the build
npm run preview        # serves dist/ on :3140
```

| Command | What it does |
|---|---|
| `npm run audit:seo` | One H1, title ≤60, description ≤155, unique titles, canonicals, JSON-LD, alt text, broken links, service pages 600–1000 words, sitemap, NAP in footer |
| `npm run keywords` | Prints the keyword → page table below and fails if a keyword is used twice |
| `npm run todos` | Every TODO in the code plus every tax figure / local detail flagged for checking |
| `npm run test:contact` | 19 tests of the enquiry-form function (no email is sent) |
| `npm run check:mobile` | Phone-width overflow / tap-target / input-size test on all pages (needs Playwright; start `npm run preview` first) |
| `npm run og` | Regenerates og-default.png, logo.png and the icons (needs Playwright) |

## Where things live

| What | Where |
|---|---|
| **Business facts (name, address, phone, hours, credentials, testimonials)** | `src/config/site.ts` — the only place. Footer, pages and all JSON-LD read from it |
| Service page copy + FAQs | `src/content/services/*.md` |
| Location page copy + FAQs | `src/content/areas/*.md` |
| Articles | `src/content/blog/*.md` (`updated` date shows as "Last updated"; `verify` lists figures to check; `reviewed: true` puts Henk's name on it) |
| Menus, page order, URLs | `src/data/nav.ts` |
| JSON-LD builders | `src/lib/schema.ts` |
| Photos (auto AVIF/WebP, lazy) | `src/assets/photos/` (see its README) |
| Enquiry form function | `api/contact.ts` |
| Redirects + headers | `vercel.json` |

## Deploy to Vercel

1. Create a private GitHub repo, push this folder, and import it in Vercel (framework preset **Astro**; build and output settings come from `vercel.json`).
2. **Disable Deployment Protection** (Settings → Deployment Protection) so the site is public.
3. Add environment variables (Settings → Environment Variables), then redeploy:

| Variable | Needed | Value |
|---|---|---|
| `RESEND_API_KEY` | yes, for the form | API key from resend.com |
| `CONTACT_FROM` | yes, for the form | A sender on a domain verified in Resend, e.g. `The Financial Manager website <website@thefinancialmanager.co.za>` |
| `CONTACT_TO` | no | Defaults to `Henk@thefm.co.za` |
| `PUBLIC_GA4_ID` | recommended | GA4 measurement ID (`G-…`). Loads after the page is idle; tracks form leads, calls, WhatsApp and email clicks |
| `PUBLIC_GSC_VERIFICATION` | optional | Search Console HTML-tag token (not needed if you verify by DNS) |
| `PUBLIC_TURNSTILE_SITE_KEY` + `TURNSTILE_SECRET_KEY` | optional | Cloudflare Turnstile. Turn on only if spam gets past the honeypot and timing checks |

4. **Resend:** add and verify the sending domain (DNS records in Resend's dashboard). Send a test enquiry from the live site.
5. **Domain:** add `thefinancialmanager.co.za` (primary) and `www` (redirect to the apex) in Vercel → Domains. HTTPS and HSTS are automatic. Point the .co.uk domain at it as a redirect too, if it is still owned.
6. **Old URLs → 301s.** The old site could not be crawled while this was built, so `vercel.json` holds 60 redirects for the usual legacy patterns only. **Before switching DNS:** export the old site's URLs (Search Console → Pages, the old sitemap, or a crawler), map each to a new page and add it to `redirects` with `"statusCode": 301`.
7. **Search Console:** verify the domain, submit `https://thefinancialmanager.co.za/sitemap.xml`, request indexing of the home page, and watch Pages → Not found for a month.
8. After launch: test the home page and a service page in Google's Rich Results Test and PageSpeed Insights.

## Keyword → page map

Exactly one primary keyword per page (enforced by `npm run keywords`). The nine target keywords from the brief are the home page, seven of the service pages and the Alberton location page.

| Primary keyword | Page | Type | Title tag |
|---|---|---|---|
| accountant in Alberton | `/` | Home | Accountant in Alberton | The Financial Manager |
| accounting services Alberton | `/services` | Hub | Accounting Services Alberton | The Financial Manager |
| SARS tax returns Alberton | `/services/tax-returns` | Service | SARS Tax Returns Alberton | The Financial Manager |
| tax practitioner Alberton | `/services/tax-consulting` | Service | Tax Practitioner Alberton | SARS Help & Tax Consulting |
| annual financial statements Alberton | `/services/annual-financial-statements` | Service | Annual Financial Statements Alberton | The Financial Manager |
| bookkeeping services Alberton | `/services/bookkeeping` | Service | Bookkeeping Services Alberton | The Financial Manager |
| payroll services East Rand | `/services/payroll` | Service | Payroll Services East Rand | PAYE, UIF & ETI |
| company registration Alberton | `/services/company-registration` | Service | Company Registration Alberton | Register a Pty Ltd |
| small business accountant Gauteng | `/services/financial-management` | Service | Small Business Accountant Gauteng | The Financial Manager |
| Xero accountant Johannesburg | `/xero-accountant-johannesburg` | Service | Xero Accountant Johannesburg | Cloud Accounting |
| accountant East Rand | `/accountant-east-rand` | Location | Accountant East Rand | Ekurhuleni Tax & Accounting |
| accountants in Alberton | `/accountant-alberton` | Location | Accountants in Alberton | Tax, Books & Payroll |
| accountant Randhart | `/accountant-randhart` | Location | Accountant in Randhart, Alberton | The Financial Manager |
| accountant Brackenhurst | `/accountant-brackenhurst` | Location | Accountant Brackenhurst | Tax Returns & Bookkeeping |
| accountant Meyersdal | `/accountant-meyersdal` | Location | Accountant Meyersdal | Tax & Financial Management |
| accountant Germiston | `/accountant-germiston` | Location | Accountant Germiston | Payroll, Books & Tax |
| accountant Boksburg | `/accountant-boksburg` | Location | Accountant Boksburg | Tax, Bookkeeping & Payroll |
| Henk Botha accountant Alberton | `/about` | About | About Henk Botha | The Financial Manager, Alberton |
| The Financial Manager contact details | `/contact` | Contact | Contact Us | The Financial Manager, Randhart, Alberton |
| South African tax and accounting guides | `/blog` | Hub | Tax & Accounting Guides | The Financial Manager |
| do I need an accountant for my small business | `/blog/do-i-need-an-accountant-small-business` | Article | Do I Need an Accountant for My Small Business? |
| Employment Tax Incentive | `/blog/employment-tax-incentive-eti-explained` | Article | What Is the Employment Tax Incentive (ETI)? |
| provisional tax explained | `/blog/provisional-tax-explained` | Article | Provisional Tax Explained for South Africans |
| Pty Ltd vs sole proprietor | `/blog/pty-ltd-vs-sole-proprietor-south-africa` | Article | Pty Ltd vs Sole Proprietor in South Africa |
| SARS travel logbook | `/blog/sars-travel-logbook` | Article | How to Keep a SARS-Compliant Travel Logbook |
| tax season 2026 deadlines | `/blog/tax-season-2026-deadlines-individuals` | Article | Tax Season 2026: SARS Deadlines for Individuals |

## Google Business Profile checklist

The map pack is won on the profile, not the website. The website's job is to match it exactly.

**Set up**
- [ ] Claim or create the profile at business.google.com as **The Financial Manager** (no keywords or town added to the name)
- [ ] Primary category **Accountant**; secondary: Tax consultant, Bookkeeping service, Payroll service, Tax preparation service
- [ ] Address **44 Nelson Mandela Avenue, Randhart, Alberton, 1449**. Check how Google Maps names the street (it was Michelle Avenue) and that the pin sits on the building
- [ ] Phone **+27 71 133 9659**, website `https://thefinancialmanager.co.za/`, appointment link `/contact`
- [ ] Opening hours, then copy the same hours into `src/config/site.ts`
- [ ] Service areas: Alberton, Germiston, Boksburg, Ekurhuleni (keep the address visible)
- [ ] Verify (video or postcard)

**Optimise**
- [ ] Add each service with a short description (use the wording on the service pages) 
- [ ] Business description (750 characters): who, where, SARS tax practitioner, 18+ years, Xero/Sage/Pastel/SimplePay
- [ ] Photos: exterior with signage, reception, Henk at work, logo, cover. Real photos only; add the same ones to `src/assets/photos/`
- [ ] Attributes: appointment required, online appointments
- [ ] Ask every happy client for a review using the profile's review link; reply to every review. Put the link in `googleReviewUrl`
- [ ] Post monthly (a tax deadline, a new guide from /blog)
- [ ] Seed the Q&A with the FAQs from the home page

**Then update `src/config/site.ts`:** `geo` (pin coordinates), `openingHours`, `googleBusinessProfileUrl`, `googleMapsEmbedUrl`, `googleReviewUrl`, `social`.

## Citations (same name, address and phone, character for character)

Canonical NAP: **The Financial Manager · 44 Nelson Mandela Avenue, Randhart, Alberton, 1449 · +27 71 133 9659 · https://thefinancialmanager.co.za/**

- [ ] Yellow Pages SA (yellowpages.co.za)
- [ ] Cylex (cylex.net.za)
- [ ] Brabys (brabys.com)
- [ ] Snupit (snupit.co.za)
- [ ] SAICA and/or SAIPA "find a practitioner" directories (once membership is confirmed)
- [ ] Hello Peter (claim the business page, reply to reviews)
- [ ] Bing Places (import from Google) and Apple Business Connect
- [ ] Facebook page and LinkedIn company page with the same NAP, then add them to `social`

**Fix existing listings first.** Found on 15 Nov 2026 with conflicting details:
- findanaccountant.co.za lists "The Financial Manager (Pty) Ltd", **44 Michelle Ave**, Randhart, 1449 (old street name) and mentions Midrand
- leadsector.co.za lists the practice under payroll services, Alberton (check the address)
- ZoomInfo and RocketReach show **12 Rosslyn St, Johannesburg**

## TODO before launch

Run `npm run todos` for the full list with file and line. The items that need the practice:

**Facts to supply (all in `src/config/site.ts`)**
1. Map pin coordinates (`geo`) — required for the LocalBusiness schema; the build warns until it is set
2. Opening hours (`openingHours`) — site says "Meetings by appointment" until then
3. Professional bodies and membership numbers (SAICA / SAIPA) and their logo files → `professionalBodies` (nothing about either body appears on the site yet)
4. SARS tax practitioner number, and in whose name the registration is held
5. Full text of the two testimonials (The Exploratorium, Dean Janse van Vurren) — hidden until supplied
6. Henk's photo (`src/assets/photos/henk-botha.jpg`), qualifications, career history, a short personal note, LinkedIn URL
7. Real logo (the current mark is a neutral text wordmark); then tune the navy/green tokens in `src/styles/global.css` and run `npm run og`
8. Postal code: 1449 is filled in from an old directory listing — confirm
9. Confirm the WhatsApp number is +27 71 133 9659
10. Registered company name + CIPC number (footer), founding year, social profile URLs, Google Business Profile links
11. Office photo (`src/assets/photos/office.jpg`)

**Wording to confirm (written from the brief only; nothing was invented, but please check)**
12. "18+ years of experience" is attributed to the practice, not to Henk personally. Say which is right
13. Copy does not promise that clients always deal with Henk personally. If they do, say so; it is a strong selling point
14. VAT returns are not listed as a service (not in the brief). Add if offered
15. Tax consulting page: the list of SARS matters handled. Annual financial statements page: whether independent reviews / accounting officer work is offered
16. Monthly financial management page: the contents of the monthly pack
17. Xero / Sage partner or certification status (none claimed)
18. East Rand page: towns named as served online (Benoni, Brakpan, Springs, Kempton Park, Edenvale, Bedfordview)
19. Location pages: suburb, estate and road names (each page's `verify` list)
20. Privacy notice wording (`src/pages/privacy.astro`); name of the Information Officer if registered
21. Whether clients are served in Afrikaans (then add `'af'` in `src/lib/schema.ts`)

**Tax figures to verify against SARS** (each article and service page lists its own under `verify:`; 93 items in total, many repeated)
- 2026 filing season dates (13 Jul–23 Oct 2026; provisional and trusts to 22 Jan 2027; auto-assessments 1–12 Jul) and the R500,000 no-return threshold
- Administrative penalty range R250–R16,000 a month
- 2026/27 individual rates (18%–45%), tax threshold R99,000, 2025/26 thresholds
- Provisional tax: R30,000 exemption, 90% / 80% rules, 20% and 10% penalties, dates (26 Feb 2027 because the 28th is a Sunday)
- ETI table from 1 April 2025 (R2,500 / R5,500 / R7,500; R1,500 and R750), minimum wage R30.23/hour, end date 28 Feb 2029
- Travel reimbursive rate R4.95/km (2026/27), 80% / 20% PAYE rule
- Company tax 27%, dividends tax 20%, small business corporation table, turnover tax limit R2.3m
- VAT registration: compulsory R2.3m, voluntary R120,000 (from 1 April 2026)
- CIPC fees (R125 + R50 name reservation), UIF ceiling R17,712, SDL R500,000 threshold
- When an article is checked, set `reviewed: true` in its frontmatter and update `updated` whenever figures change (every March at least)

**Technical**
22. Complete the old-URL redirect map (Deploy step 6)
23. Resend account + verified sending domain; test the form on the live site
24. GA4 and Search Console IDs
25. Viewport zoom is left enabled (pinch-zoom works). Locking it costs about 6 Lighthouse accessibility points
