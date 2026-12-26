// Le lieu d'essai du départ pré-simulé (J3-11, J3-18 ; lot C3) : un lieu de l'acte II fabriqué sur la maille d'Éveil,
// partagé par tests/depart-simule.test.mjs et tests/sauvegarde.test.mjs.
import { readFileSync } from 'node:fs';
import { sansS1 } from '../../tools/moteurs/lieux-s1.js';

const lireJSON = nom => JSON.parse(readFileSync(new URL(`../../src/logique/lieux/${nom}.json`, import.meta.url), 'utf8'));
const copie = o => JSON.parse(JSON.stringify(o));

// le journal du départ : deux Appels au tic 0 (le gisement de P, colonie, à 12 cellules du départ, et le gisement 1),
// un Appel d'étendue au tic 120 (une commande au milieu du départ)
export const JOURNAL = [
  { tic: 0, commande: { type: 'appeler', x: 40, y: 52, typeAppel: 'gisement' } },
  { tic: 0, commande: { type: 'appeler', x: 68, y: 52, typeAppel: 'gisement' } },
  { tic: 120, commande: { type: 'appeler', x: 52, y: 70, typeAppel: 'etendue' } },
];

// Un lieu de l'acte II fabriqué sur la maille d'Éveil (comme tests/lieux-acte2.test.mjs, sans rivale) : deux nutriments,
// une colonie de P (gisement 5), le laborantin commun ; `departSimule` donné par `tics` (null : aucun départ).
export function lieuDepart(tics, journal = JOURNAL) {
  const d = sansS1(lireJSON('eveil'));  // (S1 : sans les données S1 du lieu)
  d.nom = 'essaiDepart'; d.rang = 4; d.acte = 2; d.nutriments = 2; d.refLieu = 300; d.succession = false;
  d.gisements.push({ numero: 5, x: 40, y: 52, rayon: 2, richesse10: 15, odorat: 6, colonie: { capacite: 120, taux1000: 150 } });
  d.notions = ['appel', 'cran', 'poussee', 'coupe', 'morsure', 'traiter', 'curiosite', 'retenue'];
  d.aides = ['rendre', 'garde', 'exprimer'];
  d.lentilles = ['flux', 'solidite', 'besoins'];
  d.rivales = []; d.fin = 7210;
  d.objectif = { type: 'stock', k: 1, quantite: 100, colonies: 60, a: 7200 };
  d.ambitions = [1, 2, 5, 6, 7];
  d.observateur = {
    type: 'laborantin', plafond: 3, seuilNiveau: 6,
    lampe: { fu10: 40, duree: 720, octants: 2, absorption10: 0 },
    sel: { rayon: 12, duree: 1800 },
    antibiotique: { rayon: 20, duree: 1800, perte10: 30 },
  };
  d.vigilanceDepart = 0; d.marquesOffertes = [1, 2, 3, 4]; d.pioche = true;
  if (tics !== null) d.departSimule = { tics, journal: copie(journal) };
  return d;
}
