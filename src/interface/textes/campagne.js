// PLASMODE v2 — la source unique de la campagne (cahier du jalon 2, § 5.5, § 4.6 ; lot I, I5). CAMPAGNE dit, dans l'ordre
// des lieux de l'acte I (LIEUX_ACTE_I de src/jeu/campagne.js), le nom de chaque lieu, son acte, son jour, son titre
// (« Acte I · Jour 2 · Le détour »), sa question (celle de la table du § 1) et sa page du carnet. La carte de titre, le
// bandeau, la carte de fin, le carnet et la page du site y lisent nom, jour et titre ; aucun autre fichier n'écrit un nom
// de lieu (carnet-acte1.test.mjs le vérifie). Données seules, sans DOM ni monde.
import { PAGES_ACTE_I, pageJour5 } from './acte1.js';

const gele = o => Object.freeze(o);
const lieu = (id, nom, jour, question) => gele({ lieu: id, nom, acte: 1, jour, titre: `Acte I · Jour ${jour} · ${nom}`, question, page: PAGES_ACTE_I[jour] });

/** Les lieux de l'acte I : `{ lieu, nom, acte, jour, titre, question, page }` (page : `{ titre, texte }`, ou les deux
 * variantes du jour 5, `{ titre, devoree, eteinte, epargnee }`). */
export const CAMPAGNE = gele([
  lieu('eveil', 'Éveil', 1, 'Où as-tu faim ?'),
  lieu('detour', 'Le détour', 2, 'Un chemin ou deux ?'),
  lieu('contact', 'Premier contact', 3, 'Dévorer ou épargner ?'),
  lieu('lampe', 'La lampe', 5, 'Quand avancer ?'),
]);

/** Le titre du lieu de rang r : « Acte I · Jour n · Nom ». */
export const titreLieu = r => CAMPAGNE[r]?.titre ?? '';
/** Le nom du lieu de rang r. */
export const nomLieu = r => CAMPAGNE[r]?.nom ?? '';
/** Le rang d'un lieu par son identifiant ('eveil', 'detour', 'contact', 'lampe') ; −1 sinon. */
export const rangLieu = id => CAMPAGNE.findIndex(c => c.lieu === id);

/**
 * La page du carnet du lieu de rang r, `{ titre, texte }` ; le jour 5 selon `porte` : `{ sort, azurVivante }` (pageJour5
 * d'acte1.js).
 */
export function pageDuLieu(r, porte = {}) {
  const p = CAMPAGNE[r]?.page;
  if (!p) return { titre: '', texte: '' };
  return { titre: p.titre, texte: p.texte ?? pageJour5(porte ?? {}) };
}
