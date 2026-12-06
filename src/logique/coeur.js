// PLASMODE v2 — le cœur et le trésor. Le cœur est une cellule ordinaire dont la vocation (`tissu`) vaut 1 ; le pouls
// part de lui. Il prélève le surplus qui lui parvient (voir transport.js : un puits proportionnel à ce qui dépasse
// `phiCoeur`, modulé par le battement) ; ce prélèvement tire des troncs vers lui et entre dans le TRÉSOR de
// l'organisme (`org.etat.tresor[k]`, un compte de matière), plafonné par `tresorMax[k]` : le trop-plein brûle.
// Un cœur mort renaît au battement suivant sur la cellule aux plus grosses veines ; un cœur affamé se déplace d'une
// cellule par seconde à travers le corps, par défaut vers le barycentre de l'absorption de nourriture (il suit le corps
// qui migre ; les deux autres règles du prototype le ramenaient vers les zones épuisées, d'où vient le sucre recyclé).
// Un cœur resté sur un petit morceau quand le corps s'est coupé en deux (moins de la moitié des cellules) passe dans le
// plus grand morceau : sinon le gros du corps n'a plus ni pouls ni puits qui y tire des troncs.

import { ordre, publier, ouverte } from './monde.js';

/**
 * Place le cœur de `org` sur la cellule i, qui doit lui appartenir (sinon une erreur : le cœur n'est jamais posé sur un
 * mur ni sur un autre organisme) ; i = -1 : plus de cœur.
 */
export function placerCoeur(monde, org, i) {
  if (i >= 0 && monde.proprio[i] !== org.id) throw new Error(`placerCoeur : la cellule ${i} n'est pas à l'organisme ${org.id}`);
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

/** Tableaux de travail du cœur : morceau de chaque cellule (étiquette), pile du parcours, taille de chaque morceau. */
export function installerCoeur(monde) {
  const N = monde.N, T = monde.travail;
  T.morceau = new Int32Array(N).fill(-1); T.pileMorceau = new Int32Array(N); T.tailleMorceau = new Int32Array(N);
}

/** Étiquette `e` le morceau de la cellule `depart` (cellules de l'organisme reliées par des pas ouverts) ; rend sa taille. */
function etiqueter(monde, org, depart, e) {
  const { proprio, voisin, mur, pasX, pasY } = monde, T = monde.travail, etiquette = T.morceau, pile = T.pileMorceau, id = org.id;
  let h = 0, taille = 0;
  pile[h++] = depart; etiquette[depart] = e;
  while (h > 0) {
    const i = pile[--h]; taille++;
    for (let d = 0; d < 8; d++) {
      const j = i + voisin[d];   // (une cellule de l'organisme n'est pas un mur : seuls les coins d'une diagonale comptent)
      if (proprio[j] === id && etiquette[j] < 0 && (mur[i + pasX[d]] | mur[i + pasY[d]]) === 0) { etiquette[j] = e; pile[h++] = j; }
    }
  }
  return taille;
}

/**
 * Si le morceau du cœur a moins de la moitié des cellules du corps et qu'un autre morceau est plus grand, le cœur passe
 * dans le plus grand (le premier trouvé dans l'ordre de org.liste en cas d'égalité), sur sa cellule aux plus grosses
 * veines, comme un cœur mort qui renaît. Rend true s'il a bougé. Tous les morceaux sont étiquetés, la cellule visée est
 * cherchée et le cœur est placé à chaque appel, par le même chemin qu'il bouge ou non (le morceau du cœur passe le
 * premier ; il est replacé sur lui-même quand il ne bouge pas) : le jour où le corps se coupe, la version optimisée de
 * la fonction ne rencontre aucun accès ni appel qu'elle n'aurait jamais vu (une désoptimisation). Pour la même raison,
 * ce saut ne publie pas d'événement (coeurDeplace est réservé au cœur mort qui renaît) : l'interface le voit dans
 * org.etat.coeur.
 */
export function rassemblerCoeur(monde, org) {
  const n = org.n, c = org.etat.coeur, id = org.id;
  if (c < 0 || monde.proprio[c] !== id) return false;
  const T = monde.travail, etiquette = T.morceau, taille = T.tailleMorceau, liste = org.liste, vol = monde.vol;
  for (let a = 0; a < n; a++) etiquette[liste[a]] = -1;
  let nb = 0, grand = 0, tGrand = 0;
  for (let a = -1; a < n; a++) {
    const i = a < 0 ? c : liste[a];
    if (etiquette[i] >= 0) continue;
    const t = etiqueter(monde, org, i, nb);
    taille[nb] = t;
    if (t > tGrand) { tGrand = t; grand = nb; }
    nb++;
  }
  let b = c, bv = -1;
  for (let a = 0; a < n; a++) { const i = liste[a]; if (etiquette[i] === grand && vol[i] > bv) { bv = vol[i]; b = i; } }
  // (comparaisons sans court-circuit : la seconde n'est jamais sautée)
  const bouge = ((2 * taille[0] < n) & (grand !== 0)) === 1, vers = bouge ? b : c;
  placerCoeur(monde, org, vers);   // (sur place quand il ne bouge pas)
  return bouge;
}

/**
 * Étape d'une fois par seconde. D'abord, un cœur séparé du gros du corps passe dans le plus grand morceau
 * (`coeurMorceau`, rassemblerCoeur) ; sinon, un cœur affamé (presque plus de surplus de sucre) passe sur une voisine de
 * son corps, selon `coeurMobile` : 3, la plus proche du barycentre lissé de l'absorption (org.etat.baryX / baryPoids,
 * baryY / baryPoids : voir transport.js), s'il est plus proche qu'elle ; 1, celle d'où vient le plus fort flux net
 * entrant de sucre (flux lissé Qm de l'arête) ; 2, la plus riche en sucre ; 0, il ne bouge pas. Égalité : la première voisine.
 */
export function deplacerCoeurs(monde) {
  const orgs = ordre(monde), { L, voisin, proprio } = monde, phi = monde.phi[0];
  for (let o = 0; o < orgs.length; o++) {
    const org = orgs[o], P = org.P, E = org.etat, c = E.coeur, id = org.id, regle = P.coeurMobile;
    if (c < 0 || proprio[c] !== id) continue;
    if (P.coeurMorceau === 1 && rassemblerCoeur(monde, org)) continue;
    if (regle === 0) continue;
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
