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
import { readFileSync } from 'node:fs';
import { creerMonde } from '../src/logique/monde.js';
import { installerRegles } from '../src/logique/regles.js';
import { creerCorps, naitre, nouveauCoeur } from '../src/logique/corps.js';
import { placerCoeur, composerCorps } from '../src/logique/coeur.js';
import { poserGisement, tache } from '../src/logique/sol.js';
import { installerLieu } from '../src/logique/lieux/regle.js';
import { chargerLieu } from '../src/logique/lieux/charger.js';
import { candidatsRivale, listeCandidats, vivres, affamee, CONDUITE } from '../src/logique/rivales/rivale.js';
import { GENRES_INTENTION as G, TENU_MIN } from '../src/logique/trame-format.js';
import { dejaTenue, installerService, TYPE_GISEMENT } from '../src/logique/intention.js';

const OBJECTIF = { type: 'rivale', souche: 2, siege: 'sansBreche', breche: { x0: 28, y0: 1, x1: 28, y1: 2 } };

/**
 * Azur (x 28..32, y 18..22, cœur 30, 20), le joueur loin à l'ouest (x 4..8, cœur 6, 20) ; `flocons` : [x, y, rayon, S par cellule] ;
 * `elle` et `lui` : les cellules de plus de chacun ; `murs` : des pierres ; `appels` : les épingles du joueur ; `libres` : ses Appels libres à elle ;
 * `conduite` null : la donnée absente.
 */
function scene({ conduite = 1, flocons = [], elle = [], lui = [], murs = [], appels = [], libres = 2, sansDepart = false } = {}) {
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
  if (!sansDepart) monde.etatJ2.lieu.departJoueur = { x: 6, y: 20 };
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

// Seconde relecture (R1, R2) : la ligne du chargeur retirée, la hâte partait du jeu sans qu'un essai le dise ; un seul Appel était essayé.
test('171 (a) : Premier contact donne l\'endroit d\'où part le joueur, un lieu sans `conduite` non ; de deux Appels, un seul suffit ; celui d\'une autre rivale ne la presse pas', () => {
  const lieu = nom => JSON.parse(readFileSync(new URL(`../src/logique/lieux/${nom}.json`, import.meta.url), 'utf8')), contact = lieu('contact');
  assert.notEqual(contact.depart.x, contact.depart.y, 'x et y se distinguent');
  assert.deepEqual(chargerLieu(contact, { graine: 1 }).etatJ2.lieu.departJoueur, contact.depart);
  assert.equal(chargerLieu(lieu('detour'), { graine: 1 }).etatJ2.lieu.departJoueur, undefined);
  const plein = versLoin({ appels: [[30, 34]] }).U, calme = versLoin({}).U;
  assert.equal(versLoin({ appels: [[12, 34], [30, 34]] }).U, plein, 'le second Appel compte aussi');
  const s = scene({ flocons: [SOUS, LOIN, VISE, CHEZ_LUI] }), autre = creerCorps(s.monde, { nom: 'carmin' });
  autre.etatJ2.souche = 3; autre.etatJ2.rivale = true; naitre(s.monde, autre, s.ix(60, 50), 1); placerCoeur(s.monde, autre, s.ix(60, 50));
  s.poser(autre, 900, 30, 34);
  assert.equal(lire(s).find(q => q.genre === G.appelGisement && q.cible === 2).U, calme, 'une autre rivale');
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

// ---------------------------------------------------------------- décision 177 : d'abord chez elle
// Elle ouvrait par le flocon riche du centre, plus près du joueur, où il arrivait le premier, puis s'y entêtait jusqu'à la faim : trois Appels puis
// attendre gagnaient 36 parties sur 120. Tant qu'elle n'a pas deux flocons de son côté, mangés ou appelés, un flocon de l'autre côté ne lui fait pas
// envie s'il lui en reste un chez elle qui lui en fait.
const PRES = [30, 28, 2, 100], A_LUI = [17, 20, 1, 400];   // (2 500 S à huit cellules d'elle ; 2 000 S à treize d'elle et onze du départ du joueur)
const envies = (s, genre = G.appelGisement) => Object.fromEntries(lire(s).filter(c => c.genre === genre).map(c => [c.cible, c.U]));
test('177 : un flocon de son côté passe avant ceux du côté du joueur, affamée ou non ; les siens gardent leur valeur, et ses autres gestes aussi', () => {
  for (const faim of [false, true]) {
    const jouer = o => { const s = scene({ flocons: [SOUS, PRES, A_LUI], lui: [[25, 20], [26, 20], [27, 20]], ...o }); if (faim) s.azur.etatJ2.faimCoupe.bas = 300; return s; };
    const avant = lire(jouer({ sansDepart: true })), apres = lire(jouer({})), de = (L, cible) => L.find(c => c.genre === G.appelGisement && c.cible === cible).U;
    assert.ok(de(avant, 2) > 0 && de(avant, 3) > 0, `témoin, faim ${faim} : les deux lui font envie (${de(avant, 2)}, ${de(avant, 3)})`);
    assert.equal(de(apres, 2), de(avant, 2), 'le sien : sa valeur');
    assert.equal(de(apres, 3), 0, 'celui de l\'autre côté : plus d\'envie');
    const autres = L => L.filter(c => c.genre !== G.appelGisement);
    assert.ok(autres(avant).some(c => c.genre === G.morsure) && autres(avant).some(c => c.genre === G.appelEtendue));
    assert.deepEqual(autres(apres), autres(avant), 'ses autres gestes : rien ne change');
  }
  const sans = o => envies(scene({ flocons: [SOUS, PRES, A_LUI], conduite: 0, ...o }));
  assert.deepEqual(sans({}), sans({ sansDepart: true }), 'sans la donnée : rien');
});

test('177 : deux flocons de son côté, mangés ou appelés, et elle va où elle veut ; un flocon à lui qu\'elle tient, ou une bouchée, n\'y comptent pas', () => {
  const U = (o, prep = () => {}) => { const s = scene({ flocons: [SOUS, PRES, A_LUI, [44, 20, 1, 100]], ...o }); prep(s); return envies(s)[3]; };
  assert.equal(U({}), 0, 'un seul, sous elle');
  assert.ok(U({}, s => s.poser(s.azur, 1, 30, 28)) > 0, 'un sous elle, un appelé');
  assert.ok(U({ elle: [23, 24, 25, 26, 27, 28].map(y => [30, y]) }) > 0, 'deux sous elle, reliés à son cœur');
  assert.equal(U({ elle: [[30, 23], [30, 24], [30, 25], [30, 26]] }), 0, 'une bouchée de cent S ne compte pas');
  assert.equal(U({ elle: [[16, 21]] , flocons: [SOUS, PRES, A_LUI, [44, 20, 1, 100], [10, 40, 1, 400]] }, s => s.poser(s.azur, 1, 10, 40)), 0, 'un flocon à lui appelé : il ne compte pas');
});

test('177 : aucun flocon de son côté qui lui fasse envie, et ceux de l\'autre côté gardent leur valeur ; vidé, il ne retient plus', () => {
  const seul = envies(scene({ flocons: [SOUS, A_LUI] })), avant = envies(scene({ flocons: [SOUS, A_LUI], sansDepart: true }));
  assert.ok(avant[2] > 0); assert.deepEqual(seul, avant);
  // LOIN est de son côté, mais à cinquante cellules : servie et sans faim, il ne lui fait pas envie
  const loin = o => envies(scene({ flocons: [SOUS, LOIN, A_LUI], ...o })); assert.ok(loin({})[2] < 0); assert.ok(loin({})[3] > 0);
  const vide = scene({ flocons: [SOUS, PRES, A_LUI] }); vide.monde.etat.gisements[2].reste = 0; assert.ok(envies(vide)[3] > 0);
});

test('177 : un flocon qu\'elle flaire sans l\'avoir vu compte de même, à l\'endroit où elle le sent', () => {
  const cacher = (s, k) => { s.monde.etat.gisementsReveles[k] &= ~(1 << (s.azur.id - 1)); };
  const s = scene({ flocons: [SOUS, PRES, A_LUI] }); cacher(s, 2); s.azur.etatJ2.faimCoupe.bas = 300;
  assert.ok(envies(s, G.appelFlair)[2] > 0, 'elle le sent'); assert.equal(envies(s)[3], 0, 'il passe avant');
  // un troisième flocon chez elle lui fait envie : seul le compte, un mangé et un appelé où elle le sent, la laisse sortir
  const u = scene({ flocons: [SOUS, PRES, A_LUI, [44, 20, 1, 400]] }), t = tache(u.monde, 2, {}); cacher(u, 2); u.azur.etatJ2.faimCoupe.bas = 300;
  assert.ok(envies(u)[4] > 0); assert.equal(envies(u)[3], 0);
  u.poser(u.azur, 1, t.cx, t.cy);
  assert.ok(envies(u)[3] > 0, 'appelé où elle le sent : il compte');
  const l = scene({ flocons: [SOUS, PRES, A_LUI] }); cacher(l, 3); l.azur.etatJ2.faimCoupe.bas = 300;
  assert.equal(envies(l, G.appelFlair)[3], 0, 'celui de l\'autre côté, senti : plus d\'envie');
});

// (troisième relecture, K15) Premier contact a trois flocons du côté du joueur ; la scène de l'essai n'en avait qu'un
test('177 : tous les flocons de l\'autre côté attendent, pas seulement le premier', () => {
  const o = { flocons: [SOUS, PRES, A_LUI, [17, 30, 1, 400], [16, 10, 1, 400]] }, faim = s => { s.azur.etatJ2.faimCoupe.bas = 300; return s; };
  const avant = envies(faim(scene({ ...o, sansDepart: true }))), apres = envies(faim(scene(o)));
  assert.ok([3, 4, 5].every(k => avant[k] > 0), `témoin : ${JSON.stringify(avant)}`); assert.deepEqual([3, 4, 5].map(k => apres[k]), [0, 0, 0]);
});

// (troisième relecture, K5) un flocon qu'elle flaire est pour elle où elle le sent : sa vraie place, elle ne l'a pas vue
test('177 : un flocon flairé à cheval sur le milieu compte du côté où elle le sent, pas du côté où il est', () => {
  const NUM = 4, place = y => { const t = tache(scene({ flocons: [SOUS, PRES, A_LUI, [18, y, 1, 400]] }).monde, NUM, {}); return [t.cx - 18, t.cy - y]; }, [dx] = place(34);
  assert.ok(dx !== 0, 'témoin : la tache est décalée d\'est en ouest');
  // son cœur en 30, le départ du joueur en 6 : le milieu est en 18. Le flocon d'un côté, sa tache de l'autre
  for (const x of [18 - dx, 18 - dx + Math.sign(dx)]) {
    const s = scene({ flocons: [SOUS, PRES, A_LUI, [x, 34, 1, 400]] }), t = tache(s.monde, NUM, {}), chez = c => c > 18;
    if (chez(t.cx) === chez(x)) continue;
    s.monde.etat.gisementsReveles[NUM] &= ~(1 << (s.azur.id - 1)); s.poser(s.azur, 1, t.cx, t.cy);
    // avec celui de sous elle, il fait deux s'il compte : ceux de l'autre côté lui font alors envie
    assert.equal(envies(s)[3] > 0, chez(t.cx), `flocon en ${x}, senti en ${t.cx}`); return;
  }
  assert.fail('aucune place où le flocon et sa tache sont de part et d\'autre');
});

// ---------------------------------------------------------------- décision 179 : pas d'Appel sans effet
// Un flocon dont elle tient déjà assez de cellules : l'Appel y est atteint au tic où il est posé, et il ne s'y passe rien. La décision 162 (c) le lui
// proposait dès qu'il n'y restait presque plus rien sous elle ; elle le posait toutes les secondes, jusqu'à 151 fois de suite, et ne faisait rien
// d'autre. La décision 177 lui cachait en plus l'autre côté, puisque cet Appel « lui faisait envie ».
test('179 : elle n\'appelle plus un flocon qu\'elle tient déjà, l\'Appel y serait sans effet ; à peine touché, il reste une cible', () => {
  // un flocon de treize cellules à l'est de son corps ; `cases` : celles qu'elle en prend ; presque vidé sous elle
  const BORD = [34, 20, 2, 100], jouer = (cases, o = {}) => {
    const s = scene({ flocons: [SOUS, BORD, A_LUI], elle: cases, ...o }); installerService(s.monde, { service: 'relatif' }); s.azur.etatJ2.faimCoupe.bas = 300;
    for (let i = 0; i < s.monde.N; i++) if (s.monde.gisement[i] === 2 && s.monde.proprio[i] === s.azur.id) s.monde.reserve[0][i] = 1;
    return s;
  };
  const tenues = s => { let n = 0; for (let i = 0; i < s.monde.N; i++) if (s.monde.gisement[i] === 2 && s.monde.proprio[i] === s.azur.id) n++; return n; };
  const sansEffet = s => lire(s).filter(c => c.genre === G.appelGisement && dejaTenue(s.monde, s.azur, c.x, c.y, TYPE_GISEMENT));
  const TENU = [[33, 19], [33, 20], [33, 21], [34, 18], [34, 19], [34, 20], [34, 21]], tenu = jouer(TENU), peu = jouer([[33, 20]]);
  assert.ok(tenues(tenu) >= TENU_MIN && tenues(peu) < TENU_MIN, `témoin : ${tenues(tenu)} et ${tenues(peu)} cellules`);
  assert.deepEqual(sansEffet(tenu), [], 'tenu : pas d\'Appel sans effet');
  assert.ok(envies(tenu)[3] > 0, 'et il ne lui cache plus celui de l\'autre côté');
  assert.ok(envies(peu)[2] > 0, 'à peine touché : une cible'); assert.deepEqual(sansEffet(peu), []);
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
