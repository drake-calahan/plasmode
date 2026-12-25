// PLASMODE v2 — ce qui a compté à Premier contact (décision 163 j du J3, cahier § 0.45) : ce que la page retient de la trame pour la
// ligne de la carte de fin (textes/fins.js, ligneCompte).
//
// Le quatrième joueur neuf (docs/v2/s1/neuf-s1-1-d.md) a cru que ses quatre coupes avaient affamé Azur ; une seule l'avait fait. La page
// garde la plus forte baisse des vivres de son cœur, en une fois, causée par le joueur : par une de ses coupes (elle immobilise un jeton,
// champ 35), ou par une de ses Morsures (une cellule d'Azur y perdait au contact, et n'est plus). Les corps se recomposent tous les
// 10 tics (coeur.js, composerCorps) : la baisse suit sa cause de 10 tics au plus. « En une fois » : plus que ce qu'elle a pu manger depuis la
// trame d'avant ; aucun autre plancher, la coupe qui gagne prend parfois ses 98 derniers S (contre-163b.md, D3 ; avant, 100 S au moins).
// Et (décision 165 b, cahier § 0.47) ce que la carte dit quand rien de cela n'a compté : les flocons que chacun tenait à la fin de sa faim.
import { VI_RESTE, VI_FLOCONS, VI_COEUR, EJ_LARGEUR, JJ_FIN, JJ_CAUSE, JJ_PREMIERE, JJ_LIGNES, CAUSES_JETON, EP_NUMERO, EP_X, EP_Y, EP_TYPE, EP_LARGEUR, EP_LIGNES,
  TYPE_MORSURE, CONTACT_SANS_PERTE, IA_GENRE, IA_X, IA_Y, IA_T_EFFET, IA_LARGEUR, IA_LIGNES, GENRES_INTENTION, GI_NUMERO, GI_X, GI_Y, GI_TENU_RAYON, GI_LARGEUR,
  GI_LIGNES, GI_RESTE, TENU_MIN, CE_LARGEUR, CE_SAT, SAT_LAMBEAU, VO_PRESSION, VO_PAS, VO_SIEGE, VO_ASSIEGEE, JOUEUR, PROPRIO_MUR, VIDE, tenuDe, rayonDe } from './lecteur-trame.js';

/** Ce qu'elle mange au plus, en S par tic et par flocon : ses 13 cellules y prennent 0,03 S chacune (parametres.js, absorption), arrondi au-dessus. */
const APPETIT = 1;
/** Les tics entre une coupe ou une mort et la recomposition des corps. */
const DELAI_CORPS = 10;
/** Une Morsure agit à 6 cellules (PRES_MORSURE de ressenti.js). */
const PORTEE = 6, MAX_PERDENT = EP_LIGNES * (2 * PORTEE + 1) ** 2;

/**
 * Un suivi neuf. Ce qui se lit à la fin : `baisse` (S, 0 : rien), `quand` (son tic) et `parMorsure` (sinon une coupe) ; `vises`, un bit par
 * flocon tenu qu'Azur a visé ; `tiens` et `siens`, les flocons que tu tenais et ceux qu'elle tenait à la dernière trame où la faim la laissait
 * à ta merci (165 b). Le reste passe d'une trame à l'autre : les vivres de son cœur, lequel (`coeur`) et sur quels flocons, la fin du
 * dernier jeton immobilisé, les tics de la dernière coupe et de la dernière mort, les cellules d'Azur (`perdent`, `n` d'entre elles) qui
 * perdaient au contact près d'une de tes Morsures.
 */
export const creerSuiviCompte = () => ({ tic: -1, baisse: 0, quand: -1, parMorsure: false, vises: 0, tiens: 0, siens: 0, reste: -1, coeur: -1, flocons: 0, jeton: -1, coupe: -1, mort: -1, n: 0, perdent: new Int32Array(MAX_PERDENT) });

/** Lit une trame dans le suivi `s`. Hors de la donnée `conduite` (VI_COEUR à −1), rien. Une partie recommencée repart de zéro. Sans allocation. */
export function suivreCompte(vue, s) {
  const M = vue.vivres, tic = vue.tic;
  if (tic < s.tic) { s.baisse = 0; s.quand = -1; s.parMorsure = false; s.vises = 0; s.tiens = 0; s.siens = 0; s.reste = -1; s.coeur = -1; s.flocons = 0; s.jeton = -1; s.coupe = -1; s.mort = -1; s.n = 0; s.tic = -1; }
  if (M === undefined || M[VI_COEUR] < 0) { s.tic = tic; s.reste = -1; s.coeur = -1; s.flocons = 0; return; }
  suivreCoupes(vue, s); suivreMorsures(vue, s); suivreVises(vue, s); suivreTenus(vue, s);
  // (un autre cœur, moins nourri ou pressé, a ses propres vivres : leur écart n'est pas une baisse)
  const reste = M[VI_RESTE], baisse = M[VI_COEUR] === s.coeur ? s.reste - reste : 0, coupe = s.coupe >= 0 && tic - s.coupe <= DELAI_CORPS;
  if (baisse > mangeAuPlus(s.flocons, tic - s.tic) && baisse > s.baisse && (coupe || (s.mort >= 0 && tic - s.mort <= DELAI_CORPS))) { s.baisse = baisse; s.quand = tic; s.parMorsure = !coupe; }
  s.reste = reste; s.coeur = M[VI_COEUR]; s.flocons = M[VI_FLOCONS]; s.tic = tic;
}

// ce qu'elle a pu manger en `tics` tics sur ces flocons (un bit par flocon)
function mangeAuPlus(flocons, tics) { let n = 0; for (let b = flocons; b !== 0; b &= b - 1) n++; return APPETIT * n * tics; }

// une coupe du corps d'Azur : un jeton immobilisé de plus, dont la fin est la plus tardive vue (à la première trame, une coupe déjà faite n'a pas d'heure)
function suivreCoupes(vue, s) {
  const E = vue.epinglesJetons;
  for (let r = 0; r < JJ_LIGNES; r++) {
    const b = EJ_LARGEUR * (JJ_PREMIERE + r);
    if (E[b + JJ_CAUSE] !== CAUSES_JETON.coupeEtrangere || E[b + JJ_FIN] <= s.jeton) continue;
    s.jeton = E[b + JJ_FIN];
    if (s.tic >= 0) s.coupe = vue.tic;
  }
}

// les cellules d'Azur qui perdaient au contact près d'une de tes Morsures à la trame d'avant : une seule n'est plus à elle, ta Morsure l'a tuée
function suivreMorsures(vue, s) {
  const P = vue.proprio, K = vue.contact, E = vue.epingles, W = vue.W, H = vue.H, L = s.perdent;
  for (let k = 0; k < s.n; k++) if (P[L[k]] <= JOUEUR) { s.mort = vue.tic; break; }
  s.n = 0;
  for (let r = 0; r < EP_LIGNES; r++) {
    const b = r * EP_LARGEUR;
    if (E[b + EP_NUMERO] === VIDE || E[b + EP_TYPE] !== TYPE_MORSURE) continue;
    const x1 = Math.min(W - 1, E[b + EP_X] + PORTEE), y1 = Math.min(H - 1, E[b + EP_Y] + PORTEE);
    for (let y = Math.max(0, E[b + EP_Y] - PORTEE); y <= y1; y++) for (let x = Math.max(0, E[b + EP_X] - PORTEE); x <= x1; x++) {
      const i = y * W + x;
      if (P[i] > JOUEUR && P[i] !== PROPRIO_MUR && K[i] > 0 && K[i] !== CONTACT_SANS_PERTE) L[s.n++] = i;
    }
  }
}

// ses Appels posés (champ 24) sur un flocon que tu tiens (champ 7)
function suivreVises(vue, s) {
  const I = vue.intentionsAutres, G = vue.gisements;
  for (let r = 0; r < IA_LIGNES; r++) {
    const b = r * IA_LARGEUR;
    if (I[b] === VIDE || I[b + IA_GENRE] !== GENRES_INTENTION.appelGisement || I[b + IA_T_EFFET] >= 0) continue;
    for (let g = 0; g < GI_LIGNES; g++) {
      const c = g * GI_LARGEUR, dx = I[b + IA_X] - G[c + GI_X], dy = I[b + IA_Y] - G[c + GI_Y], rayon = rayonDe(G[c + GI_TENU_RAYON]);
      if (G[c + GI_NUMERO] >= 0 && tenuDe(G[c + GI_TENU_RAYON]) === 1 && dx * dx + dy * dy <= rayon * rayon) s.vises |= 1 << G[c + GI_NUMERO];
    }
  }
}

// (165 b) les flocons tenus de part et d'autre, tant que la faim la tient à ta merci (champ 47, son compte au bout) : les tiens au champ 7 ; les
// siens par la même règle (tenue.js), un flocon révélé qui n'est pas vide et TENU_MIN de ses cellules dessus, montrées et qu'un cœur tient
function suivreTenus(vue, s) {
  const V = vue.voies, G = vue.gisements;
  if (V === undefined || V[VO_PAS] <= 0 || V[VO_PRESSION] < V[VO_PAS] || (V[VO_SIEGE] & VO_ASSIEGEE) === 0) return;
  s.tiens = 0; s.siens = 0;
  for (let c = 0; c < GI_LIGNES * GI_LARGEUR; c += GI_LARGEUR) {
    if (G[c + GI_NUMERO] < 0) continue;
    if (tenuDe(G[c + GI_TENU_RAYON]) === 1) s.tiens++;
    else if (G[c + GI_RESTE] > 0 && elleTient(vue, G[c + GI_X], G[c + GI_Y], rayonDe(G[c + GI_TENU_RAYON]))) s.siens++;
  }
}

function elleTient(vue, gx, gy, rayon) {
  const P = vue.proprio, C = vue.cellules, W = vue.W, x1 = Math.min(W - 1, gx + rayon), y1 = Math.min(vue.H - 1, gy + rayon);
  let n = 0;
  for (let y = Math.max(0, gy - rayon); y <= y1; y++) for (let x = Math.max(0, gx - rayon); x <= x1; x++) {
    const i = y * W + x, dx = x - gx, dy = y - gy;
    if (dx * dx + dy * dy <= rayon * rayon && P[i] > JOUEUR && P[i] !== PROPRIO_MUR && C[CE_LARGEUR * i + CE_SAT] !== SAT_LAMBEAU) n++;
  }
  return n >= TENU_MIN;
}
