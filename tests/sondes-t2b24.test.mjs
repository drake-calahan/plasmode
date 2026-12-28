// Tâche T2b-24 (la suite de la décision 254 b 3, docs/v2/s1/lot-t2b-20.md, § 15) : les fumées de ses sondes, et ses bornes relues dans ses relevés.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { mesurer as bras, resumer as resumerBras } from '../tools/sondes/bon-bras-254.mjs';
import { mesurer as sol, resumer as resumerSol } from '../tools/sondes/sol-260.mjs';

const racine = fileURLToPath(new URL('..', import.meta.url)), noeud = args => spawnSync(process.execPath, args, { cwd: racine, encoding: 'utf8' });
const releve = nom => readFileSync(new URL(`../docs/v2/s1/releves/${nom}.jsonl`, import.meta.url), 'utf8').trim().split('\n').map(x => JSON.parse(x)), COMPTES = { F: 11, E: 6, L: 16, H: 4 }, REGLES = ['v2 c2914b36', 'avant b28e2ff4', 'apres'];
// les comptes d'une règle à cet écart, les cinq lieux ensemble
const total = (regle, ecart) => { const c = { n: 0 }; for (const l of releve('t2b24-bras')) if (l.regle === regle && l.ecart === ecart) { c.n += l.n; for (const [k, n] of Object.entries(l.compte)) c[k] = (c[k] ?? 0) + n; } return c; };
const sans = c => (c['apercu sans structure'] ?? 0) + (c['apercu sans branche'] ?? 0), loin = (c, d) => Object.entries(c).reduce((a, [k, n]) => { const m = k.match(/^apercu a (\d+) /); return a + (m !== null && +m[1] >= d ? n : 0); }, 0);

test('fumée : tools/sondes/mutations-t2b24.mjs porte les formes sous le doigt (F), ce qu\'une forme emporte (E), qui le demande (L), et les lignes d\'une bulle (H) ; chaque motif une fois, chaque texte muté se lit ; le relevé les donne toutes prises', () => {
  const r = noeud(['tools/sondes/mutations-t2b24.mjs', racine, '--verifier', '--json']); assert.equal(r.status, 0, r.stdout + r.stderr);
  const l = r.stdout.trim().split('\n').map(x => JSON.parse(x)), ids = l.map(m => m.id), par = {}; for (const id of ids) par[id[0]] = (par[id[0]] ?? 0) + 1;
  assert.deepEqual(par, COMPTES); assert.equal(new Set(ids).size, ids.length); assert.ok(l.every(m => m.motifs === 1 && m.compile === true), JSON.stringify(l.filter(m => m.motifs !== 1 || !m.compile)));
  assert.equal(noeud(['tools/sondes/mutations-t2b24.mjs', racine]).status, 2, 'le dépôt lui-même est refusé');
  const R = releve('t2b24-mutations'); assert.deepEqual(R.filter(m => m.prise !== true).map(m => m.id), [], 'aucune ne survit'); assert.deepEqual(new Set(R.map(m => m.id)), new Set(ids));
});
test('fumée : bon-bras-254.mjs touche ton corps relié et relit dans la règle ce que [Rétracter] rendrait ; sol-260.mjs --corps touche le sol à côté d\'une forme et d\'un bras', () => {
  const r = resumerBras([bras('assaut', 4471, { fin: 1200, pas: 200, par: 4 })])['apres tout 0'], dits = Object.entries(r).filter(([k]) => k.startsWith('dit ')).reduce((a, [, n]) => a + n, 0);
  assert.ok(r.n >= 20, JSON.stringify(r)); assert.equal(dits, r.n); assert.ok(r.apercu > 0); assert.equal(sans(r), 0); assert.equal(r['apercu refus'], undefined, 'la règle rend ce que l\'aperçu montre');
  const s = resumerSol([sol('assaut', 4461, { fin: 1800, pas: 200, ecarts: [0], corps: true })]); for (const g of ['forme', 'bras']) assert.ok(Object.keys(s).some(k => k.startsWith(`${g} `)), JSON.stringify(Object.keys(s))); for (const [k, q] of Object.entries(s)) assert.equal(q.coups.reduce((x, y) => x + y, 0), q.n, k);
});
test('la borne au centre : dans cinq lieux, aucun aperçu de [Rétracter] sans la cellule touchée ; avant, 140 ; la loupe ne s\'ouvre pas davantage', () => {
  const [v2, avant, apres] = REGLES.map(r => total(r, 0)); for (const c of [v2, avant, apres]) assert.equal(c.n, 6912);
  assert.equal(sans(apres), 0); assert.ok(apres.apercu >= 3000); assert.ok(sans(avant) >= 140 && sans(v2) >= 140, `${sans(avant)}, ${sans(v2)}`);
  assert.ok(apres['dit loupe'] <= 1.05 * avant['dit loupe'], `${apres['dit loupe']} loupes, ${avant['dit loupe']} avant`);
  // la fiche d'une forme que la cellule touchée ne porte pas : la forme emporte alors la cellule, et n'est jamais à plus d'une cellule
  assert.deepEqual(Object.keys(apres).filter(k => /^forme a /.test(k)), ['forme a 1']); assert.equal(apres['muette structure'] ?? 0, 0);
});
test('la borne à 4 px, manquée de cinq et acceptée : cinq aperçus sur 3 283 montrent une cellule à deux cellules de la touchée, aucun plus loin ; avant, 106, jusqu\'à cinq cellules et plus', () => {
  const avant = total(REGLES[1], 4), apres = total(REGLES[2], 4); assert.equal(apres.n, 6912); assert.ok(loin(apres, 2) <= 5, `${loin(apres, 2)}`); assert.equal(loin(apres, 3), 0); assert.ok(loin(avant, 2) >= 100, `${loin(avant, 2)}`); assert.ok(loin(avant, 5) > 0);
  assert.ok(apres['dit loupe'] <= 1.05 * avant['dit loupe']);
});
test('les bornes au doigt de T2b-20 : sur 60 parties, chaque chose visée s\'atteint autant qu\'avant, en un, deux ou trois touchers ; ses formes, plus souvent du premier ; la feuille d\'Azur et les têtes, au toucher près', () => {
  const de = (nom, regle) => new Map(releve(nom).filter(l => l.regle === regle).map(l => [`${l.geste} ${l.largeur} ${l.ecart}`, l])); let formes = 0;
  for (const nom of ['t2b24-loupe', 't2b24-deux']) {
    const avant = de(nom, 'avant b28e2ff4'), apres = de(nom, 'apres'); assert.deepEqual([...apres.keys()].sort(), [...avant.keys()].sort()); assert.ok(apres.size >= 24);
    for (const [k, a] of apres) {
      const v = avant.get(k); assert.equal(a.n, v.n, `${nom}, ${k}`); assert.equal(a.coups[0], v.coups[0], `${nom}, ${k} : perdus`);
      if (a.geste === 'structure') { formes++; assert.ok(a.coups[1] > v.coups[1], `${k} : ${a.coups[1]} du premier coup, ${v.coups[1]} avant`); } else { assert.equal(a.coups[1], v.coups[1], k); assert.ok(a.coups[2] >= v.coups[2], k); }
    }
  }
  assert.equal(formes, 6);
});
