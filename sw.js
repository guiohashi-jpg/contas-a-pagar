// Guarda o app no iPhone para abrir sem internet.
const CACHE = 'contas-v7';
const ARQ = 'contas-arquivos'; // arquivos criados pelo app (lembretes do Calendário)
const FILES = ['./', 'index.html', 'styles.css', 'app.js', 'boleto.js', 'barras.js', 'ocr.js', 'vendor/zxing.min.js', 'vendor/jspdf.min.js', 'manifest.webmanifest',
  'icons/apple-touch-icon.png', 'icons/icon-192.png', 'icons/icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE && k !== ARQ).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// Mostra a versão guardada na hora e busca a nova em segundo plano.
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  if (new URL(req.url).pathname.endsWith('/lembretes.ics')) {
    // arquivo criado pelo app; se não existir, volta para o app em vez de mostrar erro
    e.respondWith(caches.open(ARQ).then(c => c.match('lembretes.ics')).then(hit => hit || Response.redirect('./', 302)));
    return;
  }
  e.respondWith(caches.open(CACHE).then(async cache => {
    const hit = await cache.match(req, { ignoreSearch: true });
    const net = fetch(req).then(res => {
      if (res.ok) cache.put(req, res.clone());
      return res;
    }).catch(() => hit);
    return hit || net;
  }));
});
