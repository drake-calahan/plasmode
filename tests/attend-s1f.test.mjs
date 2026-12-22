// Décision 154 (c, h, m) du J3 (sprint S1, lot S1-1f) : l'écran dit pourquoi le corps attend, ce que permet chaque cran de
// Curiosité, et le Scripté de Premier contact pose l'Appel que le corps ne fait plus seul.
// - la trame porte la règle : champ 49, colonne 7 (BP_SEUL) : 0, le corps explore comme avant (lieu ou sauvegarde sans la
//   donnée `pousseChoisie`) ; 1, partout ; 2, là où un flocon se touche ou se sent ; 3, seulement sur un flocon touché ;
// - l'aperçu « cellules en quête » du cran k se compte avec la portée du cran k, quel que soit le cran en cours.
// Mutations qui doivent faire échouer un essai : la colonne 7 lue du lieu JSON ; l'aperçu compté avec le cran en cours ; la
// ligne d'état montrée pendant un Appel, un remplacement en attente ou un refus ; la ligne dite « attend » au cran 2.
import test from 'node:test';
import assert from 'node:assert/strict';
import { avancerPartie, copierEtat, creerPartie, mondeDe, prendreTrame, rendreTrame, restaurerPartie, tailleEtat } from '../src/jeu/partie.js';
import { evaluerPointes } from '../src/logique/pointes.js';
import { calculerApercus } from '../src/logique/apercus.js';
import * as F from '../src/logique/trame-format.js';
import { creerLecteur } from '../src/interface/lecteur-trame.js';
import { sansS1 } from '../tools/moteurs/lieux-s1.js';
import { lireLieu } from './aides/s1.mjs';

const clone = (lieu, P) => { const t = new ArrayBuffer(tailleEtat(P)); copierEtat(P, t); return restaurerPartie(lieu, t); };
/** La colonne 7 du champ 49 après `tics` tics. */
function seul(P, tics = 2) {
  avancerPartie(P, tics); const t = prendreTrame(P); assert.ok(t);
  const v = creerLecteur().lire(t.buffer ?? t), x = v.budget[F.BP_SEUL]; rendreTrame(P, t.buffer ?? t); return x;
}

test('154 c : la trame dit la règle de pousse du corps (champ 49, colonne 7) — 3 sans Curiosité, 2 au cran 1, 1 au cran 2 ; 0 sans la donnée, et pour une partie sauvée sans elle puis relue sous le lieu d\'aujourd\'hui', () => {
  assert.equal(F.BP_SEUL, 7);
  assert.equal(seul(creerPartie(lireLieu('contact'), { graine: 1 })), 3);
  const lampe = lireLieu('lampe'), P = creerPartie(lampe, { graine: 1 });
  assert.equal(seul(P), 2);
  for (const [cran, x] of [[2, 1], [0, 3]]) { mondeDe(P).organismes[1].etat.curiosite = cran; assert.equal(seul(P), x, `cran ${cran}`); }
  assert.equal(seul(creerPartie(sansS1(lampe), { graine: 1 })), 0);
  const { pousseChoisie, ...avant } = lampe, A = creerPartie(avant, { graine: 1 });
  avancerPartie(A, 30);
  assert.equal(seul(clone(lampe, A)), 0, 'la sauvegarde fait foi (décision 76 h)');
});

test('154 c : l\'aperçu des cellules en quête d\'un cran se compte avec la portée de ce cran, quel que soit le cran en cours (La lampe, graines 1 à 3)', () => {
  const lieu = lireLieu('lampe');
  let differents = 0;
  for (const graine of [1, 2, 3]) {
    const P = creerPartie(lieu, { graine }); avancerPartie(P, 420 + 60 * graine);
    // l'évaluation des pointes d'un pas entier (4 tics) au cran voulu, sans rien d'autre
    const evaluee = cran => { const Q = clone(lieu, P), M = mondeDe(Q), t = M.tic; M.organismes[1].etat.curiosite = cran; for (let k = 0; k < 4; k++) { M.tic = t + k; evaluerPointes(M); } M.tic = t; return M; };
    const blocs = (M, taille) => { const org = M.organismes[1], s = new Set(), axe = (x, L) => { const n = Math.ceil(L / taille) | 0; return [x, n]; };
      const A = new Float32Array(F.TB_LARGEUR); calculerApercus(M, 1, A); void org; void s; void axe; return A[F.TB_APERCU_EXPLORATRICES + (taille === 12 ? 2 : 1)]; };
    // à son propre cran, l'aperçu se lit des pointes de l'état : c'est la mesure
    const vrai = [0, blocs(evaluee(1), 16), blocs(evaluee(2), 12)];
    for (const cran of [0, 1, 2]) {
      const A = new Float32Array(F.TB_LARGEUR); calculerApercus(evaluee(cran), 1, A);
      assert.deepEqual([0, 1, 2].map(k => A[F.TB_APERCU_EXPLORATRICES + k]), vrai, `graine ${graine}, au cran ${cran}`);
    }
    if (vrai[1] !== vrai[2]) differents++;
  }
  assert.ok(differents > 0, 'les crans 1 et 2 ne promettent pas la même chose');
});
