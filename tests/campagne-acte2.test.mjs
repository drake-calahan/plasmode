// J3-63 (cahier du jalon 3, partie 4 § 4) : la campagne de l'acte II. Lot L1 : le squelette, sur six lieux factices de
// l'acte II (fabriqués sur la maille d'Éveil, comme tests/lieux-acte2.test.mjs) ; L8 rejoue ces points avec les six lieux
// livrés. Sept points :
//   (1) l'ordre des 10 lieux et les rangs ;
//   (2) depuis un état porté fabriqué de fin de La lampe, et non joué, l'entrée dans Carmin garde le génome, l'expression en
//       attente, les marques, le profil, Azur et devoresAPorter ;
//   (3) les champs neufs passent d'un lieu au suivant : rivales[souche], lampeEvitee, fievre, habSel, marquesDepuisPioche ;
//   (4) le Lichen de Trois cœurs reçoit l'Humeur de Mer de sel, bornée ; Azur et Carmin de L'étau reçoivent les leurs ; une
//       rivale dévorée revient à 0 ;
//   (5) chaque lieu part de sa goutte de 40, de 3 jetons et d'un trésor 0 en S et en P (décision 5) ;
//   (6) une défaite n'avance pas, et [Rejouer] rend l'empreinte du tic 0 de la première entrée ;
//   (7) le bloc de sauvegarde fait l'aller-retour avec les champs neufs, et relit un bloc du J2.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  LIEUX_ACTE_I, LIEUX_ACTE_II, LIEUX_CAMPAGNE, creerCampagne, partieDuLieu, finirLieu, rejouer, graineDuLieu,
  ecrireBlocCampagne, TAILLE_BLOC_CAMPAGNE, ecrireBlocCampagneII, lireBlocCampagneII, TAILLE_BLOC_CAMPAGNE_II,
} from '../src/jeu/campagne.js';
import * as CAMPAGNE from '../src/jeu/campagne.js';
import { avancerPartie, etatPartie, empreintePartie, mondeDe, instantanePartie } from '../src/jeu/partie.js';
import { sansS1 } from '../tools/moteurs/lieux-s1.js';

const lireJSON = nom => JSON.parse(readFileSync(new URL(`../src/logique/lieux/${nom}.json`, import.meta.url), 'utf8'));
const copie = o => JSON.parse(JSON.stringify(o));

const LABORANTIN = {
  type: 'laborantin', plafond: 3, seuilNiveau: 6,
  lampe: { fu10: 40, duree: 720, octants: 2, absorption10: 0 },
  sel: { rayon: 12, duree: 1800 },
  antibiotique: { rayon: 20, duree: 1800, perte10: 30 },
};
const NOTIONS_RIVALE = ['appel', 'cran', 'poussee', 'coupe', 'morsure', 'rendre', 'traiter', 'retenue'];
const rivale = (souche, numero, x, gisementSous, humeur) => ({
  souche, numero, depart: { x, y: 52 }, goutte: 40, gisementSous, jetons: 3, humeur, genome: 'sauvage', notions: NOTIONS_RIVALE,
});

// Un lieu factice de l'acte II, de nom et de rang donnés, avec ses rivales (souche 2 Azur, 3 Carmin, 4 Lichen)
function lieuFactice(nom, rang, rivales) {
  const d = sansS1(lireJSON('eveil'));  // (S1 : un lieu de l'acte II fabriqué, sans les données S1 d'Éveil)
  d.nom = nom; d.rang = rang; d.acte = 2; d.nutriments = 2; d.refLieu = 300; d.succession = false;
  d.gisements.push({ numero: 5, x: 30, y: 52, rayon: 2, richesse10: 15, odorat: 6, colonie: { capacite: 120, taux1000: 150 } });
  d.gisements.push({ numero: 6, x: 86, y: 52, rayon: 2, parCellule: 40, richesse10: 15, odorat: 6 });
  d.gisements.push({ numero: 7, x: 70, y: 80, rayon: 2, parCellule: 40, richesse10: 15, odorat: 6 });
  d.notions = ['appel', 'cran', 'poussee', 'coupe', 'morsure', 'traiter', 'curiosite', 'retenue'];
  d.aides = ['rendre', 'garde', 'exprimer'];
  d.lentilles = ['flux', 'solidite', 'besoins'];
  d.rivales = rivales;
  d.fin = 7210;
  d.objectif = { type: 'stock', k: 1, quantite: 100, colonies: 60, a: 7200 };
  d.observateur = copie(LABORANTIN); d.vigilanceDepart = 0;
  d.ambitions = rivales.length > 0 ? [1, 3, 4, 5, 6, 7] : [1, 2, 5, 6, 7];   // (ni Affamer ni Bon voisin sans rivale)
  d.marquesOffertes = [1, 2, 3, 4, 5, 6, 8, 9, 10, 11, 12, 13, 17, 18, 21]; d.pioche = true;
  return d;
}
const RIVALES_FACTICES = {
  carmin: [rivale(3, 2, 86, 6, 2)],
  merdesel: [rivale(4, 2, 86, 6, 1)],
  fievre: [],
  troiscoeurs: [rivale(4, 2, 86, 6, -1)],
  dedale: [],
  etau: [rivale(2, 2, 86, 6, 1), { ...rivale(3, 3, 70, 7, 2), depart: { x: 70, y: 80 } }],
};
// (lot E3 : la taille de la version 1 du bloc de l'acte II, lue par l'espace de noms pour qu'un module sans elle fasse
// échouer les essais un à un, non le fichier)
const TAILLE_BLOC_CAMPAGNE_II_V1 = CAMPAGNE.TAILLE_BLOC_CAMPAGNE_II_V1;
const LIEUX = {
  ...Object.fromEntries(LIEUX_ACTE_I.map(n => [n, lireJSON(n)])),
  ...Object.fromEntries(LIEUX_ACTE_II.map((n, a) => [n, lieuFactice(n, 4 + a, RIVALES_FACTICES[n])])),
};

/** Une issue fabriquée (l'issue posée à la main, comme la règle du lieu la poserait). */
function issue(P, etat, cause) {
  const I = mondeDe(P).etat.lieu.issue;
  I.etat = etat; I.cause = cause; I.tic = mondeDe(P).tic;
}
const tresor = (o, k) => { let s = 0; for (const c of o.etat.coeurs) s += c.tresor[k]; return s; };
const rivaleDe = (m, souche) => m.organismes.find((o, a) => a > 1 && o && o.etatJ2 && o.etatJ2.souche === souche) ?? null;
/** Un état porté fabriqué de fin de La lampe (forme du J2, plus les champs neufs que La lampe et la pioche écrivent). */
const porteFinLampe = () => ({
  genome: [1, 0, 2, 0, 0, 0, 0, 0],
  expressionEnAttente: { locus: 2, allele: 1 },
  marques: [0, 0, 0, 0, 0, 0, 0, 3, 1, 2, 0, 0, 1, 0],
  profil: [4, 2, 1, 3, 5, 0, 1, 1, 0, 2, 1, 0],
  azur: { sort: 'epargnee', humeur: 3 },
  devoresAPorter: 1,
  lampeEvitee: 1,
  marquesDepuisPioche: 4,
});
/** La campagne entrée à Carmin (rang 4) avec un état porté de fin de La lampe. */
function aCarmin(graine = 3, porte = porteFinLampe()) {
  const c = creerCampagne({ graine, lieux: LIEUX });
  c.rang = 4; c.porte = porte;
  return c;
}
/** Pose hab à v sur les cellules du joueur (l'habituation fabriquée d'un lieu non joué). */
function poserHab(m, v) { const o = m.organismes[1]; for (let a = 0; a < o.n; a++) m.hab[o.liste[a]] = v; }

test('J3-63 (1) : l\'ordre des 10 lieux et les rangs (acte I 0 à 3, acte II 4 à 9) ; la graine du lieu reste celle du J2 ; après L\'étau, plus de lieu', () => {
  assert.deepEqual([...LIEUX_ACTE_II], ['carmin', 'merdesel', 'fievre', 'troiscoeurs', 'dedale', 'etau']);
  assert.deepEqual([...LIEUX_CAMPAGNE], [...LIEUX_ACTE_I, ...LIEUX_ACTE_II]);
  assert.equal(LIEUX_CAMPAGNE.length, 10);
  const c = creerCampagne({ graine: 5, lieux: LIEUX }), vus = [];
  for (let r = 0; r < 10; r++) {
    const P = partieDuLieu(c), s = instantanePartie(P);
    vus.push(s.lieu);
    assert.equal(s.graine, graineDuLieu(5, r), `${s.lieu} : graine du lieu de rang ${r}`);
    assert.equal(mondeDe(P).etat.acte, r < 4 ? 1 : 2, `${s.lieu} : acte`);
    issue(P, 'gagne', 'objectif');
    finirLieu(c, P);
    assert.equal(c.rang, r + 1);
  }
  assert.deepEqual(vus, [...LIEUX_CAMPAGNE]);
  assert.equal(partieDuLieu(c), null, 'fin de l\'acte II : plus de lieu (carte de fin d\'acte, partie 5)');
  // sans les données de l'acte II, la campagne du J2 finit à La lampe (rang 4), comme au J2
  const j2 = creerCampagne({ graine: 5, lieux: Object.fromEntries(LIEUX_ACTE_I.map(n => [n, LIEUX[n]])) });
  j2.rang = 4; j2.porte = porteFinLampe();
  assert.equal(partieDuLieu(j2), null);
  // des données au mauvais rang sont refusées
  const faux = creerCampagne({ graine: 5, lieux: { ...LIEUX, carmin: LIEUX.merdesel } });
  faux.rang = 4; faux.porte = porteFinLampe();
  assert.throws(() => partieDuLieu(faux), TypeError);
});

test('J3-63 (2) : depuis un état porté fabriqué de fin de La lampe, non joué, l\'entrée dans Carmin garde génome, expression en attente, marques, profil, Azur et devoresAPorter', () => {
  const c = aCarmin(), P = partieDuLieu(c), m = mondeDe(P), o1 = m.organismes[1], f = porteFinLampe();
  assert.equal(m.tic, 0);
  assert.equal(instantanePartie(P).lieu, 'carmin');
  assert.deepEqual(Array.from(o1.genome), f.genome);
  assert.deepEqual(o1.etatJ2.expressionEnAttente, f.expressionEnAttente);
  assert.deepEqual(Array.from(o1.marques), f.marques);
  assert.deepEqual(Array.from(o1.profil), f.profil);
  assert.equal(m.etatJ2.observateur.devoresAPorter, 1);
  issue(P, 'gagne', 'objectif');
  finirLieu(c, P);
  assert.equal(c.rang, 5);
  assert.deepEqual(c.porte.genome, f.genome);
  assert.deepEqual(c.porte.expressionEnAttente, f.expressionEnAttente);
  assert.deepEqual(c.porte.marques, [0, 0, 0, 0, 0, 0, 0, 3, 1, 2, 0, 0, 1, 0], 'les marques du lieu repartent de 0, celles de la campagne passent');
  assert.deepEqual(c.porte.profil, f.profil);
  assert.deepEqual(c.porte.rivales[2], { sort: 'epargnee', humeur: 3 }, 'Azur, absente de Carmin, passe telle quelle');
  assert.deepEqual(c.porte.azur, { sort: 'epargnee', humeur: 3 }, 'azur (le champ du J2) suit rivales[2]');
  assert.equal(c.porte.devoresAPorter, 1);
  assert.ok(Object.isFrozen(c.porte) && Object.isFrozen(c.porte.rivales) && Object.isFrozen(c.porte.rivales[3]));
});

test('J3-63 (3) : les champs neufs passent d\'un lieu au suivant (rivales[souche], lampeEvitee, fievre, habSel, marquesDepuisPioche)', () => {
  const c = aCarmin(7, { ...porteFinLampe(), fievre: 2 });
  for (let r = 4; r < 10; r++) {
    const P = partieDuLieu(c), m = mondeDe(P), nom = LIEUX_ACTE_II[r - 4], h = (r - 3) / 8;
    poserHab(m, h);
    issue(P, 'gagne', 'objectif');
    finirLieu(c, P);
    const p = c.porte;
    assert.equal(p.lampeEvitee, 1, `${nom} : lampeEvitee`);
    assert.equal(p.fievre, 2, `${nom} : fievre`);
    assert.equal(p.marquesDepuisPioche, 4, `${nom} : marquesDepuisPioche (sans remise à 0 au changement de lieu, partie 3 § 2.5)`);
    assert.equal(p.habSel, Math.fround(h), `${nom} : habSel = habMoyenne à la fin du lieu`);
    assert.deepEqual(Object.keys(p.rivales).sort(), ['2', '3', '4'], `${nom} : rivales par souche`);
    if (r < 5) assert.equal(p.rivales[4], null, `${nom} : le Lichen pas encore rencontré`);
  }
  assert.deepEqual(c.porte.rivales[3], { sort: null, humeur: 2 }, 'Carmin de L\'étau (Humeur de ses données, non touchée)');
  assert.deepEqual(c.porte.rivales[4], { sort: null, humeur: 1 }, 'le Lichen : l\'Humeur 1 de Mer de sel, reçue à Trois cœurs (dont les données disent −1)');
  // sans valeur portée, les champs neufs valent 0 (aucun) à la sortie de Carmin
  const d = aCarmin(7, { ...porteFinLampe(), lampeEvitee: undefined, marquesDepuisPioche: undefined });
  const P = partieDuLieu(d); issue(P, 'gagne', 'objectif'); finirLieu(d, P);
  assert.equal(d.porte.lampeEvitee, 0); assert.equal(d.porte.fievre, 0); assert.equal(d.porte.marquesDepuisPioche, 0);
});

// J3-43 (7) (cahier du J3, partie 3 § 2.5 ; lot E3b) : le compte des pioches passe d'un lieu au suivant de la campagne. Il
// vit dans le monde (monde.etatJ2.pioches, décision 140 c) : l'état porté le pose à l'entrée du lieu, une marque obtenue
// dans le lieu l'augmente, et la fin du lieu porte la valeur du monde. Une pioche due quand le lieu est gagné et qu'une
// expression attend est gardée (décision 140 c) : le compte ≥ 6 passe au lieu suivant.
test('J3-43 (7) : le compte des pioches passe d\'un lieu au suivant (monde, marque du lieu, état porté) ; une pioche due au changement de lieu est gardée', async () => {
  const { evaluerMarques } = await import('../src/logique/evolution/marques.js');
  const c = aCarmin(7);
  let P = partieDuLieu(c), m = mondeDe(P);
  assert.equal(m.etatJ2.pioches.marquesDepuisPioche, 4, 'Carmin : le compte porté de La lampe');
  // une marque à Carmin (fait 6, Morsure ≥ 100 S, à la première fin de pouls de la ronde 2) : 5
  m.organismes[1].etatJ2.evolution.morsure = 100; m.tic = 1859; evaluerMarques(m);
  assert.ok(m.evenements.some(e => e.type === 'marque' && e.fait === 6));
  assert.equal(m.etatJ2.pioches.marquesDepuisPioche, 5);
  issue(P, 'gagne', 'objectif'); finirLieu(c, P);
  assert.equal(c.porte.marquesDepuisPioche, 5, 'la fin de Carmin porte le compte du monde');
  P = partieDuLieu(c); m = mondeDe(P);
  assert.equal(m.etatJ2.pioches.marquesDepuisPioche, 5, 'Mer de sel le reçoit');
  // due (7) à la fin du lieu (la victoire posée à la main n'ouvre rien) : portée telle quelle, aucune pioche ouverte au
  // tic 0 du lieu suivant (elle s'ouvrira à la fin du premier pouls libre : tests/pioche-acte2.test.mjs, J3-43 (2))
  m.etatJ2.pioches.marquesDepuisPioche = 7;
  issue(P, 'gagne', 'objectif'); finirLieu(c, P);
  assert.equal(c.porte.marquesDepuisPioche, 7);
  P = partieDuLieu(c); m = mondeDe(P);
  assert.equal(m.etatJ2.pioches.marquesDepuisPioche, 7, 'La fièvre la reçoit due');
  assert.equal(m.etatJ2.pioche.etat, 0);
  // le bloc de sauvegarde la garde (octet 67)
  const vue = new DataView(new ArrayBuffer(TAILLE_BLOC_CAMPAGNE_II));
  ecrireBlocCampagneII(c, vue, 0);
  assert.equal(lireBlocCampagneII(vue, 0).porte.marquesDepuisPioche, 7);
});

test('J3-63 (4) : le Lichen de Trois cœurs reçoit l\'Humeur de Mer de sel, bornée à [−5 ; +5] ; Azur et Carmin de L\'étau reçoivent les leurs ; une rivale dévorée revient à 0', () => {
  for (const [hMer, attendu] of [[9, 5], [-8, -5], [3, 3]]) {
    const c = aCarmin(11);
    // Carmin : Humeur 4, puis dévorée (cellules à 0, touchée, un dévoré à porter) ; une seconde campagne la garde vivante
    let P = partieDuLieu(c), m = mondeDe(P);
    const ca = rivaleDe(m, 3);
    ca.humeur[0] = 4;
    issue(P, 'gagne', 'objectif'); finirLieu(c, P);
    assert.deepEqual(c.porte.rivales[3], { sort: null, humeur: 4 }, 'Carmin vivante : son Humeur');
    // Mer de sel : le Lichen à hMer
    P = partieDuLieu(c); m = mondeDe(P);
    rivaleDe(m, 4).humeur[0] = hMer;
    issue(P, 'gagne', 'objectif'); finirLieu(c, P);
    assert.deepEqual(c.porte.rivales[4], { sort: null, humeur: attendu }, `Mer de sel : ${hMer} borné à ${attendu}`);
    P = partieDuLieu(c); issue(P, 'gagne', 'objectif'); finirLieu(c, P);   // La fièvre, sans rivale
    P = partieDuLieu(c); m = mondeDe(P);
    assert.equal(rivaleDe(m, 4).humeur[0], attendu, 'le Lichen de Trois cœurs reçoit l\'Humeur de Mer de sel');
    issue(P, 'gagne', 'objectif'); finirLieu(c, P);
    P = partieDuLieu(c); issue(P, 'gagne', 'objectif'); finirLieu(c, P);   // Le dédale
    P = partieDuLieu(c); m = mondeDe(P);
    assert.equal(instantanePartie(P).lieu, 'etau');
    const az = rivaleDe(m, 2), cb = rivaleDe(m, 3);
    assert.equal(az.humeur[0], 3, 'Azur de L\'étau : l\'Humeur portée depuis Premier contact');
    assert.equal(az.etatJ2.epargnee, true, 'Azur épargnée le reste');
    assert.equal(cb.humeur[0], 4, 'Carmin de L\'étau : l\'Humeur portée depuis Carmin');
  }
  // une rivale dévorée revient à 0 : Carmin dévorée à Carmin, son Humeur 4 n'arrive pas à L'étau (ses données disent 2)
  const c = aCarmin(13);
  let P = partieDuLieu(c), m = mondeDe(P);
  const ca = rivaleDe(m, 3);
  ca.humeur[0] = 4; ca.n = 0; ca.etatJ2.touchees = 1; m.etatJ2.observateur.devoresAPorter = 2;
  issue(P, 'gagne', 'objectif'); finirLieu(c, P);
  assert.deepEqual(c.porte.rivales[3], { sort: 'devoree', humeur: 0 }, 'dévorée : Humeur 0');
  for (let r = 5; r < 9; r++) { P = partieDuLieu(c); issue(P, 'gagne', 'objectif'); finirLieu(c, P); }
  m = mondeDe(partieDuLieu(c));
  assert.equal(rivaleDe(m, 3).humeur[0], 0, 'Carmin de L\'étau : Humeur 0');
});

test('J3-63 (5) : chaque lieu de l\'acte II part de sa goutte de 40, de 3 jetons libres et d\'un trésor 0 en S et en P, état porté ou non', () => {
  for (let r = 4; r < 10; r++) for (const porte of [null, porteFinLampe()]) {
    const c = creerCampagne({ graine: 2, lieux: LIEUX });
    c.rang = r; c.porte = porte;
    const P = partieDuLieu(c), m = mondeDe(P), o1 = m.organismes[1], nom = LIEUX_CAMPAGNE[r];
    assert.equal(m.tic, 0, nom);
    assert.equal(o1.n, 40, `${nom} : goutte`);
    assert.equal(tresor(o1, 0), 0, `${nom} : trésor S`);
    assert.equal(tresor(o1, 1), 0, `${nom} : trésor P`);
    assert.equal(o1.etat.jetons.length, 3, `${nom} : 3 jetons`);
    assert.ok(o1.etat.jetons.every(j => j.etat === 0), `${nom} : jetons libres`);
    assert.equal(etatPartie(P).etat, 'enCours');
  }
});

test('J3-63 (6) : une défaite n\'avance pas ; [Rejouer] rend l\'empreinte du tic 0 de la première entrée', () => {
  const c = aCarmin(4), porte0 = c.porte;
  const P = partieDuLieu(c), e0 = empreintePartie(P);
  avancerPartie(P, 30);
  assert.notEqual(empreintePartie(P), e0);
  assert.throws(() => finirLieu(c, P), RangeError, 'partie en cours');
  issue(P, 'perdu', 'plusDeCellule');
  finirLieu(c, P);
  assert.equal(c.rang, 4, 'une défaite n\'avance pas');
  assert.equal(c.essais, 1);
  assert.equal(c.porte, porte0, 'l\'état porté ne change pas');
  const R = rejouer(c);
  assert.equal(mondeDe(R).tic, 0);
  assert.equal(empreintePartie(R), e0, '[Rejouer] : l\'empreinte du tic 0 de la première entrée');
  avancerPartie(R, 10); issue(R, 'perdu', 'finDatee'); finirLieu(c, R);
  assert.equal(c.essais, 2);
  assert.equal(empreintePartie(rejouer(c)), e0);
});

test('J3-63 (7) : le bloc de campagne de l\'acte II fait l\'aller-retour avec les champs neufs, et relit un bloc du J2', () => {
  // (refondu au lot E3, décision 97 d : la forme d'avant était
  //   assert.equal(TAILLE_BLOC_CAMPAGNE_II, TAILLE_BLOC_CAMPAGNE + 14, 'le bloc du J2 (58 octets), puis 14 octets (version,
  //   trois rivales, lampeEvitee, fievre, marquesDepuisPioche, habSel Float32)') ;
  // ces 14 octets sont la version 1, TAILLE_BLOC_CAMPAGNE_II_V1 ; la version 2 en ajoute 7, essai « E3, décision 97 (d) »)
  assert.equal(TAILLE_BLOC_CAMPAGNE_II_V1, TAILLE_BLOC_CAMPAGNE + 14, 'le bloc du J2 (58 octets), puis 14 octets (version, trois rivales, lampeEvitee, fievre, marquesDepuisPioche, habSel Float32)');
  assert.equal(TAILLE_BLOC_CAMPAGNE_II, TAILLE_BLOC_CAMPAGNE_II_V1 + 7, 'version 2 : 7 octets de plus');
  // une campagne jouée jusqu'à L'étau (rang 9), avec des valeurs fabriquées dans chaque champ neuf
  const c = aCarmin(0xA1B2C3D4, { ...porteFinLampe(), fievre: 1 });
  for (let r = 4; r < 9; r++) {
    const P = partieDuLieu(c), m = mondeDe(P);
    if (r === 4) rivaleDe(m, 3).humeur[0] = -3;
    if (r === 5) rivaleDe(m, 4).humeur[0] = 4;
    poserHab(m, 0.375);
    issue(P, 'gagne', 'objectif'); finirLieu(c, P);
  }
  c.essais = 513;
  assert.equal(c.rang, 9);
  const buf = new ArrayBuffer(TAILLE_BLOC_CAMPAGNE_II + 20), u = new Uint8Array(buf);
  u.fill(0xEE);
  const vue = new DataView(buf);
  assert.equal(ecrireBlocCampagneII(c, vue, 10), 10 + TAILLE_BLOC_CAMPAGNE_II, 'rend la fin du bloc');
  assert.ok(u.subarray(0, 10).every(x => x === 0xEE) && u.subarray(10 + TAILLE_BLOC_CAMPAGNE_II).every(x => x === 0xEE), 'rien hors du bloc');
  const r = lireBlocCampagneII(vue, 10, { lieux: LIEUX });
  assert.deepEqual({ ...r, porte: null }, { ...c, porte: null });
  assert.deepEqual(JSON.parse(JSON.stringify(r.porte)), JSON.parse(JSON.stringify(c.porte)));
  assert.deepEqual(r.porte.rivales[3], { sort: null, humeur: -3 });
  assert.deepEqual(r.porte.rivales[4], { sort: null, humeur: 4 });
  assert.equal(r.porte.habSel, 0.375);
  assert.equal(r.porte.fievre, 1); assert.equal(r.porte.lampeEvitee, 1); assert.equal(r.porte.marquesDepuisPioche, 4);
  assert.equal(empreintePartie(partieDuLieu(r)), empreintePartie(partieDuLieu(c)), 'la campagne relue rend la même partie');
  // tous les sorts (aucun, dévorée, épargnée, éteinte, fusionnée) font l'aller-retour, et « jamais rencontrée » (null)
  { const d = { ...c, porte: { ...c.porte, rivales: { ...c.porte.rivales, 3: null } } };
    ecrireBlocCampagneII(d, vue, 0); assert.equal(lireBlocCampagneII(vue, 0).porte.rivales[3], null, 'jamais rencontrée'); }
  for (const sort of [null, 'devoree', 'epargnee', 'eteinte', 'fusionnee']) {
    const h = sort === 'devoree' || sort === 'fusionnee' ? 0 : -5;
    const d = { ...c, porte: { ...c.porte, rivales: { ...c.porte.rivales, 4: { sort, humeur: h } } } };
    ecrireBlocCampagneII(d, vue, 0);
    assert.deepEqual(lireBlocCampagneII(vue, 0).porte.rivales[4], { sort, humeur: h }, `sort ${sort}`);
  }
  // un bloc du J2 (58 octets) se relit : Azur depuis le sort et l'Humeur du J2 (rencontrée dès le rang 3), les autres
  // rivales jamais rencontrées (null), les champs neufs à 0
  const j2 = creerCampagne({ graine: 77, lieux: LIEUX });
  j2.rang = 4; j2.essais = 2;
  j2.porte = { ...porteFinLampe(), azur: { sort: 'devoree', humeur: -2 } };
  delete j2.porte.lampeEvitee; delete j2.porte.marquesDepuisPioche;
  const v2 = new DataView(new ArrayBuffer(TAILLE_BLOC_CAMPAGNE));
  ecrireBlocCampagne(j2, v2, 0);
  const r2 = lireBlocCampagneII(v2, 0, { lieux: LIEUX });
  assert.deepEqual([r2.rang, r2.graine, r2.essais], [4, 77, 2]);
  assert.deepEqual(r2.porte.azur, { sort: 'devoree', humeur: -2 });
  assert.deepEqual(r2.porte.rivales[2], { sort: 'devoree', humeur: -2 });
  assert.equal(r2.porte.rivales[3], null, 'Carmin jamais rencontrée');
  assert.equal(r2.porte.rivales[4], null, 'le Lichen jamais rencontré');
  assert.deepEqual([r2.porte.lampeEvitee, r2.porte.fievre, r2.porte.habSel, r2.porte.marquesDepuisPioche], [0, 0, 0, 0]);
  assert.deepEqual(r2.porte.genome, porteFinLampe().genome);
  assert.equal(instantanePartie(partieDuLieu(r2)).lieu, 'carmin', 'la campagne du J2 relue entre dans Carmin');
  // un bloc faux est refusé : rang au-delà de 10, sort au-delà de 4, version inconnue, bloc trop court
  const faux = new DataView(new ArrayBuffer(TAILLE_BLOC_CAMPAGNE_II));
  ecrireBlocCampagneII(c, faux, 0);
  faux.setUint8(0, 11); assert.throws(() => lireBlocCampagneII(faux, 0), RangeError, 'rang > 10');
  faux.setUint8(0, 9); faux.setUint8(TAILLE_BLOC_CAMPAGNE + 1, 5); assert.throws(() => lireBlocCampagneII(faux, 0), RangeError, 'sort de 5 à 254');
  ecrireBlocCampagneII(c, faux, 0); faux.setUint8(TAILLE_BLOC_CAMPAGNE, 9); assert.throws(() => lireBlocCampagneII(faux, 0), RangeError, 'version');
  assert.throws(() => ecrireBlocCampagneII(c, new DataView(new ArrayBuffer(TAILLE_BLOC_CAMPAGNE_II - 1)), 0), RangeError);
});

// ---------------------------------------------------------------- lot E3 (décisions 97 d et 136)
//
// Le bloc de campagne de l'acte II, version 2 (décision 97 d : + 7 octets, acquis, cases de greffe, greffeOfferte, attente
// de greffe) et fusionFaite portée d'un lieu à l'autre de l'acte II, dans le bloc (décision 136 : « une fusion par acte »).
// Disposition (après les 72 octets de la version 1, octet de version à 2) :
//   72–75 acquis Uint32 ; 76 cases de greffe, 2 × 4 bits (case 0 bits 0–3, case 1 bits 4–7 ; 0 vide, 1 à 7) ;
//   77 greffeOfferte (bits 0–6 : greffes 1 à 7) ; 78 attente de greffe (bits 0–3 numéro, 0 aucune ; bit 4 case) et
//   fusionFaite (bit 7).

/** Un bloc de la version 1 (72 octets), écrit par le code de ecfb1e2 (avant E3), d'une campagne au rang 7 (La fièvre gagnée) :
 * génome [1,0,2,0,3,0,0,1], carte (2, 1) en attente, Azur épargnée +3, Carmin −2, Lichen jamais vu, lampeEvitee 1, fievre 1,
 * marquesDepuisPioche 4, habSel 0,375 (porte.acquis 123, greffes [2, 0] : la version 1 n'a pas d'octet pour eux). */
const BLOC_V1 = '07d4c3b2a103000100020003000001020100000000000000010200030100020100020003000400050006000700080009000a000b000c0002030201020300feff000101040000c03e';
const hexVue = h => new DataView(Uint8Array.from(h.match(/../g).map(x => parseInt(x, 16))).buffer);

/** Un état porté de l'acte II fabriqué, avec les champs de la version 2. */
const porteV2 = () => ({
  ...porteFinLampe(), fievre: 1, habSel: 0.375,
  rivales: { 2: { sort: 'epargnee', humeur: 3 }, 3: { sort: null, humeur: -2 }, 4: { sort: 'fusionnee', humeur: 0 } },
  expressionEnAttente: { locus: -1, allele: -1, greffe: 2, case: 1 },
  acquis: (1 << 0) | (1 << 7) | (1 << 24) | (1 << 25) | (1 << 26), greffes: [3, 1], greffeOfferte: 1 << 2, fusionFaite: 1,
});

test('E3, décision 97 (d) : le bloc de l\'acte II en version 2 fait l\'aller-retour avec l\'acquis, les cases de greffe, greffeOfferte, l\'attente d\'une greffe et fusionFaite', () => {
  assert.equal(TAILLE_BLOC_CAMPAGNE_II, TAILLE_BLOC_CAMPAGNE + 21, '58 + 14 + 7 octets');
  const c = creerCampagne({ graine: 0xA1B2C3D4, lieux: LIEUX });
  c.rang = 6; c.essais = 9; c.porte = porteV2();
  const buf = new ArrayBuffer(TAILLE_BLOC_CAMPAGNE_II + 6), u = new Uint8Array(buf), vue = new DataView(buf);
  u.fill(0xEE);
  assert.equal(ecrireBlocCampagneII(c, vue, 3), 3 + TAILLE_BLOC_CAMPAGNE_II, 'rend la fin du bloc');
  assert.ok(u.subarray(0, 3).every(x => x === 0xEE) && u.subarray(3 + TAILLE_BLOC_CAMPAGNE_II).every(x => x === 0xEE), 'rien hors du bloc');
  const b = 3 + TAILLE_BLOC_CAMPAGNE_II_V1;
  assert.equal(vue.getUint8(3 + TAILLE_BLOC_CAMPAGNE), 2, 'octet de version : 2');
  assert.equal(vue.getUint32(b, true), porteV2().acquis, 'acquis Uint32');
  assert.equal(vue.getUint8(b + 4), 3 | 1 << 4, 'cases de greffe : 2 × 4 bits');
  assert.equal(vue.getUint8(b + 5), 4, 'greffeOfferte');
  assert.equal(vue.getUint8(b + 6), 2 | 1 << 4 | 1 << 7, 'attente : greffe 2 en case 1 ; fusionFaite bit 7');
  const r = lireBlocCampagneII(vue, 3, { lieux: LIEUX });
  assert.deepEqual([r.rang, r.graine, r.essais], [6, 0xA1B2C3D4, 9]);
  assert.deepEqual(JSON.parse(JSON.stringify(r.porte)), JSON.parse(JSON.stringify(c.porte)), 'l\'état porté relu égale l\'écrit');
  assert.deepEqual(r.porte.expressionEnAttente, { locus: -1, allele: -1, greffe: 2, case: 1 });
  assert.equal(r.porte.fusionFaite, 1);
  assert.equal(empreintePartie(partieDuLieu(r)), empreintePartie(partieDuLieu(c)), 'la campagne relue rend la même partie');
  // une carte d'allèle en attente et aucune fusion : l'octet 78 vaut 0
  const d = { ...c, porte: { ...porteV2(), expressionEnAttente: { locus: 2, allele: 1 }, fusionFaite: 0, greffes: [0, 0], greffeOfferte: 0 } };
  ecrireBlocCampagneII(d, vue, 0);
  assert.equal(vue.getUint8(TAILLE_BLOC_CAMPAGNE_II_V1 + 6), 0);
  const r2 = lireBlocCampagneII(vue, 0, { lieux: LIEUX });
  assert.deepEqual(r2.porte.expressionEnAttente, { locus: 2, allele: 1 });
  assert.deepEqual([...r2.porte.greffes], [0, 0]); assert.equal(r2.porte.greffeOfferte, 0); assert.equal(r2.porte.fusionFaite, 0);
  // au rang 4 (entrée dans Carmin depuis La lampe), le bloc se relit aussi avec ses champs neufs
  const e = creerCampagne({ graine: 0xA1B2C3D4, lieux: LIEUX });
  e.rang = 4; e.porte = porteFinLampe();
  ecrireBlocCampagneII(e, vue, 0);
  const r3 = lireBlocCampagneII(vue, 0, { lieux: LIEUX });
  assert.equal(r3.porte.fusionFaite, 0);
  assert.equal(empreintePartie(partieDuLieu(r3)), empreintePartie(partieDuLieu(e)));
  // un bloc faux est refusé : version 3, greffe 8 à 15 dans une case, bit 7 de greffeOfferte, attente de greffe 8 à 15,
  // bits 5–6 de l'octet 78, greffe en attente avec une carte d'allèle en attente
  const faux = (pos, val, quoi) => {
    ecrireBlocCampagneII(c, vue, 0); vue.setUint8(pos, val);
    assert.throws(() => lireBlocCampagneII(vue, 0), RangeError, quoi);
  };
  faux(TAILLE_BLOC_CAMPAGNE, 3, 'version 3');
  faux(TAILLE_BLOC_CAMPAGNE_II_V1 + 4, 8, 'case 0 : greffe 8');
  faux(TAILLE_BLOC_CAMPAGNE_II_V1 + 4, 0x90, 'case 1 : greffe 9');
  faux(TAILLE_BLOC_CAMPAGNE_II_V1 + 5, 0x80, 'greffeOfferte bit 7');
  faux(TAILLE_BLOC_CAMPAGNE_II_V1 + 6, 8, 'attente : greffe 8');
  faux(TAILLE_BLOC_CAMPAGNE_II_V1 + 6, 1 << 5, 'attente : bit 5');
  faux(15, 2, 'greffe en attente et locus en attente');
  // la version 2 ne tient pas dans 72 octets
  ecrireBlocCampagneII(c, vue, 0);
  assert.throws(() => lireBlocCampagneII(new DataView(buf, 0, TAILLE_BLOC_CAMPAGNE_II_V1), 0), RangeError, 'version 2 tronquée');
});

// (lot E3b, n2 de contre-e3.md, décision 140 d) La greffe 7 (Canalisation, réservée au J5) traverse le bloc, dans les deux
// cases et en attente : la borne de lireV2 est 7 incluse (la mutation X1, `>` devenu `>=`, la refusait sans qu'un essai échoue).
test('E3b, n2 de contre-e3.md : le bloc de l\'acte II fait l\'aller-retour avec les greffes [7, 7] et une greffe 7 en attente', () => {
  const c = creerCampagne({ graine: 0xA1B2C3D4, lieux: LIEUX });
  c.rang = 6; c.essais = 2;
  c.porte = { ...porteV2(), greffes: [7, 7], greffeOfferte: 1 << 6, expressionEnAttente: { locus: -1, allele: -1, greffe: 7, case: 0 }, fusionFaite: 0 };
  const buf = new ArrayBuffer(TAILLE_BLOC_CAMPAGNE_II), vue = new DataView(buf);
  ecrireBlocCampagneII(c, vue, 0);
  const b = TAILLE_BLOC_CAMPAGNE_II_V1;
  assert.equal(vue.getUint8(b + 4), 7 | 7 << 4, 'cases de greffe : 7 et 7');
  assert.equal(vue.getUint8(b + 5), 1 << 6, 'greffeOfferte : la greffe 7 au bit 6');
  assert.equal(vue.getUint8(b + 6), 7, 'attente : greffe 7 en case 0, aucune fusion');
  const r = lireBlocCampagneII(vue, 0, { lieux: LIEUX });
  assert.deepEqual([...r.porte.greffes], [7, 7]);
  assert.equal(r.porte.greffeOfferte, 1 << 6);
  assert.deepEqual(r.porte.expressionEnAttente, { locus: -1, allele: -1, greffe: 7, case: 0 });
  assert.deepEqual(JSON.parse(JSON.stringify(r.porte)), JSON.parse(JSON.stringify(c.porte)), 'l\'état porté relu égale l\'écrit');
  // la case 1 aussi, l'attente en case 1
  c.porte = { ...c.porte, greffes: [0, 7], expressionEnAttente: { locus: -1, allele: -1, greffe: 7, case: 1 } };
  ecrireBlocCampagneII(c, vue, 0);
  const r2 = lireBlocCampagneII(vue, 0, { lieux: LIEUX });
  assert.deepEqual([...r2.porte.greffes], [0, 7]);
  assert.deepEqual(r2.porte.expressionEnAttente, { locus: -1, allele: -1, greffe: 7, case: 1 });
});

test('E3, décision 97 (d) : un bloc de la version 1 (72 octets, avant E3) se relit : acquis dérivé du génome et de l\'attente, cases vides, aucune greffe offerte, aucune fusion', () => {
  const v = hexVue(BLOC_V1);
  assert.equal(v.byteLength, TAILLE_BLOC_CAMPAGNE_II_V1);
  const r = lireBlocCampagneII(v, 0, { lieux: LIEUX });
  assert.deepEqual([r.rang, r.graine, r.essais], [7, 0xA1B2C3D4, 3]);
  const p = r.porte;
  assert.deepEqual([...p.genome], [1, 0, 2, 0, 3, 0, 0, 1]);
  assert.deepEqual(p.expressionEnAttente, { locus: 2, allele: 1 });
  assert.deepEqual(p.rivales, { 2: { sort: 'epargnee', humeur: 3 }, 3: { sort: null, humeur: -2 }, 4: null });
  assert.deepEqual([p.lampeEvitee, p.fievre, p.marquesDepuisPioche, p.habSel], [1, 1, 4, 0.375]);
  assert.equal(p.acquis, 2113729, 'acquis : les allèles du génome et la carte en attente (acquisDuPorte)');
  assert.deepEqual([...p.greffes], [0, 0]); assert.equal(p.greffeOfferte, 0); assert.equal(p.fusionFaite, 0);
  // un bloc de la version 1 dans une vue plus longue se relit de même (la version décide, non la taille)
  const long = new DataView(new ArrayBuffer(TAILLE_BLOC_CAMPAGNE_II + 4));
  for (let k = 0; k < v.byteLength; k++) long.setUint8(k, v.getUint8(k));
  assert.deepEqual(JSON.parse(JSON.stringify(lireBlocCampagneII(long, 0).porte)), JSON.parse(JSON.stringify(p)));
  // réécrit, il passe en version 2 et garde tout
  const w = new DataView(new ArrayBuffer(TAILLE_BLOC_CAMPAGNE_II));
  ecrireBlocCampagneII(r, w, 0);
  assert.equal(w.getUint8(TAILLE_BLOC_CAMPAGNE), 2);
  assert.deepEqual(JSON.parse(JSON.stringify(lireBlocCampagneII(w, 0).porte)), JSON.parse(JSON.stringify(p)));
});

test('E3, décision 136 : fusionFaite passe d\'un lieu de l\'acte II au suivant (une fusion par acte), et par le bloc', () => {
  const c = aCarmin(21);
  let P = partieDuLieu(c), m = mondeDe(P);
  assert.equal(m.etatJ2.fusionFaite, 0, 'Carmin : aucune fusion portée');
  issue(P, 'gagne', 'objectif'); finirLieu(c, P);
  assert.equal(c.porte.fusionFaite, 0, 'sans fusion : 0');
  P = partieDuLieu(c); m = mondeDe(P);
  m.etatJ2.fusionFaite = 1;   // la fusion faite à Mer de sel (fusion.js l'écrit ainsi)
  issue(P, 'gagne', 'objectif'); finirLieu(c, P);
  assert.equal(c.porte.fusionFaite, 1, 'Mer de sel : la fusion faite passe');
  for (let r = 6; r < 10; r++) {
    P = partieDuLieu(c); m = mondeDe(P);
    assert.equal(m.etatJ2.fusionFaite, 1, `${LIEUX_CAMPAGNE[r]} : fusion déjà faite dans l'acte`);
    // par le bloc aussi
    const v = new DataView(new ArrayBuffer(TAILLE_BLOC_CAMPAGNE_II));
    ecrireBlocCampagneII(c, v, 0);
    assert.equal(mondeDe(partieDuLieu(lireBlocCampagneII(v, 0, { lieux: LIEUX }))).etatJ2.fusionFaite, 1, `${LIEUX_CAMPAGNE[r]} : relu du bloc`);
    issue(P, 'gagne', 'objectif'); finirLieu(c, P);
    assert.equal(c.porte.fusionFaite, 1);
  }
});
