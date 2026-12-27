// Décision 225 du J3 (cahier, § 0.107), lot T2b-4 : le mot d'un combat (« Tu perds ici : 5 s », au bout de sa flèche) dit-il vrai, et vaut-il la phrase qu'il remplace ? La phrase d'avant
// (« 3 cellules à toi et 2 d'Azur s'usent, une à toi tombe en moins de 6 s », ressenti.js, `tombes`) est le témoin : elle n'avait jamais été mesurée. Les quatre plans de Premier contact sont
// joués une fois ; la phrase, la flèche et le mot sont lus dans la même trame, tous les sept tics, combat par combat, et jugés par la même vérité que fleche-208.mjs : qui perd sa première
// cellule, à huit cases de là, dans les dix secondes d'après ? Le monde est lu par un autre code que l'écran.
//
//   nice -n 10 node tools/sondes/mot-225.mjs [--plans attendre3,vivres,trancher,assaut] [--graines 501-540] [--temoin <dossier d'une version d'avant>] [--json]
//   node tools/sondes/mot-225.mjs --reunir f.jsonl [g.jsonl …]     les parties de --json, réunies
//
// Pour chacun des trois : `faux`, le mauvais camp, `rien`, personne n'y perd de cellule, sur cent signes lus ; `muet`, sur cent combats où une cellule tombe, ceux sans lui (un seul combat a le mot :
// les autres ont leur flèche, 225 c) ; `vie`, de sa venue à sa fin, en secondes, au même combat ; `courts`, sur cent, ceux de moins de deux secondes ; `secondes` : de combien le temps qu'il écrit se
// trompe (médiane, 90e centile), et sur cent, `a2`, ceux à deux secondes près. `sauts` : le compte du mot, d'une seconde à la suivante, sur cent : il descend d'une, il tombe de plus, il remonte.
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { partieEcranJ2 } from '../arene-ecran.mjs';
import { joueurDePlan } from './plans-contact.mjs';
import { noter } from './fleche-208.mjs';
import { creerFront } from '../../src/interface/front.js';
import { creerRessenti } from '../../src/interface/ressenti.js';
import { JOUEUR, CONTACT_SANS_PERTE } from '../../src/interface/lecteur-trame.js';

const PRES = 8, HORIZON = 100, PAS = 7, SIGNES = ['phrase', 'fleche', 'mot'];
/** Une partie : par signe, ses notes, ses vies (s), et les paires [secondes écrites, secondes vraies]. `ressenti` : celui de la version d'avant, qui écrit la phrase. */
export function mesurerMot(plan, graine, ressenti = creerRessenti) {
  const front = creerFront(), temoin = ressenti(), attente = [], r = { plan, graine, combats: 0, signes: {}, sauts: { moins1: 0, moins: 0, plus: 0, meme: 0 } }, vivants = {}; let avant = [], dernier = null;
  for (const n of SIGNES) { r.signes[n] = { juste: 0, faux: 0, rien: 0, muet: 0, calme: 0, vies: [], temps: [] }; vivants[n] = []; }
  partieEcranJ2('contact', graine, { decider: joueurDePlan(plan), voir: v => {
    const { tic: t, contact: K, proprio: P, W, N } = v; temoin.trame(v); const F = front.lire(v).fleches.filter(f => f.vive), de = f => ({ x: f.x, y: f.y, soi: !f.toi, s: f.secondes });
    const S = { phrase: temoin.modele.tombes.map(q => ({ x: q.x, y: q.y, soi: q.soi, s: 6 * q.n })), fleche: F.map(de), mot: F.filter(f => f.mot).map(de) };
    for (const n of SIGNES) {
      const L = vivants[n], pris = new Set();
      for (const q of S[n]) { let m = null, d0 = PRES + 1; for (const w of L) { const d = Math.max(Math.abs(w.x - q.x), Math.abs(w.y - q.y)); if (!pris.has(w) && d < d0) { d0 = d; m = w; } } if (m === null) L.push(m = { t0: t }); pris.add(m); m.x = q.x; m.y = q.y; }
      for (let k = L.length - 1; k >= 0; k--) if (!pris.has(L[k])) { r.signes[n].vies.push((t - L[k].t0) / 10); L.splice(k, 1); }
    }
    if (t % 10 === 1) { const f = F.find(q => q.mot), q = f === undefined ? null : { cle: f.cle, toi: f.toi, n: f.secondes }; if (q !== null && dernier !== null && q.cle === dernier.cle && q.toi === dernier.toi) { const d = q.n - dernier.n; r.sauts[d === -1 ? 'moins1' : d < 0 ? 'moins' : d > 0 ? 'plus' : 'meme']++; } dernier = q; }
    const ici = (i, j) => Math.abs(i % W - j % W) <= PRES && Math.abs(Math.floor(i / W) - Math.floor(j / W)) <= PRES, use = [];
    for (const [i, o] of avant) if (P[i] !== o) for (const q of attente) { const c = o === JOUEUR ? 'toi' : 'elle'; if (q.G.some(j => ici(i, j))) q[c] ??= t - q.t; }
    for (let i = 0; i < N; i++) if (K[i] > 0 && K[i] !== CONTACT_SANS_PERTE) use.push(i); avant = use.map(i => [i, P[i]]);
    for (let a = attente.length - 1; a >= 0; a--) {
      const q = attente[a]; if (t - q.t < HORIZON) continue; attente.splice(a, 1); r.combats++;
      for (const n of SIGNES) { const d = q.dit[n], T = r.signes[n]; T[noter(q.toi, q.elle, d === undefined ? null : d.soi ? 'toi' : 'elle')]++; if (d !== undefined && q[d.soi ? 'toi' : 'elle'] !== null) T.temps.push([d.s, q[d.soi ? 'toi' : 'elle'] / 10]); }
    }
    if (t % PAS !== PAS - 1) return;
    const reste = new Set(use);
    while (reste.size > 0) {
      const [d] = reste, G = [d]; reste.delete(d);
      for (let k = 0; k < G.length; k++) for (const j of reste) if (ici(j, G[k])) { reste.delete(j); G.push(j); }
      attente.push({ t, G, toi: null, elle: null, dit: Object.fromEntries(SIGNES.map(n => [n, S[n].find(q => G.some(i => ici(i, q.y * W + q.x)))])) });
    }
  } });
  return r;
}
export function resumerMot(L) {
  const pc = (a, b) => (b === 0 ? 0 : Math.round(1000 * a / b) / 10), rang = (D, q) => { const T = [...D].sort((a, b) => a - b); return T[Math.min(T.length - 1, Math.floor(q * T.length))] ?? 0; }, som = f => L.reduce((a, r) => a + f(r), 0), R = { parties: L.length, combats: som(r => r.combats) };
  for (const n of SIGNES) {
    const de = k => som(r => r.signes[n][k]), lus = de('juste') + de('faux') + de('rien'), vies = L.flatMap(r => r.signes[n].vies), E = L.flatMap(r => r.signes[n].temps).map(([a, b]) => Math.abs(a - b));
    R[n] = { lus, faux: pc(de('faux'), lus), rien: pc(de('rien'), lus), muet: pc(de('muet'), de('muet') + de('juste') + de('faux')), venus: vies.length, vie: rang(vies, 0.5), courts: pc(vies.filter(x => x < 2).length, vies.length), secondes: { mediane: Math.round(10 * rang(E, 0.5)) / 10, p90: Math.round(10 * rang(E, 0.9)) / 10, a2: pc(E.filter(x => x <= 2).length, E.length) } };
  }
  const J = Object.keys(L[0]?.sauts ?? {}), tous = J.reduce((a, k) => a + som(r => r.sauts[k]), 0); R.sauts = Object.fromEntries(J.map(k => [k, pc(som(r => r.sauts[k]), tous)]));
  return R;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2), opt = (n, d) => { const k = args.indexOf(`--${n}`); return k < 0 ? d : args[k + 1]; }, r = args.indexOf('--reunir'), parPlan = L => { for (const plan of new Set(L.map(q => q.plan))) console.log(JSON.stringify({ plan, ...resumerMot(L.filter(q => q.plan === plan)) })); console.log(JSON.stringify({ plan: 'tous', ...resumerMot(L) })); };
  if (r >= 0) { parPlan(args.slice(r + 1).flatMap(f => readFileSync(f, 'utf8').split('\n').filter(l => l.startsWith('{"plan"')).map(l => JSON.parse(l)))); process.exit(0); }
  const [g0, g1 = g0] = opt('graines', '501-510').split('-').map(Number), temoin = opt('temoin', null), ressenti = temoin === null ? creerRessenti : (await import(pathToFileURL(join(resolve(temoin), 'src/interface/ressenti.js')).href)).creerRessenti, L = [];
  for (const plan of opt('plans', 'attendre3,vivres,trancher,assaut').split(',')) for (let g = g0; g <= g1; g++) { const q = mesurerMot(plan, g, ressenti); L.push(q); if (args.includes('--json')) console.log(JSON.stringify(q)); }
  if (!args.includes('--json')) parPlan(L);
}
