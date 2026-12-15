// PLASMODE v2 — parité du portage avec le prototype « morphologie » (cahier des charges, § 7). Outil hors logique.
//
//   node tools/parite.mjs [dossier du prototype] [--pompes 0,0.25] [--secondes 60,180,360,600] [--S 5] [--graines 1,2,3]
//   node tools/parite.mjs [dossier] --coupe 200,53,42,57,38   (la même coupe dans les deux modèles)
//   --proto nom=valeur (paramètre du prototype, par exemple --proto tol=1e-6), --param nom=valeur (paramètre du portage)
//
// Joue la partie de référence (boîte ronde, 9 grains, joueur scripté, graine 7) dans le prototype et dans le portage,
// avec leurs valeurs par défaut (les mêmes depuis l'alignement sur la version finale) ; --pompes impose la pompe aux deux.
// À chaque instant : cellules, biomasse, sucre extrait, prélèvement du cœur (cumul, et livraison moyenne des 60 dernières
// secondes), grains reliés au cœur, longueur et volume des veines épaisses (D ≥ SEUIL du prototype : 20), boucles, part
// des ponts, L/ACM, avec les mesures de graphe du prototype (rendu.mjs : mesures, acm) appliquées aux deux. Images côte
// à côte (prototype à gauche, portage à droite) dans shots/parite-defaut.png (ou parite-pompe<p>.png). Avec --graines :
// moyennes sur ces graines, sans images (la dynamique est chaotique, une partie n'est qu'un tirage). Avec --coupe
// t,x0,y0,x1,y1 : à t secondes, la même coupe (rayon 1,6) dans les deux modèles, puis 180 s de suivi (grains reliés au
// cœur, livraison au cœur lissée sur 12 s) : le reroutage ; images dans shots/parite-coupe-defaut.png. Le dossier du
// prototype est une copie (cp -r) de sa version finale (/tmp/proto-final par défaut).

import path from 'node:path';
import { existsSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { avancer, ouverte } from '../src/logique/monde.js';
import { sceneReference, creerJoueurPrototype } from '../src/logique/scenes.js';
import { couperSegment } from '../src/logique/coupe.js';
import { celluleCoeur } from '../src/logique/coeur.js';
import { image, mosaique, ecrireImage } from './voir.mjs';

const args = process.argv.slice(2), o = { dossier: '/tmp/proto-final', pompes: [null], secondes: [60, 180, 360, 600], S: 5, graines: null, coupe: null, proto: {}, param: {} };
for (let a = 0; a < args.length; a++) {
  const v = args[a];
  if (v === '--pompes') o.pompes = args[++a].split(',').map(Number);   // imposées aux deux modèles
  else if (v === '--secondes') o.secondes = args[++a].split(',').map(Number);
  else if (v === '--S') o.S = Number(args[++a]);
  else if (v === '--graines') o.graines = args[++a].split(',').map(Number);
  else if (v === '--coupe') o.coupe = args[++a].split(',').map(Number);
  else if (v === '--proto') { const [nom, x] = args[++a].split('='); o.proto[nom] = Number(x); }
  else if (v === '--param') { const [nom, x] = args[++a].split('='); o.param[nom] = Number(x); }
  else o.dossier = v;
}
if (!existsSync(path.join(o.dossier, 'reseau.mjs'))) throw new Error(`parite : pas de prototype dans ${o.dossier} (copier sa version finale avec cp -r)`);
const charger = f => import(pathToFileURL(path.join(path.resolve(o.dossier), f)).href);
const { boiteRonde, grain, semer, Joueur, GRAINS9, grainsRelies } = await charger('scenes.mjs');
const rendu = await charger('rendu.mjs');
const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'shots');
const SEUIL = rendu.SEUIL ?? 8;                              // veine « épaisse » : D ≥ SEUIL (20 dans la version finale)
const surcharges = pompe => pompe === null ? {} : { pompe };   // null : les valeurs par défaut de chaque modèle
const surchargesP = pompe => ({ ...surcharges(pompe), ...o.proto }), surchargesQ = pompe => ({ ...surcharges(pompe), ...o.param });
const nomReglage = pompe => pompe === null ? 'defaut' : `pompe${pompe}`;

// --- mesures du portage, dans les formes qu'attendent les mesures du prototype ---
const vueGraphe = (monde, org) => ({ W: monde.L, H: monde.H, N: monde.N, n: org.n, list: org.liste, D: monde.D });
function grainsReliesPortage(monde, org) {
  const vu = new Uint8Array(monde.N), c = celluleCoeur(org), pile = [];
  if (c >= 0 && monde.proprio[c] === org.id) { vu[c] = 1; pile.push(c); }
  // (par des pas ouverts : une diagonale fermée par un mur ne relie pas)
  while (pile.length) { const i = pile.pop(); for (let d = 0; d < 8; d++) { const j = i + monde.voisin[d]; if (monde.proprio[j] === org.id && !vu[j] && ouverte(monde, i, d)) { vu[j] = 1; pile.push(j); } } }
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
  return `${nom.padEnd(9)} cellules ${v.cellules.toFixed(0).padStart(4)}  biomasse ${v.biomasse.toFixed(1).padStart(6)}  extrait ${v.extrait.toFixed(0).padStart(5)}  coeur ${v.coeur.toFixed(0).padStart(4)}` +
    `  livre ${v.livre.toFixed(2)}  nees ${v.nees.toFixed(0).padStart(4)}  mortes ${v.mortes.toFixed(0).padStart(4)}  relies ${v.relies.toFixed(1)}  L ${v.longueur.toFixed(0).padStart(4)}` +
    `  vol ${v.volume.toFixed(0).padStart(4)}  boucles ${v.boucles.toFixed(1).padStart(4)}  ponts ${v.ponts.toFixed(2)}  L/ACM ${v.lacm.toFixed(2)}  its ${v.its.toFixed(0)}  coeur a ${v.depl.toFixed(1)} cases`;
}

// Mesures d'un instant, dans le prototype (M) et dans le portage (monde, org).
// `livre` : prélèvement moyen du cœur (sucre/s) sur les 60 secondes qui précèdent (cumuls de chaque seconde dans `hist`).
const livraison = (hist, s) => s >= 60 ? (hist[s] - hist[s - 60]) / 60 : hist[s] / Math.max(1, s);
function mesurerPrototype(M, hist) {
  const g = rendu.mesures(M, SEUIL), r = grainsRelies(M).map(i => M.grains[i]), a = rendu.acm(r), c = M.coeur;
  return { cellules: M.n, biomasse: somme(M.m, M.list, M.n), extrait: M.aExt, coeur: M.aCoeur, livre: livraison(hist, hist.length - 1), nees: M.born, mortes: M.dead, relies: r.length,
    longueur: g.longueur, volume: g.volume, boucles: g.boucles, ponts: g.ponts, lacm: a > 0 ? g.longueur / a : 0, its: M.its, depl: Math.hypot(c % M.W - 60, ((c / M.W) | 0) - 45) };
}
function mesurerPortage(monde, org, hist) {
  const g = rendu.mesures(vueGraphe(monde, org), SEUIL), r = grainsReliesPortage(monde, org), a = rendu.acm(r), cu = org.etat.cumul, c = celluleCoeur(org);
  return { cellules: org.n, biomasse: somme(monde.m, org.liste, org.n), extrait: cu.extrait[0], coeur: cu.coeur[0], livre: livraison(hist, hist.length - 1), nees: org.etat.nees, mortes: org.etat.mortes, relies: r.length,
    longueur: g.longueur, volume: g.volume, boucles: g.boucles, ponts: g.ponts, lacm: a > 0 ? g.longueur / a : 0, its: org.etat.iterations, depl: Math.hypot(c % monde.L - 60, ((c / monde.L) | 0) - 45) };
}

/** Joue la partie de référence dans les deux modèles ; rend les mesures aux instants demandés (et les images si S > 0). */
function jouer(pompe, graine, secondes, S, journal) {
  const M = boiteRonde(surchargesP(pompe), graine);
  for (const [gx, gy, gr, q] of GRAINS9) grain(M, gx, gy, gr, q);
  semer(M, 60, 45, 2);
  const J = new Joueur(M);
  const { monde, org } = sceneReference({ graine, surcharges: surchargesQ(pompe), regles: { structures: false } });
  const joueur = creerJoueurPrototype(monde, org);
  const images = [], mesures = [], fin = Math.max(...secondes) * 10, histP = [0], histQ = [0];
  for (let t = 1; t <= fin; t++) {
    J.tic(); M.step();
    joueur.tic(); avancer(monde);
    if (t % 10 === 0) { histP.push(M.aCoeur); histQ.push(org.etat.cumul.coeur[0]); }
    if (t === 2 && journal) {   // l'attrait de la première intention (choisie au tic 1) : le même champ des deux côtés
      let ecart = 0, pos = 0; for (let i = 0; i < M.N; i++) { const e = Math.abs(M.pref[i] - org.attrait[i]); if (e > ecart) ecart = e; if (org.attrait[i] > 0) pos++; }
      console.log(`attrait de la première intention : ${pos} cellules > 0, écart maximal au prototype ${ecart}`);
    }
    if (t % 10 || !secondes.includes(t / 10)) continue;
    const vP = mesurerPrototype(M, histP), vQ = mesurerPortage(monde, org, histQ);
    mesures.push({ t: t / 10, vP, vQ });
    if (journal) { console.log(`t=${t / 10}s`); console.log(ligne('prototype', vP)); console.log(ligne('portage', vQ)); }
    if (S > 0) {
      const titre = v => [`t=${t / 10}s cellules ${v.cellules} biomasse ${v.biomasse.toFixed(0)}`, `relies ${v.relies}  L ${v.longueur.toFixed(0)}  boucles ${v.boucles}`];
      images.push(rendu.image(M, { S, cadre: M.cadre, grains: M.grains, titre: ['prototype', ...titre(vP)] }));
      images.push(image(monde, { S, seuil: SEUIL, style: 'prototype', titre: ['portage', ...titre(vQ)] }));
    }
  }
  return { mesures, images };
}

/** La même coupe dans les deux modèles (graine 7), puis 180 s de suivi : grains reliés au cœur, livraison au cœur. */
function couper(pompe, [tc, x0, y0, x1, y1]) {
  const M = boiteRonde(surchargesP(pompe), 7);
  for (const [gx, gy, gr, q] of GRAINS9) grain(M, gx, gy, gr, q);
  semer(M, 60, 45, 2);
  const J = new Joueur(M);
  const { monde, org } = sceneReference({ surcharges: surchargesQ(pompe), regles: { structures: false } });
  const joueur = creerJoueurPrototype(monde, org);
  const lP = [], lQ = [], images = [], moy = t => t.reduce((a, b) => a + b, 0) / t.length, T = tc * 10;
  const vue = (titre, tp, tq) => {
    images.push(rendu.image(M, { S: 4, cadre: M.cadre, grains: M.grains, titre: [`prototype ${titre}`, `livre ${moy(lP).toFixed(2)}  relies ${grainsRelies(M).length}`] }));
    images.push(image(monde, { S: 4, seuil: SEUIL, style: 'prototype', titre: [`portage ${titre}`, `livre ${moy(lQ).toFixed(2)}  relies ${grainsReliesPortage(monde, org).length}`] }));
  };
  for (let t = 1; t <= T + 1800; t++) {
    J.tic(); M.step(); joueur.tic(); avancer(monde);
    lP.push(M.livre); lQ.push(org.etat.prelevement[0]); if (lP.length > 120) { lP.shift(); lQ.shift(); }
    if (t === T) {
      vue('avant la coupe');
      const nP = M.n, nQ = org.n;
      M.couper(x0, y0, x1, y1, 1.6); couperSegment(monde, org, x0, y0, x1, y1, 1.6);
      console.log(`coupe (${x0},${y0})-(${x1},${y1}) à ${tc} s : prototype ${nP - M.n} cellules tuées, portage ${nQ - org.n}`);
    }
    if (t > T && (t - T) % 100 === 0) {
      console.log(`  +${(t - T) / 10} s  prototype : relies ${grainsRelies(M).length}  livre ${moy(lP).toFixed(2)}  cellules ${M.n}   |   portage : relies ${grainsReliesPortage(monde, org).length}  livre ${moy(lQ).toFixed(2)}  cellules ${org.n}`);
      if ([300, 900, 1800].includes(t - T)) vue(`+${(t - T) / 10}s`);
    }
  }
  const chemin = path.join(racine, `parite-coupe-${nomReglage(pompe)}.png`);
  ecrireImage(chemin, mosaique(images, 2)); console.log(chemin);
}

if (o.coupe) {
  for (const pompe of o.pompes) { console.log(`\n=== coupe, ${nomReglage(pompe)}, graine 7 ===`); couper(pompe, o.coupe); }
} else if (!o.graines) {
  for (const pompe of o.pompes) {
    console.log(`\n=== ${nomReglage(pompe)}, graine 7 ===`);
    const { images } = jouer(pompe, 7, o.secondes, o.S, true);
    const chemin = path.join(racine, `parite-${nomReglage(pompe)}.png`);
    ecrireImage(chemin, mosaique(images, 2)); console.log(chemin);
  }
} else {
  // moyennes sur plusieurs graines (la dynamique est chaotique : une partie n'est qu'un tirage)
  // (moyenne, puis minimum et maximum sur les graines de chaque grandeur)
  for (const pompe of o.pompes) {
    const valeurs = new Map();
    for (const graine of o.graines) {
      for (const { t, vP, vQ } of jouer(pompe, graine, o.secondes, 0, false).mesures) {
        if (!valeurs.has(t)) valeurs.set(t, { vP: {}, vQ: {} });
        const s = valeurs.get(t);
        for (const [cle, v] of [['vP', vP], ['vQ', vQ]]) for (const nom of Object.keys(v)) (s[cle][nom] ||= []).push(v[nom]);
      }
    }
    const moyenne = l => l.reduce((a, b) => a + b, 0) / l.length;
    const resume = v => Object.fromEntries(Object.entries(v).map(([nom, l]) => [nom, moyenne(l)]));
    const etendue = v => Object.entries(v).map(([nom, l]) => `${nom} ${fmt(Math.min(...l))}–${fmt(Math.max(...l))}`).join('  ');
    const fmt = x => Math.abs(x) >= 100 ? x.toFixed(0) : Math.abs(x) >= 10 ? x.toFixed(1) : x.toFixed(2);
    console.log(`\n=== ${nomReglage(pompe)}, moyenne sur les graines ${o.graines.join(',')} (puis minimum–maximum) ===`);
    for (const [t, s] of valeurs) {
      console.log(`t=${t}s`);
      console.log(ligne('prototype', resume(s.vP))); console.log(`          ${etendue(s.vP)}`);
      console.log(ligne('portage', resume(s.vQ))); console.log(`          ${etendue(s.vQ)}`);
    }
  }
}
