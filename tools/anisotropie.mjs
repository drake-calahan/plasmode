// PLASMODE v2 — anisotropie de la maille : la partie de référence sans et avec bruit des longueurs d'arêtes, et
// l'histogramme des directions des veines épaisses dans les deux cas (outil hors logique).
//
//   node tools/anisotropie.mjs [--bruit 0.15] [--secondes 600] [--graines 7,1,2,3] [--seuil 20] [--rayon 3]
//
// Pour chaque veine épaisse (D ≥ seuil), deux mesures de direction :
//  - la direction de ses arêtes (Est-Ouest, Nord-Sud, deux diagonales), pondérée par la longueur ;
//  - sa direction locale : pour chaque cellule touchée par une veine épaisse, l'axe principal des cellules de veine
//    épaisse à moins de --rayon cellules (3 par défaut ; analyse en composantes principales), gardé quand elles dessinent un trait (la
//    seconde valeur propre fait moins du quart de la première) ; angle dans [0°, 180°), classes de 15° centrées sur
//    0°, 15°, …, 165°. Indice d'anisotropie : part des directions dans les classes des axes et des diagonales
//    (0°, 45°, 90°, 135°) ; un réseau sans direction préférée en met 4/12 = 0,33.
// Écrit shots/anisotropie-reference.png (images à b = 0 et b = bruit, première graine) et shots/anisotropie-directions.png.

import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { avancer } from '../src/logique/monde.js';
import { sceneReference, creerJoueurPrototype } from '../src/logique/scenes.js';
import { image, mosaique, ecrireImage, texte } from './voir.mjs';

const args = process.argv.slice(2), o = { bruit: 0.15, secondes: 600, graines: [7, 1, 2, 3], seuil: 20, rayon: 3 };
for (let a = 0; a < args.length; a++) {
  const v = args[a];
  if (v === '--bruit') o.bruit = Number(args[++a]);
  else if (v === '--secondes') o.secondes = Number(args[++a]);
  else if (v === '--graines') o.graines = args[++a].split(',').map(Number);
  else if (v === '--seuil') o.seuil = Number(args[++a]);
  else if (v === '--rayon') o.rayon = Number(args[++a]);
  else throw new Error(`anisotropie : option inconnue ${v}`);
}
const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'shots');
const DX = [1, 0, 1, -1], DY = [0, 1, 1, 1], LONG = [1, 1, Math.SQRT2, Math.SQRT2], RAYON = o.rayon, CLASSES = 12;

/** Directions des veines épaisses d'un organisme : arêtes (4 directions, longueur) et directions locales (12 classes de 15°). */
function directions(monde, org, seuil, aretes, cordes) {
  const L = monde.L, voisins = new Map();   // cellule → cellules reliées par une veine épaisse
  const relier = (i, j) => { if (!voisins.has(i)) voisins.set(i, []); voisins.get(i).push(j); };
  for (let a = 0; a < org.n; a++) {
    const i = org.liste[a];
    for (let k = 0; k < 4; k++) {
      const j = i + DX[k] + L * DY[k]; if (monde.proprio[j] !== org.id || monde.D[4 * i + k] < seuil) continue;
      aretes[k] += LONG[k]; relier(i, j); relier(j, i);
    }
  }
  // direction locale : axe principal des cellules de veine épaisse à moins de RAYON cellules
  for (const [i] of voisins) {
    let n = 0, sx = 0, sy = 0, sxx = 0, syy = 0, sxy = 0;
    for (let dy = -RAYON; dy <= RAYON; dy++) for (let dx = -RAYON; dx <= RAYON; dx++) {
      if (dx * dx + dy * dy > RAYON * RAYON || !voisins.has(i + dx + L * dy)) continue;
      n++; sx += dx; sy += dy; sxx += dx * dx; syy += dy * dy; sxy += dx * dy;
    }
    if (n < 4) continue;
    const mx = sx / n, my = sy / n, cxx = sxx / n - mx * mx, cyy = syy / n - my * my, cxy = sxy / n - mx * my;
    const moy = (cxx + cyy) / 2, r = Math.sqrt(((cxx - cyy) / 2) ** 2 + cxy * cxy), l1 = moy + r, l2 = moy - r;
    if (!(l1 > 0) || l2 > 0.25 * l1) continue;
    let angle = 0.5 * Math.atan2(2 * cxy, cxx - cyy) * 180 / Math.PI; if (angle < 0) angle += 180; if (angle >= 180) angle -= 180;
    cordes[Math.round(angle / 15) % CLASSES]++;
  }
}

function partie(graine, bruit) {
  const { monde, org } = sceneReference({ graine, bruitLongueur: bruit, regles: { structures: false } });
  const joueur = creerJoueurPrototype(monde, org);
  for (let t = 0; t < o.secondes * 10; t++) { joueur.tic(); avancer(monde); }
  return { monde, org };
}

const resultats = [], vues = [];
for (const bruit of [0, o.bruit]) {
  const aretes = [0, 0, 0, 0], cordes = new Array(CLASSES).fill(0);
  for (const graine of o.graines) {
    const { monde, org } = partie(graine, bruit);
    directions(monde, org, o.seuil, aretes, cordes);
    if (graine === o.graines[0]) vues.push(image(monde, { S: 5, titre: [`bruitLongueur ${bruit}  graine ${graine}  t=${o.secondes}s`, `cellules ${org.n}`] }));
  }
  const totalA = aretes.reduce((a, b) => a + b, 0), totalC = cordes.reduce((a, b) => a + b, 0);
  const axes = (cordes[0] + cordes[3] + cordes[6] + cordes[9]) / totalC;
  resultats.push({ bruit, aretes, cordes, totalA, totalC, axes });
  console.log(`bruitLongueur ${bruit} (graines ${o.graines.join(',')}, ${o.secondes} s) : veines épaisses ${totalA.toFixed(0)} cellules de long`);
  console.log(`  arêtes  : Est-Ouest ${(aretes[0] / totalA).toFixed(3)}  Nord-Sud ${(aretes[1] / totalA).toFixed(3)}  diagonale SE ${(aretes[2] / totalA).toFixed(3)}  diagonale SO ${(aretes[3] / totalA).toFixed(3)}`);
  console.log(`  directions locales (${totalC}) : ${cordes.map((c, k) => `${k * 15}°:${(c / totalC).toFixed(3)}`).join('  ')}`);
  console.log(`  indice d'anisotropie (part des directions locales sur les axes et les diagonales, 0,33 sans direction préférée) : ${axes.toFixed(3)}`);
}
ecrireImage(path.join(racine, 'anisotropie-reference.png'), mosaique(vues, 2));

// histogrammes en barres, côte à côte
const W = 420, H = 260, graphes = resultats.map(r => {
  const px = new Uint8Array(W * H * 3).fill(14), img = { w: W, h: H, px }, haut = Math.max(...r.cordes) / r.totalC, bas = H - 30, l = 28;
  for (let k = 0; k < CLASSES; k++) {
    const f = r.cordes[k] / r.totalC, hBarre = Math.round((bas - 40) * f / Math.max(haut, 1e-9)), x0 = 14 + k * (l + 5);
    const col = k % 3 === 0 ? [255, 170, 60] : [90, 150, 235];
    for (let y = bas - hBarre; y < bas; y++) for (let x = x0; x < x0 + l; x++) { const p = (y * W + x) * 3; px[p] = col[0]; px[p + 1] = col[1]; px[p + 2] = col[2]; }
    texte(img, x0 + 2, bas + 6, String(k * 15), 2);
  }
  texte(img, 10, 8, `bruit ${r.bruit}  indice ${r.axes.toFixed(2)}`, 2);
  texte(img, 10, 24, `directions locales ${r.totalC}  orange : axes et diagonales`, 1);
  return img;
});
ecrireImage(path.join(racine, 'anisotropie-directions.png'), mosaique(graphes, 2));
console.log(path.join(racine, 'anisotropie-reference.png'));
console.log(path.join(racine, 'anisotropie-directions.png'));
