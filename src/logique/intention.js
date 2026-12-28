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
//
// Le service relatif (sprint S1, docs/v2/s1/SPEC.md § 2.1 à § 2.4 ; lot S1-1a), dans un lieu qui donne `service`
// « relatif » (monde.etatJ2.lieu.service ; absent ou « max », tout ce qui précède vaut tel quel) :
// - l'attrait de la cellule i est max_p [portée − (d_p(i) − dmin_p)/PAS + B·[p d'abord]]⁺ sur les épingles qui attirent
//   (types 1 et 2) ; d_p, le champ de distance de p, borné à 2 × portée et calculé une fois à sa pose (murs fixes) ;
//   dmin_p, sa plus petite valeur sur le corps ; B, la fenêtre de service du tic plus une note (noterBonus). dmin_p, B et
//   le maximum sont refaits quand les épingles changent et une fois par seconde, à l'étape « intentions » : sans cela, le
//   bord qui avance vers une épingle garde des notes de plus en plus hautes et l'autre n'est plus servie. Chaque épingle a
//   ainsi un bord à la même note ;
// - une épingle Prendre (type 1 sur un gisement) est atteinte quand l'organisme y tient min(8 ; cellules du gisement)
//   cellules (tenue.js), à la pose ou à l'étape « intentions » ; une épingle Explorer, à la première cellule ;
// - avec la donnée `usure` (tics), une épingle qui n'a battu ni sa plus petite distance ni son plus grand nombre de
//   cellules tenues depuis `usure` tics est retirée : jeton LIBRE, sans verrou, événement epingleUsee. Le compteur attend
//   pendant une Poussée vers elle, et pendant qu'une autre épingle porte « d'abord » (décision 154 g du J3 : le joueur a
//   choisi l'ordre). Ni le soin ni la Morsure ne s'usent ainsi.
// La Morsure du joueur s'use à sa façon, dans un lieu qui donne `usureMorsure` (tics ; décision 154 e du J3) : sans cellule
// visée morte ni pas du bras vers sa cible depuis ce temps, elle tombe à la fin d'un pouls, son jeton LIBRE, et `morsureUsee`
// est publié. Son compteur attend, lui aussi, tant qu'une autre épingle porte « d'abord » (décision 154 g). Son épingle porte
// alors trois champs de plus : `proche`, la plus petite distance du corps à sa cible (−1 : pas encore relevée), `vu`, le tic
// de son dernier progrès, reculé d'autant de tics que le compteur a attendu (compteur = tic − vu ; etapeJetons), et `morte`,
// 1 si une cellule visée est morte depuis le dernier relevé.
// Tenir (type 6, S1 § 2.7, lot S1-1b ; tenir.js) : posée par l'ordre « tenir », jamais atteinte ni usée ; elle n'attire que
// sur un gisement non vide, avant comme après la tenue (décision 151 c), sous « relatif » comme sous « max ».
// La Route (type 4, S1 § 2.8, lot S1-2a1 ; route.js) : 2 à 4 jalons d'un geste, un seul jeton. Seul son jalon courant attire, et
// dans le couloir de son chemin seulement (décision 158 c du J3). Occupé, il passe au suivant à l'étape « intentions », au même tic,
// et les compteurs de l'usure repartent ; le dernier est atteint comme une épingle Prendre s'il est sur un gisement révélé, comme une
// Explorer sinon. Sous « max » comme sous « relatif ».
// Relier (type 7, décision 158 d du J3, lot S1-2a2 ; relier.js) : deux cellules du corps, un seul jeton, un passage libre gardé dans
// l'épingle. Elle n'a pas de champ de distance : la première cellule libre du passage depuis chaque bout, ses deux têtes, vaut la portée (plus
// les notes de « d'abord »), et rien d'autre n'attire. Les têtes se posent à chaque tic (étape « jetons ») et à chaque recalcul : une
// cellule née déplace la tête au tic suivant. Une fois par seconde, le passage plein est ouvert (événement relie), un passage coupé se refait, et
// sans passage l'ordre tombe (relierTombe) ; son usure compte les cellules poussées. Sous « max » comme sous « relatif ». Le passage ouvert,
// l'épingle et son jeton restent (décision 164 f du J3 ; `tenu` 1) : il ne s'use plus, ses cellules descendent moins vite (tenir.js), et celles qui
// meurent attirent de nouveau, jusqu'à [Lever].
// Un Appel va droit (décision 199 b du J3, lot T2b-1c ; passage.js), dans un lieu qui donne `appelDroit` : son épingle porte `passage`, la ligne brisée du plus court passage ouvert que
// l'organisme a vu, de son corps à elle, tracée à la pose, et `tete`, la cellule du corps qui le sert. d_p s'y mesure : hors du passage, une case coûte deux fois plus. Il se refait quand
// l'épingle bouge, quand une autre s'y montre, quand le corps l'a quitté ; sinon il reste, et son bras avec lui. Une Route de même, le long du chemin que l'écran montre.
// Un morceau délié (sans cœur : ses pointes sont gelées, rien n'y pousse) ne vaut pas le corps du joueur, dans un lieu où il ne
// pousse que sur ordre (`pousseChoisie` ; décision 155 f du J3) : une épingle dont la cible est sur lui part, attire le bord du
// corps relié (dmin_p et la portée se relèvent sur lui seul) et tient jusqu'à ce que ce corps occupe la cible. Ailleurs, et pour
// une rivale, une cellule déliée vaut le corps, comme avant.
// Les champs d_p et dmin_p sont du travail (monde.travail.epingles[id], une case par cible, vidé à la restauration) : ils
// se refont de l'état. Les compteurs sont des champs d'organisme (corps.js), par rang d'épingle.

import { publier, variables, apresRestauration, apresCopie } from './monde.js';
import { gisementRevele } from './sol.js';
import { seuilTenue, tenuesDe } from './tenue.js';
import { creerDistances, PAS, DIAGONALE, LOIN } from './distances.js';
import { installerRoute, champDeRoute, jugerRoute, nbJalons, JALONS_MAX } from './route.js';
import { installerCheminPoussee } from './chemin-poussee.js';
import { installerRelier, jugerRelier, partRecousue, noterTetes, plaieDevant, pousseesDe, etatDuChemin, refaireChemin, OUVERT, JOINT, COUPE } from './relier.js';
import { PORTEE_MORSURE, PL_SANS_APPEL } from './trame-format.js';
import { viseeDuJeton } from './viser-coeur.js';
import { installerPassage, appelDroit, tracerPassage, cellulesDuPassage, etatDuPassage, facteursHorsPassage, quiSeRetracte, DU_CORPS, COORDONNEES, CELLULES_MAX } from './passage.js';

// (les écrans de contrôle et les outils jugent un Relier par la même fonction que la commande)
export { jugerRelier };

/**
 * Déclare les tableaux de travail : le calculateur de distances, la liste des cibles et une case de travail (l'essai
 * d'attrait du tic, la plus petite distance de aPortee).
 */
export function installerIntention(monde) {
  monde.travail.distances = creerDistances(monde.L, monde.H);
  monde.travail.cibles = new Int32Array(64);
  monde.travail.essaiAttrait = new Float64Array(1);
  monde.travail.chemin = new Int32Array(monde.N);   // le chemin d'un couloir de Morsure (§ 3.10.3)
  installerPassage(monde); installerRoute(monde); installerRelier(monde); installerCheminPoussee(monde);
  // le service relatif (S1) : le travail de chaque organisme (travailEpingles) et les cases de l'essai du tic
  monde.travail.epingles = [];
  monde.travail.essaiService = { d: Float64Array.of(0.5, 0.5), e: new Uint8Array(1), t: new Int32Array(3), c: new Int32Array(1), b: Float64Array.of(0.5) };
  apresRestauration(monde, m => { for (const E of m.travail.epingles) if (E) E.cible.fill(-1); });
  // (le compte des Relier posés n'est pas de l'état : une partie reprise et une jumelle le refont, sinon leurs têtes attendraient le relevé
  // de la seconde ; docs/v2/s1/contre-s1-2a2.md, D1)
  apresRestauration(monde, compterRelier); apresCopie(monde, compterRelier);
}

// ------------------------------------------------------------------------------- le service relatif (S1, § 2.1 à § 2.4)

/**
 * « D'abord » vaut la fenêtre de service du tic (largeur0 + largeur1·φ̄, le seuil du front dans transport.js) plus cette marge, en
 * notes (docs/v2/s1/SPEC.md § 2.2 et Choix A3). Forme d'avant : 3 notes fixes, que la fenêtre dépasse à Premier contact (4,98 chez
 * Azur, 3,50 chez le joueur : docs/v2/s1/contre-s1-1a.md, M1).
 */
export const MARGE_DABORD = 1;
/** Épingles d'un organisme au plus (autant que de jetons : corps.js, JETONS_MAX). */
export const EPINGLES_MAX = 6;
/** Les pointes servies par épingle (champ 50) : 6 cases de 10 tics, 7 valeurs par case (rang + 1 ; 0, sans épingle). */
export const SERVIES_CASES = 6, SERVIES_TICS = 10, SERVIES_LARGEUR = 7;
/** (Décisions 208 et 278 a) Une épingle attend son tour derrière celle qui reçoit plus de tant de fois ses pointes : à dix fois, 9 fois sur 10, aucune des siennes n'est à portée de la meilleure. */
export const ATTENTE_FOIS = 10;

/** Pose la règle de service du monde (charger.js) : `service` « max » ou « relatif », `usure` en tics (absente : aucune). */
export function installerService(monde, { service, usure }) {
  const L = monde.etatJ2.lieu;
  L.service = service;
  if (usure !== undefined) L.usure = usure;
}
/** Le service des épingles est-il relatif dans ce monde ? */
export function serviceRelatif(monde) { return monde.etatJ2.lieu.service === 'relatif'; }
/**
 * Une épingle Tenir attire-t-elle ? Oui si sa cible est sur un gisement qui n'est pas épuisé (S1, § 2.7). Le drapeau `epuise`
 * (sol.js, étape « gisements », tous les 10 tics), non `reste` : lire un nombre à virgule dans une fonction encore interprétée
 * le met en boîte (16 octets par épingle et par seconde, vus par tests/alloc-s1.test.mjs).
 */
export function attireTenir(monde, t) { const g = monde.gisement[t.y * monde.L + t.x]; return g !== 0 && !monde.etat.gisements[g].epuise; }
// 1 : une cellule déliée de `org` vaut son corps ; 0 : non (le joueur d'un lieu où il ne pousse que sur ordre ; décision 155 f)
function compteDelies(monde, org) { return org.id === 1 && monde.etatJ2.lieu.pousseChoisie === 1 ? 0 : 1; }
/** Le corps de `org` occupe-t-il la cellule i ? (décision 155 f du J3 : un morceau délié du joueur ne compte pas, compteDelies) */
export function occupe(monde, org, i) { return monde.proprio[i] === org.id && (compteDelies(monde, org) === 1 || monde.tDelie[i] < 0); }
/** L'épingle `t` attire-t-elle les pointes ? (ni la Morsure ni le soin ; Tenir, sur un gisement non vide seulement) */
function attire(monde, t) { const type = t.type; return type === TYPE_TENIR ? attireTenir(monde, t) : type !== TYPE_MORSURE && type !== TYPE_SOIN; }
/** L'épingle `t` attire-t-elle par un champ de distance à sa cible ? (toutes celles qui attirent, sauf Relier : ses têtes seules) */
function aUnChamp(monde, t) { return t.type !== TYPE_RELIER && attire(monde, t); }

// le travail d'un organisme : le champ de distance de six cibles, la cellule de chacune (−1 : case vide), dmin de chacune, et les
// notes de plus de « d'abord » au dernier recalcul (dans une case : un nombre à virgule passé en argument serait mis en boîte) ; note :
// la portée, en unités de chanfrein (poserTetes)
function travailEpingles(monde, id) {
  const T = monde.travail.epingles;
  if (T[id] === undefined) T[id] = { dist: new Float64Array(EPINGLES_MAX * monde.N), cible: new Int32Array(EPINGLES_MAX).fill(-1), dmin: new Float64Array(EPINGLES_MAX), bonus: new Float64Array(1), note: new Float64Array(1), jalons: new Int32Array(EPINGLES_MAX * CASE_ROUTE), bornes: new Int32Array(2), tete: new Int32Array(EPINGLES_MAX), cellules: new Int32Array(EPINGLES_MAX * CELLULES_MAX), nCellules: new Int32Array(EPINGLES_MAX) };
  return T[id];
}
/**
 * Note la portée de `org` et son double, en unités de chanfrein : les bornes des calculs d'une Route (route.js). Faite aux commandes et à
 * la création du travail ; lire P.porteeIntention, un champ à virgule, au passage d'un jalon, dans du code peu chaud, le mettrait en boîte.
 */
function noterBornes(E, P) { E.bornes[0] = Math.ceil(P.porteeIntention * PAS); E.bornes[1] = Math.ceil(2 * P.porteeIntention * PAS); }
// (S1, § 2.8) le champ d'une Route dépend de son chemin : sa case porte −2 − sa cellule cible, et ses jalons jusqu'au courant (l'origine
// en tête). Le numéro de l'épingle ne suffirait pas : dans une jumelle, deux Routes d'essai portent le même
// (décision 199 b) celui d'un Appel qui va droit dépend de même de son passage : ses sommets y sont ; −1 partout pour un Appel sans passage
const CASE_ROUTE = Math.max(2 * (JALONS_MAX + 1), COORDONNEES), SANS_PASSAGE = Object.freeze(Array.from({ length: CASE_ROUTE }, () => -1));
// la case de la cible de l'épingle t (−1 : aucune)
function caseDe(E, t, L) {
  const c = t.y * L + t.x, cle = t.type === TYPE_ROUTE ? -2 - c : c;
  for (let s = 0; s < EPINGLES_MAX; s++) if (E.cible[s] === cle && memeChemin(E.jalons, s * CASE_ROUTE, t)) return s;
  return -1;
}
// le chemin de l'épingle t, et ce qui en compte : d'une Route, l'origine et ses jalons jusqu'au courant ; d'un Appel, son passage, −1 au-delà de ses sommets
const cheminDe = t => (t.type === TYPE_ROUTE ? t.jalons : t.passage !== undefined ? t.passage : SANS_PASSAGE), longueurDe = t => (t.type === TYPE_ROUTE ? 2 * (t.jalon + 1) : COORDONNEES);
function memeChemin(jalons, base, t) {
  const J = cheminDe(t), n = longueurDe(t);
  for (let a = 0; a < CASE_ROUTE; a++) if (jalons[base + a] !== (a < n ? J[a] : -1)) return false;
  return true;
}
/** La case de la cible de l'épingle t : la sienne, ou une case dont la cible n'est plus celle d'aucune épingle, son champ calculé. */
function preparerCible(monde, org, E, t) {
  const s = caseDe(E, t, monde.L);
  return s >= 0 ? s : calculerCible(monde, org, E, t);
}
// (à part de la recherche, qui a lieu chaque seconde : le vecteur de retours de V8 naît quand le code a assez couru, et celui d'une
// fonction longue qui sort presque toujours au début naîtrait en pleine partie ; S1-13)
function calculerCible(monde, org, E, t) {
  const liste = org.etat.intentions, L = monde.L;
  let s = 0;
  for (; s < EPINGLES_MAX - 1; s++) {
    let prise = 0;
    for (let a = 0; a < liste.length; a++) prise |= aUnChamp(monde, liste[a]) && caseDe(E, liste[a], L) === s ? 1 : 0;
    if (prise === 0) break;
  }
  const calc = monde.travail.distances, cibles = monde.travail.cibles, c = t.y * L + t.x;
  if (E.bornes[1] === 0) noterBornes(E, org.P);
  if (t.type === TYPE_ROUTE) {
    champDeRoute(monde, t, E.bornes, appelDroit(monde) ? facteursHorsPassage : null);
    E.cible[s] = -2 - c;
  } else {
    // (décision 199 b : un Appel qui va droit se mesure le long de son passage, hors duquel une case coûte plus ; passage.js)
    const base = s * CELLULES_MAX, n = cellulesDuPassage(cheminDe(t), L, E.cellules, base);
    const facteur = n > 0 ? facteursHorsPassage(monde, E.cellules, base, n) : monde.bruitLongueur > 0 ? monde.facteurLongueur : null;
    E.nCellules[s] = n;
    cibles[0] = c;
    calc.calculer(monde.mur, cibles, 1, E.bornes[1], facteur);
    E.cible[s] = c;
  }
  for (let a = 0, J = cheminDe(t), n = longueurDe(t); a < CASE_ROUTE; a++) E.jalons[s * CASE_ROUTE + a] = a < n ? J[a] : -1;
  E.dist.set(calc.dist, s * monde.N);
  return s;
}
/** Relève dmin_p pour chaque épingle qui attire (son champ calculé s'il manque). @returns le nombre de ces épingles. */
function releverDistances(monde, org) {
  const liste = org.etat.intentions, N = monde.N, corps = org.liste, n = org.n, tDelie = monde.tDelie, rendue = quiSeRetracte(monde), tous = compteDelies(monde, org);
  let vues = 0;
  for (let r = 0; r < liste.length; r++) {
    // (un Relier n'a pas de distance ; il se compte, son progrès aussi)
    vues += liste[r].type === TYPE_RELIER ? 1 : 0;
    if (!aUnChamp(monde, liste[r])) continue;
    const E = travailEpingles(monde, org.id), s = preparerCible(monde, org, E, liste[r]);
    vues++;
    E.dmin[s] = LOIN; E.tete[s] = -1;
    for (let a = 0; a < n; a += BLOC_ATTRAIT) dminBloc(E.dmin, E.tete, s, corps, E.dist, s * N, tDelie, rendue, tous, a, a + BLOC_ATTRAIT < n ? a + BLOC_ATTRAIT : n);
    if (liste[r].passage !== undefined) liste[r].tete = E.tete[s];   // (199 b : le bout du bras qui le sert, que l'écran montre)
  }
  return vues;
}
// dmin[s] ← la plus petite des distances dist[base + corps[a..b − 1]] (par blocs courts : voir attraitBloc), des cellules reliées
// seulement si `tous` vaut 0, jamais d'un bras qui se rétracte (quiSeRetracte) ; tete[s] ← sa cellule, celle d'indice le plus petit à distance égale
function dminBloc(dmin, tete, s, corps, dist, base, tDelie, rendue, tous, a, b) {
  let d = dmin[s], t = tete[s];
  for (let i = a; i < b; i++) { const c = corps[i], e = dist[base + c]; if (((e < d) | ((e === d) & (c < t))) & (tous | (tDelie[c] < 0)) & (rendue[c] === 0)) { d = e; t = c; } }
  dmin[s] = d; tete[s] = t;
}
/** L'attrait relatif de `org` et l'épingle qui le donne (epingleDe), d'après dmin (releverDistances). */
function poserAttrait(monde, org) {
  const att = org.attrait, de = org.epingleDe, liste = org.etat.intentions, L = monde.L, N = monde.N;
  att.fill(0); de.fill(0);
  for (let r = 0; r < liste.length; r++) {
    if (!aUnChamp(monde, liste[r])) continue;
    const E = travailEpingles(monde, org.id), s = caseDe(E, liste[r], L), portee = org.P.porteeIntention, dabord = liste[r].n === org.epingleDabord[0] ? 1 : 0;
    noterBonus(E.bonus, org.P, org.etat);
    for (let a = 0; a < N; a += BLOC_ATTRAIT) maxBloc(att, de, E.dist, s * N, E.dmin, s, portee, E.bonus, dabord, r + 1, a, a + BLOC_ATTRAIT < N ? a + BLOC_ATTRAIT : N);
  }
}
/**
 * Les têtes de chaque Relier de `org` (relier.js) : leur attrait, le plus haut de celui qui y est et de la note de l'épingle (la portée d'un
 * Appel, plus les notes de « d'abord »), et son rang + 1 dans epingleDe sous le service relatif. Tiré de l'état seul, il se refait à chaque tic
 * comme à chaque recalcul. `frais` : les notes du tic (E.bonus, E.note) se relèvent ; à 0, une fois par seconde, celles de l'étape
 * « jetons » du même tic servent (interprété, un calcul de décimaux mettrait des nombres en boîte : S1-13).
 */
function poserTetes(monde, org, frais) {
  const liste = org.etat.intentions, T = monde.travail, tetes = T.tetesRelier, relatif = serviceRelatif(monde) ? 1 : 0;
  let poses = 0;
  for (let r = 0; r < liste.length; r++) {
    if (liste[r].type !== TYPE_RELIER) continue;
    poses++;
    const E = travailEpingles(monde, org.id), dabord = liste[r].n === org.epingleDabord[0] ? 1 : 0;
    noterTetes(monde, org.id, liste[r], tetes);
    if (frais === 1) { noterBonus(E.bonus, org.P, org.etat); noterPortee(E.note, org.P); }
    // (maxBloc sur une seule cellule, à la distance 0 d'une cible dont la plus petite distance vaudrait −portée : la note est la portée)
    for (let k = 0; k < 2; k++) if (tetes[k] >= 0) maxBloc(org.attrait, org.epingleDe, T.zeroRelier, -tetes[k], E.note, 0, 0, E.bonus, dabord, (r + 1) * relatif, tetes[k], tetes[k] + 1);
  }
  T.posesRelier[org.id] = poses;
}
/**
 * Refait de l'état seul le compte des Relier posés de chaque organisme (monde.travail.posesRelier), que l'étape des jetons lit et que poserTetes
 * tient au fil du jeu : après une restauration, une copie, ou une épingle posée hors des commandes. N'alloue rien.
 */
export function compterRelier(monde) {
  const O = monde.organismes, poses = monde.travail.posesRelier;
  for (let id = 1; id < O.length; id++) {
    const liste = O[id].etat.intentions;
    let n = 0;
    for (let r = 0; r < liste.length; r++) n += liste[r].type === TYPE_RELIER ? 1 : 0;
    poses[id] = n;
  }
}
function noterPortee(note, P) { note[0] = P.porteeIntention * PAS; }
// bonus[0] ← les notes de plus de « d'abord » : la fenêtre de service du tic plus MARGE_DABORD
function noterBonus(bonus, P, etat) { bonus[0] = P.largeur0 + P.largeur1 * etat.phiMoy + MARGE_DABORD; }
// le maximum des attraits, sur les cellules a à b − 1 (sans branche ; à note égale, la première épingle garde la cellule)
// (`dabord` : 1 pour l'épingle « d'abord », qui prend les notes de bonus[0] ; 0 sinon)
function maxBloc(att, de, dist, base, dmin, s, portee, notes, dabord, rang, a, b) {
  const m = dmin[s], bonus = notes[0] * dabord;
  for (let i = a; i < b; i++) {
    const d = dist[base + i], v = portee - (d - m) / PAS + bonus, o = att[i], mieux = (d < LOIN) & (m < LOIN) & (v > o);
    att[i] = mieux ? v : o; de[i] = mieux ? rang : de[i];
  }
}
// le progrès de l'épingle de rang r (case s) : un record de distance (dmin) ou de cellules tenues remet son compteur à 0,
// sinon il avance de `pas` tics
function progresser(dmin, s, meilleure, tenues, plus, sans, r, pas) {
  const d = dmin[s], b = meilleure[r], t = tenues[r], p = plus[r], mieuxD = d < b, mieuxT = t > p;
  meilleure[r] = mieuxD ? d : b; plus[r] = mieuxT ? t : p; sans[r] = mieuxD | mieuxT ? 0 : sans[r] + pas;
}
// le record de l'épingle de rang r repart de la distance de sa case s (199 b, passage refait)
function reprendre(dmin, s, meilleure, r) { meilleure[r] = dmin[s]; }
function progresserRelier(org, r, fait, pas) {
  const p = org.meilleuresTenues[r], mieux = fait > p;
  org.meilleuresTenues[r] = mieux ? fait : p; org.sansProgres[r] = mieux ? 0 : org.sansProgres[r] + pas;
}
// une Poussée en cours vers l'épingle n de l'organisme id ? (poussee.js : etatJ2.poussees, jusqu'à `fin`)
function pousseeVers(monde, id, n) {
  const l = monde.etatJ2.poussees, tic = monde.tic;
  let oui = 0;
  for (let a = 0; a < l.length; a++) oui |= (l[a].org === id) & (l[a].epingle === n) & (l[a].fin > tic);
  return oui === 1;
}

/**
 * « D'abord » (commande prioriser, § 2.2) : l'épingle n de `org` prend la fenêtre de service plus MARGE_DABORD notes, au
 * prochain recalcul, puis une fois par seconde ; une seule à la fois (le drapeau passe d'une épingle à l'autre) ; posé deux fois, il s'ôte.
 * @returns false si `org` n'a pas d'épingle n qui attire (rien ne change).
 */
export function prioriserEpingle(monde, org, n) {
  const a = rangEpingle(org, n);
  if (a < 0 || !attire(monde, org.etat.intentions[a])) return false;
  org.epingleDabord[0] = org.epingleDabord[0] === n ? 0 : n;
  return true;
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
  plusProcheBloc(e, T.cibles, dist, monde.tDelie, 1, 0, 1);
  // (de même pour les blocs du service relatif, appelés une fois par seconde : sur des cases à part, jamais l'état)
  if (monde.etatJ2.lieu.service === 'relatif') {
    const S = T.essaiService, d = S.d;
    d[0] = 0.5; d[1] = 1.5;
    dminBloc(d, S.t, 1, S.c, dist, 0, monde.tDelie, monde.travail.passage.aucune, 1, 0, 1);
    maxBloc(e, S.e, dist, 0, d, 0, 1, S.b, 1, 1, 0, 1);
    // (progresser n'a pas de boucle : seize appels par tic, sinon elle est encore interprétée au tic 600 et met en boîte
    // les distances qu'elle lit, 32 octets par épingle et par seconde)
    for (let k = 0; k < 16; k++) { progresser(d, 0, d, S.t, S.t, S.t, 1, 10); reprendre(d, 0, d, 1); }
  }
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
  const dist = calc.dist, liste = org.liste, n = org.n, tDelie = monde.tDelie, tous = compteDelies(monde, org);
  m[0] = LOIN;
  for (let a = 0; a < n; a += BLOC_ATTRAIT) plusProcheBloc(m, liste, dist, tDelie, tous, a, a + BLOC_ATTRAIT < n ? a + BLOC_ATTRAIT : n);
  const d = m[0];
  return d < LOIN && portee - d / PAS > 0;
}

/**
 * m[0] ← la plus petite de m[0] et des distances dist[liste[a..b − 1]] (par blocs courts, comme attraitBloc, et le
 * résultat dans une case : rien n'est mis en boîte, même quand l'appelant est interprété) ; des cellules reliées seulement
 * si `tous` vaut 0.
 */
function plusProcheBloc(m, liste, dist, tDelie, tous, a, b) {
  let d = m[0];
  for (let i = a; i < b; i++) { const c = liste[i], e = dist[c]; if ((e < d) & (tous | (tDelie[c] < 0))) d = e; }
  m[0] = d;
}

/**
 * Recalcule l'attrait de `org` pour toutes ses cibles : ses intentions et sa cible de scène. Sous le service relatif, dmin
 * de chaque épingle est relevé et l'attrait est celui du § 2.1 de S1 ; une cible de scène (visee) garde la règle « max ».
 */
export function recalculerAttrait(monde, org) {
  if (serviceRelatif(monde)) {
    releverDistances(monde, org);
    if (org.etat.visee < 0) { poserAttrait(monde, org); poserTetes(monde, org, 1); return; }
    org.epingleDe.fill(0);
  }
  const c = monde.travail.cibles, L = monde.L, E = org.etat, liste = E.intentions;
  let n = 0;
  // (une épingle de Morsure n'attire pas les pointes : le contact et son couloir font son effet ; une épingle de soin non
  // plus, posée sur le corps : lot E4 du J3, Nourrir d'abord)
  // (Tenir, S1 § 2.7, n'attire que sur un gisement non vide)
  // (une Route, S1 § 2.8, n'attire que dans son couloir : après, par son propre champ)
  let routes = 0;
  for (let a = 0; a < liste.length; a++) if (aUnChamp(monde, liste[a])) { if (liste[a].type === TYPE_ROUTE) routes++; else c[n++] = liste[a].y * L + liste[a].x; }
  if (E.visee >= 0) c[n++] = E.visee;
  calculerAttrait(monde, org, c, n);
  if (routes > 0) attraitRoutes(monde, org);
  poserTetes(monde, org, 1);
}
// sous la règle « max » : le plus haut de l'attrait posé et de portée − distance au jalon courant de chaque Route, dans son couloir
function attraitRoutes(monde, org) {
  const liste = org.etat.intentions, N = monde.N, portee = org.P.porteeIntention;
  for (let r = 0; r < liste.length; r++) {
    if (liste[r].type !== TYPE_ROUTE) continue;
    const E = travailEpingles(monde, org.id), s = preparerCible(monde, org, E, liste[r]);
    for (let a = 0; a < N; a += BLOC_ATTRAIT) maxRouteBloc(org.attrait, E.dist, s * N, portee, a, a + BLOC_ATTRAIT < N ? a + BLOC_ATTRAIT : N);
  }
}
function maxRouteBloc(att, dist, base, portee, a, b) {
  for (let i = a; i < b; i++) { const d = dist[base + i], v = portee - d / PAS, o = att[i]; att[i] = (d < LOIN) & (v > o) ? v : o; }
}

// états d'un jeton
export const LIBRE = 0, PRIS = 1, IMMOBILISE = 2, VERROUILLE = 3;
// types d'une épingle (soin 3 : fermé au J1 ; route 4 : S1, § 2.8)
export const TYPE_GISEMENT = 1, TYPE_ETENDUE = 2;
/** Type d'une épingle de Morsure (cahier du jalon 2, § 3.4) : elle porte aussi `cible`, la souche visée. */
export const TYPE_MORSURE = 5;
/**
 * Type d'une épingle de soin, Nourrir d'abord (cahier du jalon 3, partie 3 § 2.8 ; lot E4 ; TYPES_EPINGLE.soin de la
 * trame) : posée sur une cellule du corps, jamais atteinte, elle n'attire pas les pointes ; son jeton reste pris jusqu'à
 * rappeler. Les sites d'organe la lisent (organes/sites-organe.js).
 */
export const TYPE_SOIN = 3;
/** Type d'une épingle Tenir (sprint S1, § 2.7 ; TYPES_EPINGLE.tenir de la trame ; tenir.js) : jamais atteinte, jamais usée. */
export const TYPE_TENIR = 6;
/** Type d'une Route (sprint S1, § 2.8 ; TYPES_EPINGLE.route de la trame ; route.js) : elle vise son jalon courant. */
export const TYPE_ROUTE = 4;
/** Type d'un Relier (décision 158 d du J3 ; TYPES_EPINGLE.relier de la trame ; relier.js) : ses deux têtes attirent, elles seules. */
export const TYPE_RELIER = 7;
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

/**
 * Retire l'épingle de rang a (sur place : splice rendrait un tableau) ; ses compteurs partent avec elle, ceux des suivantes
 * suivent leur rang, et « d'abord » tombe si c'était elle (S1 ; sous « max », tous sont à 0).
 */
function retirerEpingle(org, a) {
  const liste = org.etat.intentions;
  if (org.epingleDabord[0] === liste[a].n) org.epingleDabord[0] = 0;
  for (let b = a + 1; b < liste.length; b++) liste[b - 1] = liste[b];
  liste.length--;
  decaler(org.tenuesEpingles, a, EPINGLES_MAX); decaler(org.sansProgres, a, EPINGLES_MAX);
  decaler(org.meilleureDist, a, EPINGLES_MAX); decaler(org.meilleuresTenues, a, EPINGLES_MAX);
  for (let c = 1; c <= SERVIES_CASES; c++) decaler(org.serviesEpingles, (c - 1) * SERVIES_LARGEUR + 1 + a, c * SERVIES_LARGEUR);
  const A = org.etatJ2.attentes; for (let b = a + 1; b < EPINGLES_MAX; b++) A[b - 1] = A[b]; A[EPINGLES_MAX - 1] = 0;
}
// ôte la valeur a de t (jusqu'à fin, non comprise) : les suivantes avancent d'un rang, la dernière vaut 0
function decaler(t, a, fin) { t.copyWithin(a, a + 1, fin); t[fin - 1] = 0; }

/** Verrouille le jeton j jusqu'à tic + VERROU_JETON, avec la cible en attente (x, y, type) ou sans (-1, -1, 0). */
// (x | 0, y | 0 : les cibles sont des entiers validés, mais une commande peut les porter en nombre à virgule, 10.0 ; rangés
// tels quels, ils changeraient la forme des jetons et des épingles et désoptimiseraient le tic au premier remplacement)
function verrouiller(monde, jeton, x, y, type) {
  jeton.etat = VERROUILLE; jeton.fin = monde.tic + VERROU_JETON; jeton.x = x | 0; jeton.y = y | 0; jeton.type = type;
}

/**
 * Une épingle de type `type` posée par `org` à la cellule (x, y) serait-elle atteinte aussitôt ? Prendre, sous le service
 * relatif : assez de cellules tenues du gisement ; sinon la cible est au corps ; Tenir : jamais.
 */
export function dejaTenue(monde, org, x, y, type) {
  if (type === TYPE_TENIR) return false;
  const i = y * monde.L + x, g = serviceRelatif(monde) && type === TYPE_GISEMENT ? monde.gisement[i] : 0;
  return g !== 0 ? tenuesDe(monde, org, g) >= seuilTenue(monde, g) : occupe(monde, org, i);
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
  viseeDuJeton(org, j, n);   // (décision 212 a : la cible qui attendait la fin du verrou visait peut-être un cœur)
  // (S1, § 2.3 : sous le service relatif, une épingle Prendre est atteinte par les cellules tenues de son gisement)
  // (S1, § 2.7 : Tenir n'est jamais atteinte ; sur un gisement, ses cellules tenues se comptent aussi)
  const relatif = serviceRelatif(monde), tenir = type === TYPE_TENIR, g = relatif && (tenir || type === TYPE_GISEMENT) ? monde.gisement[y * monde.L + x] : 0;
  const tenues = g !== 0 ? tenuesDe(monde, org, g) : 0;
  if (dejaTenue(monde, org, x, y, type)) {
    jeton.etat = LIBRE;
    publier(monde, 'intentionAtteinte', { org: org.id, epingle: n, x, y });
    return n;
  }
  jeton.etat = PRIS;
  const r = E.intentions.length;
  // (décision 199 b : là où un Appel va droit, il a de plus son passage, −1 partout s'il n'attire pas, et le bout du bras qui le sert)
  const t = appelDroit(monde) ? { n, x: x | 0, y: y | 0, type, t0, passage: SANS_PASSAGE.slice(), tete: -1 } : { n, x: x | 0, y: y | 0, type, t0 };
  E.intentions.push(t);
  noterBornes(travailEpingles(monde, org.id), org.P);
  passer(monde, org, t);
  recalculerAttrait(monde, org);
  if (relatif) {
    const w = travailEpingles(monde, org.id), s = caseDe(w, E.intentions[r], monde.L);
    org.tenuesEpingles[r] = tenues; org.meilleuresTenues[r] = tenues; org.sansProgres[r] = 0;
    org.meilleureDist[r] = s >= 0 ? w.dmin[s] : 0;   // (−1 : Tenir sur le corps, qui n'attire pas)
  }
  return n;
}

// (décision 199 b) Le passage de l'épingle t, du corps de cet instant (passage.js), là où un Appel va droit, écrit à sa place ; rend 1 s'il change, 0 sinon ou sans chemin
function passer(monde, org, t) {
  if (t.passage === undefined || !aUnChamp(monde, t) || tracerPassage(monde, org, t.x, t.y, compteDelies(monde, org)) === 0) return 0;
  const S = monde.travail.passage.sommets, passage = t.passage;
  let change = 0;
  for (let k = 0; k < COORDONNEES; k++) { change |= passage[k] !== S[k] ? 1 : 0; passage[k] = S[k]; }
  return change;
}
/** (Décision 205 c) Ajoute PL_SANS_APPEL dans `sortie` (champ 53) à chaque cellule de `org` d'où aucun passage ne part (passage.js, depart), là où un Appel va droit. Lit l'état sans y écrire. */
export function cellulesSansAppel(monde, org, sortie) {
  if (!appelDroit(monde)) return;
  const { tDelie, rendue } = monde, liste = org.liste, n = org.n, choisi = 1 - compteDelies(monde, org);
  for (let a = 0; a < n; a++) { const i = liste[a]; sortie[i] |= PL_SANS_APPEL * ((rendue[i] !== 0 ? 1 : 0) | (choisi & (tDelie[i] >= 0 ? 1 : 0))); }
}
/** Une fois par seconde, après releverDistances : le passage d'un Appel se refait si une autre s'y montre, ou si plus aucune de ses cellules n'est au corps ; son record repart de lui. */
function refairePassages(monde, org) {
  const liste = org.etat.intentions, E = travailEpingles(monde, org.id), L = monde.L, tous = compteDelies(monde, org);
  for (let r = 0; r < liste.length; r++) {
    const t = liste[r];
    if (t.passage === undefined || !aUnChamp(monde, t)) continue;
    const s = caseDe(E, t, L);
    if (etatDuPassage(monde, org, E.cellules, s * CELLULES_MAX, E.nCellules[s], tous) === DU_CORPS || passer(monde, org, t) === 0) continue;
    releverDistances(monde, org);
    reprendre(E.dmin, caseDe(E, t, L), org.meilleureDist, r);
  }
}
/** Une sauvegarde d'avant la décision 199 (b), au chargement : le lieu prend la règle, et chaque Appel posé son passage, tracé du corps de cet instant. */
export function prendreAppelDroit(monde) {
  const lieu = monde.etatJ2.lieu, O = monde.organismes;
  if (lieu.appelDroit !== undefined || !serviceRelatif(monde)) return;   // (une partie d'avant S1 garde sa règle, « max »)
  lieu.appelDroit = 1;
  for (let o = 1; o < O.length; o++) {
    const org = O[o], liste = org.etat.intentions;
    for (const t of liste) if (t.type === TYPE_GISEMENT || t.type === TYPE_ETENDUE || t.type === TYPE_TENIR) { t.passage = SANS_PASSAGE.slice(); t.tete = -1; passer(monde, org, t); }
    recalculerAttrait(monde, org);
    for (let r = 0; r < liste.length; r++) if (aUnChamp(monde, liste[r])) { const E = travailEpingles(monde, org.id); reprendre(E.dmin, caseDe(E, liste[r], monde.L), org.meilleureDist, r); }
  }
}

/**
 * L'épingle Explorer de rang r devient Prendre sur la cellule c d'un gisement (décision 161 k du J3 ; odeur.js) : même numéro, même jeton ; ses
 * compteurs repartent, comme à la pose.
 */
export function viserFlocon(monde, org, r, c) { org.etat.intentions[r].type = TYPE_GISEMENT; placerEpingle(monde, org, r, c); }
/**
 * L'épingle de rang r, un Appel ou une Morsure, va à la cellule c (viserFlocon ; décision 212 a : le cœur qu'elle vise a marché, viser-coeur.js) : même numéro, même jeton, le
 * passage d'un Appel se retend, et ses compteurs repartent comme à la pose.
 */
export function placerEpingle(monde, org, r, c) {
  const t = org.etat.intentions[r];
  t.x = c % monde.L; t.y = (c / monde.L) | 0;
  if (t.type === TYPE_MORSURE) { if (t.vu !== undefined) { t.proche = -1; t.vu = monde.tic; t.morte = 0; } return; }
  noterBornes(travailEpingles(monde, org.id), org.P);
  passer(monde, org, t);
  recalculerAttrait(monde, org);
  if (!serviceRelatif(monde)) return;
  const w = travailEpingles(monde, org.id), s = caseDe(w, t, monde.L), tenues = t.type === TYPE_GISEMENT ? tenuesDe(monde, org, monde.gisement[c]) : 0;
  org.tenuesEpingles[r] = tenues; org.meilleuresTenues[r] = tenues; org.sansProgres[r] = 0; org.meilleureDist[r] = s >= 0 ? w.dmin[s] : 0;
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

/**
 * Juge les jalons `points` d'une Route de `org` (route.js, jugerRoute) : un morceau délié ne vaut pas le corps du joueur là où il
 * ne pousse que sur ordre, comme pour un Appel.
 */
export function jugerJalons(monde, org, points) { return jugerRoute(monde, org, points, compteDelies(monde, org)); }
/** Le rang du premier jalon de `jalons` (à plat, l'origine en tête) à viser depuis le rang `r` : les jalons occupés se passent, sauf le dernier. */
function premierJalon(monde, org, jalons, r) {
  const nb = jalons.length / 2 - 1;
  while (r < nb && occupe(monde, org, jalons[2 * r + 1] * monde.L + jalons[2 * r])) r++;
  return r;
}
/** Une Route par `jalons` serait-elle finie aussitôt ? Tous ses jalons occupés, et le dernier atteint selon ce qu'il porte (dejaTenue). */
export function routeDejaTenue(monde, org, jalons) {
  const nb = jalons.length / 2 - 1, x = jalons[2 * nb], y = jalons[2 * nb + 1];
  return premierJalon(monde, org, jalons, 1) === nb && dejaTenue(monde, org, x, y, typeDeCible(monde, org, x, y));
}
/**
 * Pose une Route de `org` par `jalons` (jugerJalons), avec son premier jeton libre : une épingle, un numéro, un jeton jusqu'à la fin.
 * Les jalons déjà occupés se passent à la pose ; tenue en entier, elle est atteinte aussitôt (intentionAtteinte au dernier jalon) et le
 * jeton reste libre. @returns son numéro, ou -1 sans jeton libre (rien ne change).
 */
export function poserRoute(monde, org, jalons) {
  const j = jetonDans(org, LIBRE);
  if (j < 0) return -1;
  const E = org.etat, n = ++E.numeroIntention, nb = jalons.length / 2 - 1;
  if (routeDejaTenue(monde, org, jalons)) { publier(monde, 'intentionAtteinte', { org: org.id, epingle: n, x: jalons[2 * nb], y: jalons[2 * nb + 1] }); return n; }
  const jalon = premierJalon(monde, org, jalons, 1), r = E.intentions.length, t = { n, x: jalons[2 * jalon], y: jalons[2 * jalon + 1], type: TYPE_ROUTE, t0: monde.tic, jalon, jalons: jalons.slice() };
  E.jetons[j].etat = PRIS;
  E.intentions.push(t);
  noterBornes(travailEpingles(monde, org.id), org.P);
  if (serviceRelatif(monde)) repartir(monde, org, r);
  recalculerAttrait(monde, org);
  if (serviceRelatif(monde)) { const w = travailEpingles(monde, org.id), s = caseDe(w, t, monde.L); org.meilleureDist[r] = s >= 0 ? w.dmin[s] : 0; }
  return n;
}
/** La Route t vise-t-elle un gisement à prendre ? Son dernier jalon, sur un gisement révélé à `org` (§ 2.8 : « en Prendre »). */
export function routePrend(monde, org, t) { return t.jalon === nbJalons(t) && typeDeCible(monde, org, t.x, t.y) === TYPE_GISEMENT; }
/**
 * (T2b-1b, décision 192 c) La fin de la Route de rang r devient la cellule c d'un flocon révélé (odeur.js) : même numéro, même jeton ; si elle en était
 * à son dernier jalon, elle va au flocon et ses compteurs repartent. @returns false, sans rien changer, si c est à une portée ou plus du jalon
 * d'avant, murs contournés (la règle de la pose, jugerRoute) : la Route n'attirerait plus rien.
 */
export function finirSurFlocon(monde, org, r, c) {
  const t = org.etat.intentions[r], J = t.jalons, nb = nbJalons(t), calc = monde.travail.distances, cible = monde.travail.cibles, portee = org.P.porteeIntention;
  cible[0] = c;
  calc.calculer(monde.mur, cible, 1, Math.ceil(portee * PAS));
  const d = calc.de[J[2 * nb - 1] * monde.L + J[2 * nb - 2]];
  if (!(d < LOIN && portee - d / PAS > 0)) return false;
  J[2 * nb] = c % monde.L; J[2 * nb + 1] = (c / monde.L) | 0;
  if (t.jalon < nb) return true;
  t.x = J[2 * nb]; t.y = J[2 * nb + 1];
  if (serviceRelatif(monde)) repartir(monde, org, r);
  recalculerAttrait(monde, org);
  if (serviceRelatif(monde)) { const w = travailEpingles(monde, org.id), s = caseDe(w, t, monde.L); org.meilleureDist[r] = s >= 0 ? w.dmin[s] : 0; }
  return true;
}
// les compteurs de l'épingle de rang a repartent pour sa cible courante (S1, § 2.4 : « l'usure court sur le jalon courant »)
function repartir(monde, org, a) {
  const t = org.etat.intentions[a], tenues = routePrend(monde, org, t) ? tenuesDe(monde, org, monde.gisement[t.y * monde.L + t.x]) : 0;
  org.sansProgres[a] = 0; org.meilleureDist[a] = LOIN; org.tenuesEpingles[a] = tenues; org.meilleuresTenues[a] = tenues;
}
// la Route de rang a, une fois par seconde : le jalon courant occupé passe au suivant, au même tic ; rend 0 (rien), 1 (elle a changé de
// jalon), 2 (elle est finie : le dernier est atteint)
function avancerRoute(monde, org, a, relatif) {
  const t = org.etat.intentions[a], r = premierJalon(monde, org, t.jalons, t.jalon), passe = r > t.jalon ? 1 : 0;
  if (passe === 1) { t.jalon = r; t.x = t.jalons[2 * r]; t.y = t.jalons[2 * r + 1]; if (relatif) repartir(monde, org, a); }
  if (r < nbJalons(t)) return passe;
  return (relatif && routePrend(monde, org, t) ? prise(monde, org, a) : occupe(monde, org, t.y * monde.L + t.x)) ? 2 : passe;
}

/**
 * Pose un Relier de `org` par le passage `chemin` (jugerRelier, cause 0), avec son premier jeton libre : une épingle, un numéro, un jeton
 * jusqu'à [Lever] (164 f). (Décision 249 b) Sans jeton libre, celui d'une épingle posée sur la part que ce passage recoud (epingleARecoudre) : elle s'en va, son jeton change de travail sans se
 * libérer, donc sans verrou. @returns son numéro, ou -1 sans jeton libre ni épingle à reprendre (rien ne change).
 */
export function poserRelier(monde, org, chemin) {
  if (jetonDans(org, LIBRE) < 0) {
    const a = epingleARecoudre(monde, org, chemin);
    if (a < 0) return -1;
    retirerEpingle(org, a);
    org.etat.jetons[jetonDans(org, PRIS)].etat = LIBRE;
  }
  const j = jetonDans(org, LIBRE);
  const E = org.etat, n = ++E.numeroIntention, r = E.intentions.length, t = { n, x: 0, y: 0, type: TYPE_RELIER, t0: monde.tic, x2: 0, y2: 0, chemin, tenu: 0 };
  suivreChemin(monde, org, t, r, chemin);
  E.jetons[j].etat = PRIS;
  E.intentions.push(t);
  recalculerAttrait(monde, org);
  return n;
}
/**
 * (Décision 249 b) Le rang de l'épingle dont un Relier par `chemin` prend l'Appel, -1 si aucune : un flocon, une étendue, une Route ou un Tenir dont la cible est au-delà de la coupe. Par le chemin, murs
 * contournés, sans le bruit de longueur de la maille, la cellule du corps la plus proche d'elle est sur la part que ce passage recoud, plus près que tout le reste du corps. Entre plusieurs, la plus proche
 * du milieu du passage ; à égalité, la première posée. L'écran la dit avant le geste (src/interface/recoudre.js).
 */
function epingleARecoudre(monde, org, chemin) {
  const T = monde.travail, liste = org.etat.intentions, part = partRecousue(monde, org, chemin), milieu = chemin[chemin.length >> 1];
  let mieux = -1, d = LOIN;
  for (let a = 0; a < liste.length && part !== null; a++) {
    const t = liste[a];
    if (t.type !== TYPE_GISEMENT && t.type !== TYPE_ETENDUE && t.type !== TYPE_ROUTE && t.type !== TYPE_TENIR) continue;
    T.cibles[0] = t.y * monde.L + t.x; T.distances.calculer(monde.mur, T.cibles, 1);
    const de = T.distances.de;
    let dedans = LOIN, dehors = LOIN;
    for (let k = 0; k < org.n; k++) { const i = org.liste[k]; if (part[i] === 2) dedans = Math.min(dedans, de[i]); else dehors = Math.min(dehors, de[i]); }
    if (dedans < dehors && de[milieu] < d) { mieux = a; d = de[milieu]; }
  }
  return mieux;
}
// le passage `chemin` devient celui de l'épingle t, de rang r : ses deux bouts la placent, et ses compteurs repartent ; il se pousse
function suivreChemin(monde, org, t, r, chemin) {
  const L = monde.L, a = chemin[0], b = chemin[chemin.length - 1];
  t.chemin = chemin; t.tenu = 0; t.x = a % L; t.y = (a - (a % L)) / L; t.x2 = b % L; t.y2 = (b - (b % L)) / L;
  org.sansProgres[r] = 0; org.meilleureDist[r] = 0; org.tenuesEpingles[r] = 0; org.meilleuresTenues[r] = pousseesDe(monde, org.id, t);
}
// le Relier de rang a, une fois par seconde (158 d, 164 f) ; rend 0 (rien), 1 (son passage est refait, ou vient de s'ouvrir), 2 (il est parti : plus
// aucun passage de RELIER_MAX cellules au plus)
function avancerRelier(monde, org, a) {
  const t = org.etat.intentions[a], etat = etatDuChemin(monde, org, t), tenu = t.tenu;
  if (etat === OUVERT || (etat === JOINT && tenu === 1)) return 0;
  const v = etat === COUPE ? refaireChemin(monde, org, t) : null;
  if (v !== null && v.cause !== 0) {
    const c = t.chemin;
    retirerEpingle(org, a);
    org.etat.jetons[jetonDans(org, PRIS)].etat = LIBRE;
    publier(monde, 'relierTombe', { org: org.id, epingle: t.n, x: t.x, y: t.y, x2: t.x2, y2: t.y2, milieu: c[c.length >> 1], cellules: v.n, cause: v.cause });
    return 2;
  }
  suivreChemin(monde, org, t, a, v !== null ? v.chemin : t.chemin);
  // (−1 : le relevé de cette seconde compte le passage refait comme un progrès ; son compteur repart à 0)
  if (v !== null && !v.joint) { org.meilleuresTenues[a] = -1; return 1; }
  // la jonction : le passage est ouvert et l'ordre le tient (deux pousses d'un passage tenu qui se touchent encore par le corps : rien de neuf à dire)
  t.tenu = 1;
  const c = t.chemin;
  if (tenu === 0) publier(monde, 'relie', { org: org.id, epingle: t.n, x: t.x, y: t.y, x2: t.x2, y2: t.y2, milieu: c[c.length >> 1], cellules: c.length - 2, tenu: 1 });
  return 1;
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
  // (décision 154 e du J3 : les champs de l'usure, dans un lieu qui la donne, et pour le joueur seul ; sinon la forme d'avant)
  if (monde.etatJ2.lieu.usureMorsure !== undefined && org.id === 1) {
    E.intentions.push({ n, x: x | 0, y: y | 0, type: TYPE_MORSURE, t0: monde.tic, cible: cible | 0, proche: -1, vu: monde.tic, morte: 0 });
  } else E.intentions.push({ n, x: x | 0, y: y | 0, type: TYPE_MORSURE, t0: monde.tic, cible: cible | 0 });
  return n;
}

/**
 * Une cellule j d'une rivale va mourir au contact (contact.js, avant sa mort) : si une cellule voisine du joueur est dans un
 * couloir de Morsure vers elle, c'est une cellule visée ; la Morsure de cette cible la plus proche de j la note (`morte`).
 * Rien dans un lieu sans `usureMorsure`.
 */
export function noterMorteVisee(monde, j) {
  if (monde.etatJ2.lieu.usureMorsure === undefined) return;
  const cible = monde.proprio[j], org = monde.organismes[1], cou = org.couloir;
  if (cible === 1) return;
  let vise = 0;
  for (let d = 0; d < 8; d++) { const i = j + monde.voisin[d]; if (monde.proprio[i] === 1) vise |= (cou[i] >> cible) & 1; }
  if (vise === 0) return;
  const liste = org.etat.intentions, L = monde.L, x = j % L, y = (j - x) / L;
  let plus = -1, pres = 0;
  for (let a = 0; a < liste.length; a++) {
    const t = liste[a];
    if (t.type !== TYPE_MORSURE || t.cible !== cible) continue;
    const d2 = (t.x - x) * (t.x - x) + (t.y - y) * (t.y - y);
    if (plus < 0 || d2 < pres) { plus = a; pres = d2; }
  }
  if (plus >= 0) liste[plus].morte = 1;
}

// le relevé d'une Morsure à la fin d'un pouls (décision 154 e) : `best`, la distance du corps à sa cible ; un pas vers elle ou
// une cellule visée morte fait repartir `vu` ; rend vrai si elle est usée. Une épingle sans ces champs ne s'use pas ; ni tant
// qu'une autre porte « d'abord », même si son compteur était déjà plein quand il s'est arrêté (décision 154 g).
function morsureEstUsee(monde, org, t, best) {
  const usure = monde.etatJ2.lieu.usureMorsure;
  if (usure === undefined || t.vu === undefined) return false;
  if (t.morte === 1 || (t.proche >= 0 && best < t.proche)) t.vu = monde.tic;
  t.morte = 0;
  if (t.proche < 0 || best < t.proche) t.proche = best;
  return monde.tic - t.vu >= usure && !suspendue(org, t.n);
}

/**
 * Fin de pouls (acte ≥ 1) : les épingles de Morsure dont la cible n'est plus une cellule vivante de l'organisme visé (son
 * numéro, décision 56)
 * tombent (jeton libre, sans verrou, cause 0) ; puis les couloirs de chaque organisme sont recalculés (§ 3.10.3) :
 * pour une Morsure de cible T, c_o est la cellule vivante de o la plus proche de T (cellules étrangères franchissables,
 * murs bloquants ; départage par indice), P le plus court chemin de c_o à T (au prédécesseur d'indice le plus petit),
 * et le couloir les cellules à ≤ 3 cellules de P (murs bloquants) : bit `cible` de org.couloir. Une Morsure usée
 * (décision 154 e : morsureEstUsee) tombe de même, sans couloir, et `morsureUsee` est publié.
 */
export function entretenirMorsures(monde) {
  if ((monde.etat.acte | 0) < 1) return;
  const O = monde.organismes, proprio = monde.proprio, L = monde.L;
  for (let id = 1; id < O.length; id++) {
    const org = O[id], liste = org.etat.intentions;
    let tombees = 0;
    for (let a = 0; a < liste.length;) {
      const t = liste[a];
      if (t.type !== TYPE_MORSURE || proprio[t.y * L + t.x] === t.cible) { a++; continue; }
      lacherMorsure(org, a); tombees++;
    }
    // (S1 : les épingles suivantes ont changé de rang, epingleDe se refait)
    if (tombees > 0 && serviceRelatif(monde)) recalculerAttrait(monde, org);
    org.couloir.fill(0);
    let usees = 0;
    for (let a = 0; a < liste.length;) {
      const t = liste[a];
      if (t.type !== TYPE_MORSURE || !tracerCouloir(monde, org, t)) { a++; continue; }
      lacherMorsure(org, a); usees++;
      publier(monde, 'morsureUsee', { org: id, epingle: t.n, x: t.x, y: t.y });
    }
    if (usees > 0) recalculerAttrait(monde, org);
  }
}
// retire la Morsure de rang a et rend son jeton LIBRE, sans verrou
function lacherMorsure(org, a) {
  retirerEpingle(org, a);
  const j = jetonMorsure(org), jeton = org.etat.jetons[j], c = org.etatJ2.jetons[j];
  jeton.etat = LIBRE; jeton.fin = -1; c.cause = 0; c.fin = -1;
}

// le couloir de la Morsure t ; rend vrai, sans le tracer, si elle est usée (morsureEstUsee)
function tracerCouloir(monde, org, t) {
  const T = monde.travail, calc = T.distances, c = T.cibles, L = monde.L, voisin = monde.voisin, mur = monde.mur;
  c[0] = t.y * L + t.x;
  calc.calculer(mur, c, 1);
  let dist = calc.dist, best = LOIN, co = -1;
  const liste = org.liste;
  for (let a = 0; a < org.n; a++) { const i = liste[a], d = dist[i]; if (d < best || (d === best && i < co)) { best = d; co = i; } }
  if (morsureEstUsee(monde, org, t, best)) return true;
  if (co < 0 || best >= LOIN) return false;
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
  calc.calculer(mur, chemin, n, PORTEE_MORSURE * PAS);
  dist = calc.dist;
  const bit = 1 << t.cible, cou = org.couloir, N = monde.N;
  for (let k = 0; k < N; k++) if (dist[k] <= PORTEE_MORSURE * PAS) cou[k] |= bit;
  return false;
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
  org.epingleDabord[0] = 0; org.tenuesEpingles.fill(0); org.sansProgres.fill(0); org.meilleureDist.fill(0); org.meilleuresTenues.fill(0); org.serviesEpingles.fill(0);
  recalculerAttrait(monde, org);
}

/**
 * Remplace l'épingle de numéro `n` par la cible (x, y), déjà validée : l'épingle part, son jeton est verrouillé 60 tics
 * en gardant la cible, de type tiré de la cible (typeDeCible) ; elle sera posée à la fin du verrou. Le jeton d'une
 * Morsure est son jeton immobilisé, cause remise à 0 (décision 145 a du J3, comme leverEpingle). @returns le rang de ce
 * jeton, ou −1 si l'épingle n'existe pas (rien ne change).
 */
export function remplacerEpingle(monde, org, n, x, y, type = typeDeCible(monde, org, x, y)) {
  const a = rangEpingle(org, n);
  if (a < 0) return -1;
  const morsure = org.etat.intentions[a].type === TYPE_MORSURE;
  retirerEpingle(org, a);
  // (décision 145 a du J3 : l'épingle d'une Morsure se traite comme leverEpingle — son jeton est le jeton immobilisé,
  // cause Morsure : cause remise à 0, verrouillé 60 tics, ici en gardant la cible. Forme d'avant : le premier jeton pris,
  // jetons[jetonDans(org, PRIS)], qui plantait sans jeton pris et verrouillait un autre jeton sinon)
  const j = morsure ? jetonMorsure(org) : jetonDans(org, PRIS);
  if (morsure) { const c = org.etatJ2.jetons[j]; c.cause = 0; c.fin = -1; }
  verrouiller(monde, org.etat.jetons[j], x, y, type);
  recalculerAttrait(monde, org);
  return j;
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

/** L'étape « jetons », à chaque tic, avant les commandes : les verrous qui finissent, l'attente des Morsures, puis les têtes des Relier. */
export function etapeJetons(monde) {
  finirVerrous(monde);
  suspendreMorsures(monde);
  // (le compte de poserTetes, refait à chaque recalcul de l'attrait, donc à chaque épingle posée ou partie : sans Relier, l'étape ne lit aucune
  // épingle, et la première commande d'une partie, si tard qu'elle vienne, ne la désoptimise pas ; tests/tic.test.mjs)
  const O = monde.organismes, poses = monde.travail.posesRelier;
  for (let id = 1; id < O.length; id++) if (poses[id] > 0) poserTetes(monde, O[id], 1);
}
// (décision 154 g du J3, corrections de S1-1f) tant qu'une autre épingle porte « d'abord », le compteur d'usure d'une Morsure
// du joueur attend : `vu` avance d'un tic à chaque tic, et tic − vu, que lisent la fin de pouls et le champ 50, ne bouge pas
function suspendreMorsures(monde) {
  if (monde.etatJ2.lieu.usureMorsure === undefined) return;
  const org = monde.organismes[1];
  if (org.epingleDabord[0] === 0) return;
  const liste = org.etat.intentions;
  for (let r = 0; r < liste.length; r++) {
    const t = liste[r];
    if (t.type === TYPE_MORSURE && t.vu !== undefined && t.vu < monde.tic && suspendue(org, t.n)) t.vu++;
  }
}
// une autre épingle que `n` porte-t-elle « d'abord » ? L'usure de `n` attend alors (décision 154 g du J3)
function suspendue(org, n) {
  const dabord = org.epingleDabord[0];
  return dabord !== 0 && dabord !== n;
}
/**
 * (Décision 278 a et b du J3, lot T2b-28) L'épingle du joueur qui passe avant celle de rang r, par son numéro ; 0 sans elle. C'est celle qui porte « d'abord », sinon celle que le relevé de la seconde
 * (releverAttentes) a trouvée, tant qu'elle est posée. Le champ 50 la porte (OR_DABORD, négatif), et l'écran ne dit « passe d'abord » que d'elle : il le calculait de son côté, et le disait encore quand ce n'était plus vrai.
 */
export function passeAvant(org, r) {
  const dabord = org.epingleDabord[0], qui = dabord !== 0 ? dabord : org.etatJ2.attentes[r];
  return qui === 0 || qui === org.etat.intentions[r].n || rangEpingle(org, qui) < 0 ? 0 : qui;
}
// les pointes qui ont servi l'épingle de rang r pendant le dernier pouls
function servieDe(org, r) { const S = org.serviesEpingles; let n = 0; for (let c = 0; c < SERVIES_CASES; c++) n += S[SERVIES_LARGEUR * c + r + 1]; return n; }
/**
 * (Décision 278 a) Une fois par seconde, après le compte : qui attend son tour, et derrière laquelle ; le compte de la seconde suivante attend pour elle, quelle que soit l'autre cause, une plaie ou un bras coupé : une épingle qui
 * n'est pas servie ne peut rien prouver. Le relevé vient après le compte, qui suit donc ce que l'écran a montré pendant cette seconde : aucune épingle ne s'éteint sous « passe d'abord ». Celle qui porte « d'abord » n'attend pas ; ni
 * (278 d) l'Appel arrivé par une part qui vit seule : sa tête est sur sa cible, et aucune de ses cellules ne la tient ; ni une Morsure, qui n'attire rien. Le joueur seul : Azur garde sa règle.
 */
function releverAttentes(monde, org, E) {
  const liste = org.etat.intentions, A = org.etatJ2.attentes, dabord = org.epingleDabord[0]; let plus = 0, qui = 0;
  for (let r = 0; r < liste.length; r++) { const n = servieDe(org, r); if (n > plus) { plus = n; qui = liste[r].n; } }
  for (let r = 0; r < liste.length; r++) {
    const t = liste[r], s = t.type === TYPE_RELIER || t.type === TYPE_ROUTE ? -1 : caseDe(E, t, monde.L), arrivee = s >= 0 && E.tete[s] === t.y * monde.L + t.x && org.tenuesEpingles[r] === 0;   // (sa case, un entier : lire dmin ici mettrait un nombre en boîte, S1-13)
    A[r] = !attire(monde, t) || t.n === dabord || arrivee || ATTENTE_FOIS * servieDe(org, r) >= plus ? 0 : qui;
  }
}

/**
 * Étape d'une fois par seconde : les épingles dont une cellule de l'organisme occupe la cible sont retirées (événement
 * intentionAtteinte, dans l'ordre des organismes puis des épingles), leur jeton redevient libre, et l'attrait est recalculé.
 * Sous le service relatif (S1) : une épingle Prendre est atteinte par ses cellules tenues, relevées au tic ≡ 0
 * (org.tenuesEpingles, tenue.js) ; puis dmin est relevé, le progrès de chaque épingle compté, les épingles usées retirées
 * (epingleUsee), et l'attrait refait chaque seconde.
 */
export function verifierIntentions(monde) {
  const { L } = monde, relatif = serviceRelatif(monde), usure = monde.etatJ2.lieu.usure | 0;
  for (let id = 1; id < monde.organismes.length; id++) {
    const org = monde.organismes[id], liste = org.etat.intentions;
    let retirees = 0;
    for (let a = 0; a < liste.length;) {
      const t = liste[a];
      // (S1, § 2.8 : une Route passe d'un jalon au suivant, et part au dernier)
      if (t.type === TYPE_ROUTE) {
        const r = avancerRoute(monde, org, a, relatif);
        retirees += r > 0 ? 1 : 0;
        if (r < 2) { a++; continue; }
        finir(monde, org, a);
        continue;
      }
      // (158 d et 164 f du J3 : un Relier s'ouvre et se tient, se refait ou tombe)
      if (t.type === TYPE_RELIER) {
        const r = avancerRelier(monde, org, a);
        retirees += r > 0 ? 1 : 0;
        if (r < 2) a++;
        continue;
      }
      // (une Morsure n'est jamais atteinte, un soin non plus : lot E4 du J3 ; ni Tenir : S1, § 2.7)
      if (t.type === TYPE_MORSURE || t.type === TYPE_SOIN || t.type === TYPE_TENIR || !(relatif && t.type === TYPE_GISEMENT ? prise(monde, org, a) : occupe(monde, org, t.y * L + t.x))) { a++; continue; }
      finir(monde, org, a); retirees++;
    }
    if (relatif) {
      if (releverDistances(monde, org) > 0) { user(monde, org, usure); if (appelDroit(monde)) refairePassages(monde, org); retirees = 1; }
      if (retirees > 0) { if (org.etat.visee < 0) { poserAttrait(monde, org); poserTetes(monde, org, 0); } else recalculerAttrait(monde, org); }
    } else if (retirees > 0) recalculerAttrait(monde, org);
  }
}
// l'épingle de rang a est atteinte : elle part, son jeton redevient libre
function finir(monde, org, a) {
  const t = org.etat.intentions[a];
  retirerEpingle(org, a);
  org.etat.jetons[jetonDans(org, PRIS)].etat = LIBRE;
  publier(monde, 'intentionAtteinte', { org: org.id, epingle: t.n, x: t.x, y: t.y });
}
// l'épingle Prendre de rang a est-elle prise ? (assez de cellules tenues ; hors de tout gisement, la cible occupée)
function prise(monde, org, a) {
  const t = org.etat.intentions[a], i = t.y * monde.L + t.x, g = monde.gisement[i];
  return g !== 0 ? org.tenuesEpingles[a] >= seuilTenue(monde, g) : occupe(monde, org, i);
}
// le progrès de chaque épingle de `org`, puis les usées (`usure` tics sans progrès ; 0 : aucune ne s'use, le compteur va)
// (décision 154 g du J3 : tant qu'une épingle porte « d'abord », le compteur des autres attend, comme sous une Poussée ; le
// sien va ; décision 278 a : de même tant qu'une autre reçoit bien plus qu'elles, releverAttentes)
function user(monde, org, usure) {
  const liste = org.etat.intentions, E = travailEpingles(monde, org.id), A = org.etatJ2.attentes;
  for (let r = 0; r < liste.length; r++) {
    const t = liste[r];
    // (158 d du J3 : le progrès d'un Relier, ses cellules poussées ; 164 f : tenu, il ne s'use plus ; T2b-1b : une plaie devant ses deux têtes, il attend)
    if (t.type === TYPE_RELIER) { if (t.tenu === 0) progresserRelier(org, r, pousseesDe(monde, org.id, t), pousseeVers(monde, org.id, t.n) || suspendue(org, t.n) || A[r] !== 0 || plaieDevant(monde, org.id, t) ? 0 : 10); }
    else if (t.type !== TYPE_TENIR && attire(monde, t)) progresser(E.dmin, caseDe(E, t, monde.L), org.meilleureDist, org.tenuesEpingles, org.meilleuresTenues, org.sansProgres, r, pousseeVers(monde, org.id, t.n) || suspendue(org, t.n) || A[r] !== 0 ? 0 : 10);
  }
  for (let r = 0; r < liste.length;) {
    const t = liste[r];
    if (usure === 0 || org.sansProgres[r] < usure) { r++; continue; }
    retirerEpingle(org, r);
    org.etat.jetons[jetonDans(org, PRIS)].etat = LIBRE;
    publier(monde, 'epingleUsee', { org: org.id, epingle: t.n, x: t.x, y: t.y });
  }
  if (org.id === 1) releverAttentes(monde, org, E);
}
