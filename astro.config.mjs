// @ts-check
import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import tailwindcss from '@tailwindcss/vite';

import icon from 'astro-icon';

export default defineConfig({
  integrations: [mdx(), icon()],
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