// Cahier du jalon 2, § 0.9, décision 44 : le pavage des blocs d'inhibition latérale (blocDe, src/logique/pointes.js) est
// symétrique dans les deux axes. Un bloc reste un rectangle d'au plus taille × taille cellules ; l'image d'un bloc par
// x ↔ L − 1 − x (ou y ↔ H − 1 − y) est un bloc ; deux cellules sont dans le même bloc si et seulement si leurs images le
// sont ; le numéro d'un bloc tient dans [0, N) (les tableaux du transport, blocNote et blocElu, ont N cases).
import test from 'node:test';
import assert from 'node:assert/strict';
import { creerMonde } from '../src/logique/monde.js';
import { blocDe } from '../src/logique/pointes.js';

const CAS = [[120, 120], [60, 20], [121, 121], [91, 40], [34, 15], [21, 11], [5, 5]];

for (const [L, H] of CAS) for (const t of [12, 16]) {
  test(`décision 44 : pavage des blocs symétrique, maille ${L} × ${H}, blocs de ${t}`, () => {
    const monde = creerMonde({ largeur: L, hauteur: H });
    const N = monde.N, bloc = new Int32Array(N);
    for (let i = 0; i < N; i++) {
      const b = blocDe(monde, i, t);
      assert.ok(Number.isInteger(b) && b >= 0 && b < N, `bloc ${b} de la cellule ${i} dans [0, ${N})`);
      bloc[i] = b;
    }
    // chaque bloc est un rectangle d'au plus t × t cellules, plein
    const boites = new Map();
    for (let i = 0; i < N; i++) {
      const x = i % L, y = (i / L) | 0, b = boites.get(bloc[i]);
      if (!b) boites.set(bloc[i], { x0: x, x1: x, y0: y, y1: y, n: 1 });
      else { b.x0 = Math.min(b.x0, x); b.x1 = Math.max(b.x1, x); b.y0 = Math.min(b.y0, y); b.y1 = Math.max(b.y1, y); b.n++; }
    }
    for (const [b, r] of boites) {
      const l = r.x1 - r.x0 + 1, h = r.y1 - r.y0 + 1;
      assert.ok(l <= t && h <= t, `bloc ${b} : ${l} × ${h}`);
      assert.equal(r.n, l * h, `bloc ${b} : un rectangle plein`);
    }
    // l'image d'un bloc par chaque miroir est un bloc (une bijection des numéros)
    for (const [nom, image] of [['x', i => ((i / L) | 0) * L + (L - 1 - i % L)], ['y', i => (H - 1 - ((i / L) | 0)) * L + i % L]]) {
      const vers = new Map(), depuis = new Map();
      for (let i = 0; i < N; i++) {
        const a = bloc[i], b = bloc[image(i)];
        if (vers.has(a)) assert.equal(vers.get(a), b, `miroir ${nom} : le bloc ${a} a deux images`); else vers.set(a, b);
        if (depuis.has(b)) assert.equal(depuis.get(b), a, `miroir ${nom} : le bloc ${b} a deux antécédents`); else depuis.set(b, a);
      }
    }
  });
}
