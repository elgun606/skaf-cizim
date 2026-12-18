// Şkaf Cızım — internetsiz işləmək üçün keş.
// Proqramın öz faylları (index.html, js) əvvəlcə internetdən götürülür (network-first) — yeniləmə dərhal gəlir;
// internet yoxdursa keşdən açılır. Dəyişməyən böyük fayllar (three.js, ikonlar, şriftlər) keşdən (cache-first).
const VERSION = 'skaf-v9';
const SPRITES = ["img/emba/sprite-d629d336.jpg", "img/kast/sprite-cb1d3b0a.jpg", "img/egger/sprite-669e7fba.jpg"];   // laminat kataloqlarının kafelləri — tools/decor-sprite.py yazır
const FILES = ['./', 'index.html', 'js/build.js', 'js/decors.js', 'js/sprites.js', 'js/live.js', 'js/engine.js', 'js/app.js', 'vendor/three.min.js', 'vendor/OrbitControls.js', 'vendor/qrcode.js', 'vendor/pathtracer.js',
  'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/maskable-512.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => Promise.all(FILES.concat(SPRITES).map(f => fetch(f, { cache: 'reload' }).then(r => r.ok && c.put(f, r)).catch(() => {})))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
const STATIC = /\/(vendor|icons|img)\/|fonts\.(googleapis|gstatic)\.com/;
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url), same = url.origin === location.origin;
  if (!same && !STATIC.test(e.request.url)) return;   // Firebase və s. — brauzerin özünə
  const put = res => { if (res.ok) { const copy = res.clone(); caches.open(VERSION).then(c => c.put(e.request, copy)); } return res; };
  if (STATIC.test(e.request.url)) { e.respondWith(caches.match(e.request).then(hit => hit || fetch(e.request).then(put))); return; }
  // network-first: proqramın faylları
  e.respondWith(fetch(e.request, { cache: 'no-store' }).then(put).catch(() => caches.match(e.request, { ignoreSearch: true }).then(hit => hit || caches.match('index.html'))));
});
