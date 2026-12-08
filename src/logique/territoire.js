// PLASMODE v2 — le territoire et ses effets (cahier du jalon 2, § 3.10.2 ; lot 0a, tâche 3).
//
// Après la passe de l'organisme o (étape 12, tic ≡ 2o − 1 mod 10), une recherche à plusieurs sources, bornée à 6 cellules
// (chanfrein 5-7 : 30), calcule D_q(c) = min(d(c, A_q) + 3 ; d(c, T_q) + 1 ; d(c, H_q)) : A_q, les cellules des arêtes de
// q de D ≥ 72 ; T_q, celles de ses arêtes de classe tronc ou artère (D ≥ 100) ; H_q, ses cellules de cœur. Les murs et les
// cellules vivantes d'une autre souche bloquent la recherche ; celles de q ne la bloquent pas ; une diagonale dont une
// cellule de coin bloque est fermée. **Choix** du cahier : une cellule étrangère reçoit sa distance mais ne la transmet
// pas. La cellule c est à q si D_q(c) ≤ 6 et D_q(c) < D_p(c) pour toute autre souche p ; à égalité, à personne
// (monde.territoire : 0 personne, 1 à 4 organisme, 255 mur).
// **Choix** de ce lot (au directeur) : à chaque pas, le territoire de toutes les souches est recalculé sur l'état du
// moment (et non celui de o seul) : le champ ne dépend ainsi que de l'état déclaré, sans distances gardées d'une passe à
// l'autre hors de l'instantané. Les pas sont ceux du chanfrein nominal (5 et 7, sans les facteurs de longueur de
// bruitLongueur), comme la distance d'écran du § 2.1.
// **Choix** de ce lot (au directeur), comme le contact : le territoire ne joue qu'à l'acte ≥ 1 avec au moins deux
// organismes ; les mondes du J1 (acte 0, ou Éveil, seul) gardent leur tic au bit près.
// Effets : vision (les cellules du territoire de q sont révélées à q), préemption (point d'appel pointsPointe : une pointe
// dont la cible est dans le territoire d'une autre souche perd 3 points), attrition (point d'appel facteurEntretien : une
// cellule dans le territoire d'une autre souche paie 1,5 fois ; le point, posé à la tâche 1 dans tissu.js, multiplie le
// dépérissement du tissu, écart signalé au directeur).

import { ORGANISMES_MAX } from './monde.js';
import { facteurPoussee } from './poussee.js';

/** Bornes de la règle (§ 3.10.2), en unités du chanfrein (une cellule : 5). */
export const TERRITOIRE = Object.freeze({ portee: 30, decalageArete: 15, decalageTronc: 5, seuilArete: 72, seuilTronc: 100, preemption: -3, attrition: 1.5 });
const LOIN = 0x3fffffff;

/** Le territoire joue-t-il dans ce monde ? (acte ≥ 1, deux organismes au moins) */
function actif(monde) { return (monde.etat.acte | 0) >= 1 && monde.organismes.length > 2; }

/** Tableaux de travail (appelée par installerRegles, avant la chauffe). */
export function installerTerritoire(monde) {
  const N = monde.N, T = monde.travail;
  T.dTerr = new Int32Array(N).fill(LOIN);       // distances de la recherche en cours
  T.vusTerr = new Int32Array(N);                // cellules qu'elle a touchées
  T.seauxTerr = Array.from({ length: 8 }, () => new Int32Array(N)); T.tailleTerr = new Int32Array(8);
  T.meilleurTerr = new Int32Array(N).fill(LOIN); // meilleure distance de toutes les souches
  T.toucheesTerr = new Int32Array(N); T.nTerr = 0; // cellules touchées par au moins une souche, et leur nombre
  T.marqueTerr = new Uint8Array(N);
  T.sourcesTronc = new Int32Array(N); T.sourcesArete = new Int32Array(N); T.compteTerr = new Int32Array(2);
}

/** La plus forte arête de la cellule i (8 arêtes). */
function plusForte(monde, i) {
  const D = monde.D, voisin = monde.voisin; let best = 0;
  for (let d = 0; d < 8; d++) { const e = (d & 1 ? 4 * (i + voisin[d]) : 4 * i) + (d >> 1), v = D[e]; if (v > best) best = v; }
  return best;
}

/**
 * Recherche bornée de la souche q (numéro d'organisme) : remplit T.dTerr sur les cellules qu'elle touche (T.vusTerr) et
 * rend leur nombre. Sources : cœurs (0), cellules d'un tronc (5), cellules d'une arête de D ≥ 72 (15).
 */
function chercher(monde, T, q) {
  const org = monde.organismes[q], { voisin, pasX, pasY, mur, proprio } = monde, de = T.dTerr, vus = T.vusTerr, seaux = T.seauxTerr, taille = T.tailleTerr;
  const R = TERRITOIRE, max = R.portee, srcT = T.sourcesTronc, srcA = T.sourcesArete;
  const C = T.compteTerr; C[0] = 0; C[1] = 0;   // cellules touchées, entrées en attente (poser, sans fermeture)
  let nT = 0, nA = 0;
  const coeurs = org.etat.coeurs;
  for (let h = 0; h < coeurs.length; h++) { const c = coeurs[h].cellule; if (c >= 0 && proprio[c] === q) poser(T, c, 0); }
  // (les sources des troncs et des arêtes entrent dans la file à leur distance, 5 et 15 : la file de Dial ne tient que
  // 8 distances à la fois)
  for (let a = 0; a < org.n; a++) {
    const i = org.liste[a], f = plusForte(monde, i);
    if (f >= R.seuilTronc) srcT[nT++] = i; else if (f >= R.seuilArete) srcA[nA++] = i;
  }
  for (let d = 0; (C[1] > 0 || d <= R.decalageArete) && d <= max; d++) {
    if (d === R.decalageTronc) for (let a = 0; a < nT; a++) poser(T, srcT[a], d);
    if (d === R.decalageArete) for (let a = 0; a < nA; a++) poser(T, srcA[a], d);
    const s = d & 7, seau = seaux[s], n = taille[s]; taille[s] = 0; C[1] -= n;
    for (let a = 0; a < n; a++) {
      const i = seau[a]; if (de[i] !== d) continue;
      const pi = proprio[i]; if (pi !== 0 && pi !== q) continue;   // une cellule étrangère reçoit sa distance sans la transmettre
      for (let v = 0; v < 8; v++) {
        const j = i + voisin[v], ca = i + pasX[v], cb = i + pasY[v], pa = proprio[ca], pb = proprio[cb], nd = d + (v < 4 ? 5 : 7);
        if (mur[j] | mur[ca] | mur[cb]) continue;
        if (v >= 4 && ((pa !== 0 && pa !== q) || (pb !== 0 && pb !== q))) continue;   // diagonale fermée par un coin étranger
        if (nd > max) continue;
        poser(T, j, nd);
      }
    }
  }
  // (les seaux de distance > max non vidés : remis à zéro)
  for (let s = 0; s < 8; s++) taille[s] = 0;
  return C[0];
}

// une cellule atteinte à la distance d (plus courte que la sienne) entre dans la file
function poser(T, i, d) {
  const de = T.dTerr, C = T.compteTerr;
  if (d >= de[i]) return;
  if (de[i] === LOIN) T.vusTerr[C[0]++] = i;
  de[i] = d; const t = d & 7; T.seauxTerr[t][T.tailleTerr[t]++] = i; C[1]++;
}

/**
 * Étape 12, après la passe des structures de l'organisme o : le territoire de toutes les souches (monde.territoire), puis
 * la vision. Rien à l'acte 0 ni avec un seul organisme.
 */
export function calculerTerritoire(monde, o) {
  void o;
  if (!actif(monde)) return;
  const T = monde.travail, N = monde.N, terr = monde.territoire, mur = monde.mur, O = monde.organismes;
  const best = T.meilleurTerr, touchees = T.toucheesTerr, marque = T.marqueTerr, de = T.dTerr, vus = T.vusTerr;
  for (let i = 0; i < N; i++) terr[i] = mur[i] !== 0 ? 255 : 0;
  let nt = 0;
  for (let q = 1; q < O.length; q++) {
    if (O[q].n === 0) continue;
    const nv = chercher(monde, T, q);
    for (let a = 0; a < nv; a++) {
      const c = vus[a], d = de[c];
      de[c] = LOIN;
      if (marque[c] === 0) { marque[c] = 1; touchees[nt++] = c; }
      if (d < best[c]) { best[c] = d; terr[c] = q; } else if (d === best[c]) terr[c] = 0;
    }
  }
  // vision : les cellules du territoire de q lui sont révélées ; remise à zéro du travail
  for (let a = 0; a < nt; a++) {
    const c = touchees[a], q = terr[c];
    if (q !== 0) O[q].revele[c] = 1;
    best[c] = LOIN; marque[c] = 0;
  }
  T.nTerr = nt;
}

/**
 * Point d'appel pointsPointe (pointes.js) : points ajoutés à la note de la voisine i d'une pointe de l'organisme o ;
 * préemption, −3 si i est dans le territoire d'une autre souche. Le quatrième argument est la direction (0 à 7) ; −1
 * demande le facteur de gd (la Poussée, tâche 5) : 1 ici.
 */
export function pointsTerritoire(monde, o, i, d) {
  if (d === -1) return facteurPoussee(monde, o, i);   // le facteur de gd (Poussée, poussee.js)
  const t = monde.territoire[i];
  return (t !== 0) & (t !== 255) & (t !== o) ? TERRITOIRE.preemption : 0;
}

/** Point d'appel facteurEntretien (tissu.js) : attrition, 1,5 pour une cellule dans le territoire d'une autre souche. */
export function facteurTerritoire(monde, i) {
  const t = monde.territoire[i], p = monde.proprio[i];
  return (t !== 0) & (t !== 255) & (t !== p) & (p !== 0) ? TERRITOIRE.attrition : 1;
}

void ORGANISMES_MAX;
