/**
 * Počet funkčních satelitů na oběžné dráze k 1. lednu každého roku.
 *
 * Zdroj: Jonathan McDowell, General Catalog of Artificial Space Objects,
 * denní tabulka https://planet4589.org/space/stats/out/stat001.txt
 * (sloupec AC = active payloads). Staženo 7. 12. 2026, data k 26. 11. 2026.
 *
 * Aktualizace: z tabulky vezměte řádky „Jan 1“ a poslední řádek, hodnoty
 * zaokrouhlete na celé satelity. Nadpis grafu se přepočítá sám.
 */
import type { Source } from './facts';

export const satellitesSource: Source = {
  title: 'Active satellites vs time (stat001.txt)',
  publisher: 'Jonathan McDowell, planet4589.org',
  url: 'https://planet4589.org/space/stats/active.html',
  date: '2026-11-26',
};

/** [rok, počet funkčních satelitů k 1. lednu] */
export const satellitesByYear: [year: number, count: number][] = [
  [1958, 0], [1959, 2], [1960, 2], [1961, 6], [1962, 8], [1963, 21], [1964, 26], [1965, 51],
  [1966, 86], [1967, 102], [1968, 128], [1969, 143], [1970, 159], [1971, 161], [1972, 191],
  [1973, 183], [1974, 197], [1975, 200], [1976, 230], [1977, 257], [1978, 270], [1979, 308],
  [1980, 304], [1981, 311], [1982, 333], [1983, 334], [1984, 357], [1985, 366], [1986, 389],
  [1987, 406], [1988, 414], [1989, 422], [1990, 422], [1991, 473], [1992, 503], [1993, 516],
  [1994, 514], [1995, 538], [1996, 544], [1997, 550], [1998, 609], [1999, 685], [2000, 739],
  [2001, 781], [2002, 790], [2003, 825], [2004, 848], [2005, 869], [2006, 872], [2007, 890],
  [2008, 929], [2009, 966], [2010, 999], [2011, 1017], [2012, 1055], [2013, 1112], [2014, 1202],
  [2015, 1295], [2016, 1404], [2017, 1506], [2018, 1814], [2019, 2043], [2020, 2285],
  [2021, 3257], [2022, 4747], [2023, 6717], [2024, 8978], [2025, 10604], [2026, 14047],
];

/** Poslední dostupná hodnota – v grafu vyznačená jako „dnes“. */
export const satellitesLatest = { date: '2026-11-26', count: 17317 };

/** Rok, od kterého křivka prudce stoupá (první starty megakonstelací). */
export const growthReferenceYear = 2019;
