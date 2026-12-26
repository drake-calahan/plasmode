// Décision 191 du J3 (cahier, § 0.73) : un cœur du joueur que la faim fait marcher va au bout de sa marche. Il se choisissait une cible neuve à chaque pas, le milieu
// de ce qui le nourrit ; ce milieu saute d'un flocon à l'autre, et le cœur faisait demi-tour : « il part seul, fait demi-tour, repart » (sixième joueur neuf, défaut 7).
// Il n'en choisit une autre qu'arrivé, ou si la sienne n'est plus dans son corps. Une rivale garde sa règle.
// Mutations qui doivent faire échouer un essai : la cible choisie à chaque pas ; gardée une fois sortie du corps ; gardée une fois atteinte ; gardée aussi par une
// rivale ; la flèche de la trame qui montre l'autre chemin ; une marche promise dans un corps qui n'absorbe plus.
import test from 'node:test';
import assert from 'node:assert/strict';
import { creerMonde, avancer } from '../src/logique/monde.js';
import { installerRegles } from '../src/logique/regles.js';
import { creerCorps, naitre } from '../src/logique/corps.js';
import { placerCoeur, celluleCoeur, cheminDuCoeur, coeurIrait } from '../src/logique/coeur.js';

// sans exploratrices ni intention, phiCoeur au-dessus du sucre du corps : il garde sa forme, et son cœur a faim dès le premier pouls
const FIGE = { gExploratrice: 0, phiCoeur: [3] }, Y = 4;
function scene(rang = 1) {
  const monde = creerMonde({ largeur: 60, hauteur: 9, graine: 5 });
  installerRegles(monde);
  let org = null;
  for (let id = 1; id <= rang; id++) org = creerCorps(monde, { surcharges: FIGE });
  for (let y = 3; y <= 5; y++) for (let x = 2; x <= 56; x++) {
    const i = y * monde.L + x; naitre(monde, org, i, 1);
    for (let k = 0; k < monde.K; k++) { monde.phi[k][i] = 1; monde.provision[k][i] = org.P.capaciteReserve[k]; }
  }
  placerCoeur(monde, org, Y * monde.L + 25);
  return { monde, org, x: () => celluleCoeur(org) % monde.L };
}
/** Le milieu de ce qui nourrit le corps (sans absorption, il reste où on le pose). */
const milieu = (org, x) => { org.etat.baryPoids = 1; org.etat.baryX = x; org.etat.baryY = Y; };
const jusquA = (monde, tic) => { while (monde.tic < tic) avancer(monde); };
const PREMIER = 180, POULS = 60;   // trois pouls de faim, puis un pas par pouls

test('191 : le milieu de ce qui le nourrit change de côté pendant la marche ; le cœur du joueur va au bout, puis repart', () => {
  const s = scene(); milieu(s.org, 31);
  jusquA(s.monde, PREMIER + POULS); assert.equal(s.x(), 27, 'deux pas vers la droite');
  milieu(s.org, 10);
  jusquA(s.monde, PREMIER + 5 * POULS); assert.equal(s.x(), 31, 'il ne fait pas demi-tour : il arrive où il allait');
  jusquA(s.monde, PREMIER + 6 * POULS); assert.equal(s.x(), 30, 'arrivé, il choisit de nouveau, et part vers la gauche');
  jusquA(s.monde, PREMIER + 8 * POULS); assert.equal(s.x(), 28);
});

test('191 : la flèche de la trame montre le chemin que le cœur fera, pas celui du nouveau milieu', () => {
  const s = scene(); milieu(s.org, 31);
  jusquA(s.monde, PREMIER + POULS); milieu(s.org, 10);
  const H = s.org.etat.coeurs[0], pas = new Int8Array(64), n = cheminDuCoeur(s.monde, s.org, H, pas);
  assert.equal(n, 4, 'de 27 à 31');
  const vers = [...pas.subarray(0, n)].reduce((x, d) => x + ((s.monde.voisin[d] % s.monde.L + s.monde.L + 1) % s.monde.L) - 1, 27);
  assert.equal(vers, 31);
});

test('191 : sa cible sortie du corps, il en choisit une autre au pas suivant', () => {
  const s = scene(); milieu(s.org, 50);
  jusquA(s.monde, PREMIER + POULS); assert.equal(s.x(), 27);
  milieu(s.org, 10);
  for (let y = 3; y <= 5; y++) for (let x = 45; x <= 56; x++) s.monde.m[y * s.monde.L + x] = 0.01;
  jusquA(s.monde, PREMIER + 2 * POULS); assert.equal(s.x(), 26, 'il va vers le nouveau milieu');
});

test('191 : une marche finie quand la faim cesse ne reprend pas l\'ancienne cible', () => {
  const s = scene(); milieu(s.org, 31);
  jusquA(s.monde, PREMIER + POULS); assert.equal(s.x(), 27);
  s.org.P.phiCoeur[0] = 0; jusquA(s.monde, PREMIER + 2 * POULS); assert.equal(s.org.etat.coeurs[0].cible, -1);
  s.org.P.phiCoeur[0] = 3; milieu(s.org, 10); const x = s.x();
  jusquA(s.monde, PREMIER + 5 * POULS); assert.equal(s.x(), x - 1);
});

test('191 : dans un corps qui n\'absorbe plus, un cœur en marche s\'arrête, et l\'écran n\'en promet aucune', () => {
  const s = scene(); milieu(s.org, 31);
  jusquA(s.monde, PREMIER + POULS); const H = s.org.etat.coeurs[0];
  assert.equal(coeurIrait(s.monde, s.org, H), true);
  s.org.etat.baryPoids = 0; s.org.etat.baryX = 0; s.org.etat.baryY = 0;
  assert.equal(coeurIrait(s.monde, s.org, H), false); assert.equal(cheminDuCoeur(s.monde, s.org, H, new Int8Array(64)), 0);
  const x = s.x(); jusquA(s.monde, PREMIER + 3 * POULS); assert.equal(s.x(), x);
});

test('191 : une rivale garde sa règle, elle vise à chaque pas le milieu de ce qui la nourrit', () => {
  const s = scene(2); assert.equal(s.org.id, 2); milieu(s.org, 31);
  jusquA(s.monde, PREMIER + POULS); assert.equal(s.x(), 27);
  milieu(s.org, 10);
  jusquA(s.monde, PREMIER + 2 * POULS); assert.equal(s.x(), 26, 'demi-tour');
});
