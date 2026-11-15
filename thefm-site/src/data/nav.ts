/**
 * Page registry. Order here is the order pages appear in menus, grids and the footer.
 * Copy for each page lives in src/content/{services,areas}/<slug>.md; the primary keyword
 * for each page is set there (frontmatter `keyword`) and summarised in README.md.
 */

export type IconName =
  | 'receipt' | 'scale' | 'chart' | 'book' | 'users' | 'building' | 'compass' | 'cloud' | 'pin' | 'phone' | 'chat'
  | 'mail' | 'shield' | 'clock' | 'check' | 'arrow' | 'calendar' | 'star' | 'doc';

export type ServiceMeta = {
  /** Content file: src/content/services/<slug>.md */
  slug: string;
  path: string;
  name: string;
  short: string;
  icon: IconName;
};

export const services: ServiceMeta[] = [
  { slug: 'tax-returns', path: '/services/tax-returns', name: 'Tax returns', short: 'Personal and business income tax returns prepared and filed with SARS, including provisional tax.', icon: 'receipt' },
  { slug: 'tax-consulting', path: '/services/tax-consulting', name: 'Tax consulting', short: 'A registered tax practitioner to deal with SARS for you: queries, verifications, disputes and planning.', icon: 'scale' },
  { slug: 'annual-financial-statements', path: '/services/annual-financial-statements', name: 'Annual financial statements', short: 'Year-end financial statements your bank, your shareholders and SARS can rely on.', icon: 'chart' },
  { slug: 'bookkeeping', path: '/services/bookkeeping', name: 'Bookkeeping', short: 'Monthly books kept up to date, with logbooks and commission income tracked properly.', icon: 'book' },
  { slug: 'payroll', path: '/services/payroll', name: 'Payroll & PAYE', short: 'Payslips, PAYE, UIF and SDL submissions, and the Employment Tax Incentive claimed correctly.', icon: 'users' },
  { slug: 'company-registration', path: '/services/company-registration', name: 'Company registration', short: 'Your Pty Ltd registered with CIPC and set up for tax from day one.', icon: 'building' },
  { slug: 'financial-management', path: '/services/financial-management', name: 'Monthly financial management', short: 'Cash flow, budgets and funding support, so you run the business on numbers rather than guesses.', icon: 'compass' },
  { slug: 'cloud-accounting', path: '/xero-accountant-johannesburg', name: 'Cloud accounting', short: 'Xero, Sage, Pastel and SimplePay set up and run for you, so we can work together from anywhere.', icon: 'cloud' },
];

export type AreaMeta = {
  /** Content file: src/content/areas/<slug>.md, and the URL: /<slug> */
  slug: string;
  name: string;
  blurb: string;
  /** Breadcrumb parent (slug of another area), mirroring the real geography. */
  parent?: string;
};

export const areas: AreaMeta[] = [
  { slug: 'accountant-east-rand', name: 'East Rand', blurb: 'Every Ekurhuleni town, in person or in the cloud.' },
  { slug: 'accountant-alberton', name: 'Alberton', blurb: 'Our home town, from New Redruth to Alrode.', parent: 'accountant-east-rand' },
  { slug: 'accountant-randhart', name: 'Randhart', blurb: 'Where our office is, on Nelson Mandela Avenue.', parent: 'accountant-alberton' },
  { slug: 'accountant-brackenhurst', name: 'Brackenhurst', blurb: 'Home businesses, tradespeople and family tax.', parent: 'accountant-alberton' },
  { slug: 'accountant-meyersdal', name: 'Meyersdal', blurb: 'Professionals, landlords and owner-managed companies.', parent: 'accountant-alberton' },
  { slug: 'accountant-germiston', name: 'Germiston', blurb: 'Manufacturers, workshops and wholesalers.', parent: 'accountant-east-rand' },
  { slug: 'accountant-boksburg', name: 'Boksburg', blurb: 'Transport, trades and retail businesses.', parent: 'accountant-east-rand' },
];

export const servicePath = (slug: string) => services.find((s) => s.slug === slug)?.path ?? `/services/${slug}`;
export const serviceBySlug = (slug: string) => services.find((s) => s.slug === slug);
export const areaBySlug = (slug: string) => areas.find((a) => a.slug === slug);

/** The hub for all area pages (also the "Areas" item in the main menu). */
export const AREAS_HUB = '/accountant-east-rand';

export const mainNav = [
  { href: '/services', label: 'Services' },
  { href: AREAS_HUB, label: 'Areas' },
  { href: '/about', label: 'About' },
  { href: '/blog', label: 'Resources' },
  { href: '/contact', label: 'Contact' },
];

/** Options in the enquiry form's "Service" dropdown. */
export const serviceOptions = [...services.map((s) => s.name), 'Not sure yet'];

/**
 * Primary keywords for pages that are not driven by a content collection.
 * Used by `npm run keywords` to build the keyword → page table and to prove no keyword is used twice.
 */
export const staticPageKeywords: Record<string, string> = {
  '/': 'accountant in Alberton',
  '/services': 'accounting services Alberton',
  '/about': 'Henk Botha accountant Alberton',
  '/contact': 'The Financial Manager contact details',
  '/blog': 'South African tax and accounting guides',
};
