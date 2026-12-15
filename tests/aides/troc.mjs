// Aide des essais du Troc (lot R6 du J3 ; cahier du J3, partie 2 § 3.1 à § 3.3 ; J3-20 points 4 et 5, J3-27, J3-28).
//
// La scène : sceneLichen (lot R3), 64 × 32, acte II, K = 2, le joueur en barre (cœur en (6, 15)) et la rivale en disque
// autour de (51, 15), au contact du bout de la barre par la seule paire (46, 15) – (47, 15) ; lumière 0 (aucun sucre),
// notions de sceneLichen plus `troc`. Option `souche` de la scène (lot R6) : 4, le Lichen, par défaut ; 2, Azur (une
// rivale qui agit plus souvent, pour J3-28 (4)).
// Les formules attendues sont écrites ici à part de src/logique/troc.js, depuis le cahier (§ 3.2) :
//   v_k = 0 si trésor_k ≥ 0,8 × plafond_k ; 2 si satisfaction_k < 0,5 ; 1 sinon ;
//   y = min(floor(v(k1)·x / max(1 ; v(k2))) ; part du trésor k2 au-dessus de 50 % du plafond), v lus chez la rivale.
// Lectures du lot R6 (Choix portés au directeur, docs/v2/j3/lot-r6.md) : la satisfaction_k d'un organisme est la moyenne
// de la satisfaction du dernier transport (travail sK[k]) sur ses cellules (décision 116 b pour P, étendue à tout k) ;
// le trésor d'une rivale est celui de son cœur principal (le premier cœur qui n'est pas un relais) ; la part au-dessus de
// 50 % est arrondie vers le bas, et y vaut 0 au moins.
import { sceneLichen, NOTIONS_LICHEN } from '../../src/logique/scenes.js';
import { plafondCoeur } from '../../src/logique/coeur.js';

export const NOTIONS_TROC = Object.freeze([...NOTIONS_LICHEN, 'troc']);
export const TAILLES = Object.freeze([20, 40, 80]);

/** La scène du Troc (voir l'en-tête) : { monde, joueur, lichen } ; `lichen` est la rivale, quelle que soit sa souche. */
export function sceneTroc(o = {}) { return sceneLichen({ graine: 1, lumiere: 0, notions: NOTIONS_TROC, ...o }); }

/**
 * La scène du Troc proposé à chaque graine (lot R9c, décision 135 (b) du cahier du J3) : sceneTroc avec Azur (souche 2),
 * et les réserves de P (provision, nutriment 1) de la rivale vidées avant le premier tic (état déclaré). Sur la scène
 * d'avant (sceneTroc, souche 2, trésors épinglés), Azur ne propose qu'aux graines 1, 2, 3, 4, 6 et 9 en 1 800 tics : sa
 * valeur de P n'est 2 (satisfaction sous 0,5) qu'après le tic 400 environ, et aux graines 5, 7, 8 et 10 le contact avec le
 * joueur est alors perdu (graine 5 : Humeur sous 0 aussi ; sonde du lot, lot-r9c.md). Réserves vidées, sa satisfaction de
 * P est sous 0,5 dès le premier pas, au contact.
 */
export function sceneTrocPropose({ graine = 1 } = {}) {
  const s = sceneTroc({ souche: 2, graine }), prov = s.monde.provision[1];
  for (let a = 0; a < s.lichen.n; a++) prov[s.lichen.liste[a]] = 0;
  return s;
}

/** Pose le trésor du cœur h de org (valeurs par nutriment). */
export function poserTresor(org, h, valeurs) { const T = org.etat.coeurs[h].tresor; for (let k = 0; k < valeurs.length; k++) T[k] = valeurs[k]; }

/** Pose la satisfaction en k de toutes les cellules de org (travail sK, lu par la règle au tic de la commande). */
export function poserSatisfaction(monde, org, k, s) { const sK = monde.travail.sK[k]; for (let a = 0; a < org.n; a++) sK[org.liste[a]] = s; }

/** La satisfaction en k de org, moyenne sur ses cellules (décision 116 b), écrite ici à part. */
export function satisfactionAttendue(monde, org, k) {
  const sK = monde.travail.sK[k];
  let s = 0;
  for (let a = 0; a < org.n; a++) s += sK[org.liste[a]];
  return org.n > 0 ? s / org.n : 0;
}

/** v_k de org lu sur le trésor de son cœur h (formule du § 3.2). */
export function valeurAttendue(monde, org, k, h = 0) {
  const t = org.etat.coeurs[h].tresor[k], p = plafondCoeur(monde, org, k, h);
  if (t >= 0.8 * p) return 0;
  return satisfactionAttendue(monde, org, k) < 0.5 ? 2 : 1;
}

/** y du § 3.2, v et trésor lus chez `org` (cœur h) : le y d'un Troc du joueur avec la rivale org. */
export function yAttendu(monde, org, k1, x, k2, h = 0) {
  const v1 = valeurAttendue(monde, org, k1, h), v2 = valeurAttendue(monde, org, k2, h);
  const t2 = org.etat.coeurs[h].tresor[k2], p2 = plafondCoeur(monde, org, k2, h);
  const y = Math.min(Math.floor(v1 * x / Math.max(1, v2)), Math.floor(t2 - 0.5 * p2));
  return y > 0 ? y : 0;
}

/** Joue la commande c par son exécuteur, hors du tic ; rend les événements qu'elle publie. */
export function executer(monde, c) {
  const n = monde.evenements.length;
  monde.executeurs[c.type](monde, c);
  return monde.evenements.slice(n);
}

/** Le refus de la liste d'événements (ou null). */
export const refusDe = evs => evs.find(e => e.type === 'refus') ?? null;

/** La commande du Troc du joueur avec la rivale 2. */
export const troc = (k1, x, k2, y) => ({ type: 'traiter', org: 1, cible: 2, acte: 'troc', k1, x, k2, y });
