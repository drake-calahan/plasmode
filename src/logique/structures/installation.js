// PLASMODE v2 — structures du réseau : installation et passe. La passe de l'organisme o a lieu une fois par seconde,
// d'un seul tenant, aux tics ≡ 2o − 1 (mod 10), après les morts et les étapes d'une fois par seconde du corps (cahier du
// jalon 1, § 7.4, tâche 6) : deux organismes ne font pas leur passe au même tic. Pour chaque organisme : extraction du
// graphe des veines, analyse (Tarjan, ossature, faces, composantes du corps), détecteurs dans l'ordre du registre,
// tableau de bord, suivi d'identité et événements, records du réseau.
// État déclaré (instantane et restaurer le portent sans code à part) : le champ de cellule masqueVeine et, par organisme,
// structEtat, structPistes, structCellules (voir etat.js) et troncons (les tronçons épais de la trame : rangerTroncons).
// Les tableaux de travail sont créés ici, une fois.

import { champ, champOrganisme, etape, apresRestauration, apresCopie, A_LA_DEMANDE } from '../monde.js';
import { parametresStructures } from './parametres.js';
import { TYPES, NT, T_BOUCLE } from './types.js';
import {
  NE, NF, NJ2, E_INIT, E_PASSE, E_PREMIERE, E_DEBORDE, E_DEBORDE_PASSE, initialiserEtat, D_GISEMENTS, D_NOEUDS, D_SEGMENTS, D_FACES,
  D_CANDIDATS, D_CELLULES_CAND, D_PISTES, D_CELLULES_PISTES, D_PAIRES, D_NOYAUX, D_TERMINAUX, vueEtat, entierEtat, negatifEtat,
} from './etat.js';
import { creerTravail } from './travail.js';
import { rangerSelection, refaireSelection } from './selection.js';
import { lignesAutres, AU_LIGNES, AU_LARGEUR } from './autres.js';
import { majSites, etatSites } from './sites.js';
import { extraire } from './extraction.js';
import { scoresSites } from './scores.js';
import { tarjan, ossature, faces, corps } from './analyse.js';
import { DETECTEURS } from './detecteurs.js';
import { tableau, evenementsReseau } from './tableau.js';
import { suivre } from './suivi.js';
import { prechaufferStructures, chauffeFinie } from './chauffe.js';
import { creerTroncons, couperTroncons } from './troncons.js';
import { quotientParEntier, auDessus } from './decimaux.js';

const STAMP_MAX = 1 << 30;

/**
 * Installe la reconnaissance des structures sur un monde neuf, après les règles du corps et avant les organismes.
 * @param {object} monde
 * @param {object} [options] paramètres nommés (parametres.js : seuils, suivi, capacités)
 */
export function installerStructures(monde, options = {}) {
  const P = parametresStructures(options);
  // une fois par processus, avant de créer les tableaux de travail (ils prennent les formes d'objets que la chauffe a fixées)
  if (P.chauffe) prechaufferStructures(monde);
  champ(monde, 'masqueVeine', { type: Uint8Array });        // masque brut de la dernière passe (hystérésis) ; 0 à la mort de la cellule
  champOrganisme(monde, 'structEtat', { type: Float64Array, taille: NE });
  champOrganisme(monde, 'structPistes', { type: Float64Array, taille: P.maxPistes * NF });
  champOrganisme(monde, 'structCellules', { type: Int32Array, taille: P.cellulesPistes });
  // tronçons épais de la dernière passe (cahier du jalon 1, § 3.5, champ 16) : [n, puis TRONCONS_MAX lignes de
  // TRONCON_LARGEUR valeurs : x0, y0, x1, y1, débit (S par pouls), classe (1 veine, 2 tronc, 3 artère)]
  champOrganisme(monde, 'troncons', { type: Float64Array, taille: 1 + TRONCONS_MAX * TRONCON_LARGEUR });
  // compteurs des types du J2 (etat.js, NT_J1) : champ du J2, que l'empreinte ne compte que s'il a servi
  champOrganisme(monde, 'structJ2', { type: Float64Array, taille: NJ2, j2: true });
  // lignes des autres souches (organismes 2 à 4 : champ 32 de la trame ; autres.js)
  champOrganisme(monde, 'structAutres', { type: Float64Array, taille: AU_LIGNES * AU_LARGEUR, j2: true });
  if (!monde.travail) monde.travail = {};
  const X = creerTravail(monde, P);
  X.troncons = creerTroncons(TRONCONS_MAX);
  monde.travail.structures = X;
  // après la chauffe, le moteur connaît déjà les littéraux des annonces du réseau (ses mondes les ont créés) : les deux
  // passes d'essai d'un monde neuf ne serviraient qu'à allouer (1,2 Kio sur les deux premières passes d'une partie)
  if (chauffeFinie()) X.essaiReseau = 0;
  // les caches déduits des murs et des gisements sont refaits après une restauration
  // (la sélection du joueur, déduite de ses pistes : refaite aussi ; décision 59)
  apresRestauration(monde, () => { X.sitesVersion = -1; X.dGeoValide = false; refaireSelection(monde, X); });
  apresCopie(monde, () => { X.sitesVersion = -1; X.dGeoValide = false; refaireSelection(monde, X); });   // (jumelle du J2 : monde.js, copierMondeDans)
  // l'étape « structures » ne joue qu'aux tics où tombe la passe d'un organisme : structuresDues, à chaque tic juste
  // avant elle, lui en donne la période (1, ou A_LA_DEMANDE : monde.js, avancer) ; qui l'enveloppe (essais, outils) la
  // voit donc une fois par passe, comme une étape d'une fois par seconde
  let e = null;
  etape(monde, 'structuresDues', m => { e.periode = passeDue(m) ? 1 : A_LA_DEMANDE; });
  etape(monde, 'structures', passeDuTic, { periode: A_LA_DEMANDE, phase: -1 });
  e = monde.etapes[monde.etapes.length - 1];
  return monde;
}

/** La passe d'un organisme tombe-t-elle à ce tic ? (tic ≡ 2o − 1 mod 10 pour un organisme o existant) */
function passeDue(monde) { const r = monde.tic % 10; return (r & 1) === 1 && (r + 1) >> 1 < monde.organismes.length; }

/** Étape du tic : la passe de chaque organisme o dont c'est le tic (tic ≡ 2o − 1 mod 10), par numéro croissant. */
export function passeDuTic(monde) {
  const X = monde.travail.structures, orgs = monde.organismes, r = monde.tic % 10;
  if ((r & 1) === 0) return;
  for (let id = (r + 1) >> 1; id < orgs.length; id += 5) passeOrganisme(monde, X, orgs[id]);
}

/** Une passe pour chaque organisme, par numéro croissant, quel que soit le tic (essais et outils). */
export function passeStructures(monde) {
  const X = monde.travail.structures, orgs = monde.organismes;
  for (let id = 1; id < orgs.length; id++) passeOrganisme(monde, X, orgs[id]);
}

/**
 * Prépare la passe de l'organisme `org` : son état (première passe), les seuils à l'échelle de son Dmax, la liste de ses
 * cellules par indice, son cœur, les compteurs de débordement, l'index et l'état des gisements. Exportée pour les essais
 * (qui enchaînent ensuite les étapes de l'extraction une à une).
 */
export function preparer(monde, X, org) {
  // (décision 66 du cahier du jalon 2 : appelée une fois par passe, preparer peut rester sans code compilé ; elle ne lit ni
  // ne calcule aucun décimal. L'état est lu par mots (vueEtat, entierEtat, negatifEtat) ; les seuils à l'échelle du Dmax
  // de l'organisme sont écrits par noterCellule, appelée pour chacune de ses cellules, compilée dès les premières passes).
  // Décision 70 et défaut 20 de la contre-épreuve du lot corps : pour un organisme sans cellule, rien n'est calculé.
  // Rien n'y lit les seuils (chaque lecteur parcourt les cellules, le masque, les sommets ou les liaisons de l'organisme,
  // tous vides ; le tableau de bord rend la main avant X.seuils quand il n'a aucune liaison) : ils gardent les valeurs de
  // la dernière passe d'un organisme à cellules, sans effet (empreintes identiques, docs/v2/j2/lot-corps.md). Appelée
  // seule une fois par passe, seuilsOrganisme pouvait rester sans code compilé (sous charge, file des compilations
  // pleine), et l'interpréteur mettait ses décimaux en boîte, 160 octets à chaque passe d'un organisme mort, qu'un autre
  // organisme vive ou non (tests/tic.test.mjs, tests/alloc-rares.test.mjs)
  const S = org.structEtat, id = org.id, proprio = monde.proprio, N = monde.N;
  X.id = id;
  let v = vueEtat(X, S);
  if (entierEtat(v, S, E_INIT) === 0) { initialiserEtat(S); v = vueEtat(X, S); }
  if (negatifEtat(v, E_PREMIERE)) S[E_PREMIERE] = monde.tic;
  X.tic = monde.tic; X.passe = entierEtat(v, S, E_PASSE); X.premiereTic = entierEtat(v, S, E_PREMIERE);
  let n = 0; for (let i = 0; i < N; i++) if (proprio[i] === id) { noterCellule(X, org, i, n); n++; }
  X.nCellules = n;
  const cs = org.etat ? org.etat.coeurs : null, c = cs && cs.length > 0 ? cs[0].cellule : -1;   // le cœur de départ (coeurs[0])
  X.coeur = Number.isInteger(c) && c >= 0 && c < N && proprio[c] === id ? c : -1;
  X.debordeNoeuds = 0; X.debordeSegments = 0; X.debordeFaces = 0; X.debordeCandidats = 0; X.debordeCellulesCand = 0; X.debordeNoyaux = 0;
  X.debordePistes = 0; X.debordeCellulesPistes = 0; X.debordePaires = 0; X.debordeTerminaux = 0;
  const dT = X.debordeType; for (let t = 0; t < NT; t++) dT[t] = 0;
  X.nCand2 = 0; X.cPos = 0; X.cPleine = false; X.nPaires = 0; X.nNoyaux = 0;
  // tampons : un compteur proche de la limite des entiers remet son tableau à zéro (jamais en pratique : moins de N par passe)
  if (X.stTampon > STAMP_MAX) { X.tampon.fill(0); X.stTampon = 0; }
  if (X.stVis > STAMP_MAX) { X.vis.fill(0); X.stVis = 0; }
  if (X.stSeg > STAMP_MAX) { X.segVu.fill(0); X.stSeg = 0; }
  if (X.stPasse > STAMP_MAX) { X.gMarque.fill(0); X.celNourrieSt.fill(0); X.stPasse = 0; }
  X.stPasse++;
  majSites(monde, X); etatSites(monde, X);
}

/** Seuils de la passe à l'échelle du Dmax de `org` (Dmax/400 ; 400 sans paramètres) : Thi, Tlo, epais, epaisBas. */
function seuilsOrganisme(X, org) {
  const P = X.P, ech = (org.P && org.P.Dmax > 0 ? org.P.Dmax : 400) / 400;
  X.Thi = P.seuilHaut * ech; X.Tlo = P.seuilBas * ech; X.epais = P.plexusEpais * ech; X.epaisBas = P.plexusEpaisBas * ech;
  X.seuils[0] = X.Thi; X.seuils[1] = Math.sqrt(X.Thi);   // (lus par tableau à travers ses primitives)
}

/** Range la cellule i, n-ième de `org` par indice, et écrit les seuils de la passe (les mêmes à chaque cellule ; décision 66). */
function noterCellule(X, org, i, n) { X.cellules[n] = i; seuilsOrganisme(X, org); }

function passeOrganisme(monde, X, org) {
  preparer(monde, X, org);
  extraire(monde, X); analyser(monde, X);
  reconnaitre(monde, X, org);
  rangerTroncons(monde, X, org);
  // les structures visibles du joueur dans l'ordre de la Sélection, recopiées par la trame (champs 15 et 4 ; décision 59)
  if (org.id === 1) rangerSelection(X, org);
  // les scores des sites d'organe du joueur (lot E4 du J3, partie 3 § 2.8 ; scores.js), en lisant sans écrire le monde
  if (org.id === 1) scoresSites(monde, X, org);
}

/** Lignes des tronçons épais gardés par organisme (champ 16 de la trame), et valeurs par ligne. */
export const TRONCONS_MAX = 256, TRONCON_LARGEUR = 6;
/** D moyen minimal d'un tronçon épais, et bornes des classes veine (< 100), tronc (< 900), artère (≥ 900). */
export const D_EPAIS = 16, D_TRONC = 100, D_ARTERE = 900;
const DECOUPE_EPAISSE = Object.freeze({ longueurMin: 0, Dmin: D_EPAIS });   // (une fois : la passe n'alloue rien)

/**
 * Range dans org.troncons les tronçons épais du squelette que la passe vient d'extraire (cahier du jalon 1, § 3.5) : les
 * morceaux des segments (couperTroncons, Dmin 16) dans l'ordre des segments puis le long du segment, 256 au plus (les
 * autres sont comptés dans X.troncons.deborde). Pour chacun : sa première et sa dernière cellule, son débit (la moyenne,
 * sur les arêtes entre ses cellules successives, de 6·Σ_k |Qm_k| : S par pouls, Qm étant par seconde) et sa classe selon
 * son D moyen. Sans allocation.
 */
export function rangerTroncons(monde, X, org) {
  const Tr = X.troncons, sortie = org.troncons, seg = X.segCells, W = X.L, voisin = monde.voisin, Qm = monde.Qm, K = monde.K, acc = X.debitTroncon;
  const n = couperTroncons(X, Tr, DECOUPE_EPAISSE);
  sortie[0] = n;
  // (décision 66 : appelée une fois par passe, elle ne lit que des entiers ; le débit est cumulé par ajouterDebit, appelée
  // à chaque arête, et la moyenne, la classe et les décimaux du tronçon passent par les primitives de decimaux.js)
  for (let r = 0; r < n; r++) {
    const a = Tr.deb[r], b = Tr.fin[r], o = 1 + r * TRONCON_LARGEUR, q0 = seg[a], q1 = seg[b - 1];
    let aretes = 0; acc[0] = 0;
    for (let c = a + 1; c < b; c++) {
      const i = seg[c - 1], j = seg[c];
      let e = -1;
      // (sans branche : l'arête de la direction d est rangée chez j pour une direction impaire, chez i sinon ; une branche
      // prise seulement par les chaînes rangées à rebours des arêtes désoptimisait la fonction le jour de la première)
      for (let d = 0; d < 8; d++) { const ed = 4 * ((d & 1) !== 0 ? j : i) + (d >> 1); e = i + voisin[d] === j ? ed : e; }
      if (e < 0) continue;
      ajouterDebit(acc, Qm, K, e); aretes++;
    }
    // (colonne et ligne par une division exacte : un quotient décimal, même tronqué ensuite, serait mis en boîte)
    const x0 = q0 % W, x1 = q1 % W;
    sortie[o] = x0; sortie[o + 1] = (q0 - x0) / W; sortie[o + 2] = x1; sortie[o + 3] = (q1 - x1) / W;
    quotientParEntier(sortie, o + 4, acc, 0, aretes, 0);
    // (les deux comparaisons à chaque tronçon : la seconde, faite seulement au-delà de 100, n'aurait pas de retour de type
    // avant la première veine épaisse, et désoptimiserait la fonction ce jour-là)
    sortie[o + 5] = 1 + auDessus(Tr.D, r, D_TRONC) + auDessus(Tr.D, r, D_ARTERE);
  }
}
// débit de l'arête e (6·Σ_k |Qm_k|, S par pouls) ajouté au cumul du tronçon, dans l'ordre de l'ancienne somme
function ajouterDebit(acc, Qm, K, e) {
  let q = 0;
  for (let k = 0; k < K; k++) q += Math.abs(Qm[k][e]);
  acc[0] += 6 * q;
}

/** Analyse du graphe extrait : ponts et composantes (Tarjan), ossature, faces, composantes du corps. */
export function analyser(monde, X) { tarjan(X); ossature(X); faces(monde, X); corps(monde, X); }

/**
 * Fin de la passe de l'organisme, après l'extraction et l'analyse : détecteurs, tableau de bord, suivi et événements,
 * records du réseau, débordements. Exportée pour les essais (qui font les étapes précédentes une à une).
 */
export function reconnaitre(monde, X, org) {
  const S = org.structEtat, dT = X.debordeType;
  // capacités du graphe et des gisements : les types qui en dépendent n'annoncent rien de neuf à cette passe. Un gisement
  // ignoré (numéro au-delà de maxGisements) ne compte que s'il est sous une cellule de l'organisme ou de son masque des
  // veines : ailleurs, il ne change rien à ce que l'organisme montre (le débordement est compté dans tous les cas).
  const grapheDeborde = X.debordeNoeuds > 0 || X.debordeSegments > 0;
  let sitesDeborde = 0;
  if (X.sitesIgnores > 0) {
    const gis = monde.gisement, ns = X.nGisIndex, cel = X.cellules, Lm = X.Lmask;
    for (let a = 0; a < X.nCellules && !sitesDeborde; a++) if (gis[cel[a]] > ns) sitesDeborde = 1;
    for (let k = 0; k < X.nMask && !sitesDeborde; k++) if (gis[Lm[k]] > ns) sitesDeborde = 1;
  }
  X.sitesDebordeOrg = sitesDeborde;
  for (let t = 0; t < NT; t++) if ((grapheDeborde && TYPES[t].graphe) || (sitesDeborde && TYPES[t].sites)) dT[t] = 1;
  if (X.debordeFaces > 0) dT[T_BOUCLE] = 1;
  for (let k = 0; k < DETECTEURS.length; k++) DETECTEURS[k](monde, X);
  tableau(monde, X, S);
  suivre(monde, X, org);
  if (org.id >= 2) lignesAutres(monde, X, org);
  evenementsReseau(monde, X, S);
  noterDebordement(S, D_GISEMENTS, X.sitesIgnores); noterDebordement(S, D_NOEUDS, X.debordeNoeuds); noterDebordement(S, D_SEGMENTS, X.debordeSegments);
  noterDebordement(S, D_FACES, X.debordeFaces); noterDebordement(S, D_CANDIDATS, X.debordeCandidats); noterDebordement(S, D_CELLULES_CAND, X.debordeCellulesCand);
  noterDebordement(S, D_PISTES, X.debordePistes); noterDebordement(S, D_CELLULES_PISTES, X.debordeCellulesPistes); noterDebordement(S, D_PAIRES, X.debordePaires);
  noterDebordement(S, D_NOYAUX, X.debordeNoyaux); noterDebordement(S, D_TERMINAUX, X.debordeTerminaux);
  S[E_PASSE] = entierEtat(vueEtat(X, S), S, E_PASSE) + 1;   // (lu par mots : reconnaitre peut rester sans code optimisé ; décision 60)
}
function noterDebordement(S, d, n) { S[E_DEBORDE_PASSE + d] = n; S[E_DEBORDE + d] += n; }
