// PLASMODE v2 — le cœur et le trésor. Le cœur est une cellule ordinaire dont la vocation (`tissu`) vaut 1 ; le pouls
// part de lui. Il prélève le surplus qui lui parvient (voir transport.js : un puits proportionnel à ce qui dépasse
// `phiCoeur`, modulé par le battement) ; ce prélèvement tire des troncs vers lui et entre dans le TRÉSOR de
// l'organisme (`org.etat.tresor[k]`, un compte de matière), plafonné par `tresorMax[k]` : le trop-plein brûle.
// Un cœur mort renaît au battement suivant sur la cellule aux plus grosses veines ; un cœur affamé se déplace d'une
// cellule par seconde à travers le corps, par défaut vers le barycentre de l'absorption de nourriture (il suit le corps
// qui migre ; les deux autres règles du prototype le ramenaient vers les zones épuisées, d'où vient le sucre recyclé).

import { ordre, publier, ouverte } from './monde.js';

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

/**
 * Étape d'une fois par seconde : un cœur affamé (presque plus de surplus de sucre) passe sur une voisine de son corps,
 * selon `coeurMobile` : 3, la plus proche du barycentre lissé de l'absorption (org.etat.baryX / baryPoids, baryY /
 * baryPoids : voir transport.js), s'il est plus proche qu'elle ; 1, celle d'où vient le plus fort flux net entrant de
 * sucre (flux lissé Qm de l'arête) ; 2, la plus riche en sucre ; 0, il ne bouge pas. Égalité : la première voisine.
 */
export function deplacerCoeurs(monde) {
  const orgs = ordre(monde), { L, voisin, proprio } = monde, phi = monde.phi[0];
  for (let o = 0; o < orgs.length; o++) {
    const org = orgs[o], P = org.P, E = org.etat, c = E.coeur, id = org.id, regle = P.coeurMobile;
    if (c < 0 || proprio[c] !== id || regle === 0) continue;
    if (phi[c] - P.phiCoeur[0] >= P.faimCoeur) continue;
    let b = c;
    if (regle === 3) {
      if (!(E.baryPoids > 0)) continue;
      const tx = E.baryX / E.baryPoids, ty = E.baryY / E.baryPoids, cx = c % L - tx, cy = ((c / L) | 0) - ty;
      let bd = cx * cx + cy * cy;
      for (let d = 0; d < 8; d++) {
        const j = c + voisin[d]; if (proprio[j] !== id || !ouverte(monde, c, d)) continue;
        const dx = j % L - tx, dy = ((j / L) | 0) - ty, dd = dx * dx + dy * dy; if (dd < bd) { bd = dd; b = j; }
      }
    } else if (regle === 2) {
      let bp = phi[c];
      for (let d = 0; d < 8; d++) { const j = c + voisin[d]; if (proprio[j] === id && ouverte(monde, c, d) && phi[j] > bp) { bp = phi[j]; b = j; } }
    } else {
      // l'arête k de c mène à j (flux signé de c vers j) ; l'arête k de h mène à c (flux signé de h vers c)
      const Qm = monde.Qm[0]; let bq = 0;
      for (let k = 0; k < 4; k++) {
        const j = c + voisin[2 * k], qj = -Qm[4 * c + k]; if (proprio[j] === id && ouverte(monde, c, 2 * k) && qj > bq) { bq = qj; b = j; }
        const h = c + voisin[2 * k + 1], qh = Qm[4 * h + k]; if (proprio[h] === id && ouverte(monde, c, 2 * k + 1) && qh > bq) { bq = qh; b = h; }
      }
    }
    if (b !== c) placerCoeur(monde, org, b);
  }
}

/** Crédite le trésor du prélèvement du cœur (`quantite` du nutriment k pendant ce tic) ; le trop-plein brûle. */
export function crediterTresor(monde, org, k, quantite) {
  const e = org.etat, P = org.P, dt = monde.dt;
  let t = e.tresor[k] + quantite;
  e.cumul.coeur[k] += quantite;
  const max = P.tresorMax[k];
  // trop-plein (calculé à chaque appel, nul le plus souvent : un cas rare ne désoptimise pas le transport)
  const exces = t - max, trop = exces > 0 ? exces : 0;
  if (exces > 0) t = max;
  monde.brule[k] += trop; e.cumul.gaspille[k] += trop;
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
