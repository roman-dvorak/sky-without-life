import type { Locale } from '../config/site';

const numberLocale: Record<Locale, string> = { cs: 'cs-CZ', en: 'en-GB' };

/** 1000000 → „1 000 000“ (cs) / „1,000,000“ (en). */
export function formatNumber(value: number, lang: Locale): string {
  return new Intl.NumberFormat(numberLocale[lang]).format(value);
}

/**
 * Datum ve tvaru RRRR-MM-DD → „25. listopadu 2026“ / „25 November 2026“.
 * Tvar RRRR-MM → „červen 2026“ / „June 2026“.
 */
export function formatDate(value: string | Date, lang: Locale): string {
  if (typeof value === 'string' && /^\d{4}-\d{2}$/.test(value)) {
    const [y, m] = value.split('-').map(Number);
    return new Intl.DateTimeFormat(numberLocale[lang], {
      month: 'long',
      year: 'numeric',
      timeZone: 'UTC',
    }).format(new Date(Date.UTC(y, m - 1, 1)));
  }
  const date = typeof value === 'string' ? new Date(`${value}T00:00:00Z`) : value;
  return new Intl.DateTimeFormat(numberLocale[lang], {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}

/** ISO datum pro atribut datetime. */
export function isoDate(value: string | Date): string {
  return typeof value === 'string' ? value : value.toISOString().slice(0, 10);
}
