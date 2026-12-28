// PLASMODE v2 — ce que les Scriptés des lieux du J2 partagent (cahier du jalon 2, § 2.2 et § 4 ; lot L, tâche 5). Rien
// ici ne lit le monde : seulement la vue d'une trame (lecteur-trame.js) et la distance d'écran de ses cellules
// (vue-ecran.js, distancesCorps), et seulement des champs que l'écran montre (J2-52) : gisements révélés (7), taches (8),
// épingles (9), jetons (10), cœurs (11), délié (13), structures (15), propriétaire et territoire (3, 20), contact (21),
// observateur (26), mercis et cicatrices (28), structures des autres souches (32), pioche (30).
//
// Un Scripté décide sur la trame du tic 0 (la première publiée : ses commandes prennent effet au tic 1) et sur celle de
// chaque fin de pouls (tic ≡ 59 mod 60 : effet au tic ≡ 0 qui suit), et sur aucune autre.
//
// Les « événements » de sa chronique sont lus sur ce que l'écran montre, d'une décision à la suivante (la mémoire du
// Scripté garde ce qu'il a vu et ce qu'il a fait) :
// - intentionAtteinte : une épingle vue à la décision d'avant a disparu sans que le Scripté l'ait rappelée ni remplacée ;
// - coeurRepu : le bit repu du cœur (champ 11) passe à 1 ;
// - (sprint S1, lot S1-1e) le trait de service d'une épingle (champ 50, ce que l'écran en dessine : ressenti.js) : plein ou
//   « en attente », et « s'use dans N ». Là où la trame ne le porte pas (service « max », OR_SERVIE −1 ; aucune usure,
//   OR_RESTE −1), rien ne change ;
// - une structure (Boucle, Veine en déclin, Pont d'Azur) : sa ligne aux champs 15 ou 32.
import {
  GI_NUMERO, GI_X, GI_Y, GI_RESTE, GI_RESTE_INITIAL, GI_TENU_RAYON, GI_LARGEUR, GI_LIGNES, TA_NUMERO, TA_CX, TA_CY,
  TA_RAYON, TA_CLASSE, TA_LARGEUR, TA_LIGNES, EP_NUMERO, EP_X, EP_Y, EP_T0, EP_LARGEUR, EP_LIGNES, JE_LIBRES,
  JE_PREMIER, JE_X, JE_Y, JE_LARGEUR, JE_LIGNES, CO_REPU, JOUEUR, VIDE, TYPE_MORSURE, OR_ORDRE, OR_SERVIE, OR_SANS_PROGRES, OR_RESTE, OR_LARGEUR, tenuDe, rayonDe,
} from '../lecteur-trame.js';
import { LOIN } from '../vue-ecran.js';
import { SANS_PROGRES } from '../ressenti.js';

/** La période d'un pouls et le reste d'une fin de pouls (tic ≡ 59 mod 60). */
export const POULS = 60, FIN_DE_POULS = 59;
/** Les classes de quantité du J1 (§ 4) : petite sous 200 S, moyenne sous 1 000 S, riche au-delà. */
export const SEUILS_CLASSE = Object.freeze([200, 1000]);
/**
 * (S1-1e) Le carré de la distance (3 cellules) à laquelle une épingle est celle d'un Appel posé en (x, y) : à l'écran, le
 * doigt la pose à côté (± 12 px par axe, 2 cellules au plus sur chacun à l'échelle du téléphone cible).
 */
export const GESTE2 = 9;
/** Les codes de classe d'une tache (champ 8). */
export const PETITE = 0, MOYENNE = 1, RICHE = 2;

/** Le Scripté décide-t-il sur la trame de ce tic ? (tic 0 et fins de pouls) */
export const decide = tic => tic === 0 || tic % POULS === FIN_DE_POULS;

/** La classe (0, 1, 2) d'un gisement révélé, par sa quantité de départ (champ 7, reste initial) : celle que l'écran nomme. */
export const classeQuantite = q => (q < SEUILS_CLASSE[0] ? PETITE : q < SEUILS_CLASSE[1] ? MOYENNE : RICHE);

const dedans = (vue, x, y) => x >= 0 && y >= 0 && x < vue.W && y < vue.H;
const dansDisque = (x, y, cx, cy, r) => (x - cx) * (x - cx) + (y - cy) * (y - cy) <= r * r;

/** La distance d'écran (cinquièmes de cellule) de la cellule (x, y), LOIN hors de la maille. */
export function distanceA(vue, distances, x, y) {
  return dedans(vue, x, y) ? distances[y * vue.W + x] : LOIN;
}

/**
 * La distance d'écran (cinquièmes) d'une cellule bloquante (mur, cellule étrangère) : celle de sa voisine la plus proche,
 * plus un pas (5 droit, 7 en diagonale), comme la distance d'une rivale dans observer() ; LOIN si aucune voisine n'est
 * atteinte.
 */
export function distanceBloquee(vue, distances, x, y) {
  let d = LOIN;
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
    if (dx === 0 && dy === 0) continue;
    const u = x + dx, v = y + dy;
    if (!dedans(vue, u, v)) continue;
    const e = distances[v * vue.W + u];
    if (e < LOIN) { const n = e + (dx !== 0 && dy !== 0 ? 7 : 5); if (n < d) d = n; }
  }
  return d;
}

/** Les jetons libres (champ 10). */
export const jetonsLibres = vue => vue.jetons[JE_LIBRES];

/** Le disque (cx, cy, r) porte-t-il une épingle (champ 9), une cible en attente (champ 10) ou un Appel de `sortie` ? */
export function epingle(vue, cx, cy, r, sortie) {
  const E = vue.epingles, J = vue.jetons;
  for (let p = 0; p < EP_LIGNES; p++) {
    const b = p * EP_LARGEUR;
    if (E[b + EP_NUMERO] !== VIDE && dansDisque(E[b + EP_X], E[b + EP_Y], cx, cy, r)) return true;
  }
  for (let j = 0; j < JE_LIGNES; j++) {
    const b = JE_PREMIER + j * JE_LARGEUR;
    if (J[b + JE_X] >= 0 && dansDisque(J[b + JE_X], J[b + JE_Y], cx, cy, r)) return true;
  }
  for (let a = 0; a < sortie.length; a++) {
    const c = sortie[a];
    if ((c.type === 'appeler' || c.type === 'remplacer') && dansDisque(c.x, c.y, cx, cy, r)) return true;
  }
  return false;
}

/** La ligne (champ 7) du gisement révélé de numéro `numero` (numéro du lieu), ou -1. */
export function ligneGisement(vue, numero) {
  const G = vue.gisements;
  for (let r = 0; r < GI_LIGNES; r++) if (G[r * GI_LARGEUR + GI_NUMERO] === numero) return r;
  return -1;
}
/** Le gisement de la ligne r est-il tenu (8 cellules reliées au cœur, champ 7) ? */
export const tenu = (vue, r) => tenuDe(vue.gisements[r * GI_LARGEUR + GI_TENU_RAYON]) === 1;

/**
 * La ligne (champ 8) de la tache de classe `classe` dont le centre est le plus proche du corps (distance d'écran ; à
 * égalité, le plus petit numéro), ou -1. `libre` : seulement une tache non épinglée (épingle, attente ou `sortie`).
 */
export function tacheProche(vue, distances, classe, sortie, libre = true) {
  const T = vue.taches;
  let meilleure = -1, dMin = 0, nMin = 0;
  for (let r = 0; r < TA_LIGNES; r++) {
    const b = r * TA_LARGEUR, n = T[b + TA_NUMERO];
    if (n < 0 || T[b + TA_CLASSE] !== classe) continue;
    if (libre && epingle(vue, T[b + TA_CX], T[b + TA_CY], T[b + TA_RAYON], sortie)) continue;
    const d = distanceA(vue, distances, T[b + TA_CX], T[b + TA_CY]);
    if (meilleure < 0 || d < dMin || (d === dMin && n < nMin)) { meilleure = r; dMin = d; nMin = n; }
  }
  return meilleure;
}

/**
 * La ligne (champ 8) de la tache la plus riche non épinglée (classe la plus haute ; puis la plus proche ; puis le plus
 * petit numéro), ou -1.
 */
export function tacheLaPlusRiche(vue, distances, sortie) {
  for (let c = RICHE; c >= PETITE; c--) { const r = tacheProche(vue, distances, c, sortie, true); if (r >= 0) return r; }
  return -1;
}

/**
 * La ligne (champ 7) du gisement révélé le plus riche, non vide, non tenu et non épinglé : classe de quantité la plus haute, puis la plus grande quantité (reste), puis le plus petit numéro ; `exclu(x,
 * y)` écarte un centre (null : aucun). Rend -1 sans candidat.
 */
export function gisementLePlusRiche(vue, sortie, exclu = null) {
  const G = vue.gisements;
  let meilleur = -1, cM = 0, qM = 0, nM = 0;
  for (let r = 0; r < GI_LIGNES; r++) {
    const b = r * GI_LARGEUR, n = G[b + GI_NUMERO];
    if (n < 0 || !(G[b + GI_RESTE] > 0) || tenuDe(G[b + GI_TENU_RAYON]) === 1) continue;
    const x = G[b + GI_X], y = G[b + GI_Y];
    if (epingle(vue, x, y, rayonDe(G[b + GI_TENU_RAYON]), sortie)) continue;
    if (exclu !== null && exclu(x, y)) continue;
    const c = classeQuantite(G[b + GI_RESTE_INITIAL]), q = G[b + GI_RESTE];
    if (meilleur < 0 || c > cM || (c === cM && (q > qM || (q === qM && n < nM)))) { meilleur = r; cM = c; qM = q; nM = n; }
  }
  return meilleur;
}

/** Une mémoire neuve de suivi des épingles : `{ vues, levees, poses, usant }` (numéros vus à la décision d'avant, levés par
 * le Scripté, Appels posés à la décision d'avant ; (S1-1e) épingles vues en train de s'user, { n, x, y }). */
export const creerSuivi = () => ({ vues: new Int32Array(EP_LIGNES).fill(VIDE), levees: [], poses: 0, usant: [] });

/** (S1-1e) L'épingle de la ligne p (champ 9) montre-t-elle « s'use dans N » ? */
export function sUse(vue, p) {
  const O = vue.ordres, b = p * OR_LARGEUR;
  return O !== undefined && O[b + OR_SANS_PROGRES] >= SANS_PROGRES && O[b + OR_RESTE] >= 0;
}
/**
 * (S1-1e) L'épingle de la ligne p avance-t-elle : ni « en attente », ni « s'use dans N » ? (vrai sans trait de service : une
 * Morsure, ou le service « max »)
 */
export function enMarche(vue, p) {
  const O = vue.ordres, b = p * OR_LARGEUR;
  if (O === undefined || !(O[b + OR_ORDRE] > 0)) return true;
  return !sUse(vue, p) && (O[b + OR_ORDRE] === TYPE_MORSURE || O[b + OR_SERVIE] !== 0);
}
/**
 * (S1-1e) Les épingles usées depuis la décision d'avant, [{ n, x, y }] : vues en train de s'user, parties sans avoir été
 * levées par le Scripté. À lire avant suivreAtteintes, qui les compte aussi (leur jeton est revenu) et oublie les levées.
 */
export function useesDepuis(vue, suivi) {
  const E = vue.epingles, la = n => { for (let p = 0; p < EP_LIGNES; p++) if (E[p * EP_LARGEUR + EP_NUMERO] === n) return true; return false; };
  const parties = suivi.usant.filter(u => !la(u.n) && !suivi.levees.includes(u.n));
  suivi.usant = [];
  for (let p = 0; p < EP_LIGNES; p++) {
    const b = p * EP_LARGEUR;
    if (E[b + EP_NUMERO] !== VIDE && sUse(vue, p)) suivi.usant.push({ n: E[b + EP_NUMERO], x: E[b + EP_X], y: E[b + EP_Y] });
  }
  return parties;
}

/**
 * Les épingles atteintes depuis la décision d'avant (voir l'en-tête) : celles qui ont disparu sans avoir été levées par
 * le Scripté, plus les Appels posés à la décision d'avant qui n'ont laissé ni épingle neuve ni cible en attente (posés
 * puis atteints entre deux décisions). Met à jour le suivi ; rend leur nombre.
 */
export function suivreAtteintes(vue, suivi) {
  const E = vue.epingles, V = suivi.vues, J = vue.jetons;
  let atteintes = 0, neuves = 0, attentes = 0;
  for (let a = 0; a < EP_LIGNES; a++) {
    const n = V[a];
    if (n === VIDE) continue;
    let present = false;
    for (let p = 0; p < EP_LIGNES; p++) if (E[p * EP_LARGEUR + EP_NUMERO] === n) { present = true; break; }
    if (present) continue;
    const l = suivi.levees.indexOf(n);
    if (l >= 0) suivi.levees.splice(l, 1); else atteintes++;
  }
  for (let p = 0; p < EP_LIGNES; p++) {
    const n = E[p * EP_LARGEUR + EP_NUMERO];
    if (n === VIDE) continue;
    let vue0 = false;
    for (let a = 0; a < EP_LIGNES; a++) if (V[a] === n) { vue0 = true; break; }
    if (!vue0) neuves++;
  }
  for (let j = 0; j < JE_LIGNES; j++) if (J[JE_PREMIER + j * JE_LARGEUR + JE_X] >= 0) attentes++;
  if (suivi.poses > neuves + attentes) atteintes += suivi.poses - neuves - attentes;
  suivi.poses = 0;
  for (let p = 0; p < EP_LIGNES; p++) V[p] = E[p * EP_LARGEUR + EP_NUMERO];
  return atteintes;
}
/** À la fin d'une décision : compte les Appels posés (appeler, remplacer) de `sortie`, pour suivreAtteintes. */
export function finDecision(suivi, sortie) {
  let n = 0;
  for (let a = 0; a < sortie.length; a++) if (sortie[a].type === 'appeler' || sortie[a].type === 'remplacer') n++;
  suivi.poses = n;
  return sortie.length;
}
/** Note que le Scripté lève l'épingle `n` (rappeler, remplacer) : sa disparition ne sera pas une atteinte. */
export const lever = (suivi, n) => { suivi.levees.push(n); };

/** La ligne (champ 9) de l'épingle posée la plus ancienne (plus petit t0, puis plus petit numéro), ou -1. */
export function epingleLaPlusAncienne(vue) {
  const E = vue.epingles;
  let meilleure = -1, t0 = 0, nM = 0;
  for (let p = 0; p < EP_LIGNES; p++) {
    const b = p * EP_LARGEUR, n = E[b + EP_NUMERO];
    if (n === VIDE) continue;
    if (meilleure < 0 || E[b + EP_T0] < t0 || (E[b + EP_T0] === t0 && n < nM)) { meilleure = p; t0 = E[b + EP_T0]; nM = n; }
  }
  return meilleure;
}

/**
 * La ligne (champ 9) de l'épingle la plus proche du point (x, y) (distance euclidienne ; à égalité, plus petit numéro), ou -1.
 * (S1-1e) `avance` : seulement parmi celles qui avancent (enMarche) : une Poussée vers une autre ne la fait pas venir, et
 * suspend son usure.
 */
export function epingleLaPlusProche(vue, x, y, avance = false) {
  const E = vue.epingles;
  let meilleure = -1, dM = 0, nM = 0;
  for (let p = 0; p < EP_LIGNES; p++) {
    const b = p * EP_LARGEUR, n = E[b + EP_NUMERO];
    if (n === VIDE || (avance && !enMarche(vue, p))) continue;
    const d = (E[b + EP_X] - x) * (E[b + EP_X] - x) + (E[b + EP_Y] - y) * (E[b + EP_Y] - y);
    if (meilleure < 0 || d < dM || (d === dM && n < nM)) { meilleure = p; dM = d; nM = n; }
  }
  return meilleure;
}

/** Le cœur du joueur (première ligne du champ 11) est-il repu ? */
export const repu = vue => (vue.coeurs[CO_REPU] & 1) === 1;

/** Un Appel ({ type: 'appeler', x, y, typeAppel }) ; ou, sans jeton libre et `remplacer`, le remplacement de l'épingle la
 * plus ancienne (levée dans le suivi). Rend la commande, ou null. */
export function appelOuRemplacement(vue, suivi, x, y, typeAppel, libres, remplacer) {
  if (libres > 0) return { type: 'appeler', x, y, typeAppel };
  if (!remplacer) return null;
  const p = epingleLaPlusAncienne(vue);
  if (p < 0) return null;
  const n = vue.epingles[p * EP_LARGEUR + EP_NUMERO];
  lever(suivi, n);
  return { type: 'remplacer', epingle: n, x, y };
}

/** Le centre de la tache de la ligne r (champ 8) : { x, y }. */
export const centreTache = (vue, r) => ({ x: vue.taches[r * TA_LARGEUR + TA_CX], y: vue.taches[r * TA_LARGEUR + TA_CY] });
/** Le centre du gisement de la ligne r (champ 7) : { x, y }. */
export const centreGisement = (vue, r) => ({ x: vue.gisements[r * GI_LARGEUR + GI_X], y: vue.gisements[r * GI_LARGEUR + GI_Y] });
