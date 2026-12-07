/**
 * robots.txt – generuje se při buildu, aby odkaz na sitemapu odpovídal doméně.
 * AI crawlery jsou povolené záměrně: chceme, aby web mohly citovat.
 */
import type { APIRoute } from 'astro';
import { withBase } from '../lib/url';

const aiCrawlers = ['GPTBot', 'OAI-SearchBot', 'ChatGPT-User', 'ClaudeBot', 'Claude-SearchBot', 'PerplexityBot', 'Google-Extended'];

export const GET: APIRoute = ({ site }) => {
  const lines = [
    'User-agent: *',
    'Allow: /',
    '',
    ...aiCrawlers.flatMap((bot) => [`User-agent: ${bot}`, 'Allow: /', '']),
    `Sitemap: ${new URL(withBase('/sitemap-index.xml'), site).href}`,
    '',
  ];
  return new Response(lines.join('\n'), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
