/* Biblioteca · service worker: guarda la app para abrirla sin señal. Los datos van siempre a la planilla.
   Al publicar cambios, sube la versión. Solo borra copias propias: Hogar, Gastos y Patrimonio comparten este dominio. */
const PRE = 'biblioteca-', CACHE = PRE + '3.3.0';
const SHELL = ['./', 'index.html', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png'];
const FUENTES = ['fonts/literata-latin-wght-normal.woff2', 'fonts/atkinson-hyperlegible-latin-400-normal.woff2', 'fonts/atkinson-hyperlegible-latin-700-normal.woff2', 'fonts/onest-latin-wght-normal.woff2'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: 'reload' }))).then(() => Promise.all(FUENTES.map(f => c.add(f).catch(() => {}))))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith(PRE) && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
/* Red primero y sin la copia de 10 minutos que GitHub Pages pide guardar: así una versión nueva se ve al abrir.
   Si la red tarda más de 4 segundos, abre con lo guardado. */
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.endsWith('/sw.js')) return;
  e.respondWith(caches.open(CACHE).then(c => {
    const guardada = () => c.match(e.request, { ignoreSearch: true }).then(r => r || (e.request.mode === 'navigate' ? c.match('index.html') : undefined));
    const red = fetch(u.origin + u.pathname + u.search, { cache: 'no-cache', credentials: 'same-origin' }).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; });
    const espera = new Promise(s => setTimeout(s, 4000)).then(guardada).then(r => r || red);
    return Promise.race([red, espera]).catch(() => guardada().then(r => r || Response.error()));
  }));
});
/* Aviso de sesión abierta: al tocarlo se abre la app para terminarla. */
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(cs => {
    const c = cs.find(x => x.url.startsWith(self.registration.scope));
    if (c) return c.focus().then(w => (w || c).postMessage({ t: 'terminar' }));
    return self.clients.openWindow('./#terminar');
  }));
});
