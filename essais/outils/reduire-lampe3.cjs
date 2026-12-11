// Une ligne de tools/verif-lampe.mjs (patchée par patch-lampe3.py) réduite à ce que lit essais/outils/bilan-lampe3.mjs.
const L = require('fs').readFileSync(0, 'utf8').trim().split('\n').filter(Boolean).map(JSON.parse).sort((a, b) => a.graine - b.graine);
for (const l of L) console.log(process.argv[2] + ' ' + JSON.stringify({
  v: l.variante, g: l.graine, tg: l.ticGagne, c: l.issue.cause, ft: l.f6.lampe, f1: l.f6.lampe1, fr: l.f6.ticRevele, fd: l.f6.distMin,
  j: l.j215 ? +l.j215.cout.toFixed(5) : null, e: l.ticEtape4, n: l.cellulesFin, s: l.secondes,
}));
