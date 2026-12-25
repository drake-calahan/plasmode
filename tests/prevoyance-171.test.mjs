// Sprint S1, décision 171 du directeur (cahier du jalon 3, § 0.53) : trois Appels puis attendre ne gagnent plus Premier contact.
// Sous la donnée `conduite: 1` seulement ; ailleurs, rien ne change.
// - (a) la hâte : quand un autre organisme appelle sur un flocon de son côté et qu'elle en a moins de deux sous le corps de son cœur, un
//   flocon vaut pour elle ce qu'il contient, comme affamée ;
// - (b) la reprise : son bras coupé par une cellule d'un autre dans un pas en diagonale, elle annonce d'abord la coupe qui le rouvre ;
//   sans Appel disponible, elle lève l'épingle la plus loin de son cœur ;
// - (c) l'Appel gardé : servie par deux flocons ou plus, elle ne dépense pas son dernier Appel disponible en Appels.
// Mutations qui doivent faire échouer un essai : tools/sondes/mutations-171.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { creerMonde } from '../src/logique/monde.js';
import { installerRegles } from '../src/logique/regles.js';
import { creerCorps, naitre } from '../src/logique/corps.js';
import { placerCoeur, composerCorps } from '../src/logique/coeur.js';
import { poserGisement } from '../src/logique/sol.js';
import { installerLieu } from '../src/logique/lieux/regle.js';
import { candidatsRivale, listeCandidats, vivres, deciderRivales, CONDUITE } from '../src/logique/rivales/rivale.js';
import { GENRES_INTENTION as G } from '../src/logique/trame-format.js';

const OBJECTIF = { type: 'rivale', souche: 2, siege: 'sansBreche', breche: { x0: 28, y0: 1, x1: 28, y1: 2 } };

/**
 * Azur (x 28..32, y 18..22, cœur 30, 20), le joueur loin à l'ouest (x 4..8, cœur 6, 20) ; `flocons` : [x, y, rayon, S par cellule] ;
 * `elle` et `lui` : les cellules de plus de chacun ; `murs` : des pierres ; `appels` : les épingles du joueur ; `libres` : ses Appels libres à elle ;
 * `conduite` null : la donnée absente.
 */
function scene({ conduite = 1, flocons = [], elle = [], lui = [], murs = [], appels = [], libres = 2 } = {}) {
  const monde = creerMonde({ largeur: 120, hauteur: 60, graine: 1, notions: ['appel', 'coupe', 'morsure'] });
  installerRegles(monde, { structures: false });
  monde.etat.acte = 1;
  const joueur = creerCorps(monde, { nom: 'joueur', joueur: true }), azur = creerCorps(monde, { nom: 'azur' }), L = monde.L, ix = (x, y) => y * L + x;
  azur.etatJ2.souche = 2; azur.etatJ2.rivale = true;
  for (let i = 0; i < monde.N; i++) azur.revele[i] = 1;
  for (const [x, y] of murs) monde.mur[ix(x, y)] = 1;
  for (const [x, y, rayon, quantite] of flocons) poserGisement(monde, { k: 0, x, y, rayon, quantite, richesse: 1.5 });
  for (let y = 18; y <= 22; y++) for (let x = 28; x <= 32; x++) naitre(monde, azur, ix(x, y), 1);
  for (let y = 18; y <= 22; y++) for (let x = 4; x <= 8; x++) naitre(monde, joueur, ix(x, y), 1);
  for (const [x, y] of elle) naitre(monde, azur, ix(x, y), 1);
  for (const [x, y] of lui) naitre(monde, joueur, ix(x, y), 1);
  placerCoeur(monde, azur, ix(30, 20)); placerCoeur(monde, joueur, ix(6, 20));
  installerLieu(monde, { nom: 'contact', fin: 7200, objectif: OBJECTIF });
  if (conduite !== null) monde.etatJ2.lieu.conduite = conduite;
  const poser = (org, n, x, y) => org.etat.intentions.push({ n, x, y, i: ix(x, y), type: 1, t0: 0, w0: 1, w: 1 });
  appels.forEach(([x, y], a) => poser(joueur, 700 + a, x, y));
  const J = azur.etat.jetons; for (let a = 0; a < J.length; a++) J[a].etat = a < libres ? 0 : 1;
  monde.tic = 9; composerCorps(monde); monde.tic = 4;
  return { monde, joueur, azur, L, ix, poser };
}
const lire = s => { const n = candidatsRivale(s.monde, s.azur.id); return listeCandidats(s.monde).slice(0, n).map(c => ({ genre: c.genre, cible: c.cible, x: c.x, y: c.y, x1: c.x1, y1: c.y1, U: c.U, prix: c.prix })); };
const appelsDe = L => L.filter(c => [G.appelGisement, G.appelEtendue, G.appelFlair].includes(c.genre));

// ---------------------------------------------------------------- (a) la hâte
const SOUS = [30, 20, 1, 100], LOIN = [80, 20, 1, 140], VISE = [30, 34, 2, 100], CHEZ_LUI = [12, 34, 2, 100];   // (500 S sous elle, 700 S au loin)
const versLoin = o => { const s = scene({ flocons: [SOUS, LOIN, VISE, CHEZ_LUI], ...o }), c = lire(s).find(q => q.genre === G.appelGisement && q.cible === 2); return { U: c.U, plein: 700 - c.prix, vivres: vivres(s.monde, s.azur) }; };

test('171 (a) : un Appel de l\'autre sur un flocon de son côté, elle n\'en a qu\'un — un flocon vaut pour elle ce qu\'il contient, comme affamée ; sans cet Appel, l\'estimation d\'avant', () => {
  const calme = versLoin({}), visee = versLoin({ appels: [[30, 34]] });
  assert.equal(calme.vivres, 500, 'elle n\'a pas faim');
  assert.ok(calme.U < 0, 'le témoin : servie et tranquille, elle n\'y va pas');
  assert.ok(Math.abs(visee.U - visee.plein) < 1e-6 && visee.U > 0, `${visee.U} pour ${visee.plein}`);
  assert.equal(versLoin({ appels: [[30, 20]] }).U, visee.U, 'sur le flocon même qui la nourrit : aussi');
  assert.equal(versLoin({ appels: [[30, 34]], conduite: 0 }).U, versLoin({ conduite: 0 }).U, 'sans la donnée : rien');
  assert.equal(versLoin({ appels: [[30, 34]], conduite: null }).U, versLoin({ conduite: null }).U);
});

test('171 (a) : chez l\'autre, dans le vide ou trop loin du flocon, son Appel ne la presse pas ; le bord est à trois cellules du flocon', () => {
  const calme = versLoin({}).U, plein = versLoin({ appels: [[30, 34]] }).U;
  assert.equal(versLoin({ appels: [[12, 34]] }).U, calme, 'un flocon plus près de son cœur à lui');
  assert.equal(versLoin({ appels: [[50, 40]] }).U, calme, 'aucun flocon');
  assert.deepEqual([versLoin({ appels: [[30, 34 + 2 + CONDUITE.cote]] }).U, versLoin({ appels: [[30, 34 + 3 + CONDUITE.cote]] }).U], [plein, calme], 'le bord');
  assert.equal(CONDUITE.cote, 3);
});

test('171 (a) : deux flocons sous le corps de son cœur, plus de hâte ; un flocon vidé n\'est plus à défendre', () => {
  const deux = [32, 23, 1, 100];   // (sous (32, 22) seule : 100 S, une bouchée ; avec (32, 23), deux cellules)
  const U = elle => { const s = scene({ flocons: [SOUS, LOIN, VISE, deux], elle, appels: [[30, 34]] }); const c = lire(s).find(q => q.genre === G.appelGisement && q.cible === 2); return c.U - (700 - c.prix); };
  assert.ok(Math.abs(U([])) < 1e-6, 'une bouchée ne compte pas pour un flocon');
  assert.ok(U([[32, 23]]) < -1, 'deux : l\'estimation d\'avant');
  const s = scene({ flocons: [SOUS, LOIN, VISE], appels: [[30, 34]] }); s.monde.etat.gisements[3].reste = 0;
  assert.ok(lire(s).find(q => q.genre === G.appelGisement && q.cible === 2).U < 0);
});

// ---------------------------------------------------------------- (b) la reprise
// son bras part de (32, 20), va à (36, 20), descend en diagonale en (37, 21) et finit sur le flocon ; le joueur tient le coin (37, 20)
const BRAS = [[33, 20], [34, 20], [35, 20], [36, 20], [37, 21], [38, 21], [39, 21], [40, 21]], COIN = [[37, 20], [37, 19], [37, 18]];
const AU_BOUT = [40, 21, 1, 200];   // (sous (39, 21), (40, 21) : 400 S)
const reprise = L => L.filter(c => c.genre === G.coupeEtrangere && c.U >= CONDUITE.reprise);

test('171 (b) : son bras fermé en diagonale par une cellule de l\'autre, elle propose d\'abord la coupe de ce pas ; rien si le lambeau ne la nourrissait pas, ni sans la donnée', () => {
  const s = scene({ flocons: [SOUS, AU_BOUT], elle: BRAS, lui: COIN }), { monde, ix } = s;
  assert.notEqual(monde.corps[ix(36, 20)], monde.corps[ix(37, 21)], 'le témoin : deux corps');
  const L = lire(s), [c] = reprise(L);
  assert.ok(c, 'une reprise');
  assert.deepEqual([c.cible, c.x, c.y, c.x1, c.y1], [1, 36, 20, 37, 21]);
  assert.equal(c.U, Math.max(...L.map(q => q.U)), 'avant tout le reste');
  assert.equal(reprise(lire(scene({ flocons: [SOUS, [40, 21, 1, 50]], elle: BRAS, lui: COIN }))).length, 0, '100 S au bout : une bouchée');
  assert.equal(reprise(lire(scene({ flocons: [SOUS, AU_BOUT], elle: BRAS }))).length, 0, 'le pas ouvert : rien à reprendre');
  assert.equal(reprise(lire(scene({ flocons: [SOUS, AU_BOUT], elle: BRAS, lui: COIN, conduite: 0 }))).length, 0);
  assert.equal(reprise(lire(scene({ flocons: [SOUS, AU_BOUT], elle: BRAS, lui: COIN, murs: [[36, 21]] }))).length, 0, 'un coin de pierre : couper n\'ouvre rien');
  const p = scene({ flocons: [SOUS, AU_BOUT], elle: BRAS, lui: COIN }); p.azur.etatJ2.pacte = { ...p.azur.etatJ2.pacte, fin: 100 };
  assert.equal(reprise(lire(p)).length, 0, 'sous Pacte : elle ne coupe pas le joueur');
});

test('171 (b) : la plus nourrie des deux reprises d\'abord', () => {
  const haut = BRAS.map(([x, y]) => [x, y === 21 ? 17 : 18]), coinHaut = [[37, 16], [36, 17]];   // (33..36, 18) puis (37, 17) : le coin (36, 17)
  const s = scene({ flocons: [SOUS, AU_BOUT, [40, 17, 1, 300]], elle: [...BRAS, ...haut], lui: [[37, 20], ...coinHaut] });
  const [c, ...reste] = reprise(lire(s));
  assert.deepEqual([c.x, c.y, c.x1, c.y1, reste.length], [36, 18, 37, 17, 0]);
});

test('171 (b) : annoncée comme toute coupe, elle tue la cellule qui fermait le pas ; sans Appel disponible, elle lève l\'épingle la plus loin de son cœur', () => {
  const s = scene({ flocons: [SOUS, AU_BOUT], elle: BRAS, lui: COIN, libres: 0 }), { monde, azur } = s;
  s.poser(azur, 901, 40, 21); s.poser(azur, 902, 70, 40);
  monde.tic = 12; deciderRivales(monde);
  const t = azur.etatJ2.telegraphes.find(l => l.genre === G.coupeEtrangere);
  assert.ok(t, 'annoncée'); assert.equal(t.tEffet, 12 + 60);
  assert.deepEqual(azur.etat.intentions.map(e => e.n), [901], 'l\'épingle lointaine rendue, celle du flocon gardée');
  const u = scene({ flocons: [SOUS, AU_BOUT], elle: BRAS, lui: COIN }); u.poser(u.azur, 901, 70, 40);
  u.monde.tic = 12; deciderRivales(u.monde);
  assert.equal(u.azur.etat.intentions.length, 1, 'un Appel disponible : rien à lever');
  // une seule à la fois
  u.monde.tic = 22; deciderRivales(u.monde);
  assert.equal(u.azur.etatJ2.telegraphes.filter(l => l.genre === G.coupeEtrangere).length, 1);
  // à l'échéance : le coin tombe, son bras se referme
  assert.equal(u.monde.proprio[u.ix(37, 20)], u.joueur.id);
  u.monde.tic = 72; deciderRivales(u.monde);
  assert.notEqual(u.monde.proprio[u.ix(37, 20)], u.joueur.id, 'la cellule qui fermait le pas');
  u.monde.tic = 79; composerCorps(u.monde);
  assert.equal(u.monde.corps[u.ix(36, 20)], u.monde.corps[u.ix(37, 21)], 'un seul corps');
});

// ---------------------------------------------------------------- (c) l'Appel gardé
test('171 (c) : servie par deux flocons, elle garde son dernier Appel disponible ; un seul flocon, ou la faim, et elle le dépense', () => {
  const deux = { flocons: [SOUS, AU_BOUT, LOIN], elle: BRAS }, compte = o => appelsDe(lire(scene({ ...deux, ...o }))).length;
  assert.equal(compte({ libres: 1 }), 0, 'gardé');
  assert.ok(compte({ libres: 2 }) > 0, 'deux : l\'un part');
  assert.ok(compte({ libres: 1, conduite: 0 }) > 0, 'sans la donnée : dépensé');
  assert.ok(compte({ libres: 1, flocons: [SOUS, LOIN] }) > 0, 'un seul flocon : elle cherche');
  const s = scene({ ...deux, libres: 1 }); s.azur.etatJ2.faimCoupe.bas = 300;
  assert.ok(appelsDe(lire(s)).length > 0, 'elle a faim : elle cherche');
});
