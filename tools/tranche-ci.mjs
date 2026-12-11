// PLASMODE v2 — une tranche des batteries du J3 en CI (cahier du J3, lot K1 ; partie 5 § 7.2), jouée par la tâche
// `tranche` de .github/workflows/batteries-j3.yml :
//
//   TRANCHE_CAS='<case en JSON>' nice -n 19 node tools/tranche-ci.mjs --dossier out
//   node tools/tranche-ci.mjs --cas '<case en JSON>' --dossier out          (au conteneur, la même tranche)
//
// Une case du plan (batteries/plan.json, lu par tools/verif-j3.mjs) : { critere, lieu?, variante?, automate?, outil?,
// profil?, forme?, graines: [a, b] }, au plus 25 graines (une tranche). L'outil est l'arène (`tools/arene.mjs`, par
// défaut) ou l'automate à l'écran (`tools/arene-ecran.mjs`, pour J1-11 et J2-36). La tranche se joue en 4 processus,
// un par vCPU de la tâche, sur 4 sous-tranches contiguës (comme essais/outils/tranche.sh du J2) ; la priorité basse
// (`nice -n 19`) se prend au lancement et passe aux processus fils. Les lignes sont réunies dans <dossier>/<case>.jsonl
// par ordre de graine, puis réécrites dans le journal, une par ligne, « @@ <case> <json> » ; une dernière ligne
// « @@ tache <json> » résume la tranche (parties, victoires, code de sortie). Aucune mesure de temps n'est prise ici (D10),
// et aucune durée n'est écrite (décision 62 e du J3, J3-108 voie b) : le temps de calcul que les outils écrivent sur
// chaque partie (« temps ») est ôté des lignes, à toute profondeur, avec « tempsCalcul » et « heures » ; la dépense se
// lit sur l'occupation des machines (J3-109, docs/v2/j3/batteries/budget.md).
import { spawn } from 'node:child_process';
import { readFileSync, writeFileSync, existsSync, rmSync, mkdirSync, openSync, closeSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

/** Les champs de durée qu'aucune ligne écrite par le workflow ne porte (décision 62 e). */
export const DUREES = Object.freeze(['temps', 'tempsCalcul', 'heures']);
/** Une copie de `x` sans ses champs de durée, à toute profondeur (tableaux compris). */
export function sansDurees(x) {
  if (Array.isArray(x)) return x.map(sansDurees);
  if (x === null || typeof x !== 'object') return x;
  const o = {};
  for (const [k, v] of Object.entries(x)) if (!DUREES.includes(k)) o[k] = sansDurees(v);
  return o;
}

/** Les outils d'une case : le script, et l'unité du temps qu'il écrit sur chaque partie (en secondes). */
export const OUTILS = Object.freeze({
  arene: { script: 'tools/arene.mjs', unite: 1 },
  'arene-ecran': { script: 'tools/arene-ecran.mjs', unite: 0.001 },
});
/** Une tranche : au plus 25 graines (partie 5 § 7.2 : « une case vaut une tranche de 25 graines »). */
export const TRANCHE = 25;

/** L'identifiant d'une case : critère, lieu, variante (ou automate, ou « ecran »), graines. */
export function idCase(c) {
  const qui = c.variante ?? c.automate ?? (c.outil === 'arene-ecran' ? 'ecran' : null);
  return [c.critere, c.lieu, qui, c.profil, c.graines[0], c.graines[1]].filter(x => x !== undefined && x !== null).join('-');
}

/** Les sous-tranches contiguës d'une tranche [a, b], au plus `n`. */
export function sousTranches([a, b], n = 4) {
  const pas = Math.ceil((b - a + 1) / n), s = [];
  for (let x = a; x <= b; x += pas) s.push([x, Math.min(b, x + pas - 1)]);
  return s;
}

// « J1-11 » se passe aux outils par son numéro ; les critères des jalons 2 et 3 se passent tels quels à l'arène, et par
// leur numéro à l'automate à l'écran (J2-36 → 36)
const critereArg = (c, outil) => (/^J1-/.test(c) || (outil === 'arene-ecran' && /^J2-\d+$/.test(c)) ? c.replace(/^J\d-/, '') : c);

/** Les commandes d'une case (une par sous-tranche) : { args, sortie }. */
export function commandesCase(c, { dossier = 'out', processus = 4 } = {}) {
  const outil = c.outil ?? 'arene';
  if (!OUTILS[outil]) throw new Error(`tranche : outil ${outil} inconnu (${Object.keys(OUTILS).join(', ')})`);
  const [a, b] = c.graines;
  if (!(Number.isInteger(a) && Number.isInteger(b) && a >= 1 && b >= a)) throw new Error(`tranche : graines ${c.graines}`);
  if (b - a + 1 > TRANCHE) throw new Error(`tranche : ${b - a + 1} graines, au plus ${TRANCHE} graines par case`);
  const id = idCase(c);
  return sousTranches(c.graines, processus).map(([x, y], k) => {
    const sortie = `${dossier}/${id}.p${k}.jsonl`, args = [OUTILS[outil].script, '--critere', critereArg(c.critere, outil)];
    if (c.lieu && !(outil === 'arene-ecran' && c.critere === 'J1-11')) args.push('--lieu', c.lieu);
    if (c.variante) args.push('--variante', c.variante);
    if (c.automate) args.push('--automate', c.automate);
    if (c.profil) args.push('--profil', c.profil);
    if (c.forme) args.push('--forme', c.forme);
    args.push('--graines', `${x}-${y}`, '--sortie', sortie);
    return { args, sortie };
  });
}

const lire = f => (existsSync(f) ? readFileSync(f, 'utf8').split('\n').filter(t => t.trim()).map(t => JSON.parse(t)) : []);

/** Joue la case : les sous-tranches en parallèle, réunies, réécrites dans le journal. Rend le code de sortie. */
export async function jouerCase(c, { dossier = 'out', racine = process.cwd() } = {}) {
  mkdirSync(resolve(racine, dossier), { recursive: true });
  const id = idCase(c), outil = c.outil ?? 'arene', cmds = commandesCase(c, { dossier });
  const codes = await Promise.all(cmds.map((cmd, k) => new Promise(fin => {
    const fd = openSync(resolve(racine, dossier, `${id}.l${k}.log`), 'w');
    const p = spawn(process.execPath, cmd.args, { cwd: racine, stdio: ['ignore', fd, fd] });
    p.on('close', code => { closeSync(fd); fin(code ?? 1); });
  })));
  const lignes = cmds.flatMap(cmd => lire(resolve(racine, cmd.sortie))).filter(l => !l.resume).map(sansDurees).sort((x, y) => x.graine - y.graine);
  for (const cmd of cmds) rmSync(resolve(racine, cmd.sortie), { force: true });
  writeFileSync(resolve(racine, dossier, `${id}.jsonl`), lignes.map(l => JSON.stringify(l)).join('\n') + (lignes.length ? '\n' : ''));
  for (const l of lignes) console.log(`@@ ${id} ${JSON.stringify(l)}`);
  const code = codes.some(x => x !== 0) ? 1 : 0;
  console.log(`@@ tache ${JSON.stringify({ id, outil, cas: c, parties: lignes.length, victoires: lignes.filter(l => l.gagne).length,
    code, commit: process.env.GITHUB_SHA ?? null, run: process.env.GITHUB_RUN_ID ?? null })}`);
  if (code) for (let k = 0; k < cmds.length; k++) process.stderr.write(readFileSync(resolve(racine, dossier, `${id}.l${k}.log`), 'utf8').split('\n').slice(-5).join('\n'));
  return code;
}

async function principal() {
  const a = process.argv.slice(2), val = (n, d = null) => { const k = a.indexOf(n); return k >= 0 ? a[k + 1] : d; };
  const texte = val('--cas') ?? process.env.TRANCHE_CAS;
  if (!texte) throw new Error('tranche : --cas <json> ou TRANCHE_CAS');
  const c = JSON.parse(texte);
  delete c.id;
  process.exitCode = await jouerCase(c, { dossier: val('--dossier', 'out') });
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) principal().catch(e => { console.error(e.message); process.exit(1); });
