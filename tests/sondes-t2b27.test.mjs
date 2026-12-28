// Tâches T2b-26, T2b-27 et T2b-29 (docs/v2/s1/lot-t2b-20.md, §§ 17 à 19) : leurs bornes relues dans les relevés.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const racine = fileURLToPath(new URL('..', import.meta.url)), releve = nom => readFileSync(new URL(`../docs/v2/s1/releves/${nom}.jsonl`, import.meta.url), 'utf8').trim().split('\n').map(x => JSON.parse(x));
// la table, son compte, et ce qui SURVIT sur la tête réunie, à reprendre (§ 20) : aucune de plus
const TABLES = [['t2b26', 25, ['D1', 'D2', 'D3']], ['t2b27', 20, ['A5', 'E2']], ['t2b29', 19, []]];
// les touchers d'une règle, et ceux que le jeu refuse ; `vrais` : le doigt est tombé sur le flocon ou sur ton corps
const refus = (regle, f) => { const c = { n: 0, faux: 0, vrais: 0 }; for (const l of releve('t2b27-sol')) if (l.regle === regle && f(l)) { c.n += l.n; for (const [k, n] of Object.entries(l.juge)) if (k.includes('refus')) c[k.includes('sur lui') ? 'vrais' : 'faux'] += n; } return c; };

test('fumée : les mutations de T2b-26, T2b-27 et T2b-29, chaque motif une fois, chaque texte muté se lit ; les relevés les donnent prises, sauf cinq, nommées', () => {
  for (const [nom, n, survivent] of TABLES) {
    const r = spawnSync(process.execPath, [`tools/sondes/mutations-${nom}.mjs`, racine, '--verifier', '--json'], { cwd: racine, encoding: 'utf8' }); assert.equal(r.status, 0, r.stdout + r.stderr);
    const l = r.stdout.trim().split('\n').map(x => JSON.parse(x)), R = releve(`${nom}-mutations`); assert.equal(l.length, n, nom); assert.ok(l.every(m => m.motifs === 1 && m.compile === true), nom);
    assert.deepEqual(R.filter(m => m.prise !== true).map(m => m.id), survivent, `${nom} : ce qui survit`); assert.deepEqual(R.map(m => m.id).sort(), l.map(m => m.id).sort(), nom);
  }
});
test('272 c et 274 c : près de ton corps, d\'un cœur, d\'un site ou d\'une colonie, aux trois tailles et dans les six lieux, aucun Appel refusé que le doigt n\'ait posé sur le flocon ou sur ton corps', () => {
  for (const a of ['corps', 'lieux']) for (const largeur of [390, 360, 412]) for (const lieu of ['eveil', 'detour', 'contact', 'lampe', 'dedale', 'carmin']) {
    const c = refus('apres', l => l.a_cote === a && l.largeur === largeur && l.lieu === lieu); assert.ok(c.n > 100, `${a} ${largeur} ${lieu}`); assert.equal(c.faux, 0, `${a} ${largeur} ${lieu}`);
  }
  assert.deepEqual(refus('apres', l => l.a_cote === 'corps' && l.ecart === 0), { n: 29388, faux: 0, vrais: 0 }); const v = refus('avant 710cc843', l => l.a_cote === 'corps' && l.ecart === 0); assert.equal(v.n, 29390); assert.equal(v.faux + v.vrais, 7547 + 161, 'dont 161 par [Appel] d\'une colonie');
});
test('J1-19, les vrais événements de l\'Éveil, au doigt et à la souris : les commandes attendues, aucune erreur', () => {
  const L = releve('t2b27-j119'); assert.equal(L.length, 3); for (const l of L) { assert.deepEqual(l.gestes.slice(0, 6).map(g => g.commandes), [1, 1, 1, 1, 0, 0], `${l.main} ${l.taille}`); assert.deepEqual(l.erreurs, []); }
});
test('allocations, machine calme, ordre A B B A contre v2 : la tête n\'alloue pas plus par image, à un octet près, et reste sous les seuils', () => {
  const L = releve('t2b27-allocations'); assert.ok(L.length >= 72); for (const l of L) assert.ok(l.octets < l.seuil && l.ramassages === 0, JSON.stringify(l));
  for (const b of L.filter(l => l.q[0] === 'B')) { const a = L.filter(l => l.q[0] === 'A' && l.nom === b.nom && l.debut === b.debut); assert.ok(b.octets <= Math.max(...a.map(l => l.octets)) + 1, JSON.stringify(b)); }
});
