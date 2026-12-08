// PLASMODE v2 — structures du réseau : les gisements vus par la reconnaissance.
// Un site est un amas de gisements collés : les cellules dont monde.gisement vaut le numéro d'un gisement posé par
// poserGisement, deux gisements étant collés quand une cellule de l'un est voisine (8-connexité) d'une cellule de l'autre
// — sauf par une diagonale au coin d'un mur, que le corps fermera (consigne 4). Un gisement seul est un site ; des
// gisements collés n'en font qu'un, un seul nœud du graphe, même si l'un d'eux n'a pas de veine. Les sites suivent la
// carte des gisements, pas la nourriture : un gisement épuisé reste un site et son amas ne change pas (décision du
// directeur, cahier du jalon 1, § 7.4) ; ce ne sont donc pas les grains du prototype, composantes 8-connexes des cellules
// nourricières, qui suivaient la nourriture. Les sites sont numérotés dans l'ordre du plus petit numéro
// de gisement de leur amas (gNumero, le numéro montré) ; au-delà de maxGisements, un gisement est ignoré et compté. Le
// centre d'un site est le barycentre de ses cellules (gCentre : la cellule qui le contient, centre arrondi, celle du nœud
// du site), son rayon la plus grande distance d'une cellule au centre. Il est vivant tant qu'il lui reste de la matière
// (somme des réserves de ses cellules, tous nutriments) ; il est touché par un organisme si une de ses cellules
// appartient à cet organisme.
// L'index se déduit de monde.gisement : il est refait quand le nombre de gisements change (un gisement posé en cours de
// partie compte dès la passe suivante, même sous le corps), après une restauration, et quand les murs changent (les amas
// en dépendent : le tableau de bord, qui lit l'empreinte des murs, demande alors l'index neuf pour la passe suivante) ;
// les distances entre sites sont refaites aussi quand les murs changent (empreinte des murs : aucun compteur à tenir par
// qui pose ou retire un mur).

import { LOIN } from '../distances.js';

/**
 * Empreinte des murs : les indices des cellules murées, mélangés (FNV-1a). Elle change dès qu'un mur est posé ou retiré,
 * par n'importe quel code, et ne dépend que des murs : un monde et sa copie restaurée ont la même. Un balayage de la
 * maille : le tableau de bord ne la lit que quand il peut refaire ses chemins (au plus une passe sur tableauPeriode).
 */
export function empreinteMurs(monde) {
  const mur = monde.mur, N = mur.length; let h = 0x811c9dc5 | 0;
  for (let i = 0; i < N; i++) if (mur[i] !== 0) h = Math.imul(h ^ i, 16777619);
  return h & 0x3fffffff;          // 30 bits : un petit entier, que l'appel rend sans le mettre en boîte sur le tas
}

/** Site (indice) de la cellule i, ou −1 (hors des gisements, ou gisement ignoré). */
export function siteDe(monde, X, i) { const g = monde.gisement[i]; return g > 0 && g <= X.nGisIndex ? X.siteGis[g] : -1; }

// union de deux amas : la racine est toujours le plus petit numéro
function racineGis(uf, g) { while (uf[g] !== g) { uf[g] = uf[uf[g]]; g = uf[g]; } return g; }
function unirGis(uf, a, b) { const ra = racineGis(uf, a), rb = racineGis(uf, b); if (ra < rb) uf[rb] = ra; else if (rb < ra) uf[ra] = rb; }

/** Refait l'index des sites si le nombre de gisements a changé (ou après une restauration, ou quand les murs ont changé :
 *  sitesVersion = −1). */
export function majSites(monde, X) {
  const liste = monde.etat.gisements, nG = liste ? liste.length - 1 : 0;
  if (nG === X.sitesVersion) return;
  X.sitesVersion = nG;
  const G = X.G, n = nG < G ? nG : G, gis = monde.gisement, mur = monde.mur, N = X.N, L = X.L, H = X.H;
  const { siteDeb, siteCells, gX, gY, gRayon, gTaille, gCentre, gCx, gCy, siteGis, gNumero, ufGis, siteCentre } = X;
  X.nGisIndex = n; X.sitesIgnores = nG - n; X.sitesMurs = empreinteMurs(monde);
  for (let s = 0; s < X.nSites; s++) siteCentre[gCentre[s]] = -1;
  // amas : chaque paire de cellules voisines une fois (voisines E, S, SE, SO) ; une cellule de gisement n'est jamais au
  // bord de la maille (poserGisement ne pose rien sur le bord, qui est fait de murs)
  for (let g = 0; g <= n; g++) ufGis[g] = g;
  for (let y = 1; y < H - 1; y++) for (let i = y * L + 1, fin = y * L + L - 1; i < fin; i++) {
    const g = gis[i]; if (g <= 0 || g > n) continue;
    let h = gis[i + 1]; if (h > 0 && h <= n && h !== g) unirGis(ufGis, g, h);
    h = gis[i + L]; if (h > 0 && h <= n && h !== g) unirGis(ufGis, g, h);
    h = gis[i + L + 1]; if (h > 0 && h <= n && h !== g && mur[i + 1] === 0 && mur[i + L] === 0) unirGis(ufGis, g, h);
    h = gis[i + L - 1]; if (h > 0 && h <= n && h !== g && mur[i - 1] === 0 && mur[i + L] === 0) unirGis(ufGis, g, h);
  }
  // sites, dans l'ordre du plus petit numéro de leur amas (la racine, déjà numérotée quand on rencontre ses membres)
  let ns = 0; siteGis[0] = -1;
  for (let g = 1; g <= n; g++) { const r = racineGis(ufGis, g); if (r === g) { siteGis[g] = ns; gNumero[ns] = g; ns++; } else siteGis[g] = siteGis[r]; }
  X.nSites = ns;
  // cellules de chaque site, par indice (deux passages : compte, puis rangement)
  for (let s = 0; s <= ns; s++) siteDeb[s] = 0;
  for (let i = 0; i < N; i++) { const g = gis[i]; if (g > 0 && g <= n) siteDeb[siteGis[g] + 1]++; }
  for (let s = 1; s <= ns; s++) siteDeb[s] += siteDeb[s - 1];
  for (let s = 0; s < ns; s++) gTaille[s] = siteDeb[s];       // position d'écriture provisoire
  for (let i = 0; i < N; i++) { const g = gis[i]; if (g > 0 && g <= n) siteCells[gTaille[siteGis[g]]++] = i; }
  for (let s = 0; s < ns; s++) {
    const a = siteDeb[s], b = siteDeb[s + 1]; let sx = 0, sy = 0;
    gTaille[s] = b - a;
    for (let k = a; k < b; k++) { const c = siteCells[k]; sx += c % L; sy += (c / L) | 0; }
    const cx = b > a ? sx / (b - a) : 0, cy = b > a ? sy / (b - a) : 0; let r2 = 0;
    for (let k = a; k < b; k++) { const c = siteCells[k], dx = c % L - cx, dy = ((c / L) | 0) - cy, d = dx * dx + dy * dy; if (d > r2) r2 = d; }
    gX[s] = cx; gY[s] = cy; gRayon[s] = Math.sqrt(r2); gCx[s] = Math.round(cx); gCy[s] = Math.round(cy); gCentre[s] = gCy[s] * L + gCx[s];
  }
  for (let s = 0; s < ns; s++) siteCentre[gCentre[s]] = s;
  X.dGeo.fill(-1); X.dLibre.fill(-1);   // les distances entre gisements dépendent des sites et des murs
}

/** État des sites pour l'organisme en cours : vivant (matière restante), touché (une cellule de l'organisme). */
export function etatSites(monde, X) {
  const { siteDeb, siteCells, gVivant, gTouche, gNoeud } = X, proprio = monde.proprio, id = X.id, K = monde.K;
  // (chaque cellule de site est notée nourrie ou non, au tampon de la passe : fragments lit cette note, un entier, au lieu
  // de relire les réserves, des décimaux qu'elle mettait en boîte quand elle tournait dans l'interpréteur ; essai R2
  // « fragments », contre-épreuve du lot 0b du jalon 2, défaut 1)
  // Décision 60 du cahier du jalon 2 : etatSites, appelée une fois par passe, peut rester sans code compilé toute une
  // partie ; elle ne lit donc les réserves que par leurs mots de 16 bits (reservePositive), sans décimal. Un site est
  // vivant si l'une de ses cellules est nourrie : la somme de leurs réserves positives qu'elle comparait à 0 l'est alors
  // aussi, et seulement alors.
  const nourrie = X.celNourrie, nourrieSt = X.celNourrieSt, st = X.stPasse, vues = vuesReserves(monde, X);
  for (let s = 0; s < X.nSites; s++) {
    let vivant = 0, t = 0;
    for (let k = siteDeb[s]; k < siteDeb[s + 1]; k++) {
      const c = siteCells[k]; let nc = 0;
      for (let q = 0; q < K; q++) nc |= reservePositive(vues[q], c);
      nourrie[c] = nc; nourrieSt[c] = st; vivant |= nc;
      if (proprio[c] === id) t = 1;
    }
    gVivant[s] = vivant; gTouche[s] = t; gNoeud[s] = -1;
  }
}
// vues en mots de 16 bits des réserves du monde (une par nutriment), gardées dans le travail et refaites si le tableau
// d'un nutriment a changé (il est le même toute la vie d'un monde : la restauration le remplit sur place)
function vuesReserves(monde, X) {
  const R = monde.reserve, vues = X.vuesReserve, src = X.vuesReserveSrc;
  for (let q = 0; q < monde.K; q++) if (src[q] !== R[q]) { src[q] = R[q]; vues[q] = new Uint16Array(R[q].buffer, R[q].byteOffset, 4 * R[q].length); }
  return vues;
}
// 1 si le décimal de la cellule c (lu par ses quatre mots de 16 bits) est strictement positif — signe nul, pas zéro, pas
// NaN —, comme v > 0 ; 0 sinon. Mot de poids fort : le dernier sur une machine petit-boutiste, le premier sinon.
const PETIT_BOUT = new Uint8Array(new Uint16Array([1]).buffer)[0] === 1, W3 = PETIT_BOUT ? 3 : 0, W2 = PETIT_BOUT ? 2 : 1, W1 = PETIT_BOUT ? 1 : 2, W0 = PETIT_BOUT ? 0 : 3;
function reservePositive(v16, c) {
  const b = 4 * c, h = v16[b + W3], bas = v16[b + W2] | v16[b + W1] | v16[b + W0];
  const signe = h >> 15, nul = (h | bas) === 0 ? 1 : 0, nan = (h & 0x7ff0) === 0x7ff0 && ((h & 0xf) | bas) !== 0 ? 1 : 0;
  return (signe | nul | nan) === 0 ? 1 : 0;
}

/** La cellule c porte-t-elle encore de la matière (tous nutriments) ? (Une cellule de site : sa note de la passe,
 *  posée par etatSites ; une autre : ses réserves, relues.) */
export function celluleNourrie(monde, c, X = null) {
  if (X !== null && X.celNourrieSt[c] === X.stPasse) return X.celNourrie[c] === 1;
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
 * déduites des murs et des sites ; la distance de chaque paire est rangée une fois dans dPaire (dLibre[i] vaut alors 2).
 * Décision 60 du cahier du jalon 2 : distancesSites, appelée une fois par calcul des chemins, est souvent sans code
 * compilé ; elle ne manie que des entiers. Chaque paire passe par paireSites, appelée pour toutes les paires à chaque
 * calcul des chemins (le moteur la compile tôt, dès la chauffe), qui range la distance d'une paire neuve (les nombres à
 * virgule : racine, lecture des distances, division par 5) et la recopie par mots de 16 bits dans dTerm. Avant, la boucle
 * des paires de distancesSites recalculait et recopiait chaque distance en décimaux, mis en boîte quand elle était sans
 * code compilé (de 3 344 à 5 712 octets par calcul des chemins dans la partie de référence) ; avant encore, une fonction
 * appelée pour une paire neuve seulement n'était compilée qu'après des centaines de passes (cahier du jalon 1, § 7.4,
 * lot 0b, tâche 12 : 2 à 2,5 Kio par paire neuve). ligneLibre et geodesiques ne manient que des entiers.
 */
export function distancesSites(monde, X, termSite, nt, dTerm) {
  if (!X.dGeoValide || X.dGeoMurs !== X.mursEmpreinte) oublierDistances(X);   // empreinte des murs lue par le tableau de bord
  const G = X.G;
  for (let a = 0; a < nt; a++) {
    dTerm[a * nt + a] = 0;
    for (let b = a + 1; b < nt; b++) {
      const sa = termSite[a], sb = termSite[b], s = sa < sb ? sa : sb, t = sa < sb ? sb : sa, i = s * G + t, ab = a * nt + b, ba = b * nt + a;
      if (s === t) { dTerm[ab] = 0; dTerm[ba] = 0; continue; }
      paireSites(monde, X, s, t, i, ab, ba);
    }
  }
}
// distance de la paire (s < t, i = s·G + t) recopiée en ab et ba de dTerm ; appelée pour chaque paire à chaque calcul des
// chemins (le moteur la compile tôt), elle range d'abord la distance dans dPaire si elle n'y est pas : euclidienne si
// aucun mur ne coupe la ligne droite, sinon géodésique (la ligne de s, pour tous les sites d'indice plus grand, est
// calculée à la première paire qui la demande)
function paireSites(monde, X, s, t, i, ab, ba) {
  const dLibre = X.dLibre;
  if (dLibre[i] !== 2) {
    if (dLibre[i] < 0) dLibre[i] = ligneLibre(monde, X, s, t);
    const G = X.G, dGeo = X.dGeo; let d;
    if (dLibre[i]) { const ex = X.gX[s] - X.gX[t], ey = X.gY[s] - X.gY[t]; d = Math.sqrt(ex * ex + ey * ey); }
    else {
      if (dGeo[i] < 0) {
        geodesiques(monde, X, s, monde.bruitLongueur > 0 ? monde.facteurLongueur : null);
        const dist = X.distances.dist, gCentre = X.gCentre, ns = X.nSites;
        for (let g = s + 1; g < ns; g++) { const v = dist[gCentre[g]]; dGeo[s * G + g] = v < LOIN ? v / 5 : 1e6; }
      }
      d = dGeo[i];
    }
    X.dPaire[i] = d; dLibre[i] = 2;
  }
  const P16 = X.dPaire16, T16 = X.dTerm16;
  for (let r = 0; r < 4; r++) { const w = P16[4 * i + r]; T16[4 * ab + r] = w; T16[4 * ba + r] = w; }
}
function oublierDistances(X) { X.dGeo.fill(-1); X.dLibre.fill(-1); X.dGeoMurs = X.mursEmpreinte; X.dGeoValide = true; }
// 1 si aucun mur ne coupe la ligne droite entre les centres arrondis des sites s et t : les cellules Math.round(x0 + dx·k/n),
// Math.round(y0 + dy·k/n) pour k de 1 à n − 1 (n = max(|dx|, |dy|)), calculées en entiers, x0 + ⌊(2·dx·k + n) / 2n⌋, par
// un quotient et un reste tenus à jour (mêmes cellules au bit près : une demi-cellule exacte arrondit vers le haut, comme
// Math.round, et une valeur non exacte est à plus de 1/2n d'une demi-cellule) ; le pas du reste est écrit sans branche
function ligneLibre(monde, X, s, t) {
  const L = X.L, mur = monde.mur, x0 = X.gCx[s], y0 = X.gCy[s], dx = X.gCx[t] - x0, dy = X.gCy[t] - y0;
  const ax = dx < 0 ? -dx : dx, ay = dy < 0 ? -dy : dy, n = ax > ay ? ax : ay, n2 = 2 * n, px = 2 * dx, py = 2 * dy;
  let qx = 0, rx = n, qy = 0, ry = n;
  for (let k = 1; k < n; k++) {
    rx += px; ry += py;
    const sx = (rx >= n2 ? 1 : 0) - (rx < 0 ? 1 : 0), sy = (ry >= n2 ? 1 : 0) - (ry < 0 ? 1 : 0);
    qx += sx; rx -= sx * n2; qy += sy; ry -= sy * n2;
    if (mur[(y0 + qy) * L + x0 + qx]) return 0;
  }
  return 1;
}
// géodésiques depuis le centre du site s (distances.js), lues ensuite par distancesSites
function geodesiques(monde, X, s, facteur) {
  const src = X.sourceGeo; src[0] = X.gCentre[s];
  X.distances.calculer(monde.mur, src, 1, LOIN, facteur);
}
