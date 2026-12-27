// Lot T3-4 (docs/v2/s1/lot-t3-4.md) : la fumée de sa sonde.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import * as T34 from '../tools/sondes/carmin-t34.mjs';

const racine = fileURLToPath(new URL('..', import.meta.url)), C = T34.COLONNES;

test('fumée : tools/sondes/carmin-t34.mjs (248 c) — le livre du P ferme à chaque pouls, et ses parts tiennent dans leur tout', () => {
  const r = T34.jouer('scripte', 'base', 3801, { duree: 3000, pouls: true }), q = n => r.pouls.map(l => l[C.indexOf(n)]);
  assert.equal(r.pouls.length, 50); assert.ok(q('ecart').every(x => Math.abs(x) < 0.001), `écart ${Math.max(...q('ecart').map(Math.abs))}`);
  assert.ok(r.haut > 20 && r.livre.c1 > 20 && r.livre.pourri > 20, JSON.stringify(r.livre));
  for (const l of r.pouls) { const v = n => l[C.indexOf(n)]; assert.ok(v('pTresor') + v('pCiterne') + v('pAnti') <= v('pourri') + 0.003); assert.ok(v('citerne') + v('tresor') <= v('stock') + 0.003); }
  // (une colonie à Récolter : 4 P par pouls au plus, dès que son cran est posé)
  assert.ok(q('c1').slice(25).every(x => x <= 4.001));
});
test('fumée : le plus haut et le plateau se lisent sur les dix pouls qui y mènent', () => {
  const l = (stock, c1) => ({ ...Object.fromEntries(C.map(c => [c, 0])), stock, c1 }), r = T34.lireLivre([...Array.from({ length: 12 }, (_, k) => l(k, k)), l(3, 100)]);
  assert.deepEqual([r.haut, r.hautA, r.stock, r.plateau.c1, r.livre.c1], [11, 12, 3, 6.5, 166]);
});
test('fumée : la sonde ne change pas le lieu, et refuse un nom inconnu', () => {
  const lire = () => readFileSync(new URL('../src/logique/lieux/carmin.json', import.meta.url), 'utf8'), avant = lire();
  for (const r of Object.keys(T34.REGLES)) T34.lieuDe(r);
  assert.equal(lire(), avant);
  assert.equal(spawnSync(process.execPath, ['tools/sondes/carmin-t34.mjs', '3801-3801', '--regles', 'rien'], { cwd: racine }).status, 2);
});
