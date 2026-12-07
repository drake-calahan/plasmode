// PLASMODE v2 — les commandes du joueur (et plus tard des rivales) : appeler, remplacer, rappeler, couper, regler, et
// deplacerCoeur (notion fermée dans tout lieu du J1). Chaque exécuteur vérifie d'abord que sa notion est ouverte
// (monde.notions, cahier du jalon 1, § 3.4), puis valide ses arguments. Une commande invalide ne change rien et publie un
// événement `refus` { commande, org, raison, code, epingle } (org : 0 quand l'organisme n'est pas valide ou pas encore
// lu ; code : celui de la raison au § 3.6, RAISONS ; epingle : l'épingle de la commande, ou 0) ; elle ne lève jamais
// d'exception, pour que le journal d'une partie se rejoue toujours. Une commande de type inconnu est refusée par monde.js
// (« commande inconnue »). Les commandes s'appliquent au début du tic, dans l'ordre de soumission.

import { executeur, publier, REFUS_COMMANDE_INCONNUE } from './monde.js';
import { REGLAGES, VERROU_REGLAGE, appliquerReglage } from './parametres.js';
import { appelerEpingle, leverEpingle, leverTout, remplacerEpingle, rangEpingle, jetonDans, typeDeCible, aPortee, LIBRE, TYPE_GISEMENT, TYPE_ETENDUE } from './intention.js';
import { couperSegment, projectionCoeur } from './coupe.js';

/**
 * Code de chaque raison de refus (cahier du jalon 1, § 3.6) : 1 notion fermée, 2 aucun jeton, 3 cœur, 4 commande
 * inconnue, 5 invalide (dont « coordonnées invalides », « mur », « paramètre non réglable », « valeur invalide »), 6
 * verrou, 7 épingle inconnue (« intention inconnue »), 8 organisme inconnu, 9 organisme mort, 10 hors de portée.
 */
export const RAISONS = Object.freeze({
  'notion fermée': 1, 'aucun jeton': 2, 'cœur': 3, 'commande inconnue': REFUS_COMMANDE_INCONNUE, 'invalide': 5,
  'coordonnées invalides': 5, 'mur': 5, 'paramètre non réglable': 5, 'valeur invalide': 5, 'verrou': 6, 'intention inconnue': 7,
  'organisme inconnu': 8, 'organisme mort': 9, 'hors de portée': 10,
});
/** Code de chaque commande dans l'événement refus de la trame (§ 3.6) ; toute autre : 7. */
export const COMMANDES = Object.freeze({ appeler: 1, remplacer: 2, rappeler: 3, couper: 4, regler: 5, deplacerCoeur: 6 });
/**
 * Les notions qu'un lieu du J1 peut ouvrir (§ 3.4) : appel (appeler, remplacer, rappeler), coupe (couper, scènes d'essai),
 * cran et curiosite (regler), visee (viser, commande de scène). garde, phaseRelais, deplacerCoeur, et les Appels « soin »
 * et « route », sont fermés dans tout lieu du J1, même s'il les nomme.
 */
export const NOTIONS_J1 = Object.freeze(['appel', 'coupe', 'cran', 'curiosite', 'visee']);

/** La notion `notion` est-elle ouverte dans ce monde ? (monde.notions null : toutes celles du J1) */
export function notionOuverte(monde, notion) {
  return NOTIONS_J1.includes(notion) && (monde.notions === null || monde.notions.includes(notion));
}

/** Publie le refus de la commande `c` pour la raison `raison` ; `org` : l'organisme s'il est valide, sinon 0. */
export function refuser(monde, c, org, raison) {
  publier(monde, 'refus', { commande: c.type, org, raison, code: RAISONS[raison], epingle: Number.isInteger(c.epingle) ? c.epingle : 0 });
}

/** Refuse la commande « notion fermée » si sa notion est fermée ; rend vrai si elle l'est. */
function fermee(monde, c, notion) {
  if (notionOuverte(monde, notion)) return false;
  refuser(monde, c, 0, 'notion fermée');
  return true;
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
 * Refus : 'notion fermée' (appel, ou typeAppel 'soin' ou 'route'), 'organisme inconnu', 'organisme mort', 'coordonnées
 * invalides', 'mur', 'invalide' (typeAppel qui n'est ni
 * 'gisement' ni 'etendue', ou 'gisement' hors d'un gisement révélé), 'hors de portée' (la cible n'attirerait aucune
 * cellule de l'organisme : toutes sont à P.porteeIntention ou plus, murs contournés ; intention.js, aPortee), 'aucun
 * jeton'.
 */
function appeler(monde, c) {
  // (les Appels « soin » et « route » sont des notions fermées au J1)
  if (fermee(monde, c, c.typeAppel === 'soin' || c.typeAppel === 'route' ? c.typeAppel : 'appel')) return;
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
 * d'appeler. Refus (épingle et jeton intacts) : 'notion fermée', 'organisme inconnu', 'organisme mort', 'intention inconnue',
 * 'coordonnées invalides', 'mur', 'hors de portée'.
 */
function remplacer(monde, c) {
  if (fermee(monde, c, 'appel')) return;
  const org = organismeDe(monde, c); if (!org) return;
  if (!(Number.isInteger(c.epingle) && rangEpingle(org, c.epingle) >= 0)) { refuser(monde, c, org.id, 'intention inconnue'); return; }
  if (!cibleValide(monde, c, org)) return;
  if (!aPortee(monde, org, c.x, c.y)) { refuser(monde, c, org.id, 'hors de portée'); return; }
  remplacerEpingle(monde, org, c.epingle, c.x, c.y);
}

/**
 * `{ type: 'rappeler', org, epingle }` lève l'épingle de ce numéro (son jeton est verrouillé 60 tics) ;
 * `{ type: 'rappeler', org, tout: true }` les lève toutes et annule les cibles en attente. Refus : 'notion fermée',
 * 'organisme inconnu', 'organisme mort', 'intention inconnue'.
 */
function rappeler(monde, c) {
  if (fermee(monde, c, 'appel')) return;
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
 * 'cœur'. Refus : 'notion fermée' (coupe), 'organisme inconnu', 'organisme mort', 'coordonnées invalides', 'cœur'
 * (partiel : la coupe a eu lieu en deçà du cœur).
 */
function couper(monde, c) {
  if (fermee(monde, c, 'coupe')) return;
  const org = organismeDe(monde, c); if (!org) return;
  const { x0, y0, x1, y1 } = c;
  if (!(pointValide(monde, x0, y0) && pointValide(monde, x1, y1))) { refuser(monde, c, org.id, 'coordonnées invalides'); return; }
  const tStar = projectionCoeur(monde, org, x0, y0, x1, y1), partiel = tStar <= 1 ? 1 : 0;
  const cellules = couperSegment(monde, org, x0, y0, x1, y1, org.P.rayonCoupe, 1, tStar);
  publier(monde, 'coupe', { org: org.id, cellules, x0, y0, x1, y1, partiel });
  if (partiel === 1) refuser(monde, c, org.id, 'cœur');
}

/**
 * `{ type: 'regler', org, parametre, valeur }` : un réglage de jeu de REGLAGES (parametres.js), cran ou curiosite, à une
 * valeur de sa table ; ses paramètres du corps sont posés (appliquerReglage), org.etat garde la valeur, et le réglage se
 * verrouille VERROU_REGLAGE tics (org.etat.verrous[parametre] : le premier tic où il se peut de nouveau). Dans l'ordre,
 * refus : 'paramètre non réglable' (pas un réglage de REGLAGES ; les anciens champs nom et k ne sont plus lus), 'notion
 * fermée' (sa notion, du même nom ; garde et phaseRelais toujours au J1), 'organisme inconnu', 'organisme mort', 'valeur
 * invalide' (hors de la table, ou un champ k donné), 'verrou' (le même réglage il y a moins de 300 tics).
 */
function regler(monde, c) {
  const p = c.parametre;
  if (!(typeof p === 'string' && Object.hasOwn(REGLAGES, p))) { refuser(monde, c, 0, 'paramètre non réglable'); return; }
  if (fermee(monde, c, p)) return;
  const org = organismeDe(monde, c); if (!org) return;
  const v = c.valeur;
  if (!(typeof v === 'number' && REGLAGES[p].includes(v) && c.k === undefined)) { refuser(monde, c, org.id, 'valeur invalide'); return; }
  const E = org.etat;
  if (monde.tic < E.verrous[p]) { refuser(monde, c, org.id, 'verrou'); return; }
  appliquerReglage(org.P, p, v, E.entretien1);
  E[p] = v; E.verrous[p] = monde.tic + VERROU_REGLAGE;
}

/** `{ type: 'deplacerCoeur', org, coeur, x, y }` : commande du J3 ; sa notion est fermée dans tout lieu du J1. */
function deplacerCoeur(monde, c) { fermee(monde, c, 'deplacerCoeur'); }

/** Installe les exécuteurs des commandes. */
export function installerCommandes(monde) {
  executeur(monde, 'appeler', appeler);
  executeur(monde, 'remplacer', remplacer);
  executeur(monde, 'rappeler', rappeler);
  executeur(monde, 'couper', couper);
  executeur(monde, 'regler', regler);
  executeur(monde, 'deplacerCoeur', deplacerCoeur);
}
