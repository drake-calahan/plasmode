// Décision 215 (d) du cahier du J3 (§ 0.97), lot T2b-9 : une coupe annoncée se pare. L'annonce d'une rivale porte une de ses cellules, celle que montrent les ciseaux. Si cette cellule
// meurt, ou perd le chemin de son cœur, avant l'échéance, la coupe tombe, et coûte à la rivale ce que coûte une coupe qui part : son jeton est pris 180 tics ; pendant ce temps, le même
// passage de ton corps ne se réannonce pas, un autre bras si. Une autre cellule d'elle, tranchée à côté, n'y change rien.
// Forme d'avant : la coupe tombait si, à l'échéance, plus rien d'elle n'était à portée du trait (une autre cellule, une cellule née depuis ou son territoire prenait la suite), et elle
// réannonçait au même tic. Dans un lieu à la donnée `conduite: 1` (Premier contact) ; ailleurs, rien ne change.
// Mutations qui doivent faire échouer un essai : tools/sondes/mutations-t2b9.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { creerMonde, instantane, restaurer, empreinteMonde } from '../src/logique/monde.js';
import { installerRegles } from '../src/logique/regles.js';
import { creerCorps, naitre, mourir } from '../src/logique/corps.js';
import { placerCoeur, composerCorps } from '../src/logique/coeur.js';
import { poserGisement } from '../src/logique/sol.js';
import { installerLieu } from '../src/logique/lieux/regle.js';
import { couperEtranger } from '../src/logique/coupe.js';
import { candidatsRivale, listeCandidats, deciderRivales, suivreAnnonces } from '../src/logique/rivales/rivale.js';
import { creerEcrivain, ecrireTrame } from '../src/logique/trame.js';
import { creerLecteur } from '../src/interface/lecteur-trame.js';
import * as F from '../src/logique/trame-format.js';

const G = F.GENRES_INTENTION, W = 90, H = 50, ix = (x, y) => y * W + x, LIBRE = 0, IMMOBILISE = 2, CAUSE_COUPE = 2;
/** Écrits ici, l'essai ne les lit pas dans le code : l'annonce dure 60 tics, une coupe partie prend son jeton 180 tics. */
const ANNONCE = 60, PRIS = 180, T0 = 12;
const OBJECTIF = { type: 'rivale', souche: 2, siege: 'sansBreche', breche: { x0: 80, y0: 1, x1: 80, y1: 2 } };
/**
 * Ton corps (23 à 27, 4 à 8), ton cœur en (25, 6), et deux bras d'une cellule de large vers deux flocons qu'Azur voit : l'un descend en x = 25, l'autre en x = 45, une part de toi au bout de
 * chacun. Azur (4 à 8, 23 à 27), son cœur en (6, 25), tend un bras en y = 25 jusqu'à x = 22 : sa pointe est à deux cases du trait (27, 24) (23, 24). `cote` : un doigt de plus, qui finit
 * en (20, 22), trop loin du trait. `deux` : un second bras d'elle, par en bas, jusqu'à ton bras de x = 45. `reste` : il manque (19, 25), sa pointe est coupée de son cœur.
 */
function scene({ conduite = 1, cote = false, deux = false, reste = false } = {}) {
  const monde = creerMonde({ largeur: W, hauteur: H, graine: 1, notions: ['coupe'] });
  installerRegles(monde, { structures: false }); monde.etat.acte = 1;
  const joueur = creerCorps(monde, { nom: 'joueur', joueur: true }), azur = creerCorps(monde, { nom: 'azur' });
  azur.etatJ2.souche = 2; azur.etatJ2.rivale = true;
  const bloc = (org, x0, y0, x1, y1) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (monde.proprio[ix(x, y)] === 0) naitre(monde, org, ix(x, y), 1); };
  poserGisement(monde, { k: 0, x: 25, y: 40, rayon: 1, quantite: 200, richesse: 1.5 }); poserGisement(monde, { k: 0, x: 45, y: 40, rayon: 1, quantite: 200, richesse: 1.5 });
  bloc(joueur, 23, 4, 27, 8); bloc(joueur, 25, 9, 25, 41); bloc(joueur, 28, 6, 45, 6); bloc(joueur, 45, 7, 45, 41); bloc(joueur, 21, 34, 29, 42); bloc(joueur, 41, 34, 49, 42);
  bloc(azur, 4, 23, 8, 27); bloc(azur, 9, 25, 22, 25); if (cote) bloc(azur, 20, 22, 20, 24);
  if (deux) { bloc(azur, 6, 28, 6, 45); bloc(azur, 7, 45, 36, 45); bloc(azur, 36, 25, 36, 44); bloc(azur, 37, 25, 42, 25); }
  placerCoeur(monde, joueur, ix(25, 6)); placerCoeur(monde, azur, ix(6, 25));
  if (reste) mourir(monde, azur, ix(19, 25));
  azur.revele.fill(1); joueur.revele.fill(1); monde.etat.gisementsReveles[1] = monde.etat.gisementsReveles[2] = 3;
  installerLieu(monde, { nom: 'contact', fin: 7200, objectif: OBJECTIF }); if (conduite !== null) monde.etatJ2.lieu.conduite = conduite;
  monde.tic = 9; composerCorps(monde); monde.tic = T0;
  return { monde, joueur, azur, dits: [] };
}
/** Un tic de la règle seule, dans l'ordre du jeu : les corps (≡ 9), le suivi des annonces, la décision (≡ 2). Rien d'autre ne vit ni ne meurt. */
function pas(s) {
  const m = s.monde; m.evenements.length = 0;
  if (m.tic % 10 === 9) composerCorps(m);
  suivreAnnonces(m); if (m.tic % 10 === 2) deciderRivales(m, null);
  s.dits.push(...m.evenements.map(e => ({ ...e, tic: m.tic }))); m.tic++;
}
const jusque = (s, tic) => { while (s.monde.tic < tic) pas(s); return s; };
const annonce = s => s.azur.etatJ2.telegraphes.find(l => l.genre === G.coupeEtrangere);
const dits = (s, type) => s.dits.filter(e => e.type === type && (e.org === s.azur.id || e.attaquant === s.azur.id));
const PORTEUSE = ix(22, 25);
/** La scène, l'annonce faite au tic T0. */
function annoncee(o) { const s = scene(o); pas(s); assert.deepEqual({ ...annonce(s) }, { genre: G.coupeEtrangere, x: 27, y: 24, cible: 1, tEffet: T0 + ANNONCE, x1: 23, y1: 24, acte: 0 }, 'elle annonce sa coupe'); return s; }
const pris = s => s.azur.etat.jetons.filter(j => j.etat !== LIBRE).map(j => [j.etat, j.fin]);

test('215 (d) : l\'annonce porte la cellule d\'Azur à portée d\'un bout du trait, reliée à son cœur ; sans rien, la coupe part, et prend son jeton 180 tics', () => {
  const s = annoncee({ cote: true });
  assert.deepEqual({ ...s.azur.etatJ2.coupe }, { porteuse: PORTEUSE, reliee: 1, paree: -1, fin: -1 });
  jusque(s, T0 + ANNONCE + 1);
  assert.deepEqual(dits(s, 'coupe').map(e => [e.tic, e.x0, e.y0]), [[T0 + ANNONCE, 27, 24]]); assert.deepEqual(dits(s, 'annonceTombee'), []);
  assert.deepEqual(pris(s), [[IMMOBILISE, T0 + ANNONCE + PRIS]]); assert.deepEqual({ ...s.azur.etatJ2.coupe }, { porteuse: -1, reliee: 0, paree: -1, fin: -1 });
});

test('215 (d) : la cellule qui la porte meurt, la coupe tombe au tic même, et coûte à Azur ce que coûte une coupe qui part', () => {
  const s = jusque(annoncee(), 40); mourir(s.monde, s.azur, PORTEUSE); pas(s);
  assert.equal(annonce(s), undefined, 'l\'annonce est tombée');
  assert.deepEqual(dits(s, 'annonceTombee').map(e => [e.tic, e.x, e.y, e.genre]), [[40, 22, 25, G.coupeEtrangere]]);
  assert.deepEqual(pris(s), [[IMMOBILISE, 40 + PRIS]]); const j = s.azur.etat.jetons.findIndex(q => q.etat !== LIBRE);
  assert.deepEqual([s.azur.etatJ2.jetons[j].cause, s.azur.etatJ2.jetons[j].fin], [CAUSE_COUPE, 40 + PRIS]); assert.equal(s.azur.etatJ2.derniereCoupe, 0, 'une coupe par pouls, celle-là compte');
  assert.deepEqual({ ...s.azur.etatJ2.coupe }, { porteuse: -1, reliee: 0, paree: ix(25, 24), fin: 40 + PRIS });
  jusque(s, T0 + ANNONCE + 1); assert.deepEqual(dits(s, 'coupe'), []); assert.equal(dits(s, 'annonceTombee').length, 1, 'une fois');
});

test('215 (d) : une autre cellule d\'elle à portée du trait, ou née depuis, ne prend pas la suite', () => {
  const s = jusque(annoncee(), 40); naitre(s.monde, s.azur, ix(22, 24), 1); naitre(s.monde, s.azur, ix(21, 24), 1); composerCorps(s.monde);
  mourir(s.monde, s.azur, PORTEUSE); jusque(s, T0 + ANNONCE + 1);
  assert.deepEqual(dits(s, 'coupe'), []); assert.deepEqual(dits(s, 'annonceTombee').map(e => e.tic), [40]);
});

test('215 (d) : la cellule qui la porte perd le chemin de son cœur, plus haut dans le bras : la coupe tombe au calcul des corps', () => {
  const s = jusque(annoncee(), 40); mourir(s.monde, s.azur, ix(14, 25)); jusque(s, 49);
  assert.ok(annonce(s) !== undefined, 'pas avant'); pas(s);
  assert.deepEqual(dits(s, 'annonceTombee').map(e => [e.tic, e.x, e.y]), [[49, 22, 25]]); assert.deepEqual(pris(s), [[IMMOBILISE, 49 + PRIS]]);
});

test('215 (d), le témoin : une autre cellule d\'elle tranchée à côté ne change rien, la coupe part', () => {
  const s = jusque(annoncee({ cote: true }), 40); for (let y = 22; y <= 24; y++) mourir(s.monde, s.azur, ix(20, y));
  jusque(s, T0 + ANNONCE + 1); assert.equal(dits(s, 'coupe').length, 1); assert.deepEqual(dits(s, 'annonceTombee'), []);
});

test('215 (d) : un reste gris ne porte l\'annonce que si rien de relié n\'est à portée ; il n\'a pas de chemin à perdre, seule sa mort la fait tomber', () => {
  const s = annoncee({ reste: true }); assert.deepEqual([s.azur.etatJ2.coupe.porteuse, s.azur.etatJ2.coupe.reliee], [PORTEUSE, 0]);
  jusque(s, 50); assert.ok(annonce(s) !== undefined, 'gris, il la porte encore'); mourir(s.monde, s.azur, PORTEUSE); pas(s); assert.equal(annonce(s), undefined);
  // une cellule reliée, un peu plus loin du trait que le reste, passe avant lui
  const q = scene({ reste: true }); for (const [x, y] of [[18, 24], [18, 23], [19, 23], [20, 23], [21, 23], [22, 23], [23, 25]]) naitre(q.monde, q.azur, ix(x, y), 1);
  q.monde.tic = 9; composerCorps(q.monde); q.monde.tic = T0; pas(q);
  assert.ok(q.monde.tDelie[ix(23, 25)] >= 0, 'le plus proche du trait est gris'); assert.deepEqual([q.azur.etatJ2.coupe.porteuse, q.azur.etatJ2.coupe.reliee], [ix(22, 23), 1]);
});

test('215 (d) : le même passage de ton corps ne se réannonce pas pendant 180 tics, même avec un autre jeton libre ; après, si', () => {
  const s = jusque(annoncee(), 40); mourir(s.monde, s.azur, PORTEUSE); pas(s); naitre(s.monde, s.azur, PORTEUSE, 1);   // elle repousse aussitôt
  assert.ok(s.azur.etat.jetons.some(j => j.etat === LIBRE), 'un autre jeton est libre');
  const candidate = () => { const n = candidatsRivale(s.monde, s.azur.id); return listeCandidats(s.monde).slice(0, n).some(c => c.genre === G.coupeEtrangere); };
  jusque(s, 40 + PRIS); assert.deepEqual(dits(s, 'telegraphe').map(e => e.tic), [T0]); assert.equal(candidate(), true, 'le délai fini, ce passage est de nouveau à prendre');
  jusque(s, 40 + PRIS + 3); assert.deepEqual(dits(s, 'telegraphe').map(e => e.tic), [T0, 40 + PRIS + 2]);
  // sans ce délai, elle le réannonçait à sa décision suivante (forme d'avant)
  const q = jusque(annoncee(), 40); mourir(q.monde, q.azur, PORTEUSE); pas(q); naitre(q.monde, q.azur, PORTEUSE, 1); q.azur.etatJ2.coupe.paree = q.azur.etatJ2.coupe.fin = -1;
  jusque(q, 43); assert.deepEqual(dits(q, 'telegraphe').map(e => e.tic), [T0, 42]);
});

test('215 (d) : tout ce passage, pas seulement l\'endroit du trait ; un autre bras reste à prendre', () => {
  // elle revient par en bas sur le même bras, dix cases plus loin
  const s = jusque(annoncee(), 40); mourir(s.monde, s.azur, PORTEUSE); pas(s); for (let y = 26; y <= 30; y++) naitre(s.monde, s.azur, ix(20, y), 1); for (let x = 21; x <= 23; x++) naitre(s.monde, s.azur, ix(x, 30), 1);
  jusque(s, 53); assert.deepEqual(dits(s, 'telegraphe').map(e => e.tic), [T0]);
  const q = scene({ deux: true }); pas(q); const premier = { ...annonce(q) }, p = q.azur.etatJ2.coupe.porteuse;
  jusque(q, 40); mourir(q.monde, q.azur, p); jusque(q, 43);
  const [, second] = dits(q, 'telegraphe'); assert.equal(second?.tic, 42, 'elle a un autre jeton, et l\'autre bras'); assert.ok(Math.abs(second.x - premier.x) > 10, `${second.x} contre ${premier.x}`);
});

test('215 (d) : dans un lieu sans `conduite`, rien ne change : aucune cellule ne porte l\'annonce, et sa mort ne la fait pas tomber', () => {
  for (const conduite of [null, 0]) {
    const s = jusque(annoncee({ conduite }), 40); assert.deepEqual({ ...s.azur.etatJ2.coupe }, { porteuse: -1, reliee: 0, paree: -1, fin: -1 });
    naitre(s.monde, s.azur, ix(22, 24), 1); mourir(s.monde, s.azur, PORTEUSE); jusque(s, T0 + ANNONCE + 1); assert.equal(dits(s, 'coupe').length, 1);
  }
});

test('215 (d) : la coupe du gué du Lichen est une règle du lieu : aucune cellule ne la porte', () => {
  const s = annoncee(); annonce(s).acte = 1; s.azur.etatJ2.coupe.porteuse = -1; mourir(s.monde, s.azur, PORTEUSE); jusque(s, 41);
  assert.ok(annonce(s) !== undefined); assert.deepEqual(dits(s, 'annonceTombee'), []);
});

test('215 (d) : une partie gardée pendant l\'annonce, ou après la parade, reprend au même point', () => {
  for (const t of [30, 45]) {
    const s = jusque(annoncee(), 40); if (t > 40) { mourir(s.monde, s.azur, PORTEUSE); pas(s); naitre(s.monde, s.azur, PORTEUSE, 1); jusque(s, t); }
    const q = scene(); restaurer(q.monde, JSON.parse(JSON.stringify(instantane(s.monde)))); assert.equal(empreinteMonde(q.monde), empreinteMonde(s.monde));
    q.azur = q.monde.organismes[2]; assert.deepEqual({ ...q.azur.etatJ2.coupe }, { ...s.azur.etatJ2.coupe }); s.dits = [];
    for (const v of [s, q]) { if (t < 40) mourir(v.monde, v.azur, PORTEUSE); jusque(v, 130); }
    assert.deepEqual(q.dits.map(e => [e.tic, e.type]), s.dits.map(e => [e.tic, e.type])); assert.equal(empreinteMonde(q.monde), empreinteMonde(s.monde));
  }
});

// ---------------------------------------------------------------- la trame : les ciseaux sur la cellule qui la porte
const lire = m => { const t = new ArrayBuffer(F.tailleTrame(W, H)); ecrireTrame(creerEcrivain(m, [t]), 0); return creerLecteur().lire(t); };
function ligne(vue) { const T = vue.intentionsAutres; for (let b = 0; b < T.length; b += F.IA_LARGEUR) if (T[b + F.IA_GENRE] === G.coupeEtrangere) return [T[b + F.IA_X], T[b + F.IA_Y], T[b + F.IA_CIBLE], T[b + F.IA_T_EFFET]]; return null; }

test('215 (d) : la trame montre l\'annonce sur la cellule qui la porte, et le dit (cible négative) ; cette cellule cachée, au bout du trait comme avant', () => {
  const s = annoncee(); assert.deepEqual(ligne(lire(s.monde)), [22, 25, -1, T0 + ANNONCE]);
  s.joueur.revele[PORTEUSE] = 0; assert.deepEqual(ligne(lire(s.monde)), [27, 24, 1, T0 + ANNONCE]);
  const c = scene(); c.joueur.revele[PORTEUSE] = 0; pas(c); assert.equal(c.azur.etatJ2.coupe.porteuse, ix(21, 25), 'une cellule que tu vois passe avant une cellule cachée');
  s.joueur.revele[ix(27, 24)] = 0; assert.equal(ligne(lire(s.monde)), null, 'rien de caché ne se montre');
  assert.deepEqual(ligne(lire(annoncee({ conduite: 0 }).monde)), [27, 24, 1, T0 + ANNONCE]);
});

test('215 (d) : l\'annonce tombée se dit où elle se montrait, parée ou refusée à son échéance', () => {
  const tombee = m => { const E = lire(m).evenements; for (let b = 0; b < E.length; b += F.EV_LARGEUR) if (E[b + F.EV_TYPE] === F.EVENEMENTS.annonceTombee) return E[b + F.EV_A2]; return -1; };
  const s = jusque(annoncee(), 40); mourir(s.monde, s.azur, PORTEUSE); pas(s); assert.equal(tombee(s.monde), PORTEUSE);
  // portée par une cellule trop loin des deux bouts, au territoire près : à l'échéance, la règle d'avant la refuse encore
  const q = jusque(annoncee(), T0 + ANNONCE - 2); q.azur.etatJ2.coupe.porteuse = ix(18, 25); mourir(q.monde, q.azur, PORTEUSE); jusque(q, T0 + ANNONCE + 1);
  assert.deepEqual(dits(q, 'annonceTombee').map(e => [e.tic, e.x, e.y]), [[T0 + ANNONCE, 18, 25]]); assert.equal(dits(q, 'refus')[0].raison, 'hors territoire');
});

test('215 (d) : ta Lame en travers de cette cellule fait tomber la coupe', () => {
  const s = jusque(annoncee(), 40); naitre(s.monde, s.joueur, ix(23, 22), 1);
  couperEtranger(s.monde, { type: 'couper', org: 1, cible: s.azur.id, x0: 22, y0: 23, x1: 22, y1: 27 }); assert.notEqual(s.monde.proprio[PORTEUSE], s.azur.id); pas(s); assert.equal(annonce(s), undefined);
});
