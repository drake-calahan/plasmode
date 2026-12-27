// dist258.mjs <a-b> --places … : une ligne par partie ; à chaque seconde, pour les flocons 0..3 et les colonies 7, 8 : la distance de la case d'elle la plus proche (reliée à son cœur), ses cases dessus, celles du joueur (reliées, toutes)
import { pathToFileURL } from 'node:url'; import { resolve } from 'node:path';
const imp = f => import(pathToFileURL(resolve(f)).href), T = await imp('tools/sondes/carmin-t34.mjs'), Q = await imp('tools/sondes/carmin-t36.mjs'), { stockCompte } = await imp('src/logique/lieux/objectifs-acte2.js');
const A = process.argv.slice(2), [a, b] = A[0].split('-').map(Number), places = A[A.indexOf('--places') + 1].split(','), jeu = A.includes('--jeu') ? A[A.indexOf('--jeu') + 1] : Q.PLEIN, K = [0, 1, 2, 3, 7, 8];
for (let g = a; g <= b; g++) for (const place of places) {
  process.env.PLACES = JSON.stringify(Q.placeDe(place)); const D = [], E = [], M = [], C = [], V = [], S = [];
  const r = T.jouer('ecran', 'course', g, { jeu, voirChaque: (P, m) => { if (m.tic % 10 || !m.organismes[2] || !m.organismes[1]) return; const L = m.L, F = m.etat.gisements, d = K.map(() => 999), e = K.map(() => 0), n = K.map(() => 0), v = K.map(() => 0), O = m.organismes[2], U = m.organismes[1], rev = U.revele;
    for (let k = 0; k < O.n; k++) { const i = O.liste[k]; if (m.tDelie[i] >= 0) continue; const x = i % L, y = (i - x) / L, q = K.indexOf(m.gisement[i] - 1); if (q >= 0) e[q]++; for (let f = 0; f < K.length; f++) { const G = F[K[f] + 1], w = Math.hypot(x - G.x, y - G.y); if (w < d[f]) { d[f] = w; v[f] = rev[i]; } } }
    for (let k = 0; k < U.n; k++) { const i = U.liste[k], q = K.indexOf(m.gisement[i] - 1); if (q >= 0) n[q]++; }
    S.push(Math.round(stockCompte(m, U, 1))); const { vu, gen } = m.travail.acte2, c = K.map(() => 0); for (let k = 0; k < U.n; k++) { const i = U.liste[k], q = K.indexOf(m.gisement[i] - 1); if (q >= 0 && vu[i] === gen) c[q]++; }
    D.push(d.map(x => +x.toFixed(1))); E.push(e); M.push(n); C.push(c); V.push(v.join('')); } });
  console.log(JSON.stringify({ place, graine: g, jeu, empreinte: r.empreinte, stock: r.stock, n: r.n, D, E, M, C, V, S }));
}
