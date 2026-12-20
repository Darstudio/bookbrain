// @ts-check
import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import svelte from '@astrojs/svelte';
import { satteri } from '@astrojs/markdown-satteri';
import { wikilinks } from './src/lib/plugin-wikilinks.ts';

const base = '/bookbrain';

export default defineConfig({
  site: 'https://darstudio.github.io',
  base,
  markdown: {
    // Wikilinks con un plugin MDAST propio (no la opción nativa de Sätteri):
    // así resuelven el base path, las colecciones y los alias. MDX hereda este processor.
    processor: satteri({ mdastPlugins: [wikilinks({ base })] }),
  },
  integrations: [mdx(), svelte()],
});
