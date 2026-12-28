// PLASMODE v2 — les commandes du joueur (et plus tard des rivales) : appeler, remplacer, rappeler, couper, regler, et
// deplacerCoeur (notion fermée dans tout lieu du J1). Chaque exécuteur vérifie d'abord que sa notion est ouverte
// (monde.notions, cahier du jalon 1, § 3.4), puis valide ses arguments. Une commande invalide ne change rien et publie un
// événement `refus` { commande, org, raison, code, epingle } (org : 0 quand l'organisme n'est pas valide ou pas encore
// lu ; code : celui de la raison au § 3.6, RAISONS ; epingle : l'épingle de la commande, ou 0) ; elle ne lève jamais
// d'exception, pour que le journal d'une partie se rejoue toujours. Une commande de type inconnu est refusée par monde.js
// (« commande inconnue »). Les commandes s'appliquent au début du tic, dans l'ordre de soumission.

import { executeur, publier, REFUS_COMMANDE_INCONNUE } from './monde.js';
import { REGLAGES, VERROU_REGLAGE, appliquerReglage } from './parametres.js';
import { appelerEpingle, leverEpingle, leverTout, remplacerEpingle, rangEpingle, jetonDans, typeDeCible, aPortee, poserMorsure, poserSoin, prioriserEpingle, serviceRelatif, dejaTenue, jugerJalons, routeDejaTenue, poserRoute, jugerRelier, poserRelier, LIBRE, TYPE_GISEMENT, TYPE_ETENDUE, TYPE_TENIR } from './intention.js';
import { cibleTenir } from './tenir.js';
import { formeDeRoute } from './route.js';
import { vouerSite, basculerSphincter } from './organes/vouer.js';
import { refaireOrganes } from './organes/sites-organe.js';
import { couperSegment, projectionCoeur, COEUR_ARRETANT, couperEtranger, cicatriser } from './coupe.js';
import { pousser as pousserRegle } from './poussee.js';
import { hater } from './hater.js';
import { rendre as rendreRegle } from './rendre.js';
import { traiter as traiterRegle } from './traiter.js';
import { coeurVise, noterVisee } from './viser-coeur.js';
import { exprimer as exprimerRegle } from './evolution/expression.js';
import { piocher as piocherRegle } from './evolution/pioche.js';
import { reglerRetenue } from './retenue.js';
import { butDuCoeur, coeurAffame, coeurCourt, ORDRE_GRATUIT } from './coeur.js';
import { causeMort } from './rupture.js';
import { CAUSES_RUPTURE, CAUSES_RELIER } from './trame-format.js';
import { trocJoueur, accepterTroc, estRivaleTroc, TAILLES_TROC, tribut, pacte, rompreSiPacte } from './troc.js';
import { fusionner, noterMorsure } from './fusion.js';

/**
 * Code de chaque raison de refus (cahier du jalon 1, § 3.6) : 1 notion fermée, 2 aucun jeton, 3 cœur, 4 commande
 * inconnue, 5 invalide (dont « coordonnées invalides », « mur », « paramètre non réglable », « valeur invalide »), 6
 * verrou, 7 épingle inconnue (« intention inconnue »), 8 organisme inconnu, 9 organisme mort, 10 hors de portée.
 */
export const RAISONS = Object.freeze({
  'notion fermée': 1, 'aucun jeton': 2, 'cœur': 3, 'commande inconnue': REFUS_COMMANDE_INCONNUE, 'invalide': 5,
  'coordonnées invalides': 5, 'mur': 5, 'paramètre non réglable': 5, 'valeur invalide': 5, 'verrou': 6, 'intention inconnue': 7,
  'organisme inconnu': 8, 'organisme mort': 9, 'hors de portée': 10,
  // J2 (cahier du jalon 2, § 3.4)
  'hors territoire': 11, 'lieu gagné': 12, 'exclu': 13, 'pas à merci': 14, 'déjà épargnée': 15, 'structure inconnue': 16,
  'trésor vide': 17, 'cible invalide': 18, 'pas de pioche': 19, 'expression en attente': 20,
  // J3 (cahier du jalon 3, § 3.2 ; partie 3 § 5.5, lot E2) : les raisons 21 à 28 de la partie 2 viennent avec leurs lots
  // (lot R6 : celles du Troc, 21 à 25, et 32 ; partie 2 § 3.2 et § 3.3)
  'y changé': 21, 'Troc refusé': 22, 'pas de contact': 23, 'Humeur insuffisante': 24, 'pas de proposition': 25, 'trésor insuffisant': 32,
  // (lot R7 : un Pacte en cours, partie 2 § 3.5 et § 5.5)
  'pacte en cours': 28,
  // (lot R8 : la Fusion, partie 2 § 3.6 et § 5.5)
  'fusion impossible': 26, 'fusion déjà faite': 27,
  'greffe exclue': 29, 'allèle non acquis': 30,
  // partie 3 § 5, lot E4 : vouer sur un site qui n'est pas mûr
  'site pas mûr': 31,
  // sprint S1 (docs/v2/s1/SPEC.md § 2.6 ; lot S1-1b) : un ordre d'Appel inconnu, ou une cible qui ne lui convient pas (Tenir
  // sur le sol libre ou sur un gisement sans cellule à soi)
  'ordre invalide': 34,
  // (§ 2.8, tâche S1-2a1) un jalon de Route trop loin du précédent (le premier : du corps), murs contournés
  'jalon hors de portée': 33,
  // (décision 158 d du J3, tâche S1-2a2) le passage d'un Relier fait plus de RELIER_MAX cellules : le même code, le refus de longueur
  'passage trop long': 33,
  // sprint S1, lot S1-1f (décision 154 f du J3) : un Appel du joueur vers une cible que son corps tient déjà
  'déjà là': 35,
  // (décision 182 b du J3, lot T2b-1a) une Poussée qui n'aurait pas de chemin, dans l'ordre où elle le dit (chemin-poussee.js, CAUSES_POUSSEE) : `detail`
  // dans l'événement, le tic où la plaie se referme, ou le numéro de la rivale
  'bras déjà là': 36, 'bras coupé': 37, 'plaie fraîche': 38, 'rivale devant': 39, 'mur devant': 40,
  // (la réunion de T2b-1b et de T2b-1a, § 0.83 du cahier) un bras qui se rétracte tient seul le chemin d'une Poussée
  'bras qui se rétracte': 41,
});
/** Code de chaque commande dans l'événement refus de la trame (§ 3.6 ; J2 : 8 à 13, § 3.4) ; toute autre : 7. */
export const COMMANDES = Object.freeze({
  appeler: 1, remplacer: 2, rappeler: 3, couper: 4, regler: 5, deplacerCoeur: 6,
  rendre: 8, pousser: 9, mordre: 10, traiter: 11, exprimer: 12, pioche: 13,
  // J3 (cahier du jalon 3, § 3.2) : la Retenue (lot C2)
  retenue: 14,
  // J3, § 3.2 (lot R6) : accepter un Troc proposé
  accepter: 15,
  // J3, partie 3 § 5 (lot E4) : les sites d'organe
  vouer: 16, fermer: 17, ouvrir: 18,
  // sprint S1 (docs/v2/s1/SPEC.md § 2.2) : l'épingle « d'abord »
  prioriser: 19,
  // décision 266 du J3 (lot T2b-22) : [Hâter]
  hater: 20,
});
/**
 * Les notions qu'un lieu du J1 peut ouvrir (§ 3.4) : appel (appeler, remplacer, rappeler), coupe (couper, scènes d'essai),
 * cran et curiosite (regler), visee (viser, commande de scène). garde, phaseRelais, deplacerCoeur, et les Appels « soin »
 * et « route », sont fermés dans tout lieu du J1, même s'il les nomme.
 */
export const NOTIONS_J1 = Object.freeze(['appel', 'coupe', 'cran', 'curiosite', 'visee']);
/**
 * Les notions de l'acte I (cahier du jalon 2, § 3.4) ; 'visee' et 'deplacerCoeur' restent fermées dans les lieux, et
 * 'exprimer' dans les lieux de l'acte I (aucun ne la nomme).
 */
export const NOTIONS_J2 = Object.freeze(['appel', 'cran', 'poussee', 'rendre', 'coupe', 'morsure', 'traiter', 'curiosite', 'garde', 'exprimer']);
/**
 * Les notions de l'acte II livrées par les lots du jalon 3 (cahier du jalon 3, § 3.2) : 'retenue' (lot C2, retenue.js) ;
 * les suivantes viennent avec leurs lots. Et 'priorite' (sprint S1, § 2.2 : prioriser), ouverte dès l'Éveil par les lieux, et
 * 'tenir' (§ 2.7 : l'ordre « tenir » d'appeler et de remplacer), dès Premier contact (décision 151 a) ; 'route' (§ 2.8 : l'ordre
 * « route » d'appeler, la Route), dès le Détour (décision 158 c) ; 'relier' (l'ordre « relier » d'appeler, Relier deux bras), une aide du
 * Détour (décision 158 b et d).
 */
export const NOTIONS_J3 = Object.freeze(['retenue', 'priorite', 'tenir', 'route', 'relier']);
/** Les ordres d'un Appel (sprint S1, § 2.6), hors de « defaut » (sans champ : le même) ; la donnée `ordres` d'un lieu en est une liste. */
export const ORDRES = Object.freeze(['prendre', 'explorer', 'tenir', 'route', 'relier']);
/** Les notions que les règles connaissent : celles du J1, du J2 et celles de l'acte II déjà livrées. */
const NOTIONS_CONNUES = Object.freeze([...new Set([...NOTIONS_J1, ...NOTIONS_J2, ...NOTIONS_J3])]);
/**
 * Les notions de l'acte II connues des règles à l'acte II seulement (fermées dans tout monde de l'acte I, même quand il
 * ouvre tout ou les nomme) : deplacerCoeur (J3-83 ; depuis la décision 158 e, un lieu de l'acte I qui la nomme l'ouvre : Premier
 * contact et La lampe ; un monde de l'acte I qui ouvre tout la garde fermée), et celles du lot E4 (partie 3 § 2.8) : soin
 * (Nourrir d'abord), et les vocations livrées, citerne et sphincter, puis bouche (lot E4b). Les vocations relais, jardin
 * et enclos viennent avec leur lot ; vouer est ouvert dès qu'une vocation l'est (VOCATIONS_NOTIONS). Lot R6 (partie 2 § 3) :
 * troc (traiter { acte: 'troc' }, accepter, le Troc proposé des rivales). Lot R7 (partie 2 § 3.4 et § 3.5) : tribut (une
 * aide du lieu, comptée parmi les notions du monde comme toute aide) et pacte (traiter { acte: 'tribut' } et
 * traiter { acte: 'pacte' }).
 */
export const NOTIONS_ACTE_II = Object.freeze(['deplacerCoeur', 'soin', 'citerne', 'sphincter', 'bouche', 'troc', 'tribut', 'pacte', 'fusionner']);
/** Les notions des vocations, dans l'ordre de leurs codes (organes/sites-organe.js, VOCATIONS). */
export const VOCATIONS_NOTIONS = Object.freeze(['citerne', 'sphincter', 'relais', 'bouche', 'jardin', 'enclos']);

/** La notion `notion` est-elle ouverte dans ce monde ? (monde.notions null : toutes celles que les règles connaissent) */
export function notionOuverte(monde, notion) {
  // (vouer, lot E4 : ouvert dès qu'une vocation l'est ; un choix du cahier, partie 3 § 2.8, pour que l'ablation prive
  // d'une vocation sans fermer les autres)
  // (une boucle dans une fonction à part, sans fonction fléchée : une fermeture sur `monde` ferait allouer un contexte à
  // chaque appel de notionOuverte, y compris par les étapes d'une fois par pouls, interprétées)
  if (notion === 'vouer') return uneVocationOuverte(monde);
  // (deplacerCoeur, J3-83, et les notions du lot E4 : des notions de l'acte II, connues des règles à l'acte II seulement ;
  // fermées dans tout monde de l'acte I, même quand il ouvre tout ou les nomme, comme au J1)
  // (décision 158 e, tâche S1-2a2) Déplacer le cœur, à l'acte I : connue là où le lieu la nomme, jamais dans un monde qui ouvre tout
  const connue = NOTIONS_CONNUES.includes(notion) || (NOTIONS_ACTE_II.includes(notion) && (monde.etat.acte >= 2 || (notion === 'deplacerCoeur' && monde.notions !== null)));
  return connue && (monde.notions === null || monde.notions.includes(notion));
}

// une vocation au moins est-elle ouverte ?
function uneVocationOuverte(monde) {
  for (let k = 0; k < VOCATIONS_NOTIONS.length; k++) if (notionOuverte(monde, VOCATIONS_NOTIONS[k])) return true;
  return false;
}

/** Publie le refus de la commande `c` pour la raison `raison` ; `org` : l'organisme s'il est valide, sinon 0 ; `detail` : ce que la raison précise (RAISONS), s'il y en a. */
export function refuser(monde, c, org, raison, detail = 0) {
  const e = { commande: c.type, org, raison, code: RAISONS[raison], epingle: Number.isInteger(c.epingle) ? c.epingle : 0 };
  if (detail !== 0) e.detail = detail;
  publier(monde, 'refus', e);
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
 * `ordre` (sprint S1, § 2.6 ; facultatif) : absent ou 'defaut', la règle ci-dessus ; 'tenir', l'épingle Tenir (tenir.js), sur
 * une cellule du corps ou un gisement révélé et non vide où il en a une ; 'prendre', l'épingle Prendre, sur un gisement révélé ;
 * 'explorer', l'épingle Explorer, partout, un gisement compris ; 'route', la Route (appelerRoute) ; 'relier', Relier deux bras
 * (appelerRelier). Refus de plus : 'ordre invalide'
 * (tout autre ordre, un ordre que le lieu ferme, un typeAppel contraire à l'ordre, une cible qui ne convient pas), 'notion fermée'
 * (tenir), après l'organisme (décision 151 f).
 * 'déjà là' (décision 154 f du J3 ; dejaLa), avant 'aucun jeton' : le corps du joueur tient déjà la cible.
 */
function appeler(monde, c) {
  // (les Appels « soin » et « route » sont des notions fermées au J1 ; soin s'ouvre à l'acte II, lot E4. La Route du sprint S1 est un
  // ordre, non un typeAppel : typeAppel 'route' reste refusé, sa notion ouverte ou non)
  if (c.typeAppel === 'route') { refuser(monde, c, 0, 'notion fermée'); return; }
  if (fermee(monde, c, c.typeAppel === 'soin' ? 'soin' : 'appel')) return;
  const org = organismeDe(monde, c); if (!org) return;
  if (!ordreValide(monde, c, org)) return;
  if (c.ordre === 'route') { appelerRoute(monde, c, org); return; }
  if (c.ordre === 'relier') { appelerRelier(monde, c, org); return; }
  if (!cibleValide(monde, c, org)) return;
  if (!ordreConvient(monde, c, org)) { refuser(monde, c, org.id, 'ordre invalide'); return; }
  // Nourrir d'abord (lot E4, partie 3 § 2.8) : sur une cellule du corps (sinon 'invalide'), avec un jeton libre
  if (c.typeAppel === 'soin') {
    if (monde.proprio[c.y * monde.L + c.x] !== org.id) { refuser(monde, c, org.id, 'invalide'); return; }
    if (poserSoin(monde, org, c.x, c.y) < 0) { refuser(monde, c, org.id, 'aucun jeton'); return; }
    refaireOrganes(monde);
    return;
  }
  // (décision 212 a) sur le cœur vu d'une rivale, sauf un ordre qui nomme le flocon, l'Appel vise ce cœur et le suivra (viser-coeur.js)
  const i = c.y * monde.L + c.x, vise = c.typeAppel === 'gisement' || c.ordre === 'prendre' || c.ordre === 'tenir' ? -1 : coeurVise(monde, org, i);
  let type = vise >= 0 ? TYPE_ETENDUE : typeDeCible(monde, org, c.x, c.y);
  if (c.typeAppel === 'gisement') { if (type !== TYPE_GISEMENT) { refuser(monde, c, org.id, 'invalide'); return; } }
  else if (c.typeAppel === 'etendue' || (c.ordre === 'explorer' && c.typeAppel === undefined)) type = TYPE_ETENDUE;
  else if (c.typeAppel !== undefined) { refuser(monde, c, org.id, 'invalide'); return; }
  if (c.ordre === 'tenir') type = TYPE_TENIR;
  if (!aPortee(monde, org, c.x, c.y)) { refuser(monde, c, org.id, 'hors de portée'); return; }
  if (dejaLa(monde, org, c.x, c.y, type)) { refuser(monde, c, org.id, 'déjà là'); return; }
  if (jetonDans(org, LIBRE) < 0) { refuser(monde, c, org.id, 'aucun jeton'); return; }
  const n = appelerEpingle(monde, org, c.x, c.y, type);
  if (vise >= 0) noterVisee(org, n, -1, monde.proprio[i], vise);
}

/**
 * `{ type: 'appeler', org, ordre: 'route', jalons: [[x, y], …] }` : la Route (sprint S1, § 2.8 ; route.js, intention.js) par 2 à 4
 * jalons, x et y de la commande ignorés : une épingle de type 4, un jeton jusqu'à la fin. Refus, dans l'ordre : 'ordre invalide' (34)
 * pour une liste qui n'est pas 2 à 4 points, ou avec un typeAppel (rang 0) ; pour le premier jalon refusé, 'ordre invalide' (hors de
 * la maille, ou dans un mur) ou 'jalon hors de portée' (33 : le premier depuis le corps, les autres depuis le précédent), avec son
 * rang de 1 à 4 dans `rang` ; 'déjà là' (comme un Appel) ; 'aucun jeton'.
 */
function appelerRoute(monde, c, org) {
  const v = c.typeAppel === undefined && formeDeRoute(c.jalons) ? jugerJalons(monde, org, c.jalons) : { rang: 0, raison: 'ordre invalide', jalons: null };
  if (v.raison !== null) { publier(monde, 'refus', { commande: c.type, org: org.id, raison: v.raison, code: RAISONS[v.raison], epingle: 0, rang: v.rang }); return; }
  if (org.id === 1 && monde.etatJ2.lieu.pousseChoisie === 1 && routeDejaTenue(monde, org, v.jalons)) { refuser(monde, c, org.id, 'déjà là'); return; }
  if (poserRoute(monde, org, v.jalons) < 0) refuser(monde, c, org.id, 'aucun jeton');
}

/**
 * `{ type: 'appeler', org, ordre: 'relier', x, y, x2, y2 }` : Relier deux bras (décision 158 d du J3 ; relier.js, intention.js), deux
 * cellules du corps : une épingle de type 7, un jeton jusqu'à [Lever] (164 f : la jonction faite, il tient le passage). Refus, avec leur cause (CAUSES_RELIER) dans `cause` et les
 * cellules du passage dans `cellules` (0 sans passage) : 'ordre invalide' (34) avec un typeAppel (cause 0), pour deux cellules qui ne sont pas
 * deux bras du corps, deux parts détachées, aucun passage, ou deux bras déjà reliés de près ; 'passage trop long' (33) ; puis 'aucun jeton'
 * (249 b : sauf si une de ses épingles est posée sur la part que ce passage recoud, il en prend l'Appel ; intention.js, poserRelier).
 */
function appelerRelier(monde, c, org) {
  const v = c.typeAppel === undefined ? jugerRelier(monde, org, c.x, c.y, c.x2, c.y2) : { cause: 0, n: 0, chemin: null };
  if (v.cause !== 0 || v.chemin === null) {
    const raison = v.cause === CAUSES_RELIER.loin ? 'passage trop long' : 'ordre invalide';
    publier(monde, 'refus', { commande: c.type, org: org.id, raison, code: RAISONS[raison], epingle: 0, cause: v.cause, cellules: v.n });
    return;
  }
  if (poserRelier(monde, org, v.chemin) < 0) refuser(monde, c, org.id, 'aucun jeton');
}

/**
 * L'Appel du joueur vers (x, y) serait-il atteint aussitôt ? (intention.js, dejaTenue) Il est alors refusé (décision 154 f du J3 :
 * un Appel qui s'éteint au tic où il se pose ne dit rien au joueur). Dans un lieu qui donne `pousseChoisie` seulement, et pour
 * le joueur : les journaux gelés et les rivales gardent l'Appel atteint au même tic.
 */
export function dejaLa(monde, org, x, y, type) { return org.id === 1 && monde.etatJ2.lieu.pousseChoisie === 1 && dejaTenue(monde, org, x, y, type); }

/**
 * L'ordre d'un Appel ou d'un remplacement (sprint S1, § 2.6) : absent ou 'defaut', ou l'un d'ORDRES que le lieu ouvre (sa donnée
 * `ordres`, monde.ordres ; sans elle, 'prendre' et 'explorer', et 'tenir', 'route' et 'relier' selon leur notion). Sinon, le refus est publié :
 * 'notion fermée' pour tenir fermé (décision 151 f), 'ordre invalide' pour tout le reste. Une Route et un Relier se posent, ils ne remplacent pas.
 */
function ordreValide(monde, c, org) {
  const ordre = c.ordre;
  if (ordre === undefined || ordre === 'defaut') return true;
  let raison = null;
  const pose = ordre === 'route' || ordre === 'relier';
  if (!ORDRES.includes(ordre) || (pose && c.type !== 'appeler')) raison = 'ordre invalide';
  else if (ordre === 'tenir' && !notionOuverte(monde, 'tenir')) raison = 'notion fermée';
  else if ((monde.ordres !== null && !monde.ordres.includes(ordre)) || (pose && !notionOuverte(monde, ordre))) raison = 'ordre invalide';
  if (raison !== null) refuser(monde, c, org.id, raison);
  return raison === null;
}

/**
 * La cible (c.x, c.y), une cellule hors des murs, convient-elle à l'ordre de `c` (sprint S1, § 2.6) ? 'tenir' : cibleTenir, sans
 * l'Appel de soin ; 'prendre' : un gisement révélé, sans typeAppel ou avec 'gisement' ; 'explorer' : partout, sans typeAppel ou avec
 * 'etendue'. (remplacer ne lit pas typeAppel : il n'en a pas)
 */
function ordreConvient(monde, c, org) {
  const t = c.type === 'appeler' ? c.typeAppel : undefined;
  if (c.ordre === 'tenir') return t !== 'soin' && cibleTenir(monde, org, c.x, c.y);
  if (c.ordre === 'prendre') return (t === undefined || t === 'gisement') && typeDeCible(monde, org, c.x, c.y) === TYPE_GISEMENT;
  return c.ordre !== 'explorer' || t === undefined || t === 'etendue';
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
 * 'coordonnées invalides', 'mur', 'hors de portée'. L'ordre (sprint S1, § 2.6) : sans champ `ordre`, une épingle Tenir reste
 * Tenir ; 'defaut', 'tenir', 'prendre' ou 'explorer' le changent ; une Route ou un Relier sans champ `ordre` devient un Appel ; une
 * cible qui ne convient pas à l'ordre, ou les ordres 'route' et 'relier' : 'ordre invalide'. 'déjà là'
 * (décision 154 f du J3), comme appeler : l'épingle et son jeton restent.
 */
function remplacer(monde, c) {
  if (fermee(monde, c, 'appel')) return;
  const org = organismeDe(monde, c); if (!org) return;
  if (!(Number.isInteger(c.epingle) && rangEpingle(org, c.epingle) >= 0)) { refuser(monde, c, org.id, 'intention inconnue'); return; }
  if (!ordreValide(monde, c, org) || !cibleValide(monde, c, org)) return;
  const tenir = c.ordre === 'tenir' || (c.ordre === undefined && org.etat.intentions[rangEpingle(org, c.epingle)].type === TYPE_TENIR);
  if (tenir ? !cibleTenir(monde, org, c.x, c.y) : !ordreConvient(monde, c, org)) { refuser(monde, c, org.id, 'ordre invalide'); return; }
  if (!aPortee(monde, org, c.x, c.y)) { refuser(monde, c, org.id, 'hors de portée'); return; }
  const i = c.y * monde.L + c.x, vise = tenir || c.ordre === 'prendre' ? -1 : coeurVise(monde, org, i);   // (décision 212 a, comme un Appel)
  const type = tenir ? TYPE_TENIR : c.ordre === 'explorer' || vise >= 0 ? TYPE_ETENDUE : typeDeCible(monde, org, c.x, c.y);
  if (dejaLa(monde, org, c.x, c.y, type)) { refuser(monde, c, org.id, 'déjà là'); return; }
  const j = remplacerEpingle(monde, org, c.epingle, c.x, c.y, type);
  if (vise >= 0) noterVisee(org, 0, j, monde.proprio[i], vise);
  refaireOrganes(monde);   // (une épingle de soin remplacée : lot E4)
}

/**
 * `{ type: 'rappeler', org, epingle }` lève l'épingle de ce numéro (son jeton est verrouillé 60 tics) ;
 * `{ type: 'rappeler', org, tout: true }` les lève toutes et annule les cibles en attente. Refus : 'notion fermée',
 * 'organisme inconnu', 'organisme mort', 'intention inconnue'.
 */
function rappeler(monde, c) {
  if (fermee(monde, c, 'appel')) return;
  const org = organismeDe(monde, c); if (!org) return;
  if (c.tout === true) { leverTout(monde, org); refaireOrganes(monde); return; }
  if (!(Number.isInteger(c.epingle) && leverEpingle(monde, org, c.epingle))) refuser(monde, c, org.id, 'intention inconnue');
  // (une épingle de soin levée : le site n'est plus sous Nourrir d'abord ; lot E4)
  else refaireOrganes(monde);
}

/**
 * `{ type: 'couper', org, x0, y0, x1, y1 }` : détruit les cellules de l'organisme à moins de P.rayonCoupe du segment
 * (coupe.js) ; leur matière va au sol. Jamais un cœur : si une cellule de cœur est à portée du segment, seules les
 * cellules dont la projection sur le segment est avant t* (la plus petite projection d'une telle cellule : coupe.js,
 * projectionCoeur) sont coupées, et la coupe est partielle. Publie `coupe` { org, cellules, x0, y0, x1, y1, partiel }
 * (cellules : le nombre de cellules détruites, 0 compris ; partiel : 1 ou 0), puis, si un cœur l'a arrêtée avant toute
 * cellule, le refus 'cœur' (décision 260 a, 5 : une coupe qui a tranché n'est pas refusée). Refus : 'notion fermée' (coupe),
 * 'organisme inconnu', 'organisme mort', 'coordonnées invalides', 'cœur'.
 */
function couper(monde, c) {
  if (fermee(monde, c, 'coupe')) return;
  const org = organismeDe(monde, c); if (!org) return;
  // cible absente ou égale à org : ta coupe ; sinon la coupe étrangère sur l'organisme cible (cahier du jalon 2, § 3.4)
  if (c.cible !== undefined && c.cible !== org.id) { couperEtranger(monde, c); return; }
  const { x0, y0, x1, y1 } = c;
  if (!(pointValide(monde, x0, y0) && pointValide(monde, x1, y1))) { refuser(monde, c, org.id, 'coordonnées invalides'); return; }
  const tStar = projectionCoeur(monde, org, x0, y0, x1, y1), partiel = tStar <= 1 ? 1 : 0, arretant = COEUR_ARRETANT[0];
  causeMort(monde, CAUSES_RUPTURE.coupe);   // (sprint S1, § 2.16 : la cause d'une rupture ; rupture.js)
  const cellules = couperSegment(monde, org, x0, y0, x1, y1, org.P.rayonCoupe, 1, tStar);
  causeMort(monde, 0);
  publier(monde, 'coupe', { org: org.id, cellules, x0, y0, x1, y1, partiel });
  // la cicatrice de toute coupe (cahier du jalon 2, § 3.10.3 ; coupe.js)
  cicatriser(monde, cellules);
  // (lot E : les coupes de l'organisme dans un lieu qui offre des marques, pour le fait 11 « lieu gagné sans Trancher »)
  const mo = monde.etatJ2 !== undefined ? monde.etatJ2.lieu.marquesOffertes : undefined;
  if (Array.isArray(mo) && mo.length > 0) org.etatJ2.evolution.coupes++;
  if (partiel === 1 && cellules === 0) refuser(monde, c, org.id, 'cœur', arretant);   // (décision 260 a, 5 ; forme d'avant : même quand elle avait coupé en deçà de lui)
}

/**
 * `{ type: 'regler', org, parametre, valeur }` : un réglage de jeu de REGLAGES (parametres.js), cran ou curiosite, à une
 * valeur de sa table ; ses paramètres du corps sont posés (appliquerReglage), org.etat garde la valeur, et le réglage se
 * verrouille VERROU_REGLAGE tics (org.etat.verrous[parametre] : le premier tic où il se peut de nouveau). Dans l'ordre,
 * refus : 'paramètre non réglable' (pas un réglage de REGLAGES ; les anciens champs nom et k ne sont plus lus), 'notion
 * fermée' (sa notion, du même nom ; garde est une notion du J2, phaseRelais reste fermée), 'organisme inconnu', 'organisme mort', 'valeur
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

/**
 * `{ type: 'deplacerCoeur', org, coeur, x, y }` (J3-83 ; cahier du J3, partie 4, § 12 et § 18 du modèle) : le cœur de rang
 * `coeur` part vers la cellule (x, y) de son corps, un pas par seconde (coeur.js, avancerDeplacements), 2 S par pas pris à
 * son trésor ; tant qu'il a faim, gratuitement, au rythme de sa marche de faim (décision 164 g, pasGratuit), ou d'un par seconde si une rivale le presse (décision 165 e, rythmePas) ; donné affamé, l'ordre est gratuit jusqu'au bout (décision 197 a, ORDRE_GRATUIT), sauf sous `coeurCourt` (décision 230 c). Refus : « notion fermée » (acte I, ou lieu qui ne la nomme pas) ; « invalide » (rang hors de coeurs[]) ;
 * « coordonnées invalides » ; « cible invalide » (Choix du lot L1 : la raison 18 existante) pour une cible où son corps ne peut pas aller : un mur, une rivale qu'il a vue, un sol sans passage
 * (décision 230 a, lot T3-1 ; avant, toute cible hors de son corps, la règle d'une rivale encore). Une commande neuve remplace la cible en cours ; vers la cellule où il est, elle l'arrête.
 */
function deplacerCoeur(monde, c) {
  if (fermee(monde, c, 'deplacerCoeur')) return;
  const org = organismeDe(monde, c); if (org === null) return;
  const cs = org.etat.coeurs, h = c.coeur;
  if (!(Number.isInteger(h) && h >= 0 && h < cs.length)) { refuser(monde, c, org.id, 'invalide'); return; }
  if (!celluleValide(monde, c.x, c.y)) { refuser(monde, c, org.id, 'coordonnées invalides'); return; }
  const i = c.y * monde.L + c.x, D = cs[h].deplacement;
  if (i === cs[h].cellule) { D.actif = 0; return; }
  if (butDuCoeur(monde, org, cs[h].cellule, i) < 0) { refuser(monde, c, org.id, 'cible invalide'); return; }
  D.actif = !coeurCourt(monde, org) && coeurAffame(monde, org, cs[h]) ? ORDRE_GRATUIT : 1; D.x = c.x; D.y = c.y;
}

// ---------------------------------------------------------------- commandes du J2 (cahier du jalon 2, § 3.4)
// Chacune vérifie sa notion, puis l'organisme, puis ses arguments ; la règle est celle de son module (souche neutre à la
// tâche 1 du lot 0a).

// la cible d'une Morsure ou d'un Traiter : un autre organisme de la maille (une souche) ; sinon « cible invalide »
function cibleSouche(monde, c, org) {
  const r = c.cible;
  if (Number.isInteger(r) && r >= 1 && r < monde.organismes.length && r !== org.id) return true;
  refuser(monde, c, org.id, 'cible invalide');
  return false;
}

/** `{ type : 'rendre', org, structure }`, ou `{ type : 'rendre', org, x, y }` (T2b-1b) : notion rendre (rendre.js). */
function rendre(monde, c) {
  if (fermee(monde, c, 'rendre')) return;
  const org = organismeDe(monde, c); if (!org) return;
  rendreRegle(monde, c);
}

/** `{ type : 'pousser', org, epingle }` : notion poussee (poussee.js). */
function pousser(monde, c) {
  if (fermee(monde, c, 'poussee')) return;
  const org = organismeDe(monde, c); if (!org) return;
  pousserRegle(monde, c);
}

/**
 * `{ type : 'mordre', org, cible, x, y }` : notion morsure ; (x, y), une cellule vivante de l'organisme cible, révélée à
 * org (§ 3.4) ; un jeton libre est immobilisé tant que l'épingle vit (intention.js, poserMorsure). Refus : « cible
 * invalide » (soi-même ou hors des souches), « coordonnées invalides », « invalide » (pas une cellule vivante de la cible,
 * ou cachée à org), « aucun jeton ».
 */
function mordre(monde, c) {
  if (fermee(monde, c, 'morsure')) return;
  const org = organismeDe(monde, c); if (!org) return;
  if (!cibleSouche(monde, c, org)) return;
  if (!celluleValide(monde, c.x, c.y)) { refuser(monde, c, org.id, 'coordonnées invalides'); return; }
  const i = c.y * monde.L + c.x;
  if (monde.proprio[i] !== c.cible || !org.revele[i]) { refuser(monde, c, org.id, 'invalide'); return; }
  if (jetonDans(org, LIBRE) < 0) { refuser(monde, c, org.id, 'aucun jeton'); return; }
  const n = poserMorsure(monde, org, c.x, c.y, c.cible), vise = coeurVise(monde, org, i);
  if (vise >= 0) noterVisee(org, n, -1, c.cible, vise);   // (décision 212 a : la Morsure suit le cœur visé)
  // (lot R8, partie 2 § 3.6 : le tic d'une Morsure entre le joueur et une rivale, que la Fusion lit ; fusion.js)
  noterMorsure(monde, org.id, c.cible);
  // (lot R7, partie 2 § 3.5 : une Morsure du joueur sur une rivale sous Pacte n'est pas refusée ; elle rompt le Pacte)
  rompreSiPacte(monde, org.id, c.cible);
}

/** `{ type : 'traiter', org, cible, acte }` : notion traiter, acte 'devorer' ou 'epargner' (traiter.js) ; acte 'troc' :
 * le Troc (lot R6), notion troc (troquer), à l'acte II seulement ; actes 'tribut' et 'pacte' (lot R7), notions tribut et
 * pacte (tributer, pactiser), à l'acte II seulement ; acte 'fusionner' (lot R8), notion fusionner (fusionnerC), à l'acte II
 * seulement. À l'acte I, ces actes n'existent pas : ils y suivent le chemin du J2 (refus « invalide », code 5, comme les
 * relevés du J2 et de la tâche T5 le portent). */
function traiter(monde, c) {
  if (c.acte === 'troc' && monde.etat.acte >= 2) { troquer(monde, c); return; }
  if (c.acte === 'tribut' && monde.etat.acte >= 2) { tributer(monde, c); return; }
  if (c.acte === 'pacte' && monde.etat.acte >= 2) { pactiser(monde, c); return; }
  if (c.acte === 'fusionner' && monde.etat.acte >= 2) { fusionnerC(monde, c); return; }
  if (fermee(monde, c, 'traiter')) return;
  const org = organismeDe(monde, c); if (!org) return;
  if (!cibleSouche(monde, c, org)) return;
  if (c.acte !== 'devorer' && c.acte !== 'epargner') { refuser(monde, c, org.id, 'invalide'); return; }
  traiterRegle(monde, c);
}

// (lot R6) la rivale visée par un Troc ou une acceptation : une rivale vivante (troc.js) ; sinon « cible invalide »
function cibleRivale(monde, c, org, r) {
  if (Number.isInteger(r) && r !== org.id && r < monde.organismes.length && estRivaleTroc(monde, r)) return true;
  refuser(monde, c, org.id, 'cible invalide');
  return false;
}

/**
 * `{ type: 'traiter', org, cible, acte: 'troc', k1, x, k2, y }` (code 11 ; cahier du J3, partie 2 § 3.2 ; lot R6) : le
 * joueur donne x de k1 (x ∈ {20, 40, 80}) à la rivale `cible` et en reçoit y de k2 (le y du fantôme, trocRendu) ; les
 * trésors passent de cœur à cœur (troc.js, trocJoueur). Refus, dans l'ordre : 'notion fermée' (troc), 'organisme
 * inconnu', 'organisme mort', 'invalide' (pas le joueur : Choix du lot R6, le Troc est un geste du joueur ; ou des
 * arguments hors du domaine : k1, k2 dans [0, K) et différents, x de la table, y entier), 'cible invalide' (pas une
 * rivale vivante), puis ceux de trocJoueur : 'pas de contact', 'Humeur insuffisante', 'trésor insuffisant', 'y changé',
 * 'Troc refusé'.
 */
function troquer(monde, c) {
  if (fermee(monde, c, 'troc')) return;
  const org = organismeDe(monde, c); if (!org) return;
  const K = monde.K, k1 = c.k1, k2 = c.k2;
  if (!org.joueur || !(Number.isInteger(k1) && Number.isInteger(k2) && k1 >= 0 && k2 >= 0 && k1 < K && k2 < K && k1 !== k2)
    || !TAILLES_TROC.includes(c.x) || !Number.isInteger(c.y)) { refuser(monde, c, org.id, 'invalide'); return; }
  if (!cibleRivale(monde, c, org, c.cible)) return;
  const raison = trocJoueur(monde, c);
  if (raison !== null) refuser(monde, c, org.id, raison);
}

/**
 * `{ type: 'traiter', org, cible, acte: 'tribut', k1, x }` (code 11 ; partie 2 § 3.4 ; lot R7) : le joueur donne x de k1
 * (x ∈ {20, 40, 80}) à la rivale `cible` (troc.js, tribut). Refus, dans l'ordre : 'notion fermée' (tribut), 'organisme
 * inconnu', 'organisme mort', 'invalide' (pas le joueur, comme le Troc ; ou k1 hors de [0, K), x hors de la table),
 * 'cible invalide' (pas une rivale vivante), puis ceux de tribut : 'pas de contact', 'trésor insuffisant', 'Troc refusé'.
 */
function tributer(monde, c) {
  if (fermee(monde, c, 'tribut')) return;
  const org = organismeDe(monde, c); if (!org) return;
  const k1 = c.k1;
  if (!org.joueur || !(Number.isInteger(k1) && k1 >= 0 && k1 < monde.K) || !TAILLES_TROC.includes(c.x)) { refuser(monde, c, org.id, 'invalide'); return; }
  if (!cibleRivale(monde, c, org, c.cible)) return;
  const raison = tribut(monde, c);
  if (raison !== null) refuser(monde, c, org.id, raison);
}

/**
 * `{ type: 'traiter', org, cible, acte: 'pacte' }` (code 11 ; partie 2 § 3.5 ; lot R7) : le Pacte du joueur avec la
 * rivale `cible` (troc.js, pacte). Refus, dans l'ordre : 'notion fermée' (pacte), 'organisme inconnu', 'organisme mort',
 * 'invalide' (pas le joueur), 'cible invalide' (pas une rivale vivante), puis ceux de pacte : 'pas de contact', 'pacte en
 * cours', 'Humeur insuffisante'.
 */
function pactiser(monde, c) {
  if (fermee(monde, c, 'pacte')) return;
  const org = organismeDe(monde, c); if (!org) return;
  if (!org.joueur) { refuser(monde, c, org.id, 'invalide'); return; }
  if (!cibleRivale(monde, c, org, c.cible)) return;
  const raison = pacte(monde, c);
  if (raison !== null) refuser(monde, c, org.id, raison);
}

/**
 * `{ type: 'traiter', org, cible, acte: 'fusionner' }` (code 11 ; partie 2 § 3.6 ; lot R8) : la Fusion du joueur avec la
 * rivale `cible` (fusion.js, fusionner). Refus, dans l'ordre : 'notion fermée' (fusionner), 'organisme inconnu',
 * 'organisme mort', 'invalide' (pas le joueur), 'fusion déjà faite' (une fusion faite dans l'acte, quelle que soit la
 * cible : Choix du lot R8), 'cible invalide' (pas une rivale vivante), puis ceux de fusionner : 'pas de contact', 'fusion
 * impossible'.
 */
function fusionnerC(monde, c) {
  if (fermee(monde, c, 'fusionner')) return;
  const org = organismeDe(monde, c); if (!org) return;
  if (!org.joueur) { refuser(monde, c, org.id, 'invalide'); return; }
  if ((monde.etatJ2.fusionFaite | 0) !== 0) { refuser(monde, c, org.id, 'fusion déjà faite'); return; }
  if (!cibleRivale(monde, c, org, c.cible)) return;
  const raison = fusionner(monde, c);
  if (raison !== null) refuser(monde, c, org.id, raison);
}

/**
 * `{ type: 'accepter', org, rivale }` (code 15 ; partie 2 § 3.3 ; lot R6) : le joueur accepte le Troc proposé ouvert de
 * la rivale (troc.js, accepterTroc). Refus : 'notion fermée' (troc), 'organisme inconnu', 'organisme mort', 'invalide'
 * (pas le joueur), 'cible invalide' (pas une rivale vivante), puis 'pas de proposition', 'y changé', 'Troc refusé'
 * (pas de raison 32 : reprise M2 du § 3.3 ; contre-r6.md D3).
 */
function accepter(monde, c) {
  if (fermee(monde, c, 'troc')) return;
  const org = organismeDe(monde, c); if (!org) return;
  if (!org.joueur) { refuser(monde, c, org.id, 'invalide'); return; }
  if (!cibleRivale(monde, c, org, c.rivale)) return;
  const raison = accepterTroc(monde, c.rivale);
  if (raison !== null) refuser(monde, c, org.id, raison);
}

/** `{ type : 'exprimer', org, locus, allele }` ou `{ type : 'exprimer', org, greffe, case }` (acte II) : notion exprimer ;
 * refus « expression en attente » si une attend déjà. */
function exprimer(monde, c) {
  if (fermee(monde, c, 'exprimer')) return;
  const org = organismeDe(monde, c); if (!org) return;
  if (org.etatJ2.expressionEnAttente !== null) { refuser(monde, c, org.id, 'expression en attente'); return; }
  exprimerRegle(monde, c);   // (la règle : evolution/expression.js, lot E)
}

/** `{ type : 'pioche', org, carte }` ou `{ type : 'pioche', org, passer : true }` : acceptée seulement pioche ouverte
 *  (état 1, la première ; état 3, passable : J3-43, lot E3b). */
function pioche(monde, c) {
  const e = monde.etatJ2.pioche.etat;
  if (e !== 1 && e !== 3) { refuser(monde, c, 0, 'pas de pioche'); return; }
  if (!organismeDe(monde, c)) return;
  piocherRegle(monde, c);   // (la règle : evolution/pioche.js, lot E)
}

/**
 * `{ type: 'retenue', org, gisement, cran }` (code 14 ; cahier du jalon 3, partie 1 § 2.5 et § 5.2) : le cran de la
 * Retenue (0 Cueillir, 1 Récolter, 2 Piller) de l'organisme sur le gisement de numéro `gisement` dans le lieu (celui du
 * champ 7 de la trame, GI_NUMERO). Refus : 'notion fermée' (retenue), 'organisme inconnu', 'organisme mort', 'invalide'
 * (un gisement qui n'est pas une colonie, décision 13 : sans code neuf), 'valeur invalide' (un cran hors de 0, 1, 2).
 */
function retenue(monde, c) {
  if (fermee(monde, c, 'retenue')) return;
  const org = organismeDe(monde, c); if (!org) return;
  const raison = reglerRetenue(monde, org, c.gisement, c.cran);
  if (raison !== null) refuser(monde, c, org.id, raison);
}

/**
 * `{ type: 'vouer', org, site, carte }` (lot E4 ; partie 3 § 2.8) : la vocation `carte` (son nom : 'citerne',
 * 'sphincter'…) au site mûr `site` de l'organisme (organes/vouer.js). Refus : 'notion fermée' (aucune vocation ouverte),
 * 'organisme inconnu', 'organisme mort', 'invalide' (site inconnu, carte qui n'est pas au site), 'verrou' (site verrouillé
 * 5 pouls après un vœu), 'site pas mûr', 'notion fermée' (la notion de la carte, lot E3, décision 120 f).
 */
function vouer(monde, c) {
  if (fermee(monde, c, 'vouer')) return;
  const org = organismeDe(monde, c); if (!org) return;
  // (lot E3, décision 120 f : vouerSite refuse aussi « notion fermée » une carte présente au site dont la notion est
  // fermée, après « site pas mûr » et « invalide » ; Choix de l'ordre, au directeur)
  const raison = vouerSite(monde, org, c.site, c.carte, notionOuverte);
  if (raison !== null) refuser(monde, c, org.id, raison);
}

/**
 * `{ type: 'fermer', org, site }` et `{ type: 'ouvrir', org, site }` (lot E4) : le Sphincter actif `site`. Refus : 'notion
 * fermée' (sphincter), 'organisme inconnu', 'organisme mort', 'invalide' (pas un Sphincter actif), 'verrou' (moins de 60
 * tics depuis la dernière bascule).
 */
function fermer(monde, c) { basculer(monde, c, true); }
function ouvrir(monde, c) { basculer(monde, c, false); }
function basculer(monde, c, ferme) {
  if (fermee(monde, c, 'sphincter')) return;
  const org = organismeDe(monde, c); if (!org) return;
  const raison = basculerSphincter(monde, org, c.site, ferme);
  if (raison !== null) refuser(monde, c, org.id, raison);
}

/**
 * `{ type: 'prioriser', org, epingle }` (code 19 ; sprint S1, docs/v2/s1/SPEC.md § 2.2) : l'épingle passe « d'abord »
 * (intention.js, prioriserEpingle : 3 notes de plus au recalcul d'une seconde), ou ne l'est plus si elle l'était ; une
 * seule à la fois. Refus : 'notion fermée' (priorite, ou un lieu sous le service « max », où le drapeau ne ferait rien),
 * 'organisme inconnu', 'organisme mort', 'intention inconnue' (ou une épingle de soin ou de Morsure, qui n'attire pas).
 */
function prioriser(monde, c) {
  if (fermee(monde, c, 'priorite')) return;
  if (!serviceRelatif(monde)) { refuser(monde, c, 0, 'notion fermée'); return; }
  const org = organismeDe(monde, c); if (!org) return;
  if (!(Number.isInteger(c.epingle) && prioriserEpingle(monde, org, c.epingle))) refuser(monde, c, org.id, 'intention inconnue');
}

/** Installe les exécuteurs des commandes. */
export function installerCommandes(monde) {
  executeur(monde, 'appeler', appeler);
  executeur(monde, 'remplacer', remplacer);
  executeur(monde, 'rappeler', rappeler);
  executeur(monde, 'couper', couper);
  executeur(monde, 'regler', regler);
  executeur(monde, 'deplacerCoeur', deplacerCoeur);
  executeur(monde, 'rendre', rendre);
  executeur(monde, 'pousser', pousser);
  executeur(monde, 'mordre', mordre);
  executeur(monde, 'traiter', traiter);
  executeur(monde, 'exprimer', exprimer);
  executeur(monde, 'pioche', pioche);
  executeur(monde, 'retenue', retenue);
  executeur(monde, 'accepter', accepter);
  executeur(monde, 'vouer', vouer);
  executeur(monde, 'fermer', fermer);
  executeur(monde, 'ouvrir', ouvrir);
  executeur(monde, 'prioriser', prioriser);
  executeur(monde, 'hater', hater);
}
