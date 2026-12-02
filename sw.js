/* Kiki Power: a service worker for slow and patchy connections (Silas, 2 December 2026: "in Ghana most
   places don't have good internet ... make it fast even with slow WiFi or internet").

   - Pictures, the font, and the versioned stylesheet and script are kept on the phone after the first
     visit, so a second visit fetches almost nothing. Pictures are checked again quietly in the background.
   - Pages always come from the network when it answers within 4 seconds, so what Kiki Power publish shows
     at once. Slower than that, or with no network, the last copy kept on the phone is shown instead (and
     the fresh one is saved for next time).
   - Never touched: the admin, anything sent (forms), the films (they stream), and other websites.
   Change VERSION to start every phone afresh. */
'use strict';
const VERSION = 'kiki-2026-12-02';
const ASSETS = VERSION + '-files';
const PAGES = VERSION + '-pages';
const ROOT = new URL('./', self.location).href;

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => !k.startsWith(VERSION)).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET' || req.headers.has('range')) return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin || !req.url.startsWith(ROOT)) return;
  let path;
  try { path = decodeURIComponent(url.pathname); } catch (e) { return; }   // %61dmin is still the admin
  if (/\/admin(\/|$)/i.test(path) || /\.(mp4|xml|txt)$/.test(path)) return;
  if (req.mode === 'navigate') { event.respondWith(page(event)); return; }
  if (/\.(css|js|woff2|webp|jpe?g|png|svg)$/.test(path) && !path.endsWith('/sw.js')) event.respondWith(file(event, url));
});

const usable = res => res && res.ok && res.type === 'basic' && !/no-store/.test(res.headers.get('Cache-Control') || '');

/* A file: from the phone when it is there. A versioned stylesheet or script, or the font, never changes
   under its name; a picture may, so it is checked again in the background. */
async function file(event, url) {
  const cache = await caches.open(ASSETS);
  const kept = await cache.match(event.request);
  const fixed = url.search.includes('v=') || url.pathname.endsWith('.woff2');
  const fresh = fetch(event.request).then(async res => {
    if (usable(res)) {
      if (url.search) {   // an older version of the same file is no longer needed
        for (const old of await cache.keys()) {
          const o = new URL(old.url);
          if (o.pathname === url.pathname && o.search !== url.search) await cache.delete(old);
        }
      }
      await cache.put(event.request, res.clone());
    }
    return res;
  });
  if (kept) {
    if (!fixed) event.waitUntil(fresh.catch(() => {}));
    return kept;
  }
  return fresh;
}

/* A page: the network if it answers within 4 seconds, else the copy kept on the phone. */
async function page(event) {
  const cache = await caches.open(PAGES);
  const fresh = fetch(event.request).then(res => {
    if (usable(res)) cache.put(event.request, res.clone());
    return res;
  });
  event.waitUntil(fresh.then(() => {}, () => {}));
  const kept = await cache.match(event.request, { ignoreSearch: true });
  if (!kept) {
    return fresh.catch(async () => (await cache.match(ROOT)) || new Response(
      '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'
      + '<title>Kiki Power</title><p style="font:16px/1.5 system-ui,sans-serif;margin:40px 20px">'
      + 'There is no internet connection at the moment. Please try again soon, or call Kiki Power on +233 26 531 5585.</p>',
      { headers: { 'Content-Type': 'text/html; charset=utf-8' } }));
  }
  const slow = new Promise(resolve => setTimeout(() => resolve(kept), 4000));
  return Promise.race([fresh, slow]).catch(() => kept);
}
