// PLASMODE v2 — les colonies de P et la Retenue (cahier du jalon 3, partie 1 § 2.5 et § 5.1 à § 5.4 ; J3-05, J3-06 ; lot
// C2).
//
// La colonie. Un gisement de P qui repousse : capacité K_col et taux r par pouls (données entières du lieu : `colonie:
// {capacite, taux1000}`, r = taux1000/1000). À chaque tic, à l'étape du lieu (après les effets datés de l'observateur ;
// cahier, § 3.3, étape 3), N (la réserve de son nutriment sur ses cellules de sol) reçoit (r/60)·N·(1 − N/K_col),
// réparti à parts égales entre ses cellules de sol (décision 8), et compté dans monde.apporte au même tic. Vidée (N sous
// SEUIL_LYSAT), elle devient un lysat stérile qui ne repousse plus, le reste de ses cellules de sol passe au brûlé du
// même tic (décision 78 b du J3 ; la matière reste exacte), et l'événement `lysat` (39) est publié une fois.
// État déclaré : monde.etatJ2.colonieK, colonieTaux et sterile, une entrée par gisement (numéro du monde ; 0 : il ne
// repousse pas), comme sansTache (corps.js, installerEtatJ2 ; sol.js, poserGisement).
//
// La Retenue. Chaque organisme choisit un cran par gisement qui repousse : 0 Cueillir (2 P par pouls au plus), 1 Récolter
// (4), 2 Piller (sans plafond, le cran de départ). Le plafond vaut CRANS_POULS[cran]/60 par tic ; il borne la somme de
// l'absorption de l'organisme sur ce gisement, répartie entre ses cellules au prorata de leur demande d'absorption
// (transport.js : plafonnerRetenue, avant l'application des transferts ; la lampe du laborantin, facteurAbsorption, coupe
// d'abord, le plafond borne ce qui reste : DA-15). La co-extraction (décision 145 c du J3) : la somme des permises de
// tous les organismes sur une colonie est bornée par sa repousse la plus forte, r·K/4 par pouls. Les preneurs (les
// organismes qui ont une cellule reliée sur la colonie au début du tic) se rangent par numéro d'organisme, le joueur
// d'abord ; le premier garde la permise de son cran, même sous Piller ; chaque suivant reçoit min(la permise de son cran,
// r·K/4 − les permises des crans de ceux qui le précèdent), au moins 0 (lecture du lot L3, tâche 5 : la permise est celle
// du cran, et le rang ne dépend pas de l'ordre de service du transport, qui tourne). Sur un gisement qui ne repousse pas, l'extraction suit les règles du
// J2. État déclaré : le champ d'organisme `retenue` (Uint8 × 32, défaut 2), indexé par le numéro du gisement dans le lieu
// (numéro du monde − 1 ; celui du champ 7 de la trame, GI_NUMERO) ; un gisement de numéro 32 ou plus est pillé.
//
// L'aperçu (J3-06). Le champ d'organisme `retenueSuivi` (Float64 × 32 × SUIVI_LARGEUR) cumule, sur le pouls en cours, la
// demande d'absorption de l'organisme sur chaque colonie (avant le plafond) et l'absorption permise (après) ; à chaque
// fin de pouls (calculerApercusRetenue, étape 19), les cumuls deviennent ceux du dernier pouls, et l'extraction prévue
// au cran choisi et les pouls avant le lysat sont écrits pour la trame (champ 38) ; la commande `retenue` les récrit au tic
// où elle change le cran (décision 82 c du J3). apercuRetenue lit le même état.

import { champOrganisme, publier, apresRestauration } from './monde.js';
import { vigilance } from './observateur.js';
import { estNeutre, modeJeu } from './appels.js';
import { PC, PC_TAILLE } from './evolution/alleles.js';

/** Sous ce N, une colonie est vidée : elle devient un lysat stérile (§ 2.5). */
export const SEUIL_LYSAT = 1e-6;
/** P par pouls au plus, par cran : Cueillir 2, Récolter 4, Piller sans plafond. */
export const CRANS_POULS = Object.freeze([2, 4, Infinity]);
/** Les crans : 0 Cueillir, 1 Récolter, 2 Piller ; le cran de départ est Piller (§ 19 du modèle). */
export const CRANS = Object.freeze({ cueillir: 0, recolter: 1, piller: 2 });
export const CRAN_DEPART = 2;
/** Les gisements qu'un organisme peut retenir (lignes du champ 7, numéros du lieu 0 à 31). */
export const RETENUE_LIGNES = 32;
/** Colonnes du suivi par gisement : cumuls du pouls en cours (demande, permise), du dernier pouls, prévu, épuisement. */
export const SU_DEMANDE = 0, SU_PERMISE = 1, SU_DEMANDE_DER = 2, SU_PERMISE_DER = 3, SU_PREVU = 4, SU_EPUISEMENT = 5, SUIVI_LARGEUR = 6;
/** Horizon de la recherche de l'épuisement, en pouls (au-delà : rendu comme EPUISEMENT_MAX). Choix du lot C2. */
export const EPUISEMENT_MAX = 600;
// (lot T3-6) l'aperçu simule le pouls qui vient sur 200 cellules au plus d'un corps (une colonie en a 13) ; de chacune : le sol, la réserve, sa capacité, la richesse, les veines, l'absorption, la masse qui
// pompe et l'âge de son onde
const PRISE_MAX = 200, PRISE_LARGEUR = 8, POULS = 60, GRENIER = 5;
// taille des tableaux de travail par numéro de gisement du monde (agrandis à la pose d'un gisement au-delà)
const GISEMENTS_TRAVAIL = 64;

/** Installe les colonies et la Retenue (installerRegles, avant les organismes) : état déclaré des organismes, travail. */
export function installerRetenue(monde) {
  champOrganisme(monde, 'retenue', { type: Uint8Array, taille: RETENUE_LIGNES, defaut: CRAN_DEPART, j3: true });
  champOrganisme(monde, 'retenueSuivi', { type: Float64Array, taille: RETENUE_LIGNES * SUIVI_LARGEUR, j3: true });
  const T = monde.travail;
  // facteur du plafond de chaque gisement (1 hors d'une colonie plafonnée), demande et permise du tic en cours, par numéro
  // du monde ; la somme de N d'une colonie, la cellule en cours
  T.facteurRetenue = new Float64Array(GISEMENTS_TRAVAIL).fill(1);
  T.demandeRetenue = new Float64Array(GISEMENTS_TRAVAIL);
  // (décision 194 b) ce qu'un corps tire de chaque gisement pendant le transport en cours (transport.js, comptes.js)
  T.extraitPar = new Float64Array(GISEMENTS_TRAVAIL);
  // (décision 145 c du J3) les preneurs de chaque colonie au début du transport du tic : bit `id` posé quand l'organisme
  // `id` a une cellule reliée sur la colonie (debuterRetenue ; ORGANISMES_MAX = 4 tient dans les bits)
  T.preneursRetenue = new Int32Array(GISEMENTS_TRAVAIL);
  T.sommeColonie = new Float64Array(2);
  // (lot T3-6) l'aperçu : ce que prendreAuPouls simule d'un corps sur une colonie, et ce qu'elle rend
  T.prise = new Float64Array(PRISE_LARGEUR * PRISE_MAX); T.priseVue = new Float64Array(1); T.jeuPrise = new Float64Array(PC_TAILLE);
  apresRestauration(monde, m => agrandirTravail(m, m.etat.gisements.length));
}

/** Agrandit les tableaux de travail de la Retenue pour `n` numéros de gisement (pose ou restauration ; hors du tic). */
export function agrandirTravail(monde, n) {
  const T = monde.travail;
  if (T.facteurRetenue === undefined || T.facteurRetenue.length >= n) return;
  const f = new Float64Array(2 * n).fill(1), d = new Float64Array(2 * n), p = new Int32Array(2 * n);
  T.facteurRetenue = f; T.demandeRetenue = d; T.preneursRetenue = p; T.extraitPar = new Float64Array(2 * n);
}

/**
 * Début du transport d'un tic (transport.js, avant le premier organisme ; décision 145 c du J3) : les preneurs de chaque
 * colonie, le bit `id` de chaque organisme qui a sur elle une cellule reliée (tDelie < 0, celle qui absorbe). Lus de l'état
 * du début du tic pour tous les organismes avant d'en servir aucun : l'ordre de service ne change rien. Rien sans colonie.
 */
export function debuterRetenue(monde) {
  const T = monde.travail, pr = T.preneursRetenue, J = monde.etatJ2, CK = J === undefined ? undefined : J.colonieK;
  if (pr === undefined || CK === undefined) return;
  const G = monde.etat.gisements, { L, gisement, proprio, tDelie } = monde;
  for (let g = 1; g < CK.length; g++) {
    pr[g] = 0;
    if (!(CK[g] > 0)) continue;
    const f = G[g];
    const y0 = Math.max(1, f.y - f.rayon), y1 = Math.min(monde.H - 2, f.y + f.rayon), x0 = Math.max(1, f.x - f.rayon), x1 = Math.min(L - 2, f.x + f.rayon);
    let m = 0;
    for (let Y = y0; Y <= y1; Y++) for (let X = x0; X <= x1; X++) {
      const i = Y * L + X, o = proprio[i];
      if (gisement[i] === g && o > 0 && tDelie[i] < 0) m |= 1 << o;
    }
    pr[g] = m;
  }
}

/** Le gisement `g` (numéro du monde) est-il une colonie (un gisement qui repousse) ? */
export function estColonie(monde, g) {
  const K = monde.etatJ2.colonieK;
  return K !== undefined && g >= 1 && g < K.length && K[g] > 0;
}

/**
 * Fait du gisement `g` (numéro du monde, déjà posé) une colonie de capacité `capacite` et de taux `taux` par pouls
 * (r ; 0,15 pour taux1000 = 150). Lève une RangeError pour un gisement inconnu ou des valeurs non positives.
 */
export function poserColonie(monde, g, { capacite, taux }) {
  const G = monde.etat.gisements;
  if (!(Number.isInteger(g) && g >= 1 && g < G.length)) throw new RangeError(`poserColonie : gisement ${g} inconnu`);
  if (!(typeof capacite === 'number' && capacite > 0 && Number.isFinite(capacite))) throw new RangeError(`poserColonie : capacité ${capacite}`);
  if (!(typeof taux === 'number' && taux > 0 && Number.isFinite(taux))) throw new RangeError(`poserColonie : taux ${taux}`);
  const J = monde.etatJ2;
  J.colonieK[g] = capacite; J.colonieTaux[g] = taux; J.sterile[g] = 0;
}

/** N de la colonie `g` : la réserve de son nutriment sur ses cellules de sol (numéro du monde ; ordre de la maille). */
export function populationColonie(monde, g) {
  sommer(monde, g);
  return monde.travail.sommeColonie[0];
}

// somme de la réserve (sommeColonie[0]) et nombre de cellules (sommeColonie[1]) du gisement g
function sommer(monde, g) {
  const f = monde.etat.gisements[g], { L, gisement } = monde, reserve = monde.reserve[f.k], S = monde.travail.sommeColonie;
  const y0 = Math.max(1, f.y - f.rayon), y1 = Math.min(monde.H - 2, f.y + f.rayon), x0 = Math.max(1, f.x - f.rayon), x1 = Math.min(L - 2, f.x + f.rayon);
  let s = -0, c = 0;
  for (let Y = y0; Y <= y1; Y++) for (let X = x0; X <= x1; X++) { const i = Y * L + X; if (gisement[i] === g) { s += reserve[i]; c++; } }
  S[0] = s; S[1] = c;
}

/**
 * Étape du lieu (§ 3.3, étape 3, après les effets datés) : chaque colonie qui n'est pas stérile repousse de
 * (r/60)·N·(1 − N/K) à parts égales sur ses cellules de sol, compté dans monde.apporte ; vidée (N < SEUIL_LYSAT), elle
 * devient stérile, le reste de ses cellules de sol passe au brûlé (décision 78 b du J3) et `lysat` { gisement (numéro du
 * monde), k } est publié. Rien sans colonie. Aucune allocation hors de l'événement.
 */
export function repousserColonies(monde) {
  const J = monde.etatJ2, CK = J.colonieK;
  if (CK === undefined) return;
  const n = CK.length;
  for (let g = 1; g < n; g++) {
    const K = CK[g];
    if (!(K > 0) || J.sterile[g] !== 0) continue;
    repousser(monde, g, K);
  }
}

// (lot C4, J3-15 b) le taux r est lu ici, non passé en argument : un décimal lu d'un tableau et passé à une fonction non
// déroulée est mis en boîte (16 octets à chaque tic de la colonie)
function repousser(monde, g, K) {
  const r = monde.etatJ2.colonieTaux[g];
  sommer(monde, g);
  const S = monde.travail.sommeColonie, N = S[0], c = S[1], f = monde.etat.gisements[g];
  const { L, gisement } = monde, reserve = monde.reserve[f.k];
  const y0 = Math.max(1, f.y - f.rayon), y1 = Math.min(monde.H - 2, f.y + f.rayon), x0 = Math.max(1, f.x - f.rayon), x1 = Math.min(L - 2, f.x + f.rayon);
  if (N < SEUIL_LYSAT || c === 0) {
    // décision 78 (b) du J3 : le reste (sous SEUIL_LYSAT) des cellules de la colonie passe au brûlé au tic du lysat ; la
    // matière reste exacte (ce qui quitte la réserve du sol entre au brûlé du même nutriment)
    let reste = 0;
    for (let Y = y0; Y <= y1; Y++) for (let X = x0; X <= x1; X++) { const i = Y * L + X; if (gisement[i] === g) { reste += reserve[i]; reserve[i] = 0; } }
    monde.brule[f.k] += reste;
    monde.etatJ2.sterile[g] = 1;
    publier(monde, 'lysat', { gisement: g, k: f.k });
    // partie 1 § 2.5 : « la Vigilance gagne +2 » (lot R1, par le contrat vigilance de la partie 2 § 5.1)
    vigilance(monde, 2);
    return;
  }
  const dN = (r / 60) * N * (1 - N / K), part = dN / c;
  for (let Y = y0; Y <= y1; Y++) for (let X = x0; X <= x1; X++) { const i = Y * L + X; if (gisement[i] === g) reserve[i] += part; }
  monde.apporte[f.k] += part * c;
}

/**
 * Le plafond de la Retenue de l'organisme `org` sur le nutriment k, au transport (transport.js, juste avant d'appliquer
 * les transferts) : la demande d'absorption de chaque cellule posée sur une colonie (le calcul de l'absorption du
 * transport : absorption·(1 − ψ/richesse), fois le flocon frais du Charognard, fois la lampe, au plus la réserve du sol)
 * est sommée par gisement ; le facteur du gisement (monde.travail.facteurRetenue[g]) vaut plafond/demande quand la demande
 * dépasse le plafond du cran (CRANS_POULS[cran]/60 par tic), 1 sinon. Les cumuls du pouls (retenueSuivi) reçoivent la
 * demande et la part permise. `finirRetenue` remet les facteurs à 1 après l'application. Rend 1 si un facteur a été posé
 * (une colonie de ce nutriment sous l'organisme), 0 sinon. Aucune allocation.
 */
export function plafonnerRetenue(monde, org, k, n, psit, jxF, fAbs) {
  const CK = monde.etatJ2.colonieK;
  if (CK === undefined) return 0;
  const T = monde.travail, dem = T.demandeRetenue, fR = T.facteurRetenue, G = monde.etat.gisements, nG = CK.length;
  const liste = org.liste, gis = monde.gisement, sol = monde.reserve[k], richesse = monde.richesse[k], tDelie = monde.tDelie;
  let vu = 0;
  for (let g = 1; g < nG; g++) if (CK[g] > 0 && G[g].k === k) { vu = 1; dem[g] = 0; }
  if (vu === 0) return 0;
  // (l'absorption du transport, absorption·dt, recalculée ici et non passée en argument : un nombre à virgule passé à une
  // fonction non intégrée est mis en boîte, 16 octets par appel, à chaque tic, colonie ou non)
  const absorption = org.P.absorption * monde.dt;
  for (let a = 0; a < n; a++) {
    const i = liste[a], g = gis[i];
    if (g === 0 || !(CK[g] > 0) || G[g].k !== k) continue;
    const rs = tDelie[i] >= 0 ? 0 : sol[i];
    if (!(rs > 0)) continue;
    const ri = richesse[i];
    let xa = ri > 0 ? absorption * (1 - psit[a] / ri) : 0;
    xa *= jxF[a];
    if (fAbs !== null) xa *= fAbs(monde, i);
    if (xa > 0) dem[g] += xa > rs ? rs : xa;
  }
  const retenue = org.retenue, suivi = org.retenueSuivi, pr = T.preneursRetenue, taux = monde.etatJ2.colonieTaux, O = monde.organismes;
  for (let g = 1; g < nG; g++) {
    if (!(CK[g] > 0) || G[g].k !== k) continue;
    const ligne = g - 1, cran = ligne < RETENUE_LIGNES ? retenue[ligne] : CRAN_DEPART, d = dem[g];
    // (décision 145 c du J3) la co-extraction : la somme des permises sur la colonie est bornée par sa repousse la plus
    // forte, r·K/4 par pouls. Les preneurs se rangent par numéro d'organisme (le joueur d'abord) ; le premier garde la
    // permise de son cran (même Piller, sans plafond), chaque suivant reçoit min(la permise de son cran, r·K/4 − les
    // permises des crans de ceux qui le précèdent), au moins 0
    const m = pr[g], pCran = CRANS_POULS[cran] / 60;
    let avant = 0, deja = 0;
    for (let p = 1; p < org.id; p++) {
      if ((m & (1 << p)) === 0) continue;
      const q = O[p], cq = ligne < RETENUE_LIGNES ? q.retenue[ligne] : CRAN_DEPART;
      avant = 1; deja += CRANS_POULS[cq] / 60;
    }
    const reste = (taux[g] * CK[g]) / 240 - deja;
    const plafond = avant === 1 ? (reste > 0 ? (reste < pCran ? reste : pCran) : 0) : pCran;
    // (lot C4, J3-15 b) la division est faite à chaque passage : faite seulement au premier plafond atteint, elle
    // désoptimisait la fonction ce jour-là (« Insufficient type feedback for binary operation »), et le transport, rendu à
    // l'interpréteur, allouait 1 216 octets par tic pendant 179 tics (colonie, Retenue passée au cran 0) ; même valeur
    const plafonne = d > plafond, q = plafond / (plafonne ? d : 1);
    fR[g] = plafonne ? q : 1;
    if (ligne < RETENUE_LIGNES) { const o = ligne * SUIVI_LARGEUR; suivi[o + SU_DEMANDE] += d; suivi[o + SU_PERMISE] += d > plafond ? plafond : d; }
  }
  return 1;
}

/** Remet à 1 les facteurs de la Retenue posés par plafonnerRetenue. */
export function finirRetenue(monde) {
  const fR = monde.travail.facteurRetenue, CK = monde.etatJ2.colonieK;
  for (let g = 1; g < CK.length; g++) fR[g] = 1;
}

/** N* = K/2·(1 + √(1 − 4c/(r·K))) pour une extraction de c P par pouls ; −1 s'il n'existe pas (c > r·K/4). */
export function equilibreColonie(K, r, c) {
  const d = 1 - (4 * c) / (r * K);
  if (d < 0) return -1;
  return (K / 2) * (1 + Math.sqrt(d));
}

/**
 * (Lot T3-6) Ce que l'organisme `org` prendrait sans plafond sur la colonie `g` au pouls qui vient, dans travail.priseVue[0]. Sous un cran qui retient, ses cellules boivent peu : leur réserve reste basse, et leur
 * demande haute. [Piller] les remplit en un pouls, et vide le sol sous elles : elles prennent moins que la demande du dernier pouls, un quart de moins, mesuré au lieu (tools/sondes/annonces-t36.mjs). On joue donc
 * soixante tics de la règle sur ces seules cellules : la repousse (repousser), l'absorption (plafonnerRetenue) et l'échange de la réserve avec les veines, l'onde du pouls comprise (transport.js) ; les veines gardent
 * leur teneur. Lecture pure de l'état : rien n'y est écrit, la partie est la même au bit près. Hors du compte : le Lobe gras, et un autre corps sur la colonie. Aucune allocation.
 */
function prendreAuPouls(monde, org, g) {
  const T = monde.travail, V = T.prise, f = monde.etat.gisements[g], k = f.k, { L, gisement, proprio, tDelie } = monde, P = org.P, dt = monde.dt, id = org.id;
  const sol = monde.reserve[k], prov = monde.provision[k], phi = monde.phi[k], richesse = monde.richesse[k], m = monde.m, tFeu = monde.tFeu, faO = T.organes !== undefined ? T.organes.absorption : null;
  const fAbs = monde.appels === null || estNeutre(monde, 'facteurAbsorption') ? null : monde.appels.facteurAbsorption, jeu = T.jeuPrise, mode = modeJeu(monde, org, jeu);
  const K = monde.etatJ2.colonieK[g], r = monde.etatJ2.colonieTaux[g], per = P.periodePouls | 0, iMP = 1 / (P.mPompe1 - P.mPompe0), W = PRISE_LARGEUR;
  const y0 = Math.max(1, f.y - f.rayon), y1 = Math.min(monde.H - 2, f.y + f.rayon), x0 = Math.max(1, f.x - f.rayon), x1 = Math.min(L - 2, f.x + f.rayon);
  let n = 0, cases = 0, hors = 0, prise = 0;
  for (let Y = y0; Y <= y1; Y++) for (let X = x0; X <= x1; X++) {
    const i = Y * L + X; if (gisement[i] !== g) continue;
    cases++;
    if (proprio[i] !== id || tDelie[i] >= 0 || n >= PRISE_MAX) { hors += sol[i]; continue; }
    if (mode === 2) monde.appels.parametresCellule(monde, id, i, jeu);
    const b = W * n++, pompe = (m[i] - P.mPompe0) * iMP, age = monde.tic - tFeu[i];
    V[b] = sol[i]; V[b + 1] = prov[i] > 0 ? prov[i] : 0; V[b + 2] = (monde.typeTissu[i] === GRENIER ? 2 : 1) * P.capaciteReserve[k] * m[i]; V[b + 3] = richesse[i]; V[b + 4] = phi[i] > 0 ? phi[i] : 0;
    V[b + 5] = P.absorption * dt * (mode === 0 ? 1 : jeu[PC.floconsFrais]) * (faO === null ? 1 : faO[i]) * (fAbs === null ? 1 : fAbs(monde, i));
    V[b + 6] = age < 2 * per ? (pompe < 0 ? 0 : pompe > 1 ? 1 : pompe) : 0; V[b + 7] = age;
  }
  for (let t = 1; t <= POULS && n > 0; t++) {
    let N = hors; for (let a = 0; a < n; a++) N += V[W * a];
    const part = ((r / 60) * N * (1 - N / K)) / cases; hors += part * (cases - n);
    for (let a = 0; a < n; a++) {
      const b = W * a, c = V[b + 2], psi = c > 0 ? V[b + 1] / c : 0, s = V[b] + part, ri = V[b + 3], phi0 = V[b + 4];
      let xa = ri > 0 && psi < ri ? V[b + 5] * (1 - psi / ri) : 0; if (xa > s) xa = s;
      // l'onde (pouls.js, ondeCellule) : la première moitié pompe la réserve, la seconde l'ouvre aux veines
      const x = ((V[b + 7] + t) % per) / per, w = V[b + 6] * 16 * (x < 0.5 ? x * (0.5 - x) : (x - 0.5) * (1 - x)), pousse = x < 0.5 ? P.pompe * w * V[b + 1] : 0;
      const cede = c * (psi - phi0) * (1 / (psi > phi0 ? P.tauRestitution : P.tauRemplissage) + (x < 0.5 ? 0 : P.aspiration * w)), reste = V[b + 1] + xa - (pousse + cede) * dt;
      V[b] = s - xa; V[b + 1] = reste > 0 ? reste : 0; prise += xa;
    }
  }
  T.priseVue[0] = prise;
}

// N après `tics` tics de la règle (repousse, puis une extraction de c/60 par tic au plus N), depuis N0 ; rend N, ou −t si
// la colonie est vidée au tic t (N sous SEUIL_LYSAT au début d'un tic)
function simuler(N0, K, r, c, tics) {
  let N = N0;
  const e = c / 60, q = r / 60;
  for (let t = 0; t < tics; t++) {
    if (N < SEUIL_LYSAT) return -(t + 1);
    N += q * N * (1 - N / K);
    N -= e < N ? e : N;
  }
  return N;
}

/** Les pouls avant le lysat d'une colonie de N, à c P par pouls ; −1 s'il ne vient jamais ; EPUISEMENT_MAX au plus. */
export function poulsAvantLysat(N, K, r, c) {
  if (N < SEUIL_LYSAT) return 0;
  // sous l'extraction soutenable, au-dessus du point d'équilibre instable : jamais
  const d = 1 - (4 * c) / (r * K);
  if (d >= 0 && N >= (K / 2) * (1 - Math.sqrt(d))) return -1;
  const v = simuler(N, K, r, c, 60 * EPUISEMENT_MAX);
  return v < 0 ? Math.ceil(-v / 60) : EPUISEMENT_MAX;
}

/**
 * L'aperçu de la Retenue (J3-06) de l'organisme `org` sur le gisement de numéro `numero` dans le lieu, au cran `cran`
 * (0, 1, 2) : `{ parPouls, equilibre, epuisement, dixPouls }`. parPouls : le P que l'organisme prendra au pouls qui vient,
 * ce que prendreAuPouls en simule, borné par le plafond du cran (lot T3-6 ; forme d'avant : la demande du dernier pouls, un quart de trop quand on quitte un cran qui retient) ; equilibre : N* à cette extraction, ou −1 ; epuisement : les
 * pouls avant le lysat à ce rythme, ou −1 ; dixPouls : N prévu dans 10 pouls à ce rythme. null si le gisement n'est pas
 * une colonie. Fonction pure de l'état déclaré.
 */
export function apercuRetenue(monde, org, numero, cran) {
  const g = numero + 1;
  if (!(Number.isInteger(numero) && numero >= 0 && numero < RETENUE_LIGNES) || !estColonie(monde, g) || !(cran === 0 || cran === 1 || cran === 2)) return null;
  const J = monde.etatJ2, K = J.colonieK[g], r = J.colonieTaux[g], N = populationColonie(monde, g);
  prendreAuPouls(monde, org, g);
  const prise = monde.travail.priseVue[0], plafond = CRANS_POULS[cran], c = prise < plafond ? prise : plafond;
  const v = J.sterile[g] !== 0 ? 0 : simuler(N, K, r, c, 600);
  return { parPouls: c, equilibre: equilibreColonie(K, r, c), epuisement: J.sterile[g] !== 0 ? 0 : poulsAvantLysat(N, K, r, c), dixPouls: v < 0 ? 0 : v };
}

/**
 * La prévision de la colonie de numéro `numero` dans le lieu pour l'organisme `org` au cran `cran`, sur `pouls` pouls
 * (lot A1 du J3, estimation de l'expert ; aucune règle) : `{ parPouls, N }`, parPouls comme apercuRetenue (la demande du
 * dernier pouls bornée par le plafond du cran), N la population prévue à ce rythme après pouls × 60 tics de la règle (0
 * si elle est vidée avant ; la population présente pour pouls = 0). null si le gisement n'est pas une colonie ou si le
 * cran est hors de 0, 1, 2. Fonction pure de l'état déclaré, hors du tic (elle rend un objet neuf).
 */
export function prevoirColonie(monde, org, numero, cran, pouls) {
  const g = numero + 1;
  if (!(Number.isInteger(numero) && numero >= 0 && numero < RETENUE_LIGNES) || !estColonie(monde, g) || !(cran === 0 || cran === 1 || cran === 2)) return null;
  const J = monde.etatJ2, N = populationColonie(monde, g);
  const demande = org.retenueSuivi[numero * SUIVI_LARGEUR + SU_DEMANDE_DER], plafond = CRANS_POULS[cran];
  const c = demande < plafond ? demande : plafond;
  if (J.sterile[g] !== 0) return { parPouls: c, N: 0 };
  const v = simuler(N, J.colonieK[g], J.colonieTaux[g], c, 60 * pouls);
  return { parPouls: c, N: v < 0 ? 0 : v };
}

/**
 * Fin de pouls (étape 19) : pour chaque organisme et chaque colonie de ses lignes, les cumuls du pouls deviennent ceux du
 * dernier pouls, puis l'extraction prévue au cran choisi (SU_PREVU) et les pouls avant le lysat à ce rythme
 * (SU_EPUISEMENT ; −1 jamais) sont écrits pour la trame (champ 38). Rien sans colonie.
 */
export function calculerApercusRetenue(monde) {
  const J = monde.etatJ2, CK = J.colonieK;
  if (CK === undefined) return;
  const nG = CK.length < RETENUE_LIGNES + 1 ? CK.length : RETENUE_LIGNES + 1;
  for (let o = 1; o < monde.organismes.length; o++) {
    const org = monde.organismes[o], suivi = org.retenueSuivi;
    for (let g = 1; g < nG; g++) {
      if (!(CK[g] > 0)) continue;
      const b = (g - 1) * SUIVI_LARGEUR, d = suivi[b + SU_DEMANDE], p = suivi[b + SU_PERMISE];
      suivi[b + SU_DEMANDE_DER] = d; suivi[b + SU_PERMISE_DER] = p; suivi[b + SU_DEMANDE] = 0; suivi[b + SU_PERMISE] = 0;
      apercuLigne(monde, org, g);
    }
  }
}

/**
 * Écrit la ligne du champ 38 de la trame (cahier du jalon 3, partie 1 § 5.4 ; J3-19 ; trame.js) pour le gisement `g`
 * (numéro du monde ; 0 : la ligne n'a pas de gisement) et l'organisme `org` (le joueur), à partir de `o` dans `re`
 * (Float32Array) : cran, plafond (P par pouls ; −1 sous Piller), N de la colonie (la réserve de son nutriment, au tic),
 * équilibre N* au rythme prévu (−1 s'il n'existe pas), pouls avant le lysat et P par pouls prévu au cran (ceux de
 * apercuRetenue, lus de l'état au tic de la trame), puis
 * (décision 82 d du J3) N* de chaque cran, l'équilibre de apercuRetenue(monde, org, numero, k) pour k = 0, 1, 2. Une ligne sans colonie, ou sans organisme qui la retient,
 * porte −1 partout. Aucune allocation : aucun nombre à virgule n'est passé à une fonction ni rendu par elle.
 */
export function ecrireRetenueTrame(monde, org, g, re, o) {
  const CK = monde.etatJ2 !== undefined ? monde.etatJ2.colonieK : undefined;
  if (CK === undefined || org === null || org.retenue === undefined || !(g >= 1 && g < CK.length && CK[g] > 0)) {
    for (let c = 0; c < 9; c++) re[o + c] = -1;
    return;
  }
  const ligne = g - 1, cran = ligne < RETENUE_LIGNES ? org.retenue[ligne] : CRAN_DEPART, plafond = CRANS_POULS[cran];
  const J = monde.etatJ2, K = CK[g], r = J.colonieTaux[g];
  sommer(monde, g);
  const N = monde.travail.sommeColonie[0];
  // (lot T3-6) le pouls qui vient, lu de l'état au tic de la trame. Forme d'avant : SU_PREVU, SU_EPUISEMENT et SU_DEMANDE_DER, la demande du dernier pouls ; l'état les garde, plus rien ne les montre
  let demande = 0;
  if (ligne < RETENUE_LIGNES) { prendreAuPouls(monde, org, g); demande = monde.travail.priseVue[0]; }
  const prevu = demande < plafond ? demande : plafond, epuisement = J.sterile[g] !== 0 ? 0 : poulsAvantLysat(N, K, r, prevu);
  // N* = K/2·(1 + √(1 − 4c/(r·K))) au rythme prévu, ou −1 (equilibreColonie, écrit ici sans appel)
  const d = 1 - (4 * prevu) / (r * K);
  re[o] = cran; re[o + 1] = plafond === Infinity ? -1 : plafond; re[o + 2] = N;
  re[o + 3] = d < 0 ? -1 : (K / 2) * (1 + Math.sqrt(d)); re[o + 4] = epuisement; re[o + 5] = prevu;
  // (décision 82 d) N* de chaque cran, comme apercuRetenue : c = ce que ses cellules prendraient au pouls qui vient, borné par le plafond du cran
  for (let k = 0; k < 3; k++) {
    const pk = CRANS_POULS[k], c = demande < pk ? demande : pk, dk = 1 - (4 * c) / (r * K);
    re[o + 6 + k] = dk < 0 ? -1 : (K / 2) * (1 + Math.sqrt(dk));
  }
}

/**
 * La commande `{ type: 'retenue', org, gisement, cran }` (code 14) : le cran (0, 1, 2) de l'organisme sur le gisement de
 * numéro `gisement` dans le lieu. Appelée par commandes.js après la notion et l'organisme. Rend la raison du refus
 * ('invalide' : un gisement qui n'est pas une colonie, décision 13, ou hors des 32 lignes ; 'valeur invalide' : un cran
 * hors de 0, 1, 2), ou null quand le cran est posé.
 */
export function reglerRetenue(monde, org, numero, cran) {
  if (!(Number.isInteger(numero) && numero >= 0 && numero < RETENUE_LIGNES) || !estColonie(monde, numero + 1)) return 'invalide';
  if (!(cran === 0 || cran === 1 || cran === 2)) return 'valeur invalide';
  org.retenue[numero] = cran;
  // (décision 82 c du J3, tâche I1b) l'aperçu de la ligne est recalculé au tic de la commande, au cran neuf, comme en fin
  // de pouls (calculerApercusRetenue) : la trame suivante porte le P prévu, N* et l'épuisement de ce cran, et non ceux du
  // cran d'avant jusqu'à la fin du pouls
  apercuLigne(monde, org, numero + 1);
  return null;
}

// L'extraction prévue au cran tenu (SU_PREVU) et les pouls avant le lysat à ce rythme (SU_EPUISEMENT ; −1 jamais) de la
// colonie `g` (numéro du monde, g − 1 < RETENUE_LIGNES) pour l'organisme `org`, depuis la demande du dernier pouls.
function apercuLigne(monde, org, g) {
  const J = monde.etatJ2, suivi = org.retenueSuivi, b = (g - 1) * SUIVI_LARGEUR, d = suivi[b + SU_DEMANDE_DER];
  const plafond = CRANS_POULS[org.retenue[g - 1]], c = d < plafond ? d : plafond;
  suivi[b + SU_PREVU] = c;
  suivi[b + SU_EPUISEMENT] = J.sterile[g] !== 0 ? 0 : poulsAvantLysat(populationColonie(monde, g), J.colonieK[g], J.colonieTaux[g], c);
}
