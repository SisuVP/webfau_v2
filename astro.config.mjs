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
  image: {
    domains: ['cdn.sanity.io'],
  },
  vite: {
    plugins: [tailwindcss()]
  },

  integrations: [sitemap()]
});
