// PLASMODE v2 — le cœur et le trésor. Le cœur est une cellule ordinaire dont la vocation (`tissu`) vaut 1 ; le pouls
// part de lui. Il prélève le surplus qui lui parvient (voir transport.js : un puits proportionnel à ce qui dépasse
// `phiCoeur`, modulé par le battement) ; ce prélèvement tire des troncs vers lui et entre dans le TRÉSOR de
// l'organisme (`org.etat.tresor[k]`, un compte de matière), plafonné par `tresorMax[k]` : le trop-plein brûle.
// Un cœur mort renaît au battement suivant sur la cellule aux plus grosses veines ; un cœur affamé remonte le courant.

import { ordre, publier } from './monde.js';

/** Place le cœur de `org` sur la cellule i (elle doit appartenir à l'organisme). */
export function placerCoeur(monde, org, i) {
  const c = org.etat.coeur;
  if (c >= 0 && monde.proprio[c] === org.id) monde.tissu[c] = 0;
  org.etat.coeur = i;
  if (i >= 0) monde.tissu[i] = 1;
}

/** Le cœur est mort : il renaît sur la cellule vivante aux plus grosses veines (la première en cas d'égalité). */
export function replacerCoeur(monde, org) {
  const liste = org.liste, vol = monde.vol, ancien = org.etat.coeur;
  let b = -1, bv = -1;
  for (let a = 0; a < org.n; a++) { const i = liste[a]; if (vol[i] > bv) { bv = vol[i]; b = i; } }
  placerCoeur(monde, org, b);
  if (b >= 0 && b !== ancien) publier(monde, 'coeurDeplace', { org: org.id, de: ancien, vers: b, cause: 'mort' });
  return b;
}

/** Étape d'une fois par seconde : un cœur affamé (presque plus de surplus de sucre) passe sur la voisine la plus riche. */
export function deplacerCoeurs(monde) {
  const orgs = ordre(monde);
  for (let o = 0; o < orgs.length; o++) {
    const org = orgs[o], P = org.P, c = org.etat.coeur, id = org.id;
    if (c < 0 || monde.proprio[c] !== id || !P.coeurMobile) continue;
    const phi = monde.phi[0];
    if (phi[c] - P.phiCoeur[0] >= P.faimCoeur) continue;
    let b = c, bp = phi[c];
    for (let d = 0; d < 8; d++) { const j = c + monde.voisin[d]; if (monde.proprio[j] === id && phi[j] > bp) { bp = phi[j]; b = j; } }
    if (b !== c) placerCoeur(monde, org, b);
  }
}

/** Crédite le trésor du prélèvement du cœur (`quantite` du nutriment k pendant ce tic) ; le trop-plein brûle. */
export function crediterTresor(monde, org, k, quantite) {
  const e = org.etat, P = org.P, dt = monde.dt;
  let t = e.tresor[k] + quantite;
  e.cumul.coeur[k] += quantite;
  const max = P.tresorMax[k];
  if (t > max) { const trop = t - max; t = max; monde.brule[k] += trop; e.cumul.gaspille[k] += trop; }
  e.tresor[k] = t;
  const taux = quantite / dt;
  e.prelevement[k] = taux;
  e.revenu[k] += (taux - e.revenu[k]) * dt / P.tauRevenu;
}

/**
 * Dépense `quantite` du nutriment k du trésor de `org` (elle brûle : c'est le prix d'un acte). Rend false, sans rien
 * débiter, si le trésor ne suffit pas ou si la quantité n'est pas un nombre positif.
 */
export function depenser(monde, org, k, quantite) {
  if (!org || (k | 0) !== k || k < 0 || k >= monde.K || typeof quantite !== 'number' || !(quantite >= 0) || quantite === Infinity) return false;
  if (org.etat.tresor[k] < quantite) return false;
  org.etat.tresor[k] -= quantite; monde.brule[k] += quantite; org.etat.cumul.depense[k] += quantite;
  return true;
}
