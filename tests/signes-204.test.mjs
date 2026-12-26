// Lot T2b-4 du J3 : la sonde des signes (tools/sondes/signes-204.mjs) compte bien ce qu'elle dit : les sauts par minute, les bras que rien n'explique, les premières fois ; et elle tourne.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mesurerSignes, resumerSignes } from '../tools/sondes/signes-204.mjs';
import { chargerEcran204 } from '../tools/sondes/carte-204.mjs';

const partie = (minutes, bras, premieres = {}) => ({ plan: 'attendre3', graine: 1, tailles: [{ taille: '1400x966', images: 100, pres: 1, sur: 0, comptes: 20, muets: 1, minutes, sautent: { bras: 2 } }], bras, passages: { tous: 2, dits: 1 }, premieres });

test('206 f, 208 : le résumé des signes : la médiane des sauts par minute, la part des bras sans cause, l\'attente d\'une première phrase', () => {
  const cas = { numero: 1, tic: 100, fin: 125, etat: 'attente' }, R = resumerSignes([partie([0, 1, 5], { arretes: 90, sans: 9, cas: [cas] }, { attend: { montre: 10, dit: 14, fois: 1 } }), partie([1, 2], { arretes: 10, sans: 0, cas: [] }, { attend: { montre: 20, dit: null, fois: 0 } })]), T = R.tailles['1400x966'];
  assert.deepEqual(T.sauts, { mediane: 1, p95: 5, pire: 5, tenu: 80 }); assert.deepEqual([T.minutes, T.images, T.pres, T.sur, T.sautent.bras], [5, 200, 1, 0, 4]); assert.deepEqual([T.comptes, T.muets], [40, 5], '208 b, 1 : ce qui s\'éteint sans que son compte soit écrit');
  assert.deepEqual(R.bras, { arretes: 100, sans: 9, part: 9, cas: 1, longs: 1, attente: 1 }); assert.deepEqual(R.cas, [{ plan: 'attendre3', graine: 1, ...cas }]); assert.deepEqual(R.passages, { tous: 4, dits: 2 });
  assert.deepEqual(R.premieres.attend, { parties: 2, dites: 1, attente: 4, attenteP95: 4, redites: 0 });
});
test('la sonde des signes joue une partie à l\'écran : des signes, leur bilan 204-1 et 204-2, et leurs premières phrases', async () => {
  const q = mesurerSignes(await chargerEcran204(), 'attendre3', 1, { tailles: [[1400, 966]], fin: 1100 }), [t] = q.tailles, [b] = q.bilans;
  assert.equal(t.images, 220); assert.equal(b.images, 110); assert.ok(t.minutes.length >= 1); assert.equal(t.sur, 0); assert.ok(Object.keys(q.premieres).length >= 1); assert.ok(Object.values(q.premieres).some(p => p.dit !== null)); assert.ok(q.bras.arretes > 5); assert.equal(q.bras.sans, 0, 'un bras arrêté dit par quoi (208 ; causes-208)');
  assert.ok(Object.keys(b.genres).every(g => !/^bras\.|^combat\./.test(g)), 'plus un mot d\'un bras ni d\'un combat sur la carte');
});
