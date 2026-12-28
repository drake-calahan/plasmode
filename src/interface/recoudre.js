// PLASMODE v2 — l'Appel que [Relier] reprend quand aucun n'est libre (décision 249 b du cahier du J3, § 0.131) : celui d'une de tes épingles posée sur la part qu'il recoud. L'écran le nomme avant
// le geste, et la logique refait le même choix à la commande (src/logique/intention.js, epingleARecoudre ; tests/recoudre-249.test.mjs les compare). « Sur la part » : la cible est au-delà de la coupe ;
// par le chemin, la cellule de ton corps la plus proche d'elle est sur la part détachée, comme pour « Bras coupé » (arret.js). Des fonctions pures de la vue : ni dessin, ni geste.
import { JOUEUR, TYPES_EPINGLE, TYPE_MORSURE, EP_NUMERO, EP_X, EP_Y, EP_TYPE, EP_LARGEUR, EP_LIGNES, VIDE } from './lecteur-trame.js';
import { distancesVers, partDetachee, INATTEIGNABLE } from './route.js';

const REPRISES = Object.freeze([TYPES_EPINGLE.gisement, TYPES_EPINGLE.etendue, TYPES_EPINGLE.route, TYPES_EPINGLE.tenir]);
let part = new Uint8Array(0), dist = new Int32Array(0);

/** L'épingle dont un Relier par `chemin` (relier.js, ses deux bouts compris) prendrait l'Appel : { rang, numero }, son rang sur la carte (de 1) et son numéro ; null si aucune n'est sur la part. */
export function appelQuiRecoud(vue, chemin) {
  const { N, W, proprio, epingles: E } = vue;
  if (part.length !== N) { part = new Uint8Array(N); dist = new Int32Array(N); }
  if (!partDetachee(vue, chemin[0], part) && !partDetachee(vue, chemin[chemin.length - 1], part)) return null;
  const milieu = chemin[chemin.length >> 1];
  let mieux = null, d = INATTEIGNABLE;
  for (let r = 0; r < EP_LIGNES; r++) {
    const b = r * EP_LARGEUR;
    if (E[b + EP_NUMERO] === VIDE || !REPRISES.includes(E[b + EP_TYPE])) continue;
    distancesVers(vue, E[b + EP_Y] * W + E[b + EP_X], dist);
    let dedans = INATTEIGNABLE, dehors = INATTEIGNABLE;
    for (let i = 0; i < N; i++) if (proprio[i] === JOUEUR) { if (part[i] === 1) dedans = Math.min(dedans, dist[i]); else dehors = Math.min(dehors, dist[i]); }
    if (dedans < dehors && dist[milieu] < d) { mieux = { rang: r + 1, numero: E[b + EP_NUMERO] }; d = dist[milieu]; }
  }
  return mieux;
}

/** Combien d'Appels tiennent tes Morsures, si toutes tes épingles en sont ; 0 sinon. */
export function appelsQuiMordent(vue) {
  const E = vue.epingles;
  let n = 0;
  for (let r = 0; r < EP_LIGNES; r++) { const b = r * EP_LARGEUR; if (E[b + EP_NUMERO] === VIDE) continue; if (E[b + EP_TYPE] !== TYPE_MORSURE) return 0; n++; }
  return n;
}
