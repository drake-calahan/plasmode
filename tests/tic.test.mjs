// Le tic n'alloue rien par cellule et ne déclenche aucun ramassage (consigne 10 b) ; aucune de ses fonctions n'est
// désoptimisée après le 1 000e tic (consigne 10 c). Les deux mesures tournent dans un processus à part (options de V8).
// Le tic mesuré ici est celui du corps, sans la passe des structures (tools/alloc.mjs et tools/desopt.mjs, sans
// --structures) : la passe a ses propres essais d'allocation (tests/structures-moteur.test.mjs) ; sa chauffe au démarrage,
// qui doit faire passer ces essais avec elle, est la tâche 12 du lot 0 du jalon 1.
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

// La première commande d'une partie peut venir tard (ici au tic 3 000, dans l'exploration, qui n'en a reçu aucune) : elle
// ne doit désoptimiser ni la boucle des étapes, ni les fonctions qui lisent l'état des organismes, ni le calcul de
// l'attrait. Avant correction : avancer (« Insufficient type feedback for call »), neuf fonctions qui lisent l'état
// (« wrong map » : le champ smax, créé entier, devenait à virgule) et le calcul des distances, à chaque commande.
test('désoptimisations : aucune après une première commande tardive (exploration graine 8, appeler au tic 3 000)', () => {
  const liste = desoptimisations({ scene: 'explo', graine: 8, tics: 6000, apres: 1000, appel: 3000 });
  assert.deepEqual(liste, [], JSON.stringify(liste));
});

// La mesure des allocations se fait avec --no-concurrent-recompilation : le compilateur optimisant travaille alors au
// moment où une fonction devient chaude, et non dans un fil d'arrière-plan qu'une machine chargée (les autres fichiers de
// tests, qui tournent en même temps) retarde. Sinon, du code reste interprété plus longtemps et met des nombres en boîte :
// six mesures lancées ensemble ont donné une fois 1,29 Mo de tas en plus pendant les 2 000 tics au lieu de 0,37 Mo, et
// un ramassage dans une suite complète ; avec l'option, les six donnent 0,37 Mo à l'octet près.
test('allocations : aucun ramassage pendant 2 000 tics de la partie de référence, et rien d\'alloué par cellule', () => {
  const r = spawnSync(process.execPath, ['--expose-gc', '--no-concurrent-recompilation', ALLOC, '--scene', 'partie', '--graine', '1', '--chauffe', '2000', '--tics', '2000'], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  const ramassages = Number(r.stdout.match(/ramassages du tas : (\d+)/)[1]);
  const parTic = Number(r.stdout.match(/alloué pendant le tic : ([\d.]+) octets par tic/)[1]);
  assert.equal(ramassages, 0, r.stdout);
  // environ 1 000 cellules : un seul nombre mis en boîte par cellule et par tic ferait 16 000 octets ; ce qui reste vient
  // des morts, traitées par l'interpréteur tant que mourir() n'est pas assez appelée pour être optimisée
  assert.ok(parTic < 1000, `${parTic} octets par tic\n${r.stdout}`);
});

// Sur 5 000 tics, sans option qui change le compilateur (--expose-gc sert seulement à la mesure) : le tic seul n'alloue
// que les événements qu'il publie et ce qu'alloue le moteur en installant le code des fonctions qu'il optimise pendant la
// mesure (quelques kilo-octets en tout : tools/alloc.mjs, mesure 2), et aucun ramassage, pas plus que la partie entière
// avec son joueur scripté (mesure 1). Un seul nombre mis en boîte par tic ferait 80 000 octets ; avant correction, les
// étapes d'une fois par seconde (bilans, cœurs, sol), interprétées, en allouaient 0,7 Mo (exploration graine 8) et
// 1,4 Mo (partie graine 1).
test('allocations : sur 5 000 tics après 2 000 de chauffe, aucun ramassage, et le tic seul alloue moins de 16 Ko (partie graine 1, exploration graine 8)', () => {
  for (const [scene, graine] of [['partie', 1], ['explo', 8]]) {
    const r = spawnSync(process.execPath, ['--expose-gc', ALLOC, '--scene', scene, '--graine', String(graine), '--chauffe', '2000', '--tics', '5000', '--profil', '0'], { encoding: 'utf8' });
    assert.equal(r.status, 0, r.stderr);
    const partie = Number(r.stdout.match(/ramassages du tas : (\d+)/)[1]);
    const seul = r.stdout.match(/le tic seul.*ramassages : (\d+) ; objets jeunes alloués par le tic : (-?\d+) octets/);
    assert.equal(partie, 0, r.stdout);
    assert.equal(Number(seul[1]), 0, r.stdout);
    assert.ok(Number(seul[2]) < 16384, `${scene} graine ${graine} : ${seul[2]} octets\n${r.stdout}`);
  }
});
