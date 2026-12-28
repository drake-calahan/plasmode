// PLASMODE v2 — lanceur Node du harnais des moteurs (J1-05a) et comparaison des environnements.
//
//   node tools/moteurs/node.mjs [--graines 1-3] [--tics 4800] [--sortie moteurs-node22.json]
//       joue le harnais sous ce Node ; écrit { environnement, tics, parties: [{ graine, empreintes, chargementsIdentiques }] }
//   node tools/moteurs/node.mjs --comparer a.json b.json …
//       compare les environnements au premier : mêmes empreintes à chaque seconde, et deux chargements identiques dans
//       chacun ; sort en erreur (code 1) au premier écart, après les avoir tous listés.
//
// Partie J2 (cahier du jalon 2, J2-45 ; décision 90 h) :
//   node tools/moteurs/node.mjs --j2 [--journaux j2-detour-g1,…] [--tics N] [--sortie moteurs-j2-node22.json]
//       rejoue les journaux tests/donnees/j2-* (harnais-j2.js : deux chargements, conformité aux empreintes enregistrées),
//       puis relit la sauvegarde du milieu de chaque partie dans un fil neuf (reprise-j2.mjs) ; écrit { environnement, j2,
//       reprise, tics, parties: [{ graine (la clé du journal), empreintes, chargementsIdentiques, journal, relecture, … }] }
//   node tools/moteurs/node.mjs --comparer-j2 a.json b.json …
//       comparerJ2 : mêmes empreintes de chaque seconde partout, deux chargements identiques, chaque partie conforme à son
//       journal et sa sauvegarde relue à l'identique ; sort en erreur (code 1) sinon.
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { Worker } from 'node:worker_threads';
import { harnais } from './harnais.js';
import { jouerJ2, fusionnerReprises } from './harnais-j2.js';
import { sansS1 } from './lieux-s1.js';

const DONNEES = new URL('../../tests/donnees/', import.meta.url);
const ORDRE_J2 = ['detour', 'contact', 'lampe', 'campagne'];

/** Les données des quatre lieux de l'acte I, lues ici (le harnais les reçoit en objets), sans celles du sprint S1 (sansS1) : les
 * journaux de tests/donnees/ ont été enregistrés avant elles. */
export function lireLieuxJ2() {
  const l = {};
  for (const n of ['eveil', 'detour', 'contact', 'lampe']) l[n] = sansS1(JSON.parse(readFileSync(new URL(`../../src/logique/lieux/${n}.json`, import.meta.url), 'utf8')));
  return l;
}

/** Les journaux du J2 (tests/donnees/j2-<lieu>-g<n>.json, puis j2-campagne-g<n>.json), [{ nom, donnees }] ; `noms` : un filtre. */
export function lireJournauxJ2(noms = null) {
  const cle = n => { const m = /^j2-(\w+)-g(\d+)$/.exec(n); return [ORDRE_J2.indexOf(m[1]), Number(m[2])]; };
  const tous = readdirSync(DONNEES).filter(f => /^j2-(detour|contact|lampe|campagne)-g\d+\.json$/.test(f)).map(f => f.slice(0, -5))
    .sort((a, b) => { const x = cle(a), y = cle(b); return x[0] - y[0] || x[1] - y[1]; });
  return tous.filter(n => noms === null || noms.includes(n)).map(nom => ({ nom, donnees: JSON.parse(readFileSync(new URL(`${nom}.json`, DONNEES), 'utf8')) }));
}

/** La relecture dans un fil neuf : rend les reprises de reprendreJ2. */
export function reprendreDansUnFil(lieux, fichiers, sauvegardes, tics) {
  return new Promise((resoudre, rejeter) => {
    const w = new Worker(new URL('./reprise-j2.mjs', import.meta.url), { workerData: { lieux, fichiers, sauvegardes, tics: Number.isFinite(tics) ? tics : null } });
    w.once('message', resoudre); w.once('error', rejeter);
    w.once('exit', code => { if (code !== 0) rejeter(new Error(`moteurs : le fil de reprise sort en ${code}`)); });
  });
}

/** Le lieu Éveil, lu ici (le harnais le reçoit en objet). */
export const lireEveil = () => JSON.parse(readFileSync(new URL('../../src/logique/lieux/eveil.json', import.meta.url), 'utf8'));

/** Graines « a-b » ou « a,b,c ». */
export function lireGraines(texte) {
  if (texte.includes('-')) { const [a, b] = texte.split('-').map(Number), l = []; for (let g = a; g <= b; g++) l.push(g); return l; }
  return texte.split(',').map(Number);
}

/**
 * Compare des résultats du harnais (le premier sert de référence).
 * @returns { identiques, ecarts: [{ environnement, graine, seconde, attendu, trouve }], chargements: [{ environnement, graine }] }
 */
export function comparer(resultats) {
  const ref = resultats[0], ecarts = [], chargements = [];
  for (const r of resultats) {
    for (const p of r.parties) if (!p.chargementsIdentiques) chargements.push({ environnement: r.environnement, graine: p.graine });
    if (r === ref) continue;
    for (const p of r.parties) {
      const q = ref.parties.find(x => x.graine === p.graine);
      if (!q) { ecarts.push({ environnement: r.environnement, graine: p.graine, seconde: -1, attendu: null, trouve: null }); continue; }
      const n = Math.max(p.empreintes.length, q.empreintes.length);
      for (let s = 0; s < n; s++) {
        if (p.empreintes[s] !== q.empreintes[s]) {
          ecarts.push({ environnement: r.environnement, graine: p.graine, seconde: s, attendu: q.empreintes[s] ?? null, trouve: p.empreintes[s] ?? null });
          break;
        }
      }
    }
  }
  return { identiques: ecarts.length === 0 && chargements.length === 0, ecarts, chargements };
}

/**
 * Compare des résultats de la partie J2 (le premier sert de référence) : comparer() sur les empreintes et les chargements,
 * plus, dans chaque environnement, la conformité au journal enregistré et la relecture de la sauvegarde.
 * @returns { identiques, ecarts, chargements, journaux: [{ environnement, graine, seconde }], relectures: [{ environnement, graine, tic }] }
 */
export function comparerJ2(resultats) {
  const r = comparer(resultats), journaux = [], relectures = [];
  for (const x of resultats) {
    for (const p of x.parties) {
      if (!p.journal || !p.journal.conforme) journaux.push({ environnement: x.environnement, graine: p.graine, seconde: p.journal ? p.journal.seconde : -1 });
      if (!p.relecture || !p.relecture.identique) relectures.push({ environnement: x.environnement, graine: p.graine, tic: p.relecture ? p.relecture.tic : -1 });
      if (p.porteConforme === false) journaux.push({ environnement: x.environnement, graine: p.graine, seconde: -1 });
    }
  }
  return { identiques: r.identiques && journaux.length === 0 && relectures.length === 0, ecarts: r.ecarts, chargements: r.chargements, journaux, relectures };
}

/** Une ligne par partie, pour le journal du workflow. */
export function resumeJ2(r) {
  return r.parties.map(p => `${r.environnement} : ${p.graine} ${p.tics} tics, ${p.empreintes.length} s, chargements ${p.chargementsIdentiques ? 'identiques' : 'DIFFÉRENTS'}, journal ${p.journal.conforme ? 'conforme' : `NON CONFORME (seconde ${p.journal.seconde})`}, relecture au tic ${p.relecture.tic} ${p.relecture.identique ? 'identique' : `DIFFÉRENTE (seconde ${p.relecture.seconde})`}${p.porteConforme === false ? ', état porté DIFFÉRENT' : ''}, fin ${p.issue ? `${p.issue.etat} ${p.issue.tic} ${p.empreinteFin}` : '—'}`).join('\n');
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const args = process.argv.slice(2);
  if (args[0] === '--comparer-j2') {
    const resultats = args.slice(1).map(f => JSON.parse(readFileSync(f, 'utf8')));
    const r = comparerJ2(resultats);
    console.log(JSON.stringify({ environnements: resultats.map(x => x.environnement), parties: resultats[0].parties.length, secondes: resultats.map(x => x.secondes), ...r }, null, 1));
    process.exit(r.identiques ? 0 : 1);
  }
  if (args[0] === '--j2') {
    const o = { journaux: null, tics: Infinity, sortie: null };
    for (let a = 1; a < args.length; a++) {
      if (args[a] === '--journaux') o.journaux = args[++a].split(',');
      else if (args[a] === '--tics') o.tics = Number(args[++a]);
      else if (args[a] === '--sortie') o.sortie = args[++a];
      else throw new Error(`moteurs : option inconnue ${args[a]}`);
    }
    const t0 = Date.now(), lieux = lireLieuxJ2(), fichiers = lireJournauxJ2(o.journaux);
    const j = jouerJ2(lieux, fichiers, { tics: o.tics }), t1 = Date.now();
    const q = await reprendreDansUnFil(lieux, fichiers, j.sauvegardes, o.tics);
    fusionnerReprises(j, q);
    const r = { environnement: `node ${process.version} (V8 ${process.versions.v8})`, j2: true, reprise: 'fil neuf (worker_threads)', tics: Number.isFinite(o.tics) ? o.tics : null, parties: j.parties, secondes: (Date.now() - t0) / 1000, secondesJeu: (t1 - t0) / 1000 };
    if (o.sortie) writeFileSync(o.sortie, JSON.stringify(r));
    console.log(resumeJ2(r));
    console.log(`${r.environnement} : ${r.parties.length} parties, ${r.secondes.toFixed(1)} s`);
    process.exit(0);
  }
  if (args[0] === '--comparer') {
    const resultats = args.slice(1).map(f => JSON.parse(readFileSync(f, 'utf8')));
    const r = comparer(resultats);
    console.log(JSON.stringify({ environnements: resultats.map(x => x.environnement), ...r }, null, 1));
    process.exit(r.identiques ? 0 : 1);
  }
  const o = { graines: [1, 2, 3], tics: 4800, sortie: null };
  for (let a = 0; a < args.length; a++) {
    if (args[a] === '--graines') o.graines = lireGraines(args[++a]);
    else if (args[a] === '--tics') o.tics = Number(args[++a]);
    else if (args[a] === '--sortie') o.sortie = args[++a];
    else throw new Error(`moteurs : option inconnue ${args[a]}`);
  }
  const t0 = Date.now();
  const r = { environnement: `node ${process.version} (V8 ${process.versions.v8})`, ...harnais(lireEveil(), o), secondes: (Date.now() - t0) / 1000 };
  if (o.sortie) writeFileSync(o.sortie, JSON.stringify(r));
  console.log(`${r.environnement} : ${r.parties.map(p => `graine ${p.graine} ${p.empreintes.length} s, chargements ${p.chargementsIdentiques ? 'identiques' : 'DIFFÉRENTS'}, dernière empreinte ${p.empreintes[p.empreintes.length - 1]}`).join(' ; ')} (${r.secondes.toFixed(1)} s)`);
}
