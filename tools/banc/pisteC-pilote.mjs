// Piste C : temps du pilote de peau (src/v2/peau.js) par tic, sous Node, sans carte graphique.
//   node tools/banc/pisteC-pilote.mjs [jusqu'à (s), défaut 577] [répétitions, défaut 3]
// Joue la partie de référence (joueur scripté) ; à chaque tic logique, peau.tic(monde) puis six peau.pas(), comme la page.
// Rend le temps moyen et le pire du pilote par tic, par tranche de 60 s de jeu (le corps grandit), et le tic de la logique pour comparer.
import { creerScenario, NEUF_GRAINS } from '../../src/v2/scenario.js';
import { Peau } from '../../src/v2/peau.js';
import { performance } from 'node:perf_hooks';

const jusqua = Number(process.argv[2] || 577), reps = Number(process.argv[3] || 3);
const res = [];
for (let r = 0; r < reps; r++) {
  const sc = creerScenario(NEUF_GRAINS), M = sc.monde; sc.scripte = true;
  const peau = new Peau({ W: M.W, H: M.H, cell: 8, agents: 262144, finesse: 1.004 });
  peau.tic(M, true);
  const tr = [];
  let tl = 0, tp = 0, n = 0, pire = 0, tranche = 0;
  while (M.tick < jusqua * 10) {
    const t0 = performance.now(); sc.tic(); const t1 = performance.now();
    peau.tic(M); for (let k = 0; k < 6; k++) peau.pas();
    const t2 = performance.now();
    tl += t1 - t0; tp += t2 - t1; n++; pire = Math.max(pire, t2 - t1);
    if (M.tick % 600 === 0 || M.tick >= jusqua * 10) {
      tr.push({ jusqua: M.tick / 10, cellules: M.n, veines: peau.mesures.veines, piloteMs: +(tp / n).toFixed(3), pireMs: +pire.toFixed(3), logiqueMs: +(tl / n).toFixed(3) });
      tl = tp = n = pire = 0; tranche++;
    }
  }
  res.push(tr);
}
// la dernière répétition (le JIT est chaud) fait foi ; les autres disent la dispersion
const der = res[res.length - 1];
console.log(JSON.stringify({ node: process.version, jusqua, reps, tranches: der, piloteMax: Math.max(...der.map(t => t.piloteMs)), pireMax: Math.max(...der.map(t => t.pireMs)), toutes: res.map(tr => tr.map(t => t.piloteMs)) }, null, 1));
