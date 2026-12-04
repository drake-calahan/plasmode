// Service worker de PLASMODE : le jeu s'installe et se joue hors connexion.
// Ce fichier est un modèle : tools/construire.mjs y inscrit la version et la liste des fichiers, puis l'écrit dans dist/web/sw.js.
const VERSION = '__VERSION__';
// Famille de caches de cette édition. Vide : édition publiée, elle supprime tous les autres caches du site.
// Non vide (aperçu servi dans un sous-dossier) : elle ne supprime que les siens et laisse ceux du jeu publié.
const FAMILLE = '__FAMILLE__';
const FICHIERS = __FICHIERS__;
self.addEventListener('install', e => { e.waitUntil(caches.open(VERSION).then(c => c.addAll(FICHIERS)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION && (!FAMILLE || k.startsWith(FAMILLE))).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
// le cache d'abord (tout le jeu y est) ; le réseau seulement pour ce qui manquerait
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(r => r || fetch(e.request)));
});
