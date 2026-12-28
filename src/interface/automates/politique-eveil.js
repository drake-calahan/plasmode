// PLASMODE v2 — la politique du scripté d'Éveil (cahier du J1, § 2.2), pure et sans état : elle lit la vue d'une trame
// (lecteur-trame.js) et la distance d'écran de ses cellules (vue-ecran.js, distancesCorps), et remplit la liste des
// commandes à soumettre (formes du § 3.4, sans org : soumettreJoueur l'ajoute).
// - Elle décide sur la trame de chaque fin de pouls (tic ≡ 59 mod 60), et seulement sur elle.
// - Ses candidats sont les flocons révélés non vides (champ 7), ni épinglés ni à centre occupé par le corps. Un flocon
//   est épinglé quand une épingle (champ 9), une cible en attente d'un jeton (champ 10) ou un Appel qu'elle vient de poser
//   tombe dans son disque.
// - Note d'un candidat : reste/(1 + d), d étant la distance d'écran, en cellules, de la cellule vivante la plus proche à
//   son centre. À note égale, le plus petit numéro gagne.
// - Chaque jeton libre va au meilleur candidat restant (appeler, typeAppel « gisement », sur son centre) ; sans candidat,
//   au centre de la tache non épinglée la plus proche (« etendue » ; à distance égale, le plus petit numéro). Elle tient
//   au plus 2 Appels à la fois : épingles, cibles en attente et Appels nouveaux.
// - Sans jeton libre, elle remplace l'épingle de plus faible note (à note égale, celle du plus petit numéro) si le
//   meilleur candidat la dépasse d'au moins 50 %. Une épingle hors de tout flocon révélé (sur une tache, sur le sol) a
//   la note 0 ; une épingle sur un flocon révélé a la note de ce flocon.
import {
  GI_NUMERO, GI_X, GI_Y, GI_RESTE, GI_TENU_RAYON, GI_LARGEUR, GI_LIGNES, TA_NUMERO, TA_CX, TA_CY, TA_RAYON, TA_LARGEUR,
  TA_LIGNES, EP_NUMERO, EP_X, EP_Y, EP_LARGEUR, EP_LIGNES, JE_LIBRES, JE_PREMIER, JE_X, JE_Y, JE_LARGEUR, JE_LIGNES, JOUEUR,
  VIDE, rayonDe,
} from '../lecteur-trame.js';
import { gisementDe, LOIN } from '../vue-ecran.js';

/** Au plus 2 Appels à la fois. */
export const APPELS_MAX = 2;
/** Le meilleur candidat remplace l'épingle la plus faible s'il la dépasse d'au moins 50 %. */
export const MARGE_REMPLACEMENT = 1.5;
const POULS = 60, FIN_DE_POULS = 59;

const dansDisque = (x, y, cx, cy, r) => (x - cx) * (x - cx) + (y - cy) * (y - cy) <= r * r;

// La distance d'écran de la cellule (x, y), LOIN hors de la maille.
function distanceA(vue, distances, x, y) {
  return x >= 0 && y >= 0 && x < vue.W && y < vue.H ? distances[y * vue.W + x] : LOIN;
}

// Le disque de centre (cx, cy) et de rayon r est-il épinglé : une épingle, une cible en attente ou un Appel déjà posé
// dans `sortie` y tombe-t-il ?
function epingle(vue, cx, cy, r, sortie) {
  const E = vue.epingles, J = vue.jetons;
  for (let p = 0; p < EP_LIGNES; p++) {
    const b = p * EP_LARGEUR;
    if (E[b + EP_NUMERO] !== VIDE && dansDisque(E[b + EP_X], E[b + EP_Y], cx, cy, r)) return true;
  }
  for (let j = 0; j < JE_LIGNES; j++) {
    const b = JE_PREMIER + j * JE_LARGEUR;
    if (J[b + JE_X] >= 0 && dansDisque(J[b + JE_X], J[b + JE_Y], cx, cy, r)) return true;
  }
  for (let a = 0; a < sortie.length; a++) if (dansDisque(sortie[a].x, sortie[a].y, cx, cy, r)) return true;
  return false;
}

/** La note du flocon de la ligne r du champ 7 : reste/(1 + d), d en cellules (distances : en cinquièmes). */
export function noteFlocon(vue, distances, r) {
  const g = vue.gisements, b = r * GI_LARGEUR;
  return g[b + GI_RESTE] / (1 + distanceA(vue, distances, g[b + GI_X], g[b + GI_Y]) / 5);
}

// La ligne du meilleur candidat (note la plus haute, puis plus petit numéro), ou -1.
function meilleurCandidat(vue, distances, sortie) {
  const g = vue.gisements, P = vue.proprio, W = vue.W, H = vue.H;
  let meilleur = -1, noteMeilleur = 0, numeroMeilleur = 0;
  for (let r = 0; r < GI_LIGNES; r++) {
    const b = r * GI_LARGEUR, numero = g[b + GI_NUMERO], x = g[b + GI_X], y = g[b + GI_Y];
    if (numero < 0 || !(g[b + GI_RESTE] > 0)) continue;   // ligne vide, flocon vide
    if (x >= 0 && y >= 0 && x < W && y < H && P[y * W + x] === JOUEUR) continue;   // centre occupé par le corps
    if (epingle(vue, x, y, rayonDe(g[b + GI_TENU_RAYON]), sortie)) continue;
    const n = noteFlocon(vue, distances, r);
    if (meilleur < 0 || n > noteMeilleur || (n === noteMeilleur && numero < numeroMeilleur)) { meilleur = r; noteMeilleur = n; numeroMeilleur = numero; }
  }
  return meilleur;
}

// La ligne de la tache non épinglée dont le centre est le plus proche (puis le plus petit numéro), ou -1.
function tacheLaPlusProche(vue, distances, sortie) {
  const t = vue.taches;
  let meilleure = -1, dMeilleure = 0, numeroMeilleure = 0;
  for (let r = 0; r < TA_LIGNES; r++) {
    const b = r * TA_LARGEUR, numero = t[b + TA_NUMERO], x = t[b + TA_CX], y = t[b + TA_CY];
    if (numero < 0 || epingle(vue, x, y, t[b + TA_RAYON], sortie)) continue;
    const d = distanceA(vue, distances, x, y);
    if (meilleure < 0 || d < dMeilleure || (d === dMeilleure && numero < numeroMeilleure)) { meilleure = r; dMeilleure = d; numeroMeilleure = numero; }
  }
  return meilleure;
}

/**
 * Remplit `sortie` (un tableau, vidé d'abord) des commandes du scripté d'Éveil pour la trame lue dans `vue`, avec
 * `distances` la distance d'écran de ses cellules (distancesCorps) ; rend leur nombre (0 hors des fins de pouls).
 */
export function politiqueEveil(vue, distances, sortie) {
  sortie.length = 0;
  if (vue.tic % POULS !== FIN_DE_POULS) return 0;
  const J = vue.jetons, E = vue.epingles, G = vue.gisements, T = vue.taches, libres = J[JE_LIBRES];
  let actifs = 0;
  for (let p = 0; p < EP_LIGNES; p++) if (E[p * EP_LARGEUR + EP_NUMERO] !== VIDE) actifs++;
  for (let j = 0; j < JE_LIGNES; j++) if (J[JE_PREMIER + j * JE_LARGEUR + JE_X] >= 0) actifs++;
  for (let places = Math.min(libres, APPELS_MAX - actifs); places > 0; places--) {
    const g = meilleurCandidat(vue, distances, sortie);
    if (g >= 0) {
      sortie.push({ type: 'appeler', x: G[g * GI_LARGEUR + GI_X], y: G[g * GI_LARGEUR + GI_Y], typeAppel: 'gisement' });
      continue;
    }
    const t = tacheLaPlusProche(vue, distances, sortie);
    if (t < 0) break;
    sortie.push({ type: 'appeler', x: T[t * TA_LARGEUR + TA_CX], y: T[t * TA_LARGEUR + TA_CY], typeAppel: 'etendue' });
  }
  if (libres > 0) return sortie.length;
  // Sans jeton libre : la règle des 50 %.
  const g = meilleurCandidat(vue, distances, sortie);
  if (g < 0) return sortie.length;
  let faible = -1, numeroFaible = 0, noteFaible = 0;
  for (let p = 0; p < EP_LIGNES; p++) {
    const b = p * EP_LARGEUR, numero = E[b + EP_NUMERO], x = E[b + EP_X], y = E[b + EP_Y];
    if (numero === VIDE) continue;
    const r = x >= 0 && y >= 0 && x < vue.W && y < vue.H ? gisementDe(vue, y * vue.W + x) : -1;
    const n = r >= 0 ? noteFlocon(vue, distances, r) : 0;
    if (faible < 0 || n < noteFaible || (n === noteFaible && numero < numeroFaible)) { faible = p; numeroFaible = numero; noteFaible = n; }
  }
  if (faible >= 0 && noteFlocon(vue, distances, g) >= MARGE_REMPLACEMENT * noteFaible)
    sortie.push({ type: 'remplacer', epingle: numeroFaible, x: G[g * GI_LARGEUR + GI_X], y: G[g * GI_LARGEUR + GI_Y] });
  return sortie.length;
}
