// PLASMODE v2 — la décision d'une rivale (cahier du jalon 2, § 3.10.8 ; lot R, tâches 3 et 4).
//
// Toutes les rivales décident au même tic, ≡ PHASE_RIVALES = 2 (mod 10) (décision 44 du directeur, § 0.9 ; étape 13,
// regles.js, par deciderRivales) : d'abord les échéances de chaque rivale, dans l'ordre des indices ; puis la décision de
// chacune, sur l'état figé (aucune action n'est appliquée avant que toutes aient décidé) ; puis leurs actions, dans
// l'ordre des indices. Pour une rivale r :
// 1. Les télégraphes de r dont tEffet est venu sont revalidés : valide, la commande part (par l'exécuteur de commandes.js,
//    au tic de la décision ; elle n'entre pas au journal : la rivale la redécide au rejeu) ; refusée, son refus est publié.
//    La décision du tic se prend donc sur le monde où cette commande est partie (contre-épreuve, N2).
// 2. Un cœur du joueur à merci de r : son sort suit sa formule propre (§ 3.10.6, sortDuCoeur), annoncé (sortAnnonce et
//    telegraphe de genre 7) et joué à tEffet si la merci tient encore. C'est la décision du tic.
// 3. Sinon, les candidats des types d'action ouverts (notions du lieu) : Appel de gisement, d'étendue et de flair,
//    Rétracter, Morsure, coupe étrangère, Poussée, cran ; U(a) = Σ_p w_p·clamp((g_p − a_p)/(b_p − a_p) ; 0 ; 1)·g_p − prix(a),
//    les g_p et le prix des estimateurs (estimateurs.js) ; elle agit si max U > 0, une action au plus ; départage par
//    (U décroissant, code du type, indice de cible). Morsure, Poussée et coupe étrangère sont télégraphiées : effet à
//    tEffet = tic + 60, épingle montrée d'ici là (telegraphe). La feuille (champ 25) reçoit les 5 g_p du meilleur candidat,
//    son genre (0 si elle n'agit pas), U et le prix.
// Elle ne lit que ses cellules révélées (revele[r]) et son propre état (estimateurs.js).
//
// Choix (signalés au directeur, docs/v2/j2/lot-r.md) :
// - Une rivale est un organisme vivant, non joueur, de la souche d'Azur (2) ou au drapeau etatJ2.rivale ; ses poids sont
//   ceux de sa souche (donnees.js ; la souche sauvage a des poids égaux).
// - Cibles d'étendue : les cellules libres, hors murs, hors de son territoire, voisines d'une cellule de r ou de son
//   territoire (le « bord ») ; les 8 qui ont le plus de cellules hors territoire à ≤ 6.
// - Morsure : les cellules vues du joueur au contact de r, les 8 plus proches (euclidiennes) de la cellule de cœur vue du
//   joueur la plus proche de r (4 à H ≤ −5, § 3.10.2) ; départage par indice.
// - Coupe étrangère : « Pont visible du joueur » se lit sur ce que la rivale voit (J2-12 e ; contre-épreuve, D1) : la passe
//   des structures du joueur porte sur tout son squelette, cellules cachées comprises, et n'est pas lue. Un Pont vu est un
//   morceau 8-connexe de cellules de coupe (points d'articulation, Tarjan) du graphe des cellules vues du joueur (8 voisines,
//   pas ouverts), dont la composante, privée de la cellule, garde une cellule vue d'un gisement révélé à r et non vide : la
//   définition du Pont des structures (« sa coupe isole au moins un gisement du reste de sa composante »), appliquée aux
//   cellules vues. La coupe le traverse en sa cellule la plus proche de r (puce de l'expert : le milieu ; la rivale coupe où
//   elle atteint), perpendiculaire à sa corde (de la plus petite à la plus grande cellule, par indice, du morceau et de ses
//   voisines vues), de ± 2 cellules ; elle est candidate si un bout est à ≤ 2 cellules de r ou dans son territoire
//   (acceptation, § 3.10.3). Les candidates sont les 32 plus proches du cœur vu, ou les 4 plus proches à H ≤ −5, prises
//   parmi les coupes acceptables (§ 3.10.2 ; contre-épreuve, D8).
// - Un télégraphe en attente d'un genre empêche un second du même genre ; une Poussée exige un jeton libre, un trésor S
//   ≥ 1 et aucune Poussée en cours.
// - L'« indice de cible » du départage est l'indice de la cellule visée (y·L + x) ; pour Rétracter, le numéro de la
//   structure ; pour un cran, sa valeur.
//
// Lot R1 du J3 (partie 2 § 2.1, § 2.5, § 2.7) : trois souches (Azur 2, Carmin 3, Lichen 4) ont leurs poids ; les
// adversaires d'une rivale sont le joueur et toutes les autres rivales vivantes (adversairesDe). Morsure et coupe
// étrangère sont candidates sur chacun, chacun avec ses 8 Morsures et ses 32 coupes (4 et 4 à H ≤ −5 envers le
// joueur : l'Humeur, envers l'organisme 1, ne restreint que les cibles du joueur ; entre rivales elle vaut 0) ; le sort
// d'un cœur à merci porte sur le premier adversaire, par numéro croissant, dont elle tient un cœur, avec g_P = 20 envers
// une rivale.
//
// Décision 162 (sprint S1, cahier du J3 § 0.44), dans un lieu qui donne `conduite: 1` (Premier contact) : le jeton de ce
// qu'elle a annoncé est réservé (a) ; ni étendue ni flair à CONDUITE.ecart cellules ou moins d'une de ses épingles (b) ; un
// flocon où il lui reste CONDUITE.bouchee ou moins redevient une cible, et, ses vivres (vivres) à CONDUITE.faim ou moins, un
// flocon vaut ce qu'il contient (c) ; une annonce refusée à son échéance publie `annonceTombee` (f). Sans la donnée, rien de
// tout cela ne joue. Décision 163 (f) : ses vivres se comptent à son cœur, comme l'objectif (traiter.js, vivresDuCoeur) ; ce que
// mange un lambeau tranché ne lui sert plus (forme d'avant : la réserve sous toutes ses cellules).
//
// Décision 171 (sprint S1, cahier du J3 § 0.53), sous la même donnée : trois Appels puis attendre ne gagnent plus. (a) La hâte : un autre
// organisme appelle sur un flocon de son côté (plus près d'un cœur d'elle que de l'endroit d'où il est parti) et elle en a moins de CONDUITE.sources sous
// le corps de son cœur : un flocon vaut pour elle ce qu'il contient, comme affamée. (c) L'Appel gardé : servie par CONDUITE.sources flocons ou
// plus, elle ne pose d'Appel que s'il lui en reste un autre de disponible. (b), rouvrir d'une coupe un bras fermé, a été écrite, mesurée sans
// effet et retirée (docs/v2/s1/lot-171.md). Décision 177 (§ 0.59) : tant qu'elle n'a pas CONDUITE.sources flocons de son côté, mangés ou appelés,
// un flocon de l'autre côté ne lui fait pas envie s'il en reste un du sien qui lui en fait.

import { facteurFront } from './front-commun.js';
import { DONNEES_RIVALES } from './donnees.js';
import { doubler } from './second-chemin.js';
import { memoireNeuve, noterGestes, tourner } from './roue.js';
import { estimer, estimerCandidat, preparerEstimateurs, nouveauCandidat, distanceRivale, GENRE_CRAN } from './estimateurs.js';
import { GENRES_INTENTION, ACTES_SORT } from '../trame-format.js';
import { publier } from '../monde.js';
import { notionOuverte, refuser } from '../commandes.js';
import { pousseeUtile } from '../poussee.js';
import { acteOuvert, assiegee, coeurCompte, soucheVisee } from '../traiter.js';
import { gisementRevele, tache } from '../sol.js';
import { jetonDans, LIBRE, TYPE_ETENDUE } from '../intention.js';
import { lireStructures } from '../structures/index.js';
import { invaliderEstimateurs } from './estimateurs.js';
import { REGLAGES } from '../parametres.js';
import { creerMonde, ORGANISMES_MAX } from '../monde.js';
import { hache } from '../alea.js';
import { installerRegles } from '../regles.js';
import { creerCorps, naitre, nouveauCoeur } from '../corps.js';
import { poserGisement } from '../sol.js';
import { appelerEpingle, dejaTenue, TYPE_GISEMENT } from '../intention.js';
import { estLichen, sousPacte, veineDuGue, areteDuSegment, reserveDuGue, ACTES_GUE, SEUIL_COUPE_GUE } from './lichen.js';
import { couperDuGue } from '../coupe.js';
import { suivreDernier } from '../coups.js';
import { proposerTroc, satisfactionOrganisme } from '../troc.js';
import { estColonie } from '../retenue.js';
import { candidatRaid, lancerRaid, avancerRaid, enRaid } from './carmin.js';

const G = GENRES_INTENTION, SEUILS = DONNEES_RIVALES.seuils, DELAI = DONNEES_RIVALES.telegraphe;
// (CANDIDATS_MAX : 128 pour un adversaire — le plafond du J2 —, plus 40 par adversaire de plus, ses 8 Morsures et ses 32
// coupes, lot R1 du J3 ; DEBUT_LIBRE : le début de la part de T.liste qui sert de liste de passage, inchangé)
const ADVERSAIRES_MAX = ORGANISMES_MAX - 1, DEBUT_LIBRE = 128;
/**
 * (Décision 162, sprint S1 ; un lieu qui donne `conduite: 1`) La conduite d'une rivale. `faim` : ses vivres (vivres), en S, sous
 * lesquels un flocon vaut pour elle ce qu'il contient ; `bouchee` : ce qu'il lui reste d'un flocon, en S, sous quoi elle va au reste ;
 * `ecart` : les cellules entre deux de ses épingles. (Décision 164 c) Coupée, elle a faim aussi : `perte`, ce qu'une baisse en une fois lui
 * prend au moins, en S (et plus de la moitié de ses vivres) ; `regain`, ce qu'elle doit regagner sur son plus bas pour ne plus l'avoir.
 * (Décision 171) `sources` : les flocons sous le corps de son cœur en dessous desquels un Appel de l'autre la presse, à partir desquels elle
 * garde un Appel ; `cote` : les cellules autour d'un flocon où une épingle l'appelle.
 */
export const CONDUITE = Object.freeze({ faim: 200, bouchee: 100, ecart: 6, perte: 100, regain: 100, sources: 2, cote: 3 });
const conduite = monde => monde.etatJ2.lieu.conduite === 1;
const CANDIDATS_MAX = 128 + 40 * (ADVERSAIRES_MAX - 1), MORSURES_MAX = 8, MORSURES_COEUR = 4, ETENDUES_MAX = 8, RETRACTER_MAX = 8, GISEMENTS_MAX = 32, TACHES_MAX = 32;
const COUPES_MAX = 32;
// la coupe du gué du Lichen (lot R3 du J3, partie 2 § 2.3) : la marque de sa ligne de télégraphe (acte, sans emploi pour
// une coupe ordinaire, qui garde 0) ; coupe ou entaille (décision 104 a, lot R34b ; avant, ACTE_GUE = 1 seul)
const ACTE_GUE = ACTES_GUE.coupe, ACTE_GUE_ENTAILLE = ACTES_GUE.entaille;
const estActeGue = acte => acte === ACTE_GUE || acte === ACTE_GUE_ENTAILLE;
const POIDS = new Map();

// (décision 196, prototype) les ouvertures : les noms qu'un lieu peut donner, « tirage » compris, et la ligne de données d'un code
const SEL_OUVERTURE = 0x196A2, CENTRE = 1, TIEN = 2;
const LIGNES_OUVERTURE = DONNEES_RIVALES.ouvertures.map(o => ({ ...o, w: Float64Array.from(o.poids) }));
const RETENUES = DONNEES_RIVALES.retenues, TIREES = Object.keys(RETENUES);
export const OUVERTURES = Object.freeze([...TIREES, 'tirage', ...LIGNES_OUVERTURE.map(o => o.nom)]);
/** Le rang (à partir de 1) de l'ouverture `nom` à la graine `graine` ; « tirage » : selon la graine, sans prendre un nombre à la suite du monde. */
export function codeOuverture(nom, graine) {
  const n = nom === 'tirage' ? TIREES[hache(SEL_OUVERTURE, graine) % TIREES.length] : nom, ligne = Object.hasOwn(RETENUES, n) ? RETENUES[n] : n;
  return 1 + LIGNES_OUVERTURE.findIndex(o => o.nom === ligne);
}
// (décision 200, prototype) sous la roue, la ligne est celle de sa conduite (roue200.lignes, leurs noms ; '' : sa conduite d'origine) : 0 d'origine,
// 1 tu coupes, 2 tu vas à son coeur, 3 tu prends les flocons
const LIGNES_ROUE = ['', '', 'chezElleB', 'versToiC'];
const ouvertureDe = (monde, org) => {
  const c = monde.etatJ2.lieu.ouverture, M = org.etatJ2.roue;
  if (M !== undefined && M.conduite >= 1) { const nom = (monde.etatJ2.lieu.roue200.lignes ?? LIGNES_ROUE)[M.conduite]; if (nom !== '') for (const l of LIGNES_OUVERTURE) if (l.nom === nom) return l; }
  return c === undefined ? null : LIGNES_OUVERTURE[c - 1];
};

/** La phase (tic mod 10) où toutes les rivales décident (décision 44 du directeur, § 0.9). */
export const PHASE_RIVALES = 2;

// les souches qui ont leurs poids (partie 2 § 2.1 du J3) ; toute autre prend ceux de la souche sauvage
const SOUCHES = [DONNEES_RIVALES.azur, DONNEES_RIVALES.carmin, DONNEES_RIVALES.lichen, DONNEES_RIVALES.sauvage];

/** Les poids w_p de la rivale (Float64Array(5), ordre V, E, P, R, F), ceux de sa souche (2 Azur, 3 Carmin, 4 Lichen). */
export function poidsRivale(org) {
  const s = org.etatJ2.souche | 0;
  let w = POIDS.get(s);
  if (w) return w;
  let D = DONNEES_RIVALES.sauvage;
  for (let a = 0; a < SOUCHES.length; a++) if (SOUCHES[a].souche === s) { D = SOUCHES[a]; break; }
  const P = D.poids;
  w = Float64Array.of(P.voracite, P.expansion, P.prudence, P.rancune, P.flair);
  POIDS.set(s, w);
  return w;
}

/** U(a) = Σ_p w_p·clamp((g_p − a_p)/(b_p − a_p) ; 0 ; 1)·g_p − prix. */
export function utilite(g, w, prix) {
  let u = 0;
  for (let p = 0; p < 5; p++) {
    const a = SEUILS.a[p], b = SEUILS.b[p];
    let c = (g[p] - a) / (b - a); c = c < 0 ? 0 : c > 1 ? 1 : c;
    u += w[p] * c * g[p];
  }
  return u - prix;
}
// la même, écrite dans le candidat (c.U, depuis c.prix) : rien n'est rendu, rien n'est mis en boîte (D9r)
function utiliteDans(c, g, w) {
  let u = 0;
  for (let p = 0; p < 5; p++) {
    const a = SEUILS.a[p], b = SEUILS.b[p];
    let k = (g[p] - a) / (b - a); k = k < 0 ? 0 : k > 1 ? 1 : k;
    u += w[p] * k * g[p];
  }
  c.U = u - c.prix;
}

/** L'organisme o est-il une rivale vivante ? */
export function estRivale(monde, o) {
  const org = monde.organismes[o];
  return !!org && org.n > 0 && !org.joueur && !!org.etatJ2 && ((org.etatJ2.souche | 0) === DONNEES_RIVALES.azur.souche || org.etatJ2.rivale === true);
}

/** Le meilleur candidat de liste[0..n) par (U décroissant, genre, rang) ; -1 si aucun n'a U > 0. */
export function choisirCandidat(liste, n) {
  let b = -1;
  for (let a = 0; a < n; a++) {
    const c = liste[a];
    if (!(c.U > 0)) continue;
    if (b < 0) { b = a; continue; }
    const d = liste[b];
    if (c.U > d.U || (c.U === d.U && (c.genre < d.genre || (c.genre === d.genre && c.rang < d.rang)))) b = a;
  }
  return b;
}

// tableaux de travail (alloués au premier appel : la chauffe)
function travail(monde) {
  let T = monde.travail.rivale;
  if (T) return T;
  const N = monde.N;
  T = monde.travail.rivale = {
    candidats: Array.from({ length: CANDIDATS_MAX }, nouveauCandidat), n: 0, essai: nouveauCandidat(), g: new Float64Array(5), appeles: new Int32Array(3), manges: new Int32Array(3), perdus: new Int32Array(3), adv: new Int32Array(ORGANISMES_MAX + 1),
    marque: new Uint8Array(N), liste: new Int32Array(N), cle: new Float64Array(N),
    structsR: [], t: { cx: 0, cy: 0, rayon: 0, classe: 0 }, gs: new Float64Array(3),
    // Ponts vus (coupe étrangère) : Tarjan itératif sur les cellules vues du joueur, puis les morceaux de cellules de coupe
    disc: new Int32Array(N), bas: new Int32Array(N), pere: new Int32Array(N), dir: new Uint8Array(N), pile: new Int32Array(N),
    vus: new Int32Array(N), coupe: new Uint8Array(N), morceau: new Int32Array(N),
    pMi: new Int32Array(N), pX0: new Int32Array(N), pY0: new Int32Array(N), pX1: new Int32Array(N), pY1: new Int32Array(N),
    // commandes jouées par la décision (une de chaque type, remplie à chaque fois : aucun objet créé au tic)
    cAppeler: { type: 'appeler', org: 0, x: 0, y: 0, typeAppel: 'gisement' },
    cDeplacer: { type: 'deplacerCoeur', org: 0, coeur: 0, x: 0, y: 0 },
    cRendre: { type: 'rendre', org: 0, structure: null },
    cRegler: { type: 'regler', org: 0, parametre: 'cran', valeur: 0 },
    cMordre: { type: 'mordre', org: 0, cible: 0, x: 0, y: 0 },
    cPousser: { type: 'pousser', org: 0, epingle: 0 },
    cCouper: { type: 'couper', org: 0, x0: 0, y0: 0, x1: 0, y1: 0, cible: 0 },
    cTraiter: { type: 'traiter', org: 0, cible: 0, acte: 'devorer' },
    // (lot R6, décision 116 b) la Retenue dynamique d'Azur
    cRetenue: { type: 'retenue', org: 0, gisement: 0, cran: 0 },
    // le choix de chaque rivale, pris sur l'état figé et appliqué ensuite (deciderRivales ; décision 44)
    choix: Array.from({ length: ORGANISMES_MAX + 1 }, () => ({ genre: 0, sort: 0, actif: 0, cible: -1, x: -1, y: -1, x1: -1, y1: -1, acte: 0, id: null })),
  };
  return T;
}

/** Les candidats du dernier calcul (candidatsRivale) : un tableau dont les n premiers sont valides. */
export function listeCandidats(monde) { return travail(monde).candidats; }

// ajoute un candidat (rend-le pour le compléter) ; null si la liste est pleine
function ajouter(T, genre, cible, x, y, rang) {
  if (T.n >= CANDIDATS_MAX) return null;
  const c = T.candidats[T.n++];
  c.genre = genre; c.cible = cible; c.x = x; c.y = y; c.x1 = -1; c.y1 = -1; c.valeur = 0; c.cellules = null; c.n = 0; c.rang = rang; c.U = 0; c.prix = 0;
  return c;
}

const enAttente = (org, genre) => { const t = org.etatJ2.telegraphes; for (let a = 0; a < t.length; a++) if (t[a].genre === genre) return true; return false; };
const ouvert = (monde, i, d) => (monde.mur[i + monde.pasX[d]] | monde.mur[i + monde.pasY[d]]) === 0;

// insère i (clé k) dans les m meilleurs de liste[0..n) par (clé croissante, indice) ; rend le nouveau n
function garder(liste, cle, n, m, i, k) {
  let p = n < m ? n : m - 1;
  if (n >= m && (k > cle[p] || (k === cle[p] && i > liste[p]))) return n;
  while (p > 0 && (k < cle[p - 1] || (k === cle[p - 1] && i < liste[p - 1]))) { liste[p] = liste[p - 1]; cle[p] = cle[p - 1]; p--; }
  liste[p] = i; cle[p] = k;
  return n < m ? n + 1 : n;
}

// la cellule de cœur vue du joueur q la plus proche de r (par d_r ; départage par indice), -1 sans cœur vu
function coeurVu(monde, org, q) {
  const cs = monde.organismes[q].etat.coeurs, revele = org.revele;
  let best = -1, bd = Infinity;
  for (let k = 0; k < cs.length; k++) {
    const i = cs[k].cellule; if (i < 0 || revele[i] === 0 || monde.proprio[i] !== q) continue;
    const d = distanceRivale(monde, i);
    if (d < bd || (d === bd && i < best) || best < 0) { best = i; bd = d; }
  }
  return best;
}

/**
 * Les adversaires de la rivale r (partie 2 § 2.5 du J3) : le joueur (organisme 1) et toutes les autres rivales vivantes,
 * par numéro croissant ; un organisme mort, ou vivant sans être ni le joueur ni une rivale, n'en est pas un. Pour une
 * rivale à la place de l'organisme 1 (duelMiroir à deux rivales, lot R du J2), l'autre rivale. `sortie` (Int32Array de
 * ORGANISMES_MAX + 1 au moins) reçoit leurs numéros ; rend leur nombre. Sans allocation.
 */
export function adversairesDe(monde, r, sortie) {
  const O = monde.organismes;
  let n = 0;
  for (let q = 1; q < O.length; q++) {
    if (q === r || O[q].n === 0) continue;
    if (q === 1 || estRivale(monde, q)) sortie[n++] = q;
  }
  return n;
}

// l'Humeur de la rivale org envers l'adversaire q : son Humeur (envers l'organisme 1) pour le joueur, 0 entre rivales
// (partie 2 § 2.7 du J3)
const humeurEnvers = (org, q) => (q === 1 && org.humeur ? org.humeur[0] : 0);

/**
 * Calcule les candidats de la rivale o (et leur U) : rend leur nombre ; la liste est listeCandidats(monde). d_r est
 * calculée pour l'occasion (sa session est fermée au retour : estimateurs.js).
 */
export function candidatsRivale(monde, o) {
  const n = calculerCandidats(monde, o);
  invaliderEstimateurs(monde);
  return n;
}

/**
 * La riposte (docs/v2/s1/SPEC.md § 2.10) : tant que la souche visée par l'objectif est assiégée (traiter.js), l'utilité de
 * chacun de ses candidats Appel dont la cible est une cellule d'un gisement non vide où le joueur a au moins une cellule
 * est multipliée par riposte10 / 10, si elle est positive. La cible se lit à chaque décision sur la carte : aucun état.
 */
function riposter(monde, org, T) {
  if (org.etatJ2.souche !== soucheVisee(monde) || !assiegee(monde, org)) return;
  const facteur = monde.etatJ2.lieu.riposte10 / 10, Gs = monde.etat.gisements;
  for (let a = 0; a < T.n; a++) {
    const c = T.candidats[a];
    if ((c.genre !== G.appelGisement && c.genre !== G.appelEtendue && c.genre !== G.appelFlair) || !(c.U > 0)) continue;
    const g = monde.gisement[c.y * monde.L + c.x];
    if (g !== 0 && Gs[g].reste > 0 && tient(monde, Gs[g], 1)) c.U *= facteur;
  }
}

// les candidats de o ; laisse ouverte la session de d_r (la décision la ferme)
function calculerCandidats(monde, o) {
  const T = travail(monde), org = monde.organismes[o], O = ouvertureDe(monde, org);   // (décision 196, prototype)
  const L = monde.L, E = org.etat, w = O === null ? poidsRivale(org) : O.w, g = T.g;
  T.n = 0; T.appeles.fill(0); T.manges.fill(0); T.perdus.fill(0);
  preparerEstimateurs(monde, o);
  // (décision 162 a : dans un lieu à `conduite`, le jeton de ce qu'elle a annoncé est réservé)
  const reglee = conduite(monde), corps = reglee ? corpsMoinsNourri(monde, org) : 0, faim = reglee && affamee(org, vivresDe(monde, org, corps));
  // (décision 104 b, lot R34b : le Lichen d'un lieu à gué garde un jeton pour la garde ; toute autre rivale, forme d'avant :
  // « const libre = jetonDans(org, LIBRE) >= 0 »)
  const libre = reserveDuGue(monde, org) > 0 ? jetonsDisponibles(org) > 1 : reglee ? jetonsDisponibles(org) > 0 : jetonDans(org, LIBRE) >= 0;
  const revele = org.revele, adv = T.adv, nAdv = adversairesDe(monde, o, adv);
  const { proprio, mur, territoire, voisin } = monde;
  // (lot R7, partie 2 § 3.5 : sous Pacte avec le joueur, ni Morsure ni coupe étrangère sur lui, ni Appel de gisement sur un
  // gisement où il a une cellule)
  const pacte = sousPacte(monde, o);
  // (décision 171 c : servie, elle garde un Appel de côté pour une riposte)
  const garde = reglee && !faim && jetonsDisponibles(org) < 2 && servie(monde, org, corps, O === null ? CONDUITE.sources : O.sources);
  let chezElle = 0;   // (décision 177) ses flocons, mangés ou appelés
  // Appels
  if (libre && !garde && notionOuverte(monde, 'appel')) {
    const Gs = monde.etat.gisements, I = E.intentions;
    let ng = 0;
    for (let k = 1; k < Gs.length && ng < GISEMENTS_MAX; k++) {
      const f = Gs[k];
      if (f.epuise || !gisementRevele(monde, k, org) || !(f.reste > 0)) continue;
      let pris = false;
      for (let a = 0; a < I.length; a++) if (monde.gisement[I[a].y * L + I[a].x] === k) { pris = true; break; }
      const mange = reglee ? sousElle(monde, f, o, corps) > CONDUITE.bouchee : tient(monde, f, o);
      if (reglee && (pris || mange) && deSonCote(monde, org, f.x, f.y)) chezElle++;
      if (O !== null) noterVoeu(monde, org, T, k, f.x, f.y, pris, mange);
      if (pris || mange || (pacte && tient(monde, f, 1))) continue;
      // (décision 162 c) elle y mange encore un peu, ou plus : sa cellule pleine la plus proche du centre, hors de son corps
      // (décision 179) sauf si elle tient déjà le flocon : l'Appel y serait atteint au tic où il est posé, et elle le reposerait chaque seconde
      if (reglee && tient(monde, f, o)) {
        const v = resteDe(monde, f, o); if (v < 0 || distanceRivale(monde, v) === Infinity || dejaTenue(monde, org, v % L, (v - v % L) / L, TYPE_GISEMENT)) continue;
        ajouter(T, G.appelGisement, k, v % L, (v - v % L) / L, v); ng++;
        continue;
      }
      const i = f.y * L + f.x; if (mur[i] || distanceRivale(monde, i) === Infinity) continue;
      ajouter(T, G.appelGisement, k, f.x, f.y, i); ng++;
    }
    // étendue : le bord, les 8 meilleures par cellules hors territoire (clé : −compte)
    const liste = T.liste, cle = T.cle, marque = T.marque, ol = org.liste, on = org.n;
    let nb = 0, nm = 0;
    for (let a = 0; a < on; a++) {
      const i = ol[a];
      for (let d = 0; d < 8; d++) {
        const j = i + voisin[d];
        if (marque[j] || mur[j] || proprio[j] !== 0 || territoire[j] === o || !ouvert(monde, i, d)) continue;
        marque[j] = 1; T.liste[DEBUT_LIBRE + nm++] = j;
      }
    }
    for (let a = 0; a < nm; a++) {
      const j = T.liste[DEBUT_LIBRE + a]; marque[j] = 0;
      const x = j % L, y = (j - x) / L;
      nb = garder(liste, cle, nb, ETENDUES_MAX, j, -comptageHors(monde, o, x, y));
    }
    for (let a = 0; a < nb; a++) { const j = liste[a], x = j % L, y = (j - x) / L; if (!(reglee && dejaAppele(I, x, y))) ajouter(T, G.appelEtendue, j, x, y, j); }
    // flair : la tache de chaque gisement non révélé
    let nt = 0;
    const st = monde.etatJ2.sansTache;
    for (let k = 1; k < Gs.length && nt < TACHES_MAX; k++) {
      const f = Gs[k]; if (f.epuise || gisementRevele(monde, k, org) || st[k] === 1) continue;
      const t = tache(monde, k, T.t); if (t.cx < 1 || t.cy < 1 || t.cx >= L - 1 || t.cy >= monde.H - 1) continue;
      const i = t.cy * L + t.cx; if (mur[i] || distanceRivale(monde, i) === Infinity) continue;
      if (reglee && dejaAppele(I, t.cx, t.cy)) { if (deSonCote(monde, org, t.cx, t.cy)) chezElle++; if (O !== null) noterVoeu(monde, org, T, k, t.cx, t.cy, true, false); continue; }
      ajouter(T, G.appelFlair, k, t.cx, t.cy, i); nt++;
    }
  }
  // Morsure : cellules vues de chaque adversaire au contact de r (lot R1 du J3 : chaque adversaire, son Humeur à lui)
  // (le Lichen ne mord jamais : ses candidats Morsure sont retirés, et non rendus nuls par w_R = 0 ; partie 2 § 2.3, lot R3)
  if (nAdv > 0 && libre && !estLichen(org) && notionOuverte(monde, 'morsure') && !enAttente(org, G.morsure)) for (let b = 0; b < nAdv; b++) {
    if (pacte && adv[b] === 1) continue;
    const q = adv[b], H = humeurEnvers(org, q);
    const h = coeurVu(monde, org, q), hx = h % L, hy = (h - hx) / L, m = H <= -5 ? MORSURES_COEUR : MORSURES_MAX;
    const liste = T.liste, cle = T.cle, marque = T.marque, ol = org.liste, on = org.n;
    let n = 0, nv = 0;
    for (let a = 0; a < on; a++) {
      const i = ol[a];
      for (let d = 0; d < 8; d++) {
        const j = i + voisin[d];
        if (marque[j] || proprio[j] !== q || revele[j] === 0 || !ouvert(monde, i, d)) continue;
        marque[j] = 1; T.liste[DEBUT_LIBRE + nv++] = j;
      }
    }
    for (let a = 0; a < nv; a++) {
      const j = T.liste[DEBUT_LIBRE + a]; marque[j] = 0;
      const x = j % L, y = (j - x) / L, k = h < 0 ? 0 : (x - hx) * (x - hx) + (y - hy) * (y - hy);
      n = garder(liste, cle, n, m, j, k);
    }
    for (let a = 0; a < n; a++) { const j = liste[a], x = j % L; ajouter(T, G.morsure, q, x, (j - x) / L, j); }
  }
  // coupe étrangère : à travers chaque Pont vu de chaque adversaire (reconnu sur ses cellules vues), parmi les coupes
  // acceptables
  if (nAdv > 0 && libre && notionOuverte(monde, 'coupe') && !enAttente(org, G.coupeEtrangere)) for (let b = 0; b < nAdv; b++) {
    if (pacte && adv[b] === 1) continue;
    const q = adv[b], H = humeurEnvers(org, q);
    const np = pontsVus(monde, org, q, T), h = coeurVu(monde, org, q), hx = h % L, hy = (h - hx) / L;
    const liste = T.liste, cle = T.cle, m = H <= -5 ? MORSURES_COEUR : COUPES_MAX;
    let nc = 0;
    if (O !== null && O.traque && q === 1) traquer(monde, o, org, T, np, w, O);
    for (let p = 0; p < np; p++) {
      if (!acceptable(monde, o, T.pX0[p], T.pY0[p]) && !acceptable(monde, o, T.pX1[p], T.pY1[p])) continue;
      const mi = T.pMi[p], mx = mi % L, my = (mi - mx) / L, k = h < 0 ? 0 : (mx - hx) * (mx - hx) + (my - hy) * (my - hy);
      T.morceau[mi] = p;
      nc = garder(liste, cle, nc, m, mi, k);
    }
    for (let a = 0; a < nc; a++) {
      const mi = liste[a], p = T.morceau[mi];
      const cand = ajouter(T, G.coupeEtrangere, q, T.pX0[p], T.pY0[p], mi); if (!cand) break;
      cand.x1 = T.pX1[p]; cand.y1 = T.pY1[p];
    }
  }
  // Poussée : sur chacune de ses épingles d'Appel où elle ferait son chemin (182 d du J3 : la règle du joueur, refus compris ; pas d'annonce pour rien)
  if (libre && notionOuverte(monde, 'poussee') && !enAttente(org, G.poussee) && !pousseeEnCours(monde, o) && tresorS(org) >= 1) {
    const I = E.intentions;
    for (let a = 0; a < I.length; a++) if (pousseeUtile(monde, org, I[a])) ajouter(T, G.poussee, I[a].n, I[a].x, I[a].y, I[a].y * L + I[a].x);
  }
  // Rétracter : ses structures sans cœur (8 au plus)
  if (notionOuverte(monde, 'rendre') && org.structEtat) {
    const S = T.structsR, n = lireStructures(monde, org, S);
    let nr = 0;
    for (let s = 0; s < n && nr < RETRACTER_MAX; s++) {
      const P = S[s]; if (P.nCellules === 0 || porteCoeur(monde, org, P)) continue;
      const c = ajouter(T, G.retracter, P.numero, -1, -1, P.numero); if (!c) break;
      c.cellules = P.cellules; c.n = P.nCellules; c.id = P.id; nr++;
    }
  }
  // cran : chaque autre valeur, hors verrou
  if (notionOuverte(monde, 'cran') && monde.tic >= E.verrous.cran) {
    const Riso = rIso(monde, org, T);
    for (let a = 0; a < REGLAGES.cran.length; a++) {
      const v = REGLAGES.cran[a]; if (v === E.cran) continue;
      const c = ajouter(T, GENRE_CRAN, v, -1, -1, v); if (!c) break;
      c.valeur = Riso;
    }
  }
  for (let a = 0; a < T.n; a++) {
    const c = T.candidats[a]; estimerCandidat(monde, o, c, g);
    if (O !== null && c.genre === G.morsure) { c.prix *= O.prixMorsure; if (g[3] < O.rancune) g[3] = O.rancune; }
    utiliteDans(c, g, w); if (O !== null) valoirBras(c, g, O);
    // (décision 196, prototype) l'approche d'un bras à couper : ce que vaudrait la coupe, moins le chemin
    if (c.genre === G.appelEtendue && c.valeur > 0) c.U = c.valeur - c.prix;
  }
  // (décision 171 a) un Appel de l'autre sur un flocon de son côté la presse comme la faim
  const presse = reglee && !faim && !servie(monde, org, corps, CONDUITE.sources) && pressee(monde, org);
  if (reglee && (faim || presse)) affamer(monde, T);
  // (décision 196, prototype) ses premiers buts, tant qu'elle n'a pas faim et qu'on ne la presse pas chez elle
  if (O !== null && !faim && !presse) { ouvrir(monde, org, T, O); chezElle = CONDUITE.sources; }
  if (O !== null && O.reprend === true) reprendre(monde, org, T);
  // (décision 177) d'abord chez elle
  if (reglee && chezElle < CONDUITE.sources) dAbordChezElle(monde, org, T);
  // le raid de Carmin (lot R9, partie 2 § 2.8 ; carmin.js) : un candidat de genre 10, sa valeur la somme des estimateurs de
  // ses parts, son prix la somme de leurs prix
  if (T.n < CANDIDATS_MAX && candidatRaid(monde, o, T.candidats[T.n], g, jetonsDisponibles(org))) { const c = T.candidats[T.n++]; utiliteDans(c, g, w); }
  // le Front commun (J3-24, partie 2 § 2.6 ; lot R5) : U × 2 sur le joueur, × 0,25 sur une autre rivale ; l'Humeur n'y
  // entre pas
  if (monde.etatJ2.frontCommun.actif === 1) {
    // (lot R9 : le raid aussi, qui vise le joueur)
    for (let a = 0; a < T.n; a++) { const c = T.candidats[a]; if (c.genre === G.morsure || c.genre === G.coupeEtrangere) c.U *= facteurFront(monde, c.cible); else if (c.genre === G.raid) c.U *= facteurFront(monde, c.cible); }
  }
  // la riposte (sprint S1, § 2.10 ; seulement dans un lieu qui donne `riposte10`)
  if (monde.etatJ2.lieu.riposte10 !== undefined) riposter(monde, org, T);
  return T.n;
}

// 1 si le gisement g (0 : aucun) est révélé à org et non vide
function nourrie(monde, org, gis, g) { return g !== 0 && gisementRevele(monde, g, org) && gis[g].reste > 0 ? 1 : 0; }

/**
 * Les Ponts vus du joueur q par la rivale org (voir l'en-tête) : rend leur nombre p ; pour chacun, T.pMi[p] (sa cellule la
 * plus proche de r, par le d_r de ses voisines ; départage par indice) et le segment de coupe (T.pX0, pY0, pX1, pY1).
 * Ne lit que les cellules révélées à r, les murs et les gisements qu'elle connaît. Sans allocation.
 */
function pontsVus(monde, org, q, T) {
  const { L, proprio, voisin, gisement } = monde, revele = org.revele, Q = monde.organismes[q], ql = Q.liste, qn = Q.n;
  const disc = T.disc, bas = T.bas, pere = T.pere, dir = T.dir, pile = T.pile, vus = T.vus, coupe = T.coupe;
  const gis = monde.etat.gisements;
  // 1. Tarjan itératif (points d'articulation) ; vus[] : les cellules vues, dans l'ordre de leur découverte
  let nv = 0, temps = 0;
  for (let a = 0; a < qn; a++) { const i = ql[a]; if (revele[i] !== 0) disc[i] = 0; }
  for (let a = 0; a < qn; a++) {
    const r0 = ql[a]; if (revele[r0] === 0 || disc[r0] !== 0) continue;
    const debut = nv;
    let enfants = 0, sp = 0, nGis = 0;
    disc[r0] = bas[r0] = ++temps; pere[r0] = -1; dir[r0] = 0; coupe[r0] = 0; vus[nv++] = r0; pile[sp++] = r0;
    while (sp > 0) {
      const v = pile[sp - 1];
      if (dir[v] < 8) {
        const d = dir[v]++, w = v + voisin[d];
        if (proprio[w] !== q || revele[w] === 0 || !ouvert(monde, v, d)) continue;
        if (disc[w] === 0) {
          disc[w] = bas[w] = ++temps; pere[w] = v; dir[w] = 0; coupe[w] = 0; vus[nv++] = w; pile[sp++] = w;
          if (v === r0) enfants++;
        } else if (w !== pere[v] && disc[w] < bas[v]) bas[v] = disc[w];
        continue;
      }
      sp--;
      const u = pere[v];
      if (u >= 0) { if (bas[v] < bas[u]) bas[u] = bas[v]; if (u !== r0 && bas[v] >= disc[u]) coupe[u] = 1; }
    }
    if (enfants >= 2) coupe[r0] = 1;
    // une cellule de coupe compte si sa composante, privée d'elle, garde une cellule nourrie
    for (let b = debut; b < nv; b++) nGis += nourrie(monde, org, gis, gisement[vus[b]]);
    for (let b = debut; b < nv; b++) { const v = vus[b]; if (coupe[v] === 1 && nGis - nourrie(monde, org, gis, gisement[v]) <= 0) coupe[v] = 0; }
  }
  // 2. les morceaux 8-connexes de cellules de coupe ; chacun est un Pont vu
  let np = 0;
  for (let b = 0; b < nv; b++) {
    const s0 = vus[b]; if (coupe[s0] !== 1) continue;
    coupe[s0] = 2;
    let sp = 0, mi = -1, md = Infinity, lo = s0, hi = s0;
    pile[sp++] = s0;
    while (sp > 0) {
      const v = pile[--sp];
      // la cellule la plus proche de r (une cellule du joueur bloque d_r : sa distance est celle de sa voisine la plus proche)
      let dv = Infinity;
      for (let e = 0; e < 8; e++) { const x = distanceRivale(monde, v + voisin[e]); if (x < dv) dv = x; }
      if (mi < 0 || dv < md || (dv === md && v < mi)) { mi = v; md = dv; }
      for (let d = 0; d < 8; d++) {
        const w = v + voisin[d]; if (proprio[w] !== q || revele[w] === 0 || !ouvert(monde, v, d)) continue;
        if (w < lo) lo = w; if (w > hi) hi = w;
        if (coupe[w] === 1) { coupe[w] = 2; pile[sp++] = w; }
      }
      if (v < lo) lo = v; if (v > hi) hi = v;
    }
    // la corde : de la plus petite à la plus grande cellule (par indice) du morceau et de ses voisines vues
    const dx = (hi % L) - (lo % L), dy = ((hi - (hi % L)) / L) - ((lo - (lo % L)) / L), nn = Math.sqrt(dx * dx + dy * dy);
    if (!(nn > 0)) continue;
    const mx = mi % L, my = (mi - mx) / L, nx = -dy / nn, ny = dx / nn;
    T.pMi[np] = mi;
    T.pX0[np] = Math.round(mx - 2 * nx); T.pY0[np] = Math.round(my - 2 * ny);
    T.pX1[np] = Math.round(mx + 2 * nx); T.pY1[np] = Math.round(my + 2 * ny);
    np++;
  }
  for (let b = 0; b < nv; b++) { const v = vus[b]; coupe[v] = 0; disc[v] = 0; }
  return np;
}

// (décision 162 b) une de ses épingles à CONDUITE.ecart cellules ou moins de (x, y) ?
function dejaAppele(I, x, y) {
  for (let a = 0; a < I.length; a++) { const dx = I[a].x - x, dy = I[a].y - y; if (dx * dx + dy * dy <= CONDUITE.ecart * CONDUITE.ecart) return true; }
  return false;
}

/**
 * (Décisions 162 c et 164 c) Elle a faim (affamee) : l'Appel vers un flocon vu vaut tout ce qu'il contient, vers un flocon flairé la
 * valeur de sa classe (valeursTache), moins leur prix. L'estimation d'avant, à l'horizon de 10 pouls, ne comptait rien au-delà de 30
 * cellules : elle mourait de faim sans aller au flocon suivant, qu'elle connaissait.
 */
function affamer(monde, T) {
  const Gs = monde.etat.gisements, V = DONNEES_RIVALES.estimateurs.valeursTache;
  for (let a = 0; a < T.n; a++) {
    const c = T.candidats[a]; if (!(c.prix < Infinity)) continue;
    if (c.genre === G.appelGisement) c.U = Gs[c.cible].reste - c.prix;
    else if (c.genre === G.appelFlair) c.U = V[tache(monde, c.cible, T.t).classe] - c.prix;
  }
}

// (décision 171) a-t-elle CONDUITE.sources flocons ou plus sous le corps de son cœur, plus d'une bouchée à chacun ?
function servie(monde, org, corps, sources) {
  const Gs = monde.etat.gisements; let n = 0;
  for (let k = 1; k < Gs.length; k++) if (Gs[k].reste > 0 && sousElle(monde, Gs[k], org.id, corps) > CONDUITE.bouchee) n++;
  return n >= sources;
}
/**
 * (Décision 196, prototype) Le lieu d'un flocon vu ou flairé en (x, y), pour elle : 0 de son côté (deSonCote), 1 le riche hors de son côté, 2 un autre
 * du côté du joueur. Ce qu'elle sait de sa richesse est ce qu'elle sent (tache).
 */
function lieuDe(monde, org, T, k, x, y) { return deSonCote(monde, org, x, y) ? 0 : tache(monde, k, T.t).classe === 2 ? CENTRE : TIEN; }
// (décision 196, prototype) note le flocon k dans les comptes d'un vœu : appelé, mangé, ou vu sous le joueur
function noterVoeu(monde, org, T, k, x, y, pris, mange) {
  const l = lieuDe(monde, org, T, k, x, y);
  if (mange) T.manges[l]++; else if (vuAuJoueur(monde, org, monde.etat.gisements[k])) T.perdus[l]++;
  if (pris && !mange) T.appeles[l]++;
}
/**
 * (Décision 196, prototype) Le bras du joueur, vu et hors de portée de sa Lame, dont la coupe séparerait le plus de cellules : un Appel d'étendue à la
 * cellule libre la plus proche d'elle à deux cellules de lui. Sa valeur (c.valeur) est celle de la coupe ; aucune, si elle a déjà une épingle par là.
 */
const BRAS_MIN = 6;
function valoirBras(c, g, O) {
  if (O.lame === 0 || c.genre !== G.coupeEtrangere || c.cible !== 1 || g[1] < BRAS_MIN * DONNEES_RIVALES.estimateurs.e) return;
  const u = O.lame + g[1] - c.prix; if (u > c.U) c.U = u;
}
function traquer(monde, o, org, T, np, w, O) {
  const L = monde.L, c = T.essai, g = T.g; let m = -1, vm = 0;
  for (let p = 0; p < np; p++) {
    if (acceptable(monde, o, T.pX0[p], T.pY0[p]) || acceptable(monde, o, T.pX1[p], T.pY1[p])) continue;
    c.genre = G.coupeEtrangere; c.cible = 1; c.x = T.pX0[p]; c.y = T.pY0[p]; c.x1 = T.pX1[p]; c.y1 = T.pY1[p];
    estimerCandidat(monde, o, c, g); utiliteDans(c, g, w); valoirBras(c, g, O);
    if (c.U > vm) { vm = c.U; m = p; }
  }
  if (m < 0) return;
  const mi = T.pMi[m], x0 = mi % L, y0 = (mi - x0) / L; let i = -1, di = Infinity;
  if (dejaAppele(org.etat.intentions, x0, y0)) return;
  for (let y = y0 - 2; y <= y0 + 2; y++) for (let x = x0 - 2; x <= x0 + 2; x++) {
    if (x < 1 || y < 1 || x >= L - 1 || y >= monde.H - 1) continue;
    const j = y * L + x; if (monde.mur[j] || monde.proprio[j] !== 0) continue;
    const d = distanceRivale(monde, j); if (d < di) { di = d; i = j; }
  }
  if (i < 0) return;
  const k = ajouter(T, G.appelEtendue, i, i % L, (i - i % L) / L, i); if (k !== null) k.valeur = vm;
}
// (décision 196, prototype) voit-elle une cellule du joueur sur le flocon f ?
function vuAuJoueur(monde, org, f) {
  const { L, gisement, proprio } = monde, revele = org.revele, R = f.rayon;
  for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
    const X = f.x + dx, Y = f.y + dy; if (X < 1 || Y < 1 || X >= L - 1 || Y >= monde.H - 1) continue;
    const i = Y * L + X; if (gisement[i] === f.numero && revele[i] === 1 && proprio[i] === 1) return true;
  }
  return false;
}
/**
 * (Décision 196, prototype) L'ouverture : le premier de ses vœux qui n'est pas exaucé passe seul. Un flocon de ce lieu vaut tout ce qu'il contient, un
 * autre Appel attend. Un vœu à `attendre` garde la suite, et son second Appel (pour une Lame), jusqu'à ce qu'elle y mange ou y voie le joueur ; un vœu
 * qu'aucun flocon connu ne peut plus exaucer se passe. Tous exaucés : elle choisit comme avant, avec son penchant.
 */
function ouvrir(monde, org, T, O) {
  const Gs = monde.etat.gisements, V = DONNEES_RIVALES.estimateurs.valeursTache;
  for (let b = 0; b < O.voeux.length; b++) {
    const v = O.voeux[b], l = v.lieu, acquis = T.manges[l] + (v.malgre ? 0 : T.perdus[l]); let reste = false;
    if (acquis >= v.n) continue;
    for (let a = 0; a < T.n && !reste; a++) { const c = T.candidats[a]; reste = vaManger(c) && c.prix < Infinity && lieuDe(monde, org, T, c.cible, c.x, c.y) === l; }
    const appele = T.appeles[l] > 0 && (acquis + T.appeles[l] >= v.n || !reste);
    if (!appele && !reste) continue;
    if (appele && !v.attendre) continue;
    for (let a = 0; a < T.n; a++) {
      const c = T.candidats[a]; if (!(c.prix < Infinity)) continue;
      if (vaManger(c)) {
        if (!appele && lieuDe(monde, org, T, c.cible, c.x, c.y) === v.lieu) c.U = (c.genre === G.appelGisement ? Gs[c.cible].reste : V[tache(monde, c.cible, T.t).classe]) - c.prix;
        else c.U = 0;
      } else if (c.genre === G.appelEtendue && c.valeur === 0) c.U = 0;
    }
    return;
  }
  if (O.reste) for (let a = 0; a < T.n; a++) {
    const c = T.candidats[a]; if ((vaManger(c) && lieuDe(monde, org, T, c.cible, c.x, c.y) !== 0) || (c.genre === G.appelEtendue && c.valeur === 0)) c.U = 0;
  }
}
/** (Décision 200, prototype) Le flocon qu'elle veut reprendre : du centre ou de son côté, où elle voit le joueur, le plus proche de son cœur ; -1 sans aucun. */
function floconPris(monde, org, T) {
  const Gs = monde.etat.gisements; let m = -1, d = LOIN;
  for (let k = 1; k < Gs.length; k++) {
    const f = Gs[k]; if (!(f.reste > 0) || !gisementRevele(monde, k, org) || lieuDe(monde, org, T, k, f.x, f.y) === TIEN || !vuAuJoueur(monde, org, f)) continue;
    const e = loinDuCoeur(monde, org, f.x, f.y); if (e < d) { d = e; m = k; }
  }
  return m;
}
function reprendre(monde, org, T) {
  const k = floconPris(monde, org, T); if (k < 0) return;
  const f = monde.etat.gisements[k];
  for (let a = 0; a < T.n; a++) {
    const c = T.candidats[a]; if (!(c.prix < Infinity)) continue;
    if (c.genre === G.appelGisement) c.U = c.cible === k ? f.reste + 1000 - c.prix : 0;
    else if (c.genre === G.poussee && Math.abs(c.x - f.x) <= 4 && Math.abs(c.y - f.y) <= 4) c.U = 500 - c.prix;
  }
}
/** (Décision 200, prototype) Assise : elle pose Tenir sur le flocon le plus riche hors de celui de son cœur dès qu'elle y a une cellule. */
function tenirLeRiche(monde, org, T) {
  const I = org.etat.intentions, Gs = monde.etat.gisements, L = monde.L; for (let a = 0; a < I.length; a++) if (I[a].type === 6) return;
  if (jetonDans(org, LIBRE) < 0) return;
  for (let k = 1; k < Gs.length; k++) {
    const f = Gs[k]; if (!(f.reste > 0) || lieuDe(monde, org, T, k, f.x, f.y) !== CENTRE) continue;
    let m = -1, dm = LOIN;
    for (let dy = -f.rayon; dy <= f.rayon; dy++) for (let dx = -f.rayon; dx <= f.rayon; dx++) { const i = (f.y + dy) * L + f.x + dx, d = dx * dx + dy * dy; if (monde.gisement[i] === f.numero && monde.proprio[i] === org.id && d < dm) { dm = d; m = i; } }
    if (m >= 0) { executer(monde, { type: 'appeler', org: org.id, x: m % L, y: (m - m % L) / L, ordre: 'tenir' }); return; }
  }
}
// (décision 196, prototype) son cœur part vers le flocon de son côté qu'elle mange hors de celui où il est né, à la cellule d'elle la plus proche de son
// centre ; une fois, tant qu'il ne marche pas et qu'il n'est pas déjà sur un autre flocon
function demenager(monde, org, T) {
  const cs = org.etat.coeurs, Gs = monde.etat.gisements, L = monde.L; if (cs.length !== 1 || cs[0].deplacement.actif === 1) return;
  const ici = monde.gisement[cs[0].cellule], corps = monde.corps[cs[0].cellule], natal = org.etatJ2.lieuNatal ?? (org.etatJ2.lieuNatal = ici); if (ici !== 0 && ici !== natal) return;
  for (let k = 1; k < Gs.length; k++) {
    const f = Gs[k]; if (k === natal || !deSonCote(monde, org, f.x, f.y) || !(sousElle(monde, f, org.id, corps) > CONDUITE.bouchee)) continue;
    let m = -1, dm = Infinity;
    for (let dy = -f.rayon; dy <= f.rayon; dy++) for (let dx = -f.rayon; dx <= f.rayon; dx++) {
      const i = (f.y + dy) * L + f.x + dx, d = dx * dx + dy * dy; if (monde.gisement[i] === f.numero && monde.proprio[i] === org.id && monde.corps[i] === corps && d < dm) { dm = d; m = i; }
    }
    if (m < 0) continue;
    const c = T.cDeplacer; c.org = org.id; c.coeur = 0; c.x = m % L; c.y = (m - m % L) / L; executer(monde, c); return;
  }
}
// (décision 171 a) (x, y) est-il de son côté : plus près d'un de ses cœurs que de l'endroit d'où est parti le joueur, connu de tous ? Jamais où est
// son cœur à lui. Non sans départ (une partie sauvegardée avant la règle).
function deSonCote(monde, org, x, y) {
  const d = monde.etatJ2.lieu.departJoueur; if (d === undefined) return false;
  const ux = d.x - x, uy = d.y - y; return loinDuCoeur(monde, org, x, y) < ux * ux + uy * uy;
}
/**
 * (Décision 177, corrigée par 179) Elle n'a pas encore CONDUITE.sources flocons de son côté, mangés ou appelés : si l'un de ceux qui y restent, vu ou
 * flairé, lui fait envie, ceux de l'autre côté attendent. Elle appelle donc d'abord un flocon de son côté ; celui du centre vient souvent aussitôt après.
 */
function dAbordChezElle(monde, org, T) {
  let envie = false;
  for (let a = 0; a < T.n && !envie; a++) { const c = T.candidats[a]; envie = vaManger(c) && c.U > 0 && deSonCote(monde, org, c.x, c.y); }
  if (!envie) return;
  for (let a = 0; a < T.n; a++) { const c = T.candidats[a]; if (vaManger(c) && c.U > 0 && !deSonCote(monde, org, c.x, c.y)) c.U = 0; }
}
const vaManger = c => c.genre === G.appelGisement || c.genre === G.appelFlair;
// (décision 171 a) le joueur appelle-t-il sur un flocon de son côté à elle : à CONDUITE.cote cellules ou moins du flocon ? Elle ne lit que ce
// qu'elle a vu (J2-12 e) : l'épingle et le flocon. Une Morsure, un Tenir ou un Soin ne la pressent pas.
function pressee(monde, org) {
  const Gs = monde.etat.gisements, O = monde.organismes;
  for (let q = 1; q < O.length; q++) {
    if (!O[q] || !O[q].joueur || O[q].n === 0) continue;
    const I = O[q].etat.intentions;
    for (let a = 0; a < I.length; a++) {
      if (I[a].type > TYPE_ETENDUE || org.revele[I[a].y * monde.L + I[a].x] !== 1) continue;
      for (let k = 1; k < Gs.length; k++) {
        const f = Gs[k], dx = I[a].x - f.x, dy = I[a].y - f.y, R = f.rayon + CONDUITE.cote;
        if (f.reste > 0 && dx * dx + dy * dy <= R * R && gisementRevele(monde, k, org) && deSonCote(monde, org, f.x, f.y)) return true;
      }
    }
  }
  return false;
}
// le carré de la distance de (x, y) au cœur de org le plus proche, parmi ceux qui comptent (coeurCompte) ; LOIN sans aucun
const LOIN = 1 << 29;
function loinDuCoeur(monde, org, x, y) {
  const cs = org.etat.coeurs, L = monde.L; let m = LOIN;
  for (let h = 0; h < cs.length; h++) {
    if (!coeurCompte(cs, h)) continue;
    const c = cs[h].cellule, dx = c % L - x, dy = (c - c % L) / L - y, d = dx * dx + dy * dy; if (d < m) m = d;
  }
  return m;
}
/**
 * (Décisions 162 c et 163 f) Les vivres de org : la réserve sous le corps qui porte son cœur le moins nourri, tous gisements et
 * nutriments, en unités. Un lambeau tranché n'y compte pas.
 */
export function vivres(monde, org) { return vivresDe(monde, org, corpsMoinsNourri(monde, org)); }
function vivresDe(monde, org, corps) {
  const Gs = monde.etat.gisements; let s = 0;
  for (let k = 1; k < Gs.length; k++) if (Gs[k].reste > 0) s += sousElle(monde, Gs[k], org.id, corps);
  return s;
}

/** (Décisions 162 c et 164 c) org a-t-elle faim ? `v` : ses vivres (vivres) ; CONDUITE.faim ou moins, ou une coupe dont elle ne s'est pas remise. */
export function affamee(org, v) { return v <= CONDUITE.faim || org.etatJ2.faimCoupe.bas >= 0; }

/**
 * (Décision 164 c) Note les vivres `v` de ce tic dans `f` (org.etatJ2.faimCoupe : ses vivres du tic d'avant, son plus bas depuis la coupe, −1
 * sans) : une baisse en une fois de CONDUITE.perte S au moins et de plus de la moitié de ses vivres ouvre la faim ; CONDUITE.regain S
 * regagnés sur son plus bas la ferment.
 */
export function noterVivres(f, v) {
  const perte = f.avant - v;
  if (perte >= CONDUITE.perte && 2 * perte > f.avant) f.bas = v;
  else if (f.bas >= 0) f.bas = v >= f.bas + CONDUITE.regain ? -1 : Math.min(f.bas, v);
  f.avant = v;
}

/** (Décision 164 c) À chaque tic, sous `conduite: 1` : les vivres de chaque rivale, notés (noterVivres). */
export function suivreCoupes(monde) {
  if (!conduite(monde)) return;
  const O = monde.organismes;
  for (let o = 1; o < O.length; o++) if (estRivale(monde, o)) { noterVivres(O[o].etatJ2.faimCoupe, vivres(monde, O[o])); suivreDernier(monde, O[o]); }
}

// (décision 163 f) l'étiquette du corps qui porte le cœur vivant le moins nourri de org (le premier, à égalité) ; 0, toutes ses
// cellules, sans cœur vivant ou tant qu'aucune étiquette n'est posée (la règle du siège : traiter.js, assiegee)
function corpsMoinsNourri(monde, org) {
  const cs = org.etat.coeurs; let vu = false, corps = 0, moins = 0;
  for (let h = 0; h < cs.length; h++) {
    if (!coeurCompte(cs, h)) continue;
    const c = monde.corps[cs[h].cellule], v = vivresDe(monde, org, c);
    if (!vu || v < moins) { vu = true; corps = c; moins = v; }
  }
  return corps;
}

// (décisions 162 c et 163 f) la réserve du gisement f sous les cellules de o du corps `corps` (0 : tous) ; une cellule pas encore
// étiquetée compte
function sousElle(monde, f, o, corps) {
  const { L, gisement, proprio, reserve } = monde, etiquettes = monde.corps, R = f.rayon; let s = 0;
  for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
    const X = f.x + dx, Y = f.y + dy; if (X < 1 || Y < 1 || X >= L - 1 || Y >= monde.H - 1) continue;
    const i = Y * L + X; if (gisement[i] !== f.numero || proprio[i] !== o) continue;
    if (corps !== 0 && etiquettes[i] !== 0 && etiquettes[i] !== corps) continue;
    for (let k = 0; k < reserve.length; k++) s += reserve[k][i];
  }
  return s;
}
// (décision 162 c) la cellule de f encore pleine, hors du corps de o, la plus proche de son centre ; -1 sans aucune
function resteDe(monde, f, o) {
  const { L, gisement, proprio, reserve } = monde, R = f.rayon; let m = -1, dm = Infinity;
  for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
    const X = f.x + dx, Y = f.y + dy; if (X < 1 || Y < 1 || X >= L - 1 || Y >= monde.H - 1) continue;
    const i = Y * L + X, d = dx * dx + dy * dy; if (gisement[i] !== f.numero || proprio[i] === o || d >= dm) continue;
    let r = 0; for (let k = 0; k < reserve.length; k++) r += reserve[k][i];
    if (r > 0) { dm = d; m = i; }
  }
  return m;
}

// r a-t-elle une cellule sur le gisement f ?
function tient(monde, f, o) {
  const { L, gisement, proprio } = monde, R = f.rayon;
  for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
    const X = f.x + dx, Y = f.y + dy; if (X < 1 || Y < 1 || X >= L - 1 || Y >= monde.H - 1) continue;
    const i = Y * L + X; if (gisement[i] === f.numero && proprio[i] === o) return true;
  }
  return false;
}

// cellules à ≤ 6 de (x, y) hors des cellules et du territoire de o (le compte de l'Appel d'étendue)
function comptageHors(monde, o, x, y) {
  const { L, mur, proprio, territoire } = monde;
  let n = 0;
  for (let dy = -6; dy <= 6; dy++) for (let dx = -6; dx <= 6; dx++) {
    if (dx * dx + dy * dy > 36) continue;
    const X = x + dx, Y = y + dy; if (X < 1 || Y < 1 || X >= L - 1 || Y >= monde.H - 1) continue;
    const i = Y * L + X; if (mur[i] === 0 && proprio[i] !== o && territoire[i] !== o) n++;
  }
  return n;
}

// un bout de coupe est-il acceptable (≤ 2 cellules d'une cellule de r, ou dans son territoire) ?
function acceptable(monde, o, x, y) {
  if (x < 1 || y < 1 || x >= monde.L - 1 || y >= monde.H - 1) return false;
  const i = y * monde.L + x;
  return monde.territoire[i] === o || distanceRivale(monde, i) <= 2;
}

function pousseeEnCours(monde, o) {
  const P = monde.etatJ2.poussees;
  for (let a = 0; a < P.length; a++) if (P[a].org === o && P[a].fin > monde.tic) return true;
  return false;
}
function tresorS(org) {
  const cs = org.etat.coeurs; let s = 0;
  for (let k = 0; k < cs.length; k++) if (cs[k].tresor[0] > s) s = cs[k].tresor[0];
  return s;
}
function porteCoeur(monde, org, P) {
  const cs = org.etat.coeurs, c = P.cellules;
  for (let a = 0; a < P.nCellules; a++) for (let k = 0; k < cs.length; k++) if (cs[k].cellule === c[a]) return true;
  return false;
}
// R_iso = 10 × le débit des Ponts de r qui isolent un gisement (attributs de la passe des structures ; Choix)
function rIso(monde, org, T) {
  if (!org.structEtat) return 0;
  const S = T.structsR, n = lireStructures(monde, org, S);
  let s = 0;
  for (let a = 0; a < n; a++) { const P = S[a]; if (P.type === 'pont' && P.a.isole && P.a.flux > 0) s += P.a.flux; }
  return 10 * s;
}

/**
 * Le sort d'un cœur de l'adversaire q à merci de la rivale r (§ 3.10.6) : g_V = 0,75 × les cellules vues de q + son trésor S ;
 * g_R = la matière que q a prise à r dans le lieu (etatJ2.prise[q], par paire) ; g_P = 20 + 10·max(0 ; H), H l'Humeur de r envers le joueur si q
 * est le joueur, 0 si q est une rivale (partie 2 § 2.7 du J3). Elle dévore si w_V·g_V + w_R·g_R ≥ w_P·g_P.
 * `sortie` (Float64Array(3)) reçoit g_V, g_R, g_P ; rend 'devorer' ou 'epargner'.
 */
export function sortDuCoeur(monde, r, q, sortie) {
  const org = monde.organismes[r], Q = monde.organismes[q], w = poidsRivale(org), revele = org.revele, liste = Q.liste;
  // le Lichen épargne toujours, sans calcul (partie 2 § 2.3 ; lot R3) : g_V, g_R et g_P ne sont pas calculés (0)
  if (estLichen(org)) { sortie[0] = 0; sortie[1] = 0; sortie[2] = 0; return 'epargner'; }
  let vues = 0; for (let a = 0; a < Q.n; a++) vues += revele[liste[a]];
  let tresor = 0; const cs = Q.etat.coeurs; for (let k = 0; k < cs.length; k++) tresor += cs[k].tresor[0];
  const H = humeurEnvers(org, q);
  // (g_R : la prise de r à l'indice de q, décision 101 e du J3, lot R5 ; forme d'avant : « org.etatJ2.prise », un cumul)
  sortie[0] = 0.75 * vues + tresor; sortie[1] = org.etatJ2.prise[q]; sortie[2] = 20 + 10 * Math.max(0, H);
  return w[0] * sortie[0] + w[3] * sortie[1] >= w[2] * sortie[2] ? 'devorer' : 'epargner';
}

// la merci active d'un cœur de q tenue par r, ou null
function merciDe(monde, r, q) {
  const M = monde.etatJ2.mercis;
  for (let a = 0; a < M.length; a++) { const m = M[a]; if (m.org === q && m.attaquant === r && m.fin >= monde.tic) return m; }
  return null;
}

// (décision 104 b, lot R34b) les jetons libres de org que ses télégraphes en attente ne prendront pas à leur échéance :
// libres − (Morsures, Poussées et coupes étrangères en attente, la coupe du gué comprise)
function jetonsDisponibles(org) {
  const J = org.etat.jetons, t = org.etatJ2.telegraphes;
  let n = 0;
  for (let a = 0; a < J.length; a++) if (J[a].etat === LIBRE) n++;
  for (let a = 0; a < t.length; a++) { const g = t[a].genre; if (g === G.morsure || g === G.poussee || g === G.coupeEtrangere) n--; }
  return n;
}

// pose un télégraphe ; rend la ligne, ou null si les lignes sont pleines
function telegraphier(monde, org, genre, x, y, cible, x1, y1, acte) {
  const t = org.etatJ2.telegraphes;
  for (let a = 0; a < t.length; a++) {
    if (t[a].genre !== 0) continue;
    const l = t[a];
    l.genre = genre; l.x = x; l.y = y; l.cible = cible; l.tEffet = monde.tic + DELAI; l.x1 = x1; l.y1 = y1; l.acte = acte;
    publier(monde, 'telegraphe', { org: org.id, genre, x, y, cible, tEffet: l.tEffet });
    return l;
  }
  return null;
}
const vider = l => { l.genre = 0; l.x = -1; l.y = -1; l.cible = -1; l.tEffet = -1; l.x1 = -1; l.y1 = -1; l.acte = 0; };
const executer = (monde, c) => { const f = monde.executeurs[c.type]; if (f) f(monde, c); };

// revalide et joue les télégraphes venus à échéance (commandes prises des réserves de travail : aucun objet créé)
function echeances(monde, org, T) {
  const t = org.etatJ2.telegraphes;
  for (let a = 0; a < t.length; a++) {
    const l = t[a];
    if (l.genre === 0 || l.tEffet > monde.tic) continue;
    const genre = l.genre, x = l.x, y = l.y, cible = l.cible, x1 = l.x1, y1 = l.y1, acte = l.acte, deja = monde.evenements.length;
    vider(l);
    jouer(monde, org, T, genre, x, y, cible, x1, y1, acte);
    // (décision 162 f) ce qui est annoncé finit par une issue dite : refusée à son échéance, l'annonce est tombée
    if (conduite(monde) && genre !== G.sort && refuseDepuis(monde, deja, org.id)) publier(monde, 'annonceTombee', { org: org.id, x, y, genre });
  }
}
// un refus de o publié depuis le rang `deja` de la file du tic ?
function refuseDepuis(monde, deja, o) {
  const E = monde.evenements;
  for (let a = deja; a < E.length; a++) if (E[a].type === 'refus' && E[a].org === o) return true;
  return false;
}
// joue un télégraphe venu à échéance, revalidé
function jouer(monde, org, T, genre, x, y, cible, x1, y1, acte) {
  const t = org.etatJ2.telegraphes, o = org.id, L = monde.L;
  {
    if (genre === G.morsure) {
      const c = T.cMordre, i = y * L + x; c.org = o; c.cible = cible; c.x = x; c.y = y;
      // (lot R7 : une Morsure télégraphiée avant le Pacte, venue à échéance sous Pacte, est refusée « pacte en cours »)
      if (cible === 1 && sousPacte(monde, o)) { refuser(monde, c, o, 'pacte en cours'); return; }
      if (monde.proprio[i] !== cible || org.revele[i] === 0) { refuser(monde, c, o, 'cible invalide'); return; }
      if (jetonDans(org, LIBRE) < 0) { refuser(monde, c, o, 'aucun jeton'); return; }
      executer(monde, c);
    } else if (genre === G.poussee) {
      const c = T.cPousser; c.org = o; c.epingle = cible;
      let existe = false; const I = org.etat.intentions; for (let b = 0; b < I.length; b++) if (I[b].n === cible) { existe = true; break; }
      if (!existe) { refuser(monde, c, o, 'intention inconnue'); return; }
      executer(monde, c);
    } else if (genre === G.coupeEtrangere && estActeGue(acte)) {
      // la coupe du gué (lot R3) : une règle du lieu, sans acceptation ; sans jeton libre ou sans notion coupe, elle tombe
      // sans rien publier (partie 2 § 2.3). Elle passe par l'entrée propre couperDuGue (coupe.js), que la file des
      // commandes n'atteint pas, et ne marque pas la commande de travail (contre-r3.md, M1 et C3)
      const c = T.cCouper; c.org = o; c.x0 = x; c.y0 = y; c.x1 = x1; c.y1 = y1; c.cible = cible;
      if (jetonDans(org, LIBRE) < 0 || !notionOuverte(monde, 'coupe')) return;
      // (lot R7 : sous Pacte, la garde du gué est éteinte ; une coupe du gué télégraphiée avant le Pacte tombe de même,
      // sans rien publier)
      if (sousPacte(monde, o)) return;
      // (décision 104 a : la coupe, ou l'entaille de la seule arête visée, celle du milieu du segment)
      couperDuGue(monde, c, acte === ACTE_GUE_ENTAILLE ? areteDuSegment(monde, x, y, x1, y1) : -1);
    } else if (genre === G.coupeEtrangere) {
      const c = T.cCouper; c.org = o; c.x0 = x; c.y0 = y; c.x1 = x1; c.y1 = y1; c.cible = cible;
      // (lot R7 : une coupe télégraphiée avant le Pacte, venue à échéance sous Pacte, est refusée « pacte en cours »)
      if (cible === 1 && sousPacte(monde, o)) { refuser(monde, c, o, 'pacte en cours'); return; }
      preparerEstimateurs(monde, o);
      if (!acceptable(monde, o, x, y) && !acceptable(monde, o, x1, y1)) { refuser(monde, c, o, 'hors territoire'); return; }
      executer(monde, c);
    } else if (genre === G.sort) {
      const nom = acte === ACTES_SORT.devorer ? 'devorer' : 'epargner', c = T.cTraiter; c.org = o; c.cible = cible; c.acte = nom;
      const m = merciDe(monde, o, cible);
      if (m === null) { refuser(monde, c, o, 'pas à merci'); return; }
      if (nom === 'devorer') { executer(monde, c); return; }
      // (décision 61 : l'Épargner d'une rivale suit aussi les actes du lieu ; Dévorer passe par traiter, qui le vérifie)
      if (!acteOuvert(monde, 'epargner')) { refuser(monde, c, o, 'notion fermée'); return; }
      // Épargner décidé par la rivale : ses Morsures sur toi retirées (télégraphes compris), la merci levée ; ni Humeur ni
      // epargnee ne changent (§ 3.10.6)
      for (let b = 0; b < t.length; b++) if (t[b].genre === G.morsure && t[b].cible === cible) vider(t[b]);
      publier(monde, 'merciLeve', { org: cible, coeur: m.coeur, attaquant: o });
      m.org = 0; m.coeur = -1; m.fin = -1; m.attaquant = 0; m.compte = 0;
    }
  }
}

// écrit la feuille (champ 25) et la sortie
function ecrireFeuille(org, c, g, agit) {
  const F = org.etatJ2.feuille;
  for (let p = 0; p < 5; p++) F.g[p] = c ? g[p] : 0;
  F.genre = agit ? c.genre : 0; F.x = c ? c.x : -1; F.y = c ? c.y : -1; F.U = c ? c.U : 0; F.prix = c ? c.prix : 0;
}

// vide la ligne de sortie de 8 entiers à l'offset `off` (genre, x, y, cible, tEffet, x1, y1, acte)
function viderSortie(sortie, off) {
  if (sortie === null || sortie === undefined || sortie.length < off + 8) return;
  for (let a = 0; a < 8; a++) sortie[off + a] = 0;
  sortie[off + 4] = -1;
}
const ligneLibre = org => { const t = org.etatJ2.telegraphes; for (let a = 0; a < t.length; a++) if (t[a].genre === 0) return true; return false; };

/**
 * La décision de la seule rivale o, ses trois temps de suite (échéances, décision, action) ; l'action dans `sortie`
 * (Int32Array(8) : genre, x, y, cible, tEffet, x1, y1, acte) ; rend son genre (codes du champ 24, GENRE_CRAN pour un cran),
 * 0 : rien. (Les essais, la chauffe et l'outil de mesure ; dans le tic, deciderRivales.)
 */
export function deciderRivale(monde, o, sortie) {
  viderSortie(sortie, 0);
  if (!estRivale(monde, o)) return 0;
  const org = monde.organismes[o], T = travail(monde), ch = T.choix[o];
  // (lot R9 : le raid en cours avance d'abord, comme dans deciderRivales)
  if (org.etatJ2.raid.phase !== 0) avancerRaid(monde, o);
  try {
    echeances(monde, org, T);
    invaliderEstimateurs(monde);
    if (!estRivale(monde, o)) return 0;
    decider(monde, o, org, T, ch);
  } finally { invaliderEstimateurs(monde); }
  return appliquer(monde, org, ch, sortie, 0, T);
}

/**
 * Étape 13, aux tics ≡ PHASE_RIVALES (mod 10) : la décision de toutes les rivales (décision 44 du directeur) : (1) les
 * échéances de chaque rivale, dans l'ordre des indices ; (2) la décision de chacune sur l'état figé ; (3) les actions, dans
 * l'ordre des indices. `sortie` (Int32Array(8·(ORGANISMES_MAX + 1)), ou null) reçoit à l'offset 8·o l'action de la rivale
 * o. Rend le nombre de rivales qui agissent.
 */
export function deciderRivales(monde, sortie) {
  const O = monde.organismes, nO = O.length, T = travail(monde);
  for (let o = 1; o < nO; o++) viderSortie(sortie, 8 * o);
  // 0. le raid en cours de chaque rivale avance d'un pas (lot R9, partie 2 § 5.3, étape 16 : avancerRaid, puis la décision)
  for (let o = 1; o < nO; o++) if (estRivale(monde, o) && O[o].etatJ2.raid.phase !== 0) avancerRaid(monde, o);
  // 1. les échéances
  for (let o = 1; o < nO; o++) {
    if (!estRivale(monde, o)) continue;
    try { echeances(monde, O[o], T); } finally { invaliderEstimateurs(monde); }
  }
  // (décision 200, prototype) ce qu'elle retient du joueur, et le second chemin, qui passe avant ses Appels
  if (monde.etatJ2.lieu.roue200 !== undefined) for (let o = 1; o < nO; o++) if (estRivale(monde, o)) tournerRoue(monde, O[o]);
  // 2. les décisions, sur l'état figé
  for (let o = 1; o < nO; o++) {
    const ch = T.choix[o]; ch.actif = 0; ch.genre = 0; ch.sort = 0;
    if (!estRivale(monde, o)) continue;
    try { decider(monde, o, O[o], T, ch); } finally { invaliderEstimateurs(monde); }
    ch.actif = 1;
  }
  // 3. les actions, dans l'ordre des indices ; puis, hors du créneau d'action (lot R6), le Troc proposé (partie 2 § 3.3 ;
  // troc.js) et la Retenue dynamique d'Azur (décision 116 b), dans l'ordre des indices
  let n = 0;
  for (let o = 1; o < nO; o++) {
    const ch = T.choix[o];
    if (ch.actif === 0 || !estRivale(monde, o)) continue;
    if (appliquer(monde, O[o], ch, sortie, 8 * o, T) !== 0) n++;
  }
  for (let o = 1; o < nO; o++) if (T.choix[o].actif !== 0 && estRivale(monde, o) && ouvertureDe(monde, O[o])?.demenage) demenager(monde, O[o], T);
  for (let o = 1; o < nO; o++) if (T.choix[o].actif !== 0 && estRivale(monde, o) && ouvertureDe(monde, O[o])?.tient === true) tenirLeRiche(monde, O[o], T);
  const troc = notionOuverte(monde, 'troc');
  for (let o = 1; o < nO; o++) {
    if (T.choix[o].actif === 0 || !estRivale(monde, o)) continue;
    if (troc) proposerTroc(monde, o);
    retenueAzur(monde, O[o], T);
  }
  return n;
}

/** (Décision 200, prototype) Un pas de la roue de `org`, à chaque décision ; `second` : coupée deux fois, elle double son bras. */
function tournerRoue(monde, org) {
  const R = monde.etatJ2.lieu.roue200, E = org.etatJ2, M = E.roue ?? (E.roue = memoireNeuve());
  if (R.roue === 1) {
    noterGestes(monde, org, M, k => lieuDe(monde, org, travail(monde), k, monde.etat.gisements[k].x, monde.etat.gisements[k].y) !== TIEN, k => vuAuJoueur(monde, org, monde.etat.gisements[k]));
    tourner(monde, org, M); M.soude = R.soude === 1 && M.conduite === 1 ? 1 : 0;
    if (R.second === 1 && M.conduite === 1 && doubler(monde, org)) publier(monde, 'essaiDouble', { org: org.id });
    return;
  }
  if (R.soude === 1 && M.coupes.length >= (R.seuil ?? 2)) M.soude = 1;
  if (R.second === 1 && M.coupes.length >= (R.seuil ?? 2) && doubler(monde, org)) publier(monde, 'essaiDouble', { org: org.id });
}

/**
 * La Retenue dynamique d'Azur (décision 116 b du cahier du J3 ; décision 102 e ; partie 2 § 2.5) : Azur (souche 2) pille
 * (cran 2) si sa satisfaction en P (la moyenne sur ses cellules, troc.js) est < 0,5, récolte (cran 1) sinon, par la
 * commande `retenue`, hors de son créneau d'action, à l'acte II, notion retenue ouverte, sauf quand le lieu donne son cran
 * (rivales[].retenue, décision 16 : etatJ2.retenueLieu). **Choix** du lot R6 : à sa première décision du pouls (tic ≡
 * PHASE_RIVALES mod sa période, comme la garde du gué du Lichen), une commande au plus, sur la première colonie (par
 * numéro du lieu) révélée à Azur dont le cran diffère du cran voulu ; les autres suivent aux pouls suivants.
 */
function retenueAzur(monde, org, T) {
  const E = org.etatJ2, per = org.P.periodePouls | 0;
  if ((E.souche | 0) !== DONNEES_RIVALES.azur.souche || E.retenueLieu === true || (monde.etat.acte | 0) < 2 || monde.K < 2) return;
  if (per <= 0 || monde.tic % per !== PHASE_RIVALES || !notionOuverte(monde, 'retenue')) return;
  const voulu = satisfactionOrganisme(monde, org, 1) < 0.5 ? 2 : 1, nG = monde.etat.gisements.length, R = org.retenue;
  for (let g = 1; g < nG && g - 1 < R.length; g++) {
    if (!estColonie(monde, g) || !gisementRevele(monde, g, org) || R[g - 1] === voulu) continue;
    const c = T.cRetenue; c.org = org.id; c.gisement = g - 1; c.cran = voulu;
    executer(monde, c);
    return;
  }
}

// le segment de la coupe du gué (veineDuGue)
const SEGMENT_GUE = new Float64Array(4);

/**
 * La garde du gué (partie 2 § 2.3 ; lot R3) : si o est le Lichen, si le lieu pose un gué (monde.etatJ2.lieu.gue), hors
 * Pacte, à sa première décision du pouls (tic ≡ PHASE_RIVALES mod sa période), avec un jeton libre, la notion coupe
 * ouverte, aucune coupe déjà télégraphiée et une ligne de télégraphe libre : son choix est la coupe étrangère du gué sur
 * la veine de veineDuGue (acte ACTE_GUE), sa feuille dit son genre et son segment (g, U et prix à 0 : elle n'est pas
 * pesée). Rend vrai si elle prend le créneau ; sinon rien n'est écrit ni publié.
 */
function gardeDuGue(monde, o, org, T, ch) {
  if (!estLichen(org)) return false;
  const lieu = monde.etatJ2.lieu, gue = lieu !== undefined ? lieu.gue : undefined, per = org.P.periodePouls | 0;
  if (gue === undefined || gue === null || per <= 0 || monde.tic % per !== PHASE_RIVALES) return false;
  if (sousPacte(monde, o) || jetonDans(org, LIBRE) < 0 || !notionOuverte(monde, 'coupe') || enAttente(org, G.coupeEtrangere) || !ligneLibre(org)) return false;
  const S = SEGMENT_GUE, e = veineDuGue(monde, o, gue, S);
  if (e < 0) return false;
  // (décision 104 a : coupe si D ≥ 0,25·Dmax du joueur, entaille sinon ; décidé ici, sur le D de la décision)
  const acte = monde.D[e] >= SEUIL_COUPE_GUE * monde.organismes[1].P.Dmax ? ACTE_GUE : ACTE_GUE_ENTAILLE;
  ch.genre = G.coupeEtrangere; ch.sort = 0; ch.x = S[0]; ch.y = S[1]; ch.cible = 1; ch.x1 = S[2]; ch.y1 = S[3]; ch.acte = acte; ch.id = null;
  ecrireFeuille(org, null, T.g, false);
  const F = org.etatJ2.feuille; F.genre = G.coupeEtrangere; F.x = S[0]; F.y = S[1];
  return true;
}

// la décision de la rivale o, sans rien appliquer : remplit son choix `ch` (genre 0 : rien) et sa feuille
function decider(monde, o, org, T, ch) {
  ch.genre = 0; ch.sort = 0;
  // pendant le raid (t_A à t_A + 360 ; lot R9, partie 2 § 2.8), la décision de Carmin ne joue que le raid (avancerRaid) :
  // aucune autre action ; sa feuille dit le genre 10 et l'épingle du raid
  if (enRaid(org, monde.tic)) {
    ecrireFeuille(org, null, T.g, false);
    const F = org.etatJ2.feuille, R = org.etatJ2.raid; F.genre = G.raid; F.x = R.cibleX; F.y = R.cibleY;
    return;
  }
  // la garde du gué du Lichen (partie 2 § 2.3 ; lot R3) : à sa première décision du pouls, avant le sort et tout autre
  // candidat
  if (gardeDuGue(monde, o, org, T, ch)) return;
  // le sort d'un cœur à merci (si une ligne de télégraphe est libre pour l'annoncer) : la merci du premier adversaire,
  // par numéro croissant, dont elle tient un cœur (lot R1 du J3)
  const adv = T.adv, nAdv = adversairesDe(monde, o, adv);
  let q = 0, m = null;
  for (let b = 0; b < nAdv && m === null; b++) { m = merciDe(monde, o, adv[b]); if (m !== null) q = adv[b]; }
  // (décision 61 : le sort suit les actes du lieu ; l'acte de la formule fermé, l'autre le remplace s'il est ouvert ; aucun
  // des deux ouvert, aucun sort)
  // (le Lichen ne dévore jamais, lot R3 : Épargner fermé, il n'a aucun sort, et Dévorer ne le remplace pas)
  const ouvertD = m !== null && !estLichen(org) ? acteOuvert(monde, 'devorer') : false, ouvertE = m !== null ? acteOuvert(monde, 'epargner') : false;
  if (m !== null && (ouvertD || ouvertE) && !enAttente(org, G.sort) && ligneLibre(org)) {
    const formule = sortDuCoeur(monde, o, q, T.gs) === 'devorer' ? ACTES_SORT.devorer : ACTES_SORT.epargner;
    const acte = formule === ACTES_SORT.devorer ? (ouvertD ? ACTES_SORT.devorer : ACTES_SORT.epargner) : (ouvertE ? ACTES_SORT.epargner : ACTES_SORT.devorer);
    const i = m.coeur >= 0 && m.coeur < monde.organismes[q].etat.coeurs.length ? monde.organismes[q].etat.coeurs[m.coeur].cellule : -1;
    const x = i >= 0 ? i % monde.L : -1, y = i >= 0 ? (i - x) / monde.L : -1;
    ch.genre = G.sort; ch.sort = 1; ch.x = x; ch.y = y; ch.cible = q; ch.x1 = -1; ch.y1 = -1; ch.acte = acte; ch.id = null;
    return;
  }
  const n = calculerCandidats(monde, o), L = T.candidats;
  // le meilleur candidat, même sans U > 0, pour la feuille
  let best = -1;
  for (let a = 0; a < n; a++) {
    const c = L[a], d = best >= 0 ? L[best] : null;
    if (d === null || c.U > d.U || (c.U === d.U && (c.genre < d.genre || (c.genre === d.genre && c.rang < d.rang)))) best = a;
  }
  const choix = choisirCandidat(L, n), c = best >= 0 ? L[best] : null;
  if (c !== null) estimerCandidat(monde, o, c, T.g);
  ecrireFeuille(org, c, T.g, choix >= 0);
  if (choix < 0) return;
  const k = L[choix];
  ch.genre = k.genre; ch.x = k.x; ch.y = k.y; ch.cible = k.cible; ch.x1 = k.x1; ch.y1 = k.y1; ch.acte = 0; ch.id = k.id;
}

// applique le choix `ch` de la rivale org ; écrit sa ligne de sortie à l'offset `off` ; rend le genre (0 : rien)
function appliquer(monde, org, ch, sortie, off, T) {
  if (ch.genre === 0) return 0;
  if (ch.sort === 1) {
    const l = telegraphier(monde, org, G.sort, ch.x, ch.y, ch.cible, -1, -1, ch.acte);
    if (l === null) return 0;
    publier(monde, 'sortAnnonce', { org: org.id, acte: ch.acte === ACTES_SORT.devorer ? 'devorer' : 'epargner', cible: ch.cible, tEffet: l.tEffet });
    if (sortie !== null && sortie !== undefined && sortie.length >= off + 8) {
      sortie[off] = G.sort; sortie[off + 1] = ch.x; sortie[off + 2] = ch.y; sortie[off + 3] = ch.cible; sortie[off + 4] = l.tEffet; sortie[off + 7] = ch.acte;
    }
    if (enChauffe) JOUES.add(G.sort);
    return G.sort;
  }
  return agir(monde, org, ch, sortie, off, T);
}

// joue le choix k de la rivale org (un candidat, ou un choix de deciderRivales : genre, x, y, cible, x1, y1, id) : les
// Appels, Rétracter et le cran tout de suite ; Morsure, Poussée et coupe étrangère télégraphiées (effet à tEffet) ; rend le
// genre (0 si les lignes de télégraphe sont pleines) ; sa ligne de sortie à l'offset `off`
function agir(monde, org, k, sortie, off, T) {
  const o = org.id, ecrit = sortie !== null && sortie !== undefined && sortie.length >= off + 8;
  if (ecrit) { sortie[off] = k.genre; sortie[off + 1] = k.x; sortie[off + 2] = k.y; sortie[off + 3] = k.cible; sortie[off + 5] = k.x1; sortie[off + 6] = k.y1; }
  switch (k.genre) {
    case G.appelGisement: case G.appelEtendue: case G.appelFlair: {
      const c = T.cAppeler; c.org = o; c.x = k.x; c.y = k.y; c.typeAppel = k.genre === G.appelGisement ? 'gisement' : 'etendue';
      executer(monde, c); break;
    }
    case G.retracter: { const c = T.cRendre; c.org = o; c.structure = k.id; executer(monde, c); break; }
    // le raid (lot R9 ; carmin.js) : l'épingle et l'annonce ; s'il ne commence pas (épingle refusée), rien
    case G.raid: { if (!lancerRaid(monde, o)) { if (ecrit) sortie[off] = 0; return 0; } if (ecrit) sortie[off + 4] = monde.tic + DONNEES_RIVALES.raid.annonce; break; }
    case GENRE_CRAN: { const c = T.cRegler; c.org = o; c.valeur = k.cible; executer(monde, c); break; }
    case G.morsure: case G.poussee: case G.coupeEtrangere: {
      const l = telegraphier(monde, org, k.genre, k.x, k.y, k.cible, k.x1, k.y1, k.genre === G.coupeEtrangere && estActeGue(k.acte) ? k.acte : 0);
      if (l === null) { if (ecrit) sortie[off] = 0; return 0; }
      if (ecrit) sortie[off + 4] = l.tEffet;
      break;
    }
    default: break;
  }
  if (enChauffe) JOUES.add(k.genre);
  return k.genre;
}

// ---------------------------------------------------------------- chauffe (lot R, tâche 5)
// Une fois par processus, à l'installation des règles d'un monde qui a les structures (regles.js) : chaque genre de
// décision — Morsure, coupe étrangère, Poussée, flair, Rétracter, sort d'un cœur à merci — est joué sur un petit monde
// dessiné, jeté ensuite, jusqu'à son échéance, pour que le moteur compile la décision sur ces chemins. Rien n'en reste
// dans le monde réel (ses tableaux de travail sont créés à sa première décision).

let faite = false, enChauffe = false;
const JOUES = new Set();
const TOURS = 12;

/** Les genres joués par la chauffe de ce processus (vide avant elle). */
export function genresChauffes() { return [...JOUES]; }

function mondeChauffe(modele, notions, L = 60, H = 40) {
  const monde = creerMonde({ largeur: L, hauteur: H, graine: 1, nutriments: modele.K, dt: modele.dt, bruitLongueur: modele.bruitLongueur, notions });
  installerRegles(monde, { structures: false });
  const joueur = creerCorps(monde, { nom: 'joueur', joueur: true }), azur = creerCorps(monde, { nom: 'azur' });
  azur.etatJ2.souche = DONNEES_RIVALES.azur.souche; azur.etatJ2.rivale = true;
  return { monde, joueur, azur };
}
const remplir = (monde, org, x0, y0, x1, y1) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) naitre(monde, org, y * monde.L + x, 1); };
const coeur = (monde, org, x, y, tresor) => { const c = nouveauCoeur(monde.K); c.cellule = y * monde.L + x; c.tresor[0] = tresor; org.etat.coeurs.push(c); };
function liberer(org) { org.etat.intentions.length = 0; const J = org.etat.jetons; for (let a = 0; a < J.length; a++) { J[a].etat = LIBRE; J[a].fin = -1; J[a].x = -1; J[a].y = -1; J[a].type = 0; } }
// des décisions de 10 en 10 tics, jusqu'aux échéances
function tours(monde, o, s, avant) { for (let t = 0; t < TOURS * 6; t++) { monde.tic = 4 + 10 * t; if (avant) avant(t); deciderRivale(monde, o, s); monde.evenements.length = 0; } }

/** Chauffe la décision des rivales, une seule fois par processus (rend false ensuite). `modele` : le monde en installation. */
export function prechaufferRivales(modele) {
  if (faite) return false;
  faite = true; enChauffe = true;
  const s = new Int32Array(8);
  try {
    // Morsure
    { const { monde, joueur, azur } = mondeChauffe(modele, ['morsure']);
      remplir(monde, azur, 10, 10, 12, 12); remplir(monde, joueur, 13, 10, 13, 12); coeur(monde, joueur, 13, 11, 5);
      azur.etatJ2.prise[joueur.id] = 100; monde.contactN[11 * monde.L + 12] = 3; monde.phi[0][11 * monde.L + 12] = 1.3;
      tours(monde, azur.id, s, () => liberer(azur)); }
    // Poussée
    { const { monde, azur } = mondeChauffe(modele, ['poussee']);
      remplir(monde, azur, 5, 10, 9, 14); coeur(monde, azur, 7, 12, 10);
      poserGisement(monde, { x: 29, y: 12, rayon: 2, quantite: 10 });
      tours(monde, azur.id, s, () => { if (azur.etat.intentions.length === 0) { liberer(azur); appelerEpingle(monde, azur, 29, 12, TYPE_GISEMENT); } }); }
    // flair : trois riches cachés, Azur dans un couloir
    { const { monde, azur } = mondeChauffe(modele, ['appel'], 100, 40);
      for (let y = 1; y < 39; y++) if (y < 15 || y > 19) for (let x = 1; x < 30; x++) monde.mur[y * monde.L + x] = 1;
      remplir(monde, azur, 2, 15, 14, 19);
      // (les clés dans cet ordre, pas x puis y : un objet bâti x puis y ici partage sa forme cachée avec les objets que
      // lentilles.js remplit de nombres à virgule, et chaque redessin y mettait ensuite x et y en boîte — 243 octets
      // par redessin au lieu de 51, mesuré par tools/balayage-allocations.mjs --fenetres 400 --variantes aucun)
      for (const y of [14, 20, 26]) poserGisement(monde, { quantite: 300, rayon: 1, x: 50, y });
      tours(monde, azur.id, s, () => liberer(azur)); }
    // coupe étrangère et Rétracter : les Ponts vus (une branche du joueur finie sur un gisement), puis des candidats
    // dessinés, joués par agir puis à leur échéance
    { const { monde, joueur, azur } = mondeChauffe(modele, null);
      poserGisement(monde, { quantite: 50, rayon: 1, x: 25, y: 18 });
      remplir(monde, azur, 25, 20, 25, 20); remplir(monde, joueur, 20, 15, 30, 15); remplir(monde, joueur, 25, 16, 25, 18); coeur(monde, joueur, 20, 15, 5);
      for (let x = 20; x <= 30; x++) monde.territoire[17 * monde.L + x] = azur.id;
      azur.etatJ2.prise[joueur.id] = 10;
      const T = travail(monde), k = T.candidats[0], g = T.g, branche = Int32Array.of(20 * monde.L + 25);
      for (let t = 0; t < TOURS; t++) { monde.tic = 4 + 10 * t; liberer(azur); calculerCandidats(monde, azur.id); invaliderEstimateurs(monde); }
      for (let t = 0; t < TOURS; t++) {
        monde.tic = 4 + 60 * t; liberer(azur);
        k.genre = G.coupeEtrangere; k.cible = joueur.id; k.x = 25; k.y = 13; k.x1 = 25; k.y1 = 17; k.rang = 0; k.cellules = null; k.n = 0; k.id = null;
        k.prix = estimer(monde, azur.id, k, g); k.U = utilite(g, poidsRivale(azur), k.prix);
        agir(monde, azur, k, s, 0, T);
        k.genre = G.retracter; k.cible = 1; k.x = -1; k.y = -1; k.x1 = -1; k.y1 = -1; k.cellules = branche; k.n = 1; k.id = 'P1';
        k.prix = estimer(monde, azur.id, k, g); k.U = utilite(g, poidsRivale(azur), k.prix);
        agir(monde, azur, k, s, 0, T);
        monde.tic += 60; deciderRivale(monde, azur.id, s); monde.evenements.length = 0;
      } }
    // sort d'un cœur à merci : dévorer et épargner, puis merci levée avant l'effet
    for (const [n, tresor, H] of [[20, 25, 0], [4, 0, 2], [20, 25, 0]]) {
      const { monde, joueur, azur } = mondeChauffe(modele, null);
      remplir(monde, azur, 10, 10, 14, 14); remplir(monde, joueur, 15, 10, 15 + Math.ceil(n / 10) - 1, 10 + Math.min(n, 10) - 1);
      coeur(monde, joueur, 15, 10, tresor); azur.humeur[0] = H;
      const m = monde.etatJ2.mercis[0];
      for (let t = 0; t < TOURS; t++) {
        m.org = joueur.id; m.coeur = 0; m.attaquant = azur.id; m.fin = 4 + 120 * t + (H === 0 && tresor === 25 && t % 2 ? 30 : 180);
        monde.tic = 4 + 120 * t; deciderRivale(monde, azur.id, s);
        monde.tic += 60; deciderRivale(monde, azur.id, s); monde.evenements.length = 0;
      }
    }
  } finally { enChauffe = false; }
  return true;
}
