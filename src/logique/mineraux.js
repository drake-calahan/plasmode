// PLASMODE v2 — le troisième nutriment M et la calcite (cahier du J4, § 3.8.1 ; J4-01 ; lot L11, tâche 1a).
//
// Réseau de M. M ne circule que sur les arêtes de D ≥ 100 (revision3 § 9 : « M : g = 0 si D < 100 ») : le transport de M
// (k = 2) se fait sur le sous-graphe E_M = { arêtes de D ≥ 100 } et ses sommets V_M. Choix du § 3.8.1 : un masque
// recalculé par corps à chaque tic, ici, lu par transporterOrganisme pour k = 2 (masquerM, un appel en tête de chaque
// nutriment). Le masque met à 0 la conductance des arêtes de D < 100 dans le système de M (et rend la somme des
// conductances de chaque cellule), et recompose les corps du tic sur E_M : chaque composante de E_M (une cellule hors de
// V_M est seule) reçoit sa propre correction de matière, si bien qu'aucun M ne passe d'une composante à l'autre. Une
// cellule hors de V_M ne reçoit ni ne donne de M ; son stock de M ne change que par la consommation et la croissance (§ 3.8.1,
// à la lettre : entretien, réserve, chantier ; décision 52 (c) du directeur, § 0.6, lot L11, tâche 1b : un cœur hors de V_M
// ne prélève pas de M, son puits de M est multiplié par facteurM dans transport.js ; forme d'avant de cette phrase, à
// 106b902 : « son stock de M ne change que par ses échanges locaux (entretien, réserve, chantier, cœur) »). Le système garde sa taille (les cellules hors de V_M y restent, découplées) : la
// résolution sur V_M seul, plus petite, est le levier (1) du lot O4 (§ 3.17, ligne 14 bis), qui n'est pas fait ici. Le
// débit des veines (veines.js) masque de même le flux de M des arêtes de D < 100. Le masque n'est pas gardé : il se
// recalcule à chaque tic, du D du tic (état déclaré). À K = 4 (nutriment k = 3, des essais), le système de k = 2 est
// rendu tel quel avant k = 3.
//
// Calcite. Un gisement de M (k = 2), sans odeur (odorat 0), de nature `calcite` (monde.etatJ2.natures, une entrée par
// gisement comme sansTache : 0 ordinaire, 1 calcite ; 2 carcasse et 3 glucose viennent avec leurs lots, § 3.3 champ 64 ;
// elle est de l'état déclaré du § 3.6.1, portée par l'instantané : décision 52 (b) du directeur, § 0.6, adoptée).
// Son extraction est plafonnée à PLAFOND_CALCITE = 2/60 M par tic et par gisement, tous organismes ensemble (2 M par pouls
// au plus) : la demande d'absorption de chaque cellule posée sur la calcite (le calcul du transport) est sommée par
// gisement, et le facteur du gisement (travail facteurRetenue, celui de la Retenue des colonies, remis à 1 après
// l'application par finirRetenue) vaut ce qui reste du plafond du tic divisé par la demande quand elle le dépasse. Choix
// du § 3.8.1 : seule une cellule de V_M absorbe du M (le facteur facteurM de chaque cellule, 1 dans V_M, 0 hors de V_M,
// multiplie son absorption de M).

import { apresRestauration } from './monde.js';

/** Une arête porte M si sa conductance D est au moins ce seuil (§ 3.8.1). */
export const SEUIL_D_M = 100;
/** Le prélèvement d'une calcite, par tic et par gisement (2 M par pouls de 60 tics). */
export const PLAFOND_CALCITE = 2 / 60;
/** Les natures de gisement, par code (§ 3.3, champ 64) : 0 ordinaire, 1 calcite, 2 carcasse, 3 glucose. */
export const NATURES = Object.freeze(['ordinaire', 'calcite', 'carcasse', 'glucose']);
const CALCITE = 1;
/** Les natures que pose ce lot ; carcasse (lot L13) et glucose (lots des lieux de l'acte IV) viennent avec leurs lots. */
const LIVREES = Object.freeze(['ordinaire', 'calcite']);
/** Le nutriment de M. */
const M = 2;

/**
 * Vérifie la nature d'un gisement à poser (poserGisement) : une nature livrée ; une calcite est un gisement de M (k = 2)
 * sans odeur (odorat 0). RangeError sinon, et rien n'est posé. Rend le code de la nature.
 */
export function codeNature({ k, odorat, nature }) {
  if (!LIVREES.includes(nature)) throw new RangeError(`poserGisement : nature ${JSON.stringify(nature)} (${LIVREES.join(' ou ')} ; ${NATURES.filter(n => !LIVREES.includes(n)).join(' et ')} viennent avec leurs lots)`);
  if (nature === 'calcite' && !(k === M && odorat === 0)) throw new RangeError(`poserGisement : calcite de nutriment ${k}, odorat ${odorat} (une calcite est un gisement de M, k = 2, sans odeur)`);
  return NATURES.indexOf(nature);
}

/** La nature du gisement g (numéro du monde) : 'ordinaire' sans entrée. */
export function natureGisement(monde, g) {
  const N = monde.etatJ2 !== undefined ? monde.etatJ2.natures : undefined;
  return NATURES[N !== undefined && g >= 0 && g < N.length ? N[g] : 0];
}

// le travail du masque (alloué au premier système de M, puis gardé ; agrandi au besoin, hors du tic courant d'un monde
// qui ne change pas de taille) : conductances, sommes et racines du système de S et de P à rendre à K = 4, facteur de V_M,
// demande et prélevé du tic de chaque calcite, tic du prélevé
function travailM(monde) {
  const T = monde.travail;
  let S = T.mineraux;
  if (S !== undefined) return S;
  const N = monde.N;
  S = T.mineraux = { eg: new Float64Array(4 * N), sg: new Float64Array(N), rac: new Int32Array(N), sauve: 0, demande: new Float64Array(64), pris: new Float64Array(64), ticPris: -1 };
  T.facteurM = new Float64Array(N);
  // un instantané repris au même numéro de tic repart d'un prélevé neuf
  apresRestauration(monde, m => { if (m.travail.mineraux !== undefined) m.travail.mineraux.ticPris = -1; });
  return S;
}

// la racine de l'indice local a dans la forêt rac (chemins raccourcis de moitié ; la même que celle du transport)
function racineDe(rac, a) {
  while (rac[a] !== a) { const p = rac[rac[a]]; rac[a] = p; a = p; }
  return a;
}

/**
 * Le masque de M (transport.js, transporterOrganisme : un appel au début de chaque nutriment k, après ses deux premières
 * lignes, que la sonde du lot C0 ancre ; après l'assemblage des n cellules et des nE arêtes de l'organisme dans
 * monde.travail : ea, eb, eg, sg, racine). Pour k = 2 : la conductance de chaque arête de D < SEUIL_D_M est mise à 0,
 * la somme des conductances de chaque cellule refaite, les corps du tic recomposés sur E_M (racine) et facteurM posé (1
 * dans V_M, 0 hors) ; pour k = 3, le système de S et de P est rendu. Rien pour k < 2. Aucune allocation après le premier
 * appel.
 */
export function masquerM(monde, org, k, n, nE) {
  if (k < M) return;
  const T = monde.travail, S = travailM(monde), ea = T.ea, eb = T.eb, eg = T.eg, sg = T.sg, rac = T.racine;
  if (k > M) {
    if (S.sauve === 1) { for (let e = 0; e < nE; e++) eg[e] = S.eg[e]; for (let a = 0; a < n; a++) { sg[a] = S.sg[a]; rac[a] = S.rac[a]; } S.sauve = 0; }
    return;
  }
  const liste = org.liste, voisin = monde.voisin, D = monde.D, vM = T.facteurM, egS = S.eg, sgS = S.sg, racS = S.rac;
  for (let a = 0; a < n; a++) { sgS[a] = sg[a]; racS[a] = rac[a]; sg[a] = 0; vM[a] = 0; rac[a] = a; }
  for (let e = 0; e < nE; e++) {
    const a = ea[e], b = eb[e], g = eg[e];
    egS[e] = g;
    // la direction de l'arête (est, sud, sud-est, sud-ouest : monde.js, voisin) donne son D, rangé à la cellule de a d'où
    // elle part : le transport (transporterOrganisme, étape 1) ne range que des arêtes de a vers une voisine plus loin
    // dans la maille ; une autre arête est refusée (correction après contre-épreuve, contre-l11-1a.md, m3 ; forme d'avant :
    // une branche qui lisait aussi une arête « de b vers a », jamais prise, en partant de la cellule de b)
    const i = liste[a], dj = liste[b] - i;
    let d = 0; while (d < 4 && voisin[2 * d] !== dj) d++;
    if (d === 4) throw new Error(`masquerM : arête ${e} de ${i} vers ${liste[b]} (vers l'est, le sud, le sud-est ou le sud-ouest attendu)`);
    const porte = D[4 * i + d] >= SEUIL_D_M, gM = porte ? g : 0;
    eg[e] = gM; sg[a] += gM; sg[b] += gM;
    if (!porte) continue;
    vM[a] = 1; vM[b] = 1;
    const ru = racineDe(rac, a), rv = racineDe(rac, b);
    rac[ru < rv ? rv : ru] = ru < rv ? ru : rv;
  }
  for (let a = 0; a < n; a++) rac[a] = racineDe(rac, a);
  S.sauve = 1;
}

/**
 * Le plafond des calcites sur l'absorption de M de `org` (transport.js, juste avant l'application des transferts, avec
 * plafonnerRetenue) : pour k = 2, la demande de chaque cellule posée sur une calcite (absorption·(1 − ψ/richesse), fois le
 * flocon frais, la lampe, la Bouche et facteurM, au plus la réserve du sol) est sommée par gisement ; le facteur du
 * gisement (travail facteurRetenue) vaut (PLAFOND_CALCITE − prélevé du tic)/demande quand la demande dépasse ce reste, 1
 * sinon, et le prélevé du tic (tous organismes ensemble) avance d'autant. Rend 1 si un facteur a été posé (finirRetenue
 * les remet à 1 après l'application), 0 sinon. Aucune allocation, sauf quand le nombre de gisements dépasse le travail.
 */
export function plafonnerCalcite(monde, org, k, n, psit, jxF, fAbs) {
  if (k !== M) return 0;
  const NA = monde.etatJ2.natures;
  if (NA === undefined) return 0;
  const nG = NA.length;
  let vu = 0;
  for (let g = 1; g < nG; g++) vu |= NA[g] === CALCITE ? 1 : 0;
  if (vu === 0) return 0;
  const T = monde.travail, S = travailM(monde);
  if (S.pris.length < nG) { S.pris = new Float64Array(2 * nG); S.demande = new Float64Array(2 * nG); S.ticPris = -1; }
  const dem = S.demande, pris = S.pris, fR = T.facteurRetenue, vM = T.facteurM, faO = T.organes.absorption;
  if (S.ticPris !== monde.tic) { for (let g = 0; g < nG; g++) pris[g] = 0; S.ticPris = monde.tic; }
  for (let g = 1; g < nG; g++) dem[g] = 0;
  const liste = org.liste, gis = monde.gisement, sol = monde.reserve[M], richesse = monde.richesse[M], tDelie = monde.tDelie;
  // (l'absorption du transport, recalculée ici comme dans plafonnerRetenue : un nombre à virgule passé à une fonction non
  // intégrée serait mis en boîte)
  const absorption = org.P.absorption * monde.dt;
  for (let a = 0; a < n; a++) {
    const i = liste[a], g = gis[i];
    if (g === 0 || NA[g] !== CALCITE) continue;
    const rs = tDelie[i] >= 0 ? 0 : sol[i];
    if (!(rs > 0)) continue;
    const ri = richesse[i];
    let xa = ri > 0 ? absorption * (1 - psit[a] / ri) : 0;
    xa *= jxF[a];
    if (fAbs !== null) xa *= fAbs(monde, i);
    xa *= faO[i] * vM[a];
    if (xa > 0) dem[g] += xa > rs ? rs : xa;
  }
  for (let g = 1; g < nG; g++) {
    if (NA[g] !== CALCITE) continue;
    const r0 = PLAFOND_CALCITE - pris[g], reste = r0 > 0 ? r0 : 0, d = dem[g], plafonne = d > reste, q = reste / (plafonne ? d : 1);
    fR[g] = plafonne ? q : 1;
    pris[g] += plafonne ? reste : d;
  }
  return 1;
}
