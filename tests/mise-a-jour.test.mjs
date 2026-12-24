// La mise à jour du site (décision 159 a, 24/12) : le service worker sert son cache d'abord (tools/sw.modele.js) ; sans suivi,
// un joueur qui revient après une publication joue l'ancienne version tout un lieu, sans le savoir. La page suit la mise à
// jour (index.html, window.__maj) : sur une carte de titre, elle se recharge dès que la nouvelle version a pris la main ;
// si le joueur touche [Commencer] ou [Continuer] pendant qu'elle se charge, elle l'attend au plus DELAI_MAJ ; en jeu, rien
// ne bouge (le lieu suivant recharge déjà la page). La vraie page, un site A puis un site B : tools/sondes/mise-a-jour.mjs.
// Mutations qui doivent faire échouer ces essais : recharger à la première installation (avait ignoré) ; recharger en jeu ;
// commencer sans attendre ; attendre sans fin quand l'installation échoue.
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { suivreMiseAJour, DELAI_MAJ } from '../src/jeu/mise-a-jour.js';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]);
const cible = () => { const f = {}; return { f, addEventListener: (t, g) => { (f[t] ||= []).push(g); }, dire: t => { for (const g of f[t] || []) g({}); } }; };

/** Exécute les scripts en ligne d'index.html dans une fausse page ; `pilote` : un service worker a déjà la main. */
async function page({ pilote = true, hote = 'drake-calahan.github.io', panne = false } = {}) {
  const reg = cible(), sw = cible(), inscrits = [];
  let mises = 0;
  reg.installing = null; reg.update = async () => { mises++; return reg; };
  sw.controller = pilote ? {} : null;
  sw.register = async u => { inscrits.push(u); if (panne) throw new Error('hors ligne'); return reg; };
  const navigator = { serviceWorker: sw }, window = {};
  const c = vm.createContext({ window, navigator, location: { hostname: hote }, addEventListener() { } });
  for (const s of scripts) vm.runInContext(s, c);
  for (let k = 0; k < 6; k++) await null;
  const installe = () => { const w = cible(); w.state = 'installing'; reg.installing = w; reg.dire('updatefound'); return { fini: etat => { w.state = etat; w.dire('statechange'); } }; };
  return { maj: window.__maj, inscrits, mises: () => mises, installe, prendLaMain: () => { sw.controller = {}; sw.dire('controllerchange'); } };
}
const tick = async () => { for (let k = 0; k < 6; k++) await null; };

test('159 (a) : index.html inscrit sw.js hors du poste local, demande la mise à jour, et note ce qui se passe', async () => {
  const p = await page();
  assert.deepEqual(p.inscrits, ['sw.js']); assert.equal(p.mises(), 1);
  assert.deepEqual({ ...p.maj }, { avait: true, charge: false, change: false, dire: null });
  const i = p.installe(); assert.equal(p.maj.charge, true, 'une nouvelle version se charge');
  i.fini('installed'); assert.equal(p.maj.charge, true, 'installée, elle va prendre la main'); p.prendLaMain(); assert.equal(p.maj.change, true);
  const q = await page(); q.installe().fini('redundant'); assert.equal(q.maj.charge, false, 'une installation ratée n\'est plus attendue');
  assert.equal((await page({ pilote: false })).maj.avait, false, 'première visite');
  for (const hote of ['localhost', '127.0.0.1']) { const l = await page({ hote }); assert.deepEqual(l.inscrits, []); assert.equal(l.maj.avait, false); }
  assert.equal((await page({ panne: true })).maj.charge, false, 'hors ligne : la page joue son cache');
});

/** Le suivi, avec ses faits : ce que la page a rechargé, montré, et l'horloge de l'attente. */
function suivi(maj, { titre = true } = {}) {
  const faits = { titre, recharges: 0, montre: 0, delais: [] };
  const s = suivreMiseAJour(maj, {
    titre: () => faits.titre, recharger: () => { faits.recharges++; }, montrer: () => { faits.montre++; },
    minuterie: (f, ms) => { faits.delais.push({ f, ms }); return faits.delais.length; }, annuler: k => { faits.delais[k - 1].f = () => { }; },
  });
  return { ...s, faits };
}
const etat = x => ({ avait: true, charge: false, change: false, dire: null, ...x });

test('159 (a) : sur la carte de titre, la nouvelle version qui prend la main recharge la page, une fois ; à la première visite, jamais ; en jeu, jamais', () => {
  let m = etat(), s = suivi(m);
  assert.equal(s.faits.recharges, 0); m.charge = true; m.dire(); assert.equal(s.faits.recharges, 0, 'elle se charge : rien encore');
  m.change = true; m.dire(); m.dire(); assert.equal(s.faits.recharges, 1);
  m = etat({ charge: true, change: true }); s = suivi(m); assert.equal(s.faits.recharges, 1, 'elle a pris la main avant que le jeu soit prêt');
  m = etat({ avait: false }); s = suivi(m); m.charge = true; m.change = true; m.dire(); assert.equal(s.faits.recharges, 0, 'première visite : la page est déjà la bonne');
  m = etat(); s = suivi(m, { titre: false }); m.charge = true; m.change = true; m.dire(); assert.equal(s.faits.recharges, 0, 'en jeu : le lieu en cours continue');
});

test('159 (a) : [Commencer] pendant le chargement attend la nouvelle version, au plus DELAI_MAJ ; sans mise à jour, il commence tout de suite', async () => {
  // rien en cours : tout de suite, sans rien montrer
  let m = etat(), s = suivi(m), dit = null;
  s.avantDeJouer().then(v => { dit = v; }); await tick();
  assert.equal(dit, true); assert.deepEqual([s.faits.montre, s.faits.delais.length, s.faits.recharges], [0, 0, 0]);
  // en cours : la page le dit, et se recharge dès que la version a pris la main ; l'ancienne ne commence pas
  m = etat({ charge: true }); s = suivi(m); dit = null; s.avantDeJouer().then(v => { dit = v; }); await tick();
  assert.equal(dit, null, 'elle attend'); assert.equal(s.faits.montre, 1); assert.deepEqual(s.faits.delais.map(d => d.ms), [DELAI_MAJ]);
  s.faits.titre = false; m.change = true; m.dire(); await tick();
  assert.equal(s.faits.recharges, 1); assert.equal(dit, false, 'l\'ancienne version ne commence pas');
  // elle échoue : le jeu commence sur la version en cache
  m = etat({ charge: true }); s = suivi(m); dit = null; s.avantDeJouer().then(v => { dit = v; }); await tick();
  m.charge = false; m.dire(); await tick(); assert.equal(dit, true); assert.equal(s.faits.recharges, 0);
  // elle est trop lente : pareil au bout du délai ; prête après, elle ne coupe pas le jeu
  m = etat({ charge: true }); s = suivi(m); dit = null; s.avantDeJouer().then(v => { dit = v; }); await tick();
  s.faits.delais[0].f(); await tick(); assert.equal(dit, true); s.faits.titre = false; m.change = true; m.dire(); assert.equal(s.faits.recharges, 0);
  assert.ok(DELAI_MAJ >= 5000 && DELAI_MAJ <= 15000);
  // à la première visite, l'installation du cache n'est pas une mise à jour
  m = etat({ avait: false, charge: true }); s = suivi(m); dit = null; s.avantDeJouer().then(v => { dit = v; }); await tick(); assert.equal(dit, true);
  // sans service worker (poste local, vieux navigateur) : rien
  s = suivi(undefined); dit = null; s.avantDeJouer().then(v => { dit = v; }); await tick(); assert.equal(dit, true);
});

/** Exécute le modèle du service worker dans une fausse portée ; `anciens` : { nom du cache : le texte de son index }. */
async function activer({ famille = 'plasmode-apercu-', anciens }) {
  const s = cible(), garde = new Map(Object.entries(anciens)), faits = { claim: 0, ouvertes: [] };
  const source = readFileSync(new URL('../tools/sw.modele.js', import.meta.url), 'utf8').replace('__VERSION__', `${famille || 'plasmode-'}neuf`).replace('__FAMILLE__', famille).replace('__FICHIERS__', '["./"]');
  garde.set(`${famille || 'plasmode-'}neuf`, '<script>window.__maj</script>');
  const caches = {
    keys: async () => [...garde.keys()], delete: async k => garde.delete(k),
    open: async k => ({ match: async u => (u === './' && garde.get(k) !== null ? { text: async () => garde.get(k) } : undefined) }),
  };
  const fenetre = { url: 'https://site/v2/', navigate: async u => { faits.ouvertes.push([u, faits.claim]); } };
  const self = { addEventListener: s.addEventListener, skipWaiting() { }, clients: { claim: async () => { faits.claim++; }, matchAll: async () => [fenetre] } };
  vm.runInContext(source, vm.createContext({ self, caches, fetch() { } }));
  let fini; for (const g of s.f.activate) g({ waitUntil: p => { fini = p; } });
  await fini;
  return { ...faits, restent: [...garde.keys()] };
}

test('159 (a) : le nouveau service worker de l\'aperçu rouvre une page d\'avant le suivi, une fois la main prise ; une page qui suit, un autre site, jamais', async () => {
  const vieille = '<html>sans suivi</html>', suit = '<script>window.__maj = {}</script>';
  let r = await activer({ anciens: { 'plasmode-apercu-a': vieille, 'plasmode-1.5.1': vieille } });
  assert.deepEqual(r.ouvertes, [['https://site/v2/', 1]]); assert.deepEqual(r.restent, ['plasmode-1.5.1', 'plasmode-apercu-neuf'], 'le cache du jeu publié reste');
  r = await activer({ anciens: { 'plasmode-apercu-b': suit } }); assert.deepEqual(r.ouvertes, []); assert.equal(r.claim, 1);
  r = await activer({ anciens: {} }); assert.deepEqual(r.ouvertes, [], 'première visite');
  r = await activer({ anciens: { 'plasmode-1.5.1': vieille } }); assert.deepEqual(r.ouvertes, [], 'le jeu publié n\'est pas l\'aperçu');
  r = await activer({ famille: '', anciens: { 'plasmode-1.5.0': vieille } }); assert.deepEqual(r.ouvertes, [], 'édition publiée : la page de la 1.x se recharge elle-même');
  assert.deepEqual(r.restent, ['plasmode-neuf']);
});
