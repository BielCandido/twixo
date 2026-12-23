// Deixa o app abrir sem internet. Busca sempre a versão nova primeiro.
const CACHE = 'twixo-4';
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
// Avisos de fatura, enviados por supabase/functions/avisar.
self.addEventListener('push', e => {
  let m = {}; try { m = e.data.json(); } catch {}
  e.waitUntil(self.registration.showNotification(m.titulo || 'Twixo', { body: m.texto || 'Abra o app para ver suas faturas.', tag: m.tag, icon: 'icones/icone-192.png', lang: 'pt-BR', data: { tela: /^#[\w-]+$/.test(m.tela) ? m.tela : '' } }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const destino = new URL('./' + (e.notification.data?.tela || ''), self.registration.scope).href;
  e.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then(async abertas => {
    const aberta = abertas.find(c => c.url.startsWith(self.registration.scope));
    if (!aberta) return clients.openWindow(destino);
    await aberta.focus(); aberta.postMessage({ tela: e.notification.data?.tela });
  }));
});
