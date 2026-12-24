// PLASMODE v2 — la source unique de la campagne (cahier du jalon 2, § 5.5, § 4.6 ; lot I, I5). CAMPAGNE dit, dans l'ordre
// des lieux de l'acte I (LIEUX_ACTE_I de src/jeu/campagne.js), le nom de chaque lieu, son acte, son jour, son titre
// (« Acte I · Jour 2 · Le détour »), sa question (celle de la table du § 1) et sa page du carnet. La carte de titre, le
// bandeau, la carte de fin, le carnet et la page du site y lisent nom, jour et titre ; aucun autre fichier n'écrit un nom
// de lieu (carnet-acte1.test.mjs le vérifie). Données seules, sans DOM ni monde.
//
// (Lot I5-dédale du J3, partie 5 § 4.2) CAMPAGNE gagne les six lieux de l'acte II, à la suite, dans l'ordre de LIEUX_ACTE_II
// (src/jeu/campagne.js : rangs 4 à 9), avec `acte: 2`, le jour du § 4.1 (Carmin 7, Mer de sel 9, La fièvre 10, Trois
// cœurs 12, Le dédale 13, L'étau 15), le titre « Acte II · Jour n · Nom » et la question du lieu (partie 4 § 3). La page
// d'un lieu de l'acte II vient à son lot I5 : Le dédale a la sienne (jour 13, textes/acte2.js) ; les autres sont null
// (pageDuLieu rend une page vide) jusqu'à leur I5.
import { PAGES_ACTE_I, pageJour5 } from './acte1.js';
import { PAGES_ACTE_II, pageJour7 } from './acte2.js';

const gele = o => Object.freeze(o);
const lieu = (id, nom, jour, question) => gele({ lieu: id, nom, acte: 1, jour, titre: `Acte I · Jour ${jour} · ${nom}`, question, page: PAGES_ACTE_I[jour] });
const lieuII = (id, nom, jour, question) => gele({ lieu: id, nom, acte: 2, jour, titre: `Acte II · Jour ${jour} · ${nom}`, question, page: PAGES_ACTE_II[jour] ?? null });

/** Les lieux de l'acte I : `{ lieu, nom, acte, jour, titre, question, page }` (page : `{ titre, texte }`, ou les deux
 * variantes du jour 5, `{ titre, devoree, eteinte, epargnee }`). */
export const CAMPAGNE = gele([
  lieu('eveil', 'Éveil', 1, 'Où as-tu faim ?'),
  lieu('detour', 'Le détour', 2, 'Un chemin ou deux ?'),
  lieu('contact', 'Premier contact', 3, 'Dévorer ou épargner ?'),
  lieu('lampe', 'La lampe', 5, 'Quand avancer ?'),
  lieuII('carmin', 'Carmin', 7, 'Que gardes-tu, sachant que ça pourrit ?'),
  lieuII('merdesel', 'Mer de sel', 9, 'Que paies-tu pour passer ?'),
  lieuII('fievre', 'La fièvre', 10, 'Que sacrifies-tu pour sauver le reste ?'),
  lieuII('troiscoeurs', 'Trois cœurs', 12, 'Jusqu\'où un seul cœur te tient-il ?'),
  lieuII('dedale', 'Le dédale', 13, 'Que vaut un chemin qui ne mène nulle part ?'),
  lieuII('etau', 'L\'étau', 15, 'Où te replies-tu ?'),
]);

/** Le titre du lieu de rang r : « Acte I · Jour n · Nom ». */
export const titreLieu = r => CAMPAGNE[r]?.titre ?? '';
/** Le nom du lieu de rang r. */
export const nomLieu = r => CAMPAGNE[r]?.nom ?? '';
/** Le rang d'un lieu par son identifiant ('eveil', 'detour', 'contact', 'lampe', puis ceux de l'acte II) ; −1 sinon. */
export const rangLieu = id => CAMPAGNE.findIndex(c => c.lieu === id);

/**
 * La page du carnet du lieu de rang r, `{ titre, texte }` ; le jour 5 selon `porte` : `{ sort, azurVivante }` (pageJour5
 * d'acte1.js) ; le jour 7 selon `porte` : `{ lampeEvitee }` (pageJour7 d'acte2.js) ; un lieu de l'acte II sans page encore (son I5 à venir) : `{ titre: '', texte: '' }`.
 */
export function pageDuLieu(r, porte = {}) {
  const p = CAMPAGNE[r]?.page;
  if (!p) return { titre: '', texte: '' };
  // Une page de l'acte II n'a pas de variantes : la même page gelée, quelle que soit la porte ; (lot I5-carmin) sauf le
  // jour 7, choisi par `porte.lampeEvitee` (pageJour7 d'acte2.js).
  if (CAMPAGNE[r].acte === 2) return CAMPAGNE[r].jour === 7 ? pageJour7(porte ?? {}) : p;
  return { titre: p.titre, texte: p.texte ?? pageJour5(porte ?? {}) };
}
