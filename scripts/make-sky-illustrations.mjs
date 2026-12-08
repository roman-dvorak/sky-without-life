/**
 * Vygeneruje ilustrační dvojici obrázků „před/po“ pro komponentu BeforeAfter:
 * stejná krajina s hvězdnou oblohou, jednou dnes a jednou s milionem satelitů
 * na snímku s dlouhou expozicí.
 *
 *   node scripts/make-sky-illustrations.mjs
 *
 * Výstup: public/images/ilustrace-obloha-dnes.webp a ilustrace-obloha-milion.webp.
 * Je to ilustrace, ne fotografie – tak ji také na webu popisujte.
 */
import { mkdir } from 'node:fs/promises';
import sharp from 'sharp';

const W = 1600;
const H = 900;
const HORIZON = 700;
const outDir = new URL('../public/images/', import.meta.url);

function mulberry32(seed) {
  let s = seed;
  return () => {
    s |= 0;
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const f = (n) => n.toFixed(1);

/** Hvězdy a Mléčná dráha – stejné na obou obrázcích. */
function sky(rand) {
  const parts = [];
  for (let i = 0; i < 1500; i++) {
    const x = rand() * W;
    const y = rand() * HORIZON;
    const mag = rand();
    const r = 0.5 + mag ** 4 * 2.2;
    const a = 0.25 + mag * 0.75;
    parts.push(`<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="#fff" fill-opacity="${a.toFixed(2)}"/>`);
  }
  // Hustší hvězdy podél pásu Mléčné dráhy.
  for (let i = 0; i < 1400; i++) {
    const t = rand();
    const x = t * W;
    const y = 80 + t * 520 + (rand() - 0.5) * (90 + rand() * 120);
    if (y > HORIZON) continue;
    parts.push(`<circle cx="${f(x)}" cy="${f(y)}" r="${f(0.4 + rand() * 0.7)}" fill="#fff" fill-opacity="${(0.2 + rand() * 0.5).toFixed(2)}"/>`);
  }
  return parts.join('');
}

/** Satelitní stopy v uspořádaných rodinách drah. */
function streaks(rand, count, length) {
  const families = [
    { angle: -24, share: 0.42 },
    { angle: 204, share: 0.42 },
    { angle: 78, share: 0.16 },
  ];
  const parts = [];
  for (const family of families) {
    const n = Math.round(count * family.share);
    const planes = Math.max(3, Math.round(Math.sqrt(n) * 1.4));
    for (let i = 0; i < n; i++) {
      const plane = Math.floor(rand() * planes);
      const angle = ((family.angle + (rand() - 0.5) * 3) * Math.PI) / 180;
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);
      const diag = Math.hypot(W, HORIZON);
      const across = ((plane + 0.5) / planes - 0.5) * diag * 1.1 + (rand() - 0.5) * 14;
      const along = (rand() - 0.5) * diag * 1.1;
      const cx = W / 2 + along * cos - across * sin;
      const cy = HORIZON / 2 + along * sin + across * cos;
      const len = length * (0.75 + rand() * 0.5);
      const bright = rand();
      const a = bright < 0.45 ? 0.28 : bright < 0.75 ? 0.45 : bright < 0.93 ? 0.7 : 0.95;
      const w = bright < 0.75 ? 1.1 : bright < 0.93 ? 1.5 : 2;
      parts.push(
        `<line x1="${f(cx - (cos * len) / 2)}" y1="${f(cy - (sin * len) / 2)}" x2="${f(cx + (cos * len) / 2)}" y2="${f(cy + (sin * len) / 2)}" stroke="#e8eeff" stroke-opacity="${a}" stroke-width="${w}" stroke-linecap="round"/>`,
      );
    }
  }
  return parts.join('');
}

/** Krajina: kopce, les a malá hvězdárna. */
const landscape = `
  <path d="M0 ${HORIZON} C 180 668 330 690 470 676 S 760 640 900 668 S 1180 700 1290 684 S 1500 650 1600 664 L1600 ${H} L0 ${H} Z" fill="#05070c"/>
  <path d="M0 760 C 220 730 420 748 640 738 S 1050 716 1240 742 S 1480 760 1600 748 L1600 ${H} L0 ${H} Z" fill="#020306"/>
  <g fill="#020306">
    <rect x="1124" y="652" width="44" height="36"/>
    <path d="M1118 654 A 28 28 0 0 1 1174 654 Z"/>
  </g>
  <g fill="#020306">
    ${Array.from({ length: 26 }, (_, i) => {
      const x = 60 + i * 19 + ((i * 37) % 11);
      const h = 34 + ((i * 53) % 29);
      const base = 700 - ((i * 17) % 6);
      return `<path d="M${x} ${base} L${x + 9} ${base - h} L${x + 18} ${base} Z"/>`;
    }).join('')}
  </g>`;

function svg({ satellites }) {
  const rand = mulberry32(20261208);
  const stars = sky(rand);
  const sats = satellites ? streaks(mulberry32(1000000), satellites.count, satellites.length) : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#02040a"/>
      <stop offset="0.6" stop-color="#071022"/>
      <stop offset="0.78" stop-color="#10204a"/>
    </linearGradient>
    <linearGradient id="milky" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#9fb4ff" stop-opacity="0"/>
      <stop offset="0.5" stop-color="#c9d4ff" stop-opacity="0.16"/>
      <stop offset="1" stop-color="#9fb4ff" stop-opacity="0"/>
    </linearGradient>
    <filter id="soft"><feGaussianBlur stdDeviation="38"/></filter>
  </defs>
  <rect width="${W}" height="${H}" fill="url(#sky)"/>
  <path d="M-60 60 L 260 40 L 1660 560 L 1660 760 Z" fill="url(#milky)" filter="url(#soft)"/>
  ${stars}
  ${sats}
  ${landscape}
</svg>`;
}

await mkdir(outDir, { recursive: true });
const variants = [
  // Dnes: na půlminutovém snímku zachytíte jen několik satelitů.
  { file: 'ilustrace-obloha-dnes.webp', satellites: { count: 4, length: 160 } },
  // Milion satelitů: stopy pokryjí celou oblohu.
  { file: 'ilustrace-obloha-milion.webp', satellites: { count: 420, length: 170 } },
];
for (const variant of variants) {
  await sharp(Buffer.from(svg(variant))).webp({ quality: 82 }).toFile(new URL(variant.file, outDir).pathname);
  console.log(`public/images/${variant.file}`);
}
