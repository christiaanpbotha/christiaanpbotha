import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

/**
 * SEO limits are enforced here, so a title over 60 characters or a description over 155
 * fails the build instead of slipping into production.
 */
const seo = {
  title: z.string().min(10).max(60),
  description: z.string().min(50).max(155),
  /** The one primary keyword this page targets (see the keyword map in README.md). */
  keyword: z.string(),
  h1: z.string(),
  intro: z.string(),
  updated: z.coerce.date(),
};

const faqs = z.array(z.object({ q: z.string(), a: z.string() }));

/** A tax figure or date that must be checked against SARS (or CIPC etc.) before launch and each year. */
const verify = z.array(z.object({ claim: z.string(), source: z.string() })).default([]);

const services = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/services' }),
  schema: z.object({
    ...seo,
    eyebrow: z.string().optional(),
    serviceType: z.string(),
    /** Slugs of area pages to link from this service (internal linking). */
    areas: z.array(z.string()).default([]),
    /** Slugs of related blog posts. */
    posts: z.array(z.string()).default([]),
    faqs: faqs.min(3),
    verify,
  }),
});

const areas = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/areas' }),
  schema: z.object({
    ...seo,
    eyebrow: z.string().optional(),
    /** Slugs of the services most relevant to this area, in display order. */
    services: z.array(z.string()).min(2),
    /** Slugs of neighbouring area pages. */
    nearby: z.array(z.string()).min(1),
    faqs: faqs.min(3),
    verify,
  }),
});

const blog = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/blog' }),
  schema: z.object({
    title: z.string().min(10).max(60),
    description: z.string().min(50).max(155),
    keyword: z.string(),
    h1: z.string(),
    published: z.coerce.date(),
    updated: z.coerce.date(),
    /**
     * Set to true only once Henk has read the article and checked every item under `verify`.
     * It switches the byline (and Article schema author) from the practice to Henk Botha.
     */
    reviewed: z.boolean().default(false),
    category: z.enum(['Personal tax', 'Business tax', 'Payroll', 'Starting a business', 'Running a business']),
    readingMinutes: z.number().int().positive(),
    /** Slugs of service pages this article should link to. */
    services: z.array(z.string()).min(1),
    faqs: faqs.default([]),
    verify,
  }),
});

export const collections = { services, areas, blog };
