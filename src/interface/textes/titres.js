// PLASMODE v2 : le titre d'une bulle de première fois (décision 254 b, point 7 du cahier du J3, § 0.136 ; tâche T2b-20). Il nomme ce qui arrive au joueur, la rivale par son nom. Forme d'avant : le nom du dessin
// (« Flèche jaune », « Cœur dans un losange »), que la légende garde (signes.js, LEGENDE_SIGNES) : un joueur neuf cherchait le losange, et ne savait pas de qui était le cœur. Le premier cœur d'une rivale et le
// second n'ont pas le même titre. Un mot écrit sur la carte (« Peu de sucre ») reste le titre de sa phrase (241 a, premieres.js).
import { nomSouche, deSouche } from './acte1.js';
import { MOT_BRAS_COUPE, TITRE_PLAIE, titreSecond } from './signes.js';

const nom = s => nomSouche(s), duCoeur = s => `Cœur ${deSouche(nom(s))}`;
/** Par clé de signe (premieres.js, SIGNES_DITS) : le titre ; `s`, la souche de la rivale. `coupe` : 0, ce n'est pas une rivale qui t'a coupé, ou l'écran ne le sait plus. */
const TITRES = Object.freeze({
  avance: () => 'Tu avances ici', recule: () => 'Tu recules ici', coupe: s => (s > 0 ? `${nom(s)} t'a coupé` : MOT_BRAS_COUPE), ciseaux: s => `${nom(s)} va couper`, mord: s => `${nom(s)} mord ici`, finit: () => 'Ta Morsure s\'éteint',
  coeurAzur: duCoeur, secondAzur: titreSecond, coeurPerdu: s => `${duCoeur(s)}, hors de vue`, nait: titreSecond, second: () => titreSecond(0), presse: s => `Tu presses le cœur ${deSouche(nom(s))}`, mange: s => `${nom(s)} mange ici`, repas: s => `${nom(s)} mange ici`,
  ordreAzur: s => `Ordre ${deSouche(nom(s))}`, odeur: () => 'Un flocon caché', mur: () => 'Un mur', grise: s => `Bras coupé ${deSouche(nom(s))}`, plaie: () => TITRE_PLAIE,
});
/** Le titre du signe `cle` ; null, il n'en a pas d'autre que son mot. */
export const titreBulle = (cle, souche = 0) => TITRES[cle]?.(souche) ?? null;

/** Le début d'une phrase que son titre remplace, quand ce n'est pas le titre même. */
const TETES = Object.freeze({ coeurPerdu: duCoeur, ordreAzur: s => `Appel ${deSouche(nom(s))}` });
/** Ce que dit la phrase quand son titre a déjà tout dit. */
const RIEN_DE_PLUS = Object.freeze({ coeurAzur: 'Touche-le : sa feuille s\'ouvre.', odeur: 'Ton Appel y est déjà.' });
/** La phrase de la souris (`dit`), sous le titre de `cle` : elle ne le redit pas. « Un mur : aucun bras n'y passe » devient « Aucun bras n'y passe. » */
export function phraseSousTitre(cle, souche, dit) {
  const tete = TETES[cle]?.(souche) ?? titreBulle(cle, souche);
  if (dit === null || tete === null || !dit.startsWith(tete)) return dit;
  const suite = /^(?:\.|\s?:)\s*(.*)$/s.exec(dit.slice(tete.length)); if (suite === null) return dit;
  return suite[1] === '' ? RIEN_DE_PLUS[cle] ?? dit : suite[1][0].toUpperCase() + suite[1].slice(1);
}
