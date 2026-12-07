// Cahier du jalon 1, § 3.5 et § 7.4, tâche 7 : découpe des segments du squelette en tronçons (couperTroncons, commune à
// l'outil d'anisotropie, longueurMin 8, et aux tronçons épais de la trame, Dmin 16) et mesure de l'anisotropie (A4, A8 et
// rapport axes/diagonales, calculés hors du tic). Un segment de L cellules se coupe en floor(L/8) morceaux égaux, de 8 à
// 15 cellules ; sous 8 cellules, il reste entier. A4 = |Σ L·(cos 4θ, sin 4θ)|/Σ L, A8 de même avec 8θ ; θ est la direction
// de la corde (dx, dy) d'un tronçon (de sa première à sa dernière cellule), L son nombre de cellules.
import test from 'node:test';
import assert from 'node:assert/strict';
import { creerTroncons, couperTroncons, anisotropie } from '../src/logique/structures/troncons.js';
import { preparer } from '../src/logique/structures/installation.js';
import { extraire } from '../src/logique/structures/extraction.js';
import { mondeDessin, veine, coeur, ligne } from './aides-structures.mjs';

const LM = 96;   // largeur de la maille des squelettes faits main

/**
 * Un squelette fait main, de la forme que lit couperTroncons (celle du contexte de travail des structures) : segments de
 * cellules, et section par cellule (X5[5q] : conductance des veines ; X5[5q + 4] : celle du tissu).
 */
function squelette(segments) {
  const n = segments.reduce((s, g) => s + g.cellules.length, 0);
  const S = { L: LM, nS: segments.length, scDeb: new Int32Array(segments.length), scFin: new Int32Array(segments.length), segCells: new Int32Array(n), X5: new Float64Array(5 * LM * LM) };
  let pos = 0;
  segments.forEach((g, k) => {
    S.scDeb[k] = pos;
    g.cellules.forEach((q, a) => { S.segCells[pos++] = q; const D = typeof g.D === 'number' ? g.D : g.D[a]; S.X5[5 * q] = D; S.X5[5 * q + 4] = g.tissu ?? 0; });
    S.scFin[k] = pos;
  });
  return S;
}
/** Un segment droit de n cellules sur la rangée y, à partir de x = 1. */
const rangee = (y, n) => Array.from({ length: n }, (_, a) => y * LM + 1 + a);
/** Un segment qui suit la ligne 8-connexe de (x0, y0) à (x1, y1). */
const trait = (x0, y0, x1, y1) => ligne(x0, y0, x1, y1).map(([x, y]) => y * LM + x);
/** Les tronçons de la sortie, [segment, première, fin] (positions dans segCells). */
const lister = t => Array.from({ length: t.n }, (_, a) => [t.seg[a], t.deb[a], t.fin[a]]);

test('couperTroncons : un segment de L ≥ 8 cellules en floor(L/8) morceaux égaux de 8 à 15 cellules ; longueurMin écarte les plus courts', () => {
  const longueurs = [3, 7, 8, 15, 16, 23, 31, 49];
  const S = squelette(longueurs.map((n, k) => ({ cellules: rangee(1 + k, n), D: 40 })));
  const t = creerTroncons(64);
  const n = couperTroncons(S, t, { longueurMin: 8, Dmin: 0 });
  // morceaux attendus : bornes floor(r·L/p), r = 0..p, p = floor(L/8)
  const attendu = [];
  longueurs.forEach((L, k) => {
    if (L < 8) return;
    const p = Math.floor(L / 8), d0 = S.scDeb[k];
    for (let r = 0; r < p; r++) attendu.push([k, d0 + Math.floor(r * L / p), d0 + Math.floor((r + 1) * L / p)]);
  });
  assert.equal(n, attendu.length); assert.equal(t.n, n); assert.equal(t.deborde, 0);
  assert.deepEqual(lister(t), attendu);
  // tailles : 8 | 15 | 8 8 | 11 12 | 10 10 11 | 8 8 8 8 8 9
  assert.deepEqual(lister(t).map(([, a, b]) => b - a), [8, 15, 8, 8, 11, 12, 10, 10, 11, 8, 8, 8, 8, 8, 9]);
  for (let a = 0; a < n; a++) assert.equal(t.D[a], 40, 'D moyen du tronçon');
  // sans longueur minimale, un segment de moins de 8 cellules reste entier
  couperTroncons(S, t, { longueurMin: 0, Dmin: 0 });
  assert.deepEqual(lister(t).slice(0, 2), [[0, S.scDeb[0], S.scFin[0]], [1, S.scDeb[1], S.scFin[1]]]);
  assert.equal(t.n, attendu.length + 2);
  // de L = 8 à L = 400 : chaque morceau a de 8 à 15 cellules, ils se suivent et couvrent le segment
  for (let L = 8; L <= 400; L++) {
    const S2 = squelette([{ cellules: Array.from({ length: L }, (_, a) => 1 + a), D: 1 }]), t2 = creerTroncons(64);
    couperTroncons(S2, t2, { longueurMin: 8 });
    assert.equal(t2.n, Math.floor(L / 8), `L = ${L}`);
    let fin = 0;
    for (let a = 0; a < t2.n; a++) { const m = t2.fin[a] - t2.deb[a]; assert.ok(m >= 8 && m <= 15, `L = ${L} : morceau de ${m}`); assert.equal(t2.deb[a], fin); fin = t2.fin[a]; }
    assert.equal(fin, L);
  }
});

test('couperTroncons : Dmin garde les tronçons dont le D moyen l\'atteint (section des veines, à défaut celle du tissu) ; une sortie pleine compte ce qu\'elle n\'a pas pu ranger', () => {
  const vingtDix = [...new Array(8).fill(20), ...new Array(8).fill(10)];
  const S = squelette([
    { cellules: rangee(1, 3), D: 20 },              // court, épais : entier
    { cellules: rangee(2, 7), D: 10 },              // court, fin : écarté
    { cellules: rangee(3, 16), D: vingtDix },        // deux morceaux : le premier épais, le second fin
    { cellules: rangee(4, 9), D: 0, tissu: 30 },     // sans veine : la section du tissu
  ]);
  const t = creerTroncons(8);
  couperTroncons(S, t, { longueurMin: 0, Dmin: 16 });
  assert.deepEqual(lister(t), [[0, 0, 3], [2, 10, 18], [3, 26, 35]]);
  assert.deepEqual(Array.from(t.D.subarray(0, 3)), [20, 20, 30]);
  // Dmin 0 : tout ; une sortie de 2 places en range 2 et compte les 3 autres
  const petite = creerTroncons(2);
  assert.equal(couperTroncons(S, petite, { longueurMin: 0, Dmin: 0 }), 2);
  assert.equal(petite.n, 2); assert.equal(petite.deborde, 3);
  // une sortie réutilisée repart de zéro
  assert.equal(couperTroncons(S, t, { longueurMin: 8, Dmin: 0 }), 3); assert.equal(t.deborde, 0);
});

test('anisotropie : A4 et A8 par les angles doubles, égaux au calcul trigonométrique ; le rapport axes/diagonales', () => {
  const t = creerTroncons(64);
  const mesurer = segments => { const S = squelette(segments.map(c => ({ cellules: c, D: 40 }))); couperTroncons(S, t, { longueurMin: 8 }); return [S, anisotropie(S, t)]; };
  const proche = (a, b, quoi) => assert.ok(Math.abs(a - b) <= 1e-12, `${quoi} : ${a} contre ${b}`);
  // des axes seuls (horizontales et verticales) : A4 = A8 = 1, aucune diagonale
  let [, r] = mesurer([trait(2, 2, 10, 2), trait(2, 5, 14, 5), trait(30, 2, 30, 12)]);
  proche(r.A4, 1, 'axes : A4'); proche(r.A8, 1, 'axes : A8'); assert.equal(r.axesDiagonales, Infinity); assert.equal(r.n, 3); assert.equal(r.longueur, 9 + 13 + 11);
  // autant d'axes que de diagonales : A4 = 0, A8 = 1, rapport 1
  [, r] = mesurer([trait(2, 2, 10, 2), trait(20, 2, 20, 10), trait(30, 2, 38, 10), trait(50, 20, 58, 12)]);
  proche(r.A4, 0, 'croix : A4'); proche(r.A8, 1, 'croix : A8'); proche(r.axesDiagonales, 1, 'croix : rapport');
  // huit directions à peu près régulières, de même longueur (13 cellules) : A4 et A8 petits ; et contre le calcul par
  // atan2, sur des cordes quelconques
  const cordes = [[12, 0], [12, 5], [12, 12], [5, 12], [0, 12], [-5, 12], [-12, 12], [-12, 5], [11, -3], [8, 13], [-14, 2]];
  const segments = cordes.map(([dx, dy], k) => { const x0 = 20 + 4 * (k % 4), y0 = 20 + 18 * Math.floor(k / 4); return trait(x0, y0, x0 + dx, y0 + dy); });
  const [S, r2] = mesurer(segments.slice(0, 8));
  assert.ok(r2.A4 < 0.02 && r2.A8 < 0.05, `régulier : A4 ${r2.A4}, A8 ${r2.A8}`);
  const [S3, r3] = mesurer(segments);
  let c4 = 0, s4 = 0, c8 = 0, s8 = 0, somme = 0;
  for (let a = 0; a < t.n; a++) {
    const q0 = S3.segCells[t.deb[a]], q1 = S3.segCells[t.fin[a] - 1], th = Math.atan2(Math.floor(q1 / LM) - Math.floor(q0 / LM), q1 % LM - q0 % LM), L = t.fin[a] - t.deb[a];
    c4 += L * Math.cos(4 * th); s4 += L * Math.sin(4 * th); c8 += L * Math.cos(8 * th); s8 += L * Math.sin(8 * th); somme += L;
  }
  proche(r3.A4, Math.hypot(c4, s4) / somme, 'A4 contre atan2'); proche(r3.A8, Math.hypot(c8, s8) / somme, 'A8 contre atan2');
  // les sommes rendues (pour réunir plusieurs parties)
  proche(r3.c4, c4, 'Σ L·cos 4θ'); proche(r3.s4, s4, 'Σ L·sin 4θ'); proche(r3.c8, c8, 'Σ L·cos 8θ'); proche(r3.s8, s8, 'Σ L·sin 8θ');
  assert.equal(r3.axes + r3.diagonales <= r3.longueur, true);
  assert.ok(S && S3);
  // aucun tronçon : des mesures nulles
  const vide = anisotropie(squelette([]), creerTroncons(1));
  assert.deepEqual([vide.n, vide.longueur, vide.A4, vide.A8], [0, 0, 0, 0]);
});

test('couperTroncons et anisotropie sur un squelette extrait : une veine droite et une veine diagonale', () => {
  const d = mondeDessin({ L: 100, H: 80 }), { monde, org, X } = d;
  veine(d, [[10, 20], [80, 20]]);          // horizontale
  veine(d, [[10, 30], [50, 70]]);          // diagonale
  coeur(d, 10, 20);
  monde.tic = 10; preparer(monde, X, org); extraire(monde, X);
  const t = creerTroncons(64);
  couperTroncons(X, t, { longueurMin: 8, Dmin: 0 });
  // chaque segment d'au moins 8 cellules est couvert par ses morceaux ; aucun autre n'en donne
  for (let k = 0; k < X.nS; k++) {
    const L = X.scFin[k] - X.scDeb[k], morceaux = lister(t).filter(([s]) => s === k);
    if (L < 8) { assert.equal(morceaux.length, 0); continue; }
    assert.equal(morceaux.length, Math.floor(L / 8));
    assert.equal(morceaux[0][1], X.scDeb[k]); assert.equal(morceaux[morceaux.length - 1][2], X.scFin[k]);
  }
  const r = anisotropie(X, t);
  assert.ok(r.n >= 8, `${r.n} tronçons`);
  // tous les tronçons sont sur un axe ou une diagonale : cos 8θ = 1 ; A4 = |Σ axes − Σ diagonales| / Σ L
  let axes = 0, diagonales = 0;
  for (let a = 0; a < t.n; a++) {
    const q0 = X.segCells[t.deb[a]], q1 = X.segCells[t.fin[a] - 1], dx = q1 % monde.L - q0 % monde.L, dy = Math.floor(q1 / monde.L) - Math.floor(q0 / monde.L), L = t.fin[a] - t.deb[a];
    if (dx === 0 || dy === 0) axes += L; else { assert.equal(Math.abs(dx), Math.abs(dy)); diagonales += L; }
  }
  assert.ok(axes > 0 && diagonales > 0);
  assert.ok(Math.abs(r.A8 - 1) < 1e-12, `A8 ${r.A8}`);
  assert.ok(Math.abs(r.A4 - Math.abs(axes - diagonales) / (axes + diagonales)) < 1e-12, `A4 ${r.A4}`);
  assert.ok(Math.abs(r.axesDiagonales - axes / diagonales) < 1e-12);
});

// Arbitrage 1 du directeur sur le lot 0b : J1-06 se mesure sur la partie de référence dont les grains tournent autour du
// départ (60, 45) d'un angle tiré de la graine, θ = graine × 137,507 764° (mod 360°) : x' = 60 + rnd((x − 60)·cos θ −
// (y − 45)·sin θ), y' = 45 + rnd((x − 60)·sin θ + (y − 45)·cos θ), rayon et quantité inchangés. sceneReference prend une
// option `grains` (GRAINS9 par défaut) ; la trigonométrie reste dans tools/anisotropie.mjs (--tourner).
test('J1-06 : grains tournés autour du départ (θ = graine × 137,507 764°), rayon et quantité inchangés ; sceneReference prend `grains`, GRAINS9 par défaut', async () => {
  const { sceneReference, GRAINS9 } = await import('../src/logique/scenes.js');
  const { grainsTournes, mesurerPartie } = await import('../tools/anisotropie.mjs');
  const poses = monde => monde.etat.gisements.filter(Boolean).map(g => [g.x, g.y, g.rayon, g.initial]);
  // par défaut, rien ne change : les neuf grains du prototype
  const defaut = sceneReference({ graine: 3 }).monde;
  assert.deepEqual(poses(defaut).map(p => p.slice(0, 3)), GRAINS9.map(g => g.slice(0, 3)));
  // graine 1 : θ = 137,507 764°, le grain (38, 30) va en (86, 41) (calcul à la main : x' = 60 + rnd(26,35), y' = 45 + rnd(−3,80))
  const t1 = grainsTournes(1);
  assert.equal(t1.length, GRAINS9.length);
  assert.deepEqual(t1[0], GRAINS9[0], 'le grain du départ ne bouge pas');
  assert.deepEqual(t1[1], [86, 41, 3, 60]);
  t1.forEach((g, a) => { assert.equal(g[2], GRAINS9[a][2], 'rayon inchangé'); assert.equal(g[3], GRAINS9[a][3], 'quantité inchangée'); });
  // graine 0 : aucun tour ; distances au départ gardées à une cellule près
  assert.deepEqual(grainsTournes(0), GRAINS9);
  for (const graine of [1, 2, 7, 20]) grainsTournes(graine).forEach((g, a) => {
    const d = Math.hypot(g[0] - 60, g[1] - 45), d0 = Math.hypot(GRAINS9[a][0] - 60, GRAINS9[a][1] - 45);
    assert.ok(Math.abs(d - d0) <= 1, `graine ${graine}, grain ${a} : distance ${d} contre ${d0}`);
  });
  // la scène les pose (quantité : celle du grain sur chaque cellule de son disque) et l'outil les prend avec --tourner
  const tourne = sceneReference({ graine: 1, grains: t1 }).monde;
  assert.deepEqual(poses(tourne).map(p => p.slice(0, 3)), t1.map(g => g.slice(0, 3)));
  assert.deepEqual(poses(tourne).map(p => p[3]), poses(defaut).map(p => p[3]), 'mêmes quantités');
  const { monde } = mesurerPartie({ graine: 1, duree: 0, tourner: true });
  assert.deepEqual(poses(monde).map(p => p.slice(0, 2)), t1.map(g => g.slice(0, 2)));
});
