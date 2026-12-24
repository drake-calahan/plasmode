// PLASMODE v2 — ce que la toile montre des ordres (tâche S1-2c1 ; décisions 158 c et 161 b, c, e, i du cahier du J3) : le chemin entier d'une
// Route qu'on trace, qui attend un jeton ou qui est posée, ses jalons numérotés, le jalon refusé à sa place avec sa cause, le disque de
// Tenir, le trait de la Lame et la croix du clavier, et la bulle qui nomme ce que l'ordre ferait. ordresDans pose, tracerOrdres et
// tracerVisee tracent ; lentilles.js les appelle (le tracé sous les étiquettes, la croix et la bulle en dernier). Hors de `dessiner` : V8 a un
// budget d'intégration par fonction (S1-1d). Les objets sont repris d'une image à l'autre ; un chemin n'est refait que si ses jalons
// changent, ou toutes les dix tics (le corps pousse).
import { versEcranDans } from './camera.js';
import { apercuRoute } from './route.js';
import { bulleJalonRefuse } from './textes/ordres.js';
import { tronquer } from './garde.js';
import { VIDE, EP_NUMERO, EP_LARGEUR, EP_LIGNES, TYPES_EPINGLE, OR_ORDRE, OR_JALON, OR_NB_JALONS, OR_X1, OR_SERVIE, OR_LARGEUR } from './lecteur-trame.js';
import { TETE_JALON, RAYON_JALON } from './selection.js';

/** La bulle de visée : son milieu à cette distance du point visé, au-dessus (dessous près du haut), et son écart au bord de l'écran. */
const ECART_BULLE = 52, BORD_BULLE = 6, HAUTEUR_BULLE = 24;
/** La croix : demi-bras, trou du milieu. */
const BRAS_CROIX = 17, TROU_CROIX = 5;
const JALONS_VIDES = Object.freeze([]);

const centreDans = (camera, x, y, p) => versEcranDans(camera, 2 * x + 1, 2 * y + 1, p, 0.5);   // en entiers doublés, comme lentilles.js : rien n'est mis en boîte

const TRAVAUX = new WeakMap();
const memoChemin = () => ({ jalons: null, dizaine: -1, chemin: null }), bulleNeuve = () => ({ x: 0, y: 0, l: 0, h: 0, texte: '', refus: false });
function travail(sortie) {
  let t = TRAVAUX.get(sortie);
  if (t === undefined) {
    t = {
      o: { echelle: 1, jalons: [], chemins: [], disque: null, trait: null, croix: null, bulle: null, yVise: 0.5 }, jalons: [], chemins: [], p: { x: 0.5, y: 0.5 }, esquisse: memoChemin(), attendues: [],
      routes: Array.from({ length: EP_LIGNES }, () => ({ ...memoChemin(), jalons: [], cle: new Int32Array(10).fill(-9) })),
      disque: { x: 0.5, y: 0.5, r: 0.5 }, trait: { x0: 0.5, y0: 0.5, x1: 0.5, y1: 0.5 }, croix: { x: 0, y: 0 }, bulle: bulleNeuve(),
    };
    TRAVAUX.set(sortie, t);
  }
  return t;
}
// le chemin de ces jalons (un tableau que l'état remplace quand il change), refait toutes les dix tics
function cheminDe(vue, memo, jalons) {
  const dizaine = Math.floor(vue.tic / 10);
  if (memo.jalons !== jalons || memo.dizaine !== dizaine) { memo.jalons = jalons; memo.dizaine = dizaine; memo.chemin = apercuRoute(vue, jalons).chemin; }
  return memo.chemin;
}

// la plaque d'un mot au-dessus du point p, dessous près du haut, dans l'écran
function poserBulle(B, p, texte, refus, camera, mesurer, e) {
  const h = Math.round(HAUTEUR_BULLE * e), l = mesurer(texte) + Math.round(12 * e), m = BORD_BULLE, haut = p.y - ECART_BULLE * e, y = haut - h / 2 < m ? p.y + ECART_BULLE * e : haut;
  B.l = l; B.h = h; B.texte = texte; B.refus = refus;
  B.x = Math.round(Math.min(Math.max(p.x, l / 2 + m), camera.largeurEcran - l / 2 - m)) | 0; B.y = Math.round(Math.min(Math.max(y, h / 2 + m), camera.hauteurEcran - h / 2 - m)) | 0;
}

const coupent = (a, b) => Math.abs(a.x - b.x) < (a.l + b.l) / 2 && Math.abs(a.y - b.y) < (a.h + b.h) / 2;
/**
 * (161 i) La bulle de visée de `o` (ordresDans) ne couvre pas l'étiquette `E` de l'objectif, posée après elle : elle passe de l'autre côté du
 * point visé, s'il y a la place. À appeler une fois les étiquettes placées.
 */
export function cederBulle(o, E, camera) {
  const B = o.bulle;
  if (B === null || E.cachee || !coupent(B, E)) return;
  const y = B.y, yp = o.yVise; B.y = Math.round(2 * yp - y) | 0;
  if (B.y - B.h / 2 < BORD_BULLE || B.y + B.h / 2 > camera.hauteurEcran - BORD_BULLE || coupent(B, E)) B.y = y;
}

/**
 * (161 b, c, e) Les ordres de la vue et de l'état du contrôle, en px de l'écran : `{ jalons: [{ rang, genre, x, y, texte }], chemins: [{ n,
 * genre, xs, ys }], disque: { x, y, r }, trait: { x0, y0, x1, y1 }, croix: { x, y }, bulle: { x, y, l, h, texte, refus } }` (null : rien à
 * montrer). Le genre d'un jalon : 'pose' (l'esquisse), 'vise' (le suivant, sous la souris ou la croix), 'refuse' (`texte` : sa cause),
 * 'attendu' (la Route partie, que la trame ne montre pas encore) ; d'une Route posée (champ 50) : 'passe', 'courant', 'suite'. Celui d'un
 * chemin : 'esquisse', 'attendue', 'route', 'attente' (posée, aucune cellule ne la sert encore). `mesurer` : la largeur d'un texte ; `echelle` : celle de l'écran. Repris de `sortie`.
 */
export function ordresDans(sortie, vue, etat, camera, mesurer, echelle = 1) {
  const t = travail(sortie), o = t.o; o.echelle = echelle;
  const p = t.p, v = etat.visee ?? null, J = etat.jalons ?? JALONS_VIDES, q = etat.question ?? null;
  let nj = 0, nc = 0;
  const jalon = (rang, genre, x, y, texte = null) => {
    const m = t.jalons[nj] ?? (t.jalons[nj] = { rang: 0, genre: '', x: 0, y: 0, texte: null, bulle: bulleNeuve() });
    centreDans(camera, x, y, p);
    m.rang = rang; m.genre = genre; m.x = Math.round(p.x) | 0; m.y = Math.round(p.y) | 0; m.texte = texte; o.jalons[nj++] = m;
    if (texte !== null) poserBulle(m.bulle, p, texte, true, camera, mesurer, echelle);
  };
  const chemin = (cellules, genre) => {
    if (cellules === null || cellules.length < 2) return;
    const c = t.chemins[nc] ?? (t.chemins[nc] = { n: 0, genre: '', xs: [], ys: [] });
    c.n = cellules.length; c.genre = genre; o.chemins[nc++] = c;
    for (let k = 0; k < cellules.length; k++) { const i = cellules[k], x = i % vue.W; centreDans(camera, x, (i - x) / vue.W, p); c.xs[k] = p.x; c.ys[k] = p.y; }
    tronquer(c.xs, c.n); tronquer(c.ys, c.n);
  };
  // les Routes posées : le chemin du corps au dernier jalon par ceux qui restent
  const E = vue.epingles, R = vue.ordres;
  if (R !== undefined) for (let r = 0; r < EP_LIGNES; r++) {
    const b = r * OR_LARGEUR, courant = R[b + OR_JALON], n = R[b + OR_NB_JALONS];
    if (E[r * EP_LARGEUR + EP_NUMERO] === VIDE || R[b + OR_ORDRE] !== TYPES_EPINGLE.route || !(n > 0)) continue;
    const m = t.routes[r];
    let change = m.cle[0] !== courant || m.cle[1] !== n;
    for (let k = 0; k < 8; k++) if (m.cle[2 + k] !== R[b + OR_X1 + k]) change = true;
    if (change) {
      m.cle[0] = courant; m.cle[1] = n; for (let k = 0; k < 8; k++) m.cle[2 + k] = R[b + OR_X1 + k];
      m.jalons = []; for (let k = Math.max(1, courant); k <= n; k++) m.jalons.push([R[b + OR_X1 + 2 * k - 2], R[b + OR_X1 + 2 * k - 1]]);
      m.dizaine = -1;
    }
    const jalons = m.jalons, dizaine = Math.floor(vue.tic / 10);
    if (m.dizaine !== dizaine) { m.dizaine = dizaine; m.chemin = apercuRoute(vue, jalons).chemin; }
    chemin(m.chemin, R[b + OR_SERVIE] === 0 ? 'attente' : 'route');
    for (let k = 1; k <= n; k++) jalon(k, k < courant ? 'passe' : k === courant ? 'courant' : 'suite', R[b + OR_X1 + 2 * k - 2], R[b + OR_X1 + 2 * k - 1]);
  }
  // les Routes parties que la trame ne montre pas encore
  const A = etat.attendus ?? JALONS_VIDES;
  let na = 0;
  for (let a = 0; a < A.length; a++) {
    const js = A[a].jalons;
    if (js === undefined) continue;
    chemin(cheminDe(vue, t.attendues[na] ?? (t.attendues[na] = memoChemin()), js), 'attendue'); na++;
    for (let k = 0; k < js.length; k++) jalon(k + 1, 'attendu', js[k][0], js[k][1]);
  }
  // l'esquisse : jusqu'au point visé, sinon jusqu'au dernier jalon ; et celle dont la question attend une épingle à remplacer
  const js = etat.arme === 'route' ? J : q !== null && Array.isArray(q.jalons) ? q.jalons : JALONS_VIDES, refus = etat.jalonRefuse ?? null, vise = etat.arme === 'route' && v !== null && v.nom === 'route' ? v : null;
  if (vise !== null && vise.chemin !== null) chemin(vise.chemin, 'esquisse'); else if (js.length > 0) chemin(cheminDe(vue, t.esquisse, js), 'esquisse');
  for (let k = 0; k < js.length; k++) jalon(k + 1, 'pose', js[k][0], js[k][1]);
  if (etat.arme === 'route' && refus !== null) jalon(refus.rang, 'refuse', refus.x, refus.y, bulleJalonRefuse(refus.rang, refus.cause));
  if (vise !== null && !vise.refus && !vise.envoi) jalon(js.length + 1, 'vise', vise.x, vise.y);
  tronquer(o.jalons, nj); tronquer(o.chemins, nc);
  // le disque de Tenir (celui de l'épingle posée, S1-1b) ; pendant un glisser, celui du ruban est déjà dans les zones de la scène
  o.disque = null;
  if (v !== null && v.disque > 0 && !etat.ruban) { centreDans(camera, v.x, v.y, p); o.disque = t.disque; o.disque.x = p.x; o.disque.y = p.y; o.disque.r = (v.disque + 0.5) * camera.echelle; }
  // la croix du clavier, et le trait de la Lame dont elle a posé un bout
  o.croix = null; o.trait = null;
  const c = etat.croix ?? null, bout = etat.boutTrait ?? null;
  if (c !== null) { centreDans(camera, c.x, c.y, p); o.croix = t.croix; o.croix.x = Math.round(p.x) | 0; o.croix.y = Math.round(p.y) | 0; }
  if (c !== null && bout !== null) { o.trait = t.trait; o.trait.x1 = p.x; o.trait.y1 = p.y; centreDans(camera, bout.x, bout.y, p); o.trait.x0 = p.x; o.trait.y0 = p.y; }
  // la bulle, au-dessus du point visé ; un glisser la porte déjà au bout de son ruban ; un jalon refusé porte déjà sa cause
  o.bulle = null;
  if (v !== null && !etat.ruban && !(refus !== null && v.refus && v.x === refus.x && v.y === refus.y)) {
    centreDans(camera, v.x, v.y, p);
    poserBulle(t.bulle, p, v.mot, v.refus === true, camera, mesurer, echelle); o.bulle = t.bulle; o.yVise = p.y;
  }
  return o;
}

const COULEURS = Object.freeze({ ordre: '#ffd27a', refus: '#ff9a86', noir: 'rgba(10, 9, 7, 0.8)', encre: '#1b1203', fond: 'rgba(20, 17, 11, 0.94)', texte: '#f1ead6', croix: '#ffffff', voile: 'rgba(255, 210, 122, 0.12)' });
const PLEIN = [], ESQUISSE = [2, 7], ATTENDUE = [9, 6];

// un chemin d'un trait, ses coins arrondis (par les milieux de ses pas : un escalier de cellules se lit comme une courbe)
function suivre(ctx, c) {
  const n = c.n, X = c.xs, Y = c.ys;
  ctx.beginPath(); ctx.moveTo(X[0], Y[0]);
  for (let k = 1; k < n - 1; k++) ctx.quadraticCurveTo(X[k], Y[k], (X[k] + X[k + 1]) / 2, (Y[k] + Y[k + 1]) / 2);
  ctx.lineTo(X[n - 1], Y[n - 1]); ctx.stroke();
}
// la goutte d'un jalon, la pointe sur sa cellule
function goutte(ctx, x, y, e) {
  const r = RAYON_JALON * e, t = TETE_JALON * e, demi = Math.acos(r / t);
  ctx.beginPath(); ctx.moveTo(x, y); ctx.arc(x, y - t, r, Math.PI / 2 + demi, 2.5 * Math.PI - demi); ctx.closePath();
}
/** Trace les chemins, les jalons, le disque et le trait de `o` (ordresDans) sur `ctx`, alignement réglé ; `police` et `grasse` : celles de la toile. */
export function tracerOrdres(ctx, o, e, police, grasse) {
  for (const c of o.chemins) {
    const tirets = c.genre === 'route' ? PLEIN : c.genre === 'esquisse' ? ESQUISSE : ATTENDUE;
    ctx.setLineDash(PLEIN); ctx.strokeStyle = COULEURS.noir; ctx.lineWidth = 6 * e; suivre(ctx, c);
    ctx.setLineDash(tirets); ctx.strokeStyle = COULEURS.ordre; ctx.lineWidth = 3 * e; suivre(ctx, c);
  }
  ctx.setLineDash(PLEIN);
  if (o.disque !== null) {
    const d = o.disque;
    ctx.fillStyle = COULEURS.voile; ctx.beginPath(); ctx.arc(d.x, d.y, d.r, 0, 2 * Math.PI); ctx.fill();
    for (const [c, l] of [[COULEURS.noir, 5], [COULEURS.ordre, 2.5]]) { ctx.strokeStyle = c; ctx.lineWidth = l * e; ctx.beginPath(); ctx.arc(d.x, d.y, d.r, 0, 2 * Math.PI); ctx.stroke(); }
  }
  if (o.trait !== null) for (const [c, l] of [[COULEURS.noir, 6], [COULEURS.refus, 2.5]]) { ctx.strokeStyle = c; ctx.lineWidth = l * e; ctx.beginPath(); ctx.moveTo(o.trait.x0, o.trait.y0); ctx.lineTo(o.trait.x1, o.trait.y1); ctx.stroke(); }
  for (const j of o.jalons) tracerJalon(ctx, j, e, police, grasse);
}
// Un jalon : plein (posé, courant), creux (le suivant, une étape qui attend), en tirets (refusé, visé, parti) ; passé, une pastille cochée. Le rang se
// lit dans tous.
function tracerJalon(ctx, j, e, police, grasse) {
  const refuse = j.genre === 'refuse', plein = j.genre === 'pose' || j.genre === 'courant', couleur = refuse ? COULEURS.refus : COULEURS.ordre, y = Math.round(j.y - TETE_JALON * e) | 0;
  if (j.genre === 'passe') {
    ctx.setLineDash(PLEIN); ctx.fillStyle = COULEURS.fond; ctx.strokeStyle = COULEURS.ordre; ctx.lineWidth = 1.5 * e;
    ctx.beginPath(); ctx.arc(j.x, j.y, 7 * e, 0, 2 * Math.PI); ctx.fill(); ctx.stroke();
    ctx.lineWidth = 2 * e; ctx.beginPath(); ctx.moveTo(j.x - 3 * e, j.y); ctx.lineTo(j.x - 0.6 * e, j.y + 2.6 * e); ctx.lineTo(j.x + 3.4 * e, j.y - 2.8 * e); ctx.stroke();
    return;
  }
  goutte(ctx, j.x, j.y, e);
  ctx.setLineDash(PLEIN); ctx.strokeStyle = COULEURS.noir; ctx.lineWidth = 5 * e; ctx.stroke();
  ctx.fillStyle = plein ? COULEURS.ordre : COULEURS.fond; ctx.fill();
  ctx.setLineDash(refuse || j.genre === 'vise' || j.genre === 'attendu' ? [4, 3] : PLEIN); ctx.strokeStyle = couleur; ctx.lineWidth = 2 * e; ctx.stroke();
  ctx.setLineDash(PLEIN);
  ctx.font = grasse; ctx.fillStyle = plein ? COULEURS.encre : couleur; ctx.fillText(CHIFFRES[j.rang], j.x, y); ctx.font = police;
}
const CHIFFRES = ['0', '1', '2', '3', '4', '5'];

/** Trace en dernier la cause d'un jalon refusé, la bulle de visée et la croix : elles répondent au geste en cours. */
export function tracerVisee(ctx, o, e) {
  ctx.setLineDash(PLEIN);
  for (const j of o.jalons) if (j.texte !== null) plaque(ctx, j.bulle, e);
  if (o.croix !== null) {
    const { x, y } = o.croix, a = BRAS_CROIX * e, b = TROU_CROIX * e;
    for (const [c, l] of [[COULEURS.noir, 6], [COULEURS.croix, 2.5]]) {
      ctx.strokeStyle = c; ctx.lineWidth = l * e; ctx.beginPath();
      ctx.moveTo(x - a, y); ctx.lineTo(x - b, y); ctx.moveTo(x + b, y); ctx.lineTo(x + a, y); ctx.moveTo(x, y - a); ctx.lineTo(x, y - b); ctx.moveTo(x, y + b); ctx.lineTo(x, y + a); ctx.stroke();
    }
  }
  if (o.bulle !== null) plaque(ctx, o.bulle, e);
}
// une plaque sombre au bord doré ; un refus a le bord en tirets et rouge, et son texte dit la cause
function plaque(ctx, { x, y, l, h, texte, refus }, e) {
  ctx.fillStyle = COULEURS.fond; ctx.fillRect(x - l / 2, y - h / 2, l, h);
  ctx.setLineDash(refus ? [5, 3] : PLEIN); ctx.strokeStyle = refus ? COULEURS.refus : COULEURS.ordre; ctx.lineWidth = 1.5 * e; ctx.strokeRect(x - l / 2, y - h / 2, l, h);
  ctx.setLineDash(PLEIN); ctx.fillStyle = COULEURS.texte; ctx.fillText(texte, x, y);
}
