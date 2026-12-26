// Décision 208 (b 2) du J3 (cahier, § 0.90) : la flèche d'un combat dit-elle vrai ? Quatre plans de Premier contact (plans-contact.mjs) sont joués ; à chaque seconde, chaque
// combat (les cellules des deux corps qui perdent, de proche en proche à huit cases) est noté avec la flèche de l'écran (front.js), puis suivi dix secondes dans le monde : qui y
// perd sa première cellule ? Le monde est lu par un autre code que la flèche.
//
//   nice -n 10 node tools/sondes/fleche-208.mjs [--plans attendre3,vivres,trancher,assaut] [--graines 1-10] [--pas 10] [--json]
//
// `juste` : parmi les flèches, le perdant est celui qu'elle montre (ou les deux à moins d'une seconde) ; `faux`, c'est celui qui avance ; `rien`, personne. `muet` : parmi les
// combats où une cellule tombe, ceux sans flèche. `nees`, `duree` : flèches nées par minute de combat, et combien de secondes elles vivent (médiane).
import { partieEcranJ2 } from '../arene-ecran.mjs';
import { joueurDePlan } from './plans-contact.mjs';
import { creerFront } from '../../src/interface/front.js';
import { JOUEUR, CONTACT_SANS_PERTE } from '../../src/interface/lecteur-trame.js';

const PRES = 8, HORIZON = 100;
export function mesurer(plan, graine, pas = 10) {
  const front = creerFront(), attente = [], r = { plan, graine, juste: 0, faux: 0, rien: 0, muet: 0, calme: 0, combat: 0, nees: 0, durees: [] }, nees = new Map();
  partieEcranJ2('contact', graine, { decider: joueurDePlan(plan), voir: v => {
    const { tic: t, contact: K, proprio: P, W, N } = v, F = front.lire(v).fleches;
    for (const f of F) if (f.vive && !nees.has(f.cle)) { nees.set(f.cle, t); r.nees++; }
    for (const [cle, t0] of nees) if (t0 >= 0 && !F.some(f => f.vive && f.cle === cle)) { r.durees.push((t - t0) / 10); nees.set(cle, -1); }
    for (let a = attente.length - 1; a >= 0; a--) {
      const q = attente[a]; for (const [i, o] of q.cases) if (P[i] !== o) { const c = o === JOUEUR ? 'toi' : 'elle'; q[c] ??= t - q.t; q.cases.delete(i); }
      if (t - q.t < HORIZON) continue;
      attente.splice(a, 1); const { toi, elle, dit } = q, deux = toi !== null && elle !== null && Math.abs(toi - elle) < 10, vrai = toi === null && elle === null ? null : elle === null || (toi !== null && toi <= elle) ? 'toi' : 'elle';
      if (dit === null) r[vrai === null ? 'calme' : 'muet']++; else if (vrai === null) r.rien++; else if (deux || vrai === dit) r.juste++; else r.faux++;
    }
    if (t % pas !== pas - 1) return;
    const reste = new Set(); for (let i = 0; i < N; i++) if (K[i] > 0 && K[i] !== CONTACT_SANS_PERTE) reste.add(i);
    if (reste.size > 0) r.combat += pas / 600;
    while (reste.size > 0) {
      const [d] = reste, G = [d]; reste.delete(d);
      for (let k = 0; k < G.length; k++) for (const j of reste) if (Math.abs(j % W - G[k] % W) <= PRES && Math.abs(Math.floor(j / W) - Math.floor(G[k] / W)) <= PRES) { reste.delete(j); G.push(j); }
      const f = F.find(q => q.vive && G.some(i => Math.abs(i % W - q.x) <= PRES && Math.abs(Math.floor(i / W) - q.y) <= PRES));
      attente.push({ t, toi: null, elle: null, cases: new Map(G.map(i => [i, P[i]])), dit: f === undefined ? null : f.toi ? 'elle' : 'toi' });
    }
  } });
  return r;
}
export function resume(L) {
  const s = c => L.reduce((a, r) => a + r[c], 0), fl = s('juste') + s('faux') + s('rien'), D = L.flatMap(r => r.durees).sort((a, b) => a - b), pc = (a, b) => (b === 0 ? 0 : Math.round(1000 * a / b) / 10);
  return { combats: fl + s('muet') + s('calme'), fleches: fl, juste: pc(s('juste'), fl), faux: pc(s('faux'), fl), rien: pc(s('rien'), fl), muet: pc(s('muet'), s('muet') + s('juste') + s('faux')), nees: Math.round(10 * s('nees') / s('combat')) / 10, duree: D[D.length >> 1] ?? 0 };
}
if (process.argv[1]?.endsWith('fleche-208.mjs')) {
  const opt = (n, d) => { const k = process.argv.indexOf(`--${n}`); return k < 0 ? d : process.argv[k + 1]; }, [g0, g1] = opt('graines', '1-10').split('-').map(Number), tout = [];
  for (const plan of opt('plans', 'attendre3,vivres,trancher,assaut').split(',')) {
    const L = []; for (let g = g0; g <= (g1 ?? g0); g++) L.push(mesurer(plan, g, +opt('pas', 10))); tout.push(...L);
    console.log(process.argv.includes('--json') ? JSON.stringify({ plan, ...resume(L) }) : `${plan} ${JSON.stringify(resume(L))}`);
  }
  console.log(process.argv.includes('--json') ? JSON.stringify({ plan: 'tous', ...resume(tout) }) : `tous ${JSON.stringify(resume(tout))}`);
}
