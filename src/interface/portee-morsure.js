// PLASMODE v2 — où mord une Morsure, lu dans la trame (cahier du J3, § 0.46, décision 164 b). La règle (src/logique/intention.js,
// entretenirMorsures et tracerCouloir ; contact.js, demandeContact) : à la fin de chaque pouls, une fois par 60 tics, le couloir d'une
// Morsure va de la cellule du joueur la plus proche de la cible à la cible, par un plus court chemin qui contourne les murs, et compte les
// cellules à PORTEE_MORSURE cellules au plus de ce chemin ; ensuite, à chaque tic, une cellule du joueur dans le couloir mord si l'une de
// ses 8 voisines, le pas ouvert, est à la rivale visée. Une Morsure n'attire pas le corps (décision 154 o) : sans une telle cellule, elle
// prend un Appel et ne fait rien.
//
// Ce module refait ce couloir de la trame (murs et propriétaires), avec la constante de la règle ; il n'invente aucune distance. Il le
// refait à chaque lecture : il dit le couloir que la règle tracerait maintenant, et la devance d'un pouls au plus. Une
// chose en plus, demandée par la décision : la cellule qui mord est reliée à un cœur. La règle ne le demande pas : une part détachée mord
// tant qu'elle a du S, puis meurt en quelques secondes. Quand c'est elle qui touche Azur à l'image, l'écran le dit donc à part (décision
// 168 b, D2 de docs/v2/s1/contre-164.md) : le bout est délié, il est à recoudre ; jamais « ton corps ne la touche pas », jamais « il ne
// mord pas ». À l'image : leurs peaux se touchent à PORTEE_PEAU cellules l'une de l'autre, avant que leurs cellules se touchent.
// Ce qu'il ne lit pas : la règle demande aussi une concentration de S de plus de 0,3 à la cellule qui mord (champ 19). Une cellule trop
// maigre touche Azur : « trop loin » y serait faux.
//
// Fonctions pures de la vue ; les tableaux de travail sont ceux du module, refaits quand la maille change.
import { JOUEUR, PROPRIO_LIBRE, PROPRIO_MUR, PORTEE_MORSURE, CO_X, CO_Y, CO_LARGEUR, CO_LIGNES } from './lecteur-trame.js';
import { corpsAtteint } from './selection.js';
import { distancesCorps, gisementDe, LOIN } from './vue-ecran.js';
import { PORTEE_PEAU } from './visee.js';

const PAS = 5, DIAGONALE = 7;
// les 8 pas, dans l'ordre de la règle : 0 E, 1 O, 2 S, 3 N, puis les diagonales
const VX = [1, -1, 0, 0, 1, -1, -1, 1], VY = [0, 0, 1, -1, 1, -1, 1, -1];
const RESULTAT = { couloir: null, marque: 0, touche: false, delie: false, presque: false };
let n = -1, cible = null, couloir = null, chemin = null, source = null, corps = null, seaux = null;
const tailles = new Int32Array(8);
function preparer(N) {
  if (N === n) return;
  cible = new Int32Array(N); couloir = new Int32Array(N); chemin = new Int32Array(N); corps = new Int32Array(N); source = new Int32Array(1);
  seaux = Array.from({ length: 8 }, () => new Int32Array(N)); RESULTAT.couloir = new Uint8Array(N); n = N;
}
const mur = (vue, x, y) => x < 0 || y < 0 || x >= vue.W || y >= vue.H || vue.proprio[y * vue.W + x] === PROPRIO_MUR;
// le pas d (0 à 7) de (x, y) est-il ouvert ? ni un mur au bout, ni un coin fermé par un mur
const ouvert = (vue, x, y, d) => !mur(vue, x + VX[d], y + VY[d]) && (d < 4 || (!mur(vue, x + VX[d], y) && !mur(vue, x, y + VY[d])));

/**
 * Les distances de chanfrein (5 et 7) aux `nb` cellules de `sources`, dans `sortie` ; les murs seuls bloquent (src/logique/distances.js).
 * Rien au-delà de `max` ; `jusquAuCorps` : le calcul s'arrête une fois rendues toutes les cellules du joueur les plus proches.
 */
function distances(vue, sources, nb, sortie, max, jusquAuCorps) {
  const W = vue.W; let attente = 0, borne = max;
  sortie.fill(LOIN); tailles.fill(0);
  for (let a = 0; a < nb; a++) if (vue.proprio[sources[a]] !== PROPRIO_MUR && sortie[sources[a]] !== 0) { sortie[sources[a]] = 0; seaux[0][tailles[0]++] = sources[a]; attente++; }
  for (let d = 0; attente > 0 && d <= borne; d++) {
    const s = d & 7, seau = seaux[s], c = tailles[s]; tailles[s] = 0; attente -= c;
    for (let a = 0; a < c; a++) {
      const i = seau[a]; if (sortie[i] !== d) continue;
      if (jusquAuCorps && vue.proprio[i] === JOUEUR) borne = d;
      const x = i % W, y = (i - x) / W;
      for (let v = 0; v < 8; v++) {
        const j = i + VY[v] * W + VX[v], nd = d + (v < 4 ? PAS : DIAGONALE);
        if (nd > max || !ouvert(vue, x, y, v) || nd >= sortie[j]) continue;
        sortie[j] = nd; const t = nd & 7; seaux[t][tailles[t]++] = j; attente++;
      }
    }
  }
  return sortie;
}

/**
 * Le couloir d'une Morsure sur l'organisme `org` en (x, y), et si le corps y mord : `{ couloir, marque, touche, delie, presque }`, `couloir[i] ===
 * marque` pour chaque cellule du couloir de la règle (le même objet à chaque appel : le lire tout de suite) ; `touche`, une cellule reliée à
 * un cœur y mord ; `delie`, aucune, mais une part détachée y touche la rivale à l'image, de plus près que le corps relié ; `presque` (décision
 * 170 h), ni l'un ni l'autre, mais le corps relié l'y touche à l'image : une cellule libre les sépare.
 */
export function porteeMorsure(vue, org, x, y) {
  preparer(vue.N);
  const R = RESULTAT, W = vue.W, P = vue.proprio;
  R.couloir.fill(0); R.marque = 1; R.touche = false; R.delie = false; R.presque = false;
  source[0] = y * W + x;
  distances(vue, source, 1, cible, LOIN - DIAGONALE, true);
  let co = -1;
  for (let i = 0; i < vue.N; i++) if (P[i] === JOUEUR && cible[i] < LOIN && (co < 0 || cible[i] < cible[co])) co = i;
  if (co < 0) return R;
  // le chemin, de la cellule la plus proche à la cible : à chaque pas, la voisine de plus petit indice sur un plus court chemin
  let nb = 0;
  chemin[nb++] = co;
  for (let i = co; cible[i] > 0;) {
    let suivant = -1; const ix = i % W, iy = (i - ix) / W;
    for (let d = 0; d < 8; d++) {
      if (mur(vue, ix + VX[d], iy + VY[d])) continue;
      const j = i + VY[d] * W + VX[d];
      if (cible[j] < LOIN && cible[j] + (d < 4 ? PAS : DIAGONALE) === cible[i] && (suivant < 0 || j < suivant)) suivant = j;
    }
    if (suivant < 0) break;
    i = suivant; chemin[nb++] = i;
  }
  distances(vue, chemin, nb, couloir, PORTEE_MORSURE * PAS, false);
  for (let i = 0; i < vue.N; i++) if (couloir[i] < LOIN) R.couloir[i] = 1;
  const C = vue.coeurs; let relie = Infinity;
  for (let c = 0; c < CO_LIGNES * CO_LARGEUR && relie > VOISINE; c += CO_LARGEUR) if (C[c + CO_X] >= 0) relie = Math.min(relie, approche(vue, org, corpsAtteint(vue, C[c + CO_Y] * W + C[c + CO_X]), R.couloir));
  R.touche = relie <= VOISINE;
  R.delie = !R.touche && approche(vue, org, i => P[i] === JOUEUR, R.couloir) < relie;
  R.presque = !R.touche && !R.delie && relie < Infinity;
  return R;
}
// Le carré de la plus courte distance d'une cellule du couloir que `retenue` garde (reliée au cœur, ou seulement à toi) à l'organisme `org`,
// par un ou deux pas ouverts : VOISINE au plus, elle y mord ; au-delà, jusqu'à PORTEE_PEAU, leurs peaux se touchent à l'image ; Infinity : ni l'un ni l'autre
const VOISINE = 2, A_L_IMAGE = PORTEE_PEAU * PORTEE_PEAU;
function approche(vue, org, retenue, dedans) {
  const W = vue.W; let mieux = Infinity;
  for (let i = 0; i < vue.N; i++) {
    if (dedans[i] === 0 || !retenue(i)) continue;
    const x = i % W, y = (i - x) / W;
    for (let d = 0; d < 8; d++) {
      if (!ouvert(vue, x, y, d)) continue;
      const x1 = x + VX[d], y1 = y + VY[d];
      if (vue.proprio[y1 * W + x1] === org) return VOISINE;
      for (let e = 0; e < 8; e++) {
        const x2 = x1 + VX[e], y2 = y1 + VY[e], loin = (x2 - x) * (x2 - x) + (y2 - y) * (y2 - y);
        // (170 b) à une cellule d'elle que le premier pas ne touchait pas : une pierre ferme ce coin, ce n'est pas un contact
        if (loin > VOISINE && loin <= A_L_IMAGE && loin < mieux && ouvert(vue, x1, y1, e) && vue.proprio[y2 * W + x2] === org) mieux = loin;
      }
    }
  }
  return mieux;
}

/**
 * Pourquoi ton corps ne peut pas mener l'acte `c`, une Morsure, d'ici : 'loin', il n'y touche pas la rivale ; 'presque', à l'image seulement
 * (170 h) ; 'delie', c'est une part détachée qui l'y touche, par une cellule ou à l'image ; null, rien à dire (il la touche, ou sa cible n'est plus à la rivale : un autre refus le dit).
 */
export function defautPortee(vue, c) {
  if (!vue || !c || c.type !== 'mordre' || vue.proprio[c.y * vue.W + c.x] !== c.cible) return null;
  const R = porteeMorsure(vue, c.cible, c.x, c.y);
  return R.touche ? null : R.delie ? 'delie' : R.presque ? 'presque' : 'loin';
}
/** Les cellules autour de l'endroit demandé où chercher la rivale : elle a pu bouger, ou s'y retirer (rendreMorsure de controle.js, la bulle de 168 e). */
export const RAYON_DEMANDE = 4;
/** (153 d) La cellule de la rivale `cible`, vue ou demandée, la plus proche de (x, y), à RAYON_DEMANDE au plus de chaque côté : son indice, ou −1. */
export function cellulePres(vue, { cible, x, y }) {
  let mieux = -1, dMin = Infinity;
  for (let j = Math.max(0, y - RAYON_DEMANDE); j <= Math.min(vue.H - 1, y + RAYON_DEMANDE); j++) for (let i = Math.max(0, x - RAYON_DEMANDE); i <= Math.min(vue.W - 1, x + RAYON_DEMANDE); i++) {
    const d = (i - x) ** 2 + (j - y) ** 2, c = j * vue.W + i;
    if (vue.proprio[c] === cible && (d === 0 || vue.revele[c] !== 0) && d < dMin) { dMin = d; mieux = c; }
  }
  return mieux;
}
/**
 * (S1-2c3, 168 e) La Morsure demandée en `demande` ({ cible, x, y }) mordrait-elle maintenant, ton corps à RAYON_DEMANDE + 2 cellules au plus de
 * l'endroit (sa peau et la sienne se touchent là) ? La cellule qu'elle viserait, { x, y }, ou null.
 */
export function contactPres(vue, demande) {
  const i = cellulePres(vue, demande), x = i % vue.W, R = RAYON_DEMANDE + 2;
  let la = false;
  for (let k = Math.max(0, demande.y - R); k <= Math.min(vue.H - 1, demande.y + R) && !la; k++) for (let j = Math.max(0, demande.x - R); j <= Math.min(vue.W - 1, demande.x + R); j++) if (vue.proprio[k * vue.W + j] === JOUEUR) { la = true; break; }
  return la && i >= 0 && defautPortee(vue, { type: 'mordre', cible: demande.cible, x, y: (i - x) / vue.W }) === null ? { x, y: (i - x) / vue.W } : null;
}
/** Vrai si l'acte `c` est une Morsure que le corps ne peut pas mener d'ici (defautPortee) : [Appel jusqu'ici] passe d'abord. */
export const tropLoin = (vue, c) => defautPortee(vue, c) !== null;

/**
 * La cible de [Appel jusqu'ici] : la cellule libre la plus proche de celle que visait la Morsure `c`, que le corps peut atteindre sans
 * traverser personne ; à égalité, la plus proche du corps, puis le plus petit indice. `{ x, y, typeAppel }` ; null s'il n'y en a pas.
 */
export function cibleAppelJusquici(vue, c) {
  preparer(vue.N);
  source[0] = c.y * vue.W + c.x;
  distances(vue, source, 1, cible, LOIN - DIAGONALE, false);
  distancesCorps(vue, corps);
  let mieux = -1;
  for (let i = 0; i < vue.N; i++) {
    if (vue.proprio[i] !== PROPRIO_LIBRE || cible[i] >= LOIN || corps[i] >= LOIN) continue;
    if (mieux < 0 || cible[i] < cible[mieux] || (cible[i] === cible[mieux] && corps[i] < corps[mieux])) mieux = i;
  }
  if (mieux < 0) return null;
  const x = mieux % vue.W;
  return { x, y: (mieux - x) / vue.W, typeAppel: gisementDe(vue, mieux) >= 0 ? 'gisement' : 'etendue' };
}
