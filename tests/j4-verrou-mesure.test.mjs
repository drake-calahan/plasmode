// PLASMODE v2 — tools/verrou-mesure.mjs, le verrou de mesure (cahier du J4, § 8 règle 16 ; décision ouverte 49, adoptée et
// précisée au § 0.5 ; lot K4).
//
// Toute mesure de coût du J4 au conteneur passe par l'outil :
//   - verrou exclusif `plasmode-mesure.verrou` dans le dossier temporaire du système (création exclusive, retiré à la fin,
//     périmé après 3 h) : une seconde mesure du J4 est refusée tant que la première le tient ;
//   - il attend au plus 45 minutes, vérifié toutes les 30 s, qu'aucun processus `node` ne tourne depuis l'arbre de j3
//     (PLASMODE_J3), ni aucun autre que lui-même (ses ascendants et ses descendants compris) depuis l'arbre de j4
//     (PLASMODE_J4) ; passé ce délai, il refuse, et la tâche revient au directeur ;
//   - en voie 2 (conteneur calme), il exige de plus une charge ≤ 1,5 ;
//   - il inscrit l'heure de début et de fin au relevé.
// Les dépendances (liste des processus, horloge, sommeil, charge, dossier du verrou) s'injectent : les essais n'attendent
// pas 45 minutes. Un essai lit les vrais processus (/proc) ; les essais de la ligne de commande pointent PLASMODE_J3,
// PLASMODE_J4 et TMPDIR sur des dossiers temporaires vides, pour ne voir ni la file j3 ni les autres essais de npm test.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { spawn, spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';

const RACINE = fileURLToPath(new URL('..', import.meta.url));
const V = () => import('../tools/verrou-mesure.mjs');
const temporaire = nom => mkdtempSync(join(tmpdir(), `verrou-${nom}-`));

test('règle 16 : les constantes du verrou (nom, péremption 3 h, attente 45 min par pas de 30 s, charge 1,5 en voie 2)', async () => {
  const v = await V();
  assert.equal(v.NOM_VERROU, 'plasmode-mesure.verrou');
  assert.equal(v.PERIME_MS, 3 * 3600 * 1000);
  assert.equal(v.ATTENTE_MAX_MS, 45 * 60 * 1000);
  assert.equal(v.PAS_MS, 30 * 1000);
  assert.equal(v.CHARGE_VOIE_2, 1.5);
  assert.equal(v.cheminVerrou('/x/y'), join('/x/y', 'plasmode-mesure.verrou'));
});

test('règle 16 : le verrou est exclusif, retiré à la fin par son seul détenteur, et repris quand il est périmé (3 h)', async () => {
  const { prendreVerrou, rendreVerrou, cheminVerrou, PERIME_MS } = await V();
  const d = temporaire('excl');
  try {
    const t0 = Date.parse('2026-12-19T10:00:00Z');
    const a = prendreVerrou({ dossier: d, maintenant: t0, pid: 101 });
    assert.equal(a.ok, true);
    assert.equal(a.chemin, cheminVerrou(d));
    assert.deepEqual(JSON.parse(readFileSync(a.chemin, 'utf8')), { pid: 101, debut: new Date(t0).toISOString() });
    const b = prendreVerrou({ dossier: d, maintenant: t0 + 1000, pid: 202 });
    assert.equal(b.ok, false);
    assert.match(b.raison, /tenu par le processus 101 depuis 2026-12-19T10:00:00/);
    // juste avant 3 h : toujours tenu ; à 3 h passées : périmé, repris
    assert.equal(prendreVerrou({ dossier: d, maintenant: t0 + PERIME_MS, pid: 202 }).ok, false);
    const c = prendreVerrou({ dossier: d, maintenant: t0 + PERIME_MS + 1, pid: 202 });
    assert.equal(c.ok, true);
    assert.equal(c.repris, 101, 'le verrou périmé du processus 101 est repris, et dit tel');
    // un autre processus ne retire pas le verrou ; son détenteur, si
    assert.equal(rendreVerrou(c.chemin, 101), false);
    assert.ok(existsSync(c.chemin));
    assert.equal(rendreVerrou(c.chemin, 202), true);
    assert.ok(!existsSync(c.chemin));
    // un verrou illisible (écrit à moitié) est tenu tant que son fichier n'a pas 3 h
    writeFileSync(cheminVerrou(d), '{');
    assert.equal(prendreVerrou({ dossier: d, maintenant: Date.now(), pid: 303 }).ok, false);
  } finally { rmSync(d, { recursive: true, force: true }); }
});

test('règle 16 : les processus gênants : node depuis j3, ou node depuis j4 hors de soi, de ses ascendants et de ses descendants', async () => {
  const { processusGenants } = await V();
  const j3 = '/srv/plasmode-j3', j4 = '/srv/plasmode-j4';
  const P = (pid, ppid, cwd, argv, nom = 'node') => ({ pid, ppid, cwd, argv, nom });
  const liste = [
    P(1, 0, '/', ['/sbin/init'], 'init'),
    P(10, 1, '/home', ['bash'], 'bash'),
    P(11, 10, j4, ['node', '/usr/lib/node_modules/npm/bin/npm-cli.js', 'test'], 'node'),  // npm, ascendant de soi
    P(12, 11, j4, ['node', 'tools/verrou-mesure.mjs', '--', 'node', 'tools/perf.mjs'], 'node'), // soi
    P(13, 12, j4, ['node', 'tools/perf.mjs'], 'node'),                                    // descendant : la mesure
    P(20, 1, j3, ['node', '--test', 'tests/**/*.test.mjs'], 'node'),                      // la file j3 teste
    P(21, 1, '/tmp', ['node', `${j3}/tools/arene.mjs`], 'node'),                         // j3 par son chemin
    P(22, 1, j3, ['bash', 'tools/x.sh'], 'bash'),                                         // pas node
    P(23, 1, '/srv/plasmode-j3-essai', ['node', 'x.mjs'], 'node'),                       // autre arbre au même préfixe
    P(30, 1, `${j4}/tests`, ['node', 'tests/j4-plages.test.mjs'], 'node'),               // un autre node de j4
    P(31, 1, '/tmp', ['/usr/bin/node', '/opt/autre.mjs'], 'node'),                        // node ailleurs
    P(40, 1, j3, ['/usr/local/bin/node', 'tools/perf.mjs'], 'MainThread'),               // node par son exécutable
  ];
  const g = processusGenants(liste, { j3, j4, soi: 12 });
  assert.deepEqual(g.map(x => [x.pid, x.arbre]), [[20, 'j3'], [21, 'j3'], [30, 'j4'], [40, 'j3']]);
  assert.deepEqual(processusGenants(liste, { j3, j4: null, soi: 12 }).map(x => x.pid), [20, 21, 40], 'sans PLASMODE_J4, seul j3 compte');
});

test('règle 16 : l\'attente : au plus 45 minutes, par pas de 30 s, puis refus ; en voie 2, la charge ≤ 1,5 est exigée', async () => {
  const { attendreCalme } = await V();
  const horloge = () => { let t = 0; return { maintenant: () => t, dormir: async ms => { t += ms; } }; };
  const genant = { pid: 20, arbre: 'j3', argv: ['node'], cwd: '/srv/plasmode-j3' };
  // le gênant part après trois vérifications : 90 s d'attente
  let h = horloge(), n = 0;
  let r = await attendreCalme({ genants: () => (n++ < 3 ? [genant] : []), charge: () => 0.5, voie: 3, horloge: h.maintenant, dormir: h.dormir });
  assert.deepEqual([r.ok, r.attenteMs, r.verifications], [true, 90000, 4]);
  // le gênant reste : refus à 45 minutes, après 91 vérifications (0, 30 s, …, 45 min)
  h = horloge(); n = 0;
  r = await attendreCalme({ genants: () => { n++; return [genant]; }, charge: () => 0.5, voie: 3, horloge: h.maintenant, dormir: h.dormir });
  assert.equal(r.ok, false);
  assert.equal(r.attenteMs, 45 * 60 * 1000);
  assert.equal(n, 91);
  assert.match(r.raison, /node tourne depuis l'arbre de j3 \(processus 20\) après 45 min/);
  // voie 2 : la charge 2,0 retient ; descendue à 1,2, la mesure part ; voie 3 : la charge ne compte pas
  h = horloge(); n = 0;
  r = await attendreCalme({ genants: () => [], charge: () => (n++ < 2 ? 2.0 : 1.2), voie: 2, horloge: h.maintenant, dormir: h.dormir });
  assert.deepEqual([r.ok, r.attenteMs, r.charge], [true, 60000, 1.2]);
  h = horloge();
  r = await attendreCalme({ genants: () => [], charge: () => 1.6, voie: 2, horloge: h.maintenant, dormir: h.dormir });
  assert.equal(r.ok, false);
  assert.match(r.raison, /charge 1,6 > 1,5 \(voie 2\) après 45 min/);
  h = horloge();
  r = await attendreCalme({ genants: () => [], charge: () => 3.9, voie: 3, horloge: h.maintenant, dormir: h.dormir });
  assert.deepEqual([r.ok, r.attenteMs], [true, 0]);
});

test('règle 16 : la liste des vrais processus (/proc) voit un node lancé depuis l\'arbre de j3', async () => {
  const { listerProcessus, processusGenants } = await V();
  const j3 = temporaire('j3'), j4 = temporaire('j4');
  const enfant = spawn(process.execPath, ['-e', 'setTimeout(() => {}, 20000)'], { cwd: j3, stdio: 'ignore' });
  try {
    await new Promise(r => setTimeout(r, 300));
    const liste = listerProcessus();
    const moi = liste.find(p => p.pid === process.pid);
    assert.ok(moi && moi.argv.length > 0, 'le processus de l\'essai est lu');
    const lui = liste.find(p => p.pid === enfant.pid);
    assert.ok(lui, 'le processus enfant est lu');
    assert.equal(lui.cwd, j3);
    assert.equal(lui.ppid, process.pid);
    const g = processusGenants(liste, { j3, j4, soi: process.pid });
    // l'enfant est un descendant de soi : il ne gêne pas ; vu depuis un « soi » sans parenté (un pid qui n'existe pas), il
    // gêne. (Refondu avant le commit du code : le pid 1 est l'ascendant de tous les processus, donc tous ses descendants ;
    // forme d'avant : « vu depuis un autre « soi » (le pid 1), il gêne » et « processusGenants(liste, { j3, j4, soi: 1 }) ».)
    assert.ok(!g.some(p => p.pid === enfant.pid), 'un descendant de soi ne gêne pas');
    assert.deepEqual(processusGenants(liste, { j3, j4, soi: -1 }).filter(p => p.pid === enfant.pid).map(p => p.arbre), ['j3']);
  } finally { enfant.kill('SIGKILL'); rmSync(j3, { recursive: true, force: true }); rmSync(j4, { recursive: true, force: true }); }
});

// La ligne de commande, dans des dossiers temporaires vides (TMPDIR pour le verrou, PLASMODE_J3, PLASMODE_J4).
function bac() {
  const d = temporaire('cli'), dirs = { tmp: join(d, 'tmp'), j3: join(d, 'j3'), j4: join(d, 'j4') };
  for (const x of Object.values(dirs)) mkdirSync(x);
  const env = { ...process.env, TMPDIR: dirs.tmp, PLASMODE_J3: dirs.j3, PLASMODE_J4: dirs.j4 };
  const lancer = (args, e = env) => spawnSync(process.execPath, ['tools/verrou-mesure.mjs', ...args], { cwd: RACINE, encoding: 'utf8', env: e, timeout: 60000 });
  return { d, ...dirs, env, lancer, fin: () => rmSync(d, { recursive: true, force: true }) };
}

test('règle 16 : la ligne de commande lance la mesure sous le verrou, inscrit début et fin au relevé, rend le code de la mesure, retire le verrou', async () => {
  const b = bac();
  try {
    const releve = join(b.d, 'releve.jsonl');
    writeFileSync(releve, '{"avant":1}\n');
    const r = b.lancer(['--releve', releve, '--', process.execPath, '-e', 'process.exit(7)']);
    assert.equal(r.status, 7, r.stdout + r.stderr);
    const lignes = readFileSync(releve, 'utf8').trim().split('\n').map(l => JSON.parse(l));
    assert.deepEqual(lignes[0], { avant: 1 }, 'le relevé est complété, non réécrit');
    const v = lignes[1].verrou;
    assert.ok(v, readFileSync(releve, 'utf8'));
    assert.ok(Date.parse(v.debut) <= Date.parse(v.fin), 'début et fin, heures ISO');
    assert.equal(v.code, 7);
    assert.equal(v.voie, 3);
    assert.deepEqual(v.commande, [process.execPath, '-e', 'process.exit(7)']);
    assert.equal(typeof v.chargeDebut, 'number');
    assert.ok(!existsSync(join(b.tmp, 'plasmode-mesure.verrou')), 'le verrou est retiré à la fin');
    // la voie 2 se déclare ; le code 0 passe
    const r2 = b.lancer(['--voie', '2', '--attente', '0', '--releve', releve, '--', process.execPath, '-e', '0']);
    assert.ok(r2.status === 0 || /charge/.test(r2.stderr), r2.stdout + r2.stderr);
  } finally { b.fin(); }
});

test('règle 16 : la ligne de commande refuse sans PLASMODE_J3, quand le verrou est tenu, et quand un node de j3 tourne au-delà de l\'attente', async () => {
  const b = bac();
  const marque = join(b.d, 'joue');
  const mesure = ['--', process.execPath, '-e', `require('node:fs').writeFileSync(${JSON.stringify(marque)}, '1')`];
  try {
    const { PLASMODE_J3, ...sansJ3 } = b.env;
    let r = b.lancer(mesure, sansJ3);
    assert.equal(r.status, 2, r.stderr);
    assert.match(r.stderr, /PLASMODE_J3/);
    // le verrou tenu par un processus vivant (celui de l'essai) : refus, la mesure ne part pas
    writeFileSync(join(b.tmp, 'plasmode-mesure.verrou'), JSON.stringify({ pid: process.pid, debut: new Date().toISOString() }));
    r = b.lancer(mesure);
    assert.equal(r.status, 3, r.stderr);
    assert.match(r.stderr, /verrou de mesure tenu par le processus/);
    rmSync(join(b.tmp, 'plasmode-mesure.verrou'));
    // un node depuis l'arbre de j3 : l'attente (raccourcie à 1 s par pas de 0,25 s) s'épuise, refus, la mesure ne part pas
    const genant = spawn(process.execPath, ['-e', 'setTimeout(() => {}, 30000)'], { cwd: b.j3, stdio: 'ignore' });
    try {
      await new Promise(x => setTimeout(x, 300));
      r = b.lancer(['--attente', '1', '--pas', '0.25', ...mesure]);
      assert.equal(r.status, 4, r.stdout + r.stderr);
      assert.match(r.stderr, new RegExp(`processus ${genant.pid}`));
      assert.ok(!existsSync(marque), 'la mesure n\'est pas lancée');
      assert.ok(!existsSync(join(b.tmp, 'plasmode-mesure.verrou')), 'le verrou est rendu après un refus');
    } finally { genant.kill('SIGKILL'); }
    // la voie se déclare 2 ou 3 ; rien d'autre
    r = b.lancer(['--voie', '5', ...mesure]);
    assert.equal(r.status, 2, r.stderr);
    r = b.lancer(['--releve', join(b.d, 'r.jsonl')]);
    assert.equal(r.status, 2, 'sans commande après « -- », refus');
  } finally { b.fin(); }
});
