// Le harnais des moteurs (J1-05a, cahier § 3.2) : sans API Node ni API de navigateur, il rejoue un lieu reçu en objet
// (graine, scripté d'Éveil) et rend l'empreinte de chaque seconde, aux deux chargements du lieu. Version courte ici ; la
// version entière (graines 1 à 3, 4 800 tics, 5 environnements) tourne dans .github/workflows/moteurs.yml.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { rejouer, harnais } from '../tools/moteurs/harnais.js';
import { comparer } from '../tools/moteurs/node.mjs';

const lieu = () => JSON.parse(readFileSync(new URL('../src/logique/lieux/eveil.json', import.meta.url), 'utf8'));

test('moteurs : le harnais ne touche à aucune API de Node ni du navigateur', () => {
  const source = readFileSync(new URL('../tools/moteurs/harnais.js', import.meta.url), 'utf8').replace(/\/\/.*$/gm, '');
  for (const mot of ['process', 'require(', 'node:', 'window', 'document', 'globalThis', 'performance', 'fetch(', 'Date']) {
    assert.ok(!source.includes(mot), `harnais.js contient « ${mot} »`);
  }
});

test('moteurs : une seconde par empreinte, les deux chargements du lieu identiques, et le lieu reçu intact', () => {
  const L = lieu(), avant = JSON.stringify(L);
  const r = rejouer(L, { graine: 1, tics: 120 });
  assert.equal(r.empreintes.length, 12);
  assert.ok(r.empreintes.every(Number.isInteger));
  assert.equal(r.chargementsIdentiques, true);
  assert.equal(JSON.stringify(L), avant);
  const h = harnais(L, { graines: [1, 2], tics: 60 });
  assert.equal(h.parties.length, 2);
  assert.notDeepEqual(h.parties[0].empreintes, h.parties[1].empreintes);
});

test('moteurs : la comparaison des environnements relève la première seconde qui diffère', () => {
  const a = { environnement: 'a', parties: [{ graine: 1, empreintes: [1, 2, 3], chargementsIdentiques: true }] };
  const b = { environnement: 'b', parties: [{ graine: 1, empreintes: [1, 2, 3], chargementsIdentiques: true }] };
  const c = { environnement: 'c', parties: [{ graine: 1, empreintes: [1, 5, 3], chargementsIdentiques: true }] };
  assert.deepEqual(comparer([a, b]).ecarts, []);
  const r = comparer([a, b, c]);
  assert.equal(r.identiques, false);
  assert.deepEqual(r.ecarts, [{ environnement: 'c', graine: 1, seconde: 1, attendu: 2, trouve: 5 }]);
});

test('moteurs : le workflow joue Node à la version de verification.yml et à la majeure paire suivante (arbitrage 6 du directeur sur le lot A)', () => {
  const lire = f => readFileSync(new URL(`../.github/workflows/${f}`, import.meta.url), 'utf8');
  const v = Number(/node-version:\s*(\d+)/.exec(lire('verification.yml'))[1]);
  const matrice = /node:\s*\[([^\]]*)\]/.exec(lire('moteurs.yml'))[1].split(',').map(Number);
  assert.equal(v % 2, 0, `verification.yml joue une majeure paire (${v})`);
  assert.deepEqual(matrice, [v, v + 2]);
  assert.ok(lire('moteurs.yml').includes(`moteurs-node${v + 2}.json`), 'la comparaison lit le résultat de la majeure suivante');
});
