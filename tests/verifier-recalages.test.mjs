// J3-84 (cahier du jalon 3, partie 4 § 5, leçons a et c) : le registre des recalages. tools/verifier-recalages.mjs,
// appelé par `npm run verifier`, compare, pour chaque lieu livré, les clés de src/logique/lieux/<lieu>.json changées depuis
// le commit de livraison aux lignes de docs/v2/j3/recalages.md. Seuil : chaque clé changée a sa ligne ; un changement de
// règle de lieu (levier marqué « directeur » au § 3) cite sa décision. Essai sur un dépôt git jetable, fabriqué.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import { clesChangees, lireRegistre, verifierRecalages } from '../tools/verifier-recalages.mjs';

const OUTIL = new URL('../tools/verifier-recalages.mjs', import.meta.url).pathname;
const git = (d, ...a) => execFileSync('git', ['-c', 'user.name=essai', '-c', 'user.email=essai@exemple.invalid', ...a], { cwd: d, encoding: 'utf8' }).trim();

const ENTETE = `# Registre des recalages

## Livraisons

| Lieu | Commit de livraison | Décision |
|---|---|---|
`;
const RECALAGES = `
## Recalages

| Lieu | Levier | Clé | Avant | Après | Essai | Graines | Verdict | Décision |
|---|---|---|---|---|---|---|---|---|
`;

function depot() {
  const d = mkdtempSync(join(tmpdir(), 'recalages-'));
  mkdirSync(join(d, 'src/logique/lieux'), { recursive: true });
  mkdirSync(join(d, 'docs/v2/j3'), { recursive: true });
  git(d, 'init', '-q');
  const lieu = { nom: 'carmin', fin: 7210, gisements: [{ numero: 0, richesse10: 15 }, { numero: 1, richesse10: 12 }], objectif: { type: 'stock', quantite: 100 } };
  writeFileSync(join(d, 'src/logique/lieux/carmin.json'), JSON.stringify(lieu, null, 1));
  writeFileSync(join(d, 'docs/v2/j3/recalages.md'), ENTETE + RECALAGES);
  git(d, 'add', '-A'); git(d, 'commit', '-q', '-m', 'livraison');
  return { d, lieu, commit: git(d, 'rev-parse', '--short', 'HEAD') };
}
const ecrireLieu = (d, l) => writeFileSync(join(d, 'src/logique/lieux/carmin.json'), JSON.stringify(l, null, 1));
const ecrireRegistre = (d, livraisons, lignes) => writeFileSync(join(d, 'docs/v2/j3/recalages.md'), ENTETE + livraisons + RECALAGES + lignes);

test('J3-84 : clesChangees rend les chemins des clés changées, ajoutées ou ôtées (tableaux par indice)', () => {
  const a = { fin: 7210, g: [{ r: 15 }, { r: 12 }], o: { type: 'stock', q: 100 }, x: 1 };
  const b = { fin: 7210, g: [{ r: 15 }, { r: 10 }, { r: 3 }], o: { type: 'stock', q: 90 }, y: 2 };
  assert.deepEqual(clesChangees(a, b).sort(), ['g[1].r', 'g[2]', 'o.q', 'x', 'y'].sort());
  assert.deepEqual(clesChangees(a, a), []);
  assert.deepEqual(clesChangees({ o: { q: 1 } }, { o: 5 }), ['o']);
});

test('J3-84 : lireRegistre lit les livraisons et les lignes (lieu, levier, clé, avant, après, essai, graines, verdict, décision)', () => {
  const r = lireRegistre(ENTETE + '| carmin | abc1234 | décision 99 |\n' + RECALAGES
    + '| carmin | 2 (directeur) | `gisements[1].richesse10` | 12 | 10 | verif-carmin-2 | 1-10 | 10 sur 10 | décision 101 |\n');
  assert.deepEqual(r.livraisons, [{ lieu: 'carmin', commit: 'abc1234', decision: 'décision 99' }]);
  assert.deepEqual(r.lignes, [{ lieu: 'carmin', levier: '2 (directeur)', cle: 'gisements[1].richesse10', avant: '12', apres: '10', essai: 'verif-carmin-2', graines: '1-10', verdict: '10 sur 10', decision: 'décision 101' }]);
});

test('J3-84 : sans lieu livré, rien à vérifier ; un lieu livré inchangé passe', () => {
  const { d, commit } = depot();
  try {
    assert.deepEqual(verifierRecalages({ racine: d }), { lieux: 0, cles: 0, erreurs: [] });
    ecrireRegistre(d, `| carmin | ${commit} | décision 99 |\n`, '');
    assert.deepEqual(verifierRecalages({ racine: d }), { lieux: 1, cles: 0, erreurs: [] });
  } finally { rmSync(d, { recursive: true, force: true }); }
});

test('J3-84 : chaque clé changée depuis la livraison a sa ligne ; un levier « directeur » cite sa décision ; l\'outil sort en échec sinon', () => {
  const { d, lieu, commit } = depot();
  try {
    const livr = `| carmin | ${commit} | décision 99 |\n`;
    const l2 = JSON.parse(JSON.stringify(lieu)); l2.gisements[1].richesse10 = 10; l2.objectif.quantite = 90;
    ecrireLieu(d, l2); git(d, 'commit', '-q', '-am', 'recalage');
    // aucune ligne : les deux clés manquent
    ecrireRegistre(d, livr, '');
    let r = verifierRecalages({ racine: d });
    assert.equal(r.cles, 2);
    assert.equal(r.erreurs.length, 2);
    assert.ok(r.erreurs.some(e => /carmin/.test(e) && /gisements\[1\]\.richesse10/.test(e)), r.erreurs.join('\n'));
    assert.ok(r.erreurs.some(e => /objectif\.quantite/.test(e)), r.erreurs.join('\n'));
    let s = spawnSync(process.execPath, [OUTIL, '--racine', d], { encoding: 'utf8' });
    assert.equal(s.status, 1, 'sortie en échec');
    assert.match(s.stderr, /gisements\[1\]\.richesse10/);
    // une ligne par clé ; le levier directeur sans décision est refusé
    const ligneG = '| carmin | 2 (directeur) | `gisements[1].richesse10` | 12 | 10 | verif-carmin-2 | 1-10 | 10 sur 10 | %D |\n';
    const ligneO = '| carmin | 1 | `objectif.quantite` | 100 | 90 | verif-carmin-1 | 1-10 | 10 sur 10 | — |\n';
    ecrireRegistre(d, livr, ligneG.replace('%D', '—') + ligneO);
    r = verifierRecalages({ racine: d });
    assert.equal(r.erreurs.length, 1);
    assert.match(r.erreurs[0], /directeur/);
    ecrireRegistre(d, livr, ligneG.replace('%D', 'décision 101') + ligneO);
    assert.deepEqual(verifierRecalages({ racine: d }), { lieux: 1, cles: 2, erreurs: [] });
    s = spawnSync(process.execPath, [OUTIL, '--racine', d], { encoding: 'utf8' });
    assert.equal(s.status, 0, s.stderr);
    assert.match(s.stdout, /recalages : 1 lieu livré, 2 clés changées/);
    // une ligne doit donner chaque colonne (avant, après, essai, graines, verdict)
    ecrireRegistre(d, livr, ligneG.replace('%D', 'décision 101') + '| carmin | 1 | `objectif.quantite` | 100 | 90 |  | 1-10 | 10 sur 10 | — |\n');
    assert.match(verifierRecalages({ racine: d }).erreurs.join('\n'), /essai/);
    // un changement non commité compte aussi
    const l3 = JSON.parse(JSON.stringify(l2)); l3.fin = 7300; ecrireLieu(d, l3);
    ecrireRegistre(d, livr, ligneG.replace('%D', 'décision 101') + ligneO);
    assert.match(verifierRecalages({ racine: d }).erreurs.join('\n'), /fin/);
    // un commit de livraison introuvable est une erreur, non un passe-droit
    ecrireRegistre(d, '| carmin | 0000000 | décision 99 |\n', '');
    assert.match(verifierRecalages({ racine: d }).erreurs.join('\n'), /introuvable/);
  } finally { rmSync(d, { recursive: true, force: true }); }
});

test('J3-84 : le registre du dépôt existe, se lit, et npm run verifier appelle l\'outil', async () => {
  const { readFileSync } = await import('node:fs');
  const racine = new URL('..', import.meta.url).pathname;
  const texte = readFileSync(join(racine, 'docs/v2/j3/recalages.md'), 'utf8');
  lireRegistre(texte);
  assert.equal(verifierRecalages({ racine }).erreurs.length, 0);
  assert.match(readFileSync(join(racine, 'tools/construire.mjs'), 'utf8'), /verifier-recalages\.mjs/);
});

// Lot L2, tâche 1 (« les leviers au registre », J3-84 ; partie 4 § 3 et § 8.2) : le tableau « Leviers » déclare, par lieu,
// les leviers de recalage du § 3 — le numéro (« (directeur) » pour une règle de lieu), les clés de données qu'il change,
// son pas et sa borne, sa condition, la décision. Seuils : un levier de données nomme au moins une clé ; un levier
// directeur cite sa décision (« décision N ») ou dit qu'il va au directeur (« au directeur ») ; un levier n'est déclaré
// qu'une fois ; pour un lieu livré qui déclare ses leviers, chaque ligne de recalage nomme un levier déclaré et une clé de ce
// levier. Mutations qui doivent faire échouer l'essai : les clés lues sans ôter les accents graves ; la clé hors du levier
// acceptée ; le levier directeur sans décision accepté.
const LEVIERS = `
## Leviers

| Lieu | Levier | Clés | Pas et borne | Condition | Décision |
|---|---|---|---|---|---|
`;
const ecrireTout = (d, livraisons, lignes, leviers) => writeFileSync(join(d, 'docs/v2/j3/recalages.md'), ENTETE + livraisons + RECALAGES + lignes + LEVIERS + leviers);

test('J3-84 (L2) : lireRegistre lit le tableau « Leviers » (lieu, levier, clés, pas et borne, condition, décision) ; sans tableau, aucun levier', () => {
  const r = lireRegistre(ENTETE + RECALAGES + LEVIERS
    + '| carmin | 1 | `gisements[1].richesse10`, `objectif.quantite` | −2 par essai, 8 au plus | si J3-64 manque | — |\n'
    + '| carmin | 2 (directeur) | — | 1 | si le niveau 3 tombe | au directeur |\n');
  assert.deepEqual(r.leviers, [
    { lieu: 'carmin', levier: '1', cles: ['gisements[1].richesse10', 'objectif.quantite'], pas: '−2 par essai, 8 au plus', condition: 'si J3-64 manque', decision: '—' },
    { lieu: 'carmin', levier: '2 (directeur)', cles: [], pas: '1', condition: 'si le niveau 3 tombe', decision: 'au directeur' },
  ]);
  assert.deepEqual(lireRegistre(ENTETE + RECALAGES).leviers, []);
});

test('J3-84 (L2) : un levier de données nomme ses clés, un levier directeur cite sa décision ou va au directeur, un levier n\'est déclaré qu\'une fois ; chaque recalage d\'un lieu livré qui déclare ses leviers nomme un levier déclaré et une de ses clés', () => {
  const { d, lieu, commit } = depot();
  try {
    const livr = `| carmin | ${commit} | décision 99 |\n`;
    const lev1 = '| carmin | 1 | `gisements[1].richesse10` | −2 | si J3-64 manque | — |\n';
    const lev2 = '| carmin | 2 (directeur) | — | 1 | si le niveau 3 tombe | %D |\n';
    // la déclaration seule (lieu inchangé)
    ecrireTout(d, livr, '', lev1 + lev2.replace('%D', 'décision 38'));
    assert.deepEqual(verifierRecalages({ racine: d }), { lieux: 1, cles: 0, erreurs: [] });
    ecrireTout(d, livr, '', lev1 + lev2.replace('%D', 'au directeur'));
    assert.deepEqual(verifierRecalages({ racine: d }).erreurs, []);
    ecrireTout(d, livr, '', lev1 + lev2.replace('%D', '—'));
    assert.match(verifierRecalages({ racine: d }).erreurs.join('\n'), /carmin : le levier 2 \(directeur\) ne cite pas sa décision/);
    ecrireTout(d, livr, '', '| carmin | 1 | — | −2 | si J3-64 manque | — |\n');
    assert.match(verifierRecalages({ racine: d }).erreurs.join('\n'), /carmin : le levier 1 ne nomme aucune clé/);
    ecrireTout(d, livr, '', lev1 + lev1);
    assert.match(verifierRecalages({ racine: d }).erreurs.join('\n'), /carmin : le levier 1 est déclaré deux fois/);
    // un recalage par le levier 1, sur sa clé : passe
    const l2 = JSON.parse(JSON.stringify(lieu)); l2.gisements[1].richesse10 = 10; l2.objectif.quantite = 90;
    ecrireLieu(d, l2);
    const ligneG = '| carmin | 1 | `gisements[1].richesse10` | 12 | 10 | verif-carmin-1 | 1-10 | 10 sur 10 | — |\n';
    const ligneO = '| carmin | %L | `objectif.quantite` | 100 | 90 | verif-carmin-1 | 1-10 | 10 sur 10 | — |\n';
    ecrireTout(d, livr, ligneG + ligneO.replace('%L', '1'), lev1 + lev2.replace('%D', 'décision 38'));
    let r = verifierRecalages({ racine: d });
    assert.equal(r.erreurs.length, 1, r.erreurs.join('\n'));
    assert.match(r.erreurs[0], /carmin : la clé objectif\.quantite n'est pas une clé du levier 1/);
    ecrireTout(d, livr, ligneG + ligneO.replace('%L', '3'), lev1 + lev2.replace('%D', 'décision 38'));
    r = verifierRecalages({ racine: d });
    assert.equal(r.erreurs.length, 1, r.erreurs.join('\n'));
    assert.match(r.erreurs[0], /carmin : la clé objectif\.quantite change par le levier 3, qui n'est pas déclaré/);
    // la clé déclarée au levier : tout passe
    ecrireTout(d, livr, ligneG + ligneO.replace('%L', '1'), '| carmin | 1 | `gisements[1].richesse10`, `objectif.quantite` | −2 | si J3-64 manque | — |\n' + lev2.replace('%D', 'décision 38'));
    assert.deepEqual(verifierRecalages({ racine: d }), { lieux: 1, cles: 2, erreurs: [] });
    // un lieu sans leviers déclarés garde la règle d'avant (le tableau « Recalages » seul)
    ecrireTout(d, livr, ligneG + ligneO.replace('%L', '3'), '| dedale | 1 | `x` | 1 | — | — |\n');
    assert.deepEqual(verifierRecalages({ racine: d }).erreurs, []);
  } finally { rmSync(d, { recursive: true, force: true }); }
});
