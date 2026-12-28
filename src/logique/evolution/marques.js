// PLASMODE v2 — les marques (cahier du jalon 2, § 3.10.15 ; champ 33, événement marque (26) ; J2-29 ; lot E, tâche 5).
// evaluerMarques(monde) est appelée à l'étape 15 de chaque fin de pouls (regles.js), au tic d'un Dévorer ou d'un
// Épargner du joueur (l'appel que 0a pose à sa tâche 7), et au tic de la victoire (lieux/regle.js, pour le fait 11).
// Elle ne regarde que l'organisme 1 (le joueur) et ne fait rien dans un lieu qui n'offre aucun fait (Éveil, les scènes :
// monde.etatJ2.lieu.marquesOffertes, que le chargeur du lot L copie du lieu).
// Règles : un fait ne donne sa marque que s'il est offert par le lieu ; une fois par lieu (org.etatJ2.evolution.faits,
// bit f) ; au plus 3 marques par catégorie et par lieu (org.marques[c]) ; aucune en ronde 1 (tic < 1 800) sauf les faits
// 5 et 17. Une marque : org.marques[c] (lieu) et org.marques[7 + c] (campagne) + 1, org.profil[6 + c] (obtenues) + 1 pour
// les 6 catégories de fin, événement marque { categorie, fait, org }. Les faits offerts du lieu sont ajoutés une fois à
// org.profil[c] (offertes) à la première évaluation (evolution.offertes = 1).
// Faits (fin de pouls, sauf 5, 11 et 17) :
//   1 Fourche visible à 10 fins de pouls de suite (evolution.fourche : tic de la première) ;
//   2 Longueur ≤ L* (longueurCible10/10 du lieu, 3,5 sans donnée) avec au moins 5 gisements reliés (Choix : les pôles
//     reliés sont les gisements reliés du tableau de bord) ; 3 Dépendance au cœur < 0,70 ; 4 < 0,55 ;
//   5 un devore { org : souche 2, par : 1 } de ce tic ; 17 un epargne { org : souche 2, par : 1 } de ce tic ;
//   6 evolution.morsure ≥ 100 S (le compte des S pris par Morsure, que la règle du contact doit tenir : au directeur) ;
//   8 au moins 90 % des gisements du lieu révélés au joueur ;
//   9 une exploratrice seule atteint un gisement : evolution.exploration ≥ 1 (le compte des cellules nées d'une
//     exploratrice, pointe non dirigée, sur une cellule d'un gisement, que la croissance du lot 0a tient et déclare,
//     corps.js ; décision 45) ;
//   10 une ronde entière (ses 30 fins de pouls) au Calme (cran 1) avec au moins 3 gisements reliés ;
//   11 au tic de la victoire, aucune coupe du joueur dans le lieu (evolution.coupes, tenu par commandes.js) ;
//   12 sur une ronde entière, cœur repu (sucre) à chaque fin de pouls et Pertes < 10 % du revenu (termes du bilan) ;
//   13 chemin rouvert (Choix de lecture) : le nombre de gisements reliés retrouve, moins de 200 tics après une baisse, sa
//      valeur d'avant la baisse, avec une Empreinte visible d'au moins 8 cellules ;
//   formes, tenues quand leur condition vaut à chaque fin de pouls de 1 800 tics de suite (org.etatJ2.formes : tic de la
//   première fin de pouls, −1) : 14 Filet, Maillage ≥ 0,15 avec au moins 8 gisements reliés ; 15 Harpon (Choix
//   simplifié) : un Tronc visible de classe artère dont une cellule touche une rivale (contactN) porte au moins 40 % du
//   flux (attribut part) ; 16 Bulbe, au moins 70 % des cellules à ≤ 12 cellules (chanfrein 5-7, à travers le corps) de la
//   cellule de coeurs[0], et au moins 3 gisements reliés.
// Faits de l'acte II (cahier du J3, partie 3 § 2.6 ; J3-59 a, lot E3b), à l'acte II seulement (org.etatJ2.faitsII) :
//   18 Organes : un organe actif (site à l'état actif) à chaque fin de pouls d'une ronde entière (les rondes des faits 10
//      et 12) ; 19 Organes : 3 vocations différentes actives au moins une fois dans le lieu ; 20 Apprentissage : hab ≥ 0,8
//      sur au moins 20 cellules à une fin de pouls ; 21 Prédation : raidFini { sauve : 1, pertes < 5 } (noterRaidFini,
//      carmin.js) ; 22 Alliance : 60 S de valeur nette donnée par Troc ou Tribut dans le lieu (noterDon, troc.js : la
//      valeur de l'Humeur, vr1·x − vr2·y au Troc, v·x au Tribut) ; 23 Alliance : une fusion (noterFusion, fusion.js). Les
//      faits 21 à 23 se notent au tic de leur événement (le drapeau d'acte du tic, comme les faits 5 et 17).
// P_c = Σ obtenues/Σ offertes sur la campagne (0 sans offre) ; s_c = P_c/Σ P (profilFin, lu par la trame, champ 33).

import { publier } from '../monde.js';
import { compterMarque } from './pioche.js';
import { CATEGORIES, CATEGORIES_FIN } from '../corps.js';
import { E_INIT, E_TB, M, E_NPISTES, NF, P_TYPE, P_CONFIRME, P_LATENT, P_ETEINTE, P_CLASSE, P_DEB, P_N, P_A } from '../structures/etat.js';
import { T_FOURCHE, T_TRONC, T_EMPREINTE, TYPES, valeurAttribut } from '../structures/types.js';
import { creerDistances, LOIN, PAS } from '../distances.js';
import { SITES_MAX, SO_LARGEUR, S_OCCUPE, S_ETAT, S_VOCATION, ETATS_SITE } from '../organes/sites-organe.js';

/** Catégorie de chaque fait (0 Réseau, 1 Prédation, 2 Alliance, 3 Exploration, 4 Sobriété, 5 Apprentissage). */
export const CATEGORIE_FAIT = Object.freeze([-1, 0, 0, 0, 0, 1, 1, 2, 3, 3, 4, 4, 4, 5, 0, 1, 4, 2, 6, 6, 5, 1, 2, 2]);
/** Une forme du corps est tenue quand sa condition vaut à chaque fin de pouls de TENUE_FORME tics de suite. */
export const TENUE_FORME = 1800;
const RONDE = 1800, POULS = 60, MAX_PAR_CATEGORIE = 3, FAITS = 24, LIEU_L_DEFAUT = 3.5;
/** Faits de l'acte II : seuils (partie 3 § 2.6). */
const HAB_ACQUISE = 0.8, CELLULES_HAB = 20, VOCATIONS_FAIT = 3, PERTES_RAID = 5, DON_NET = 60;
const FORME_FAIT = [14, 15, 16];
const PART_TRONC = TYPES[T_TRONC].attributs.indexOf('part');

// tampons (alloués une fois par monde, au premier appel dans un lieu qui offre des faits)
/** Alloue les tableaux de travail des marques (au chargement du lieu, par installerEvolution ; idempotente). */
export function installerMarques(monde) { travail(monde); }

function travail(monde) {
  const T = monde.travail;
  if (T.mqVrais === undefined) {
    T.mqVrais = new Uint8Array(FAITS);
    T.mqBloque = new Uint8Array(monde.N); T.mqSource = new Int32Array(1);
    if (T.distances === undefined) T.distances = creerDistances(monde.L, monde.H);
  }
  return T;
}

const tb = (S, nom) => (S[E_INIT] !== 0 ? S[E_TB + M[nom]] : -1);

// une structure visible du type t (et de la classe `classe`, −1 : toute) ; rend son rang b dans les pistes, ou −1
function structureVisible(org, t, classe, depuis = 0) {
  const S = org.structEtat, Pi = org.structPistes, np = S[E_NPISTES];
  for (let k = depuis; k < np; k++) {
    const b = k * NF;
    if (Pi[b + P_TYPE] === t && Pi[b + P_CONFIRME] !== 0 && Pi[b + P_LATENT] === 0 && Pi[b + P_ETEINTE] === 0 && (classe < 0 || Pi[b + P_CLASSE] === classe)) return b;
  }
  return -1;
}

/** Évalue les marques du joueur (voir l'en-tête). */
export function evaluerMarques(monde) {
  const J = monde.etatJ2, org = monde.organismes[1];
  if (J === undefined || org === undefined) return;
  const offertes = J.lieu.marquesOffertes;
  if (!Array.isArray(offertes) || offertes.length === 0) return;
  const E = org.etatJ2.evolution, tic = monde.tic, T = travail(monde), V = T.mqVrais;
  if (E.offertes === 0) {
    for (let a = 0; a < offertes.length; a++) { const c = CATEGORIE_FAIT[offertes[a]]; if (c >= 0 && c < CATEGORIES_FIN) org.profil[c]++; }
    E.offertes = 1;
  }
  V.fill(0);
  // faits 5 et 17 : un Dévorer ou un Épargner du joueur sur Azur, exécuté à ce tic
  const ev = monde.evenements;
  for (let a = ev.length - 1; a >= 0; a--) {
    const e = ev[a]; if (e.tic !== tic) { if (e.tic < tic) break; continue; }
    if ((e.type !== 'devore' && e.type !== 'epargne') || e.par !== 1) continue;
    const cible = monde.organismes[e.org];
    if (cible === undefined || cible.etatJ2.souche !== 2) continue;
    V[e.type === 'devore' ? 5 : 17] = 1;
  }
  // fait 11 : la victoire de ce tic, sans coupe du joueur
  const L = monde.etat.lieu;
  if (L !== undefined && L !== null && L.issue.etat === 'gagne' && L.issue.tic === tic && E.coupes === 0) V[11] = 1;
  // faits 21 à 23 (acte II) : notés au tic de leur événement
  const acteII = (monde.etat.acte | 0) >= 2, FII = org.etatJ2.faitsII;
  if (acteII && FII !== undefined) {
    if (FII.raid === 1) V[21] = 1;
    if (FII.donNet >= DON_NET) V[22] = 1;
    if (FII.fusion === 1) V[23] = 1;
  }
  // faits de fin de pouls (une fois par tic : l'appel du Dévorer ou de l'Épargner peut tomber sur une fin de pouls)
  if (tic % POULS === POULS - 1 && E.evalue !== tic) {
    E.evalue = tic; finDePouls(monde, org, E, J, V);
    if (acteII && FII !== undefined) finDePoulsII(monde, org, FII, V);
  }
  attribuer(monde, org, E, offertes, V, tic);
}

function finDePouls(monde, org, E, J, V) {
  const tic = monde.tic, S = org.structEtat, relies = tb(S, 'gisementsRelies');
  // 1 : la Fourche, à 10 fins de pouls de suite
  if (structureVisible(org, T_FOURCHE, -1) >= 0) { if (E.fourche < 0) E.fourche = tic; if (tic - E.fourche >= 9 * POULS) V[1] = 1; } else E.fourche = -1;
  // 2, 3, 4 : tableau de bord
  const Lc = J.lieu.longueurCible10, Letoile = Number.isFinite(Lc) ? Lc / 10 : LIEU_L_DEFAUT, lon = tb(S, 'longueur'), dep = tb(S, 'dependanceCoeur');
  if (lon >= 0 && lon <= Letoile && relies >= 5) V[2] = 1;
  if (dep >= 0 && dep < 0.7) V[3] = 1;
  if (dep >= 0 && dep < 0.55) V[4] = 1;
  // 6 : Morsure
  if (E.morsure >= 100) V[6] = 1;
  // 9 : une exploratrice seule atteint un gisement : une cellule née d'une exploratrice sur un gisement (source :
  // evolution.exploration, croissance.js, décision 45)
  if (E.exploration >= 1) V[9] = 1;
  // 8 : gisements révélés
  const R = monde.etat.gisementsReveles, bit = 1 << (org.id - 1);
  if (R !== undefined && R.length > 1) { let r = 0; for (let g = 1; g < R.length; g++) r += (R[g] & bit) !== 0 ? 1 : 0; if (r >= 0.9 * (R.length - 1)) V[8] = 1; }
  // 10, 12 : la ronde entière
  const Ro = E.ronde, B = org.etat.bilan, H = org.etat.coeurs[0];
  if (tic % RONDE === POULS - 1) { Ro.revenu = 0; Ro.pertes = 0; Ro.repu = 1; Ro.calme = 1; }
  Ro.revenu += B.termes[0]; Ro.pertes -= B.termes[2];
  Ro.repu = Ro.repu & (H !== undefined && H.repu[0] !== 0 ? 1 : 0);
  Ro.calme = Ro.calme & (org.etat.cran === 1 && relies >= 3 ? 1 : 0);
  if (tic % RONDE === RONDE - 1) {
    if (Ro.calme === 1) V[10] = 1;
    if (Ro.repu === 1 && Ro.revenu > 0 && Ro.pertes < 0.1 * Ro.revenu) V[12] = 1;
  }
  // 13 : chemin rouvert
  const n = relies < 0 ? 0 : relies;
  if (n < E.relies) { E.perte = tic; E.perdus = E.relies; }
  if (E.perte >= 0) {
    if (tic - E.perte > 200) E.perte = -1;
    else if (n >= E.perdus && n > 0 && empreinteLongue(org)) { V[13] = 1; E.perte = -1; }
  }
  E.relies = n;
  // formes du corps
  const F = org.etatJ2.formes;
  // (sans liste : aucune allocation dans le tic)
  for (let k = 0; k < 3; k++) {
    const vaut = k === 0 ? tb(S, 'maillage') >= 0.15 && relies >= 8 : k === 1 ? harpon(monde, org) : relies >= 3 && bulbe(monde, org);
    if (!vaut) { F[k] = -1; continue; }
    if (F[k] < 0) F[k] = tic;
    if (tic - F[k] >= TENUE_FORME - POULS) V[FORME_FAIT[k]] = 1;
  }
}

// faits 18 à 20 (acte II, fin de pouls ; voir l'en-tête)
function finDePoulsII(monde, org, F, V) {
  const tic = monde.tic, S = org.sitesOrgane;
  let actif = 0;
  if (S !== undefined) {
    for (let s = 0; s < SITES_MAX; s++) {
      const b = s * SO_LARGEUR;
      if (S[b + S_OCCUPE] === 0 || S[b + S_ETAT] !== ETATS_SITE.actif) continue;
      actif = 1; F.vocations |= 1 << S[b + S_VOCATION];
    }
  }
  // 18 : la ronde (de 1 800 en 1 800 tics, comme les faits 10 et 12)
  if (tic % RONDE === POULS - 1) F.organesRonde = 1;
  F.organesRonde &= actif;
  if (tic % RONDE === RONDE - 1 && F.organesRonde === 1) V[18] = 1;
  // 19 : trois vocations différentes
  let v = F.vocations, n = 0; while (v !== 0) { n += v & 1; v >>>= 1; }
  if (n >= VOCATIONS_FAIT) V[19] = 1;
  // 20 : l'habituation acquise
  const hab = monde.hab;
  if (hab !== undefined) {
    let h = 0; for (let a = 0; a < org.n; a++) if (hab[org.liste[a]] >= HAB_ACQUISE) h++;
    if (h >= CELLULES_HAB) V[20] = 1;
  }
}

// le drapeau d'acte du tic (traiter.js) : les marques s'évaluent à ce tic, hors des fins de pouls
function leverActe(monde) { const d = monde.travail.acteJoueur; if (d !== undefined) d[0] = 1; }

/** raidFini { rivale, sauve, pertes } (carmin.js, partie 2 § 2.8) : sauvé et moins de 5 pertes, le fait 21 est tenu. */
export function noterRaidFini(monde, r, sauve, pertes) {
  const o = monde.organismes[1];
  if (o === undefined || o.etatJ2.faitsII === undefined || (monde.etat.acte | 0) < 2) return;
  if (sauve && pertes < PERTES_RAID) { o.etatJ2.faitsII.raid = 1; leverActe(monde); }
}

/** Un Troc ou un Tribut du joueur (troc.js) : `net`, la valeur nette donnée (voir l'en-tête), s'ajoute au compte du fait 22. */
export function noterDon(monde, net) {
  const o = monde.organismes[1];
  if (o === undefined || o.etatJ2.faitsII === undefined || (monde.etat.acte | 0) < 2) return;
  o.etatJ2.faitsII.donNet += net; leverActe(monde);
}

/** Une fusion du joueur (fusion.js) : le fait 23 est tenu. */
export function noterFusion(monde) {
  const o = monde.organismes[1];
  if (o === undefined || o.etatJ2.faitsII === undefined || (monde.etat.acte | 0) < 2) return;
  o.etatJ2.faitsII.fusion = 1; leverActe(monde);
}

// une Empreinte visible d'au moins 8 cellules
function empreinteLongue(org) {
  const S = org.structEtat, Pi = org.structPistes, np = S[E_NPISTES];
  for (let k = 0; k < np; k++) { const b = k * NF; if (structureVisible(org, T_EMPREINTE, -1, k) === b && Pi[b + P_N] >= 8) return true; }
  return false;
}

// Harpon (Choix simplifié, voir l'en-tête)
function harpon(monde, org) {
  const S = org.structEtat, Pi = org.structPistes, Ce = org.structCellules, np = S[E_NPISTES], contactN = monde.contactN;
  if (contactN === undefined) return false;
  for (let k = 0; k < np; k++) {
    const b = k * NF; if (structureVisible(org, T_TRONC, 1, k) !== b) continue;
    if (!(valeurAttribut(T_TRONC, PART_TRONC, Pi[b + P_A + PART_TRONC]) >= 0.4)) continue;
    const deb = Pi[b + P_DEB], n = Pi[b + P_N];
    for (let a = 0; a < n; a++) if (contactN[Ce[deb + a]] !== 0) return true;
  }
  return false;
}

// Bulbe : au moins 70 % des cellules à ≤ 12 cellules de la cellule de coeurs[0], à travers le corps
function bulbe(monde, org) {
  const H = org.etat.coeurs[0]; if (H === undefined || H.cellule < 0 || org.n === 0) return false;
  const T = monde.travail, bloque = T.mqBloque, { N, proprio } = monde, id = org.id;
  for (let i = 0; i < N; i++) bloque[i] = proprio[i] !== id ? 1 : 0;
  T.mqSource[0] = H.cellule;
  T.distances.calculer(bloque, T.mqSource, 1, 12 * PAS + 1, monde.bruitLongueur > 0 ? monde.facteurLongueur : null);
  const d = T.distances.dist;
  let pres = 0; for (let a = 0; a < org.n; a++) { const v = d[org.liste[a]]; pres += v !== LOIN && v <= 12 * PAS ? 1 : 0; }
  return pres >= 0.7 * org.n;
}

// les règles communes
function attribuer(monde, org, E, offertes, V, tic) {
  for (let f = 1; f < FAITS; f++) {
    if (V[f] === 0 || (E.faits & (1 << f)) !== 0 || !offertes.includes(f)) continue;
    if (tic < RONDE && f !== 5 && f !== 17) continue;
    const c = CATEGORIE_FAIT[f];
    if (org.marques[c] >= MAX_PAR_CATEGORIE) continue;
    E.faits |= 1 << f;
    org.marques[c]++; org.marques[CATEGORIES + c]++;
    if (c < CATEGORIES_FIN) org.profil[CATEGORIES_FIN + c]++;
    publier(monde, 'marque', { categorie: c, fait: f, org: org.id });
    // (J3-43, lot E3b : la marque du joueur compte pour la pioche de l'acte II, Organes compris, partie 3 § 2.6)
    if (org.id === 1) compterMarque(monde);
  }
}

/**
 * s_c des 6 catégories de fin dans `sortie` (longueur 6) depuis un profil (offertes 6, obtenues 6) : P_c = obtenues/
 * offertes (0 sans offre), s_c = P_c/Σ P (0 si Σ P = 0).
 */
export function profilFin(profil, sortie) {
  let somme = 0;
  for (let c = 0; c < CATEGORIES_FIN; c++) { const o = profil[c], p = o > 0 ? profil[CATEGORIES_FIN + c] / o : 0; sortie[c] = p; somme += p; }
  for (let c = 0; c < CATEGORIES_FIN; c++) sortie[c] = somme > 0 ? sortie[c] / somme : 0;
  return sortie;
}
