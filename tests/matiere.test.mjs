// Test 2 du cahier des charges : la matière de chaque nutriment (sol + corps + brûlé − apporté) ne change pas, à
// 1e-12 près en valeur relative, à CHAQUE tic, avec la tolérance de production du solveur (1e-3, rapportée à ce qui change).
// Cahier du jalon 1, § 7.3, tâche 8 : l'invariant par nutriment, sol + tissu + stocks + réserves + chantiers + trésors
// + brûlé − apporté (convois, spores, vaisseaux et sorti n'existent pas encore), à 1e-12 en relatif à chaque tic (1e-9
// avant ; écart mesuré au plus 2,6e-15 sur ces parties). L'identité du transport, le recalcul de chaque ligne et les
// mutations qui doivent faire échouer ces tests sont dans tests/lignes.test.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { avancer, soumettre, matiere } from '../src/logique/monde.js';
import { poserGisement } from '../src/logique/sol.js';
import { celluleCoeur } from '../src/logique/coeur.js';
import { reference, mondeAleatoire, jouerAuHasard } from './aides.mjs';

const TOLERANCE = 1e-12;
function ecartRelatif(monde, k, depart) { return Math.abs(matiere(monde, k) - depart) / Math.abs(depart); }

test('matière : partie de référence, 3 000 tics, avec intentions (joueur scripté) et coupes', () => {
  const { monde, org, joueur } = reference();
  assert.equal(monde.organismes[1].P.tolerance, 1e-3, 'tolérance de production du solveur');
  assert.equal(monde.organismes[1].P.preconditionneur, 1, 'préconditionneur de production du solveur (DIC)');
  const depart = matiere(monde, 0);
  let pire = 0, coupes = 0, intentions = 0;
  for (let t = 0; t < 3000; t++) {
    joueur.tic();
    // une coupe à travers le corps, près du cœur, toutes les 50 s (à partir de 100 s)
    if (t >= 1000 && t % 500 === 0) {
      const c = celluleCoeur(org), L = monde.L, x = c % L, y = (c / L) | 0;
      soumettre(monde, { type: 'couper', org: org.id, x0: x - 6, y0: y + 3, x1: x + 6, y1: y + 5 }); coupes++;
    }
    const avant = org.n;
    avancer(monde);
    if (monde.journal.length && monde.journal.at(-1).tic === monde.tic - 1 && monde.journal.at(-1).type === 'viser') intentions++;
    const e = ecartRelatif(monde, 0, depart); if (e > pire) pire = e;
    assert.ok(e <= TOLERANCE, `tic ${monde.tic} : écart relatif ${e} (cellules ${avant} → ${org.n})`);
  }
  assert.ok(coupes >= 4 && intentions >= 5, `la partie a bien eu des coupes (${coupes}) et des intentions (${intentions})`);
  assert.ok(org.n > 150, `le corps a grandi (${org.n} cellules)`);
  assert.ok(org.etat.cumul.detritus[0] > 0, 'les coupes ont laissé de la matière au sol');
  assert.ok(org.etat.coeurs.length > 0 && org.etat.coeurs[0].tresor[0] > 0, 'le cœur a rempli le trésor');
});

test('matière : parties à graine, deux organismes, deux nutriments, commandes tirées au sort (y compris invalides)', () => {
  for (const graine of [1, 2, 3]) {
    const { monde, alea, orgs } = mondeAleatoire(graine);
    const depart = [matiere(monde, 0), matiere(monde, 1)];
    let pire = [0, 0];
    jouerAuHasard(monde, alea, 1200, t => {
      for (let k = 0; k < 2; k++) {
        const e = ecartRelatif(monde, k, depart[k]); if (e > pire[k]) pire[k] = e;
        assert.ok(e <= TOLERANCE, `graine ${graine}, tic ${monde.tic}, nutriment ${k} : écart relatif ${e}`);
      }
      // un apport du lieu en cours de partie passe par monde.apporte
      if (t === 600) poserGisement(monde, { k: 1, x: 10, y: 10, rayon: 2, quantite: 30, richesse: 1.5, odorat: 3 });
    });
    assert.ok(monde.apporte[1] > 0, 'l\'apport a été compté');
    assert.ok(orgs.every(o => o.etat.nees > 13), `graine ${graine} : les deux corps ont poussé (${orgs.map(o => o.etat.nees)})`);
    const b = orgs[1].etat.cumul;
    assert.ok(b.perissable[1] > 0 && b.pompe[0] > 0, 'le périssable et la pompe ont joué');
  }
});

test('matière : la nourriture disparaît (retirée par le lieu), le corps se digère et se rétracte', () => {
  const { monde, org, joueur } = reference();
  const depart = matiere(monde, 0);
  for (let t = 0; t < 2400; t++) { joueur.tic(); avancer(monde); }
  // le lieu reprend toute la nourriture du sol : c'est un apport négatif
  const sol = monde.reserve[0]; let retire = 0;
  for (let i = 0; i < monde.N; i++) { retire += sol[i]; sol[i] = 0; }
  monde.apporte[0] -= retire;
  assert.ok(ecartRelatif(monde, 0, depart) <= TOLERANCE);
  const n0 = org.n;
  for (let t = 0; t < 3000; t++) {
    avancer(monde);
    assert.ok(ecartRelatif(monde, 0, depart) <= TOLERANCE, `tic ${monde.tic}`);
  }
  assert.ok(org.etat.cumul.faim[0] > 0, 'l\'autodigestion a brûlé du tissu');
  assert.ok(org.n < n0 / 2, `le corps s'est rétracté (${n0} → ${org.n} cellules)`);
});
