// J3-61, seconde moitié (cahier du jalon 3, partie 4 § 5, J3-61 ; § 2.2 : le laborantin de l'acte II ; § 2.3 ; lot
// L1) : sur un lieu de l'acte II fabriqué (la maille d'Éveil, deux nutriments, une colonie de P), les points 4 à 7 :
//   (4) l'intervention 2 pose le sel sur un disque de rayon 12, centré sur le gisement le plus extrait, pendant 1 800
//       tics, puis le retire, sans toucher aux zones de sel du lieu ;
//   (5) l'intervention 3 fait passer au brûlé la moitié du P de la colonie la plus extraite et multiplie par 3 la perte
//       de P dans un disque de rayon 20 pendant 1 800 tics ; sans colonie, elle rejoue l'intervention 2 ;
//   (6) le niveau ne dépasse pas `plafond` (3) ; niveau = min(3 ; floor(points/6)) ;
//   (7) la matière est exacte à chaque tic des cas 4 et 5 ; un instantané pris pendant le sel et rejoué donne la même
//       empreinte.
// Mutations qui doivent faire échouer l'essai : (d) antibiotique sur le gisement le plus extrait au lieu de la colonie
// (point 5 : le gisement 3 du lieu, sans colonie, est rendu plus extrait que la colonie) ; (e) sel du lieu effacé à la
// fin de l'intervention (point 4 : la zone de sel du lieu recoupe le disque).
//
// Le montage : les points et les accumulateurs d'extraction de la ronde sont posés à la main juste avant la fin de ronde
// (tic 1 799), comme l'essai du J2 sur la lampe ; tout le reste est le tic du jeu (avancer).
// (Choix du lot L1, au rapport : la cible est lue à l'annonce, sur l'accumulateur de la ronde qui finit ; l'effet tombe à
// la fin de la ronde suivante, comme la lampe du J2.)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { chargerLieu } from '../src/logique/lieux/charger.js';
import { avancer, matiere, instantane, restaurer, empreinteMonde } from '../src/logique/monde.js';
import { populationColonie } from '../src/logique/retenue.js';
import * as F from '../src/logique/trame-format.js';
import { sansS1 } from '../tools/moteurs/lieux-s1.js';

const lireJSON = nom => JSON.parse(readFileSync(new URL(`../src/logique/lieux/${nom}.json`, import.meta.url), 'utf8'));
const proche = (x, y, tol = 1e-12) => Math.abs(x - y) <= tol * Math.max(1, Math.abs(y));

const LABORANTIN = {
  type: 'laborantin', plafond: 3, seuilNiveau: 6,
  lampe: { fu10: 40, duree: 720, octants: 2, absorption10: 0 },
  sel: { rayon: 12, duree: 1800 },
  antibiotique: { rayon: 20, duree: 1800, perte10: 30 },
};

// la maille d'Éveil à l'acte II : gisements 0 à 4 du lieu (S), et 5, une colonie de P en (30, 52) ; une zone de sel du
// lieu de (4, 48) à (14, 56), dans le disque de l'intervention 2 centrée sur le gisement 3 (10, 52)
function lieu({ colonie = true, plafond = 3 } = {}) {
  const d = sansS1(lireJSON('eveil'));  // (S1 : un lieu de l'acte II fabriqué, sans les données S1 d'Éveil)
  d.nom = 'essaiLaborantin'; d.rang = 4; d.acte = 2; d.nutriments = 2; d.refLieu = 300; d.succession = false; d.fin = 9000;
  d.gisements.push(colonie
    ? { numero: 5, x: 30, y: 52, rayon: 2, richesse10: 15, odorat: 6, colonie: { capacite: 120, taux1000: 150 } }
    : { numero: 5, x: 30, y: 52, rayon: 2, parCellule: 40, richesse10: 15, odorat: 6 });
  d.notions = ['appel', 'cran', 'poussee', 'coupe', 'retenue'];
  d.sel = { zones: [{ x0: 4, y0: 48, x1: 14, y1: 56 }], valeur10: 10 };
  d.observateur = { ...JSON.parse(JSON.stringify(LABORANTIN)), plafond };
  d.vigilanceDepart = 0;
  return d;
}

// gisements du monde : numéro du lieu + 1
const G3 = 4, G5 = 6;

// avance jusqu'au tic 1 799 (non joué), pose les points et l'extraction de la ronde, puis joue la fin de ronde
function finDeRonde1(monde, points, extraction) {
  while (monde.tic < 1799) avancer(monde);
  const O = monde.etatJ2.observateur, A = O.accumulateurs;
  O.points = points;
  for (const [g, v] of Object.entries(extraction)) A.gisements[g] = v;
  avancer(monde);
  return O;
}

const annonceDe = (O, genre) => O.annonces.find(a => a.genre === genre);

test('J3-61 (4, 7) : l\'intervention 2 pose le sel (rayon 12) sur le gisement le plus extrait pendant 1 800 tics, puis le retire sans toucher au sel du lieu ; matière exacte ; instantané rejoué', () => {
  assert.equal(F.GENRES_ANNONCE.sel, 3, 'genre d\'annonce 3 : sel (trame-format.js)');
  const monde = chargerLieu(lieu(), { graine: 1 }), L = monde.L;
  const selLieu = Uint8Array.from(monde.sel, v => v & 1);
  let nLieu = 0; for (const v of selLieu) nLieu += v;
  assert.equal(nLieu, 11 * 9, 'la zone de sel du lieu est posée au chargement (bornes comprises)');
  const M0 = [matiere(monde, 0), matiere(monde, 1)];
  const O = finDeRonde1(monde, 24, { [G3]: 1000, [G5]: 10 });
  assert.equal(O.niveau, 2, `niveau 2 (points ${O.points})`);
  const a = annonceDe(O, F.GENRES_ANNONCE.sel);
  assert.ok(a, 'le sel est annoncé à la fin de la ronde 1');
  assert.deepEqual([a.tAnnonce, a.tEffet, a.fin, a.cible, a.cx, a.cy, a.n, a.etat], [1799, 3599, 3599 + 1800, G3, 10, 52, 12, 0]);
  const dansDisque = i => { const dx = i % L - 10, dy = ((i / L) | 0) - 52; return dx * dx + dy * dy <= 144; };
  let s = null;
  const verifier = () => { for (let k = 0; k < 2; k++) assert.ok(proche(matiere(monde, k), M0[k]), `tic ${monde.tic}, matière ${k}`); };
  while (monde.tic < 3599) { avancer(monde); verifier(); }
  for (let i = 0; i < monde.N; i++) assert.equal(monde.sel[i] & 2, 0, 'rien n\'est posé avant la chute');
  avancer(monde); verifier();
  assert.equal(a.etat, 1, 'le sel tombe à la fin de la ronde 2');
  for (let i = 0; i < monde.N; i++) {
    assert.equal((monde.sel[i] & 2) !== 0, dansDisque(i), `case ${i} : sel posé dans le disque seulement`);
    assert.equal(monde.sel[i] & 1, selLieu[i], `case ${i} : le sel du lieu reste`);
  }
  while (monde.tic < 5400) {
    avancer(monde); verifier();
    if (monde.tic === 4000) s = instantane(monde);
  }
  let pose = 0; for (let i = 0; i < monde.N; i++) pose += (monde.sel[i] & 2) !== 0;
  assert.ok(pose > 0, 'le sel posé tient jusqu\'au tic 5 399 compris');
  avancer(monde); verifier();
  for (let i = 0; i < monde.N; i++) {
    assert.equal(monde.sel[i] & 2, 0, `case ${i} : le sel posé est retiré après 1 800 tics`);
    assert.equal(monde.sel[i] & 1, selLieu[i], `case ${i} : le sel du lieu n'est pas effacé`);
  }
  assert.equal(a.etat, 2);
  while (monde.tic < 5450) avancer(monde);
  const e1 = empreinteMonde(monde), b = chargerLieu(lieu(), { graine: 1 });
  restaurer(b, s);
  while (b.tic < 5450) avancer(b);
  assert.equal(empreinteMonde(b), e1, 'instantané pris pendant le sel (tic 4 000), rejoué : même empreinte');
});

// Essai neuf de la contre-épreuve de L1 (docs/v2/j3/contre-l1.md, m1 ; mutation C8, la repose d'un sel encore actif
// ôtée de retirerSelPose, survivait) : deux interventions 2 de suite, la seconde annoncée à la chute de la première, sur
// un autre gisement ; à la fin de la première, son disque est retiré et celui de la seconde gardé (les deux se recoupent).
test('J3-61 (4, 7) : deux interventions 2 de suite : le premier disque retiré, le second gardé, puis retiré à son tour ; matière exacte', () => {
  const monde = chargerLieu(lieu(), { graine: 1 }), L = monde.L;
  const selLieu = Uint8Array.from(monde.sel, v => v & 1);
  const M0 = [matiere(monde, 0), matiere(monde, 1)];
  const verifier = () => { for (let k = 0; k < 2; k++) assert.ok(proche(matiere(monde, k), M0[k]), `tic ${monde.tic}, matière ${k}`); };
  const disque = (cx, cy) => i => { const dx = i % L - cx, dy = ((i / L) | 0) - cy; return dx * dx + dy * dy <= 144; };
  const d1 = disque(10, 52), d2 = disque(30, 52);
  const O = finDeRonde1(monde, 24, { [G3]: 1000, [G5]: 10 });
  assert.equal(O.niveau, 2, `niveau 2 (points ${O.points})`);
  const a1 = annonceDe(O, F.GENRES_ANNONCE.sel);
  assert.equal(a1.cible, G3);
  // la fin de la ronde 2 : le premier sel tombe, le second est annoncé, sur la colonie (G5) cette fois
  while (monde.tic < 3599) { avancer(monde); verifier(); }
  O.points = 24;
  O.accumulateurs.gisements[G3] = 10; O.accumulateurs.gisements[G5] = 1000;
  avancer(monde); verifier();
  assert.equal(O.niveau, 2, `niveau 2 à la fin de la ronde 2 (points ${O.points})`);
  assert.equal(a1.etat, 1, 'le premier sel est tombé');
  const a2 = O.annonces.find(a => a.genre === F.GENRES_ANNONCE.sel && a !== a1 && a.tAnnonce === 3599);
  assert.ok(a2, 'le second sel est annoncé à la fin de la ronde 2');
  assert.deepEqual([a2.tEffet, a2.fin, a2.cible, a2.cx, a2.cy, a2.n], [5399, 5399 + 1800, G5, 30, 52, 12]);
  let commun = 0; for (let i = 0; i < monde.N; i++) commun += d1(i) && d2(i);
  assert.ok(commun > 0, 'les deux disques se recoupent');
  // jusqu'à la fin du premier : le second est posé, le premier retiré
  while (a1.etat !== 2 && monde.tic < 5410) { avancer(monde); verifier(); }
  assert.equal(a1.etat, 2, `le premier sel finit (tic ${monde.tic})`);
  assert.equal(a2.etat, 1, 'le second sel est tombé et dure');
  for (let i = 0; i < monde.N; i++) {
    assert.equal((monde.sel[i] & 2) !== 0, d2(i), `case ${i} : le disque du second sel seul reste posé`);
    assert.equal(monde.sel[i] & 1, selLieu[i], `case ${i} : le sel du lieu reste`);
  }
  // jusqu'à la fin du second : plus rien de posé
  while (a2.etat !== 2 && monde.tic < 7210) { avancer(monde); verifier(); }
  assert.equal(a2.etat, 2, `le second sel finit (tic ${monde.tic})`);
  for (let i = 0; i < monde.N; i++) {
    assert.equal(monde.sel[i] & 2, 0, `case ${i} : le second disque retiré`);
    assert.equal(monde.sel[i] & 1, selLieu[i], `case ${i} : le sel du lieu reste`);
  }
});

test('J3-61 (5, 7) : l\'intervention 3 brûle la moitié du P de la colonie la plus extraite et triple la perte de P (rayon 20) pendant 1 800 tics ; matière exacte', () => {
  assert.equal(F.GENRES_ANNONCE.antibiotique, 4, 'genre d\'annonce 4 : antibiotique (trame-format.js)');
  const monde = chargerLieu(lieu(), { graine: 2 }), L = monde.L;
  const M0 = [matiere(monde, 0), matiere(monde, 1)];
  // le gisement 3 du lieu (sans colonie) est le plus extrait de la ronde ; la colonie l'est moins (mutation d)
  const O = finDeRonde1(monde, 36, { [G3]: 1000, [G5]: 5 });
  assert.equal(O.niveau, 3, `niveau 3 (points ${O.points})`);
  const a = annonceDe(O, F.GENRES_ANNONCE.antibiotique);
  assert.ok(a, 'l\'antibiotique est annoncé');
  assert.deepEqual([a.tEffet, a.fin, a.cible, a.cx, a.cy, a.n], [3599, 3599 + 1800, G5, 30, 52, 20], 'sur la colonie, rayon 20');
  const verifier = () => { for (let k = 0; k < 2; k++) assert.ok(proche(matiere(monde, k), M0[k]), `tic ${monde.tic}, matière ${k}`); };
  while (monde.tic < 3599) { avancer(monde); verifier(); }
  const e0 = monde.evenements.length;
  avancer(monde); verifier();
  const ev = monde.evenements.slice(e0).find(e => e.type === 'intervention' && e.genre === F.GENRES_ANNONCE.antibiotique);
  assert.ok(ev, 'l\'intervention 3 est publiée');
  assert.equal(ev.gisement, G5);
  assert.ok(ev.avant > 0 && proche(ev.matiere, ev.avant / 2), `la moitié du P passe au brûlé (${ev.matiere} sur ${ev.avant})`);
  assert.ok(proche(populationColonie(monde, G5), ev.avant - ev.matiere), 'la colonie garde l\'autre moitié');
  const centre = 52 * L + 30, bord = 52 * L + 50, dehors = 52 * L + 51, base = 0.0174;
  const taux = (k, i) => monde.appels.tauxPerte(monde, k, i, base);
  const dedans = () => { assert.ok(proche(taux(1, centre), 3 * base) && proche(taux(1, bord), 3 * base), `tic ${monde.tic} : perte de P × 3 dans le disque`); assert.equal(taux(1, dehors), base, 'hors du disque'); assert.equal(taux(0, centre), base, 'la perte de S ne change pas'); };
  dedans();
  while (monde.tic < 5399) { avancer(monde); verifier(); }
  dedans();
  avancer(monde); avancer(monde); verifier();
  assert.equal(taux(1, centre), base, 'après 1 800 tics, la perte de P revient');
});

test('J3-61 (5) : sans colonie, l\'intervention 3 rejoue l\'intervention 2 (le sel sur le gisement le plus extrait)', () => {
  const monde = chargerLieu(lieu({ colonie: false }), { graine: 1 });
  const O = finDeRonde1(monde, 36, { [G3]: 3, [G5]: 1000 });
  assert.equal(O.niveau, 3);
  assert.equal(annonceDe(O, F.GENRES_ANNONCE.antibiotique), undefined, 'pas d\'antibiotique sans colonie');
  const a = annonceDe(O, F.GENRES_ANNONCE.sel);
  assert.ok(a, 'le sel est annoncé à sa place');
  assert.deepEqual([a.cible, a.cx, a.cy, a.n], [G5, 30, 52, 12]);
});

test('J3-61 (6) : niveau = min(plafond ; floor(points/6)), plafond 3 ; plafond 2 du lieu : jamais d\'antibiotique', () => {
  for (const [points, plafond, niveau, genre] of [[12, 3, 1, 2], [24, 3, 2, 3], [36, 3, 3, 4], [600, 3, 3, 4], [600, 2, 2, 3]]) {
    const monde = chargerLieu(lieu({ plafond }), { graine: 1 });
    const O = finDeRonde1(monde, points, { [G3]: 1000, [G5]: 500 });
    assert.equal(O.niveau, Math.min(plafond, Math.floor(O.points / 6)), `points ${O.points}, plafond ${plafond}`);
    assert.equal(O.niveau, niveau, `points de départ ${points}, plafond ${plafond}`);
    const genres = O.annonces.filter(a => a.genre !== 0 && a.tAnnonce === 1799).map(a => a.genre);
    assert.deepEqual(genres, [genre], `points ${points}, plafond ${plafond} : l'intervention du niveau ${niveau}`);
  }
});
