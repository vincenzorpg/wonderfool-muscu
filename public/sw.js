const CACHE_NAME = "wonderfools-muscu-v5";
const APP_SHELL = [
  "/",
  "/index.html",
  "/manifest.json",
  "/css/styles.css",
  "/icons/icon-192.svg",
  "/icons/icon-512.svg",
  "/js/app.js",
  "/js/firebase-config.js",
  "/js/data/sheet-seed.js",
  "/js/data/programs-seed.js",
  "/js/services/metrics.js",
  "/js/services/store.js",
  "/js/services/charts.js",
  "/js/ui/components.js",
  "/js/ui/view-workout.js",
  "/js/ui/view-programs.js",
  "/js/ui/view-tabata.js",
  "/js/ui/view-stats.js",
  "/js/ui/view-exercises.js"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL)).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  // Ne jamais intercepter les API Google/Firestore/Auth
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    caches.match(request).then((cached) => {
      const fetchPromise = fetch(request)
        .then((response) => {
          if (response && response.status === 200) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(() => cached);

      return cached || fetchPromise;
    })
  );
});
