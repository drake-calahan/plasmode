// PLASMODE v2 — coût d'un tic (cahier des charges, § 5) : millisecondes par tic (moyenne et pire tic) et itérations du
// solveur, pour des corps d'environ 2 000, 5 000, 8 000, 10 000 et 20 000 cellules, à 1 et 2 nutriments (outil).
//
//   node tools/perf.mjs [--tailles 2000,5000,8000,10000,20000] [--nutriments 1,2] [--essais 3] [--chauffe 300] [--tics 200]
//                       [--param nom=valeur]...   (paramètres de l'organisme, par exemple --param tolerance=0.001)
//   node tools/perf.mjs --contre /tmp/proto-final [--rayons 25,50] [--scene gelose|reseau] [--essais 3] [--proto tol=1e-5]
//   node tools/perf.mjs --etapes [--rayons 50] [--scene gelose]
//   node tools/perf.mjs --partie [--graines 7] [--essais 3]   (pire tic : moyenne, p99 et pire tic sur 6 000 tics)
//   node tools/perf.mjs --partie --scene gelose --rayons 25   (le même sur une scène de tools/perf.mjs)
//   Jalon 1 (cahier, § 2.1 protocole des temps D10, § 2.3 J1-13a, J1-13c, J1-23) :
//   node tools/perf.mjs --j1 [--cellules 2000] [--K 1] [--graine 1] [--tics 3000] [--executions 3] [--temoin /tmp/temoin-j0]
//       la scène disque par partie.js (structures et trame comprises), jouée `executions` fois ; pour chaque tic la médiane
//       des exécutions, puis moyenne, p99 et pire sur ces médianes, et les itérations du DIC par résolution. Avec
//       --temoin, le témoin (la version étiquetée v2-j0, dans une copie jetable : git worktree add --detach
//       /tmp/temoin-j0 v2-j0) joue sa propre scène disque (structures comprises, sans trame : il n'en a pas) en
//       alternance avec la version mesurée. La charge est relevée avant et après ; au-delà de 1,5 la mesure est invalide.
//   node tools/perf.mjs --nutriments 3 --j1 --cellules 2000,5000,8000,10000   (J1-23 : à K = 3)
//   node tools/perf.mjs --j1 --K 3 --cellules 10000 --executions 1 --brut e1.json   (une exécution par processus, pour
//       tenir chaque processus sous 2 minutes : les durées de chaque tic dans e1.json) ;
//   node tools/perf.mjs --combiner e1.json e2.json e3.json   (médiane par tic des exécutions, puis moyenne, p99, pire)
//   node tools/perf.mjs --trame [--cellules 7000] [--executions 3] [--appels 3000]   (J1-13c : remplir une trame)
//   node tools/perf.mjs --regles [--temoin /tmp/temoin-j0]   (coût de chaque étape du tic, mesurée et témoin, alternés)
//   node tools/perf.mjs --distances [--sources 2000]   (distances du § 0 à b = 0,15 par source : bornée à 60, complète)
//   node tools/perf.mjs --expert azur|joueur [--decisions 100] [--executions 3]   (J2-43 g : une décision de l'expert sur la
//     scène dessinée de --rivale)
//   node tools/perf.mjs --lieu detour|contact|lampe --automate scripte [--graine 1] [--executions 3]   (J2-43 a sur les lieux :
//     le lieu joué par son Scripté, tools/automates/scriptes.mjs, jusqu'à sa fin ; `decisions` : celles du Scripté)
//   node tools/perf.mjs --expert contact|duelMiroir [--tics n] [--executions 3]   (J2-43 g : les décisions de l'expert dans
//     une partie de Premier contact ou de duelMiroir, par tranche de 1 000 cellules)
//   node tools/perf.mjs --rivale [--decisions 300] [--executions 3]   (J2-12 g : une décision d'Azur de 5 000 cellules au
//       contact d'un joueur de 2 000 cellules, K = 2, au moins 10 Ponts visibles, structures à jour ; lot R)
//   node tools/perf.mjs --rivales [--raid] [--front] [--decisions 1050] [--executions 3]   (J3-23 b, lot R1 : à trois souches, Azur et Carmin
//       de 5 000 cellules au contact d'un joueur de 5 000 cellules et l'une de l'autre ; la décision de chaque rivale, des
//       deux au même tic, et d'Azur seule à l'acte I sur la même scène sans Carmin, entrelacées ; une option inconnue
//       sort en code 2)
//   node tools/perf.mjs --copie [--graine 1] [--tics 4800] [--executions 3]   (§ 3.8 : copierEtat à Éveil, scripté d'Éveil,
//       une copie à chaque fin de seconde, après 4 000 copies de chauffe hors partie ; médiane des exécutions par copie)
//   node tools/perf.mjs --fil --scene grandCorps --K 2 --cellules 5000 [--chauffe 600] [--tics 600] [--executions 5]
//       (J3-14 c, lot C4 : le tic au Worker de node:worker_threads contre le tic au fil principal, paires entrelacées,
//       médiane des rapports ; refus sous 4 900 cellules vivantes ; tools/perf-fil.mjs)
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
import { semer, sceneReference, creerJoueurPrototype, sceneDisque as sceneDisqueScene } from '../src/logique/scenes.js';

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

/** La scène disque vient de scenes.js (cahier du jalon 1, § 2.2) ; sans --structures, les mesures la jouent sans structures. */
const sceneDisque = (cellules, K, surcharges = {}, regles = REGLES) => sceneDisqueScene(cellules, K, surcharges, regles);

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

// ---------------------------------------------------------------- jalon 1 : protocole des temps (D10)

const chargeMoyenne = () => os.loadavg()[0];
const statsTics = d => {
  const s = Float64Array.from(d).sort(); let m = 0; for (const v of d) m += v;
  return { moyenne: m / d.length, p99: s[Math.floor(0.99 * (s.length - 1))], pire: s[s.length - 1] };
};
const medianes = executions => { const n = executions[0].length, r = new Float64Array(n), t = new Float64Array(executions.length); for (let i = 0; i < n; i++) { for (let e = 0; e < executions.length; e++) t[e] = executions[e][i]; t.sort(); r[i] = t[t.length >> 1]; } return r; };

// Une exécution de la version mesurée : la scène disque par partie.js (structures et trame), `tics` tics chronométrés.
async function executionMesuree(cellules, K, graine, tics) {
  const { creerPartie, avancerPartie, mondeDe } = await import('../src/jeu/partie.js');
  const P = creerPartie({ scene: 'disque', cellules, K }, { graine }), org = mondeDe(P).organismes[1], d = new Float64Array(tics);
  let iterations = 0, resolutions = 0;
  for (let t = 0; t < tics; t++) { const t0 = performance.now(); avancerPartie(P, 1, { auDela: true }); d[t] = performance.now() - t0; iterations += org.etat.iterations; resolutions += K; }
  return { d, iterations: iterations / resolutions, cellules: org.n };
}
// Une exécution du témoin : sa scène disque (graine fixe 11 de son perf.mjs), structures comprises, sans trame.
async function executionTemoin(dossier, cellules, K, tics) {
  const racine = pathToFileURL(path.resolve(dossier) + '/').href;
  const { avancer: avancerT } = await import(racine + 'src/logique/monde.js');
  const { sceneDisque: sceneT } = await import(racine + 'tools/perf.mjs');
  const { monde, org } = sceneT(cellules, K, {}, {}), d = new Float64Array(tics);
  let iterations = 0;
  for (let t = 0; t < tics; t++) { const t0 = performance.now(); avancerT(monde); d[t] = performance.now() - t0; iterations += org.etat.iterations; }
  return { d, iterations: iterations / (tics * K), cellules: org.n };
}

// Une exécution du témoin par son propre partie.js (décision 42 d du cahier du jalon 2 : --temoin-partie) : la scène disque
// créée et menée par creerPartie et avancerPartie du témoin (structures et trame comprises, comme la version mesurée).
async function executionTemoinPartie(dossier, cellules, K, graine, tics) {
  const racine = pathToFileURL(path.resolve(dossier) + '/').href;
  const { creerPartie, avancerPartie, mondeDe } = await import(racine + 'src/jeu/partie.js');
  const P = creerPartie({ scene: 'disque', cellules, K }, { graine }), org = mondeDe(P).organismes[1], d = new Float64Array(tics);
  let iterations = 0;
  for (let t = 0; t < tics; t++) { const t0 = performance.now(); avancerPartie(P, 1, { auDela: true }); d[t] = performance.now() - t0; iterations += org.etat.iterations; }
  return { d, iterations: iterations / (tics * K), cellules: org.n };
}
// le commit d'un dossier (git rev-parse), ou null
function versionDe(dossier) {
  try { return execFileSync('git', ['-C', dossier, 'rev-parse', '--short', 'HEAD'], { encoding: 'utf8' }).trim(); } catch { return null; }
}

async function jalon1(o) {
  const f = x => x.toFixed(3), ligne = x => console.log(JSON.stringify(x));
  const c0 = chargeMoyenne();
  console.log(`# ${charge()} ; Node ${process.version}`);
  if (o.trame) {
    const { creerPartie, avancerPartie, mondeDe } = await import('../src/jeu/partie.js');
    const { creerEcrivain, ecrireTrame, validerEvenements } = await import('../src/logique/trame.js');
    const { tailleTrame } = await import('../src/logique/trame-format.js');
    for (const cellules of o.cellules ?? [7000]) {
      const execs = [];
      for (let e = 0; e < o.executions; e++) {
        const P = creerPartie({ scene: 'disque', cellules, K: 1 }, { graine: o.graine }), m = mondeDe(P);
        avancerPartie(P, 300, { auDela: true });   // veines formées, structures passées
        const t = [0, 1, 2].map(() => new ArrayBuffer(tailleTrame(m.L, m.H))), E = creerEcrivain(m, t), d = new Float64Array(o.appels);
        for (let a = 0; a < 2000; a++) validerEvenements(E, ecrireTrame(E, a % 3));   // chauffe
        for (let a = 0; a < o.appels; a++) { const t0 = performance.now(); const n = ecrireTrame(E, a % 3); d[a] = performance.now() - t0; validerEvenements(E, n); }
        execs.push(d);
      }
      const m = creerPartie({ scene: 'disque', cellules, K: 1 }), w = mondeDe(m);
      ligne({ mesure: 'trame', cellules, vivantes: w.organismes[1].n, maille: `${w.L} × ${w.H}`, N: w.N, octets: tailleTrame(w.L, w.H), executions: o.executions, appels: o.appels, ...statsTics(medianes(execs)), charge: [c0, chargeMoyenne()] });
    }
  }
  if (o.j1) {
    const K = o.Kj ?? o.nutriments[0] ?? 1, tics = o.tics ?? 3000;
    for (const cellules of o.cellules ?? [2000]) {
      const mes = [], tem = [];
      let itM = 0, itT = 0, nM = 0, nT = 0;
      for (let e = 0; e < o.executions; e++) {
        if (o.temoin) { const r = await executionTemoin(o.temoin, cellules, K, tics); tem.push(r.d); itT += r.iterations; nT = r.cellules; }
        else if (o.temoinPartie) { const r = await executionTemoinPartie(o.temoinPartie, cellules, K, o.graine, tics); tem.push(r.d); itT += r.iterations; nT = r.cellules; }
        const r = await executionMesuree(cellules, K, o.graine, tics); mes.push(r.d); itM += r.iterations; nM = r.cellules;
      }
      if (o.brut) { const { writeFileSync } = await import('node:fs'); writeFileSync(o.brut, JSON.stringify({ cellules, K, graine: o.graine, tics, cellulesFin: nM, iterationsDIC: itM / o.executions, charge: [c0, chargeMoyenne()], d: mes.map(x => Array.from(x)) })); }
      const c1 = chargeMoyenne(), sm = statsTics(medianes(mes));
      const r = { mesure: 'tic', scene: 'disque', cellules, K, graine: o.graine, tics, executions: o.executions, cellulesFin: nM, ...sm, p99SurMoyenne: sm.p99 / sm.moyenne, iterationsDIC: itM / o.executions, charge: [c0, c1], valide: Math.max(c0, c1) <= 1.5 };
      if (o.temoin) { const st = statsTics(medianes(tem)); r.temoin = { version: 'v2-j0', graine: 11, structures: true, trame: false, cellulesFin: nT, ...st, iterationsDIC: itT / o.executions }; }
      else if (o.temoinPartie) { const st = statsTics(medianes(tem)); r.temoin = { dossier: o.temoinPartie, version: versionDe(o.temoinPartie), partie: true, graine: o.graine, structures: true, trame: true, cellulesFin: nT, ...st, iterationsDIC: itT / o.executions }; }
      ligne(r);
    }
  }
  if (o.regles) {
    // le coût de chaque étape du tic, version mesurée et témoin, alternés : les règles nouvelles du J1 (Lobe gras et
    // migration de faim dans « coeurs », pénombre dans « croissance » et « commandes », composerCorps dans « coeurs »)
    // se lisent dans l'écart des étapes qui les portent
    const cellules = (o.cellules ?? [2000])[0], chauffe = o.chauffe ?? 300, tics = o.tics ?? 2000, res = { mesuree: [], temoin: [] };
    const etapesDe = async (monde, org, avancerF) => {
      const temps = {};
      for (const e of monde.etapes) { const fn = e.fonction, nom = e.nom; temps[nom] = 0; e.fonction = m => { const t0 = performance.now(); fn(m); temps[nom] += performance.now() - t0; }; }
      for (let t = 0; t < chauffe; t++) avancerF(monde);
      for (const k in temps) temps[k] = 0;
      const t0 = performance.now(); for (let t = 0; t < tics; t++) avancerF(monde);
      return { total: (performance.now() - t0) / tics, temps: Object.fromEntries(Object.entries(temps).map(([k, v]) => [k, v / tics])), cellules: org.n };
    };
    for (let e = 0; e < o.executions; e++) {
      if (o.temoin) {
        const racine = pathToFileURL(path.resolve(o.temoin) + '/').href;
        const { avancer: aT } = await import(racine + 'src/logique/monde.js'), { sceneDisque: sT } = await import(racine + 'tools/perf.mjs');
        const { monde, org } = sT(cellules, 1, {}, {}); res.temoin.push(await etapesDe(monde, org, aT));
      }
      const { monde, org } = sceneDisqueScene(cellules, 1, {}, {}, o.graine); res.mesuree.push(await etapesDe(monde, org, avancer));
    }
    const med = l => { const s = l.slice().sort((a, b) => a - b); return s[s.length >> 1]; };
    const resume = l => { if (!l.length) return null; const noms = Object.keys(l[0].temps), r = { total: med(l.map(x => x.total)), cellules: l[0].cellules, etapes: {} }; for (const n of noms) r.etapes[n] = med(l.map(x => x.temps[n] ?? 0)); return r; };
    ligne({ mesure: 'etapes', cellules, chauffe, tics, executions: o.executions, mesuree: resume(res.mesuree), temoin: resume(res.temoin), charge: [c0, chargeMoyenne()] });
  }
  if (o.copie) {
    const { creerPartie, avancerPartie, evenements, copierEtat, tailleEtat } = await import('../src/jeu/partie.js');
    const { creerAutomate } = await import('./automates/automates.mjs');
    const { readFileSync } = await import('node:fs');
    const lieu = JSON.parse(readFileSync(new URL('../src/logique/lieux/eveil.json', import.meta.url), 'utf8'));
    const tics = o.tics ?? 4800, execs = [];
    let octets = 0, taille = 0;
    for (let e = 0; e < o.executions; e++) {
      const P = creerPartie(lieu, { graine: o.graine }), A = creerAutomate('eveil'), tampon = new ArrayBuffer(tailleEtat(P));
      taille = tampon.byteLength;
      for (let a = 0; a < 4000; a++) copierEtat(P, tampon);   // chauffe : le code des écrivains compilés optimisé
      A.avant(P);
      const d = [];
      for (let t = 0; t < tics; t++) {
        avancerPartie(P, 1, { auDela: true }); A.apres(P, evenements(P));
        if (t % 10 !== 9) continue;
        const t0 = performance.now(); octets = copierEtat(P, tampon); d.push(performance.now() - t0);
      }
      execs.push(Float64Array.from(d));
    }
    ligne({ mesure: 'copierEtat', lieu: 'eveil', automate: 'eveil', graine: o.graine, tics, copies: execs[0].length, executions: o.executions, ...statsTics(medianes(execs)), derniereCopie: octets, tailleEtat: taille, charge: [c0, chargeMoyenne()] });
  }
  if (o.distances) {
    const { readFileSync } = await import('node:fs');
    const { chargerLieu } = await import('../src/logique/lieux/charger.js');
    const { creerDistances, LOIN } = await import('../src/logique/distances.js');
    const lieu = JSON.parse(readFileSync(new URL('../src/logique/lieux/eveil.json', import.meta.url), 'utf8'));
    const m = chargerLieu(lieu, { graine: 1, bruitLongueur: 0.15 }), calc = creerDistances(m.L, m.H), src = new Int32Array(1);
    const libres = []; for (let i = 0; i < m.N; i++) if (!m.mur[i]) libres.push(i);
    for (const [nom, max] of [['bornee 60', 60], ['complete', LOIN]]) {
      const d = new Float64Array(o.sources);
      for (let a = 0; a < 500; a++) { src[0] = libres[(a * 7919) % libres.length]; calc.calculer(m.mur, src, 1, max, m.facteurLongueur); }
      for (let a = 0; a < o.sources; a++) { src[0] = libres[(a * 104729) % libres.length]; const t0 = performance.now(); calc.calculer(m.mur, src, 1, max, m.facteurLongueur); d[a] = performance.now() - t0; }
      const st = statsTics(d);
      ligne({ mesure: 'distances', lieu: 'eveil', b: 0.15, recherche: nom, sources: o.sources, moyenne: st.moyenne, p99: st.p99, pire: st.pire, charge: [c0, chargeMoyenne()] });
    }
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
const args = process.argv.slice(2), o = { j1: false, trame: false, regles: false, distances: false, copie: false, brut: null, combiner: null, cellules: null, Kj: null, graine: 1, executions: 3, temoin: null, appels: 3000, sources: 2000, tailles: [2000, 5000, 8000, 10000, 20000], nutriments: [1, 2], essais: 3, chauffe: null, tics: null, surcharges: {}, proto: {}, contre: null, etapes: false, rayons: [25, 50], scene: 'gelose', partie: false, graines: [7] };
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
  else if (v === '--j1') o.j1 = true;
  else if (v === '--trame') o.trame = true;
  else if (v === '--regles') o.regles = true;
  else if (v === '--distances') o.distances = true;
  else if (v === '--copie') o.copie = true;
  else if (v === '--brut') o.brut = suite();
  else if (v === '--combiner') { o.combiner = args.slice(a + 1); break; }
  else if (v === '--cellules') o.cellules = suite().split(',').map(Number);
  else if (v === '--K') o.Kj = Number(suite());
  else if (v === '--graine') o.graine = Number(suite());
  else if (v === '--executions') { o.executions = Number(suite()); o.executionsDonnees = true; }
  else if (v === '--fil') o.fil = true;
  else if (v === '--temoin') o.temoin = suite();
  else if (v === '--temoin-partie') o.temoinPartie = suite();
  else if (v === '--lieu') o.lieu = suite();
  else if (v === '--automate') o.automate = suite();
  else if (v === '--tranche') o.tranche = Number(suite());
  else if (v === '--appels') o.appels = Number(suite());
  else if (v === '--sources') o.sources = Number(suite());
  else if (v === '--rivale') o.rivale = true;
  else if (v === '--rivales') o.rivales = true;
  else if (v === '--raid') o.raid = true;
  else if (v === '--front') o.front = true;
  else if (v === '--expert') { o.expert = suite(); if (o.expert === 'azur' || o.expert === 'joueur') o.rivale = true; }
  else if (v === '--decisions') o.decisions = Number(suite());
  else { console.error(`perf : option inconnue ${v}`); process.exit(2); }
}
const params = Object.keys(o.surcharges).length ? ', paramètres ' + JSON.stringify(o.surcharges) : '';

if (o.fil) await (await import('./perf-fil.mjs')).mesurerFil(o);
else if (o.rivales) await mesurerRivales(o);
else if (o.rivale) await mesurerRivale(o);
else if (o.expert) await mesurerExpertPartie(o);
else if (o.lieu || (o.sceneDonnee && ['contact', 'duelMiroir'].includes(o.scene))) await mesurerPartieJ2(o);
else if (o.combiner) {
  const { readFileSync } = await import('node:fs');
  const l = o.combiner.map(f => JSON.parse(readFileSync(f, 'utf8'))), execs = l.flatMap(x => x.d.map(d => Float64Array.from(d))), sm = statsTics(medianes(execs));
  console.log(JSON.stringify({ mesure: 'tic', scene: 'disque', cellules: l[0].cellules, K: l[0].K, graine: l[0].graine, tics: l[0].tics, executions: execs.length, cellulesFin: l.map(x => x.cellulesFin), ...sm, p99SurMoyenne: sm.p99 / sm.moyenne, iterationsDIC: l.reduce((a, x) => a + x.iterationsDIC, 0) / l.length, charges: l.map(x => x.charge), valide: l.every(x => Math.max(...x.charge) <= 1.5) }));
} else if (o.j1 || o.trame || o.regles || o.distances || o.copie) await jalon1(o);
else if (o.partie) {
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

// ---------------------------------------------------------------- jalon 2 : coût d'une décision de rivale (J2-12 g, lot R)
// Scène dessinée : maille 220 × 130, K = 2. Le joueur (organisme 1), 2 000 cellules : un tissu autour de son cœur (complété
// par des rangées au-dessus de lui, de y = 57 vers le haut, jusqu'à 2 000 cellules), un tronc horizontal en
// y = 82 et 22 branches de veine vers le bas, chacune finie par un grain (gisement) ; chaque branche est un Pont (elle seule
// relie son gisement au cœur), et son milieu est à moins de 12 cellules d'Azur, donc révélé. Azur (organisme 2, souche 2) :
// un bloc de 200 × 25 = 5 000 cellules, de y = 99 à 123, au contact des grains. Les structures sont à jour (passes jouées
// avant la mesure) ; le territoire d'Azur est posé à la main sur les 6 rangées libres au-dessus d'elle. Chaque décision mesurée part du même état : ses jetons libérés, ses télégraphes vidés (la décision
// évalue tous ses candidats à chaque fois).
// Protocole D10 (cahier du jalon 2, § 2.1) : la même suite de décisions est jouée `executions` fois (3 par défaut) ; pour
// chaque décision, la médiane des exécutions, puis la moyenne, le p99 et le pire sur ces médianes (les 50 premières
// décisions de chaque exécution ne sont pas comptées : chauffe). La mesure est invalide si la charge moyenne sur une minute
// dépasse 1,5 avant ou après. Seuil (J2-12 g, J2-43 c) : au plus 1 ms par décision, jugé sur le pire des médianes, et
// seulement sur une mesure valide (hors fenêtre P12, la mesure est « sous charge » et n'a pas valeur de verdict).
async function mesurerRivale(o) {
  const { creerCorps: corps, naitre, nouveauCoeur } = await import('../src/logique/corps.js');
  const { arete, VX, VY } = await import('../src/logique/monde.js');
  const { passeStructures, lireStructures } = await import('../src/logique/structures/index.js');
  const { deciderRivale, candidatsRivale, listeCandidats } = await import('../src/logique/rivales/rivale.js');
  const N0 = o.decisions || 300, E = o.executions || 3;
  const monde = creerMonde({ largeur: 220, hauteur: 130, graine: 1, nutriments: 2 });
  installerRegles(monde, { structures: {} });
  const J = corps(monde, { nom: 'joueur', joueur: true, surcharges: { Dmax: 400 } }), A = corps(monde, { nom: 'azur' });
  A.etatJ2.souche = 2; A.etatJ2.rivale = true;
  const L = monde.L, vivant = (org, x, y) => { const i = y * L + x; if (!monde.proprio[i] && !monde.mur[i]) naitre(monde, org, i, 1); return i; };
  const lier = (a, b, D) => { const dx = b % L - a % L, dy = ((b / L) | 0) - ((a / L) | 0); for (let k = 0; k < 8; k++) if (VX[k] === dx && VY[k] === dy) { const e = arete(monde, a, k); monde.D[e] = D; monde.Qm[0][e] = 1; return; } };
  const veine = (x0, y0, x1, y1, D) => { let p = -1; const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)); for (let t = 0; t <= n; t++) { const i = vivant(J, Math.round(x0 + (x1 - x0) * t / n), Math.round(y0 + (y1 - y0) * t / n)); if (p >= 0 && p !== i) lier(p, i, D); p = i; } };
  for (let y = 58; y <= 81; y++) for (let x = 12; x <= 60; x++) vivant(J, x, y);
  const c = nouveauCoeur(monde.K); c.cellule = 70 * L + 36; J.etat.coeurs.push(c);
  veine(36, 70, 36, 82, 200); veine(36, 82, 205, 82, 200);
  for (let b = 0; b < 22; b++) {
    const x = 20 + 8 * b; veine(x, 82, x, 95, 60);
    poserGisement(monde, { k: 0, x, y: 96, rayon: 2, quantite: 50, richesse: 1.5, odorat: 0 });
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) if (dx * dx + dy * dy <= 4) vivant(J, x + dx, 96 + dy);
  }
  // le tissu complété jusqu'à 2 000 cellules (§ 7.4), rangée par rangée au-dessus du cœur
  for (let y = 57; y >= 30 && J.n < 2000; y--) for (let x = 12; x <= 60 && J.n < 2000; x++) vivant(J, x, y);
  for (let y = 99; y <= 123; y++) for (let x = 10; x <= 209; x++) vivant(A, x, y);
  // territoire d'Azur posé à la main (la règle du territoire est au lot 0a) : les cellules libres à 6 au plus au-dessus d'elle
  for (let y = 93; y <= 98; y++) for (let x = 10; x <= 209; x++) if (monde.proprio[y * L + x] === 0) monde.territoire[y * L + x] = A.id;
  for (let k = 0; k < 40; k++) { monde.tic += 10; passeStructures(monde); monde.evenements.length = 0; }
  const S = [], ns = lireStructures(monde, J, S), ponts = S.slice(0, ns).filter(s => s.type === 'pont');
  const vus = ponts.filter(s => A.revele[s.cellules[s.nCellules >> 1]] === 1).length;
  const s = new Int32Array(8), execs = [];
  const remettre = () => { A.etat.intentions.length = 0; for (const j of A.etat.jetons) { j.etat = 0; j.fin = -1; j.x = -1; j.y = -1; j.type = 0; } for (const t of A.etatJ2.telegraphes) { t.genre = 0; t.tEffet = -1; } };
  if (o.expert) return mesurerExpertDessine(o, monde, o.expert === 'azur' ? A : J, A, J, ponts.length, vus);
  const ch0 = charge(), c0 = chargeMoyenne();
  for (let e = 0; e < E; e++) {
    const dur = new Float64Array(N0 - 50);
    for (let d = 0; d < N0; d++) {
      remettre(); monde.tic = 4 + 10 * d;
      const t0 = performance.now(); deciderRivale(monde, A.id, s); const t1 = performance.now();
      monde.evenements.length = 0;
      if (d >= 50) dur[d - 50] = t1 - t0;
    }
    execs.push(dur);
  }
  const c1 = chargeMoyenne(), st = statsTics(medianes(execs)), valide = Math.max(c0, c1) <= 1.5;
  remettre(); const n = candidatsRivale(monde, A.id), genres = {};
  for (const k of listeCandidats(monde).slice(0, n)) genres[k.genre] = (genres[k.genre] || 0) + 1;
  console.log(JSON.stringify({ mesure: 'décision de rivale (J2-12 g)', protocole: 'D10 : médiane des exécutions par décision, puis moyenne, p99 et pire', azur: A.n, joueur: J.n, K: monde.K, pontsJoueur: ponts.length, pontsVus: vus,
    candidats: n, parGenre: genres, executions: E, decisions: N0 - 50, moyenneMs: +st.moyenne.toFixed(4), p99Ms: +st.p99.toFixed(4), pireMs: +st.pire.toFixed(4),
    valide, sousCharge: !valide, tenu: valide && st.pire <= 1, charge: [ch0, charge()] }));
}

// ---------------------------------------------- jalon 3 : coût de la décision des rivales à trois souches (J3-23 b, lot R1)
// Scène dessinée (le lieu L'étau n'existe pas avant le lot de ses données : la scène de --rivale élargie) : maille 220 × 160,
// K = 2. Le joueur (organisme 1) : le tissu, le tronc en y = 82 et les 22 branches finies chacune par un grain en y = 96 de
// --rivale (22 Ponts), son tissu complété par des rangées de x = 12 à 209 au-dessus de lui jusqu'à 5 000 cellules. Azur
// (organisme 2, souche 2) : le bloc x = 10 à 109, y = 99 à 148 (5 000 cellules) ; Carmin (organisme 3, souche 3) : le bloc
// x = 110 à 209, mêmes rangées (5 000 cellules) ; elles touchent les grains du joueur et l'une l'autre (x = 109 | 110).
// Chaque rivale a un cœur au milieu de son bloc (trésor 10) ; territoires posés à la main sur les 6 rangées libres au-dessus
// de chacune ; structures à jour (40 passes). Le témoin « Azur seule à l'acte I » : la même scène sans Carmin (un second
// monde, le joueur seul adversaire d'Azur). Le raid (R9) et le Front commun (R5) n'existent pas encore : la sortie le dit
// (raid, frontCommun : false) ; le critère est remesuré à R9.
// (lot R9, J3-23 b ; décision 101 a) `--raid` : le lieu donne `raids: { desRonde: 1 }` (monde.etatJ2.lieu.raids) ; Carmin
// calcule alors son candidat raid à chaque décision (les 22 Ponts du joueur servent chacun un gisement, à portée) ; les
// trois organismes ont les 3 jetons de l'acte II (le raid en exige 3 libres) ; et
// l'état du raid est remis à 0 avant chaque décision comme les jetons (un raid lancé ne fait pas sauter les suivantes).
// `--front` : le Front commun est actif (monde.etatJ2.frontCommun.actif = 1) dans le monde à trois souches. La sortie
// porte raid et frontCommun, et les candidats par genre (le genre 10 est le raid).
// Protocole D10 (§ 2.1 du cahier du J2, repris par le J3) : la même suite de `decisions` décisions (1 050 par défaut : 50 de
// chauffe, puis les 1 000 du critère) est jouée `executions` fois (3) ; à chaque pas, entrelacés : la décision d'Azur, celle
// de Carmin (deciderRivale), celle des deux au même tic (deciderRivales), celle d'Azur seule à l'acte I ; chacune part du
// même état (jetons libérés, télégraphes et intentions vidés). Pour chaque décision, la médiane des exécutions, puis la
// moyenne, le p99 et le pire. Verdict (J3-23 b : moyenne ≤ 1 ms et p99 ≤ 2 ms par rivale, deux au même tic ≤ 2 ms en
// moyenne) seulement si la charge sur une minute relevée avant et après est ≤ 1,5 (voie 2 du § 2.1, « Temps », du cahier du
// J3) ; sinon voie 4 : publié « sous charge », sans verdict (null). Le rapport à Azur seule (voie 3) est un garde-fou, sans
// seuil.
async function mesurerRivales(o) {
  const { creerCorps: corps, naitre, nouveauCoeur } = await import('../src/logique/corps.js');
  const { arete, VX, VY, ORGANISMES_MAX } = await import('../src/logique/monde.js');
  const { passeStructures } = await import('../src/logique/structures/index.js');
  const { deciderRivale, deciderRivales, candidatsRivale, listeCandidats, adversairesDe } = await import('../src/logique/rivales/rivale.js');
  const { viderRaid } = await import('../src/logique/rivales/carmin.js');
  const { nouveauJeton } = await import('../src/logique/intention.js');
  const N0 = o.decisions || 1050, E = o.executions || 3, CH = 50;
  if (!(Number.isInteger(N0) && N0 > CH)) { console.error(`perf --rivales : --decisions ${o.decisions} (entier > ${CH})`); process.exit(2); }
  const construire = avecCarmin => {
    const monde = creerMonde({ largeur: 220, hauteur: 160, graine: 1, nutriments: 2 });
    installerRegles(monde, { structures: {} });
    // l'acte : II pour la scène à trois souches, I pour le témoin d'Azur seule (cahier, J3-23, reprise M6 ; contre-r1.md,
    // m3 : les deux mondes restaient à l'acte 0). Le code des rivales ne lit pas l'acte : la mesure n'en dépend pas.
    monde.etat.acte = avecCarmin ? 2 : 1;
    const J = corps(monde, { nom: 'joueur', joueur: true, surcharges: { Dmax: 400 } }), A = corps(monde, { nom: 'azur' });
    A.etatJ2.souche = 2; A.etatJ2.rivale = true;
    const C = avecCarmin ? corps(monde, { nom: 'carmin' }) : null;
    if (C) { C.etatJ2.souche = 3; C.etatJ2.rivale = true; }
    const L = monde.L, vivant = (org, x, y) => { const i = y * L + x; if (!monde.proprio[i] && !monde.mur[i]) naitre(monde, org, i, 1); return i; };
    const lier = (a, b, D) => { const dx = b % L - a % L, dy = ((b / L) | 0) - ((a / L) | 0); for (let k = 0; k < 8; k++) if (VX[k] === dx && VY[k] === dy) { const e = arete(monde, a, k); monde.D[e] = D; monde.Qm[0][e] = 1; return; } };
    const veine = (x0, y0, x1, y1, D) => { let p = -1; const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)); for (let t = 0; t <= n; t++) { const i = vivant(J, Math.round(x0 + (x1 - x0) * t / n), Math.round(y0 + (y1 - y0) * t / n)); if (p >= 0 && p !== i) lier(p, i, D); p = i; } };
    const coeur = (org, x, y, tresor) => { const c = nouveauCoeur(monde.K); c.cellule = y * L + x; c.tresor[0] = tresor; org.etat.coeurs.push(c); };
    for (let y = 58; y <= 81; y++) for (let x = 12; x <= 60; x++) vivant(J, x, y);
    coeur(J, 36, 70, 0);
    veine(36, 70, 36, 82, 200); veine(36, 82, 205, 82, 200);
    for (let b = 0; b < 22; b++) {
      const x = 20 + 8 * b; veine(x, 82, x, 95, 60);
      poserGisement(monde, { k: 0, x, y: 96, rayon: 2, quantite: 50, richesse: 1.5, odorat: 0 });
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) if (dx * dx + dy * dy <= 4) vivant(J, x + dx, 96 + dy);
    }
    for (let y = 57; y >= 2 && J.n < 5000; y--) for (let x = 12; x <= 209 && J.n < 5000; x++) vivant(J, x, y);
    for (let y = 99; y <= 148; y++) for (let x = 10; x <= 109; x++) vivant(A, x, y);
    coeur(A, 60, 124, 10);
    if (C) { for (let y = 99; y <= 148; y++) for (let x = 110; x <= 209; x++) vivant(C, x, y); coeur(C, 160, 124, 10); }
    for (let y = 93; y <= 98; y++) for (let x = 10; x <= 209; x++) if (monde.proprio[y * L + x] === 0) monde.territoire[y * L + x] = x <= 109 || !C ? A.id : C.id;
    for (let k = 0; k < 40; k++) { monde.tic += 10; passeStructures(monde); monde.evenements.length = 0; }
    if (avecCarmin && o.raid) {
      if (monde.etatJ2.lieu === undefined || monde.etatJ2.lieu === null) monde.etatJ2.lieu = {};
      monde.etatJ2.lieu.raids = { desRonde: 1 };
      // les 3 jetons de l'acte II (JETONS_ACTE_II, chargeur des lieux) : le raid en exige 3 libres (partie 2 § 2.8)
      for (const org of [J, A, C]) while (org.etat.jetons.length < 3) org.etat.jetons.push(nouveauJeton());
    }
    if (avecCarmin && o.front) { const F = monde.etatJ2.frontCommun; F.actif = 1; F.part = 0.75; F.seuil = 0.53; }
    return { monde, J, A, C };
  };
  const trois = construire(true), un = construire(false);
  const remettre = (...orgs) => { for (const R of orgs) { R.etat.intentions.length = 0; for (const j of R.etat.jetons) { j.etat = 0; j.fin = -1; j.x = -1; j.y = -1; j.type = 0; } for (const t of R.etatJ2.telegraphes) { t.genre = 0; t.tEffet = -1; } if (R.etatJ2.raid !== undefined) { viderRaid(R.etatJ2.raid); R.etatJ2.dernierRaidRonde = 0; } } };
  const s = new Int32Array(8), sTous = new Int32Array(8 * (ORGANISMES_MAX + 1));
  const execs = { azur: [], carmin: [], deux: [], seule: [] };
  const c0 = chargeMoyenne(), ch0 = charge();
  for (let e = 0; e < E; e++) {
    const d = { azur: new Float64Array(N0 - CH), carmin: new Float64Array(N0 - CH), deux: new Float64Array(N0 - CH), seule: new Float64Array(N0 - CH) };
    for (let k = 0; k < N0; k++) {
      const m = trois.monde, tic = 2 + 10 * k;
      const chrono = (nom, f, monde) => { const t0 = performance.now(); f(); const t1 = performance.now(); monde.evenements.length = 0; if (k >= CH) d[nom][k - CH] = t1 - t0; };
      remettre(trois.A, trois.C); m.tic = tic; chrono('azur', () => deciderRivale(m, trois.A.id, s), m);
      remettre(trois.A, trois.C); m.tic = tic; chrono('carmin', () => deciderRivale(m, trois.C.id, s), m);
      remettre(trois.A, trois.C); m.tic = tic; chrono('deux', () => deciderRivales(m, sTous), m);
      remettre(un.A); un.monde.tic = tic; chrono('seule', () => deciderRivale(un.monde, un.A.id, s), un.monde);
    }
    for (const nom in d) execs[nom].push(d[nom]);
  }
  const c1 = chargeMoyenne(), ch1 = charge();
  const stats = nom => { const st = statsTics(medianes(execs[nom])); return { decisions: N0 - CH, moyenneMs: +st.moyenne.toFixed(4), p99Ms: +st.p99.toFixed(4), pireMs: +st.pire.toFixed(4) }; };
  const candidats = (monde, R) => {
    remettre(R); const n = candidatsRivale(monde, R.id), parGenre = {};
    for (const k of listeCandidats(monde).slice(0, n)) parGenre[k.genre] = (parGenre[k.genre] || 0) + 1;
    const adv = new Int32Array(ORGANISMES_MAX + 1), na = adversairesDe(monde, R.id, adv);
    return { candidats: n, parGenre, adversaires: [...adv.subarray(0, na)] };
  };
  const rivales = [
    { nom: 'azur', souche: 2, cellules: trois.A.n, ...stats('azur'), ...candidats(trois.monde, trois.A) },
    { nom: 'carmin', souche: 3, cellules: trois.C.n, ...stats('carmin'), ...candidats(trois.monde, trois.C) },
  ];
  const deuxMemeTic = stats('deux'), azurSeuleActeI = { acte: un.monde.etat.acte, cellules: un.A.n, ...stats('seule'), ...candidats(un.monde, un.A) };
  const calme = Math.max(c0, c1) <= 1.5;
  const verdict = calme ? rivales.every(r => r.moyenneMs <= 1 && r.p99Ms <= 2) && deuxMemeTic.moyenneMs <= 2 : null;
  console.log(JSON.stringify({ mesure: 'J3-23 (b) : décision des rivales à trois souches', protocole: 'D10 : médiane des exécutions par décision, puis moyenne, p99 et pire ; entrelacé',
    scene: 'dessinée (220 × 160, K = 2), sans L\'étau', acte: trois.monde.etat.acte, souches: 3, raid: o.raid === true, frontCommun: o.front === true, K: trois.monde.K,
    cellules: { joueur: trois.J.n, azur: trois.A.n, carmin: trois.C.n }, executions: E, chauffe: CH,
    rivales, deuxMemeTic, azurSeuleActeI, rapportAzur: +(rivales[0].moyenneMs / azurSeuleActeI.moyenneMs).toFixed(3),
    seuils: { moyenneMs: 1, p99Ms: 2, deuxMemeTicMs: 2 }, charge: [+c0.toFixed(2), +c1.toFixed(2)], chargeTexte: [ch0, ch1],
    voie: calme ? 2 : 4, sousCharge: !calme, verdict, date: new Date().toISOString() }));
}

// ------------------------------------------------- jalon 2 : coût d'une décision de l'expert (J2-43 g, lot L, tâche 4)
// La scène dessinée de --rivale (Azur 5 000 cellules au contact d'un joueur de 2 000 cellules, 22 Ponts), l'expert jouant
// Azur (--expert azur : Morsures, coupes des Ponts vus, Appels) ou le joueur (--expert joueur). Même protocole D10 : la même
// suite de `decisions` décisions (100 par défaut ; les 10 premières de chaque exécution non comptées : chauffe), jouée
// `executions` fois, médiane par décision, puis moyenne, p99 et pire. La décision ne change pas le monde (état neuf) ; le
// tic avance de 60 entre deux décisions.
async function mesurerExpertDessine(o, monde, org, A, J, nPonts, vus) {
  const { deciderExpert, evaluerExpert } = await import('../src/jeu/automates/expert.js');
  const N0 = o.decisions || 100, E = o.executions || 3, CH = 10, execs = [];
  const ch0 = charge(), c0 = chargeMoyenne();
  for (let e = 0; e < E; e++) {
    const dur = new Float64Array(N0 - CH);
    for (let d = 0; d < N0; d++) {
      monde.tic = 600 + 60 * d;
      const t0 = performance.now(); deciderExpert(monde, org.id); const t1 = performance.now();
      if (d >= CH) dur[d - CH] = t1 - t0;
    }
    execs.push(dur);
  }
  const c1 = chargeMoyenne(), st = statsTics(medianes(execs)), valide = Math.max(c0, c1) <= 1.5;
  const liste = evaluerExpert(monde, org.id), parCode = {};
  for (const k of liste) parCode[k.code] = (parCode[k.code] || 0) + 1;
  console.log(JSON.stringify({ mesure: "décision de l'expert (J2-43 g), scène dessinée", protocole: 'D10 : médiane des exécutions par décision, puis moyenne, p99 et pire',
    expertJoue: org === A ? 'azur' : 'joueur', cellules: org.n, azur: A.n, joueur: J.n, K: monde.K, pontsJoueur: nPonts, pontsVus: vus, candidats: liste.length, parCode,
    executions: E, decisions: N0 - CH, moyenneMs: +st.moyenne.toFixed(4), p99Ms: +st.p99.toFixed(4), pireMs: +st.pire.toFixed(4),
    valide, sousCharge: !valide, charge: [ch0, charge()] }));
}

// L'expert dans une partie (J2-43 g) : --expert contact (le lieu Premier contact) ou --expert duelMiroir (la scène, objectif
// duel) ; l'expert joue l'organisme 1 et soumet ses commandes ; chaque décision (une par pouls) est chronométrée, avec la
// taille du corps de l'organisme 1 à ce moment. `executions` parties (3), médiane par décision, puis moyenne, p99, pire, par
// tranche de 1 000 cellules.
async function mesurerExpertPartie(o) {
  const { creerPartie, avancerPartie, mondeDe, soumettreAutomate } = await import('../src/jeu/partie.js');
  const { deciderExpert } = await import('../src/jeu/automates/expert.js');
  const duel = o.expert === 'duelMiroir';
  const source = duel ? { scene: 'duelMiroir', nourri: true } : await lieuDe(o.expert);
  const duree = o.tics ?? (duel ? 6000 : source.fin), E = o.executions || 3, options = duel ? { objectif: { type: 'duel' } } : {};
  const ch0 = charge(), c0 = chargeMoyenne(), execs = [];
  let tailles = null, candidats = 0;
  for (let e = 0; e < E; e++) {
    const P = creerPartie(source, { graine: o.graine }), monde = mondeDe(P), d = [], n = [];
    for (let t = 0; t < duree; t++) {
      avancerPartie(P, 1, { auDela: true });
      if (monde.tic % 60 !== 0) continue;
      const org = monde.organismes[1]; if (!org || org.n === 0) break;
      const t0 = performance.now(); const c = deciderExpert(monde, 1, options); const t1 = performance.now();
      d.push(t1 - t0); n.push(org.n);
      if (c !== null) soumettreAutomate(P, 1, c);
    }
    execs.push(d); if (tailles === null || n.length < tailles.length) tailles = n;
    void candidats;
  }
  const m = Math.min(...execs.map(x => x.length)), med = medianes(execs.map(x => x.slice(0, m))), st = statsTics(med), c1 = chargeMoyenne();
  const tranches = {};
  for (let k = 0; k < m; k++) { const b = Math.floor(tailles[k] / 1000) * 1000; (tranches[b] ??= []).push(med[k]); }
  const parTranche = Object.fromEntries(Object.entries(tranches).map(([b, l]) => [b, { decisions: l.length, ...Object.fromEntries(Object.entries(statsTics(l)).map(([k, v]) => [k + 'Ms', +v.toFixed(4)])) }]));
  const valide = Math.max(c0, c1) <= 1.5;
  console.log(JSON.stringify({ mesure: "décision de l'expert (J2-43 g), partie", partie: o.expert, graine: o.graine, tics: duree, executions: E, decisions: m,
    cellulesMin: Math.min(...tailles.slice(0, m)), cellulesMax: Math.max(...tailles.slice(0, m)), moyenneMs: +st.moyenne.toFixed(4), p99Ms: +st.p99.toFixed(4), pireMs: +st.pire.toFixed(4),
    parTranche, valide, sousCharge: !valide, charge: [ch0, charge()] }));
}

// ---------------------------------------------------------------- jalon 2 : le tic complet d'une partie (J2-43 a)
//   node tools/perf.mjs --lieu detour|contact|lampe|eveil|<chemin.json> [--automate inerte|eveil|minimal|…] [--graine 1]
//                       [--tics <durée du lieu>] [--executions 3] [--tranche 1000]
//   node tools/perf.mjs --scene contact|duelMiroir [--automate inerte] [--graine 1] [--tics 6000] [--executions 3]
// La partie (partie.js : structures, contacts, décisions des rivales et trame compris) est jouée `executions` fois ; seul
// avancerPartie est chronométré (l'automate joue entre deux tics, hors du chronomètre). Pour chaque tic, la médiane des
// exécutions, puis moyenne, p99 et pire sur ces médianes (protocole D10). Chaque tic est rangé par la taille du corps du
// joueur à la fin du tic (tranches de `tranche` cellules ; « sous2000 » : les tics à 2 000 cellules au plus, seuil (a)) et
// marqué s'il porte une passe de structures (tic ≡ 2o − 1 mod 10 d'un organisme o), un pas de contact (tic ≡ 1, acte ≥ 1,
// deux organismes au moins) ou une décision de rivale (tic ≡ 2 mod 10 où une rivale vit, étape des rivales installée) ;
// « sansMarque » : les tics sans aucune des trois (p99 ≤ 3 × moyenne, seuil (a)). Le pic est le tic le plus long. La
// charge est relevée avant et après ; au-delà de 1,5 la mesure est invalide (hors fenêtre P12 : « sous charge »).

/** Le lieu nommé (src/logique/lieux/<nom>.json) ou le fichier JSON donné. */
async function lieuDe(nom) {
  const { readFileSync } = await import('node:fs');
  const f = nom.endsWith('.json') || nom.includes('/') ? path.resolve(nom) : fileURLToPath(new URL(`../src/logique/lieux/${nom}.json`, import.meta.url));
  return JSON.parse(readFileSync(f, 'utf8'));
}

/** Les marques du tic que va jouer le monde : bits 1 passe de structures, 2 pas de contact, 4 décision de rivale. */
export function marquesTic(monde, estRivale, rivales) {
  const r = monde.tic % 10, nO = monde.organismes.length;
  let m = 0;
  if (monde.travail.structures !== undefined && (r & 1) === 1 && (r + 1) >> 1 < nO) m |= 1;
  if (r === 1 && (monde.etat.acte | 0) >= 1 && nO > 2) m |= 2;
  // (toutes les rivales décident au même tic, ≡ 2 mod 10 : décision 44, regles.js et rivales/rivale.js, PHASE_RIVALES)
  if (rivales && r === 2) for (let o = 1; o < nO; o++) if (estRivale(monde, o)) { m |= 4; break; }
  return m;
}

/** Mesure d'une partie du J2 (voir plus haut) : rend la ligne { mesure : 'partie', … }. */
export async function mesurerPartie({ lieu = null, scene = null, automate = 'inerte', graine = 1, tics = null, executions = 3, tranche = 1000 } = {}) {
  const { creerPartie, avancerPartie, mondeDe, evenements, prendreTrame, rendreTrame } = await import('../src/jeu/partie.js');
  const { creerAutomate } = await import('./automates/automates.mjs');
  const { creerScripteLieu } = await import('./automates/scriptes.mjs');
  const { estRivale } = await import('../src/logique/rivales/rivale.js');
  const source = lieu !== null ? (typeof lieu === 'string' ? await lieuDe(lieu) : lieu) : { scene };
  const duree = tics ?? (lieu !== null ? source.fin : 6000);
  if (!(Number.isInteger(duree) && duree > 0)) throw new RangeError(`perf : durée ${duree} (--tics)`);
  const c0 = chargeMoyenne(), execs = [], marques = new Uint8Array(duree), cellules = new Int32Array(duree);
  let decisions = null;
  for (let e = 0; e < executions; e++) {
    // « scripte » : le Scripté du lieu nommé (lieux 2 à 4 ; J2-43 a sur les lieux, lot L), qui prend et rend lui-même la trame
    const P = creerPartie(source, { graine }), monde = mondeDe(P), d = new Float64Array(duree);
    const A = automate === 'scripte' ? creerScripteLieu(typeof lieu === 'string' ? lieu : String(source.nom)) : creerAutomate(automate);
    const rivales = monde.etapes.some(x => x.nom === 'rivales'), lit = automate !== 'inerte';
    A.avant(P);
    for (let t = 0; t < duree; t++) {
      if (e === 0) marques[t] = marquesTic(monde, estRivale, rivales);
      const t0 = performance.now(); avancerPartie(P, 1, { auDela: true }); d[t] = performance.now() - t0;
      if (e === 0) cellules[t] = monde.organismes[1].n;
      A.apres(P, evenements(P));
      if (!lit) { const b = prendreTrame(P); if (b !== null) rendreTrame(P, b.buffer); }
    }
    execs.push(d);
    if (e === 0 && automate === 'scripte') decisions = A.decisions.length;
  }
  const c1 = chargeMoyenne(), med = medianes(execs), choix = garder => { const l = []; for (let t = 0; t < duree; t++) if (garder(t)) l.push(med[t]); return l; };
  const avecStats = l => l.length ? { tics: l.length, ...statsTics(l) } : { tics: 0 };
  let pic = 0; for (let t = 1; t < duree; t++) if (med[t] > med[pic]) pic = t;
  const tranches = new Map();
  for (let t = 0; t < duree; t++) { const de = Math.floor(cellules[t] / tranche) * tranche; if (!tranches.has(de)) tranches.set(de, []); tranches.get(de).push(med[t]); }
  const sansMarque = avecStats(choix(t => marques[t] === 0));
  if (sansMarque.tics) sansMarque.p99SurMoyenne = sansMarque.p99 / sansMarque.moyenne;
  let passe = 0, contact = 0, rivale = 0; for (let t = 0; t < duree; t++) { passe += marques[t] & 1; contact += (marques[t] >> 1) & 1; rivale += (marques[t] >> 2) & 1; }
  return {
    mesure: 'partie', ...(lieu !== null ? { lieu: source.nom } : { scene }), automate, ...(decisions !== null ? { decisions } : {}), graine, tics: duree, executions, ...statsTics(med),
    pic: { tic: pic, ms: med[pic], cellules: cellules[pic] }, sous2000: avecStats(choix(t => cellules[t] <= 2000)),
    tranches: [...tranches.keys()].sort((a, b) => a - b).map(de => ({ de, a: de + tranche - 1, ...avecStats(tranches.get(de)) })),
    marques: { passe, contact, rivale }, sansMarque, cellulesFin: cellules[duree - 1], charge: [c0, c1], valide: Math.max(c0, c1) <= 1.5,
  };
}

async function mesurerPartieJ2(o) {
  console.log(`# ${charge()} ; Node ${process.version}`);
  const r = await mesurerPartie({ lieu: o.lieu ?? null, scene: o.lieu ? null : o.scene, automate: o.automate ?? 'inerte', graine: o.graine, tics: o.tics, executions: o.executions, tranche: o.tranche ?? 1000 });
  console.log(JSON.stringify(r));
}
