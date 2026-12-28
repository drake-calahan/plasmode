// PLASMODE v2 — Carmin (cahier du J3, partie 2 § 2.2 ; lot R2 ; critère J3-20). Carmin est la rivale de la souche 3 :
// - trésor sans plafond : plafondCoeur (coeur.js) rend Infinity pour tout cœur de Carmin qui n'est pas un relais (cœur
//   provisoire, H.provisoire = 1), à tous les actes ; un relais garde le plafond des relais (PLAFOND_PROVISOIRE) ;
// - pouls de 3 s : P.periodePouls = 30 (DONNEES_RIVALES.carmin.periode), réfractaire 15, la moitié de la période comme
//   pour tout battement (alleles.js, appliquerJeu) ; pouls.js lit déjà une période par organisme.
// Le raid (candidatRaid, lancerRaid, avancerRaid, pontSauve) : lot R9, plus bas.
//
// **Choix** du lot (porté au directeur, lot-r2.md) : Carmin est la souche 3 **rivale** (etatJ2.rivale, posé par le
// chargeur des lieux pour toute rivale). Les scènes du J2 (contact en miroir, duelMiroir) prennent la souche 3 comme
// « souche étrangère sans règle propre » (décision 52 du J2) sans en faire une rivale : elles gardent leurs règles et
// leurs empreintes.

import { DONNEES_RIVALES } from './donnees.js';
import { GENRES_INTENTION } from '../trame-format.js';
import { lireStructures } from '../structures/index.js';
import { distanceRivale, estimerCandidat, estimerPousseeRaid, nouveauCandidat } from './estimateurs.js';
import { leverEpingle, rangEpingle, TYPE_MORSURE } from '../intention.js';
import { publier } from '../monde.js';
import { noterRaidFini } from '../evolution/marques.js';
import { notionOuverte, refuser } from '../commandes.js';
import { pousser } from '../poussee.js';
import { estLichen, sousPacte } from './lichen.js';

/** La souche de Carmin, telle que le champ 23 la code (NOMS_SOUCHES, décision 49 du J2). */
export const SOUCHE_CARMIN = DONNEES_RIVALES.carmin.souche;

/** `org` est-il Carmin (souche 3 et rivale) ? */
export function estCarmin(org) {
  return org !== null && org !== undefined && org.etatJ2 !== undefined && org.etatJ2.rivale === true && (org.etatJ2.souche | 0) === SOUCHE_CARMIN;
}

/**
 * Fait de `org` une rivale de la souche `souche` (etatJ2.souche, etatJ2.rivale) et pose ce que sa souche règle dans ses
 * paramètres : pour Carmin, le pouls de 30 tics et le réfractaire de 15 ; pour le Lichen (lot R3), 120 et 60. À appeler avant placerCoeur (le premier
 * battement d'un cœur neuf tombe au premier multiple de la période). Rend org.
 */
export function marquerRivale(org, souche) {
  org.etatJ2.souche = souche;
  org.etatJ2.rivale = true;
  if (estCarmin(org)) {
    const per = DONNEES_RIVALES.carmin.periode;
    org.P.periodePouls = per;
    org.P.refractaire = per / 2;
  }
  // le Lichen bat toutes les 12 s (décision 102 f du cahier du J3, lot R3 ; partie 2 § 2.1), réfractaire 60, la moitié de
  // la période comme pour Carmin (écrit autrement que la ligne de Carmin : chaque motif de mutation reste unique dans ce
  // fichier, tools/sondes/mutations-r2.mjs, Q4)
  if (estLichen(org)) {
    const per = DONNEES_RIVALES.lichen.periode;
    org.P.periodePouls = per;
    org.P.refractaire = 0.5 * per;
  }
  return org;
}

// ---------------------------------------------------------------- le raid (lot R9 du J3 ; partie 2 § 2.8 ; J3-34)
//
// Le raid enchaîne des actions déjà définies. Calendrier, depuis le tic d'annonce t_A (une décision des rivales, tic ≡ 2
// mod 10 : tous les temps du calendrier tombent sur des décisions, et avancerRaid les joue à l'étape des rivales, avant la
// décision) :
//   t_A        raidAnnonce { rivale, pont, tEffet }, épingle d'Appel d'étendue à ≤ 2 cellules du pont visé (commande
//              `appeler`) ; genre 10 au champ 24 jusqu'à t_A + 360 ;
//   t_A + 180  Poussée de min(120 ; trésor S) vers l'épingle (poussee.js, pousser, quantiteRaid) ;
//   t_A + 240  l'épingle est levée ; Morsure sur ce front (commande `mordre`) ; coupe étrangère 1 sur ce pont (`couper`) ;
//   t_A + 300  coupe étrangère 2, le même segment ;
//   t_A + 360  fin du raid ; la Morsure est retirée ; les pertes sont comptées ;
//   t_A + 420  raidFini { rivale, sauve, pertes } ; sauve selon pontSauve.
// Pendant le raid (t_A à t_A + 360), la décision de Carmin ne joue que le raid (rivale.js, decider).
// Choix du lot R9 (le cahier ne les écrit pas ; lot-r9.md § 4) :
// - le pont visé est lu sur les structures visibles du joueur (lireStructures : type pont, attribut isole ≥ 1 : sa coupe
//   isole au moins un gisement) ; « le côté isolé » est la part du corps du joueur que la recherche depuis ses cœurs non
//   provisoires, à travers ses cellules (8 voisines, pas ouverts), n'atteint plus quand les cellules du pont et leurs 8
//   voisines sont ôtées ; « la matière de gisement » de ce côté est la somme des restes des gisements (sans doublon) qu'une
//   de ses cellules touche ; « à portée » : la cellule du pont la plus proche de Carmin (le plus petit d_r des cellules à
//   ≤ 2 d'elle, euclidienne, le disque où l'épingle se pose ; départage par indice) est à d_r ≤ 60 ; départage par le
//   numéro de la structure ;
// - l'épingle : la cellule libre (ni mur ni cellule) à ≤ 2 (euclidienne) de cette cellule du pont, de plus petit d_r,
//   départagée par indice ; sans elle, pas de raid ;
// - le segment des coupes traverse le pont en cette cellule, perpendiculaire à sa corde (de la plus petite à la plus
//   grande cellule, par indice, des cellules du pont à ≤ 3 de la cellule visée), de ± 2 cellules, comme les Ponts vus ;
// - la Morsure vise la cellule du joueur révélée à Carmin la plus proche (euclidienne) de l'épingle, à ≤ 5 cellules,
//   départagée par indice ;
// - les gisements que le pont sert, à t_A : ceux du côté isolé (8 au plus) ; « aucun cœur perdu » : le joueur a au moins
//   autant de cœurs à t_A + 420 qu'à t_A ;
// - pertes : les cellules du joueur à ≤ 3 de l'épingle à t_A + 240 (fenêtre 7 × 7) qui ne sont plus au joueur à t_A + 360.


const RD = DONNEES_RIVALES.raid, G = GENRES_INTENTION, RONDE_RAID = 1800, PORTEE = DONNEES_RIVALES.estimateurs.portee;
const GISEMENTS_RAID = 8;

/** Le genre d'un raid (champ 24 et candidat de la décision). */
export const GENRE_RAID = G.raid;

/** La ronde du tic t (1 : la première). */
export const rondeDe = t => Math.floor(t / RONDE_RAID) + 1;

// tableaux de travail du raid (alloués au premier appel)
function travailRaid(monde) {
  let T = monde.travail.raid;
  if (T) return T;
  const N = monde.N;
  T = monde.travail.raid = {
    structs: [], ote: new Uint8Array(N), vu: new Uint8Array(N), file: new Int32Array(N), otees: new Int32Array(N),
    gis: new Int32Array(GISEMENTS_RAID), cand: nouveauCandidat(), g: new Float64Array(5), gp: new Float64Array(5),
    // le côté isolé réécrit (lot R9b, décision 134) : l'arbre de la recherche depuis les cœurs (parent, marque d'appel
    // `arbre`, taille des sous-arbres, rang `pre` et son inverse `noeud`, `suivant` pour les poser), les cellules du
    // joueur sur un gisement (gcel ; grang : les rangs de celles de l'arbre, croissants ; hors : la place dans la liste
    // des autres), et, par Pont, les marques de son anneau ôté (oteM), les rangs ôtés (ds), les intervalles salis (ms,
    // me), les places dans la liste des cellules salies (sales), la marque atteinte ou isolée (statut), celle de la
    // recherche locale (vuB). Marques par numéro (gen, m, b) : rien à effacer. (Noms distincts des tableaux du candidat :
    // g et gp sont les gains, ci-dessus.)
    parent: new Int32Array(N), arbre: new Int32Array(N), taille: new Int32Array(N), pre: new Int32Array(N),
    suivant: new Int32Array(N), noeud: new Int32Array(N), gcel: new Int32Array(N), grang: new Int32Array(N),
    hors: new Int32Array(N), oteM: new Int32Array(N), ds: new Int32Array(N), ms: new Int32Array(N), me: new Int32Array(N),
    sales: new Int32Array(N), statut: new Int32Array(N), vuB: new Int32Array(N),
    gen: 0, m: 0, b: 0, ngc: 0, ngr: 0, nhors: 0, nm: 0, visites: 0, matiere: 0,
    // le pont retenu par le dernier calcul (candidatRaid)
    choix: { pont: -1, cellulePont: -1, cibleX: -1, cibleY: -1, x0: 0, y0: 0, x1: 0, y1: 0, nGis: 0, gis: new Int32Array(GISEMENTS_RAID) },
    cAppeler: { type: 'appeler', org: 0, x: 0, y: 0, typeAppel: 'etendue' },
    cPousser: { type: 'pousser', org: 0, epingle: 0 },
    cMordre: { type: 'mordre', org: 0, cible: 1, x: 0, y: 0 },
    cCouper: { type: 'couper', org: 0, x0: 0, y0: 0, x1: 0, y1: 0, cible: 1 },
  };
  return T;
}

const ouvertPas = (monde, i, d) => (monde.mur[i + monde.pasX[d]] | monde.mur[i + monde.pasY[d]]) === 0;
const executer = (monde, c) => { const f = monde.executeurs[c.type]; if (f) f(monde, c); };

// la recherche depuis les cœurs non provisoires du joueur q, à travers ses cellules non ôtées (T.ote) ; marque T.vu ;
// rend le nombre de cellules atteintes (rangées dans T.file)
function atteindre(monde, q, T) {
  const { proprio, voisin } = monde, Q = monde.organismes[q], cs = Q.etat.coeurs, vu = T.vu, file = T.file, ote = T.ote;
  let nf = 0, lu = 0;
  for (let k = 0; k < cs.length; k++) {
    const i = cs[k].cellule;
    if (cs[k].provisoire === 1 || i < 0 || proprio[i] !== q || ote[i] === 1 || vu[i] === 1) continue;
    vu[i] = 1; file[nf++] = i;
  }
  while (lu < nf) {
    const i = file[lu++];
    for (let d = 0; d < 8; d++) {
      const j = i + voisin[d];
      if (proprio[j] !== q || ote[j] === 1 || vu[j] === 1 || !ouvertPas(monde, i, d)) continue;
      vu[j] = 1; file[nf++] = j;
    }
  }
  return nf;
}
// t[0 .. n) rangés par ordre croissant, sur place, sans allocation (tri par tas ; des entiers distincts ou non, l'ordre
// rendu ne dépend que des valeurs). Lot R9b : remplace le tri natif d'un sous-tableau typé de db68a92 et 86681bf, que
// tests/etat.test.mjs (« tri déterministe ») refuse hors d'alea.js.
function rangerEntiers(t, n) {
  for (let a = (n >> 1) - 1; a >= 0; a--) tamiser(t, a, n);
  for (let f = n - 1; f > 0; f--) { const x = t[0]; t[0] = t[f]; t[f] = x; tamiser(t, 0, f); }
}
function tamiser(t, a, n) {
  const x = t[a];
  for (;;) {
    let c = 2 * a + 1; if (c >= n) break;
    if (c + 1 < n && t[c + 1] > t[c]) c++;
    if (t[c] <= x) break;
    t[a] = t[c]; a = c;
  }
  t[a] = x;
}
function effacerVus(T, nf) { const vu = T.vu, file = T.file; for (let a = 0; a < nf; a++) vu[file[a]] = 0; }

// Le côté isolé d'un Pont (lot R9b, décision 134 : le calcul est réécrit, ses résultats égaux à ceux du lot R9, essai
// tests/raid-cout.test.mjs). Le lot R9 cherchait, pour chaque Pont, toutes les cellules atteintes depuis les cœurs non
// provisoires, Pont et 8 voisines ôtés, puis parcourait toute la liste du joueur : deux passes sur le corps par Pont. Ici,
// une fois par appel de candidatRaid, la recherche depuis ces cœurs sans rien ôter (son arbre : parent ; chaque cellule y
// reçoit son rang `pre` dans un parcours en profondeur de l'arbre et la taille de son sous-arbre, si bien que les
// descendants d'une cellule u sont les rangs [pre[u], pre[u] + taille[u])) et la liste des cellules du joueur sur un
// gisement. Puis, pour chaque Pont à portée, seules ces cellules-là sont jugées : une cellule dont le chemin d'arbre
// jusqu'à un cœur évite l'anneau ôté (« propre » : son rang hors des intervalles des cellules ôtées) reste atteinte ; les
// autres (« salies ») sont atteintes si une recherche locale, l'anneau ôté, rencontre une cellule propre ou déjà atteinte,
// isolées si elle s'épuise. Même relation de voisinage (8 voisines du joueur, pas ouverts), mêmes cœurs de départ : une
// composante du corps, l'anneau ôté, touche un cœur non ôté si et seulement si elle porte une cellule propre (le cœur
// lui-même l'est). Les gisements sont pris dans l'ordre de la liste du joueur, 8 au plus, sans doublon, comme au lot R9.
// `visites` compte les cellules parcourues : la recherche et ses deux passes (tailles, rangs), les anneaux, les cellules
// salies et les recherches locales.

// une fois par appel : l'arbre de la recherche depuis les cœurs non provisoires du joueur q (rien d'ôté), ses rangs, et
// les cellules du joueur sur un gisement : les rangs de celles de l'arbre, croissants (grang), et la place dans la liste
// de celles hors de l'arbre (hors)
function preparerCotes(monde, q, T) {
  const { proprio, voisin, gisement, mur, pasX, pasY } = monde, Q = monde.organismes[q], cs = Q.etat.coeurs, file = T.file, parent = T.parent, arbre = T.arbre;
  const taille = T.taille, pre = T.pre, suivant = T.suivant, noeud = T.noeud, gcel = T.gcel;
  if (T.gen >= 0x3fffffff) { arbre.fill(0); T.gen = 0; }
  const gen = ++T.gen;
  let nf = 0, lu = 0, n = 0;
  for (let k = 0; k < cs.length; k++) {
    const i = cs[k].cellule;
    if (cs[k].provisoire === 1 || i < 0 || proprio[i] !== q || arbre[i] === gen) continue;
    arbre[i] = gen; parent[i] = -1; taille[i] = 1; file[nf++] = i;
  }
  while (lu < nf) {
    const i = file[lu++];
    if (gisement[i] !== 0) gcel[n++] = i;
    for (let d = 0; d < 8; d++) {
      const j = i + voisin[d];
      if (proprio[j] !== q || arbre[j] === gen || (mur[i + pasX[d]] | mur[i + pasY[d]]) !== 0) continue;
      arbre[j] = gen; parent[j] = i; taille[j] = 1; file[nf++] = j;
    }
  }
  // tailles des sous-arbres (de la fin de la recherche vers ses débuts), puis rangs (chaque enfant prend la suite de son
  // parent) : les descendants de u ont les rangs [pre[u], pre[u] + taille[u])
  for (let a = nf - 1; a >= 0; a--) { const i = file[a], p = parent[i]; if (p >= 0) taille[p] += taille[i]; }
  let r = 0;
  for (let a = 0; a < nf; a++) {
    const i = file[a], p = parent[i];
    if (p < 0) { pre[i] = r; r += taille[i]; } else { pre[i] = suivant[p]; suivant[p] += taille[i]; }
    suivant[i] = pre[i] + 1; noeud[pre[i]] = i;
  }
  T.visites += 3 * nf;
  // les cellules sur un gisement : celles que la recherche a vues ; si l'arbre ne couvre pas tout le corps, toute la
  // liste (des cellules hors de l'arbre y sont)
  const grang = T.grang, hors = T.hors, pos = monde.pos;
  let ng = 0, nh = 0;
  if (nf === Q.n) for (let k = 0; k < n; k++) grang[ng++] = pre[gcel[k]];
  else {
    const liste = Q.liste; n = 0;
    for (let a = 0; a < Q.n; a++) {
      const i = liste[a]; if (gisement[i] === 0) continue;
      n++; if (arbre[i] === gen) grang[ng++] = pre[i]; else hors[nh++] = pos[i];
    }
    T.visites += Q.n;
  }
  rangerEntiers(grang, ng);
  T.ngc = n; T.ngr = ng; T.nhors = nh;
}

// la cellule i (dans l'arbre) est-elle salie par l'anneau ôté, son rang dans l'un des intervalles retenus (disjoints,
// rangés) ?
function salie(T, i) {
  const v = T.pre[i], ms = T.ms, me = T.me;
  let lo = 0, hi = T.nm;
  while (lo < hi) { const mid = (lo + hi) >> 1; if (ms[mid] <= v) lo = mid + 1; else hi = mid; }
  return lo > 0 && v < me[lo - 1];
}

// la cellule c (dans l'arbre, hors de l'anneau ôté du Pont m) reste-t-elle atteinte ? (statut = 2m + 1 atteinte,
// 2m + 2 isolée, pour toute la composante parcourue)
function atteinteSansPont(monde, q, T, c, m) {
  const statut = T.statut, A1 = 2 * m + 1, A2 = 2 * m + 2, s = statut[c];
  if (s === A1) return true;
  if (s === A2) return false;
  const { proprio, voisin, mur, pasX, pasY } = monde, oteM = T.oteM, vuB = T.vuB, file = T.file, arbre = T.arbre, gen = T.gen;
  if (T.b >= 0x3fffffff) { vuB.fill(0); T.b = 0; }
  const b = ++T.b;
  let nf = 1, lu = 0, trouve = false;
  file[0] = c; vuB[c] = b;
  while (lu < nf) {
    const i = file[lu++];
    if (statut[i] === A1 || (arbre[i] === gen && !salie(T, i))) { trouve = true; break; }
    for (let d = 0; d < 8; d++) {
      const j = i + voisin[d];
      if (proprio[j] !== q || oteM[j] === m || vuB[j] === b || (mur[i + pasX[d]] | mur[i + pasY[d]]) !== 0) continue;
      vuB[j] = b; file[nf++] = j;
    }
  }
  T.visites += lu;
  const code = trouve ? A1 : A2;
  for (let a = 0; a < nf; a++) statut[file[a]] = code;
  return trouve;
}

// Décision 139 (c) du cahier du J3 (lot R9c) : le Choix du lot R9 (« le Pont et ses 8 voisines ôtés ») est complété, un
// cœur dans l'anneau reste du côté relié. Lecture du lot (Choix R9c-2) : pour chaque cœur non provisoire du joueur q dont
// la cellule est ôtée (anneau m), les cellules non ôtées du joueur les plus proches de lui, en pas (8 voisines, pas
// ouverts) à travers ses cellules ôtées, sont des départs de la recherche : leur composante, l'anneau ôté, est notée
// atteinte (statut 2m + 1), et atteinteSansPont la lit. Forme d'avant : un cœur ôté ne partait de rien (atteindre et
// preparerCotes le sautent), et tout le corps qu'il tenait était compté isolé.
function relierCoeursOtes(monde, q, T, m) {
  const { proprio, voisin, mur, pasX, pasY } = monde, cs = monde.organismes[q].etat.coeurs, oteM = T.oteM, vuB = T.vuB, file = T.file, ds = T.ds, statut = T.statut, A1 = 2 * m + 1;
  for (let k = 0; k < cs.length; k++) {
    const h = cs[k].cellule;
    if (cs[k].provisoire === 1 || h < 0 || proprio[h] !== q || oteM[h] !== m) continue;
    if (T.b >= 0x3fffffff) { vuB.fill(0); T.b = 0; }
    const b = ++T.b;
    // couches de la recherche à travers les cellules ôtées (file[deb .. fin)), jusqu'à la première qui touche une cellule
    // non ôtée : ces cellules-là (ds[0 .. ng)) sont les départs
    let deb = 0, fin = 1, ng = 0;
    file[0] = h; vuB[h] = b;
    while (deb < fin && ng === 0) {
      const f0 = fin;
      for (let a = deb; a < f0; a++) {
        const i = file[a];
        for (let d = 0; d < 8; d++) {
          const j = i + voisin[d];
          if (proprio[j] !== q || vuB[j] === b || (mur[i + pasX[d]] | mur[i + pasY[d]]) !== 0) continue;
          vuB[j] = b;
          if (oteM[j] === m) file[fin++] = j; else ds[ng++] = j;
        }
      }
      deb = f0;
    }
    T.visites += fin;
    // la composante des départs, l'anneau ôté, est atteinte
    let nf = 0, lu = 0;
    for (let a = 0; a < ng; a++) { const j = ds[a]; if (statut[j] !== A1) { statut[j] = A1; file[nf++] = j; } }
    while (lu < nf) {
      const i = file[lu++];
      for (let d = 0; d < 8; d++) {
        const j = i + voisin[d];
        if (proprio[j] !== q || oteM[j] === m || statut[j] === A1 || (mur[i + pasX[d]] | mur[i + pasY[d]]) !== 0) continue;
        statut[j] = A1; file[nf++] = j;
      }
    }
    T.visites += lu;
  }
}

// le côté isolé du pont P (cellules et leurs 8 voisines ôtées) : les gisements que ses cellules touchent dans T.gis ; rend
// leur nombre (0 si aucune cellule sur un gisement n'est isolée ; le lot R9 rendait −1 quand aucune cellule n'était
// isolée, et candidatRaid écarte l'un comme l'autre) ; T.matiere reçoit la somme de leurs restes. preparerCotes d'abord.
function coteIsole(monde, q, P, T) {
  const { proprio, voisin, gisement, pos } = monde, oteM = T.oteM, gis = T.gis, Gs = monde.etat.gisements, arbre = T.arbre, gen = T.gen;
  const pre = T.pre, taille = T.taille, noeud = T.noeud, ds = T.ds, ms = T.ms, me = T.me, grang = T.grang, ngr = T.ngr, sales = T.sales;
  const liste = monde.organismes[q].liste;
  if (T.m >= 0x1fffffff) { oteM.fill(0); T.statut.fill(0); T.m = 0; }
  const m = ++T.m;
  // l'anneau ôté, et les rangs de ses cellules dans l'arbre
  let nd = 0, na = 0;
  for (let a = 0; a < P.nCellules; a++) {
    const c = P.cellules[a];
    for (let d = -1; d < 8; d++) {
      const j = d < 0 ? c : c + voisin[d];
      if (oteM[j] === m || (d >= 0 && proprio[j] !== q)) continue;
      oteM[j] = m; na++;
      if (arbre[j] === gen) ds[nd++] = pre[j];
    }
  }
  // les intervalles salis : ceux des cellules ôtées, rangés ; ceux d'un arbre sont emboîtés ou disjoints, on garde les
  // plus grands
  rangerEntiers(ds, nd);
  let nm = 0;
  for (let a = 0; a < nd; a++) {
    const s = ds[a];
    if (nm > 0 && s < me[nm - 1]) continue;
    ms[nm] = s; me[nm] = s + taille[noeud[s]]; nm++;
  }
  T.nm = nm;
  // (décision 139 c, lot R9c) un cœur dans l'anneau reste du côté relié
  relierCoeursOtes(monde, q, T, m);
  // les cellules sur un gisement salies (dans un intervalle) ou hors de l'arbre, par leur place dans la liste, rangées
  let ns = 0;
  for (let a = 0; a < nm; a++) {
    let lo = 0, hi = ngr;
    while (lo < hi) { const mid = (lo + hi) >> 1; if (grang[mid] < ms[a]) lo = mid + 1; else hi = mid; }
    for (let t = lo; t < ngr && grang[t] < me[a]; t++) sales[ns++] = pos[noeud[grang[t]]];
  }
  for (let h = 0; h < T.nhors; h++) sales[ns++] = T.hors[h];
  rangerEntiers(sales, ns);
  T.visites += na + ns;
  let ng = 0, matiere = 0;
  for (let a = 0; a < ns; a++) {
    const i = liste[sales[a]];
    if (oteM[i] === m) continue;
    if (arbre[i] === gen && atteinteSansPont(monde, q, T, i, m)) continue;
    const g = gisement[i];
    let deja = false; for (let b = 0; b < ng; b++) if (gis[b] === g) { deja = true; break; }
    if (deja || ng >= GISEMENTS_RAID) continue;
    gis[ng++] = g; matiere += Gs[g].reste;
  }
  T.matiere = matiere;
  return ng;
}

/**
 * Le candidat raid de Carmin r (partie 2 § 2.8 ; lot R9) : Carmin (souche 3, rivale), à l'acte II, dans un lieu qui donne
 * `raids` (monde.etatJ2.lieu.raids), à la ronde desRonde ou après, au plus un raid par ronde, aucun raid en cours, hors
 * Pacte avec le joueur, les notions appel, poussee, morsure et coupe ouvertes, 3 jetons disponibles (libres, aucun
 * télégraphe qui en prendra un) ; un pont du joueur visible, à portée, qui sert au moins un gisement (voir l'en-tête).
 * `sortie` (un candidat, nouveauCandidat) reçoit genre 10, cible 1, x, y (l'épingle), rang (la cellule du pont), ses g_p
 * dans `g` (Float64Array(5) : la somme des parts, Poussée, Morsure et deux coupes) et son prix (la somme des prix).
 * Rend vrai s'il existe. La session de d_r de r doit être ouverte (preparerEstimateurs).
 */
export function candidatRaid(monde, r, sortie, g, disponibles) {
  const org = monde.organismes[r], lieu = monde.etatJ2 !== undefined ? monde.etatJ2.lieu : undefined;
  if (!estCarmin(org) || lieu === undefined || lieu.raids === undefined || lieu.raids === null || (monde.etat.acte | 0) < 2) return false;
  const ronde = rondeDe(monde.tic), E = org.etatJ2;
  if (ronde < (lieu.raids.desRonde | 0) || E.dernierRaidRonde >= ronde || E.raid.phase !== 0) return false;
  if (disponibles < RD.jetons || sousPacte(monde, r)) return false;
  if (!notionOuverte(monde, 'appel') || !notionOuverte(monde, 'poussee') || !notionOuverte(monde, 'morsure') || !notionOuverte(monde, 'coupe')) return false;
  const J = monde.organismes[1];
  if (J === undefined || J.n === 0 || !J.structEtat) return false;
  const T = travailRaid(monde), S = T.structs, ns = lireStructures(monde, J, S), L = monde.L, ch = T.choix;
  let best = -1, bm = -1, prepare = false;
  T.visites = 0;
  for (let s = 0; s < ns; s++) {
    const P = S[s];
    if (P.type !== 'pont' || !(P.a.isole >= 1) || P.nCellules === 0) continue;
    // la cellule du pont la plus proche de Carmin
    let mi = -1, md = Infinity;
    for (let a = 0; a < P.nCellules; a++) {
      const v = P.cellules[a];
      const vx = v % L, vy = (v - vx) / L;
      let dv = Infinity;
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
        if (dx * dx + dy * dy > 4) continue;
        const X = vx + dx, Y = vy + dy; if (X < 1 || Y < 1 || X >= L - 1 || Y >= monde.H - 1) continue;
        const x = distanceRivale(monde, Y * L + X); if (x < dv) dv = x;
      }
      if (dv < md || (dv === md && v < mi)) { mi = v; md = dv; }
    }
    if (!(md <= PORTEE)) continue;
    // (lot R9b : l'arbre des cœurs et les cellules sur un gisement, une fois par appel, au premier Pont à portée)
    if (!prepare) { preparerCotes(monde, 1, T); prepare = true; }
    const ng = coteIsole(monde, 1, P, T);
    if (ng <= 0) continue;
    const m = T.matiere;
    if (m > bm || (m === bm && P.numero < S[best].numero)) {
      best = s; bm = m; ch.pont = P.numero; ch.cellulePont = mi; ch.nGis = ng;
      for (let a = 0; a < ng; a++) ch.gis[a] = T.gis[a];
    }
  }
  if (best < 0) return false;
  const P = S[best], mi = ch.cellulePont, mx = mi % L, my = (mi - mx) / L;
  // l'épingle : la cellule libre à ≤ 2 de la cellule du pont, de plus petit d_r
  let ep = -1, ed = Infinity;
  for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
    if (dx * dx + dy * dy > 4) continue;
    const X = mx + dx, Y = my + dy; if (X < 1 || Y < 1 || X >= L - 1 || Y >= monde.H - 1) continue;
    const i = Y * L + X; if (monde.mur[i] !== 0 || monde.proprio[i] !== 0) continue;
    const d = distanceRivale(monde, i);
    if (d < ed || (d === ed && i < ep)) { ep = i; ed = d; }
  }
  if (ep < 0 || ed === Infinity) return false;
  // le segment : perpendiculaire à la corde des cellules du pont à ≤ 3 de la cellule visée
  let lo = mi, hi = mi;
  for (let a = 0; a < P.nCellules; a++) {
    const v = P.cellules[a], vx = v % L, vy = (v - vx) / L;
    if (Math.abs(vx - mx) > 3 || Math.abs(vy - my) > 3) continue;
    if (v < lo) lo = v; if (v > hi) hi = v;
  }
  const dx = (hi % L) - (lo % L), dy = ((hi - (hi % L)) / L) - ((lo - (lo % L)) / L), nn = Math.sqrt(dx * dx + dy * dy);
  const nx = nn > 0 ? -dy / nn : 0, ny = nn > 0 ? dx / nn : 1;
  ch.x0 = Math.round(mx - 2 * nx); ch.y0 = Math.round(my - 2 * ny); ch.x1 = Math.round(mx + 2 * nx); ch.y1 = Math.round(my + 2 * ny);
  ch.cibleX = ep % L; ch.cibleY = (ep - ch.cibleX) / L;
  // la valeur : la somme des estimateurs de ses parts (Poussée vers l'épingle, Morsure sur la cellule du joueur la plus
  // proche de l'épingle, deux coupes sur le segment), le prix : la somme des prix
  const gp = T.gp, k = T.cand;
  let prix = estimerPousseeRaid(monde, r, ch.cibleX, ch.cibleY, gp);
  for (let p = 0; p < 5; p++) g[p] = gp[p];
  const cm = cibleMorsure(monde, org, ch.cibleX, ch.cibleY);
  if (cm >= 0) {
    k.genre = G.morsure; k.cible = 1; k.x = cm % L; k.y = (cm - k.x) / L; k.x1 = -1; k.y1 = -1; k.cellules = null; k.n = 0;
    estimerCandidat(monde, r, k, gp); prix += k.prix;
    for (let p = 0; p < 5; p++) g[p] += gp[p];
  } else prix += DONNEES_RIVALES.estimateurs.prixMorsure;
  k.genre = G.coupeEtrangere; k.cible = 1; k.x = ch.x0; k.y = ch.y0; k.x1 = ch.x1; k.y1 = ch.y1; k.cellules = null; k.n = 0;
  estimerCandidat(monde, r, k, gp); prix += 2 * k.prix;
  for (let p = 0; p < 5; p++) g[p] += 2 * gp[p];
  sortie.genre = G.raid; sortie.cible = 1; sortie.x = ch.cibleX; sortie.y = ch.cibleY; sortie.x1 = -1; sortie.y1 = -1;
  sortie.valeur = 0; sortie.cellules = null; sortie.n = 0; sortie.id = null; sortie.rang = mi; sortie.prix = prix;
  return true;
}

// la cellule du joueur révélée à Carmin la plus proche (euclidienne) de (x, y), à ≤ 5 cellules ; −1 sans
function cibleMorsure(monde, org, x, y) {
  const L = monde.L, revele = org.revele, proprio = monde.proprio;
  let b = -1, bd = Infinity;
  for (let dy = -5; dy <= 5; dy++) for (let dx = -5; dx <= 5; dx++) {
    const d = dx * dx + dy * dy; if (d > 25) continue;
    const X = x + dx, Y = y + dy; if (X < 1 || Y < 1 || X >= L - 1 || Y >= monde.H - 1) continue;
    const i = Y * L + X; if (proprio[i] !== 1 || revele[i] === 0) continue;
    if (d < bd || (d === bd && i < b)) { b = i; bd = d; }
  }
  return b;
}

/**
 * Lance le raid de Carmin r, dont le candidat vient d'être choisi (candidatRaid, au même tic) : l'épingle d'Appel
 * d'étendue (commande `appeler`, refus publiés), puis, si elle est posée, l'état du raid (phase 1, t_A) et raidAnnonce.
 * Rend vrai si le raid commence.
 */
export function lancerRaid(monde, r) {
  const org = monde.organismes[r], T = travailRaid(monde), ch = T.choix, c = T.cAppeler;
  const n0 = org.etat.numeroIntention;
  c.org = r; c.x = ch.cibleX; c.y = ch.cibleY; c.typeAppel = 'etendue';
  executer(monde, c);
  if (org.etat.numeroIntention === n0 || rangEpingle(org, org.etat.numeroIntention) < 0) return false;
  const R = org.etatJ2.raid, J = monde.organismes[1];
  R.phase = 1; R.tA = monde.tic; R.pont = ch.pont; R.cellulePont = ch.cellulePont; R.epingle = org.etat.numeroIntention; R.morsure = 0;
  R.cibleX = ch.cibleX; R.cibleY = ch.cibleY; R.x0 = ch.x0; R.y0 = ch.y0; R.x1 = ch.x1; R.y1 = ch.y1;
  R.nGisements = ch.nGis; for (let a = 0; a < GISEMENTS_RAID; a++) R.gisements[a] = a < ch.nGis ? ch.gis[a] : 0;
  R.coeurs = J.etat.coeurs.length; R.masque0 = 0; R.masque1 = 0; R.pertes = 0;
  org.etatJ2.dernierRaidRonde = rondeDe(monde.tic);
  publier(monde, 'raidAnnonce', { org: r, rivale: r, pont: ch.cellulePont, tEffet: monde.tic + RD.annonce });
  return true;
}

// le masque des cellules du joueur à ≤ 3 de (x, y), fenêtre 7 × 7 (bits 0 à 24 dans m0, 25 à 48 dans m1)
function masquer(monde, x, y, R) {
  const L = monde.L, proprio = monde.proprio;
  let m0 = 0, m1 = 0, b = 0;
  for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++, b++) {
    if (dx * dx + dy * dy > 9) continue;
    const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= L || Y >= monde.H) continue;
    if (proprio[Y * L + X] !== 1) continue;
    if (b < 25) m0 |= 1 << b; else m1 |= 1 << (b - 25);
  }
  R.masque0 = m0; R.masque1 = m1;
}
function pertesDuMasque(monde, R) {
  const L = monde.L, proprio = monde.proprio;
  let n = 0, b = 0;
  for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++, b++) {
    const bit = b < 25 ? (R.masque0 >>> b) & 1 : (R.masque1 >>> (b - 25)) & 1;
    if (bit === 0) continue;
    const X = R.cibleX + dx, Y = R.cibleY + dy;
    if (proprio[Y * L + X] !== 1) n++;
  }
  return n;
}

/**
 * Avance le raid de la rivale r (étape des rivales, aux tics ≡ 2 mod 10, avant la décision ; partie 2 § 2.8) : joue la
 * part du calendrier qui tombe à ce tic. Chaque part passe par sa commande (refus publiés) ; sous Pacte avec le joueur, la
 * Morsure et les coupes sont refusées « pacte en cours » (décision 131 a). Rend la phase après le pas.
 * `annoncer` (rivale.js, telegraphier ; null ailleurs) : là où ses coupes se parent (décision 256 a), le raid n'en a qu'une, annoncée six secondes avant comme les autres.
 */
export function avancerRaid(monde, r, annoncer = null) {
  const org = monde.organismes[r];
  if (org === undefined || org.etatJ2 === undefined) return 0;
  const R = org.etatJ2.raid;
  if (R.phase === 0) return 0;
  const T = travailRaid(monde), t = monde.tic - R.tA, L = monde.L;
  if (org.n === 0) { R.phase = 0; return 0; }
  if (R.phase === 1 && t >= RD.annonce) {
    const c = T.cPousser; c.org = r; c.epingle = R.epingle;
    if (!notionOuverte(monde, 'poussee')) refuser(monde, c, r, 'notion fermée');
    else if (rangEpingle(org, R.epingle) < 0) refuser(monde, c, r, 'intention inconnue');
    else pousser(monde, c, RD.poussee);
    R.phase = 2;
    if (annoncer !== null) annoncer(monde, org, G.coupeEtrangere, R.x0, R.y0, 1, R.x1, R.y1, 0);
  } else if (R.phase === 2 && t >= RD.annonce + 60) {
    // fin de la Poussée ; l'épingle est levée (son jeton verrouillé 60 tics) ; Morsure ; coupe 1
    if (rangEpingle(org, R.epingle) >= 0) leverEpingle(monde, org, R.epingle);
    masquer(monde, R.cibleX, R.cibleY, R);
    const m = T.cMordre, cm = cibleMorsure(monde, org, R.cibleX, R.cibleY), pacte = sousPacte(monde, r);
    m.org = r; m.cible = 1; m.x = cm >= 0 ? cm % L : R.cibleX; m.y = cm >= 0 ? (cm - (cm % L)) / L : R.cibleY;
    if (pacte) refuser(monde, m, r, 'pacte en cours');
    else if (cm < 0) refuser(monde, m, r, 'cible invalide');
    else {
      const n0 = org.etat.numeroIntention;
      executer(monde, m);
      R.morsure = org.etat.numeroIntention !== n0 ? org.etat.numeroIntention : 0;
    }
    if (annoncer === null) couperRaid(monde, r, R, T, pacte);
    R.phase = 3;
  } else if (R.phase === 3 && t >= RD.annonce + 120) {
    if (annoncer === null) couperRaid(monde, r, R, T, sousPacte(monde, r));
    R.phase = 4;
  } else if (R.phase === 4 && t >= RD.duree) {
    if (R.morsure > 0) { const a = rangEpingle(org, R.morsure); if (a >= 0 && org.etat.intentions[a].type === TYPE_MORSURE) leverEpingle(monde, org, R.morsure); }
    R.morsure = 0;
    R.pertes = pertesDuMasque(monde, R);
    R.phase = 5;
  } else if (R.phase === 5 && t >= RD.duree + 60) {
    const sauve = pontSauve(monde, R);
    publier(monde, 'raidFini', { org: r, rivale: r, sauve, pertes: R.pertes });
    noterRaidFini(monde, r, sauve, R.pertes);
    viderRaid(R);
  }
  return R.phase;
}

function couperRaid(monde, r, R, T, pacte) {
  const c = T.cCouper; c.org = r; c.cible = 1; c.x0 = R.x0; c.y0 = R.y0; c.x1 = R.x1; c.y1 = R.y1;
  if (pacte) { refuser(monde, c, r, 'pacte en cours'); return; }
  executer(monde, c);
}

/** Remet l'état du raid à sa valeur de chargement (dernierRaidRonde gardé). */
export function viderRaid(R) {
  R.phase = 0; R.tA = 0; R.pont = 0; R.cellulePont = 0; R.epingle = 0; R.morsure = 0; R.cibleX = 0; R.cibleY = 0;
  R.x0 = 0; R.y0 = 0; R.x1 = 0; R.y1 = 0; for (let a = 0; a < R.gisements.length; a++) R.gisements[a] = 0;
  R.nGisements = 0; R.coeurs = 0; R.masque0 = 0; R.masque1 = 0; R.pertes = 0;
}

/**
 * Le pont est-il sauvé (partie 2 § 2.8, « Pont sauvé ») ? Vrai si chaque gisement que le pont visé servait à t_A
 * (raid.gisements) reste relié (une cellule du joueur sur lui, atteinte depuis un cœur non provisoire à travers ses
 * cellules) et si le joueur a au moins autant de cœurs qu'à t_A.
 */
export function pontSauve(monde, raid) {
  const J = monde.organismes[1];
  if (J === undefined || J.n === 0 || J.etat.coeurs.length < raid.coeurs) return false;
  const T = travailRaid(monde), nf = atteindre(monde, 1, T), gisement = monde.gisement, file = T.file;
  let ok = true;
  for (let a = 0; a < raid.nGisements && ok; a++) {
    const g = raid.gisements[a];
    let relie = false;
    for (let b = 0; b < nf; b++) if (gisement[file[b]] === g) { relie = true; break; }
    ok = relie;
  }
  effacerVus(T, nf);
  return ok;
}

/** La phase du raid de r (0 sans raid). */
export function phaseRaid(monde, r) { const o = monde.organismes[r]; return o && o.etatJ2 && o.etatJ2.raid ? o.etatJ2.raid.phase : 0; }

/**
 * Vrai si r est en raid au tic `tic` (de t_A à t_A + 360 compris : phases 1 à 4, et la phase 5 au tic t_A + 360, où
 * avancerRaid vient de la poser) : sa décision ne joue que le raid.
 */
export function enRaid(org, tic) {
  const R = org.etatJ2 !== undefined ? org.etatJ2.raid : undefined;
  return R !== undefined && R.phase >= 1 && (R.phase <= 4 || (R.phase === 5 && tic <= R.tA + RD.duree));
}

