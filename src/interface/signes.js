// PLASMODE v2 — les signes de la carte (lot T2b-4, décisions 204 et 206 du cahier du J3, § 0.86 et 0.88) : « la carte se lit d'un coup d'œil ». Ce que la carte
// écrivait se dessine : un état est une marque, et ses mots viennent là où est le joueur (la souris au repos, le doigt posé, la feuille). Ici, la place des marques et leur
// tracé, sur la toile de l'écran du J2, après tout le reste ; le front et ses dents sont dans front.js, les phrases dans textes/signes.js.
//   Un signe tient en place (206 f) : il garde son écart à ce qu'il nomme, et n'en change qu'après une seconde entière de meilleure place.
//   Trois signes au plus à moins de six cases d'un contact (206 b), dans l'ordre de leur force : celui qui n'a pas de place attend, et son mot reste sous la souris.
//   Rien ne couvre le contact, ni la tête d'une épingle, ni un flocon, ni un cœur (204 c).
// Une marque ronde parle de toi, une marque en losange parle d'Azur. Rien n'est lu que la trame, la scène et le ressenti ; un redessin n'alloue rien.
import { versEcranDans } from './camera.js';
import { creerFront, COULEURS_FRONT } from './front.js';
import { TETE_EPINGLE, RAYON_TETE, SOMMET_EPINGLE, SOMMET_JALON } from './selection.js';
import { insecable } from './textes/typographie.js';
import { phraseCombat, frontCalme } from './textes/signes.js';
import { soucheDe } from './visee.js';
import { JOUEUR, SO_LIGNES } from './lecteur-trame.js';

/** (Décision 206 b, 3) Au plus trois signes à moins de six cases d'un contact, le front et ses dents à part ; (206 f) tics de meilleure place avant qu'un signe bouge. */
export const SIGNES_MAX = 3, PRES_SIGNE = 6, PATIENCE = 10;
/** Un signe se tient à 1,4 case au moins d'une cellule du contact. */
export const ECART_CONTACT = 1.4;
const TAU = 2 * Math.PI, PLEIN = [], POULS = 60, SECONDES_FRONT = 18;
export const COULEURS_SIGNES = Object.freeze({ or: COULEURS_FRONT.toi, bleu: COULEURS_FRONT.elle, orange: '#ff9d3c', rouge: '#ff5a3c', gris: '#d3cfe6', blanc: '#fdfaf0', noir: COULEURS_FRONT.fond });
const C = COULEURS_SIGNES;
const nombres = Array.from({ length: 121 }, (_, n) => insecable(`${n} s`)), bornes = Array.from({ length: 31 }, (_, n) => insecable(`< ${6 * n} s`));

// des classes, et non des objets écrits : leurs nombres restent des nombres (ressenti.js, 184 g)
class Rectangles {
  constructor() { this.t = new Float64Array(4 * 128); this.n = 0; }
  ajouter(x, y, l, h) { const b = 4 * this.n++; if (b >= this.t.length) { const t = new Float64Array(2 * this.t.length); t.set(this.t); this.t = t; } this.t[b] = x; this.t[b + 1] = y; this.t[b + 2] = l; this.t[b + 3] = h; }
}
/** Une marque posée : sa clé, ce qu'elle nomme (cellule wx, wy ; à l'écran ax, ay), son écart (dx, dy) et sa boîte (l × h, px) centrée en (x, y). */
class Marque {
  constructor() {
    this.cle = -1; this.genre = ''; this.nom = ''; this.wx = 0.5; this.wy = 0.5; this.ax = 0.5; this.ay = 0.5; this.dx = 0.5; this.dy = 0.5; this.x = 0.5; this.y = 0.5; this.l = 0.5; this.h = 0.5;
    this.r = 0.5; this.couleur = ''; this.azur = false; this.chiffre = null; this.org = 0; this.numero = 0;
    this.tient = false;     // elle reste où elle est quand ce qu'elle nomme change de cellule (le front) ; sinon elle le suit
    this.posee = false; this.montree = false; this.souhait = -1; this.depuis = -1; this.demandee = false; this.echelle = 0.5;
  }
}

/**
 * Les signes d'une partie. `chiffres` : le temps qu'il reste à la première cellule qui tombe, de chaque côté du front (décision 206 b, 2 : en doute, derrière un réglage).
 * `poser({ vue, camera, d, m, s, modele, mots })` : la scène `s` (lentilles.js), le modèle du HUD `m`, celui du ressenti ; `tracer(ctx)` ; `phraseSous(x, y)` : le mot de ce qui
 * est sous le point de l'écran, ou null ; `pose` : les marques montrées à la dernière image.
 */
export function creerSignes({ chiffres = false } = {}) {
  const front = creerFront(), marques = Array.from({ length: 40 }, () => new Marque()), ordre = [], pose = [], reserves = new Rectangles(), p = { x: 0.5, y: 0.5 }, essai = { x: 0.5, y: 0.5 };
  // les places que chaque genre préfère, autour de ce qu'il nomme : des écarts, dans l'ordre
  const SX = new Float64Array(32), SY = new Float64Array(32); let nSouhaits = 0;
  let vue = null, camera = null, e = 1, modele = null, tic = -1, pres = 0, avecChiffres = chiffres === true;

  const ecran = (x, y, q) => versEcranDans(camera, 2 * x + 1, 2 * y + 1, q, 0.5);
  const souhaiter = (dx, dy) => { SX[nSouhaits] = dx; SY[nSouhaits] = dy; nSouhaits++; };

  // ---------------------------------------------------------------- ce qu'aucun signe ne couvre
  const coin = b => { if (b !== null && b !== undefined && b.l > 0 && b.h > 0) reserves.ajouter(b.x + b.l / 2, b.y + b.h / 2, b.l, b.h); };
  const centre = b => { if (b !== null && b !== undefined && b.l > 0) reserves.ajouter(b.x, b.y, b.l, b.h); };
  const PLACES = ['addition', 'alterne', 'tresor', 'objectif', 'menace', 'economie', 'lentille', 'temps', 'plus', 'moins', 'pouls', 'lame', 'barre', 'carnetPage', 'aide'], VRAIES = ['objectif', 'menace', 'economie'];
  function reserver(s, m, d, mots) {
    reserves.n = 0;
    for (let k = 0; k < PLACES.length; k++) if (PLACES[k] !== 'aide' || m.aide) coin(d.places[PLACES[k]]);
    if (d.vraies) for (let k = 0; k < VRAIES.length; k++) coin(d.vraies[VRAIES[k]]);
    if (m.carnet) coin(m.carnet.place);
    coin(m.bulle); if (m.emergences) for (let k = 0; k < m.emergences.length; k++) coin(m.emergences[k].boite);
    for (let k = 0; k < s.epingles.length; k++) { const q = s.epingles[k]; reserves.ajouter(q.x, q.y - TETE_EPINGLE / 2, 2 * RAYON_TETE + 4 * e, SOMMET_EPINGLE + 4 * e); }
    if (s.ordres) for (let k = 0; k < s.ordres.jalons.length; k++) { const q = s.ordres.jalons[k]; reserves.ajouter(q.x, q.y - SOMMET_JALON * e / 2, 40 * e, SOMMET_JALON * e + 16 * e); }
    for (let k = 0; k < s.flocons.length; k++) { const f = s.flocons[k]; reserves.ajouter(f.x, f.y, 2 * f.r, 2 * f.r); }
    for (let k = 0; k < s.coeurs.length; k++) { const c = s.coeurs[k]; reserves.ajouter(c.x, c.y, 2 * c.r + 10, 2 * c.r + 10); }
    if (s.azur) { reserves.ajouter(s.azur.x, s.azur.y, 1.4 * s.azur.r, 1.4 * s.azur.r); if (!s.azur.etiquette.cachee) centre(s.azur.etiquette); }
    // les mots que la carte écrit encore
    if (s.objectif && !s.objectif.etiquette.cachee) centre(s.objectif.etiquette);
    if (s.fleche) { if (s.fleche.texte !== '') centre(s.fleche); if (s.fleche.trait) reserves.ajouter(s.fleche.x1, s.fleche.y1, 24 * e, 24 * e); }
    if (s.ressenti) for (let k = 0; k < s.ressenti.etiquettes.length; k++) centre(s.ressenti.etiquettes[k]);
    if (mots) for (let k = 0; k < mots.length; k++) centre(mots[k]);
  }

  // ---------------------------------------------------------------- la place d'un signe
  // la distance au carré, en px, de la boîte à la cellule de contact la plus proche ; elle s'arrête sous `assez`
  function auContact(x, y, l, h, assez) {
    const T = front.modele.contacts, W = vue.W; let mieux = Infinity;
    for (let k = 0; k < T.n && mieux >= assez; k++) { const i = T.t[k], u = i % W; ecran(u, (i - u) / W, p); const dx = Math.max(0, Math.abs(p.x - x) - l / 2), dy = Math.max(0, Math.abs(p.y - y) - h / 2); mieux = Math.min(mieux, dx * dx + dy * dy); }
    return mieux;
  }
  const dehors = (x, y, l, h) => x < l / 2 + 2 || y < h / 2 + 2 || x > camera.largeurEcran - l / 2 - 2 || y > camera.hauteurEcran - h / 2 - 2;
  function libre(o, x, y) {
    if (dehors(x, y, o.l, o.h)) return false;
    const R = reserves.t;
    for (let k = 0; k < reserves.n; k++) if (Math.abs(x - R[4 * k]) < (o.l + R[4 * k + 2]) / 2 + 2 && Math.abs(y - R[4 * k + 1]) < (o.h + R[4 * k + 3]) / 2 + 2) return false;
    for (let k = 0; k < marques.length; k++) { const q = marques[k]; if (q !== o && q.demandee && q.montree && Math.abs(x - q.x) < (o.l + q.l) / 2 + 2 && Math.abs(y - q.y) < (o.h + q.h) / 2 + 2) return false; }
    const loin = (ECART_CONTACT * camera.echelle) ** 2;
    return auContact(x, y, o.l, o.h, loin) >= loin;
  }
  // la première place libre, d'abord celles qu'il préfère, puis de plus en plus loin ; dans `essai`, et son rang (− 2 : aucune)
  function chercher(o) {
    for (let k = 0; k < nSouhaits; k++) if (libre(o, o.ax + SX[k], o.ay + SY[k])) { essai.x = SX[k]; essai.y = SY[k]; return k; }
    for (let d = 5 * e; d < 200 * e; d += 6 * e) for (let k = 0; k < 16; k++) {
      const a = -Math.PI / 4 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * TAU / 16, x = Math.cos(a) * (d + o.l / 2), y = Math.sin(a) * (d + o.h / 2);
      if (libre(o, o.ax + x, o.ay + y)) { essai.x = x; essai.y = y; return 90; }
    }
    return -2;
  }
  /** Demande une marque : la même, à sa place, si elle était là à l'image d'avant. */
  function demander(genre, cle, nom, wx, wy) {
    let o = null, vide = null;
    for (let k = 0; k < marques.length && o === null; k++) { const q = marques[k]; if (q.cle === cle) o = q; else if (vide === null && q.cle === -1) vide = q; }
    if (o === null) { if (vide === null) return null; o = vide; o.cle = cle; o.posee = false; o.montree = false; o.depuis = -1; o.wx = wx; o.wy = wy; }
    ecran(o.wx, o.wy, p); const x0 = p.x, y0 = p.y; ecran(wx, wy, p);
    if (o.tient && o.posee) { o.dx += x0 - p.x; o.dy += y0 - p.y; }
    o.genre = genre; o.nom = nom; o.wx = wx; o.wy = wy; o.ax = p.x; o.ay = p.y; o.demandee = true; o.chiffre = null; o.azur = false; o.org = 0; o.numero = 0; nSouhaits = 0;
    ordre.push(o); return o;
  }
  // la pose : elle garde sa place tant qu'elle vaut, attend une seconde avant d'en changer, et se tait quand trois autres sont déjà près du contact
  function placer(o, compte = true) {
    const neuve = !o.posee || o.echelle !== camera.echelle || dehors(o.ax + o.dx, o.ay + o.dy, o.l, o.h); let ou = -1;
    if (neuve) ou = chercher(o);
    else {
      const tient = libre(o, o.ax + o.dx, o.ay + o.dy); let mieux = !tient;
      for (let k = 0; tient && !mieux && k < nSouhaits && k < o.souhait; k++) mieux = libre(o, o.ax + SX[k], o.ay + SY[k]);
      if (!mieux) o.depuis = -1; else if (o.depuis < 0 || o.depuis > tic) o.depuis = tic; else if (tic - o.depuis >= PATIENCE) ou = chercher(o);
    }
    if (ou >= 0) { o.dx = essai.x; o.dy = essai.y; o.souhait = ou; o.posee = true; o.depuis = -1; o.echelle = camera.echelle; }
    o.x = o.ax + o.dx; o.y = o.ay + o.dy; o.montree = o.posee && ou !== -2;
    if (ou === -2) o.posee = false;
    if (!o.montree || !compte) return;
    const r = (PRES_SIGNE * camera.echelle) ** 2;
    if (auContact(o.x, o.y, o.l, o.h, r) < r) { if (pres >= SIGNES_MAX) o.montree = false; else pres++; }
  }

  // ---------------------------------------------------------------- le front : combien de temps, au plus, avant la première qui tombe (le réglage)
  function chute(i, cle, azur) {
    const n = i < 0 ? 0 : vue.contact[i];
    if (n === 0 || 6 * n > SECONDES_FRONT) return;
    const x = i % vue.W, o = demander('chute', cle, 'chute', x, (i - x) / vue.W);
    if (o === null) return;
    o.tient = true; o.azur = azur; o.couleur = azur ? C.bleu : C.or; o.chiffre = bornes[n]; o.l = 52 * e; o.h = 20 * e; o.r = 10 * e; placer(o, false);
  }

  function poser(entree) {
    vue = entree.vue; camera = entree.camera; e = entree.d.e > 1 ? entree.d.e : 1; modele = entree.modele; tic = vue.tic; pres = 0; ordre.length = 0; pose.length = 0;
    for (let k = 0; k < marques.length; k++) marques[k].demandee = false;
    front.lire(vue); reserver(entree.s, entree.m, entree.d, entree.mots ?? null);
    // la dernière image a montré celles-ci : une marque qui naît ne prend pas leur place
    for (let k = 0; k < marques.length; k++) { const o = marques[k]; if (!o.montree) continue; ecran(o.wx, o.wy, p); o.x = p.x + o.dx; o.y = p.y + o.dy; o.demandee = true; }
    demanderTout(entree);
    for (let k = 0; k < marques.length; k++) { const o = marques[k]; if (o.cle >= 0 && !ordre.includes(o)) { o.cle = -1; o.demandee = false; o.montree = false; o.posee = false; } }
    for (let k = 0; k < ordre.length; k++) if (ordre[k].montree) pose.push(ordre[k]);
    return pose;
  }
  function demanderTout() {
    if (avecChiffres) { chute(front.modele.soi, 1, false); chute(front.modele.elle, 2, true); }
  }

  // ---------------------------------------------------------------- le tracé
  // le fil d'une marque à ce qu'elle nomme, quand elle a dû s'en écarter
  function fil(ctx, o) {
    const x0 = o.ax, y0 = o.ay, d = Math.hypot(o.x - x0, o.y - y0); if (d < o.r + 5 * e) return;
    const x = o.x + (x0 - o.x) * o.r / d, y = o.y + (y0 - o.y) * o.r / d;
    for (let k = 0; k < 2; k++) { ctx.strokeStyle = k === 0 ? C.noir : o.couleur; ctx.lineWidth = (k === 0 ? 4 : 1.5) * e; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x, y); ctx.stroke(); }
    for (let k = 0; k < 2; k++) { ctx.fillStyle = k === 0 ? C.noir : o.couleur; ctx.beginPath(); ctx.arc(x0, y0, (k === 0 ? 3.7 : 2.2) * e, 0, TAU); ctx.fill(); }
  }
  // un écusson aux bouts ronds : la cellule qui tombe est à toi ; aux bouts pointus, à Azur
  function ecusson(ctx, o) {
    const { x, y } = o, h = 9 * e, l = o.l / 2 - h; ctx.beginPath();
    if (o.azur) { ctx.moveTo(x - l, y - h); ctx.lineTo(x + l, y - h); ctx.lineTo(x + l + h, y); ctx.lineTo(x + l, y + h); ctx.lineTo(x - l, y + h); ctx.lineTo(x - l - h, y); } else { ctx.arc(x + l, y, h, -Math.PI / 2, Math.PI / 2); ctx.arc(x - l, y, h, Math.PI / 2, 1.5 * Math.PI); }
    ctx.closePath(); ctx.fillStyle = C.noir; ctx.fill(); ctx.strokeStyle = o.couleur; ctx.lineWidth = 1.5 * e; ctx.stroke(); ecrire(ctx, o.chiffre, x, y + 0.5 * e, o.couleur, 13);
  }
  let police = 0, POLICE = ''; const polices = new Map();
  function ecrire(ctx, texte, x, y, couleur, taille) {
    const n = Math.round(taille * e); if (n !== police) { police = n; if (!polices.has(n)) polices.set(n, `700 ${n}px system-ui, sans-serif`); POLICE = polices.get(n); }
    ctx.font = POLICE; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = couleur; ctx.fillText(insecable(texte), x, y);
  }
  function tracer(ctx) {
    if (vue === null) return;
    ctx.setLineDash(PLEIN); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    front.tracer(ctx, vue, camera, e);
    for (let k = 0; k < pose.length; k++) fil(ctx, pose[k]);
    for (let k = 0; k < pose.length; k++) ecusson(ctx, pose[k]);
    ctx.lineCap = 'butt'; ctx.lineJoin = 'miter';
  }

  // ---------------------------------------------------------------- les mots, là où est le joueur
  const dans = (o, x, y) => Math.abs(x - o.x) <= o.l / 2 && Math.abs(y - o.y) <= o.h / 2;
  // le combat à cet endroit : la case lue est au contact, ou touche une case du contact
  function combatA(x, y) {
    const T = front.modele.contacts, c = camera.echelle, r = (1.6 * c) ** 2; let mieux = r, i = -1;
    for (let k = 0; k < T.n; k++) { const j = T.t[k], u = j % vue.W; ecran(u, (j - u) / vue.W, p); const d = (p.x - x) ** 2 + (p.y - y) ** 2; if (d < mieux) { mieux = d; i = j; } }
    if (i < 0) return null;
    const u = i % vue.W, w = (i - u) / vue.W; let q = null, loin = Infinity;
    for (const o of modele.combats) { const d = Math.max(0, o.x0 - u, u - o.x1, o.y0 - w, w - o.y1); if (d < loin) { loin = d; q = o; } }
    if (q !== null && loin <= 2) return phraseCombat(q);
    let org = vue.proprio[i];
    for (let v = 0; org === JOUEUR && v < 9; v++) { const j = i + (Math.floor(v / 3) - 1) * vue.W + v % 3 - 1; if (vue.proprio[j] > JOUEUR && vue.proprio[j] <= SO_LIGNES) org = vue.proprio[j]; }
    return frontCalme(soucheDe(vue, org));
  }
  function phraseSous(x, y) {
    if (vue === null) return null;
    for (let k = pose.length - 1; k >= 0; k--) if (dans(pose[k], x, y) && pose[k].genre === 'chute') return combatA(pose[k].ax, pose[k].ay);
    return combatA(x, y);
  }

  return {
    poser, tracer, phraseSous, pose, front: front.modele,
    /** Une image : les places, puis le tracé sur `ctx` (null hors d'un navigateur). */
    image(ctx, entree) { poser(entree); if (ctx) tracer(ctx); },
    /** Les genres de mots que la carte n'écrit plus : ceux du ressenti (placerRessenti). */
    muets: MUETS,
    chiffres(oui) { if (oui !== undefined) avecChiffres = oui === true; return avecChiffres; },
  };
}
/** Ce que les signes disent à la place d'un mot de la carte, par genre d'étiquette (etiquettes.js, SUJETS). */
export const MUETS = Object.freeze(new Set(['tombe']));
