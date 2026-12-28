// PLASMODE v2 — anisotropie du réseau (cahier du jalon 1, § 7.4, tâche 7 ; critères J1-06 et J1-06b) : à la fin d'une
// partie, A4, A8 et le rapport axes/diagonales des tronçons du squelette de l'organisme (segments d'au moins 8 cellules,
// coupés en tronçons de 8 à 15 cellules par couperTroncons ; θ direction de la corde d'un tronçon, L son nombre de
// cellules). A4 = |Σ L·(cos 4θ, sin 4θ)|/Σ L : 1 quand tous les tronçons suivent les axes (ou tous les diagonales), 0 sans
// préférence entre axes et diagonales ; A8 de même avec 8θ : 1 quand ils suivent tous les huit directions de la maille
// (la croix), 0 sans direction préférée. Le rapport axes/diagonales vaut 1 sans préférence. Outil hors logique : le
// squelette est extrait une dernière fois à la fin de la partie (preparer et extraire, comme une passe des structures).
//
//   node tools/anisotropie.mjs [--scene reference] [--sans-joueur] [--b 0.15] [--graines 1-10] [--duree 3000] [--cap 0|1]
//                              [--tourner] [--json] [--images]
//
// --scene reference : la partie de référence (sceneReference, jouée par le joueur scripté du prototype ; --sans-joueur :
//   la même boîte sans joueur). --b : bruitLongueur. --graines : « a-b » ou une liste « 1,4,7 ». --duree : en tics.
// --cap 1 : cap continu allumé (interrupteur capContinu de pointes.js) ; 0 (par défaut) : la règle des huit directions.
// --json : une ligne JSON par graine, puis le résumé. --images : shots/anisotropie-cap<0|1>-g<graine>.png.
// --tourner (arbitrage 1 du directeur sur le lot 0b, mesure de J1-06) : les grains tournent autour du départ (60, 45)
//   d'un angle tiré de la graine, θ = graine × 137,507 764° (mod 360°), rayon et quantité inchangés (grainsTournes) ; le
//   résumé donne alors A4 et A8 des tronçons des graines réunis, et le plancher de bruit : A4 et A8 d'un réseau sans
//   direction préférée de mêmes tronçons (mêmes longueurs, directions tirées au hasard, 20 000 tirages fixés).

import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { avancer } from '../src/logique/monde.js';
import { sceneReference, creerJoueurPrototype, GRAINS9 } from '../src/logique/scenes.js';
import { preparer } from '../src/logique/structures/installation.js';
import { extraire } from '../src/logique/structures/extraction.js';
import { creerTroncons, couperTroncons, anisotropie } from '../src/logique/structures/troncons.js';

/** Graines « a-b » ou « a,b,c ». */
export function lireGraines(texte) {
  const m = /^(\d+)-(\d+)$/.exec(texte);
  if (m) { const a = Number(m[1]), b = Number(m[2]), l = []; for (let g = a; g <= b; g++) l.push(g); return l; }
  return texte.split(',').map(Number);
}

/** Les grains de la partie de référence (GRAINS9) tournés autour du départ (60, 45) de θ = graine × 137,507 764°
 * (mod 360°) : x' = 60 + rnd((x − 60)·cos θ − (y − 45)·sin θ), y' = 45 + rnd((x − 60)·sin θ + (y − 45)·cos θ). */
export function grainsTournes(graine) {
  const t = ((graine * 137.507764) % 360) * Math.PI / 180, c = Math.cos(t), s = Math.sin(t);
  return GRAINS9.map(([x, y, r, q]) => [60 + Math.round((x - 60) * c - (y - 45) * s), 45 + Math.round((x - 60) * s + (y - 45) * c), r, q]);
}

/** A4 et A8 moyens d'un réseau sans direction préférée de tronçons de longueurs `longueurs` (directions uniformes,
 * `tirages` réseaux d'un tirage fixé) : le plancher de bruit de la mesure à cette taille. */
export function plancherBruit(longueurs, tirages = 20000) {
  let x = 0x9e3779b9 >>> 0;
  const alea = () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; };
  const somme = longueurs.reduce((a, l) => a + l, 0);
  let a4 = 0, a8 = 0, sous = 0;
  for (let t = 0; t < tirages; t++) {
    let c4 = 0, s4 = 0, c8 = 0, s8 = 0;
    for (const l of longueurs) { const th = 2 * Math.PI * alea(); c4 += l * Math.cos(4 * th); s4 += l * Math.sin(4 * th); c8 += l * Math.cos(8 * th); s8 += l * Math.sin(8 * th); }
    const A4 = Math.hypot(c4, s4) / somme; a4 += A4; a8 += Math.hypot(c8, s8) / somme; sous += A4 <= 0.15 ? 1 : 0;
  }
  return { A4: a4 / tirages, A8: a8 / tirages, partSous015: sous / tirages, tirages };
}

/** Une partie de référence jouée `duree` tics ; rend { monde, org, mesure } (A4, A8, axesDiagonales, n, longueur et les
 * longueurs des tronçons). `tourner` : grains tournés (grainsTournes). */
export function mesurerPartie({ graine, b = 0.15, duree = 3000, cap = 0, joueur = true, tourner = false }) {
  const { monde, org } = sceneReference({ graine, bruitLongueur: b, surcharges: { capContinu: cap }, grains: tourner ? grainsTournes(graine) : GRAINS9 });
  const j = joueur ? creerJoueurPrototype(monde, org) : null;
  for (let t = 0; t < duree; t++) { if (j) j.tic(); avancer(monde); }
  const X = monde.travail.structures, troncons = creerTroncons(4096);
  preparer(monde, X, org); extraire(monde, X);
  couperTroncons(X, troncons, { longueurMin: 8, Dmin: 0 });
  const mesure = anisotropie(X, troncons);
  mesure.deborde = troncons.deborde; mesure.cellules = org.n;
  // les longueurs des tronçons comptés (corde non nulle, comme anisotropie)
  mesure.longueurs = [];
  for (let a = 0; a < troncons.n; a++) {
    const q0 = X.segCells[troncons.deb[a]], q1 = X.segCells[troncons.fin[a] - 1];
    if (q0 !== q1) mesure.longueurs.push(troncons.fin[a] - troncons.deb[a]);
  }
  return { monde, org, mesure };
}

if (process.argv[1] && process.argv[1].endsWith('anisotropie.mjs')) {
  const args = process.argv.slice(2), o = { scene: 'reference', joueur: true, b: 0.15, graines: lireGraines('1-10'), duree: 3000, cap: 0, tourner: false, json: false, images: false };
  for (let a = 0; a < args.length; a++) {
    const v = args[a];
    if (v === '--scene') o.scene = args[++a];
    else if (v === '--sans-joueur') o.joueur = false;
    else if (v === '--b') o.b = Number(args[++a]);
    else if (v === '--graines') o.graines = lireGraines(args[++a]);
    else if (v === '--duree') o.duree = Number(args[++a]);
    else if (v === '--cap') o.cap = Number(args[++a]);
    else if (v === '--tourner') o.tourner = true;
    else if (v === '--json') o.json = true;
    else if (v === '--images') o.images = true;
    else throw new Error(`anisotropie : option inconnue ${v}`);
  }
  if (o.scene !== 'reference') throw new Error(`anisotropie : scène inconnue « ${o.scene} » (seule « reference » existe)`);
  const f = (x, n = 3) => Number.isFinite(x) ? x.toFixed(n) : String(x);
  const lignes = [];
  for (const graine of o.graines) {
    const { monde, org, mesure } = mesurerPartie({ graine, b: o.b, duree: o.duree, cap: o.cap, joueur: o.joueur, tourner: o.tourner });
    const ligne = { graine, cap: o.cap, b: o.b, duree: o.duree, joueur: o.joueur, tourner: o.tourner, longueurs: mesure.longueurs, A4: mesure.A4, A8: mesure.A8, axesDiagonales: mesure.axesDiagonales, troncons: mesure.n, longueur: mesure.longueur, cellules: mesure.cellules, deborde: mesure.deborde,
      sommes: { c4: mesure.c4, s4: mesure.s4, c8: mesure.c8, s8: mesure.s8, axes: mesure.axes, diagonales: mesure.diagonales } };
    lignes.push(ligne);
    if (o.json) console.log(JSON.stringify(ligne));
    else console.log(`graine ${graine} : A4 ${f(mesure.A4)}  A8 ${f(mesure.A8)}  axes/diagonales ${f(mesure.axesDiagonales, 2)}  tronçons ${mesure.n} (${mesure.longueur} cellules)  corps ${org.n} cellules`);
    if (o.images) {
      const { image, ecrireImage } = await import('./voir.mjs');
      const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'shots');
      ecrireImage(path.join(racine, `anisotropie-cap${o.cap}-g${graine}.png`), image(monde, { S: 5, titre: [`cap ${o.cap}  graine ${graine}  ${o.duree} tics`, `A4 ${f(mesure.A4)}  A8 ${f(mesure.A8)}`] }));
    }
  }
  const moy = cle => lignes.reduce((s, l) => s + l[cle], 0) / lignes.length;
  // les tronçons de toutes les graines réunis (sommes de L·cos 4θ… et des longueurs)
  const tot = cle => lignes.reduce((s, l) => s + l.sommes[cle], 0), L = lignes.reduce((s, l) => s + l.longueur, 0);
  const reunies = { troncons: lignes.reduce((s, l) => s + l.troncons, 0), longueur: L, A4: L > 0 ? Math.hypot(tot('c4'), tot('s4')) / L : 0, A8: L > 0 ? Math.hypot(tot('c8'), tot('s8')) / L : 0, axesDiagonales: tot('diagonales') > 0 ? tot('axes') / tot('diagonales') : Infinity };
  const resume = {
    resume: true, cap: o.cap, b: o.b, duree: o.duree, joueur: o.joueur, graines: o.graines,
    A4: { moyenne: moy('A4'), min: Math.min(...lignes.map(l => l.A4)), max: Math.max(...lignes.map(l => l.A4)) },
    A8: { moyenne: moy('A8'), min: Math.min(...lignes.map(l => l.A8)), max: Math.max(...lignes.map(l => l.A8)) },
    axesDiagonales: moy('axesDiagonales'),
    reunies,
    // (une graine sans tronçon n'a pas de mesure : le critère n'est pas tenu) ; grains tournés (arbitrage 1 du lot 0b) :
    // A4 des tronçons de toutes les graines réunis, au même seuil
    J1_06: o.tourner ? lignes.every(l => l.troncons > 0) && reunies.A4 <= 0.15 : lignes.every(l => l.troncons > 0 && l.A4 <= 0.15),
    sansTroncon: lignes.filter(l => l.troncons === 0).map(l => l.graine),
    tourner: o.tourner,
    plancher: o.tourner ? plancherBruit(lignes.flatMap(l => l.longueurs)) : null,
  };
  if (o.json) console.log(JSON.stringify(resume));
  else {
    console.log(`cap ${o.cap}, b ${o.b}, ${o.duree} tics, ${o.joueur ? 'avec' : 'sans'} joueur, graines ${o.graines.join(',')} :`);
    console.log(`  A4 moyen ${f(resume.A4.moyenne)} [${f(resume.A4.min)}, ${f(resume.A4.max)}]   A8 moyen ${f(resume.A8.moyenne)} [${f(resume.A8.min)}, ${f(resume.A8.max)}]   axes/diagonales moyen ${f(resume.axesDiagonales, 2)}`);
    console.log(`  tronçons des ${lignes.length} graines réunis (${reunies.troncons}, ${reunies.longueur} cellules) : A4 ${f(reunies.A4)}  A8 ${f(reunies.A8)}  axes/diagonales ${f(reunies.axesDiagonales, 2)}`);
    if (o.tourner) console.log(`  plancher de bruit (mêmes ${reunies.troncons} tronçons, directions au hasard, ${resume.plancher.tirages} tirages) : A4 ${f(resume.plancher.A4)}  A8 ${f(resume.plancher.A8)}  (A4 ≤ 0,15 dans ${f(100 * resume.plancher.partSous015, 1)} % des tirages)`);
    console.log(`  J1-06 (A4 ≤ 0,15 ${o.tourner ? 'sur les tronçons des graines réunis, grains tournés' : 'sur chaque graine'}) : ${resume.J1_06 ? 'tenu' : 'manqué'}${resume.sansTroncon.length ? ` (aucun tronçon, graines ${resume.sansTroncon.join(',')})` : ''}`);
  }
}
