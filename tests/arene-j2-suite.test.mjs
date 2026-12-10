// PLASMODE v2 — l'arène des batteries restantes du jalon 2 (cahier du jalon 2, § 2.1, § 2.3 ; § 7.7, tâche 9 (suite) du
// lot L ; décision 90 g) : tools/arene-j2-suite.mjs joue, sous tools/arene.mjs, les critères des nuits 2 et 3 (J2-34,
// J2-26, J2-03, J2-07, les parties de l'expert de J2-32 avec les relevés de J2-02 b, J2-18 a et c, J2-19 a, J2-21, J2-23 et
// J2-24, J2-13, J2-15, J2-16, J2-17 avec J2-18 b, J2-22 et J2-42, J2-25, J2-27, J2-53, J2-04 b, J2-12 a, J2-28 f), une
// ligne JSON par partie au format du § 2.1, et `agregerSuite` en tire les verdicts. Les tranches jouent ici une graine sur
// une durée courte ; les parties entières tournent dans les batteries (essais/batteries-j2, GitHub Actions).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync, rmSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import os from 'node:os';
import path from 'node:path';
import * as S from '../tools/arene-j2-suite.mjs';
import { creerPartie, mondeDe } from '../src/jeu/partie.js';

const ARENE = fileURLToPath(new URL('../tools/arene.mjs', import.meta.url));
const lire = f => readFileSync(f, 'utf8').trim().split('\n').filter(Boolean).map(l => JSON.parse(l));

const ATTENDUS = {
  'J2-34': { reference: ['expert', 'chargesFixes'] },
  'J2-26': { detour: ['cran1', 'cran2', 'cran4'], contact: ['cran1', 'cran2', 'cran4'], lampe: ['cran1', 'cran2', 'cran4', 'curiosite0', 'curiosite1', 'curiosite2'] },
  'J2-03': { duel: ['permutee', 'tournee'] },
  'J2-07': { detour: ['avec', 'sans'], contact: ['avec', 'sans'], lampe: ['avec', 'sans'] },
  'J2-18': { eveil: ['expert'], detour: ['expert'], contact: ['expert'], lampe: ['expert'] },
  'J2-13': { detour: ['scripte'], contact: ['scripte'], lampe: ['scripte'] },
  'J2-15': { lampe: ['complet', 'sansParade'] },
  'J2-16': { reference: ['calme', 'franc', 'fort'] },
  'J2-17': { reference: ['calme', 'calmeCoupes', 'calme3000', 'fort', 'fortCoupes'] },
  'J2-25': { detour: ['expert'], contact: ['expert'], lampe: ['expert'] },
  'J2-53': { campagne: ['symbiote', 'predateur'] },
  'J2-04': { contact: ['rotation'] },
  'J2-12': { contact: ['inerte'] },
  'J2-28': { lampe: ['scripte'] },
};

test('arène J2, suite : les critères des nuits 2 et 3, leurs lieux et leurs variantes (§ 7.7, tâche 9)', () => {
  for (const [c, lieux] of Object.entries(ATTENDUS)) {
    const C = S.CRITERES_SUITE[c];
    assert.ok(C, c);
    assert.deepEqual(C.lieux, Object.keys(lieux), c);
    for (const [l, v] of Object.entries(lieux)) assert.deepEqual(C.variantes(l), v, `${c} ${l}`);
  }
  // J2-27 : le sauvage et les 11 allèles du lot de la première pioche, sur les lieux 2 à 4 (a) et sur la place de référence (b, c)
  const A = S.CRITERES_SUITE['J2-27'];
  assert.deepEqual(A.lieux, ['detour', 'contact', 'lampe', 'reference']);
  for (const l of A.lieux) { const v = A.variantes(l); assert.equal(v.length, 12, l); assert.equal(v[0], 'sauvage'); }
});

test('arène J2, suite : le vainqueur du duel (Choix publié) et le gain apparié (§ 2.1, D13)', () => {
  assert.equal(S.vainqueurDuel({ n1: 0, n2: 10, b1: 0, b2: 5 }), 0, 'sans cellule, l\'organisme 1 perd');
  assert.equal(S.vainqueurDuel({ n1: 10, n2: 0, b1: 5, b2: 0 }), 1);
  assert.equal(S.vainqueurDuel({ n1: 10, n2: 10, b1: 6, b2: 5 }), 1, 'biomasse plus grande à la fin');
  assert.equal(S.vainqueurDuel({ n1: 10, n2: 10, b1: 5, b2: 6 }), 0);
  assert.equal(S.vainqueurDuel({ n1: 10, n2: 10, b1: 5, b2: 5 }), 0.5, 'nul');
  // gain apparié : moyenne des différences rapportée à la moyenne du témoin ; minimum et maximum des différences
  const g = S.gainApparie([10, 20, 30], [11, 22, 36]);
  assert.ok(Math.abs(g.gain - 9 / 3 / 20) < 1e-12, `${g.gain}`);
  assert.equal(g.min, 1); assert.equal(g.max, 6); assert.equal(g.n, 3);
  // une part de duel (nul compté un demi) se juge dans [40 %, 60 %] par D13
  assert.equal(S.regleBandeDemi([0.5, 0.5, 1, 0], 0.4, 0.6).k, 2);
});

test('duelMiroir : dispositions permutée (l\'organisme 1 part à l\'est) et tournée de 90° ((x, y) → (119 − y, x)) pour J2-03', () => {
  const coeur = (P, o) => { const m = mondeDe(P), i = m.organismes[o].etat.coeurs[0].cellule; return [i % m.L, (i / m.L) | 0]; };
  const base = creerPartie({ scene: 'duelMiroir' }, { graine: 1 });
  assert.deepEqual([coeur(base, 1), coeur(base, 2)], [[28, 60], [91, 60]]);
  const perm = creerPartie({ scene: 'duelMiroir', disposition: 'permutee' }, { graine: 1 });
  assert.deepEqual([coeur(perm, 1), coeur(perm, 2)], [[91, 60], [28, 60]]);
  const tour = creerPartie({ scene: 'duelMiroir', disposition: 'tournee' }, { graine: 1 });
  assert.deepEqual([coeur(tour, 1), coeur(tour, 2)], [[59, 28], [59, 91]]);
  // la goutte de chaque organisme suit la disposition : mêmes effectifs, cellules images
  const mb = mondeDe(base), mt = mondeDe(tour), L = mb.L;
  assert.equal(mt.organismes[1].n, mb.organismes[1].n);
  for (let a = 0; a < mb.organismes[1].n; a++) {
    const i = mb.organismes[1].liste[a], x = i % L, y = (i / L) | 0;
    assert.equal(mt.proprio[x * L + (119 - y)], 1, `cellule (${x}, ${y}) tournée`);
  }
  // les gisements tournés : la goutte de l'organisme 1 sous (59, 28)
  assert.ok(mt.gisement[28 * L + 59] > 0);
  assert.throws(() => creerPartie({ scene: 'duelMiroir', disposition: 'oblique' }, { graine: 1 }), RangeError);
});

test('arène J2, suite : une graine de chaque critère, lieu et variante, en partie courte, écrit sa ligne au format du § 2.1 ; agregerSuite rend chaque verdict', async () => {
  const toutes = [];
  for (const [critere, C] of Object.entries(S.CRITERES_SUITE)) {
    for (const lieu of C.lieux) for (const variante of C.variantes(lieu)) {
      const lignes = await S.jouerTrancheSuite({ critere, lieu, variante, graines: [1, 1], duree: 60 }, () => {});
      assert.equal(lignes.length, 1, `${critere} ${lieu} ${variante}`);
      const L = lignes[0];
      assert.equal(L.critere, critere); assert.equal(L.lieu, lieu); assert.equal(L.variante, variante); assert.equal(L.graine, 1);
      assert.equal(typeof L.automate, 'string');
      assert.ok(L.issue && typeof L.issue.etat === 'string', `${critere} ${lieu} ${variante} : issue`);
      assert.equal(typeof L.gagne, 'boolean');
      assert.ok(L.score >= 0 && L.score < 2, `${critere} ${lieu} ${variante} : score ${L.score}`);
      assert.ok(L.temps > 0, 'temps de calcul en secondes');
      toutes.push(L);
    }
  }
  const a = S.agregerSuite(toutes);
  for (const c of Object.keys(ATTENDUS).concat('J2-27')) assert.ok(a[c] && typeof a[c].heures === 'number', `verdict de ${c}`);
  for (const c of ['J2-02b', 'J2-19', 'J2-21', 'J2-22', 'J2-23', 'J2-24', 'J2-42']) assert.ok(a[c], `verdict de ${c} (lu sur les parties d'un autre critère)`);
});

test('arène J2, suite : tools/arene.mjs joue une tranche d\'un critère de la suite et --agreger rend ses verdicts', () => {
  const dossier = mkdtempSync(path.join(os.tmpdir(), 'arene-j2-suite-'));
  try {
    const f = path.join(dossier, 'J2-34.jsonl');
    const r = spawnSync(process.execPath, [ARENE, '--critere', 'J2-34', '--lieu', 'reference', '--variante', 'chargesFixes', '--graines', '1-2', '--duree', '120', '--sortie', f], { encoding: 'utf8' });
    assert.equal(r.status, 0, r.stderr);
    assert.deepEqual(lire(f).map(l => l.graine), [1, 2]);
    assert.match(r.stdout, /"resume"/);
    const g = spawnSync(process.execPath, [ARENE, '--agreger', f], { encoding: 'utf8' });
    assert.equal(g.status, 0, g.stderr);
    assert.match(g.stdout, /"J2-34"/);
  } finally { rmSync(dossier, { recursive: true, force: true }); }
});
