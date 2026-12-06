// PLASMODE v2 — structures du réseau : les gisements vus par la reconnaissance (les « grains » du prototype).
// Un site est un gisement posé par poserGisement : les cellules dont monde.gisement vaut son numéro. Le site d'indice s
// est le gisement de numéro s + 1 ; au-delà de maxGisements, un gisement est ignoré et compté. Son centre est le
// barycentre de ses cellules (gCentre : la cellule qui le contient, centre arrondi, celle du nœud du site), son rayon la
// plus grande distance d'une cellule au centre. Il est vivant tant qu'il lui
// reste de la matière (somme des réserves de ses cellules, tous nutriments) ; il est touché par un organisme si une
// de ses cellules appartient à cet organisme.
// L'index se déduit de monde.gisement : il est refait quand le nombre de gisements change (un gisement posé en cours de
// partie compte dès la passe suivante, même sous le corps) et après une restauration ; les distances entre sites sont
// refaites aussi quand les murs changent (empreinte des murs : aucun compteur à tenir par qui pose ou retire un mur).

import { LOIN } from '../distances.js';

/**
 * Empreinte des murs : les indices des cellules murées, mélangés (FNV-1a). Elle change dès qu'un mur est posé ou retiré,
 * par n'importe quel code, et ne dépend que des murs : un monde et sa copie restaurée ont la même. Un balayage de la
 * maille : le tableau de bord ne la lit que quand il peut refaire ses chemins (au plus une passe sur tableauPeriode).
 */
export function empreinteMurs(monde) {
  const mur = monde.mur, N = mur.length; let h = 0x811c9dc5 | 0;
  for (let i = 0; i < N; i++) if (mur[i] !== 0) h = Math.imul(h ^ i, 16777619);
  return h;
}

/** Refait l'index des sites si le nombre de gisements a changé (ou après une restauration : sitesVersion = −1). */
export function majSites(monde, X) {
  const liste = monde.etat.gisements, nG = liste ? liste.length - 1 : 0;
  if (nG === X.sitesVersion) return;
  X.sitesVersion = nG;
  const G = X.G, n = nG < G ? nG : G, gis = monde.gisement, N = X.N, L = X.L, { siteDeb, siteCells, gX, gY, gRayon, gTaille, gCentre } = X;
  X.nSites = n; X.sitesIgnores = nG - n;
  // cellules de chaque site, par numéro puis par indice (deux passages : compte, puis rangement)
  for (let s = 0; s <= n; s++) siteDeb[s] = 0;
  for (let i = 0; i < N; i++) { const g = gis[i]; if (g > 0 && g <= n) siteDeb[g]++; }
  for (let s = 1; s <= n; s++) siteDeb[s] += siteDeb[s - 1];
  for (let s = 0; s < n; s++) gTaille[s] = siteDeb[s];       // position d'écriture provisoire
  for (let i = 0; i < N; i++) { const g = gis[i]; if (g > 0 && g <= n) siteCells[gTaille[g - 1]++] = i; }
  for (let s = 0; s < n; s++) {
    const a = siteDeb[s], b = siteDeb[s + 1]; let sx = 0, sy = 0;
    gTaille[s] = b - a;
    for (let k = a; k < b; k++) { const c = siteCells[k]; sx += c % L; sy += (c / L) | 0; }
    const cx = b > a ? sx / (b - a) : 0, cy = b > a ? sy / (b - a) : 0; let r2 = 0;
    for (let k = a; k < b; k++) { const c = siteCells[k], dx = c % L - cx, dy = ((c / L) | 0) - cy, d = dx * dx + dy * dy; if (d > r2) r2 = d; }
    gX[s] = cx; gY[s] = cy; gRayon[s] = Math.sqrt(r2); gCentre[s] = Math.round(cy) * L + Math.round(cx);
  }
  X.dGeo.fill(-1); X.dLibre.fill(-1);   // les distances entre gisements dépendent des sites et des murs
}

/** État des sites pour l'organisme en cours : vivant (matière restante), touché (une cellule de l'organisme). */
export function etatSites(monde, X) {
  const { siteDeb, siteCells, gVivant, gTouche, gNoeud } = X, proprio = monde.proprio, id = X.id, K = monde.K, reserve = monde.reserve;
  for (let s = 0; s < X.nSites; s++) {
    let reste = 0, t = 0;
    for (let k = siteDeb[s]; k < siteDeb[s + 1]; k++) {
      const c = siteCells[k];
      for (let q = 0; q < K; q++) { const v = reserve[q][c]; if (v > 0) reste += v; }
      if (proprio[c] === id) t = 1;
    }
    gVivant[s] = reste > 0 ? 1 : 0; gTouche[s] = t; gNoeud[s] = -1;
  }
}

/** La cellule c porte-t-elle encore de la matière (tous nutriments) ? */
export function celluleNourrie(monde, c) {
  const K = monde.K, reserve = monde.reserve;
  for (let q = 0; q < K; q++) if (reserve[q][c] > 0) return true;
  return false;
}

/**
 * Distances entre les centres des sites des terminaux, pour l'arbre couvrant minimal, écrites dans dTerm (nt × nt,
 * symétrique) : euclidienne si aucun mur ne coupe la ligne droite, sinon géodésique (distances.js : chanfrein 5-7 autour
 * des murs, facteurs de longueur des arêtes quand le monde a un bruit de longueur). La géodésique d'une paire est
 * toujours calculée depuis le site de plus petit indice (une somme de flottants dépend de son sens) : le résultat ne
 * dépend pas de l'ordre des demandes. Les deux tables (ligne libre ou non, géodésique) sont des caches de valeurs
 * déduites des murs et des sites. Toutes les paires sont faites ici, dans une boucle : l'arbre couvrant les demande
 * toutes, et une fonction appelée une fois par paire n'était compilée par le moteur qu'après des centaines de passes
 * (chaque nombre décimal qu'elle calculait d'ici là était mis en boîte sur le tas).
 */
export function distancesSites(monde, X, termSite, nt, dTerm) {
  if (!X.dGeoValide || X.dGeoMurs !== X.mursEmpreinte) oublierDistances(X);   // empreinte des murs lue par le tableau de bord
  const G = X.G, gX = X.gX, gY = X.gY, dLibre = X.dLibre, dGeo = X.dGeo;
  for (let a = 0; a < nt; a++) {
    dTerm[a * nt + a] = 0;
    for (let b = a + 1; b < nt; b++) {
      const sa = termSite[a], sb = termSite[b], s = sa < sb ? sa : sb, t = sa < sb ? sb : sa, i = s * G + t; let d = 0;
      if (s !== t) {
        if (dLibre[i] < 0) dLibre[i] = ligneLibre(monde, X, s, t);
        if (dLibre[i]) { const ex = gX[s] - gX[t], ey = gY[s] - gY[t]; d = Math.sqrt(ex * ex + ey * ey); }
        else { if (dGeo[i] < 0) geodesiques(monde, X, s); d = dGeo[i]; }
      }
      dTerm[a * nt + b] = d; dTerm[b * nt + a] = d;
    }
  }
}
function oublierDistances(X) { X.dGeo.fill(-1); X.dLibre.fill(-1); X.dGeoMurs = X.mursEmpreinte; X.dGeoValide = true; }
// 1 si aucun mur ne coupe la ligne droite entre les centres (arrondis) des sites s et t
function ligneLibre(monde, X, s, t) {
  const L = X.L, mur = monde.mur, gX = X.gX, gY = X.gY, x0 = Math.round(gX[s]), y0 = Math.round(gY[s]), x1 = Math.round(gX[t]), y1 = Math.round(gY[t]), dx = x1 - x0, dy = y1 - y0;
  const n = Math.max(Math.abs(dx), Math.abs(dy));
  for (let k = 1; k < n; k++) { const x = Math.round(x0 + dx * k / n), y = Math.round(y0 + dy * k / n); if (mur[y * L + x]) return 0; }
  return 1;
}
// géodésiques depuis le centre du site s : remplit la ligne de s pour tous les sites d'indice plus grand
function geodesiques(monde, X, s) {
  const G = X.G, D = X.distances, src = X.sourceGeo, dGeo = X.dGeo; src[0] = X.gCentre[s];
  D.calculer(monde.mur, src, 1, LOIN, monde.bruitLongueur > 0 ? monde.facteurLongueur : null);
  const dist = D.dist;
  for (let g = s + 1; g < X.nSites; g++) { const v = dist[X.gCentre[g]]; dGeo[s * G + g] = v < LOIN ? v / 5 : 1e6; }
}
