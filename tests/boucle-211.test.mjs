// Décision 211-6 du J3 (cahier, § 0.93) : « Un chemin qui casse se dit même si le morceau perdu est petit : le critère est la boucle perdue (deux chemins qui n'en font plus qu'un, un organe
// qui se détache), pas les cinq cellules de ressenti.js. Pas plus d'une fausse alerte pour dix vraies. »
// Le cas du joueur neuf (Le détour, graine 45, tic 4 980) : son bras d'une cellule de large faisait le tour du grand rocher ; la cellule (51, 24) meurt, une seule autre se détache, et
// le tour est perdu. L'écran n'en disait rien : « Rompu ici » attend un morceau de cinq cellules (décision 190 e).
// Mutations qui doivent faire échouer un essai : tools/sondes/mutations-t2b1d.mjs. Mesure contre le monde : tools/sondes/boucles-211.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as F from '../src/interface/lecteur-trame.js';
import { creerRessenti, placerRessenti, SILENCE_RUPTURE } from '../src/interface/ressenti.js';
import { creerBoucles, DETOUR_BOUCLE } from '../src/interface/boucle.js';
import { versEcran } from '../src/interface/camera.js';
import { banc, resume, TOUT } from './aides/ordres-s2c1.mjs';
import { trameEveil, goutte, segment } from './aides/eveil-trame.mjs';
import { codeAzur } from './aides/gestes-s1.mjs';
import { relever, decrireManques } from './aides/lexique.mjs';

const AZUR = 2, W = 104, net = t => t.replaceAll('\u00a0', ' '), C_ = F.CAUSES_RUPTURE, i = (x, y) => y * W + x;
const conforme = t => { const m = relever(t); assert.deepEqual(m, [], decrireManques(t, m)); };
/** Le tour d'un rectangle, d'une cellule de large. */
const tour = (x0, y0, x1, y1) => [...segment(x0, y0, x1, y0), ...segment(x1, y0 + 1, x1, y1), ...segment(x0, y1, x1 - 1, y1), ...segment(x0, y0 + 1, x0, y1 - 1)];
const sans = (corps, ...mortes) => corps.filter(([x, y]) => !mortes.some(([a, b]) => a === x && b === y));
// le cœur en (52, 52), et un bras qui part de lui, fait le tour d'un grand creux et revient
const ANNEAU = tour(55, 44, 70, 52), CORPS = [...goutte(52, 52), ...ANNEAU], CASSE = [62, 44];
const lire = (tic, corps, { evenements = [], etrangers = [], coeurs = [{ x: 52, y: 52 }], sites = null } = {}) => {
  const v = F.creerLecteur().lire(trameEveil({ corps, etrangers, epingles: [], coeurs, jetons: { libres: 1 }, tic, evenements, s1: { ordres: [] }, j2: codeAzur(corps.length, etrangers.length), ...(sites === null ? {} : { j3: { sitesOrgane: sites } }) }));
  v.revele.fill(1); return v;
};
const rupture = ([x, y], cause = C_.atrophie) => [{ type: 'rupture', a1: 1, a2: i(x, y), a3: cause }];
/** Les trames de `etats`, `[tic, corps, options]` ; rend le ressenti, et à la dernière [ses croix [x, y, texte] de ce tic, ses lignes de carnet]. */
function jouer(etats, r = creerRessenti()) {
  for (const [tic, corps, o] of etats) r.trame(lire(tic, corps, o));
  const t = etats.at(-1)[0]; return { r, dit: [r.modele.ruptures.filter(c => c.t0 === t).map(c => [c.x, c.y, net(c.texte)]), r.annonces().map(a => net(a.texte))] };
}
const MOT = 'Rompu ici : un chemin de moins', SUITE = 'Ton corps se tient encore, mais par un chemin plus long. Pose un Appel dessus : ton corps le recoud.', RIEN = [[], []];

test('211-6 : la cellule qui tenait une boucle meurt, rien ne se détache : une croix là, « un chemin de moins », et sa ligne au carnet', () => {
  const { r, dit } = jouer([[300, CORPS], [301, sans(CORPS, CASSE)]]);
  assert.deepEqual(dit, [[[...CASSE, MOT]], [`${MOT}. ${SUITE}`]]);
  assert.equal(r.modele.ruptures[0].soi, true, 'la croix se touche : elle recoud, comme celle d\'une rupture (T2b-1b)');
  conforme(MOT); conforme(`${MOT}. ${SUITE}`);
});

test('211-6 : le cas du joueur neuf : une cellule se détache avec la boucle ; la croix se dit, et la ligne dit la cause que la règle donne', () => {
  // la morte (62, 44), et (63, 44) coupée des deux côtés : son corps perd 2 cellules sur 60
  const { dit } = jouer([[300, CORPS], [301, sans(CORPS, CASSE, [64, 44]), { evenements: rupture(CASSE) }]]);
  assert.deepEqual(dit, [[[...CASSE, MOT]], [`${MOT} (capillaire trop fin). ${SUITE}`]]); conforme(dit[1][0]);
  // l'usure nomme la rivale, comme une rupture
  const use = jouer([[300, CORPS], [301, sans(CORPS, CASSE, [64, 44]), { evenements: rupture(CASSE, C_.usure), etrangers: [[62, 43, AZUR]] }]]).dit;
  assert.deepEqual(use, [[[...CASSE, MOT]], [`${MOT} (usé au contact d'Azur). ${SUITE}`]]);
  // la cause d'une rupture qui est ailleurs n'est pas la sienne
  const loin = jouer([[300, [...CORPS, [50, 60]]], [301, [...sans(CORPS, CASSE), [50, 60]], { evenements: rupture([50, 59]) }]]).dit;
  assert.deepEqual(loin[1], [`${MOT}. ${SUITE}`]);
});

test('211-6 : le scalpel l\'a coupée : sur sa plaie fraîche un Appel ne recoud rien, la ligne ne le conseille pas', () => {
  // (mesuré, tools/sondes/boucles-211.mjs --recoudre : 24 boucles sur 27 recousues par un Appel, en moins d'une seconde le plus souvent ; les trois autres, coupées par le scalpel)
  const r = creerRessenti(), v = lire(301, sans(CORPS, CASSE)); r.trame(lire(300, CORPS)); v.porteeLame[i(...CASSE)] |= F.PL_SOL_EN_PLAIE; r.trame(v);
  const lignes = r.annonces().map(a => net(a.texte)); assert.deepEqual(lignes, [`${MOT}. Ton corps se tient encore, mais par un chemin plus long. Une plaie fraîche est là : rien n'y repousse encore.`]); conforme(lignes[0]);
});

test('211-6 : un pore dans un bras épais, ou un tour de moins de dix pas, n\'est pas une boucle : rien ne se dit', () => {
  const plein = [...goutte(52, 52), ...segment(55, 51, 70, 51), ...segment(55, 52, 70, 52), ...segment(55, 53, 70, 53)];
  assert.deepEqual(jouer([[300, plein], [301, sans(plein, [62, 52])], [302, sans(plein, [62, 52], [62, 51])]]).dit, RIEN, 'une cellule meurt dedans, puis au bord : le trou s\'ouvre');
  // un tour de 2 cellules de creux, puis de 9 : le détour décide
  const petit = [...goutte(52, 52), ...tour(55, 50, 58, 53)], moyen = [...goutte(52, 52), ...tour(55, 48, 59, 52)];
  assert.deepEqual(jouer([[300, petit], [301, sans(petit, [57, 50])]]).dit, RIEN);
  assert.equal(jouer([[300, moyen], [301, sans(moyen, [57, 48])]]).dit[0].length, 1);
  assert.equal(DETOUR_BOUCLE, 10);
});

test('211-6 : le détour se compte par les pas de la règle : une diagonale dont une rivale tient un coin est fermée', () => {
  // au coin du haut à droite, le tour ne passe qu'en diagonale, de (69, 44) à (70, 45)
  const corps = sans(CORPS, [70, 44]), B = creerBoucles();
  B.suivre(lire(300, corps)); assert.notEqual(B.suivre(lire(301, sans(corps, CASSE))), null, 'ouvert : une boucle');
  const ferme = creerBoucles(), o = { etrangers: [[70, 44, AZUR]] }; ferme.suivre(lire(300, corps, o)); assert.equal(ferme.suivre(lire(301, sans(corps, CASSE), o)), null, 'fermé : il n\'y avait pas de boucle');
});

test('211-6 : une boucle hors de ce que ton cœur tient, ou un bras simple qui casse, ne se dit pas', () => {
  const loin = [...goutte(52, 52), ...tour(65, 44, 80, 52)];   // rien ne le relie au cœur
  assert.deepEqual(jouer([[300, loin], [301, sans(loin, [72, 44])]]).dit, RIEN);
  const bras = [...goutte(52, 52), ...segment(55, 52, 70, 52)];
  assert.deepEqual(jouer([[300, bras], [301, sans(bras, [69, 52]), { evenements: rupture([69, 52]) }]]).dit, RIEN, 'une cellule du bout : 190 (e) tient');
});

test('211-6 : une rupture qui se dit déjà là garde sa croix, seule ; une autre, ailleurs, ne tait pas la boucle', () => {
  // la même cellule tenait la boucle et une branche de six cellules
  const branche = [...CORPS, ...segment(62, 43, 62, 38)], morte = [branche[0], CASSE][1];
  const { dit } = jouer([[300, branche], [301, sans(branche, morte, [61, 44], [63, 44]), { evenements: rupture(CASSE) }]]);
  assert.deepEqual(dit[0], [[...CASSE, 'Rompu ici : capillaire trop fin']]); assert.equal(dit[1].length, 1);
  const deux = [...CORPS, ...segment(49, 52, 40, 52)];
  assert.deepEqual(jouer([[300, deux], [301, sans(deux, CASSE, [47, 52]), { evenements: rupture([47, 52]) }]]).dit[0].map(c => c[2]).sort(), ['Rompu ici : capillaire trop fin', MOT]);
});

test('211-6 : plusieurs cellules qui tombent ensemble (une coupe) font une croix, au milieu', () => {
  const { dit } = jouer([[300, CORPS], [301, sans(CORPS, [61, 44], CASSE, [63, 44])]]);
  assert.deepEqual(dit[0], [[...CASSE, MOT]]);
});

test('215 (d), T2b-9 : la boucle que coupe une rivale se dit tout de suite, et à chaque coup ; les autres attendent leur tour, et trente secondes', () => {
  const casse = sans(CORPS, CASSE, [64, 44]), presse = cause => { const r = creerRessenti(), l = []; for (const [t, c, e] of [[300, CORPS], [301, casse, rupture(CASSE, cause)], [302, CORPS], [541, CORPS], [542, casse, rupture(CASSE, cause)]]) { r.trame(lire(t, c, { evenements: e ?? [] })); l.push(...r.annonces().filter(q => q.cle === 'rupture.boucle').map(q => [t, q.presse === true])); } return l; };
  assert.deepEqual(presse(C_.coupeEtrangere), [[301, true], [542, true]]); assert.deepEqual(presse(C_.atrophie), [[301, false]]);
});

test('211-6 : la croix part quand la boucle est refaite, et reste sinon ; au-delà de trente secondes, la ligne se redit', () => {
  const r = creerRessenti(), casse = sans(CORPS, CASSE); jouer([[300, CORPS], [301, casse]], r);
  for (let t = 302; t < 330; t++) r.trame(lire(t, casse)); assert.equal(r.modele.ruptures.length, 1);
  for (let t = 330; t < 341; t++) r.trame(lire(t, CORPS)); assert.equal(r.modele.ruptures.length, 0, 'le bras a repoussé là');
  // une seconde perte : la croix, sans répéter la phrase
  assert.deepEqual(jouer([[341, casse]], r).dit, [[[...CASSE, MOT]], []]);
  r.trame(lire(345, CORPS)); r.trame(lire(300 + SILENCE_RUPTURE, CORPS)); assert.equal(jouer([[301 + SILENCE_RUPTURE, casse]], r).dit[1].length, 1);
  // la croix d'une rupture ordinaire n'est pas la sienne : elle part au tic même où sa part est recousue, sans attendre la seconde (décision 237 b ; forme d'avant : elle y restait dix-huit secondes)
  const bras = [...goutte(52, 52), ...segment(55, 52, 70, 52)], q = creerRessenti(); jouer([[300, bras], [301, sans(bras, [60, 52]), { evenements: rupture([60, 52]) }]], q);
  for (let t = 302; t < 330; t++) q.trame(lire(t, sans(bras, [60, 52]))); assert.equal(q.modele.ruptures.length, 1); q.trame(lire(331, bras)); assert.equal(q.modele.ruptures.length, 0);
});

test('211-6 : la première trame d\'une partie, une partie reprise ou un retour en arrière ne cassent rien', () => {
  const casse = sans(CORPS, CASSE);
  assert.deepEqual(jouer([[300, casse]]).dit, RIEN);
  assert.deepEqual(jouer([[300, CORPS], [120, casse]]).dit, RIEN, 'un retour en arrière');
  assert.equal(jouer([[300, CORPS], [120, casse], [121, CORPS], [122, casse]]).dit[0].length, 1, 'et la suite se lit de nouveau');
  assert.deepEqual(jouer([[300, CORPS], [300, casse]]).dit, RIEN, 'la même trame relue');
  const q = creerBoucles(); q.suivre(lire(300, CORPS)); assert.equal(q.suivre(lire(300, casse)), null, 'lue seule aussi'); assert.equal(q.suivre(lire(301, casse)), null);
});

test('211-6 : un organe qui se détache se dit, même dans un morceau de moins de cinq cellules ; un germe, non', () => {
  const site = (x, y, etat) => { const l = new Array(F.SG_LARGEUR).fill(0); l[F.SG_PISTE] = 1; l[F.SG_X] = x; l[F.SG_Y] = y; l[F.SG_ETAT] = etat; return l; };
  const bras = [...goutte(52, 52), ...segment(55, 52, 63, 52)], E = F.ETATS_SITE;
  const perdre = sites => jouer([[300, bras, { sites }], [301, sans(bras, [60, 52]), { evenements: rupture([60, 52]), sites }]]).dit[0].map(c => c[2]);
  for (const etat of [E.construction, E.actif, E.etiole]) assert.deepEqual(perdre([site(62, 52, etat)]), ['Rompu ici : capillaire trop fin'], `état ${etat}`);
  for (const etat of [E.germe, E.mur]) assert.deepEqual(perdre([site(62, 52, etat)]), []);
  assert.deepEqual(perdre([site(57, 52, E.actif)]), [], 'l\'organe est du côté du cœur');
  assert.deepEqual(perdre([site(80, 52, E.actif)]), [], 'l\'organe n\'est plus sur ton corps');
});

test('211-6 : toucher la croix d\'une boucle : l\'Appel part dessus, sans « Un seul bras ici » ; un détour assez long pour Relier ouvre la feuille de la croix', () => {
  const toucher = corps => {
    const b = banc({ notions: TOUT, monde: { corps, structures: [], epingles: [], etrangers: [] } }), r = creerRessenti();
    const poser = (c, tic) => { b.trame({ corps: c, structures: [], epingles: [], etrangers: [], tic }); r.trame(b.vue); b.ctl.etiquettes(null, { ressenti: placerRessenti(r.modele, b.camera, (x, y) => versEcran(b.camera, x + 0.5, y + 0.5), { mesurer: t => 7 * t.length }) }, null); };
    const c = corps.find(([x, y]) => y === 40 && x === 62) ? [62, 40] : [57, 48]; poser(corps, 300); poser(sans(corps, c), 301); assert.equal(r.modele.ruptures.length, 1); b.clic(c);
    return { b, c, dit: b.ligne() };
  };
  // un tour de 9 cellules de creux : les deux bouts se tiennent à deux cellules, Relier n'a rien à pousser de mieux qu'un Appel
  const p = toucher([...goutte(52, 52), ...tour(55, 48, 59, 52)]); assert.deepEqual([resume(p.b), p.b.soumis], ['repos', [{ type: 'appeler', x: p.c[0], y: p.c[1], typeAppel: 'etendue' }]]);
  assert.doesNotMatch(net(p.dit ?? ''), /Un seul bras/);
  const g = toucher([...goutte(52, 52), ...tour(55, 40, 84, 52)]); assert.deepEqual([resume(g.b), g.b.soumis], ['feuille rupture', []]);
});
