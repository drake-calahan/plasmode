// PLASMODE v2 — les repères de la carte (décision 230 e, lot T3-1). Au dédale, on ne trouvait pas son cœur : une pastille de 3 px, un mot posé dessus ; ni la sortie : un panneau
// la couvrait. Ton premier cœur porte son signe sur lui, celui de la case [Cœur], tracé après tout mot. La sortie d'un lieu qui en a une (lieuEcran.sortie : le dernier cercle)
// porte une flèche et son nom, à sa brèche ; hors de la vue, ou sous un panneau, ils se posent au plus près et la montrent encore. Le compte des pas qui restent est celui de la
// règle (objectifs-acte2.js, longueurSortie) : à pied, entre les murs. Rien n'est alloué par image ; le parcours se refait quand ton cœur change de cellule.
import {
  CO_X, CO_Y, CO_LARGEUR, CO_LIGNES, CO_REPU, REPU_PROVISOIRE, PROPRIO_MUR, EP_LIGNES, EP_LARGEUR, EP_NUMERO, EP_X, EP_Y, VIDE, TJ_ETAT, TJ_X, TJ_Y, TJ_PAS, TJ_AU_DELA, TJ_PREMIER, TJ_LARGEUR, TJ_CHEMIN, TJ_APERCU,
  PAS_X, PAS_Y, PAS_PAR_ENTIER,
} from './lecteur-trame.js';
import { creerAllure } from './allure.js';
import { bornerTrajets } from './vue-ecran.js';
import { COULEURS_SIGNES as C, tracerPastille, tracerFleche, demiPastille } from './dessins-signes.js';
import { SORTIE } from './textes/acte2.js';
import { insecable } from './textes/typographie.js';
import { versEcranDans } from './camera.js';
import { placerGoutte } from './ecarts.js';

/** Le rayon du signe de ton cœur, à l'échelle 1 (px) : celui des pastilles de tes bras. */
const RAYON = 8.5;
/** Du centre du signe de ton cœur à son bord (px) : ce qui s'en approche s'arrête là (signes.js). */
export const demiCoeur = e => demiPastille(RAYON * e, false, -1, e);
const LONG = 34, MOT = 15, LARGE = 50, HAUT = 58, ECART = 6, PAS = 6, MARGE = 4, PRES_BRECHE = 90, BORD_BRECHE = 8;   // la flèche, son nom, leur boîte ; de la brèche à la boîte ; d'une place à la suivante ; au bord de l'écran ; (T2b-20) contre une tête, ce qu'elle glisse le long du mur au plus ; l'ouverture que la bulle laisse voir
const REMONTE = 2, DE_PLUS = 180, JEU = 4, PRES = 6;   // la brèche : les cellules de dehors à JEU pas de plus que la première ; elle ne bouge pas tant qu'il en reste une à PRES cellules

/**
 * La sortie du disque `zone` ({ cx, cy, rayon }) : `lire(vue)` rend `{ pas, plus, x, y, ux, uy, allure, leve, garde, va, cx, cy, rayon }`, les pas de ton premier cœur à la première cellule de dehors (0 : il y est ; − 1 : aucun chemin, ou
 * aucun cœur), la brèche (x, y, en cellules) et la direction de dehors, ou null tant qu'aucune n'est connue ; `allure`, `leve`, `garde` et `va` : allure.js ; `cx`, `cy`, `rayon` : `zone`, où la flèche ne se pose pas (placerSortie) ; `tenu` : ton corps tient déjà tout le chemin de ton cœur jusqu'à elle. Les murs seuls ferment, coins compris.
 * (Décision 242 a 4) Un seul compte : envoyé, les pas du chemin qu'il suit (champ 60), et tout compte de ce chemin s'arrête là (bornerTrajets) ; sa cible dedans, de là au plus court ; sans ordre, à pied au
 * plus court. Son chemin se refait quand ton corps change : un pas ou deux de plus ne se disent pas (REMONTE). (Décision 254 c, 5) Tout autre compte qui remonte dit de combien, `plus`, pendant trois pouls (DE_PLUS). Forme d'avant : au plus court, ordre ou pas ; un joueur neuf lisait 140 pour 152 à marcher.
 */
export function creerSortie(zone) {
  const o = { pas: -1, plus: 0, x: -1, y: -1, ux: 1, uy: 0, allure: 0, leve: false, garde: 0, va: 0, tenu: false, cx: zone.cx, cy: zone.cy, rayon: zone.rayon }, allure = creerAllure(), r2 = zone.rayon * zone.rayon, dehors = (x, y) => (x - zone.cx) ** 2 + (y - zone.cy) ** 2 > r2;
  let dist = new Int32Array(0), file = new Int32Array(0), de = -1, W = 0, court = -1, cible = -1, reste = -1, bout = -1, dit = -1, vers = -1, lu = -1, monte = 0, bas = 0;
  function parcourir(vue, c) {
    const N = vue.N, H = vue.H, mur = vue.proprio; W = vue.W;
    if (dist.length !== N) { dist = new Int32Array(N); file = new Int32Array(N); }
    dist.fill(-1); let a = 0, b = 0, premier = -1, n = 0, sx = 0, sy = 0, tient = false; dist[c] = 0; file[b++] = c;
    if (dehors(c % W, (c - c % W) / W)) { o.pas = 0; return; }
    while (a < b) {
      const i = file[a++], d = dist[i] + 1, ix = i % W, iy = (i - ix) / W; if (premier >= 0 && d > dist[premier] + JEU) break;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const x = ix + dx, y = iy + dy, j = y * W + x; if (x < 0 || y < 0 || x >= W || y >= H || dist[j] >= 0 || mur[j] === PROPRIO_MUR || mur[iy * W + x] === PROPRIO_MUR || mur[y * W + ix] === PROPRIO_MUR) continue;
        dist[j] = d; if (!dehors(x, y)) { file[b++] = j; continue; }
        if (premier < 0) premier = j;
        if (o.x >= 0 && Math.abs(x - o.x) <= PRES && Math.abs(y - o.y) <= PRES) tient = true;
        const px = premier % W; if (Math.abs(x - px) <= PRES && Math.abs(y - (premier - px) / W) <= PRES) { n++; sx += x; sy += y; }
      }
    }
    o.pas = premier < 0 ? -1 : dist[premier]; if (premier < 0 || tient) return;
    o.x = Math.round(sx / n); o.y = Math.round(sy / n); const l = Math.hypot(o.x - zone.cx, o.y - zone.cy) || 1; o.ux = (o.x - zone.cx) / l; o.uy = (o.y - zone.cy) / l;
  }
  // (254 c, 5) le compte qui se dit après `dit` : il remonte de `plus` pas, et l'écran l'écrit trois pouls durant
  function compte(tic, meme) {
    if (tic < lu || dit < 0 || o.pas < 0) o.plus = 0;   // une partie rejouée, ou aucun compte avant
    else if (o.pas > dit) { if (meme && o.pas <= dit + REMONTE) o.pas = dit; else { if (o.plus === 0) bas = dit; o.plus = o.pas - bas; monte = tic; } }
    if (tic - monte >= DE_PLUS || o.pas <= bas || dit - o.pas > REMONTE) o.plus = 0;   // le temps de le lire ; redescendu, ou son chemin d'avant est revenu
    dit = o.pas; lu = tic;
  }
  // les pas de la cellule `c` à la première de dehors, au plus court ; − 1 sans chemin
  function compter(vue, c) { const x = o.x, y = o.y, ux = o.ux, uy = o.uy; parcourir(vue, c); const n = o.pas; if (x >= 0) { o.x = x; o.y = y; o.ux = ux; o.uy = uy; } return n; }
  // les pas du trajet de la ligne `l` du champ 60, depuis `c`, jusqu'à la première cellule de dehors ; − 1 : il n'en sort pas, et finit en `bout`
  function suivre(vue, l, c) {
    const T = vue.trajets, b = l * TJ_LARGEUR, n = Math.min(TJ_CHEMIN, T[b + TJ_PAS] + T[b + TJ_AU_DELA]); let x = c % W, y = (c - x) / W;
    for (let k = 0; k <= n; k++) {
      if (dehors(x, y)) return k; if (k === n) break;
      const d = (T[b + TJ_PREMIER + ((k / PAS_PAR_ENTIER) | 0)] >> (3 * (k % PAS_PAR_ENTIER))) & 7; x += PAS_X[d]; y += PAS_Y[d];
    }
    bout = y * W + x; return -1;
  }
  return {
    lire(vue) {
      const hx = vue.coeurs[CO_X], c = hx < 0 ? -1 : vue.coeurs[CO_Y] * vue.W + hx; if (c < 0) { de = -1; o.pas = -1; o.plus = 0; o.allure = 0; o.leve = false; o.garde = 0; o.tenu = false; dit = -1; return o.x < 0 ? null : o; }
      if (c !== de || dist.length !== vue.N) { de = c; cible = -1; parcourir(vue, c); court = o.pas; }
      const T = vue.trajets, envoye = T !== undefined && T[TJ_ETAT] !== 0, n = envoye ? suivre(vue, 0, c) : -1; let tenu = false; o.pas = court;
      if (n >= 0) { o.pas = n; tenu = n <= T[TJ_PAS]; }
      else if (envoye) { if (bout !== cible) { cible = bout; reste = compter(vue, bout); } if (reste >= 0) o.pas = Math.min(TJ_CHEMIN, T[TJ_PAS] + T[TJ_AU_DELA]) + reste; }
      const ou = envoye ? T[TJ_Y] * W + T[TJ_X] : -1; compte(vue.tic, ou >= 0 && ou === vers); vers = ou;
      bornerTrajets(vue, n >= 0 ? o.pas : n, T !== undefined && T[TJ_APERCU * TJ_LARGEUR + TJ_ETAT] !== 0 ? suivre(vue, TJ_APERCU, c) : -1);
      const a = allure.lire(vue, o.pas); o.allure = o.pas === 0 ? 0 : a.allure; o.leve = a.leve; o.garde = o.pas === 0 ? 0 : a.garde; o.va = a.va; o.tenu = tenu;   // sorti, il n'est plus ni lent ni pressé
      return o.x < 0 ? null : o;
    },
  };
}

const p = { x: 0.5, y: 0.5 }, m = { x: 0.5, y: 0.5 };
const centreDans = (camera, x, y, q) => versEcranDans(camera, 2 * x + 1, 2 * y + 1, q, 0.5);
// la boîte de `o`, sa flèche au-dessus de son nom, centrée en (x, y) ; tient-elle dans l'écran, hors des `n` rectangles de `durs`, et hors des têtes `tetes` ({ x, y }, à 16 px) ?
function tient(o, x, y, L, H, e, durs, tetes) {
  const b = o.boite; b.l = LARGE * e; b.h = HAUT * e; b.x = x - b.l / 2; b.y = y - b.h / 2 + MOT * e / 2;
  if (b.x < MARGE || b.y < MARGE || b.x + b.l > L - MARGE || b.y + b.h > H - MARGE) return false;
  for (let k = 0; k < durs.length; k++) { const q = durs[k]; if (q !== null && q !== undefined && b.x < q.x + q.l && q.x < b.x + b.l && b.y < q.y + q.h && q.y < b.y + b.h) return false; }
  if (tetes !== null) for (let k = 0; k < tetes.length; k += 2) if (tetes[k] > b.x - 14 * e && tetes[k] < b.x + b.l + 14 * e && tetes[k + 1] > b.y - 4 * e && tetes[k + 1] < b.y + b.h + 30 * e) return false;
  o.x = x; o.y = y; return true;
}
// la boîte centrée en (x, y) est-elle hors du disque de rayon `r` autour de `c` (px) ?
function horsDisque(x, y, c, r, e) {
  const g = x - LARGE * e / 2, h = y - HAUT * e / 2 + MOT * e / 2, dx = c.x - Math.max(g, Math.min(c.x, g + LARGE * e)), dy = c.y - Math.max(h, Math.min(c.y, h + HAUT * e)); return dx * dx + dy * dy >= r * r;
}
// la place libre la plus proche de la brèche, dehors, contre le mur du disque : de part et d'autre, `arc` px au plus
function longerMur(q, c, r, o, L, H, e, durs, tetes, arc) {
  const a0 = Math.atan2(q.uy, q.ux), pas = PAS * e / r, n = Math.min(Math.PI / pas, arc / (PAS * e));
  for (let k = 1; k <= n; k++) for (let s = -1; s <= 1; s += 2) {
    const ux = Math.cos(a0 + s * k * pas), uy = Math.sin(a0 + s * k * pas); let d = r + LONG * e / 2; while (!horsDisque(c.x + ux * d, c.y + uy * d, c, r, e)) d += 2 * e;
    if (tient(o, c.x + ux * d, c.y + uy * d, L, H, e, durs, tetes)) return true;
  }
  return false;
}
const milieu = { x: 0.5, y: 0.5 };
/**
 * La place de la flèche de la sortie `q` (creerSortie) à l'écran L × H, dans `o` : `{ vue, ici, x, y, ux, uy, boite }`. `ici` : elle est à la brèche, tournée vers dehors ; sinon tournée vers elle. `durs` : les
 * panneaux, qui ne la couvrent jamais ; `tetes` : [x, y, …] les épingles et les jalons, qu'elle évite si elle peut.
 * (Tâche T2b-20, décision 254 b 6) Jamais dans le lieu que `q` ferme (`cx`, `cy`, `rayon`) : à la brèche, sinon au plus près le long de son mur, dehors, sinon n'importe où dehors. La brèche hors de la vue, ou rien
 * de libre dehors, la carte grossie : au bord, sur le trait qui va de la sortie au milieu de la vue. Forme d'avant : ce trait d'abord, puis n'importe où de libre ; « Sortie » s'écrivait au milieu du dédale.
 */
export function placerSortie(q, camera, L, H, e, durs, tetes, o) {
  o.boite ??= { x: 0.5, y: 0.5, l: 0.5, h: 0.5 }; o.vue = true; o.ici = true; o.ux = q.ux; o.uy = q.uy;
  centreDans(camera, q.x, q.y, p); const x = p.x, y = p.y, bord = (ECART + LONG / 2) * e, vue = x >= 0 && y >= 0 && x <= L && y <= H, libre = vue && !dessous(x, y, durs), r = (q.rayon ?? 0) * camera.echelle; if (r > 0) centreDans(camera, q.cx, q.cy, milieu);
  // à la brèche, ou un peu plus loin dehors ; sa cellule hors de la vue, la flèche n'y serait pas à sa place ; contre une tête, elle glisse d'abord le long du mur
  if (libre) for (let t = 0; t < 2; t++) {
    for (let k = 0; k < 7; k++) if (tient(o, x + q.ux * (bord + k * PAS * e), y + q.uy * (bord + k * PAS * e), L, H, e, durs, t === 0 ? tetes : null)) return o;
    if (t === 0 && r > 0 && longerMur(q, milieu, r, o, L, H, e, durs, tetes, PRES_BRECHE * e)) { o.ici = false; return tourner(o, x, y); }
  }
  o.ici = false; if (vue && r > 0) {
    if (longerMur(q, milieu, r, o, L, H, e, durs, tetes, Infinity) || longerMur(q, milieu, r, o, L, H, e, durs, null, Infinity)) return tourner(o, x, y);
    if (partout(o, x, y, L, H, e, durs, r)) return tourner(o, x, y);
  }
  versEcranDans(camera, 2 * camera.cx, 2 * camera.cy, m, 0.5); const dx = m.x - x, dy = m.y - y, d = Math.hypot(dx, dy) || 1; let premier = -1;
  for (let k = bord; k <= d && (premier < 0 || k <= premier + 7 * PAS * e); k += PAS) {
    if (!tient(o, x + dx * k / d, y + dy * k / d, L, H, e, durs, null)) continue; if (premier < 0) premier = k;
    if (tient(o, x + dx * k / d, y + dy * k / d, L, H, e, durs, tetes)) return tourner(o, x, y);
  }
  if (premier >= 0) { tient(o, x + dx * premier / d, y + dy * premier / d, L, H, e, durs, null); return tourner(o, x, y); }
  if ((!vue || r === 0) && partout(o, x, y, L, H, e, durs, 0)) return tourner(o, x, y);
  o.vue = false; return o;
}
// la place libre la plus proche de (x, y), de tout l'écran, hors du disque de rayon `r` autour du milieu
function partout(o, x, y, L, H, e, durs, r) {
  let mieux = Infinity, mx = 0, my = 0;
  for (let j = HAUT * e / 2; j < H; j += 4 * PAS) for (let i = LARGE * e / 2; i < L; i += 4 * PAS) { const f = (i - x) ** 2 + (j - y) ** 2; if (f < mieux && (r === 0 || horsDisque(i, j, milieu, r, e)) && tient(o, i, j, L, H, e, durs, null)) { mieux = f; mx = i; my = j; } }
  return mieux < Infinity && tient(o, mx, my, L, H, e, durs, null);
}
const dessous = (x, y, durs) => { for (let k = 0; k < durs.length; k++) { const q = durs[k]; if (q !== null && q !== undefined && x > q.x && x < q.x + q.l && y > q.y && y < q.y + q.h) return true; } return false; };
function tourner(o, x, y) { const d = Math.hypot(x - o.x, y - o.y) || 1; o.ux = (x - o.x) / d; o.uy = (y - o.y) / d; return o; }

/**
 * Les repères d'une page : `poser({ vue, camera, sortie, e, largeur, hauteur, durs, jalons, bande })`, avant la scène, fixe leurs places (`bande` : celui des `durs` qui est la bande d'un aperçu, ou null) ; `coeurs`, les boîtes (coin haut gauche) du signe de ton cœur, et `sortie`,
 * celle de la flèche ({ vue, ici, x, y, ux, uy, boite }), que les mots de la carte évitent ; `tracer(ctx)`, après tout le reste, les dessine.
 * (Tâche T2b-20, 254 b 6) `durs` : ce qui ne s'en va pas de l'écran, cela seul la déplace ; `garde` : l'ouverture et sa flèche, que la bulle et la ligne ne couvrent pas (null sans elles).
 */
export function creerReperes() {
  const boite = { x: 0.5, y: 0.5, l: 0.5, h: 0.5 }, garde = { x: 0.5, y: 0.5, l: 0.5, h: 0.5 }, coeurs = [], fleche = { vue: false }, tetes = [], sansBande = [], mise = { x: -1, y: -1, cx: 0.5, cy: 0.5, echelle: 0.5, L: -1, H: -1 }; let e = 1;
  // la flèche est-elle déjà posée pour cette sortie, à cette caméra ? et retenir où elle l'est
  const enPlace = (q, c, L, H) => mise.x === q.x && mise.y === q.y && mise.cx === c.cx && mise.cy === c.cy && mise.echelle === c.echelle && mise.L === L && mise.H === H;
  function retenir(q, c, L, H) { mise.x = q.x; mise.y = q.y; mise.cx = c.cx; mise.cy = c.cy; mise.echelle = c.echelle; mise.L = L; mise.H = H; }
  // l'ouverture `q` et sa flèche, d'un seul tenant quand elle y est
  function garder(q, camera) {
    const b = fleche.boite; garde.x = b.x; garde.y = b.y; garde.l = b.l; garde.h = b.h; if (!fleche.ici) return garde;
    centreDans(camera, q.x, q.y, p); const m = BORD_BRECHE * e, x = Math.min(b.x, p.x - m), y = Math.min(b.y, p.y - m); garde.l = Math.max(b.x + b.l, p.x + m) - x; garde.h = Math.max(b.y + b.h, p.y + m) - y; garde.x = x; garde.y = y; return garde;
  }
  return {
    coeurs, sortie: fleche, get garde() { return fleche.vue ? garde : null; },
    poser(entree) {
      const { vue, camera, durs, jalons, bande = null } = entree, T = vue.coeurs, E = vue.epingles, etait = fleche.vue; e = entree.e > 1 ? entree.e : 1; coeurs.length = 0; tetes.length = 0; fleche.vue = false;
      for (let r = 0; r < CO_LIGNES; r++) {
        const b = r * CO_LARGEUR; if (T[b + CO_X] < 0 || (T[b + CO_REPU] & REPU_PROVISOIRE) !== 0) continue;
        centreDans(camera, T[b + CO_X], T[b + CO_Y], p); const d = demiCoeur(e); boite.l = boite.h = 2 * d; boite.x = p.x - d; boite.y = p.y - d; coeurs.push(boite); break;
      }
      if (!entree.sortie) { mise.x = -1; return; }
      // (décision 242 c, lot T3-3) un aperçu passe : la flèche garde sa place, serait-elle sous sa bande. Forme d'avant : la bande la chassait, et « Sortie » s'écrivait au milieu du labyrinthe
      if (bande !== null && etait && enPlace(entree.sortie, camera, entree.largeur, entree.hauteur)) { fleche.vue = true; garder(entree.sortie, camera); return; }
      retenir(entree.sortie, camera, entree.largeur, entree.hauteur); let libres = durs;
      if (bande !== null) { sansBande.length = 0; for (let k = 0; k < durs.length; k++) if (durs[k] !== bande) sansBande.push(durs[k]); libres = sansBande; }
      if (coeurs.length > 0) tetes.push(p.x, p.y);
      for (let r = 0; r < EP_LIGNES; r++) if (E[r * EP_LARGEUR + EP_NUMERO] !== VIDE) { const x = E[r * EP_LARGEUR + EP_X], y = E[r * EP_LARGEUR + EP_Y]; placerGoutte(camera, x, y, centreDans(camera, x, y, p)); tetes.push(p.x, p.y); }
      if (jalons && bande === null) for (let k = 0; k < jalons.length; k++) { centreDans(camera, jalons[k].x, jalons[k].y, p); tetes.push(p.x, p.y); }
      placerSortie(entree.sortie, camera, entree.largeur, entree.hauteur, e, libres, tetes, fleche); if (fleche.vue) garder(entree.sortie, camera);
    },
    tracer(ctx) {
      if (!ctx) return;
      if (fleche.vue) {
        tracerFleche(ctx, fleche.x, fleche.y, fleche.ux, fleche.uy, LONG * e, C.or, false, e);
        ctx.font = `700 ${Math.round(MOT * e)}px system-ui, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; const y = fleche.y + (LONG / 2 + MOT / 2) * e;
        ctx.strokeStyle = C.noir; ctx.lineWidth = 4.5 * e; ctx.strokeText(insecable(SORTIE), fleche.x, y); ctx.fillStyle = C.or; ctx.fillText(insecable(SORTIE), fleche.x, y);
      }
      if (coeurs.length > 0) tracerPastille(ctx, 'coeur', boite.x + boite.l / 2, boite.y + boite.h / 2, RAYON * e, C.or, false, -1, e);
      ctx.lineCap = 'butt'; ctx.lineJoin = 'miter';
    },
  };
}
