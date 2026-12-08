import { illustrationNames } from './components/illustration-names';
import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const source = z.object({
  title: z.string(),
  publisher: z.string().optional(),
  url: z.url(),
  /** RRRR-MM-DD, nebo jen RRRR-MM, když den neznáme. YAML čte celé datum jako Date. */
  date: z
    .union([z.date().transform((d) => d.toISOString().slice(0, 10)), z.string().regex(/^\d{4}-\d{2}(-\d{2})?$/)])
    .optional(),
});

/** Stálé stránky: src/content/pages/<jazyk>/<klíč>.md (klíče viz src/i18n/routes.ts). */
const pages = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/pages' }),
  schema: z.object({
    title: z.string(),
    /** Jedna až dvě věty: perex pod nadpisem a zároveň meta description. */
    description: z.string().max(200),
    updated: z.coerce.date(),
    /** Zobrazit závěrečnou výzvu k podpisu (na stránce o podpisu se vypíná). */
    cta: z.boolean().default(true),
    sources: z.array(source).default([]),
  }),
});

/** Aktuality: src/content/news/<jazyk>/<RRRR-MM-DD>-<slug>.md */
const news = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/news' }),
  schema: z.object({
    title: z.string(),
    description: z.string().max(240),
    date: z.coerce.date(),
    /** Stejný klíč v obou jazycích propojí překlady (hreflang, přepínač jazyka). */
    translationKey: z.string(),
    sources: z.array(source).default([]),
  }),
});

/** Texty úvodní stránky: src/content/home/<jazyk>.yaml */
const home = defineCollection({
  loader: glob({ pattern: '*.{yaml,yml}', base: './src/content/home' }),
  schema: z.object({
    seo: z.object({ title: z.string(), description: z.string().max(200) }),
    hero: z.object({
      title: z.string(),
      lead: z.string(),
      cta: z.string(),
      scrollHint: z.string(),
      unit: z.string(),
      modelNote: z.string(),
      stages: z.object({
        today: z.string(),
        growing: z.string(),
        cap: z.string(),
        beyond: z.string(),
        starmind: z.string(),
      }),
    }),
    messages: z.object({
      title: z.string(),
      items: z.array(
        z.object({
          number: z.string(),
          claim: z.string(),
          detail: z.string(),
          sourceTitle: z.string(),
          sourceUrl: z.url(),
          sourceDate: z.string(),
          /** Malá grafika na kartě (viz src/components/home/MessageVisual.astro). */
          visual: z.enum(['multiplier', 'cap', 'reentry', 'timeline']).optional(),
          /** Od jakého čísla se má číslo při zobrazení napočítat (výchozí 0). */
          countFrom: z.number().optional(),
        }),
      ),
    }),
    demands: z.object({
      title: z.string(),
      lead: z.string(),
      items: z.array(
        z.object({
          title: z.string(),
          text: z.string(),
          /** Název ilustrace ze src/components/Illustration.astro. */
          icon: z.enum(illustrationNames).optional(),
        }),
      ),
    }),
    involve: z.object({
      title: z.string(),
      lead: z.string(),
      sign: z.object({ title: z.string(), text: z.string(), action: z.string() }),
      count: z.object({ title: z.string(), text: z.string(), badge: z.string() }),
      help: z.object({ title: z.string(), text: z.string(), action: z.string() }),
    }),
    news: z.object({ title: z.string() }),
  }),
});

export const collections = { pages, news, home };
