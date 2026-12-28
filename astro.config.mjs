// @ts-check
import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';

import icon from 'astro-icon';

export default defineConfig({
  site: 'https://www.serdaryavuz.com',
  integrations: [
    mdx(),
    icon(),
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
