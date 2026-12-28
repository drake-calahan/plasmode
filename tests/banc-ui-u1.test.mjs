// Lot U1a du J3 (décisions 125 et 126) : le banc de captures de la passe d'interface, versé au dépôt sous
// tools/banc/ui-u1-captures.mjs depuis la copie de l'audit (travail/ui-u1/ui-u1-captures.mjs). Essai de fumée sous Node,
// sans navigateur (le banc lui-même tourne dans Chromium sans tête, par tools/conteneur.mjs, hors de npm test) : le module
// se charge ; ses options refusent un lieu ou un nombre mal écrits ; le nom d'une capture ; les deux expressions jouées
// dans la page (TEXTES, RELEVE) se lisent comme du JavaScript ; chevauchements() trouve les places qui se couvrent.
// Mutations qui doivent faire échouer l'essai : un LIEU inconnu accepté ; ARRET non entier accepté ; le relevé sans la
// taille de police ; deux rectangles qui se touchent par un bord comptés comme chevauchés.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const RACINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

test('fumée : tools/banc/ui-u1-captures.mjs (lot U1a) se charge, lit ses options, nomme ses captures et relève les seuils', async () => {
  const m = await import('../tools/banc/ui-u1-captures.mjs');
  assert.equal(typeof m.default, 'function', 'le script du banc (tools/conteneur.mjs l\'appelle avec son api)');
  assert.deepEqual([...m.LIEUX_BANC], ['eveil', 'detour', 'contact', 'lampe']);
  // les options
  const o = m.optionsBanc({ LIEU: 'lampe', SORTIE: 'docs/v2/j3/ui-u1/captures/avant', ARRET: '1900', MILIEU: '3150,3600' });
  assert.deepEqual([o.lieu, o.pc, o.numero, o.arret, o.milieu], ['lampe', false, 1, 1900, [3150, 3600]]);
  assert.equal(o.sortie, path.join(RACINE, 'docs/v2/j3/ui-u1/captures/avant'));
  const pc = m.optionsBanc({ PC: '1' });
  assert.deepEqual([pc.lieu, pc.pc, pc.numero, pc.arret, pc.milieu], ['detour', true, 31, null, null]);
  for (const env of [{ LIEU: 'dedale' }, { LIEU: 'Detour' }, { ARRET: '19.5' }, { ARRET: '-1' }, { NUMERO: 'x' }, { MILIEU: '3150,a' }]) {
    assert.throws(() => m.optionsBanc(env), Error, JSON.stringify(env));
  }
  // le nom d'une capture
  assert.equal(m.nomCapture('detour', 3, 'Les premières secondes'), 'detour-03-les-premieres-secondes.png');
  assert.equal(m.nomCapture('contact', 14, 'menace-Scalpel · 2:59'), 'contact-14-menace-scalpel-2-59.png');
  // les expressions jouées dans la page : du JavaScript qui se lit (elles ne tournent qu'au navigateur)
  for (const [nom, expr] of [['TEXTES', m.TEXTES], ['RELEVE', m.RELEVE]]) assert.doesNotThrow(() => new Function(`return ${expr}`), nom);
  assert.match(m.RELEVE, /fontSize/, 'le relevé lit la taille de police (125 e)');
  assert.match(m.RELEVE, /scrollWidth/, 'le relevé lit les textes coupés (127 a)');
  for (const role of ['objectif', 'menace', 'carnet', 'lentille', 'temps']) assert.ok(m.ROLES_PLACES.includes(role), role);
  // U1-5 et U1-8 : le panneau Économie et la légende de lentille sont des places du bandeau, relevées comme les autres
  for (const role of ['economie', 'legende']) assert.ok(m.ROLES_PLACES.includes(role), role);
  // (lot U1c, U1-9) la bulle de première rencontre est relevée comme une place : elle ne doit couvrir aucun panneau
  assert.ok(m.ROLES_PLACES.includes('bulle'), 'bulle');
  // les chevauchements : plus de 1 px dans chaque sens ; un bord commun n'en est pas un
  const R = [{ role: 'objectif', x: 8, y: 8, l: 262, h: 126 }, { role: 'menace', x: 8, y: 142, l: 262, h: 100 },
    { role: 'addition', x: 0, y: 0, l: 240, h: 40 }, { role: 'carnet', x: 129, y: 659, l: 566, h: 40 }, { role: 'lame', x: 655, y: 651, l: 56, h: 56 },
    { role: 'temps', x: 711, y: 651, l: 112, h: 56 }];
  assert.deepEqual(m.chevauchements(R), [['objectif', 'addition', 232, 32], ['carnet', 'lame', 40, 40]]);
  assert.deepEqual(m.chevauchements([{ role: 'a', x: 0, y: 0, l: 10, h: 10 }, { role: 'b', x: 10, y: 0, l: 10, h: 10 }]), []);
});
