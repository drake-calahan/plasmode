// Lot C0 du J4 (cahier du J4, § 7.3 rang 3, § 3.19 point 2, J4-14 point de départ ; décisions 7 et 8 du § 0.5) : les
// parties pures de tools/cout-c0.mjs, l'outil de la référence de coût à K = 3. Aucune durée n'est mesurée ici (§ 8,
// règle 6) : seulement
//   - la part q des cellules du réseau D ≥ 100 (base du lot O4 : V_M, les sommets des arêtes de D ≥ 100 du graphe de
//     transport de l'organisme, § 3.8.1), sur une scène dont on pose les conductances à la main ;
//   - la sonde de la copie jetable (instrumenterTransport) : trois points de mesure dans transporterOrganisme (début et fin
//     de la boucle des nutriments, résolution), posés une fois chacun, ou un refus si le source a changé ;
//   - l'ordre entrelacé des réglages (chaque réglage une fois par essai, l'ordre tourne et s'inverse d'un essai à l'autre) ;
//   - le résumé d'une série (médiane, plus petit, plus grand, écart rapporté à la médiane).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { sceneGrandCorps } from '../src/logique/scenes.js';
import { partReseauM, instrumenterTransport, ordreEntrelace, resumer, SEUIL_RESEAU_M } from '../tools/cout-c0.mjs';

test('C0 : la part q compte les sommets des arêtes de D ≥ 100 de l\'organisme, sur ses seules cellules', () => {
  assert.equal(SEUIL_RESEAU_M, 100, 'le seuil du § 3.8.1 (revision3 § 9 : M, g = 0 si D < 100)');
  const { monde, org } = sceneGrandCorps({ graine: 1, cellules: 5000, K: 3 });
  const D = monde.D, L = monde.L;
  for (let e = 0; e < D.length; e++) D[e] = Math.min(D[e], 50);
  assert.deepEqual(partReseauM(monde, org), { cellules: 5000, sommets: 0, aretes: 0, q: 0 });
  const c = 50 * L + 50;
  D[4 * c + 0] = 100;                  // arête vers l'est du centre : au seuil, comptée
  D[4 * (c + L) + 0] = 99.99;          // sous le seuil : ignorée
  D[4 * (c + 2 * L) + 1] = 400;        // arête vers le sud de (50, 52) : comptée
  const r = partReseauM(monde, org);
  assert.equal(r.aretes, 2);
  assert.equal(r.sommets, 4, 'quatre sommets distincts');
  assert.equal(r.q, 4 / 5000);
  // une arête qui touche un mur (hors de l'organisme) ne compte pas
  let bord = -1;
  for (let i = 0; i < monde.N && bord < 0; i++) if (monde.proprio[i] === org.id && monde.mur[i + 1] === 1) bord = i;
  assert.ok(bord >= 0);
  D[4 * bord + 0] = 500;
  assert.equal(partReseauM(monde, org).aretes, 2, 'l\'arête vers un mur n\'est pas du graphe de transport');
  // deux arêtes qui partagent un sommet : trois sommets
  D[4 * (c + 1) + 0] = 120;
  assert.deepEqual([partReseauM(monde, org).aretes, partReseauM(monde, org).sommets], [3, 5]);
});

test('C0 : la sonde pose trois points de mesure dans transporterOrganisme, une fois chacun, ou refuse', () => {
  const source = readFileSync(new URL('../src/logique/transport.js', import.meta.url), 'utf8');
  const sonde = instrumenterTransport(source);
  assert.notEqual(sonde, source);
  for (const marque of ['__c0.boucle(k,', '__c0.resolution(k,', 'const __c0a = performance.now()']) {
    assert.equal(sonde.split(marque).length - 1, 1, `« ${marque} » une fois`);
  }
  // hors des trois points, le source est inchangé : retirer les ajouts rend le source
  assert.equal(sonde.replace(/\n {4}const __c0a = performance\.now\(\);/, '')
    .replace(/\n {4}globalThis\.__c0 && globalThis\.__c0\.boucle\(k, performance\.now\(\) - __c0a\);/, '')
    .replace(/\{ const __c0s = performance\.now\(\), __c0i = (gradientConjugue\([^;]*\)); iterations \+= __c0i; globalThis\.__c0 && globalThis\.__c0\.resolution\(k, performance\.now\(\) - __c0s, __c0i\); \}/, 'iterations += $1;'), source);
  // un source dont un point d'ancrage manque ou se répète : refus
  assert.throws(() => instrumenterTransport(source.replace('iterations += gradientConjugue(', 'iterations = iterations + gradientConjugue(')), /ancrage/);
  assert.throws(() => instrumenterTransport(source + '\n// iterations += gradientConjugue(T, n, nE, P, extrap ? x0 : x);\n'), /ancrage/);
  assert.throws(() => instrumenterTransport(source.replace('  E.iterations = iterations; E.reduction = reduction;', '  E.iterations = iterations;\n  E.reduction = reduction;')), /ancrage/);
  // une sonde déjà posée n'est pas posée deux fois
  assert.throws(() => instrumenterTransport(sonde), /déjà/);
});

test('C0 : l\'ordre entrelacé passe chaque réglage une fois par essai, tourne et s\'inverse', () => {
  const R = ['a', 'b', 'c'];
  const ordres = [0, 1, 2, 3].map(r => ordreEntrelace(R, r));
  for (const o of ordres) assert.deepEqual([...o].sort(), R);
  assert.deepEqual(ordres[0], ['a', 'b', 'c']);
  assert.deepEqual(ordres[1], ['a', 'c', 'b'], 'essai impair : l\'ordre tourné d\'un cran, puis inversé');
  assert.deepEqual(ordres[2], ['c', 'a', 'b']);
  assert.notDeepEqual(ordres[0], ordres[2]);
  // sur 2·|R| essais, chaque réglage passe à chaque rang
  const rangs = new Map(R.map(x => [x, new Set()]));
  for (let r = 0; r < 2 * R.length; r++) ordreEntrelace(R, r).forEach((x, i) => rangs.get(x).add(i));
  for (const x of R) assert.equal(rangs.get(x).size, R.length, `${x} à chaque rang`);
});

test('C0 : le résumé d\'une série donne médiane, plus petit, plus grand et écart rapporté à la médiane', () => {
  assert.deepEqual(resumer([3, 1, 2, 5, 4]), { n: 5, mediane: 3, min: 1, max: 5, ecart: 4 / 3 });
  assert.deepEqual(resumer([2, 4]), { n: 2, mediane: 3, min: 2, max: 4, ecart: 2 / 3 });
  assert.throws(() => resumer([]), /vide/);
});
