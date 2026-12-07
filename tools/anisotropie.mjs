// PLASMODE v2 — anisotropie du réseau (cahier du jalon 1, § 7.4, tâche 7 ; critères J1-06 et J1-06b) : à la fin d'une
// partie, A4, A8 et le rapport axes/diagonales des tronçons du squelette de l'organisme (segments d'au moins 8 cellules,
// coupés en tronçons de 8 à 15 cellules par couperTroncons ; θ direction de la corde d'un tronçon, L son nombre de
// cellules). A4 = |Σ L·(cos 4θ, sin 4θ)|/Σ L : 1 quand tous les tronçons suivent les axes (ou tous les diagonales), 0 sans
// préférence entre axes et diagonales ; A8 de même avec 8θ : 1 quand ils suivent tous les huit directions de la maille
// (la croix), 0 sans direction préférée. Le rapport axes/diagonales vaut 1 sans préférence. Outil hors logique : le
// squelette est extrait une dernière fois à la fin de la partie (preparer et extraire, comme une passe des structures).
//
//   node tools/anisotropie.mjs [--scene reference] [--sans-joueur] [--b 0.15] [--graines 1-10] [--duree 3000] [--cap 0|1]
//                              [--json] [--images]
//
// --scene reference : la partie de référence (sceneReference, jouée par le joueur scripté du prototype ; --sans-joueur :
//   la même boîte sans joueur). --b : bruitLongueur. --graines : « a-b » ou une liste « 1,4,7 ». --duree : en tics.
// --cap 1 : cap continu allumé (interrupteur capContinu de pointes.js) ; 0 (par défaut) : la règle des huit directions.
// --json : une ligne JSON par graine, puis le résumé. --images : shots/anisotropie-cap<0|1>-g<graine>.png.

import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { avancer } from '../src/logique/monde.js';
import { sceneReference, creerJoueurPrototype } from '../src/logique/scenes.js';
import { preparer } from '../src/logique/structures/installation.js';
import { extraire } from '../src/logique/structures/extraction.js';
import { creerTroncons, couperTroncons, anisotropie } from '../src/logique/structures/troncons.js';

/** Graines « a-b » ou « a,b,c ». */
export function lireGraines(texte) {
  const m = /^(\d+)-(\d+)$/.exec(texte);
  if (m) { const a = Number(m[1]), b = Number(m[2]), l = []; for (let g = a; g <= b; g++) l.push(g); return l; }
  return texte.split(',').map(Number);
}

/** Une partie de référence jouée `duree` tics ; rend { monde, org, mesure } (A4, A8, axesDiagonales, n, longueur). */
export function mesurerPartie({ graine, b = 0.15, duree = 3000, cap = 0, joueur = true }) {
  const { monde, org } = sceneReference({ graine, bruitLongueur: b, surcharges: { capContinu: cap } });
  const j = joueur ? creerJoueurPrototype(monde, org) : null;
  for (let t = 0; t < duree; t++) { if (j) j.tic(); avancer(monde); }
  const X = monde.travail.structures, troncons = creerTroncons(4096);
  preparer(monde, X, org); extraire(monde, X);
  couperTroncons(X, troncons, { longueurMin: 8, Dmin: 0 });
  const mesure = anisotropie(X, troncons);
  mesure.deborde = troncons.deborde; mesure.cellules = org.n;
  return { monde, org, mesure };
}

if (process.argv[1] && process.argv[1].endsWith('anisotropie.mjs')) {
  const args = process.argv.slice(2), o = { scene: 'reference', joueur: true, b: 0.15, graines: lireGraines('1-10'), duree: 3000, cap: 0, json: false, images: false };
  for (let a = 0; a < args.length; a++) {
    const v = args[a];
    if (v === '--scene') o.scene = args[++a];
    else if (v === '--sans-joueur') o.joueur = false;
    else if (v === '--b') o.b = Number(args[++a]);
    else if (v === '--graines') o.graines = lireGraines(args[++a]);
    else if (v === '--duree') o.duree = Number(args[++a]);
    else if (v === '--cap') o.cap = Number(args[++a]);
    else if (v === '--json') o.json = true;
    else if (v === '--images') o.images = true;
    else throw new Error(`anisotropie : option inconnue ${v}`);
  }
  if (o.scene !== 'reference') throw new Error(`anisotropie : scène inconnue « ${o.scene} » (seule « reference » existe)`);
  const f = (x, n = 3) => Number.isFinite(x) ? x.toFixed(n) : String(x);
  const lignes = [];
  for (const graine of o.graines) {
    const { monde, org, mesure } = mesurerPartie({ graine, b: o.b, duree: o.duree, cap: o.cap, joueur: o.joueur });
    const ligne = { graine, cap: o.cap, b: o.b, duree: o.duree, joueur: o.joueur, A4: mesure.A4, A8: mesure.A8, axesDiagonales: mesure.axesDiagonales, troncons: mesure.n, longueur: mesure.longueur, cellules: mesure.cellules, deborde: mesure.deborde,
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
    // (une graine sans tronçon n'a pas de mesure : le critère n'est pas tenu)
    J1_06: lignes.every(l => l.troncons > 0 && l.A4 <= 0.15),
    sansTroncon: lignes.filter(l => l.troncons === 0).map(l => l.graine),
  };
  if (o.json) console.log(JSON.stringify(resume));
  else {
    console.log(`cap ${o.cap}, b ${o.b}, ${o.duree} tics, ${o.joueur ? 'avec' : 'sans'} joueur, graines ${o.graines.join(',')} :`);
    console.log(`  A4 moyen ${f(resume.A4.moyenne)} [${f(resume.A4.min)}, ${f(resume.A4.max)}]   A8 moyen ${f(resume.A8.moyenne)} [${f(resume.A8.min)}, ${f(resume.A8.max)}]   axes/diagonales moyen ${f(resume.axesDiagonales, 2)}`);
    console.log(`  tronçons des ${lignes.length} graines réunis (${reunies.troncons}, ${reunies.longueur} cellules) : A4 ${f(reunies.A4)}  A8 ${f(reunies.A8)}  axes/diagonales ${f(reunies.axesDiagonales, 2)}`);
    console.log(`  J1-06 (A4 ≤ 0,15 sur chaque graine) : ${resume.J1_06 ? 'tenu' : 'manqué'}${resume.sansTroncon.length ? ` (aucun tronçon, graines ${resume.sansTroncon.join(',')})` : ''}`);
  }
}
