/* Peixe na Porta · app (TESTE) — service worker
   - página: rede primeiro; sem internet, abre a última cópia guardada
   - recebe os avisos (push) e abre o app na tela certa quando a pessoa toca */
const V = 'pnp-app-teste-1';
const BASE = '/app-teste/';

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('pnp-app-teste-') && k !== V).map(k => caches.delete(k))))
    .then(() => self.clients.claim())
));

self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || r.mode !== 'navigate') return;
  e.respondWith(
    fetch(r).then(res => {
      if (res.ok) { const c = res.clone(); caches.open(V).then(x => x.put(BASE, c)); }
      return res;
    }).catch(() => caches.match(BASE).then(m => m || Response.error()))
  );
});

self.addEventListener('push', e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (_) { d = { body: e.data ? e.data.text() : '' }; }
  e.waitUntil(self.registration.showNotification(d.title || 'Peixe na Porta', {
    body: d.body || '',
    icon: BASE + 'icons/icon-192.png',
    badge: BASE + 'icons/badge-96.png',
    image: d.image,
    tag: d.tag,
    data: { url: d.url || BASE }
  }));
});

self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = new URL((e.notification.data && e.notification.data.url) || BASE, self.location.origin).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
    for (const c of list) {
      if (c.url.startsWith(self.registration.scope) && 'focus' in c) {
        return c.focus().then(w => (w && 'navigate' in w && w.url !== url) ? w.navigate(url).catch(() => w) : w);
      }
    }
    return self.clients.openWindow(url);
  }));
});
