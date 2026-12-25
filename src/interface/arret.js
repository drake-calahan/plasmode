// PLASMODE v2 — ce qui arrête un Appel (décision 183 du J3, cahier § 0.65) : un bras qui n'avance plus dit pourquoi. Lu dans la seule trame, sans rien demander à
// la logique : les épingles (champ 9) et leur compteur sans progrès (champ 50), les cœurs (champ 11) qui disent quel corps est relié, les plaies (champ 28), et
// à qui est chaque cellule (champ 20). La distance est celle de la règle (les murs se contournent : route.js), qui compte le progrès du bras.
// Une cause à la fois, la première vraie dans l'ordre d'ARRETS : bras coupé, plaie, rivale, mur, usure, sucre. Mesure contre le monde : tools/sondes/arret-183.mjs.
import {
  EP_NUMERO, EP_X, EP_Y, EP_LARGEUR, EP_LIGNES, OR_ORDRE, OR_SANS_PROGRES, OR_LARGEUR, MC_LARGEUR, CI_PREMIERE, CI_LIGNES, SO_LIGNES, TYPES_EPINGLE, VIDE, JOUEUR, PROPRIO_MUR,
} from './lecteur-trame.js';
import { corpsMarque, distancesVers, INATTEIGNABLE } from './route.js';
import { estReste } from './vue-ecran.js';

/** Les six causes, dans l'ordre où l'écran les cherche. */
export const ARRETS = Object.freeze(['coupe', 'plaie', 'rivale', 'mur', 'usure', 'sucre']);
/** Tics : cinq secondes sans progrès avant un mot ; un mot tient un pouls au moins ; une cellule morte au contact compte dix secondes. */
export const ARRET_DEBUT = 50, ARRET_TENUE = 60, ARRET_USURE = 100;
// cinquièmes de cellule : une cellule morte à deux pas de la tête, ou plus près de l'Appel qu'elle, était au bout du bras
const PRES_TETE = 10;
const PRENDRE = 1, EXPLORER = 2, VX = [1, -1, 0, 0, 1, -1, 1, -1], VY = [0, 0, 1, -1, 1, 1, -1, -1];
const rivale = o => o > JOUEUR && o <= SO_LIGNES;

const ligne = () => ({ numero: VIDE, x: -1, y: -1, route: false, dist: null, dit: { numero: VIDE, cause: null, t0: 0, fin: 0, org: 0, reste: false, route: false, neuf: false } });
/**
 * Le suivi d'une partie : `suivre(vue)` à chaque trame, dans l'ordre ; `dits`, ce qui se dit à ce tic (la même liste d'un appel à l'autre), un objet par Appel arrêté : `{ numero, cause, t0 (le tic où ce mot a commencé), fin (celui où la plaie se ferme), org (la rivale en cause, 0 sinon), reste (surtout ses cellules
 * grises, décision 184 c), route, neuf (il commence à ce tic) }`.
 */
export function creerArrets() {
  const L = Array.from({ length: EP_LIGNES }, ligne), dits = [], S = { cause: null, fin: 0, org: 0, reste: false }, voisines = new Int32Array(SO_LIGNES + 1);
  let avant = new Uint8Array(0), mort = new Int32Array(0), tueuse = new Uint8Array(0), grises = new Int8Array(0), dernier = -2;

  // les cellules du joueur mortes à ce tic au contact d'une rivale : quand, contre qui, et combien de cellules grises de plus que de vives autour d'elles
  function relever(vue) {
    const { N, W, proprio: P, tic } = vue, suite = avant.length === N && tic > dernier;
    if (!suite) { avant = new Uint8Array(N); mort = new Int32Array(N).fill(-ARRET_USURE); tueuse = new Uint8Array(N); grises = new Int8Array(N); }
    else for (let i = 0; i < N; i++) {
      if (avant[i] !== JOUEUR || P[i] === JOUEUR) continue;
      let org = 0, n = 0;
      for (let v = 0; v < 8; v++) { const j = i + VY[v] * W + VX[v]; if (!rivale(avant[j])) continue; org = avant[j]; if (P[j] === org) n += estReste(vue, j) ? 1 : -1; }
      if (org !== 0) { mort[i] = tic; tueuse[i] = org; grises[i] = n; }
    }
    avant.set(P); dernier = tic;
  }
  // le tic où se ferme la dernière plaie qui couvre (x, y) ; 0 sans plaie
  function plaie(vue, x, y) {
    const T = vue.mercisCicatrices;
    let fin = 0;
    for (let r = 0; r < CI_LIGNES; r++) {
      const b = (CI_PREMIERE + r) * MC_LARGEUR, dx = x - T[b], dy = y - T[b + 1];
      if (T[b] !== VIDE && T[b + 3] > vue.tic && T[b + 3] > fin && dx * dx + dy * dy <= T[b + 2] * T[b + 2]) fin = T[b + 3];
    }
    return fin;
  }
  // dans S : ce qui arrête à cet instant le bras de la ligne l ; null s'il est arrivé, ou sans corps relié
  function juger(vue, l, relie) {
    const { N, W, proprio: P, tic } = vue, D = l.dist;
    S.cause = null; S.fin = 0; S.org = 0; S.reste = false;
    let tete = Infinity, detache = Infinity;
    for (let i = 0; i < N; i++) if (P[i] === JOUEUR) { if (relie[i] === 0) { if (D[i] < detache) detache = D[i]; } else if (D[i] < tete) tete = D[i]; }
    if (tete === 0 || tete === Infinity) return;
    if (detache < tete) { S.cause = 'coupe'; return; }
    if (tete >= INATTEIGNABLE) { S.cause = 'mur'; return; }
    // les cellules plus proches de l'Appel que sa tête : à une rivale, dans une plaie, ou libres. En diagonale, un coin tenu ferme le pas (croissance.js, demander)
    let libres = 0, plaies = 0, barrees = 0;
    voisines.fill(0);
    for (let i = 0; i < N; i++) {
      if (P[i] !== JOUEUR || D[i] !== tete || relie[i] === 0) continue;
      const x = i % W, y = (i - x) / W;
      for (let v = 0; v < 8; v++) {
        const j = i + VY[v] * W + VX[v];
        if (!(D[j] < tete)) continue;
        const a = P[y * W + x + VX[v]], b = P[(y + VY[v]) * W + x], coin = v < 4 ? 0 : rivale(a) ? a : rivale(b) ? b : 0;
        if (rivale(P[j]) || coin !== 0) { barrees++; voisines[rivale(P[j]) ? P[j] : coin]++; } else if (P[j] !== 0 || (v >= 4 && (a === PROPRIO_MUR || b === PROPRIO_MUR))) continue;
        else { const f = plaie(vue, x + VX[v], y + VY[v]); if (f > 0) { plaies++; if (f > S.fin) S.fin = f; } else libres++; }
      }
    }
    if (libres === 0 && plaies > 0) { S.cause = 'plaie'; return; }
    if (libres === 0 && barrees > 0) { S.cause = 'rivale'; for (let o = 1; o < voisines.length; o++) if (voisines[o] > voisines[S.org]) S.org = o; return; }
    let n = 0;
    for (let i = 0; i < N; i++) if (tic - mort[i] < ARRET_USURE && D[i] <= tete + PRES_TETE) { n += grises[i]; S.org = tueuse[i]; }
    S.cause = S.org !== 0 ? 'usure' : 'sucre'; S.reste = n > 0;
  }
  // ce qui se dit de la ligne l : la cause d'à présent, sauf qu'un mot tient un pouls, et qu'une plaie qui se ferme avant n'en commence pas un
  function dire(l, tic) {
    const d = l.dit; d.neuf = false;
    if (d.cause !== null && tic - d.t0 < ARRET_TENUE) return;
    const cause = S.cause === 'plaie' && S.fin - tic < ARRET_TENUE && d.cause !== 'plaie' ? null : S.cause;
    if (cause === 'plaie') d.fin = S.fin;
    if (cause === d.cause && S.org === d.org && S.reste === d.reste) return;
    d.cause = cause; d.org = S.org; d.reste = S.reste; d.t0 = tic; d.neuf = cause !== null;
  }

  function suivre(vue) {
    if (vue.tic === dernier && avant.length === vue.N) return;
    relever(vue);
    const E = vue.epingles, O = vue.ordres;
    let relie = null;
    dits.length = 0;
    for (const l of L) { let vit = false; for (let r = 0; r < EP_LIGNES && !vit; r++) vit = E[r * EP_LARGEUR + EP_NUMERO] === l.numero; if (!vit) { l.numero = VIDE; l.dit.cause = null; } }
    for (let r = 0; O !== undefined && r < EP_LIGNES; r++) {
      const e = r * EP_LARGEUR, b = r * OR_LARGEUR, numero = E[e + EP_NUMERO], o = O[b + OR_ORDRE], x = E[e + EP_X], y = E[e + EP_Y];
      if (numero === VIDE || (o !== PRENDRE && o !== EXPLORER && o !== TYPES_EPINGLE.route)) continue;
      const l = L.find(q => q.numero === numero) ?? L.find(q => q.numero === VIDE);
      if (l.numero !== numero || l.x !== x || l.y !== y || l.dist.length !== vue.N) {   // un Appel neuf, ou le jalon suivant d'une Route
        l.numero = numero; l.x = x; l.y = y; l.dit.cause = null; l.dit.numero = numero; l.dit.route = o === TYPES_EPINGLE.route;
        if (l.dist === null || l.dist.length !== vue.N) l.dist = new Int32Array(vue.N);
        distancesVers(vue, y * vue.W + x, l.dist);
      }
      if (O[b + OR_SANS_PROGRES] >= ARRET_DEBUT) juger(vue, l, relie ??= corpsMarque(vue)); else { S.cause = null; S.org = 0; S.reste = false; }
      dire(l, vue.tic);
      if (l.dit.cause !== null) dits.push(l.dit);
    }
  }
  return { suivre, dits };
}
