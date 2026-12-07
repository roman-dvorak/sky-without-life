/**
 * llms.txt – stručný popis iniciativy a odkazy na klíčové stránky pro AI
 * vyhledávače. Generuje se z konfigurace a obsahu, takže nezastarává.
 */
import type { APIRoute } from 'astro';
import { site as config } from '../config/site';
import { facts, factsCheckedOn } from '../data/facts';
import { formatNumber } from '../i18n/format';
import { pathFor } from '../i18n/routes';
import { getNews, getPages } from '../lib/content';

export const GET: APIRoute = async ({ site }) => {
  const abs = (path: string) => new URL(path, site).href;
  const n = (v: number) => formatNumber(v, 'en');
  const pages = (await getPages()).filter((p) => p.lang === 'en');
  const news = await getNews('en');

  const text = `# ${config.name.en} (${config.name.cs})

> ${config.description.en}

The initiative does not run its own petition. It supports the DarkSky International open letter to SpaceX: ${config.darkSkyLetter.url}

## Key facts (checked ${factsCheckedOn})

- About ${n(facts.satellitesToday.value)} working satellites orbit Earth (Jonathan McDowell's catalogue, 26 November 2026), up from ${n(facts.satellitesStartOf2026.value)} on 1 January 2026.
- On 25 November 2026 the US FCC authorised SpaceX's Starmind constellation of up to ${n(facts.starmindMax.value)} satellites, about ${facts.starmindMultiplier.value} times the number in orbit at the start of 2026.
- All current proposals add up to about ${n(facts.proposedTotal.value)} new satellites (ESO).
- An ESO study recommends a cap of ${n(facts.esoCap.value)} satellites, all fainter than magnitude ${facts.esoCap.magnitude} (invisible to the naked eye).
- FCC milestones for Starmind: first satellite by November ${facts.fccMilestones.first}, 10% by ${facts.fccMilestones.tenPercent}, 50% by ${facts.fccMilestones.half}, all by ${facts.fccMilestones.all}.

## Pages (English)

- [Home](${abs(pathFor('home', 'en'))}): ${config.description.en}
${pages.map((p) => `- [${p.entry.data.title}](${abs(pathFor(p.key, 'en'))}): ${p.entry.data.description}`).join('\n')}

## News

${news.map((item) => `- [${item.entry.data.title}](${abs(item.path)}): ${item.entry.data.description}`).join('\n')}

## Other languages

- [Česky](${abs(pathFor('home', 'cs'))})
`;

  return new Response(text, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
