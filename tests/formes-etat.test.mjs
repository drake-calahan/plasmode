// Cahier du jalon 2, § 0.8, décision 42 (e) : un objet de l'état de la logique ne commence pas par des champs x, y
// entiers. V8 range les objets par forme cachée (l'ordre et le type de leurs premiers champs) ; un objet de la logique qui
// commence comme les points de l'écran ({ x, y } entiers) partage leur forme, et chaque redessin de l'écran alloue alors
// (+192 octets par redessin constatés). La règle est écrite dans docs/v2/architecture.md ; cet essai la garde sur l'état
// vivant de parties du J2 (monde.etat, monde.etatJ2, l'état de chaque organisme), et l'essai d'allocation de l'écran
// (tests/ecran-allocations.test.mjs) reste dans npm test.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { avancer } from '../src/logique/monde.js';
import { sceneContact, sceneDuelMiroir, sceneReference, creerJoueurPrototype } from '../src/logique/scenes.js';
import { creerPartie, avancerPartie, mondeDe } from '../src/jeu/partie.js';
import { creerAutomate } from '../tools/automates/automates.mjs';
import { lireLieu } from '../tools/arene.mjs';
import { evenements } from '../src/jeu/partie.js';

/** Les objets (hors tableaux typés) atteints depuis `racines` dont les deux premiers champs sont x et y entiers. */
function fautifs(racines) {
  const vus = new Set(), r = [];
  const parcourir = (v, chemin) => {
    if (v === null || typeof v !== 'object' || ArrayBuffer.isView(v) || v instanceof ArrayBuffer || vus.has(v)) return;
    vus.add(v);
    if (!Array.isArray(v)) {
      const k = Object.keys(v);
      if (k[0] === 'x' && k[1] === 'y' && Number.isInteger(v.x) && Number.isInteger(v.y)) r.push(chemin);
    }
    for (const [c, w] of Object.entries(v)) parcourir(w, `${chemin}.${c}`);
  };
  for (const [nom, v] of racines) parcourir(v, nom);
  return r;
}
const racinesDe = monde => [['monde.etat', monde.etat], ['monde.etatJ2', monde.etatJ2],
  ...monde.organismes.slice(1).flatMap(o => [[`org${o.id}.etat`, o.etat], [`org${o.id}.etatJ2`, o.etatJ2]])];

test('décision 42 (e) : aucun objet de l\'état de la logique ne commence par des champs x, y entiers', () => {
  const mondes = [];
  { const { monde } = sceneContact({ graine: 2 }); for (let t = 0; t < 200; t++) avancer(monde); mondes.push(['contact', monde]); }
  { const { monde } = sceneDuelMiroir({ graine: 1 }); for (let t = 0; t < 200; t++) avancer(monde); mondes.push(['duelMiroir', monde]); }
  { const { monde, org } = sceneReference({ graine: 7 }), j = creerJoueurPrototype(monde, org); for (let t = 0; t < 300; t++) { j.tic(); avancer(monde); } mondes.push(['reference', monde]); }
  { const P = creerPartie(lireLieu('eveil'), { graine: 1 }), A = creerAutomate('eveil'); A.avant(P); for (let t = 0; t < 600; t++) { avancerPartie(P, 1, { auDela: true }); A.apres(P, evenements(P)); } mondes.push(['eveil', mondeDe(P)]); }
  for (const [nom, monde] of mondes) assert.deepEqual(fautifs(racinesDe(monde)), [], nom);
});

test('décision 42 (e) : la règle est écrite dans docs/v2/architecture.md', () => {
  const doc = readFileSync(new URL('../docs/v2/architecture.md', import.meta.url), 'utf8');
  assert.match(doc, /formes? cachées?/i, 'la notion de forme cachée');
  assert.match(doc, /ne commence pas par des champs `?x`?, `?y`? entiers/, 'la règle');
  assert.match(doc, /ecran-allocations\.test\.mjs/, 'l\'essai de l\'écran nommé');
});

test('décision 42 (e) : l\'essai détecte un objet fautif (contrôle de l\'essai)', () => {
  assert.deepEqual(fautifs([['r', { a: { x: 3, y: 4, n: 1 }, b: { n: 1, x: 3, y: 4 }, c: { x: 0.5, y: 1 } }]]), ['r.a']);
});
