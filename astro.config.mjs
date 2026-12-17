// @ts-check
import { defineConfig } from 'astro/config';

import tailwindcss from '@tailwindcss/vite';
import sitemap from '@astrojs/sitemap';

// https://astro.build/config
export default defineConfig({
  site: 'https://cursadelfau.org',
  output: 'static',
  // Totes les rutes públiques porten barra final, igual que el canonical i el sitemap.
  trailingSlash: 'always',
  // Prefetch dels enllaços que ho demanen (navegació entre edicions de resultats
  // i des de l'índex): el canvi d'any és instantani sense fer servir SPA.
  prefetch: {
    defaultStrategy: 'hover',
  },
  image: {
    domains: ['cdn.sanity.io'],
  },
  vite: {
    plugins: [tailwindcss()],
    build: {
      // Els scripts de component han de sortir a fitxers externs (/_astro/*.js):
      // així la CSP pot ser estricta sense hashes per pàgina ni inline.
      assetsInlineLimit: 0,
    },
  },

  integrations: [sitemap()]
});
