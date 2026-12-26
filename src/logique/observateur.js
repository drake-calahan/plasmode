// PLASMODE v2 — l'observateur (cahier du jalon 2, § 3.10.10 ; lot 0b, tâche 4 ; J2-14, règle de J2-15) : les accumulateurs
// de la ronde (1 800 tics), le scalpel du Détour et le laborantin de La lampe (Vigilance, lampe), leurs annonces.
//
// - Installation (installerObservateur, par installerRegles, avant les organismes) : le champ `lampe` (Uint8 par cellule,
//   fu10 sous la lampe, 0 ailleurs ; vivant : il tombe avec la cellule), le champ `qmFige` (Float64 par arête, −1 hors du
//   couloir d'une Poussée du joueur, sinon le |Qm| figé au départ) et les tableaux de travail (le compte `sorti` de
//   l'invariant de matière, § 3.10.11, est déclaré par corps.js). Tout est neutre tant qu'aucun observateur n'est
//   configuré : le tic du J1 est inchangé.
// - Configuration (configurerObservateur, par le chargeur des lieux, ou par un essai) : les données `observateur` du lieu
//   (§ 4.3, § 4.5) entrent dans l'état déclaré monde.etatJ2.observateur (genre, tics, réglages, accumulateurs).
// - Étape 3 (effetsDates) : fin de la lampe ; relevé du sol des cellules du joueur (l'extraction du tic) ; couloir de la
//   Poussée du joueur (départ : |Qm| figé ; fin : rendu).
// - Étape 15 (accumuler, à chaque tic ; finDeRonde, tic ≡ 1 799 mod 1 800).
//
// Choix de ce lot (au directeur, rapport du lot 0b, § 11) : l'identité d'une structure, dans la cible d'une annonce, est
// son numéro (celui du champ 15 de la trame) ; à somme égale, la cible est la piste de plus petit rang de type (tronc avant
// pont), puis de plus petit numéro ; une structure « vivante » est une piste visible dont toutes les cellules de l'empreinte
// sont au joueur ; la « chaîne du squelette » est l'ordre de l'empreinte (une cellule de cœur n'y est jamais : la voisine
// suivante la remplace), et au bout d'une chaîne la zone prend les deux suivantes du côté qui existe ; la cellule du
// milieu, qui reçoit la cicatrice, est la puce ; une cellule prélevée laisse du mucus, comme toute cellule morte, et sa
// matière (tissu, stock mobile, réserve et chantier) va en Pertes au bilan ; l'extraction d'une cellule est ce que son sol
// a perdu entre l'étape 3 et l'étape 15 du tic (un gain de sol, des détritus, ne compte pas) ; le couloir d'une Poussée
// est le plus court chemin (pas 5 et 7, murs bloquants, diagonale fermée par un coin de mur) du cœur à l'épingle, élargi
// de 3 cellules (15) de chaque côté, et ses arêtes sont celles entre deux de ses cellules.

import { champ, publier, retirer } from './monde.js';
import { cicatriser, COUPE } from './coupe.js';
import { causeMort } from './rupture.js';
import { CAUSES_RUPTURE, CG_LAMPE, CG_SCALPEL } from './trame-format.js';
import { chocSubi, CHOCS } from './evolution/regles-propres.js';
import { TYPES, T_PONT, T_TRONC } from './structures/types.js';
import { SEL } from './sel.js';
import { estColonie } from './retenue.js';
import { E_NPISTES, NF, P_TYPE, P_NUM, P_DEB, P_N, P_CONFIRME, P_LATENT, P_ETEINTE } from './structures/etat.js';

/** Constantes : durée d'une ronde (tics), lignes des accumulateurs de structures, demi-largeur du couloir (pas de 5). */
export const OBSERVATEUR = Object.freeze({ ronde: 1800, lignes: 64, couloir: 15, genres: Object.freeze({ scalpel: 1, laborantin: 2 }) });

const LOIN = 0x3fffffff;

/**
 * Ajoute n à la vigilance de la ronde (monde.etatJ2.vigilanceAPorter, état déclaré), que la fin de ronde du laborantin
 * ajoute à ses points, comme les +4 d'un Dévorer, puis remet à 0 (lot R1 du J3 ; contrat de la partie 2 § 5.1 pour la
 * partie 1 : une colonie vidée y passe +2, retenue.js). Sans laborantin, l'accumulateur n'est pas lu.
 */
export function vigilance(monde, n) {
  monde.etatJ2.vigilanceAPorter += n;
}

/** L'octant (0 à 7) du vecteur (dx, dy), sans angle : floor(θ/45°), θ = atan2(dy, dx) dans [0°, 360°) ; (0, 0) : 0. */
export function octant(dx, dy) {
  if (dy > 0 || (dy === 0 && dx > 0)) {
    if (dx > 0) return dy < dx ? 0 : 1;
    return dy > -dx ? 2 : 3;
  }
  if (dy === 0 && dx === 0) return 0;
  if (dx < 0) return -dy < -dx ? 4 : 5;
  return -dy > dx ? 6 : 7;
}

/**
 * Point d'appel facteurAbsorption (transport.js ; décision 88 a) : absorption10/10 sur une cellule éclairée (0 à La lampe :
 * sous la lampe, la cellule n'absorbe plus), 1 ailleurs.
 */
export function facteurAbsorption(monde, i) {
  return monde.lampe[i] === 0 ? 1 : monde.etatJ2.observateur.absorption10 / 10;
}

/** Point d'appel facteurEntretien (tissu.js), part de la lampe : fu = fu10/10 sur une cellule éclairée, 1 ailleurs. */
export function facteurLampe(monde, i) {
  const l = monde.lampe[i];
  return l === 0 ? 1 : l / 10;
}

/**
 * Installe l'observateur sur un monde neuf (installerRegles, avant les organismes) : champs et travail. Le compte `sorti`
 * de l'invariant est déclaré une seule fois, par installerCorps (corps.js, avec sortirCellule) : le déclarer ici aussi
 * le compterait deux fois.
 */
export function installerObservateur(monde) {
  const N = monde.N;
  champ(monde, 'lampe', { type: Uint8Array, j2: true });
  champ(monde, 'qmFige', { par: 'arete', defaut: -1, vivant: false, j2: true });
  monde.travail.observateur = {
    // relevé du sol des cellules du joueur à l'étape 3 : cellules, sol, et [nombre, tic du relevé]
    liste: new Int32Array(N), sol: new Float64Array(N), info: new Int32Array([0, -1]),
    // marque des cellules d'une empreinte (génération)
    marque: new Int32Array(N), generation: new Int32Array(1),
    // couloir : distances, prédécesseurs, tas (cellule, clé), marque du couloir
    dist: new Int32Array(N), prec: new Int32Array(N), tas: new Int32Array(8 * N + 8), cles: new Int32Array(8 * N + 8), couloir: new Uint8Array(N),
  };
}

// ---------------------------------------------------------------------------------------------- configuration

const entier = v => Number.isInteger(v);
const ronde = t => entier(t) && t >= 0 && t % OBSERVATEUR.ronde === OBSERVATEUR.ronde - 1;
function refuser(texte) { throw new RangeError(`observateur : ${texte}`); }
function doubles(n, v = 0) { const t = []; for (let a = 0; a < n; a++) t.push(0.5); for (let a = 0; a < n; a++) t[a] = v; return t; }
function entiers(n, v) { const t = []; for (let a = 0; a < n; a++) t.push(v); return t; }

/**
 * Vérifie les interventions 2 (sel) et 3 (antibiotique) du laborantin de l'acte II (cahier du J3, partie 4 § 2.2), dans
 * les données `observateur` d'un lieu ; lève une RangeError (« observateur : … ») sinon. Lue aussi par verifierLieu.
 */
export function verifierInterventions(d) {
  if (!d || d.type !== 'laborantin') return;
  if (d.sel !== undefined) {
    const v = d.sel;
    if (!v || !entier(v.rayon) || v.rayon < 1) refuser(`sel.rayon ${v && v.rayon} (un entier ≥ 1)`);
    if (!entier(v.duree) || v.duree < 1) refuser(`sel.duree ${v.duree} (un entier ≥ 1)`);
  }
  if (d.antibiotique !== undefined) {
    const v = d.antibiotique;
    if (!v || !entier(v.rayon) || v.rayon < 1) refuser(`antibiotique.rayon ${v && v.rayon} (un entier ≥ 1)`);
    if (!entier(v.duree) || v.duree < 1) refuser(`antibiotique.duree ${v.duree} (un entier ≥ 1)`);
    if (!entier(v.perte10) || v.perte10 < 1) refuser(`antibiotique.perte10 ${v.perte10} (un entier ≥ 1 : la perte de P multipliée par perte10/10)`);
  }
}

/**
 * Configure l'observateur du lieu : `donnees` est le champ `observateur` du JSON du lieu (null : aucun, rien ne change),
 * `vigilanceDepart` et `refLieu` ceux du lieu ; `sansIntervention` (option d'essai de J2-15) : les annonces sont faites,
 * mais aucune intervention n'est appliquée. Lève une RangeError sur une donnée fausse.
 */
export function configurerObservateur(monde, donnees, { vigilanceDepart = 0, refLieu = 2000, sansIntervention = false } = {}) {
  if (donnees === null || donnees === undefined) return;
  const d = donnees;
  if (!entier(vigilanceDepart) || vigilanceDepart < 0) refuser(`vigilanceDepart ${vigilanceDepart}`);
  if (!entier(refLieu) || refLieu < 1) refuser(`refLieu ${refLieu}`);
  const O = monde.etatJ2.observateur;
  let genre, tAnnonces = [], tPrelevements = [], cellules = 0, plafond = 0, seuilNiveau = 1, fu10 = 0, duree = 0, absorption10 = 10, abriX = -1, abriY = -1, abriR = 0;
  let forme = 0, lampeGisement = 0, lampeRayon = 0, lampeCicatrice = 0;
  if (d.type === 'scalpel') {
    genre = 1;
    if (!Array.isArray(d.annonces) || !Array.isArray(d.prelevements) || d.annonces.length === 0 || d.annonces.length !== d.prelevements.length) refuser('annonces et prélèvements, deux listes de même longueur');
    for (let a = 0; a < d.annonces.length; a++) {
      if (!ronde(d.annonces[a]) || !ronde(d.prelevements[a]) || d.prelevements[a] <= d.annonces[a]) refuser(`tics ${d.annonces[a]} et ${d.prelevements[a]} (fins de ronde, prélèvement après l'annonce)`);
    }
    if (!entier(d.cellules) || d.cellules < 1 || d.cellules > 3) refuser(`cellules ${d.cellules} (1 à 3)`);
    const c = d.cicatrice;
    if (!c || c.rayon * 5 !== COUPE.cicatrice || c.duree !== COUPE.dureeCicatrice) refuser(`cicatrice ${JSON.stringify(c)} (la règle des coupes : rayon ${COUPE.cicatrice / 5}, ${COUPE.dureeCicatrice} tics)`);
    tAnnonces = d.annonces.slice(); tPrelevements = d.prelevements.slice(); cellules = d.cellules;
  } else if (d.type === 'laborantin') {
    genre = 2;
    if (!entier(d.plafond) || d.plafond < 0) refuser(`plafond ${d.plafond}`);
    if (!entier(d.seuilNiveau) || d.seuilNiveau < 1) refuser(`seuilNiveau ${d.seuilNiveau}`);
    const l = d.lampe;
    if (!l) refuser('lampe absente');
    if (!entier(l.duree) || l.duree < 1 || l.duree >= OBSERVATEUR.ronde) refuser(`lampe.duree ${l.duree}`);
    if (l.forme !== undefined && l.forme !== 'gisement') refuser(`lampe.forme ${l.forme} ('gisement', ou absente : les octants)`);
    verifierInterventions(d);
  } else refuser(`type « ${d.type} »`);
  if (genre === 2 && d.lampe.forme === 'gisement') {
    // décision 89 (a) : la lampe qui brûle le disque du gisement visé ; ni octants, ni famine, ni entretien, ni paillasse
    const l = d.lampe;
    for (const k of ['fu10', 'octants', 'absorption10', 'abri']) if (l[k] !== undefined) refuser(`lampe.${k} (la forme gisement n'en a pas, décision 89)`);
    if (!entier(l.gisement) || l.gisement < 0) refuser(`lampe.gisement ${l.gisement} (un gisement du lieu)`);
    if (!entier(l.rayon) || l.rayon < 1 || l.rayon > 20) refuser(`lampe.rayon ${l.rayon} (1 à 20)`);
    if (!entier(l.cicatrice) || l.cicatrice < 1 || l.cicatrice > OBSERVATEUR.ronde) refuser(`lampe.cicatrice ${l.cicatrice} (1 à ${OBSERVATEUR.ronde} tics)`);
    plafond = d.plafond; seuilNiveau = d.seuilNiveau; duree = l.duree;
    forme = 1; lampeGisement = l.gisement + 1; lampeRayon = l.rayon; lampeCicatrice = l.cicatrice;
  } else if (genre === 2) {
    const l = d.lampe;
    if (!entier(l.fu10) || l.fu10 < 1 || l.fu10 > 255) refuser(`lampe.fu10 ${l.fu10}`);
    if (l.octants !== 2) refuser(`lampe.octants ${l.octants} (une paire d'octants voisins)`);
    // décision 88 (a) : absorption10 (0 à 10 ; 10, rien n'est ôté, si absent) ; abri, la paillasse où la lampe ne tombe pas
    if (l.absorption10 !== undefined && (!entier(l.absorption10) || l.absorption10 < 0 || l.absorption10 > 10)) refuser(`lampe.absorption10 ${l.absorption10} (un entier de 0 à 10)`);
    const ab = l.abri;
    if (ab !== undefined && (!ab || !entier(ab.x) || !entier(ab.y) || !entier(ab.rayon) || ab.rayon < 1)) refuser(`lampe.abri ${JSON.stringify(ab)} ({ x, y, rayon } entiers, rayon ≥ 1)`);
    plafond = d.plafond; seuilNiveau = d.seuilNiveau; fu10 = l.fu10; duree = l.duree;
    if (l.absorption10 !== undefined) absorption10 = l.absorption10;
    if (ab !== undefined) { abriX = ab.x; abriY = ab.y; abriR = ab.rayon; }
  }
  O.points = vigilanceDepart; O.niveau = 0; O.plafond = plafond; O.finRonde = OBSERVATEUR.ronde - 1; O.vigilanceDepart = vigilanceDepart;
  O.genre = genre; O.tAnnonces = tAnnonces; O.tPrelevements = tPrelevements; O.cellules = cellules; O.seuilNiveau = seuilNiveau;
  O.fu10 = fu10; O.duree = duree; O.absorption10 = absorption10; O.abriX = abriX; O.abriY = abriY; O.abriR = abriR; O.refLieu = refLieu; O.sansIntervention = sansIntervention ? 1 : 0;
  // décision 89 (a) : forme 0, les octants (décision 88) ; 1, le disque du gisement visé (numéro du monde), qui brûle
  O.forme = forme; O.lampeGisement = lampeGisement; O.lampeRayon = lampeRayon; O.lampeCicatrice = lampeCicatrice;
  // les interventions 2 (sel) et 3 (antibiotique) du laborantin de l'acte II (cahier du J3, partie 4 § 2.2 ; lot L1) :
  // dans une partie à part de l'état (monde.etatJ2.interventions), neutre sans elles, pour que l'observateur de La lampe
  // garde son empreinte
  if (genre === 2) {
    const I = monde.etatJ2.interventions;
    if (d.sel !== undefined) { I.selRayon = d.sel.rayon; I.selDuree = d.sel.duree; }
    if (d.antibiotique !== undefined) { I.abRayon = d.antibiotique.rayon; I.abDuree = d.antibiotique.duree; I.abPerte10 = d.antibiotique.perte10; }
  }
  const L = OBSERVATEUR.lignes, G = monde.etat.gisements.length + 1;
  O.accumulateurs = {
    sType: entiers(L, -1), sNum: entiers(L, -1), sSomme: doubles(L), gisements: doubles(G), octants: doubles(8),
    extraction: doubles(1), poussee: entiers(1, -1),
  };
}

/** Les accumulateurs en données simples (hors du tic : alloue) : { structures: [{ type, numero, somme }], gisements, octants, extraction }. */
export function lireAccumulateurs(monde) {
  const A = monde.etatJ2.observateur.accumulateurs;
  if (!A || !A.sType) return { structures: [], gisements: [], octants: [0, 0, 0, 0, 0, 0, 0, 0], extraction: 0 };
  const structures = [];
  for (let l = 0; l < A.sType.length; l++) if (A.sType[l] >= 0) structures.push({ type: TYPES[A.sType[l]].nom, numero: A.sNum[l], somme: A.sSomme[l] });
  return { structures, gisements: Array.from(A.gisements), octants: Array.from(A.octants), extraction: A.extraction[0] };
}

// ---------------------------------------------------------------------------------------------- étape 3

/** Étape 3 (lieu) : fin de la lampe ; relevé du sol des cellules du joueur ; couloir de la Poussée du joueur. */
export function effetsDates(monde) {
  const J = monde.etatJ2; if (J === undefined) return;
  const O = J.observateur; if (O.genre === undefined) return;
  const tic = monde.tic, org = monde.organismes[1];
  // la lampe s'éteint après 600 tics : allumée pour l'étape du tissu des tics tEffet + 1 à fin
  const An = O.annonces;
  for (let r = 0; r < An.length; r++) {
    const a = An[r];
    if (a.genre === 2 && a.etat === 1 && tic > a.fin) { monde.lampe.fill(0); a.etat = 2; }
    // J3-61 : l'antibiotique et le sel posé finissent après leur durée (tic fin compris) ; le sel posé est retiré (bit 1
    // seulement : les zones du lieu restent), puis reposé sur le disque d'un sel encore actif
    if (a.genre === GENRE_ANTIBIOTIQUE && a.etat === 1 && tic > a.fin) a.etat = 2;
    if (a.genre === GENRE_SEL && a.etat === 1 && tic > a.fin) { a.etat = 2; retirerSelPose(monde, O); }
  }
  if (org === undefined) return;
  // décision 89 (a) : la lampe qui brûle, allumée (des tics tEffet + 1 à fin) : le disque brûle à chaque tic
  if (O.forme === 1 && O.sansIntervention !== 1) {
    for (let r = 0; r < An.length; r++) { const a = An[r]; if (a.genre === 2 && a.etat === 1 && tic > a.tEffet && tic <= a.fin) brulerDisque(monde, O, org, a); }
  }
  // relevé du sol (tous nutriments) de chaque cellule du joueur
  const T = monde.travail.observateur, liste = org.liste, n = org.n, K = monde.K, R = monde.reserve, sol = T.sol, l = T.liste;
  for (let a = 0; a < n; a++) { const i = liste[a]; let s = 0; for (let k = 0; k < K; k++) s += R[k][i]; l[a] = i; sol[a] = s; }
  T.info[0] = n; T.info[1] = tic;
  // le couloir de la Poussée du joueur : rendu à sa fin, figé à son départ
  const A = O.accumulateurs, P = A.poussee;
  if (P[0] >= 0 && tic >= P[0]) { monde.qmFige.fill(-1); P[0] = -1; }
  const Ps = J.poussees;
  for (let a = 0; a < Ps.length; a++) {
    const p = Ps[a];
    if (p.org === 1 && tic < p.fin && p.fin !== P[0]) { figerCouloir(monde, org, p); P[0] = p.fin; }
  }
}

// tas binaire de (clé, cellule), clé = distance·N + cellule (départage par indice) ; rend la taille
function pousserTas(T, n, cle, i) {
  const tas = T.tas, cles = T.cles; let a = n;
  while (a > 0) { const p = (a - 1) >> 1; if (cles[p] <= cle) break; tas[a] = tas[p]; cles[a] = cles[p]; a = p; }
  tas[a] = i; cles[a] = cle; return n + 1;
}
function tirerTas(T, n) {
  const tas = T.tas, cles = T.cles, dernier = tas[n - 1], cd = cles[n - 1]; n--;
  let a = 0;
  for (;;) {
    let f = 2 * a + 1; if (f >= n) break;
    if (f + 1 < n && cles[f + 1] < cles[f]) f++;
    if (cles[f] >= cd) break;
    tas[a] = tas[f]; cles[a] = cles[f]; a = f;
  }
  tas[a] = dernier; cles[a] = cd; return n;
}

// plus court chemin du § 0 (pas 5 et 7) depuis les sources déjà posées dans T.dist (0), murs bloquants, diagonale fermée
// par un coin de mur ; s'arrête à `but` (≥ 0) ou à la distance `limite`. T.dist doit valoir LOIN ailleurs.
function chemins(monde, T, n, but, limite) {
  const { voisin, mur, pasX, pasY } = monde, N = monde.N, dist = T.dist, prec = T.prec;
  while (n > 0) {
    const i = T.tas[0], c = T.cles[0], di = Math.floor(c / N); n = tirerTas(T, n);
    if (di !== dist[i]) continue;
    if (i === but) return;
    for (let d = 0; d < 8; d++) {
      const j = i + voisin[d], nd = di + (d < 4 ? 5 : 7);
      if (nd > limite || mur[j] || (d >= 4 && (mur[i + pasX[d]] || mur[i + pasY[d]]))) continue;
      if (nd < dist[j]) { dist[j] = nd; prec[j] = i; n = pousserTas(T, n, nd * N + j, j); }
    }
  }
}

/** Le couloir de la Poussée p du joueur : le plus court chemin du cœur à l'épingle, large de 6 ; |Qm| figé sur ses arêtes. */
function figerCouloir(monde, org, p) {
  const T = monde.travail.observateur, N = monde.N, L = monde.L, dist = T.dist, prec = T.prec, co = T.couloir;
  const H = org.etat.coeurs[p.coeur], depart = H === undefined ? -1 : H.cellule;
  let e = null; const I = org.etat.intentions;
  for (let a = 0; a < I.length; a++) if (I[a].n === p.epingle) e = I[a];
  if (depart < 0 || e === null) return;
  const but = Math.round(e.y) * L + Math.round(e.x);
  if (!(but >= 0 && but < N)) return;
  // 1. le chemin
  dist.fill(LOIN); prec.fill(-1); co.fill(0);
  dist[depart] = 0; chemins(monde, T, pousserTas(T, 0, depart, depart), but, LOIN);
  if (dist[but] === LOIN) return;
  // 2. le couloir : à 15 au plus du chemin
  const chemin = [];
  for (let i = but; i >= 0; i = prec[i]) chemin.push(i);
  dist.fill(LOIN); let n = 0;
  for (let a = 0; a < chemin.length; a++) { const i = chemin[a]; dist[i] = 0; n = pousserTas(T, n, i, i); }
  chemins(monde, T, n, -1, OBSERVATEUR.couloir);
  for (let i = 0; i < N; i++) if (dist[i] !== LOIN) co[i] = 1;
  // 3. |Qm| figé sur les arêtes entre deux cellules du couloir (arêtes avant : E, S, SE, SO)
  const voisin = monde.voisin, Qm = monde.Qm, K = monde.K, fige = monde.qmFige;
  for (let i = 0; i < N; i++) {
    if (co[i] === 0) continue;
    for (let c = 0; c < 4; c++) {
      const j = i + voisin[2 * c]; if (j < 0 || j >= N || co[j] === 0) continue;
      const a = 4 * i + c; let q = 0; for (let k = 0; k < K; k++) q += Math.abs(Qm[k][a]);
      fige[a] = q;
    }
  }
}

// ---------------------------------------------------------------------------------------------- étape 15

/** Étape 15, à chaque tic : extraction (par gisement, par octant autour de coeurs[0]) et Σ|Qm| des Ponts et Troncs suivis. */
export function accumuler(monde) {
  const J = monde.etatJ2; if (J === undefined) return;
  const O = J.observateur; if (O.genre === undefined) return;
  const org = monde.organismes[1]; if (org === undefined) return;
  const A = O.accumulateurs, T = monde.travail.observateur, L = monde.L, K = monde.K, R = monde.reserve;
  // 1. extraction : ce que le sol de chaque cellule relevée à l'étape 3 du même tic a perdu
  if (T.info[1] === monde.tic) {
    const n = T.info[0], l = T.liste, sol = T.sol, gis = monde.gisement, G = A.gisements, Oc = A.octants, nG = G.length;
    const cs = org.etat.coeurs, c = cs.length > 0 ? cs[0].cellule : -1, cx = c % L, cy = (c / L) | 0;
    let total = 0;
    for (let a = 0; a < n; a++) {
      const i = l[a]; let s = 0; for (let k = 0; k < K; k++) s += R[k][i];
      const d = sol[a] - s; if (!(d > 0)) continue;
      total += d;
      const g = gis[i]; if (g > 0 && g < nG) G[g] += d;
      if (c >= 0) { const o = octant(i % L - cx, ((i / L) | 0) - cy); Oc[o] += d; }
    }
    A.extraction[0] += total;
    // décision 88 (a) : la paire d'octants d'une lampe annoncée suit l'extraction de la ronde en cours jusqu'à la chute
    // (la paire de plus grande extraction, comme à l'annonce ; sans extraction dans la ronde, la paire reste)
    if (O.genre === 2 && O.forme === 0) {
      let o0 = 0, bs = -1;
      for (let o = 0; o < 8; o++) { const s2 = Oc[o] + Oc[(o + 1) & 7]; if (s2 > bs) { bs = s2; o0 = o; } }
      const An = O.annonces;
      if (bs > 0) for (let r = 0; r < An.length; r++) { const a = An[r]; if (a.genre === 2 && a.etat === 0) a.cible = (1 << o0) | (1 << ((o0 + 1) & 7)); }
    }
  }
  // 2. Σ|Qm| de chaque Pont et Tronc suivi (visible) du joueur, sur les arêtes entre deux cellules de son empreinte
  const Pi = org.structPistes; if (Pi === undefined) return;
  const np = org.structEtat[E_NPISTES], Ce = org.structCellules, marque = T.marque, voisin = monde.voisin, Qm = monde.Qm, fige = monde.qmFige;
  for (let k = 0; k < np; k++) {
    const b = k * NF, t = Pi[b + P_TYPE];
    if ((t !== T_PONT && t !== T_TRONC) || Pi[b + P_CONFIRME] === 0 || Pi[b + P_LATENT] !== 0 || Pi[b + P_ETEINTE] !== 0) continue;
    const deb = Pi[b + P_DEB], n = Pi[b + P_N], gen = ++T.generation[0];
    for (let a = 0; a < n; a++) marque[Ce[deb + a]] = gen;
    let s = 0;
    for (let a = 0; a < n; a++) {
      const i = Ce[deb + a];
      for (let c = 0; c < 4; c++) {
        if (marque[i + voisin[2 * c]] !== gen) continue;
        const e = 4 * i + c, f = fige[e];
        let q = 0; for (let kk = 0; kk < K; kk++) { const v = Qm[kk][e]; q += v < 0 ? -v : v; }
        s += f >= 0 ? f : q;
      }
    }
    const l = ligne(A, t, Pi[b + P_NUM]);
    if (l >= 0) A.sSomme[l] += s;
  }
}

// la ligne de l'accumulateur de la structure (t, num), prise à la première ligne libre au besoin ; −1 si tout est pris
function ligne(A, t, num) {
  const ty = A.sType, nu = A.sNum; let libre = -1;
  for (let l = 0; l < ty.length; l++) {
    if (ty[l] === t && nu[l] === num) return l;
    if (libre < 0 && ty[l] < 0) libre = l;
  }
  if (libre >= 0) { ty[libre] = t; nu[libre] = num; A.sSomme[libre] = 0; }
  return libre;
}

/** Étape 15, tic ≡ 1 799 (mod 1 800) : la fin de ronde (scalpel ou laborantin), puis les accumulateurs remis à 0. */
export function finDeRonde(monde) {
  const J = monde.etatJ2; if (J === undefined) return;
  const O = J.observateur; if (O.genre === undefined) return;
  const tic = monde.tic, org = monde.organismes[1];
  if (org !== undefined) {
    if (O.genre === 1) {
      // au même tic, le prélèvement d'abord, puis l'annonce suivante parmi les structures encore vivantes
      if (O.tPrelevements.includes(tic)) prelever(monde, O, org, tic);
      const k = O.tAnnonces.indexOf(tic);
      if (k >= 0) annoncerScalpel(monde, O, org, tic, O.tPrelevements[k]);
    } else laborantin(monde, O, org, tic);
  }
  remettre(O.accumulateurs);
  O.finRonde = tic + OBSERVATEUR.ronde;
}

function remettre(A) {
  for (let l = 0; l < A.sType.length; l++) { A.sType[l] = -1; A.sNum[l] = -1; A.sSomme[l] = 0; }
  A.gisements.fill(0); A.octants.fill(0); A.extraction[0] = 0;
}

// une ligne d'annonce libre : la première vide, sinon la plus ancienne finie, sinon la plus ancienne
function ligneAnnonce(O) {
  const An = O.annonces; let r = -1;
  for (let a = 0; a < An.length; a++) if (An[a].genre === 0) return An[a];
  for (let a = 0; a < An.length; a++) if (An[a].etat === 2 && (r < 0 || An[a].tAnnonce < An[r].tAnnonce)) r = a;
  if (r < 0) for (let a = 0; a < An.length; a++) if (r < 0 || An[a].tAnnonce < An[r].tAnnonce) r = a;
  return An[r];
}

const estCoeur = (org, i) => { const cs = org.etat.coeurs; for (let h = 0; h < cs.length; h++) if (cs[h].cellule === i) return true; return false; };

/** L'annonce du scalpel : la cible, sa zone, publiées ; rien sans Pont ni Tronc suivi vivant. */
function annoncerScalpel(monde, O, org, tic, tEffet) {
  const A = O.accumulateurs, Pi = org.structPistes; if (Pi === undefined) return;
  const np = org.structEtat[E_NPISTES], Ce = org.structCellules, proprio = monde.proprio, id = org.id;
  let best = -1, bs = -1, bt = 0, bn = 0;
  for (let k = 0; k < np; k++) {
    const b = k * NF, t = Pi[b + P_TYPE];
    if ((t !== T_PONT && t !== T_TRONC) || Pi[b + P_CONFIRME] === 0 || Pi[b + P_LATENT] !== 0 || Pi[b + P_ETEINTE] !== 0) continue;
    const deb = Pi[b + P_DEB], n = Pi[b + P_N]; let vivante = n > 0;
    for (let a = 0; a < n && vivante; a++) if (proprio[Ce[deb + a]] !== id) vivante = false;
    if (!vivante) continue;
    const num = Pi[b + P_NUM]; let s = 0;
    for (let l = 0; l < A.sType.length; l++) if (A.sType[l] === t && A.sNum[l] === num) s = A.sSomme[l];
    if (best < 0 || s > bs || (s === bs && (t < bt || (t === bt && num < bn)))) { best = b; bs = s; bt = t; bn = num; }
  }
  if (best < 0) return;
  // la puce (cellule de l'empreinte la plus proche du barycentre ; départage : le plus petit indice) et ses voisines
  const L = monde.L, deb = Pi[best + P_DEB], n = Pi[best + P_N];
  let sx = 0, sy = 0;
  for (let a = 0; a < n; a++) { const i = Ce[deb + a]; sx += i % L; sy += (i / L) | 0; }
  let p = -1, bd = Infinity;
  for (let a = 0; a < n; a++) {
    const i = Ce[deb + a], ex = n * (i % L) - sx, ey = n * ((i / L) | 0) - sy, d = ex * ex + ey * ey;
    if (d < bd || (d === bd && i < Ce[deb + p])) { bd = d; p = a; }
  }
  const zone = [-1, -1, -1], voulues = O.cellules; let nz = 0;
  if (!estCoeur(org, Ce[deb + p])) zone[nz++] = Ce[deb + p];
  // vers l'arrière et vers l'avant de la chaîne, une cellule de cœur sautée au profit de la suivante du même côté ;
  // au bout de la chaîne, les suivantes du côté qui existe
  let g = p - 1, dd = p + 1, cote = 0;
  while (nz < voulues && (g >= 0 || dd < n)) {
    if (cote === 0) {
      while (g >= 0 && estCoeur(org, Ce[deb + g])) g--;
      if (g >= 0) zone[nz++] = Ce[deb + g--];
    } else {
      while (dd < n && estCoeur(org, Ce[deb + dd])) dd++;
      if (dd < n) zone[nz++] = Ce[deb + dd++];
    }
    cote = 1 - cote;
  }
  const a = ligneAnnonce(O), puce = Ce[deb + p];
  a.genre = 1; a.tAnnonce = tic; a.tEffet = tEffet; a.fin = tEffet; a.cible = Pi[best + P_NUM];
  a.cx = puce % L; a.cy = (puce / L) | 0; a.n = nz; a.c0 = zone[0]; a.c1 = zone[1]; a.c2 = zone[2]; a.etat = 0;
  publier(monde, 'annonce', { genre: 1, tEffet, cible: a.cible });
}

/**
 * Le prélèvement du scalpel annoncé pour ce tic : les cellules de la zone encore au joueur sortent du monde, sauf celle
 * qui porte un de ses cœurs (entré dans la zone après l'annonce, par la migration de faim ; décision 87 a).
 */
function prelever(monde, O, org, tic) {
  const An = O.annonces; let a = null;
  for (let r = 0; r < An.length; r++) if (An[r].genre === 1 && An[r].etat === 0 && An[r].tEffet === tic) a = An[r];
  if (a === null) return;
  a.etat = 2;
  if (O.sansIntervention === 1) return;
  const P = org.P, K = monde.K, sorti = monde.etatJ2.sorti, cu = org.etat.cumul, zone = [a.c0, a.c1, a.c2];
  let n = 0, total = 0;
  causeMort(monde, CAUSES_RUPTURE.prelevement);   // (sprint S1, § 2.16 : la cause d'une rupture ; rupture.js)
  for (let z = 0; z < a.n; z++) {
    const i = zone[z]; if (i < 0 || monde.proprio[i] !== org.id || estCoeur(org, i)) continue;
    const mi = monde.m[i], vi = monde.vol[i], delie = monde.tDelie[i] >= 0;
    for (let k = 0; k < K; k++) {
      const q = P.composition[k] * mi + monde.mtEcart[k][i] + (P.capacite[k] * mi + P.capaciteVeine[k] * vi) * monde.facteurC[i] * monde.phi[k][i] + monde.provision[k][i] + monde.chantier[k][i];
      sorti[k] += q; cu.pertes[k] += q; if (delie) cu.pertesDelie[k] += q; total += q;
      if (k === 0) org.etatJ2.comptes[CG_SCALPEL] += q;   // (décision 194 b : le champ 54)
    }
    retirer(monde, i); monde.mucus[i] = 1; org.etat.mortes++; n++;
  }
  causeMort(monde, 0);
  // la cicatrice, de rayon 3 pendant 360 tics, sur la cellule du milieu (la puce)
  if (a.c0 >= 0) { monde.travail.coupees[0] = a.c0; cicatriser(monde, 1); }
  publier(monde, 'intervention', { genre: 1, cellules: n, matiere: total });
}

// le barycentre (arrondi) des cases du gisement g du monde, dans a.cx, a.cy ; a.c0 sa case (−1 sans case)
function centreGisement(monde, g, a) {
  const L = monde.L, gis = monde.gisement; let sx = 0, sy = 0, n = 0;
  for (let i = 0; i < monde.N; i++) if (gis[i] === g) { sx += i % L; sy += (i / L) | 0; n++; }
  if (n === 0) { a.cx = -1; a.cy = -1; a.c0 = -1; return; }
  a.cx = Math.round(sx / n); a.cy = Math.round(sy / n); a.c0 = a.cy * L + a.cx;
}

/**
 * Décision 89 (a) : la chute de la lampe qui brûle — la ligne de cicatrice du disque (centre, rayon, fin = extinction +
 * cicatrice), pour l'écran ; la brûlure elle-même joue à l'étape 3, du tic tEffet + 1 à la fin (brulerDisque).
 */
function bruler(monde, O, org, a) {
  publier(monde, 'intervention', { genre: 2, cellules: 0, matiere: 0 });
  const lignes = monde.etatJ2.cicatrices; if (!lignes || a.cx < 0) return;
  let k = 0;
  for (let b = 1; b < lignes.length; b++) if (lignes[b].fin < lignes[k].fin) k = b;
  const l = lignes[k]; l.fin = a.fin + 1 + O.lampeCicatrice; l.x = a.cx; l.y = a.cy; l.rayon = O.lampeRayon;
  // un choc de lampe pour l'Horloge interne (lot E1 du J3, partie 3 § 2.2) : la zone, le carré du disque qui brûlera
  const R = O.lampeRayon;
  chocSubi(monde, org.id, CHOCS.lampe, a.cx - R, a.cy - R, a.cx + R, a.cy + R);
}

/**
 * Décision 89 (a) : un tic de la lampe qui brûle — les cellules du joueur du disque (rayon O.lampeRayon autour du centre de
 * l'annonce), ses cœurs exceptés, sortent du monde comme au scalpel (matière sortie, aux pertes ; du mucus), et leur case
 * porte la cicatrice jusqu'à l'extinction + O.lampeCicatrice. Sans allocation : la liste est relue à l'envers.
 */
function brulerDisque(monde, O, org, a) {
  if (a.cx < 0) return;
  const L = monde.L, R2 = O.lampeRayon * O.lampeRayon, P = org.P, K = monde.K, sorti = monde.etatJ2.sorti, cu = org.etat.cumul;
  const fin = a.fin + 1 + O.lampeCicatrice, f16 = (fin & 0xffff) || 1, cic = monde.cicatrice;
  let n = 0, total = 0;
  for (let k = org.n - 1; k >= 0; k--) {
    const i = org.liste[k], dx = i % L - a.cx, dy = ((i / L) | 0) - a.cy;
    if (dx * dx + dy * dy > R2 || estCoeur(org, i)) continue;
    const mi = monde.m[i], vi = monde.vol[i], delie = monde.tDelie[i] >= 0;
    for (let q = 0; q < K; q++) {
      const v = P.composition[q] * mi + monde.mtEcart[q][i] + (P.capacite[q] * mi + P.capaciteVeine[q] * vi) * monde.facteurC[i] * monde.phi[q][i] + monde.provision[q][i] + monde.chantier[q][i];
      sorti[q] += v; cu.pertes[q] += v; if (delie) cu.pertesDelie[q] += v; total += v;
      if (q === 0) org.etatJ2.comptes[CG_LAMPE] += v;
    }
    retirer(monde, i); monde.mucus[i] = 1; org.etat.mortes++; n++;
    if (cic) cic[i] = f16;
  }
  if (n > 0) publier(monde, 'intervention', { genre: 2, cellules: n, matiere: total });
}

// les cellules du joueur, cœurs exceptés, dans le disque de la lampe qui brûle (rayon O.lampeRayon autour du centre de
// l'annonce) ; 0 sans centre
function dansLeDisque(monde, O, org, a) {
  if (a.cx < 0) return 0;
  const L = monde.L, R2 = O.lampeRayon * O.lampeRayon; let n = 0;
  for (let k = 0; k < org.n; k++) {
    const i = org.liste[k], dx = i % L - a.cx, dy = ((i / L) | 0) - a.cy;
    if (dx * dx + dy * dy <= R2 && !estCoeur(org, i)) n++;
  }
  return n;
}

/**
 * (Décision 188 a du J3 ; odeur.js) La cellule i est-elle sous une lampe qui brûle, annoncée (état 0) ou allumée (1) ? Son disque, celui que l'écran
 * montre et que brulerDisque brûle. La lampe à deux octants (Le dédale, Carmin) n'a pas de place à l'écran et ne brûle rien : jamais.
 */
export function sousLampe(monde, i) {
  const O = monde.etatJ2.observateur; if (O.forme !== 1) return false;
  const An = O.annonces, L = monde.L, x = i % L, y = (i / L) | 0, R2 = O.lampeRayon * O.lampeRayon;
  for (let r = 0; r < An.length; r++) {
    const a = An[r]; if (a.genre !== 2 || a.etat === 2 || a.cx < 0) continue;
    if ((x - a.cx) * (x - a.cx) + (y - a.cy) * (y - a.cy) <= R2) return true;
  }
  return false;
}

/**
 * Lot I5-carmin-b (décision 145 h, D3 d'I5-carmin) : à la chute de la lampe qui brûle, etat.lieu.lampeEvitee — 1 si plus
 * de la moitié des cellules du joueur qui étaient dans le disque à l'annonce (etatJ2.lampeZone) n'y sont plus (2·n1 < n0),
 * sinon 0 ; écrite seulement s'il y en avait (n0 > 0) : la dernière lampe du lieu compte. lampeZone revient à 0.
 */
function evitee(monde, O, org, a) {
  const J = monde.etatJ2, n0 = J.lampeZone;
  if (!(n0 > 0)) return;
  J.lampeZone = 0;
  const lieu = monde.etat.lieu;
  if (!lieu) return;
  lieu.lampeEvitee = 2 * dansLeDisque(monde, O, org, a) < n0 ? 1 : 0;
}

/** Le laborantin à la fin de la ronde : lampe annoncée appliquée, points, niveau, annonce, dans l'ordre du § 3.10.10. */
function laborantin(monde, O, org, tic) {
  const A = O.accumulateurs, L = monde.L, An = O.annonces;
  // 1. la lampe annoncée à la fin de la ronde précédente tombe, sur les cellules du joueur des deux octants
  for (let r = 0; r < An.length; r++) {
    const a = An[r];
    if (a.genre < 2 || a.etat !== 0 || a.tEffet !== tic) continue;
    a.etat = 1;
    if (O.sansIntervention === 1) continue;
    if (a.genre === GENRE_SEL) { poserSel(monde, a); publier(monde, 'intervention', { genre: GENRE_SEL, cellules: 0, matiere: 0 }); continue; }
    if (a.genre === GENRE_ANTIBIOTIQUE) { antibiotique(monde, a); continue; }
    if (O.forme === 1) { evitee(monde, O, org, a); bruler(monde, O, org, a); continue; }
    const lampe = monde.lampe, liste = org.liste, fu = O.fu10, ax = O.abriX, ay = O.abriY, r2 = O.abriR * O.abriR; let n = 0;
    let bx0 = L, by0 = monde.H, bx1 = -1, by1 = -1;
    for (let k = 0; k < org.n; k++) {
      const i = liste[k], x = i % L, y = (i / L) | 0, o = octant(x - a.cx, y - a.cy);
      // (décision 88 a : la paillasse, disque de l'abri, reste dans l'ombre ; sans abri, r2 = 0 et ax = −1 : aucune cellule)
      const dx = x - ax, dy = y - ay;
      if (ax >= 0 && dx * dx + dy * dy <= r2) continue;
      if ((a.cible >> o) & 1) {
        lampe[i] = fu; n++;
        if (x < bx0) bx0 = x; if (x > bx1) bx1 = x; if (y < by0) by0 = y; if (y > by1) by1 = y;
      }
    }
    publier(monde, 'intervention', { genre: 2, cellules: n, matiere: 0 });
    // un choc de lampe pour l'Horloge interne (lot E1 du J3, partie 3 § 2.2) : la zone, le rectangle des cellules éclairées
    if (n > 0) chocSubi(monde, org.id, CHOCS.lampe, bx0, by0, bx1, by1);
  }
  // 2. points ← floor(points/2) + gains(r)
  let tous = 0; const orgs = monde.organismes;
  for (let o = 1; o < orgs.length; o++) tous += orgs[o].n;
  const den = tous > O.refLieu ? tous : O.refLieu;
  // (lot R1 du J3 : la vigilance de la ronde, partie 2 § 5.1 ; lue et remise à 0 avec les dévorés)
  const part = Math.floor(100 * org.n / (12 * den)), extraction = Math.floor(A.extraction[0] / 30 / 25), devores = 4 * O.devoresAPorter;
  const vig = monde.etatJ2.vigilanceAPorter;
  O.devoresAPorter = 0; monde.etatJ2.vigilanceAPorter = 0;
  O.points = Math.floor(O.points / 2) + part + extraction + devores + vig;
  // 3. niveau
  const nv = Math.floor(O.points / O.seuilNiveau);
  O.niveau = nv < O.plafond ? nv : O.plafond;
  // 4. une lampe annoncée pour la fin de la ronde suivante, sur la paire d'octants voisins de plus grande extraction
  if (O.niveau < 1) return;
  // J3-61 (partie 4 § 2.2) : au niveau 3, l'antibiotique sur la colonie la plus extraite de la ronde ; sans colonie, ou au
  // niveau 2, le sel sur le gisement le plus extrait ; sinon (niveau 1, ou un lieu sans ces interventions), la lampe
  if (O.niveau >= 2 && annoncerActeII(monde, O, tic)) return;
  const cs = org.etat.coeurs, c = cs.length > 0 ? cs[0].cellule : -1;
  if (c < 0) return;
  const Oc = A.octants; let o0 = 0, bs = -1;
  for (let o = 0; o < 8; o++) { const s = Oc[o] + Oc[(o + 1) % 8]; if (s > bs) { bs = s; o0 = o; } }
  const a = ligneAnnonce(O), tEffet = tic + OBSERVATEUR.ronde;
  a.genre = 2; a.tAnnonce = tic; a.tEffet = tEffet; a.fin = tEffet + O.duree; a.cible = (1 << o0) | (1 << ((o0 + 1) % 8));
  a.cx = c % L; a.cy = (c / L) | 0; a.n = 0; a.c0 = -1; a.c1 = -1; a.c2 = -1; a.etat = 0;
  // décision 89 (a) : la lampe qui brûle vise le barycentre du gisement (arrondi) ; la cellule visée, pour l'écran
  if (O.forme === 1) { centreGisement(monde, O.lampeGisement, a); a.cible = O.lampeRayon; monde.etatJ2.lampeZone = dansLeDisque(monde, O, org, a); }
  publier(monde, 'annonce', { genre: 2, tEffet, cible: a.cible });
}

// ---------------------------------------------------------------------------------------------- acte II (J3-61)

/** Genres d'annonce de l'acte II (trame-format.js, GENRES_ANNONCE) : 3, le sel posé ; 4, l'antibiotique. */
const GENRE_SEL = 3, GENRE_ANTIBIOTIQUE = 4;

// le numéro du gisement le plus extrait de la ronde (accumulateur A.gisements), parmi les colonies vivantes si `colonies` ;
// départage : le plus petit numéro ; −1 s'il n'y en a aucun
function plusExtrait(monde, A, colonies) {
  const G = A.gisements, n = Math.min(G.length, monde.etat.gisements.length), J = monde.etatJ2;
  let g0 = -1, best = -1;
  for (let g = 1; g < n; g++) {
    if (colonies && (!estColonie(monde, g) || J.sterile[g] !== 0)) continue;
    if (G[g] > best) { best = G[g]; g0 = g; }
  }
  return g0;
}

/**
 * L'annonce de l'acte II à la fin de ronde (niveau ≥ 2) : rend false si le lieu n'a pas l'intervention voulue (la lampe
 * est alors annoncée). Choix du lot L1 (au rapport) : la cible est lue à l'annonce, sur l'accumulateur de la ronde qui
 * finit, et le disque est centré sur le centre déclaré du gisement ; l'effet tombe à la fin de la ronde suivante.
 */
function annoncerActeII(monde, O, tic) {
  const I = monde.etatJ2.interventions, A = O.accumulateurs, L = monde.L;
  let genre = 0, g = -1, rayon = 0, duree = 0;
  if (O.niveau >= 3 && I.abRayon > 0) { g = plusExtrait(monde, A, true); if (g > 0) { genre = GENRE_ANTIBIOTIQUE; rayon = I.abRayon; duree = I.abDuree; } }
  if (genre === 0 && I.selRayon > 0) { g = plusExtrait(monde, A, false); if (g > 0) { genre = GENRE_SEL; rayon = I.selRayon; duree = I.selDuree; } }
  if (genre === 0) return false;
  const f = monde.etat.gisements[g], a = ligneAnnonce(O), tEffet = tic + OBSERVATEUR.ronde;
  a.genre = genre; a.tAnnonce = tic; a.tEffet = tEffet; a.fin = tEffet + duree; a.cible = g;
  a.cx = f.x; a.cy = f.y; a.n = rayon; a.c0 = f.y * L + f.x; a.c1 = -1; a.c2 = -1; a.etat = 0;
  publier(monde, 'annonce', { genre, tEffet, cible: g });
  return true;
}

// pose le bit « sel posé » sur le disque de l'annonce a (cases de la maille ; murs compris, sans effet)
function poserSel(monde, a) {
  const L = monde.L, H = monde.H, sel = monde.sel, R = a.n, R2 = R * R;
  for (let y = Math.max(0, a.cy - R); y <= Math.min(H - 1, a.cy + R); y++) for (let x = Math.max(0, a.cx - R); x <= Math.min(L - 1, a.cx + R); x++) {
    const dx = x - a.cx, dy = y - a.cy;
    if (dx * dx + dy * dy <= R2) sel[y * L + x] |= SEL.pose;
  }
}

// retire le sel posé partout, puis le repose sous chaque sel encore actif (deux disques peuvent se suivre et se recouper)
function retirerSelPose(monde, O) {
  const sel = monde.sel, masque = ~SEL.pose & 0xff;
  for (let i = 0; i < sel.length; i++) sel[i] &= masque;
  const An = O.annonces;
  for (let r = 0; r < An.length; r++) if (An[r].genre === GENRE_SEL && An[r].etat === 1) poserSel(monde, An[r]);
}

// la chute de l'antibiotique : la moitié du P de la colonie visée passe au brûlé (hors bandeau), sur chacune de ses cases
// de sol ; la perte de P × perte10/10 dans le disque joue ensuite par le point d'appel tauxPerte (tauxPerteAntibiotique)
function antibiotique(monde, a) {
  const g = a.cible, f = monde.etat.gisements[g], L = monde.L, gis = monde.gisement, reserve = monde.reserve[f.k];
  let avant = 0, moitie = 0;
  for (let y = Math.max(1, f.y - f.rayon); y <= Math.min(monde.H - 2, f.y + f.rayon); y++) for (let x = Math.max(1, f.x - f.rayon); x <= Math.min(L - 2, f.x + f.rayon); x++) {
    const i = y * L + x; if (gis[i] !== g) continue;
    const v = reserve[i], q = v / 2; avant += v; moitie += q; reserve[i] = v - q;
  }
  monde.brule[f.k] += moitie;
  publier(monde, 'intervention', { genre: GENRE_ANTIBIOTIQUE, gisement: g, avant, matiere: moitie, cellules: 0 });
}

/**
 * Point d'appel tauxPerte (tissu.js, perteCellule ; perir.js) d'un lieu à antibiotique : la perte de P (k = 1) d'une
 * case du disque d'un antibiotique tombé est multipliée par perte10/10 (3 : 0,0174 → 0,0522), des tics tEffet + 1 à fin.
 * Installé par le chargeur seulement quand le lieu a l'intervention (ailleurs, le point d'appel reste neutre).
 */
export function tauxPerteAntibiotique(monde, k, i, taux) {
  if (k !== 1) return taux;
  const J = monde.etatJ2, O = J.observateur;
  if (O.sansIntervention === 1) return taux;
  const An = O.annonces, L = monde.L;
  for (let r = 0; r < An.length; r++) {
    const a = An[r];
    if (a.genre !== GENRE_ANTIBIOTIQUE || a.etat !== 1) continue;
    const dx = i % L - a.cx, dy = ((i / L) | 0) - a.cy;
    if (dx * dx + dy * dy <= a.n * a.n) return taux * J.interventions.abPerte10 / 10;
  }
  return taux;
}
