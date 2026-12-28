// @ts-check
import { rename, rmdir } from 'node:fs/promises';
import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';

import icon from 'astro-icon';

// Cloudflare Pages dil klasörlerinde yalnız `404.html` adını tanır; Astro ise `404/index.html` üretir
const localized404 = {
  name: 'localized-404',
  hooks: {
    /** @param {{ dir: URL }} secenekler */
    'astro:build:done': async ({ dir }) => {
      for (const lang of ['en', 'bs']) {
        await rename(new URL(`${lang}/404/index.html`, dir), new URL(`${lang}/404.html`, dir));
        await rmdir(new URL(`${lang}/404/`, dir));
      }
    },
  },
};

export default defineConfig({
  site: 'https://www.serdaryavuz.com',
  integrations: [
    mdx(),
    icon(),
    localized404,
    sitemap({
      i18n: {
        defaultLocale: 'tr',
        locales: { tr: 'tr', en: 'en', bs: 'bs' },
      },
    }),
  ],
  // Geliştirme sunucusu: tüm adreslerde dinle ve dev.serdar.cc alan adına izin ver
  server: {
    host: true,
    allowedHosts: ['dev.serdar.cc'],
  },
  i18n: {
    defaultLocale: 'tr',
    locales: ['tr', 'en', 'bs'],
    routing: {
      prefixDefaultLocale: false,
    },
  },
  vite: {
    plugins: [tailwindcss()]
  }
});
