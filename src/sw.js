// Offline play: keep a copy of the page, the pictures that come after it, its manifest and icons.
// Network first, so an online player always gets the newest build; the copy answers when offline.
// Paths are relative to this file, so it works at a site root and under /recursive-game/ on GitHub Pages.
//
// A page and its pictures are kept together or not at all. The build (vite.config.ts) writes the page's hash and the names
// of its late files into the two lines below, so every release has a worker and a cache of its own. A worker is installed only
// once it holds the very page it was built with and everything beside it; until then the one before it, with its own cache,
// goes on answering. Nothing is added to a cache later: a newer page would then lie beside older pictures.
const PAGE = '';
const LATE = [];
const CACHE = 'recursive-' + PAGE.slice(0, 12);
const REST = [...LATE, './manifest.webmanifest', './icon-192.png', './icon-512.png', './apple-touch-icon.png'];
const now = file => new Request(file, { cache: 'no-cache' }); // ask the server whether the browser's copy is still right, so that a page just loaded is not downloaded twice

async function keep() {
  const page = await fetch(now('./index.html')), hash = await crypto.subtle.digest('SHA-256', await page.clone().arrayBuffer());
  if ([...new Uint8Array(hash)].map(b => b.toString(16).padStart(2, '0')).join('') !== PAGE) throw new Error('the server has the page of another release'); // the next visit tries again
  const cache = await caches.open(CACHE);
  await cache.addAll(REST.map(now)); // all of them, or none
  await cache.put('./index.html', page);
  await self.skipWaiting();
}

async function tidy() { // other games on the same site have caches too: only this game's old ones go
  for (const k of await caches.keys()) if (k.startsWith('recursive-') && k !== CACHE) await caches.delete(k);
  await self.clients.claim();
}

self.addEventListener('install', e => e.waitUntil(keep()));
self.addEventListener('activate', e => e.waitUntil(tidy()));
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return;
  const kept = () => caches.match(req.mode === 'navigate' ? './index.html' : req, { cacheName: CACHE, ignoreSearch: true });
  const late = LATE.some(f => url.href === new URL(f, location.href).href); // named from its contents, so the copy is always right
  e.respondWith(late ? kept().then(hit => hit || fetch(req)) : fetch(req).catch(async () => await kept() || Response.error()));
});
