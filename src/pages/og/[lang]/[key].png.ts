/**
 * Náhledové obrázky pro sdílení (Open Graph, 1200×630) – jeden pro každou
 * stránku a jazyk, generované při buildu z titulku stránky.
 */
import type { APIRoute, GetStaticPaths } from 'astro';
import { getEntry } from 'astro:content';
import sharp from 'sharp';
import { locales, site, type Locale } from '../../../config/site';
import { t } from '../../../i18n/ui';
import { getPages } from '../../../lib/content';

type Props = {
  lang: Locale;
  title: string;
};

export const getStaticPaths: GetStaticPaths = async () => {
  const paths: { params: { lang: Locale; key: string }; props: Props }[] = [];

  for (const lang of locales) {
    const home = await getEntry('home', lang);
    paths.push({ params: { lang, key: 'home' }, props: { lang, title: home?.data.hero.title ?? site.name[lang] } });
    paths.push({ params: { lang, key: 'news' }, props: { lang, title: t(lang).newsTitle } });
  }

  for (const page of await getPages()) {
    paths.push({
      params: { lang: page.lang, key: page.key },
      props: { lang: page.lang, title: page.entry.data.title },
    });
  }

  return paths;
};

const escapeXml = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** Rozdělí titulek na řádky přibližně dané délky. */
function wrap(text: string, maxChars: number): string[] {
  const lines: string[] = [];
  let line = '';
  for (const word of text.split(/\s+/)) {
    if (line && (line + ' ' + word).length > maxChars) {
      lines.push(line);
      line = word;
    } else {
      line = line ? `${line} ${word}` : word;
    }
  }
  if (line) lines.push(line);
  return lines;
}

/** Deterministické pseudonáhodné číslo 0–1 z indexu. */
const noise = (i: number) => {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

function renderSvg(title: string, siteName: string): string {
  const long = title.length > 48;
  const fontSize = long ? 60 : 76;
  const lines = wrap(title, long ? 30 : 24).slice(0, 4);
  const lineHeight = fontSize * 1.12;
  const textTop = 590 - lines.length * lineHeight;

  const stars = Array.from({ length: 150 }, (_, i) => {
    const x = (noise(i) * 1200).toFixed(1);
    const y = (noise(i + 500) * 630).toFixed(1);
    const r = (0.6 + noise(i + 900) * 1.4).toFixed(2);
    const o = (0.25 + noise(i + 1300) * 0.7).toFixed(2);
    return `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" opacity="${o}"/>`;
  }).join('');

  const trails = Array.from({ length: 16 }, (_, i) => {
    const x = 380 + noise(i + 40) * 800;
    const y = 30 + noise(i + 80) * 330;
    const len = 50 + noise(i + 120) * 130;
    const angle = (i % 2 ? -34 : 34) + (noise(i + 160) - 0.5) * 12;
    const dx = Math.cos((angle * Math.PI) / 180) * len;
    const dy = Math.sin((angle * Math.PI) / 180) * len;
    const o = (0.35 + noise(i + 200) * 0.5).toFixed(2);
    return `<line x1="${x.toFixed(1)}" y1="${y.toFixed(1)}" x2="${(x + dx).toFixed(1)}" y2="${(y + dy).toFixed(1)}" stroke="#fff" stroke-width="2.5" stroke-linecap="round" opacity="${o}"/>`;
  }).join('');

  const titleSpans = lines
    .map((l, i) => `<tspan x="72" y="${(textTop + i * lineHeight).toFixed(1)}">${escapeXml(l)}</tspan>`)
    .join('');

  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#02040a"/>
      <stop offset="0.65" stop-color="#070d1c"/>
      <stop offset="1" stop-color="#101c3c"/>
    </linearGradient>
    <linearGradient id="shade" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0.25" stop-color="#03050b" stop-opacity="0"/>
      <stop offset="1" stop-color="#03050b" stop-opacity="0.9"/>
    </linearGradient>
  </defs>
  <rect width="1200" height="630" fill="url(#sky)"/>
  ${stars}
  ${trails}
  <line x1="640" y1="300" x2="1130" y2="60" stroke="#ffc24b" stroke-width="5" stroke-linecap="round"/>
  <rect width="1200" height="630" fill="url(#shade)"/>
  <g transform="translate(72 64)">
    <circle cx="22" cy="22" r="20" fill="none" stroke="#eceff7" stroke-width="2.5"/>
    <line x1="4" y1="35" x2="40" y2="9" stroke="#ffc24b" stroke-width="3.5" stroke-linecap="round"/>
    <text x="60" y="33" font-family="Georgia, 'DejaVu Serif', 'Liberation Serif', serif" font-size="32" fill="#eceff7">${escapeXml(siteName)}</text>
  </g>
  <text font-family="Georgia, 'DejaVu Serif', 'Liberation Serif', serif" font-size="${fontSize}" fill="#ffffff">${titleSpans}</text>
</svg>`;
}

export const GET: APIRoute = async ({ props }) => {
  const { lang, title } = props as Props;
  const png = await sharp(Buffer.from(renderSvg(title, site.name[lang]))).png().toBuffer();
  return new Response(new Uint8Array(png), { headers: { 'Content-Type': 'image/png' } });
};
