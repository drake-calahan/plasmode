// PLASMODE v2 — les outils des essais de la seconde partie de la passe de conception de l'acte I (P0-2 du J3 ;
// branche essais/acte1-b seulement, jamais fusionnée ; cahier du J3, § 0.8, décision 2). Deux outils :
//   - essais/outils/patch-acte1b.py : patchs par variables d'environnement, appliqués à une copie jetable de src/ dans
//     une tâche de GitHub Actions (jamais commis dans src/) : ESSAI_JETONS_DEPART=n et ESSAI_PLAFOND_ACTE_I=s (le repli
//     Trésor du J2, pas 1 et pas 2, essais E4 et E5 de la nuit 2), RENDRE=1 (l'expert ne rend pas une branche qui
//     éloigne le corps relié du gisement de l'objectif relie) ; sans variable, la copie ne change pas ;
//   - essais/outils/extraire-acte1b.mjs : lit les lignes « @@c <fichier> {json} » d'un journal de tâche (une ligne par
//     partie de tools/arene.mjs) et les rend groupées par fichier de relevé.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, cpSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { lireRelevés } from '../essais/outils/extraire-acte1b.mjs';

const RACINE = join(dirname(fileURLToPath(import.meta.url)), '..');
const PATCH = join(RACINE, 'essais/outils/patch-acte1b.py');

function copie(env) {
  const d = mkdtempSync(join(tmpdir(), 'acte1b-'));
  cpSync(join(RACINE, 'src'), join(d, 'src'), { recursive: true });
  const sortie = execFileSync('python3', [PATCH, join(d, 'src')], { env: { PATH: process.env.PATH, ...env }, encoding: 'utf8' });
  return { d, sortie };
}

test('patch-acte1b : sans variable, la copie de src/ est identique', () => {
  const { d, sortie } = copie({});
  try {
    for (const f of ['jeu/partie.js', 'logique/lieux/objectifs.js'])
      assert.equal(readFileSync(join(d, 'src', f), 'utf8'), readFileSync(join(RACINE, 'src', f), 'utf8'), f);
    assert.match(sortie, /aucun/);
  } finally { rmSync(d, { recursive: true, force: true }); }
});

test('patch-acte1b : jetons de départ 3 et plafond 60 au Détour (pas à Éveil) ; RENDRE=1 patche estimerRelie', async () => {
  const { d, sortie } = copie({ ESSAI_JETONS_DEPART: '3', ESSAI_PLAFOND_ACTE_I: '60', RENDRE: '1' });
  try {
    assert.match(sortie, /ESSAI_JETONS_DEPART=3/);
    assert.match(readFileSync(join(d, 'src/logique/lieux/objectifs.js'), 'utf8'), /essai RENDRE/);
    const { creerPartie, mondeDe } = await import(pathToFileURL(join(d, 'src/jeu/partie.js')).href);
    const lire = n => JSON.parse(readFileSync(join(d, 'src/logique/lieux', n + '.json'), 'utf8'));
    const md = mondeDe(creerPartie(lire('detour'), { graine: 1 })), o = md.organismes[1];
    assert.equal(o.etat.jetons.length, 3);
    assert.equal(o.P.plafondActeI, 60);
    const me = mondeDe(creerPartie(lire('eveil'), { graine: 1 })), oe = me.organismes[1];
    assert.equal(oe.P.plafondActeI, 15);
    assert.ok(oe.etat.jetons.length < 3);
  } finally { rmSync(d, { recursive: true, force: true }); }
});

test('extraire-acte1b : les lignes « @@c » d\'un journal horodaté, groupées par fichier ; les autres ignorées', () => {
  const t = [
    '2026-12-11T10:00:00.1Z @@c c-J2-18-detour-expert-1-25.jsonl {"critere":"J2-18","graine":1}',
    '2026-12-11T10:00:00.2Z @@ {"tache":"J2-18 detour expert 1-100 code=0"}',
    '@@c c-J2-18-detour-expert-1-25.jsonl {"critere":"J2-18","graine":2}',
    '@@c c-J2-32-lampe-novice-1-25.jsonl {"critere":"J2-32","graine":1}',
    'code 0',
  ].join('\n');
  assert.deepEqual(lireRelevés(t), {
    'c-J2-18-detour-expert-1-25.jsonl': [{ critere: 'J2-18', graine: 1 }, { critere: 'J2-18', graine: 2 }],
    'c-J2-32-lampe-novice-1-25.jsonl': [{ critere: 'J2-32', graine: 1 }],
  });
});
