// Cahier du jalon 2, § 3.10.8 et J2-12 (a, b, c ; lot R, tâche 1) : la règle d'Azur (souche 2).
// - Une cellule libre ne naît pour Azur que si ses voisines d'Azur, lues dans l'ordre E, SE, S, SO, O, NO, N, NE et en
//   cercle, forment un seul arc non vide (cas dessinés : deux arcs refusés, un arc accepté).
// - Une naissance qui toucherait deux corps d'Azur est refusée : Azur ne relie jamais un fragment délié.
// - La règle passe par le point d'appel naissancePermise de croissance.js ; une autre souche n'y est pas soumise.
// - Aucune Boucle sur la scène reference jouée par Azur seule (option souche : 2), graine 1, 600 tics.
// - Pouls de 6 s ; décision de la rivale o au tic ≡ 2o (mod 10).
import test from 'node:test';
import assert from 'node:assert/strict';
import { creerMonde, avancer } from '../src/logique/monde.js';
import { installerRegles } from '../src/logique/regles.js';
import { creerCorps, naitre } from '../src/logique/corps.js';
import { estNeutre } from '../src/logique/appels.js';
import { sceneReference, creerJoueurPrototype } from '../src/logique/scenes.js';
import { lireStructures } from '../src/logique/structures/index.js';
import { SOUCHE_AZUR, naissanceAzur, arcsAzur } from '../src/logique/rivales/azur.js';
import { DONNEES_RIVALES } from '../src/logique/rivales/donnees.js';

// une petite maille, deux organismes : 1 le joueur (souche 1), 2 Azur (souche 2)
function petite() {
  const monde = creerMonde({ largeur: 12, hauteur: 12, graine: 1 });
  installerRegles(monde, { structures: false });
  const joueur = creerCorps(monde, { nom: 'joueur', joueur: true }), azur = creerCorps(monde, { nom: 'azur' });
  azur.etatJ2.souche = SOUCHE_AZUR;
  return { monde, joueur, azur };
}
// (dx, dy) des voisines par nom
const V = { E: [1, 0], SE: [1, 1], S: [0, 1], SO: [-1, 1], O: [-1, 0], NO: [-1, -1], N: [0, -1], NE: [1, -1] };
function poser(monde, org, cx, cy, noms) {
  for (const n of noms) { const [dx, dy] = V[n]; if (!naitre(monde, org, (cy + dy) * monde.L + cx + dx, 1)) throw new Error(`(${n}) non libre`); }
  return cy * monde.L + cx;
}

test('azur : la souche et les poids de la règle (§ 3.10.8)', () => {
  assert.equal(SOUCHE_AZUR, 2);
  const A = DONNEES_RIVALES.azur;
  assert.deepEqual([A.poids.voracite, A.poids.expansion, A.poids.prudence, A.poids.rancune, A.poids.flair], [1.0, 1.2, 0.6, 0.8, 0.8]);
  assert.equal(A.periode, 60, 'battement de 6 s');
});

test('azur : cas dessinés de l\'anneau — un arc accepté, deux arcs refusés, aucun voisin refusé', () => {
  const cas = [
    [['E'], 1, true], [['E', 'SE'], 1, true], [['E', 'SE', 'S', 'SO'], 1, true], [['NE', 'E'], 1, true],
    [['N', 'NE', 'E'], 1, true], [['NO', 'N', 'NE', 'E', 'SE', 'S', 'SO'], 1, true],
    [['E', 'O'], 2, false], [['N', 'E'], 2, false], [['N', 'S'], 2, false], [['NE', 'SE'], 2, false],
    [['E', 'S', 'O', 'N'], 4, false], [['E', 'SE', 'O'], 2, false], [[], 0, false],
  ];
  for (const [noms, arcs, permis] of cas) {
    const { monde, azur } = petite();
    const i = poser(monde, azur, 5, 5, noms);
    assert.equal(arcsAzur(monde, azur.id, i), arcs, `arcs de ${noms.join(',') || 'rien'}`);
    assert.equal(naissanceAzur(monde, azur.id, i), permis, `naissance avec ${noms.join(',') || 'rien'}`);
  }
});

test('azur : seules les voisines d\'Azur comptent ; une autre souche n\'est pas soumise à la règle', () => {
  // E à Azur, O au joueur : un seul arc d'Azur → permis
  const { monde, joueur, azur } = petite();
  poser(monde, azur, 5, 5, ['E']); const i = poser(monde, joueur, 5, 5, ['O']);
  assert.equal(naissanceAzur(monde, azur.id, i), true);
  // le joueur, deux arcs de ses voisines : permis (la règle n'est pas la sienne)
  const p = petite(); const j = poser(p.monde, p.joueur, 5, 5, ['E', 'O']);
  assert.equal(naissanceAzur(p.monde, p.joueur.id, j), true);
});

test('azur : une naissance qui toucherait deux corps d\'Azur est refusée (jamais de lien entre deux fragments)', () => {
  const { monde, azur } = petite();
  // E et SE forment un seul arc, mais appartiennent à deux corps (état fabriqué : étiquettes de corps distinctes)
  const i = poser(monde, azur, 5, 5, ['E', 'SE']);
  const L = monde.L;
  monde.corps[5 * L + 6] = 1; monde.corps[6 * L + 6] = 2;
  assert.equal(arcsAzur(monde, azur.id, i), 1);
  assert.equal(naissanceAzur(monde, azur.id, i), false);
  monde.corps[6 * L + 6] = 1;
  assert.equal(naissanceAzur(monde, azur.id, i), true, 'même corps : permis');
});

test('azur : la règle est posée au point d\'appel naissancePermise de croissance.js', () => {
  const { monde } = petite();
  assert.equal(estNeutre(monde, 'naissancePermise'), false);
  // le point refuse la naissance à deux arcs d'Azur
  const azur = monde.organismes[2];
  const i = poser(monde, azur, 5, 5, ['E', 'O']);
  assert.equal(monde.appels.naissancePermise(monde, azur.id, i), false);
});

test('azur : la croissance ne fait jamais naître une cellule d\'Azur à deux arcs (scène reference, souche 2, graine 1, 600 tics)', () => {
  const { monde, org } = sceneReference({ graine: 1, souche: 2 });
  const j = creerJoueurPrototype(monde, org);
  const L = monde.L, avant = new Uint8Array(monde.N), s = [];
  let naissances = 0, boucles = 0;
  for (let t = 0; t < 600; t++) {
    for (let i = 0; i < monde.N; i++) avant[i] = monde.proprio[i] === org.id ? 1 : 0;
    j.tic(); avancer(monde);
    // chaque cellule née ce tic avait, dans l'état d'avant le tic, un seul arc de voisines d'Azur
    for (let i = 0; i < monde.N; i++) {
      if (avant[i] === 1 || monde.proprio[i] !== org.id) continue;
      naissances++;
      const ordre = [1, L + 1, L, L - 1, -1, -L - 1, -L, -L + 1];
      let arcs = 0;
      for (let d = 0; d < 8; d++) { const a = avant[i + ordre[d]], b = avant[i + ordre[(d + 7) % 8]]; if (a === 1 && b === 0) arcs++; }
      assert.ok(arcs === 1 || (arcs === 0 && avant[i + 1] === 1), `tic ${monde.tic} : cellule (${i % L}, ${(i / L) | 0}) née avec ${arcs} arcs`);
    }
    const n = lireStructures(monde, org, s);
    for (let k = 0; k < n; k++) if (s[k].type === 'boucle') boucles++;
  }
  assert.ok(naissances > 20, `des naissances (${naissances})`);
  assert.equal(boucles, 0, 'aucune Boucle à aucune passe');
});

test('azur : pouls de 6 s (le battement de la souche, periodePouls)', () => {
  const { azur } = petite();
  assert.equal(DONNEES_RIVALES.azur.periode, 60);
  assert.equal(azur.P.periodePouls, DONNEES_RIVALES.azur.periode);
});
