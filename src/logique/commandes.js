// PLASMODE v2 — les commandes du joueur (et plus tard des rivales) : appeler, remplacer, rappeler, couper, regler.
// Chaque exécuteur valide ses arguments. Une commande invalide ne change rien et publie un événement `refus`
// { commande, org, raison } (org : 0 quand l'organisme n'est pas valide) ; elle ne lève jamais d'exception, pour que le
// journal d'une partie se rejoue toujours. Les commandes s'appliquent au début du tic, dans l'ordre de soumission.

import { executeur, publier } from './monde.js';
import { refusReglage } from './parametres.js';
import { appelerEpingle, leverEpingle, leverTout, remplacerEpingle, rangEpingle, jetonDans, typeDeCible, recalculerAttrait, aPortee, LIBRE, TYPE_GISEMENT, TYPE_ETENDUE } from './intention.js';
import { couperSegment, projectionCoeur } from './coupe.js';

/** Publie le refus de la commande `c` pour la raison `raison` ; `org` : l'organisme s'il est valide, sinon 0. */
export function refuser(monde, c, org, raison) {
  publier(monde, 'refus', { commande: c.type, org, raison });
}

/**
 * L'organisme que vise la commande `c`, ou null après avoir publié le refus ('organisme inconnu' : `c.org` n'est pas
 * le numéro d'un organisme ; 'organisme mort' : il n'a plus aucune cellule).
 */
export function organismeDe(monde, c) {
  const id = c.org;
  if (!(Number.isInteger(id) && id >= 1 && id < monde.organismes.length)) { refuser(monde, c, 0, 'organisme inconnu'); return null; }
  const org = monde.organismes[id];
  if (org.n === 0) { refuser(monde, c, id, 'organisme mort'); return null; }
  return org;
}

/** (x, y) désigne-t-il une cellule de la maille ? (deux entiers) */
export function celluleValide(monde, x, y) {
  return Number.isInteger(x) && Number.isInteger(y) && x >= 0 && y >= 0 && x < monde.L && y < monde.H;
}

/** (x, y) est-il un point de la maille ? (deux nombres finis, pas forcément entiers, entre 0 et L − 1, 0 et H − 1) */
function pointValide(monde, x, y) {
  return typeof x === 'number' && typeof y === 'number' && x >= 0 && y >= 0 && x <= monde.L - 1 && y <= monde.H - 1;
}

/**
 * `{ type: 'appeler', org, x, y, typeAppel }` : pose une épingle à la cellule (x, y) avec un jeton libre (intention.js :
 * numéro suivant, atteinte aussitôt si le corps occupe déjà la cible, et le jeton reste libre). typeAppel : 'gisement'
 * (une cellule d'un gisement révélé à l'organisme) ou 'etendue' (ailleurs : le sol ou une tache) ; sans typeAppel, la
 * logique le tire de la cible, comme pour remplacer (intention.js, typeDeCible).
 * Refus : 'organisme inconnu', 'organisme mort', 'coordonnées invalides', 'mur', 'invalide' (typeAppel qui n'est ni
 * 'gisement' ni 'etendue', ou 'gisement' hors d'un gisement révélé), 'hors de portée' (la cible n'attirerait aucune
 * cellule de l'organisme : toutes sont à P.porteeIntention ou plus, murs contournés ; intention.js, aPortee), 'aucun
 * jeton'.
 */
function appeler(monde, c) {
  const org = organismeDe(monde, c); if (!org) return;
  if (!cibleValide(monde, c, org)) return;
  let type = typeDeCible(monde, org, c.x, c.y);
  if (c.typeAppel === 'gisement') { if (type !== TYPE_GISEMENT) { refuser(monde, c, org.id, 'invalide'); return; } }
  else if (c.typeAppel === 'etendue') type = TYPE_ETENDUE;
  else if (c.typeAppel !== undefined) { refuser(monde, c, org.id, 'invalide'); return; }
  if (!aPortee(monde, org, c.x, c.y)) { refuser(monde, c, org.id, 'hors de portée'); return; }
  if (jetonDans(org, LIBRE) < 0) { refuser(monde, c, org.id, 'aucun jeton'); return; }
  appelerEpingle(monde, org, c.x, c.y, type);
}

/** La cible (c.x, c.y) d'un Appel ou d'un remplacement est-elle une cellule de la maille hors des murs ? Sinon, le refus est publié. */
function cibleValide(monde, c, org) {
  if (!celluleValide(monde, c.x, c.y)) { refuser(monde, c, org.id, 'coordonnées invalides'); return false; }
  if (monde.mur[c.y * monde.L + c.x]) { refuser(monde, c, org.id, 'mur'); return false; }
  return true;
}

/**
 * `{ type: 'remplacer', org, epingle, x, y }` : l'épingle part et son jeton est verrouillé 60 tics en gardant la cible
 * (x, y), de type tiré de la cible ; elle se pose à la fin du verrou (intention.js). La cible est validée comme celle
 * d'appeler. Refus (épingle et jeton intacts) : 'organisme inconnu', 'organisme mort', 'intention inconnue',
 * 'coordonnées invalides', 'mur', 'hors de portée'.
 */
function remplacer(monde, c) {
  const org = organismeDe(monde, c); if (!org) return;
  if (!(Number.isInteger(c.epingle) && rangEpingle(org, c.epingle) >= 0)) { refuser(monde, c, org.id, 'intention inconnue'); return; }
  if (!cibleValide(monde, c, org)) return;
  if (!aPortee(monde, org, c.x, c.y)) { refuser(monde, c, org.id, 'hors de portée'); return; }
  remplacerEpingle(monde, org, c.epingle, c.x, c.y);
}

/**
 * `{ type: 'rappeler', org, epingle }` lève l'épingle de ce numéro (son jeton est verrouillé 60 tics) ;
 * `{ type: 'rappeler', org, tout: true }` les lève toutes et annule les cibles en attente. Refus : 'organisme inconnu',
 * 'organisme mort', 'intention inconnue'.
 */
function rappeler(monde, c) {
  const org = organismeDe(monde, c); if (!org) return;
  if (c.tout === true) { leverTout(monde, org); return; }
  if (!(Number.isInteger(c.epingle) && leverEpingle(monde, org, c.epingle))) refuser(monde, c, org.id, 'intention inconnue');
}

/**
 * `{ type: 'couper', org, x0, y0, x1, y1 }` : détruit les cellules de l'organisme à moins de P.rayonCoupe du segment
 * (coupe.js) ; leur matière va au sol. Jamais un cœur : si une cellule de cœur est à portée du segment, seules les
 * cellules dont la projection sur le segment est avant t* (la plus petite projection d'une telle cellule : coupe.js,
 * projectionCoeur) sont coupées, et la coupe est partielle. Publie `coupe` { org, cellules, x0, y0, x1, y1, partiel }
 * (cellules : le nombre de cellules détruites, 0 compris ; partiel : 1 ou 0), puis, si elle est partielle, le refus
 * 'cœur'. Refus : 'organisme inconnu', 'organisme mort', 'coordonnées invalides', 'cœur' (partiel : la coupe a eu lieu en
 * deçà du cœur).
 */
function couper(monde, c) {
  const org = organismeDe(monde, c); if (!org) return;
  const { x0, y0, x1, y1 } = c;
  if (!(pointValide(monde, x0, y0) && pointValide(monde, x1, y1))) { refuser(monde, c, org.id, 'coordonnées invalides'); return; }
  const tStar = projectionCoeur(monde, org, x0, y0, x1, y1), partiel = tStar <= 1 ? 1 : 0;
  const cellules = couperSegment(monde, org, x0, y0, x1, y1, org.P.rayonCoupe, 1, tStar);
  publier(monde, 'coupe', { org: org.id, cellules, x0, y0, x1, y1, partiel });
  if (partiel === 1) refuser(monde, c, org.id, 'cœur');
}

/**
 * `{ type: 'regler', org, nom, valeur }` (et `k`, le nutriment, pour un paramètre par nutriment) : change un paramètre
 * de org.P parmi ceux de REGLABLES (parametres.js), bornes et pas vérifiés. Ce qui se déduit du paramètre est refait :
 * l'attrait (porteeIntention).
 * Refus : 'organisme inconnu', 'organisme mort', 'paramètre non réglable', 'nutriment invalide', 'valeur invalide'.
 */
function regler(monde, c) {
  const org = organismeDe(monde, c); if (!org) return;
  const raison = refusReglage(c.nom, c.valeur, c.k, monde.K);
  if (raison !== null) { refuser(monde, c, org.id, raison); return; }
  const P = org.P;
  if (Array.isArray(P[c.nom])) P[c.nom][c.k] = c.valeur; else P[c.nom] = c.valeur;
  if (c.nom === 'porteeIntention') recalculerAttrait(monde, org);
}

/** Installe les exécuteurs des commandes. */
export function installerCommandes(monde) {
  executeur(monde, 'appeler', appeler);
  executeur(monde, 'remplacer', remplacer);
  executeur(monde, 'rappeler', rappeler);
  executeur(monde, 'couper', couper);
  executeur(monde, 'regler', regler);
}
