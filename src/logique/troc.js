// PLASMODE v2 — le Troc, le Tribut et le Pacte (cahier du jalon 3, partie 2 § 3.1 à § 3.5 ; lots R6 et R7 ; critères J3-27,
// J3-28, J3-20 points 4 et 5, J3-29).
//
// Valeur d'un nutriment k pour un organisme (§ 3.2) : v_k = 0 si son trésor en k ≥ 0,8 × plafond_k (excès) ; 2 si sa
// satisfaction en k < 0,5 (manque) ; 1 sinon. Le Troc du joueur avec la rivale r : il donne x de k1 (x ∈ {20, 40, 80}),
// reçoit y = min(floor(v(k1)·x / max(1 ; v(k2))) ; floor(trésor_k2 − 0,5 × plafond_k2)) de k2, v et trésors lus chez la
// rivale ; y vaut 0 au moins. La rivale gagne floor(net/20) d'Humeur, net = v(k1)·x − v(k2)·y (ses valeurs, lues avant
// l'échange), jamais plus de +3 par ronde (donsRonde, remis à 0 en fin de ronde). Le Troc proposé (§ 3.3) : une rivale à
// v(k1) = 0 et v(k2) = 2 propose, une fois par ronde au plus, à son tic de décision, x le plus grand de {20, 40, 80} sous
// trésor_k1 − 0,5 × plafond_k1, y par la même formule sur les valeurs du joueur ; la proposition reste ouverte 180 tics
// (`accepter` jusqu'au tic t + 179). Les trésors passent de cœur à cœur : rien ne passe par mt, la matière est exacte, et
// la ligne Échanges des bilans (etatJ2.echange, bilan.js) porte ce qui est donné (−) et reçu (+).
//
// **Choix** du lot R6 (portés au directeur, docs/v2/j3/lot-r6.md) :
// - satisfaction_k d'un organisme : la moyenne, sur ses cellules, de la satisfaction en k du dernier transport (travail
//   sK[k]) ; la décision 116 (b) la définit ainsi pour P, ce lot l'étend à tout k ;
// - le trésor d'une rivale est celui de son cœur principal (le premier cœur qui n'est pas un relais) ; celui du joueur,
//   celui de son cœur (pas un relais) le plus proche de la cellule de contact (poussee.js, coeurPlusProche) ;
// - la cellule de contact : la cellule du joueur de plus petit indice qui touche (4-voisinage) une cellule de la rivale ;
// - y est arrondi vers le bas et vaut 0 au moins ; k1 ≠ k2 ;
// - la proposition prend le premier couple (k1, k2) dans l'ordre (k1, puis k2) qui remplit ses conditions ;
// - le gain d'Humeur publié est le changement fait (borne de l'Humeur comprise) ; donsRonde compte le gain voulu.
// Ce module ne connaît pas commandes.js : les exécuteurs (commandes.js) vérifient la notion, l'organisme et les arguments,
// puis appellent trocJoueur et accepterTroc, qui rendent la raison du refus (ou null).
//
// Le Tribut (§ 3.4, lot R7) : le joueur donne x de k1 (x ∈ {20, 40, 80}) à la rivale, sans rien recevoir ; Humeur de la
// rivale + floor(v_k1·x/20), v lu chez elle avant le don, sous le plafond de +3 par ronde partagé avec le Troc (donsRonde) ;
// au-delà, le don se fait, l'Humeur ne monte plus. Conditions : cellule de contact ; x au plus le trésor de k1 du cœur qui
// traite (celui du Troc), sinon « trésor insuffisant » (32) ; aucun débordement du trésor de la rivale, sinon « Troc
// refusé » (22).
// Le Pacte (§ 3.5, lot R7) : à Humeur ≥ +5, au contact, pour 5 rondes (9 000 tics : etatJ2.pacte.fin = tic + 9 000 ; sous
// Pacte tant que fin > tic ; fin remise à −1 à la fin du pouls où il expire, finDePacte, étape 19). Sous Pacte, entre le
// joueur et cette rivale : ni Morsure ni coupe étrangère de la rivale (candidats retirés, rivales/rivale.js), aucune
// préemption (aucun Appel de gisement de la rivale sur un gisement où le joueur a une cellule), aucune attrition
// (contact.js saute la paire), et la garde du gué du Lichen s'éteint, sa réserve de jeton aussi (rivales/lichen.js ;
// décision 110 m4). Rupture (rompreSiPacte) : une Morsure ou une coupe étrangère du joueur sur cette rivale n'est pas
// refusée ; elle rompt le Pacte (fin à −1), Humeur −6, pacteRompu.fin = tic + 9 000 (le seuil du Front commun baisse de
// 0,10 : rivales/front-commun.js), événement pacteRompu.
// **Choix** du lot R7 (portés au directeur, docs/v2/j3/lot-r7.md) :
// - le Tribut n'a pas de condition d'Humeur (le § 3.4 n'en nomme pas) ; ses refus, dans l'ordre : pas de contact, trésor
//   insuffisant, Troc refusé ; ceux du Pacte : pas de contact, pacte en cours (28 ; un Pacte qui court encore), Humeur
//   insuffisante ;
// - signé, le Pacte lève les épingles de Morsure de la rivale sur le joueur (comme Épargner, traiter.js) ; ses télégraphes
//   de Morsure et de coupe sur le joueur venus à échéance sous Pacte sont refusés « pacte en cours », sa coupe du gué tombe
//   sans rien publier (rivales/rivale.js) ;
// - la rupture s'ajoute à l'effet propre de l'acte : une coupe du joueur fait −3 (coupe) puis −6 (rupture) ; l'Humeur
//   publiée a les causes tribut (7) et pacteRompu (8) ;
// - les épingles de Morsure que le joueur tenait sur la rivale avant le Pacte ne le rompent pas : seule une Morsure posée
//   (ou une coupe faite) sous Pacte le rompt.

import { publier } from './monde.js';
import { noterDon } from './evolution/marques.js';
import { plafondCoeur } from './coeur.js';
import { changerHumeur } from './humeur.js';
import { coeurPlusProche } from './poussee.js';
import { leverEpingle, TYPE_MORSURE } from './intention.js';
import { DONNEES_RIVALES } from './rivales/donnees.js';
import { sousPacte } from './rivales/lichen.js';
import { FRONT_COMMUN } from './rivales/front-commun.js';

const TR = DONNEES_RIVALES.troc, TAILLES = TR.tailles, EXCES = TR.exces, MANQUE = TR.manque, PART = TR.partLibre;
const OUVERTURE = TR.ouverture, PLAFOND_HUMEUR = TR.plafondHumeur, RONDE = 1800, PAR_HUMEUR = 20;
const SOUCHE_AZUR = DONNEES_RIVALES.azur.souche;

/** Les tailles d'un Troc (x), du § 3.2 ; le Tribut a les mêmes (§ 3.4, Choix du cahier). */
export const TAILLES_TROC = TAILLES;
/** Le Pacte (§ 3.5) : Humeur ≥ seuil pour le signer, durée en tics (5 rondes), Humeur de la rupture. */
export const PACTE = Object.freeze({ seuil: 5, duree: 9000, rupture: -6 });

/** La satisfaction en k de org : la moyenne de sK[k] du dernier transport sur ses cellules (0 sans cellule). */
export function satisfactionOrganisme(monde, org, k) {
  const T = monde.travail, sK = T !== undefined && T.sK !== undefined && k < T.sK.length ? T.sK[k] : null;
  if (sK === null || org.n === 0) return 0;
  const liste = org.liste;
  let s = 0;
  for (let a = 0; a < org.n; a++) s += sK[liste[a]];
  return s / org.n;
}

/** Le cœur principal de org : le rang du premier cœur qui n'est pas un relais, sur une cellule ; −1 sans. */
export function coeurPrincipal(org) {
  const cs = org.etat.coeurs;
  for (let h = 0; h < cs.length; h++) if (cs[h].provisoire !== 1 && cs[h].cellule >= 0) return h;
  return -1;
}

/** v_k de org, lu sur le trésor de son cœur h (cœur principal par défaut) : 0, 1 ou 2 ; −1 pour k ≥ K ou sans cœur. */
export function valeurNutriment(monde, org, k, h = coeurPrincipal(org)) {
  if (!(k >= 0 && k < monde.K) || h < 0) return -1;
  if (org.etat.coeurs[h].tresor[k] >= EXCES * plafondCoeur(monde, org, k, h)) return 0;
  return satisfactionOrganisme(monde, org, k) < MANQUE ? 2 : 1;
}

// y de la formule du § 3.2, sur les valeurs et le trésor du cœur h de org (0 au moins)
function yDe(monde, org, h, k1, x, k2) {
  if (h < 0 || !(k1 >= 0 && k1 < monde.K && k2 >= 0 && k2 < monde.K)) return 0;
  const v1 = valeurNutriment(monde, org, k1, h), v2 = valeurNutriment(monde, org, k2, h);
  const t2 = org.etat.coeurs[h].tresor[k2], p2 = plafondCoeur(monde, org, k2, h);
  const y = Math.min(Math.floor(v1 * x / Math.max(1, v2)), Math.floor(t2 - PART * p2));
  return y > 0 ? y : 0;
}

/** y du Troc du joueur avec la rivale r : il donne x de k1, reçoit y de k2 (§ 3.2) ; 0 au moins. */
export function trocRendu(monde, r, k1, x, k2) {
  const org = monde.organismes[r];
  if (org === undefined || org === null) return 0;
  return yDe(monde, org, coeurPrincipal(org), k1, x, k2);
}

/** La cellule de contact du joueur avec r : sa cellule de plus petit indice 4-voisine d'une cellule de r ; −1 sans. */
export function celluleContact(monde, r) {
  const J = monde.organismes[1];
  if (J === undefined || r < 2 || r >= monde.organismes.length) return -1;
  const L = monde.L, H = monde.H, proprio = monde.proprio, liste = J.liste;
  let best = -1;
  for (let a = 0; a < J.n; a++) {
    const i = liste[a];
    if (best >= 0 && i >= best) continue;
    const x = i % L, y = (i - x) / L;
    if ((x > 0 && proprio[i - 1] === r) || (x < L - 1 && proprio[i + 1] === r) || (y > 0 && proprio[i - L] === r) || (y < H - 1 && proprio[i + L] === r)) best = i;
  }
  return best;
}

/** Le cœur du joueur qui traite : le plus proche de la cellule c (−1 sans) ; la Fusion le lit aussi (fusion.js). */
export function coeurJoueur(monde, c) {
  const L = monde.L, x = c % L;
  return coeurPlusProche(monde, monde.organismes[1], x, (c - x) / L);
}

// l'organisme r est-il une rivale vivante ? (la définition de rivales/rivale.js, estRivale, que ce module n'importe pas)
function rivaleVivante(monde, r) {
  const org = monde.organismes[r];
  return Number.isInteger(r) && r >= 2 && org !== undefined && org.n > 0 && !org.joueur && org.etatJ2 !== undefined
    && ((org.etatJ2.souche | 0) === SOUCHE_AZUR || org.etatJ2.rivale === true);
}
export { rivaleVivante as estRivaleTroc };

// fait l'échange : le joueur (cœur hj) donne x de k1 et reçoit y de k2 ; la rivale (cœur hr) l'inverse ; Échanges ; Humeur
// de la rivale, net = vr1·x − vr2·y (ses valeurs d'avant l'échange) ; publie troc (vu du joueur) puis humeur
function echanger(monde, r, hj, hr, k1, x, k2, y, vr1, vr2) {
  const J = monde.organismes[1], R = monde.organismes[r], Tj = J.etat.coeurs[hj].tresor, Tr = R.etat.coeurs[hr].tresor;
  Tj[k1] -= x; Tj[k2] += y; Tr[k1] += x; Tr[k2] -= y;
  const ej = J.etatJ2.echange, er = R.etatJ2.echange;
  ej[k1] -= x; ej[k2] += y; er[k1] += x; er[k2] -= y;
  const E = R.etatJ2, net = vr1 * x - vr2 * y;
  let delta = Math.floor(net / PAR_HUMEUR);
  const reste = PLAFOND_HUMEUR - E.donsRonde;
  if (delta > reste) delta = reste > 0 ? reste : 0;
  const h0 = R.humeur[0];
  if (delta > 0) E.donsRonde += delta;
  publier(monde, 'troc', { org: 1, rivale: r, k1, x, k2, y, humeur: 0 });
  noterDon(monde, net);   // (fait 22, lot E3b : la valeur nette donnée, celle de l'Humeur)
  const ev = monde.evenements[monde.evenements.length - 1];
  if (delta !== 0) changerHumeur(monde, r, delta, 'troc');
  ev.humeur = R.humeur[0] - h0;
}

/**
 * Le Troc du joueur (`traiter { acte: 'troc', cible, k1, x, k2, y }`), notion, organisme et arguments déjà vérifiés
 * (commandes.js). Dans l'ordre, rend la raison du refus : 'pas de contact', 'Humeur insuffisante' (Humeur de la rivale
 * < 0), 'trésor insuffisant' (le cœur du joueur qui traite a moins de x de k1), 'y changé' (y diffère de trocRendu),
 * 'Troc refusé' (y = 0, ou un trésor qui déborderait de son plafond, chez la rivale en k1 ou chez le joueur en k2) ; ou
 * null, le Troc fait.
 */
export function trocJoueur(monde, c) {
  const r = c.cible, R = monde.organismes[r], J = monde.organismes[1], k1 = c.k1, x = c.x, k2 = c.k2;
  const contact = celluleContact(monde, r);
  if (contact < 0) return 'pas de contact';
  if (R.humeur[0] < 0) return 'Humeur insuffisante';
  const hj = coeurJoueur(monde, contact), hr = coeurPrincipal(R);
  if (hj < 0 || !(J.etat.coeurs[hj].tresor[k1] >= x)) return 'trésor insuffisant';
  const y = yDe(monde, R, hr, k1, x, k2);
  if (y !== c.y) return 'y changé';
  if (y < 1 || R.etat.coeurs[hr].tresor[k1] + x > plafondCoeur(monde, R, k1, hr) || J.etat.coeurs[hj].tresor[k2] + y > plafondCoeur(monde, J, k2, hj)) return 'Troc refusé';
  echanger(monde, r, hj, hr, k1, x, k2, y, valeurNutriment(monde, R, k1, hr), valeurNutriment(monde, R, k2, hr));
  return null;
}

/**
 * Le Tribut du joueur (`traiter { acte: 'tribut', cible, k1, x }`, lot R7, § 3.4), notion, organisme et arguments déjà
 * vérifiés (commandes.js). Dans l'ordre, rend la raison du refus : 'pas de contact', 'trésor insuffisant' (le cœur du
 * joueur qui traite a moins de x de k1), 'Troc refusé' (le trésor de k1 de la rivale déborderait de son plafond) ; ou
 * null, le Tribut fait : x de k1 passe du cœur du joueur au cœur principal de la rivale (ligne Échanges), Humeur +
 * floor(v_k1·x/20) sous le plafond de la ronde ; publie tribut (le gain fait), puis humeur (cause tribut).
 */
export function tribut(monde, c) {
  const r = c.cible, R = monde.organismes[r], J = monde.organismes[1], k1 = c.k1, x = c.x;
  // (les motifs des mutations du lot R6, tools/sondes/mutations-r6.mjs, sont uniques dans ce fichier : le Tribut écrit
  // ses conditions autrement que le Troc)
  const contact = celluleContact(monde, r);
  if (contact === -1) return 'pas de contact';
  const hj = coeurJoueur(monde, contact), hr = coeurPrincipal(R);
  if (hj < 0 || J.etat.coeurs[hj].tresor[k1] < x) return 'trésor insuffisant';
  if (hr < 0 || R.etat.coeurs[hr].tresor[k1] + x > plafondCoeur(monde, R, k1, hr)) return 'Troc refusé';
  const v = valeurNutriment(monde, R, k1, hr);
  J.etat.coeurs[hj].tresor[k1] -= x; R.etat.coeurs[hr].tresor[k1] += x;
  J.etatJ2.echange[k1] -= x; R.etatJ2.echange[k1] += x;
  const E = R.etatJ2, reste = PLAFOND_HUMEUR - E.donsRonde;
  // floor(v·x/20) ≥ 0, borné par ce qui reste du plafond de la ronde (0 au moins)
  const delta = Math.max(0, Math.min(Math.floor(v * x / PAR_HUMEUR), reste));
  const h0 = R.humeur[0];
  if (delta > 0) E.donsRonde += delta;
  publier(monde, 'tribut', { org: 1, rivale: r, k1, x, humeur: 0 });
  noterDon(monde, v * x);   // (fait 22, lot E3b : la valeur nette donnée, celle de l'Humeur)
  const ev = monde.evenements[monde.evenements.length - 1];
  if (delta !== 0) changerHumeur(monde, r, delta, 'tribut');
  ev.humeur = R.humeur[0] - h0;
  return null;
}

/**
 * Le Pacte du joueur avec la rivale `cible` (`traiter { acte: 'pacte', cible }`, lot R7, § 3.5), notion, organisme et
 * cible déjà vérifiés (commandes.js). Dans l'ordre, rend la raison du refus : 'pas de contact', 'pacte en cours' (un Pacte
 * court encore), 'Humeur insuffisante' (Humeur < +5) ; ou null, le Pacte signé : fin = tic + 9 000, les épingles de
 * Morsure de la rivale sur le joueur levées ; publie pacte { rivale, fin }.
 */
export function pacte(monde, c) {
  const r = c.cible, R = monde.organismes[r];
  if (celluleContact(monde, r) < 0) return 'pas de contact';
  if (sousPacte(monde, r)) return 'pacte en cours';
  if (R.humeur[0] < PACTE.seuil) return 'Humeur insuffisante';
  const fin = monde.tic + PACTE.duree;
  R.etatJ2.pacte.fin = fin;
  const I = R.etat.intentions;
  for (let a = 0; a < I.length;) {
    if (I[a].type === TYPE_MORSURE && I[a].cible === 1) leverEpingle(monde, R, I[a].n);
    else a++;
  }
  publier(monde, 'pacte', { org: 1, rivale: r, fin });
  return null;
}

/**
 * La rupture (§ 3.5) : appelée après une Morsure posée ou une coupe étrangère faite par l'organisme o sur r (commandes.js,
 * mordre ; coupe.js) ; si o est le joueur et r sous Pacte, le Pacte est rompu : fin à −1, pacteRompu.fin = tic + 9 000,
 * publie pacteRompu { rivale }, puis Humeur −6 (cause pacteRompu). Rend vrai s'il l'a rompu.
 */
export function rompreSiPacte(monde, o, r) {
  if (o !== 1 || !(Number.isInteger(r) && r >= 2 && r < monde.organismes.length)) return false;
  const R = monde.organismes[r];
  if (R.etatJ2 === undefined || R.etatJ2.pacte === undefined || !sousPacte(monde, r)) return false;
  R.etatJ2.pacte.fin = -1;
  R.etatJ2.pacteRompu.fin = monde.tic + FRONT_COMMUN.dureePacteRompu;
  publier(monde, 'pacteRompu', { org: 1, rivale: r });
  changerHumeur(monde, r, PACTE.rupture, 'pacteRompu');
  return true;
}

/** Fin de pouls (étape 19, à l'acte II) : la fin d'un Pacte expiré (fin ≤ tic) repasse à −1. */
export function finDePacte(monde) {
  const O = monde.organismes;
  for (let o = 2; o < O.length; o++) {
    const E = O[o].etatJ2, p = E !== undefined ? E.pacte : undefined;
    if (p !== undefined && p.fin >= 0 && p.fin <= monde.tic) p.fin = -1;
  }
}

/** La proposition de la rivale r est-elle ouverte au tic monde.tic ? */
export function propositionOuverte(monde, r) {
  const R = monde.organismes[r], P = R !== undefined && R.etatJ2 !== undefined ? R.etatJ2.trocPropose : undefined;
  return P !== undefined && P.fin >= 0 && monde.tic < P.fin;
}

// ferme la proposition de R (la ronde reste : une seule proposition par ronde)
function fermer(P) { P.k1 = 0; P.x = 0; P.k2 = 0; P.y = 0; P.fin = -1; P.cellule = -1; }

/**
 * `accepter { org: 1, rivale }` (code 15), notion et organisme vérifiés (commandes.js) : la proposition ouverte de la
 * rivale (elle donne x de k1, demande y de k2). Rend la raison du refus : 'pas de proposition' (aucune, ou sa fenêtre
 * passée), 'y changé' (y recalculé sur les valeurs du joueur, son cœur le plus proche de la cellule de contact de la
 * proposition), 'Troc refusé' (la rivale n'a plus x de k1, ou un trésor déborderait) ; ou null, le Troc fait (vu du
 * joueur : il donne y de k2, reçoit x de k1). Pas de raison 32 (reprise M2 du § 3.3, partie 2) : y ≤ trésor_k2 −
 * 0,5 × plafond_k2 ≤ trésor_k2, donc un trésor tombé sous le y proposé change y, d'où « y changé » ; sans cœur, y vaut 0
 * (« y changé » aussi, le y proposé valant 1 au moins). (Corrigé après la contre-épreuve du lot R6, contre-r6.md D3 : la
 * première forme refusait d'abord « trésor insuffisant » quand le trésor du joueur en k2 était sous y.)
 */
export function accepterTroc(monde, r) {
  if (!propositionOuverte(monde, r)) return 'pas de proposition';
  const R = monde.organismes[r], J = monde.organismes[1], P = R.etatJ2.trocPropose;
  const k1 = P.k1, x = P.x, k2 = P.k2, hr = coeurPrincipal(R), hj = coeurJoueur(monde, P.cellule);
  const y = yDe(monde, J, hj, k1, x, k2);
  if (y !== P.y) return 'y changé';
  if (y < 1 || hr < 0 || !(R.etat.coeurs[hr].tresor[k1] >= x) || R.etat.coeurs[hr].tresor[k2] + y > plafondCoeur(monde, R, k2, hr) || J.etat.coeurs[hj].tresor[k1] + x > plafondCoeur(monde, J, k1, hj)) return 'Troc refusé';
  const vr1 = valeurNutriment(monde, R, k1, hr), vr2 = valeurNutriment(monde, R, k2, hr);
  fermer(P);
  // vu du joueur : il donne y de k2 et reçoit x de k1 ; la rivale reçoit y de k2 (sa valeur vr2) et donne x de k1 (vr1)
  echanger(monde, r, hj, hr, k2, y, k1, x, vr2, vr1);
  return null;
}

/**
 * Le Troc proposé de la rivale o (§ 3.3), à son tic de décision, hors de son créneau d'action (rivales/rivale.js,
 * deciderRivales, temps 3 ; la notion troc vérifiée par l'appelant) : une fois par ronde, sans proposition ouverte, à
 * Humeur ≥ 0, au contact du joueur ; le premier couple (k1, k2) où v(k1) = 0 et v(k2) = 2 chez elle, x le plus grand de
 * {20, 40, 80} sous trésor_k1 − 0,5 × plafond_k1, y ≥ 1 sur les valeurs du joueur. Publie trocPropose ; rend vrai si
 * elle propose.
 */
export function proposerTroc(monde, o) {
  const R = monde.organismes[o], E = R.etatJ2, P = E.trocPropose, ronde = Math.floor(monde.tic / RONDE), K = monde.K;
  if (P.ronde === ronde || propositionOuverte(monde, o) || R.humeur[0] < 0 || K < 2) return false;
  const hr = coeurPrincipal(R);
  if (hr < 0) return false;
  const contact = celluleContact(monde, o);
  if (contact < 0) return false;
  const hj = coeurJoueur(monde, contact);
  if (hj < 0) return false;
  const T = R.etat.coeurs[hr].tresor, J = monde.organismes[1];
  for (let k1 = 0; k1 < K; k1++) {
    if (valeurNutriment(monde, R, k1, hr) !== 0) continue;
    const libre = T[k1] - PART * plafondCoeur(monde, R, k1, hr);
    let x = 0;
    for (let a = 0; a < TAILLES.length; a++) if (TAILLES[a] <= libre && TAILLES[a] > x) x = TAILLES[a];
    if (x === 0) continue;
    for (let k2 = 0; k2 < K; k2++) {
      if (k2 === k1 || valeurNutriment(monde, R, k2, hr) !== 2) continue;
      const y = yDe(monde, J, hj, k1, x, k2);
      if (y < 1) continue;
      P.k1 = k1; P.x = x; P.k2 = k2; P.y = y; P.fin = monde.tic + OUVERTURE; P.ronde = ronde; P.cellule = contact;
      publier(monde, 'trocPropose', { org: o, rivale: o, k1, x, k2, y, fin: P.fin });
      return true;
    }
  }
  return false;
}

/** Fin de ronde (étape de l'observateur, tic ≡ 1 799 mod 1 800) : le plafond d'Humeur du Troc et du Tribut repart (donsRonde à 0). */
export function finDeRondeTroc(monde) {
  const O = monde.organismes;
  for (let o = 2; o < O.length; o++) { const E = O[o].etatJ2; if (E !== undefined && E.donsRonde !== 0) E.donsRonde = 0; }
}

// les colonnes du champ 39 (trame-format.js, RL_*)
const RL = 19;

/**
 * Le champ 39 (relations, Int32 4 × 19 ; cahier du J3, partie 2 § 5.4 ; décision 116 d) : une ligne par organisme 2 à 5 ;
 * 0 partout à l'acte I et sur une ligne sans organisme. Colonnes : 0 Humeur, 1 fin du Pacte (lot R7 : etatJ2.pacte.fin,
 * −1 sans Pacte ; forme d'avant, lot R6 : 0), 2 fin du Pacte
 * rompu, 3 à 5 le Front commun (actif, round(1 000·seuil), round(1 000·part)), 6 à 10 le Troc proposé ouvert (k1, x, k2,
 * y, fin ; 0, 0, 0, 0, −1 sans), 11 donsRonde, 12 à 14 (le raid, lot R9 : phase, cellule du pont visé, t_A ; 0 sans raid), 15 contactAmi de la rivale (lot R8 ; forme
 * d'avant : 0), 16 à 18 v_0, v_1, v_2 (−1 pour k ≥ K).
 */
export function ecrireRelations(monde, rel) {
  const O = monde.organismes, J2 = monde.etatJ2;
  if ((monde.etat.acte | 0) < 2 || J2 === undefined) { rel.fill(0); return; }
  const FC = J2.frontCommun, actif = FC !== undefined ? FC.actif | 0 : 0;
  const seuil = FC !== undefined ? Math.round(1000 * FC.seuil) : 0, part = FC !== undefined ? Math.round(1000 * FC.part) : 0;
  for (let r = 0; r < 4; r++) {
    const o = r + 2, b = RL * r, org = o < O.length ? O[o] : null;
    if (org === null || org.etatJ2 === undefined) { for (let c = 0; c < RL; c++) rel[b + c] = 0; continue; }
    const E = org.etatJ2, P = E.trocPropose, ouverte = P.fin >= 0 && monde.tic < P.fin;
    rel[b] = org.humeur[0]; rel[b + 1] = E.pacte.fin; rel[b + 2] = E.pacteRompu.fin;
    rel[b + 3] = actif; rel[b + 4] = seuil; rel[b + 5] = part;
    rel[b + 6] = ouverte ? P.k1 : 0; rel[b + 7] = ouverte ? P.x : 0; rel[b + 8] = ouverte ? P.k2 : 0; rel[b + 9] = ouverte ? P.y : 0; rel[b + 10] = ouverte ? P.fin : -1;
    rel[b + 11] = E.donsRonde;
    // (lot R9, partie 2 § 2.8 : le raid de la rivale, phase, cellule du pont visé, t_A ; 0, 0, 0 sans raid ; forme d'avant,
    // lot R6 : « for (let c = 12; c < 15; c++) rel[b + c] = 0; »)
    const R = E.raid, enRaid = R !== undefined && R.phase > 0;
    rel[b + 12] = enRaid ? R.phase : 0; rel[b + 13] = enRaid ? R.cellulePont : 0; rel[b + 14] = enRaid ? R.tA : 0;
    // (lot R8, partie 2 § 3.6 : contactAmi de la rivale, fusion.js ; 0 avant tout pouls de contact ami)
    rel[b + 15] = E.contactAmi | 0;
    const h = coeurPrincipal(org);
    for (let k = 0; k < 3; k++) rel[b + 16 + k] = valeurNutriment(monde, org, k, h);
  }
}
