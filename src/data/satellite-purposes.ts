/**
 * K čemu slouží funkční družice – podklad pro složené koláčové grafy.
 *
 * Čísla jsou v satellite-purposes.json a generuje je skript
 * scripts/update-satellite-purposes.mjs z katalogu GCAT (J. McDowell).
 * Tady je jen pořadí skupin, barvy a pořadí podskupin.
 *
 * Barvy: čtyři odstíny ověřené na tmavém podkladu pro barvoslepé čtenáře
 * (sousední dvojice v kruhu). Pořadí skupin je součástí toho ověření –
 * neměňte ho bez nové kontroly. Podskupiny dostávají světlejší tóny barvy
 * své skupiny, vždy stejné bez ohledu na rok.
 */
import data from './satellite-purposes.json';
import type { Source } from './facts';

export const purposeSource: Source = {
  title: 'General Catalog of Artificial Space Objects (GCAT)',
  publisher: 'Jonathan McDowell, planet4589.org',
  url: 'https://planet4589.org/space/gcat/',
  date: data.generated,
};

export const purposeGroups = [
  {
    id: 'commercial',
    color: '#3987e5',
    segments: ['starlink', 'oneweb', 'kuiper', 'qianfan', 'iridium', 'globalstar', 'orbcomm', 'planet', 'spire', 'com', 'eo', 'other'],
  },
  { id: 'military', color: '#d95926', segments: ['recon', 'com', 'nav', 'ew', 'other'] },
  { id: 'civil', color: '#199e70', segments: ['guowang', 'com', 'eo', 'met', 'nav', 'sci', 'other'] },
  { id: 'academic', color: '#c98500', segments: ['all'] },
] as const;

export type PurposeGroupId = (typeof purposeGroups)[number]['id'];

export const purposeYears: number[] = data.years;
export const purposeTotals: number[] = data.totals;

const counts = data.counts as Record<string, Record<string, number[]>>;

/** Počty družic podskupiny ve všech letech (nuly, když v datech chybí). */
export function purposeCounts(group: string, segment: string): number[] {
  return counts[group]?.[segment] ?? purposeYears.map(() => 0);
}

/** Tón podskupiny: od plné barvy skupiny ke světlejší. */
export function segmentColor(color: string, index: number, count: number): string {
  if (count <= 1 || index === 0) return color;
  const share = Math.round(100 - (index * 58) / (count - 1));
  return `color-mix(in oklab, ${color} ${share}%, white)`;
}
