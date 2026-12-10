// le résumé d'une tâche des batteries : parties, victoires, temps de calcul (s), commit joué
const L = require('fs').readFileSync(0, 'utf8').split('\n').filter(Boolean).map(JSON.parse);
const t = L.reduce((a, l) => a + (l.temps || 0), 0), g = L.map(l => l.graine).sort((a, b) => a - b);
console.log(JSON.stringify({ tache: process.argv[2], parties: L.length, victoires: L.filter(l => l.gagne).length, temps: +t.toFixed(1),
  graines: g.length ? [g[0], g.at(-1)] : null, commit: process.env.GITHUB_SHA ?? null, run: process.env.GITHUB_RUN_ID ?? null }));
