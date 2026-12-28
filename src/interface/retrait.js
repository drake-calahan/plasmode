// PLASMODE v2 — ce qu'un bras qui se rétracte coûte et change (lot T2b-20, point 3 ; décisions 254 b 3 et 257 b du cahier du J3) : le bras sous la cellule touchée, ce qu'il nourrit, l'Appel qui le
// renverrait, et de quel côté de ton cœur il est. Lu dans la trame ; la branche vient de branche.js, qui refait la règle (src/logique/branche.js). Des fonctions pures de la vue, sans geste ni dessin.
import { AA_CODE, AA_X, COMMANDES, CO_LARGEUR, CO_LIGNES, CO_X, CO_Y, EP_LARGEUR, EP_LIGNES, EP_NUMERO, EP_X, EP_Y, GI_LARGEUR, GI_RESTE, JOUEUR, OR_LARGEUR, OR_ORDRE, OR_X1, PL_RENDUE, TYPES_EPINGLE, VIDE } from './lecteur-trame.js';
import { BRANCHE_MIN, brancheMorte, brancheVive, pasDuCoeur, RAYON_COEUR } from './branche.js';
import { gisementDe } from './vue-ecran.js';
import { cheminRelier } from './relier.js';
import { distancesVers, INATTEIGNABLE } from './route.js';
import { teteAppel } from './passage-appel.js';

let dist = null, dedans = null;
const tampons = N => { if (dist === null || dist.length !== N) { dist = new Int32Array(N); dedans = new Uint8Array(N); } };

// les Appels que servent les cellules marquées dans `dedans` : { rang, numero }, dans l'ordre des lignes ; `pas` : pasDuCoeur. La cellule qui sert une épingle : le bout du bras qui y va (199 b), sinon la
// cellule reliée la plus proche d'elle en chemin ; d'un Relier, celles de son passage et de ses deux bouts
const TETE = { x: 0, y: 0 };
function appelsServis(vue, pas) {
  const { W, N, proprio, epingles, ordres } = vue, l = [];
  const pres = c => { let m = -1, dm = INATTEIGNABLE; distancesVers(vue, c, dist); for (let i = 0; i < N; i++) if (proprio[i] === JOUEUR && pas[i] >= 0 && dist[i] < dm) { dm = dist[i]; m = i; } return m >= 0 && dedans[m] === 1; };
  for (let r = 0; r < EP_LIGNES; r++) {
    const b = r * EP_LARGEUR, o = r * OR_LARGEUR; if (epingles[b + EP_NUMERO] === VIDE) continue;
    const relier = ordres !== undefined && ordres[o + OR_ORDRE] === TYPES_EPINGLE.relier, i = teteAppel(vue, r, TETE) ? TETE.y * W + TETE.x : -1;
    if ((i >= 0 && pas[i] >= 0 ? dedans[i] === 1 : pres(epingles[b + EP_Y] * W + epingles[b + EP_X])) || (relier && (pres(ordres[o + OR_X1 + 3] * W + ordres[o + OR_X1 + 2]) || cheminRelier(vue, r).some(j => dedans[j] === 1)))) l.push({ rang: r + 1, numero: epingles[b + EP_NUMERO] });
  }
  return l;
}
/**
 * De quel côté de ton cœur sont les `n` cellules marquées dans `dedans` : 'tout' (il ne resterait pas un bras au-delà de lui), 'droite', 'gauche', 'haut', 'bas', 'deux' (de part et d'autre) ; '' sans cœur à toi.
 * Le côté est celui de leur milieu, vu de ton cœur le plus proche de lui.
 */
function cote(vue, n, pas) {
  const { W, N, proprio, coeurs } = vue; let mx = 0, my = 0, reste = 0, h = -1, dm = Infinity;
  for (let i = 0; i < N; i++) if (dedans[i] === 1) { mx += i % W; my += Math.floor(i / W); } else if (proprio[i] === JOUEUR && pas[i] > RAYON_COEUR) reste++;
  mx /= n; my /= n;
  for (let r = 0; r < CO_LIGNES; r++) { const b = r * CO_LARGEUR, x = coeurs[b + CO_X], y = coeurs[b + CO_Y]; if (x < 0 || proprio[y * W + x] !== JOUEUR) continue; const d = Math.hypot(x - mx, y - my); if (d < dm) { dm = d; h = b; } }
  if (h < 0) return '';
  if (reste < BRANCHE_MIN) return 'tout';
  const hx = coeurs[h + CO_X], hy = coeurs[h + CO_Y], dx = mx - hx, dy = my - hy; let loin = 0;
  for (let i = 0; i < N; i++) if (dedans[i] === 1) loin += Math.hypot(i % W - hx, Math.floor(i / W) - hy);
  if (Math.hypot(dx, dy) < 0.5 * loin / n) return 'deux';
  return Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? 'droite' : 'gauche') : dy > 0 ? 'bas' : 'haut';
}
function marquer(cellules) { dedans.fill(0); for (const i of cellules) dedans[i] = 1; }

/**
 * Le bras de ton corps sous la cellule (x, y), et ce que sa feuille en dit : `{ n, vif, refus, mange, appels, tout }`. `n` : les cellules que [Rétracter] y prend ; `vif` faux : il ne mène à rien, et part jusqu'à sa
 * fourche ; `refus` : null, ou pourquoi il ne se rétracte pas (brancheVive ; 'deja' : il le fait) ; `mange` : il porte un flocon où il reste à manger ; `appels` : ceux qu'il sert ; `tout` : il ne resterait que ton cœur.
 */
export function lireBras(vue, x, y) {
  const mort = brancheMorte(vue, x, y), vif = mort === null ? brancheVive(vue, x, y) : null, cellules = mort ?? vif.cellules, P = vue.porteeLame, r = { n: 0, vif: mort === null, refus: vif === null ? null : vif.refus, mange: false, appels: [], tout: false };
  if (cellules === null) return r;
  if (P !== undefined && cellules.every(i => (P[i] & PL_RENDUE) !== 0)) { r.refus = 'deja'; return r; }
  r.n = cellules.length; if (mort !== null) return r;
  tampons(vue.N); marquer(cellules); const pas = pasDuCoeur(vue).slice();
  r.mange = cellules.some(i => { const g = gisementDe(vue, i); return g >= 0 && vue.gisements[g * GI_LARGEUR + GI_RESTE] > 0; }); r.tout = cote(vue, r.n, pas) === 'tout'; r.appels = appelsServis(vue, pas);
  return r;
}

const RIEN = Object.freeze({ cote: '', appels: Object.freeze([]) }), LUS = new WeakMap();
/**
 * Ce que l'aperçu de la commande `c` (`rendre`) dit de plus que ses nombres : `{ cote, appels }` ; `cote` : celui de ton cœur où partent les cellules (voir plus haut) ; `appels` : ceux que ce bras sert, qui le
 * renverraient. Les cellules sont celles que l'aperçu montre (bit 1 du champ 22). Relu quand la trame, la commande ou le compte changent.
 */
export function lireRetrait(vue, c) {
  if (c === null || c.type !== 'rendre' || vue.coeurs === undefined || vue.apercuActe === undefined || vue.apercuActe[AA_CODE] !== COMMANDES.rendre || !(vue.apercuActe[AA_X] > 0)) return RIEN;
  const l = LUS.get(vue), n = vue.apercuActe[AA_X]; if (l !== undefined && l.c === c && l.tic === vue.tic && l.n === n) return l.r;
  const F = vue.fantome, cellules = []; for (let i = 0; i < vue.N; i++) if ((F[i] & 2) !== 0) cellules.push(i);
  let r = RIEN; if (cellules.length > 0) { tampons(vue.N); marquer(cellules); const pas = pasDuCoeur(vue).slice(); r = { cote: cote(vue, cellules.length, pas), appels: appelsServis(vue, pas) }; }
  LUS.set(vue, { c, tic: vue.tic, n, r }); return r;
}
