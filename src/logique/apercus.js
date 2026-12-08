// PLASMODE v2 — les aperçus des réglages (cahier du jalon 2, § 3.10.13 ; § 5.3 ; J2-25 ; lot 0b, tâche 5). À chaque fin de
// pouls (étape 15, tic ≡ 59 mod 60), pour l'organisme 1, quand un réglage au moins est ouvert (notions cran, curiosite ou
// garde) : l'entretien des veines et du tissu du dernier pouls, et pour chaque valeur de chaque réglage l'effet prévu,
// écrits au champ 29 de la trame (colonnes TB_ de trame-format.js, 6 à 19 ; les colonnes 20 à 23, réglages et verrou, sont
// écrites par trame.js par-dessus).
// - Cran c' : entretien des veines prévu = E_v·L(c')/L(c), L(1) = 293, L(2) = 387, L(4) = 554.
// - Curiosité c' : entretien du tissu prévu = E_t·fu(c')/fu(c) + (X(c') − X(c))·cX·e, fu = 1, 1, 1,15 ; X : les blocs du
//   cran (aucun à 0, 16 × 16 à 1, 12 × 12 à 2 ; blocDe de pointes.js) qui contiennent une cellule de front de l'organisme.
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
import { blocDe } from './pointes.js';
import { plafondCoeur } from './coeur.js';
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
  const refaire = m => {
    const s = m.travail.apercus, org = m.organismes.length > 1 ? m.organismes[1] : null;
    for (let c = 0; c < TB_LARGEUR; c++) s[c] = org !== null ? org.apercus[c] : 0;
  };
  apresRestauration(monde, refaire);
  apresCopie(monde, refaire);
}

/** Un réglage au moins est-il ouvert dans ce monde (cran, Curiosité ou Garde) ? */
export function apercusOuverts(monde) {
  return notionOuverte(monde, 'cran') || notionOuverte(monde, 'curiosite') || notionOuverte(monde, 'garde');
}

// les blocs de `taille` qui contiennent une cellule de front de l'organisme
function blocsFront(monde, org, taille) {
  const T = monde.travail, vus = T.apercusBlocs, gen = T.apercusGeneration, front = monde.front, liste = org.liste, n = org.n;
  if (gen[0] >= 0x3fffffff) { vus.fill(0); gen[0] = 0; }
  const g = ++gen[0];
  let X = 0;
  for (let a = 0; a < n; a++) {
    const i = liste[a]; if (front[i] !== 1) continue;
    const b = blocDe(monde, i, taille);
    if (vus[b] !== g) { vus[b] = g; X++; }
  }
  return X;
}

// le prélèvement prévu du cœur par pouls, avec le seuil phiC
function puits(monde, org, phiC) {
  const E = org.etat, coeurs = E.coeurs, phi = monde.phi[0], gC = org.P.prelevement[0], duree = 60 * monde.dt;
  let s = 0;
  for (let h = 0; h < coeurs.length; h++) {
    const H = coeurs[h];
    if (H.detresse === 1) continue;
    if (H.repu[0] === 1 && H.tresor[0] >= 0.9 * plafondCoeur(monde, org, 0, h)) continue;
    const c = H.cellule; if (!(c >= 0)) continue;
    const f = phi[c] - phiC;
    if (f > 0) s += gC * f * duree;
  }
  return s;
}

/** Étape 15, fin de pouls : les aperçus des réglages de l'organisme o dans `sortie` (Float32Array(24), colonnes TB_ de
 * trame-format.js) ; rien pour un autre organisme que le joueur (1), ni quand aucun réglage n'est ouvert. */
export function calculerApercus(monde, o, sortie) {
  if (o !== 1 || o >= monde.organismes.length || !apercusOuverts(monde)) return;
  const org = monde.organismes[o], A = org.apercus, P = org.P, E = org.etat, n = org.n;
  // l'entretien du dernier pouls (nutriment 0), sans le brûlé du contact
  const cumE = E.cumul.entretien[0], cumC = org.etatJ2.contact.brule[0], fait = A[A_FAIT] === 1;
  const total = (cumE - A[A_ENTRETIEN]) - (cumC - A[A_CONTACT]);
  const gagne = fait && n > A[A_CELLULES] ? n - A[A_CELLULES] : 0;
  A[A_ENTRETIEN] = cumE; A[A_CONTACT] = cumC; A[A_CELLULES] = n; A[A_FAIT] = 1;
  // le partage veines / tissu, au prorata de la fin du pouls
  const phi = monde.phi[0], vol = monde.vol, m = monde.m, liste = org.liste, Kh = P.demiSaturation[0], u0 = P.entretien[0], u1 = P.entretienVeine[0];
  let V = 0, Tt = 0;
  for (let a = 0; a < n; a++) {
    const i = liste[a], f = phi[i] > 0 ? phi[i] : 0, s = f / (Kh + f);
    V += u1 * vol[i] * s; Tt += u0 * m[i] * s;
  }
  const Ev = V + Tt > 0 ? total * V / (V + Tt) : 0, Et = total - Ev;
  // cran
  const c = E.cran, Lc = c === 4 ? L4 : c === 2 ? L2 : L1;
  A[TB_ENTRETIEN_VEINES] = Ev; A[TB_ENTRETIEN_TISSU] = Et;
  A[TB_APERCU_CRAN] = Ev * L1 / Lc; A[TB_APERCU_CRAN + 1] = Ev * L2 / Lc; A[TB_APERCU_CRAN + 2] = Ev * L4 / Lc;
  // Curiosité et exploratrices prévues
  const cu = E.curiosite, fuC = cu === 2 ? FU2 : 1;
  const X1 = n > 0 ? blocsFront(monde, org, 16) : 0, X2 = n > 0 ? blocsFront(monde, org, 12) : 0, Xc = cu === 2 ? X2 : cu === 1 ? X1 : 0;
  const cX = gagne / (E.pointes + E.exploratrices > 1 ? E.pointes + E.exploratrices : 1), e = n > 0 ? Et / n : 0;
  A[TB_APERCU_CURIOSITE] = Et / fuC + (0 - Xc) * cX * e;
  A[TB_APERCU_CURIOSITE + 1] = Et / fuC + (X1 - Xc) * cX * e;
  A[TB_APERCU_CURIOSITE + 2] = Et * FU2 / fuC + (X2 - Xc) * cX * e;
  A[TB_APERCU_EXPLORATRICES] = 0; A[TB_APERCU_EXPLORATRICES + 1] = X1; A[TB_APERCU_EXPLORATRICES + 2] = X2;
  // Garde
  A[TB_APERCU_GARDE] = puits(monde, org, G0); A[TB_APERCU_GARDE + 1] = puits(monde, org, G1); A[TB_APERCU_GARDE + 2] = puits(monde, org, G2);
  for (let k = TB_ENTRETIEN_VEINES; k < TB_LARGEUR; k++) sortie[k] = A[k];
}
