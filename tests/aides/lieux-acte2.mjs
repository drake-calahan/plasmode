// Lot I4 : les lieux factices de l'acte II, copiés tels quels de tests/campagne-rivales.test.mjs (J3-26, lot R5), pour
// tests/contres-page.test.mjs (décision 116 e). campagne-rivales.test.mjs garde sa copie (l'essai n'est pas retouché).
import { readFileSync } from 'node:fs';
import { LIEUX_ACTE_I, LIEUX_ACTE_II, creerCampagne, partieDuLieu, finirLieu } from '../../src/jeu/campagne.js';
import { mondeDe } from '../../src/jeu/partie.js';
import { sansS1 } from '../../tools/moteurs/lieux-s1.js';

const lireJSON = nom => JSON.parse(readFileSync(new URL(`../../src/logique/lieux/${nom}.json`, import.meta.url), 'utf8'));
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
  const d = sansS1(lireJSON('eveil'));  // (S1 : sans les données S1 du lieu)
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
export const LIEUX_FACTICES = {
  ...Object.fromEntries(LIEUX_ACTE_I.map(n => [n, lireJSON(n)])),
  ...Object.fromEntries(LIEUX_ACTE_II.map((n, a) => [n, lieuFactice(n, 4 + a, RIVALES_FACTICES[n])])),
};

/** Une issue fabriquée (l'issue posée à la main, comme la règle du lieu la poserait). */
function issue(P, etat, cause) {
  const I = mondeDe(P).etat.lieu.issue;
  I.etat = etat; I.cause = cause; I.tic = mondeDe(P).tic;
}
export const rivaleDe = (m, souche) => m.organismes.find((o, a) => a > 1 && o && o.etatJ2 && o.etatJ2.souche === souche) ?? null;
/** Un état porté fabriqué de fin de La lampe (forme du J2, plus les champs neufs que La lampe et la pioche écrivent). */
export const porteFinLampe = () => ({
  genome: [1, 0, 2, 0, 0, 0, 0, 0],
  expressionEnAttente: { locus: 2, allele: 1 },
  marques: [0, 0, 0, 0, 0, 0, 0, 3, 1, 2, 0, 0, 1, 0],
  profil: [4, 2, 1, 3, 5, 0, 1, 1, 0, 2, 1, 0],
  azur: { sort: 'epargnee', humeur: 3 },
  devoresAPorter: 1,
  lampeEvitee: 1,
  marquesDepuisPioche: 4,
});

export const jouerJusqua = (c, rang) => { while (c.rang < rang) { const P = partieDuLieu(c); issue(P, 'gagne', 'objectif'); finirLieu(c, P); } };

