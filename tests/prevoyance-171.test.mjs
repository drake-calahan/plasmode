// Sprint S1, décision 171 du directeur (cahier du jalon 3, § 0.53) : trois Appels puis attendre ne gagnent plus Premier contact.
// Sous la donnée `conduite: 1` seulement ; ailleurs, rien ne change.
// - (a) la hâte : quand un autre organisme appelle sur un flocon de son côté et qu'elle en a moins de deux sous le corps de son cœur, un
//   flocon vaut pour elle ce qu'il contient, comme affamée ;
// - (c) l'Appel gardé : servie par deux flocons ou plus, elle ne dépense pas son dernier Appel disponible en Appels ;
// - (b) la reprise, une coupe qui rouvrait son bras fermé, a eu ici trois essais (b3b589e1) : mesurée sans effet, la règle est retirée avec eux
//   (critère 171-3 ; docs/v2/s1/lot-171.md).
// Mutations qui doivent faire échouer un essai : tools/sondes/mutations-171.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { creerMonde } from '../src/logique/monde.js';
import { installerRegles } from '../src/logique/regles.js';
import { creerCorps, naitre, nouveauCoeur } from '../src/logique/corps.js';
import { placerCoeur, composerCorps } from '../src/logique/coeur.js';
import { poserGisement } from '../src/logique/sol.js';
import { installerLieu } from '../src/logique/lieux/regle.js';
import { candidatsRivale, listeCandidats, vivres, affamee, CONDUITE } from '../src/logique/rivales/rivale.js';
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
  monde.etatJ2.lieu.departJoueur = { x: 6, y: 20 };
  const poser = (org, n, x, y) => org.etat.intentions.push({ n, x, y, type: 1, t0: 0 });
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

// Contre-épreuve de 171 (D2, D4, X1, X2, X4) : elle courait vers des Appels sur des flocons qu'elle n'avait jamais vus, et lisait où était le cœur caché
// du joueur. J2-12 (e) : changer une cellule cachée ne change aucune décision.
test('171 (a) : elle ne lit que ce qu\'elle a vu — ni un Appel caché, ni un flocon caché, ni où est le cœur du joueur ; une Morsure, un Tenir ou un Soin ne la pressent pas', () => {
  const de = (prep, o = {}) => { const s = scene({ flocons: [SOUS, LOIN, VISE, CHEZ_LUI], appels: [[30, 34]], ...o }); prep(s); const c = lire(s).find(q => q.genre === G.appelGisement && q.cible === 2); return Math.abs(c.U - (700 - c.prix)) < 1e-6; };
  const cacher = (s, x0, y0, x1, y1) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) s.azur.revele[s.ix(x, y)] = 0; };
  assert.equal(de(() => {}), true, 'témoin');
  assert.equal(de(s => cacher(s, 30, 34, 30, 34)), false, 'l\'épingle est dans l\'ombre');
  assert.equal(de(s => { s.monde.etat.gisementsReveles[3] &= ~(1 << (s.azur.id - 1)); }), false, 'elle ne connaît pas ce flocon');
  // le cœur du joueur, vu ou caché, près ou loin : rien ne change ; c'est l'endroit d'où il est parti qui dit de quel côté est un flocon
  for (const cache of [false, true]) for (const [x, y] of [[4, 18], [8, 22]]) for (const [appel, attendu] of [[[30, 34], true], [[12, 34], false]])
    assert.equal(de(s => { if (cache) cacher(s, 0, 0, 20, 59); s.joueur.etat.coeurs[0].cellule = s.ix(x, y); s.azur.revele[s.ix(12, 34)] = 1; }, { appels: [appel] }), attendu, `cœur en (${x}, ${y}), caché ${cache}, Appel en (${appel})`);
  for (const type of [3, 5, 6]) assert.equal(de(s => { s.joueur.etat.intentions[0].type = type; }), false, `type ${type}`);
  assert.equal(de(s => { s.joueur.etat.intentions[0].type = 2; }), true, 'un Appel d\'étendue : oui');
  assert.equal(de(s => { delete s.monde.etatJ2.lieu.departJoueur; }), false, 'une partie sauvegardée avant la règle : pas de hâte');
});

test('171 (a) : à égale distance, le flocon n\'est pas de son côté, une cellule de plus et il l\'est ; de ses cœurs, le plus proche compte, mais pas celui d\'un bout délié', () => {
  const pour = (x, prep = () => {}) => { const s = scene({ flocons: [SOUS, LOIN, [x, 34, 2, 100], [14, 30, 1, 400]], elle: [[14, 30]], appels: [[x, 34]] }); prep(s); assert.equal(affamee(s.azur, vivres(s.monde, s.azur)), false, 'elle n\'a pas faim'); const c = lire(s).find(q => q.genre === G.appelGisement && q.cible === 2); return Math.abs(c.U - (700 - c.prix)) < 1e-6; };
  assert.deepEqual([pour(18), pour(19)], [false, true], 'le milieu de (6, 20) et (30, 20) est à 18');
  const coeur = provisoire => s => s.azur.etat.coeurs.push(nouveauCoeur(s.monde.K, s.ix(14, 30), 0, provisoire));
  assert.deepEqual([pour(12), pour(12, coeur(0)), pour(12, coeur(1))], [false, true, false], 'un relais en (14, 30), puis un cœur provisoire');
});

test('171 (a) : ce que mange un lambeau tranché ne la sert pas', () => {
  const lambeau = [[50, 20], [51, 20], [52, 20]], s = scene({ flocons: [SOUS, LOIN, VISE, [51, 20, 1, 200]], elle: lambeau, appels: [[30, 34]] });
  assert.notEqual(s.monde.corps[s.ix(51, 20)], s.monde.corps[s.ix(30, 20)], 'le témoin : deux corps');
  const c = lire(s).find(q => q.genre === G.appelGisement && q.cible === 2);
  assert.ok(Math.abs(c.U - (700 - c.prix)) < 1e-6, 'un seul flocon sous son cœur : elle se presse');
});

// ---------------------------------------------------------------- (c) l'Appel gardé
const BRAS = [[33, 20], [34, 20], [35, 20], [36, 20], [37, 21], [38, 21], [39, 21], [40, 21]], AU_BOUT = [40, 21, 1, 200];   // (son bras ; 400 S au bout)
test('171 (c) : servie par deux flocons, elle garde son dernier Appel disponible ; un seul flocon, ou la faim, et elle le dépense', () => {
  const deux = { flocons: [SOUS, AU_BOUT, LOIN], elle: BRAS }, compte = o => appelsDe(lire(scene({ ...deux, ...o }))).length;
  assert.equal(compte({ libres: 1 }), 0, 'gardé');
  assert.ok(compte({ libres: 2 }) > 0, 'deux : l\'un part');
  assert.ok(compte({ libres: 1, conduite: 0 }) > 0, 'sans la donnée : dépensé');
  assert.ok(compte({ libres: 1, flocons: [SOUS, LOIN] }) > 0, 'un seul flocon : elle cherche');
  const s = scene({ ...deux, libres: 1 }); s.azur.etatJ2.faimCoupe.bas = 300;
  assert.ok(appelsDe(lire(s)).length > 0, 'elle a faim : elle cherche');
  // un jeton promis à une annonce n'est pas de côté ; et l'Appel gardé ne retient pas ses Morsures
  const a = scene({ ...deux, libres: 2 }); a.azur.etatJ2.telegraphes[0].genre = G.morsure;
  assert.equal(appelsDe(lire(a)).length, 0, 'deux libres, un promis : gardé');
  const m = lire(scene({ ...deux, libres: 1, lui: [[25, 20], [26, 20], [27, 20]] }));
  assert.equal(appelsDe(m).length, 0); assert.ok(m.some(c => c.genre === G.morsure), 'il la touche : elle peut mordre');
});
