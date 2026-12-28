// Sprint S1, lot S1-1a, corrections après contre-épreuve (docs/v2/s1/contre-s1-1a.md, M1 ; docs/v2/s1/SPEC.md § 2.2, Choix A3) : à chaque
// recalcul des parties du banc de la campagne (politique à l'écran), le bonus « d'abord » passe au-dessus de la fenêtre de service,
// et vaut la fenêtre du tic plus une note. Les parties sont entières, graines 1 à 10, et tous les organismes comptent, Azur comprise.
// À Premier contact s'ajoute la graine 12 (la 28 avant la décision 278 a, lot T2b-28), où la fenêtre du joueur seul dépasse 3 notes. Le bonus est lu dans l'attrait que la
// logique pose (aides/s1.mjs, bonusLu), non dans une constante. Un essai par lieu, dans un fichier à part : une centaine de secondes.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { jouerEcranS1 } from '../tools/sondes/usure-s1.mjs';
import { releverBonus } from './aides/s1.mjs';

const DIX = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
for (const [lieu, graines] of [['eveil', DIX], ['detour', DIX], ['contact', [...DIX, 12]], ['lampe', DIX]]) {
  test(`S1 § 2.2 : « d'abord » passe au-dessus de la fenêtre de service à chaque recalcul, parties entières (${lieu}, graines ${graines.join(', ')})`, () => {
    // (refondu au lot S1-1f, décision 154 a : sous la pousse choisie, l'Éveil se gagne avec moins de recalculs où une épingle attire, 98 à la
    // graine 1. Le nombre qui garde l'essai plein, 100, ne bouge pas : il se juge sur les parties des données d'avant (« libre »), et les parties
    // d'aujourd'hui s'y ajoutent, jugées sur la règle. Forme d'avant : une seule passe, sur les données du lieu, 100 recalculs partout)
    const jouees = donnees => graines.map(graine => ({ graine, donnees, ...releverBonus(jouerEcranS1, lieu, { graine, donnees }) }));
    const vus = jouees('libre'), choisies = jouees('lieu');
    for (const r of [...vus, ...choisies]) {
      assert.ok(r.recalculs >= (r.donnees === 'libre' ? 100 : 1), `graine ${r.graine} : ${r.recalculs} recalculs`);
      assert.equal(r.manques.length, 0, `graine ${r.graine} : ${r.manques.length} recalculs manqués sur ${r.recalculs}, le premier ${JSON.stringify(r.manques[0])} ([organisme, tic, fenêtre, bonus])`);
      assert.ok(r.ecart < 1e-9, `graine ${r.graine} : B s'écarte de ${r.ecart} de la fenêtre + 1`);
    }
    // ces parties montrent le cas que 3 notes manquaient : sans lui, l'essai ne jugerait rien de plus que la graine 3
    if (lieu === 'contact') {
      assert.ok(Math.max(...vus.map(r => r.pireFenetre)) > 4, 'une rivale passe au-dessus de 4 notes');
      assert.ok(vus.at(-1).pireJoueur > 3, 'le joueur passe au-dessus de 3 notes (graine 12)');
    }
  });
}
