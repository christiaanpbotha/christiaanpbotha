/**
 * Single source of truth for the business. Every page, the footer and all JSON-LD read from here,
 * so the name, address and phone (NAP) are identical everywhere on the site.
 *
 * Anything set to `null` (or an empty array) is a TODO. Run `npm run todos` for the full list.
 * A TODO field is simply left out of the page and the schema; no placeholder text ever ships.
 */

export const site = {
  name: 'The Financial Manager',
  shortName: 'TheFM',
  url: 'https://thefinancialmanager.co.za',

  // TODO: registered company name and CIPC registration number (shown in the footer when set).
  // Older directory listings use "The Financial Manager (Pty) Ltd". Confirm before using it.
  legalName: null as string | null,
  companyRegNo: null as string | null,

  director: {
    name: 'Henk Botha',
    jobTitle: 'Director',
    // TODO: Henk's LinkedIn profile URL (goes into the Person schema as sameAs).
    linkedin: null as string | null,
    // TODO: Henk's formal qualifications, one per line, e.g. 'BCom Accounting, <university>, <year>'.
    qualifications: [] as string[],
    // TODO: two or three sentences in Henk's own words: why he started the practice, what he enjoys about
    // the work. Shown as a pull quote on the About page. Leave null to hide.
    personalNote: null as string | null,
  },
  // TODO: Henk's photo. Save it as src/assets/photos/henk-botha.jpg (at least 800×800). It is picked up
  // automatically, converted to AVIF/WebP and added to the About page and the Person schema.

  // ---- NAP: keep character-for-character identical to the Google Business Profile and every citation ----
  address: {
    street: '44 Nelson Mandela Avenue',
    suburb: 'Randhart',
    city: 'Alberton',
    region: 'Gauteng',
    // TODO: confirm. 1449 is the Randhart street code and appears on an older directory listing for
    // the practice ("44 Michelle Ave, Randhart, Alberton, 1449").
    postalCode: '1449' as string | null,
    country: 'ZA',
  },
  /** The street's name before Ekurhuleni renamed it. Used in directions only, never as part of the NAP. */
  formerStreetName: 'Michelle Avenue',

  phone: {
    display: '+27 71 133 9659',
    e164: '+27711339659',
    // TODO: confirm this number is on WhatsApp and opens the practice
    // (https://web.whatsapp.com/send?phone=27711339659).
    whatsapp: '27711339659',
  },
  email: 'Henk@thefm.co.za',

  // TODO: exact map pin. In Google Maps, right-click the office entrance and click the coordinates to copy
  // them, then set e.g. { lat: -26.0000000, lng: 28.0000000 }. Left empty on purpose: a guessed pin is worse
  // than none. `npm run build` warns until it is set.
  geo: null as { lat: number; lng: number } | null,

  // TODO: opening hours, e.g. [{ days: ['Monday','Tuesday','Wednesday','Thursday','Friday'], opens: '08:00', closes: '17:00' }].
  // Until set, the site says "Meetings by appointment" and the schema leaves out openingHoursSpecification.
  openingHours: [] as { days: string[]; opens: string; closes: string }[],

  // TODO: Google Business Profile share link (https://maps.app.goo.gl/...). Used for "Get directions" and sameAs.
  googleBusinessProfileUrl: null as string | null,
  // TODO: the src of Google's own embed for the profile (Maps → Share → Embed a map → copy the URL inside src="").
  // Until set, the contact map searches for the practice name and street address.
  googleMapsEmbedUrl: null as string | null,
  // TODO: Google review link (Business Profile → Ask for reviews). Adds a "Review us on Google" link when set.
  googleReviewUrl: null as string | null,

  // TODO: social profiles, e.g. [{ label: 'Facebook', url: 'https://www.facebook.com/...' }]. Used in the footer and sameAs.
  social: [] as { label: string; url: string }[],

  experienceYears: 18,
  /** Registered tax practitioner with SARS (confirmed). */
  sarsTaxPractitioner: true,
  // TODO: SARS tax practitioner number (PR-xxxxxxx). Shown on the About page and in the Person schema when set.
  sarsPractitionerNumber: null as string | null,

  // TODO: confirm the professional bodies and membership numbers before launch (SAICA and/or SAIPA).
  // Names and logos appear on the site only once an entry exists here. Example:
  // { name: 'SAIPA', fullName: 'South African Institute of Professional Accountants', memberNo: '12345',
  //   logo: '/logos/saipa.svg', url: 'https://www.saipa.co.za' }
  // Use the logo files the body gives its members and put them in public/logos/.
  professionalBodies: [] as { name: string; fullName: string; memberNo: string; logo?: string; url?: string }[],

  software: ['Xero', 'Sage', 'Pastel', 'SimplePay'],
  // TODO: if the practice holds a Xero, Sage or SimplePay partner/certified status, add it here
  // (e.g. 'Xero Certified Advisor'). Nothing of the kind is claimed until then.
  softwareAccreditations: [] as string[],

  // TODO: the year the practice was founded (Organization foundingDate).
  foundingYear: null as number | null,
} as const;

/** Towns and regions named in areaServed. The first seven have their own pages. */
export const areasServed = [
  'Alberton',
  'Randhart',
  'Brackenhurst',
  'Meyersdal',
  'Germiston',
  'Boksburg',
  'East Rand',
  'Ekurhuleni',
  'Johannesburg',
  'Gauteng',
];

/** The one canonical address line. Always print the address through this. */
export const addressLine = () => {
  const a = site.address;
  return [a.street, a.suburb, a.city, a.postalCode].filter(Boolean).join(', ');
};

export const telHref = `tel:${site.phone.e164}`;
export const mailHref = `mailto:${site.email}`;
export const waHref = (text = 'Hi Henk, I found The Financial Manager online and would like a free consultation.') =>
  `https://wa.me/${site.phone.whatsapp}?text=${encodeURIComponent(text)}`;

const mapsQuery = encodeURIComponent(`${site.name}, ${site.address.street}, ${site.address.suburb}, ${site.address.city}`);
export const mapsLink = site.googleBusinessProfileUrl ?? `https://www.google.com/maps/search/?api=1&query=${mapsQuery}`;
export const directionsLink = `https://www.google.com/maps/dir/?api=1&destination=${mapsQuery}`;
export const mapsEmbed = site.googleMapsEmbedUrl ?? `https://www.google.com/maps?q=${mapsQuery}&output=embed`;

export const hoursText = () =>
  site.openingHours.length
    ? site.openingHours
        .map((h) => `${h.days.length > 1 ? `${h.days[0]} to ${h.days[h.days.length - 1]}` : h.days[0]}, ${h.opens} to ${h.closes}`)
        .join(' · ')
    : null;

export type Testimonial = { name: string; role: string | null; quote: string | null };

export const testimonials: Testimonial[] = [
  // TODO: paste the full, approved wording of both testimonials into `quote`.
  // Each one appears (home page, About page and beside the enquiry forms) only once its quote is filled in.
  { name: 'The Exploratorium', role: null, quote: null },
  { name: 'Dean Janse van Vurren', role: null, quote: null },
];

export const liveTestimonials = () => testimonials.filter((t): t is Testimonial & { quote: string } => Boolean(t.quote));
