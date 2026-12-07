import { locales, type Locale } from '../config/site';
import { withBase } from '../lib/url';

/**
 * Mapa stránek: klíč stránky → adresa v každém jazyce (bez jazykového prefixu).
 * Klíč je zároveň název souboru v src/content/pages/<jazyk>/<klíč>.md.
 * Přidání stránky = řádek tady + soubor s obsahem v každém jazyce.
 */
export const routes = {
  home: { cs: '', en: '' },
  'whats-happening': { cs: 'co-se-deje', en: 'whats-happening' },
  'get-involved': { cs: 'zapojte-se', en: 'get-involved' },
  sign: { cs: 'zapojte-se/podepiste', en: 'get-involved/sign' },
  about: { cs: 'o-nas', en: 'about' },
  news: { cs: 'aktuality', en: 'news' },
} as const satisfies Record<string, Record<Locale, string>>;

export type RouteKey = keyof typeof routes;

export function isRouteKey(key: string): key is RouteKey {
  return key in routes;
}

/** Absolutní cesta ke stránce v daném jazyce (včetně základu webu), vždy s lomítkem na konci. */
export function pathFor(key: RouteKey, lang: Locale): string {
  const slug = routes[key][lang];
  return withBase(slug ? `/${lang}/${slug}/` : `/${lang}/`);
}

/** Cesta k detailu aktuality. */
export function newsPath(slug: string, lang: Locale): string {
  return `${pathFor('news', lang)}${slug}/`;
}

/** Cesty ke stejné stránce ve všech jazycích (pro hreflang a přepínač jazyka). */
export function alternatesFor(key: RouteKey): Record<Locale, string> {
  return Object.fromEntries(locales.map((l) => [l, pathFor(key, l)])) as Record<Locale, string>;
}

/** Položky hlavního menu. Další stránky z plánu se přidají, až budou mít obsah. */
export const mainNav: RouteKey[] = ['whats-happening', 'get-involved', 'about'];

/** Odkazy v patičce. */
export const footerNav: RouteKey[] = ['whats-happening', 'get-involved', 'sign', 'news', 'about'];
