// Décision 208 (b 2) du J3 (cahier, § 0.90), retouchée le 26/12 : la flèche d'un combat dit-elle vrai ? Quatre plans de Premier contact (plans-contact.mjs) sont joués ; tous les
// sept tics (et non dix : le contact se refait une fois par seconde, et on y lirait toujours le même moment), chaque combat (les cellules des deux corps qui perdent, de proche en
// proche à huit cases) est noté avec la flèche de l'écran (front.js), puis suivi dix secondes dans le monde : qui y perd sa première cellule ? Le monde est lu par un autre code.
//
//   nice -n 10 node tools/sondes/fleche-208.mjs [--plans attendre3,vivres,trancher,assaut] [--graines 1-10] [--pas 7] [--json]
//
// Deux vérités : `ici`, la première cellule au contact qui tombe à huit cases de là, celle que le joueur voit ; `usees`, la première de celles qui s'usaient déjà à la lecture (la
// seule d'avant la retouche). Pour chacune : `juste`, parmi les flèches, le perdant est celui qu'elle montre (ou les deux à moins d'une seconde) ; `faux`, c'est celui qui avance ;
// `rien`, personne ; `muet`, parmi les combats où une cellule tombe, ceux sans flèche. `nees`, `duree` : flèches nées par minute de combat, et combien de secondes elles tiennent le même sens.
// (216 a) Une flèche se retourne sans disparaître : `vie`, les secondes de sa naissance à sa fin ; `retours`, combien de fois par minute de combat ; `brefs`, les sens tenus moins d'une seconde, sur cent.
import { partieEcranJ2 } from '../arene-ecran.mjs';
import { joueurDePlan } from './plans-contact.mjs';
import { creerFront } from '../../src/interface/front.js';
import { JOUEUR, CONTACT_SANS_PERTE } from '../../src/interface/lecteur-trame.js';

const PRES = 8, HORIZON = 100, VERITES = ['ici', 'usees'], NOTES = ['juste', 'faux', 'rien', 'muet', 'calme'];
/** Ce que vaut la flèche `dit` quand tu perds ta première cellule après `toi` tics, et elle après `elle` (null : pas dans les dix secondes). */
export function noter(toi, elle, dit) {
  const deux = toi !== null && elle !== null && Math.abs(toi - elle) < 10, vrai = toi === null && elle === null ? null : elle === null || (toi !== null && toi <= elle) ? 'toi' : 'elle';
  return dit === null ? (vrai === null ? 'calme' : 'muet') : vrai === null ? 'rien' : deux || vrai === dit ? 'juste' : 'faux';
}
export function mesurer(plan, graine, pas = 7) {
  const front = creerFront(), attente = [], r = { plan, graine, ici: Object.fromEntries(NOTES.map(n => [n, 0])), usees: Object.fromEntries(NOTES.map(n => [n, 0])), combat: 0, nees: 0, durees: [], vies: [], retours: 0 }, nees = new Map(); let avant = [];
  partieEcranJ2('contact', graine, { decider: joueurDePlan(plan), voir: v => {
    const { tic: t, contact: K, proprio: P, W, N } = v, F = front.lire(v).fleches;
    for (const f of F) {
      if (!f.vive) continue; const q = nees.get(f.cle);
      if (q === undefined) { nees.set(f.cle, { t0: t, sens: t, toi: f.toi }); r.nees++; } else if (q.toi !== f.toi) { r.durees.push((t - q.sens) / 10); r.retours++; q.sens = t; q.toi = f.toi; }
    }
    for (const [cle, q] of nees) if (!F.some(f => f.vive && f.cle === cle)) { r.durees.push((t - q.sens) / 10); r.vies.push((t - q.t0) / 10); nees.delete(cle); }
    const ici = (i, j) => Math.abs(i % W - j % W) <= PRES && Math.abs(Math.floor(i / W) - Math.floor(j / W)) <= PRES, use = [];
    for (const [i, o] of avant) if (P[i] !== o) for (const q of attente) { const c = o === JOUEUR ? 'toi' : 'elle'; if (q.G.some(j => ici(i, j))) q.ici[c] ??= t - q.t; }
    for (const q of attente) for (const [i, o] of q.de) if (P[i] !== o) { q.usees[o === JOUEUR ? 'toi' : 'elle'] ??= t - q.t; q.de.delete(i); }
    for (let i = 0; i < N; i++) if (K[i] > 0 && K[i] !== CONTACT_SANS_PERTE) use.push(i); avant = use.map(i => [i, P[i]]);
    for (let a = attente.length - 1; a >= 0; a--) { const q = attente[a]; if (t - q.t < HORIZON) continue; attente.splice(a, 1); for (const v of VERITES) r[v][noter(q[v].toi, q[v].elle, q.dit)]++; }
    if (t % pas !== pas - 1) return;
    const reste = new Set(use);
    if (reste.size > 0) r.combat += pas / 600;
    while (reste.size > 0) {
      const [d] = reste, G = [d]; reste.delete(d);
      for (let k = 0; k < G.length; k++) for (const j of reste) if (ici(j, G[k])) { reste.delete(j); G.push(j); }
      const f = F.find(q => q.vive && G.some(i => Math.abs(i % W - q.x) <= PRES && Math.abs(Math.floor(i / W) - q.y) <= PRES));
      attente.push({ t, G, ici: { toi: null, elle: null }, usees: { toi: null, elle: null }, de: new Map(G.map(i => [i, P[i]])), dit: f === undefined ? null : f.toi ? 'elle' : 'toi' });
    }
  } });
  return r;
}
export function resume(L) {
  const pc = (a, b) => (b === 0 ? 0 : Math.round(1000 * a / b) / 10), milieu = n => { const D = L.flatMap(r => r[n]).sort((a, b) => a - b); return D[D.length >> 1] ?? 0; }, D = L.flatMap(r => r.durees), parMinute = n => Math.round(10 * L.reduce((a, r) => a + r[n], 0) / L.reduce((a, r) => a + r.combat, 0)) / 10;
  const q = { combats: 0, fleches: 0, nees: parMinute('nees'), duree: milieu('durees'), vie: milieu('vies'), retours: parMinute('retours'), brefs: pc(D.filter(d => d < 1).length, D.length) };
  for (const v of VERITES) { const [juste, faux, rien, muet, calme] = NOTES.map(n => L.reduce((a, r) => a + r[v][n], 0)), F = juste + faux + rien; q.combats = F + muet + calme; q.fleches = F; q[v] = { juste: pc(juste, F), faux: pc(faux, F), rien: pc(rien, F), muet: pc(muet, muet + juste + faux) }; }
  return q;
}
if (process.argv[1]?.endsWith('fleche-208.mjs')) {
  const opt = (n, d) => { const k = process.argv.indexOf(`--${n}`); return k < 0 ? d : process.argv[k + 1]; }, [g0, g1] = opt('graines', '1-10').split('-').map(Number), tout = [];
  for (const plan of opt('plans', 'attendre3,vivres,trancher,assaut').split(',')) {
    const L = []; for (let g = g0; g <= (g1 ?? g0); g++) L.push(mesurer(plan, g, +opt('pas', 7))); tout.push(...L);
    console.log(process.argv.includes('--json') ? JSON.stringify({ plan, ...resume(L) }) : `${plan} ${JSON.stringify(resume(L))}`);
  }
  console.log(process.argv.includes('--json') ? JSON.stringify({ plan: 'tous', ...resume(tout) }) : `tous ${JSON.stringify(resume(tout))}`);
}
