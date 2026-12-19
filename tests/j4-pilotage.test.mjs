// PLASMODE v2 — tools/verif-j4.mjs, le pilotage du J4 (cahier du J4, § 3.1, § 7.1 et § 7.3 ; J4-72 (a), (b), (d) ; lot K4).
//
// verif-j4 importe de verif-j3 ce qui se lit tel quel (matrice, verifierBranche, lireCommits, lireTaches,
// sansBranchesExterieures, verifierTaches, registreMd et les états) et ne redéfinit que ses constantes : BASE_J4 = 61ab479,
// LIEUX_J4, FICHIER_LIVRAISONS_J4, FUSIONS_J3, EXCEPTIONS_TACHES_J4. Ce qui porte en dur les lieux ou les identifiants du
// J3 (lirePlan, verifierPlan, criteresDuCahier, verifierRegistre) a son pendant du J4.
//
//   (a) --taches : l'historique de j4 depuis 61ab479 contre docs/v2/j4/taches.md ; les commits venus de j3 par une fusion
//       F-n (fusion^1..fusion^2) ne sont pas lus, la fusion est excusée sous « fusion » par son entrée de FUSIONS_J3 ;
//   (b) chaque fusion de j3 dans j4 est inscrite dans FUSIONS_J3 avec sa tâche F-n et sa décision ; une fusion non inscrite
//       est relevée ;
//   (d) --batteries : aucun lieu non livré (docs/v2/j4/livraisons.json) en batterie, hors la ligne B6 de sa tranche
//       (J4-54, plan.lot égal à la tranche du lieu) ;
//   le registre des critères : les 72 critères J4-01 à J4-72 du cahier, au registre docs/v2/j4/criteres.json, « a faire »
//   au lot K4, et criteres.md rendu du JSON.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';

const RACINE = fileURLToPath(new URL('..', import.meta.url));
const V = () => import('../tools/verif-j4.mjs');
const lancer = (args, input) => spawnSync(process.execPath, ['tools/verif-j4.mjs', ...args], { cwd: RACINE, encoding: 'utf8', input });

const LIEUX = [
  ['noir', 10, 11, 3, 'L11'], ['leviathan', 11, 12, 3, 'L12'], ['grandbac', 12, 13, 3, 'L13'], ['couvercle', 13, 14, 3, 'L14'],
  ['siphon', 14, 15, 4, 'L15'], ['reserve', 15, 16, 4, 'L16'], ['murs', 16, 17, 4, 'L17'],
];

test('J4-72 : les constantes de verif-j4 (base, lieux, registre des livraisons, fusions)', async () => {
  const v = await V();
  assert.equal(v.BASE_J4, '61ab479');
  assert.equal(v.FICHIER_LIVRAISONS_J4, 'docs/v2/j4/livraisons.json');
  assert.ok(Object.isFrozen(v.LIEUX_J4));
  assert.deepEqual(v.LIEUX_J4.map(l => [l.lieu, l.rang, l.numero, l.acte, l.tranche]), LIEUX);
  for (const l of v.LIEUX_J4) assert.equal(l.commande, `node tools/verif-lieux-j4.mjs --lieu ${l.lieu}`, l.lieu);
  assert.ok(Array.isArray(v.FUSIONS_J3) && Object.isFrozen(v.FUSIONS_J3));
  assert.deepEqual(v.verifierFusionsJ3(v.FUSIONS_J3, v.lireTachesJ4()), [], 'chaque fusion inscrite a sa tâche F-n au registre et sa décision');
  // ce que verif-j4 reprend de verif-j3 est la même fonction
  const j3 = await import('../tools/verif-j3.mjs');
  for (const n of ['matrice', 'verifierBranche', 'lireCommits', 'lireTaches', 'sansBranchesExterieures', 'verifierTaches', 'registreMd', 'ETATS']) assert.equal(v[n], j3[n], n);
});

test('J4-72 (b) : une fusion de j3 n\'est admise qu\'inscrite à FUSIONS_J3, avec sa tâche F-n au registre et sa décision', async () => {
  const { verifierFusionsJ3 } = await V();
  const tache = (codes, verdict = 'rendue') => ({ genre: 'tâche', lot: 'F-1', tache: `${codes} : fusion de j3`, codes: [codes], agent: 'directeur', premier: 'abc1234', dernier: 'abc1234', verdict });
  const f = { commit: 'abc1234', tache: 'F-1', decision: '§ 7.3, F-1', raison: 'fusion de j3 après K4' };
  assert.deepEqual(verifierFusionsJ3([f], [tache('F-1')]), []);
  assert.deepEqual(verifierFusionsJ3([f], []), ['abc1234 : tâche F-1 absente du registre des tâches']);
  assert.deepEqual(verifierFusionsJ3([{ ...f, tache: 'K4-1' }], [tache('K4-1')]), ['abc1234 : la tâche d\'une fusion est F-n (K4-1)']);
  assert.deepEqual(verifierFusionsJ3([{ ...f, decision: '' }], [tache('F-1')]), ['abc1234 : décision manquante']);
  assert.deepEqual(verifierFusionsJ3([{ ...f, commit: 'xyz' }], [tache('F-1')]), ['xyz : commit (7 à 40 chiffres hexadécimaux)']);
  assert.deepEqual(verifierFusionsJ3([f, f], [tache('F-1')]), ['abc1234 : deux fois dans FUSIONS_J3']);
});

// Dépôt git temporaire : j4 part de v2, j3 avance de deux commits de code, j4 a sa tâche (essai puis code), puis le
// directeur fusionne j3 dans j4 (tâche F-1). Sans l'entrée de FUSIONS_J3, la fusion est relevée et les deux commits de j3
// sont « hors tâche » ; avec elle, ils ne sont pas lus et la fusion est excusée, avec sa décision.
test('J4-72 (a) et (b) : --taches ne lit pas les commits venus de j3 par une fusion inscrite, et relève une fusion non inscrite', async () => {
  const { lireCommitsJ4, verifierTachesJ4 } = await V();
  const d = mkdtempSync(join(tmpdir(), 'fusion-j4-'));
  // (refondu avant le commit du code : chaque commit a sa date, une minute après le précédent, pour que l'ordre de `git log`
  // soit celui de l'essai ; à la même seconde, un commit de j3 pouvait se lire entre l'essai et le code de K4-1, dans la
  // tâche ; forme d'avant : « const g = (...a) => { const r = spawnSync('git', a, { cwd: d, encoding: 'utf8' }); … }; »)
  let minute = 0;
  const g = (...a) => {
    const date = new Date(Date.UTC(2027, 0, 1, 0, minute++)).toISOString();
    const r = spawnSync('git', a, { cwd: d, encoding: 'utf8', env: { ...process.env, GIT_AUTHOR_DATE: date, GIT_COMMITTER_DATE: date } });
    assert.equal(r.status, 0, r.stderr); return r.stdout.trim();
  };
  const ecrire = (f, x) => writeFileSync(join(d, f), x);
  try {
    g('init', '-q', '-b', 'v2'); g('config', 'user.email', 'essai@exemple.invalid'); g('config', 'user.name', 'essai'); g('config', 'commit.gpgsign', 'false');
    ecrire('a.js', '1\n'); g('add', '.'); g('commit', '-q', '-m', 'v2');
    const base = g('rev-parse', 'HEAD');
    g('checkout', '-q', '-b', 'j3');
    ecrire('b.js', '1\n'); g('add', '.'); g('commit', '-q', '-m', 'j3 : code 1');
    ecrire('b.js', '2\n'); g('commit', '-q', '-am', 'j3 : code 2');
    g('checkout', '-q', 'v2'); g('checkout', '-q', '-b', 'j4');
    spawnSync('mkdir', ['-p', join(d, 'tests')]);
    ecrire('tests/k.test.mjs', '1\n'); g('add', '.'); g('commit', '-q', '-m', 'K4 : essai');
    const essai = g('rev-parse', '--short=7', 'HEAD');
    ecrire('a.js', '2\n'); g('commit', '-q', '-am', 'K4 : code');
    const code = g('rev-parse', '--short=7', 'HEAD');
    // (refondu avant le commit du code : le compte rendu de la contre-épreuve est sous docs/, comme au dépôt ; un fichier à
    // la racine est du code pour verifierTaches du J3 (estCode), et la contre-épreuve devenait « hors tâche » ; forme
    // d'avant : « ecrire('notes.md', 'contre-épreuve\n'); g('add', '.'); g('commit', '-q', '-m', 'K4 : contre-épreuve'); »)
    spawnSync('mkdir', ['-p', join(d, 'docs')]);
    ecrire('docs/contre-k4.md', 'contre-épreuve\n'); g('add', '.'); g('commit', '-q', '-m', 'K4 : contre-épreuve');
    const contre = g('rev-parse', '--short=7', 'HEAD');
    g('merge', '-q', '--no-ff', '--no-edit', 'j3');
    const fusion = g('rev-parse', '--short=7', 'HEAD');
    const taches = [
      { genre: 'tâche', lot: 'K4', tache: 'K4-1 : pilotage', codes: ['K4-1'], agent: 'agent K4', premier: essai, dernier: code, verdict: 'rendue' },
      { genre: 'contre-épreuve', lot: 'K4', tache: 'K4-1 : contre', codes: ['K4-1'], agent: 'contradicteur', premier: contre, dernier: contre, verdict: 'tenu' },
      { genre: 'tâche', lot: 'F-1', tache: 'F-1 : fusion de j3', codes: ['F-1'], agent: 'directeur', premier: fusion, dernier: fusion, verdict: 'rendue' },
    ];
    const F = [{ commit: fusion, tache: 'F-1', decision: '§ 3.1, F-1', raison: 'fusion de j3 dans j4 (essai)' }];
    const avec = verifierTachesJ4(taches, lireCommitsJ4({ base, depot: d, fusions: F }), { fusions: F });
    assert.deepEqual(avec.violations, [], JSON.stringify(avec));
    assert.deepEqual(avec.excusees.map(x => [x.regle, x.commit, x.decision]), [['fusion', fusion, '§ 3.1, F-1']]);
    assert.deepEqual(avec.attentes.map(x => x.tache), ['F-1'], 'la fusion attend sa contre-épreuve (npm test, --codes, verdicts des lieux livrés)');
    const sans = verifierTachesJ4(taches, lireCommitsJ4({ base, depot: d, fusions: [] }), { fusions: [] });
    assert.ok(sans.violations.some(v => v.regle === 'fusion' && v.commit === fusion), JSON.stringify(sans.violations));
    assert.equal(sans.violations.filter(v => v.regle === 'commit hors tâche').length, 2, 'les deux commits de j3 sont relevés hors tâche');
  } finally { rmSync(d, { recursive: true, force: true }); }
});

test('J4-72 (a) : sur le dépôt, node tools/verif-j4.mjs --taches tient le registre docs/v2/j4/taches.md, qui porte la tâche K4-1', async () => {
  const { lireTachesJ4 } = await V();
  const k4 = lireTachesJ4().find(t => t.genre === 'tâche' && t.codes.includes('K4-1'));
  assert.ok(k4, 'la tâche K4-1 est au registre');
  assert.equal(k4.lot, 'K4');
  const c = lancer(['--taches']);
  assert.equal(c.status, 0, c.stdout + c.stderr);
  const r = JSON.parse(c.stdout);
  assert.equal(r.ok, true);
  assert.deepEqual(r.violations, []);
});

test('J4-72 (d) : le registre des livraisons se lit ; un lieu livré suit l\'ordre des tranches et nomme son commit et sa relecture', async () => {
  const { lireLivraisonsJ4, verifierLivraisonsJ4 } = await V();
  const doc = JSON.parse(readFileSync(join(RACINE, 'docs/v2/j4/livraisons.json'), 'utf8'));
  assert.deepEqual(doc.livraisons, [], 'au lot K4, aucun lieu n\'est livré');
  assert.deepEqual(lireLivraisonsJ4(), []);
  assert.deepEqual(verifierLivraisonsJ4(doc), []);
  const l = (lieu, x = {}) => ({ lieu, commit: 'abc1234', date: '2027-01-15', tache: 'L11-7', relecture: 'docs/v2/j4/relecture-noir.md', ...x });
  assert.deepEqual(verifierLivraisonsJ4({ livraisons: [l('noir')] }), []);
  assert.deepEqual(verifierLivraisonsJ4({ livraisons: [l('noir'), l('leviathan', { tache: 'L12-7' })] }), []);
  assert.deepEqual(verifierLivraisonsJ4({ livraisons: [l('leviathan')] }), ['leviathan : livré avant noir (l\'ordre des tranches, § 7.1)']);
  assert.deepEqual(verifierLivraisonsJ4({ livraisons: [l('egout')] }), ['egout : lieu inconnu de LIEUX_J4']);
  assert.deepEqual(verifierLivraisonsJ4({ livraisons: [l('noir'), l('noir')] }), ['noir : livré deux fois']);
  assert.deepEqual(verifierLivraisonsJ4({ livraisons: [l('noir', { commit: 'zz' })] }), ['noir : commit (7 à 40 chiffres hexadécimaux)']);
  assert.deepEqual(verifierLivraisonsJ4({ livraisons: [l('noir', { relecture: '' })] }), ['noir : relecture neuve (J4-69) non nommée']);
  assert.deepEqual(verifierLivraisonsJ4({ livraisons: [l('noir', { date: '15/01' })] }), ['noir : date (AAAA-MM-JJ)']);
  assert.deepEqual(verifierLivraisonsJ4({}), ['livraisons : un tableau']);
});

test('J4-72 (d) : --batteries refuse un lieu non livré, accepte un lieu livré, et la ligne B6 (J4-54) de la tranche du lieu', async () => {
  const { lirePlanJ4, verifierPlanJ4 } = await V();
  const plan = (lot, cases) => lirePlanJ4(JSON.stringify({ lot, cases }));
  const c = (critere, lieu, graines = [1, 25]) => ({ critere, lieu, automate: 'scripte', graines });
  const noirLivre = [{ lieu: 'noir', commit: 'abc1234', date: '2027-01-15', tache: 'L11-7', relecture: 'r.md' }];
  // aucun lieu livré : refus
  let r = verifierPlanJ4(plan('b2', [c('J4-55', 'noir')]), { livraisons: [] });
  assert.equal(r.ok, false);
  assert.deepEqual(r.refus, [{ lieu: 'noir', raisons: ['noir non livré (docs/v2/j4/livraisons.json)'] }]);
  // livré : accepté
  assert.equal(verifierPlanJ4(plan('b2', [c('J4-55', 'noir')]), { livraisons: noirLivre }).ok, true);
  // la ligne B6 de sa tranche : J4-54, plan.lot = la tranche du lieu
  assert.equal(verifierPlanJ4(plan('L11', [c('J4-54', 'noir', [11, 30])]), { livraisons: [] }).ok, true);
  // B6 d'une autre tranche, ou un autre critère sous le lot de la tranche : refus
  assert.equal(verifierPlanJ4(plan('L12', [c('J4-54', 'noir', [11, 30])]), { livraisons: [] }).ok, false);
  assert.equal(verifierPlanJ4(plan('L11', [c('J4-55', 'noir')]), { livraisons: [] }).ok, false);
  // un lieu livré et un non livré dans le même plan : refus du second seul
  r = verifierPlanJ4(plan('b2', [c('J4-55', 'noir'), c('J4-55', 'leviathan')]), { livraisons: noirLivre });
  assert.deepEqual(r.refus.map(x => x.lieu), ['leviathan']);
  // le plan : critères du J4 (ou J1 à J3 rejoués), lieux du J4, tranches de 25 graines au plus
  assert.throws(() => plan('b2', [c('J4-55', 'dedale')]), /lieu inconnu dedale/);
  assert.throws(() => plan('b2', [c('J5-01', 'noir')]), /critère/);
  assert.throws(() => plan('b2', [c('J4-55', 'noir', [1, 26])]), /au plus 25 graines/);
  assert.throws(() => plan('b2', [{ critere: 'J4-55', graines: [1, 2] }]), /sans lieu/);
  // la ligne de commande : sur le dépôt (aucun lieu livré), un plan du Noir est refusé, code 1
  const x = lancer(['--batteries', '-'], JSON.stringify({ lot: 'b2', cases: [c('J4-55', 'noir')] }));
  assert.equal(x.status, 1, x.stdout + x.stderr);
  assert.match(x.stderr, /lieu non livré : noir/);
  const y = lancer(['--batteries', '-'], JSON.stringify({ lot: 'L11', cases: [c('J4-54', 'noir', [11, 30])] }));
  assert.equal(y.status, 0, y.stdout + y.stderr);
});

test('J4-72 : le registre des critères porte les 72 critères J4-01 à J4-72 du cahier, « a faire » au lot K4 ; criteres.md suit le JSON', async () => {
  const { verifierRegistreJ4, registreMdJ4, criteresDuCahierJ4 } = await V();
  const cahier = readFileSync(join(RACINE, 'tests/donnees/criteres-cahier-j4.tsv'), 'utf8').split('\n').filter(l => l && !l.startsWith('#')).map(l => { const [id, titre] = l.split('\t'); return { id, titre }; });
  assert.equal(cahier.length, 72);
  assert.deepEqual(cahier.map(c => c.id), Array.from({ length: 72 }, (_, k) => `J4-${String(k + 1).padStart(2, '0')}`));
  const registre = JSON.parse(readFileSync(join(RACINE, 'docs/v2/j4/criteres.json'), 'utf8'));
  const r = verifierRegistreJ4(registre, { cahier });
  assert.equal(r.ok, true, JSON.stringify(r));
  assert.equal(registre.criteres.length, 72);
  assert.ok(registre.criteres.every(c => c.etat === 'a faire'), 'au lot K4, tout est « a faire »');
  for (const c of registre.criteres) assert.ok(c.partie >= 1 && c.partie <= 5, `${c.id} : partie ${c.partie}`);
  assert.equal(readFileSync(join(RACINE, 'docs/v2/j4/criteres.md'), 'utf8'), registreMdJ4(registre));
  // les mutations du registre sont vues
  const sans = { ...registre, criteres: registre.criteres.slice(1) };
  assert.deepEqual(verifierRegistreJ4(sans, { cahier }).manquants, ['J4-01']);
  const faux = { ...registre, criteres: registre.criteres.map(c => (c.id === 'J4-02' ? { ...c, etat: 'fini' } : c)) };
  assert.deepEqual(verifierRegistreJ4(faux, { cahier }).incomplets, ['J4-02']);
  const j3 = { ...registre, criteres: [...registre.criteres, { ...registre.criteres[0], id: 'J3-01' }] };
  assert.deepEqual(verifierRegistreJ4(j3, { cahier }).incomplets, ['J3-01']);
  // la lecture du cahier : titres « #### J4-nn Titre »
  assert.deepEqual(criteresDuCahierJ4('#### J4-01 Le troisième nutriment\ntexte\n#### J4-72 Pilotage du J4\n**J4-03 pas un titre**'), [
    { id: 'J4-01', titre: 'Le troisième nutriment' }, { id: 'J4-72', titre: 'Pilotage du J4' }]);
  const x = lancer(['--registre']);
  assert.equal(x.status, 0, x.stdout + x.stderr);
  assert.equal(JSON.parse(x.stdout).criteres, 72);
});

test('J4-72 : le registre des tâches et la dette du J4 existent, au format de ceux du J3', () => {
  const taches = readFileSync(join(RACINE, 'docs/v2/j4/taches.md'), 'utf8');
  assert.match(taches, /\| Genre \| Lot \| Tâche \| Agent \| Premier commit \| Dernier commit \| Mutations \| Verdict \| Rapport \|/);
  const dette = readFileSync(join(RACINE, 'docs/v2/j4/dette.md'), 'utf8');
  // la dette nommée reprise du J3 : les six essais permis en échec (contournement de coupe de tronc, vraie boucle,
  // exploration clairsemée, les deux famines du tiers lointain, trésor à deux nutriments)
  for (const m of [/coupe de tronc/, /vraie boucle/, /clairsemée/, /tiers lointain/, /deux nutriments/]) assert.match(dette, m);
});
