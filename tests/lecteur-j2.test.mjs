// I0 (cahier du jalon 2, § 7.9, tâche 1) : les champs 20 à 35 relus par le lecteur de trame (src/interface/lecteur-trame.js)
// sur des trames fabriquées (tests/aides/fabrique-trame.mjs), puis ce que vue-ecran.js en tire pour l'écran : territoireDe,
// contactDe, epinglesRivales, feuilleRivale, observateurDe, poussees, cicatrices (et mercis), structuresAutres, piocheDe,
// marquesDe. Chaque fonction rend un objet neuf sans sortie, et remplit la sortie donnée (mêmes objets d'un appel à l'autre).
import test from 'node:test';
import assert from 'node:assert/strict';
import * as F from '../src/logique/trame-format.js';
import { creerLecteur } from '../src/interface/lecteur-trame.js';
import {
  territoireDe, contactDe, epinglesRivales, feuilleRivale, observateurDe, poussees, cicatrices, mercis, structuresAutres, piocheDe,
  marquesDe,
} from '../src/interface/vue-ecran.js';
import { fabriquerTrame } from './aides/fabrique-trame.mjs';

const f32 = Math.fround;
const CARTE = [
  '##########',
  '#111..22.#',
  '#11...222#',
  '#1....2..#',
  '#........#',
  '#...#....#',
  '#........#',
  '##########',
];
const W = 10, H = 8, N = W * H, id = (x, y) => y * W + x;

const J2 = {
  territoire: (x, y) => (CARTE[y][x] === '#' ? 255 : x <= 3 ? 1 : x >= 6 ? 2 : 0),
  contact: (x, y) => (x === 3 && y === 1 ? 4 : x === 6 && y === 1 ? 255 : 0),
  fantome: (x, y) => (x === 1 && y === 1 ? F.FA_MEURT | F.FA_REGION : 0),
  souches: [[1, 1, 60, 1140, 0, 0, F.SO_VIVANT, 7, 9500, 12000], [2, 2, 54, 1100, 5, -3, F.SO_VIVANT | F.SO_A_MERCI, 6, 4250, 3500]],
  intentionsAutres: [[2, F.GENRES_INTENTION.morsure, 3, 2, 1, 1260], [2, F.GENRES_INTENTION.appelGisement, 8, 3, 0, -1]],
  feuilles: [[1.5, 2.25, -0.5, 4, 0.75, F.GENRES_INTENTION.morsure, 3, 2, 12.5, 3]],
  observateur: [[7, 1, 12, 1799, 240, 35, 4, 8]],
  annonces: [[F.GENRES_ANNONCE.lampe, 1799, 3599, 4199, 0b11, 0, 0, 0, -1, -1, -1, 0], [F.GENRES_ANNONCE.prelevement, 1799, 3599, 3599, 17, 5, 4, 3, 41, 42, 51, 2]],
  poussees: [[1, 0, 3, 32.5, 1300]],
  mercisCicatrices: [[2, 0, 1380, 1], null, null, null, [4, 5, 3, 1560], [7, 6, 3, 1800]],
  tableauBord: [[3.5, 40, 1.25, 2, 0.5, 0.6, 4.1, 2.2, 3.1, 4.1, 5.5, 1.5, 2.25, 3.3, 0, 7, 14, 1.2, 0.95, 0.8, 2, 1, 0.42, 1500]],
  pioche: [[1, 4, 0, 1, 0, 1, 2, 0, 2, 0, 0, 3, 1, 1, -1, 0, 0, 2, 0, 1]],
  apercusCartes: [[0.25, 0.1, 0.3, 0.05, 0, 0, 0.5, 0.5, 0.2, 0.2, 0.375, 0.42]],
  pause: [[1, 2, 1000, F.COMMANDES.couper]],
  additionFantome: [[12.5, 4, 1, -2, 5.5, 3, 7, -3]],
  structuresAutres: [[2, 9, F.coderStructure(F.TYPES_STRUCTURE.pont, 0), 7, 2, F.coderEtat(false, 6), 0, 1000, 0b101, 14]],
  marques: [[0, 2, 0, 1, 0, 0, 0, 1, 3, 1, 2, 0, 0, 0]],
  profilFin: [[0.1, 0.4, 0.2, 0.15, 0.1, 0.05]],
  contactIndices: [[id(3, 1)], [id(6, 1)]],
  contactForces: [[1.25, 2.5], [0.5, 0.25]],
  epinglesJetons: [[4, 5, 2], [5, 1, 0], null, null, null, null, [2, 1500, F.CAUSES_JETON.morsure], [1, -1, 0]],
};
const trame = () => fabriquerTrame({ carte: CARTE, tic: 1200, revele: true, epingles: [{ numero: 4, x: 3, y: 2, type: 1 }, { numero: 5, x: 5, y: 5 }], j2: J2 });

test('I0 : le lecteur relit les parties des champs 20 à 35, aux types et tailles de trame-format.js', () => {
  const v = creerLecteur().lire(trame()), P = F.disposition(W, H).parties;
  const noms = ['territoire', 'contact', 'fantome', 'souches', 'intentionsAutres', 'feuilles', 'observateur', 'annonces', 'poussees',
    'mercisCicatrices', 'tableauBord', 'pioche', 'apercusCartes', 'pause', 'additionFantome', 'structuresAutres', 'marques', 'profilFin',
    'contactIndices', 'contactForces', 'epinglesJetons'];
  for (const n of noms) {
    assert.ok(ArrayBuffer.isView(v[n]), `vue.${n} est un tableau typé`);
    assert.equal(v[n].length, P[n].nombre, `vue.${n} : ${P[n].nombre} valeurs`);
    assert.equal(v[n].byteOffset, P[n].decalage, `vue.${n} au décalage de la disposition`);
    assert.equal(v[n].constructor.name, `${P[n].type}Array`, `vue.${n} : ${P[n].type}`);
  }
  assert.equal(v.territoire[id(2, 1)], 1); assert.equal(v.territoire[id(7, 2)], 2); assert.equal(v.territoire[0], 255);
  assert.equal(v.fantome[id(1, 1)], 5);
  assert.deepEqual([...v.souches.subarray(10, 20)], [2, 2, 54, 1100, 5, -3, 9, 6, 4250, 3500]);
  assert.equal(v.souches[20], F.VIDE, 'ligne de souche vide');
  assert.equal(v.feuilles[F.FE_U], 12.5);
  assert.equal(v.additionFantome[F.AF_SURPLUS], 5.5);
  assert.equal(v.tableauBord[F.TB_VERROU], 1500);
});

test('I0 : territoireDe et contactDe (champs 20, 21 et 34)', () => {
  const v = creerLecteur().lire(trame());
  assert.equal(territoireDe(v, id(2, 2)), 1); assert.equal(territoireDe(v, id(7, 3)), 2); assert.equal(territoireDe(v, id(4, 4)), 0);
  assert.equal(territoireDe(v, 0), 255); assert.equal(territoireDe(v, -1), -1); assert.equal(territoireDe(v, N), -1); assert.equal(territoireDe(v, 2.5), -1);
  const perd = contactDe(v, id(3, 1));
  assert.deepEqual(perd, { etat: 1, tombe: 4, tenue: 1.25, pression: 2.5, ligne: 0 });
  assert.deepEqual(contactDe(v, id(6, 1)), { etat: 2, tombe: 0, tenue: 0.5, pression: 0.25, ligne: 1 }, '255 : au contact sans perte');
  assert.deepEqual(contactDe(v, id(4, 4)), { etat: 0, tombe: 0, tenue: 0, pression: 0, ligne: -1 });
  const s = { etat: 9, tombe: 9, tenue: 9, pression: 9, ligne: 9 };
  assert.equal(contactDe(v, id(3, 1), s), s); assert.equal(s.tombe, 4);
  assert.equal(contactDe(v, -3, s), s); assert.equal(s.etat, 0);
});

test('I0 : epinglesRivales (champ 24), avec le décompte du télégraphe', () => {
  const v = creerLecteur().lire(trame());
  const e = epinglesRivales(v);
  assert.equal(e.n, 2);
  assert.deepEqual(e.lignes.slice(0, 2), [
    { org: 2, genre: F.GENRES_INTENTION.morsure, x: 3, y: 2, cible: 1, tEffet: 1260, decompte: 60 },
    { org: 2, genre: F.GENRES_INTENTION.appelGisement, x: 8, y: 3, cible: 0, tEffet: -1, decompte: -1 },
  ]);
  const o = e.lignes[0];
  assert.equal(epinglesRivales(v, e), e, 'la sortie est rendue'); assert.equal(e.lignes[0], o, 'mêmes objets');
  const vide = creerLecteur().lire(fabriquerTrame({ carte: CARTE }));
  assert.equal(epinglesRivales(vide, e).n, 0);
});

test('I0 : feuilleRivale (champs 23 et 25)', () => {
  const v = creerLecteur().lire(trame());
  const f = feuilleRivale(v, 2);
  assert.deepEqual(f, {
    org: 2, souche: 2, periode: 54, phase: 1100, alleles: 5, humeur: -3, vivant: true, epargnee: false, devoree: false, aMerci: true,
    cellules: 6, matiere: 4.25, tresor: 3.5, pulsions: [1.5, 2.25, -0.5, 4, 0.75], genre: F.GENRES_INTENTION.morsure, x: 3, y: 2, U: 12.5, prix: 3,
  });
  assert.equal(feuilleRivale(v, 3), null, 'souche jamais vue : ligne à −1');
  assert.equal(feuilleRivale(v, 1), null, 'le joueur n\'a pas de feuille de rivale');
  assert.equal(feuilleRivale(v, 5), null);
  const s = feuilleRivale(v, 2, {}), p = s.pulsions;
  assert.equal(feuilleRivale(v, 2, s), s); assert.equal(s.pulsions, p, 'les pulsions sont réécrites dans le même tableau');
});

test('I0 : observateurDe (champ 26)', () => {
  const v = creerLecteur().lire(trame());
  const o = observateurDe(v);
  assert.deepEqual({ ...o, annonces: undefined }, { points: 7, niveau: 1, plafond: 12, finRonde: 1799, part: 0.24, extraction: 3.5, gains: 4, vigilance: 8, n: 2, annonces: undefined });
  assert.deepEqual(o.annonces.slice(0, 2), [
    { genre: 2, tAnnonce: 1799, tEffet: 3599, fin: 4199, cible: 3, cx: 0, cy: 0, n: 0, cellules: [-1, -1, -1], etat: 0, decompte: 2399 },
    { genre: 1, tAnnonce: 1799, tEffet: 3599, fin: 3599, cible: 17, cx: 5, cy: 4, n: 3, cellules: [41, 42, 51], etat: 2, decompte: 2399 },
  ]);
  const s = observateurDe(v, o);
  assert.equal(s, o);
});

test('I0 : poussees, cicatrices et mercis (champs 27 et 28)', () => {
  const v = creerLecteur().lire(trame());
  const p = poussees(v);
  assert.equal(p.n, 1); assert.deepEqual(p.lignes[0], { org: 1, coeur: 0, epingle: 3, reste: 32.5, fin: 1300 });
  const c = cicatrices(v);
  assert.equal(c.n, 2); assert.deepEqual(c.lignes.slice(0, 2), [{ x: 4, y: 5, rayon: 3, fin: 1560 }, { x: 7, y: 6, rayon: 3, fin: 1800 }]);
  const m = mercis(v);
  assert.equal(m.n, 1); assert.deepEqual(m.lignes[0], { org: 2, coeur: 0, fin: 1380, attaquant: 1, decompte: 180 });
  assert.equal(poussees(v, p), p); assert.equal(cicatrices(v, c), c); assert.equal(mercis(v, m), m);
});

test('I0 : structuresAutres (champ 32)', () => {
  const v = creerLecteur().lire(trame());
  const s = structuresAutres(v);
  assert.equal(s.n, 1);
  assert.deepEqual(s.lignes[0], { org: 2, numero: 9, t: F.TYPES_STRUCTURE.pont, c: 0, x: 7, y: 2, sursis: false, longueur: 6, nx: 0, ny: 1, gisements: 5, cellules: 14 });
  assert.equal(structuresAutres(v, s), s);
});

test('I0 : piocheDe et marquesDe (champs 30 et 33)', () => {
  const v = creerLecteur().lire(trame());
  const p = piocheDe(v);
  assert.equal(p.etat, 1); assert.equal(p.nombre, 4); assert.equal(p.focus, 2);
  assert.deepEqual(p.cartes.slice(0, 4), [{ locus: 0, allele: 1, greffe: 0 }, { locus: 1, allele: 2, greffe: 0 }, { locus: 2, allele: 0, greffe: 0 }, { locus: 3, allele: 1, greffe: 1 }]);
  // (refondu au lot I3, décision 97 e du J3 : l'attente porte aussi greffe et case, 0 et −1 pour un allèle ; forme d'avant :
  // assert.deepEqual(p.attente, { locus: 0, allele: 1 });)
  assert.deepEqual(p.attente, { locus: 0, allele: 1, greffe: 0, case: -1 });
  assert.deepEqual(p.apercus, [0.25, 0.1, 0.3, 0.05, 0, 0, 0.5, 0.5, 0.2, 0.2].map(f32));
  assert.equal(p.progression, 0.375); assert.equal(p.perte, f32(0.42));
  assert.equal(piocheDe(v, p), p);
  const sans = piocheDe(creerLecteur().lire(fabriquerTrame({ carte: CARTE, j2: { pioche: [[0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -1, -1, -1]] } })));
  assert.equal(sans.etat, 0); assert.equal(sans.attente, null);
  const m = marquesDe(v);
  assert.deepEqual(m, { lieu: [0, 2, 0, 1, 0, 0, 0], campagne: [1, 3, 1, 2, 0, 0, 0], profil: [0.1, 0.4, 0.2, 0.15, 0.1, 0.05].map(f32) });
  assert.equal(marquesDe(v, m), m);
});
