// PLASMODE v2 — les règles propres des allèles et des greffes de l'acte II (cahier du jalon 3, partie 3 § 2.2, lot E1).
//
// Horloge interne (Mémoire 2, place `horloge`). L'organisme qui la porte note, par type de choc subi (lampe, sel,
// vapeur, chasse, jet, coupe étrangère : CHOCS), les tics t1 et t2 de ses deux derniers chocs (etatJ2.chocs,
// deux nombres par type, −1 : aucun). Au 2e choc d'un type, l'horloge est posée : horloge = {type, t1, t2, prevu = t2 +
// (t2 − t1), manques 0, zone (rectangle x0, y0, x1, y1 du dernier choc)}. À prevu − 60, les cellules de l'organisme dans
// la zone gèlent leurs pointes (front remis à 0, comme un corps délié : transport.js) et divisent mC par 2 (tissu.js)
// pendant 120 tics, que le choc vienne ou non. Un choc du même type à ± 60 tics de prevu remet manques à 0 et devient t2
// (l'horloge est reposée sur les deux derniers chocs du type). Sans choc, à prevu + 60 : manques += 1 et prevu += t2 −
// t1 ; à 2 manques, l'horloge s'efface.
//
// Choix (signalés au rapport du lot E1, confirmés par la décision 86 g du cahier du J3) : la règle joue tant que le
// génome porte l'allèle (org.genome[Mémoire] = 2) ; sans lui, aucun choc n'est noté, et l'horloge et les chocs notés
// s'effacent tous deux (décision 86 h : un allèle rendu repart de rien ; forme d'avant : les chocs étaient gardés) ; le 2e choc de tout type pose son horloge (la dernière
// remplace) ; deux chocs au même tic comptent pour un ; le gel dure du tic où horlogeInterne le constate (étape 3, le
// lieu, avant le transport et le tissu) aux 119 tics suivants (finGel exclu) ; gelDe garde le prevu du dernier gel (un
// gel par prevu) ; la zone d'une lampe est le rectangle des cellules éclairées (ou du disque brûlé), celle d'une coupe
// étrangère le rectangle du segment élargi du rayon de coupe.
//
// Rien n'est alloué : l'état est fait de nombres, la zone est rendue dans un tableau du module.
//
// Seconde partie du lot E1 (E1b, décision 86 k du cahier du J3) : Autotomie, Quorum, Trésor gonflé, Arborescence. Ces
// règles lisent le jeu de la cellule (placeJeu ci-dessous : appels.js, modeJeu ; le sauvage en mode 0, le jeu du corps
// en mode 1, celui de la cellule pendant une onde d'expression), et non le génome comme l'Horloge interne (décision 86 f).
// Autotomie (Reproduction 3 : places `recyclage` 0,95 et `faimDelie` × 2) : rendre.js (fonteRendre, apercuRendre),
// corps.js (leguer), tissu.js (l'autodigestion d'une cellule déliée).

import { L_MEMOIRE } from './genome.js';
import { ALLELES, PC_TAILLE, SAUVAGE } from './alleles.js';
import { modeJeu } from '../appels.js';

/** Les types de choc de l'Horloge interne (rang dans etatJ2.chocs : 2·type, 2·type + 1). */
export const CHOCS = Object.freeze({ lampe: 0, sel: 1, vapeur: 2, chasse: 3, jet: 4, coupe: 5 });
export const CHOCS_N = 6;
/** Les durées de l'Horloge interne, en tics (§ 2.2) : avance du gel sur prevu, durée du gel, fenêtre d'un choc attendu. */
export const HORLOGE = Object.freeze({ avance: 60, gel: 120, fenetre: 60, manquesMax: 2 });

// le locus et l'allèle qui portent la place `horloge` (Horloge interne, Mémoire 2)
const AH = ALLELES.find(a => a.valeurs.horloge !== undefined);
const H_LOCUS = AH ? AH.locus : L_MEMOIRE, H_ALLELE = AH ? AH.allele : 2;

/** Les chocs à leur valeur de chargement (2 nombres par type : t1, t2 ; −1 : aucun). */
export function chocsNeufs() { const t = []; for (let a = 0; a < 2 * CHOCS_N; a++) t.push(-1); return t; }
/** L'horloge à sa valeur de chargement (type −1 : pas d'horloge). */
export function horlogeNeuve() {
  return { type: -1, t1: -1, t2: -1, prevu: -1, manques: 0, x0: -1, y0: -1, x1: -1, y1: -1, finGel: -1, gelDe: -1 };
}

function effacer(H) {
  H.type = -1; H.t1 = -1; H.t2 = -1; H.prevu = -1; H.manques = 0;
  H.x0 = -1; H.y0 = -1; H.x1 = -1; H.y1 = -1; H.finGel = -1; H.gelDe = -1;
}

/** 1 si l'organisme porte Horloge interne. */
export function porteHorloge(org) { return org.genome !== undefined && org.genome[H_LOCUS] === H_ALLELE ? 1 : 0; }

/**
 * L'organisme o subit un choc du type `type` au tic monde.tic, sur le rectangle (x0, y0)–(x1, y1) (bornés à la maille).
 * Sans Horloge interne, rien. Appelé par les sources de chocs (observateur.js : la lampe ; coupe.js : la coupe étrangère).
 */
export function chocSubi(monde, o, type, x0, y0, x1, y1) {
  const org = monde.organismes[o];
  if (org === undefined || porteHorloge(org) === 0 || !(type >= 0 && type < CHOCS_N)) return;
  const E = org.etatJ2, C = E.chocs, t = monde.tic, b = 2 * type;
  if (C[b + 1] === t) return;
  C[b] = C[b + 1]; C[b + 1] = t;
  if (C[b] < 0) return;
  const H = E.horloge, L = monde.L, Hm = monde.H;
  H.type = type; H.t1 = C[b]; H.t2 = t; H.prevu = 2 * t - C[b]; H.manques = 0; H.gelDe = -1;
  H.x0 = x0 > 0 ? x0 : 0; H.y0 = y0 > 0 ? y0 : 0; H.x1 = x1 < L - 1 ? x1 : L - 1; H.y1 = y1 < Hm - 1 ? y1 : Hm - 1;
}

/**
 * Étape 3 (le lieu), à chaque tic : le gel à prevu − 60, les manques à prevu + 60, l'effacement à 2 manques ; sans
 * l'allèle, l'horloge et les chocs s'effacent (décision 86 h).
 */
export function horlogeInterne(monde, o) {
  const org = monde.organismes[o], E = org.etatJ2, H = E.horloge;
  if (porteHorloge(org) === 0) { const C = E.chocs; for (let a = 0; a < C.length; a++) C[a] = -1; }
  if (H.type < 0) return;
  if (porteHorloge(org) === 0) { effacer(H); return; }
  const t = monde.tic;
  if (H.gelDe !== H.prevu && t >= H.prevu - HORLOGE.avance) { H.finGel = t + HORLOGE.gel; H.gelDe = H.prevu; }
  if (t >= H.prevu + HORLOGE.fenetre) {
    H.manques++;
    if (H.manques >= HORLOGE.manquesMax) effacer(H);
    else H.prevu += H.t2 - H.t1;
  }
}

/** 1 si la zone de l'Horloge interne de l'organisme est gelée au tic monde.tic. */
export function horlogeGele(monde, org) {
  const H = org.etatJ2.horloge;
  return H.type >= 0 && monde.tic < H.finGel ? 1 : 0;
}

const ZONE = new Int32Array(4);
/**
 * La zone gelée de l'organisme au tic monde.tic, [x0, y0, x1, y1] dans un tableau du module (relu par l'appelant avant
 * tout autre appel) ; sans gel, un rectangle vide (x0 > x1).
 */
export function zoneGel(monde, org) {
  const H = org.etatJ2 === undefined ? null : org.etatJ2.horloge;
  if (H !== null && horlogeGele(monde, org) === 1) { ZONE[0] = H.x0; ZONE[1] = H.y0; ZONE[2] = H.x1; ZONE[3] = H.y1; }
  else { ZONE[0] = 1; ZONE[1] = 1; ZONE[2] = 0; ZONE[3] = 0; }
  return ZONE;
}

const JEU_PLACE = new Float64Array(PC_TAILLE);
/**
 * La place `p` (rang de PC, alleles.js) du jeu de la cellule i de l'organisme `org` à ce tic : la valeur sauvage
 * (SAUVAGE) quand org.P fait foi (mode 0 de appels.js, modeJeu), celle du jeu du corps (mode 1), celle du jeu de la
 * cellule i pendant une onde d'expression (mode 2 ; i < 0 : le jeu que rend parametresCellule pour −1, l'ancien).
 * Sans allocation.
 */
export function placeJeu(monde, org, i, p) {
  const mode = modeJeu(monde, org, JEU_PLACE);
  if (mode === 0) return SAUVAGE[p];
  if (mode === 2) monde.appels.parametresCellule(monde, org.id, i, JEU_PLACE);
  return JEU_PLACE[p];
}
