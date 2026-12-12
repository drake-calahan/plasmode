// PLASMODE v2 — essais de fumée des outils de diagnostic commis sur j3 sans essai (décision 62 a du cahier du J3, tâche
// T1 ; manquement de 09a7fe2 relevé par `tools/verif-j3.mjs --taches`) : tools/repro-r2.mjs (lot P0, l'intermittent R2)
// et tools/plafond-empreintes.mjs (lot P0, décision 6 ; tâche T1, décision 58). Hors réseau : chaque outil tourne sur la
// copie du dépôt, sur de petites entrées, et l'essai vérifie la forme de ce qu'il rend et son code de sortie, pas une
// mesure. Mutations qui doivent faire échouer ces essais : la sortie de repro-r2 sans ses champs (apres, nonNuls,
// octetsApres) ou une erreur rendue comme une ligne ; la comparaison de plafond-empreintes qui compte l'empreinte complète
// d'avant au lieu de l'empreinte sans la clé ; --comparer-journal qui rend 0 sur une différence autre que la clé ;
// --refiger qui touche autre chose que les empreintes.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const RACINE = fileURLToPath(new URL('..', import.meta.url));
const noeud = (args, opts = {}) => spawnSync(process.execPath, args, { cwd: RACINE, encoding: 'utf8', timeout: 120000, ...opts });

test('fumée : tools/repro-r2.mjs rejoue la passe des essais R2 (une reprise, sans délai) et rend une ligne par reprise', { timeout: 180000 }, () => {
  const r = noeud(['tools/repro-r2.mjs', RACINE, 'aucun', '0', '1']);
  assert.equal(r.status, 0, r.stderr);
  const lignes = r.stdout.trim().split('\n').map(l => JSON.parse(l));
  assert.equal(lignes.length, 1);
  const [l] = lignes;
  assert.equal(l.erreur, undefined, l.erreur);
  assert.deepEqual([l.essai, l.delai, l.reprise], ['aucun', '0', 1]);
  for (const k of ['apres', 'nonNuls', 'octetsApres', 'mediane']) assert.ok(Number.isFinite(l[k]) && l[k] >= 0, `${k} : ${l[k]}`);
  assert.equal(typeof l.premieres, 'string');
});

test('fumée : tools/plafond-empreintes.mjs compare des relevés du Scripté (--comparer) : l\'empreinte sans la clé d\'avant contre l\'empreinte complète d\'après', async () => {
  const { comparer } = await import('../tools/plafond-empreintes.mjs');
  const avant = [{ issue: 'gagne', ticGagne: 10, complete: [1, 2], sans: [5, 6], sansCle: [3, 4], finSans: 7, finSansCle: 9 }];
  const apres = [{ issue: 'gagne', ticGagne: 10, complete: [3, 4], sans: [5, 6], sansCle: [3, 4], finSans: 7, finComplete: 9 }];
  assert.deepEqual(comparer(avant, apres), { parties: 1, gagneesDesDeuxCotes: 1, ticsEgaux: 1, empreintesSansPEgales: 1, points: 2, pointsEmpreinteCompleteEgale: 0, pointsSansCleAvantEgauxCompletApres: 2, finsSansCleAvantEgalesCompletApres: 1 });
  const autre = [{ ...apres[0], complete: [3, 8], ticGagne: 20 }];
  const r = comparer(avant, autre);
  assert.deepEqual([r.ticsEgaux, r.pointsSansCleAvantEgauxCompletApres], [0, 1]);
  // par la ligne de commande, sur deux fichiers JSONL
  const d = mkdtempSync(join(tmpdir(), 'plafond-'));
  try {
    writeFileSync(join(d, 'a.jsonl'), avant.map(x => JSON.stringify(x)).join('\n') + '\n');
    writeFileSync(join(d, 'b.jsonl'), apres.map(x => JSON.stringify(x)).join('\n') + '\n');
    const c = noeud(['tools/plafond-empreintes.mjs', '--comparer', join(d, 'a.jsonl'), join(d, 'b.jsonl')]);
    assert.equal(c.status, 0, c.stderr);
    assert.equal(JSON.parse(c.stdout).pointsSansCleAvantEgauxCompletApres, 2);
  } finally { rmSync(d, { recursive: true, force: true }); }
});

test('fumée : tools/plafond-empreintes.mjs rejoue un journal court (--journal), le compare (--comparer-journal) et le refige (--refiger) sans toucher au reste', { timeout: 120000 }, () => {
  const d = mkdtempSync(join(tmpdir(), 'plafond-'));
  try {
    // 30 tics d'Éveil, sans commande, une empreinte par seconde (format de tools/journaux-j2.mjs)
    const journal = { critere: 'J2-45', lieu: 'eveil', automate: 'scripte', graine: 1, porte: null, duree: 30, pas: 10, journal: [], empreintes: [1, 2, 3], empreinteFin: 4, issue: { etat: 'enCours' } };
    const f = join(d, 'j.json');
    writeFileSync(f, JSON.stringify(journal));
    const r = noeud(['tools/plafond-empreintes.mjs', '--journal', RACINE, f]);
    assert.equal(r.status, 0, r.stderr);
    const rel = JSON.parse(r.stdout);
    assert.equal(rel.blocs.length, 1);
    const b = rel.blocs[0];
    assert.equal(b.complete.length, 3);
    for (const k of ['complete', 'sans', 'sansCle']) assert.ok(b[k].every(Number.isInteger), k);
    // sur j3, org.P ne porte plus la clé : l'empreinte sans la clé est l'empreinte complète
    assert.deepEqual(b.sansCle, b.complete);
    assert.equal(b.finSansCle, b.finComplete);
    assert.deepEqual(b.enregistrees, [1, 2, 3]);
    // la comparaison d'un relevé à lui-même : la seule différence est la clé (aucune) ; code 0
    writeFileSync(join(d, 'r.json'), r.stdout);
    const c = noeud(['tools/plafond-empreintes.mjs', '--comparer-journal', join(d, 'r.json'), join(d, 'r.json')]);
    assert.equal(c.status, 0, c.stdout + c.stderr);
    assert.equal(JSON.parse(c.stdout).seuleDifferenceLaCle, true);
    // une empreinte sans org.P qui change n'est pas la clé : code 1
    const faux = JSON.parse(r.stdout); faux.blocs[0].sans[1] += 1;
    writeFileSync(join(d, 'faux.json'), JSON.stringify(faux));
    const c2 = noeud(['tools/plafond-empreintes.mjs', '--comparer-journal', join(d, 'r.json'), join(d, 'faux.json')]);
    assert.equal(c2.status, 1, c2.stdout);
    assert.equal(JSON.parse(c2.stdout).seuleDifferenceLaCle, false);
    // --refiger écrit les empreintes du relevé, et rien d'autre
    const g = noeud(['tools/plafond-empreintes.mjs', '--refiger', join(d, 'r.json'), f]);
    assert.equal(g.status, 0, g.stderr);
    const refige = JSON.parse(readFileSync(f, 'utf8'));
    assert.deepEqual(refige.empreintes, b.complete);
    assert.equal(refige.empreinteFin, b.finComplete);
    const { empreintes: _e, empreinteFin: _f, ...reste } = refige, { empreintes: _e2, empreinteFin: _f2, ...resteAvant } = journal;
    assert.deepEqual(reste, resteAvant);
    assert.deepEqual(JSON.parse(g.stdout).cites[0].premiere, [1, b.complete[0]]);
  } finally { rmSync(d, { recursive: true, force: true }); }
});

test('fumée : tools/plafond-empreintes.mjs sans mode connu rend un usage et le code 2', () => {
  const r = noeud(['tools/plafond-empreintes.mjs', '--inconnu']);
  assert.equal(r.status, 2);
  assert.match(r.stderr, /usage/);
});

// Décision 74 (e) du J3 (mineur m3 de contre-t4.md) : le bilan de T4, script exécutable commis sous docs/ sans essai
// (docs/v2/j3/batteries/t4-2026-12-11/bilan-t4.mjs, a4e93a9), passe sous tools/ avec cet essai de fumée (décision 62 a).
// Lecture seule, hors réseau : il relit le relevé commis du run 48877706546 et rend le bilan commis (bilan-t4.json), son
// verdict compris. Mutations : le script laissé sous docs/ ; un dossier par défaut qui n'est plus celui du relevé ; une
// sortie qui n'est plus celle de bilan-t4.json.
test('fumée : tools/bilan-t4.mjs (décision 74 e du J3) relit le relevé de T4 et rend bilan-t4.json, verdict compris ; plus rien d\'exécutable sous docs/', () => {
  const D = 'docs/v2/j3/batteries/t4-2026-12-11/';
  const attendu = JSON.parse(readFileSync(join(RACINE, D, 'bilan-t4.json'), 'utf8'));
  for (const args of [['tools/bilan-t4.mjs'], ['tools/bilan-t4.mjs', join(RACINE, D)]]) {
    const r = noeud(args);
    assert.equal(r.status, 0, r.stderr);
    assert.deepEqual(JSON.parse(r.stdout), attendu, args.join(' '));
  }
  assert.equal(attendu.regle, 'retour au directeur (ni 6 000 ni 5 400 ne tient les trois conditions)');
  const executables = spawnSync('git', ['ls-files', 'docs/'], { cwd: RACINE, encoding: 'utf8' }).stdout.split('\n').filter(f => /\.(m?js|cjs|sh)$/.test(f));
  assert.deepEqual(executables, [], 'aucun script exécutable commis sous docs/');
});
