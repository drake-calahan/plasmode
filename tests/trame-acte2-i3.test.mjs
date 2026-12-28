// J3-85 (champs 40 et 41), lot I3 (cahier du jalon 3, partie 5 § 10.A ; partie 3 § 5.4 ; partie 2 § 5.4), et la
// décision 97 (e) du J3 (trame d'une greffe) :
// - colonnes du champ 41 nommées dans trame-format.js (SG_*), avec les codes des vocations, des états et des drapeaux,
//   égaux à ceux de la logique (organes/sites-organe.js) ;
// - fabrique → lecteur : chaque valeur des champs 40 (Uint8 par cellule) et 41 (Int32 32 × 16) relue égale la valeur
//   écrite ; vue-ecran.js en tire siteDe (une ligne du champ 41 en clair, null pour une ligne vide : −1 en colonne piste et
//   0 ailleurs ; un site fabriqué sans piste a −1 en colonne piste mais sa place non nulle) et iotaDe (ι = octet / 255) ;
// - une trame écrite par la logique sur scenePhage (le Phage et un Sphincter fermé, fabriqué) est relue et comparée au
//   monde ;
// - décision 97 (e) : l'événement expression d'une greffe écrit a2 = 8 + case, a3 = numéro de la greffe (−1, −1 avant) ;
//   le champ 30 écrit l'attente d'une greffe de même (PI_LOCUS_ATTENTE = 8 + case, PI_ALLELE_ATTENTE = numéro) ;
// - partie 3 § 5.4 : « une carte est présente si locus ≥ 0 ou greffe > 0 » — le nombre de cartes du champ 30 compte les
//   cartes greffe (il ne comptait que locus ≥ 0).
// Aucun lieu de l'acte II n'est livré : les parties réelles sont des scènes (scenePhage, sceneReference à l'acte II).
import test from 'node:test';
import assert from 'node:assert/strict';
import * as F from '../src/logique/trame-format.js';
import { avancer } from '../src/logique/monde.js';
import { scenePhage, sceneReference } from '../src/logique/scenes.js';
import { installerLieu } from '../src/logique/lieux/regle.js';
import { offrirGreffe } from '../src/logique/evolution/expression.js';
import { acquerir } from '../src/logique/evolution/acquis.js';
import { creerEcrivain, ecrireTrame } from '../src/logique/trame.js';
import { VOCATIONS, ETATS_SITE, DR_FERME, DR_SOIN, DR_TROISIEME, SITES_MAX, MATURITE_MUR, lireSite } from '../src/logique/organes/sites-organe.js';
import { creerLecteur } from '../src/interface/lecteur-trame.js';
import * as VUE from '../src/interface/vue-ecran.js';
import { fabriquerTrame } from './aides/fabrique-trame.mjs';

const CARTE = [
  '##########',
  '#1111....#',
  '#1111..22#',
  '#11.....2#',
  '#........#',
  '##########',
];
const W = 10, H = 6, N = W * H;
const IOTA = (x, y, i) => (7 * i + 3) % 256;
const SITES = [
  [12, 3, 2, 2, 10, 0, 1, 0, 1, 2, 0, 950, 620, 0, 1500, 4 | 2],
  null,
  [-1, 11, 3, 1, 10, 2, 3, 875, 0, 0, 0, 0, 0, 0, -1, 1],
  [7, 8, 1, 3, 4, 0, 0, 0, 3, 1, 6, 999, 950, 920, -1, 4],
];

test('J3-85 (41) : les colonnes du champ 41 sont nommées (SG_*), codes des vocations, états, drapeaux et maturité égaux à la logique', () => {
  assert.deepEqual([F.SG_PISTE, F.SG_TYPE, F.SG_X, F.SG_Y, F.SG_MATURITE, F.SG_VOCATION, F.SG_ETAT, F.SG_CONSTRUIT, F.SG_CARTES, F.SG_SCORES, F.SG_VERROU, F.SG_DRAPEAUX, F.SG_LARGEUR, F.SG_LIGNES],
    [0, 1, 2, 3, 4, 5, 6, 7, 8, 11, 14, 15, 16, 32]);
  assert.equal(F.SG_LIGNES, SITES_MAX);
  assert.deepEqual({ ...F.VOCATIONS_SITE }, { ...VOCATIONS });
  assert.deepEqual({ ...F.ETATS_SITE }, { ...ETATS_SITE });
  assert.deepEqual([F.SG_FERME, F.SG_SOIN, F.SG_TROISIEME], [DR_FERME, DR_SOIN, DR_TROISIEME]);
  assert.equal(F.SG_MATURITE_MUR, MATURITE_MUR);
  assert.equal(F.PH_ECHELLE, 255);
  assert.equal(F.CASE_GREFFE, 8);
  assert.deepEqual([F.PI_FERMEE, F.PI_OUVERTE, F.PI_CHOISIE, F.PI_PASSABLE], [0, 1, 2, 3]);
});

test('J3-85 (40, 41) : fabrique → lecteur, chaque valeur relue égale la valeur écrite ; siteDe (null sur une ligne vide) et iotaDe', () => {
  const t = fabriquerTrame({ carte: CARTE, tic: 777, revele: true, j3: { phage: IOTA, sitesOrgane: SITES } });
  const v = creerLecteur().lire(t);
  assert.ok(v.phage instanceof Uint8Array && v.sitesOrgane instanceof Int32Array);
  for (let i = 0; i < N; i++) {
    const x = i % W, y = (i - x) / W;
    assert.equal(v.phage[i], IOTA(x, y, i), `cellule ${i}`);
    assert.equal(VUE.iotaDe(v, i), IOTA(x, y, i) / 255);
  }
  assert.equal(VUE.iotaDe(v, -1), 0); assert.equal(VUE.iotaDe(v, N), 0);
  for (let r = 0; r < F.SG_LIGNES; r++) {
    const l = SITES[r] ?? [-1, ...new Array(15).fill(0)];
    assert.deepEqual(Array.from(v.sitesOrgane.subarray(16 * r, 16 * r + 16)), l, `ligne ${r}`);
    const s = VUE.siteDe(v, r);
    if (SITES[r] === undefined || SITES[r] === null) { assert.equal(s, null, `ligne ${r} vide`); continue; }
    assert.deepEqual({ ...s, cartes: [...s.cartes], scores: [...s.scores] }, {
      rang: r, piste: l[0], type: l[1], x: l[2], y: l[3], maturite: l[4], vocation: l[5], etat: l[6], construit: l[7],
      cartes: [l[8], l[9], l[10]].filter(c => c > 0), scores: [l[11], l[12], l[13]].slice(0, [l[8], l[9], l[10]].filter(c => c > 0).length),
      finVerrou: l[14], ferme: (l[15] & 1) !== 0, soin: (l[15] & 2) !== 0, troisieme: (l[15] & 4) !== 0,
    }, `ligne ${r}`);
  }
  assert.equal(VUE.siteDe(v, -1), null); assert.equal(VUE.siteDe(v, 32), null);
  // la sortie passée est remplie et rendue
  const sortie = {};
  assert.equal(VUE.siteDe(v, 0, sortie), sortie);
  assert.equal(sortie.piste, 12);
});

test('J3-85 (40, 41) : une trame de la logique (scenePhage, Sphincter fermé fabriqué, 120 tics) est relue et comparée au monde', () => {
  const { monde, org } = scenePhage({ graine: 1, sphincter: true });
  for (let t = 0; t < 120; t++) { avancer(monde); monde.evenements.length = 0; }
  const tampon = new ArrayBuffer(F.tailleTrame(monde.L, monde.H)), E = creerEcrivain(monde, [tampon]);
  ecrireTrame(E, 0);
  const v = creerLecteur().lire(tampon);
  let infectees = 0;
  for (let i = 0; i < monde.N; i++) {
    const vue = org.revele[i] !== 0 && monde.proprio[i] !== 0, attendu = vue ? Math.round(255 * monde.iota[i]) / 255 : 0;
    assert.equal(VUE.iotaDe(v, i), attendu, `cellule ${i}`);
    if (attendu > 0) infectees++;
  }
  assert.ok(infectees > 0, 'des cellules infectées');
  let sites = 0;
  for (let r = 0; r < F.SG_LIGNES; r++) {
    const s = VUE.siteDe(v, r), l = lireSite(org, r);
    if (!l.occupe) { assert.equal(s, null, `ligne ${r}`); continue; }
    sites++;
    assert.ok(s !== null, `ligne ${r} : le site fabriqué (piste −1) est lu`);
    assert.deepEqual([s.piste, s.type, s.x, s.y, s.maturite, s.vocation, s.etat, s.construit, s.ferme, s.soin],
      [l.piste, l.type, l.x, l.y, l.maturite, VOCATIONS[l.vocation], l.etat, l.construit, l.ferme, l.soin], `ligne ${r}`);
    assert.equal(s.vocation, VOCATIONS.sphincter); assert.equal(s.etat, ETATS_SITE.actif); assert.equal(s.ferme, true);
  }
  assert.equal(sites, 1);
});

// la scène de référence à l'acte II, sous un lieu d'essai (comme tests/greffes.test.mjs)
function mondeActe2() {
  const { monde, org } = sceneReference({ graine: 7, bruitLongueur: 0.15 });
  monde.etat.acte = 2;
  installerLieu(monde, { nom: 'essai', fin: null, objectif: null });
  return { monde, org };
}

test('décision 97 (e) : l\'attente d\'une greffe au champ 30 (8 + case, numéro) et l\'événement expression (a2 = 8 + case, a3 = numéro)', () => {
  const { monde, org } = mondeActe2();
  const tampon = new ArrayBuffer(F.tailleTrame(monde.L, monde.H)), E = creerEcrivain(monde, [tampon]), lecteur = creerLecteur();
  // le Trésor gonflé (2), offert : il attend, gratuit, dans la première case libre (0)
  offrirGreffe(monde, 1, 2);
  assert.deepEqual(org.etatJ2.expressionEnAttente && [org.etatJ2.expressionEnAttente.greffe, org.etatJ2.expressionEnAttente.case], [2, 0]);
  avancer(monde); ecrireTrame(E, 0);
  let v = lecteur.lire(tampon);
  assert.deepEqual([v.pioche[F.PI_LOCUS_ATTENTE], v.pioche[F.PI_ALLELE_ATTENTE]], [F.CASE_GREFFE + 0, 2], 'champ 30 : 8 + case, numéro');
  const p = VUE.piocheDe(v);
  assert.deepEqual({ ...p.attente }, { locus: 8, allele: 2, greffe: 2, case: 0 });
  // l'expression, à une fin de pouls : l'événement porte 8 + case et le numéro
  let vu = null;
  for (let t = 0; t < 240 && vu === null; t++) {
    avancer(monde); ecrireTrame(E, 0); v = lecteur.lire(tampon);
    for (let r = 0; r < F.EV_LIGNES; r++) {
      const b = r * F.EV_LARGEUR;
      if (v.evenements[b + F.EV_TYPE] === F.EVENEMENTS.expression) vu = [v.evenements[b + F.EV_A1], v.evenements[b + F.EV_A2], v.evenements[b + F.EV_A3]];
    }
  }
  assert.deepEqual(vu, [1, F.CASE_GREFFE + 0, 2], 'événement expression : org, 8 + case, numéro');
  assert.deepEqual([...org.greffes], [2, 0]);
  // une seconde greffe, dans la case 1
  acquerir(org, { greffe: 3 });
  offrirGreffe(monde, 1, 3);
  avancer(monde); ecrireTrame(E, 0); v = lecteur.lire(tampon);
  assert.deepEqual([v.pioche[F.PI_LOCUS_ATTENTE], v.pioche[F.PI_ALLELE_ATTENTE]], [F.CASE_GREFFE + 1, 3]);
  // un allèle en attente garde son écriture (locus, allèle) ; sans attente, −1, −1
  org.etatJ2.expressionEnAttente = { locus: 2, allele: 1 };
  avancer(monde); ecrireTrame(E, 0); v = lecteur.lire(tampon);
  assert.deepEqual([v.pioche[F.PI_LOCUS_ATTENTE], v.pioche[F.PI_ALLELE_ATTENTE]], [2, 1]);
  assert.deepEqual({ ...VUE.piocheDe(v).attente }, { locus: 2, allele: 1, greffe: 0, case: -1 });
  org.etatJ2.expressionEnAttente = null;
  avancer(monde); ecrireTrame(E, 0); v = lecteur.lire(tampon);
  assert.deepEqual([v.pioche[F.PI_LOCUS_ATTENTE], v.pioche[F.PI_ALLELE_ATTENTE]], [-1, -1]);
  assert.equal(VUE.piocheDe(v).attente, null);
});

test('partie 3 § 5.4 : le nombre de cartes du champ 30 compte les cartes greffe (locus −1, allèle −1, greffe = numéro)', () => {
  const { monde } = mondeActe2();
  const Pi = monde.etatJ2.pioche;
  Pi.cartes[0].locus = 2; Pi.cartes[0].allele = 1; Pi.cartes[0].greffe = 0;
  Pi.cartes[1].locus = -1; Pi.cartes[1].allele = -1; Pi.cartes[1].greffe = 3;
  Pi.cartes[2].locus = 5; Pi.cartes[2].allele = 2; Pi.cartes[2].greffe = 0;
  for (let k = 3; k < Pi.cartes.length; k++) { Pi.cartes[k].locus = -1; Pi.cartes[k].allele = -1; Pi.cartes[k].greffe = 0; }
  Pi.etat = 1;
  const tampon = new ArrayBuffer(F.tailleTrame(monde.L, monde.H)), E = creerEcrivain(monde, [tampon]);
  avancer(monde); ecrireTrame(E, 0);
  const v = creerLecteur().lire(tampon), p = VUE.piocheDe(v);
  assert.equal(v.pioche[F.PI_NOMBRE], 3, 'trois cartes, dont une greffe');
  assert.deepEqual(p.cartes.slice(0, 3).map(c => [c.locus, c.allele, c.greffe]), [[2, 1, 0], [-1, -1, 3], [5, 2, 0]]);
});
