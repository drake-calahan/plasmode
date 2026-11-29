// Service worker de PLASMODE : le jeu s'installe et se joue hors connexion.
// Ce fichier est un modèle : tools/construire.mjs y inscrit la version et la liste des fichiers, puis l'écrit dans dist/web/sw.js.
const VERSION = '__VERSION__';
const FICHIERS = __FICHIERS__;
self.addEventListener('install', e => { e.waitUntil(caches.open(VERSION).then(c => c.addAll(FICHIERS)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
// le cache d'abord (tout le jeu y est) ; le réseau seulement pour ce qui manquerait
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(r => r || fetch(e.request)));
});
