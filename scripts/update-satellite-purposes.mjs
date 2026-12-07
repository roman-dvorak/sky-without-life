#!/usr/bin/env node
/**
 * Spočítá, k čemu slouží funkční družice na oběžné dráze ve vybraných letech,
 * a zapíše výsledek do src/data/satellite-purposes.json (podklad pro složené
 * koláčové grafy).
 *
 * Zdroj: General Catalog of Artificial Space Objects (GCAT), Jonathan McDowell,
 * https://planet4589.org/space/gcat/ (licence CC-BY).
 *
 * Použití:
 *   node scripts/update-satellite-purposes.mjs            # stáhne katalogy (asi 25 MB)
 *   node scripts/update-satellite-purposes.mjs --dir DIR  # použije DIR/psatcat.tsv a DIR/satcat.tsv
 *
 * Metoda: družice se k 1. lednu daného roku počítá jako funkční, pokud už byla
 * vypuštěna, nezanikla (satcat: DDate) a neskončil její provoz (psatcat: TDate).
 * Součty vycházejí o něco níž než oficiální řada J. McDowella (viz
 * src/data/satellites-by-year.ts), který nejistá data ukončení provozu
 * započítává pravděpodobnostně.
 */
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const BASE = 'https://planet4589.org/space/gcat/tsv/cat/';
const YEARS = [2000, 2010, 2020, 2026];
const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), '../src/data/satellite-purposes.json');

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** „2019 May 24 1300?“ → 20190524. Neúplné datum se doplní na začátek, nebo (end) konec období. */
function parseDate(value, end = false) {
  const text = (value ?? '').trim();
  if (!text || text === '-' || text === '*') return null;
  const parts = text.replaceAll('?', '').split(/\s+/);
  const year = Number.parseInt(parts[0], 10);
  if (!Number.isFinite(year)) return null;
  const month = parts[1] ? MONTHS.indexOf(parts[1]) + 1 : 0;
  const day = parts[2] ? Number.parseInt(parts[2], 10) : NaN;
  if (!month) return year * 10000 + (end ? 1231 : 101);
  if (!Number.isFinite(day)) return year * 10000 + month * 100 + (end ? 28 : 1);
  return year * 10000 + month * 100 + day;
}

function parseTsv(text) {
  const lines = text.split('\n');
  const head = lines[0].replace(/^#/, '').split('\t');
  const updated = lines[1]?.startsWith('# Updated') ? lines[1].replace('# Updated', '').trim() : '';
  const rows = [];
  for (const line of lines.slice(1)) {
    if (!line || line.startsWith('#')) continue;
    const cells = line.split('\t');
    rows.push(Object.fromEntries(head.map((key, i) => [key, (cells[i] ?? '').trim()])));
  }
  return { rows, updated };
}

async function load(name, dir) {
  if (dir) return readFile(path.join(dir, name), 'utf8');
  const response = await fetch(BASE + name, { headers: { 'User-Agent': 'satellite-purposes-update' } });
  if (!response.ok) throw new Error(`${name}: HTTP ${response.status}`);
  return response.text();
}

/** První kategorie mise bez příznaků nejistoty: „COM/MET-RO*“ → „COM“. */
const missionOf = (row) => row.Category.split('/')[0].replace(/[*?]/g, '') || '-';
const isOneOf = (value, list) => list.includes(value);

const EARTH_OBS = ['IMG', 'IMG-R', 'EOSCI'];
const WEATHER = ['MET', 'MET-RO'];
const SCIENCE = ['SCI', 'AST', 'PLAN', 'BIO', 'MGRAV', 'GEOD'];

/** Skupina (vnitřní kruh) a podskupina (vnější mezikruží) jedné družice. */
function classify(row) {
  const mission = missionOf(row);
  const program = row.Program;
  switch (row.Class[0]) {
    case 'B': {
      const networks = [
        ['starlink', /^Starlink/i],
        ['oneweb', /^OneWeb/i],
        ['kuiper', /^Kuiper/i],
        ['qianfan', /^Qianfan/i],
        ['iridium', /^Iridium/i],
        ['globalstar', /^Globalstar/i],
        ['orbcomm', /^Orbcomm/i],
        ['planet', /^(Flock|Skysat|Pelican|Dove|Tanager)/i],
        ['spire', /^(Spire|Lemur)/i],
      ];
      const network = networks.find(([, pattern]) => pattern.test(program));
      if (network) return ['commercial', network[0]];
      if (mission === 'COM') return ['commercial', 'com'];
      if (isOneOf(mission, [...EARTH_OBS, ...WEATHER])) return ['commercial', 'eo'];
      return ['commercial', 'other'];
    }
    case 'D':
      if (mission === 'COM') return ['military', 'com'];
      if (mission === 'NAV') return ['military', 'nav'];
      if (isOneOf(mission, ['IMG', 'IMG-R', 'SIG'])) return ['military', 'recon'];
      if (mission === 'EW') return ['military', 'ew'];
      return ['military', 'other'];
    case 'A':
      return ['academic', 'all'];
    default:
      // Civilní státní družice (třída C) a několik nezařazených.
      if (/^HWD/.test(program)) return ['civil', 'guowang'];
      if (mission === 'COM') return ['civil', 'com'];
      if (isOneOf(mission, EARTH_OBS)) return ['civil', 'eo'];
      if (isOneOf(mission, WEATHER)) return ['civil', 'met'];
      if (mission === 'NAV') return ['civil', 'nav'];
      if (isOneOf(mission, SCIENCE)) return ['civil', 'sci'];
      return ['civil', 'other'];
  }
}

const dirFlag = process.argv.indexOf('--dir');
const dir = dirFlag > -1 ? process.argv[dirFlag + 1] : null;

const payloads = parseTsv(await load('psatcat.tsv', dir));
const catalog = parseTsv(await load('satcat.tsv', dir));
const decay = new Map(catalog.rows.map((row) => [row.JCAT, parseDate(row.DDate, true)]));

const counts = {};
const totals = [];
YEARS.forEach((year, index) => {
  const date = year * 10000 + 101;
  let total = 0;
  for (const row of payloads.rows) {
    const launched = parseDate(row.LDate);
    if (launched === null || launched > date) continue;
    const decayed = decay.get(row.JCAT);
    if (decayed != null && decayed <= date) continue;
    const ended = parseDate(row.TDate, true);
    if (ended !== null && ended <= date) continue;
    const [group, segment] = classify(row);
    counts[group] ??= {};
    counts[group][segment] ??= YEARS.map(() => 0);
    counts[group][segment][index] += 1;
    total += 1;
  }
  totals.push(total);
});

const result = {
  source: 'GCAT (J. McDowell), https://planet4589.org/space/gcat/',
  catalogUpdated: payloads.updated,
  generated: new Date().toISOString().slice(0, 10),
  years: YEARS,
  totals,
  counts,
};

await writeFile(OUT, `${JSON.stringify(result, null, 2)}\n`);
console.log(`Zapsáno: ${path.relative(process.cwd(), OUT)}`);
console.table(Object.fromEntries(YEARS.map((year, i) => [year, { celkem: totals[i] }])));
for (const [group, segments] of Object.entries(counts)) {
  console.log(group, JSON.stringify(segments));
}
