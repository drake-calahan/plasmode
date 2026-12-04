// Le tic n'alloue rien par cellule et ne déclenche aucun ramassage (consigne 10 b) ; aucune de ses fonctions n'est
// désoptimisée après le 1 000e tic (consigne 10 c). Les deux mesures tournent dans un processus à part (options de V8).
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { desoptimisations } from '../tools/desopt.mjs';

const ALLOC = fileURLToPath(new URL('../tools/alloc.mjs', import.meta.url));

test('désoptimisations : aucune après le 1 000e tic (partie de référence graine 1, exploration sans cible graine 8, 6 000 tics)', () => {
  for (const cas of [{ scene: 'partie', graine: 1 }, { scene: 'explo', graine: 8 }]) {
    const liste = desoptimisations({ ...cas, tics: 6000, apres: 1000 });
    assert.deepEqual(liste, [], `${cas.scene} graine ${cas.graine} : ${JSON.stringify(liste)}`);
  }
});

test('allocations : aucun ramassage pendant 2 000 tics de la partie de référence, et rien d\'alloué par cellule', () => {
  const r = spawnSync(process.execPath, ['--expose-gc', ALLOC, '--scene', 'partie', '--graine', '1', '--chauffe', '2000', '--tics', '2000'], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  const ramassages = Number(r.stdout.match(/ramassages du tas : (\d+)/)[1]);
  const parTic = Number(r.stdout.match(/alloué pendant le tic : ([\d.]+) octets par tic/)[1]);
  assert.equal(ramassages, 0, r.stdout);
  // environ 1 000 cellules : un seul nombre mis en boîte par cellule et par tic ferait 16 000 octets ; ce qui reste vient
  // des morts, traitées par l'interpréteur tant que mourir() n'est pas assez appelée pour être optimisée
  assert.ok(parTic < 1000, `${parTic} octets par tic\n${r.stdout}`);
});
