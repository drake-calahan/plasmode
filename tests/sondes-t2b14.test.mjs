// Lot T2b-14 (docs/v2/s1/lot-t2b-14.md) : ses relevés relus, ceux qui agissent et ceux qui attendent à part (213 a) ; la sonde refuse un mauvais usage.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const releve = f => readFileSync(new URL(`../docs/v2/s1/releves/t2b14-${f}.jsonl`, import.meta.url), 'utf8').trim().split('\n').map(l => JSON.parse(l)), attend = r => /attendre/.test(r.plan ?? r.joueur), somme = (L, f) => L.reduce((n, r) => n + f(r), 0);

test('relevé des aperçus : vingt graines par joueur, les mêmes aperçus avant et après ; l\'étiquette couvrait un mot, elle n\'en couvre plus', () => {
  const R = releve('apercus'); assert.equal(R.length, 160);
  for (const [qui, n, avant] of [[false, 1666, [447, 492, 526]], [true, 138, [4, 16, 14]]]) for (const [k, t] of ['1400x966', '823x707', '390x844'].entries()) {
    const de = q => R.filter(r => r.forme === q && attend(r) === qui).map(r => r.tailles[t]); for (const q of ['avant', 'apres']) assert.equal(somme(de(q), c => c.images), n, `${q}, ${t}`);
    assert.equal(somme(de('avant'), c => c.touches), avant[k], t); assert.equal(somme(de('apres'), c => c.touches + c.fleches), 0, t);
  }
});

test('relevé des lignes et des bulles : quarante graines par joueur ; après une vraie coupe, plus un « Pas de coupe » ; une bulle vient trois fois au plus, et n\'est fausse que le dixième de seconde d\'une couture', () => {
  const R = releve('lignes'); assert.equal(R.length, 16); const apres = R.filter(r => r.forme === 'apres'), pres = q => R.filter(r => r.forme === q).flatMap(r => Object.entries(r.pres));
  assert.equal(somme(pres('avant'), ([, n]) => n), 11); assert.equal(somme(pres('apres'), ([, n]) => n), 11); assert.ok(pres('apres').every(([d]) => /^Pas d'autre coupe/.test(d)), JSON.stringify(pres('apres')));
  for (const r of apres) for (const [v, B] of Object.entries(r.bulles)) for (const [id, b] of Object.entries(B)) { assert.ok(b.plus <= 3, `${r.joueur}, × ${v}, ${id}`); assert.ok(b.fausses <= (id === 'delie' ? 8 : 0), `${r.joueur}, × ${v}, ${id} : ${b.fausses}`); }
});

test('relevé de la vérité : aucune phrase de coupe fausse, chez ceux qui agissent ni chez celui qui attend ; toutes les mutations du lot prises', () => {
  const V = releve('verite'); for (const [qui, parties, relues] of [[false, 40, 711], [true, 10, 72]]) { const L = V.filter(r => attend(r) === qui); assert.deepEqual([L.length, somme(L, r => r.relues), somme(L, r => r.faux.length)], [parties, relues, 0]); }
  const M = releve('mutations'); assert.equal(M.filter(m => m.lot === 't2b14' && m.prise && !m.invalide).length, 44); assert.deepEqual(M.filter(m => !m.prise).map(m => `${m.lot} ${m.id}`).sort(), ['162 E13', 's2e F33', 't2b1c U2']);
});

test('fumée : tools/sondes/ecran-t2b14.mjs — usage refusé', () => {
  assert.equal(spawnSync(process.execPath, ['tools/sondes/ecran-t2b14.mjs', 'apercu', 'trancher'], { cwd: fileURLToPath(new URL('..', import.meta.url)) }).status, 2);
});
