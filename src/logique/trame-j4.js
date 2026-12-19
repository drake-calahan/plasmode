// PLASMODE v2 — les champs du J4 de la trame (cahier du J4, § 3.3 ; docs/v2/trame.md), écrits depuis l'état déclaré, à la
// suite des champs de l'acte II (trame.js, ecrireTrame : un appel). Chaque lot de L11 à L17 y pose son champ.

import { CM_LARGEUR } from './trame-format.js';

/**
 * Écrit les champs du J4 de la trame dans les vues `v` du tampon (trame.js). Champ 60 (lot L11, tâche 1a ; le modèle est
 * le champ 36) : sur les cellules vivantes du joueur, mt[M] (composition[2]·m + mtEcart[2]), la satisfaction en M du
 * dernier transport (travail sK[2]), le stock de M (stock mobile (capacite·m + capaciteVeine·vol)·φ plus la réserve) ; 0
 * ailleurs, et à 0 partout à K < 3 ou sans joueur (écrit une fois par tampon). Aucune allocation.
 */
export function ecrireJ4(v, monde, org) {
  const cm = v.cellulesM, N = monde.N;
  if (cm === undefined) return;
  if (monde.K < 3 || org === null) {
    if (v.j4Vide !== true) { cm.fill(0); v.j4Vide = true; }
    return;
  }
  v.j4Vide = false;
  const proprio = monde.proprio, m = monde.m, vol = monde.vol, ecart = monde.mtEcart[2], phi = monde.phi[2], prov = monde.provision[2];
  const T = monde.travail, sK = T !== undefined && T.sK !== undefined ? T.sK[2] : null, P = org.P;
  const comp = P.composition[2], cap = P.capacite[2], capV = P.capaciteVeine[2];
  for (let i = 0; i < N; i++) {
    const j = CM_LARGEUR * i;
    if (proprio[i] !== 1) { cm[j] = 0; cm[j + 1] = 0; cm[j + 2] = 0; continue; }
    const mi = m[i];
    cm[j] = comp * mi + ecart[i]; cm[j + 1] = sK !== null ? sK[i] : 0; cm[j + 2] = (cap * mi + capV * vol[i]) * phi[i] + prov[i];
  }
}
