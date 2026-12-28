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
// un pas en diagonale est fermé si l'une de ses deux cellules de coin est bloquée (consigne 10 d)
const coinFerme = (L, bloque, i, v) => v >= 4 && (bloque[i + [1, -1, 1, -1][v - 4]] || bloque[i + [L, L, -L, -L][v - 4]]);
// référence lente : relaxations répétées jusqu'à stabilité
function reference(L, H, bloque, sources) {
  const d = new Int32Array(L * H).fill(LOIN); for (const s of sources) if (!bloque[s]) d[s] = 0;
  const dec = [1, -1, L, -L, L + 1, L - 1, -L + 1, -L - 1], c = [PAS, PAS, PAS, PAS, DIAGONALE, DIAGONALE, DIAGONALE, DIAGONALE];
  for (let change = true; change;) { change = false;
    for (let i = 0; i < L * H; i++) { if (bloque[i] || d[i] === LOIN) continue; for (let v = 0; v < 8; v++) { const j = i + dec[v]; if (!bloque[j] && !coinFerme(L, bloque, i, v) && d[i] + c[v] < d[j]) { d[j] = d[i] + c[v]; change = true; } } } }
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

// (lot T2b-22) l'oracle est le calcul entier, sans arrêt
test('distances : arrêtées une marge après la première cellule cherchée, elles sont celles du calcul entier jusque là, et plus grandes au-delà ; aucune atteinte, tout est calculé', () => {
  let arretees = 0;
  for (let graine = 1; graine <= 12; graine++) {
    const L = 40 + graine, H = 31, bloque = maille(L, H, graine, 0.2), alea = creerAlea(200 + graine), calc = creerDistances(L, H), entier = creerDistances(L, H);
    const libres = []; for (let i = 0; i < L * H; i++) if (!bloque[i]) libres.push(i);
    const au = () => libres[Math.floor(alea.suivant() * libres.length)], cible = new Uint8Array(L * H);
    for (const [n, marge] of [[3, 0], [1, 2 * DIAGONALE], [6, 5 * PAS + 1], [0, 0]]) {
      const source = au(); cible.fill(0); for (let k = 0; k < n; k++) cible[au()] = 1; cible[0] = 1;   // (un mur du bord : jamais atteint)
      entier.calculer(bloque, [source]); let premiere = LOIN; for (const i of libres) if (cible[i] && entier.de[i] < premiere) premiere = entier.de[i];
      assert.equal(calc.jusqua(bloque, source, cible, marge), premiere, `graine ${graine}, ${n} cherchées`); const max = premiere === LOIN ? LOIN - 1 : premiere + marge;
      for (let i = 0; i < L * H; i++) if (entier.de[i] <= max) assert.equal(calc.de[i], entier.de[i]); else assert.ok(calc.de[i] > max);
      const vues = libres.filter(i => calc.de[i] !== LOIN).length, toutes = libres.filter(i => entier.de[i] !== LOIN).length; if (n === 0) assert.equal(vues, toutes); else if (vues < toutes / 2) arretees++;
    }
    assert.equal(calc.jusqua(bloque, 0, cible, 9), LOIN, 'une source bloquée'); assert.ok(calc.de.every(d => d === LOIN));
  }
  assert.ok(arretees >= 6, `${arretees} recherches arrêtées avant la moitié de la maille`);
});

// référence lente à pas pondérés : facteur de longueur par arête (arête 4·i + k : Est, Sud, Sud-Est, Sud-Ouest)
function referencePonderee(L, H, bloque, sources, facteur) {
  const d = new Float64Array(L * H).fill(LOIN); for (const s of sources) if (!bloque[s]) d[s] = 0;
  const dec = [1, -1, L, -L, L + 1, L - 1, -L + 1, -L - 1], c = [PAS, PAS, PAS, PAS, DIAGONALE, DIAGONALE, DIAGONALE, DIAGONALE];
  const depart = [0, -1, 0, -L, 0, 0, -L + 1, -L - 1], sorte = [0, 0, 1, 1, 2, 3, 3, 2];
  for (let change = true; change;) { change = false;
    for (let i = 0; i < L * H; i++) { if (bloque[i] || d[i] === LOIN) continue;
      for (let v = 0; v < 8; v++) { const j = i + dec[v]; if (bloque[j] || coinFerme(L, bloque, i, v)) continue; const nd = d[i] + c[v] * facteur[4 * (i + depart[v]) + sorte[v]]; if (nd < d[j]) { d[j] = nd; change = true; } } } }
  return d;
}

test('distances : avec des facteurs de longueur, identiques à la référence lente ; facteurs à 1, identiques au chanfrein entier', () => {
  for (let graine = 1; graine <= 8; graine++) {
    const L = 25 + graine, H = 19, bloque = maille(L, H, graine, 0.25), alea = creerAlea(100 + graine);
    const libres = []; for (let i = 0; i < L * H; i++) if (!bloque[i]) libres.push(i);
    const sources = [libres[2], libres[libres.length - 3]];
    const facteur = Float64Array.from({ length: 4 * L * H }, () => 0.85 + 0.3 * alea.suivant());
    const calc = creerDistances(L, H), n = calc.calculer(bloque, sources, sources.length, LOIN, facteur);
    const ref = referencePonderee(L, H, bloque, sources, facteur);
    assert.deepEqual(Array.from(calc.dist), Array.from(ref), `graine ${graine}`);
    assert.equal(n, Array.from(ref).filter(v => v !== LOIN).length);
    // facteurs à 1 : le même résultat que l'algorithme entier
    const uns = new Float64Array(4 * L * H).fill(1); calc.calculer(bloque, sources, sources.length, LOIN, uns); const a = Array.from(calc.dist);
    calc.calculer(bloque, sources); assert.deepEqual(a, Array.from(calc.dist));
    // la portée arrête aussi la recherche pondérée
    calc.calculer(bloque, sources, sources.length, 3 * PAS, facteur);
    for (let i = 0; i < L * H; i++) assert.ok(calc.dist[i] === LOIN || calc.dist[i] <= 3 * PAS);
  }
});
