// Une panne de Premier contact, en ligne depuis T2b-3b (décision 194, point 4) : un pas de siège se compte une fois par seconde ; quand son cœur mourait de faim ou d'usure au tic même d'un de ces pas,
// avant ta merci, noterFaims (src/logique/coups.js) relisait un cœur qui n'était plus là, l'étape levait une erreur et le tic s'arrêtait au milieu, même quand c'était son dernier cœur.
// Au banc et dans les essais, la partie s'arrêtait là. Dans la page, l'image suivante rappelait le même tic (src/jeu/principal.js) : la ligne partait d'abord, le tic passait, et son début avait joué deux fois.
// Vue une fois sur 702 parties d'un joueur qui assiège sans jamais choisir (complet5SansPrise, graine 529, tic 4601).
// Mutation qui doit faire échouer l'essai : D24 de tools/sondes/mutations-t2b3b.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { avancer, creerMonde } from '../src/logique/monde.js';
import { installerRegles } from '../src/logique/regles.js';
import { creerCorps, naitre, nouveauCoeur } from '../src/logique/corps.js';
import { composerCorps, placerCoeur } from '../src/logique/coeur.js';
import { installerLieu } from '../src/logique/lieux/regle.js';

const W = 30, H = 15, ix = (x, y) => y * W + x, COEUR = ix(10, 7), PAS = 11, OBJECTIF = { type: 'rivale', souche: 2, siege: 'sansBreche', breche: { x0: 28, y0: 1, x1: 28, y1: 2 } };
/** Toi (1) en x 3..9, contre le cœur d'Azur (2), en (10, 7), presque vide : l'usure le tue au tic qui suit. Un compte de trois pas court sur lui, dont deux de faim. `autre` : elle a un second cœur en (14, 7). */
function scene(autre) {
  const monde = creerMonde({ largeur: W, hauteur: H, graine: 2 }), S = { gExploratrice: 0 }; installerRegles(monde, { structures: false }); monde.etat.acte = 1;
  const a = creerCorps(monde, { nom: 'joueur', joueur: true, surcharges: S }), b = creerCorps(monde, { nom: 'azur', surcharges: S }); b.etatJ2.souche = 2; b.etatJ2.rivale = true;
  for (let y = 5; y <= 9; y++) for (let x = 3; x <= 9; x++) { naitre(monde, a, ix(x, y), 1); monde.phi[0][ix(x, y)] = 0.5; }
  naitre(monde, b, COEUR, 0.05); placerCoeur(monde, a, ix(4, 7)); placerCoeur(monde, b, COEUR);
  if (autre) { naitre(monde, b, ix(14, 7), 1); b.etat.coeurs.push(nouveauCoeur(monde.K, ix(14, 7), 0, 0)); }
  installerLieu(monde, { nom: 'contact', fin: 7200, objectif: OBJECTIF }); monde.etatJ2.lieu.conduite = 1; monde.tic = PAS; composerCorps(monde);
  Object.assign(monde.etatJ2.mercis[0], { org: 2, coeur: 0, attaquant: 1, fin: -1, compte: 3, siege: 3, redescend: 0 }); b.etatJ2.coups.faims[0] = 2; return { monde, b };
}

for (const [dit, autre] of [['son dernier cœur', false], ['un cœur, et il lui en reste un', true]]) {
  test(`une panne : ${dit} meurt d'usure au tic même d'un pas de siège ; la partie continue`, () => {
    const { monde, b } = scene(autre); assert.doesNotThrow(() => avancer(monde)); assert.equal(monde.tic, PAS + 1);
    assert.ok(monde.evenements.some(e => e.type === 'coeurPerdu' && e.org === 2), 'témoin : il est mort à ce tic'); assert.equal(b.etat.coeurs.length, autre ? 1 : 0, 'témoin');
    assert.equal(b.etatJ2.coups.faims[0], 2, 'le pas ne compte plus pour lui');
    for (let k = 0; k < 20; k++) avancer(monde); assert.equal(monde.etatJ2.mercis.some(l => l.org === 2 && l.coeur < 0), false, 'sa ligne est partie');
  });
}
