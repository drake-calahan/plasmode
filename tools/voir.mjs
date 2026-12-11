// PLASMODE v2 — images d'un monde logique, pour regarder une partie sans navigateur (outil : hors de src/logique, il
// peut allouer et se servir de Math.cos ; rien de ce qu'il fait ne retourne dans le monde).
//
//   module :  image(monde, options) → { w, h, px }   mosaique(images, colonnes)   texte(img, x, y, s)   ecrireImage(chemin, img)
//             legende(monde, org)   SCENES   CALIBRES
//             imageStructures(monde, org, options) → { w, h, px }
//   commande : node tools/voir.mjs [scène] [--secondes 60,180,360,600] [--prefixe nom] [--S 6] [--onde] [--graine 7] [--structures]
//                                  [--param nom=valeur]... [--regle nom=valeur]... [--monde nom=valeur]...
//              rejoue la scène (avec ses joueurs scriptés) et écrit shots/<prefixe>-tSSS.png et shots/<prefixe>-mosaique.png.
//              Scènes : reference (la partie de référence du prototype, boîte ronde aux 9 grains), deux-organismes (deux
//              corps dans la même boîte), deux-nutriments (le sucre à l'ouest, le second nutriment à l'est), obstacle (la
//              boîte de référence avec un disque de mur au centre, tests/aides-structures.mjs), cordon et
//              cordon-deux-gisements (sans joueur). --structures : images des structures du réseau (imageStructures) au lieu
//              de celles du corps ; préfixe par défaut <scène>-structures. --monde nom=valeur : options du monde (par
//              exemple --monde bruitLongueur=0.15).
//
// Couleurs : fond sombre, murs gris, mucus bleuté, sol vert (nutriment 0) ou violet (nutriment 1) d'autant plus vif qu'il
// est riche, anneau de chaque gisement (gris quand il est épuisé), cellules dans la teinte de leur organisme (plus claires
// quand la biomasse et la réserve sont pleines). Veines par classe de calibre D^(1/4) (CALIBRES : un trait plus large et
// plus clair à chaque classe, dans la teinte de l'organisme ; gris : épaisse mais sans débit, l'empreinte), légende en bas.
// Anneau rose du cœur ; croix blanche numérotée sur chaque intention, croix jaune sur la cible de scène (viser).
// style 'prototype' : le rendu du prototype (veines épaisses au-dessus d'un seuil, trait ∝ D^(1/4) coloré par le débit),
// pour les images côte à côte de la parité.
//
// Structures (imageStructures, couleurs et marques de dessin.mjs du prototype) : fond sombre, murs gris, cellules de
// gisement nourries en vert, corps brun (plus clair quand la biomasse est pleine) ; graphe des veines de la dernière passe
// en gris (segments, trait plus épais si la conductance moyenne atteint 40 × Dmax/400) ; structures visibles, une couleur
// par type ou par classe : tronc orange (artère rouge, trait double), delta cyan (éventail bleu) en carrés sur ses
// cellules hors du gisement, boucle rose (anneau violet) en trait épais, pont jaune en tirets, charnière
// losange jaune, plexus double cercle rose, fragment teinte bleue sur ses cellules, avancée points verts, fourche
// triangle blanc, étoile or ; les deux types nouveaux : empreinte en pointillés bleu pâle, isthme teinte vert
// d'eau sur sa bande et sablier ; nœuds (jonction : carré blanc, bout : point gris, gisement relié : cercle vert), cœur :
// croix rouge ; identifiants à côté des structures (sauf les ponts, trop nombreux) ; panneau à droite : titre, comptes du
// graphe, tableau de bord, légende avec le nombre de structures visibles de chaque sorte.

import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ecrirePNG } from './png.mjs';
import { avancer } from '../src/logique/monde.js';
import { sceneReference, creerJoueurPrototype, sceneDeuxOrganismes, sceneDeuxNutriments, sceneCordon } from '../src/logique/scenes.js';
import { lireStructures, tableauDeBord } from '../src/logique/structures/index.js';
import { BOUT, JONCTION, GISEMENT } from '../src/logique/structures/extraction.js';
import { sceneObstacle } from '../tests/aides-structures.mjs';
import { celluleCoeur } from '../src/logique/coeur.js';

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
    const org = monde.organismes[id];
    for (const H of org.etat.coeurs) {
      const c = H.cellule;
      if (!(c >= 0 && proprio[c] === id)) continue;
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

/**
 * Quelques nombres d'un organisme pour une légende : nom, cellules, biomasse, trésor, extrait depuis le début (cumul ; les
 * bilans à 1 Hz, qui donnaient l'extrait de la dernière seconde, sont retirés du jeu : arbitrage 10 du § 7.4 du cahier du
 * jalon 1).
 */
export function legende(monde, org) {
  let bio = 0; for (let a = 0; a < org.n; a++) bio += monde.m[org.liste[a]];
  const C = org.etat.cumul, extrait = C ? `  extrait ${C.extrait.map(v => v.toFixed(0)).join('/')}` : '';
  return `${org.nom ? org.nom + '  ' : ''}cellules ${org.n}  biomasse ${bio.toFixed(1)}  tresor ${Array.from({ length: monde.K }, (_, k) => org.etat.coeurs.reduce((s, H) => s + H.tresor[k], 0).toFixed(0)).join('/')}${extrait}`;
}

// ---------- structures du réseau ----------
/** Couleurs des structures (celles de dessin.mjs du prototype ; empreinte et isthme sont nouveaux). */
export const COULEURS_STRUCTURES = {
  veine: [150, 160, 175], tronc: [255, 150, 40], artere: [255, 60, 50], delta: [70, 220, 255], eventail: [90, 150, 255],
  boucle: [255, 90, 220], anneau: [185, 120, 255], pont: [255, 235, 70], charniere: [255, 235, 70], plexus: [255, 140, 190],
  fragment: [70, 100, 230], avancee: [150, 255, 90], fourche: [255, 255, 255], etoile: [255, 200, 0], empreinte: [170, 205, 235],
  isthme: [0, 190, 140], coeur: [255, 40, 40],
};
const LEGENDE = [['veine', 'veine (segment)'], ['tronc', 'tronc  T'], ['artere', 'artere  T'], ['delta', 'delta  D'], ['eventail', 'eventail  D'],
  ['boucle', 'boucle  B'], ['anneau', 'anneau  B'], ['pont', 'pont (tirets)  P'], ['charniere', 'charniere  CH'], ['plexus', 'plexus  PX'],
  ['fragment', 'fragment  F'], ['avancee', 'avancee  AV'], ['fourche', 'fourche  FO'], ['etoile', 'etoile  E'], ['empreinte', 'empreinte  EM'],
  ['isthme', 'isthme  I'], ['coeur', 'coeur']];
const DECALAGE = { tronc: [6, -14], boucle: [-8, -6], delta: [8, 8], pont: [6, 6], charniere: [9, -4], plexus: [11, -4], fragment: [-10, -18],
  avancee: [6, -12], fourche: [8, 4], etoile: [8, -16], empreinte: [6, 8], isthme: [10, -10] };

/**
 * Image des structures du réseau d'un organisme, à la légende du prototype (voir l'en-tête). options : S (pixels par
 * cellule, 6), cadre [x0, y0, x1, y1] (monde.etat.cadre ou toute la maille), titre (une ligne ou une liste), tout
 * (étiqueter aussi les ponts). Le graphe dessiné est celui de la mémoire de travail des structures, s'il est celui de
 * cet organisme (dernier organisme passé) ; les structures et le tableau de bord sont lus par l'API.
 * @returns {{ w: number, h: number, px: Uint8Array }}
 */
export function imageStructures(monde, org, opts = {}) {
  const S = opts.S || 6, L = monde.L, C = COULEURS_STRUCTURES, [cx0, cy0, cx1, cy1] = opts.cadre || monde.etat.cadre || [0, 0, monde.L, monde.H];
  const W = cx1 - cx0, H = cy1 - cy0, PAN = 250, w = W * S + PAN, h = Math.max(H * S, 640), px = new Uint8Array(w * h * 3), img = { w, h, px };
  const set = (x, y, c, a = 1) => { x |= 0; y |= 0; if (x < 0 || y < 0 || x >= w || y >= h) return; const o = (y * w + x) * 3; px[o] = px[o] * (1 - a) + c[0] * a; px[o + 1] = px[o + 1] * (1 - a) + c[1] * a; px[o + 2] = px[o + 2] * (1 - a) + c[2] * a; };
  const rect = (x0, y0, x1, y1, c, a = 1) => { for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) set(x, y, c, a); };
  const ligne = (x0, y0, x1, y1, c, ep = 0) => { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) | 0 || 1; for (let t = 0; t <= n; t++) { const X = Math.round(x0 + (x1 - x0) * t / n), Y = Math.round(y0 + (y1 - y0) * t / n); for (let i = -ep; i <= ep; i++) for (let j = -ep; j <= ep; j++) set(X + i, Y + j, c); } };
  const disque = (cx, cy, r, c, plein = true) => { for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) { const d = x * x + y * y; if (d <= r * r && (plein || d >= (r - 1.5) * (r - 1.5))) set(cx + x, cy + y, c); } };
  const losange = (cx, cy, r, c) => { for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) { const d = Math.abs(x) + Math.abs(y); if (d <= r && d >= r - 1.6) set(cx + x, cy + y, c); } };
  const triangle = (cx, cy, r, c) => { for (let y = 0; y <= 2 * r; y++) { const half = y / 2; for (let x = -half; x <= half; x++) if (y === 2 * r || Math.abs(Math.abs(x) - half) < 1.2) set(cx + x, cy - r + y, c); } };
  const sablier = (cx, cy, r, c) => { for (let y = -r; y <= r; y++) { const half = Math.abs(y); for (let x = -half; x <= half; x++) if (Math.abs(y) === r || Math.abs(Math.abs(x) - half) < 1.2) set(cx + x, cy + y, c); } };
  const etiquette = (x, y, s, c) => { const l = String(s).length * 8 + 3; rect(x - 2, y - 2, x + l, y + 12, [0, 0, 0], 0.65); texte(img, x, y, s, 2, c); };
  const cxy = i => [(i % L - cx0 + 0.5) * S, (((i / L) | 0) - cy0 + 0.5) * S];
  const carre = (i, c, a) => { const x = (i % L - cx0) * S, y = (((i / L) | 0) - cy0) * S; rect(x, y, x + S, y + S, c, a); };
  // 1. fond : murs, vide, gisements nourris, corps (brun selon la biomasse), autres organismes (gris bleuté)
  const { mur, proprio, m, gisement } = monde, K = monde.K;
  for (let cy = cy0; cy < cy1; cy++) for (let cx = cx0; cx < cx1; cx++) {
    const i = cy * L + cx; let c = [7, 10, 16], nourri = false;
    if (gisement[i] > 0) for (let k = 0; k < K; k++) if (monde.reserve[k][i] > 0) nourri = true;
    if (mur[i]) c = [34, 38, 48]; else if (nourri) c = [18, 86, 40];
    if (proprio[i] === org.id) { const k = Math.min(1, m[i]); c = [36 + 34 * k, 28 + 22 * k, 16]; if (nourri) c[1] += 55; } else if (proprio[i]) c = [30, 40, 60];
    rect((cx - cx0) * S, (cy - cy0) * S, (cx - cx0 + 1) * S, (cy - cy0 + 1) * S, c);
  }
  const sortie = [], n = lireStructures(monde, org, sortie), visibles = sortie.slice(0, n), parType = {};
  for (const st of visibles) (parType[st.type] ||= []).push(st);
  const cellules = (st, f) => { for (let k = 0; k < st.nCellules; k++) f(st.cellules[k], k); };
  const centre = st => { let sx = 0, sy = 0; cellules(st, i => { sx += i % L; sy += (i / L) | 0; }); return [(sx / st.nCellules - cx0 + 0.5) * S, (sy / st.nCellules - cy0 + 0.5) * S]; };
  // 2. teintes et points sur les cellules : fragments, isthmes, avancées
  for (const st of parType.fragment || []) cellules(st, i => carre(i, C.fragment, 0.45));
  for (const st of parType.isthme || []) cellules(st, i => carre(i, C.isthme, 0.45));
  for (const st of parType.avancee || []) cellules(st, i => { const [x, y] = cxy(i); rect(x - 1, y - 1, x + 2, y + 2, C.avancee); });
  // 3. graphe des veines de la dernière passe (s'il est celui de cet organisme)
  const X = monde.travail.structures, ech = (org.P && org.P.Dmax > 0 ? org.P.Dmax : 400) / 400, aGraphe = !!X && X.id === org.id;
  const pn = v => [(X.nX[v] - cx0 + 0.5) * S, (X.nY[v] - cy0 + 0.5) * S];
  if (aGraphe) for (let sg = 0; sg < X.nS; sg++) {
    const ep = X.sD[sg] >= 40 * ech ? 1 : 0, a = X.sA[sg], b = X.sB[sg], vide = X.scFin[sg] === X.scDeb[sg];
    let prev = X.nSite[a] < 0 || vide ? pn(a) : null;
    for (let c = X.scDeb[sg]; c < X.scFin[sg]; c++) { const p = cxy(X.segCells[c]); if (prev) ligne(prev[0], prev[1], p[0], p[1], C.veine, ep); prev = p; }
    if (prev && (X.nSite[b] < 0 || vide)) { const q = pn(b); ligne(prev[0], prev[1], q[0], q[1], C.veine, ep); }
  }
  // 4. structures linéaires, tracées cellule à cellule (deux cellules consécutives de l'empreinte qui se touchent sont reliées)
  const trace = (st, c, ep, tirets = 0) => { let prev = -1; cellules(st, (i, k) => { const [x, y] = cxy(i); if (prev >= 0) { const dx = Math.abs(i % L - prev % L), dy = Math.abs(((i / L) | 0) - ((prev / L) | 0)); if (dx <= 1 && dy <= 1 && (!tirets || (k % tirets) < tirets / 2)) { const [a, b] = cxy(prev); ligne(a, b, x, y, c, ep); } } else rect(x - ep, y - ep, x + ep + 1, y + ep + 1, c); prev = i; }); };
  for (const st of parType.boucle || []) trace(st, C[st.classe] || C.boucle, 3);
  for (const st of parType.etoile || []) trace(st, C.etoile, 2);
  for (const st of parType.empreinte || []) trace(st, C.empreinte, 0, 2);
  for (const st of parType.tronc || []) trace(st, C[st.classe] || C.tronc, st.classe === 'artere' ? 2 : 1);
  for (const st of parType.pont || []) trace(st, C.pont, 0, 4);
  for (const st of parType.delta || []) cellules(st, i => { if (gisement[i] > 0) return; const [x, y] = cxy(i); rect(x - 1, y - 1, x + 2, y + 2, C[st.classe] || C.delta); });
  // 5. nœuds et cœur
  if (aGraphe) for (let v = 0; v < X.nN; v++) {
    const [x, y] = pn(v), t = X.nType[v], Xr = Math.round(x), Yr = Math.round(y);
    if (t === GISEMENT) disque(Xr, Yr, 5, [90, 255, 120], false); else if (t === JONCTION) rect(Xr - 1, Yr - 1, Xr + 2, Yr + 2, [235, 235, 235]); else if (t === BOUT) rect(Xr - 1, Yr - 1, Xr + 1, Yr + 1, [120, 130, 140]);
  }
  const coeur = org.etat ? celluleCoeur(org) : -1;
  if (coeur >= 0 && proprio[coeur] === org.id) { const [x, y] = cxy(coeur); ligne(x - 5, y, x + 5, y, C.coeur, 1); ligne(x, y - 5, x, y + 5, C.coeur, 1); }
  // 6. marques ponctuelles
  for (const st of parType.charniere || []) { const [x, y] = centre(st); losange(x | 0, y | 0, 7, C.charniere); }
  for (const st of parType.plexus || []) { const [x, y] = centre(st); disque(x | 0, y | 0, 9, C.plexus, false); disque(x | 0, y | 0, 7, C.plexus, false); }
  for (const st of parType.fourche || []) { const [x, y] = centre(st); triangle(x | 0, y | 0, 6, C.fourche); }
  for (const st of parType.isthme || []) { const [x, y] = centre(st); sablier(x | 0, y | 0, 6, C.isthme); }
  // 7. étiquettes
  for (const st of visibles) {
    if (st.type === 'pont' && !opts.tout) continue;
    let [x, y] = centre(st); if (st.type === 'tronc' || st.type === 'pont') [x, y] = cxy(st.cellules[st.nCellules >> 1]);
    const d = DECALAGE[st.type] || [6, 6];
    etiquette(Math.min(W * S - 30, Math.max(2, x + d[0])) | 0, Math.min(H * S - 12, Math.max(2, y + d[1])) | 0, st.id, C[st.classe] || C[st.type] || [255, 255, 255]);
  }
  // 8. panneau : titre, comptes, tableau de bord, légende
  const X0 = W * S + 10, tb = tableauDeBord(monde, org, {}), f = (v, k = 2) => v === null || v === undefined ? '-' : v.toFixed(k); let y = 8;
  rect(W * S, 0, w, h, [16, 18, 24]);
  const lg = (s, c = [220, 220, 220]) => { texte(img, X0, y, s, 2, c); y += 14; };
  for (const l of (opts.titre ? (Array.isArray(opts.titre) ? opts.titre : [opts.titre]) : [])) lg(l, [255, 255, 255]);
  y += 4;
  lg(`t=${(monde.tic * monde.dt).toFixed(0)} s  cellules ${tb.cellules ?? org.n}`); lg(`flux puise ${f(tb.fluxTotal, 1)}`);
  lg(`noeuds ${tb.noeuds ?? '-'}  segments ${tb.segments ?? '-'}`); lg(`bouts ${tb.bouts ?? '-'}  jonctions ${tb.jonctions ?? '-'}`);
  lg(`cycles ${tb.cycles ?? '-'}  composantes ${tb.composantes ?? '-'}`); lg(`gisements ${tb.gisementsRelies ?? '-'}/${tb.gisementsTouches ?? '-'}/${tb.gisementsVivants ?? '-'}`);
  y += 4; lg('tableau de bord', [255, 255, 255]);
  lg(`cout ${f(tb.cout)}  longueur ${f(tb.longueur)}`); lg(`detour ${f(tb.detour)}  hydr. ${f(tb.detourHydraulique)}`); lg(`fragilite ${f(tb.fragilite)}`);
  lg(`maillage ${f(tb.maillage, 3)}`); lg(`dependance coeur ${f(tb.dependanceCoeur)}`);
  y += 4; lg('legende', [255, 255, 255]);
  for (const [k, nom] of LEGENDE) {
    const c = C[k], nb = visibles.filter(st => st.classe === k || (st.type === k && !C[st.classe])).length;
    if (k === 'charniere') losange(X0 + 7, y + 5, 6, c); else if (k === 'plexus') disque(X0 + 7, y + 5, 6, c, false); else if (k === 'fourche') triangle(X0 + 7, y + 5, 5, c);
    else if (k === 'isthme') sablier(X0 + 7, y + 5, 5, c);
    else if (k === 'coeur') { ligne(X0 + 2, y + 5, X0 + 12, y + 5, c, 1); ligne(X0 + 7, y, X0 + 7, y + 10, c, 1); }
    else if (k === 'pont') { rect(X0, y + 3, X0 + 4, y + 7, c); rect(X0 + 8, y + 3, X0 + 12, y + 7, c); }
    else if (k === 'empreinte') { rect(X0, y + 4, X0 + 2, y + 6, c); rect(X0 + 6, y + 4, X0 + 8, y + 6, c); rect(X0 + 12, y + 4, X0 + 14, y + 6, c); }
    else rect(X0, y + 2, X0 + 14, y + 8, c);
    texte(img, X0 + 20, y, nom + (k === 'veine' || k === 'coeur' ? '' : `  (${nb})`), 2, [210, 210, 210]); y += 15;
  }
  return img;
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
  obstacle: ({ graine, surcharges, regles, monde: optionsMonde }) => {
    const s = sceneObstacle({ graine, surcharges, regles, ...optionsMonde });
    return { monde: s.monde, joueurs: [s.joueur] };
  },
};

function lireArguments(argv) {
  const o = { scene: 'reference', secondes: [60, 180, 360, 600], prefixe: null, S: 6, onde: false, structures: false, graine: 7, surcharges: {}, regles: {}, monde: {} };
  const paire = (v, cible) => { const [k, x] = v.split('='); cible[k] = Number(x); };
  for (let a = 0; a < argv.length; a++) {
    const v = argv[a];
    if (v === '--secondes') o.secondes = argv[++a].split(',').map(Number);
    else if (v === '--prefixe') o.prefixe = argv[++a];
    else if (v === '--S') o.S = Number(argv[++a]);
    else if (v === '--onde') o.onde = true;
    else if (v === '--graine') o.graine = Number(argv[++a]);
    else if (v === '--structures') o.structures = true;
    else if (v === '--param') paire(argv[++a], o.surcharges);
    else if (v === '--regle') paire(argv[++a], o.regles);
    else if (v === '--monde') paire(argv[++a], o.monde);
    else if (!v.startsWith('--')) o.scene = v;
    else throw new Error(`voir : option inconnue ${v}`);
  }
  o.prefixe ??= o.structures ? `${o.scene}-structures` : o.scene;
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
      const titre = o.structures ? [`${o.prefixe}  graine ${o.graine}`, `t=${t / 10}s`]
        : [`${o.scene}  graine ${o.graine}  t=${t / 10}s`, ...monde.organismes.slice(1).map(org => legende(monde, org))];
      const img = o.structures ? imageStructures(monde, monde.organismes[1], { S: o.S, titre }) : image(monde, { S: o.S, titre, onde: o.onde });
      const chemin = path.join(racine, `${o.prefixe}-t${String(t / 10).padStart(3, '0')}.png`);
      ecrireImage(chemin, img); images.push(img); console.log(chemin, titre.join(' | '));
    }
  }
  if (images.length > 1) {
    // structures : deux images par rangée ; corps : quatre, deux si elles sont nettement plus larges que hautes
    const colonnes = o.structures || images[0].w > 1.3 * images[0].h ? Math.min(2, images.length) : Math.min(4, images.length);
    const chemin = path.join(racine, `${o.prefixe}-mosaique.png`);
    ecrireImage(chemin, mosaique(images, colonnes)); console.log(chemin);
  }
}
