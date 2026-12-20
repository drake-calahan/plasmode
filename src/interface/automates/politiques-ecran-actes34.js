// PLASMODE v2 — les politiques à l'écran des actes III et IV (cahier du J4, § 5.3 ; lot L11, tâche 5) : appelées par
// creerPolitiqueEcran (politiques-ecran.js) par un renvoi d'une ligne. Le Noir joue la politique de son Scripté
// (politique-noir.js, ses options par défaut : parade, l'Œil voué dès qu'une carte l'offre, le calibre forcé) sur la vue
// observée (vue-observee.js, qui refait aussi les champs 61, 64, 41 et 24 : vue-observee-actes34.js) ; ses commandes se
// jouent par gestes (automates/ecran.js, parGestes : appeler, vouer, pioche).
import { politiqueNoir, creerMemoireNoir, COMMANDES_NOIR } from './politique-noir.js';

/** Les lieux des actes III et IV dont l'automate à l'écran a une politique. */
export const LIEUX_ECRAN_ACTES34 = Object.freeze(['noir']);
/** Les types des commandes qu'émet le Scripté de chacun (le seuil « chaque commande paraît » de verifier-ecran). */
export const COMMANDES_SCRIPTE_ACTES34 = Object.freeze({ noir: COMMANDES_NOIR });

/** `{ politique, memoire }` du lieu `lieu` des actes III et IV, ou null (un lieu qui n'en a pas). */
export function politiqueEcranActes34(lieu, options = {}) {
  switch (lieu) {
    case 'noir': return { politique: politiqueNoir, memoire: creerMemoireNoir(options) };
    default: return null;
  }
}
