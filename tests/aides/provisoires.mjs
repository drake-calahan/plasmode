// Relevé des noms provisoires (cahier du jalon 2, § 7.9, I5 ; § 0.6, décision 24 c ; § 0.7, décision 26 g) : il s'ajoute
// au relevé du lexique (aides/lexique.mjs) pour les textes de l'acte I. Chaque nom de la liste est comparé en minuscule :
// - un nom qui s'écrit entre crochets (un bouton : « Prendre », « Fantôme 10 pouls ») est refusé sur un libellé de bouton
//   sans ses crochets (le libellé entier, ou en mot entier), et dans une phrase avec ses crochets (« [prendre] ») ; le verbe
//   courant reste permis dans une phrase (« elle va prendre ce flocon ») ;
// - un nom sans crochets (« exploratrice ») est refusé partout, en mot entier, au singulier comme au pluriel.
// `noms` : les entrées { nom, crochets } à refuser ; le test des textes y passe les noms dont le terme est arrêté par le
// directeur (RENOMMAGES_ARRETES), et le relevé lui-même est éprouvé sur la liste entière, avec des textes faits pour lui.

import { NOMS_PROVISOIRES } from '../../src/interface/textes/acte1.js';

const LETTRE = '\\p{L}\\p{M}\\p{N}';
const echapper = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/'/g, '[\'’]').replace(/ /g, '[\\s\\u00a0\\u202f]+');
const motEntier = (forme, pluriel) => new RegExp(`(?<![${LETTRE}])${echapper(forme)}${pluriel ? 's?' : ''}(?![${LETTRE}])`, 'gu');

/**
 * Les noms provisoires d'un texte : [{ regle: 'provisoire', forme, position }].
 * @param {string} texte
 * @param {{ bouton?: boolean, noms?: { nom: string, crochets: boolean }[] }} [options]
 */
export function releverProvisoires(texte, { bouton = false, noms = NOMS_PROVISOIRES } = {}) {
  const bas = texte.toLowerCase(), manques = [];
  for (const { nom, crochets } of noms) {
    const n = nom.toLowerCase();
    let re;
    if (!crochets) re = motEntier(n, true);
    else if (bouton) re = motEntier(n, false);
    else re = new RegExp(`\\[\\s*${echapper(n)}\\s*\\]`, 'gu');
    for (const m of bas.matchAll(re)) manques.push({ regle: 'provisoire', forme: texte.slice(m.index, m.index + m[0].length), position: m.index });
  }
  return manques.sort((a, b) => a.position - b.position);
}
