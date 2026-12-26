// `npm run verifier` écrit dans un dossier temporaire à lui (décision 197 e du cahier du J3) : un nom que personne d'autre n'a, effacé ensuite,
// que la vérification passe ou non. Avant, /tmp/plasmode-verif.mjs et les copies de docs.mjs avaient un nom fixe : deux vérifications lancées
// ensemble sur la même machine se lisaient l'une l'autre, et l'une disait une erreur de syntaxe dans un fichier sain.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const racine = fileURLToPath(new URL('..', import.meta.url)), construire = join(racine, 'tools/construire.mjs');
const NOMS = ['plasmode-verif.mjs', 'plasmode-sim.mjs', 'plasmode-levels.mjs', 'plasmode-gl.mjs', 'gl.js'], AUTRE = 'la copie d\'une autre vérification (';
/** Un dossier temporaire où une autre vérification écrit déjà, sous les noms d'avant ; `f(tmp)` y joue, puis il doit être tel quel. */
function chezUneAutre(f) {
  const tmp = mkdtempSync(join(tmpdir(), 'essai-verifier-'));
  try {
    for (const n of NOMS) writeFileSync(join(tmp, n), AUTRE);
    f(tmp);
    assert.deepEqual(readdirSync(tmp).sort(), [...NOMS].sort(), 'rien ne reste dans le dossier temporaire');
    for (const n of NOMS) assert.ok(readFileSync(join(tmp, n), 'utf8') === AUTRE, `${n}, à une autre vérification, n'est pas réécrit`);
  } finally { rmSync(tmp, { recursive: true, force: true }); }
}
const verifier = (cwd, tmp) => spawnSync(process.execPath, [construire, '--verifier'], { cwd, encoding: 'utf8', env: { ...process.env, TMPDIR: tmp } });

test('197 (e) : la vérification du dépôt passe à côté d\'une autre, sans toucher à ses fichiers, et n\'en laisse aucun', () => {
  chezUneAutre(tmp => { const r = verifier(racine, tmp); assert.equal(r.status, 0, r.stderr); assert.match(r.stdout, /vérification : \d+ fichiers, syntaxe correcte/); });
});

test('197 (e) : une vraie erreur de syntaxe est dite, avec le nom du fichier, et le dossier temporaire est effacé quand même', () => {
  chezUneAutre(tmp => {
    const depot = mkdtempSync(join(tmpdir(), 'essai-depot-'));
    try {
      writeFileSync(join(depot, 'package.json'), '{ "version": "0.0.0" }'); mkdirSync(join(depot, 'src')); mkdirSync(join(depot, 'tools'));
      writeFileSync(join(depot, 'src/sain.js'), 'export const a = 1;\n'); writeFileSync(join(depot, 'src/zut.js'), 'export const = 1;\n');
      const r = verifier(depot, tmp); assert.equal(r.status, 1); assert.match(r.stderr, /ERREUR de syntaxe dans src\/zut\.js/); assert.doesNotMatch(r.stderr, /sain\.js/);
    } finally { rmSync(depot, { recursive: true, force: true }); }
  });
});
