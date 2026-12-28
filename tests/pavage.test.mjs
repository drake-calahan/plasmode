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

// Contre-épreuve du lot 0a (défaut 1) : le pavage symétrique est **centré** (Choix de ce lot, au directeur). Sur un axe de
// longueur L, les ceil(L/t) bandes sont décalées de la moitié du reste : une maille multiple de t garde le pavage parti
// de 0 ; sinon les deux bandes des bords sont rognées d'autant, et aucune bande étroite ne naît au milieu de la maille
// (le demi-pavage depuis chaque bord en mettait deux, de 4 cellules, au centre d'Éveil, 104 × 104 en 16).
test('décision 44 : pavage centré — une maille multiple de t garde le pavage parti de 0 ; les bandes rognées sont aux bords', () => {
  const bandes = (L, t) => { const m = creerMonde({ largeur: L, hauteur: 3 }), b = []; for (let x = 0; x < L; x++) b.push(blocDe(m, x, t)); return b; };
  const largeurs = b => { const n = new Map(); for (const v of b) n.set(v, (n.get(v) || 0) + 1); return [...n.values()]; };
  for (const [L, t] of [[120, 12], [96, 16], [48, 16], [60, 12]]) assert.deepEqual(bandes(L, t), Array.from({ length: L }, (_, x) => (x / t) | 0), `${L} en ${t} : le pavage parti de 0`);
  assert.deepEqual(largeurs(bandes(104, 16)), [12, 16, 16, 16, 16, 16, 12], 'Éveil, 104 en 16 : 7 bandes, les bords rognés de 4');
  assert.deepEqual(largeurs(bandes(120, 16)), [12, 16, 16, 16, 16, 16, 16, 12], 'référence, 120 en 16 : 8 bandes');
  assert.deepEqual(largeurs(bandes(90, 16)), [13, 16, 16, 16, 16, 13], '90 en 16 : 6 bandes');
  assert.deepEqual(largeurs(bandes(121, 16)), [5, 16, 16, 16, 15, 16, 16, 16, 5], '121 en 16 (reste impair, t pair) : une bande centrale de 15, 53 cellules de chaque côté');
  assert.deepEqual(largeurs(bandes(34, 15)), [2, 15, 15, 2], '34 en 15 (reste impair, t impair) : une bande de plus');
});
