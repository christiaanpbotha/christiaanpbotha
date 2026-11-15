import { site, areasServed, mapsLink } from '../config/site';

/**
 * JSON-LD builders. Every node gets a stable @id so the nodes on a page link to each other
 * (the business is the publisher of the site, the provider of each service, Henk's employer, ...).
 * Fields that are still a TODO in src/config/site.ts are left out rather than guessed.
 */

export const ORG_ID = `${site.url}/#business`;
export const PERSON_ID = `${site.url}/about#henk-botha`;
export const WEBSITE_ID = `${site.url}/#website`;

export const abs = (path: string) => (path === '/' ? `${site.url}/` : new URL(path, site.url).href);

export const postalAddress = () => ({
  '@type': 'PostalAddress',
  streetAddress: `${site.address.street}, ${site.address.suburb}`,
  addressLocality: site.address.city,
  addressRegion: site.address.region,
  ...(site.address.postalCode ? { postalCode: site.address.postalCode } : {}),
  addressCountry: site.address.country,
});

export function businessSchema() {
  const sameAs = [...site.social.map((s) => s.url), ...(site.googleBusinessProfileUrl ? [site.googleBusinessProfileUrl] : [])];
  return {
    '@type': ['AccountingService', 'LocalBusiness'],
    '@id': ORG_ID,
    name: site.name,
    ...(site.legalName ? { legalName: site.legalName } : {}),
    description:
      'Accounting and tax practice in Randhart, Alberton. SARS tax returns and tax consulting, annual financial statements, bookkeeping, payroll and PAYE, company registration and monthly financial management for individuals and small businesses.',
    url: `${site.url}/`,
    telephone: site.phone.e164,
    email: site.email,
    image: `${site.url}/og-default.png`,
    logo: `${site.url}/logo.png`,
    address: postalAddress(),
    ...(site.geo ? { geo: { '@type': 'GeoCoordinates', latitude: site.geo.lat, longitude: site.geo.lng } } : {}),
    hasMap: mapsLink,
    ...(site.openingHours.length
      ? {
          openingHoursSpecification: site.openingHours.map((h) => ({
            '@type': 'OpeningHoursSpecification',
            dayOfWeek: h.days,
            opens: h.opens,
            closes: h.closes,
          })),
        }
      : {}),
    areaServed: areasServed.map((name) => ({ '@type': 'Place', name })),
    founder: { '@id': PERSON_ID },
    employee: { '@id': PERSON_ID },
    ...(site.foundingYear ? { foundingDate: String(site.foundingYear) } : {}),
    knowsAbout: [
      'South African income tax',
      'SARS eFiling',
      'Provisional tax',
      'Payroll and PAYE',
      'Employment Tax Incentive',
      'Annual financial statements',
      'Bookkeeping',
      'Company registration',
      ...site.software,
    ],
    contactPoint: {
      '@type': 'ContactPoint',
      telephone: site.phone.e164,
      email: site.email,
      contactType: 'customer service',
      areaServed: 'ZA',
      availableLanguage: ['en'], // TODO: add 'af' if the practice also serves clients in Afrikaans.
    },
    ...(sameAs.length ? { sameAs } : {}),
  };
}

export function personSchema(opts: { full?: boolean; image?: string } = {}) {
  const base = {
    '@type': 'Person',
    '@id': PERSON_ID,
    name: site.director.name,
    jobTitle: site.director.jobTitle,
    worksFor: { '@id': ORG_ID },
    url: `${site.url}/about`,
  };
  if (!opts.full) return base;
  return {
    ...base,
    ...(opts.image ? { image: opts.image } : {}),
    description: `${site.director.name} is the director of ${site.name}, an accounting and tax practice in ${site.address.suburb}, ${site.address.city} that is a registered tax practitioner with SARS.`,
    knowsAbout: ['South African income tax', 'SARS compliance', 'Payroll', 'Annual financial statements', 'Cloud accounting'],
    workLocation: { '@type': 'Place', address: postalAddress() },
    hasCredential: [
      {
        '@type': 'EducationalOccupationalCredential',
        credentialCategory: 'Professional registration',
        name: 'Registered tax practitioner',
        recognizedBy: { '@type': 'GovernmentOrganization', name: 'South African Revenue Service (SARS)', url: 'https://www.sars.gov.za' },
        ...(site.sarsPractitionerNumber ? { identifier: site.sarsPractitionerNumber } : {}),
      },
      ...site.professionalBodies.map((b) => ({
        '@type': 'EducationalOccupationalCredential',
        credentialCategory: 'Professional membership',
        name: `Member of ${b.fullName}`,
        identifier: b.memberNo,
        recognizedBy: { '@type': 'Organization', name: b.fullName, ...(b.url ? { url: b.url } : {}) },
      })),
    ],
    ...(site.director.linkedin ? { sameAs: [site.director.linkedin] } : {}),
  };
}

export function websiteSchema() {
  return { '@type': 'WebSite', '@id': WEBSITE_ID, url: `${site.url}/`, name: site.name, publisher: { '@id': ORG_ID }, inLanguage: 'en-ZA' };
}

export type PageType = 'WebPage' | 'AboutPage' | 'ContactPage' | 'CollectionPage';

export function webPageSchema(opts: { type?: PageType; path: string; title: string; description: string; updated?: Date; hasBreadcrumb?: boolean }) {
  const url = abs(opts.path);
  return {
    '@type': opts.type ?? 'WebPage',
    '@id': `${url}#webpage`,
    url,
    name: opts.title,
    description: opts.description,
    isPartOf: { '@id': WEBSITE_ID },
    about: { '@id': ORG_ID },
    inLanguage: 'en-ZA',
    ...(opts.updated ? { dateModified: opts.updated.toISOString() } : {}),
    ...(opts.hasBreadcrumb ? { breadcrumb: { '@id': `${url}#breadcrumb` } } : {}),
  };
}

export type Crumb = { name: string; href: string };

export function breadcrumbSchema(crumbs: Crumb[]) {
  const last = crumbs[crumbs.length - 1];
  return {
    '@type': 'BreadcrumbList',
    '@id': `${abs(last.href)}#breadcrumb`,
    itemListElement: crumbs.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c.name, item: abs(c.href) })),
  };
}

export type Faq = { q: string; a: string };

export function faqSchema(faqs: Faq[], path: string) {
  return {
    '@type': 'FAQPage',
    '@id': `${abs(path)}#faq`,
    mainEntity: faqs.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
  };
}

export function serviceSchema(opts: { name: string; description: string; path: string; serviceType: string; areas?: string[] }) {
  return {
    '@type': 'Service',
    '@id': `${abs(opts.path)}#service`,
    name: opts.name,
    serviceType: opts.serviceType,
    description: opts.description,
    url: abs(opts.path),
    provider: { '@id': ORG_ID },
    areaServed: (opts.areas ?? areasServed).map((name) => ({ '@type': 'Place', name })),
    audience: { '@type': 'Audience', audienceType: 'Individuals and small to medium businesses in South Africa' },
    availableChannel: {
      '@type': 'ServiceChannel',
      serviceUrl: abs('/contact'),
      servicePhone: site.phone.e164,
      availableLanguage: 'en',
    },
  };
}

export function articleSchema(opts: { title: string; description: string; path: string; published: Date; updated: Date; byHenk: boolean }) {
  const url = abs(opts.path);
  return {
    '@type': 'Article',
    '@id': `${url}#article`,
    headline: opts.title,
    description: opts.description,
    mainEntityOfPage: { '@id': `${url}#webpage` },
    url,
    datePublished: opts.published.toISOString(),
    dateModified: opts.updated.toISOString(),
    // Henk is named as author only once he has reviewed the article (frontmatter `reviewed: true`).
    author: opts.byHenk
      ? { '@type': 'Person', '@id': PERSON_ID, name: site.director.name, url: `${site.url}/about` }
      : { '@type': 'Organization', '@id': ORG_ID, name: site.name, url: `${site.url}/` },
    publisher: { '@id': ORG_ID },
    image: `${site.url}/og-default.png`,
    inLanguage: 'en-ZA',
  };
}

/** Wrap nodes in one @graph so the @id references between them resolve. */
export const graph = (...nodes: object[]) => ({ '@context': 'https://schema.org', '@graph': nodes });
