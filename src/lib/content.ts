import { getCollection, type CollectionEntry } from 'astro:content';
import { locales, type Locale } from '../config/site';
import { isRouteKey, newsPath, type RouteKey } from '../i18n/routes';

/** „cs/whats-happening“ → { lang: 'cs', rest: 'whats-happening' } */
export function splitId(id: string): { lang: Locale; rest: string } {
  const [lang, ...rest] = id.split('/');
  if (!locales.includes(lang as Locale)) {
    throw new Error(`Obsah „${id}“ není ve složce žádného z jazyků (${locales.join(', ')}).`);
  }
  return { lang: lang as Locale, rest: rest.join('/') };
}

export interface PageEntry {
  entry: CollectionEntry<'pages'>;
  lang: Locale;
  key: RouteKey;
}

/** Všechny stálé stránky s jazykem a klíčem z mapy stránek. */
export async function getPages(): Promise<PageEntry[]> {
  const entries = await getCollection('pages');
  return entries.map((entry) => {
    const { lang, rest } = splitId(entry.id);
    if (!isRouteKey(rest)) {
      throw new Error(
        `Stránka „${entry.id}“ nemá záznam v src/i18n/routes.ts. Přidejte tam klíč „${rest}“ s adresami pro každý jazyk.`,
      );
    }
    return { entry, lang, key: rest };
  });
}

export interface NewsEntry {
  entry: CollectionEntry<'news'>;
  lang: Locale;
  /** Část adresy za /aktuality/ – název souboru bez data. */
  slug: string;
  path: string;
}

/** „2026-11-25-fcc-povolila-starmind“ → „fcc-povolila-starmind“ */
function newsSlug(rest: string): string {
  return rest.replace(/^\d{4}-\d{2}-\d{2}-/, '');
}

/** Aktuality, nejnovější první. S parametrem lang jen v daném jazyce. */
export async function getNews(lang?: Locale): Promise<NewsEntry[]> {
  const entries = await getCollection('news');
  return entries
    .map((entry) => {
      const split = splitId(entry.id);
      const slug = newsSlug(split.rest);
      return { entry, lang: split.lang, slug, path: newsPath(slug, split.lang) };
    })
    .filter((item) => !lang || item.lang === lang)
    .sort((a, b) => b.entry.data.date.getTime() - a.entry.data.date.getTime());
}

/** Cesty k překladům téže aktuality (podle translationKey). */
export function newsAlternates(item: NewsEntry, all: NewsEntry[]): Partial<Record<Locale, string>> {
  const out: Partial<Record<Locale, string>> = {};
  for (const other of all) {
    if (other.entry.data.translationKey === item.entry.data.translationKey) out[other.lang] = other.path;
  }
  return out;
}
