// Vite: the page's source is src/index.html; `npm run build` writes dist/index.html.
// The build is one page (scripts, styles, fonts and the first pictures inlined), so it opens straight from disk
// (tests, playtests), and beside it the pictures only later rooms need; GitHub Pages deploys dist/ from main.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { defineConfig, type Plugin } from 'vite';

function singlePage(): Plugin {
  return {
    name: 'single-page',
    enforce: 'post',
    generateBundle(_options, bundle) {
      const html = bundle['index.html'];
      if (!html || html.type !== 'asset') return;
      let page = String(html.source);
      for (const [name, item] of Object.entries(bundle)) {
        const ref = new RegExp('<(script|link)[^>]*(src|href)="\\./' + name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '"[^>]*>(</script>)?');
        if (item.type === 'chunk' && ref.test(page)) {
          page = page.replace(ref, () => '<script type="module">' + item.code.replace(/<\/script/gi, '<\\/script') + '</script>');
          delete bundle[name];
        } else if (item.type === 'asset' && name.endsWith('.css') && ref.test(page)) {
          page = page.replace(ref, () => '<style>' + String(item.source) + '</style>');
          delete bundle[name];
        }
      }
      html.source = page;

      const late = Object.values(bundle).filter(f => f !== html && !f.fileName.startsWith('atlas-river') /* fetched only with ?river: nobody else's offline copy holds it, until the river is the game */).map(f => './' + f.fileName);
      // The service worker is told which release it belongs to: the page's hash, and the files the page asks for once it runs.
      let sw = readFileSync(fileURLToPath(new URL('./src/sw.js', import.meta.url)), 'utf8');
      for (const [line, value] of [["const PAGE = '';", createHash('sha256').update(page).digest('hex')], ['const LATE = [];', late]] as const) {
        if (!sw.includes(line)) this.error(`src/sw.js has lost its line ${line}`);
        sw = sw.replace(line, line.slice(0, line.indexOf('=') + 2) + JSON.stringify(value) + ';');
      }
      this.emitFile({ type: 'asset', fileName: 'sw.js', source: sw });
    },
  };
}

export default defineConfig({
  root: 'src',
  publicDir: '../public', // manifest and icons, copied beside index.html
  base: './',
  plugins: [singlePage()],
  // A file the script names is found from the page's address, not from the script's: the script is inside the page, and inside a frame made from text (tools/phone_test.py) it has no address of its own.
  experimental: { renderBuiltUrl: (file, { hostType }) => hostType === 'js' ? { runtime: `new URL(${JSON.stringify(file)}, document.baseURI).href` } : { relative: true } },
  build: {
    outDir: '../dist',
    emptyOutDir: true,
    assetsInlineLimit: 1e8, // fonts and pictures go in as data: URLs, but for the sheets imported with ?no-inline (src/study/folk.ts), which stay files beside the page
    modulePreload: { polyfill: false },
    rollupOptions: { output: { entryFileNames: '[name]-[hash].js', assetFileNames: '[name]-[hash][extname]' } }, // no assets/ folder: the script ends up inside the page, so a file it names must lie beside the page
  },
});
