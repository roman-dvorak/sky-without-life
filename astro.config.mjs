// @ts-check
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';
import { satteri } from '@astrojs/markdown-satteri';
import { markdownBaseLinks } from './src/lib/markdown-base-links.mjs';

// Veřejná adresa webu. Dokud není doména, nastavte ji přes proměnnou prostředí:
//   SITE_URL=https://vase-domena.cz npm run build
// Používá se pro canonical, hreflang, sitemap.xml, robots.txt a llms.txt.
const site = process.env.SITE_URL ?? 'https://example.org';

// Cesta, pod kterou web běží. Na vlastní doméně '/', na GitHub Pages
// '/sky-without-life' – workflow ji nastaví samo podle nastavení Pages.
const base = process.env.BASE_PATH || '/';
const baseDepth = base.split('/').filter(Boolean).length;

export default defineConfig({
  site,
  base,
  trailingSlash: 'always',
  build: { format: 'directory' },
  i18n: {
    locales: ['cs', 'en'],
    defaultLocale: 'cs',
    routing: { prefixDefaultLocale: true, redirectToDefaultLocale: false },
  },
  markdown: {
    processor: satteri({ hastPlugins: [markdownBaseLinks(base)] }),
  },
  integrations: [
    react(),
    mdx(),
    sitemap({
      // Kořen webu jen přesměrovává na /cs/, do sitemapy nepatří.
      filter: (page) => new URL(page).pathname.split('/').filter(Boolean).length > baseDepth,
      i18n: {
        defaultLocale: 'cs',
        locales: { cs: 'cs-CZ', en: 'en' },
      },
    }),
  ],
  vite: {
    plugins: [tailwindcss()],
  },
});
