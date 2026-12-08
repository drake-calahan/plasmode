// PLASMODE v2 — le fantôme (cahier du jalon 2, § 6.3 et § 3.3 ; lot F). Le premier toucher d'un acte à fantôme met la
// partie en pause ; le fantôme joue la commande dans la jumelle (partie.js : creerJumelle, copierDans, avancerJumelle),
// jamais dans la partie : il ne restaure rien et n'écrit la trame que par republierTrame. Module du jeu, testé sous Node
// (tests/fantome.test.mjs) ; il ne lit que l'horloge de performance, pour le budget par image.
//
// Une partie a une jumelle et une poignée, allouées à son premier fantôme et resservies ensuite (aucune allocation au
// lancement hors de la commande, qui est un événement) : un fantôme lancé remplace donc le précédent de la même partie
// (**Choix** du lot F).
//
// Déroulé (§ 6.3) : lancerFantome copie l'état dans la jumelle, y applique la commande (les étapes jetons et commandes
// du tic) et calcule l'effet direct, sans simulation ; avancerFantome finit ce premier tic puis joue les suivants par
// avancerJumelle, au plus budgetMs de calcul par appel (au moins un tic), jusqu'à 60 ; resultatFantome rend ce qui meurt et ce qui tombe, l'addition du pouls et l'effet sur
// l'Humeur ; ecrireFantome les publie (champs 22 et 31) ; annulerFantome laisse la partie telle quelle.

import { A_LA_DEMANDE, soumettre } from '../logique/monde.js';
import { COMMANDES } from '../logique/commandes.js';
import { creerJumelle, copierDans, avancerJumelle } from './partie.js';

/** Bornes du fantôme (§ 6.3) : tics joués (un pouls), statuts du champ 31. */
export const FANTOME = Object.freeze({ tics: 60, marge: 12, celluleMax: 1500 });
const AUCUN = 0, LOCAL = 1, PRET = 2, COMPLET = 3;

const maintenant = typeof performance !== 'undefined' && performance && typeof performance.now === 'function' ? () => performance.now() : () => Date.now();

// ---------------------------------------------------------------- le contexte d'une partie (alloué une fois)

const CONTEXTES = new WeakMap();

function contexte(P) {
  let c = CONTEXTES.get(P);
  if (c !== undefined) return c;
  const J = creerJumelle(P), m = J.monde, N = m.N;
  // dans la jumelle, les rivales ne décident rien de neuf : leur étape ne joue jamais (§ 6.3 ; leurs commandes déjà
  // soumises ou télégraphiées s'appliquent à l'étape des commandes)
  for (let a = 0; a < m.etapes.length; a++) if (m.etapes[a].nom === 'rivales') { m.etapes[a].periode = A_LA_DEMANDE; m.etapes[a].phase = -1; }
  let iCommandes = -1;
  for (let a = 0; a < m.etapes.length; a++) if (m.etapes[a].nom === 'commandes') iCommandes = a;
  c = {
    J, N, iCommandes,
    avant: new Uint8Array(N),        // propriétaire de chaque cellule avant l'acte
    delieAvant: new Uint8Array(N),   // 1 : cellule déjà déliée avant l'acte
    vu: new Uint8Array(N),           // 1 : cellule du joueur ou révélée au joueur, avant l'acte
    direct: new Uint8Array(N),       // effet direct : bit 0 meurt, bit 1 tombe
    region: new Uint8Array(N),
    termes0: new Float64Array(4), termes1: new Float64Array(4), humeur0: new Int32Array(8),
    trame: { bits: new Uint8Array(N), entiers: new Int32Array(4), reels: new Float32Array(8) },
    options: { fantome: null, carte: null },
    copie: { region: null },
    morts: new Int32Array(N), chutes: new Int32Array(N),
    poignee: null,
  };
  c.options.fantome = c.trame;
  c.poignee = {
    partie: P, jumelle: J, commande: null, mode: 'complet', statut: AUCUN, code: 0, refus: 0, cible: 0,
    tics: FANTOME.tics, joues: 0, milieu: false, fini: true, annule: false, moyenneTic: 0,
    regionCellules: 0, nMorts: 0, nChutes: 0, humeur: 0,
    addition: { revenu: 0, entretien: 0, pertes: 0, echanges: 0, surplus: 0 },
  };
  CONTEXTES.set(P, c);
  return c;
}

// ---------------------------------------------------------------- lectures

// Les termes exacts du bilan de l'organisme 1 en S (bilan.js, bilanPouls) : Revenu, Entretien, Pertes, Échanges.
function termesS(monde, sortie) {
  const o = monde.organismes[1];
  if (o === undefined) { sortie.fill(0); return; }
  const cu = o.etat.cumul, cx = o.etatJ2.contact, k = 0;
  sortie[0] = cu.extrait[k];
  sortie[1] = 0 - (cu.entretien[k] + cu.pompe[k]);
  sortie[2] = 0 - (cu.pertes[k] + cu.faim[k] + cu.perissable[k] + cu.tropPlein[k] + cu.gaspille[k] + cu.detritus[k] + cx.sol[k]);
  sortie[3] = cx.recu[k] - cx.cede[k] - cu.depense[k] + cx.sol[k];
}

// ---------------------------------------------------------------- le tic de la jumelle, en deux temps

// les étapes de a à b − 1 du tic courant de la jumelle (comme monde.js, avancer)
function etapes(m, a, b) {
  const E = m.etapes, tic = m.tic;
  for (let k = a; k < b; k++) { const e = E[k]; if (e.periode === 1 || tic % e.periode === e.phase) e.fonction(m); }
}

// copie la partie dans la jumelle (avec la région en mode local) et applique la commande : les étapes du tic jusqu'aux
// commandes comprises
function copierEtAppliquer(C, P, commande, region) {
  const J = C.J, m = J.monde;
  C.copie.region = region;
  copierDans(J, P, C.copie);
  if (commande !== null) soumettre(m, commande);
  etapes(m, 0, C.iCommandes + 1);
}

// ---------------------------------------------------------------- l'API (§ 3.3)

/**
 * Lance le fantôme de `commande` (une commande du joueur, § 3.4, sans org ; null : aucune) sur la partie, en mode
 * 'local' ou 'complet' (§ 6.3). Copie l'état dans la jumelle, y applique la commande et calcule l'effet direct.
 * Rend la poignée (celle de la partie, resservie).
 */
export function lancerFantome(P, commande, options) {
  const C = contexte(P), F = C.poignee, J = C.J, m = J.monde, src = P.monde, N = C.N;
  const mode = options !== undefined && options !== null && options.mode === 'complet' ? 'complet' : 'local';
  const tics = options !== undefined && options !== null && Number.isInteger(options.tics) && options.tics > 0 ? options.tics : FANTOME.tics;
  // l'état d'avant l'acte, lu dans la partie
  const proprio = src.proprio, o1 = src.organismes[1], revele = o1 !== undefined ? o1.revele : null, tDelie = src.tDelie;
  const avant = C.avant, vu = C.vu, delieAvant = C.delieAvant;
  for (let i = 0; i < N; i++) {
    const p = proprio[i]; avant[i] = p;
    vu[i] = (p === 1) | (revele !== null && revele[i] === 1 ? 1 : 0);
    delieAvant[i] = p !== 0 && tDelie[i] >= 0 ? 1 : 0;
  }
  termesS(src, C.termes0);
  for (let o = 0; o < C.humeur0.length; o++) C.humeur0[o] = o < src.organismes.length && o >= 1 ? src.organismes[o].humeur[0] : 0;
  // la commande du joueur (org 1)
  let c = null;
  if (commande !== null && typeof commande === 'object') { c = { ...commande, org: 1 }; }
  F.commande = c; F.code = c !== null && typeof c.type === 'string' && COMMANDES[c.type] !== undefined ? COMMANDES[c.type] : (c === null ? 0 : 7);
  F.cible = c !== null && Number.isInteger(c.cible) ? c.cible : 0;
  F.tics = tics; F.joues = 0; F.fini = false; F.annule = false; F.moyenneTic = 0; F.refus = 0;
  F.nMorts = 0; F.nChutes = 0; F.humeur = 0;
  // copie et commande ; l'effet direct
  copierEtAppliquer(C, P, c, null);
  F.refus = refusDuJoueur(m);
  effetDirect(C, F);
  F.mode = mode; F.regionCellules = 0;
  F.statut = mode === 'local' ? LOCAL : COMPLET;
  // le premier tic reste au milieu : avancerFantome le finit (lancerFantome ne joue aucune étape du corps)
  F.milieu = true;
  return F;
}

// la fin du premier tic de la jumelle, après les commandes (comme monde.js, avancer ; les événements ne sont pas gardés)
function finirPremierTic(C, F) {
  const m = C.J.monde;
  etapes(m, C.iCommandes + 1, m.etapes.length);
  m.tic++; m.evenements.length = 0;
  F.milieu = false; F.joues = 1;
}

// le code du refus de la commande du joueur dans la jumelle, 0 sans refus
function refusDuJoueur(m) {
  const ev = m.evenements;
  for (let a = 0; a < ev.length; a++) { const e = ev[a]; if (e.type === 'refus' && e.org === 1) return e.code | 0; }
  return 0;
}

// L'effet direct de l'acte, sans simulation (§ 6.3) : bit 0, les cellules ôtées par la commande ; bit 1, les cellules
// déliées par elle (calculé à la tâche 3 du lot F).
function effetDirect(C, F) {
  const m = C.J.monde, proprio = m.proprio, avant = C.avant, direct = C.direct, N = C.N;
  for (let i = 0; i < N; i++) direct[i] = (avant[i] !== 0) & (proprio[i] !== avant[i]);
  void F;
}

/**
 * Avance le fantôme d'au plus budgetMs de calcul (au moins un tic par appel) : `{ fini, progression }` (progression de 0
 * à 1). Pendant la pause, la page lui passe à chaque image le temps de l'image moins le rendu, au moins 8 ms (§ 6.3).
 */
export function avancerFantome(F, budgetMs) {
  if (F.fini) return { fini: true, progression: F.annule ? 0 : 1 };
  const C = CONTEXTES.get(F.partie), J = C.J, t0 = maintenant();
  let k = 0;
  while (F.joues < F.tics) {
    const t1 = maintenant();
    if (F.milieu) finirPremierTic(C, F); else { avancerJumelle(J, 1); F.joues++; }
    k++;
    const t2 = maintenant(), d = t2 - t1;
    F.moyenneTic = F.moyenneTic > 0 ? 0.8 * F.moyenneTic + 0.2 * d : d;
    if (t2 - t0 + F.moyenneTic > budgetMs) break;
  }
  void k;
  if (F.joues >= F.tics) conclure(C, F);
  return { fini: F.fini, progression: F.joues / F.tics };
}

// fin du fantôme : morts, chutes, addition et Humeur
function conclure(C, F) {
  const m = C.J.monde, proprio = m.proprio, tDelie = m.tDelie, avant = C.avant, vu = C.vu, delieAvant = C.delieAvant, N = C.N;
  let nm = 0, nc = 0;
  for (let i = 0; i < N; i++) {
    if (vu[i] === 0 || avant[i] === 0) continue;
    if (proprio[i] !== avant[i]) C.morts[nm++] = i;
    else if ((tDelie[i] >= 0 && delieAvant[i] === 0) || (C.direct[i] & 2) !== 0) C.chutes[nc++] = i;
  }
  F.nMorts = nm; F.nChutes = nc;
  const t1 = C.trame.reels, t0 = C.termes0, f = FANTOME.tics / F.tics;
  termesS(m, C.termes1);
  const A = F.addition, t = C.termes1;
  A.revenu = (t[0] - t0[0]) * f; A.entretien = (t[1] - t0[1]) * f; A.pertes = (t[2] - t0[2]) * f; A.echanges = (t[3] - t0[3]) * f;
  A.surplus = A.revenu + A.entretien + A.pertes + A.echanges;
  let h = 0;
  for (let o = 2; o < m.organismes.length && o < C.humeur0.length; o++) if (F.cible === 0 || F.cible === o) h += m.organismes[o].humeur[0] - C.humeur0[o];
  F.humeur = h;
  void t1;
  F.statut = PRET; F.fini = true;
}

/**
 * `{ morts, chutes, addition : { revenu, entretien, pertes, echanges, surplus }, humeur }` (§ 3.3) : morts et chutes,
 * listes d'indices des cellules du joueur et des cellules révélées qui meurent et qui tombent ; l'addition du pouls
 * suivant de l'organisme 1 (S) ; l'effet sur l'Humeur. null tant que le fantôme n'est pas fini.
 */
export function resultatFantome(F) {
  if (!F.fini || F.annule) return null;
  const C = CONTEXTES.get(F.partie);
  return {
    morts: Array.from(C.morts.subarray(0, F.nMorts)), chutes: Array.from(C.chutes.subarray(0, F.nChutes)),
    addition: { ...F.addition }, humeur: F.humeur,
  };
}

/** Écrit le fantôme dans la trame : republierTrame(partie, { fantome }) remplit les bits 0 à 2 du champ 22 et le champ 31 (tâche 3). */
export function ecrireFantome(P, F) { void P; void F; }

/** Annule le fantôme : la partie n'a jamais été touchée ; la poignée est finie, sans résultat. */
export function annulerFantome(F) {
  F.annule = true; F.fini = true; F.statut = AUCUN; F.commande = null;
}
