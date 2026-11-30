const release="4d8bd86275aedf1d";
const precache=["index.html","manifest.webmanifest","styles.css","turns.css","curl.css","pwa.js","story.js","actor-data.js","ambience.js","games.js","curl-sheet.js","book-motion.js","app.js","assets/actor-bear-act.webp","assets/actor-bear-gait.webp","assets/actor-bear-idle.webp","assets/actor-bun-act.webp","assets/actor-bun-gait.webp","assets/actor-bun-idle.webp","assets/actor-fox-act.webp","assets/actor-fox-gait.webp","assets/actor-fox-idle.webp","assets/actor-grandma-act.webp","assets/actor-grandma-gait.webp","assets/actor-grandma-idle.webp","assets/actor-grandpa-act.webp","assets/actor-grandpa-gait.webp","assets/actor-grandpa-idle.webp","assets/actor-hare-act.webp","assets/actor-hare-gait.webp","assets/actor-hare-idle.webp","assets/actor-wolf-act.webp","assets/actor-wolf-gait.webp","assets/actor-wolf-idle.webp","assets/bear.webp","assets/bg-ferns.webp","assets/bg-foxglade.webp","assets/bg-grove.webp","assets/bg-kitchen.webp","assets/bg-pines.webp","assets/bg-porch.webp","assets/bun.webp","assets/cover.webp","assets/ending-art.webp","assets/fonts/literata-cyrillic.woff2","assets/fonts/literata-latin.woff2","assets/fox.webp","assets/hare.webp","assets/icon-180.png","assets/icon-192.png","assets/icon-512.png","assets/intro.webp","assets/plate-bear.webp","assets/plate-fox.webp","assets/plate-hare.webp","assets/plate-kitchen.webp","assets/plate-porch.webp","assets/plate-wolf.webp","assets/window.webp","assets/wolf.webp"];
'use strict';

const scope = self.registration.scope;
const prefix = 'kolobok-' + scope + '-';
const cacheName = prefix + release;
const home = new URL('index.html', scope).href;
const cachedUrls = new Set(precache.map(path => new URL(path, scope).href));

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName);
    await cache.addAll(precache.map(path => new Request(new URL(path, scope), {cache: 'reload'})));
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith(prefix) && key !== cacheName).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  const entry = request.mode === 'navigate' &&
    (url.origin + url.pathname === scope || url.origin + url.pathname === home);
  const key = entry ? home : request.url;
  if (!cachedUrls.has(key)) return;
  event.respondWith((async () => {
    const cache = await caches.open(cacheName);
    return (await cache.match(key)) || fetch(request);
  })());
});
