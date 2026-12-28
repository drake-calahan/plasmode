// PLASMODE v2 — le nom d'une structure (« Avancée », « Tronc ») parmi les signes de la carte (décision 228 c du cahier du J3, § 0.110 ; lot T2b-4). Il se posait sur le contact, sur un signe
// ou sur un mot ; il passe maintenant après tous : il ne couvre ni un contact, ni un cœur, ni la croix d'un bras coupé, ni un mot, ni un signe, et sans place il n'est pas dessiné. Azur en vue à
// moins de six cases de lui, ou de ce qu'il nomme, il se tait. hud.js essaie ses places et demande ici si l'une vaut ; signes.js, ses signes posés, ôte celui qu'un signe neuf couvrirait.
import { versEcranDans } from './camera.js';
import { estReste } from './vue-ecran.js';
import { JOUEUR, SO_LIGNES, CO_X, CO_Y, CO_LARGEUR, CO_LIGNES } from './lecteur-trame.js';

/** Azur en vue à moins de tant de cases d'un nom : il se tait. */
export const PRES_AZUR = 6;
/** La demi-largeur de la croix d'un bras coupé, son bord sombre compris, et celle d'un cœur, en px à l'échelle 1. */
export const DEMI_CROIX = 10;
const DEMI_COEUR = 9;
// (204-1) trois textes sur la carte, noms compris (signes.js, TEXTES_MAX)
const TEXTES = 3;

/** `lire(vue, camera, etat, etiquettes)` : une image, sans rien allouer. `etat` : ce que les signes savent (`scene`, `marques`, `contacts`, `mots` : ceux de l'autre toile, `textes` : combien elles en portent, `e`). `libre(b, x, y)` : la boîte `b` (coin haut gauche, px) du nom d'une structure dont la pointe est à la cellule (x, y) y vaut-elle, `poses` autres noms déjà écrits ? */
export function creerNoms() {
  const p = { x: 0.5, y: 0.5 }, noms = { lire, libre, oter }; let vue = null, camera = null, etat = null, mots = null, c = 1;
  function lire(v, cam, tout, etiquettes) { vue = v; camera = cam; etat = tout; mots = etiquettes; c = cam.echelle; return noms; }
  const touche = (b, x, y, l, h) => x + l / 2 > b.x && x - l / 2 < b.x + b.l && y + h / 2 > b.y && y - h / 2 < b.y + b.h;
  // elle est là : une cellule vivante d'une rivale, que tu vois, à moins de six cases de la boîte ou de la pointe
  function azurLa(b, x, y) {
    const { W, H, proprio: P, revele: R } = vue; versEcranDans(camera, 0, 0, p, 0.5); const g = (b.x - p.x) / c, t = (b.y - p.y) / c, d = g + b.l / c, f = t + b.h / c, r = PRES_AZUR;
    for (let j = Math.max(0, Math.floor(Math.min(t, y) - r - 1)); j <= Math.min(H - 1, Math.max(f, y) + r + 1); j++) for (let i = Math.max(0, Math.floor(Math.min(g, x) - r - 1)); i <= Math.min(W - 1, Math.max(d, x) + r + 1); i++) {
      const k = j * W + i, o = P[k]; if (o <= JOUEUR || o > SO_LIGNES || R[k] !== 1) continue; const u = i + 0.5, w = j + 0.5;
      if (((u - x - 0.5) ** 2 + (w - y - 0.5) ** 2 < r * r || Math.max(0, g - u, u - d) ** 2 + Math.max(0, t - w, w - f) ** 2 < r * r) && !estReste(vue, k)) return true;
    }
    return false;
  }
  // (T2b-13) `poses` : les noms de la même image comptent aussi ; forme d'avant : chacun se comptait seul, et deux noms sur deux comptes faisaient quatre textes
  function libre(b, x, y, poses = 0) {
    if (etat.textes + poses >= TEXTES || azurLa(b, x, y)) return false; const { scene: s, marques, contacts: T, e } = etat, C = vue.coeurs;
    for (let k = 0; k < T.n; k++) { const i = T.t[k], u = i % vue.W; versEcranDans(camera, 2 * u + 1, 2 * ((i - u) / vue.W) + 1, p, 0.5); if (touche(b, p.x, p.y, c, c)) return false; }
    for (let r = 0; r < CO_LIGNES; r++) { const q = r * CO_LARGEUR; if (C[q + CO_X] < 0) continue; versEcranDans(camera, 2 * C[q + CO_X] + 1, 2 * C[q + CO_Y] + 1, p, 0.5); if (touche(b, p.x, p.y, 2 * DEMI_COEUR * e, 2 * DEMI_COEUR * e)) return false; }
    if (s !== null) {
      for (let k = 0; k < s.coeurs.length; k++) { const q = s.coeurs[k]; if (touche(b, q.x, q.y, 2 * q.r, 2 * q.r)) return false; }
      if (s.azur && touche(b, s.azur.x, s.azur.y, 2 * s.azur.r, 2 * s.azur.r)) return false;
      const L = s.ressenti ? s.ressenti.traits : null; for (let k = 0; L !== null && k < L.length; k++) if (L[k].coupe && touche(b, L[k].xc, L[k].yc, 2 * DEMI_CROIX * e, 2 * DEMI_CROIX * e)) return false;
      const X = s.ressenti ? s.ressenti.croix : null; for (let k = 0; X !== null && k < X.length; k++) if (touche(b, X[k].x, X[k].y, 2 * DEMI_CROIX * e, 2 * DEMI_CROIX * e)) return false;   // (237 b) celle d'une rupture aussi
    }
    for (let k = 0; mots !== null && k < mots.length; k++) if (touche(b, mots[k].x, mots[k].y, mots[k].l, mots[k].h)) return false;
    const M = etat.mots; for (let k = 0; M !== null && k < M.length; k++) if (touche(b, M[k].x, M[k].y, M[k].l, M[k].h)) return false;
    // les signes, là où ils sont à l'image, ou à celle d'avant : la caméra a pu bouger, ils suivent ce qu'ils nomment
    for (let k = 0; k < marques.length; k++) { const o = marques[k]; if (o.cle < 0 || !o.montree) continue; versEcranDans(camera, 2 * o.wx + 1, 2 * o.wy + 1, p, 0.5); if (touche(b, p.x + o.dx, p.y - o.oy + o.dy, o.l, o.h)) return false; }
    return true;
  }
  /** Les signes de l'image posés : ôte de `L` (modeleHud, m.emergences) les noms que l'un d'eux couvre ; rend combien. */
  function oter(L) {
    if (vue === null || L === undefined || L === null) return 0; let n = 0;
    for (let k = 0; k < L.length; k++) { const q = L[k]; if (q.cx === undefined || libre(q.boite, q.cx, q.cy, n)) L[n++] = q; }
    const ote = L.length - n; L.length = n; return ote;
  }
  return noms;
}
