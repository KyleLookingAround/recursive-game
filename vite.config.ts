// Vite: the page's source is src/index.html; `npm run build` writes dist/.
import { defineConfig } from 'vite';

export default defineConfig({
  root: 'src',
  base: './',
  build: { outDir: '../dist', emptyOutDir: true },
});
