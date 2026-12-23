/* Garde l'appli dans le téléphone pour qu'elle s'ouvre sans réseau.
   On répond toujours avec la copie locale, puis on va chercher la nouvelle version en arrière-plan :
   une mise à jour apparaît donc à l'ouverture suivante. */
const CACHE = 'carnet-v2';
const FICHIERS = ['./', 'exos.js', 'polices.css', 'manifest.json', 'icone-180.png', 'icone-512.png',
  'tuto/1.jpg', 'tuto/2.jpg', 'tuto/3.jpg', 'tuto/4.jpg', 'tuto/5.jpg', 'tuto/6.jpg'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE)
    .then(c => c.addAll(FICHIERS.map(f => new Request(f, {cache: 'reload'}))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(noms => Promise.all(noms.filter(n => n.startsWith('carnet-') && n !== CACHE).map(n => caches.delete(n))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  const cle = e.request.mode === 'navigate' ? './' : e.request;
  const reseau = fetch(cle, {cache: 'no-cache'}).then(async r => {
    if (r.ok) await (await caches.open(CACHE)).put(cle, r.clone());
    return r;
  });
  e.waitUntil(reseau.catch(() => {}));
  e.respondWith(caches.match(cle, {ignoreSearch: true}).then(copie => copie || reseau));
});
