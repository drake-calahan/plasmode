// « Des bras partent sans que je le demande » (retour d'un joueur sur Premier contact, 22/12 ; docs/v2/modele.md, § 3.2,
// « Pousser seul ») : dans un lieu de la campagne, une pointe non dirigée du joueur ne pousse pas où elle veut. Sans la
// notion de Curiosité, elle ne pousse que sur un flocon qu'elle touche ; avec elle, son cran décide : 0 rien, 1 un
// flocon ou son odeur, 2 partout. Les rivales et les scènes d'essai gardent l'exploration libre.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { avancerPartie, creerPartie, mondeDe, soumettreJoueur } from '../src/jeu/partie.js';
import { creerMonde } from '../src/logique/monde.js';
import { installerRegles } from '../src/logique/regles.js';
import { creerCorps } from '../src/logique/corps.js';
import { porteeSeule } from '../src/logique/pointes.js';

const lieu = nom => JSON.parse(readFileSync(new URL(`../src/logique/lieux/${nom}.json`, import.meta.url)));

/**
 * Joue `tics` tics du lieu et compte les naissances non dirigées de l'organisme `id` : sur un flocon, dans une odeur
 * seulement, et ailleurs (« bras »).
 */
function naissancesLibres(nom, { graine = 1, tics, appels = [], reglagesForces, id = 1 }) {
  const P = creerPartie(lieu(nom), { graine, reglagesForces }), M = mondeDe(P), org = M.organismes[id];
  const c = { flocon: 0, odeur: 0, bras: 0, dirigees: 0, brasApres: 0, cellules: 0 };
  let dernier = -1;
  for (let t = 0; t < tics; t++) {
    for (const [x, y, quand] of appels) if (quand === t) soumettreJoueur(P, { type: 'appeler', x, y });
    if (avancerPartie(P, 1) === 0) break;
    if (M.organismes[1].etat.intentions.length > 0) dernier = t;
    for (let a = org.n - 1; a >= 0; a--) {
      const j = org.liste[a];
      if (M.ne[j] !== M.tic - 1 || M.dir[j] > 7) continue;
      if (M.dirige[j - M.voisin[M.dir[j]]] !== 0) c.dirigees++;
      else if (M.gisement[j] !== 0) c.flocon++;
      else if (M.odeur[j] > 0) c.odeur++;
      else c.bras++;
    }
  }
  return { ...c, dernier, cellules: org.n, M, org };
}

test('bras : à Premier contact, sans aucun Appel, le corps ne pousse que sur les flocons (graines 1 à 3)', () => {
  for (const graine of [1, 2, 3]) {
    const r = naissancesLibres('contact', { graine, tics: 1200 });
    assert.deepEqual([r.bras, r.odeur], [0, 0], `graine ${graine}`);
  }
});

test('bras : à Premier contact, une fois les trois Appels finis, plus un bras ne part ; les flocons touchés se couvrent', () => {
  const appels = [[49, 57, 100], [34, 36, 150], [68, 38, 1200]];
  const r = naissancesLibres('contact', { graine: 1, tics: 3000, appels });
  assert.ok(r.dirigees > 50, `${r.dirigees} naissances dirigées : les Appels font toujours pousser`);
  assert.ok(r.dernier < 2900, `les Appels sont finis au tic ${r.dernier}`);
  assert.deepEqual([r.bras, r.odeur], [0, 0]);
  assert.ok(r.flocon > 0, 'un flocon touché se couvre seul');
});

test('bras : à La lampe, le cran de Curiosité décide (0 rien, 1 flocon ou odeur, 2 partout)', () => {
  const jouer = curiosite => naissancesLibres('lampe', { graine: 1, tics: 1500, reglagesForces: { curiosite } });
  const zero = jouer(0), un = jouer(1), deux = jouer(2);
  assert.deepEqual([zero.bras, zero.odeur, zero.flocon], [0, 0, 0], 'Curiosité 0');
  assert.equal(un.bras, 0, 'Curiosité 1 : aucun bras hors des flocons et de leur odeur');
  assert.ok(un.odeur > 0, 'Curiosité 1 : le corps suit l\'odeur');
  assert.ok(deux.bras > 20, `Curiosité 2 : le corps explore (${deux.bras} naissances)`);
});

test('bras : la rivale garde son exploration libre, et une scène sans lieu aussi', () => {
  const r = naissancesLibres('contact', { graine: 1, tics: 1200, id: 2 });
  // (refondu au lot S1-1f : la règle est une donnée de lieu, lue par porteeSeule ; forme d'avant : P.pousseChoisie 0 pour la
  // rivale et la scène, 1 pour le joueur du lieu)
  assert.equal(porteeSeule(r.M, r.org), 2);
  assert.equal(porteeSeule(r.M, r.M.organismes[1]), 0);
  const monde = creerMonde({ largeur: 40, hauteur: 30, graine: 1 });
  installerRegles(monde, { structures: false });
  assert.equal(porteeSeule(monde, creerCorps(monde, { nom: 'joueur', joueur: true })), 2);
});
