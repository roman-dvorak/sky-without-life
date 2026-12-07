/**
 * Základní údaje o webu na jednom místě.
 * Název, hashtag a kontakty jsou zatím pracovní – změna tady se projeví všude
 * (hlavička, patička, SEO, strukturovaná data, llms.txt).
 */

export const locales = ['cs', 'en'] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = 'cs';

export const localeNames: Record<Locale, string> = {
  cs: 'Česky',
  en: 'English',
};

/** Hodnota atributu lang / hreflang a og:locale. */
export const localeTags: Record<Locale, { html: string; og: string }> = {
  cs: { html: 'cs', og: 'cs_CZ' },
  en: { html: 'en', og: 'en_GB' },
};

export const site = {
  /** Pracovní název iniciativy. */
  name: {
    cs: 'Oblohu nedáme',
    en: 'Sky Without Lines',
  } satisfies Record<Locale, string>,

  /** Jednotný popis iniciativy – používejte ho stejně i na sítích a v tiskových zprávách. */
  description: {
    cs: 'Česká iniciativa za jasná pravidla pro satelitní megakonstelace. Nejsme proti vesmíru ani satelitnímu internetu – chceme, aby noční obloha zůstala tmavá.',
    en: 'A Czech initiative calling for clear rules on satellite megaconstellations. We are not against space or satellite internet – we want the night sky to stay dark.',
  } satisfies Record<Locale, string>,

  /** Hashtag pro sdílení (pracovní). */
  hashtag: '#OblohuNedame',

  /** Kontaktní e-mail. Prázdný řetězec = kontakt se na webu nezobrazí. */
  email: '',

  /** Profily na sociálních sítích. Prázdné pole = blok se nezobrazí. */
  social: [] as { label: string; url: string }[],

  /** Partneři v patičce. Prázdné pole = blok se nezobrazí. */
  partners: [] as { name: string; url: string }[],

  /** Otevřený dopis DarkSky International adresovaný SpaceX. */
  darkSkyLetter: {
    url: 'https://darksky.org/news/open-letter-to-spacex/',
    signUrl: 'https://darksky.org/news/open-letter-to-spacex/#Sign-now',
    published: '2026-03-05',
    updated: '2026-11-25',
  },

  /** Odkaz v patičce – jen název, bez popisku. */
  astroMeters: {
    name: 'AstroMeters',
    url: 'https://astrometers.eu',
  },
};
