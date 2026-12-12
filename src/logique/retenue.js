// PLASMODE v2 — les colonies de P et la Retenue (cahier du jalon 3, partie 1 § 2.5 et § 5.1 à § 5.4 ; J3-05, J3-06 ; lot
// C2).
//
// La colonie. Un gisement de P qui repousse : capacité K_col et taux r par pouls (données entières du lieu : `colonie:
// {capacite, taux1000}`, r = taux1000/1000). À chaque tic, à l'étape du lieu (après les effets datés de l'observateur ;
// cahier, § 3.3, étape 3), N (la réserve de son nutriment sur ses cellules de sol) reçoit (r/60)·N·(1 − N/K_col),
// réparti à parts égales entre ses cellules de sol (décision 8), et compté dans monde.apporte au même tic. Vidée (N sous
// SEUIL_LYSAT), elle devient un lysat stérile qui ne repousse plus, et l'événement `lysat` (39) est publié une fois.
// État déclaré : monde.etatJ2.colonieK, colonieTaux et sterile, une entrée par gisement (numéro du monde ; 0 : il ne
// repousse pas), comme sansTache (corps.js, installerEtatJ2 ; sol.js, poserGisement).
//
// La Retenue. Chaque organisme choisit un cran par gisement qui repousse : 0 Cueillir (2 P par pouls au plus), 1 Récolter
// (4), 2 Piller (sans plafond, le cran de départ). Le plafond vaut CRANS_POULS[cran]/60 par tic ; il borne la somme de
// l'absorption de l'organisme sur ce gisement, répartie entre ses cellules au prorata de leur demande d'absorption
// (transport.js : plafonnerRetenue, avant l'application des transferts ; la lampe du laborantin, facteurAbsorption, coupe
// d'abord, le plafond borne ce qui reste : DA-15). Sur un gisement qui ne repousse pas, l'extraction suit les règles du
// J2. État déclaré : le champ d'organisme `retenue` (Uint8 × 32, défaut 2), indexé par le numéro du gisement dans le lieu
// (numéro du monde − 1 ; celui du champ 7 de la trame, GI_NUMERO) ; un gisement de numéro 32 ou plus est pillé.

import { champOrganisme, publier, apresRestauration } from './monde.js';

/** Sous ce N, une colonie est vidée : elle devient un lysat stérile (§ 2.5). */
export const SEUIL_LYSAT = 1e-6;
/** P par pouls au plus, par cran : Cueillir 2, Récolter 4, Piller sans plafond. */
export const CRANS_POULS = Object.freeze([2, 4, Infinity]);
/** Les crans : 0 Cueillir, 1 Récolter, 2 Piller ; le cran de départ est Piller (§ 19 du modèle). */
export const CRANS = Object.freeze({ cueillir: 0, recolter: 1, piller: 2 });
export const CRAN_DEPART = 2;
/** Les gisements qu'un organisme peut retenir (lignes du champ 7, numéros du lieu 0 à 31). */
export const RETENUE_LIGNES = 32;
// taille des tableaux de travail par numéro de gisement du monde (agrandis à la pose d'un gisement au-delà)
const GISEMENTS_TRAVAIL = 64;

/** Installe les colonies et la Retenue (installerRegles, avant les organismes) : état déclaré des organismes, travail. */
export function installerRetenue(monde) {
  champOrganisme(monde, 'retenue', { type: Uint8Array, taille: RETENUE_LIGNES, defaut: CRAN_DEPART, j3: true });
  const T = monde.travail;
  // facteur du plafond de chaque gisement (1 hors d'une colonie plafonnée), demande et permise du tic en cours, par numéro
  // du monde ; la somme de N d'une colonie, la cellule en cours
  T.facteurRetenue = new Float64Array(GISEMENTS_TRAVAIL).fill(1);
  T.demandeRetenue = new Float64Array(GISEMENTS_TRAVAIL);
  T.sommeColonie = new Float64Array(2);
  apresRestauration(monde, m => agrandirTravail(m, m.etat.gisements.length));
}

/** Agrandit les tableaux de travail de la Retenue pour `n` numéros de gisement (pose ou restauration ; hors du tic). */
export function agrandirTravail(monde, n) {
  const T = monde.travail;
  if (T.facteurRetenue === undefined || T.facteurRetenue.length >= n) return;
  const f = new Float64Array(2 * n).fill(1), d = new Float64Array(2 * n);
  T.facteurRetenue = f; T.demandeRetenue = d;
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
 * devient stérile et `lysat` { gisement (numéro du monde), k } est publié. Rien sans colonie. Aucune allocation hors de
 * l'événement.
 */
export function repousserColonies(monde) {
  const J = monde.etatJ2, CK = J.colonieK;
  if (CK === undefined) return;
  const n = CK.length;
  for (let g = 1; g < n; g++) {
    const K = CK[g];
    if (!(K > 0) || J.sterile[g] !== 0) continue;
    repousser(monde, g, K, J.colonieTaux[g]);
  }
}

function repousser(monde, g, K, r) {
  sommer(monde, g);
  const S = monde.travail.sommeColonie, N = S[0], c = S[1], f = monde.etat.gisements[g];
  if (N < SEUIL_LYSAT || c === 0) {
    monde.etatJ2.sterile[g] = 1;
    publier(monde, 'lysat', { gisement: g, k: f.k });
    return;
  }
  const dN = (r / 60) * N * (1 - N / K), part = dN / c, { L, gisement } = monde, reserve = monde.reserve[f.k];
  const y0 = Math.max(1, f.y - f.rayon), y1 = Math.min(monde.H - 2, f.y + f.rayon), x0 = Math.max(1, f.x - f.rayon), x1 = Math.min(L - 2, f.x + f.rayon);
  for (let Y = y0; Y <= y1; Y++) for (let X = x0; X <= x1; X++) { const i = Y * L + X; if (gisement[i] === g) reserve[i] += part; }
  monde.apporte[f.k] += part * c;
}

/**
 * Le plafond de la Retenue de l'organisme `org` sur le nutriment k, au transport (transport.js, juste avant d'appliquer
 * les transferts) : la demande d'absorption de chaque cellule posée sur une colonie (le calcul de l'absorption du
 * transport : absorption·(1 − ψ/richesse), fois le flocon frais du Charognard, fois la lampe, au plus la réserve du sol)
 * est sommée par gisement ; le facteur du gisement (monde.travail.facteurRetenue[g]) vaut plafond/demande quand la demande
 * dépasse le plafond du cran (CRANS_POULS[cran]/60 par tic), 1 sinon. `finirRetenue` remet les facteurs à 1 après l'application. Rend 1 si un facteur a été posé
 * (une colonie de ce nutriment sous l'organisme), 0 sinon. Aucune allocation.
 */
export function plafonnerRetenue(monde, org, k, n, psit, jxF, absorption, fAbs) {
  const CK = monde.etatJ2.colonieK;
  if (CK === undefined) return 0;
  const T = monde.travail, dem = T.demandeRetenue, fR = T.facteurRetenue, G = monde.etat.gisements, nG = CK.length;
  const liste = org.liste, gis = monde.gisement, sol = monde.reserve[k], richesse = monde.richesse[k], tDelie = monde.tDelie;
  let vu = 0;
  for (let g = 1; g < nG; g++) if (CK[g] > 0 && G[g].k === k) { vu = 1; dem[g] = 0; }
  if (vu === 0) return 0;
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
  const retenue = org.retenue;
  for (let g = 1; g < nG; g++) {
    if (!(CK[g] > 0) || G[g].k !== k) continue;
    const ligne = g - 1, cran = ligne < RETENUE_LIGNES ? retenue[ligne] : CRAN_DEPART, plafond = CRANS_POULS[cran] / 60, d = dem[g];
    fR[g] = d > plafond ? plafond / d : 1;
  }
  return 1;
}

/** Remet à 1 les facteurs de la Retenue posés par plafonnerRetenue. */
export function finirRetenue(monde) {
  const fR = monde.travail.facteurRetenue, CK = monde.etatJ2.colonieK;
  for (let g = 1; g < CK.length; g++) fR[g] = 1;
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
  return null;
}
