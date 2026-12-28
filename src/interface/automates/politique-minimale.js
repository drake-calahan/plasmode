// PLASMODE v2 — la politique du scripté minimal (cahier du J1, § 2.2), pure et sans état : elle lit la vue d'une trame
// (lecteur-trame.js) et la distance d'écran de ses cellules (vue-ecran.js, distancesCorps), et remplit la liste des
// commandes à soumettre (formes du § 3.4, sans org).
// - Elle décide sur la trame de chaque tic ≡ 9 (mod 10).
// - Elle pose un seul Appel à la fois : rien tant qu'une épingle est posée ou qu'un jeton attend une cible (le précédent
//   n'est pas atteint), ni sans jeton libre. Elle n'envoie aucune autre commande.
// - L'Appel va au centre du gisement révélé non vide le plus proche dont le corps n'occupe pas le centre (typeAppel
//   « gisement ») ; à défaut, au centre de la tache la plus proche (« etendue »). La distance est la distance d'écran du
//   centre ; à distance égale, le plus petit numéro.
import {
  GI_NUMERO, GI_X, GI_Y, GI_RESTE, GI_LARGEUR, GI_LIGNES, TA_NUMERO, TA_CX, TA_CY, TA_LARGEUR, TA_LIGNES, EP_NUMERO,
  EP_LARGEUR, EP_LIGNES, JE_LIBRES, JE_PREMIER, JE_X, JE_LARGEUR, JE_LIGNES, JOUEUR, VIDE,
} from '../lecteur-trame.js';

const PERIODE = 10, PHASE = 9;

/**
 * Remplit `sortie` (un tableau, vidé d'abord) de la commande du scripté minimal pour la trame lue dans `vue`, avec
 * `distances` la distance d'écran de ses cellules (distancesCorps) ; rend le nombre de commandes (0 ou 1).
 */
export function politiqueMinimale(vue, distances, sortie) {
  sortie.length = 0;
  if (vue.tic % PERIODE !== PHASE) return 0;
  const J = vue.jetons, E = vue.epingles, G = vue.gisements, T = vue.taches, P = vue.proprio, W = vue.W, H = vue.H;
  if (!(J[JE_LIBRES] > 0)) return 0;
  for (let p = 0; p < EP_LIGNES; p++) if (E[p * EP_LARGEUR + EP_NUMERO] !== VIDE) return 0;
  for (let j = 0; j < JE_LIGNES; j++) if (J[JE_PREMIER + j * JE_LARGEUR + JE_X] >= 0) return 0;
  let meilleur = -1, dMeilleur = 0, numeroMeilleur = 0;
  for (let r = 0; r < GI_LIGNES; r++) {
    const b = r * GI_LARGEUR, numero = G[b + GI_NUMERO], x = G[b + GI_X], y = G[b + GI_Y];
    if (numero < 0 || !(G[b + GI_RESTE] > 0) || !(x >= 0 && y >= 0 && x < W && y < H)) continue;
    const c = y * W + x;
    if (P[c] === JOUEUR) continue;   // le corps occupe le centre
    if (meilleur < 0 || distances[c] < dMeilleur || (distances[c] === dMeilleur && numero < numeroMeilleur)) { meilleur = r; dMeilleur = distances[c]; numeroMeilleur = numero; }
  }
  if (meilleur >= 0) {
    sortie.push({ type: 'appeler', x: G[meilleur * GI_LARGEUR + GI_X], y: G[meilleur * GI_LARGEUR + GI_Y], typeAppel: 'gisement' });
    return 1;
  }
  for (let r = 0; r < TA_LIGNES; r++) {
    const b = r * TA_LARGEUR, numero = T[b + TA_NUMERO], x = T[b + TA_CX], y = T[b + TA_CY];
    if (numero < 0 || !(x >= 0 && y >= 0 && x < W && y < H)) continue;
    const d = distances[y * W + x];
    if (meilleur < 0 || d < dMeilleur || (d === dMeilleur && numero < numeroMeilleur)) { meilleur = r; dMeilleur = d; numeroMeilleur = numero; }
  }
  if (meilleur < 0) return 0;
  sortie.push({ type: 'appeler', x: T[meilleur * TA_LARGEUR + TA_CX], y: T[meilleur * TA_LARGEUR + TA_CY], typeAppel: 'etendue' });
  return 1;
}
