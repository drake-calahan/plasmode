// PLASMODE v2 — tous les essais dans un fil (cahier du J3, partie 1, J3-13 a ; lot C4).
//
//   node tools/tests-fil.mjs [--fichiers a.test.mjs,b.test.mjs] [--paralleles 2] [--delai 1800] [--comparer] [--json]
//
// Chaque fichier tests/**/*.test.mjs (ou ceux de --fichiers) est importé dans un Worker de node:worker_threads, l'un
// après l'autre (au plus --paralleles à la fois, 2 par défaut : la règle des 2 processus lourds du conteneur). node:test,
// importé hors de son lanceur, y joue les essais du fichier et imprime leur TAP sur la sortie du fil, que l'outil
// recueille : « # tests », « # pass », « # fail », « # cancelled », « # skipped », « # todo », et les « not ok » de premier
// niveau. Le fil sort avec le code 1 quand un essai échoue (essai du § 1 point 11 de la partie 1). Les fichiers de
// l'interface tournent aussi : ils lisent des trames fabriquées et n'ont pas besoin du DOM.
// --comparer : joue ensuite les mêmes fichiers par `node --test` (le fil principal, comme npm test, un processus par
// fichier) et compare les nombres d'essais (J3-13 a : même nombre d'essais, 0 échec dans les deux).
// --delai : secondes au plus par fichier (1 800 par défaut) ; au-delà, le fil est arrêté et le fichier compte en échec.
// Sortie : une ligne par fichier, puis le total et les échecs nommés ; --json : un seul objet JSON. Code 0 si aucun échec
// (dans le fil, et sur le fil principal avec --comparer, où les nombres d'essais doivent aussi être égaux), 1 sinon,
// 2 pour une option inconnue ou un fichier absent.
import { Worker } from 'node:worker_threads';
import { spawn } from 'node:child_process';
import { readdirSync, statSync, existsSync } from 'node:fs';
import { join, resolve, relative, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { cpus, loadavg } from 'node:os';

const RACINE = fileURLToPath(new URL('..', import.meta.url));
// l'environnement des fils et des processus : sans NODE_TEST_CONTEXT, que `node --test` pose chez ses enfants (lancé
// depuis un essai, l'outil en hériterait et node:test écrirait son flux sérialisé au lieu du TAP)
const ENV = Object.fromEntries(Object.entries(process.env).filter(([k]) => k !== 'NODE_TEST_CONTEXT'));

function lister(dossier) {
  const sortie = [];
  for (const nom of readdirSync(dossier).sort()) {
    const chemin = join(dossier, nom);
    if (statSync(chemin).isDirectory()) sortie.push(...lister(chemin));
    else if (nom.endsWith('.test.mjs')) sortie.push(chemin);
  }
  return sortie;
}

/** Les comptes d'un TAP de node:test : { tests, pass, fail, cancelled, skipped, todo, echecs: [nom] } (premier niveau). */
export function lireTap(texte) {
  const r = { tests: 0, pass: 0, fail: 0, cancelled: 0, skipped: 0, todo: 0, echecs: [] };
  for (const ligne of texte.split('\n')) {
    const m = /^# (tests|pass|fail|cancelled|skipped|todo) (\d+)\s*$/.exec(ligne);
    if (m) { r[m[1]] = Number(m[2]); continue; }
    const e = /^not ok \d+ - (.*?)(\s+#\s+(SKIP|TODO).*)?$/.exec(ligne);
    if (e) r.echecs.push(e[1].replace(/\\#/g, '#'));
  }
  return r;
}

// un fichier dans un Worker : son TAP, son code de sortie
function dansUnFil(fichier, delai) {
  return new Promise(ok => {
    const t0 = Date.now(), morceaux = [], erreurs = [];
    const w = new Worker(pathToFileURL(fichier), { stdout: true, stderr: true, argv: [], env: ENV });
    w.stdout.on('data', d => morceaux.push(d));
    w.stderr.on('data', d => erreurs.push(d));
    let erreur = null;
    const minuterie = setTimeout(() => { erreur = `délai de ${delai} s dépassé`; w.terminate(); }, delai * 1000);
    w.on('error', e => { erreur = String(e && e.stack || e); });
    w.on('exit', code => {
      clearTimeout(minuterie);
      const tap = Buffer.concat(morceaux).toString('utf8');
      ok({ fichier, code: erreur !== null && code !== 1 ? 1 : code, duree: (Date.now() - t0) / 1000, erreur, stderr: Buffer.concat(erreurs).toString('utf8'), ...lireTap(tap) });
    });
  });
}

// le même fichier sur le fil principal, par `node --test` (un processus, comme npm test)
function surLeFilPrincipal(fichier) {
  return new Promise(ok => {
    const t0 = Date.now(), morceaux = [];
    const p = spawn(process.execPath, ['--test', '--test-reporter=tap', fichier], { cwd: RACINE, env: ENV, stdio: ['ignore', 'pipe', 'pipe'] });
    p.stdout.on('data', d => morceaux.push(d));
    p.stderr.on('data', () => {});
    p.on('close', code => {
      const tap = Buffer.concat(morceaux).toString('utf8');
      // sous --test, le TAP du lanceur emboîte chaque essai d'un fichier ; les comptes de fin sont ceux du fichier
      ok({ fichier, code, duree: (Date.now() - t0) / 1000, ...lireTap(tap) });
    });
  });
}

async function parLots(liste, k, f) {
  const res = new Array(liste.length);
  let suivant = 0;
  await Promise.all(Array.from({ length: Math.max(1, Math.min(k, liste.length)) }, async () => {
    while (suivant < liste.length) { const i = suivant++; res[i] = await f(liste[i]); }
  }));
  return res;
}

const somme = (rs) => {
  const t = { tests: 0, pass: 0, fail: 0, cancelled: 0, skipped: 0, todo: 0 };
  for (const r of rs) for (const k in t) t[k] += r[k];
  return t;
};

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const o = { fichiers: null, paralleles: 2, delai: 1800, comparer: false, json: false };
  const a = process.argv.slice(2);
  for (let i = 0; i < a.length; i++) {
    const v = a[i];
    if (v === '--fichiers' && i + 1 < a.length) o.fichiers = a[++i].split(',').filter(Boolean).map(f => resolve(RACINE, f));
    else if (v === '--paralleles' && i + 1 < a.length) o.paralleles = Math.max(1, Number(a[++i]) | 0);
    else if (v === '--delai' && i + 1 < a.length) o.delai = Math.max(1, Number(a[++i]) || 1800);
    else if (v === '--comparer') o.comparer = true;
    else if (v === '--json') o.json = true;
    else { console.error(`option inconnue : ${v}`); process.exit(2); }
  }
  const liste = o.fichiers ?? lister(join(RACINE, 'tests'));
  const absents = liste.filter(f => !existsSync(f));
  if (absents.length) { console.error(`fichier absent : ${absents.join(', ')}`); process.exit(2); }
  const nom = f => relative(RACINE, f).split(sep).join('/');
  const charge0 = loadavg()[0], t0 = Date.now();
  const fil = await parLots(liste, o.paralleles, f => dansUnFil(f, o.delai));
  const dureeFil = (Date.now() - t0) / 1000;
  const total = somme(fil);
  const echecs = fil.flatMap(r => r.echecs.map(essai => ({ fichier: nom(r.fichier), essai })));
  for (const r of fil) if (r.code !== 0 && r.echecs.length === 0) echecs.push({ fichier: nom(r.fichier), essai: `(sortie ${r.code}${r.erreur ? ' : ' + r.erreur.split('\n')[0] : ''})` });
  const sortie = {
    worker: true, coeurs: cpus().length, charge: charge0, paralleles: o.paralleles, duree: dureeFil,
    fichiers: fil.map(r => ({ fichier: nom(r.fichier), tests: r.tests, pass: r.pass, fail: r.fail, cancelled: r.cancelled, skipped: r.skipped, todo: r.todo, code: r.code, duree: r.duree })),
    total, echecs,
  };
  let bon = total.fail === 0 && total.cancelled === 0 && fil.every(r => r.code === 0);
  if (o.comparer) {
    const t1 = Date.now();
    const pr = await parLots(liste, o.paralleles, surLeFilPrincipal);
    sortie.dureePrincipal = (Date.now() - t1) / 1000;
    sortie.principal = somme(pr);
    sortie.echecsPrincipal = pr.flatMap(r => r.echecs.map(essai => ({ fichier: nom(r.fichier), essai })));
    sortie.ecartsParFichier = pr.map((r, i) => ({ fichier: nom(r.fichier), fil: fil[i].tests, principal: r.tests })).filter(e => e.fil !== e.principal);
    sortie.memeNombre = sortie.principal.tests === total.tests && sortie.ecartsParFichier.length === 0;
    bon = bon && sortie.memeNombre && sortie.principal.fail === 0 && sortie.principal.cancelled === 0;
  }
  sortie.chargeFin = loadavg()[0];
  if (o.json) console.log(JSON.stringify(sortie));
  else {
    for (const f of sortie.fichiers) console.log(`${f.fail || f.code ? 'ÉCHEC' : 'ok   '} ${f.fichier} : ${f.tests} essais, ${f.pass} passent, ${f.fail} échouent (${f.duree.toFixed(1)} s)`);
    console.log(`dans le fil (Worker de node:worker_threads) : ${total.tests} essais, ${total.pass} passent, ${total.fail} échouent, ${total.cancelled} annulés, ${total.skipped} sautés, ${total.todo} à faire ; ${dureeFil.toFixed(0)} s sous charge (${charge0.toFixed(2)} au départ, ${sortie.chargeFin.toFixed(2)} à la fin, ${sortie.coeurs} cœurs)`);
    for (const e of echecs) console.log(`  échec : ${e.fichier} — ${e.essai}`);
    if (o.comparer) {
      console.log(`sur le fil principal (node --test) : ${sortie.principal.tests} essais, ${sortie.principal.fail} échouent ; ${sortie.dureePrincipal.toFixed(0)} s sous charge ; même nombre d'essais : ${sortie.memeNombre ? 'oui' : 'non'}`);
      for (const e of sortie.ecartsParFichier) console.log(`  écart : ${e.fichier} — fil ${e.fil}, principal ${e.principal}`);
      for (const e of sortie.echecsPrincipal) console.log(`  échec (fil principal) : ${e.fichier} — ${e.essai}`);
    }
  }
  process.exitCode = bon ? 0 : 1;
}
