// PLASMODE v2 — coût d'une passe des structures (cahier des structures, § 5.6 ; consignes 5 a et 6).
//
//   node tools/cout-structures.mjs [--scenes jeu,gelose,maille] [--repetitions 5] [--graine 7] [--secondes 600]
//                                  [--bruit 0] [--tailles 2000,5000,10000] [--pas 8,6,5] [--passes 300]
//
// Seule la passe des structures est chronométrée (l'étape « structures » du monde est enveloppée) ; le ramasse-miettes
// qui tombe pendant une passe est compté dedans. Scènes :
//   jeu     la partie de référence (joueur scripté), graine, durée et bruitLongueur en arguments : toutes les passes, la
//           première minute à part (le moteur JavaScript compile encore : chaque fonction de la passe, la première fois
//           qu'elle est optimisée, allonge une passe de quelques millisecondes), puis la suite ;
//   gelose  un corps en disque d'environ `taille` cellules posé sur une nourriture inépuisable (la scène « gelose » de
//           tools/perf.mjs, reprise de l'expérience de coût du prototype du corps) : le nombre de cellules reste stable ;
//           300 tics de chauffe (les veines se forment), puis 100 passes ;
//   maille  le graphe maillé du contradicteur (dense.mjs, porté dans tests/aides-structures.mjs : mondeMaille) : corps en
//           disque de près de 10 000 cellules, veines en quadrillage de pas S, un gisement tous les deux croisements,
//           40 arêtes basculées à chaque passe ; `passes` passes, toutes comptées (la première minute, 60 passes, aussi
//           donnée à part, puis la suite).
// Chaque mesure est faite `repetitions` fois, chacune dans un processus neuf, l'une après l'autre. Avant chacune : la
// charge de la machine (moyenne sur une minute, processus qui prennent le plus de processeur) ; dans chaque essai, avant
// la scène, une demi-seconde de calcul pur compte les trous de plus de 1 et de 3 ms entre deux lectures de l'horloge (le
// système a donné le processeur à un autre : la machine est partagée). Le résultat donne, sur les essais, la médiane et
// le meilleur de la moyenne par passe, du 99e centile et du pire passage, le pire passage de tous les essais et le nombre
// de passes pendant lesquelles un ramassage a eu lieu ; puis, hors de ces passes, le nombre de passes de plus de 3 ms et la
// plus longue (ce qui reste vient du code, de la compilation à la volée, ou du système qui a donné le processeur à un autre).

import { execFileSync } from 'node:child_process';
import { loadavg } from 'node:os';
import { fileURLToPath } from 'node:url';
import { performance, PerformanceObserver } from 'node:perf_hooks';
import { avancer } from '../src/logique/monde.js';
import { passeStructures } from '../src/logique/structures/index.js';
import { sceneJeu, mondeMaille } from '../tests/aides-structures.mjs';
import { sceneGelose } from './perf.mjs';

const args = process.argv.slice(2), o = { scenes: ['jeu', 'gelose', 'maille'], repetitions: 5, graine: 7, secondes: 600, tailles: [2000, 5000, 10000], pas: [8, 6, 5], passes: 300, bruit: 0, une: null, taille: 0, S: 0 };
for (let a = 0; a < args.length; a++) {
  const v = args[a], x = args[a + 1];
  if (v === '--scenes') { o.scenes = x.split(','); a++; } else if (v === '--repetitions') { o.repetitions = +x; a++; } else if (v === '--graine') { o.graine = +x; a++; }
  else if (v === '--secondes') { o.secondes = +x; a++; } else if (v === '--tailles') { o.tailles = x.split(',').map(Number); a++; } else if (v === '--pas') { o.pas = x.split(',').map(Number); a++; }
  else if (v === '--passes') { o.passes = +x; a++; } else if (v === '--bruit') { o.bruit = +x; a++; } else if (v === '--une') { o.une = x; a++; }
  else if (v === '--taille') { o.taille = +x; a++; } else if (v === '--S') { o.S = +x; a++; } else throw new Error(`option inconnue ${v}`);
}

// t : liste de [ms, début, fin] ; gcs : intervalles des ramassages
const stats = (t, gcs) => {
  if (!t.length) return null; const u = t.map(p => p[0]).sort((a, b) => a - b);
  const avecGC = p => gcs.some(([g0, g1]) => g1 >= p[1] && g0 <= p[2]), sans = t.filter(p => !avecGC(p)).map(p => p[0]);
  return { n: u.length, moy: u.reduce((a, b) => a + b, 0) / u.length, p99: u[Math.min(u.length - 1, Math.floor(0.99 * u.length))], pire: u[u.length - 1], gc: u.length - sans.length,
    plus3: u.filter(x => x > 3).length, plus3SansGC: sans.filter(x => x > 3).length, pireSansGC: sans.length ? Math.max(...sans) : 0 };
};
function chronometrer(monde) {
  const t = [], e = monde.etapes.find(x => x.nom === 'structures');
  e.fonction = m => { const a = performance.now(); passeStructures(m); const b = performance.now(); t.push([b - a, a, b]); };
  return t;
}
// une demi-seconde de calcul pur : trous de plus de 1 et 3 ms entre deux lectures de l'horloge
function trous() {
  const a0 = performance.now(); let prec = a0, x = 0, n1 = 0, n3 = 0, max = 0;
  for (;;) { for (let k = 0; k < 2000; k++) x += k * 1e-9; const t = performance.now(), d = t - prec; if (d > 1) n1++; if (d > 3) n3++; if (d > max) max = d; prec = t; if (t - a0 > 500) break; }
  return { n1, n3, max: x > 0 ? max : 0 };
}

// ---------------------------------------------------------------------------------------------- un essai (processus fils)
async function essai() {
  const gcs = [], obs = new PerformanceObserver(l => { for (const e of l.getEntries()) gcs.push([e.startTime, e.startTime + e.duration]); });
  obs.observe({ entryTypes: ['gc'] });
  const bruit = trous(); let r;
  if (o.une === 'jeu') {
    const { monde, org, joueur } = sceneJeu({ graine: o.graine, bruitLongueur: o.bruit }), t = chronometrer(monde); let nmax = 0, ns = 0, np = 0;
    for (let k = 0; k < o.secondes * 10; k++) { joueur.tic(); avancer(monde); monde.evenements.length = 0; if (org.n > nmax) nmax = org.n; if (k % 10 === 9) { ns += org.n; np++; } }
    r = () => ({ cellules: `${Math.round(ns / np)} en moyenne, ${nmax} au plus`, tous: stats(t, gcs), premiere: stats(t.slice(0, 60), gcs), suite: stats(t.slice(60), gcs) });
  } else if (o.une === 'gelose') {
    const R = Math.round(Math.sqrt(o.taille / Math.PI)), { monde, org } = sceneGelose(R, 'gelose', {}, {}), t = chronometrer(monde); let ns = 0, np = 0;
    for (let k = 0; k < 300; k++) { avancer(monde); monde.evenements.length = 0; }
    t.length = 0; for (let k = 0; k < 1000; k++) { avancer(monde); monde.evenements.length = 0; if (k % 10 === 9) { ns += org.n; np++; } }
    const X = monde.travail.structures;
    r = () => ({ cellules: Math.round(ns / np), noeuds: X.nN, segments: X.nS, faces: X.nF, tous: stats(t, gcs) });
  } else if (o.une === 'maille') {
    const d = mondeMaille({ S: o.S }), t = [];
    for (let p = 0; p < o.passes; p++) {
      d.monde.tic += 10; d.basculer(40);
      const a = performance.now(); passeStructures(d.monde); const b = performance.now(); t.push([b - a, a, b]); d.monde.evenements.length = 0;
    }
    const X = d.X;
    r = () => ({ cellules: d.org.n, gisements: d.nGisements, noeuds: X.nN, segments: X.nS, faces: X.nF, tous: stats(t, gcs), premiere: stats(t.slice(0, 60), gcs), suite: stats(t.slice(60), gcs) });
  } else throw new Error(`scène inconnue ${o.une}`);
  await new Promise(res => setTimeout(res, 50)); obs.disconnect();   // les ramassages sont livrés après coup
  return { ...r(), bruit };
}

// ---------------------------------------------------------------------------------------------- mesures répétées
function charge() {
  let ps = '';
  try { ps = execFileSync('ps', ['-eo', 'ni,pcpu,comm', '--sort=-pcpu'], { encoding: 'utf8' }); } catch { ps = ''; }
  const lignes = ps.split('\n').slice(1).filter(Boolean).map(l => l.trim().split(/\s+/)), chrome = lignes.filter(l => /chrome/.test(l[2]));
  return { charge: loadavg()[0], chrome: chrome.length, chromeCpu: chrome.reduce((s, l) => s + Number(l[1]), 0) };
}
function repeter(titre, extra) {
  const res = [], charges = [];
  for (let r = 0; r < o.repetitions; r++) {
    charges.push(charge());
    const sortie = execFileSync(process.execPath, [fileURLToPath(import.meta.url), ...extra], { encoding: 'utf8', maxBuffer: 1 << 24 });
    res.push(JSON.parse(sortie.trim().split('\n').pop()));
  }
  const med = a => { const s = a.slice().sort((x, y) => x - y); return s[s.length >> 1]; }, f = x => x.toFixed(3), mn = a => Math.min(...a), mx = a => Math.max(...a);
  const resume = cle => {
    const v = res.map(r => r[cle]).filter(Boolean); if (!v.length) return '';
    const moy = v.map(s => s.moy), p99 = v.map(s => s.p99), pire = v.map(s => s.pire);
    return `${cle === 'tous' ? '' : cle + ' : '}${v[0].n} passes ; moyenne ${f(med(moy))} ms (meilleure ${f(mn(moy))}) ; 99e centile ${f(med(p99))} (meilleur ${f(mn(p99))}) ; ` +
      `pire ${f(med(pire))} (meilleur ${f(mn(pire))}, ${f(mx(pire))} au pire des essais) ; passes de plus de 3 ms par essai ${v.map(s => s.plus3).join(', ')} ; passes avec ramassage ${v.map(s => s.gc).join(', ')} ; ` +
      `sans ramassage : passes de plus de 3 ms ${v.map(s => s.plus3SansGC).join(', ')}, pire ${v.map(s => f(s.pireSansGC)).join(', ')}`;
  };
  const r0 = res[0], info = ['cellules', 'gisements', 'noeuds', 'segments', 'faces'].filter(k => r0[k] !== undefined).map(k => `${k} ${r0[k]}`).join(', ');
  console.log(`${titre} (${info}) — ${o.repetitions} essais`);
  for (const cle of ['tous', 'premiere', 'suite']) { const s = resume(cle); if (s) console.log(`   ${s}`); }
  console.log(`   charge avant chaque essai : ${charges.map(c => c.charge.toFixed(2)).join(', ')} ; chrome-headless : ${charges.map(c => `${c.chrome} (${c.chromeCpu.toFixed(0)} %)`).join(', ')}`);
  console.log(`   calcul pur (0,5 s avant la scène) : trous > 1 ms ${res.map(r => r.bruit.n1).join(', ')} ; > 3 ms ${res.map(r => r.bruit.n3).join(', ')} ; plus long ${res.map(r => r.bruit.max.toFixed(1)).join(', ')} ms`);
}

if (o.une) console.log(JSON.stringify(await essai()));
else {
  console.log(`coût d'une passe des structures, node ${process.version}`);
  for (const s of o.scenes) {
    if (s === 'jeu') repeter(`partie de référence, graine ${o.graine}, bruitLongueur ${o.bruit}, ${o.secondes} s`, ['--une', 'jeu', '--graine', String(o.graine), '--secondes', String(o.secondes), '--bruit', String(o.bruit)]);
    else if (s === 'gelose') for (const n of o.tailles) repeter(`corps en disque d'environ ${n} cellules sur gélose`, ['--une', 'gelose', '--taille', String(n)]);
    else if (s === 'maille') for (const S of o.pas) repeter(`graphe maillé, pas ${S}`, ['--une', 'maille', '--S', String(S), '--passes', String(o.passes)]);
    else throw new Error(`scène inconnue ${s}`);
  }
}
