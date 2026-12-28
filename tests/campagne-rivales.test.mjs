// J3-26 Retour des rivales et Humeur bornée (cahier du jalon 3, partie 2 § 3.7 ; lot R5).
// Mesure du cahier : creerCampagne et partieDuLieu (src/jeu/campagne.js) avec trois issues fabriquées par souche :
// dévorée, fusionnée, épargnée à Humeur +9 et à −8. Quatre cas :
//   (1) dévorée ou fusionnée : culture neuve de sa souche, Humeur 0 ;
//   (2) épargnée : Humeur +5 et −5 au lieu suivant ;
//   (3) contre-allèle posé au chargement quand la partie 3 en fournit un (la table `contres` de creerCampagne, celle de
//       assets/arene/contres.json au lot E7 ; evolution/glyphes.js, appliquerContre) ;
//   (4) une sauvegarde du J2 (`azur`) se lit sans perte.
// Les lieux de l'acte II sont les lieux factices de tests/campagne-acte2.test.mjs (copiés ici), les issues posées à la
// main. Les cas (1), (2) et (4) tiennent depuis le lot L1 (porterActeII, appliquerRivales) ; le cas (3) est du lot R5.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  LIEUX_ACTE_I, LIEUX_ACTE_II, creerCampagne, partieDuLieu, finirLieu, ecrireBlocCampagne, lireBlocCampagneII, TAILLE_BLOC_CAMPAGNE,
} from '../src/jeu/campagne.js';
import { mondeDe } from '../src/jeu/partie.js';
import { profilFin } from '../src/logique/evolution/marques.js';
import { CATEGORIES_FIN } from '../src/logique/corps.js';
import { FAMILLES_CONTRE } from '../src/logique/evolution/glyphes.js';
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

const jouerJusqua = (c, rang) => { while (c.rang < rang) { const P = partieDuLieu(c); issue(P, 'gagne', 'objectif'); finirLieu(c, P); } };

test('J3-26 (1) : une rivale dévorée ou fusionnée revient en culture neuve de sa souche, Humeur 0 (les données en donnent une autre)', () => {
  // le Lichen de Mer de sel (rang 5) fusionné, Humeur 7 : à Trois cœurs (rang 7, données : Humeur −1), Humeur 0, sa goutte
  // de 40, non épargné, rien de pris
  {
    const c = aCarmin(21); jouerJusqua(c, 5);
    const P = partieDuLieu(c), m = mondeDe(P), li = rivaleDe(m, 4);
    li.humeur[0] = 7; li.etatJ2.fusionnee = true;
    issue(P, 'gagne', 'objectif'); finirLieu(c, P);
    assert.deepEqual(c.porte.rivales[4], { sort: 'fusionnee', humeur: 0 });
    jouerJusqua(c, 7);
    const n = rivaleDe(mondeDe(partieDuLieu(c)), 4);
    assert.equal(n.humeur[0], 0, 'fusionné : Humeur 0, et non −1 des données');
    assert.equal(n.n, 40, 'culture neuve : sa goutte de 40'); assert.equal(n.etatJ2.epargnee, false);
    assert.ok([...n.etatJ2.prise].every(v => v === 0) && n.etatJ2.fusionnee !== true, 'rien de porté du lieu d\'avant');
  }
  // Carmin dévorée à Carmin (rang 4), Humeur −6 : à L'étau (rang 9, données : Humeur 2), Humeur 0, goutte de 40
  {
    const c = aCarmin(22);
    const P = partieDuLieu(c), m = mondeDe(P), ca = rivaleDe(m, 3);
    ca.humeur[0] = -6; ca.n = 0; ca.etatJ2.touchees = 1; m.etatJ2.observateur.devoresAPorter = 2;
    issue(P, 'gagne', 'objectif'); finirLieu(c, P);
    assert.deepEqual(c.porte.rivales[3], { sort: 'devoree', humeur: 0 });
    jouerJusqua(c, 9);
    const n = rivaleDe(mondeDe(partieDuLieu(c)), 3);
    assert.equal(n.humeur[0], 0, 'dévorée : Humeur 0, et non 2 des données'); assert.equal(n.n, 40); assert.equal(n.etatJ2.epargnee, false);
  }
});

test('J3-26 (2) : une rivale épargnée revient avec son Humeur bornée : +9 → +5, −8 → −5 au lieu suivant où sa souche joue', () => {
  for (const [h, attendu] of [[9, 5], [-8, -5]]) {
    const c = aCarmin(23); jouerJusqua(c, 5);
    const P = partieDuLieu(c), li = rivaleDe(mondeDe(P), 4);
    li.humeur[0] = h; li.etatJ2.epargnee = true;
    issue(P, 'gagne', 'objectif'); finirLieu(c, P);
    assert.deepEqual(c.porte.rivales[4], { sort: 'epargnee', humeur: attendu });
    jouerJusqua(c, 7);
    const n = rivaleDe(mondeDe(partieDuLieu(c)), 4);
    assert.equal(n.humeur[0], attendu, `Humeur ${h} bornée à ${attendu} à Trois cœurs`);
    assert.equal(n.etatJ2.epargnee, true, 'épargné le reste');
  }
});

test('J3-26 (3) : une rivale qui revient reçoit au chargement le contre-allèle de la famille dominante du joueur, quand la table en fournit un', () => {
  // un profil porté dont la famille dominante a un contre (celui de porteFinLampe domine en catégorie 3, sans contre :
  // FAMILLES_CONTRE), et une table qui donne à chaque famille un contre distinct
  const profil = [4, 2, 1, 3, 5, 0, 4, 1, 0, 0, 1, 0];
  const s = profilFin(profil, new Float64Array(CATEGORIES_FIN));
  let dom = -1; for (let k = 0; k < CATEGORIES_FIN; k++) if (s[k] > 0 && (dom < 0 || s[k] > s[dom])) dom = k;
  const famille = FAMILLES_CONTRE[dom];
  assert.ok(famille !== null, `la famille dominante (${dom}) a un contre`);
  const contres = { reseau: { locus: 0, allele: 1 }, predation: { locus: 1, allele: 1 }, alliance: { locus: 2, allele: 1 }, sobriete: { locus: 3, allele: 1 } };
  const x = contres[famille];
  const lieux = LIEUX, partie = (avec, rang) => { const c = creerCampagne({ graine: 24, lieux, contres: avec ? contres : null }); c.rang = 4; c.porte = { ...porteFinLampe(), profil }; jouerJusqua(c, rang); return mondeDe(partieDuLieu(c)); };
  // Carmin à Carmin (rang 4) : jamais rencontrée, elle ne revient pas : aucun contre
  assert.ok(rivaleDe(partie(true, 4), 3).genome.every(v => v === 0), 'Carmin à sa première entrée : génome sauvage');
  // le Lichen de Trois cœurs (rang 7) revient de Mer de sel : le contre posé, et exprimé
  const avec = rivaleDe(partie(true, 7), 4), sans = rivaleDe(partie(false, 7), 4);
  assert.equal(avec.genome[x.locus], x.allele, `le contre de « ${famille} » posé (locus ${x.locus}, allèle ${x.allele})`);
  assert.equal(avec.genome.reduce((t, v) => t + (v !== 0 ? 1 : 0), 0), 1, 'un seul locus changé');
  assert.ok(sans.genome.every(v => v === 0), 'sans table (partie 3 non livrée) : rien');
  const differe = Object.keys(sans.P).some(k => typeof sans.P[k] === 'number' && sans.P[k] !== avec.P[k]);
  assert.ok(differe, 'le contre est exprimé au chargement : des paramètres changent');
  // Azur de L'étau (rang 9) revient de Premier contact : le contre aussi
  assert.equal(rivaleDe(partie(true, 9), 2).genome[x.locus], x.allele, 'Azur à L\'étau');
});

test('J3-26 (4) : une sauvegarde du J2 (`azur`) se lit sans perte : sort et Humeur d\'Azur arrivent à L\'étau', () => {
  for (const azur of [{ sort: 'epargnee', humeur: 3 }, { sort: null, humeur: -4 }]) {
    const j2 = creerCampagne({ graine: 25, lieux: LIEUX });
    j2.rang = 4; j2.porte = { ...porteFinLampe(), azur };
    delete j2.porte.lampeEvitee; delete j2.porte.marquesDepuisPioche;
    const v = new DataView(new ArrayBuffer(TAILLE_BLOC_CAMPAGNE));
    ecrireBlocCampagne(j2, v, 0);
    const c = lireBlocCampagneII(v, 0, { lieux: LIEUX });
    assert.deepEqual(c.porte.azur, azur); assert.deepEqual(c.porte.rivales[2], azur);
    jouerJusqua(c, 9);
    assert.deepEqual(c.porte.rivales[2], azur, 'portée intacte de Carmin à Le dédale');
    const az = rivaleDe(mondeDe(partieDuLieu(c)), 2);
    assert.equal(az.humeur[0], azur.humeur, 'Azur de L\'étau : l\'Humeur de la sauvegarde');
    assert.equal(az.etatJ2.epargnee, azur.sort === 'epargnee');
  }
});
