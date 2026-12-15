// PLASMODE v2 — le relevé des batteries et des essais en CI (cahier du J3, lot K1 ; partie 5 § 7.2 ; décision 49 du
// § 0.8 : les journaux se lisent par l'API REST, `gh api repos/…/actions/runs/<id>/jobs` puis `actions/jobs/<id>/logs` ;
// `gh run view` n'est pas servi d'ici). Hors réseau : l'API est remplacée par des journaux enregistrés
// (tests/donnees/releve-ci/, run 48696586848 de la branche essais/batteries-j2, J2-03 sur les graines 171 à 240 ;
// journaux réduits aux lignes utiles, le nom du dépôt remplacé par « depot/plasmode »).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { lignesArobase, releverRun, ecrireReleve, comparerLignes, sansTemps } from '../tools/releve-ci.mjs';

const DONNEES = new URL('./donnees/releve-ci/', import.meta.url);
const lire = f => readFileSync(new URL(f, DONNEES), 'utf8');

// l'API enregistrée : le run, ses tâches (une page), le journal de chaque tâche ; tout autre chemin est une faute
function apiEnregistree(appels) {
  return chemin => {
    appels.push(chemin);
    let m;
    if ((m = /^repos\/depot\/plasmode\/actions\/runs\/(\d+)$/.exec(chemin))) return lire(`run-${m[1]}.json`);
    if ((m = /^repos\/depot\/plasmode\/actions\/runs\/(\d+)\/jobs\?per_page=100&page=1$/.exec(chemin))) return lire(`jobs-${m[1]}.json`);
    if ((m = /^repos\/depot\/plasmode\/actions\/jobs\/(\d+)\/logs$/.exec(chemin))) return lire(`log-${m[1]}.txt`);
    throw new Error(`chemin inattendu : ${chemin}`);
  };
}

test('releve-ci : les lignes « @@ » d\'un journal enregistré, horodatage et BOM ôtés, la ligne du script ignorée', () => {
  const L = lignesArobase(lire('log-149685289240.txt'));
  assert.equal(L.length, 71, '70 parties et un résumé (les deux lignes qui citent le script ne comptent pas)');
  const cles = {};
  for (const l of L) cles[l.cle] = (cles[l.cle] ?? 0) + 1;
  assert.deepEqual(cles, {
    'resume.txt': 1,
    'c-J2-03-duel-permuteeMeme-171-188.jsonl': 18, 'c-J2-03-duel-permuteeMeme-189-206.jsonl': 18,
    'c-J2-03-duel-permuteeMeme-207-224.jsonl': 18, 'c-J2-03-duel-permuteeMeme-225-240.jsonl': 16,
  });
  const r = L.find(l => l.cle === 'resume.txt');
  assert.equal(r.objet.temps, 334);
  assert.equal(r.objet.parties, 70);
  assert.equal(L.find(l => l.cle.endsWith('171-188.jsonl')).objet.graine, 171);
  // une ligne « @@ » dont le reste n'est pas du JSON est gardée telle quelle (objet null)
  assert.deepEqual(lignesArobase('2026-12-11T02:16:25.5Z @@ verdict pas du json\n'), [{ cle: 'verdict', objet: null, brut: 'pas du json' }]);
  assert.deepEqual(lignesArobase('2026-12-11T02:16:25.5Z echo "@@ x {}"\n'), []);
});

test('releve-ci : le relevé d\'un run par l\'API REST seule (run, tâches, journaux), les deux temps nommés', async () => {
  const appels = [];
  const r = await releverRun({ run: 48696586848, depot: 'depot/plasmode', api: apiEnregistree(appels) });
  assert.ok(appels.every(c => c.startsWith('repos/depot/plasmode/actions/')), 'rien que l\'API REST des actions');
  assert.equal(appels.filter(c => c.endsWith('/logs')).length, 3, 'un journal par tâche');
  assert.equal(r.run, 48696586848);
  assert.equal(r.branche, 'essais/batteries-j2');
  assert.equal(r.commit, 'f3115b5f7ba16f38bfd4c47bfce0896cd7dea9cd');
  assert.deepEqual(r.taches.map(t => [t.nom, t.conclusion, t.duree]), [
    ['plan', 'success', 5], ['essai (n3v2-J2-03-permuteeMeme-171-240)', 'success', 94], ['essai (n3v2-J2-03-tourneeMeme-171-240)', 'success', 85],
  ]);
  // occupation des machines : somme des durées des tâches (s), en heures-cœur à 4 vCPU par tâche
  assert.equal(r.occupation.secondes, 184);
  assert.equal(r.occupation.heuresCoeur, 184 * 4 / 3600);
  // temps de calcul : somme des temps des parties publiés par les résumés des tâches (s)
  assert.equal(r.tempsCalcul.secondes, 634.1);
  assert.equal(r.tempsCalcul.heuresCoeur, 634.1 / 3600);
  assert.equal(r.fichiers['c-J2-03-duel-tourneeMeme-225-240.jsonl'].length, 16);
  assert.equal(r.fichiers['resume.txt'].length, 2);
});

test('releve-ci : les tâches se lisent page après page quand un run en compte plus de 100', async () => {
  const appels = [], tache = id => ({ id, name: `t${id}`, conclusion: 'success', started_at: '2026-12-11T00:00:00Z', completed_at: '2026-12-11T00:00:10Z' });
  const api = chemin => {
    appels.push(chemin);
    if (chemin.endsWith('/runs/7')) return JSON.stringify({ id: 7, head_branch: 'batteries/x', head_sha: 'abc', name: 'Batteries J3' });
    const m = /jobs\?per_page=100&page=(\d+)$/.exec(chemin);
    if (m) { const p = Number(m[1]), ids = Array.from({ length: p === 1 ? 100 : 30 }, (_, k) => (p - 1) * 100 + k + 1); return JSON.stringify({ total_count: 130, jobs: ids.map(tache) }); }
    if (chemin.endsWith('/logs')) return '';
    throw new Error(chemin);
  };
  const r = await releverRun({ run: 7, depot: 'depot/plasmode', api });
  assert.equal(r.taches.length, 130);
  assert.equal(r.occupation.secondes, 1300);
  assert.deepEqual(appels.filter(c => c.includes('/jobs?')), ['repos/depot/plasmode/actions/runs/7/jobs?per_page=100&page=1', 'repos/depot/plasmode/actions/runs/7/jobs?per_page=100&page=2']);
});

test('releve-ci : les lignes réunies s\'écrivent en JSONL, une par clé, avec le résumé du relevé', async () => {
  const r = await releverRun({ run: 48696586848, depot: 'depot/plasmode', api: apiEnregistree([]) });
  const d = mkdtempSync(join(tmpdir(), 'releve-ci-'));
  try {
    ecrireReleve(r, d);
    const f = readdirSync(d).sort();
    assert.ok(f.includes('releve.json') && f.includes('resume.jsonl') && f.includes('c-J2-03-duel-permuteeMeme-171-188.jsonl'), f.join(' '));
    const lignes = readFileSync(join(d, 'c-J2-03-duel-permuteeMeme-171-188.jsonl'), 'utf8').trim().split('\n').map(l => JSON.parse(l));
    assert.equal(lignes.length, 18);
    assert.deepEqual(lignes.map(l => l.graine), Array.from({ length: 18 }, (_, k) => 171 + k));
    const s = JSON.parse(readFileSync(join(d, 'releve.json'), 'utf8'));
    assert.equal(s.run, 48696586848);
    assert.equal(s.occupation.secondes, 184);
    assert.equal(s.tempsCalcul.secondes, 634.1);
    assert.equal(s.fichiers, undefined, 'le résumé ne recopie pas les lignes');
  } finally { rmSync(d, { recursive: true, force: true }); }
});

test('releve-ci : la comparaison ligne à ligne avec le conteneur (J3-108) ignore le temps de calcul et rien d\'autre', () => {
  const a = [{ graine: 1, issue: { etat: 'gagne', tic: 1400 }, empreinte: 11, temps: 5170 }, { graine: 2, issue: { etat: 'gagne', tic: 1530 }, empreinte: 12, temps: 1702 }];
  const b = [{ graine: 2, issue: { etat: 'gagne', tic: 1530 }, empreinte: 12, temps: 9 }, { graine: 1, issue: { etat: 'gagne', tic: 1400 }, empreinte: 11, temps: 8 }];
  assert.deepEqual(comparerLignes(a, b), { egales: 2, ecarts: [] });
  const c = [{ ...b[0] }, { ...b[1], issue: { etat: 'gagne', tic: 1401 } }];
  const r = comparerLignes(a, c);
  assert.equal(r.egales, 1);
  assert.deepEqual(r.ecarts.map(e => e.graine), [1]);
  assert.deepEqual(comparerLignes(a, [b[0]]).ecarts.map(e => [e.graine, e.manque]), [[1, 'conteneur']]);
  assert.deepEqual(sansTemps({ d13: { k: 2 }, temps: 3, heures: 1, x: [{ temps: 4, y: 1 }] }), { d13: { k: 2 }, x: [{ y: 1 }] });
});

// Ajouté après le premier run réel de batteries-j3.yml (run 48759282472, branche batteries/j3-k1-essai, lot K1) : un
// essai de non-régression sur son journal enregistré (réduit aux étapes utiles), qui ne pouvait pas exister avant le run ;
// il passe dès son ajout. Il fixe la forme des lignes de la batterie (« @@ <case> », « @@ tache », « @@ verdict »).
test('releve-ci : le journal enregistré d\'un run de batteries-j3.yml (lignes des cases, résumés des tranches, verdicts)', async () => {
  const r = await releverRun({ run: 48759282472, depot: 'depot/plasmode', api: apiEnregistree([]) });
  assert.equal(r.workflow, 'Batteries J3');
  assert.equal(r.branche, 'batteries/j3-k1-essai');
  assert.deepEqual(r.taches.map(t => [t.nom.split(' ')[0], t.conclusion]), [['plan', 'success'], ['tranche', 'success'], ['tranche', 'success'], ['agreger', 'success']]);
  assert.equal(r.fichiers['J1-11-eveil-ecran-1-25'].length, 25);
  assert.deepEqual(r.fichiers['J1-11-eveil-ecran-1-25'].map(l => l.graine), Array.from({ length: 25 }, (_, k) => k + 1));
  assert.equal(r.fichiers['J2-38-contact-scripte-1-2'].length, 2);
  assert.deepEqual(r.fichiers.tache.map(t => [t.id, t.parties, t.code]).sort(), [['J1-11-eveil-ecran-1-25', 25, 0], ['J2-38-contact-scripte-1-2', 2, 0]]);
  assert.equal(r.tempsCalcul.secondes, +(r.fichiers.tache.reduce((a, t) => a + t.tempsCalcul, 0)).toFixed(6));
  assert.equal(r.occupation.secondes, 62);
  assert.equal(r.verdicts.length, 2);
  const j111 = r.verdicts.find(v => v.critere === 'J1-11');
  assert.deepEqual([j111.parties, j111.victoires, j111.d13.decision], [25, 25, 'passe']);
  assert.ok(r.verdicts.some(v => v['J2-38']));
});

// Ajoutés après la contre-épreuve de K1-1 (docs/v2/j3/contre-k1.md, D5 et D6).

test('releve-ci : J3-108 compare l\'empreinte ; deux lignes qui ne diffèrent que par elle sont un écart (D5)', () => {
  // la mutation « sansTemps ôte aussi empreinte » survivait aux six essais : le seuil de J3-108 nomme l'empreinte
  const ci = [{ critere: 'J1-11', lieu: 'eveil', automate: 'ecran', graine: 1, issue: { etat: 'gagne', tic: 1400 }, empreinte: 2214464264, temps: 6091 }];
  const co = [{ ...ci[0], empreinte: 2214464265, temps: 812 }];
  const r = comparerLignes(ci, co);
  assert.equal(r.egales, 0);
  assert.deepEqual(r.ecarts.map(e => [e.graine, e.ci.empreinte, e.conteneur.empreinte]), [[1, 2214464264, 2214464265]]);
  assert.equal(sansTemps(ci[0]).empreinte, 2214464264);
});

test('releve-ci : une ligne en double, d\'un côté ou de l\'autre, est un écart (D6)', () => {
  // avant : 50 lignes de CI (25 en double) contre 25 au conteneur rendaient { egales: 25, ecarts: [] } et le code 0
  const co = Array.from({ length: 25 }, (_, k) => ({ critere: 'J1-11', lieu: 'eveil', automate: 'ecran', graine: k + 1, empreinte: 1000 + k, temps: 5 }));
  const double = comparerLignes([...co, ...co], co);
  assert.equal(double.ecarts.length, 25, JSON.stringify(double.ecarts.slice(0, 2)));
  assert.deepEqual(double.ecarts.map(e => [e.graine, e.double]), co.map(l => [l.graine, 'ci']));
  assert.deepEqual(comparerLignes(co, [...co, co[3]]).ecarts.map(e => [e.graine, e.double]), [[4, 'conteneur']]);
  assert.deepEqual(comparerLignes(co, co), { egales: 25, ecarts: [] });
});

// Ajouté à la reprise de K1-1 : le run 48767352421 (branche batteries/j3-k1-2026-12-11-refus, tâche plan refusée par
// --branche) a deux tâches sautées, sans journal ; `gh api …/jobs/<id>/logs` y rend HTTP 404 et le relevé échouait.
test('releve-ci : un run dont des tâches sont sautées (plan refusé) se relève ; seul le journal des tâches jouées est lu', async () => {
  const appels = [];
  const api = chemin => {
    appels.push(chemin);
    if (chemin.endsWith('/runs/9')) return JSON.stringify({ id: 9, name: 'Batteries J3', head_branch: 'batteries/x', head_sha: 'abc', conclusion: 'failure' });
    if (/jobs\?per_page=100&page=1$/.test(chemin)) return JSON.stringify({ total_count: 3, jobs: [
      { id: 1, name: 'plan', conclusion: 'failure', started_at: '2026-12-11T10:49:47Z', completed_at: '2026-12-11T10:49:53Z' },
      { id: 2, name: 'tranche', conclusion: 'skipped', started_at: '2026-12-11T10:49:54Z', completed_at: '2026-12-11T10:49:54Z' },
      { id: 3, name: 'agreger', conclusion: 'skipped', started_at: '2026-12-11T10:49:54Z', completed_at: '2026-12-11T10:49:54Z' },
    ] });
    if (chemin.endsWith('/jobs/1/logs')) return '2026-12-11T10:49:52.1Z branche refusée : batteries/de-trop.txt\n';
    throw new Error(`gh api ${chemin} : gh: HTTP 404`);
  };
  const r = await releverRun({ run: 9, depot: 'depot/plasmode', api });
  assert.deepEqual(r.taches.map(t => [t.nom, t.conclusion, t.duree]), [['plan', 'failure', 6], ['tranche', 'skipped', 0], ['agreger', 'skipped', 0]]);
  assert.equal(r.occupation.secondes, 6);
  assert.deepEqual(appels.filter(c => c.endsWith('/logs')), ['repos/depot/plasmode/actions/jobs/1/logs']);
});
