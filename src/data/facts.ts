/**
 * Čísla, která web opakovaně používá. Každé má zdroj a datum.
 * Při aktualizaci změňte hodnotu, zdroj i datum zde – úvodní stránka,
 * počítadlo v hero sekci i llms.txt si je převezmou.
 */

export interface Source {
  title: string;
  publisher: string;
  url: string;
  /** Datum zveřejnění zdroje: RRRR-MM-DD, nebo jen RRRR-MM, když den neznáme. */
  date: string;
}

export const sources = {
  eso2607: {
    title: '“Beyond the limit”: one million satellites and mirrors in space pose grave threat to the night sky (eso2607)',
    publisher: 'European Southern Observatory',
    url: 'https://www.eso.org/public/news/eso2607/',
    date: '2026-07-01',
  },
  darkSkyLetter: {
    title: 'A million satellites? Sign DarkSky’s open letter to SpaceX',
    publisher: 'DarkSky International',
    url: 'https://darksky.org/news/open-letter-to-spacex/',
    date: '2026-11-25',
  },
  fccGrant: {
    title: 'FCC Approves SpaceX’s 1-Million Satellite Orbital Data Center Constellation',
    publisher: 'Via Satellite',
    url: 'https://www.satellitetoday.com/connectivity/2026/11/25/fcc-approves-spacexs-1-million-satellite-orbital-data-center-constellation/',
    date: '2026-11-25',
  },
  fccGrantGeekwire: {
    title: 'FCC clears SpaceX to put up to a million satellites in orbit for Starmind data center network',
    publisher: 'GeekWire',
    url: 'https://www.geekwire.com/2026/fcc-clears-spacex-million-satellites-starmind-data-center/',
    date: '2026-11-25',
  },
  fccAccepted: {
    title: 'Space Bureau accepts for filing SpaceX’s application for orbital data centers (DA 26-113)',
    publisher: 'Federal Communications Commission',
    url: 'https://docs.fcc.gov/public/attachments/DA-26-113A1.pdf',
    date: '2026-02-04',
  },
  starmindName: {
    title: 'Another ‘Star’ is born: SpaceX names AI megaconstellation ‘Starmind’',
    publisher: 'Space.com',
    url: 'https://www.space.com/space-exploration/launches-spacecraft/another-star-is-born-spacex-names-ai-megaconstellation-starmind',
    date: '2026-06',
  },
  ferreira2024: {
    title: 'Potential Ozone Depletion From Satellite Demise During Atmospheric Reentry in the Era of Mega-Constellations',
    publisher: 'Geophysical Research Letters 51, e2024GL109280',
    url: 'https://doi.org/10.1029/2024GL109280',
    date: '2024-06-11',
  },
  borlaff2025: {
    title: 'Satellite megaconstellations will threaten space-based astronomy',
    publisher: 'Borlaff, Marcum & Howell, Nature 648, 51',
    url: 'https://doi.org/10.1038/s41586-025-09759-5',
    date: '2025-12',
  },
  mcdowell: {
    title: 'Starlink and LEO constellation statistics',
    publisher: 'Jonathan McDowell, planet4589.org',
    url: 'https://planet4589.org/space/stats/pstar.html',
    date: '2026-11-26',
  },
} satisfies Record<string, Source>;

export const facts = {
  /** Funkční satelity „dnes“: 17 317 k 26. 11. 2026 (McDowell), zaokrouhleno. */
  satellitesToday: { value: 17_300, source: sources.mcdowell },
  /** Funkční satelity k 1. 1. 2026 – k tomuto stavu se vztahuje „70×“. */
  satellitesStartOf2026: { value: 14_047, source: sources.mcdowell },
  /** Rozsah konstelace Starmind povolený FCC 25. 11. 2026. */
  starmindMax: { value: 1_000_000, source: sources.fccGrant },
  /** DarkSky: „nearly 70 times“ víc satelitů než v době podání žádosti (leden 2026). */
  starmindMultiplier: { value: 70, source: sources.darkSkyLetter },
  /** Součet všech aktuálně navržených konstelací podle ESO. */
  proposedTotal: { value: 1_700_000, source: sources.eso2607 },
  /** Doporučený strop: 100 000 satelitů slabších než 7 mag. */
  esoCap: { value: 100_000, magnitude: 7, source: sources.eso2607 },
  /** Limit viditelnosti požadovaný v dopise DarkSky. */
  darkSkyMagnitude: { value: 6, source: sources.darkSkyLetter },
  /** Oxid hlinitý vzniklý při zániku jednoho 250kg satelitu. */
  aluminaPerSatelliteKg: { value: 30, satelliteKg: 250, source: sources.ferreira2024 },
  /**
   * Studie NASA Ames (Nature 2025): plány podané u FCC a ITU do března 2025
   * znamenají asi 560 000 družic „to be operational by 2040“. Bez Starmindu.
   */
  plannedBy2040: { value: 560_000, year: 2040, source: sources.borlaff2025 },
  /** Milníky licence FCC. */
  fccMilestones: {
    first: 2033,
    tenPercent: 2035,
    half: 2038,
    all: 2040,
    source: sources.fccGrant,
  },
} as const;

/** Datum poslední kontroly čísel – zobrazuje se u stránek s fakty. */
export const factsCheckedOn = '2026-12-07';
