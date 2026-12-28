// PLASMODE v2 — les aperçus des réglages (cahier du jalon 2, § 3.10.13 ; § 5.3 ; J2-25 ; lot 0b, tâche 5). À chaque fin de
// pouls (étape 15, tic ≡ 59 mod 60), pour l'organisme 1, quand un réglage au moins est ouvert (notions cran, curiosite ou
// garde) : l'entretien des veines et du tissu du dernier pouls, et pour chaque valeur de chaque réglage l'effet prévu,
// écrits au champ 29 de la trame (colonnes TB_ de trame-format.js, 6 à 19 ; les colonnes 20 à 23, réglages et verrou, sont
// écrites par trame.js par-dessus).
// - Cran c' : entretien des veines prévu = E_v·L(c')/L(c), L(1) = 293, L(2) = 387, L(4) = 554.
// - Curiosité c' : entretien du tissu prévu = E_t·fu(c')/fu(c) + (X(c') − X(c))·cX·e, fu = 1, 1, 1,15 ; X : les blocs du
//   cran (aucun à 0, 16 × 16 à 1, 12 × 12 à 2 ; blocDe de pointes.js) qui contiennent une cellule de front de l'organisme.
//   Dans un lieu où le corps ne pousse seul que là où sa Curiosité le laisse aller (`pousseChoisie`, décision 154 a et c),
//   le front dépend du cran : chaque cran se compte avec sa propre portée (blocsPortee), pas avec celle du cran en cours.
// - Garde φC' (0,45, 0,6, 0,8) : prélèvement du cœur prévu par pouls, la formule du puits du cœur évaluée avec φC'.
//
// Lecture de ce lot (Choix, au directeur : rapport du lot 0b, § 12) :
// - E_v et E_t : l'Entretien du dernier pouls (cumul L2 du bilan, moins le brûlé du contact, nutriment 0) partagé au
//   prorata, à la fin du pouls, de Σ u1·vol·s (veines) et de Σ u0·m·s (tissu), s = φ/(Kh + φ) (la loi de transport.js) ;
// - cX, « les cellules d'une exploratrice au dernier pouls » : les cellules gagnées par le corps pendant le dernier pouls
//   (0 au premier), divisées par les pointes servies et les exploratrices du dernier tic (au moins 1) ; e, « l'entretien
//   d'une cellule par pouls » : E_t divisé par les cellules du corps ;
// - le puits : Σ sur les cœurs, hors détresse et hors repu (repu et trésor à 0,9 du plafond, comme transport.js), de
//   prelevement·max(0 ; φ_c − φC')·60·dt, l'onde du pouls comptée pour sa moyenne sur un pouls (1) ; nutriment 0 (la Garde
//   ne règle que le sucre).
// État déclaré : le champ d'organisme `apercus` (j2 : l'empreinte ne le compte que s'il a servi ; un monde sans réglage
// ouvert, l'Éveil, garde l'empreinte du J1) porte les 24 valeurs écrites et les cumuls de la fin du pouls précédent ;
// monde.travail.apercus, lu par trame.js, en est refait après une restauration ou une copie.

import { champOrganisme, apresRestauration, apresCopie } from './monde.js';
import { notionOuverte } from './commandes.js';
import { plafondCoeur } from './coeur.js';
import { blocAxe, choisitSaPousse, nombreBlocsAxe } from './pointes.js';
import {
  TB_ENTRETIEN_VEINES, TB_ENTRETIEN_TISSU, TB_APERCU_CRAN, TB_APERCU_CURIOSITE, TB_APERCU_EXPLORATRICES, TB_APERCU_GARDE, TB_LARGEUR,
} from './trame-format.js';

/** Les constantes du § 3.10.13 : longueurs épaisses du disque nourri par cran, fu par Curiosité, blocs, φC de la Garde. */
export const APERCUS = Object.freeze({
  longueurs: Object.freeze({ 1: 293, 2: 387, 4: 554 }),
  crans: Object.freeze([1, 2, 4]),
  fu: Object.freeze([1, 1, 1.15]),
  blocs: Object.freeze([0, 16, 12]),
  garde: Object.freeze([0.45, 0.6, 0.8]),
});

// disposition du champ d'organisme `apercus` : les 24 colonnes du champ 29, puis les cumuls de la fin du pouls précédent
const A_ENTRETIEN = TB_LARGEUR, A_CONTACT = TB_LARGEUR + 1, A_CELLULES = TB_LARGEUR + 2, A_FAIT = TB_LARGEUR + 3;
/** Taille du champ d'organisme `apercus`. */
export const AP_TAILLE = TB_LARGEUR + 4;
const L1 = 293, L2 = 387, L4 = 554, FU2 = 1.15, G0 = 0.45, G1 = 0.6, G2 = 0.8;

/** Installe les aperçus sur un monde neuf (installerRegles, avant les organismes) : état déclaré, sortie, travail. */
export function installerApercus(monde) {
  champOrganisme(monde, 'apercus', { type: Float64Array, taille: AP_TAILLE, j2: true });
  const T = monde.travail;
  T.apercus = new Float32Array(TB_LARGEUR);
  // marques des blocs vus (une génération par compte ; au plus un bloc par cellule)
  T.apercusBlocs = new Int32Array(monde.N + 1);
  T.apercusGeneration = new Int32Array(1);
  // sommes du partage (veines, tissu), puits des trois Gardes, durée d'un pouls (60·dt)
  T.apercusSommes = new Float64Array(2);
  T.apercusPuits = new Float64Array(3);
  T.apercusDuree = new Float64Array([60 * monde.dt]);
  const refaire = m => {
    const s = m.travail.apercus, org = m.organismes.length > 1 ? m.organismes[1] : null;
    for (let c = 0; c < TB_LARGEUR; c++) s[c] = org !== null ? org.apercus[c] : 0;
  };
  apresRestauration(monde, refaire);
  apresCopie(monde, refaire);
  prechaufferApercus();
}

/** Un réglage au moins est-il ouvert dans ce monde (cran, Curiosité ou Garde) ? */
export function apercusOuverts(monde) {
  return notionOuverte(monde, 'cran') || notionOuverte(monde, 'curiosite') || notionOuverte(monde, 'garde');
}

// Les calculs sont faits par des noyaux qui ne lisent que des tableaux et des entiers passés en arguments, jamais une
// propriété d'objet : calculerApercus joue une fois par pouls et reste longtemps interprétée, et l'interpréteur met en
// boîte (une allocation) chaque nombre à virgule qu'il lit ou calcule ; elle ne manipule donc que des références et des
// entiers. Les noyaux sont chauffés une fois par processus (prechaufferApercus) et, sans dépendance à la forme d'un objet,
// ne sont pas désoptimisés quand les objets d'un monde changent de forme (tests/tic.test.mjs, allocations : sans eux,
// 71 Ko sur 5 000 tics de l'exploration graine 8 et un ramassage dans la partie graine 1).
const BLOC = 64;

// Σ u1·vol·s (veines) et Σ u0·m·s (tissu), s = φ/(Kh + φ), sur les cellules a à b − 1 de la liste, ajoutées à acc
function sommesBloc(acc, phi, vol, m, liste, a, b, Kh, u0, u1) {
  const kh = Kh[0], e0 = u0[0], e1 = u1[0];
  let V = 0, Tt = 0;
  for (let k = a; k < b; k++) { const i = liste[k], p = phi[i], f = p > 0 ? p : 0, s = f / (kh + f); V += e1 * vol[i] * s; Tt += e0 * m[i] * s; }
  acc[0] += V; acc[1] += Tt;
}

// les blocs de `taille` (nbx par ligne) des cellules de front a à b − 1, marqués de la génération g ; rend les nouveaux
// (le pavage centré de blocDe, pointes.js, décision 53 : blocAxe sur chaque axe, L × H la maille)
function blocsBloc(vus, g, front, liste, a, b, L, H, taille, nbx) {
  let X = 0;
  for (let k = a; k < b; k++) {
    const i = liste[k]; if (front[i] !== 1) continue;
    const x = i % L, y = (i - x) / L, bl = blocAxe(y, H, taille) * nbx + blocAxe(x, L, taille);
    if (vus[bl] !== g) { vus[bl] = g; X++; }
  }
  return X;
}

// le puits d'un cœur de cellule c pour les trois Gardes, ajouté à acc ; rien s'il est repu et que son trésor atteint 0,9
// du plafond
function puitsCoeur(acc, phi, c, repu, tresor, plafond, prelevement, duree) {
  const plein = repu[0] === 1 && tresor[0] >= 0.9 * plafond, g = prelevement[0] * duree[0], p = phi[c];
  const f0 = p - G0, f1 = p - G1, f2 = p - G2;
  acc[0] += plein ? 0 : f0 > 0 ? g * f0 : 0; acc[1] += plein ? 0 : f1 > 0 ? g * f1 : 0; acc[2] += plein ? 0 : f2 > 0 ? g * f2 : 0;
}

// le reste : l'entretien du pouls, le partage, les aperçus, les cumuls et la sortie (A : le champ apercus de l'organisme)
function noyau(A, sommes, puitsG, sortie, entretien, brule, n, cran, cu, X1, X2, servies) {
  const cumE = entretien[0], cumC = brule[0], fait = A[A_FAIT] === 1;
  const total = (cumE - A[A_ENTRETIEN]) - (cumC - A[A_CONTACT]);
  const gagne = fait && n > A[A_CELLULES] ? n - A[A_CELLULES] : 0;
  A[A_ENTRETIEN] = cumE; A[A_CONTACT] = cumC; A[A_CELLULES] = n; A[A_FAIT] = 1;
  const V = sommes[0], Tt = sommes[1], Ev = V + Tt > 0 ? total * V / (V + Tt) : 0, Et = total - Ev;
  const Lc = cran === 4 ? L4 : cran === 2 ? L2 : L1;
  A[TB_ENTRETIEN_VEINES] = Ev; A[TB_ENTRETIEN_TISSU] = Et;
  A[TB_APERCU_CRAN] = Ev * L1 / Lc; A[TB_APERCU_CRAN + 1] = Ev * L2 / Lc; A[TB_APERCU_CRAN + 2] = Ev * L4 / Lc;
  const fuC = cu === 2 ? FU2 : 1, Xc = cu === 2 ? X2 : cu === 1 ? X1 : 0;
  const cX = gagne / (servies > 1 ? servies : 1), e = n > 0 ? Et / n : 0;
  A[TB_APERCU_CURIOSITE] = Et / fuC + (0 - Xc) * cX * e;
  A[TB_APERCU_CURIOSITE + 1] = Et / fuC + (X1 - Xc) * cX * e;
  A[TB_APERCU_CURIOSITE + 2] = Et * FU2 / fuC + (X2 - Xc) * cX * e;
  A[TB_APERCU_EXPLORATRICES] = 0; A[TB_APERCU_EXPLORATRICES + 1] = X1; A[TB_APERCU_EXPLORATRICES + 2] = X2;
  A[TB_APERCU_GARDE] = puitsG[0]; A[TB_APERCU_GARDE + 1] = puitsG[1]; A[TB_APERCU_GARDE + 2] = puitsG[2];
  for (let k = TB_ENTRETIEN_VEINES; k < TB_LARGEUR; k++) sortie[k] = A[k];
}

// les blocs de `taille` qui contiennent une cellule de front de l'organisme (entiers seulement)
function blocsFront(monde, org, taille) {
  const T = monde.travail, vus = T.apercusBlocs, gen = T.apercusGeneration, liste = org.liste, n = org.n, L = monde.L;
  if (gen[0] >= 0x3fffffff) { vus.fill(0); gen[0] = 0; }
  const g = gen[0] + 1; gen[0] = g;
  const H = monde.H, nbx = nombreBlocsAxe(L, taille);
  let X = 0;
  for (let a = 0; a < n; a += BLOC) X += blocsBloc(vus, g, monde.front, liste, a, a + BLOC < n ? a + BLOC : n, L, H, taille, nbx);
  return X;
}

// (décision 154 c) les nouveaux blocs de `taille` des cellules a à b − 1 qui seraient de front à la portée `portee` : la
// direction retenue à leur dernière note (bdir ; 8, aucune) mène à une cellule encore libre, et cette cellule est attirée
// par un ordre, est un flocon, ou, à la portée 1, sent un flocon (la même permission que pointes.js) ; à 2, partout
function blocsPortee(vus, g, front, rendue, bdir, proprio, voisin, gisement, odeur, attrait, portee, liste, a, b, L, H, taille, nbx) {
  let X = 0;
  for (let k = a; k < b; k++) {
    const i = liste[k], d = bdir[i]; if ((front[i] === 2) | (rendue[i] !== 0) | (d > 7)) continue;
    const j = i + voisin[d]; if (proprio[j] !== 0) continue;
    if (((attrait[j] > 0) | (gisement[j] !== 0) | (portee === 2) | ((portee === 1) & (odeur[j] > 0))) === 0) continue;
    const x = i % L, y = (i - x) / L, bl = blocAxe(y, H, taille) * nbx + blocAxe(x, L, taille);
    if (vus[bl] !== g) { vus[bl] = g; X++; }
  }
  return X;
}
// les blocs du cran de Curiosité `portee`, compté avec sa portée
function blocsCran(monde, org, taille, portee) {
  const T = monde.travail, vus = T.apercusBlocs, gen = T.apercusGeneration, n = org.n, L = monde.L, H = monde.H, nbx = nombreBlocsAxe(L, taille);
  if (gen[0] >= 0x3fffffff) { vus.fill(0); gen[0] = 0; }
  const g = gen[0] + 1; gen[0] = g;
  let X = 0;
  for (let a = 0; a < n; a += BLOC) X += blocsPortee(vus, g, monde.front, monde.rendue, monde.bdir, monde.proprio, monde.voisin, monde.gisement, monde.odeur, org.attrait, portee, org.liste, a, a + BLOC < n ? a + BLOC : n, L, H, taille, nbx);
  return X;
}

/** Étape 15, fin de pouls : les aperçus des réglages de l'organisme o dans `sortie` (Float32Array(24), colonnes TB_ de
 * trame-format.js) ; rien pour un autre organisme que le joueur (1), ni quand aucun réglage n'est ouvert. */
export function calculerApercus(monde, o, sortie) {
  if (o !== 1 || o >= monde.organismes.length || !apercusOuverts(monde)) return;
  const org = monde.organismes[o], n = org.n;
  // un corps sans cellule n'a rien à prévoir : les aperçus et les cumuls restent ceux de son dernier pouls vivant (Choix)
  if (n === 0) return;
  const T = monde.travail, P = org.P, E = org.etat, liste = org.liste, phi = monde.phi[0];
  const sommes = T.apercusSommes, puitsG = T.apercusPuits;
  sommes.fill(0); puitsG.fill(0);
  for (let a = 0; a < n; a += BLOC) sommesBloc(sommes, phi, monde.vol, monde.m, liste, a, a + BLOC < n ? a + BLOC : n, P.demiSaturation, P.entretien, P.entretienVeine);
  const choisie = choisitSaPousse(monde, org);
  const X1 = choisie ? blocsCran(monde, org, 16, 1) : blocsFront(monde, org, 16), X2 = choisie ? blocsCran(monde, org, 12, 2) : blocsFront(monde, org, 12);
  const coeurs = E.coeurs;
  for (let h = 0; h < coeurs.length; h++) {
    const H = coeurs[h], c = H.cellule;
    if (H.detresse === 1 || !(c >= 0)) continue;
    puitsCoeur(puitsG, phi, c, H.repu, H.tresor, plafondCoeur(monde, org, 0, h), P.prelevement, T.apercusDuree);
  }
  noyau(org.apercus, sommes, puitsG, sortie, E.cumul.entretien, org.etatJ2.contact.brule, n, E.cran, E.curiosite, X1, X2, E.pointes + E.exploratrices);
}

// La chauffe des noyaux, une fois par processus, sur des tableaux à part (entiers et nombres à virgule, toutes branches)
let chauffee = false;
function prechaufferApercus() {
  if (chauffee) return;
  chauffee = true;
  const N = 400, L = 20, phi = new Float64Array(N), vol = new Float64Array(N), m = new Float64Array(N), front = new Uint8Array(N);
  const liste = new Int32Array(N), vus = new Int32Array(N + 1), A = new Float64Array(AP_TAILLE), sortie = new Float32Array(TB_LARGEUR);
  const zeros = new Uint8Array(N), dirs = new Uint8Array(N), vus0 = new Int32Array(N), pas = new Int32Array(8);
  for (let i = 0; i < N; i++) dirs[i] = i % 9;
  const acc = new Float64Array(3), duree = new Float64Array([6]);
  for (let i = 0; i < N; i++) { liste[i] = i; phi[i] = (i % 7) * 0.2 - 0.1; vol[i] = i % 3; m[i] = 1 + (i % 5) * 0.1; front[i] = i % 4 === 0 ? 1 : 0; }
  const entiers = [[1], [0], [0], [8], [0]], virgules = [[0.2], [0.001], [0.01], [0.5], [0.25]];
  for (let t = 0; t < 4000; t++) {
    const [Kh, u0, u1, pre, cum] = (t & 1) === 0 ? entiers : virgules;
    acc[0] = 0; acc[1] = 0; acc[2] = 0;
    sommesBloc(acc, phi, vol, m, liste, 0, BLOC, Kh, u0, u1);
    blocsBloc(vus, t + 1, front, liste, 0, BLOC, L, L, (t & 1) === 0 ? 16 : 12, 2);
    blocsPortee(vus, t + 5000, front, zeros, dirs, vus0, pas, zeros, phi, vol, t % 3, liste, 0, BLOC, L, L, (t & 1) === 0 ? 16 : 12, 2);
    puitsCoeur(acc, phi, t % N, t % 3 === 0 ? [1] : [0], t % 5 === 0 ? [1e9] : [0.5], t % 2 === 0 ? 100 : 12.5, pre, duree);
    cum[0] += 0.5;
    A[A_FAIT] = t % 9 === 0 ? 0 : 1;
    noyau(A, acc, acc, sortie, cum, (t & 1) === 0 ? [0] : [0.25], 1 + (t % 50), [1, 2, 4][t % 3], t % 3, t % 11, t % 13, t % 4);
  }
}
