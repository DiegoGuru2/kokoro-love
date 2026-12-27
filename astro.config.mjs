// @ts-check
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import vercel from '@astrojs/vercel';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  output: 'server',
  adapter: vercel({
    webAnalytics: { enabled: false },
  }),
  integrations: [react()],
  security: {
    checkOrigin: false,
  },
  vite: {
    plugins: [/** @type {any} */ (tailwindcss())],
  },
});
