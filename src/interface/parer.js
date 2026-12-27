// PLASMODE v2 — parer une coupe annoncée (décision 215 d du cahier du J3, § 0.97, lot T2b-9). La trame montre l'annonce sur la cellule de la rivale qui la porte et le dit par une cible
// négative (champ 24) : tranchée, la coupe tombe (rivales/rivale.js, suivreAnnonces). Ici, le trait de Lame que donne un toucher sur les ciseaux, et ce qui l'empêche. Le contrôle le joue, la
// feuille et la ligne du bas en lisent le refus : une seule fonction le décide. Des lectures de la trame seule.
import { JOUEUR, PL_BOUT, PL_TRAIT, IA_ORG, IA_GENRE, IA_X, IA_Y, IA_CIBLE, IA_T_EFFET, IA_LARGEUR, IA_LIGNES, GENRES_INTENTION, JE_LIBRES } from './lecteur-trame.js';
import { segmentCoupe } from './offre.js';
import { coeurAzur } from './vue-ecran.js';

/** Le rayon de la Lame (parametres.js, rayonCoupe), et jusqu'où l'on cherche ton corps autour de la cellule à trancher. */
const RAYON = 1.5, AUTOUR = 8;
/** De combien le trait dépasse la cellule visée quand il part de ton corps. */
const AU_DELA = 2;
/** Les inclinaisons essayées, en seizièmes de tour, de la plus droite en travers de son bras à la plus couchée. */
const INCLINAISONS = Object.freeze([0, 1, -1, 2, -2, 3, -3, 4]);

/** La coupe annoncée contre toi qui se tranche : { org, x, y, tEffet }, ou null. */
export function coupeAnnoncee(vue) {
  const T = vue.intentionsAutres;
  if (T !== undefined) for (let b = 0; b < IA_LIGNES * IA_LARGEUR; b += IA_LARGEUR) if (seTranche(T[b + IA_GENRE], T[b + IA_CIBLE]) && T[b + IA_T_EFFET] >= vue.tic) return { org: T[b + IA_ORG], x: T[b + IA_X], y: T[b + IA_Y], tEffet: T[b + IA_T_EFFET] };
  return null;
}
/** Une annonce de ce `genre` et de cette `cible` (champ 24) est-elle une coupe contre toi, portée par la cellule où elle se montre ? */
export const seTranche = (genre, cible) => genre === GENRES_INTENTION.coupeEtrangere && cible === -JOUEUR;

// le trait est-il accepté (champ 53, comme offre.js, refusCoupe) ?
function accepte(vue, c) {
  const n = 2 * Math.max(1, Math.abs(c.x1 - c.x0), Math.abs(c.y1 - c.y0));
  for (let s = 0; s <= n; s++) {
    const x = Math.round(c.x0 + (c.x1 - c.x0) * s / n), y = Math.round(c.y0 + (c.y1 - c.y0) * s / n);
    if (x >= 0 && y >= 0 && x < vue.W && y < vue.H && (vue.porteeLame[y * vue.W + x] & (s === 0 || s === n ? PL_BOUT : PL_TRAIT)) !== 0) return true;
  }
  return false;
}
const dedans = (vue, x, y) => x >= 1 && y >= 1 && x < vue.W - 1 && y < vue.H - 1;
const projection = (c, x, y) => { const u = c.x1 - c.x0, w = c.y1 - c.y0, t = Math.max(0, Math.min(1, ((x - c.x0) * u + (y - c.y0) * w) / (u * u + w * w || 1))); return { t, d: Math.hypot(x - c.x0 - t * u, y - c.y0 - t * w) }; };
// son cœur arrête la Lame avant la cellule visée ; un trait lu dans l'autre sens peut la prendre
function arretee(vue, c, org, x, y) {
  const h = coeurAzur(vue); if (h < 0 || vue.proprio[h] !== org) return false;
  const p = projection(c, h % vue.W, Math.floor(h / vue.W)); return p.d <= RAYON && p.t <= projection(c, x, y).t;
}
const retourne = c => ({ ...c, x0: c.x1, y0: c.y1, x1: c.x0, y1: c.y0 });
/** Ta cellule la plus proche de (x, y), à AUTOUR cellules au plus ; null sans aucune. */
function mienne(vue, x, y) {
  let r = null, d = AUTOUR * AUTOUR + 1;
  for (let v = Math.max(0, y - AUTOUR); v <= Math.min(vue.H - 1, y + AUTOUR); v++) for (let u = Math.max(0, x - AUTOUR); u <= Math.min(vue.W - 1, x + AUTOUR); u++) {
    const e = (u - x) * (u - x) + (v - y) * (v - y); if (e < d && vue.proprio[v * vue.W + u] === JOUEUR) { d = e; r = { x: u, y: v }; }
  }
  return r;
}
/**
 * Le trait de Lame qui tranche la cellule (x, y) de `org` : quatre cellules de long, en travers de la ligne qui va d'elle à ton corps, ou l'inclinaison la plus proche que la portée accepte ;
 * sinon un trait qui part de ton corps, à travers elle. La commande `couper`, ou null : hors de portée, ou son cœur l'arrête.
 */
export function lameSur(vue, org, x, y) {
  const m = mienne(vue, x, y), a = m === null ? 0 : Math.atan2(y - m.y, x - m.x);
  for (const k of INCLINAISONS) {
    const t = a + Math.PI / 2 + k * Math.PI / 8, c = segmentCoupe(x, y, Math.cos(t), Math.sin(t), org);
    if (!dedans(vue, c.x0, c.y0) || !dedans(vue, c.x1, c.y1) || !accepte(vue, c)) continue;
    for (const q of [c, retourne(c)]) if (!arretee(vue, q, org, x, y)) return q;
  }
  if (m === null) return null;
  const c = { type: 'couper', x0: m.x, y0: m.y, x1: Math.round(x + AU_DELA * Math.cos(a)), y1: Math.round(y + AU_DELA * Math.sin(a)), cible: org };
  if (!dedans(vue, c.x1, c.y1)) { c.x1 = x; c.y1 = y; }
  return accepte(vue, c) && !arretee(vue, c, org, x, y) ? c : null;
}
/** Un Appel est-il libre pour la Lame ? */
export const lamePrete = vue => vue.jetons[JE_LIBRES] > 0;
