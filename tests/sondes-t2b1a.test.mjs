// Lot T2b-1a (docs/v2/s1/lot-t2b-1a.md) : les fumées de ses sondes.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import * as POUSSEE from '../tools/sondes/poussee-180.mjs';
import * as COEUR from '../tools/sondes/coeur-acte2-191.mjs';

const racine = fileURLToPath(new URL('..', import.meta.url)), noeud = args => spawnSync(process.execPath, args, { cwd: racine, encoding: 'utf8' });

test('fumée : tools/sondes/poussee-180.mjs (critères 180-1 et 180-2) — Premier contact, plan « assaut », graine 2 : sa Poussée du tic 1 920 fait cinq cellules, vers une épingle qu\'aucun passage libre n\'atteint ; le résumé compte à part les passages ouverts, et les refus des autres', async () => {
  const L = await POUSSEE.essayer('assaut', 2, { fin: 1921 }), [p] = L.filter(l => !l.bouche);
  assert.deepEqual([p.tic, p.ouvert, p.n, p.faites, p.avec.length, p.sans.length], [1920, false, 5, 5, 4, 4], JSON.stringify(p));
  assert.ok(L.filter(l => l.bouche).every(l => (l.code === 0) === (l.paye > 0)), 'un refus ne paie rien');
  const o = { graine: 1, tic: 1, ouvert: true, depart: 12, n: 15, faites: 14, avec: [3, 4, 0, 0], sans: [9, 9, 9, 3], loin: [2, 1] }, b = { bouche: true, code: 39, paye: 0 };
  const r = POUSSEE.resumer([o, { ...o, avec: [8, 8, 9, 9], loin: [0, 0] }, { ...o, faites: 0, n: 0 }, p, b, { ...b, code: 0, paye: 3 }]);
  assert.deepEqual([r.poussees, r.ouvertes, r.payees, r.cellules, r.loin], [4, 3, 2, 14, [2, 1]]);
  assert.deepEqual(r.gains[1], { s: 12, n: 2, mediane: 3, trois: 1, atteinte: 0 }); assert.equal(r.gains[2].atteinte, 1);
  assert.deepEqual(r.bouches, { essais: 2, payees: 1, codes: { 0: 1, 39: 1 } });
  assert.equal(noeud(['tools/sondes/poussee-180.mjs', 'assaut']).status, 2);
});
test('fumée : tools/sondes/coeur-acte2-191.mjs (191 a) joue une graine du Dédale avec et sans la règle, et compte les paires ; le relevé du rapport a ses cent paires, moins une', () => {
  const L = ['marche', 'fixe'].map(regle => COEUR.jouer('dedale', 1, regle, { duree: 300 }));
  assert.deepEqual(L.map(l => [l.lieu, l.regle, l.tic, l.etat]), [['dedale', 'marche', 300, 'enCours'], ['dedale', 'fixe', 300, 'enCours']]);
  const r = COEUR.resumer([{ ...L[0], avancement: 0.5 }, { ...L[1], avancement: 0.25, cause: 'plusDeCoeur' }]);
  assert.deepEqual([r.parties, r.marche.avancement, r.fixe.avancement, r.fixe.sansCoeur, r.mieux, r.moins], [1, 0.5, 0.25, 1, 0, 1]);
  assert.equal(noeud(['tools/sondes/coeur-acte2-191.mjs', 'eveil', '1-1']).status, 2);
  const releve = readFileSync(new URL('../docs/v2/s1/releves/191-coeur-acte2.jsonl', import.meta.url), 'utf8').trim().split('\n').map(l => JSON.parse(l)), S = releve.filter(l => l.resume);
  assert.equal(S.reduce((a, s) => a + s.parties, 0), 99);
  for (const s of S) assert.deepEqual(COEUR.resumer(releve.filter(l => !l.resume && l.lieu === s.lieu && l.variante === s.variante)), s, `${s.lieu}, ${s.variante}`);
});
