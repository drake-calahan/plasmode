// PLASMODE v2 — les intentions. Chaque organisme a un champ `attrait` (champOrganisme) que ses pointes lisent :
// l'attrait d'une cellule est porteeIntention − (distance géodésique à la cible la plus proche), nul au-delà de la
// portée ; les murs se contournent (distances.js, métrique de chanfrein 5-7, chaque pas allongé par le facteur de
// longueur de son arête quand le monde a un bruitLongueur).
// Les cibles sont les épingles de l'organisme (`org.etat.intentions`, posées par les commandes appeler et remplacer,
// chacune { n, x, y, type, t0 } : son numéro, sa cible, son type 1 gisement ou 2 étendue, son tic de pose ; refusées si
// elles n'attireraient aucune cellule : aPortee), plus la cible de scène `org.etat.visee` (commande viser du joueur
// scripté des scènes de référence, -1 : aucune). L'attrait est recalculé quand elles changent, jamais à chaque tic.
// Une épingle est atteinte quand une cellule de l'organisme occupe sa cible : vérifié à l'appel et à la pose, puis une
// fois par seconde ; elle est alors retirée, l'événement `intentionAtteinte` est publié et son jeton redevient libre.
// Les jetons (cahier du jalon 1, § 7.4, tâche 4) : `org.etat.jetons`, deux à l'acte I (un de plus par relais dès le J3,
// six au plus ; un cœur provisoire n'en donne aucun), chacun { etat, fin, x, y, type } : libre, pris (une épingle le
// tient), immobilisé (réservé à la Poussée, J2 : jamais au J1) ou verrouillé jusqu'au tic `fin` ; x, y, type : la cible
// d'un remplacement en attente (-1, -1, 0 sans cible). Un Appel prend un jeton libre. Lever une épingle (rappeler) ou la
// remplacer verrouille son jeton 60 tics ; à la fin du verrou, la cible en attente devient une épingle (t0 = fin) et le
// jeton est pris, ou le jeton redevient libre. Les jetons sont interchangeables : une épingle retirée libère ou
// verrouille le premier jeton pris (le nombre de jetons pris est toujours celui des épingles).

import { publier, variables } from './monde.js';
import { gisementRevele } from './sol.js';
import { creerDistances, PAS, DIAGONALE, LOIN } from './distances.js';

/**
 * Déclare les tableaux de travail : le calculateur de distances, la liste des cibles et une case de travail (l'essai
 * d'attrait du tic, la plus petite distance de aPortee).
 */
export function installerIntention(monde) {
  monde.travail.distances = creerDistances(monde.L, monde.H);
  monde.travail.cibles = new Int32Array(64);
  monde.travail.essaiAttrait = new Float64Array(1);
  monde.travail.chemin = new Int32Array(monde.N);   // le chemin d'un couloir de Morsure (§ 3.10.3)
}

/**
 * Recalcule `org.attrait` pour les cellules cibles `cibles[0..n-1]` (sans cible : attrait nul partout, par le même
 * chemin : aucune distance n'est alors calculée, et un cas jamais vu ne désoptimise pas la fonction).
 * N'alloue rien ; à appeler quand les intentions changent, pas à chaque tic. Le calcul est rare et reste longtemps
 * interprété : la boucle sur les cellules est faite par blocs courts (attraitBloc), une fonction appelée des centaines
 * de fois par calcul, optimisée dès le premier ; sinon l'interpréteur mettrait en boîte chaque nombre à virgule.
 */
export function calculerAttrait(monde, org, cibles, n = cibles.length) {
  const att = org.attrait;
  const portee = org.P.porteeIntention, calc = monde.travail.distances;
  calc.calculer(monde.mur, cibles, n, Math.ceil(portee * PAS), monde.bruitLongueur > 0 ? monde.facteurLongueur : null);
  const dist = calc.dist, N = monde.N;
  for (let a = 0; a < N; a += BLOC_ATTRAIT) attraitBloc(att, dist, portee, a, a + BLOC_ATTRAIT < N ? a + BLOC_ATTRAIT : N);
}

const BLOC_ATTRAIT = 64;
/** L'attrait des cellules a à b − 1, d'après leur distance aux cibles (sans branche : voir essayerAttrait). */
function attraitBloc(att, dist, portee, a, b) {
  for (let i = a; i < b; i++) { const d = dist[i], v = portee - d / PAS; att[i] = (d < LOIN) & (v > 0) ? v : 0; }
}

/**
 * L'essai du tic (evaluerPointes l'appelle) : attraitBloc et plusProcheBloc sur une seule cellule, écrite dans une case
 * de travail. Les deux fonctions sont ainsi optimisées bien avant le premier calcul d'attrait d'une partie, souvent
 * tardif (la première commande appeler) : interprété, ce calcul mettrait en boîte chaque nombre à virgule (environ
 * 0,3 Mo sur une maille de 10 800 cellules ; aPortee, 16 octets par cellule du corps). La case vaut 0,5 avant
 * plusProcheBloc : sa comparaison voit un nombre à virgule dès l'essai, et sa version optimisée ne suppose pas des
 * distances entières (elles ne le sont plus avec un bruitLongueur).
 */
export function essayerAttrait(monde) {
  const T = monde.travail, dist = T.distances.dist, e = T.essaiAttrait;
  attraitBloc(e, dist, 1, 0, 1);
  e[0] = 0.5;
  plusProcheBloc(e, T.cibles, dist, 0, 1);
}

/**
 * La cible (x, y) attirerait-elle au moins une cellule de `org` ? Même calcul et même critère que l'attrait
 * (calculerAttrait, attraitBloc) pour cette seule cible : oui si une cellule de l'organisme est à moins de
 * P.porteeIntention de la cible, en contournant les murs. Comme l'attrait décroît avec la distance, il suffit de juger
 * la plus proche. Ne change que les tableaux de travail (ni l'attrait ni les intentions) ; n'alloue que les quelques
 * nombres qu'elle met en boîte tant qu'elle est interprétée (80 octets par appel sur la partie de référence).
 */
export function aPortee(monde, org, x, y) {
  const T = monde.travail, c = T.cibles, m = T.essaiAttrait, portee = org.P.porteeIntention, calc = T.distances;
  c[0] = y * monde.L + x;
  calc.calculer(monde.mur, c, 1, Math.ceil(portee * PAS), monde.bruitLongueur > 0 ? monde.facteurLongueur : null);
  const dist = calc.dist, liste = org.liste, n = org.n;
  m[0] = LOIN;
  for (let a = 0; a < n; a += BLOC_ATTRAIT) plusProcheBloc(m, liste, dist, a, a + BLOC_ATTRAIT < n ? a + BLOC_ATTRAIT : n);
  const d = m[0];
  return d < LOIN && portee - d / PAS > 0;
}

/**
 * m[0] ← la plus petite de m[0] et des distances dist[liste[a..b − 1]] (par blocs courts, comme attraitBloc, et le
 * résultat dans une case : rien n'est mis en boîte, même quand l'appelant est interprété).
 */
function plusProcheBloc(m, liste, dist, a, b) {
  let d = m[0];
  for (let i = a; i < b; i++) { const e = dist[liste[i]]; if (e < d) d = e; }
  m[0] = d;
}

/** Recalcule l'attrait de `org` pour toutes ses cibles : ses intentions et sa cible de scène. */
export function recalculerAttrait(monde, org) {
  const c = monde.travail.cibles, L = monde.L, E = org.etat, liste = E.intentions;
  let n = 0;
  // (une épingle de Morsure n'attire pas les pointes : le contact et son couloir font son effet ; une épingle de soin non
  // plus, posée sur le corps : lot E4 du J3, Nourrir d'abord)
  for (let a = 0; a < liste.length; a++) if ((liste[a].type !== TYPE_MORSURE) & (liste[a].type !== TYPE_SOIN)) c[n++] = liste[a].y * L + liste[a].x;
  if (E.visee >= 0) c[n++] = E.visee;
  calculerAttrait(monde, org, c, n);
}

// états d'un jeton
export const LIBRE = 0, PRIS = 1, IMMOBILISE = 2, VERROUILLE = 3;
// types d'une épingle (soin 3 et route 4 : notions fermées au J1)
export const TYPE_GISEMENT = 1, TYPE_ETENDUE = 2;
/** Type d'une épingle de Morsure (cahier du jalon 2, § 3.4) : elle porte aussi `cible`, la souche visée. */
export const TYPE_MORSURE = 5;
/**
 * Type d'une épingle de soin, Nourrir d'abord (cahier du jalon 3, partie 3 § 2.8 ; lot E4 ; TYPES_EPINGLE.soin de la
 * trame) : posée sur une cellule du corps, jamais atteinte, elle n'attire pas les pointes ; son jeton reste pris jusqu'à
 * rappeler. Les sites d'organe la lisent (organes/sites-organe.js).
 */
export const TYPE_SOIN = 3;
/** Causes d'une immobilisation (org.etatJ2.jetons[j].cause) : 1 Poussée, 2 coupe étrangère, 3 Morsure. */
export const CAUSE_POUSSEE = 1, CAUSE_COUPE = 2, CAUSE_MORSURE = 3;
/** Jetons d'un organisme à l'acte I (le seul du J1 ; les relais en ajoutent dès le J3). */
export const JETONS_ACTE_I = 2;
/** Les jetons de départ dès l'acte II (§ 19 du modèle : « jetons 2 en acte I, 3 dès Carmin » ; cahier du J3, partie 4 § 2.1). */
export const JETONS_ACTE_II = 3;
/** Durée du verrou d'un jeton levé ou remplacé, en tics. */
export const VERROU_JETON = 60;

/** Un jeton neuf : libre, sans verrou ni cible (champs rendus variables : monde.js). */
export function nouveauJeton() { return variables({ etat: LIBRE, fin: -1, x: -1, y: -1, type: 0 }); }

/** Le type d'une cible pour `org` : 1 (gisement) si la cellule (x, y) est dans un gisement qui lui est révélé, 2 (étendue) sinon. */
export function typeDeCible(monde, org, x, y) {
  const g = monde.gisement[y * monde.L + x];
  return g !== 0 && gisementRevele(monde, g, org) ? TYPE_GISEMENT : TYPE_ETENDUE;
}

/** Le premier jeton de `org` dans l'état `etat`, -1 si aucun. */
export function jetonDans(org, etat) {
  const J = org.etat.jetons;
  for (let a = 0; a < J.length; a++) if (J[a].etat === etat) return a;
  return -1;
}

/** Le rang de l'épingle de numéro `n` dans les épingles de `org`, -1 si aucune. */
export function rangEpingle(org, n) {
  const liste = org.etat.intentions;
  for (let a = 0; a < liste.length; a++) if (liste[a].n === n) return a;
  return -1;
}

/** Retire l'épingle de rang a (sur place : splice rendrait un tableau). */
function retirerEpingle(org, a) {
  const liste = org.etat.intentions;
  for (let b = a + 1; b < liste.length; b++) liste[b - 1] = liste[b];
  liste.length--;
}

/** Verrouille le jeton j jusqu'à tic + VERROU_JETON, avec la cible en attente (x, y, type) ou sans (-1, -1, 0). */
// (x | 0, y | 0 : les cibles sont des entiers validés, mais une commande peut les porter en nombre à virgule, 10.0 ; rangés
// tels quels, ils changeraient la forme des jetons et des épingles et désoptimiseraient le tic au premier remplacement)
function verrouiller(monde, jeton, x, y, type) {
  jeton.etat = VERROUILLE; jeton.fin = monde.tic + VERROU_JETON; jeton.x = x | 0; jeton.y = y | 0; jeton.type = type;
}

/**
 * Pose une épingle de `org` à la cellule (x, y), de type `type`, avec le jeton j (libre ou en fin de verrou), au tic t0.
 * Elle prend le numéro suivant. Si une cellule de l'organisme occupe déjà la cible, elle est atteinte aussitôt
 * (intentionAtteinte) et le jeton reste ou redevient libre au même tic ; sinon le jeton est pris.
 * @returns le numéro de l'épingle.
 */
function poserEpingle(monde, org, j, x, y, type, t0) {
  const E = org.etat, n = ++E.numeroIntention, jeton = E.jetons[j];
  jeton.fin = -1; jeton.x = -1; jeton.y = -1; jeton.type = 0;
  if (monde.proprio[y * monde.L + x] === org.id) {
    jeton.etat = LIBRE;
    publier(monde, 'intentionAtteinte', { org: org.id, epingle: n, x, y });
    return n;
  }
  jeton.etat = PRIS;
  E.intentions.push({ n, x: x | 0, y: y | 0, type, t0 });
  recalculerAttrait(monde, org);
  return n;
}

/**
 * Appel de `org` vers la cellule (x, y), déjà validée (dans la maille, pas un mur, à portée), de type `type`, avec son
 * premier jeton libre. @returns le numéro de l'épingle, ou -1 sans jeton libre (rien ne change).
 */
export function appelerEpingle(monde, org, x, y, type) {
  const j = jetonDans(org, LIBRE);
  if (j < 0) return -1;
  return poserEpingle(monde, org, j, x, y, type, monde.tic);
}

/**
 * Appel de soin de `org` sur sa cellule (x, y), déjà validée, avec son premier jeton libre : l'épingle prend le numéro
 * suivant et le jeton est pris (jamais atteinte : verifierIntentions l'ignore ; l'attrait ne change pas). @returns le
 * numéro de l'épingle, ou -1 sans jeton libre (rien ne change).
 */
export function poserSoin(monde, org, x, y) {
  const j = jetonDans(org, LIBRE);
  if (j < 0) return -1;
  const E = org.etat, n = ++E.numeroIntention, jeton = E.jetons[j];
  jeton.etat = PRIS; jeton.fin = -1; jeton.x = -1; jeton.y = -1; jeton.type = 0;
  E.intentions.push({ n, x: x | 0, y: y | 0, type: TYPE_SOIN, t0: monde.tic });
  return n;
}

/** Lève l'épingle de numéro `n` : elle part, son jeton est verrouillé 60 tics. @returns false si elle n'existe pas. */
export function leverEpingle(monde, org, n) {
  const a = rangEpingle(org, n);
  if (a < 0) return false;
  const morsure = org.etat.intentions[a].type === TYPE_MORSURE;
  retirerEpingle(org, a);
  // (le jeton d'une Morsure est immobilisé, cause Morsure : il est verrouillé 60 tics comme celui d'un Appel)
  const j = morsure ? jetonMorsure(org) : jetonDans(org, PRIS);
  if (morsure) { const c = org.etatJ2.jetons[j]; c.cause = 0; c.fin = -1; }
  verrouiller(monde, org.etat.jetons[j], -1, -1, 0);
  recalculerAttrait(monde, org);
  return true;
}
/** Le premier jeton de `org` immobilisé par une Morsure (cause 3), -1 si aucun. */
function jetonMorsure(org) {
  const J = org.etat.jetons, J2 = org.etatJ2.jetons;
  for (let a = 0; a < J.length; a++) if (J[a].etat === IMMOBILISE && J2[a].cause === CAUSE_MORSURE) return a;
  return -1;
}

/**
 * Morsure de `org` sur la cellule (x, y) de la souche `cible`, déjà validée (cellule vivante de la cible, révélée), avec
 * son premier jeton libre : le jeton est immobilisé sans fin (cause Morsure), l'épingle { n, x, y, type 5, t0, cible } est
 * posée ; elle n'attire pas les pointes (le contact et le couloir font son effet). @returns son numéro, ou -1 sans jeton.
 */
export function poserMorsure(monde, org, x, y, cible) {
  const j = jetonDans(org, LIBRE);
  if (j < 0) return -1;
  const E = org.etat, n = ++E.numeroIntention, jeton = E.jetons[j], c = org.etatJ2.jetons[j];
  jeton.etat = IMMOBILISE; jeton.fin = -1; jeton.x = -1; jeton.y = -1; jeton.type = 0;
  c.cause = CAUSE_MORSURE; c.fin = -1;
  E.intentions.push({ n, x: x | 0, y: y | 0, type: TYPE_MORSURE, t0: monde.tic, cible: cible | 0 });
  return n;
}

/**
 * Fin de pouls (acte ≥ 1) : les épingles de Morsure dont la cible n'est plus une cellule vivante de l'organisme visé (son
 * numéro, décision 56)
 * tombent (jeton libre, sans verrou, cause 0) ; puis les couloirs de chaque organisme sont recalculés (§ 3.10.3) :
 * pour une Morsure de cible T, c_o est la cellule vivante de o la plus proche de T (cellules étrangères franchissables,
 * murs bloquants ; départage par indice), P le plus court chemin de c_o à T (au prédécesseur d'indice le plus petit),
 * et le couloir les cellules à ≤ 3 cellules de P (murs bloquants) : bit `cible` de org.couloir.
 */
export function entretenirMorsures(monde) {
  if ((monde.etat.acte | 0) < 1) return;
  const O = monde.organismes, proprio = monde.proprio, L = monde.L;
  for (let id = 1; id < O.length; id++) {
    const org = O[id], liste = org.etat.intentions;
    for (let a = 0; a < liste.length;) {
      const t = liste[a];
      if (t.type !== TYPE_MORSURE || proprio[t.y * L + t.x] === t.cible) { a++; continue; }
      retirerEpingle(org, a);
      const j = jetonMorsure(org), jeton = org.etat.jetons[j], c = org.etatJ2.jetons[j];
      jeton.etat = LIBRE; jeton.fin = -1; c.cause = 0; c.fin = -1;
    }
    org.couloir.fill(0);
    for (let a = 0; a < liste.length; a++) if (liste[a].type === TYPE_MORSURE) tracerCouloir(monde, org, liste[a]);
  }
}

function tracerCouloir(monde, org, t) {
  const T = monde.travail, calc = T.distances, c = T.cibles, L = monde.L, voisin = monde.voisin, mur = monde.mur;
  c[0] = t.y * L + t.x;
  calc.calculer(mur, c, 1);
  let dist = calc.dist, best = LOIN, co = -1;
  const liste = org.liste;
  for (let a = 0; a < org.n; a++) { const i = liste[a], d = dist[i]; if (d < best || (d === best && i < co)) { best = d; co = i; } }
  if (co < 0 || best >= LOIN) return;
  // le chemin, de c_o vers T : à chaque pas, la voisine d'indice le plus petit qui est sur un plus court chemin
  const chemin = T.chemin;
  let n = 0, i = co;
  chemin[n++] = i;
  while (dist[i] > 0) {
    let suivant = -1;
    for (let d = 0; d < 8; d++) {
      const j = i + voisin[d];
      if (mur[j] || dist[j] >= LOIN) continue;
      if (dist[j] + (d < 4 ? PAS : DIAGONALE) === dist[i] && (suivant < 0 || j < suivant)) suivant = j;
    }
    if (suivant < 0) break;
    i = suivant; chemin[n++] = i;
  }
  calc.calculer(mur, chemin, n, 3 * PAS);
  dist = calc.dist;
  const bit = 1 << t.cible, cou = org.couloir, N = monde.N;
  for (let k = 0; k < N; k++) if (dist[k] <= 3 * PAS) cou[k] |= bit;
}


/**
 * Lève toutes les épingles de `org` : chaque jeton pris est verrouillé 60 tics ; les cibles en attente sont annulées (leurs
 * jetons restent verrouillés jusqu'à leur fin).
 */
export function leverTout(monde, org) {
  const J = org.etat.jetons;
  for (let a = 0; a < J.length; a++) {
    const jeton = J[a];
    if (jeton.etat === PRIS) verrouiller(monde, jeton, -1, -1, 0);
    else if (jeton.etat === VERROUILLE) { jeton.x = -1; jeton.y = -1; jeton.type = 0; }
    else if (jeton.etat === IMMOBILISE && org.etatJ2.jetons[a].cause === CAUSE_MORSURE) {
      // (une Morsure levée : son jeton est verrouillé 60 tics, comme celui d'un Appel)
      org.etatJ2.jetons[a].cause = 0; org.etatJ2.jetons[a].fin = -1; verrouiller(monde, jeton, -1, -1, 0);
    }
  }
  org.etat.intentions.length = 0;
  recalculerAttrait(monde, org);
}

/**
 * Remplace l'épingle de numéro `n` par la cible (x, y), déjà validée : l'épingle part, son jeton est verrouillé 60 tics
 * en gardant la cible, de type tiré de la cible (typeDeCible) ; elle sera posée à la fin du verrou. Le jeton d'une
 * Morsure est son jeton immobilisé, cause remise à 0 (décision 145 a du J3, comme leverEpingle). @returns false si
 * l'épingle n'existe pas (rien ne change).
 */
export function remplacerEpingle(monde, org, n, x, y) {
  const a = rangEpingle(org, n);
  if (a < 0) return false;
  const morsure = org.etat.intentions[a].type === TYPE_MORSURE;
  retirerEpingle(org, a);
  // (décision 145 a du J3 : l'épingle d'une Morsure se traite comme leverEpingle — son jeton est le jeton immobilisé,
  // cause Morsure : cause remise à 0, verrouillé 60 tics, ici en gardant la cible. Forme d'avant : le premier jeton pris,
  // jetons[jetonDans(org, PRIS)], qui plantait sans jeton pris et verrouillait un autre jeton sinon)
  const j = morsure ? jetonMorsure(org) : jetonDans(org, PRIS);
  if (morsure) { const c = org.etatJ2.jetons[j]; c.cause = 0; c.fin = -1; }
  verrouiller(monde, org.etat.jetons[j], x, y, typeDeCible(monde, org, x, y));
  recalculerAttrait(monde, org);
  return true;
}

/**
 * Étape de chaque tic, avant les commandes : les verrous qui finissent à ce tic (fin ≤ tic). Avec une cible en attente,
 * l'épingle se pose (t0 = fin ; atteinte vérifiée à la pose) et le jeton est pris ; sans cible, le jeton redevient libre.
 * Organismes par numéro croissant, jetons dans leur ordre.
 */
export function finirVerrous(monde) {
  const tic = monde.tic, O = monde.organismes;
  for (let id = 1; id < O.length; id++) {
    const J = O[id].etat.jetons, J2 = O[id].etatJ2.jetons;
    for (let a = 0; a < J.length; a++) {
      // (chaque champ est lu et le jeton récrit à chaque tour, sans branche : une lecture ou une écriture faite seulement
      // quand un verrou finit, rare, désoptimiserait la fonction ce jour-là)
      const jeton = J[a], etat = jeton.etat, fin = jeton.fin, x = jeton.x, y = jeton.y, type = jeton.type;
      // J2 : une immobilisation datée (coupe étrangère 180 tics, Poussée 60 tics ; fin ≥ 0) finit aussi ; celle d'une
      // Morsure (fin −1) dure tant que son épingle tient. Sa cause (org.etatJ2.jetons) revient à 0.
      const finitI = (etat === IMMOBILISE) & (fin >= 0) & (fin <= tic);
      const finit = (etat === VERROUILLE) & (fin <= tic), libere = (finit & (x < 0)) | finitI;
      jeton.etat = libere === 1 ? LIBRE : etat; jeton.fin = libere === 1 ? -1 : fin;
      const c = J2[a], cause = c.cause, finC = c.fin;
      c.cause = finitI === 1 ? 0 : cause; c.fin = finitI === 1 ? -1 : finC;
      if ((finit & (x >= 0)) === 1) poserEpingle(monde, O[id], a, x, y, type, fin);
    }
  }
}

/**
 * Étape d'une fois par seconde : les épingles dont une cellule de l'organisme occupe la cible sont retirées (événement
 * intentionAtteinte, dans l'ordre des organismes puis des épingles), leur jeton redevient libre, et l'attrait est recalculé.
 */
export function verifierIntentions(monde) {
  const { proprio, L } = monde;
  for (let id = 1; id < monde.organismes.length; id++) {
    const org = monde.organismes[id], liste = org.etat.intentions;
    let retirees = 0;
    for (let a = 0; a < liste.length;) {
      const t = liste[a];
      // (une Morsure n'est jamais atteinte, un soin non plus : lot E4 du J3)
      if (t.type === TYPE_MORSURE || t.type === TYPE_SOIN || proprio[t.y * L + t.x] !== id) { a++; continue; }
      retirerEpingle(org, a); retirees++;
      org.etat.jetons[jetonDans(org, PRIS)].etat = LIBRE;
      publier(monde, 'intentionAtteinte', { org: id, epingle: t.n, x: t.x, y: t.y });
    }
    if (retirees > 0) recalculerAttrait(monde, org);
  }
}
