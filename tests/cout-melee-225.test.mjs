// Décision 225 du J3 (cahier, § 0.107), défauts trouvés en chemin : la sonde du coût en mêlée donnait 8,6 % de plus au tic moyen du même code contre lui-même. Deux causes. La première
// copie changeait à chaque tic, et les tics lourds reviennent tous les dix (le contact) et tous les soixante (le pouls) : sur un pas pair, toujours la même copie passait la première aux
// tics lourds. Et la copie d'après était toujours chargée, créée et chauffée la seconde. L'ordre s'alterne maintenant à chaque rang du pouls, et la place des copies d'un essai à l'autre : A B B A.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as M from '../tools/sondes/cout-melee.mjs';

const dossier = mkdtempSync(join(tmpdir(), 'cout-225-')); test.after(() => rmSync(dossier, { recursive: true }));
/** Une copie feinte : elle ne calcule rien et inscrit chacun de ses pas dans `globalThis.pas225`. */
function copie(nom, cellules) {
  const d = join(dossier, nom), ecrire = (f, t) => { mkdirSync(join(d, f, '..'), { recursive: true }); writeFileSync(join(d, f), t); };
  ecrire('package.json', '{"type":"module"}'); ecrire('tools/automates/scriptes.mjs', 'export const lireLieu = () => ({ notions: [] });');
  ecrire('src/jeu/partie.js', `const noter = q => globalThis.pas225.push([${JSON.stringify(nom)}, q]);
export const restaurerPartie = () => { noter('creer'); return { tic: 0 }; }; export const avancerPartie = P => { noter(P.tic); P.tic++; return 1; };
export const prendreTrame = () => ({ buffer: null }), rendreTrame = () => {}, mondeDe = () => ({ organismes: [null, { n: ${cellules} }, { n: 1 }] });`);
  ecrire('src/interface/lecteur-trame.js', 'export const creerLecteur = () => ({ lire: () => ({ tic: 0 }) });'); ecrire('src/interface/ressenti.js', 'export const creerRessenti = () => ({ trame() {} });');
  return d;
}
const A = copie('avant', 11), B = copie('apres', 22), SCENE = { lieu: { notions: [] }, instantane: {} };
/** Qui passe le premier à chaque tic, et l'ordre de création, dans un essai de `tics` tics, sans chauffe. */
async function passer(tics, place) {
  globalThis.pas225 = []; const r = await M.mesurer([A, B], SCENE, tics, 0, place), pas = globalThis.pas225, premiers = [];
  for (const [nom, t] of pas) if (t !== 'creer') premiers[t] ??= nom;
  return { r, premiers, crees: pas.filter(p => p[1] === 'creer').map(p => p[0]) };
}

test('225, cout-melee : à chaque rang du pouls, et donc aux tics lourds, une copie passe la première aussi souvent que l\'autre', async () => {
  for (const place of [[0, 1], [1, 0]]) { const { premiers } = await passer(600, place); assert.equal(premiers.length, 600);
    for (const pas of [2, 10, 20, 30, 60]) for (let rang = 0; rang < pas; rang++) { const l = premiers.filter((_, t) => t % pas === rang), n = l.filter(q => q === 'avant').length;
      assert.ok(Math.abs(2 * n - l.length) <= 2, `place ${place}, un tic sur ${pas}, rang ${rang} : ${n} fois sur ${l.length}`); } }
});

test('225, cout-melee : la place des copies change d\'un essai à l\'autre, A B B A ; chacune garde son nom dans le résultat', async () => {
  assert.equal(typeof M.placeDe, 'function', 'cout-melee.mjs : placeDe, pas encore');
  assert.deepEqual([1, 2, 3, 4, 5].map(M.placeDe), [[0, 1], [1, 0], [1, 0], [0, 1], [0, 1]]);
  const droite = await passer(4, [0, 1]), gauche = await passer(4, [1, 0]);
  assert.deepEqual([droite.crees, gauche.crees], [['avant', 'apres'], ['apres', 'avant']]); assert.notDeepEqual(droite.premiers, gauche.premiers);
  for (const { r } of [droite, gauche]) assert.deepEqual([r.avant.cellules[0], r.apres.cellules[0]], [11, 22]);
});

test('225, cout-melee : la commande joue ses essais à ces places, par quatre pour que chacune compte autant', () => {
  const r = spawnSync(process.execPath, [fileURLToPath(new URL('../tools/sondes/cout-melee.mjs', import.meta.url)), A, B, '--essais=7'], { encoding: 'utf8' });
  assert.equal(r.status, 2, r.stderr); assert.match(r.stderr, /un multiple de quatre/);
});

// Le même code contre lui-même, quatre essais de Premier contact, graine 1 : la moyenne du tic donnait 1,222, 0,862, 0,880 et 1,204. Celle qui est chargée la seconde paie un cinquième de
// plus ; la médiane des quatre tomberait n'importe où entre les deux groupes. Deux essais de places contraires font une paire, et le rapport de la paire est leur moyenne géométrique
test('225, cout-melee : le bilan juge par paire, un essai à chaque place, sur la médiane du tic et sur sa moyenne', () => {
  const essai = (rang, q) => { const m = a => ({ tic: { mediane: a, moyenne: 2 * a }, lecture: { mediane: 1, moyenne: 1 }, somme: { mediane: a + 1, moyenne: 2 * a + 1 } }); return { place: M.placeDe(rang), avant: m(1), apres: m(q), rapport: { tic: q, lecture: 1, somme: 1 } }; };
  const b = M.bilan([1.25, 0.8, 0.88, 1.21].map((q, k) => essai(k + 1, q)));
  assert.deepEqual(b.tic.paires, [1, 1.0319]); assert.equal(b.tic.rapport, 1.0159); assert.deepEqual(b.tic.de, [1, 1.0319]); assert.equal(b.tic.moyen, 1.0159);
  assert.throws(() => M.bilan([1, 1].map((q, k) => essai(k + 2, q))), /places contraires/, 'deux essais de la même place ne font pas une paire');
});
