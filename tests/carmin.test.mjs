// J3-20 Carmin : trésor sans plafond et pouls de 3 s (cahier du J3, partie 2 § 2.2 et § 4 ; lot R2). Mesure : sur
// duelMiroir avec Carmin en organisme 2 (option `carmin` de la scène, lot R2). Cinq points au cahier :
//   1. plafondCoeur(monde, carmin, k, 0) rend Infinity pour k = 0 et k = 1 aux actes 1, 2 et 3 ; un relais de Carmin
//      garde le plafond des relais ;
//   2. nourri à 600 S, le trésor de Carmin dépasse 200 S sans prélèvement, et la matière reste exacte ;
//   3. les battements du cœur de Carmin tombent tous les 30 tics (empreinte des tics de pouls.js sur 600 tics) ;
//   4. trocRendu avec Carmin rend y ≤ 0 pour tout k1, k2 et x, et la commande est refusée « Troc refusé » ;
//   5. Carmin ne publie jamais trocPropose sur 6 000 tics.
// Les points 4 et 5 n'étaient pas dans ce fichier au lot R2 : trocRendu, la commande de Troc et le Troc proposé sont du
// lot R6 (partie 2 § 5.1 et § 6.1), qui les écrit ici (décision 102 d). Lectures du lot R6 (docs/v2/j3/lot-r6.md) :
// duelMiroir n'a qu'un nutriment (K = 1), où le seul couple est k1 = k2 = 0 ; « pour tout k1, k2 » se lit aussi sur le
// lieu de l'acte II à deux nutriments de ce fichier (lieuAvecCarmin), où la commande est jouée (contact forcé : une
// cellule du joueur posée contre Carmin) ; le point 5 se joue sur ce lieu, Carmin nourrie de 1 000 S à chaque tic (un
// excès pour toute autre rivale), le joueur au contact, avec pour témoin le même lieu dont la rivale est Azur.
//
// Lectures du lot R2 (Choix portés au directeur, lot-r2.md) :
// - « Carmin » est la souche 3 **rivale** (rivales/carmin.js, estCarmin) : une rivale de la souche 3 posée par un lieu
//   (chargeur, marquerRivale) ou par l'option `carmin` de duelMiroir. L'organisme de la souche 3 des scènes du J2 (contact
//   en miroir, duelMiroir sans l'option), qui n'est pas une rivale, garde ses règles (décision 52 du J2) ; l'essai le
//   garde (témoin du point 1, et témoin du point 2 plafonné à 120 S).
// - « le cœur principal » : tout cœur de Carmin qui n'est pas un relais (H.provisoire ≠ 1) ; « relais » : un cœur
//   provisoire, au plafond PLAFOND_PROVISOIRE (coeur.js : « Plafond d'un relais ou d'un cœur provisoire »).
// - « nourri à 600 S » : 600 S ajoutés au stock mobile des 40 cellules de départ de Carmin, à parts égales, avant le
//   premier tic (la référence de matière est prise après) ; « sans prélèvement » : tout ce que le cœur prélève reste au
//   trésor (trésor = cumul du cœur − dépenses, rien au Lobe gras), et rien n'est dépensé ; acte II (plafond 120 S pour
//   toute autre souche).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { sceneDuelMiroir } from '../src/logique/scenes.js';
import { avancer, matiere } from '../src/logique/monde.js';
import { plafondCoeur, PLAFONDS, PLAFOND_PROVISOIRE } from '../src/logique/coeur.js';
import { nouveauCoeur } from '../src/logique/corps.js';
import { chargerLieu } from '../src/logique/lieux/charger.js';
import { SOUCHE_CARMIN, estCarmin, marquerRivale } from '../src/logique/rivales/carmin.js';
import { DONNEES_RIVALES } from '../src/logique/rivales/donnees.js';
import { creerPartie } from '../src/jeu/partie.js';
import { naitre as naitreCellule } from '../src/logique/corps.js';
import { trocRendu, valeurNutriment } from '../src/logique/troc.js';
import { poserSatisfaction, executer, refusDe, TAILLES } from './aides/troc.mjs';
import { sansS1 } from '../tools/moteurs/lieux-s1.js';

const duel = (o = {}) => sceneDuelMiroir({ graine: 1, carmin: true, ...o });

// un lieu de l'acte II fabriqué sur la maille d'Éveil, une rivale de la souche 3 sur le gisement 6 à l'est (forme de
// tests/lieux-acte2.test.mjs, lieuActe2, réduite à ce que le chargeur demande)
const lireJSON = nom => JSON.parse(readFileSync(new URL(`../src/logique/lieux/${nom}.json`, import.meta.url), 'utf8'));
function lieuAvecCarmin() {
  const d = sansS1(lireJSON('eveil'));  // (S1 : un lieu de l'acte II fabriqué, sans les données S1 d'Éveil)
  d.nom = 'essaiCarmin'; d.rang = 4; d.acte = 2; d.nutriments = 2; d.refLieu = 300; d.succession = false;
  d.gisements.push({ numero: 5, x: 30, y: 52, rayon: 2, richesse10: 15, odorat: 6, colonie: { capacite: 120, taux1000: 150 } });
  d.gisements.push({ numero: 6, x: 86, y: 52, rayon: 2, parCellule: 40, richesse10: 15, odorat: 6 });
  d.notions = ['appel', 'cran', 'poussee', 'coupe', 'morsure', 'traiter', 'curiosite', 'retenue'];
  d.aides = ['rendre', 'garde', 'exprimer'];
  d.lentilles = ['flux', 'solidite', 'besoins'];
  d.rivales = [{ souche: 3, numero: 2, depart: { x: 86, y: 52 }, goutte: 40, gisementSous: 6, jetons: 3, humeur: 0, genome: 'sauvage', retenue: 1,
    notions: ['appel', 'cran', 'poussee', 'coupe', 'morsure', 'rendre', 'traiter', 'retenue'] }];
  d.fin = 7210;
  d.objectif = { type: 'stock', k: 1, quantite: 100, colonies: 60, a: 7200 };
  d.objectifVariante = { type: 'stock', k: 1, quantite: 90, colonies: 60, a: 5400 };
  d.observateur = { type: 'laborantin', plafond: 3, seuilNiveau: 6, lampe: { fu10: 40, duree: 720, octants: 2, absorption10: 0 }, sel: { rayon: 12, duree: 1800 }, antibiotique: { rayon: 20, duree: 1800, perte10: 30 } };
  d.vigilanceDepart = 0;
  d.ambitions = [1, 3, 4, 5, 6, 7];
  d.marquesOffertes = [1, 2, 3, 4, 5, 6, 8, 9, 10, 11, 12, 13, 17, 18, 21]; d.pioche = true;
  return d;
}

test('J3-20 (1) : plafondCoeur rend Infinity pour le cœur de Carmin (k = 0 et 1, actes 1, 2 et 3) ; un relais de Carmin garde le plafond des relais', () => {
  assert.equal(SOUCHE_CARMIN, 3);
  const { monde, orgs: [joueur, carmin] } = duel();
  assert.ok(estCarmin(carmin), 'duelMiroir, option carmin : l\'organisme 2 est Carmin');
  assert.equal(carmin.etatJ2.souche, 3); assert.equal(carmin.etatJ2.rivale, true);
  assert.equal(estCarmin(joueur), false);
  // un relais de Carmin : un cœur provisoire, sur une de ses cellules
  const r = carmin.liste[carmin.n - 1];
  carmin.etat.coeurs.push(nouveauCoeur(monde.K, r, carmin.etat.coeurs[0].prochain, 1));
  for (const acte of [1, 2, 3]) {
    monde.etat.acte = acte;
    for (const k of [0, 1]) {
      assert.equal(plafondCoeur(monde, carmin, k, 0), Infinity, `acte ${acte}, k ${k} : le cœur de Carmin`);
      assert.equal(plafondCoeur(monde, carmin, k, 1), PLAFOND_PROVISOIRE[k], `acte ${acte}, k ${k} : un relais de Carmin`);
      // (témoin : le joueur garde le plafond de l'acte)
      assert.equal(plafondCoeur(monde, joueur, k, 0), PLAFONDS[acte][k], `acte ${acte}, k ${k} : le joueur`);
    }
  }
  // témoin de la lecture « souche 3 rivale » : duelMiroir sans l'option (souche 3, pas une rivale, décision 52 du J2)
  const t = sceneDuelMiroir({ graine: 1 }), b = t.orgs[1];
  assert.equal(b.etatJ2.souche, 3); assert.equal(estCarmin(b), false);
  for (const acte of [1, 2, 3]) { t.monde.etat.acte = acte; assert.equal(plafondCoeur(t.monde, b, 0, 0), PLAFONDS[acte][0], `acte ${acte} : la souche 3 du J2`); }
  // la rivale de la souche 3 posée par un lieu est Carmin, dès le chargement
  const m = chargerLieu(lieuAvecCarmin(), { graine: 1 }), c = m.organismes[2];
  assert.ok(estCarmin(c), 'la rivale de la souche 3 d\'un lieu est Carmin');
  for (const k of [0, 1]) assert.equal(plafondCoeur(m, c, k, 0), Infinity, `lieu de l'acte II, k ${k}`);
  assert.equal(plafondCoeur(m, m.organismes[1], 0, 0), PLAFONDS[2][0], 'le joueur du lieu garde 120 S');
});

// nourrit Carmin (organisme 2 de duelMiroir) de 600 S, à parts égales dans le stock mobile de ses cellules de départ
function nourrir(monde, org, q) {
  const cap = org.P.capacite[0], capV = org.P.capaciteVeine[0];
  let w = 0;
  for (let a = 0; a < org.n; a++) { const i = org.liste[a]; w += cap * monde.m[i] + capV * monde.vol[i]; }
  for (let a = 0; a < org.n; a++) { const i = org.liste[a]; monde.phi[0][i] += q / w; }
}

function jouerNourri(o, tics) {
  const { monde, orgs: [, b] } = sceneDuelMiroir({ graine: 1, ...o });
  monde.etat.acte = 2;
  nourrir(monde, b, 600);
  const depart = matiere(monde, 0), H = b.etat.coeurs[0];
  let max = 0, pire = 0;
  for (let t = 0; t < tics; t++) {
    avancer(monde);
    const ecart = Math.abs(matiere(monde, 0) - depart) / depart;
    if (ecart > pire) pire = ecart;
    if (H.tresor[0] > max) max = H.tresor[0];
  }
  return { b, H, max, pire };
}

test('J3-20 (2) : nourri à 600 S, le trésor de Carmin dépasse 200 S sans prélèvement, et la matière reste exacte', () => {
  const { b, H, max, pire } = jouerNourri({ carmin: true }, 1200);
  assert.ok(estCarmin(b));
  assert.ok(max > 200, `trésor S de Carmin : au plus ${max} sur 1 200 tics`);
  assert.equal(b.etat.cumul.depense[0], 0, 'rien n\'est dépensé');
  assert.ok(Math.abs(H.tresor[0] - (b.etat.cumul.coeur[0] - b.etat.cumul.depense[0])) <= 1e-9 * b.etat.cumul.coeur[0],
    `tout le prélevé reste au trésor : trésor ${H.tresor[0]}, cumul du cœur ${b.etat.cumul.coeur[0]}`);
  assert.ok(pire <= 1e-12, `écart relatif de matière : ${pire}`);
  // témoin : la même scène sans Carmin (souche 3 du J2, pas une rivale) atteint son plafond de 120 S et s'y tient
  const t = jouerNourri({}, 1200);
  assert.ok(t.max <= PLAFONDS[2][0] + 1e-9 && t.max >= PLAFONDS[2][0] - 1e-9, `témoin : ${t.max}`);
  assert.ok(t.pire <= 1e-12);
});

// les tics où le cœur 0 de `org` bat (son rang avance), sur `tics` tics depuis le tic 0
function battements(monde, org, tics) {
  const H = org.etat.coeurs[0], vus = [];
  let rang = H.rang;
  for (let t = 0; t < tics; t++) {
    const tic = monde.tic;
    avancer(monde);
    if (H.rang !== rang) { vus.push(tic); rang = H.rang; }
  }
  return vus;
}

test('J3-20 (3) : le cœur de Carmin bat tous les 30 tics (empreinte des tics du pouls sur 600 tics) ; réfractaire 15', () => {
  const { monde, orgs: [joueur, carmin] } = duel();
  assert.equal(carmin.P.periodePouls, DONNEES_RIVALES.carmin.periode);
  assert.equal(carmin.P.periodePouls, 30);
  assert.equal(carmin.P.refractaire, 15, 'réfractaire : la moitié de la période (alleles.js, appliquerJeu)');
  const Hj = joueur.etat.coeurs[0], rj0 = Hj.rang;
  const vus = battements(monde, carmin, 600);
  assert.deepEqual(vus, Array.from({ length: 20 }, (_, a) => 30 * a), 'battements de Carmin aux tics 0, 30, …, 570');
  assert.equal(Hj.rang - rj0, 10, 'témoin : le joueur bat 10 fois en 600 tics (60 tics)');
  // la rivale de la souche 3 d'un lieu bat aussi à 30 tics
  const m = chargerLieu(lieuAvecCarmin(), { graine: 1 }), c = m.organismes[2];
  assert.equal(c.P.periodePouls, 30); assert.equal(c.P.refractaire, 15);
  const vc = battements(m, c, 600);
  assert.equal(vc.length, 20, `lieu : ${vc.length} battements en 600 tics`);
  for (let a = 1; a < vc.length; a++) assert.equal(vc[a] - vc[a - 1], 30, `lieu : écart ${a}`);
  // et la souche 3 du J2, qui n'est pas une rivale, bat à 60 tics (décision 52 du J2)
  const t = sceneDuelMiroir({ graine: 1 });
  assert.equal(t.orgs[1].P.periodePouls, 60);
});

test('J3-20 : marquerRivale pose la souche et le drapeau ; elle ne touche pas au pouls d\'une autre souche ; option carmin refusée hors de la souche 3', () => {
  const { orgs: [, b] } = sceneDuelMiroir({ graine: 1, souche2: 1 });
  marquerRivale(b, 2);
  assert.equal(b.etatJ2.souche, 2); assert.equal(b.etatJ2.rivale, true); assert.equal(estCarmin(b), false);
  assert.equal(b.P.periodePouls, 60); assert.equal(b.P.refractaire, 30);
  assert.throws(() => sceneDuelMiroir({ graine: 1, souche2: 1, carmin: true }), RangeError);
  assert.throws(() => sceneDuelMiroir({ graine: 1, carmin: 1 }), RangeError);
});

// (décision 102 i du cahier du J3, mineur m1 de contre-r2.md : l'option carmin de la source duelMiroir de partie.js
// n'était gardée par aucun essai ; la mutation MD de tools/sondes/mutations-r2.mjs la retire)
test('J3-20 (partie) : creerPartie({ scene: \'duelMiroir\', carmin }) : avec carmin, l\'organisme 2 est Carmin (pouls 30) ; sans, la souche 3 du J2 (pouls 60)', () => {
  const P = creerPartie({ scene: 'duelMiroir', carmin: true }, { graine: 1 }), b = P.monde.organismes[2];
  assert.equal(estCarmin(b), true, 'carmin: true : l\'organisme 2 est Carmin');
  assert.equal(b.P.periodePouls, 30); assert.equal(b.P.refractaire, 15);
  const Q = creerPartie({ scene: 'duelMiroir', carmin: false }, { graine: 1 }), c = Q.monde.organismes[2];
  assert.equal(estCarmin(c), false, 'carmin: false : la souche 3 du J2, sans règle propre');
  assert.equal(c.etatJ2.souche, 3); assert.equal(c.P.periodePouls, 60);
});

// une cellule du joueur posée sur une case libre voisine (4-voisinage) d'une cellule de r, s'il n'y en a pas déjà une ;
// rend la cellule de contact du joueur
function forcerContact(monde, r) {
  const L = monde.L, R = monde.organismes[r], J = monde.organismes[1];
  for (let a = 0; a < R.n; a++) for (const d of [1, -1, L, -L]) if (monde.proprio[R.liste[a] + d] === 1) return R.liste[a] + d;
  for (let a = 0; a < R.n; a++) for (const d of [1, -1, L, -L]) {
    const i = R.liste[a] + d;
    if (monde.proprio[i] === 0 && monde.mur[i] === 0 && naitreCellule(monde, J, i, 1)) return i;
  }
  return -1;
}

const lieuTroc = (souche = 3) => {
  const d = lieuAvecCarmin(); d.notions = [...d.notions, 'troc']; d.rivales[0].souche = souche;
  return chargerLieu(d, { graine: 1 });
};

test('J3-20 (4) : trocRendu avec Carmin rend y ≤ 0 pour tout k1, k2 et x ; la commande est refusée « Troc refusé »', () => {
  // duelMiroir (K = 1) : le seul couple, k1 = k2 = 0, à l'acte II
  const { monde, orgs: [, carmin] } = duel();
  monde.etat.acte = 2;
  for (const t of [0, 100, 1e4, 1e6]) {
    carmin.etat.coeurs[0].tresor[0] = t;
    for (const x of TAILLES) assert.ok(trocRendu(monde, 2, 0, x, 0) <= 0, `duelMiroir, trésor ${t}, x ${x}`);
  }
  // le lieu de l'acte II à deux nutriments
  const m = lieuTroc(), c = m.organismes[2], j = m.organismes[1];
  assert.ok(estCarmin(c));
  let n = 0;
  for (const [k1, k2] of [[0, 1], [1, 0]]) for (const x of TAILLES) for (const t of [0, 100, 1e4, 1e6]) for (const s of [0.3, 0.7]) {
    c.etat.coeurs[0].tresor[0] = t; c.etat.coeurs[0].tresor[1] = t;
    poserSatisfaction(m, c, 0, s); poserSatisfaction(m, c, 1, s);
    assert.ok(trocRendu(m, 2, k1, x, k2) <= 0, `lieu, k1 ${k1}, k2 ${k2}, x ${x}, trésor ${t}, satisfaction ${s}`);
    // (le v de Carmin n'est jamais 0 : son plafond est infini)
    assert.notEqual(valeurNutriment(m, c, k1), 0);
    n++;
  }
  assert.equal(n, 48);
  // la commande, au contact, Humeur 0, trésor du joueur suffisant : « Troc refusé »
  assert.ok(forcerContact(m, 2) >= 0, 'contact forcé');
  c.humeur[0] = 0;
  for (const [k1, k2] of [[0, 1], [1, 0]]) for (const x of TAILLES) {
    j.etat.coeurs[0].tresor[0] = 80; j.etat.coeurs[0].tresor[1] = 80;
    const r = refusDe(executer(m, { type: 'traiter', org: 1, cible: 2, acte: 'troc', k1, x, k2, y: trocRendu(m, 2, k1, x, k2) }));
    assert.ok(r !== null, `k1 ${k1}, x ${x} : refusé`); assert.equal(r.raison, 'Troc refusé'); assert.equal(r.code, 22);
  }
});

// joue le lieu (souche de la rivale), Carmin ou Azur nourrie de 1 000 S à chaque tic, le joueur au contact avec 50 S et
// 60 P ; rend les propositions publiées (arrêt à la première si `premiere`) et le nombre de parties jouées. Le joueur, sans
// commande, finit par perdre son cœur (mesuré : au tic 3 641 de la graine 1, lieu perdu « plusDeCoeur », avec ou sans le
// code du lot R6) : la partie est alors rechargée, et les tics comptés continuent, jusqu'à `tics` tics joués au contact.
// (Refondu au lot R6 avant tout code vert : la première forme jouait une seule partie et lisait le trésor d'un cœur mort,
// « const m = lieuTroc(souche), c = m.organismes[2], j = m.organismes[1], vus = []; for (let t = 0; t < tics; t++) {
// c.etat.coeurs[0].tresor[0] = 1000; … } return vus; », et levait une TypeError au tic 3 642.)
function proposer(souche, tics, premiere) {
  const vus = [];
  let m = null, c = null, j = null, parties = 0;
  for (let t = 0; t < tics; t++) {
    if (m === null || c.etat.coeurs.length === 0 || j.etat.coeurs.length === 0) { m = lieuTroc(souche); c = m.organismes[2]; j = m.organismes[1]; parties++; }
    c.etat.coeurs[0].tresor[0] = 1000;
    j.etat.coeurs[0].tresor[0] = 50; j.etat.coeurs[0].tresor[1] = 60;
    forcerContact(m, 2);
    const n = m.evenements.length;
    avancer(m);
    for (let a = n; a < m.evenements.length; a++) if (m.evenements[a].type === 'trocPropose') vus.push(m.evenements[a]);
    if (premiere && vus.length > 0) break;
  }
  vus.parties = parties;
  return vus;
}

test('J3-20 (5) : Carmin ne publie jamais trocPropose sur 6 000 tics (témoin : Azur, au même lieu, propose)', () => {
  const carmin = proposer(3, 6000, false);
  assert.equal(carmin.length, 0, 'Carmin');
  assert.ok(carmin.parties >= 1, `${carmin.parties} parties`);
  assert.ok(proposer(2, 6000, true).length >= 1, 'témoin : Azur propose');
});
