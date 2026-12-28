// Décision 164 du J3 (cahier, § 0.46 ; docs/v2/s1/lot-164.md) : les fumées des outils du lot, la sonde ordre-164.mjs (critère 164-2), la sonde
// parades-164.mjs (point d) et les mutations-164.mjs. Le critère 164-1 se mesure sur la vraie page : tools/sondes/viser-163.mjs, VISER=douteux.
import './aides/contact-avant-253.mjs';   // (décision 253 a) ses parties se rejouent sur le lieu où elles ont été vues ; à importer en premier
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const racine = fileURLToPath(new URL('..', import.meta.url));
const noeud = args => spawnSync(process.execPath, args, { cwd: racine, encoding: 'utf8' });

test('fumée : tools/sondes/ordre-164.mjs rejoue la première Morsure ratée du joueur neuf (au contact : elle mord) et une Morsure au contact d\'une partie d\'écran ; un usage faux est refusé', async () => {
  const { rejouerRatee, auContactDe } = await import('../tools/sondes/ordre-164.mjs'), { RATES } = await import('../tools/sondes/viser-163.mjs');
  const { S, ...r } = rejouerRatee(RATES[0], { duree: 60 });
  assert.deepEqual(r, { nom: 'graine 13, 2:09', cible: [72, 56], attente: 0, loin: false, mord: true, appel: null, arrive: null, mordEnsuite: null, propose: null }); assert.ok(S > 0);
  // (graine 1 avant la décision 186 (i) : sous la conduite de 171, 175 à 179, aucun contact n'y vient avant le tic 1 500)
  const l = auContactDe(2, { points: 1, duree: 20, fin: 1500 });
  // (refondu à la tâche S1-2c2, décision 168 c : ce que l'aperçu en dit ; forme d'avant : sans 'rend', 'annonce' ni 'dit')
  assert.equal(l.length, 1); assert.deepEqual(Object.keys(l[0]), ['graine', 'tic', 'cible', 'fausse', 'rend', 'annonce', 'dit', 'S', 'mord', 'maigre']); assert.equal(l[0].fausse, false);
  assert.equal(noeud(['tools/sondes/ordre-164.mjs']).status, 2); assert.equal(noeud(['tools/sondes/ordre-164.mjs', 'ratees', '--duree', '0']).status, 2);
});

test('fumée : tools/sondes/ordre-164.mjs faims (point c) dit si la baisse qui affame est celle du cœur compté, ou un autre cœur qui vient compter à sa place', async () => {
  const { faimsDe, vraiePerte, resumerFaims } = await import('../tools/sondes/ordre-164.mjs');
  assert.deepEqual([[300, 100], [300, null], [300, 290], [300, 150], [150, 60]].map(([a, g]) => vraiePerte(a, g)), [true, true, false, false, false]);
  assert.deepEqual(faimsDe(1, 'trancher', { fin: 60 }), []);
  assert.deepEqual(resumerFaims([{ vraie: true, apres: 95 }, { vraie: false, apres: 19 }, { vraie: false, apres: 260 }]), { resume: true, mode: 'faims', faims: 3, vraies: 1, autreCoeur: 2, autreAuDessus: 1 });
});

test('fumée : tools/sondes/parades-164.mjs essaie les parades de la première annonce d\'Azur d\'une partie d\'écran, et les résume', async () => {
  const { mesurerParades, resumer } = await import('../tools/sondes/parades-164.mjs');
  // (refondu à la tâche S1-2c3 : la graine 3 avant ; depuis la décision 161 k Azur n'y annonce plus de coupe dans ses 2 300 premiers tics)
  // (graine 5 avant la décision 186 (i) : sous la conduite de 171, 175 à 179, sa première coupe y sort de son territoire)
  const o = mesurerParades(1, { duree: 2300, parades: ['rien', 'trancher'], max: 1 }), [a] = o.annonces;
  assert.equal(o.annonces.length, 1); assert.equal(a.genre, 'coupe'); assert.equal(a.essais.rien.sort, 'faite');
  assert.ok(a.essais.rien.coupees > 0 && a.essais.rien.reste > 0 && a.essais.rien.creux > 0 && a.essais.trancher.reste > 0, JSON.stringify(a.essais));
  const R = resumer([o]); assert.deepEqual([R.coupe.rien.essais, R.coupe.rien.gain, R.coupe.trancher.essais], [1, 0, 1]);
});

// (refondu après la contre-épreuve, docs/v2/s1/contre-164.md : la famille F, les sept gardes de m1 et les décisions 165 a, b et 168 a, b. Forme
// d'avant : le titre s'arrêtait à « les gardes de 163 (E) », la liste à « ...rangs('E', 12) ».)
// (rangs de F : 22 avant la décision 170, F23 à F27 sont ses points a, b, c et h)
test('fumée : tools/sondes/mutations-164.mjs porte le toucher douteux (A), la Morsure hors de portée (B), la faim d\'une coupe (C), les mots (D), les gardes de 163 (E) et les corrections d\'après la contre-épreuve (F), trouve chaque motif une fois (--verifier) et refuse le dépôt lui-même', () => {
  const r = noeud(['tools/sondes/mutations-164.mjs', racine, '--verifier', '--json']);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const l = r.stdout.trim().split('\n').map(x => JSON.parse(x)), rangs = (c, n) => Array.from({ length: n }, (_, k) => `${c}${k + 1}`);
  assert.deepEqual(l.map(m => m.id), [...rangs('A', 8), ...rangs('B', 9), ...rangs('C', 9), ...rangs('D', 6), ...rangs('E', 12), ...rangs('F', 27)]);
  assert.ok(l.every(m => m.motifs === 1 && m.compile === true), JSON.stringify(l.filter(m => m.motifs !== 1 || !m.compile)));
  assert.equal(noeud(['tools/sondes/mutations-164.mjs', racine]).status, 2, 'le dépôt lui-même est refusé');
});
