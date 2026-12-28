// Service worker de PLASMODE : le jeu s'installe et se joue hors connexion.
// Ce fichier est un modèle : tools/construire.mjs y inscrit la version et la liste des fichiers, puis l'écrit dans dist/web/sw.js.
const VERSION = '__VERSION__';
// Famille de caches de cette édition. Vide : édition publiée, elle supprime tous les autres caches du site.
// Non vide (aperçu servi dans un sous-dossier) : elle ne supprime que les siens et laisse ceux du jeu publié.
const FAMILLE = '__FAMILLE__';
const FICHIERS = __FICHIERS__;
self.addEventListener('install', e => { e.waitUntil(caches.open(VERSION).then(c => c.addAll(FICHIERS)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil((async () => {
  const anciens = (await caches.keys()).filter(k => k !== VERSION && (!FAMILLE || k.startsWith(FAMILLE)));
  // une page qui suit window.__maj (src/jeu/mise-a-jour.js) se recharge d'elle-même, au bon moment. Une page de l'aperçu
  // d'avant (publiée jusqu'au 24/12) ne le sait pas : elle jouerait l'ancienne version ; on la rouvre ici, une fois
  let sourde = false;
  if (FAMILLE) for (const k of anciens) { const r = await (await caches.open(k)).match('./'); if (r && !(await r.text()).includes('__maj')) sourde = true; }
  await Promise.all(anciens.map(k => caches.delete(k)));
  await self.clients.claim();
  // (sans attendre : la page rouverte est servie par ce service worker, une fois activé)
  if (sourde) for (const c of await self.clients.matchAll({ type: 'window' })) c.navigate(c.url).catch(() => {});
})()); });
// le cache d'abord (tout le jeu y est) ; le réseau seulement pour ce qui manquerait
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(r => r || fetch(e.request)));
});
