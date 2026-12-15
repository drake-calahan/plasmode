// PLASMODE v2 — une tranche des batteries du J3 en CI (cahier du J3, lot K1 ; partie 5 § 7.2) : une case du plan
// (critère, lieu, automate ou variante, tranche de graines d'au plus 25) jouée en 4 processus (un par vCPU de la tâche),
// les lignes réunies dans out/<case>.jsonl par ordre de graine et réécrites dans le journal avec le préfixe « @@ <case> ».
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { idCase, commandesCase, sousTranches } from '../tools/tranche-ci.mjs';

const RACINE = fileURLToPath(new URL('..', import.meta.url));
// les champs de durée (décision 62 e) : leurs chemins, à toute profondeur
const DUREES = new Set(['temps', 'tempsCalcul', 'heures']);
const durees = (x, chemin = '') => (x === null || typeof x !== 'object' ? []
  : Object.entries(x).flatMap(([k, v]) => [...(DUREES.has(k) ? [chemin + k] : []), ...durees(v, chemin + k + '.')]));

test('tranche-ci : la case porte un identifiant stable (critère, lieu, automate ou variante, graines)', () => {
  assert.equal(idCase({ critere: 'J1-11', lieu: 'eveil', outil: 'arene-ecran', graines: [1, 25] }), 'J1-11-eveil-ecran-1-25');
  assert.equal(idCase({ critere: 'J2-38', lieu: 'contact', variante: 'scripte', graines: [1, 2] }), 'J2-38-contact-scripte-1-2');
  assert.equal(idCase({ critere: 'J3-77', lieu: 'carmin', automate: 'expert', graines: [26, 50] }), 'J3-77-carmin-expert-26-50');
});

test('tranche-ci : la tranche se partage en 4 sous-tranches contiguës (comme essais/outils/tranche.sh)', () => {
  assert.deepEqual(sousTranches([1, 25], 4), [[1, 7], [8, 14], [15, 21], [22, 25]]);
  assert.deepEqual(sousTranches([1, 2], 4), [[1, 1], [2, 2]]);
  assert.deepEqual(sousTranches([101, 125], 4), [[101, 107], [108, 114], [115, 121], [122, 125]]);
});

test('tranche-ci : la commande de chaque outil (arène, automate à l\'écran), sans mesure de temps', () => {
  const a = commandesCase({ critere: 'J2-38', lieu: 'contact', variante: 'scripte', graines: [1, 2] }, { dossier: 'out' });
  assert.deepEqual(a.map(c => c.args), [
    ['tools/arene.mjs', '--critere', 'J2-38', '--lieu', 'contact', '--variante', 'scripte', '--graines', '1-1', '--sortie', 'out/J2-38-contact-scripte-1-2.p0.jsonl'],
    ['tools/arene.mjs', '--critere', 'J2-38', '--lieu', 'contact', '--variante', 'scripte', '--graines', '2-2', '--sortie', 'out/J2-38-contact-scripte-1-2.p1.jsonl'],
  ]);
  const e = commandesCase({ critere: 'J1-11', lieu: 'eveil', outil: 'arene-ecran', graines: [1, 25] }, { dossier: 'out' });
  assert.equal(e.length, 4);
  assert.deepEqual(e[0].args, ['tools/arene-ecran.mjs', '--critere', '11', '--graines', '1-7', '--sortie', 'out/J1-11-eveil-ecran-1-25.p0.jsonl']);
  const j1 = commandesCase({ critere: 'J1-1', graines: [1, 4] }, { dossier: 'o' });
  assert.deepEqual(j1[3].args, ['tools/arene.mjs', '--critere', '1', '--graines', '4-4', '--sortie', 'o/J1-1-1-4.p3.jsonl']);
  for (const c of [...a, ...e, ...j1]) assert.ok(!c.args.some(x => /perf|uptime|time/.test(x)), c.args.join(' '));
  assert.throws(() => commandesCase({ critere: 'J2-38', lieu: 'contact', graines: [1, 26] }), /25 graines/);
  assert.throws(() => commandesCase({ critere: 'J2-38', lieu: 'contact', graines: [1, 2], outil: 'perf' }), /outil/);
});

test('tranche-ci : une vraie tranche de 2 graines de J2-38 à Premier contact, lignes « @@ » et fichier réuni', { timeout: 120000 }, () => {
  const d = mkdtempSync(join(tmpdir(), 'tranche-ci-'));
  try {
    const cas = { critere: 'J2-38', lieu: 'contact', variante: 'scripte', graines: [1, 2] };
    const r = spawnSync(process.execPath, ['tools/tranche-ci.mjs', '--dossier', d], { cwd: RACINE, encoding: 'utf8', env: { ...process.env, TRANCHE_CAS: JSON.stringify(cas) } });
    assert.equal(r.status, 0, r.stderr);
    const id = 'J2-38-contact-scripte-1-2', lignes = readFileSync(join(d, `${id}.jsonl`), 'utf8').trim().split('\n').map(l => JSON.parse(l));
    assert.deepEqual(lignes.map(l => [l.graine, l.gagne]), [[1, true], [2, true]]);
    assert.deepEqual(readdirSync(d).filter(f => f.includes('.p')), [], 'les sous-tranches sont réunies puis ôtées');
    const arobase = r.stdout.split('\n').filter(l => l.startsWith(`@@ ${id} `)).map(l => JSON.parse(l.slice(id.length + 4)));
    assert.deepEqual(arobase, lignes, 'chaque ligne réécrite dans le journal');
    const t = JSON.parse(r.stdout.split('\n').find(l => l.startsWith('@@ tache ')).slice(9));
    assert.deepEqual([t.id, t.outil, t.parties, t.victoires, t.code], [id, 'arene', 2, 2, 0]);
    // Refondu par la décision 62 (e) du J3 (J3-108, voie b : le workflow n'écrit plus aucune durée). Ancienne forme :
    // t.tempsCalcul égalait la somme des « temps » des lignes, que les lignes portaient. Nouvelle forme : ni les lignes
    // réunies, ni les lignes « @@ », ni le résumé de la tranche ne portent de durée (temps, tempsCalcul, heures), à
    // aucune profondeur ; tout le reste de la ligne de l'outil est gardé.
    assert.deepEqual(durees(lignes), [], 'aucune durée dans les lignes réunies');
    assert.deepEqual(durees(arobase), [], 'aucune durée dans les lignes du journal');
    assert.deepEqual(durees(t), [], 'aucune durée dans le résumé de la tranche');
    assert.ok(lignes.every(l => Number.isInteger(l.empreinte) && Number.isInteger(l.ticGagne) && l.issue && l.critere === 'J2-38'), 'le reste de la ligne est gardé');
  } finally { rmSync(d, { recursive: true, force: true }); }
});
