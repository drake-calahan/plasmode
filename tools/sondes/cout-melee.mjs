// PLASMODE v2 — décision 189 (e) du cahier du J3 (§ 0.71) : le tic de Premier contact en mêlée coûte-t-il plus cher que dans la version en ligne ? La version d'avant
// joue l'assaut (plans-contact.mjs) ; la scène est l'état de sa partie au début des --tics où les deux corps se touchent le plus (cellules du joueur contre une
// cellule d'Azur, en moyenne). Chaque essai est un processus neuf : les deux copies y reprennent cette scène, sans ordre du joueur, deux fois pour chauffer, puis
// une fois mesurée ; elles jouent tic par tic à tour de rôle, si bien qu'une machine occupée pèse sur les deux. (Des essais d'une seule copie à la fois, à tour de
// rôle, se dispersaient de 40 %, plus que l'écart cherché.) Trois temps : `tic`, la logique et l'écriture de la trame (le fil de calcul) ; `lecture`, ce que la page
// fait de chaque trame (lecteur, ressenti, propositions s'il y en a) ; `somme`.
//   (Décision 225, lot T2b-4) La seconde à passer paie plus : le même code contre lui-même donnait 1,086 au tic moyen. La première changeait à chaque tic, mais les tics
// lourds reviennent tous les dix et tous les soixante, un pas pair : c'était toujours la même. Elle change maintenant à chaque rang du pouls (`enPremier`), et la place
// des copies, chargées, créées et chauffées dans cet ordre, d'un essai à l'autre : A B B A (`placeDe`). D'où des essais par quatre.
//
//   node tools/sondes/cout-melee.mjs <copie d'avant> <copie d'après> [--graines=1-3] [--tics=600] [--essais=8]
//
// Une ligne JSON par essai (par copie : médiane, moyenne et 99e centile, en ms ; cellules des deux corps à la fin ; `rapport`, des médianes, après / avant), puis
// une par graine et une en tout : la médiane des paires d'essais, et la plus basse et la plus haute. Seuil : 1,10 au plus sur `tic`.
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

const TEMPS = ['tic', 'lecture', 'somme'];
/** La place de celle qui passe la première au tic `t` de la mesure : 0 ou 1, autant de fois l'une que l'autre à chaque rang de la dizaine et du pouls, sur cent vingt tics. */
export const enPremier = t => (t + Math.floor(t / 10) + Math.floor(t / 60)) % 2;
/** La place des copies à l'essai `k`, compté depuis 1 : A B, B A, B A, A B, et ainsi de suite (0, la copie d'avant ; 1, celle d'après). */
export const placeDe = k => ((k - 1) % 4 === 0 || (k - 1) % 4 === 3 ? [0, 1] : [1, 0]);
/** Un essai, dans ce processus : la scène `s` reprise dans les deux copies (`racines` : avant, après), `chauffe` fois, puis mesurée ; `place` : laquelle est chargée et créée d'abord. */
export async function mesurer(racines, s, tics, chauffe = 2, place = [0, 1]) {
  const copies = [];
  // (lot T2b-1c, décision 199 b) chaque copie reprend la scène dans son propre lieu : une donnée neuve du lieu (`appelDroit`) vaut chez elle, comme pour une sauvegarde ; avant, celui de la copie d'avant pour les deux
  for (const racine of place.map(q => racines[q])) copies.push({ lieu: (await venir(racine, 'tools/automates/scriptes.mjs')).lireLieu('contact'), J: await venir(racine, 'src/jeu/partie.js'), creerLecteur: (await venir(racine, 'src/interface/lecteur-trame.js')).creerLecteur,
    creerRessenti: (await venir(racine, 'src/interface/ressenti.js')).creerRessenti, Q: await venir(racine, 'src/interface/propositions.js').catch(() => null) });
  const ctx = { etat: { jusquici: null }, rencontre: false, carte: false };
  let C;
  for (let k = 0; k <= chauffe; k++) {
    C = copies.map(({ lieu, J, creerLecteur, creerRessenti, Q }) => { const P = J.restaurerPartie(lieu, structuredClone(s.instantane)); return { J, P, L: creerLecteur(), r: creerRessenti(), q: Q?.creerPropositions({ notions: [...s.lieu.notions, ...(s.lieu.aides ?? [])] }) ?? null, tic: [], lecture: [] }; });
    for (let t = 0; t < tics; t++) for (const c of enPremier(t) === 0 ? [C[0], C[1]] : [C[1], C[0]]) {
      const a = performance.now(); if (c.J.avancerPartie(c.P, 1) === 0) continue; const f = c.J.prendreTrame(c.P), b = performance.now();
      const v = c.L.lire(f.buffer); c.r.trame(v); if (c.q !== null) { c.q.avancer(v.tic / 10, ctx); c.q.trame(v, v.tic / 10, ctx); } const d = performance.now();
      c.J.rendreTrame(c.P, f.buffer); c.tic.push(b - a); c.lecture.push(d - b);
    }
  }
  const dire = a => { const b = [...a].sort((x, y) => x - y); return { mediane: rond(mediane(b)), moyenne: rond(b.reduce((x, y) => x + y, 0) / b.length), p99: rond(b[Math.min(b.length - 1, Math.floor(b.length * 0.99))]) }; };
  const [avant, apres] = place.map(q => C[q]).map(c => ({ tics: c.tic.length, tic: dire(c.tic), lecture: dire(c.lecture), somme: dire(c.tic.map((x, k) => x + c.lecture[k])), cellules: [1, 2].map(o => c.J.mondeDe(c.P).organismes[o]?.n ?? 0) }));
  return { avant, apres, rapport: Object.fromEntries(TEMPS.map(q => [q, rond(apres[q].mediane / avant[q].mediane)])) };
}

/**
 * Le bilan de lignes d'essai : par temps, la médiane des essais de chaque copie et du rapport, le plus bas et le plus haut rapport. Quand les lignes disent la `place` des copies, chaque
 * rapport est celui d'une paire, un essai à chaque place : la copie chargée la seconde paie jusqu'à un cinquième de plus, et la moyenne géométrique des deux efface ce prix (225) ; `moyen` :
 * de même, sur le temps moyen du tic, qui voit les tics lourds.
 */
export function bilan(l) {
  const places = l.length > 0 && l.every(x => x.place !== undefined), paires = [];
  if (places) for (let k = 0; k < l.length; k += 2) { if (l[k + 1] === undefined || l[k].place[0] === l[k + 1].place[0]) throw new Error('cout-melee : deux essais de suite doivent avoir des places contraires'); paires.push([l[k], l[k + 1]]); }
  const deux = f => paires.map(([a, b]) => Math.sqrt(f(a) * f(b)));
  return Object.fromEntries(TEMPS.map(q => {
    const de = places ? deux(x => x.rapport[q]) : l.map(x => x.rapport[q]), b = { avant: rond(mediane(l.map(x => x.avant[q].mediane))), apres: rond(mediane(l.map(x => x.apres[q].mediane))), rapport: rond(mediane(de)), de: [rond(Math.min(...de)), rond(Math.max(...de))] };
    return [q, places ? { ...b, paires: de.map(rond), moyen: rond(mediane(deux(x => x.apres[q].moyenne / x.avant[q].moyenne))) } : b];
  }));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2), val = (n, d) => args.find(x => x.startsWith(`--${n}=`))?.slice(n.length + 3) ?? d, ici = fileURLToPath(import.meta.url);
  const tics = Number(val('tics', 600)), dirs = args.filter(x => !x.startsWith('--')).map(x => resolve(x));
  if (val('essai', null) !== null) console.log(JSON.stringify(await mesurer(dirs, deserialize(readFileSync(val('essai'))), tics, 2, placeDe(Number(val('rang', 1))))));
  else if (val('scene', null) !== null) { const s = await scene(dirs[0], Number(val('graine')), tics); writeFileSync(val('scene'), serialize(s)); console.log(JSON.stringify({ tic: s.tic, contact: s.contact })); }
  else if (dirs.length !== 2) { console.error('usage : node tools/sondes/cout-melee.mjs <copie d\'avant> <copie d\'après> [--graines=1-3] [--tics=600] [--essais=8]'); process.exit(2); }
  else if (Number(val('essais', 8)) % 4 !== 0) { console.error('--essais : un multiple de quatre, pour que chaque copie passe aussi souvent la première'); process.exit(2); }
  else {
    const fils = (...a) => { const r = spawnSync(process.execPath, [ici, ...a, `--tics=${tics}`], { encoding: 'utf8', maxBuffer: 1 << 26 }); if (r.status !== 0) throw new Error(r.stderr); return JSON.parse(r.stdout.trim().split('\n').at(-1)); };
    const [a, b = a] = val('graines', '1-3').split('-').map(Number), essais = Number(val('essais', 8)), dossier = mkdtempSync(join(tmpdir(), 'melee-')), L = [];
    for (let g = a; g <= b; g++) {
      const f = join(dossier, `${g}.bin`), s = fils(dirs[0], `--scene=${f}`, `--graine=${g}`), l = [];
      for (let k = 0; k < essais; k++) { const x = { graine: g, essai: k + 1, place: placeDe(k + 1), charge: rond(loadavg()[0]), ...fils(...dirs, `--essai=${f}`, `--rang=${k + 1}`) }; l.push(x); console.log(JSON.stringify(x)); }
      L.push(...l); console.log(JSON.stringify({ resume: true, graine: g, ...s, ...bilan(l) }));
    }
    console.log(JSON.stringify({ resume: true, graines: `${a}-${b}`, essais: L.length, ...bilan(L) }));
    rmSync(dossier, { recursive: true });
  }
}
