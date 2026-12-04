// PLASMODE v2 — parité du portage avec le prototype « morphologie » (cahier des charges, § 7). Outil hors logique.
//
//   node tools/parite.mjs [dossier du prototype] [--pompes 0,0.25] [--secondes 60,180,360,600] [--S 5]
//
// Joue la partie de référence (boîte ronde, 9 grains, joueur scripté, graine 7) dans le prototype et dans le portage,
// avec les mêmes paramètres (la pompe est la seule valeur par défaut qui diffère : 0,25 dans le code du prototype, éteinte
// dans le portage, voir docs/v2/notes-portage.md ; on mesure donc à chaque valeur de --pompes). À chaque instant : cellules,
// biomasse, sucre extrait, prélèvement du cœur, grains reliés au cœur, longueur des veines épaisses, boucles, L/ACM, avec
// les mesures de graphe du prototype (rendu.mjs : mesures, acm) appliquées aux deux. Images côte à côte (prototype à
// gauche, portage à droite) dans shots/parite-pompe<p>.png. Le dossier du prototype est une copie (cp -r) de l'instantané.

import path from 'node:path';
import { existsSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { avancer } from '../src/logique/monde.js';
import { sceneReference, creerJoueurPrototype } from '../src/logique/scenes.js';
import { image, mosaique, ecrireImage } from './voir.mjs';

const args = process.argv.slice(2), o = { dossier: '/tmp/proto-corps', pompes: [0, 0.25], secondes: [60, 180, 360, 600], S: 5 };
for (let a = 0; a < args.length; a++) {
  const v = args[a];
  if (v === '--pompes') o.pompes = args[++a].split(',').map(Number);
  else if (v === '--secondes') o.secondes = args[++a].split(',').map(Number);
  else if (v === '--S') o.S = Number(args[++a]);
  else o.dossier = v;
}
if (!existsSync(path.join(o.dossier, 'reseau.mjs'))) throw new Error(`parite : pas de prototype dans ${o.dossier} (copier l'instantané avec cp -r)`);
const charger = f => import(pathToFileURL(path.join(path.resolve(o.dossier), f)).href);
const { boiteRonde, grain, semer, Joueur, GRAINS9, grainsRelies } = await charger('scenes.mjs');
const rendu = await charger('rendu.mjs');
const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'shots');

// --- mesures du portage, dans les formes qu'attendent les mesures du prototype ---
const vueGraphe = (monde, org) => ({ W: monde.L, H: monde.H, N: monde.N, n: org.n, list: org.liste, D: monde.D });
function grainsReliesPortage(monde, org) {
  const vu = new Uint8Array(monde.N), c = org.etat.coeur, pile = [];
  if (c >= 0 && monde.proprio[c] === org.id) { vu[c] = 1; pile.push(c); }
  while (pile.length) { const i = pile.pop(); for (let d = 0; d < 8; d++) { const j = i + monde.voisin[d]; if (monde.proprio[j] === org.id && !vu[j]) { vu[j] = 1; pile.push(j); } } }
  const relies = [];
  for (const g of monde.etat.gisements) {
    if (!g) continue; let ok = false;
    for (let y = -g.rayon; y <= g.rayon && !ok; y++) for (let x = -g.rayon; x <= g.rayon; x++) if (x * x + y * y <= g.rayon * g.rayon && vu[(g.y + y) * monde.L + g.x + x]) { ok = true; break; }
    if (ok) relies.push([g.x, g.y]);
  }
  return relies;
}
const somme = (t, liste, n) => { let s = 0; for (let a = 0; a < n; a++) s += t[liste[a]]; return s; };

function ligne(nom, v) {
  return `${nom.padEnd(9)} cellules ${String(v.cellules).padStart(4)}  biomasse ${v.biomasse.toFixed(1).padStart(6)}  extrait ${v.extrait.toFixed(0).padStart(5)}  coeur ${v.coeur.toFixed(0).padStart(4)}` +
    `  nees ${String(v.nees).padStart(4)}  mortes ${String(v.mortes).padStart(4)}  relies ${v.relies}  L ${v.longueur.toFixed(0).padStart(4)}  boucles ${String(v.boucles).padStart(2)}  L/ACM ${v.lacm}  its ${v.its}`;
}

for (const pompe of o.pompes) {
  // le prototype
  const M = boiteRonde({ pompe }, 7);
  for (const [gx, gy, gr, q] of GRAINS9) grain(M, gx, gy, gr, q);
  semer(M, 60, 45, 2);
  const J = new Joueur(M);
  // le portage
  const { monde, org } = sceneReference({ surcharges: { pompe } });
  const joueur = creerJoueurPrototype(monde, org);
  const images = [], fin = Math.max(...o.secondes) * 10;
  console.log(`\n=== pompe ${pompe} ===`);
  for (let t = 1; t <= fin; t++) {
    J.tic(); M.step();
    joueur.tic(); avancer(monde);
    if (t === 2) {   // l'attrait de la première intention (choisie au tic 1) : le même champ des deux côtés
      let ecart = 0, pos = 0; for (let i = 0; i < M.N; i++) { const e = Math.abs(M.pref[i] - org.attrait[i]); if (e > ecart) ecart = e; if (org.attrait[i] > 0) pos++; }
      console.log(`attrait de la première intention : ${pos} cellules > 0, écart maximal au prototype ${ecart}`);
    }
    if (t % 10 || !o.secondes.includes(t / 10)) continue;
    const gP = rendu.mesures(M), rP = grainsRelies(M).map(g => M.grains[g]), aP = rendu.acm(rP);
    const vP = { cellules: M.n, biomasse: somme(M.m, M.list, M.n), extrait: M.aExt, coeur: M.aCoeur, nees: M.born, mortes: M.dead, relies: rP.length,
      longueur: gP.longueur, boucles: gP.boucles, lacm: aP > 0 ? (gP.longueur / aP).toFixed(2) : '-', its: M.its };
    const gQ = rendu.mesures(vueGraphe(monde, org)), rQ = grainsReliesPortage(monde, org), aQ = rendu.acm(rQ), cu = org.etat.cumul;
    const vQ = { cellules: org.n, biomasse: somme(monde.m, org.liste, org.n), extrait: cu.extrait[0], coeur: cu.coeur[0], nees: org.etat.nees, mortes: org.etat.mortes, relies: rQ.length,
      longueur: gQ.longueur, boucles: gQ.boucles, lacm: aQ > 0 ? (gQ.longueur / aQ).toFixed(2) : '-', its: org.etat.iterations };
    console.log(`t=${t / 10}s`); console.log(ligne('prototype', vP)); console.log(ligne('portage', vQ));
    const titre = v => [`t=${t / 10}s cellules ${v.cellules} biomasse ${v.biomasse.toFixed(0)}`, `relies ${v.relies}  L ${v.longueur.toFixed(0)}  boucles ${v.boucles}`];
    images.push(rendu.image(M, { S: o.S, cadre: M.cadre, grains: M.grains, titre: ['prototype', ...titre(vP)] }));
    images.push(image(monde, { S: o.S, titre: ['portage', ...titre(vQ)] }));
  }
  const chemin = path.join(racine, `parite-pompe${pompe}.png`);
  ecrireImage(chemin, mosaique(images, 2)); console.log(chemin);
}
