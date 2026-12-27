// Lot T3-2 (décision 242 b du cahier du J3) : « un bras se rend par le bout ». [Rétracter] sur un bras désigné par sa structure le faisait fondre partout à la fois : sa racine, plus fine, mourait la première, et le
// reste, coupé du cœur, laissait son sucre au sol. Deux joueurs neufs sur trois l'ont payé (56 S promis, 61 perdus ; 63 promis, 95 perdus). La branche morte d'une cellule (T2b-1b) partait déjà par le bout : ses
// cellules portent leur rang, en pas depuis la fourche, et une cellule attend que celles de rang plus haut qui la touchent soient parties (croissance.js, retenir). La branche d'une structure porte les mêmes rangs.
// La mesure (200 parties, cinq lieux) : tools/sondes/rendre-t32.mjs et docs/v2/s1/releves/t32-rendre.jsonl. Mutations qui doivent faire échouer un essai : tools/sondes/mutations-t32.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { avancer } from '../src/logique/monde.js';
import { rendre } from '../src/logique/rendre.js';
import { mondeDessin, veine, grain, coeur, passer, poserArete, parType } from './aides-structures.mjs';
import { jouer } from '../tools/sondes/rendre-t32.mjs';

// un tronc de 40 cellules entre deux flocons, le cœur à l'ouest, et un bras de 8 cellules vers le sud depuis (35, 30), que le jeu voit comme une Veine en déclin (le dessin de rendre.test.mjs)
function dessin(m = () => 1) {
  const d = mondeDessin(); grain(d, 15, 30); grain(d, 55, 30); coeur(d, 15, 30); veine(d, [[15, 30], [55, 30]], 40, 2);
  const br = veine(d, [[35, 30], [35, 38]], 40, 0.05); for (let k = 0; k + 1 < br.length; k++) d.monde.empreinte[poserArete(d, br[k], br[k + 1], 40, 0.05)] = 0;
  d.V = parType(passer(d, 3), 'declin')[0]; assert.ok(d.V, 'une Veine en déclin'); d.bras = [...d.V.cellules].sort((a, b) => a - b); d.monde.evenements.length = 0;
  for (const [k, i] of d.bras.entries()) d.monde.m[i] = m(k); return d;
}
/** Le bras rendu, tic par tic : l'ordre des morts (rangs dans `bras`), les ruptures et ce qui reste au sol sous lui. */
function fondre(d, tics) {
  const { monde: m, bras } = d, sol = () => bras.reduce((s, i) => s + m.reserve[0][i], 0), s0 = sol(), morts = []; let ruptures = 0;
  for (let t = 0; t < tics && morts.length < bras.length; t++) { avancer(m); ruptures += m.evenements.filter(e => e.type === 'rupture').length; m.evenements.length = 0; for (const [k, i] of bras.entries()) if (m.proprio[i] === 0 && !morts.includes(k)) morts.push(k); }
  return { morts, ruptures, sol: sol() - s0 };
}

test('T3-2, 1 : un bras rendu par sa structure porte des rangs, en pas depuis la fourche', () => {
  const d = dessin(), m = d.monde; rendre(m, { org: 1, structure: d.V.id });
  assert.deepEqual(d.bras.map(i => m.rendue[i]), d.bras.map((_, k) => k + 1));
});
test('T3-2, 1 : il meurt du bout vers la fourche, même quand sa racine est la plus fine : rien ne se coupe, rien ne tombe au sol', () => {
  for (const [ou, f] of [['racine fine', k => 0.3 + 0.2 * k], ['milieu fin', k => (k === 3 ? 0.2 : 1.5)], ['bout fin', k => 2 - 0.2 * k]]) {
    const d = dessin(f); rendre(d.monde, { org: 1, structure: d.V.id }); const r = fondre(d, 400), n = d.bras.length;
    assert.deepEqual(r.morts, [...Array(n).keys()].reverse(), ou); assert.equal(r.ruptures, 0, ou); assert.ok(Math.abs(r.sol) < 1e-9, `${ou} : ${r.sol} S au sol`);
  }
});
test('T3-2, 1 : sur de vraies parties, au Détour et à Premier contact, un bras rendu ne se coupe pas et ne laisse rien au sol', async () => {
  for (const [lieu, graine] of [['detour', 3701], ['contact', 3701]]) {
    const o = await jouer(lieu, graine, { duree: 240 }); assert.equal(o.genre, 'structure', `${lieu} ${graine}`);
    assert.deepEqual(o.ruptures, [], `${lieu} ${graine} : ${JSON.stringify(o)}`); assert.ok(o.sol <= 0.01 * o.S, `${lieu} ${graine} : ${o.sol} S au sol sur ${o.S}`);
  }
});
