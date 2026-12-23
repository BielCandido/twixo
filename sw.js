// Deixa o app abrir sem internet. Busca sempre a versão nova primeiro.
const CACHE = 'twixo-3';
const ARQUIVOS = ['./', 'style.css', 'config.js', 'vendor/supabase.js', 'fatura.js', 'importar.js', 'store.js', 'app.js', 'manifest.webmanifest', 'icones/icone-192.png'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(c => c.addAll(ARQUIVOS))); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => clients.claim())));
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => {
    if (r.ok) { const copia = r.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(url.pathname, copia))); }
    return r;
  }).catch(async () => (await caches.match(url.pathname)) || (e.request.mode === 'navigate' ? caches.match('./') : Response.error())));
});
