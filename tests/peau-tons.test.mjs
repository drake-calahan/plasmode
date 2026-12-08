// Lot P du J2 (§ 7.8, J2-71) : le genou des tons de la matière. Au-dessus du genou (densité d affichée, 0 à 1), la lumière de la
// matière monte de pente fois moins vite : les troncs saturés cessent d'être des aplats très clairs. Le pilote le porte dans
// P.tons [genou, pente, -, -] (uniforme uTons de la composition) ; genou 1 laisse la matière telle qu'elle était.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Peau, REGLAGES_PEAU } from '../src/v2/peau.js';

test('peau : le genou des tons est un réglage du pilote, porté dans P.tons', () => {
  assert.ok('tonGenou' in REGLAGES_PEAU && 'tonPente' in REGLAGES_PEAU, 'réglages tonGenou et tonPente déclarés');
  const peau = new Peau({ W: 16, H: 16, cell: 8, agents: 1024, finesse: 1 });
  assert.ok(peau.P.tons instanceof Float32Array && peau.P.tons.length === 4);
  assert.equal(peau.P.tons[0], Math.fround(REGLAGES_PEAU.tonGenou));
  assert.equal(peau.P.tons[1], Math.fround(REGLAGES_PEAU.tonPente));
  peau.regler({ tonGenou: 1, tonPente: 1 });
  assert.deepEqual(Array.from(peau.P.tons.slice(0, 2)), [1, 1], 'genou 1 : la matière telle qu\'elle était');
  peau.regler({ tonGenou: 0.6, tonPente: 0.4 });
  assert.equal(peau.P.tons[0], Math.fround(0.6));
  assert.equal(peau.P.tons[1], Math.fround(0.4));
  // le genou peut ne viser que les veines fortes : tonVeine [de, à] (force de veine au sommet, corps.G) ; [0, 0] : partout
  assert.ok(Array.isArray(REGLAGES_PEAU.tonVeine) && REGLAGES_PEAU.tonVeine.length === 2, 'réglage tonVeine [de, à] déclaré');
  peau.regler({ tonVeine: [0.2, 0.7] });
  assert.equal(peau.P.tons[2], Math.fround(0.2));
  assert.equal(peau.P.tons[3], Math.fround(0.7));
});
