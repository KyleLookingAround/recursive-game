// Vite for the card harness (tools/playtest/cards.py): builds index.html and cards.ts into tests/out/cards/.
import { defineConfig } from 'vite';
export default defineConfig({ root: 'tools/playtest/cards', base: './', publicDir: false, logLevel: 'warn',
  build: { outDir: '../../../tests/out/cards', emptyOutDir: true, assetsInlineLimit: () => true, modulePreload: { polyfill: false } } });
