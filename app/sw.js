/* Offline helper. It stores the app's own files below, never tasks.
   After changing any of them, run: node scripts/stamp.js */
"use strict";
const VERSION = "9733f9763ac9";
const FILES = [
  "index.html", "privacy.html", "de/privacy/index.html", "neon-blocks.css", "app.css", "calm.css",
  "look.js", "config.js", "logic.js", "watch.js", "face.js", "chime.js", "app.js", "ticker.js", "pwa.js",
  "fonts/SpaceGrotesk-Regular.ttf", "fonts/SpaceGrotesk-Medium.ttf", "fonts/SpaceGrotesk-Bold.ttf",
  "icons/favicon.svg", "icons/icon-192.png", "icons/icon-512.png", "icons/maskable-512.png", "icons/apple-touch-icon.png",
  "manifest.webmanifest"
];
/* Other apps may share this address, so only touch caches with this name. */
const PREFIX = "fokues-";
const CACHE = PREFIX + VERSION;
const url = (f) => new URL(f, self.registration.scope).href;

/* All files of a version arrive together, or the old version stays. */
self.addEventListener("install", (e) => {
  e.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    try {
      await Promise.all(FILES.map(async (f) => {
        const r = await fetch(url(f) + "?v=" + VERSION, { cache: "reload" });
        if (!r.ok || r.redirected) { throw new Error("Could not load " + f); }
        await cache.put(url(f), r);
      }));
    } catch (err) { await caches.delete(CACHE); throw err; }
  })());
});

/* A new version waits until the user agrees or closes the app, so it never changes in the middle of a task. */
self.addEventListener("message", (e) => { if (e.data === "switch") { self.skipWaiting(); } });

self.addEventListener("activate", (e) => {
  e.waitUntil((async () => {
    for (const name of await caches.keys()) { if (name.startsWith(PREFIX) && name !== CACHE) { await caches.delete(name); } }
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || !u.href.startsWith(self.registration.scope)) { return; }
  u.search = ""; u.hash = "";
  const wanted = u.href.endsWith("/") ? u.href + "index.html" : u.href;
  e.respondWith(caches.open(CACHE).then((c) => c.match(wanted)).then((hit) => hit || fetch(e.request)));
});
