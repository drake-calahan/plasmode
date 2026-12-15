// La chauffe de l'évolution (cahier du jalon 2, § 7.5, tâche 7 ; Choix 77) : au chargement (la première partie créée
// dans le processus), l'expression, l'ouverture de la pioche, un aperçu de carte et l'évaluation des marques se jouent
// chacun au moins une fois, sur une petite scène jetée ensuite, sans toucher la partie : même empreinte que la partie
// créée après elle, chauffe faite.
import test from 'node:test';
import assert from 'node:assert/strict';
import { creerPartie, avancerPartie, empreintePartie } from '../src/jeu/partie.js';
import { chauffeEvolution } from '../src/logique/evolution/chauffe.js';

test('chauffe de l\'évolution : chaque chemin joué au chargement, une fois par processus, sans toucher la partie', () => {
  assert.equal(chauffeEvolution().faite, false, 'rien avant la première partie');
  const A = creerPartie({ scene: 'reference', joueur: true }, { graine: 3 });
  const c = chauffeEvolution();
  assert.equal(c.faite, true);
  for (const k of ['expression', 'pioche', 'apercu', 'marques']) assert.ok(c[k] >= 1, `${k} : ${c[k]}`);
  const B = creerPartie({ scene: 'reference', joueur: true }, { graine: 3 });
  assert.deepEqual(chauffeEvolution(), c, 'une seule fois par processus');
  assert.equal(empreintePartie(A), empreintePartie(B), 'au tic 0');
  avancerPartie(A, 300); avancerPartie(B, 300);
  assert.equal(empreintePartie(A), empreintePartie(B), 'après 300 tics : la chauffe n\'a rien laissé');
});
