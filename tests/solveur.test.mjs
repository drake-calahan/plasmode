// Test 1 du cahier des charges : le gradient conjugué du transport, comparé à une élimination de Gauss dense sur des
// corps tirés au sort (formes, conductances de 0,05 à 1 200, puits, sources) ; départ à chaud ; itérations bornées ;
// préconditionneur de Cholesky incomplet (DIC, celui du transport) et de Jacobi.
import test from 'node:test';
import assert from 'node:assert/strict';
import { gradientConjugue } from '../src/logique/transport.js';
import { creerAlea } from '../src/logique/alea.js';

// Un corps tiré au sort : une tache de cellules sur une maille (marche au hasard), ses arêtes entre voisines (8),
// une conductance par arête (log-uniforme de 0,05 à 1 200), une capacité, un puits et une source par cellule. Les
// cellules sont numérotées dans l'ordre de la marche ; les arêtes, rangées comme dans le transport : cellules dans
// l'ordre de la maille, puis les arêtes vers l'est, le sud, le sud-est et le sud-ouest (l'ordre d'élimination du DIC).
function corps(graine, taille) {
  const alea = creerAlea(graine), L = 40, cellules = new Map(); let x = 20, y = 20;
  while (cellules.size < taille) { if (!cellules.has(y * L + x)) cellules.set(y * L + x, cellules.size); const d = alea.entier(8); x = Math.min(38, Math.max(1, x + [1, -1, 0, 0, 1, -1, -1, 1][d])); y = Math.min(38, Math.max(1, y + [0, 0, 1, -1, 1, -1, 1, -1][d])); }
  const n = cellules.size, ea = [], eb = [], eg = [];
  for (const [i, a] of [...cellules].sort((u, v) => u[0] - v[0])) for (const v of [1, L, L + 1, L - 1]) { const b = cellules.get(i + v); if (b === undefined) continue; ea.push(a); eb.push(b); eg.push(0.05 * Math.pow(1200 / 0.05, alea.suivant()) * (v === 1 || v === L ? 1 : Math.SQRT1_2)); }
  const dt = 0.1, dg = new Float64Array(n), b = new Float64Array(n), phi = new Float64Array(n);
  for (let a = 0; a < n; a++) {
    const C = (0.02 + 0.3 * alea.suivant()) / dt, puits = alea.suivant() < 0.3 ? 20 * alea.suivant() : 0.01 * alea.suivant(), source = alea.suivant() < 0.2 ? 5 * alea.suivant() : 0;
    phi[a] = 1.5 * alea.suivant(); dg[a] = C + puits; b[a] = C * phi[a] + source;
  }
  return { n, ne: ea.length, ea: Int32Array.from(ea), eb: Int32Array.from(eb), eg: Float64Array.from(eg), dg, b, phi };
}
// le système dans la forme qu'attend gradientConjugue (tableaux de travail compris)
function systeme(c) {
  const sg = new Float64Array(c.n); for (let e = 0; e < c.ne; e++) { sg[c.ea[e]] += c.eg[e]; sg[c.eb[e]] += c.eg[e]; }
  const f = () => new Float64Array(c.n);
  return { x: Float64Array.from(c.phi), b: c.b, dg: c.dg, sg, di: f(), rD: f(), r: f(), z: f(), p: f(), q: f(), ea: c.ea, eb: c.eb, eg: c.eg };
}
// élimination de Gauss dense avec pivot partiel
function gauss(c) {
  const n = c.n, A = Array.from({ length: n }, () => new Float64Array(n + 1));
  for (let a = 0; a < n; a++) { A[a][a] = c.dg[a]; A[a][n] = c.b[a]; }
  for (let e = 0; e < c.ne; e++) { const u = c.ea[e], v = c.eb[e], g = c.eg[e]; A[u][u] += g; A[v][v] += g; A[u][v] -= g; A[v][u] -= g; }
  for (let k = 0; k < n; k++) {
    let p = k; for (let i = k + 1; i < n; i++) if (Math.abs(A[i][k]) > Math.abs(A[p][k])) p = i;
    [A[k], A[p]] = [A[p], A[k]];
    for (let i = k + 1; i < n; i++) { const f = A[i][k] / A[k][k]; if (f) for (let j = k; j <= n; j++) A[i][j] -= f * A[k][j]; }
  }
  const x = new Float64Array(n);
  for (let i = n - 1; i >= 0; i--) { let s = A[i][n]; for (let j = i + 1; j < n; j++) s -= A[i][j] * x[j]; x[i] = s / A[i][i]; }
  return x;
}
const ecart = (x, y) => { let num = 0, den = 0; for (let i = 0; i < x.length; i++) { num += (x[i] - y[i]) ** 2; den += y[i] ** 2; } return Math.sqrt(num / den); };

test('solveur : même solution que Gauss sur des corps tirés au sort (conductances de 0,05 à 1 200), DIC et Jacobi', () => {
  for (const preconditionneur of [1, 0]) for (let graine = 1; graine <= 12; graine++) {
    const c = corps(graine, 20 + 15 * graine), s = systeme(c), ref = gauss(c);
    const it = gradientConjugue(s, c.n, c.ne, { tolerance: 1e-12, iterationsMax: 2000, preconditionneur });
    assert.ok(ecart(s.x, ref) < 1e-9, `préconditionneur ${preconditionneur}, graine ${graine} (${c.n} cellules) : écart ${ecart(s.x, ref)}`);
    assert.ok(it <= 3 * c.n, `préconditionneur ${preconditionneur}, graine ${graine} : ${it} itérations pour ${c.n} cellules`);
  }
});

test('solveur : le DIC demande moins d\'itérations que Jacobi pour le même critère d\'arrêt, et sa diagonale reste positive', () => {
  let itDic = 0, itJacobi = 0;
  for (let graine = 40; graine < 50; graine++) {
    const c = corps(graine, 300), ref = gauss(c), dic = systeme(c), jac = systeme(c);
    const a = gradientConjugue(dic, c.n, c.ne, { tolerance: 1e-6, iterationsMax: 2000, preconditionneur: 1 });
    const b = gradientConjugue(jac, c.n, c.ne, { tolerance: 1e-6, iterationsMax: 2000, preconditionneur: 0 });
    assert.ok(a < b, `graine ${graine} : DIC ${a} itérations, Jacobi ${b}`);
    assert.ok(ecart(dic.x, ref) < 1e-4 && ecart(jac.x, ref) < 1e-4, `graine ${graine} : écarts ${ecart(dic.x, ref)}, ${ecart(jac.x, ref)}`);
    // δ_v ≥ dg_v : 1/δ_v ≤ 1/dg_v, et positif
    for (let v = 0; v < c.n; v++) assert.ok(dic.rD[v] > 0 && dic.rD[v] <= 1 / c.dg[v] * (1 + 1e-12), `graine ${graine} : rD[${v}] = ${dic.rD[v]}`);
    itDic += a; itJacobi += b;
  }
  assert.ok(2 * itDic < itJacobi, `DIC ${itDic} itérations en tout, Jacobi ${itJacobi}`);
});

test('solveur : à la tolérance de production, la solution est juste à la tolérance près et les itérations restent bornées', () => {
  for (let graine = 20; graine < 30; graine++) {
    const c = corps(graine, 200), s = systeme(c), ref = gauss(c);
    const it = gradientConjugue(s, c.n, c.ne, { tolerance: 1e-4, iterationsMax: 200, preconditionneur: 1 });
    assert.ok(ecart(s.x, ref) < 1e-3, `graine ${graine} : écart ${ecart(s.x, ref)}`);
    assert.ok(it < 200, `graine ${graine} : ${it} itérations (plafond atteint)`);
    // le résidu final respecte le critère d'arrêt : rᵀM⁻¹r ≤ tol²·bᵀM⁻¹b
    let rz = 0, bb = 0; for (let a = 0; a < c.n; a++) { rz += s.r[a] * s.r[a] * s.di[a]; bb += c.b[a] * c.b[a] * s.di[a]; }
    assert.ok(rz <= 1e-8 * bb * (1 + 1e-9), `graine ${graine} : résidu ${rz} > ${1e-8 * bb}`);
  }
});

test('solveur : le départ à chaud sert (solution exacte : aucune itération ; voisine : moins d\'itérations)', () => {
  const c = corps(77, 180), ref = gauss(c);
  const froid = systeme(c); froid.x.fill(0);
  const itFroid = gradientConjugue(froid, c.n, c.ne, { tolerance: 1e-6, iterationsMax: 500, preconditionneur: 1 });
  const exact = systeme(c); exact.x.set(ref);
  assert.equal(gradientConjugue(exact, c.n, c.ne, { tolerance: 1e-6, iterationsMax: 500, preconditionneur: 1 }), 0);
  const chaud = systeme(c); for (let a = 0; a < c.n; a++) chaud.x[a] = ref[a] * (1 + 0.01 * Math.sin(a));
  const itChaud = gradientConjugue(chaud, c.n, c.ne, { tolerance: 1e-6, iterationsMax: 500, preconditionneur: 1 });
  assert.ok(itChaud < itFroid, `chaud ${itChaud} itérations, froid ${itFroid}`);
  assert.ok(ecart(chaud.x, ref) < 1e-4);
  // le plafond d'itérations est respecté
  const plafond = systeme(c); plafond.x.fill(0);
  assert.equal(gradientConjugue(plafond, c.n, c.ne, { tolerance: 1e-14, iterationsMax: 3, preconditionneur: 1 }), 3);
});
