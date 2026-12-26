// J3-89 et J3-90, part du lot I2 (cahier du jalon 3, partie 5 § 5.1 et § 5.2 ; décision 92 h) : observer(vue, écran) à
// l'acte II et la table des grandeurs affichées (src/interface/grandeurs-affichees.js, GRANDEURS_AFFICHEES).
//
// observer gagne `acte2`, lu dans la trame seule et seulement quand l'écran le montre :
// - bandeau (K ≥ 2) : l'addition du nutriment choisi (champ 12), le surplus de chaque nutriment, trésor et plafond du
//   premier cœur par nutriment (champ 11), les cœurs repus du nutriment choisi, les cellules déliées (champ 13) ;
// - lentille Besoins (état du contrôle : lentille 3) : satisfaction et stock de P par cellule (champ 36) ;
// - lentille Traces (lentille 4) : sel et habituation (champ 43) ;
// - la feuille ouverte : ses nombres (gisement à colonie, champ 38 ; cœur, champs 11 et 45 ; objectif, champ 44 ;
//   bilan, champ 46) ;
// - le fantôme en attente : le champ 45 ; l'objectif des types 7 à 12 : le champ 44, toujours ; le type de tissu
//   (champ 37), toujours.
// Hors de sa condition, une sortie vaut null. Au J1 (écran sans j2) et à K = 1 sans objectif de l'acte II, `acte2` ne
// change rien à la sortie du J2 (non-régression).
//
// La table : une ligne par grandeur du § 5.2 (et l'autodigestion, champ 46, décision 92 e), avec son champ, où l'écran la
// montre, sa condition, son chemin dans la sortie d'observer et sa définition sur le monde (tools/grandeurs.mjs) ; les
// grandeurs des champs 39 à 42, réservés à 0 (décision 89 b), n'ont pas encore de chemin et nomment leur lot (I3, I4).
//
// Montage : aucun lieu de l'acte II n'est livré ; la partie réelle tourne sur le couloir des essais de sortie
// (tests/aides/couloir-sortie.mjs, K = 2, objectif sortie), salé comme tests/autodigestion-acte2.test.mjs. À chaque fin
// de pouls, la sortie d'observer égale les grandeurs du monde (tools/grandeurs.mjs, acte2 et comparerActe2).
// Corrections après la contre-épreuve (m1, N3) : un essai neuf lit, pour chaque ligne qui a un chemin, la valeur à ce
// chemin sous sa condition et la compare à la grandeur de la ligne, écrite dans la trame fabriquée ; l'essai de la table
// ne regardait que la présence du chemin (un chemin présent mais faux survivait).
// Mutations qui doivent faire échouer ces essais : la lentille Besoins rendue sans condition ; le nutriment choisi
// ignoré (toujours S) ; le chemin d'une ligne de la table faux, absent de la sortie ou présent mais menant à une autre
// grandeur (`acte2.traces.hab` → `acte2.traces.sel`).
import test from 'node:test';
import assert from 'node:assert/strict';
import * as F from '../src/logique/trame-format.js';
import * as PARTIE from '../src/jeu/partie.js';
import { creerLecteur } from '../src/interface/lecteur-trame.js';
import { observer } from '../src/interface/observer.js';
import { LENTILLE_BESOINS, LENTILLE_TRACES } from '../src/interface/controle.js';
import { GRANDEURS_AFFICHEES } from '../src/interface/grandeurs-affichees.js';
import { acte2 as grandeursActe2, comparerActe2 } from '../tools/grandeurs.mjs';
import { fabriquerTrame } from './aides/fabrique-trame.mjs';
import { lieuCouloir } from './aides/couloir-sortie.mjs';

const CARTE = [
  '############',
  '#1111......#',
  '#1111......#',
  '#11........#',
  '#..........#',
  '#..........#',
  '#..........#',
  '############',
];
const W = 12, H = 8, N = W * H;
const GISEMENTS = [{ numero: 0, x: 8, y: 2, reste: 104.25, rayon: 2 }, { numero: 3, x: 8, y: 5, reste: 40, rayon: 2 }];
const RETENUE = [[1, 4, 80.5, 79.6, -1, 3.94], null];
const TERMES = (revenu, entretien, pertes, echanges) => ({ revenu, entretien, pertes, echanges, surplus: revenu + entretien + pertes + echanges });
const BILAN = { S: TERMES(15, -2, -1, 0), P: TERMES(5.25, -1, -0.75, 0) };
const COEURS = [{ x: 1, y: 1, tresor: [40, 12, 0], plafond: [120, 60, 0], repu: [true, false], faim: 1 }, { x: 3, y: 2, tresor: [3, 0, 0], plafond: [120, 60, 0], repu: [false, false] }];
const OBJ = [11, 500, 0, 21, 0, 0, 0, 3600];
const AA = [F.COMMANDES.deplacerCoeur, 2 * W + 3, 5, 3, 0, 0, 10000, 0];
const selHab = (x, y) => (x === 2 && y === 1 ? F.SH_SEL | 37 : x === 7 && y === 4 ? F.SH_SEL : x === 1 && y === 2 ? 64 : 0);
const cellulesP = (x, y, i) => [0.5 + i / 100, (i % 7) / 10, 2 + i / 10];
const tissus = (x, y, i) => (i % 3);
// (lot I3b) l'octet du champ 40 et deux lignes du champ 41 (un germe ; un Sphincter actif fermé)
const PHAGE = (x, y, i) => (CARTE[y][x] === '1' ? (17 * i) % 256 : 0);
const SITES = [[4, 3, 2, 1, 4, 0, 0, 0, 0, 0, 0, 0, 0, 0, -1, 0], null, [6, 3, 3, 2, 10, 2, 3, 1000, 2, 0, 0, 810, 0, 0, -1, 1]];
function vueActe2(o = {}) {
  return creerLecteur().lire(fabriquerTrame({
    carte: CARTE, tic: 600, revele: true, gisements: GISEMENTS, coeurs: o.coeurs ?? COEURS, bilan: o.bilan ?? BILAN, delie: { n: 2, x: 14 },
    // (lot I3b : le Phage, champ 40, et les sites, champ 41, ajoutés ; forme d'avant : la même clé j3 sans phage ni sitesOrgane)
    j3: { retenue: RETENUE, selHab, cellulesP, tissus, objectifActe: o.objectifActe ?? OBJ, apercuActe: o.apercuActe ?? AA, autodigestion: [1.5, 0.25, 0], phage: PHAGE, sitesOrgane: SITES },
  }));
}
const NOTIONS = ['appel', 'retenue', 'deplacerCoeur'];
const ecranDe = (o = {}) => ({ j2: true, notions: NOTIONS, nutriment: 0, lentille: 0, feuille: null, fantome: null, ...o });

test('J3-89 (I2) : le bandeau de l\'acte II dans observer — l\'addition du nutriment choisi, les surplus, trésor et plafond, repus, déliés', () => {
  const v = vueActe2(), B = v.bilan, C = v.coeurs;
  for (const nutriment of [0, 1]) {
    const a = observer(v, ecranDe({ nutriment })).acte2;
    assert.equal(a.K, 2);
    const o = F.BI_LARGEUR * nutriment;
    assert.deepEqual(a.bandeau.nutriment, nutriment, 'le nutriment choisi');
    assert.deepEqual(a.bandeau.termes, { revenu: B[o + F.BI_REVENU], entretien: B[o + F.BI_ENTRETIEN], pertes: B[o + F.BI_PERTES], echanges: B[o + F.BI_ECHANGES], surplus: B[o + F.BI_SURPLUS] }, `l'addition de ${F.NUTRIMENTS[nutriment]}`);
    assert.deepEqual(a.bandeau.surplus, [B[F.BI_SURPLUS], B[F.BI_LARGEUR + F.BI_SURPLUS]], 'le surplus de chaque nutriment');
    assert.deepEqual(a.bandeau.tresor, [C[F.CO_TRESOR], C[F.CO_TRESOR + 1]]);
    assert.deepEqual(a.bandeau.plafond, [C[F.CO_PLAFOND], C[F.CO_PLAFOND + 1]]);
    assert.equal(a.bandeau.repus, nutriment === 0 ? 1 : 0, 'les cœurs repus du nutriment choisi');
    assert.equal(a.bandeau.delies, v.delieN);
    assert.deepEqual(Array.from(a.tissus), Array.from(v.tissus), 'le type de tissu, toujours');
    assert.deepEqual(a.objectif, { type: 11, progres: 500, tenus: 0, seuil: 21, rRef: 0, rRonde: 0, iotaMax: 0, fin: 3600 }, 'l\'objectif du champ 44, toujours');
  }
  // à K = 1 : pas de bandeau de l'acte II
  const k1 = observer(vueActe2({ coeurs: [{ x: 1, y: 1, tresor: [40, 0, 0], plafond: [120, 0, 0] }], bilan: { S: BILAN.S }, objectifActe: [0, 0, 0, 0, 0, 0, 0, 0] }), ecranDe());
  assert.equal(k1.acte2.K, 1);
  assert.equal(k1.acte2.bandeau, null);
  assert.equal(k1.acte2.objectif, null);
  // au J1 (sans j2) : rien de l'acte II
  assert.equal(observer(vueActe2(), { nutriment: 0 }).acte2, undefined);
});

test('J3-89 (I2) : lentilles, feuilles et fantôme — chaque sortie de l\'acte II seulement quand l\'écran la montre', () => {
  const v = vueActe2();
  const rien = observer(v, ecranDe()).acte2;
  for (const cle of ['besoins', 'traces', 'feuille', 'fantome']) assert.equal(rien[cle], null, `${cle} : null sans lentille, feuille ni fantôme`);
  // lentille Besoins : satisfaction et stock de P par cellule (champ 36)
  const b = observer(v, ecranDe({ lentille: LENTILLE_BESOINS })).acte2;
  assert.equal(b.traces, null);
  for (let i = 0; i < N; i++) {
    assert.equal(b.besoins.sat[i], v.cellulesP[F.CP_LARGEUR * i + F.CP_SAT], `sat ${i}`);
    assert.equal(b.besoins.stock[i], v.cellulesP[F.CP_LARGEUR * i + F.CP_STOCK], `stock ${i}`);
  }
  // lentille Traces : sel (bit 7) et habituation (bits 0 à 6, centièmes) du champ 43
  const t = observer(v, ecranDe({ lentille: LENTILLE_TRACES })).acte2;
  assert.equal(t.besoins, null);
  for (let i = 0; i < N; i++) {
    assert.equal(t.traces.sel[i], (v.selHab[i] & F.SH_SEL) !== 0 ? 1 : 0, `sel ${i}`);
    assert.equal(t.traces.hab[i], (v.selHab[i] & F.SH_HAB) / 100, `hab ${i}`);
  }
  assert.equal(t.traces.hab[1 * W + 2], 0.37); assert.equal(t.traces.sel[4 * W + 7], 1);
  // feuilles : leurs nombres
  const g = observer(v, ecranDe({ feuille: { genre: 'gisement', numero: 0 } })).acte2.feuille;
  assert.deepEqual([g.genre, g.gisement.numero, g.gisement.cran, g.gisement.colonie, g.gisement.prevu], ['gisement', 0, 1, Math.fround(80.5), Math.fround(3.94)], 'la feuille du gisement (champ 38)');
  const c = observer(v, ecranDe({ feuille: { genre: 'coeur', rang: 0 } })).acte2.feuille;
  assert.deepEqual(c.coeur, { rang: 0, tresor: 40, plafond: 120, repu: true, faim: 1 }, 'la feuille du cœur (champ 11)');
  const ob = observer(v, ecranDe({ feuille: { genre: 'objectif' } })).acte2.feuille;
  assert.deepEqual(ob.objectif, { type: 11, progres: 500, tenus: 0, seuil: 21, rRef: 0, rRonde: 0, iotaMax: 0, fin: 3600 });
  const bi = observer(v, ecranDe({ feuille: { genre: 'bilan' } })).acte2.feuille;
  assert.deepEqual(bi.autodigestion, [1.5, 0.25, 0], 'la feuille du bilan : le champ 46');
  // fantôme en attente : le champ 45
  const f = observer(v, ecranDe({ fantome: { type: 'deplacerCoeur', coeur: 0, x: 3, y: 2 } })).acte2.fantome;
  assert.deepEqual(f, { code: F.COMMANDES.deplacerCoeur, cible: 2 * W + 3, pas: 5, restants: 3, cout: 10000, raison: 0 });
  assert.equal(observer(vueActe2({ apercuActe: [0, 0, 0, 0, 0, 0, 0, 0] }), ecranDe({ fantome: { type: 'mordre' } })).acte2.fantome, null, 'un fantôme sans acte de l\'acte II');
});

// la valeur au chemin `chemin` ('acte2.bandeau.termes') de l'objet o, ou undefined
const au = (o, chemin) => chemin.split('.').reduce((x, k) => (x === null || x === undefined ? undefined : x[k]), o);

test('J3-90 (I2) : GRANDEURS_AFFICHEES — une ligne par grandeur du § 5.2, son champ, sa condition, son chemin dans observer()', () => {
  const ATTENDUES = ['additionNutriment', 'surplusNutriments', 'tresorPlafond', 'repusDelies', 'satisfactionP', 'stockP', 'typeTissu', 'retenue',
    'relations', 'proposition', 'raid', 'pulsions', 'phage', 'site', 'ambitions', 'selHab', 'objectifActe', 'apercuActe', 'autodigestion'];
  assert.deepEqual(GRANDEURS_AFFICHEES.map(l => l.id), ATTENDUES);
  assert.ok(Object.isFrozen(GRANDEURS_AFFICHEES) && GRANDEURS_AFFICHEES.every(Object.isFrozen), 'données figées');
  const numeros = new Set(F.disposition(4, 4).champs.map(c => c.numero));
  const v = vueActe2();
  const ecrans = {
    toujours: ecranDe(), 'nutriment choisi': ecranDe({ nutriment: 1 }), lentille: ecranDe({ lentille: LENTILLE_BESOINS }),
    'lentille Traces': ecranDe({ lentille: LENTILLE_TRACES }), 'feuille du gisement': ecranDe({ feuille: { genre: 'gisement', numero: 0 } }),
    'feuille du bilan': ecranDe({ feuille: { genre: 'bilan' } }), fantome: ecranDe({ fantome: { type: 'deplacerCoeur', coeur: 0, x: 3, y: 2 } }),
  };
  for (const l of GRANDEURS_AFFICHEES) {
    for (const k of ['grandeur', 'ou', 'condition']) assert.equal(typeof l[k], 'string', `${l.id}.${k}`);
    assert.ok(l.champs.length > 0 && l.champs.every(n => numeros.has(n)), `${l.id} : champs de la trame (${l.champs})`);
    if (l.chemin === null) {
      assert.ok(['I3', 'I4'].includes(l.lot), `${l.id} : sans chemin, le lot qui l'affichera (${l.lot})`);
      assert.ok(l.champs.every(n => n >= 39 && n <= 42) || l.champs.includes(24), `${l.id} : sans chemin seulement pour les champs réservés`);
      continue;
    }
    assert.ok(Object.hasOwn(ecrans, l.condition), `${l.id} : condition connue (${l.condition})`);
    const sous = observer(v, ecrans[l.condition]);
    assert.notEqual(au(sous, l.chemin), undefined, `${l.id} : ${l.chemin} présent sous « ${l.condition} »`);
    assert.notEqual(au(sous, l.chemin), null, `${l.id} : ${l.chemin} non nul sous « ${l.condition} »`);
    if (l.condition !== 'toujours' && l.condition !== 'nutriment choisi') assert.equal(au(observer(v, ecranDe()), l.chemin) ?? null, null, `${l.id} : absent hors de « ${l.condition} »`);
    assert.equal(typeof l.definition, 'string', `${l.id} : sa définition sur le monde`);
  }
});

test('J3-89 (I2, couloir) : à chaque fin de pouls d\'une partie réelle, observer() égale les grandeurs du monde (tools/grandeurs.mjs, acte2)', () => {
  const P = PARTIE.creerPartie(lieuCouloir(), { graine: 1 }), monde = PARTIE.mondeDe(P), L = monde.L;
  for (let y = 46; y <= 58; y++) for (let x = 46; x <= 58; x++) monde.sel[y * L + x] |= 1;
  const lecteur = creerLecteur();
  let pouls = 0, ecartsTotal = 0;
  while (monde.tic < 900) {
    if (PARTIE.avancerPartie(P, 1) === 0) break;
    if (monde.tic % 60 !== 0) continue;
    PARTIE.republierTrame(P);
    const t = PARTIE.prendreTrame(P), v = lecteur.lire(t.buffer);
    for (const nutriment of [0, 1]) {
      const ecran = ecranDe({ nutriment, lentille: LENTILLE_TRACES, feuille: { genre: 'bilan' } });
      const ecarts = comparerActe2(observer(v, ecran).acte2, grandeursActe2(monde, { nutriment, traces: true }));
      assert.deepEqual(ecarts, [], `tic ${monde.tic}, nutriment ${nutriment}`);
      ecartsTotal += ecarts.length;
    }
    pouls++;
    PARTIE.rendreTrame(P, t.buffer);
  }
  assert.ok(pouls >= 10, `${pouls} pouls comparés`);
  assert.equal(ecartsTotal, 0);
  // l'outil mord : un trésor faux est un écart
  const g = grandeursActe2(monde, { nutriment: 0, traces: true });
  PARTIE.republierTrame(P);
  const t = PARTIE.prendreTrame(P), o = observer(lecteur.lire(t.buffer), ecranDe({ lentille: LENTILLE_TRACES, feuille: { genre: 'bilan' } })).acte2;
  o.bandeau.tresor[0] += 1;
  assert.ok(comparerActe2(o, g).some(e => e.champ === 'bandeau.tresor[0]'), 'un trésor faux est relevé');
  PARTIE.rendreTrame(P, t.buffer);
});

test('J3-90 (I2, contre-épreuve m1) : la valeur au chemin de chaque ligne de la table est la grandeur de la ligne, telle que la trame la porte', () => {
  // (les Float32 de la trame : à Math.fround près)
  const v = vueActe2(), proche = (a, b) => a === Math.fround(b) || Math.abs(a - b) <= 1e-9;
  const joueur = i => CARTE[Math.floor(i / W)][i % W] === '1';
  const parCellule = (f, defaut = 0) => Array.from({ length: N }, (_, i) => (joueur(i) ? f(i % W, Math.floor(i / W), i) : defaut));
  // la grandeur de chaque ligne, d'après la description de la trame fabriquée (et non d'après observer)
  const ATTENDU = {
    additionNutriment: [ecranDe({ nutriment: 1 }), BILAN.P],
    surplusNutriments: [ecranDe(), [BILAN.S.surplus, BILAN.P.surplus]],
    tresorPlafond: [ecranDe(), COEURS[0].tresor.slice(0, 2)],
    repusDelies: [ecranDe(), COEURS.filter(c => c.repu[0]).length],
    satisfactionP: [ecranDe({ lentille: LENTILLE_BESOINS }), parCellule((x, y, i) => cellulesP(x, y, i)[1])],
    stockP: [ecranDe({ lentille: LENTILLE_BESOINS }), parCellule((x, y, i) => cellulesP(x, y, i)[2])],
    typeTissu: [ecranDe(), parCellule(tissus)],
    retenue: [ecranDe({ feuille: { genre: 'gisement', numero: 0 } }), { numero: 0, reste: 104.25, cran: RETENUE[0][0], plafond: RETENUE[0][1], colonie: RETENUE[0][2], equilibre: RETENUE[0][3], epuisement: RETENUE[0][4], prevu: RETENUE[0][5] }],
    selHab: [ecranDe({ lentille: LENTILLE_TRACES }), Array.from({ length: N }, (_, i) => (selHab(i % W, Math.floor(i / W)) & F.SH_HAB) / 100)],
    objectifActe: [ecranDe(), { type: OBJ[0], progres: OBJ[1], tenus: OBJ[2], seuil: OBJ[3], rRef: OBJ[4], rRonde: OBJ[5], iotaMax: OBJ[6], fin: OBJ[7] }],
    apercuActe: [ecranDe({ fantome: { type: 'deplacerCoeur', coeur: 0, x: 3, y: 2 } }), { code: AA[0], cible: AA[1], pas: AA[2], restants: AA[3], cout: AA[6], raison: AA[7] }],
    autodigestion: [ecranDe({ feuille: { genre: 'bilan' } }), [1.5, 0.25, 0]],
    // (lot I3b : les lignes 40 et 41 gagnent leur chemin ; forme d'avant : ATTENDU sans ces deux lignes)
    phage: [ecranDe(), Array.from({ length: N }, (_, i) => PHAGE(i % W, Math.floor(i / W), i) / 255)],
    site: [ecranDe(), [
      { rang: 0, piste: 4, type: 3, x: 2, y: 1, maturite: 4, vocation: 0, etat: 0, construit: 0, cartes: [], scores: [], finVerrou: -1, ferme: false, soin: false, troisieme: false },
      { rang: 2, piste: 6, type: 3, x: 3, y: 2, maturite: 10, vocation: 2, etat: 3, construit: 1000, cartes: [2], scores: [810], finVerrou: -1, ferme: true, soin: false, troisieme: false },
    ]],
  };
  const avecChemin = GRANDEURS_AFFICHEES.filter(l => l.chemin !== null);
  assert.deepEqual(avecChemin.map(l => l.id).sort(), Object.keys(ATTENDU).sort(), 'une valeur attendue par ligne qui a un chemin');
  const egal = (a, b, ou) => {
    if (typeof b === 'number') { assert.equal(typeof a, 'number', ou); assert.ok(proche(a, b), `${ou} : ${a} au lieu de ${b}`); return; }
    if (Array.isArray(b)) { assert.equal(a?.length, b.length, `${ou} : longueur`); for (let i = 0; i < b.length; i++) egal(a[i], b[i], `${ou}[${i}]`); return; }
    assert.deepEqual(Object.keys(a ?? {}).sort(), Object.keys(b).sort(), `${ou} : clés`);
    for (const k of Object.keys(b)) egal(a[k], b[k], `${ou}.${k}`);
  };
  for (const l of avecChemin) {
    const [ecran, attendu] = ATTENDU[l.id];
    egal(au(observer(v, ecran), l.chemin), attendu, `${l.id} (${l.chemin})`);
  }
});

// Décision 118 (f) (lot L2-5 ; D6 de lot-l2-4.md) : J3-89, la ligne du Dédale, sur les ancrages d'I5-dédale (les tics
// des lignes du carnet de l'acte II sur la partie du Scripté, graine 1 complet : tools/sondes/carnet-dedale-i5.mjs,
// jouerAvecCarnet). À chaque ancrage, la trame de ce tic lue par observer(vue, écran) sous la lentille Traces et la
// feuille du bilan (les grandeurs de la chronique, partie 4 § 3.5 : jetons, trésor et plafond du cœur, pas vers la sortie,
// Traces, prélèvement) égale les grandeurs du monde de tools/grandeurs.mjs : celles du J2 (comparer : jetons, épingles,
// cœur, gisements et leurs distances, bilan, objectif) et celles de l'acte II (comparerActe2 : bandeau, objectif de la
// sortie, Traces). Le fantôme (« coût 2 S × pas », 3:00 de la chronique) n'a pas de grandeur au monde (limite écrite au
// rapport, lot-l2-5.md) ; l'arène des graines 1 à 10 reste à L8.
test('J3-89 (Le dédale, décision 118 f) : à chaque ancrage d\'I5-dédale de la partie du Scripté (graine 1), observer() égale les grandeurs du monde', async () => {
  const { jouerAvecCarnet } = await import('../tools/sondes/carnet-dedale-i5.mjs');
  const { jouerScripte } = await import('../tools/automates/scriptes.mjs');
  const { decide } = await import('../src/interface/automates/scripte.js');
  const { grandeurs, comparer, tenus } = await import('../tools/grandeurs.mjs');
  const dedale = (await import('../tools/arene-acte2.mjs')).lireLieuActe2('dedale');
  const notions = [...dedale.notions, ...dedale.aides];
  const ancrages = jouerAvecCarnet(1).ancrages;
  // (refondu au lot S1-1f, décision 154 l : la partie du lieu livré atteint aussi b2, la question du lieu, que 112 e demande dans 5 parties sur 10.
  // Forme d'avant : « assert.deepEqual(Object.keys(ancrages).sort(), ['dedale.debut', 'dedale.faim', 'dedale.gagne', 'dedale.marche',
  // 'dedale.siteMur']) » ; ces cinq ancrages restent exigés, un sixième n'est admis que parmi le cul-de-sac et la branche rendue)
  const CINQ = ['dedale.debut', 'dedale.faim', 'dedale.gagne', 'dedale.marche', 'dedale.siteMur'];
  assert.deepEqual(CINQ.filter(id => !(id in ancrages)), []);
  assert.deepEqual(Object.keys(ancrages).filter(id => !CINQ.includes(id) && !/^dedale\.(culDeSac|rendu)\./.test(id)), []);
  const tics = new Set(Object.values(ancrages)), compares = new Map(), lecteur = creerLecteur();
  let P = null;
  const comparerA = lue => {
    if (!tics.has(lue.tic) || compares.has(lue.tic)) return;
    const monde = PARTIE.mondeDe(P), o = observer(lue, ecranDe({ notions, lentille: LENTILLE_TRACES, feuille: { genre: 'bilan' } }));
    const ecarts = [...comparer(o, grandeurs(monde), monde), ...comparerActe2(o.acte2, grandeursActe2(monde, { nutriment: 0, traces: true }))];
    // (refondu, lot T2b-1a, décision 191 a : la partie a changé, et son premier site mûr, tic 2 519, tombe entre la huitième cellule posée sur le flocon 8
    // et le pouls qui la compte. La règle juge « tenu » une fois par pouls (lieux/regle.js, tic ≡ 0) : c'est à ce compte-là que l'écran se compare)
    compares.set(lue.tic, ecarts.filter(e => { const n = /^flocons\[(\d+)\]\.tenu$/.exec(e.champ); return n === null || e.ecran !== (auPouls[Number(n[1]) + 1] === 1); }));
  };
  let auPouls = [];
  const suivre = (p, ev) => {
    P = p;
    const e = PARTIE.etatPartie(p);
    if (e.tic % 60 === 1) auPouls = Array.from(tenus(PARTIE.mondeDe(p)).tenu);
    if (decide(e.tic) || e.pioche) return;   // la trame de ce tic est celle du Scripté (envelopper)
    const t = PARTIE.prendreTrame(p);
    if (t === null) return;
    comparerA(lecteur.lire(t.buffer));
    PARTIE.rendreTrame(p, t.buffer);
  };
  const r = jouerScripte('dedale', { graine: 1, duree: 7300, suivre, options: { envelopper: lue => { comparerA(lue); return lue; } } });
  assert.equal(r.issue.etat, 'gagne');
  assert.deepEqual([...compares.keys()].sort((a, b) => a - b), [...tics].sort((a, b) => a - b), 'chaque ancrage comparé');
  for (const [tic, ecarts] of compares) assert.deepEqual(ecarts, [], `tic ${tic}`);
});
