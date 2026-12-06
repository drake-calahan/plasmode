// PLASMODE v2 — coût d'un tic (cahier des charges, § 5) : millisecondes par tic (moyenne et pire tic) et itérations du
// solveur, pour des corps d'environ 2 000, 5 000, 8 000, 10 000 et 20 000 cellules, à 1 et 2 nutriments (outil).
//
//   node tools/perf.mjs [--tailles 2000,5000,8000,10000,20000] [--nutriments 1,2] [--essais 3] [--chauffe 300] [--tics 200]
//                       [--param nom=valeur]...   (paramètres de l'organisme, par exemple --param tolerance=0.001)
//   node tools/perf.mjs --contre /tmp/proto-final [--rayons 25,50] [--scene gelose|reseau] [--essais 3] [--proto tol=1e-5]
//   node tools/perf.mjs --etapes [--rayons 50] [--scene gelose]
//   node tools/perf.mjs --partie [--graines 7] [--essais 3]   (pire tic : moyenne, p99 et pire tic sur 6 000 tics)
//   node tools/perf.mjs --partie --scene gelose --rayons 25   (le même sur une scène de tools/perf.mjs)
//   --structures : avec la reconnaissance des structures (par défaut le corps seul, comme le prototype du corps ; le coût
//   des structures se mesure avec tools/cout-structures.mjs)
//
// Scène « disque » (première forme) : un disque plein de cellules nourries (le corps), six gisements dans le disque
// (nutriments alternés), le cœur au centre, aucune intention ; on joue `chauffe` tics (les veines se forment), puis on
// mesure `tics` tics. La machine peut être partagée : chaque mesure garde le meilleur de `essais` essais (la plus petite
// moyenne, avec son pire tic).
//
// --contre : les scènes de l'expérience 6 du prototype (exp-perf.mjs), recopiées dans le portage — disque de rayon R
// (tissu 0,5, phi 0,8, réserve 0,8) dans une boîte carrée, cœur au centre, graine 7 ; « gelose » : tout le disque sur de
// la nourriture inépuisable (nombre de cellules stable) ; « reseau » : 12 grains inépuisables sur un anneau de rayon
// 0,7·R — 100 tics de chauffe, 300 tics mesurés. Les mesures sont ENTRELACÉES (prototype, portage, prototype, …) et
// chacune garde le meilleur de `essais` tours ; le rapport portage / prototype de chaque tour est aussi donné en médiane
// et en pire cas (consigne 11 : au moins 5 tours). --etapes : la part de chaque étape du tic du portage sur ces scènes.
// La machine est partagée (consigne 11) : chaque mesure est précédée de la charge (moyenne sur une minute et processus
// les plus actifs), à noter avec le chiffre.

import path from 'node:path';
import os from 'node:os';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { performance } from 'node:perf_hooks';
import { creerMonde, avancer } from '../src/logique/monde.js';
import { installerRegles } from '../src/logique/regles.js';
import { creerCorps } from '../src/logique/corps.js';
import { poserGisement } from '../src/logique/sol.js';
import { semer, boiteRonde, sceneReference, creerJoueurPrototype } from '../src/logique/scenes.js';

/** La charge de la machine : moyenne sur une minute et les trois processus les plus actifs (priorité, % d'un cœur). */
export function charge() {
  let top = '';
  try {
    top = execFileSync('ps', ['-eo', 'ni,pcpu,comm', '--sort=-pcpu'], { encoding: 'utf8' }).split('\n').slice(1, 4)
      .map(l => l.trim().split(/\s+/)).map(([ni, pcpu, ...nom]) => `${nom.join(' ')} ${pcpu} % (ni ${ni})`).join(', ');
  } catch { top = 'ps indisponible'; }
  return `charge ${os.loadavg()[0].toFixed(2)} sur ${os.availableParallelism()} cœurs ; ${top}`;
}

const REGLES = process.argv.includes('--structures') ? {} : { structures: false };

/** Un corps en disque d'environ `cellules` cellules dans une boîte ronde un peu plus grande (`regles` : options d'installerRegles). */
export function sceneDisque(cellules, K, surcharges = {}, regles = REGLES) {
  const R = Math.round(Math.sqrt(cellules / Math.PI)), cote = 2 * R + 24, c = cote >> 1;
  const monde = creerMonde({ largeur: cote, hauteur: cote, graine: 11, nutriments: K });
  installerRegles(monde, regles);
  boiteRonde(monde, c, c, R + 10);
  for (let g = 0; g < 6; g++) {
    const a = g * Math.PI / 3, x = Math.round(c + 0.6 * R * Math.cos(a)), y = Math.round(c + 0.6 * R * Math.sin(a));
    poserGisement(monde, { k: g % K, x, y, rayon: 3, quantite: 60, richesse: 1.5, odorat: 6 });
  }
  const org = creerCorps(monde, { nom: 'disque', joueur: true, surcharges });
  semer(monde, org, c, c, R, { phi: 1.2, psi: 1 });
  return { monde, org };
}

/** Les scènes de exp-perf.mjs du prototype : disque de rayon R sur gélose (« gelose ») ou nourri par 12 grains (« reseau »). */
export function sceneGelose(R, mode = 'gelose', surcharges = {}, regles = REGLES) {
  const c = R + 6, cote = 2 * c + 1;
  const monde = creerMonde({ largeur: cote, hauteur: cote, graine: 7 });
  installerRegles(monde, regles);
  if (mode === 'gelose') poserGisement(monde, { k: 0, x: c, y: c, rayon: R, quantite: 1e6, richesse: 1.5, odorat: 0 });
  else {
    const ra = Math.round(0.7 * R);   // anneau() du prototype : 12 grains de rayon 2, angle 2π·k/12
    for (let k = 0; k < 12; k++) { const a = 2 * Math.PI * k / 12; poserGisement(monde, { k: 0, x: c + Math.round(ra * Math.cos(a)), y: c + Math.round(ra * Math.sin(a)), rayon: 2, quantite: 1e7, richesse: 1.5, odorat: 0 }); }
  }
  const org = creerCorps(monde, { nom: 'disque', joueur: true, surcharges });
  semer(monde, org, c, c, R, { phi: 0.8, m: 0.5, psi: 0.8 });
  return { monde, org };
}

/** Mesure d'un monde du portage : `chauffe` tics, puis `tics` tics chronométrés. */
function mesurerMonde({ monde, org }, chauffe, tics) {
  for (let t = 0; t < chauffe; t++) avancer(monde);
  let total = 0, pire = 0, iterations = 0, cellules = 0;
  const n0 = org.n;
  for (let t = 0; t < tics; t++) {
    const t0 = performance.now(); avancer(monde); const d = performance.now() - t0;
    total += d; if (d > pire) pire = d; iterations += org.etat.iterations; cellules += org.n;
  }
  return { moyenne: total / tics, pire, iterations: iterations / tics, n0, n1: org.n, cellules: cellules / tics };
}

/** Même mesure dans le prototype (objet Monde de reseau.mjs). */
function mesurerPrototype(M, chauffe, tics) {
  for (let t = 0; t < chauffe; t++) M.step();
  let total = 0, pire = 0, iterations = 0, cellules = 0;
  for (let t = 0; t < tics; t++) {
    const t0 = performance.now(); M.step(); const d = performance.now() - t0;
    total += d; if (d > pire) pire = d; iterations += M.its; cellules += M.n;
  }
  return { moyenne: total / tics, pire, iterations: iterations / tics, cellules: cellules / tics };
}

/**
 * Durée de chacun des 6 000 tics de la partie de référence (joueur scripté), ou d'une scène gelose/reseau de rayon R :
 * moyenne, p99, pire, sur tous les tics et après le 1 000e.
 */
export function pireTic(graine, surcharges = {}, scene = 'partie', rayon = 25) {
  const partie = scene === 'partie', { monde, org } = partie ? sceneReference({ graine, surcharges }) : sceneGelose(rayon, scene, surcharges);
  const j = partie ? creerJoueurPrototype(monde, org) : { tic() {} }, d = new Float64Array(6000);
  let cellules = 0;
  for (let t = 0; t < 6000; t++) { j.tic(); const t0 = performance.now(); avancer(monde); d[t] = performance.now() - t0; cellules += org.n; }
  const stats = l => { const s = Float64Array.from(l).sort(); let m = 0; for (const v of l) m += v; return { moyenne: m / l.length, p99: s[Math.floor(0.99 * (s.length - 1))], pire: s[s.length - 1] }; };
  return { tous: stats(d), apres: stats(d.subarray(1000)), cellules: org.n, moyenneCellules: cellules / 6000 };
}

/** Part de chaque étape du tic du portage (chaque étape installée est enveloppée d'un chronomètre). */
export function etapes(scene, chauffe, tics) {
  const { monde, org } = scene, temps = {};
  for (const e of monde.etapes) { const f = e.fonction, nom = e.nom; temps[nom] = 0; e.fonction = m => { const t0 = performance.now(); f(m); temps[nom] += performance.now() - t0; }; }
  for (let t = 0; t < chauffe; t++) avancer(monde);
  for (const nom in temps) temps[nom] = 0;
  let iterations = 0; const t0 = performance.now();
  for (let t = 0; t < tics; t++) { avancer(monde); iterations += org.etat.iterations; }
  return { total: (performance.now() - t0) / tics, temps: Object.fromEntries(Object.entries(temps).map(([k, v]) => [k, v / tics])), iterations: iterations / tics, cellules: org.n };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
const args = process.argv.slice(2), o = { tailles: [2000, 5000, 8000, 10000, 20000], nutriments: [1, 2], essais: 3, chauffe: null, tics: null, surcharges: {}, proto: {}, contre: null, etapes: false, rayons: [25, 50], scene: 'gelose', partie: false, graines: [7] };
for (let a = 0; a < args.length; a++) {
  const v = args[a], suite = () => args[++a];
  if (v === '--tailles') o.tailles = suite().split(',').map(Number);
  else if (v === '--nutriments') o.nutriments = suite().split(',').map(Number);
  else if (v === '--essais') o.essais = Number(suite());
  else if (v === '--chauffe') o.chauffe = Number(suite());
  else if (v === '--tics') o.tics = Number(suite());
  else if (v === '--param') { const [nom, x] = suite().split('='); o.surcharges[nom] = Number(x); }
  else if (v === '--contre') o.contre = suite();
  else if (v === '--etapes') o.etapes = true;
  else if (v === '--rayons') o.rayons = suite().split(',').map(Number);
  else if (v === '--scene') { o.scene = suite(); o.sceneDonnee = true; }
  else if (v === '--proto') { const [nom, x] = suite().split('='); o.proto[nom] = Number(x); }
  else if (v === '--partie') o.partie = true;
  else if (v === '--graines') o.graines = suite().split(',').map(Number);
  else throw new Error(`perf : option inconnue ${v}`);
}
const params = Object.keys(o.surcharges).length ? ', paramètres ' + JSON.stringify(o.surcharges) : '';

if (o.partie) {
  const f = x => x.toFixed(3);
  const partie = !o.sceneDonnee, cas = partie ? o.graines.map(g => ({ graine: g, nom: `graine ${g}` })) : o.rayons.map(R => ({ graine: 7, rayon: R, nom: `R=${R}` }));
  console.log(`${partie ? 'partie de référence' : 'scène ' + o.scene}, 6 000 tics, meilleur de ${o.essais} essais (plus petit p99)${params}`);
  for (const c of cas) {
    console.log(`  ${charge()}`);
    let best = null;
    for (let e = 0; e < o.essais; e++) { const r = pireTic(c.graine, o.surcharges, partie ? 'partie' : o.scene, c.rayon); if (!best || r.tous.p99 < best.tous.p99) best = r; }
    const { tous, apres } = best;
    console.log(`${c.nom} (${best.cellules} cellules à la fin, ${best.moyenneCellules.toFixed(0)} en moyenne) : tous les tics moyenne ${f(tous.moyenne)} ms, p99 ${f(tous.p99)} ms (${(tous.p99 / tous.moyenne).toFixed(1)} × la moyenne), pire ${f(tous.pire)} ms ; ` +
      `après le 1 000e tic moyenne ${f(apres.moyenne)}, p99 ${f(apres.p99)} (${(apres.p99 / apres.moyenne).toFixed(1)} ×), pire ${f(apres.pire)} ms`);
  }
} else if (o.contre) {
  // mesures entrelacées contre le prototype, sur ses propres scènes
  const { scene } = await import(pathToFileURL(path.join(path.resolve(o.contre), 'exp-perf.mjs')).href);
  const chauffe = o.chauffe ?? 100, tics = o.tics ?? 300, meilleur = {}, rapports = {};
  console.log(`scène ${o.scene}, chauffe ${chauffe} tics, mesure ${tics} tics, ${o.essais} tours entrelacés (meilleur tour gardé)${params}${Object.keys(o.proto).length ? ', prototype ' + JSON.stringify(o.proto) : ''}, Node ${process.version}`);
  for (let tour = 0; tour < o.essais; tour++) for (const R of o.rayons) {
    const rP = mesurerPrototype(scene(R, o.scene, { ...o.proto }), chauffe, tics);
    const rQ = mesurerMonde(sceneGelose(R, o.scene, o.surcharges), chauffe, tics);
    for (const [cle, r] of [[`P${R}`, rP], [`Q${R}`, rQ]]) if (!meilleur[cle] || r.moyenne < meilleur[cle].moyenne) meilleur[cle] = r;
    (rapports[R] ??= []).push(rQ.moyenne / rP.moyenne);
    console.log(`  tour ${tour + 1}, R=${R} : prototype ${rP.moyenne.toFixed(3)} ms/tic, portage ${rQ.moyenne.toFixed(3)} ms/tic, rapport ${(rQ.moyenne / rP.moyenne).toFixed(3)} (${charge()})`);
  }
  for (const R of o.rayons) {
    const p = meilleur[`P${R}`], q = meilleur[`Q${R}`];
    console.log(`R=${R}  prototype ${p.cellules.toFixed(0)} cellules ${p.moyenne.toFixed(3)} ms/tic (pire ${p.pire.toFixed(2)}) ${p.iterations.toFixed(1)} itérations` +
      `  |  portage ${q.cellules.toFixed(0)} cellules ${q.moyenne.toFixed(3)} ms/tic (pire ${q.pire.toFixed(2)}) ${q.iterations.toFixed(1)} itérations  |  rapport des meilleurs ${(q.moyenne / p.moyenne).toFixed(3)}`);
    const l = rapports[R].slice().sort((a, b) => a - b), mediane = l.length % 2 ? l[l.length >> 1] : (l[l.length / 2 - 1] + l[l.length / 2]) / 2;
    console.log(`       rapport tour par tour (${l.length} tours) : médiane ${mediane.toFixed(3)}, pire ${l[l.length - 1].toFixed(3)}, meilleur ${l[0].toFixed(3)}`);
  }
} else if (o.etapes) {
  const chauffe = o.chauffe ?? 100, tics = o.tics ?? 300;
  for (const R of o.rayons) {
    let best = null;
    console.log(charge());
    for (let e = 0; e < o.essais; e++) { const r = etapes(sceneGelose(R, o.scene, o.surcharges), chauffe, tics); if (!best || r.total < best.total) best = r; }
    console.log(`R=${R} ${o.scene} : ${best.cellules} cellules, ${best.total.toFixed(3)} ms/tic, ${best.iterations.toFixed(1)} itérations (meilleur de ${o.essais})${params}`);
    for (const [nom, t] of Object.entries(best.temps)) console.log(`  ${nom.padEnd(10)} ${t.toFixed(3)} ms  ${(100 * t / best.total).toFixed(1)} %`);
  }
} else {
  const chauffe = o.chauffe ?? 300, tics = o.tics ?? 200;
  console.log(`chauffe ${chauffe} tics, mesure ${tics} tics, meilleur de ${o.essais} essais${params}`);
  for (const K of o.nutriments) for (const cellules of o.tailles) {
    let meilleur = null;
    console.log(`  ${charge()}`);
    for (let e = 0; e < o.essais; e++) { const r = mesurerMonde(sceneDisque(cellules, K, o.surcharges), chauffe, tics); if (!meilleur || r.moyenne < meilleur.moyenne) meilleur = r; }
    const r = meilleur;
    console.log(`K=${K}  ~${String(cellules).padStart(5)} cellules (${r.n0} → ${r.n1})  ${r.moyenne.toFixed(3)} ms/tic  pire ${r.pire.toFixed(2)} ms  ` +
      `${r.iterations.toFixed(1)} itérations du solveur par tic (somme sur les nutriments)  ${(r.moyenne / r.cellules * 1000).toFixed(3)} µs/cellule`);
  }
}
}
