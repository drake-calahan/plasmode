import test from 'node:test';
import assert from 'node:assert/strict';
import { creerDistances, PAS, DIAGONALE, LOIN } from '../src/logique/distances.js';
import { creerAlea } from '../src/logique/alea.js';

// maille fermée par un bord de murs, avec des murs tirés au hasard
function maille(L, H, graine, densite) {
  const alea = creerAlea(graine), bloque = new Uint8Array(L * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < L; x++) bloque[y * L + x] = (x === 0 || y === 0 || x === L - 1 || y === H - 1 || alea.suivant() < densite) ? 1 : 0;
  return bloque;
}
// référence lente : relaxations répétées jusqu'à stabilité
function reference(L, H, bloque, sources) {
  const d = new Int32Array(L * H).fill(LOIN); for (const s of sources) if (!bloque[s]) d[s] = 0;
  const dec = [1, -1, L, -L, L + 1, L - 1, -L + 1, -L - 1], c = [PAS, PAS, PAS, PAS, DIAGONALE, DIAGONALE, DIAGONALE, DIAGONALE];
  for (let change = true; change;) { change = false;
    for (let i = 0; i < L * H; i++) { if (bloque[i] || d[i] === LOIN) continue; for (let v = 0; v < 8; v++) { const j = i + dec[v]; if (!bloque[j] && d[i] + c[v] < d[j]) { d[j] = d[i] + c[v]; change = true; } } } }
  return d;
}

test('distances : identiques à la référence lente sur des mailles tirées au hasard', () => {
  for (let graine = 1; graine <= 12; graine++) {
    const L = 23 + graine, H = 17 + (graine % 5), bloque = maille(L, H, graine, 0.28);
    const libres = []; for (let i = 0; i < L * H; i++) if (!bloque[i]) libres.push(i);
    const sources = [libres[0], libres[libres.length >> 1], libres[libres.length - 1]];
    const calc = creerDistances(L, H); const n = calc.calculer(bloque, sources);
    const ref = reference(L, H, bloque, sources);
    assert.deepEqual(Array.from(calc.dist), Array.from(ref), `graine ${graine}`);
    assert.equal(n, ref.filter(v => v !== LOIN).length);
  }
});

test('distances : le mur se contourne, la limite de portée arrête la recherche', () => {
  const L = 21, H = 11, bloque = maille(L, H, 1, 0);
  for (let y = 1; y < H - 2; y++) bloque[y * L + 10] = 1;          // un mur vertical, ouvert en bas
  const calc = creerDistances(L, H), depart = 5 * L + 5, arrivee = 5 * L + 15;
  calc.calculer(bloque, [depart]);
  assert.equal(calc.dist[depart], 0);
  assert.ok(calc.dist[arrivee] > 10 * PAS, 'le détour coûte plus que la ligne droite');
  assert.equal(calc.dist[5 * L + 10], LOIN, 'un mur n\'est jamais atteint');
  const sansMur = creerDistances(L, H); sansMur.calculer(maille(L, H, 1, 0), [depart]);
  assert.equal(sansMur.dist[arrivee], 10 * PAS);
  assert.equal(sansMur.dist[8 * L + 8], 3 * DIAGONALE);
  const n = calc.calculer(bloque, [depart], 1, 2 * PAS);
  assert.equal(calc.dist[depart + 3], LOIN, 'au-delà de la portée, rien');
  assert.equal(calc.dist[depart + 2], 2 * PAS);
  assert.ok(n < 30);
});

test('distances : deux calculs de suite sur le même calculateur ne se mélangent pas', () => {
  const L = 30, H = 20, bloque = maille(L, H, 3, 0.2), calc = creerDistances(L, H);
  const libres = []; for (let i = 0; i < L * H; i++) if (!bloque[i]) libres.push(i);
  calc.calculer(bloque, [libres[3]]); const a = Array.from(calc.dist);
  calc.calculer(bloque, [libres[40], libres[7]]);
  calc.calculer(bloque, [libres[3]]);
  assert.deepEqual(Array.from(calc.dist), a);
});
