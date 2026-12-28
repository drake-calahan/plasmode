// PLASMODE v2 — ce que la toile montre des ordres (tâche S1-2c1 ; décisions 158 c et 161 b, c, e, i du cahier du J3) : le chemin entier d'une
// Route qu'on trace, qui attend un jeton ou qui est posée, ses jalons numérotés, le jalon refusé à sa place avec sa cause, (S1-2c3 ; 158 d,
// 164 f) le passage d'un Relier qu'on vise, qui se pousse ou qui tient, les cellules où le Cœur peut aller, le disque de Tenir, le trait de la Lame et la croix du clavier, et la bulle qui nomme ce que l'ordre ferait. ordresDans pose, tracerOrdres et
// tracerVisee tracent ; lentilles.js les appelle (le tracé sous les étiquettes, la croix et la bulle en dernier). Hors de `dessiner` : V8 a un
// budget d'intégration par fonction (S1-1d). Les objets sont repris d'une image à l'autre ; un chemin n'est refait que si ses jalons
// changent, ou toutes les dix tics (le corps pousse). (contre-épreuve de S1-2c1, D3 ; J1-21) Une Route n'alloue rien par image : ni
// fonction créée dans une autre, ni liste écrite dans une boucle, ni texte refait, et ses chemins s'écrivent dans des listes gardées.
import { versEcranDans } from './camera.js';
import { caseDe, MOBILES, pointsDe } from './ordres.js';
import { cheminRelier } from './relier.js';
import { insecable } from './textes/typographie.js';
import { bulleJalonRefuse, BULLES } from './textes/ordres.js';
import { bullePoussee } from './textes/ressenti.js';
import { conseilCoeur } from './propositions.js';
import { tronquer } from './garde.js';
import { NUMEROS, CHIFFRES, numerosDe } from './numeros.js';
import { apercuDuClic } from './passage-appel.js';
import { tracerTraitLame } from './trace-lame.js';
import { VIDE, JOUEUR, EP_NUMERO, EP_LARGEUR, EP_LIGNES, TYPES_EPINGLE, OR_ORDRE, OR_JALON, OR_NB_JALONS, OR_X1, OR_TENU, OR_SERVIE, OR_LARGEUR, COMMANDES, AA_CODE, AA_CIBLE, AA_RAISON,
  TJ_ETAT, TJ_PAS, TJ_AU_DELA, TJ_PREMIER, TJ_LARGEUR, TJ_CHEMIN, TJ_APERCU, PAS_X, PAS_Y, PAS_PAR_ENTIER, CO_X, CO_Y, CO_LARGEUR,
  PP_N, PP_FAITES, PP_PRIX, PP_PREMIER, PP_LARGEUR, PP_LIGNES, PP_APERCU } from './lecteur-trame.js';
import { TETE_JALON, RAYON_JALON, RAYON_TETE, SOMMET_EPINGLE } from './selection.js';
import { placerGoutte } from './ecarts.js';
import { appelDeFiche } from './appel-ici.js';

/** La bulle de visée : son milieu à cette distance du point visé, au-dessus (dessous près du haut), et son écart au bord de l'écran et des panneaux. */
const ECART_BULLE = 52, BORD_BULLE = 6, HAUTEUR_BULLE = 24;
/** La croix : demi-bras, trou du milieu. */
const BRAS_CROIX = 17, TROU_CROIX = 5;
const JALONS_VIDES = Object.freeze([]);

const centreDans = (camera, x, y, p) => versEcranDans(camera, 2 * x + 1, 2 * y + 1, p, 0.5);   // en entiers doublés, comme lentilles.js : rien n'est mis en boîte

const TRAVAUX = new WeakMap();
const memoChemin = () => ({ jalons: null, dizaine: -1, chemin: [], avant: -1 }), bulleNeuve = () => ({ x: 0, y: 0, l: 0, h: 0, texte: '', refus: false });
function travail(sortie) {
  let t = TRAVAUX.get(sortie);
  if (t === undefined) {
    t = {
      cellulesTrajet: new Int32Array(TJ_CHEMIN + 1), o: { echelle: 1, survol: false, jalons: [], chemins: [], poussees: [], demande: null, ici: null, disque: null, trait: null, croix: null, bulle: null, apercu: false, eclairees: null, yVise: 0.5 }, jalons: [], chemins: [], nJalons: 0, nChemins: 0, rang: -1, nPoussees: 0, poussees: Array.from({ length: PP_LIGNES }, () => ({ n: 0, faites: 0, genre: '', cote: 0.5, xs: [], ys: [] })), prix: { n: -1, prix: 0, texte: '' }, p: { x: 0.5, y: 0.5 }, esquisse: memoChemin(), attendues: [], eviter: JALONS_VIDES,
      routes: Array.from({ length: EP_LIGNES }, () => ({ ...memoChemin(), jalons: [], cle: new Int32Array(10).fill(-9) })), refus: null, texteRefus: '',
      trajet: { n: 0, genre: 'appel', xs: [], ys: [] }, disque: { x: 0.5, y: 0.5, r: 0.5 }, demande: { rang: 0, chiffre: '?', genre: 'demande', x: 0, y: 0, texte: null }, ici: { rang: 0, chiffre: '+', genre: 'ici', x: 0, y: 0, texte: null }, trait: { x0: 0.5, y0: 0.5, x1: 0.5, y1: 0.5, de: 0.5, a: 0.5, valide: true }, croix: { x: 0, y: 0 }, bulle: bulleNeuve(),
      eclairees: { n: 0, nom: '', seul: -1, dizaine: -1, marques: new Uint8Array(0), bandes: new Int16Array(0), nBandes: 0, nCorps: 0, bords: new Int16Array(0), nBords: 0, x: 0.5, y: 0.5, cote: 0.5, conseil: null },
    };
    TRAVAUX.set(sortie, t);
  }
  return t;
}
// le chemin de ces points (un tableau que l'état remplace quand il change) pour l'ordre qui les prend (`k`, ordres.js), refait toutes les dix
// tics ; un passage de Relier qui vaut encore ne se refait pas : la règle garde le sien, et le chercher coûte cinq parcours de la maille
function cheminDe(vue, memo, jalons, k) {
  const dizaine = Math.floor(vue.tic / 10);
  if (memo.jalons === jalons && memo.dizaine === dizaine) return memo.chemin;
  if (memo.jalons !== jalons || k.vaut === null || memo.chemin.length === 0 || !k.vaut(vue, memo.chemin)) k.chemin(vue, jalons, memo.chemin, memo.avant);
  memo.jalons = jalons; memo.dizaine = dizaine;
  return memo.chemin;
}
const ROUTE = pointsDe('route');
// un jalon de plus à montrer ; `texte` : la cause d'un refusé ; `chiffre` : ce que sa tête porte, '' : rien (numeros.js)
function poserJalon(t, camera, mesurer, rang, genre, x, y, texte, chiffre) {
  const p = t.p, m = t.jalons[t.nJalons] ?? (t.jalons[t.nJalons] = { rang: 0, chiffre: '', genre: '', x: 0, y: 0, texte: null, bulle: bulleNeuve() });
  centreDans(camera, x, y, p); if (genre !== 'passe' && genre !== 'vise' && genre !== 'refuse') placerGoutte(camera, x, y, p);   // (260 a, 4) le visé reste sous le doigt
  m.rang = rang; m.chiffre = chiffre; m.genre = genre; m.x = Math.round(p.x) | 0; m.y = Math.round(p.y) | 0; m.texte = texte; t.o.jalons[t.nJalons++] = m;
  if (texte !== null) poserBulle(m.bulle, t, texte, true, camera, mesurer);
}
// un chemin de plus à montrer, par ses cellules, de la `de`-ième à celle d'avant la `a`-ième
function poserChemin(t, camera, W, cellules, genre, de = 0, a = cellules === null ? 0 : cellules.length) {
  const n = a - de, p = t.p;
  if (n < 2) return;
  const c = t.chemins[t.nChemins] ?? (t.chemins[t.nChemins] = { n: 0, genre: '', rang: -1, xs: [], ys: [] });
  c.n = n; c.genre = genre; c.rang = t.rang; t.o.chemins[t.nChemins++] = c;
  for (let k = 0; k < n; k++) { const i = cellules[de + k], x = i % W; centreDans(camera, x, (i - x) / W, p); c.xs[k] = p.x; c.ys[k] = p.y; }
  tronquer(c.xs, n); tronquer(c.ys, n);
}

// (décision 230 a) Le trajet de la ligne `b` du champ 60, de la cellule du cœur de rang `r`.
function poserTrajet(t, vue, camera, b, r, S = vue.trajets) {
  const W = vue.W, l = t.cellulesTrajet, h = r * CO_LARGEUR, pas = S[b + TJ_PAS], n = Math.min(TJ_CHEMIN, pas + S[b + TJ_AU_DELA]);
  if (vue.coeurs[h + CO_X] < 0) return;
  let i = vue.coeurs[h + CO_Y] * W + vue.coeurs[h + CO_X]; l[0] = i;
  for (let k = 0; k < n; k++) { const d = (S[b + TJ_PREMIER + ((k / PAS_PAR_ENTIER) | 0)] >> (3 * (k % PAS_PAR_ENTIER))) & 7; i += PAS_Y[d] * W + PAS_X[d]; l[k + 1] = i; }
  if (n > pas) poserChemin(t, camera, W, l, 'coeurLoin', Math.min(pas, n), n + 1);
  if (pas > 0) poserChemin(t, camera, W, l, 'coeur', 0, Math.min(pas, n) + 1);
}

// (205 c) le trait de l'Appel visé (controle.js, visee.trait), par ses points à plat ; `limite` : à la limite de la portée, où il ne promet rien
function poserTrait(t, camera, l, limite) {
  const c = t.trajet, p = t.p;
  c.genre = limite ? 'limite' : 'appel'; c.n = l.length / 2; t.o.chemins[t.nChemins++] = c;
  for (let k = 0; k < c.n; k++) { centreDans(camera, l[2 * k], l[2 * k + 1], p); c.xs[k] = p.x; c.ys[k] = p.y; }
  tronquer(c.xs, c.n); tronquer(c.ys, c.n);
}

// (S1-2c3 ; 158 d, 164 f) Le passage d'un Relier posé, dont le champ 50 porte les pas : entier en pointillés tant qu'il y manque une cellule, et
// ce qui en est à ton corps en plein, de chaque bout ; ouvert, une cellule morte y fait un trou qui se voit.
function poserPassage(t, vue, camera, r, b) {
  const R = vue.ordres, m = t.routes[r], ouvert = R[b + OR_TENU] !== 0;
  let change = m.cle[0] !== -7;
  for (let k = 0; k < 8; k++) if (m.cle[2 + k] !== R[b + OR_X1 + k]) change = true;
  if (change) { m.cle[0] = -7; for (let k = 0; k < 8; k++) m.cle[2 + k] = R[b + OR_X1 + k]; m.chemin = cheminRelier(vue, r) ?? []; }
  const c = m.chemin, n = c.length;
  let plein = n > 0;
  for (let k = 0; k < n; k++) if (vue.proprio[c[k]] !== JOUEUR) plein = false;
  if (!plein) poserChemin(t, camera, vue.W, c, 'passage');
  for (let k = 0; k < n; k++) {
    if (vue.proprio[c[k]] !== JOUEUR) continue;
    const de = k; while (k < n && vue.proprio[c[k]] === JOUEUR) k++;
    poserChemin(t, camera, vue.W, c, ouvert ? 'ouvert' : 'pousse', de, k);
  }
}
// (182 c) Le chemin d'une Poussée, une marque par cellule : la ligne r du champ 56, l'aperçu ou la Poussée en cours, dont les cellules nées sont pleines
function poserPoussee(t, vue, camera, r) {
  const T = vue.cheminsPoussee, b = r * PP_LARGEUR, n = T[b + PP_N], p = t.p, W = vue.W;
  if (n === 0) return;
  const c = t.poussees[r]; t.o.poussees[t.nPoussees++] = c;
  c.n = n; c.faites = T[b + PP_FAITES]; c.genre = r === PP_APERCU ? 'apercu' : 'cours'; c.cote = camera.echelle;
  for (let k = 0; k < n; k++) { const i = T[b + PP_PREMIER + k], x = i % W; centreDans(camera, x, (i - x) / W, p); c.xs[k] = p.x; c.ys[k] = p.y; }
  tronquer(c.xs, n); tronquer(c.ys, n);
}
const marque = (M, W, H, x, y) => (x >= 0 && y >= 0 && x < W && y < H ? M[y * W + x] : 0), marquee = (M, W, H, x, y) => marque(M, W, H, x, y) === 1;
// (161 b) Les cellules où l'ordre `nom` peut aller : leurs bandes (trois nombres : y, x de début, x de fin exclue) et leurs bords (quatre : les deux
// coins), refaites toutes les dix tics, comme les chemins (le corps pousse) ; `seul` : du seul cœur de ce rang
function refaireEclairees(E, vue, nom, seul, dizaine) {
  const { W, H, N } = vue;
  if (E.marques.length !== N) { E.marques = new Uint8Array(N); E.bandes = new Int16Array(3 * N); E.bords = new Int16Array(16 * N); }   // la place du pire : rien ne s'alloue ensuite
  E.nom = nom; E.seul = seul; E.dizaine = dizaine; E.n = caseDe(nom).eclaire(vue, E.marques, seul); E.conseil = nom === 'coeur' ? conseilCoeur(vue, seul, undefined, MOBILES) : null;
  const M = E.marques, B = E.bandes, S = E.bords;
  let b = 0, s = 0;
  // (décision 230 a) ton corps d'abord (1), puis le sol qu'un passage y relie (2), d'une lueur plus faible ; le bord fait le tour de ton corps, les murs celui du sol
  for (let v = 1; v <= 2; v++) { for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (marque(M, W, H, x, y) === v) { const de = x; while (marque(M, W, H, x, y) === v) x++; B[b++] = y; B[b++] = de; B[b++] = x; } if (v === 1) E.nCorps = b; }
  for (let y = 0; y <= H; y++) for (let x = 0; x < W; x++) if (marquee(M, W, H, x, y) !== marquee(M, W, H, x, y - 1)) { const de = x; while (x < W && marquee(M, W, H, x, y) !== marquee(M, W, H, x, y - 1)) x++; S[s++] = de; S[s++] = y; S[s++] = x; S[s++] = y; }
  for (let x = 0; x <= W; x++) for (let y = 0; y < H; y++) if (marquee(M, W, H, x, y) !== marquee(M, W, H, x - 1, y)) { const de = y; while (y < H && marquee(M, W, H, x, y) !== marquee(M, W, H, x - 1, y)) y++; S[s++] = x; S[s++] = de; S[s++] = x; S[s++] = y; }
  E.nBandes = b; E.nBords = s;
}
// À chaque dessin, la place du coin de la carte seulement : le reste est à part, sinon l'optimiseur n'y fond plus versEcranDans et chaque dessin alloue (ecran-allocations, lot T3-1)
function eclairer(t, vue, camera, nom, seul) {
  const E = t.eclairees, dizaine = Math.floor(vue.tic / 10), p = t.p;
  if (E.nom !== nom || E.seul !== seul || E.dizaine !== dizaine || E.marques.length !== vue.N) refaireEclairees(E, vue, nom, seul, dizaine);
  versEcranDans(camera, 0, 0, p, 0.5); E.x = p.x; E.y = p.y; E.cote = camera.echelle;
  return E;
}

// La part (px²) de la bulle de milieu (x, y) que les panneaux `t.eviter` couvrent.
function couverte(t, x, y, l, h) {
  const Q = t.eviter;
  let aire = 0;
  for (let k = 0; k < Q.length; k++) {
    const q = Q[k], lx = Math.min(x + l / 2, q.x + q.l) - Math.max(x - l / 2, q.x), ly = Math.min(y + h / 2, q.y + q.h) - Math.max(y - h / 2, q.y);
    if (lx > 0 && ly > 0) aire += lx * ly;
  }
  return Math.ceil(aire) | 0;
}
// Le milieu le plus proche de x, entre `min` et `max`, où la bulle à la hauteur y sort des panneaux qui la couvrent ; x sans lui.
function ecarter(t, x, y, l, h, min, max) {
  const Q = t.eviter;
  let mieux = x, aire = couverte(t, x, y, l, h), loin = 0;
  for (let k = 0; k < Q.length && aire > 0; k++) for (let c = 0; c < 2; c++) {
    const q = Q[k], b = (c === 0 ? Math.floor(q.x - BORD_BULLE - l / 2) : Math.ceil(q.x + q.l + BORD_BULLE + l / 2)) | 0;
    if (b < min || b > max) continue;
    const a = couverte(t, b, y, l, h), e = Math.abs(b - x) | 0;
    if (a < aire || (a === aire && mieux !== x && e < loin)) { mieux = b; aire = a; loin = e; }
  }
  return mieux;
}
// La plaque d'un mot au droit du point `t.p`, dans l'écran et hors des panneaux (un mot dessous ne se lit pas) : au-dessus, dessous près du
// haut ; couverte, elle glisse de côté, le point restant à son droit ; sinon elle passe de l'autre côté ; sinon la place la moins couverte.
// `depuis` : l'ordonnée du point d'où vient le chemin montré ; au-dessus, la bulle passe dessous, et ne cache pas le passage qu'elle nomme.
function poserBulle(B, t, texte, refus, camera, mesurer, depuis = Infinity) {
  const e = t.o.echelle, p = t.p, h = Math.round(HAUTEUR_BULLE * e) | 0, l = Math.ceil(mesurer(texte) + 12 * e) | 0, m = BORD_BULLE, H = camera.hauteurEcran, L = camera.largeurEcran;
  const px = Math.round(p.x) | 0, py = Math.round(p.y) | 0, pas = Math.round(ECART_BULLE * e) | 0, bas = Math.ceil(h / 2 + m) | 0, haut = Math.floor(H - h / 2 - m) | 0;
  const g = Math.ceil(l / 2 + m) | 0, dr = Math.max(g, Math.floor(L - l / 2 - m)) | 0, x0 = Math.min(Math.max(px, g), dr) | 0;
  const min = Math.max(g, Math.floor(px - l / 2 - m)) | 0, max = Math.min(dr, Math.ceil(px + l / 2 + m)) | 0, dessus = py - pas >= bas && !(depuis < py && py + pas <= haut);
  B.l = l; B.h = h; B.texte = texte; B.refus = refus;
  let aire = -1;
  for (let k = 0; k < 2 && aire !== 0; k++) {
    let y = (dessus ? py - pas : py + pas) | 0;
    if (k === 1) { y = 2 * py - y | 0; if (y < bas || y > haut) break; }
    y = Math.min(Math.max(y, bas), haut) | 0;
    const x = ecarter(t, x0, y, l, h, min, max), a = couverte(t, x, y, l, h);
    if (aire < 0 || a < aire) { aire = a; B.x = x; B.y = y; }
  }
}

const coupent = (a, b) => Math.abs(a.x - b.x) < (a.l + b.l) / 2 && Math.abs(a.y - b.y) < (a.h + b.h) / 2;
/**
 * (161 i) La bulle de visée de `o` (ordresDans) ne couvre pas l'étiquette `E` de l'objectif, posée après elle : elle passe de l'autre côté du
 * point visé, s'il y a la place, hors des panneaux `eviter`. À appeler une fois les étiquettes placées.
 */
export function cederBulle(o, E, camera, eviter = JALONS_VIDES) {
  const B = o.bulle;
  if (B === null || E.cachee || !coupent(B, E)) return;
  const y = B.y, yp = o.yVise; B.y = Math.round(2 * yp - y) | 0;
  if (B.y - B.h / 2 < BORD_BULLE || B.y + B.h / 2 > camera.hauteurEcran - BORD_BULLE || coupent(B, E) || sousPanneau(B, eviter)) B.y = y;
}
/**
 * (161 i, S1-2c3) Ni sous l'anneau et la plaque d'une menace (`M` : scene().menaces, leurs `zone`), tracés sur une toile au-dessus de la sienne :
 * viser le bras que le scalpel va couper est le geste que l'écran propose. Elle se pose contre la zone, du côté du point visé le plus proche.
 */
export function cederMenaces(o, M, E, camera, eviter = JALONS_VIDES) {
  const B = o.bulle;
  if (B === null) return;
  for (let k = 0; k < M.length; k++) {
    const Z = M[k].zone, y = B.y;
    if (!coupent(B, Z)) continue;
    // jamais plus près du point visé qu'ailleurs : elle couvrirait la goutte de son bras et le bout du passage
    const pas = Math.round(ECART_BULLE * o.echelle) | 0, dessus = Math.min(Math.floor(Z.y - (Z.h + B.h) / 2 - BORD_BULLE), Math.round(o.yVise) - pas) | 0, dessous = Math.max(Math.ceil(Z.y + (Z.h + B.h) / 2 + BORD_BULLE), Math.round(o.yVise) + pas) | 0, premier = o.yVise - dessus <= dessous - o.yVise;
    B.y = premier ? dessus : dessous; if (libre(B, E, camera, eviter)) continue;
    B.y = premier ? dessous : dessus; if (!libre(B, E, camera, eviter)) B.y = y;
  }
}
const libre = (B, E, camera, eviter) => B.y - B.h / 2 >= BORD_BULLE && B.y + B.h / 2 <= camera.hauteurEcran - BORD_BULLE && (E === null || E.cachee || !coupent(B, E)) && !sousPanneau(B, eviter);
export function sousPanneau(B, Q) {
  for (let k = 0; k < Q.length; k++) { const q = Q[k]; if (Math.abs(2 * (B.x - q.x) - q.l) < B.l + q.l && Math.abs(2 * (B.y - q.y) - q.h) < B.h + q.h) return true; }
  return false;
}

/** (Décision 211) Le bout du doigt, son rayon (px) : le mot du ruban se met à côté, jamais dessous. */
const RAYON_DOIGT = 22;
// (décision 235) le mot de la Lame, barré au-dessus du doigt : contre son trait, à ECART_TRAIT px, au-dessus puis au-dessous, de son milieu vers le bout d'où il part ; puis au-delà de ce bout. Hors du
// doigt, de l'écran et de ce que tient `eviter` ; faux, sans place, et `B` ne vaut rien
const ECART_TRAIT = 8;
function contreLeTrait(B, r, largeur, hauteur, eviter) {
  for (let k = 0; k < 7; k++) if (contre(B, r, k < 6 ? 0.5 - 0.25 * (k >> 1) : 0, k < 6 ? 1 - 2 * (k % 2) : 0, largeur, hauteur) && Math.hypot(Math.max(0, Math.abs(r.x1 - B.x) - B.l / 2), Math.max(0, Math.abs(r.y1 - B.y) - B.h / 2)) >= RAYON_DOIGT && !sousPanneau(B, eviter)) return true;
  return false;
}
// `B` contre ce trait, à la hauteur de sa `part` : au-dessus (`cote` 1), au-dessous (-1), ou au-delà de ce bout-là (0) ; faux hors de l'écran. De côté, le mot s'écarte du trait de ce qu'il tient en
// travers ; au bout, de ce qu'il tient en long
function contre(B, { x0, y0, x1, y1 }, part, cote, largeur, hauteur) {
  const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy); if (!(l > 0)) return false; const u = dx / l, w = dy / l, c = u < 0 ? cote : -cote, bout = part > 0.5 ? 1 : -1, m = 4;
  const ex = cote !== 0 ? c * -w : bout * u, ey = cote !== 0 ? c * u : bout * w, d = ECART_TRAIT + Math.abs(ex) * B.l / 2 + Math.abs(ey) * B.h / 2;
  B.x = x0 + dx * part + ex * d; B.y = y0 + dy * part + ey * d;
  return B.x - B.l / 2 >= m && B.x + B.l / 2 <= largeur - m && B.y - B.h / 2 >= m && B.y + B.h / 2 <= hauteur - m;
}
// Le trait passe-t-il à moins d'ECART_TRAIT px de `B` ?
function touche(B, { x0, y0, x1, y1 }) {
  let de = 0, a = 1;
  for (let k = 0; k < 2; k++) {
    const p = k === 0 ? x0 : y0, d = k === 0 ? x1 - x0 : y1 - y0, demi = (k === 0 ? B.l : B.h) / 2 + ECART_TRAIT, bas = (k === 0 ? B.x : B.y) - demi, haut = bas + 2 * demi;
    if (d === 0) { if (p <= bas || p >= haut) return false; continue; }
    const u = (bas - p) / d, v = (haut - p) / d; de = Math.max(de, Math.min(u, v)); a = Math.min(a, Math.max(u, v)); if (de >= a) return false;
  }
  return true;
}
// (236 c) `B`, posé par contre(), rapproché du trait tant qu'il ne le touche pas : une phrase large, à côté d'un trait penché, en était à 80 px ; faux s'il sort de l'écran
function rapprocher(B, r, part, largeur, hauteur) {
  const px = r.x0 + (r.x1 - r.x0) * part, py = r.y0 + (r.y1 - r.y0) * part, ex = B.x - px, ey = B.y - py, m = 4; let de = 0, a = 1;
  for (let k = 0; k < 8; k++) { const q = (de + a) / 2; B.x = px + ex * q; B.y = py + ey * q; if (touche(B, r)) de = q; else a = q; }
  B.x = px + ex * a; B.y = py + ey * a; return B.x - B.l / 2 >= m && B.x + B.l / 2 <= largeur - m && B.y - B.h / 2 >= m && B.y + B.h / 2 <= hauteur - m;
}
// (part, côté) : du milieu vers les bouts, au-dessus puis au-dessous ; au-delà d'un bout, puis de l'autre
const PLACES_MOT = Object.freeze([[0.5, 1], [0.5, -1], [0.25, 1], [0.25, -1], [0.75, 1], [0.75, -1], [0, 1], [0, -1], [1, 1], [1, -1], [0, 0], [1, 0]]);
// Les douze d'après : au-dessus du bout du haut, au-dessous de celui du bas, à gauche, à droite ; chaque fois au milieu, puis calé par un bord sur ce bout. Faux hors de l'écran
const AUTOUR = 12, LOIN_TRAIT = 72, TOURS = 8;
function caler(B, { x0, y0, x1, y1 }, k, ecart, largeur, hauteur) {
  const cote = (k / 3) | 0, cale = k % 3 === 0 ? 0 : k % 3 === 1 ? 1 : -1, debout = cote < 2, sens = cote % 2 === 0 ? -1 : 1, m = 4;
  const un = debout ? (y0 - y1) * sens >= 0 : (x0 - x1) * sens >= 0, x = un ? x0 : x1, y = un ? y0 : y1;
  B.x = x + (debout ? cale * (B.l / 2 - ECART_TRAIT) : sens * (B.l / 2 + ecart)); B.y = y + (debout ? sens * (B.h / 2 + ecart) : cale * (B.h / 2 - ECART_TRAIT));
  return B.x - B.l / 2 >= m && B.x + B.l / 2 <= largeur - m && B.y - B.h / 2 >= m && B.y + B.h / 2 <= hauteur - m;
}
/**
 * (Décision 236 c) La place de « Coupe ici » contre le trait `r` que l'écran propose ({ x0, y0, x1, y1 }, px), son centre, dans `B` (l et h donnés) : à ECART_TRAIT px de lui, hors de l'écran jamais, hors de
 * ce que tient `eviter`. Rend son rang, ou -1 : aucune place, rien ne s'écrit (227 : un mot ne se fait jamais barrer). `rang` : celui de l'image d'avant, gardé tant qu'il est libre.
 * `loin` : au milieu des signes d'un combat, contre lui rien n'est libre ; de plus en plus loin, à LOIN_TRAIT px au plus, et un fil l'y tient (lentilles.js, motDuTrait).
 */
export function poserMotTrait(B, r, largeur, hauteur, eviter = JALONS_VIDES, rang = -1, loin = false) {
  if (r.x0 === r.x1 && r.y0 === r.y1) return -1;
  if (loin) {
    for (let k = rang >= 0 ? -1 : 0; k < TOURS * AUTOUR; k++) { const q = k < 0 ? rang : k; if (caler(B, r, q % AUTOUR, ECART_TRAIT + ((q / AUTOUR | 0) + 1) * (LOIN_TRAIT - ECART_TRAIT) / TOURS, largeur, hauteur) && !sousPanneau(B, eviter)) return q; }
    return -1;
  }
  for (let k = rang >= 0 ? -1 : 0; k < PLACES_MOT.length + AUTOUR; k++) {
    const q = k < 0 ? rang : k; let libre;
    if (q >= PLACES_MOT.length) libre = caler(B, r, q - PLACES_MOT.length, ECART_TRAIT, largeur, hauteur);
    else { const [part, cote] = PLACES_MOT[q]; contre(B, r, part, cote, largeur, hauteur); libre = rapprocher(B, r, part, largeur, hauteur); }
    if (libre && !sousPanneau(B, eviter)) return q;
  }
  return -1;
}
/**
 * (Décision 211, au doigt) La place du mot d'un ruban, son centre, dans `B` ({ x, y, l, h }, l et h donnés) : `haut` px au-dessus du doigt (x1, y1) ; si un panneau ou une ligne de l'écran (`eviter`)
 * l'y couvre, à côté du doigt, du côté où il va (il vient de x0), puis de l'autre, puis dessous ; nulle part de libre, au-dessus. Forme d'avant : toujours au-dessus, sous la ligne « Aucun Appel : … ».
 */
export function poserRuban(B, r, haut, largeur, hauteur, eviter = JALONS_VIDES) {
  const { x0, x1, y1 } = r;
  const m = 4, borner = x => Math.min(Math.max(x, B.l / 2 + m), largeur - B.l / 2 - m), sens = x1 < x0 ? -1 : 1, cote = RAYON_DOIGT + m + B.l / 2, y = Math.max(y1 - haut, B.h / 2 + m);
  B.x = borner(x1); B.y = y; if (!sousPanneau(B, eviter)) return B;
  if (r.genre === 'lame' && contreLeTrait(B, r, largeur, hauteur, eviter)) return B;
  B.y = Math.min(Math.max(y1, B.h / 2 + m), hauteur - B.h / 2 - m);
  for (let k = 0; k < 2; k++) { B.x = x1 + (k === 0 ? sens : -sens) * cote; if (B.x === borner(B.x) && !sousPanneau(B, eviter)) return B; }
  B.x = borner(x1); B.y = y1 + RAYON_DOIGT + m + B.h / 2; if (B.y + B.h / 2 + m <= hauteur && !sousPanneau(B, eviter)) return B;
  // (227) un signe passe là : de côté, au-dessus puis au-dessous du doigt, puis deux fois plus haut
  for (let k = 0; k < 6; k++) { B.x = x1 + (k % 2 === 0 ? sens : -sens) * (k < 4 ? cote : 0); B.y = k < 2 ? y : k < 4 ? y1 + RAYON_DOIGT + m + B.h / 2 : y - (k - 3) * (B.h + m); if (B.x === borner(B.x) && B.y - B.h / 2 >= m && B.y + B.h / 2 + m <= hauteur && !sousPanneau(B, eviter)) return B; }
  B.x = borner(x1);
  B.y = y; return B;
}

/**
 * (161 b, c, e) Les ordres de la vue et de l'état du contrôle, en px de l'écran : `{ jalons: [{ rang, chiffre, genre, x, y, texte }], chemins: [{ n,
 * genre, rang (la ligne de son épingle, −1 sans elle), xs, ys }], demande: { x, y }, disque: { x, y, r }, trait: { x0, y0, x1, y1 }, croix: { x, y }, eclairees: { n, bandes, nBandes, bords, nBords, x, y, cote }, bulle: { x, y, l, h, texte, refus }, apercu }` (null : rien à
 * montrer). Le genre d'un jalon : 'pose' (l'esquisse), 'vise' (le suivant, sous la souris ou la croix), 'refuse' (`texte` : sa cause),
 * 'attendu' (la Route partie, que la trame ne montre pas encore) ; d'une Route posée (champ 50) : 'passe', 'courant', 'suite'. Celui d'un
 * chemin : 'coeur' et 'coeurLoin' (décision 230 a : le trajet du cœur qu'on va envoyer, dans ton corps et au-delà), 'esquisse', 'appel' (205 c : le passage de l'Appel visé), 'limite' (le même, à la limite de ta portée), 'refusee' (le passage qu'un Relier refusé prendrait), 'attendue', 'route', 'attente' (posée, aucune cellule ne la sert
 * encore) ; (182 c) `poussees: [{ n, faites, genre, cote, xs, ys }]`, le chemin d'une Poussée par ses cellules, 'apercu' ou 'cours' ; d'un Relier posé : 'passage' (ce qui reste à pousser), 'pousse' (ce qui l'est), 'ouvert' (ce qui tient). `mesurer` : la largeur d'un texte ; `echelle` : celle de l'écran ; `eviter` :
 * les places `{ x, y, l, h }` des panneaux et des boutons, que les bulles évitent. (164 h) `demande` : où ira l'ordre qui attend la réponse à
 * « Remplacer quelle épingle ? » (une Route montre déjà son esquisse). (T2b-25) `ici` : où ira [Appel ici] de la fiche ouverte, même forme, null sans lui. (T2b-14) `apercu` : la bulle est celle d'un aperçu ouvert, le prix d'une Poussée ou la place du cœur, ou (249 b) celle de la feuille d'une croix ; les signes la lui laissent (signes.js). Repris de `sortie`.
 */
export function ordresDans(sortie, vue, etat, camera, mesurer, echelle = 1, eviter = JALONS_VIDES) {
  const t = travail(sortie), o = t.o; o.echelle = echelle; t.eviter = eviter;
  const p = t.p, v = apercuDuClic(etat.visee) === null ? etat.visee ?? null : null, J = etat.jalons ?? JALONS_VIDES, q = etat.question ?? null, W = vue.W;
  t.nJalons = 0; t.nChemins = 0; t.nPoussees = 0;
  const numeros = numerosDe(vue, etat);   // (199 d) une seule numérotation par image (numeros.js)
  o.survol = v !== null && v.survol === true;   // (211 a) le passage d'une rupture, sous la souris : aucun mot de la carte ne lui cède (lentilles.js)
  // les Routes posées : le chemin du corps au dernier jalon par ceux qui restent
  const E = vue.epingles, R = vue.ordres;
  if (R !== undefined) for (let r = 0; r < EP_LIGNES; r++) {
    const b = r * OR_LARGEUR, courant = R[b + OR_JALON], n = R[b + OR_NB_JALONS];
    if (E[r * EP_LARGEUR + EP_NUMERO] === VIDE || !(n > 0)) continue;
    t.rang = r;   // (226 b) le chemin de cette épingle, que sa feuille garde visible (vue-feuille.js)
    if (R[b + OR_ORDRE] === TYPES_EPINGLE.relier) { poserPassage(t, vue, camera, r, b); continue; }
    if (R[b + OR_ORDRE] !== TYPES_EPINGLE.route) continue;
    const m = t.routes[r];
    let change = m.cle[0] !== courant || m.cle[1] !== n;
    for (let k = 0; k < 8; k++) if (m.cle[2 + k] !== R[b + OR_X1 + k]) change = true;
    if (change) {
      m.cle[0] = courant; m.cle[1] = n; for (let k = 0; k < 8; k++) m.cle[2 + k] = R[b + OR_X1 + k];
      m.jalons = []; for (let k = Math.max(1, courant); k <= n; k++) m.jalons.push([R[b + OR_X1 + 2 * k - 2], R[b + OR_X1 + 2 * k - 1]]);
      m.avant = courant > 1 ? R[b + OR_X1 + 2 * courant - 3] * W + R[b + OR_X1 + 2 * courant - 4] : -1;   // (T2b-11) son trait part du bras qui a passé le jalon d'avant
      m.dizaine = -1;
    }
    poserChemin(t, camera, W, cheminDe(vue, m, m.jalons, ROUTE), R[b + OR_SERVIE] === 0 ? 'attente' : 'route');
    for (let k = 1; k <= n; k++) poserJalon(t, camera, mesurer, k, k < courant ? 'passe' : k === courant ? 'courant' : 'suite', R[b + OR_X1 + 2 * k - 2], R[b + OR_X1 + 2 * k - 1], null,
      numeros === NUMEROS.jalons ? CHIFFRES[k] : numeros === NUMEROS.epingles && k === courant ? CHIFFRES[r + 1] : '');
  }
  t.rang = -1;
  // les Routes et les Relier partis que la trame ne montre pas encore
  const A = etat.attendus ?? JALONS_VIDES;
  let na = 0;
  for (let a = 0; a < A.length; a++) {
    const js = A[a].jalons;
    if (js === undefined) continue;
    poserChemin(t, camera, W, cheminDe(vue, t.attendues[na] ?? (t.attendues[na] = memoChemin()), js, pointsDe(A[a].ordre)), 'attendue'); na++;
    for (let k = 0; k < js.length; k++) poserJalon(t, camera, mesurer, k + 1, 'attendu', js[k][0], js[k][1], null, numeros === NUMEROS.aucun ? CHIFFRES[k + 1] : '');
  }
  // l'esquisse : jusqu'au point visé, sinon jusqu'au dernier jalon ; et celle dont la question attend une épingle à remplacer
  // (S1-2c3, décision 161 d) un glisser d'un bras à l'autre montre les deux bras et le passage, comme les deux touchers de [Relier] : `depart`
  const k0 = pointsDe(etat.arme), enQuestion = q !== null && Array.isArray(q.jalons), direct = k0 === null && v !== null && (v.depart ?? null) !== null, k = k0 ?? (direct ? pointsDe(v.nom) : enQuestion ? pointsDe(q.ordre) : null);
  const js = k0 !== null ? J : direct ? v.depart : enQuestion ? q.jalons : JALONS_VIDES, refus = etat.jalonRefuse ?? null, vise = direct || (k0 !== null && v !== null && v.nom === etat.arme) ? v : null;
  if (vise !== null && vise.chemin !== null) poserChemin(t, camera, W, vise.chemin, vise.refus && k.corps ? 'refusee' : 'esquisse'); else if (js.length > 0) poserChemin(t, camera, W, cheminDe(vue, t.esquisse, js, k), 'esquisse');
  for (let n = 0; n < js.length; n++) poserJalon(t, camera, mesurer, n + 1, 'pose', js[n][0], js[n][1], null, numeros === NUMEROS.esquisse ? CHIFFRES[n + 1] : '');
  if (k0 !== null && refus !== null) {
    if (t.refus !== refus) { t.refus = refus; t.texteRefus = bulleJalonRefuse(refus.rang, refus.cause); }
    poserJalon(t, camera, mesurer, refus.rang, 'refuse', refus.x, refus.y, t.texteRefus, CHIFFRES[refus.rang]);
  }
  // (240 c) un ordre refusé entre deux bras montre les deux : « ces deux bras » sont ceux qu'on a touchés, pas toujours ceux qu'on visait. Avant, le premier seul
  else if (vise !== null && vise.refus && k.corps && js.length > 0 && vue.proprio[vise.y * W + vise.x] === JOUEUR) poserJalon(t, camera, mesurer, js.length + 1, 'refuse', vise.x, vise.y, null, CHIFFRES[js.length + 1]);
  const vers = v !== null && !etat.ruban ? v.trait ?? null : null;   // (205 c) au glisser, le ruban le porte
  if (vers !== null) poserTrait(t, camera, vers, v.limite === true);
  if (vise !== null && !vise.refus && !vise.envoi) poserJalon(t, camera, mesurer, js.length + 1, 'vise', vise.x, vise.y, null, numeros === NUMEROS.esquisse ? CHIFFRES[js.length + 1] : '');
  if (vue.cheminsPoussee !== undefined) for (let r = 0; r < PP_LIGNES; r++) poserPoussee(t, vue, camera, r);
  // (décision 230 a) le trajet entier du cœur qu'on va envoyer : plein dans ton corps, en tirets là où il n'est pas encore
  const avantCoeur = t.nChemins, deCoeur = etat.feuille ?? null, S = vue.trajets, s0 = TJ_APERCU * TJ_LARGEUR;
  if (deCoeur !== null && deCoeur.genre === 'coeur' && v === null && S !== undefined && S[s0 + TJ_ETAT] !== 0) poserTrajet(t, vue, camera, s0, deCoeur.rang | 0);
  // (décision 254 b 4) et celui qu'on vient d'y envoyer, le temps arrêté : la trame ne le montrera qu'au tic suivant
  const parti = v === null && t.nChemins === avantCoeur && (etat.envoye?.trajet ?? null) !== null ? etat.envoye : null; if (parti !== null) poserTrajet(t, vue, camera, 0, parti.rang, parti.trajet);
  tronquer(o.jalons, t.nJalons); tronquer(o.chemins, t.nChemins); tronquer(o.poussees, t.nPoussees);
  o.demande = null;
  if (q !== null && !Array.isArray(q.jalons)) { placerGoutte(camera, q.x, q.y, centreDans(camera, q.x, q.y, p)); o.demande = t.demande; o.demande.x = Math.round(p.x) | 0; o.demande.y = Math.round(p.y) | 0; }
  // (T2b-25) là où ira [Appel ici] de la fiche ouverte : la goutte de l'Appel qui n'est pas encore donné, en tirets ; sous un aperçu, ses boutons sont cachés, elle aussi
  o.ici = null; const ici = q === null && (etat.fantome ?? null) === null && (etat.feuille ?? null) !== null ? appelDeFiche(vue, etat.feuille) : null;
  if (ici !== null && ici.cible !== null && ici.cible.coeur !== true) { placerGoutte(camera, ici.cible.x, ici.cible.y, centreDans(camera, ici.cible.x, ici.cible.y, p)); o.ici = t.ici; o.ici.x = Math.round(p.x) | 0; o.ici.y = Math.round(p.y) | 0; }
  // (161 b) les cellules où le Cœur armé peut aller, ou celui dont la feuille attend la destination ([Déplacer le cœur])
  const f = etat.feuille ?? null, duCoeur = f !== null && f.genre === 'coeur', attend = duCoeur && f.cible === 'attente', nom = attend ? 'coeur' : etat.arme ?? null;
  o.eclairees = nom !== null && caseDe(nom)?.eclaire ? eclairer(t, vue, camera, nom, attend ? f.rang : -1) : null;
  // le disque de Tenir (celui de l'épingle posée, S1-1b) ; pendant un glisser, celui du ruban est déjà dans les zones de la scène
  o.disque = null;
  if (v !== null && v.disque > 0 && !etat.ruban) { centreDans(camera, v.x, v.y, p); o.disque = t.disque; o.disque.x = p.x; o.disque.y = p.y; o.disque.r = (v.disque + 0.5) * camera.echelle; }
  // la croix du clavier, et le trait de la Lame dont elle a posé un bout
  o.croix = null; o.trait = null;
  const c = etat.croix ?? null, bout = etat.boutTrait ?? null;
  if (c !== null) { centreDans(camera, c.x, c.y, p); o.croix = t.croix; o.croix.x = Math.round(p.x) | 0; o.croix.y = Math.round(p.y) | 0; }
  if (c !== null && bout !== null) { o.trait = t.trait; o.trait.x1 = p.x; o.trait.y1 = p.y; centreDans(camera, bout.x, bout.y, p); o.trait.x0 = p.x; o.trait.y0 = p.y; o.trait.de = bout.de ?? 0; o.trait.a = bout.a ?? 1; o.trait.valide = bout.valide ?? true; }
  // la bulle, au-dessus du point visé ; un glisser la porte déjà au bout de son ruban ; un jalon refusé porte déjà sa cause
  o.bulle = null; o.apercu = false;
  if (v !== null && !etat.ruban && !(refus !== null && v.refus && v.x === refus.x && v.y === refus.y)) {
    let depuis = Infinity;
    if (vise !== null && k.corps && js.length > 0) { const d = js[js.length - 1]; centreDans(camera, d[0], d[1], p); depuis = p.y; }
    if (vers !== null) { centreDans(camera, vers[vers.length - 4], vers[vers.length - 3], p); depuis = p.y; }
    centreDans(camera, v.x, v.y, p);
    poserBulle(t.bulle, t, v.mot, v.refus === true, camera, mesurer, depuis); o.bulle = t.bulle; o.apercu = f !== null && f.genre === 'rupture'; o.yVise = p.y;   // (249 b, 227) la feuille d'une croix ouverte, sa bulle reste : un signe ne barre pas « l'Appel 1 »
  }
  // (S1-2c3 ; 161 b) l'aperçu d'un déplacement du cœur, permis : où il ira, jusqu'à [Confirmer] (la feuille n'en disait que les pas et le prix)
  const P = vue.apercuActe;
  if (duCoeur && v === null && P !== undefined && P[AA_CODE] === COMMANDES.deplacerCoeur && P[AA_RAISON] === 0 && P[AA_CIBLE] >= 0) {
    const i = P[AA_CIBLE], x = i % W; centreDans(camera, x, (i - x) / W, p);
    o.demande = t.demande; o.demande.x = Math.round(p.x) | 0; o.demande.y = Math.round(p.y) | 0;
    poserBulle(t.bulle, t, BULLES.coeurIci, false, camera, mesurer); o.bulle = t.bulle; o.apercu = true; o.yVise = p.y;
  }
  if (parti !== null) {
    centreDans(camera, parti.x, parti.y, p); o.demande = t.demande; o.demande.x = Math.round(p.x) | 0; o.demande.y = Math.round(p.y) | 0;
    poserBulle(t.bulle, t, BULLES.coeurIci, false, camera, mesurer); o.bulle = t.bulle; o.apercu = true; o.yVise = p.y;
  }
  // (décision 191 a) le Cœur armé, ou sa feuille qui attend la destination : l'endroit où l'envoyer s'il a faim ; la bulle d'une visée passe devant la sienne
  const Q = o.eclairees === null ? null : o.eclairees.conseil;
  if (Q !== null) {
    centreDans(camera, Q.x, Q.y, p);
    o.demande = t.demande; o.demande.x = Math.round(p.x) | 0; o.demande.y = Math.round(p.y) | 0;
    if (v === null) { poserBulle(t.bulle, t, etat.coeurCourt === true ? BULLES.coeurIci : BULLES.coeurConseil, false, camera, mesurer); o.bulle = t.bulle; o.yVise = p.y; }
  }
  // (182 c) le prix du chemin de l'aperçu, au bout du chemin
  const A1 = PP_APERCU * PP_LARGEUR, T = vue.cheminsPoussee;
  if (v === null && T !== undefined && T[A1 + PP_N] > 0) {
    const n = T[A1 + PP_N], q1 = t.prix, i = T[A1 + PP_PREMIER + n - 1], x = i % W; centreDans(camera, x, (i - x) / W, p);
    if (q1.n !== n || q1.prix !== T[A1 + PP_PRIX]) { q1.n = n; q1.prix = T[A1 + PP_PRIX]; q1.texte = bullePoussee(n, n * q1.prix / 1000); }
    poserBulle(t.bulle, t, q1.texte, false, camera, mesurer); o.bulle = t.bulle; o.apercu = true; o.yVise = p.y;
  }
  return o;
}
/** (Décision 211 a) L'aperçu `v` d'un clic (apercuDuClic) : `{ chemins, bulle }`, les formes d'ordresDans, son trait et son mot, null sans l'un ou l'autre. `scene` : la dernière de lentilles.js, ou null. */
export function apercuDans(sortie, v, scene, camera, mesurer, echelle = 1, eviter = JALONS_VIDES) {
  const t = travail(sortie), o = t.o, p = t.p, l = v.trait; o.echelle = echelle; t.eviter = eviter; t.nChemins = 0; o.bulle = null;
  if (l !== null) poserTrait(t, camera, l, v.limite === true);
  tronquer(o.chemins, t.nChemins);
  if (v.mot === null) return o;
  let depuis = Infinity;
  if (l !== null) { centreDans(camera, l[l.length - 4], l[l.length - 3], p); depuis = p.y; }
  centreDans(camera, v.x, v.y, p); t.eviter = autour(t, scene, eviter); poserBulle(t.bulle, t, v.mot, v.refus === true, camera, mesurer, depuis); o.bulle = t.bulle; o.yVise = p.y;
  if (t.eviter !== eviter && sousPanneau(t.bulle, eviter)) { t.eviter = eviter; poserBulle(t.bulle, t, v.mot, v.refus === true, camera, mesurer, depuis); }   // un panneau la cacherait : il passe avant
  const E = scene?.objectif ? scene.objectif.etiquette : null;
  if (E !== null) cederBulle(o, E, camera, eviter);
  if (scene?.menaces) cederMenaces(o, scene.menaces, E, camera, eviter);
  return o;
}

// (211-3) Ce que le mot de l'aperçu ne couvre pas : les panneaux, puis, s'il a une autre place, les épingles posées ou qui partent et les cœurs de la scène
function autour(t, scene, eviter) {
  if (scene === null) return eviter;
  const Q = t.autour ??= [], e = scene.epingles, a = scene.attendus, c = scene.coeurs; let n = 0;
  for (let k = 0; k < eviter.length; k++) { const q = eviter[k]; n = boite(Q, n, q.x, q.y, q.l, q.h); }
  for (let k = 0; k < e.length; k++) n = boite(Q, n, e[k].x - RAYON_TETE, e[k].y - SOMMET_EPINGLE, 2 * RAYON_TETE, SOMMET_EPINGLE);
  for (let k = 0; k < a.length; k++) n = boite(Q, n, a[k].x - RAYON_TETE, a[k].y - SOMMET_EPINGLE, 2 * RAYON_TETE, SOMMET_EPINGLE);
  for (let k = 0; k < c.length; k++) n = boite(Q, n, c[k].x - c[k].r, c[k].y - c[k].r, 2 * c[k].r, 2 * c[k].r);
  tronquer(Q, n);
  return Q;
}
function boite(Q, n, x, y, l, h) { const q = Q[n] ?? (Q[n] = { x: 0.5, y: 0.5, l: 0.5, h: 0.5 }); q.x = x; q.y = y; q.l = l; q.h = h; return n + 1; }

const COULEURS = Object.freeze({ ordre: '#ffd27a', refus: '#ff9a86', limite: 'rgba(240, 232, 205, 0.6)', noir: 'rgba(10, 9, 7, 0.8)', encre: '#1b1203', fond: 'rgba(20, 17, 11, 0.94)', texte: '#f1ead6', croix: '#ffffff', voile: 'rgba(255, 210, 122, 0.12)', lueur: 'rgba(255, 210, 122, 0.30)', lueurSol: 'rgba(255, 210, 122, 0.12)' });
const PLEIN = [], ESQUISSE = [2, 7], ATTENDUE = [9, 6], TIRETS_JALON = [4, 3], TIRETS_PLAQUE = [5, 3];

// un chemin d'un trait, ses coins arrondis (par les milieux de ses pas : un escalier de cellules se lit comme une courbe) ; celui d'un Appel garde les siens, ceux du mur
// qu'il contourne
function suivre(ctx, c) {
  const n = c.n, X = c.xs, Y = c.ys;
  ctx.beginPath(); ctx.moveTo(X[0], Y[0]);
  if (c.genre === 'appel' || c.genre === 'limite') { for (let k = 1; k < n; k++) ctx.lineTo(X[k], Y[k]); ctx.stroke(); return; }
  for (let k = 1; k < n - 1; k++) ctx.quadraticCurveTo(X[k], Y[k], (X[k] + X[k + 1]) / 2, (Y[k] + Y[k + 1]) / 2);
  ctx.lineTo(X[n - 1], Y[n - 1]); ctx.stroke();
}
/**
 * Les mesures des tracés à l'échelle `e` de l'écran, faites une fois par échelle : des pixels entiers, et les épaisseurs. Un nombre à virgule
 * calculé à chaque image serait mis en boîte quand on le donne à la toile (D3 ; lentilles.js, les rangs de la question) ; le texte vide en
 * tête des épaisseurs fait garder à V8 une liste de boîtes, qui se donnent sans être refaites.
 */
const MESURES = { e: 0, tete: 0, rayon: 0, rond: 0, coche1: 0, coche3: 0, bras: 0, trou: 0, epais: ['', 0, 0, 0, 0, 0, 0] };
const E1_5 = 1, E2 = 2, E2_5 = 3, E3 = 4, E5 = 5, E6 = 6;
const px = v => Math.round(v) | 0;
function mesuresDe(e) {
  const M = MESURES;
  if (M.e !== e) {
    M.e = e; M.tete = px(TETE_JALON * e); M.rayon = px(RAYON_JALON * e); M.rond = px(7 * e); M.coche1 = px(e); M.coche3 = px(3 * e); M.bras = px(BRAS_CROIX * e); M.trou = px(TROU_CROIX * e);
    M.epais = ['', 1.5 * e, 2 * e, 2.5 * e, 3 * e, 5 * e, 6 * e];
  }
  return M;
}
// la goutte d'un jalon, la pointe sur sa cellule
const DEMI_GOUTTE = Math.acos(RAYON_JALON / TETE_JALON), GOUTTE_DE = Math.PI / 2 + DEMI_GOUTTE, GOUTTE_A = 2.5 * Math.PI - DEMI_GOUTTE, TOUR = 2 * Math.PI;
function goutte(ctx, x, y, M) { ctx.beginPath(); ctx.moveTo(x, y); ctx.arc(x, y - M.tete, M.rayon, GOUTTE_DE, GOUTTE_A); ctx.closePath(); }
function tracerChemins(ctx, o, L) {
  for (let k = 0; k < o.chemins.length; k++) {
    const c = o.chemins[k], g = c.genre, tirets = g === 'route' || g === 'pousse' || g === 'ouvert' || g === 'coeur' ? PLEIN : g === 'esquisse' || g === 'refusee' || g === 'passage' || g === 'appel' || g === 'limite' ? ESQUISSE : ATTENDUE;
    ctx.setLineDash(PLEIN); ctx.strokeStyle = COULEURS.noir; ctx.lineWidth = L[E6]; suivre(ctx, c);
    ctx.setLineDash(tirets); ctx.strokeStyle = g === 'refusee' ? COULEURS.refus : g === 'limite' ? COULEURS.limite : COULEURS.ordre; ctx.lineWidth = L[E3]; suivre(ctx, c);
  }
}
/** (211 a) Le trait de l'aperçu d'un clic (apercuDans), et la plaque d'un mot, à l'échelle `e`, sur leurs toiles (survol.js). */
export const tracerApercu = (ctx, o, e) => tracerChemins(ctx, o, mesuresDe(e).epais);
export const tracerPlaque = (ctx, B, e) => plaque(ctx, B, mesuresDe(e).epais);
/** Trace l'éclairage, les chemins, le disque et le trait de `o` (ordresDans) sur `ctx`. */
export function tracerOrdres(ctx, o, e) {
  const M = mesuresDe(e), L = M.epais;
  if (o.eclairees !== null) tracerEclairees(ctx, o.eclairees, L);
  tracerChemins(ctx, o, L);
  ctx.setLineDash(PLEIN);
  for (let k = 0; k < o.poussees.length; k++) tracerPoussee(ctx, o.poussees[k], L);
  if (o.disque !== null) {
    const d = o.disque;
    ctx.fillStyle = COULEURS.voile; ctx.beginPath(); ctx.arc(d.x, d.y, d.r, 0, TOUR); ctx.fill();
    for (let k = 0; k < 2; k++) { ctx.strokeStyle = k === 0 ? COULEURS.noir : COULEURS.ordre; ctx.lineWidth = L[k === 0 ? E5 : E2_5]; ctx.beginPath(); ctx.arc(d.x, d.y, d.r, 0, TOUR); ctx.stroke(); }
  }
  if (o.trait !== null) tracerTraitLame(ctx, o.trait, e);
}
// (182 c) une marque ronde par cellule du chemin d'une Poussée, sur un fond sombre : pleine quand la cellule est née, creuse tant qu'elle est à venir
function tracerPoussee(ctx, c, L) {
  const r = Math.max(3, px(0.36 * c.cote)) | 0;
  ctx.fillStyle = COULEURS.noir; ronds(ctx, c, 0, c.n, r + 2); ctx.fill();
  ctx.strokeStyle = COULEURS.ordre; ctx.lineWidth = L[E1_5]; ronds(ctx, c, c.faites, c.n, r); ctx.stroke();
  if (c.faites > 0) { ctx.fillStyle = COULEURS.ordre; ronds(ctx, c, 0, c.faites, r); ctx.fill(); }
}
function ronds(ctx, c, de, a, r) { ctx.beginPath(); for (let k = de; k < a; k++) { ctx.moveTo(c.xs[k] + r, c.ys[k]); ctx.arc(c.xs[k], c.ys[k], r, 0, TOUR); } }
/** Trace les jalons et la cible en question, après le cœur (lentilles.js) : leur numéro se lit même contre lui ; `police` et `grasse` : celles de la toile. */
export function tracerJalons(ctx, o, e, police, grasse) {
  const M = mesuresDe(e);
  ctx.setLineDash(PLEIN);
  for (let k = 0; k < o.jalons.length; k++) tracerJalon(ctx, o.jalons[k], M, police, grasse);
  if (o.demande !== null) tracerJalon(ctx, o.demande, M, police, grasse);
  if ((o.ici ?? null) !== null) tracerJalon(ctx, o.ici, M, police, grasse);
}
// Les cellules éclairées : une lueur sur elles, un trait double à leur bord (jamais la couleur seule).
function tracerEclairees(ctx, E, L) {
  const B = E.bandes, S = E.bords, x = E.x, y = E.y, c = E.cote;
  ctx.setLineDash(PLEIN); ctx.fillStyle = COULEURS.lueur;
  ctx.beginPath(); for (let k = 0; k < E.nCorps; k += 3) ctx.rect(x + B[k + 1] * c, y + B[k] * c, (B[k + 2] - B[k + 1]) * c, c); ctx.fill();
  if (E.nBandes > E.nCorps) { ctx.fillStyle = COULEURS.lueurSol; ctx.beginPath(); for (let k = E.nCorps; k < E.nBandes; k += 3) ctx.rect(x + B[k + 1] * c, y + B[k] * c, (B[k + 2] - B[k + 1]) * c, c); ctx.fill(); }
  ctx.beginPath(); for (let k = 0; k < E.nBords; k += 4) { ctx.moveTo(x + S[k] * c, y + S[k + 1] * c); ctx.lineTo(x + S[k + 2] * c, y + S[k + 3] * c); }
  ctx.strokeStyle = COULEURS.noir; ctx.lineWidth = L[E5]; ctx.stroke(); ctx.strokeStyle = COULEURS.ordre; ctx.lineWidth = L[E2]; ctx.stroke();
}
// Un jalon : plein (posé, courant), creux (le suivant, une étape qui attend), en tirets (refusé, visé, parti ; la cible d'un ordre en question, « ? ») ; passé, une pastille cochée. Son chiffre
// y est, s'il en a un (numeros.js : jamais deux numérotations par image). Forme d'avant : le rang, dans tous.
function tracerJalon(ctx, j, M, police, grasse) {
  const refuse = j.genre === 'refuse', plein = j.genre === 'pose' || j.genre === 'courant', couleur = refuse ? COULEURS.refus : COULEURS.ordre, L = M.epais;
  if (j.genre === 'passe') {
    ctx.setLineDash(PLEIN); ctx.fillStyle = COULEURS.fond; ctx.strokeStyle = COULEURS.ordre; ctx.lineWidth = L[E1_5];
    ctx.beginPath(); ctx.arc(j.x, j.y, M.rond, 0, TOUR); ctx.fill(); ctx.stroke();
    ctx.lineWidth = L[E2]; ctx.beginPath(); ctx.moveTo(j.x - M.coche3, j.y); ctx.lineTo(j.x - M.coche1, j.y + M.coche3); ctx.lineTo(j.x + M.coche3, j.y - M.coche3); ctx.stroke();
    return;
  }
  goutte(ctx, j.x, j.y, M);
  ctx.setLineDash(PLEIN); ctx.strokeStyle = COULEURS.noir; ctx.lineWidth = L[E5]; ctx.stroke();
  ctx.fillStyle = plein ? COULEURS.ordre : COULEURS.fond; ctx.fill();
  ctx.setLineDash(refuse || j.genre === 'vise' || j.genre === 'attendu' || j.genre === 'demande' || j.genre === 'ici' ? TIRETS_JALON : PLEIN); ctx.strokeStyle = couleur; ctx.lineWidth = L[E2]; ctx.stroke();
  ctx.setLineDash(PLEIN);
  ctx.font = grasse; ctx.fillStyle = plein ? COULEURS.encre : couleur; if (j.chiffre !== '') ctx.fillText(insecable(j.chiffre), j.x, j.y - M.tete); ctx.font = police;
}

/** Trace en dernier la cause d'un jalon refusé, la bulle de visée et la croix : elles répondent au geste en cours. */
export function tracerVisee(ctx, o, e) {
  const M = mesuresDe(e), L = M.epais;
  ctx.setLineDash(PLEIN);
  for (let k = 0; k < o.jalons.length; k++) if (o.jalons[k].texte !== null) plaque(ctx, o.jalons[k].bulle, L);
  if (o.croix !== null) {
    const x = o.croix.x, y = o.croix.y, a = M.bras, b = M.trou;
    for (let k = 0; k < 2; k++) {
      ctx.strokeStyle = k === 0 ? COULEURS.noir : COULEURS.croix; ctx.lineWidth = L[k === 0 ? E6 : E2_5]; ctx.beginPath();
      ctx.moveTo(x - a, y); ctx.lineTo(x - b, y); ctx.moveTo(x + b, y); ctx.lineTo(x + a, y); ctx.moveTo(x, y - a); ctx.lineTo(x, y - b); ctx.moveTo(x, y + b); ctx.lineTo(x, y + a); ctx.stroke();
    }
  }
  if (o.bulle !== null) plaque(ctx, o.bulle, L);
}
// une plaque sombre au bord doré ; un refus a le bord en tirets et rouge, et son texte dit la cause
function plaque(ctx, B, L) {
  const { x, y, l, h, refus } = B, x0 = px(x - l / 2), y0 = px(y - h / 2);
  ctx.fillStyle = COULEURS.fond; ctx.fillRect(x0, y0, l, h);
  ctx.setLineDash(refus ? TIRETS_PLAQUE : PLEIN); ctx.strokeStyle = refus ? COULEURS.refus : COULEURS.ordre; ctx.lineWidth = L[E1_5]; ctx.strokeRect(x0, y0, l, h);
  ctx.setLineDash(PLEIN); ctx.fillStyle = COULEURS.texte; ctx.fillText(insecable(B.texte), x, y);
}
