// PLASMODE v2 — J2-25, aperçus des réglages (cahier du jalon 2, § 3.10.13 ; lot 0b, tâche 5) : premier passage sur la
// place de référence, joueur scripté de la scène (la batterie sur les parties de l'expert, lieux 2 à 4, est au lot L).
//
//   nice -n 19 node tools/apercus.mjs [--graines a-b] [--sortie f.jsonl]
//   node tools/apercus.mjs --agreger f1.jsonl f2.jsonl ...
//
// Pour chaque graine : la place de référence (sceneReference, toutes notions ouvertes : les aperçus sont calculés), jouée
// par son joueur scripté (creerJoueurPrototype) jusqu'à la fin du pouls tiré, p = 5 + hash32(graine, 25) mod 45 (Choix :
// les pouls 5 à 49 d'une partie de 3 000 tics, J2-16) ; l'état est pris juste après la fin de ce pouls (tic 60·p + 60),
// avec ses aperçus (champ d'organisme apercus). Puis, pour chaque réglage (cran 1, 2, 4 ; Curiosité 0, 1, 2 ; Garde 0,45,
// 0,6, 0,8), une branche : l'état repris, le réglage appliqué (appliquerReglage ; la Garde pose φC du sucre), 600 tics sans
// autre commande (le joueur scripté ne joue plus ; épingles et jetons en place). La branche « sans réglage » est celle de
// la valeur courante (cran 1, Curiosité 1, Garde 0,6 : rien ne change). Mesuré dans chaque branche, par pouls, moyenné sur
// ses 10 pouls : l'entretien des veines (Σ u1·vol·s·dt, lu avant l'étape des veines, sur les cellules du transport),
// l'entretien du tissu (Σ u0·m·s·dt, même moment) et le prélèvement du cœur (Σ prelevement·dt après chaque tic).
// Seuil (J2-25) : |aperçu − mesuré| ≤ max(0,15·|mesuré| ; 0,05 S) dans au moins 95 % des cas, pour chaque réglage et
// chaque valeur ; publié avec l'intervalle de Wilson (D13). Publié à côté, sans seuil : l'écart à la branche sans réglage
// (aperçu(c') − aperçu(c) contre mesuré(c') − mesuré(c)).
import { writeFileSync, appendFileSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { performance } from 'node:perf_hooks';
import { sceneReference, creerJoueurPrototype } from '../src/logique/scenes.js';
import { avancer, instantane, restaurer } from '../src/logique/monde.js';
import { appliquerReglage } from '../src/logique/parametres.js';
import { hash32 } from '../src/logique/evolution/genome.js';
import { TB_APERCU_CRAN, TB_APERCU_CURIOSITE, TB_APERCU_GARDE } from '../src/logique/trame-format.js';
import { wilson } from './arene.mjs';

const REGLAGES = [
  { reglage: 'cran', valeurs: [1, 2, 4], colonne: TB_APERCU_CRAN, grandeur: 'veines', courant: 1 },
  { reglage: 'curiosite', valeurs: [0, 1, 2], colonne: TB_APERCU_CURIOSITE, grandeur: 'tissu', courant: 1 },
  { reglage: 'garde', valeurs: [0.45, 0.6, 0.8], colonne: TB_APERCU_GARDE, grandeur: 'coeur', courant: 0.6 },
];

/** Le pouls tiré pour la graine (Choix : 5 à 49). */
export const poulsTire = graine => 5 + (hash32(graine, 25) % 45);

// une branche : l'état repris, le réglage appliqué, 600 tics ; les trois grandeurs par pouls, moyennées sur 10 pouls
function branche(graine, etat, reglage, valeur) {
  const { monde: m } = sceneReference({ graine });
  restaurer(m, JSON.parse(JSON.stringify(etat)));
  const org = m.organismes[1], P = org.P, E = org.etat;
  if (reglage === 'cran') { appliquerReglage(P, 'cran', valeur, E.entretien1); E.cran = valeur; }
  else if (reglage === 'curiosite') { appliquerReglage(P, 'curiosite', valeur, E.entretien1); E.curiosite = valeur; }
  else if (reglage === 'garde') appliquerReglage(P, 'garde', valeur, E.entretien1);
  const T = m.travail, dt = m.dt;
  let veines = 0, tissu = 0, coeur = 0;
  const e = m.etapes.find(x => x.nom === 'veines'), f = e.fonction;
  // avant l'étape des veines : vol (volA) et m sont ceux du transport du tic, s = sK
  e.fonction = monde => {
    const sK = T.sK[0], volA = T.volA, mm = monde.m, u0 = P.entretien[0], u1 = P.entretienVeine[0], l = org.liste;
    for (let a = 0; a < org.n; a++) { const i = l[a]; veines += u1 * volA[i] * sK[i] * dt; tissu += u0 * mm[i] * sK[i] * dt; }
    f(monde);
  };
  for (let t = 0; t < 600; t++) { avancer(m); coeur += E.prelevement[0] * dt; }
  return { veines: veines / 10, tissu: tissu / 10, coeur: coeur / 10, cellules: org.n };
}

/** Les cas d'une graine : une ligne par réglage et par valeur. */
export function casGraine(graine) {
  const t0 = performance.now();
  const p = poulsTire(graine), fin = 60 * p + 60;
  const { monde, org } = sceneReference({ graine });
  const j = creerJoueurPrototype(monde, org);
  while (monde.tic < fin) { j.tic(); avancer(monde); }
  const etat = instantane(monde), ap = Array.from(org.apercus);
  const lignes = [], memo = new Map();
  for (const R of REGLAGES) {
    const base = memo.get(`${R.reglage}:${R.courant}`) ?? branche(graine, etat, R.reglage, R.courant);
    memo.set(`${R.reglage}:${R.courant}`, base);
    const apBase = ap[R.colonne + R.valeurs.indexOf(R.courant)];
    for (let k = 0; k < 3; k++) {
      const v = R.valeurs[k], b = v === R.courant ? base : branche(graine, etat, R.reglage, v);
      const apercu = ap[R.colonne + k], mesure = b[R.grandeur], tol = Math.max(0.15 * Math.abs(mesure), 0.05);
      lignes.push({
        graine, pouls: p, tic: fin, reglage: R.reglage, valeur: v, grandeur: R.grandeur, apercu, mesure, ecart: apercu - mesure, tol,
        passe: Math.abs(apercu - mesure) <= tol, apercuDelta: apercu - apBase, mesureDelta: mesure - base[R.grandeur], cellules: org.n,
      });
    }
  }
  const temps = (performance.now() - t0) / 1000;
  for (const l of lignes) l.temps = temps / lignes.length;
  return lignes;
}

/** Résumé : par réglage et valeur, la part des cas tenus, son intervalle de Wilson, l'écart médian ; le verdict à 95 %. */
export function resumer(lignes) {
  const par = new Map();
  for (const l of lignes) { const c = `${l.reglage} ${l.valeur}`; if (!par.has(c)) par.set(c, []); par.get(c).push(l); }
  const med = v => { const s = [...v].sort((a, b) => a - b); return s.length ? (s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2) : null; };
  const r = {};
  for (const [c, l] of par) {
    const k = l.filter(x => x.passe).length, n = l.length;
    r[c] = {
      cas: n, tenus: k, part: k / n, wilson: wilson(k, n), seuil95: k / n >= 0.95,
      apercuMedian: med(l.map(x => x.apercu)), mesureMedian: med(l.map(x => x.mesure)), ecartRelatifMedian: med(l.map(x => x.mesure !== 0 ? (x.apercu - x.mesure) / Math.abs(x.mesure) : 0)),
      deltaTenus: l.filter(x => Math.abs(x.apercuDelta - x.mesureDelta) <= Math.max(0.15 * Math.abs(x.mesureDelta), 0.05)).length,
    };
  }
  return { cas: lignes.length, graines: [...new Set(lignes.map(l => l.graine))].sort((a, b) => a - b), parReglage: r, tousTenus: Object.values(r).every(x => x.seuil95) };
}

function principal(argv) {
  if (argv[0] === '--agreger') {
    const lignes = argv.slice(1).flatMap(f => readFileSync(f, 'utf8').trim().split('\n').filter(Boolean).map(l => JSON.parse(l)));
    console.log(JSON.stringify(resumer(lignes), null, 1));
    return;
  }
  let a0 = 1, a1 = 20, sortie = null;
  for (let a = 0; a < argv.length; a++) {
    if (argv[a] === '--graines') { [a0, a1] = argv[++a].split('-').map(Number); if (a1 === undefined) a1 = a0; }
    else if (argv[a] === '--sortie') sortie = argv[++a];
    else throw new RangeError(`apercus : option inconnue « ${argv[a]} »`);
  }
  if (sortie) writeFileSync(sortie, '');
  const toutes = [];
  for (let g = a0; g <= a1; g++) {
    const l = casGraine(g); toutes.push(...l);
    if (sortie) appendFileSync(sortie, l.map(x => JSON.stringify(x)).join('\n') + '\n');
    console.error(`graine ${g} : pouls ${l[0].pouls}, ${l.filter(x => x.passe).length}/${l.length} cas tenus, ${(l[0].temps * l.length).toFixed(1)} s`);
  }
  console.log(JSON.stringify(resumer(toutes), null, 1));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) principal(process.argv.slice(2));
