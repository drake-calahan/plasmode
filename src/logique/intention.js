// PLASMODE v2 — l'attrait des intentions. Chaque organisme a un champ `attrait` (champOrganisme) que ses pointes
// lisent : l'attrait d'une cellule est porteeIntention − (distance géodésique à la cible la plus proche), nul au-delà
// de la portée ; les murs se contournent (distances.js, métrique de chanfrein 5-7, chaque pas allongé par le facteur de
// longueur de son arête quand le monde a un bruitLongueur). Ce fichier ne fait que calculer ce
// champ à partir d'une liste de cellules cibles : la gestion des intentions (commandes appeler et rappeler, numéros,
// intention atteinte) se construit par-dessus.

import { creerDistances, PAS, LOIN } from './distances.js';

/** Déclare les tableaux de travail : le calculateur de distances et la liste des cibles. */
export function installerIntention(monde) {
  monde.travail.distances = creerDistances(monde.L, monde.H);
  monde.travail.cibles = new Int32Array(64);
}

/**
 * Recalcule `org.attrait` pour les cellules cibles `cibles[0..n-1]` (sans cible : attrait nul partout).
 * N'alloue rien ; à appeler quand les intentions changent, pas à chaque tic.
 */
export function calculerAttrait(monde, org, cibles, n = cibles.length) {
  const att = org.attrait;
  if (n === 0) { att.fill(0); return; }
  const portee = org.P.porteeIntention, calc = monde.travail.distances;
  calc.calculer(monde.mur, cibles, n, Math.ceil(portee * PAS), monde.bruitLongueur > 0 ? monde.facteurLongueur : null);
  const dist = calc.dist, N = monde.N;
  for (let i = 0; i < N; i++) { const d = dist[i]; const v = d < LOIN ? portee - d / PAS : 0; att[i] = v > 0 ? v : 0; }
}

/** Raccourci : une seule cible, la cellule (x, y). */
export function viserCellule(monde, org, x, y) {
  const c = monde.travail.cibles; c[0] = y * monde.L + x;
  calculerAttrait(monde, org, c, 1);
}
