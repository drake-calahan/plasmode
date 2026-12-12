// PLASMODE v2 — le relevé d'un run de CI (cahier du J3, lot K1 ; partie 5 § 7.2 ; décision 49 du § 0.8).
//
//   node tools/releve-ci.mjs --run <id> [--depot drake-calahan/plasmode] [--sortie docs/v2/j3/batteries/<lot>-<date>/]
//   node tools/releve-ci.mjs --run <id> --comparer <cle> <conteneur.jsonl>      (J3-108 : ligne pour ligne)
//   node tools/releve-ci.mjs --run <id> --verdicts <conteneur-verdicts.jsonl>    (J3-108 : verdict de la tâche agreger)
//
// Le conteneur ne joint pas le stockage des artefacts et `gh run view` n'y est pas servi : tout se lit par l'API REST
// (`gh api`) : le run (repos/<depot>/actions/runs/<id>), ses tâches page après page (…/runs/<id>/jobs?per_page=100&page=n),
// puis le journal de chaque tâche (repos/<depot>/actions/jobs/<id>/logs). Les workflows essais.yml et batteries-j3.yml
// réécrivent leurs relevés dans le journal, une ligne « @@ <clé> <json> » par ligne de relevé (clé : le fichier d'essais,
// la case de la batterie, « tache » pour le résumé d'une tranche, « verdict » pour l'agrégation). Le relevé les réunit par
// clé, en JSONL, et nomme deux temps :
//   - le temps de calcul : la somme des temps des parties que publient les résumés des tâches (« tache » des batteries,
//     « resume.txt » des essais), en secondes et en heures-cœur ; c'est un compte, pas une mesure (D10 : aucune mesure de
//     temps ne se prend en CI) ;
//   - l'occupation des machines : la somme des durées des tâches (début et fin données par l'API), multipliée par les 4 vCPU
//     d'une tâche, en heures-cœur ; c'est la dépense réelle d'un run (J3-109, docs/v2/j3/batteries/budget.md).
import { spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

/** Les vCPU d'une tâche de GitHub Actions (runner Linux standard d'un dépôt public ; cahier du J3, § 2.1). */
export const VCPU = 4;
const DEPOT = 'drake-calahan/plasmode';
const LIGNE = /^\uFEFF?\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d+)?Z @@ (\S+) ?(.*)$/;
const arrondi = x => Math.round(x * 1e6) / 1e6;

/** Les lignes « @@ <clé> <reste> » d'un journal de tâche : { cle, objet (JSON lu, ou null), brut }. */
export function lignesArobase(texte) {
  const sortie = [];
  for (const l of texte.split(/\r?\n/)) {
    const m = LIGNE.exec(l);
    if (!m) continue;
    let objet = null;
    try { objet = JSON.parse(m[2]); } catch { objet = null; }
    sortie.push({ cle: m[1], objet, brut: m[2] });
  }
  return sortie;
}

/** L'API REST par `gh api` : rend le texte de la réponse. */
export function apiGh(chemin) {
  const r = spawnSync('gh', ['api', chemin], { encoding: 'utf8', maxBuffer: 1 << 28 });
  if (r.status !== 0) throw new Error(`gh api ${chemin} : ${r.stderr.trim()}`);
  return r.stdout;
}

const secondes = (debut, fin) => (debut && fin ? (Date.parse(fin) - Date.parse(debut)) / 1000 : 0);

/**
 * Le relevé d'un run : métadonnées, tâches (nom, conclusion, début, fin, durée en s), lignes « @@ » réunies par clé,
 * verdicts de l'agrégation, temps de calcul et occupation des machines. `api(chemin)` rend le texte d'une réponse.
 */
export async function releverRun({ run, depot = DEPOT, api = apiGh }) {
  const base = `repos/${depot}/actions`;
  const meta = JSON.parse(await api(`${base}/runs/${run}`));
  const jobs = [];
  for (let page = 1; ; page++) {
    const r = JSON.parse(await api(`${base}/runs/${run}/jobs?per_page=100&page=${page}`));
    jobs.push(...r.jobs);
    if (!r.jobs.length || jobs.length >= r.total_count) break;
  }
  const taches = [], fichiers = {};
  for (const j of jobs) {
    const duree = secondes(j.started_at, j.completed_at);
    taches.push({ id: j.id, nom: j.name, conclusion: j.conclusion, debut: j.started_at, fin: j.completed_at, duree });
    // une tâche sautée (needs refusé, par exemple après une tâche plan en échec) n'a pas de journal : l'API rend 404
    if (j.conclusion === 'skipped') continue;
    const texte = await api(`${base}/jobs/${j.id}/logs`);
    for (const l of lignesArobase(texte)) (fichiers[l.cle] ??= []).push(l.objet ?? l.brut);
  }
  // temps de calcul : les résumés des tâches (batteries : « tache », tempsCalcul en s ; essais : « resume.txt », temps en s)
  let calcul = 0;
  for (const t of fichiers.tache ?? []) if (t && typeof t.tempsCalcul === 'number') calcul += t.tempsCalcul;
  for (const t of fichiers['resume.txt'] ?? []) if (t && typeof t.temps === 'number') calcul += t.temps;
  const occ = taches.reduce((a, t) => a + t.duree, 0);
  return {
    run: Number(run), depot, workflow: meta.name ?? null, branche: meta.head_branch ?? null, commit: meta.head_sha ?? null,
    evenement: meta.event ?? null, conclusion: meta.conclusion ?? null, cree: meta.created_at ?? null,
    taches,
    tempsCalcul: { secondes: arrondi(calcul), heuresCoeur: arrondi(calcul) / 3600 },
    occupation: { secondes: occ, vcpu: VCPU, heuresCoeur: occ * VCPU / 3600 },
    verdicts: (fichiers.verdict ?? []).filter(v => typeof v === 'object'),
    fichiers,
  };
}

/** Écrit les lignes réunies, un fichier JSONL par clé, et le résumé du relevé (releve.json, sans les lignes). */
export function ecrireReleve(releve, dossier) {
  mkdirSync(dossier, { recursive: true });
  for (const [cle, lignes] of Object.entries(releve.fichiers)) {
    const nom = cle.endsWith('.jsonl') ? cle : `${cle.replace(/\.[a-z]+$/, '')}.jsonl`;
    writeFileSync(join(dossier, nom), lignes.map(l => (typeof l === 'string' ? l : JSON.stringify(l))).join('\n') + '\n');
  }
  const { fichiers, ...resume } = releve;
  resume.cles = Object.fromEntries(Object.entries(fichiers).map(([c, l]) => [c, l.length]));
  writeFileSync(join(dossier, 'releve.json'), JSON.stringify(resume, null, 1) + '\n');
}

/** Un objet sans ses champs de temps de calcul (« temps », « heures »), à toute profondeur : ce qui doit être identique. */
export function sansTemps(x) {
  if (Array.isArray(x)) return x.map(sansTemps);
  if (x === null || typeof x !== 'object') return x;
  const o = {};
  for (const [k, v] of Object.entries(x)) if (k !== 'temps' && k !== 'heures') o[k] = sansTemps(v);
  return o;
}

const cleLigne = l => [l.critere, l.lieu, l.variante ?? l.automate, l.forme, l.graine].map(x => x ?? '').join('|');

/**
 * J3-108 : les lignes de la CI contre celles du conteneur, partie par partie (même critère, lieu, variante, graine),
 * égales hors temps de calcul (issue, tic de fin, empreinte et toute autre mesure). Une partie présente deux fois d'un
 * côté est un écart (`double` : « ci » ou « conteneur ») : sinon 50 lignes contre 25 passaient pour 25 égales. Rend
 * { egales, ecarts }.
 */
export function comparerLignes(ci, conteneur) {
  const ecarts = [];
  const indexer = (lignes, cote) => {
    const m = new Map();
    for (const l of lignes) {
      const k = cleLigne(l);
      if (m.has(k)) ecarts.push({ graine: l.graine, double: cote });
      else m.set(k, l);
    }
    return m;
  };
  const a = indexer(ci, 'ci'), b = indexer(conteneur, 'conteneur');
  let egales = 0;
  for (const [k, l] of a) {
    if (!b.has(k)) { ecarts.push({ graine: l.graine, manque: 'conteneur' }); continue; }
    if (JSON.stringify(sansTemps(l)) === JSON.stringify(sansTemps(b.get(k)))) egales++;
    else ecarts.push({ graine: l.graine, ci: sansTemps(l), conteneur: sansTemps(b.get(k)) });
  }
  for (const [k, l] of b) if (!a.has(k)) ecarts.push({ graine: l.graine, manque: 'ci' });
  return { egales, ecarts };
}

// ---------------------------------------------------------------- ligne de commande

const lireJsonl = f => readFileSync(f, 'utf8').split('\n').filter(t => t.trim()).map(t => JSON.parse(t));

async function principal() {
  const a = process.argv.slice(2), val = (n, d = null) => { const k = a.indexOf(n); return k >= 0 ? a[k + 1] : d; };
  const run = val('--run');
  if (!run) throw new Error('releve-ci : --run <id> [--depot d] [--sortie dossier] [--comparer cle f.jsonl] [--verdicts f.jsonl]');
  const r = await releverRun({ run, depot: val('--depot', DEPOT) });
  if (val('--sortie')) ecrireReleve(r, val('--sortie'));
  const { fichiers, ...resume } = r;
  console.log(JSON.stringify({ ...resume, cles: Object.fromEntries(Object.entries(fichiers).map(([c, l]) => [c, l.length])) }, null, 1));
  let code = 0;
  if (a.includes('--comparer')) {
    const k = a.indexOf('--comparer'), cle = a[k + 1], f = a[k + 2];
    const c = comparerLignes((fichiers[cle] ?? []).filter(l => typeof l === 'object'), lireJsonl(f));
    console.log(JSON.stringify({ comparer: cle, lignesCI: (fichiers[cle] ?? []).length, ...c }));
    if (c.ecarts.length || !c.egales) code = 1;
  }
  if (a.includes('--verdicts')) {
    const v = lireJsonl(val('--verdicts')).map(sansTemps), w = r.verdicts.map(sansTemps);
    const egal = JSON.stringify(v) === JSON.stringify(w);
    console.log(JSON.stringify({ verdicts: { egaux: egal, ci: w.length, conteneur: v.length } }));
    if (!egal) code = 1;
  }
  process.exitCode = code;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) principal().catch(e => { console.error(e.message); process.exit(1); });
