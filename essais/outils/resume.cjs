// le résumé d'une tâche des batteries : parties, victoires, temps de calcul (s), commit joué. Une tranche de la fourche
// (J2-35) écrit des lignes « base » et « decision » : le temps d'une ligne base englobe ses branches, seules les lignes base
// comptent (comme agregerFourche ; contre-épreuve des batteries, défaut 5).
const T = require('fs').readFileSync(0, 'utf8').split('\n').filter(Boolean).map(JSON.parse);
const L = T.some(l => l.type === 'base') ? T.filter(l => l.type === 'base') : T;
const t = L.reduce((a, l) => a + (l.temps || 0), 0), g = L.map(l => l.graine).sort((a, b) => a - b);
console.log(JSON.stringify({ tache: process.argv[2], parties: L.length, victoires: L.filter(l => l.gagne ?? l.issue?.etat === 'gagne').length, temps: +t.toFixed(1),
  graines: g.length ? [g[0], g.at(-1)] : null, commit: process.env.GITHUB_SHA ?? null, run: process.env.GITHUB_RUN_ID ?? null }));
