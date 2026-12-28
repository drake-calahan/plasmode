// PLASMODE v2 : au téléphone, le nom d'une forme neuve (« Artère ») se pose à côté de ton corps, jamais dessus (tâche T2b-29, décision 274 d du cahier du J3, § 0.156). Sa puce se posait à 6 px de la forme : à 390 × 844,
// où une case fait 4 px et la puce 48 de haut, elle couvrait la forme qu'elle nommait, le flocon d'à côté et le bout du bras (tools/sondes/noms-corps-274.mjs). Elle prend maintenant la place libre la plus proche, et un
// fil la relie à sa forme. Elle garde cette place d'une image à l'autre : un corps qui pousse ne la fait pas danser. Sans place, elle n'est pas dessinée ; la forme garde son contour. Un grand écran garde la place d'avant.
import { versEcranDans } from './camera.js';
import { gisementDe } from './vue-ecran.js';
import { RAYON_TETE, TETE_EPINGLE } from './selection.js';
import { JOUEUR, VIDE, EP_LIGNES, EP_LARGEUR, EP_NUMERO, EP_X, EP_Y } from './lecteur-trame.js';

/** De la forme à son nom, en px : le moins, le plus, et le pas entre deux tours. */
const PRES_NOM = 6, PAS_NOM = 8;
export const LOIN_NOM = 166;
/** Autour de lui, en px : la peau ondule d'un pixel ou deux. */
const MARGE = 2;
/** Au bord d'un tour, où la boîte se pose : [côté, part de sa longueur avant la pointe]. Toutes à la même distance de la forme. */
const TOUR = Object.freeze([['haut', 0.5], ['bas', 0.5], ['droite', 0.5], ['gauche', 0.5], ['haut', 0.25], ['haut', 0.75], ['bas', 0.25], ['bas', 0.75], ['haut', 0], ['haut', 1], ['bas', 0], ['bas', 1], ['droite', 0], ['droite', 1], ['gauche', 0], ['gauche', 1],
  ['coin', 0], ['coin', 1], ['coin', 2], ['coin', 3]].map(Object.freeze));
const GARDES = 8;

/** Le modèle d'une page : `placer(vue, camera, o, l, h, bonne, q)` pose dans `o.boite` le nom `o` ({ numero, nom, x, y }, x et y sa pointe à l'écran), ou rend false. `bonne(b, q)` : ce que la page demande d'autre à une place. */
export function creerNomACote() {
  const gardes = [], p = { x: 0.5, y: 0.5 }, b = { l: 0.5, h: 0.5, x: 0.5, y: 0.5 }; let tour = 0;
  // ce que la boîte couvre : 2, une case de ton corps que tu vois ; 1, un flocon ou une épingle à toi ; 0, rien
  function couvre(vue, camera) {
    versEcranDans(camera, 0, 0, p, 0.5); const c = camera.echelle, W = vue.W, x0 = Math.max(0, Math.floor((b.x - MARGE - p.x) / c)), x1 = Math.min(W - 1, Math.floor((b.x + b.l + MARGE - p.x) / c)), y0 = Math.max(0, Math.floor((b.y - MARGE - p.y) / c)), y1 = Math.min(vue.H - 1, Math.floor((b.y + b.h + MARGE - p.y) / c));
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (vue.proprio[y * W + x] === JOUEUR && vue.revele[y * W + x] === 1) return 2;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (gisementDe(vue, y * W + x) >= 0) return 1;
    const E = vue.epingles; for (let r = 0; r < EP_LIGNES; r++) { const e = r * EP_LARGEUR; if (E[e + EP_NUMERO] === VIDE) continue; versEcranDans(camera, 2 * E[e + EP_X] + 1, 2 * E[e + EP_Y] + 1, p, 0.5); if (p.x + RAYON_TETE > b.x && p.x - RAYON_TETE < b.x + b.l && p.y > b.y && p.y - TETE_EPINGLE - RAYON_TETE < b.y + b.h) return 1; }
    return 0;
  }
  const dedans = camera => b.x >= 0 && b.y >= 0 && b.x + b.l <= camera.largeurEcran && b.y + b.h <= camera.hauteurEcran;
  function poser(k, g, x, y) {
    const [cote, part] = TOUR[k], d = g * Math.SQRT1_2;
    if (cote === 'haut') { b.x = x - part * b.l; b.y = y - g - b.h; } else if (cote === 'bas') { b.x = x - part * b.l; b.y = y + g; }
    else if (cote === 'droite') { b.x = x + g; b.y = y - part * b.h; } else if (cote === 'gauche') { b.x = x - g - b.l; b.y = y - part * b.h; }
    else { b.x = part % 2 === 0 ? x + d : x - d - b.l; b.y = part < 2 ? y - d - b.h : y + d; }
  }
  function placer(vue, camera, o, l, h, bonne, q) {
    b.l = l; b.h = h; let g = null; for (let k = 0; k < gardes.length; k++) if (gardes[k].numero === o.numero && gardes[k].nom === o.nom) g = gardes[k];
    if (g !== null) { b.x = o.x + g.dx; b.y = o.y + g.dy; if (dedans(camera) && couvre(vue, camera) <= g.gene && bonne(b, q)) return finir(o); }
    let faute = false, fx = 0.5, fy = 0.5;   // la première place qui ne couvre qu'un flocon ou une épingle
    for (let e = PRES_NOM; e <= LOIN_NOM; e += PAS_NOM) for (let k = 0; k < TOUR.length; k++) {
      poser(k, e, o.x, o.y); if (!dedans(camera)) continue; const n = couvre(vue, camera); if (n === 2 || (n === 1 && faute) || !bonne(b, q)) continue;
      if (n === 0) { garder(g, o, 0); return finir(o); } faute = true; fx = b.x; fy = b.y;
    }
    if (!faute) return false; b.x = fx; b.y = fy; garder(g, o, 1); return finir(o);
  }
  function garder(g, o, gene) {
    if (g === null) { g = gardes.length < GARDES ? (gardes[gardes.length] = { numero: 0, nom: '', dx: 0.5, dy: 0.5, gene: 0 }) : gardes[tour++ % GARDES]; g.numero = o.numero; g.nom = o.nom; }
    g.dx = b.x - o.x; g.dy = b.y - o.y; g.gene = gene;
  }
  function finir(o) { const s = o.boite; s.x = b.x; s.y = b.y; s.l = b.l; s.h = b.h; return true; }
  return { placer };
}
const FOND = 'rgba(16, 13, 9, 0.75)', TRAIT = 'rgba(240, 232, 205, 0.85)';
/** Les fils des noms `puces` (modeleHud, m.emergences) posés à côté : de la forme au bord du nom, sauf s'il la touche. */
export function tracerFils(ctx, puces) {
  for (let k = 0; k < puces.length; k++) {
    const q = puces[k]; if (q.place !== 'cote') continue; const b = q.boite, x = Math.max(b.x, Math.min(b.x + b.l, q.x)), y = Math.max(b.y, Math.min(b.y + b.h, q.y)); if ((x - q.x) ** 2 + (y - q.y) ** 2 <= PRES_NOM ** 2) continue;
    for (let n = 0; n < 2; n++) { ctx.strokeStyle = n === 0 ? FOND : TRAIT; ctx.lineWidth = n === 0 ? 4 : 1.5; ctx.beginPath(); ctx.moveTo(q.x, q.y); ctx.lineTo(x, y); ctx.stroke(); }
  }
}
