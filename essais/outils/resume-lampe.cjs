const L = require('fs').readFileSync(0, 'utf8').trim().split('\n').map(JSON.parse).sort((a, b) => a.graine - b.graine);
const c = L.filter(l => l.j215).map(l => l.j215.cout), g = l => l.ticGagne !== null && l.ticGagne < 6000;
const moy = c.reduce((a, b) => a + b, 0) / c.length;
console.log(JSON.stringify({ essai: process.argv[2], n: L.length, j238: L.filter(g).length, g1_10: L.filter(l => l.graine <= 10 && g(l)).length,
  g1_20: L.filter(l => l.graine <= 20 && g(l)).length, j215: { moy: +moy.toFixed(4), min: +Math.min(...c).toFixed(4), max: +Math.max(...c).toFixed(4), n: c.length } }));
console.log(L.map(l => l.graine + ':' + (l.ticGagne ?? l.issue.cause) + '/' + (l.j215 ? l.j215.cout.toFixed(2) : '-')).join(' '));
