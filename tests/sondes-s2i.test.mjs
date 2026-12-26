// Tâche S1-2i (décision 190, docs/v2/s1/lot-s1-2i.md) : les fumées de ses sondes.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as SUCRE from '../tools/sondes/sucre-190.mjs';
import { creerArrets } from '../src/interface/arret.js';

const vers = (x, y) => ({ tic: 0, commande: { type: 'appeler', x, y, typeAppel: 'etendue', org: 1 } });

test('fumée : tools/sondes/sucre-190.mjs (critère 190-1) — Premier contact, graine 1 : un mot « sucre » écrit au tic 49, comme avant la décision, est démenti deux tics après ; l\'écran d\'aujourd\'hui n\'en écrit aucun avant 0:10', () => {
  // un écran qui dit « sucre » au tic 49 sur l'Appel 1, là où la forme d'avant l'écrivait
  const faux = () => { const dits = []; return { dits, suivre(v) { dits.length = 0; if (v.tic >= 49) dits.push({ numero: 1, cause: 'sucre', neuf: v.tic === 49 }); } }; };
  const M = new Map(SUCRE.motsSucre(1, [vers(47, 55), vers(34, 36)], [['faux', faux], ['écran', creerArrets]], { fin: 620 }));
  assert.deepEqual(M.get('faux'), [{ n: 1, t: 49, vrai: 'sucre', suite: 'avance', dt: 2 }]);
  assert.deepEqual(M.get('écran'), [{ n: 1, t: 604, vrai: 'sucre', suite: 'partie', dt: 17 }]);
  const L = [...M.get('faux'), ...M.get('écran'), { n: 2, t: 100, suite: 'avance', dt: 20 }, { n: 2, t: 200, suite: 'arrive', dt: 21 }, { n: 2, t: 300, suite: 'fin', dt: 5 }];
  assert.deepEqual(SUCRE.compter(L), { mots: 5, en1s: 1, en2s: 2, en10s: 3, eteints: 1, avant10s: 1 });
});
