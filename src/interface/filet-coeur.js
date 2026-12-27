// PLASMODE v2 — d'où mange son cœur, dessiné (décision 218 b du cahier du J3, § 0.100 ; lot T2b-10). Tant que tu vois son cœur, la trame dit quels flocons le nourrissent et par où le
// sucre lui vient, même sous la pénombre (champ 57, écrit par src/logique/repas.js) ; ce module le trace, et ne juge rien. Un filet bleu, sur un liseré noir, de chaque flocon jusqu'au
// cœur ; un point au bout qui mange ; plus pâle là où tu n'as jamais vu la case. Rien d'autre d'elle n'y paraît.
//   L'aperçu d'une coupe dit ce qui en resterait : le chemin qui reste garde son filet, celui qui s'arrête devient des tirets. Une forme, jamais la couleur seule.
// Il se tait en dehors du besoin (filetUtile) : la Lame armée ou son aperçu, son cœur ou l'Objectif sous la souris, le doigt ou le clavier (controle.js), et trois secondes la première fois
// que tu vois son cœur, avec sa ligne (premieres.js). (Décision 244) Sa feuille ouverte aussi. Un flocon qui est sous son cœur porte sa marque : son point sort de l'anneau, au bout d'un court filet ;
// et le point de chaque flocon est une place gardée, où aucun mot ne se pose (boutsDuFilet). Les places se refont quand la trame ou la vue change, dans des tableaux gardés, en pixels entiers : rien d'alloué d'une image à l'autre.
import { GI_LARGEUR, GI_LIGNES, GI_NUMERO, GI_X, GI_Y, PAS_X, PAS_Y, PHRASES_LAME, RF_APRES, RF_CELLULE, RF_LARGEUR, RF_LIGNES, RF_NUMERO, RP_COEUR, RP_MASQUE, RP_RESTE } from './lecteur-trame.js';
import { PointEcran, versEcranDans } from './camera.js';
import { SIGNE_REPAS } from './premieres.js';

export const COULEURS_FILET = Object.freeze({ trait: '#6cb2ff', pale: 'rgba(108, 178, 255, 0.5)', lisere: 'rgba(0, 0, 0, 0.75)', liserePale: 'rgba(0, 0, 0, 0.35)' });
const TIRETS = [5, 4], PLEIN = [], p = new PointEcran();
/** Trois sortes de segments : vu, jamais vu, et coupé par l'aperçu. */
const VU = 0, PALE = 1, COUPE = 2;
/** (Décision 244) Du milieu de son cœur au point d'un flocon, en px au moins : hors de l'anneau de son cœur (lentilles.js, 15 px) et du compte qui l'entoure (ressenti.js, 22 px). */
export const SORTI = 26;
const RAYON_POINT = 4, GARDE = 5;
const M = { tic: -2, champ: null, phrase: -1, e: 0.5, W: 0, cx: 0.5, cy: 0.5, echelle: 0.5, l: 0, h: 0, n: 0, segments: new Int32Array(0), sortes: new Uint8Array(0), bouts: new Int32Array(3 * RF_LIGNES), nb: 0 };

/** Un flocon nourrit-il son cœur, que tu vois ? */
export const filetDit = vue => vue.repasFlocons !== undefined && vue.repasFlocons[RF_NUMERO] >= 0;
/** L'aperçu d'une coupe parle-t-il de ce qui resterait ? */
const apercuDit = vue => vue.repasPhrase[0] === PHRASES_LAME.plus || vue.repasPhrase[0] === PHRASES_LAME.encore;

/** Se montre-t-il avec cette bulle ? Avec celle de sa première fois (218 b), et avec la coupe que l'écran propose (221 b : le trait se lit sur le filet qu'il coupe) ; pas quand elle part. */
export const filetAvecBulle = bulle => bulle !== null && !bulle.partante && (bulle.signe === SIGNE_REPAS || bulle.id === 'lame');

/**
 * Faut-il le montrer ? `etat` : celui du contrôle ; `premiere` : il se montre seul, avec sa ligne (premieres.js). Un autre ordre que la Lame n'en a pas besoin : il se tait.
 */
export function filetUtile(vue, etat, premiere = false) {
  if (!filetDit(vue)) return false;
  if (etat === null || etat === undefined) return premiere;
  return etat.lame === true || etat.fantome?.type === 'couper' || etat.surCoeurAzur === true || etat.surObjectif === true || premiere;
}

function ajouter(camera, W, i, pas, sorte) {
  const x = i % W, y = (i - x) / W, b = 4 * M.n;
  versEcranDans(camera, 2 * x + 1, 2 * y + 1, p, 0.5); M.segments[b] = Math.round(p.x); M.segments[b + 1] = Math.round(p.y);
  versEcranDans(camera, 2 * (x + PAS_X[pas]) + 1, 2 * (y + PAS_Y[pas]) + 1, p, 0.5); M.segments[b + 2] = Math.round(p.x); M.segments[b + 3] = Math.round(p.y);
  M.sortes[M.n++] = sorte;
}
// le point d'un flocon, à la cellule `i` qui y mange. (Décision 244) Trop près de son cœur `coeur`, il sort de son anneau : le filet va jusqu'à lui, du côté où il mange ; à sa case même, vers le
// milieu du flocon `numero` ; en dessous, si rien ne dit où est ce milieu
function bout(vue, camera, i, sorte, coeur, numero, e) {
  const W = vue.W, ou = c => { const x = c % W; versEcranDans(camera, 2 * x + 1, 2 * ((c - x) / W) + 1, p, 0.5); };
  ou(i); let x = Math.round(p.x), y = Math.round(p.y);
  if (coeur >= 0) {
    ou(coeur); const cx = Math.round(p.x), cy = Math.round(p.y); let dx = x - cx, dy = y - cy, l = Math.hypot(dx, dy);
    if (l < SORTI * e) {
      if (l === 0) { const G = vue.gisements; for (let b = 0; b < GI_LIGNES * GI_LARGEUR; b += GI_LARGEUR) if (G[b + GI_NUMERO] === numero) { dx = G[b + GI_X] - coeur % W; dy = G[b + GI_Y] - (coeur - coeur % W) / W; } l = Math.hypot(dx, dy); }
      if (l === 0) { dy = 1; l = 1; }
      const b = 4 * M.n; M.segments[b] = x; M.segments[b + 1] = y; x = Math.round(cx + SORTI * e * dx / l); y = Math.round(cy + SORTI * e * dy / l); M.segments[b + 2] = x; M.segments[b + 3] = y; M.sortes[M.n++] = sorte;
    }
  }
  M.bouts[3 * M.nb] = x; M.bouts[3 * M.nb + 1] = y; M.bouts[3 * M.nb++ + 2] = sorte;
}
function refaire(vue, camera, e) {
  const { N, W, repas, revele, repasFlocons: F } = vue, apercu = apercuDit(vue);
  if (M.sortes.length < 2 * N + RF_LIGNES) { M.sortes = new Uint8Array(2 * N + RF_LIGNES); M.segments = new Int32Array(4 * (2 * N + RF_LIGNES)); }
  M.n = 0; M.nb = 0; let coeur = -1;
  const vu = (i, q) => (revele[i] !== 0 && revele[i + PAS_X[q] + W * PAS_Y[q]] !== 0 ? VU : PALE);
  for (let i = 0; i < N; i++) {
    const v = repas[i]; if (v === 0) continue;
    const ici = v & RP_MASQUE, reste = (v >> RP_RESTE) & RP_MASQUE; if (ici === RP_COEUR) coeur = i;
    if (apercu && reste > 0 && reste < RP_COEUR) ajouter(camera, W, i, reste - 1, vu(i, reste - 1));
    if (ici > 0 && ici < RP_COEUR && !(apercu && reste === ici)) ajouter(camera, W, i, ici - 1, apercu ? COUPE : vu(i, ici - 1));
  }
  for (let r = 0; r < RF_LIGNES; r++) {
    const b = r * RF_LARGEUR; if (F[b + RF_NUMERO] < 0) continue;
    const c = apercu && F[b + RF_APRES] >= 0 ? F[b + RF_APRES] : F[b + RF_CELLULE];
    bout(vue, camera, c, apercu && F[b + RF_APRES] < 0 ? COUPE : revele[c] !== 0 ? VU : PALE, coeur, F[b + RF_NUMERO] - 1, e);
  }
}

/** Le trait déjà posé : son liseré, puis lui. */
function deuxTraits(ctx, couleur, lisere, e) { ctx.strokeStyle = lisere; ctx.lineWidth = 5 * e; ctx.stroke(); ctx.strokeStyle = couleur; ctx.lineWidth = 2.5 * e; ctx.stroke(); }
/** Le point au bout qui mange ; `creux` : il ne mangera plus. */
function point(ctx, x, y, couleur, lisere, e, creux) {
  ctx.beginPath(); ctx.arc(x, y, RAYON_POINT * e, 0, 2 * Math.PI); ctx.strokeStyle = lisere; ctx.lineWidth = 3 * e; ctx.stroke();
  if (creux) { ctx.strokeStyle = couleur; ctx.lineWidth = 1.5 * e; ctx.stroke(); } else { ctx.fillStyle = couleur; ctx.fill(); }
}
function tracerSorte(ctx, sorte, couleur, lisere, e) {
  let un = false; for (let k = 0; k < M.n && !un; k++) un = M.sortes[k] === sorte;
  if (un) {
    ctx.setLineDash(sorte === COUPE ? TIRETS : PLEIN); ctx.beginPath();
    for (let k = 0; k < M.n; k++) if (M.sortes[k] === sorte) { const b = 4 * k; ctx.moveTo(M.segments[b], M.segments[b + 1]); ctx.lineTo(M.segments[b + 2], M.segments[b + 3]); }
    deuxTraits(ctx, couleur, lisere, e);
  }
  ctx.setLineDash(PLEIN); for (let k = 0; k < M.nb; k++) if (M.bouts[3 * k + 2] === sorte) point(ctx, M.bouts[3 * k], M.bouts[3 * k + 1], couleur, lisere, e, sorte === COUPE);
}

// ses places, à cette trame et à cette vue
function suivre(vue, camera, e) {
  const phrase = vue.repasPhrase[0];
  if (M.e !== e || M.tic !== vue.tic || M.champ !== vue.repas || M.phrase !== phrase || M.W !== vue.W || M.cx !== camera.cx || M.cy !== camera.cy || M.echelle !== camera.echelle || M.l !== camera.largeurEcran || M.h !== camera.hauteurEcran || phrase !== PHRASES_LAME.rien) {
    M.e = e; M.tic = vue.tic; M.champ = vue.repas; M.phrase = phrase; M.W = vue.W; M.cx = camera.cx; M.cy = camera.cy; M.echelle = camera.echelle; M.l = camera.largeurEcran; M.h = camera.hauteurEcran;
    refaire(vue, camera, e);
  }
}
/** (Décision 244) Le point de chaque flocon qui nourrit son cœur, ajouté à `liste` en boîtes { x, y, l, h } (x, y : un coin) : des places gardées, comme la croix d'un bras coupé ; aucun mot ne s'y pose. */
const GARDES = Array.from({ length: RF_LIGNES }, () => ({ x: 0.5, y: 0.5, l: 0.5, h: 0.5 }));
export function boutsDuFilet(liste, vue, camera, echelle = 1) {
  if (!filetDit(vue)) return liste;
  suivre(vue, camera, echelle); const c = 2 * (RAYON_POINT + GARDE) * echelle;
  for (let k = 0; k < M.nb; k++) { const q = GARDES[k]; q.x = M.bouts[3 * k] - c / 2; q.y = M.bouts[3 * k + 1] - c / 2; q.l = q.h = c; liste.push(q); }
  return liste;
}
/** Le filet, tracé dans `ctx`, si filetUtile le dit ; `echelle` : celle de l'écran. */
export function tracerFilet(ctx, vue, camera, echelle = 1) {
  if (!filetDit(vue)) return;
  suivre(vue, camera, echelle);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  tracerSorte(ctx, COUPE, COULEURS_FILET.pale, COULEURS_FILET.liserePale, echelle);
  tracerSorte(ctx, PALE, COULEURS_FILET.pale, COULEURS_FILET.liserePale, echelle);
  tracerSorte(ctx, VU, COULEURS_FILET.trait, COULEURS_FILET.lisere, echelle);
  ctx.setLineDash(PLEIN); ctx.lineCap = 'butt'; ctx.lineJoin = 'miter';
}

/** (Décision 227) Les places que tient le filet de la dernière image, ajoutées à `liste` en boîtes { x, y, l, h } (x, y : un coin), pour le mot du trait que tu traces, écrit sous lui. */
const PRISES = [];
export function prisesDuFilet(liste, e = 1) {
  const c = 9 * e; let n = 0;
  for (let k = 0; k < M.n; k++) {
    const b = 4 * k, x0 = M.segments[b], y0 = M.segments[b + 1], dx = M.segments[b + 2] - x0, dy = M.segments[b + 3] - y0, pas = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / c));
    for (let q = 0; q <= pas; q++) { if (n === PRISES.length) PRISES.push({ x: 0.5, y: 0.5, l: 0.5, h: 0.5 }); const r = PRISES[n++]; r.x = x0 + dx * q / pas - c / 2; r.y = y0 + dy * q / pas - c / 2; r.l = r.h = c; liste.push(r); }
  }
  return liste;
}

/** Celui de la page des gestes (legende-signes.js), sur une image de `l` sur `h` px : le même trait, le même point. */
export function tracerVignette(ctx, l, h) {
  ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.setLineDash(PLEIN); ctx.beginPath(); ctx.moveTo(8, h - 10); ctx.lineTo(l / 2 - 6, h - 10); ctx.lineTo(l / 2 + 8, 12); ctx.lineTo(l - 8, 12);
  deuxTraits(ctx, COULEURS_FILET.trait, COULEURS_FILET.lisere, 1); point(ctx, 8, h - 10, COULEURS_FILET.trait, COULEURS_FILET.lisere, 1, false);
}
