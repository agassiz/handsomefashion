import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import preact from '@astrojs/preact';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  site: process.env.SITE_URL || 'https://handsomefashion.ctakit.com',
  output: 'static',
  // Preact 只用于 /admin 后台；后台不进 sitemap
  integrations: [sitemap({ filter: (page) => !page.includes('/admin/') }), preact()],
  vite: {
    plugins: [tailwindcss()],
  },
});
