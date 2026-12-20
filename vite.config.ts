// Vite: the page's source is src/index.html; `npm run build` writes dist/index.html.
// The build is one self-contained page (scripts, styles and fonts inlined), so it opens straight from disk
// (tests, playtests) and can be copied to the repo root while GitHub Pages still serves the committed file.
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
    },
  };
}

export default defineConfig({
  root: 'src',
  publicDir: '../public', // manifest, icons and the service worker, copied beside index.html
  base: './',
  plugins: [singlePage()],
  build: {
    outDir: '../dist',
    emptyOutDir: true,
    assetsInlineLimit: () => true, // fonts go into the stylesheet as data: URLs
    modulePreload: { polyfill: false },
  },
});
