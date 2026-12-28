// PLASMODE v2 — ce qui s'écarte du cœur d'Azur (décision 260 a, 4 du cahier du J3). « Le losange se promène à 60 pixels et les deux joueurs l'ont visé ; a a coupé neuf fois du mauvais côté. »
// Son losange reste sur sa cellule (signes.js) ; chaque goutte à toi (une épingle, un ordre qui part, un jalon) qui le couvrirait se dessine à la place la plus proche où elle n'est ni sur lui, ni sur
// une autre. Posée sur son cœur même, elle se tient debout sur le haut du losange. Fonctions pures, sans navigateur ; un redessin n'alloue rien.
import { EP_LIGNES, EP_LARGEUR, EP_NUMERO, VIDE } from './lecteur-trame.js';
import { jetonsVus } from './vue-ecran.js';
import { Ecarts } from './ecarts.js';
import { TETE_EPINGLE, RAYON_TETE, TETE_JALON, RAYON_JALON, tetesDe, tetesNeuves } from './selection.js';

/** Ce qu'une goutte laisse entre elle et le losange, en px, et entre elle et une autre goutte : la peau, qui ondule, les rapproche d'un rien. */
const JEU = 3, ENTRE = 1;
// les places essayées autour de la sienne, de la plus proche à la plus loin : une grille au pas de 3 px, 72 px à la ronde
const PAS = 3, RAYON = 24, GRILLE = (() => { const l = []; for (let j = -RAYON; j <= RAYON; j++) for (let i = -RAYON; i <= RAYON; i++) if (i * i + j * j <= RAYON * RAYON) l.push([PAS * i, PAS * j]); l.sort((a, b) => a[0] ** 2 + a[1] ** 2 - b[0] ** 2 - b[1] ** 2 || a[1] - b[1] || Math.abs(a[0]) - Math.abs(b[0]) || b[0] - a[0]); return Float64Array.from(l.flat()); })();
/**
 * Une goutte, sa pointe à (dx, dy) px du milieu du losange, `tete` et `rayon` les siens, est-elle hors de lui (`demi`, de son milieu à une de ses pointes) ? Sa pointe et sa tête sont du même côté d'un de
 * ses quatre bords, ou d'une ligne droite qui passe par une de ses pointes.
 */
export function horsDuLosange(dx, dy, demi, tete, rayon) {
  const u = Math.abs(dx); return u - dy >= demi || u >= demi + rayon || dy - tete - rayon >= demi || u + dy - tete - Math.SQRT2 * rayon >= demi;
}
const TETES = tetesNeuves(), JETONS = { libres: 0, pris: 0, verrouilles: 0, prochainLibre: -1, attentes: [] };
// les gouttes de cette image : leur cellule, si c'est un jalon, et où elle est, du milieu du losange, en px
const PLACES = 64, gx = new Int32Array(PLACES), gy = new Int32Array(PLACES), jalon = new Uint8Array(PLACES), px = new Float64Array(PLACES), py = new Float64Array(PLACES), tete = new Float64Array(PLACES), rayon = new Float64Array(PLACES); let n = 0;
function goutte(x, y, route) { for (let k = 0; k < n; k++) if (gx[k] === x && gy[k] === y) { if (route) jalon[k] = 1; return; } if (n < PLACES) { gx[n] = x; gy[n] = y; jalon[n] = route ? 1 : 0; n++; } }
// la goutte `k`, sa pointe en (x, y), en couvre-t-elle une autre ? Celles qui viennent après elle et qui s'écarteront aussi ne comptent pas : ce sont elles qui l'éviteront
function surUneAutre(k, x, y, R) {
  for (let j = 0; j < n; j++) if (j !== k && (j < k || horsDuLosange(px[j], py[j], R, tete[j], rayon[j])) && Math.abs(x - px[j]) < rayon[k] + rayon[j] + ENTRE && y > py[j] - tete[j] - rayon[j] - ENTRE && y - tete[k] - rayon[k] - ENTRE < py[j]) return true;
  return false;
}
/**
 * Pose sur `camera` les écarts de cette image. `coeur` : la cellule du losange, − 1 sans lui ; `demi` : du milieu à une de ses pointes, en px, avec les parts de la pression (signes.js, demiDuCoeur) ; `etat` : celui du
 * contrôle, pour les ordres qui partent ; `e` : l'échelle de l'écran, celle des jalons. Comptés sans l'onde de la peau, ils ne changent qu'avec l'échelle et les cellules : rien ne tremble.
 */
export function ecarterGouttes(camera, vue, etat, coeur, demi, e) {
  const E = camera.ecarts ??= new Ecarts(), c = camera.echelle; E.n = 0; E.demi = coeur >= 0 ? demi : 0; if (coeur < 0) { E.cx = E.cy = -1; return E; }
  const cx = coeur % vue.W, cy = (coeur - cx) / vue.W, R = demi + JEU; E.cx = cx; E.cy = cy; n = 0;
  for (let r = 0; r < EP_LIGNES; r++) if (vue.epingles[r * EP_LARGEUR + EP_NUMERO] !== VIDE) { const T = tetesDe(vue, r, TETES); for (let k = 0; k < T.n; k++) goutte(T.xy[2 * k], T.xy[2 * k + 1], T.route); }
  const A = jetonsVus(vue, JETONS).attentes; for (let k = 0; k < A.length; k++) goutte(A[k].x, A[k].y, false);
  const P = etat.attendus; if (P !== undefined && P !== null) for (let k = 0; k < P.length; k++) { const J = P[k].jalons; if (J === undefined) goutte(P[k].x, P[k].y, false); else for (let j = 0; j < J.length; j++) goutte(J[j][0], J[j][1], true); }
  const g = e > 1 ? e : 1; for (let k = 0; k < n; k++) { px[k] = (gx[k] - cx) * c; py[k] = (gy[k] - cy) * c; tete[k] = jalon[k] === 1 ? TETE_JALON * g : TETE_EPINGLE; rayon[k] = jalon[k] === 1 ? RAYON_JALON * g : RAYON_TETE; }
  for (let k = 0; k < n; k++) {
    if (horsDuLosange(px[k], py[k], R, tete[k], rayon[k])) continue;
    const x0 = px[k], y0 = x0 === 0 && py[k] === 0 ? -R : py[k];
    for (let q = 0; q < GRILLE.length; q += 2) {
      const x = x0 + GRILLE[q], y = y0 + GRILLE[q + 1]; if (!horsDuLosange(x, y, R, tete[k], rayon[k]) || surUneAutre(k, x, y, R)) continue;
      if (E.n < E.x.length) { E.x[E.n] = gx[k]; E.y[E.n] = gy[k]; E.dx[E.n] = x - px[k]; E.dy[E.n] = y - py[k]; E.n++; } px[k] = x; py[k] = y; break;
    }
  }
  return E;
}
