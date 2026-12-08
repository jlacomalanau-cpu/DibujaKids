// Funciona sin conexión (requiere HTTPS o localhost). Red primero para recibir cambios.
const CACHE = 'dibujakids-v2';
const FILES = ['./', 'index.html', 'styles.css', 'manifest.webmanifest', 'icon.png',
  ...['app', 'core', 'nav', 'canvas', 'draw', 'color', 'trace', 'pictures', 'imports'].map((f) => `js/${f}.js`)];

self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES))));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    fetch(e.request)
      .then((res) => {
        const copy = res.clone();
        if (res.ok) caches.open(CACHE).then((c) => c.put(e.request, copy));
        return res;
      })
      .catch(() => caches.match(e.request)),
  );
});
