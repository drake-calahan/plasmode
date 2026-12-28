// Un corps qui se défait sans coupe garde son cœur dans le plus grand morceau (arbitrage 1 du directeur sur le rapport de
// correction du corps, cahier du jalon 1, fin du § 7.4) : quand un corps se sépare sans coupe du joueur ni de rivale
// (morts de maigreur, fonte, refuge), le cœur passe dans le morceau le plus grand en cellules (départage par masse, puis
// par plus petit indice), l'autre morceau devient délié ; trésor suivi, matière exacte, coeurDeplace cause « morceau ».
// Une coupe garde la règle écrite : le cœur reste dans son morceau, même petit.
import test from 'node:test';
import assert from 'node:assert/strict';
import { creerMonde, avancer, matiere, soumettre } from '../src/logique/monde.js';
import { installerRegles } from '../src/logique/regles.js';
import { creerCorps, naitre } from '../src/logique/corps.js';
import { placerCoeur, celluleCoeur } from '../src/logique/coeur.js';
import { couperSegment } from '../src/logique/coupe.js';
import { reference } from './aides.mjs';

/** Une ligne de cellules (x0..x1, y0..y1), nourrie (φ, réserve au niveau ψ, biomasse m). */
function rectangle(monde, org, x0, y0, x1, y1, { phi = 1, psi = 1, m = 1 } = {}) {
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const i = y * monde.L + x;
    if (!naitre(monde, org, i, m)) continue;
    for (let k = 0; k < monde.K; k++) { monde.phi[k][i] = phi; monde.provision[k][i] = org.P.capaciteReserve[k] * m * psi; }
  }
}
const FIGE = { gExploratrice: 0 };   // aucune pointe ne pousse : les corps des essais gardent leur forme
const jusquA = (monde, tic) => { while (monde.tic <= tic) avancer(monde); };
const annonces = (monde, type) => monde.evenements.filter(e => e.type === type);
const ecartRelatif = (a, b) => Math.abs(a - b) / Math.abs(b);

/** Corps en bande (x 2 à 30, y 4 à 6), cœur en (4, 5), trésor 7 ; rend aussi la matière de départ. */
function bande(surcharges = {}) {
  const monde = creerMonde({ largeur: 40, hauteur: 12, graine: 2 });
  installerRegles(monde);
  const org = creerCorps(monde, { surcharges: { ...FIGE, ...surcharges } }), L = monde.L;
  rectangle(monde, org, 2, 4, 30, 6);
  placerCoeur(monde, org, 5 * L + 4);
  org.etat.coeurs[0].tresor[0] = 7;
  return { monde, org, L };
}
/** La colonne x de la bande meurt de maigreur au prochain tic (aucune coupe). */
const amaigrir = (monde, L, x) => { for (let y = 4; y <= 6; y++) monde.m[y * L + x] = 0.01; };

test('morceau : un corps qui se défait par des morts de maigreur (sans coupe) garde son cœur dans le plus grand morceau, avec son trésor, matière exacte ; le petit morceau devient délié', () => {
  const { monde, org, L } = bande();
  jusquA(monde, 9);                                         // un premier calcul des corps : un seul corps
  amaigrir(monde, L, 9);
  const depart = matiere(monde, 0), H = org.etat.coeurs[0], c0 = celluleCoeur(org);
  jusquA(monde, 19);
  assert.equal(org.etat.coeurs.length, 1);
  assert.equal(org.etat.coeurs[0], H, 'le même cœur');
  const c = celluleCoeur(org);
  assert.ok(c % L > 9, `le cœur est passé dans le grand morceau (cellule ${c % L}, ${(c / L) | 0})`);
  assert.equal(monde.tissu[c], 1); assert.equal(monde.tissu[c0], 0, 'l\'ancienne cellule redevient tissu');
  assert.equal(H.tresor[0] > 6.9, true, 'le trésor suit le cœur');
  const petit = [], grand = [];
  for (let a = 0; a < org.n; a++) { const i = org.liste[a]; (i % L < 9 ? petit : grand).push(i); }
  assert.ok(petit.length > 0 && grand.length > 2 * petit.length);
  assert.ok(grand.every(i => monde.tDelie[i] === -1), 'le grand morceau, qui porte le cœur, n\'est pas délié');
  assert.ok(petit.every(i => monde.tDelie[i] === 19), 'le petit morceau est délié au tic 19');
  const d = monde.evenements.filter(e => e.type === 'coeurDeplace');
  assert.deepEqual(d.map(e => [e.tic, e.org, e.coeur, e.de, e.vers, e.cause]), [[19, org.id, 0, c0, c, 'morceau']], 'le passage est annoncé, cause « morceau »');
  assert.deepEqual(annonces(monde, 'delie').map(e => e.cellules), [petit.length], 'le petit morceau est annoncé délié');
  assert.ok(ecartRelatif(matiere(monde, 0), depart) <= 1e-12, 'matière exacte');
  jusquA(monde, 49);
  assert.equal(annonces(monde, 'coeurDeplace').length, 1, 'il y reste : le corps ne se sépare plus');
});

test('morceau : une coupe garde la règle écrite, le cœur reste dans son petit morceau (coupe au tic d\'un calcul des corps ou avant)', () => {
  for (const ticCoupe of [1, 9]) {
    const { monde, org, L } = bande();
    const c0 = celluleCoeur(org);
    jusquA(monde, ticCoupe - 1);
    soumettre(monde, { type: 'couper', org: org.id, x0: 9, y0: 1, x1: 9, y1: 10 });
    jusquA(monde, 9);
    assert.equal(celluleCoeur(org), c0, `coupe au tic ${ticCoupe} : le cœur reste dans son morceau`);
    assert.equal(annonces(monde, 'coeurDeplace').length, 0);
    const grand = org.liste.slice(0, org.n).filter(i => i % L > 9);
    assert.ok(grand.every(i => monde.tDelie[i] === 9), 'l\'autre morceau est délié');
    // le morceau délié et le corps du cœur restent séparés : rien ne bouge aux secondes suivantes
    jusquA(monde, 39);
    assert.equal(celluleCoeur(org), c0);
    assert.equal(annonces(monde, 'coeurDeplace').length, 0);
  }
  // la coupe d'un geste (couperSegment, comme une rivale) compte aussi
  const { monde, org } = bande();
  const c0 = celluleCoeur(org);
  avancer(monde);
  couperSegment(monde, org, 9, 1, 9, 10);
  jusquA(monde, 9);
  assert.equal(celluleCoeur(org), c0, 'coupe directe : le cœur reste');
});

test('morceau : coeurMorceau = 0 rend la règle écrite (le cœur reste) ; coeurMorceau vaut 1 par défaut', () => {
  assert.equal(bande().org.P.coeurMorceau, 1, 'en jeu');
  const { monde, org, L } = bande({ coeurMorceau: 0 });
  const c0 = celluleCoeur(org);
  jusquA(monde, 9); amaigrir(monde, L, 9);
  jusquA(monde, 19);
  assert.equal(celluleCoeur(org), c0);
  assert.equal(annonces(monde, 'coeurDeplace').length, 0);
});

test('morceau : à cellules égales, le morceau le plus lourd ; à masse égale aussi, celui de plus petit indice', () => {
  // bande x 2 à 30 : le cœur en (4, 5) dans le morceau x 2 à 6 ; les colonnes 7 et 19 meurent : morceaux x 8 à 18 et
  // x 20 à 30, de 33 cellules chacun (les morts après un premier calcul des corps : il faut un corps d'avant pour qu'il se
  // sépare)
  for (const [lourd, attendu] of [['ouest', 'ouest'], ['est', 'est'], [null, 'ouest']]) {
    const { monde, org, L } = bande();
    jusquA(monde, 9);
    amaigrir(monde, L, 7); amaigrir(monde, L, 19);
    if (lourd !== null) { const x = lourd === 'ouest' ? 12 : 25; monde.m[5 * L + x] = 1.2; }
    jusquA(monde, 19);
    const x = celluleCoeur(org) % L;
    assert.ok(attendu === 'ouest' ? x >= 8 && x <= 18 : x >= 20 && x <= 30, `plus lourd ${lourd} : le cœur va à l'${attendu} (x = ${x})`);
  }
});

// Le cas du rapport de correction du corps (§ 2) : partie de référence avec son joueur, graine 1, b = 0. Au tic 2 709, le
// col qui reliait les deux morceaux mourait de maigreur et le cœur restait dans un morceau de 40 cellules sur 327 ; 24,5 %
// des secondes sous la moitié. Le critère de l'arbitrage 3 du lot 0a : sur chaque graine (1 à 5), le corps du cœur tient
// au moins la moitié des cellules pendant au moins 90 % des secondes (600 s).
test('morceau : partie de référence avec joueur, graines 1 à 5, 600 s, sans coupe : le corps du cœur tient au moins la moitié des cellules pendant 90 % des secondes ; graine 1, tic 2 709 : le cœur est dans le gros morceau', () => {
  const mesures = [];
  for (let graine = 1; graine <= 5; graine++) {
    const { monde, org, joueur } = reference({ graine });
    let sous = 0, secondes = 0, auTic2709 = null;
    for (let t = 0; t < 6000; t++) {
      joueur.tic(); avancer(monde);
      if ((monde.tic - 1) % 10 !== 9) continue;
      secondes++;
      const c = celluleCoeur(org);
      let n = 0;
      if (c >= 0) { const lab = monde.corps[c]; for (let a = 0; a < org.n; a++) n += monde.corps[org.liste[a]] === lab ? 1 : 0; }
      if (2 * n < org.n) sous++;
      if (graine === 1 && monde.tic - 1 === 2709) auTic2709 = [n, org.n];
    }
    assert.equal(annonces(monde, 'coupe').length, 0, 'aucune coupe');
    mesures.push(`graine ${graine} : ${(100 * sous / secondes).toFixed(1)} %`);
    assert.ok(sous <= 0.1 * secondes, `graine ${graine} : ${sous} secondes sous la moitié sur ${secondes} (${mesures.join(' ; ')})`);
    if (graine === 1) assert.ok(auTic2709 !== null && 2 * auTic2709[0] >= auTic2709[1], `tic 2 709 : le corps du cœur a ${auTic2709?.[0]} cellules sur ${auTic2709?.[1]}`);
  }
});
