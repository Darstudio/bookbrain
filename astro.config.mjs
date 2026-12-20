// @ts-check
import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import svelte from '@astrojs/svelte';

export default defineConfig({
  site: 'https://darstudio.github.io',
  base: '/bookbrain',
  integrations: [mdx(), svelte()],
});
