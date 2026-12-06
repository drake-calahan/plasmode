// PLASMODE v2 — images d'un monde logique, pour regarder une partie sans navigateur (outil : hors de src/logique, il
// peut allouer et se servir de Math.cos ; rien de ce qu'il fait ne retourne dans le monde).
//
//   module :  image(monde, options) → { w, h, px }   mosaique(images, colonnes)   texte(img, x, y, s)   ecrireImage(chemin, img)
//             legende(monde, org)   SCENES   CALIBRES
//   commande : node tools/voir.mjs [scène] [--secondes 60,180,360,600] [--prefixe nom] [--S 6] [--onde] [--graine 7]
//                                  [--param nom=valeur]... [--regle nom=valeur]... [--monde nom=valeur]...
//              rejoue la scène (avec ses joueurs scriptés) et écrit shots/<prefixe>-tSSS.png et shots/<prefixe>-mosaique.png.
//              Scènes : reference (la partie de référence du prototype, boîte ronde aux 9 grains), deux-organismes (deux
//              corps dans la même boîte), deux-nutriments (le sucre à l'ouest, le second nutriment à l'est).
//
// Couleurs : fond sombre, murs gris, mucus bleuté, sol vert (nutriment 0) ou violet (nutriment 1) d'autant plus vif qu'il
// est riche, anneau de chaque gisement (gris quand il est épuisé), cellules dans la teinte de leur organisme (plus claires
// quand la biomasse et la réserve sont pleines). Veines par classe de calibre D^(1/4) (CALIBRES : un trait plus large et
// plus clair à chaque classe, dans la teinte de l'organisme ; gris : épaisse mais sans débit, l'empreinte), légende en bas.
// Anneau rose du cœur ; croix blanche numérotée sur chaque intention, croix jaune sur la cible de scène (viser).
// style 'prototype' : le rendu du prototype (veines épaisses au-dessus d'un seuil, trait ∝ D^(1/4) coloré par le débit),
// pour les images côte à côte de la parité.

import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ecrirePNG } from './png.mjs';
import { avancer } from '../src/logique/monde.js';
import { sceneReference, creerJoueurPrototype, sceneDeuxOrganismes, sceneDeuxNutriments, sceneCordon } from '../src/logique/scenes.js';

const DX = [1, 0, 1, -1], DY = [0, 1, 1, 1];   // arête k d'une cellule : Est, Sud, Sud-Est, Sud-Ouest

// ---------- petite police 3 × 5 ----------
const GLYPHES = { '0': '111101101101111', '1': '010110010010111', '2': '111001111100111', '3': '111001111001111', '4': '101101111001001', '5': '111100111001111',
  '6': '111100111101111', '7': '111001001001001', '8': '111101111101111', '9': '111101111001111', 'A': '111101111101101', 'B': '110101110101110', 'C': '111100100100111',
  'D': '110101101101110', 'E': '111100111100111', 'F': '111100111100100', 'G': '111100101101111', 'H': '101101111101101', 'I': '111010010010111', 'J': '001001001101111',
  'K': '101101110101101', 'L': '100100100100111', 'M': '101111111101101', 'N': '111101101101101', 'O': '111101101101111', 'P': '111101111100100', 'Q': '111101101111001',
  'R': '111101110101101', 'S': '111100111001111', 'T': '111010010010010', 'U': '101101101101111', 'V': '101101101101010', 'W': '101101111111101', 'X': '101101010101101',
  'Y': '101101010010010', 'Z': '111001010100111', ' ': '000000000000000', '.': '000000000000010', ',': '000000000010100', ':': '000010000010000', '=': '000111000111000',
  '-': '000000111000000', '+': '000010111010000', '/': '001001010100100', '%': '101001010100101', '(': '010100100100010', ')': '010001001001010', '>': '100010001010100',
  '<': '001010100010001', "'": '010010000000000', '_': '000000000000111', '|': '010010010010010' };
const sansAccent = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase();

/** Écrit `s` dans l'image (police 3 × 5 agrandie e fois). */
export function texte(img, x, y, s, e = 2, col = [220, 225, 235]) {
  for (const ch of sansAccent(String(s))) {
    const g = GLYPHES[ch] || GLYPHES[' '];
    for (let r = 0; r < 5; r++) for (let c = 0; c < 3; c++) if (g[r * 3 + c] === '1') for (let yy = 0; yy < e; yy++) for (let xx = 0; xx < e; xx++) {
      const X = x + c * e + xx, Y = y + r * e + yy; if (X < 0 || Y < 0 || X >= img.w || Y >= img.h) continue;
      const o = (Y * img.w + X) * 3; img.px[o] = col[0]; img.px[o + 1] = col[1]; img.px[o + 2] = col[2];
    }
    x += 4 * e;
  }
}

// teinte d'une cellule vivante selon son organisme : k = biomasse (0 à 1), ps = remplissage de la réserve (0 à 1,2)
const TEINTES = [
  null,
  (k, ps) => [46 + 74 * k + 40 * ps, 34 + 46 * k + 52 * ps, 12 + 8 * k + 16 * ps],    // 1 : ocre (le prototype)
  (k, ps) => [12 + 8 * k + 16 * ps, 34 + 50 * k + 56 * ps, 50 + 80 * k + 44 * ps],    // 2 : bleu-vert
  (k, ps) => [50 + 80 * k + 44 * ps, 14 + 10 * k + 18 * ps, 40 + 60 * k + 40 * ps],   // 3 : pourpre
  (k, ps) => [30 + 40 * k + 30 * ps, 46 + 74 * k + 40 * ps, 12 + 8 * k + 16 * ps],    // 4 : vert tendre
];
const GISEMENTS = [[60, 170, 80], [170, 90, 200], [200, 200, 80], [80, 200, 200]];   // anneau du gisement, par nutriment
/** Classes de calibre des veines : borne basse de D^(1/4), rayon du trait (en sixièmes de cellule), libellé. */
export const CALIBRES = [
  { min: 0.75, rayon: 0.4, nom: '<1' }, { min: 1, rayon: 0.7, nom: '1-2' }, { min: 2, rayon: 1.2, nom: '2-3' },
  { min: 3, rayon: 1.9, nom: '3-4' }, { min: 4, rayon: 2.7, nom: '4-5' }, { min: 5, rayon: 3.6, nom: '>5' },
];
const classeCalibre = D => { const c = Math.sqrt(Math.sqrt(D)); let k = -1; for (let a = 0; a < CALIBRES.length; a++) if (c >= CALIBRES[a].min) k = a; return k; };
// couleur d'une veine de classe c (0 à 5) de l'organisme id : de la teinte sombre à la teinte claire de l'organisme
const VEINES = [null, [[120, 80, 40], [255, 225, 150]], [[40, 90, 120], [170, 245, 255]], [[110, 40, 100], [255, 170, 240]], [[60, 110, 40], [200, 255, 160]]];
const SANS_DEBIT = [150, 155, 170];   // veine épaisse sans débit (l'empreinte la garde)
const couleurVeine = (id, c) => { const [a, b] = VEINES[id] || VEINES[1], t = c / (CALIBRES.length - 1); return a.map((v, k) => Math.round(v + (b[k] - v) * t)); };
const COS96 = Array.from({ length: 96 }, (_, k) => Math.cos(2 * Math.PI * k / 96));

/**
 * Image d'un monde. options : S (pixels par cellule, 6), cadre [x0, y0, x1, y1] en cellules (monde.etat.cadre ou toute
 * la maille), titre (une ligne ou une liste), onde (montrer le pouls), gisements (anneaux, oui par défaut), intentions
 * (croix, oui par défaut), style ('calibres' par défaut, ou 'prototype' : veines épaisses au-dessus de `seuil`, 20 comme
 * le prototype), legendeCalibres (la bande des classes en bas, oui par défaut avec le style 'calibres').
 * @returns {{ w: number, h: number, px: Uint8Array }} pixels RVB, ligne par ligne
 */
export function image(monde, opts = {}) {
  const S = opts.S || 6, seuil = opts.seuil || 20, L = monde.L, prototype = opts.style === 'prototype' || opts.seuil !== undefined;
  const [cx0, cy0, cx1, cy1] = opts.cadre || monde.etat.cadre || [0, 0, monde.L, monde.H];
  const lignes = opts.titre ? (Array.isArray(opts.titre) ? opts.titre : [opts.titre]) : [], bandeau = lignes.length ? 6 + 14 * lignes.length : 0;
  const bas = !prototype && opts.legendeCalibres !== false ? 20 : 0;
  const w = (cx1 - cx0) * S, h = (cy1 - cy0) * S + bandeau + bas, px = new Uint8Array(w * h * 3), img = { w, h, px };
  const pose = (x, y, r, g, b, a = 1) => {
    y += bandeau; if (x < 0 || y < bandeau || x >= w || y >= h - bas) return;
    const o = (y * w + x) * 3; px[o] = px[o] * (1 - a) + r * a; px[o + 1] = px[o + 1] * (1 - a) + g * a; px[o + 2] = px[o + 2] * (1 - a) + b * a;
  };
  const { mur, mucus, proprio, m } = monde, K = monde.K;
  // le sol et les cellules
  for (let cy = cy0; cy < cy1; cy++) for (let cx = cx0; cx < cx1; cx++) {
    const i = cy * L + cx, id = proprio[i]; let r = 6, g = 9, b = 14;
    if (mur[i]) { r = 30; g = 34; b = 44; } else if (mucus[i] > 0.02 && !id) { const k = mucus[i]; r = 6 + 22 * k; g = 9 + 20 * k; b = 14 + 26 * k; }
    let nourri = false;
    for (let k = K - 1; k >= 0; k--) {
      const q = monde.reserve[k][i]; if (!(q > 0)) continue; nourri = true;
      const f = Math.min(1, q / 40);
      if (k === 0) { r = 20; g = 70 + 130 * f; b = 40; } else { r = 60 + 110 * f; g = 30 + 20 * f; b = 70 + 130 * f; }
    }
    if (id) {
      const org = monde.organismes[id], P = org.P, f = Math.min(1, m[i]);
      let ps = 0; for (let k = 0; k < K; k++) ps += monde.provision[k][i] / (P.capaciteReserve[k] * Math.max(0.05, m[i]));
      ps = Math.min(1.2, ps / K);
      [r, g, b] = (TEINTES[id] || TEINTES[1])(f, ps);
      if (nourri) { g += 45; r -= 10; }
      if (opts.onde && monde.tic - monde.tFeu[i] < 4) { b += 90; g += 30; }
    }
    r = Math.min(255, r); g = Math.min(255, g); b = Math.min(255, b);
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) pose((cx - cx0) * S + x, (cy - cy0) * S + y, r, g, b);
  }
  // anneaux des gisements (gris quand ils sont épuisés)
  if (opts.gisements !== false) for (const gis of (monde.etat.gisements || [])) {
    if (!gis) continue;
    const R = (gis.rayon + 0.9) * S, X = (gis.x - cx0 + 0.5) * S, Y = (gis.y - cy0 + 0.5) * S, c = gis.epuise ? [90, 95, 105] : GISEMENTS[gis.k] || GISEMENTS[0];
    for (let k = 0; k < 96; k++) pose(Math.round(X + R * COS96[k]), Math.round(Y + R * COS96[(k + 72) % 96]), c[0], c[1], c[2], 0.8);
  }
  // veines : capillaires fins et ternes d'abord, puis veines épaisses
  const trait = (x0, y0, x1, y1, rad, col, a) => {
    const n = S * 2, R = Math.ceil(rad);
    for (let t = 0; t <= n; t++) {
      const x = x0 + (x1 - x0) * t / n, y = y0 + (y1 - y0) * t / n;
      for (let yy = -R; yy <= R; yy++) for (let xx = -R; xx <= R; xx++) if (xx * xx + yy * yy <= rad * rad + 0.3) pose(Math.round(x + xx), Math.round(y + yy), col[0], col[1], col[2], a);
    }
  };
  const { D, Q } = monde;
  if (prototype) for (let passe = 0; passe < 2; passe++) for (let id = 1; id < monde.organismes.length; id++) {
    const org = monde.organismes[id];
    for (let a = 0; a < org.n; a++) {
      const i = org.liste[a], cx = i % L, cy = (i / L) | 0;
      for (let k = 0; k < 4; k++) {
        const Dv = D[4 * i + k]; if (Dv <= 0) continue;
        const epaisse = Dv >= seuil; if ((passe === 1) !== epaisse) continue; if (!epaisse && Dv < 0.4) continue;
        const x0 = (cx - cx0 + 0.5) * S, y0 = (cy - cy0 + 0.5) * S, x1 = (cx + DX[k] - cx0 + 0.5) * S, y1 = (cy + DY[k] - cy0 + 0.5) * S;
        if (!epaisse) { trait(x0, y0, x1, y1, 0.5, id === 1 ? [170, 110, 50] : [60, 120, 160], 0.45); continue; }
        const rad = Math.min(S * 0.8, 0.085 * S * Math.sqrt(Math.sqrt(Dv))), Qv = Q[4 * i + k], q = Math.min(1, Math.sqrt(Qv / 2));
        const col = Qv < 0.04 ? [90, 150, 235] : id === 1 ? [255, 140 + 105 * q, 30 + 190 * q] : [120 + 100 * q, 255, 200 + 55 * q];
        trait(x0, y0, x1, y1, rad, col, 0.8);
      }
    }
  }
  // par classe de calibre, des plus fines aux plus grosses (les grosses par-dessus)
  if (!prototype) for (let c = 0; c < CALIBRES.length; c++) for (let id = 1; id < monde.organismes.length; id++) {
    const org = monde.organismes[id], rad = CALIBRES[c].rayon * S / 6, col = couleurVeine(id, c);
    for (let a = 0; a < org.n; a++) {
      const i = org.liste[a], cx = i % L, cy = (i / L) | 0;
      for (let k = 0; k < 4; k++) {
        const e = 4 * i + k, Dv = D[e]; if (Dv <= 0 || classeCalibre(Dv) !== c) continue;
        const x0 = (cx - cx0 + 0.5) * S, y0 = (cy - cy0 + 0.5) * S, x1 = (cx + DX[k] - cx0 + 0.5) * S, y1 = (cy + DY[k] - cy0 + 0.5) * S;
        trait(x0, y0, x1, y1, rad, c >= 2 && Q[e] < 0.04 ? SANS_DEBIT : col, c === 0 ? 0.45 : 0.85);
      }
    }
  }
  // cœurs et cibles des intentions
  for (let id = 1; id < monde.organismes.length; id++) {
    const org = monde.organismes[id], c = org.etat.coeur;
    if (c >= 0 && proprio[c] === id) {
      const X = (c % L - cx0 + 0.5) * S, Y = (((c / L) | 0) - cy0 + 0.5) * S, R = S * 1.1;
      for (let k = 0; k < 96; k++) for (let e = 0; e < 2; e++) pose(Math.round(X + (R + e) * COS96[k]), Math.round(Y + (R + e) * COS96[(k + 72) % 96]), 255, 70, 110, 1);
    }
    if (opts.intentions === false) continue;
    const croix = (i, col, numero) => {
      const X = Math.round((i % L - cx0 + 0.5) * S), Y = Math.round((((i / L) | 0) - cy0 + 0.5) * S);
      for (let e = -S; e <= S; e++) { pose(X + e, Y + e, col[0], col[1], col[2], 0.9); pose(X + e, Y - e, col[0], col[1], col[2], 0.9); }
      if (numero !== undefined) texte(img, X + S + 2, Y - S + bandeau - 6, String(numero), 2, col);
    };
    for (const t of org.etat.intentions || []) croix(t.y * L + t.x, [235, 240, 255], t.numero);
    if (org.etat.visee >= 0) croix(org.etat.visee, [250, 225, 90]);
  }
  for (let l = 0; l < lignes.length; l++) texte(img, 6, 5 + 14 * l, lignes[l], 2);
  // légende des calibres : une pastille de chaque classe dans la teinte du premier organisme
  if (bas) {
    let x = 6;
    texte(img, x, h - 15, 'D^(1/4)', 2); x += 8 * 8 + 6;
    for (let c = 0; c < CALIBRES.length; c++) {
      const col = couleurVeine(1, c), r = Math.max(1, Math.round(CALIBRES[c].rayon * 1.5));
      for (let yy = -r; yy <= r; yy++) for (let xx = 0; xx < 18; xx++) { const o = ((h - 10 + yy) * w + x + xx) * 3; if (o >= 0 && o < px.length) { px[o] = col[0]; px[o + 1] = col[1]; px[o + 2] = col[2]; } }
      texte(img, x + 22, h - 15, CALIBRES[c].nom, 2); x += 22 + 8 * CALIBRES[c].nom.length + 14;
    }
    const b = SANS_DEBIT;
    for (let yy = -2; yy <= 2; yy++) for (let xx = 0; xx < 18; xx++) { const o = ((h - 10 + yy) * w + x + xx) * 3; if (o >= 0 && o < px.length) { px[o] = b[0]; px[o + 1] = b[1]; px[o + 2] = b[2]; } }
    texte(img, x + 22, h - 15, 'sans debit', 2);
  }
  return img;
}

/** Assemble des images en grille (colonnes), avec une marge sombre. */
export function mosaique(images, colonnes = images.length, marge = 6) {
  const rangs = Math.ceil(images.length / colonnes), cw = Math.max(...images.map(i => i.w)), ch = Math.max(...images.map(i => i.h));
  const w = colonnes * cw + (colonnes + 1) * marge, h = rangs * ch + (rangs + 1) * marge, px = new Uint8Array(w * h * 3).fill(18);
  images.forEach((im, k) => {
    const ox = marge + (k % colonnes) * (cw + marge), oy = marge + ((k / colonnes) | 0) * (ch + marge);
    for (let y = 0; y < im.h; y++) px.set(im.px.subarray(y * im.w * 3, (y + 1) * im.w * 3), ((oy + y) * w + ox) * 3);
  });
  return { w, h, px };
}

/** Écrit une image en PNG (les dossiers manquants sont créés). */
export function ecrireImage(chemin, img) { ecrirePNG(chemin, img.w, img.h, img.px); }

/** Quelques nombres d'un organisme pour une légende : nom, cellules, biomasse, trésor, extrait par seconde (dernier bilan). */
export function legende(monde, org) {
  let bio = 0; for (let a = 0; a < org.n; a++) bio += monde.m[org.liste[a]];
  const B = org.etat.bilan, extrait = B ? `  extrait/s ${B.extrait.map(v => v.toFixed(2)).join('/')}` : '';
  return `${org.nom ? org.nom + '  ' : ''}cellules ${org.n}  biomasse ${bio.toFixed(1)}  tresor ${org.etat.tresor.map(v => v.toFixed(0)).join('/')}${extrait}`;
}

// ---------- scènes rejouables ----------
/** Scènes de la ligne de commande : chacune rend { monde, joueurs } (joueurs : objets à tic() appelé avant chaque tic). */
export const SCENES = {
  reference: ({ graine, surcharges, regles, monde: optionsMonde }) => {
    const s = sceneReference({ graine, surcharges, regles, ...optionsMonde });
    return { monde: s.monde, joueurs: [creerJoueurPrototype(s.monde, s.org)] };
  },
  'deux-organismes': ({ graine, surcharges, regles }) => sceneDeuxOrganismes({ graine, surcharges, regles }),
  'deux-nutriments': ({ graine, surcharges, regles }) => sceneDeuxNutriments({ graine, surcharges, regles }),
  cordon: ({ graine, surcharges, regles }) => ({ monde: sceneCordon({ graine, surcharges, regles }).monde, joueurs: [] }),
  'cordon-deux-gisements': ({ graine, surcharges, regles }) => ({ monde: sceneCordon({ graine, deuxGisements: true, surcharges, regles }).monde, joueurs: [] }),
};

function lireArguments(argv) {
  const o = { scene: 'reference', secondes: [60, 180, 360, 600], prefixe: null, S: 6, onde: false, graine: 7, surcharges: {}, regles: {}, monde: {} };
  const paire = (v, cible) => { const [k, x] = v.split('='); cible[k] = Number(x); };
  for (let a = 0; a < argv.length; a++) {
    const v = argv[a];
    if (v === '--secondes') o.secondes = argv[++a].split(',').map(Number);
    else if (v === '--prefixe') o.prefixe = argv[++a];
    else if (v === '--S') o.S = Number(argv[++a]);
    else if (v === '--onde') o.onde = true;
    else if (v === '--graine') o.graine = Number(argv[++a]);
    else if (v === '--param') paire(argv[++a], o.surcharges);
    else if (v === '--regle') paire(argv[++a], o.regles);
    else if (v === '--monde') paire(argv[++a], o.monde);
    else if (!v.startsWith('--')) o.scene = v;
    else throw new Error(`voir : option inconnue ${v}`);
  }
  o.prefixe ??= o.scene;
  return o;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const o = lireArguments(process.argv.slice(2)), fabrique = SCENES[o.scene];
  if (!fabrique) throw new Error(`voir : scène inconnue « ${o.scene} » (connues : ${Object.keys(SCENES).join(', ')})`);
  const { monde, joueurs } = fabrique(o), images = [], fin = Math.max(...o.secondes) * 10;
  const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'shots');
  for (let t = 1; t <= fin; t++) {
    for (const j of joueurs) j.tic();
    avancer(monde);
    if (t % 10 === 0 && o.secondes.includes(t / 10)) {
      const titre = [`${o.scene}  graine ${o.graine}  t=${t / 10}s`, ...monde.organismes.slice(1).map(org => legende(monde, org))];
      const img = image(monde, { S: o.S, titre, onde: o.onde }), chemin = path.join(racine, `${o.prefixe}-t${String(t / 10).padStart(3, '0')}.png`);
      ecrireImage(chemin, img); images.push(img); console.log(chemin, titre.join(' | '));
    }
  }
  if (images.length > 1) {
    // quatre images par rangée, deux si elles sont nettement plus larges que hautes
    const colonnes = images[0].w > 1.3 * images[0].h ? 2 : Math.min(4, images.length), chemin = path.join(racine, `${o.prefixe}-mosaique.png`);
    ecrireImage(chemin, mosaique(images, colonnes)); console.log(chemin);
  }
}
