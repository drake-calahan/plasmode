// PLASMODE v2 — décision 189 (e) du cahier du J3 (§ 0.71) : le tic de Premier contact en mêlée coûte-t-il plus cher que dans la version en ligne ? La version d'avant
// joue l'assaut (plans-contact.mjs) ; la scène est l'état de sa partie au début des --tics où les deux corps se touchent le plus (cellules du joueur contre une
// cellule d'Azur, en moyenne). Chaque essai est un processus neuf : il reprend cette scène dans sa copie, sans ordre du joueur, deux fois pour chauffer, puis une
// fois mesurée tic par tic. Les deux copies passent à tour de rôle, l'ordre changé à chaque tour. Trois temps : `tic`, la logique et l'écriture de la trame (le fil
// de calcul) ; `lecture`, ce que la page fait de chaque trame (lecteur, ressenti, propositions s'il y en a) ; `somme`.
//
//   node tools/sondes/cout-melee.mjs <copie d'avant> <copie d'après> [--graines=1-3] [--tics=600] [--tours=7]
//
// Une ligne JSON par essai (médiane, moyenne et 99e centile, en ms ; cellules des deux corps à la fin), puis une par graine et une en tout : médiane des
// médianes de chaque copie, le plus bas et le plus haut essai (la dispersion), et `rapport`, après / avant. Seuil : 1,10 au plus sur `tic`.
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir, loadavg } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { deserialize, serialize } from 'node:v8';

export const mediane = a => { const b = [...a].sort((x, y) => x - y), n = b.length; return n === 0 ? null : n % 2 === 1 ? b[n >> 1] : (b[(n >> 1) - 1] + b[n >> 1]) / 2; };
const venir = (racine, f) => import(pathToFileURL(join(racine, f)).href), rond = x => +x.toFixed(4);
/** Les cellules du joueur qui touchent une cellule d'une autre souche. */
const contact = m => { let n = 0; for (let i = 0; i < m.N; i++) if (m.proprio[i] === 1 && [1, -1, m.L, -m.L].some(v => m.proprio[i + v] > 1 && m.proprio[i + v] < 5)) n++; return n; };

/** La scène d'une graine, jouée dans la copie `racine` : { tic, contact, lieu, instantane }. */
export async function scene(racine, graine, tics) {
  const { joueurDePlan } = await venir(racine, 'tools/sondes/plans-contact.mjs'), { partieEcranJ2 } = await venir(racine, 'tools/arene-ecran.mjs');
  const J = await venir(racine, 'src/jeu/partie.js'), { lireLieu } = await venir(racine, 'tools/automates/scriptes.mjs'), lieu = lireLieu('contact'), joueur = joueurDePlan('assaut');
  let P0 = null; partieEcranJ2('contact', graine, { decider: (o, s) => joueur(o, s), suivre: P => { P0 = P; } });
  const j = J.journal(P0), fin = J.mondeDe(P0).tic, touche = [];
  { const P = J.creerPartie(lieu, { graine, journal: j }), m = J.mondeDe(P); for (let t = 0; t < fin && J.avancerPartie(P, 1) !== 0; t++) touche.push(contact(m)); }
  let k = 0, mieux = -1, s = 0; for (let t = 0; t < touche.length; t++) { s += touche[t]; if (t >= tics) s -= touche[t - tics]; if (s > mieux) { mieux = s; k = Math.max(0, t - tics + 1); } }
  const P = J.creerPartie(lieu, { graine, journal: j }); if (k > 0) J.avancerPartie(P, k);
  return { tic: k, contact: rond(mieux / Math.min(tics, touche.length)), lieu, instantane: J.instantanePartie(P) };
}

/** Un essai, dans ce processus : la scène `s` reprise dans la copie `racine`, `chauffe` fois, puis mesurée. */
export async function mesurer(racine, s, tics, chauffe = 2) {
  const J = await venir(racine, 'src/jeu/partie.js'), { creerLecteur } = await venir(racine, 'src/interface/lecteur-trame.js'), { creerRessenti } = await venir(racine, 'src/interface/ressenti.js');
  const Q = await venir(racine, 'src/interface/propositions.js').catch(() => null), ctx = { etat: { jusquici: null }, rencontre: false, carte: false };
  let tic, lecture, m;
  for (let k = 0; k <= chauffe; k++) {
    const P = J.restaurerPartie(s.lieu, structuredClone(s.instantane)), L = creerLecteur(), r = creerRessenti(), q = Q?.creerPropositions({ notions: [...s.lieu.notions, ...(s.lieu.aides ?? [])] }) ?? null;
    m = J.mondeDe(P); tic = []; lecture = [];
    for (let t = 0; t < tics; t++) {
      const a = performance.now(); if (J.avancerPartie(P, 1) === 0) break; const f = J.prendreTrame(P), b = performance.now();
      const v = L.lire(f.buffer); r.trame(v); if (q !== null) { q.avancer(v.tic / 10, ctx); q.trame(v, v.tic / 10, ctx); } const c = performance.now();
      J.rendreTrame(P, f.buffer); tic.push(b - a); lecture.push(c - b);
    }
  }
  const dire = a => { const b = [...a].sort((x, y) => x - y); return { mediane: rond(mediane(b)), moyenne: rond(b.reduce((x, y) => x + y, 0) / b.length), p99: rond(b[Math.min(b.length - 1, Math.floor(b.length * 0.99))]) }; };
  return { tics: tic.length, tic: dire(tic), lecture: dire(lecture), somme: dire(tic.map((x, k) => x + lecture[k])), cellules: [1, 2].map(o => m.organismes[o]?.n ?? 0) };
}

/** Le bilan de lignes d'essai : par temps, la médiane des médianes de chaque copie, sa dispersion, et le rapport après / avant. */
export function bilan(l) {
  const r = {};
  for (const c of ['tic', 'lecture', 'somme']) {
    const de = v => l.filter(x => x.version === v).map(x => x[c].mediane), a = de('avant'), b = de('apres');
    r[c] = { avant: rond(mediane(a)), de: [Math.min(...a), Math.max(...a)], apres: rond(mediane(b)), a: [Math.min(...b), Math.max(...b)], rapport: rond(mediane(b) / mediane(a)) };
  }
  return r;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2), val = (n, d) => args.find(x => x.startsWith(`--${n}=`))?.slice(n.length + 3) ?? d, ici = fileURLToPath(import.meta.url);
  const tics = Number(val('tics', 600)), dirs = args.filter(x => !x.startsWith('--')).map(x => resolve(x));
  if (val('essai', null) !== null) console.log(JSON.stringify(await mesurer(dirs[0], deserialize(readFileSync(val('essai'))), tics)));
  else if (val('scene', null) !== null) { const s = await scene(dirs[0], Number(val('graine')), tics); writeFileSync(val('scene'), serialize(s)); console.log(JSON.stringify({ tic: s.tic, contact: s.contact })); }
  else if (dirs.length !== 2) { console.error('usage : node tools/sondes/cout-melee.mjs <copie d\'avant> <copie d\'après> [--graines=1-3] [--tics=600] [--tours=7]'); process.exit(2); }
  else {
    const fils = (...a) => { const r = spawnSync(process.execPath, [ici, ...a, `--tics=${tics}`], { encoding: 'utf8', maxBuffer: 1 << 26 }); if (r.status !== 0) throw new Error(r.stderr); return JSON.parse(r.stdout.trim().split('\n').at(-1)); };
    const [a, b = a] = val('graines', '1-3').split('-').map(Number), tours = Number(val('tours', 7)), dossier = mkdtempSync(join(tmpdir(), 'melee-')), L = [];
    for (let g = a; g <= b; g++) {
      const f = join(dossier, `${g}.bin`), s = fils(dirs[0], `--scene=${f}`, `--graine=${g}`), l = [];
      for (let k = 0; k < tours; k++) for (const v of k % 2 === 0 ? ['avant', 'apres'] : ['apres', 'avant']) { const x = { graine: g, scene: s, tour: k + 1, version: v, charge: rond(loadavg()[0]), ...fils(v === 'avant' ? dirs[0] : dirs[1], `--essai=${f}`) }; l.push(x); console.log(JSON.stringify(x)); }
      L.push(bilan(l)); console.log(JSON.stringify({ resume: true, graine: g, ...s, ...L.at(-1) }));
    }
    console.log(JSON.stringify({ resume: true, graines: `${a}-${b}`, rapports: Object.fromEntries(['tic', 'lecture', 'somme'].map(c => [c, { median: rond(mediane(L.map(x => x[c].rapport))), pire: Math.max(...L.map(x => x[c].rapport)) }])) }));
    rmSync(dossier, { recursive: true });
  }
}
