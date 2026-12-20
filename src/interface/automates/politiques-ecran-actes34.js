// PLASMODE v2 — les politiques à l'écran des actes III et IV (cahier du J4, § 5.3 ; lot L11, tâche 5) : appelées par
// creerPolitiqueEcran (politiques-ecran.js) par un renvoi d'une ligne. Le Noir joue la politique de son Scripté
// (politique-noir.js, ses options par défaut : parade, l'Œil voué dès qu'une carte l'offre, le calibre forcé) sur la vue
// observée (vue-observee.js, qui refait aussi les champs 61, 64, 41 et 24 : vue-observee-actes34.js) ; ses commandes se
// jouent par gestes (automates/ecran.js, parGestes : appeler, vouer, pioche).
// (Corrections après la contre-épreuve, m7) creerPolitiqueEcranActes34 rend la politique à l'écran entière, comme
// creerPolitiqueEcran, mais décide aussi sur la première trame qu'elle lit : un lieu des actes III et IV part d'un départ
// pré-simulé (le Noir : première trame au tic 1 200, qui n'est pas une fin de pouls), et son Scripté décide sur sa première
// trame (tools/automates/scripte-noir.mjs) ; ensuite, aux fins de pouls et pioche ouverte, comme avant. Forme d'avant :
// creerPolitiqueEcran ne décidait qu'aux fins de pouls (première décision au tic 1 259).
import { politiqueNoir, creerMemoireNoir, COMMANDES_NOIR } from './politique-noir.js';
import { creerVueObservee } from './vue-observee.js';
import { decide } from './scripte.js';
import { distancesCorps } from '../vue-ecran.js';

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

/**
 * La politique à l'écran du lieu `lieu` des actes III et IV, de même forme que creerPolitiqueEcran : `{ decider(o, sortie),
 * memoire, vue() }`, ou null (un lieu qui n'en a pas). Elle décide sur la première sortie d'observer qu'elle lit, puis
 * aux fins de pouls et quand la pioche est ouverte.
 */
export function creerPolitiqueEcranActes34(lieu, options = {}) {
  const a = politiqueEcranActes34(lieu, options);
  if (a === null) return null;
  const { politique, memoire } = a, vo = creerVueObservee();
  let distances = new Int32Array(0), derniere = null, premiere = true;
  return {
    memoire,
    vue: () => derniere,
    decider(o, sortie) {
      sortie.length = 0;
      if (!premiere && !decide(o.tic) && !(o.pioche && o.pioche.etat === 1)) return 0;
      premiere = false;
      const v = vo.lire(o);
      if (distances.length < v.N) distances = new Int32Array(v.N);
      distancesCorps(v, distances);
      derniere = v;
      return politique(v, distances, sortie, memoire);
    },
  };
}
