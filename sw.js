/* Garde l'appli dans le téléphone pour qu'elle s'ouvre sans réseau.
   On répond toujours avec la copie locale.
   À CHAQUE MISE À JOUR : augmente le numéro ci-dessous. C'est lui qui dit au téléphone de tout
   retélécharger d'un coup ; la nouvelle version apparaît à l'ouverture suivante. */
const CACHE = 'carnet-v4';
const FICHIERS = ['./', 'style.css', 'archivo.woff2', 'exos.js', 'dessins.js', 'donnees.js', 'app.js', 'manifest.json', 'icone-180.png', 'icone-512.png'];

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
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  const cle = e.request.mode === 'navigate' ? './' : e.request;
  e.respondWith(caches.open(CACHE).then(c => c.match(cle, {ignoreSearch: true})).then(copie => copie || fetch(e.request)));
});
