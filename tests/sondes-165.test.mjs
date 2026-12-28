// Décision 165 du J3 (cahier, § 0.47 ; docs/v2/s1/lot-164.md, « Corrections après contre-épreuve ») : la fumée de ce que la sonde
// viser-163.mjs gagne pour le critère 165-1 (VISER=glissers), qui se mesure sur la vraie page.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('165-1, fumée de viser-163.mjs, VISER=glissers : au glisser, seuls une épingle à toi et un flocon libre se mettent à part ; ni l\'épingle d\'Azur ni ton corps', async () => {
  const V = await import('../tools/sondes/viser-163.mjs'), q = o => V.avantGlisser({ ep: 1e9, moi: 1e9, jo: 9, az: 1, fl: false, ...o }, 14);
  assert.equal(q({}), null);
  assert.equal(q({ ep: 3 }), null, 'sous une épingle d\'Azur, le point est à elle');
  assert.equal(q({ jo: 0.5 }), null, 'ton corps plus près : rien n\'est mis à part, l\'Appel compte contre le critère');
  assert.deepEqual([q({ ep: 14, moi: 14 }), q({ ep: 15, moi: 15 })], ['epingle', null], 'l\'aimant du doigt');
  assert.equal(q({ fl: true }), 'flocon'); assert.equal(q({ moi: 2, ep: 2, fl: true }), 'epingle');
  // au toucher, l'épingle d'Azur passe toujours devant (165 a)
  assert.equal(V.avantElle({ ep: 3, moi: 1e9, jo: 9, az: 1, fl: false }, 14), 'epingle');
  // la page lui donne les deux distances, l'épingle la plus proche et la tienne
  assert.match(readFileSync(new URL('../tools/sondes/viser-163.mjs', import.meta.url), 'utf8'), /return \{ etiquette: !!r, az, jo, ep, moi, pose, fl \};/);
});
