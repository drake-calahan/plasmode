// PLASMODE v2 — le verrou de mesure du J4 (cahier du J4, § 8 règle 16 ; décision ouverte 49, adoptée et précisée au § 0.5 ;
// lot K4).
//
//   PLASMODE_J3=<arbre de j3> [PLASMODE_J4=<arbre de j4>] node tools/verrou-mesure.mjs [--voie 1|2|3|4] [--releve <f.jsonl>]
//       [--attente <s>] [--pas <s>] -- <commande> [arguments…]
//
// Toute mesure de coût du J4 au conteneur (C0, C0b, O4, C4, J4-14, J4-15, J4-30, J4-71) passe par cet outil :
//   1. il prend le verrou exclusif `plasmode-mesure.verrou` dans le dossier temporaire du système (os.tmpdir(), TMPDIR) :
//      création exclusive ; un verrou tenu refuse la mesure (code 3) ; un verrou de plus de 3 h est périmé et repris ;
//   2. il attend, au plus 45 minutes (--attente, en secondes) et en vérifiant toutes les 30 s (--pas), qu'aucun processus
//      `node` ne tourne depuis l'arbre de j3 (PLASMODE_J3 : répertoire courant ou chemin d'un argument sous cet arbre), ni
//      aucun depuis l'arbre de j4 (PLASMODE_J4, par défaut le dépôt de l'outil) hors de lui-même, de ses ascendants (npm,
//      le lanceur) et de ses descendants (la mesure) ; en voie 2 (conteneur calme), il attend aussi une charge ≤ 1,5
//      (os.loadavg, moyenne d'une minute) ; passé ce délai, il rend le verrou et refuse (code 4) : la tâche de mesure
//      revient au directeur, qui l'ordonnance entre deux tâches de j3 ;
//   3. il lance la commande, sans shell, sa sortie sur la sienne, puis rend le verrou ;
//   4. il inscrit au relevé (--releve : une ligne JSON ajoutée au fichier ; sans --releve, la ligne va sur la sortie
//      d'erreur) l'heure de début et de fin, la voie, la charge au début et à la fin, l'attente, la commande et son code :
//      { "verrou": { debut, fin, dureeS, attenteS, voie, chargeDebut, chargeFin, commande, code } }.
// Il rend le code de la mesure. Refus : 2 (usage, PLASMODE_J3 absent), 3 (verrou tenu), 4 (attente épuisée).
// Les tâches de j3 ne prennent pas le verrou (leur file est lancée) : c'est le J4 qui attend (décision 49, § 0.5).
// PLASMODE_J3 n'a pas de valeur par défaut : le chemin de l'arbre de j3 est celui du conteneur, que le directeur donne.
import { openSync, writeSync, closeSync, readFileSync, unlinkSync, statSync, readdirSync, readlinkSync, appendFileSync } from 'node:fs';
import { tmpdir, loadavg } from 'node:os';
import { join, resolve, sep, basename } from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

export const NOM_VERROU = 'plasmode-mesure.verrou';
export const PERIME_MS = 3 * 3600 * 1000;
export const ATTENTE_MAX_MS = 45 * 60 * 1000;
export const PAS_MS = 30 * 1000;
export const CHARGE_VOIE_2 = 1.5;

/** Le chemin du verrou dans `dossier` (le dossier temporaire du système par défaut). */
export function cheminVerrou(dossier = tmpdir()) { return join(dossier, NOM_VERROU); }

/**
 * Prend le verrou (création exclusive) : { ok: true, chemin, repris? } ; tenu, { ok: false, raison, tenu }. Un verrou
 * dont `debut` (ou, illisible, la date du fichier) a plus de `perime` ms est périmé : il est retiré et repris (`repris` :
 * le pid de l'ancien détenteur).
 */
export function prendreVerrou({ dossier = tmpdir(), maintenant = Date.now(), pid = process.pid, perime = PERIME_MS } = {}) {
  const chemin = cheminVerrou(dossier);
  let repris;
  for (let essai = 0; essai < 2; essai++) {
    try {
      const fd = openSync(chemin, 'wx');
      try { writeSync(fd, JSON.stringify({ pid, debut: new Date(maintenant).toISOString() })); } finally { closeSync(fd); }
      return repris === undefined ? { ok: true, chemin } : { ok: true, chemin, repris };
    } catch (e) {
      if (e.code !== 'EEXIST') throw e;
    }
    let tenu = null, depuis;
    try { tenu = JSON.parse(readFileSync(chemin, 'utf8')); depuis = Date.parse(tenu.debut); } catch { tenu = null; }
    if (!Number.isFinite(depuis)) { try { depuis = statSync(chemin).mtimeMs; } catch { continue; } }
    if (maintenant - depuis > perime) {
      repris = tenu?.pid ?? null;
      try { unlinkSync(chemin); } catch (e) { if (e.code !== 'ENOENT') throw e; }
      continue;
    }
    const qui = tenu ? `le processus ${tenu.pid} depuis ${tenu.debut}` : `un fichier illisible depuis ${new Date(depuis).toISOString()}`;
    return { ok: false, raison: `verrou de mesure tenu par ${qui} (${chemin})`, tenu };
  }
  return { ok: false, raison: `verrou de mesure disputé (${chemin})`, tenu: null };
}

/** Rend le verrou s'il est tenu par `pid` : vrai s'il a été retiré. */
export function rendreVerrou(chemin, pid = process.pid) {
  try {
    const tenu = JSON.parse(readFileSync(chemin, 'utf8'));
    if (tenu.pid !== pid) return false;
    unlinkSync(chemin);
    return true;
  } catch { return false; }
}

/** Les processus du système, lus dans /proc : [{ pid, ppid, nom, argv, cwd, exe }] (cwd et exe null s'ils sont illisibles). */
export function listerProcessus() {
  const sortie = [];
  let entrees = [];
  try { entrees = readdirSync('/proc'); } catch { return sortie; }
  for (const e of entrees) {
    if (!/^\d+$/.test(e)) continue;
    const pid = Number(e), d = `/proc/${e}`;
    try {
      const stat = readFileSync(`${d}/stat`, 'utf8');
      const f = stat.lastIndexOf(')');
      const nom = stat.slice(stat.indexOf('(') + 1, f);
      const ppid = Number(stat.slice(f + 2).split(' ')[1]);
      const argv = readFileSync(`${d}/cmdline`, 'utf8').split('\0').filter(Boolean);
      let cwd = null, exe = null;
      try { cwd = readlinkSync(`${d}/cwd`); } catch { /* autre utilisateur */ }
      try { exe = readlinkSync(`${d}/exe`); } catch { /* idem */ }
      sortie.push({ pid, ppid, nom, argv, cwd, exe });
    } catch { /* le processus a fini entre-temps */ }
  }
  return sortie;
}

const estNode = p => p.nom === 'node' || basename(p.argv[0] ?? '') === 'node' || (p.exe !== null && p.exe !== undefined && basename(p.exe) === 'node');
const sousArbre = (chemin, arbre) => typeof chemin === 'string' && (chemin === arbre || chemin.startsWith(arbre.endsWith(sep) ? arbre : arbre + sep));
const depuisArbre = (p, arbre) => sousArbre(p.cwd, arbre) || p.argv.some(a => sousArbre(a, arbre));

/**
 * Les processus `node` qui gênent une mesure : depuis l'arbre de j3 ; depuis l'arbre de j4, hors de `soi`, de ses
 * ascendants et de ses descendants. Rend [{ pid, arbre, argv, cwd }] dans l'ordre des pid.
 */
export function processusGenants(processus, { j3, j4 = null, soi = process.pid } = {}) {
  const A = j3 ? resolve(j3) : null, B = j4 ? resolve(j4) : null;
  const parPid = new Map(processus.map(p => [p.pid, p]));
  const lies = new Set([soi]);
  for (let p = parPid.get(soi); p && p.ppid > 0 && !lies.has(p.ppid); p = parPid.get(p.ppid)) lies.add(p.ppid);
  // les descendants de soi : fermeture sur ppid
  let ajout = true;
  const desc = new Set([soi]);
  while (ajout) {
    ajout = false;
    for (const p of processus) if (!desc.has(p.pid) && desc.has(p.ppid)) { desc.add(p.pid); ajout = true; }
  }
  const sortie = [];
  for (const p of [...processus].sort((a, b) => a.pid - b.pid)) {
    if (!estNode(p) || lies.has(p.pid) || desc.has(p.pid)) continue;
    if (A && depuisArbre(p, A)) sortie.push({ pid: p.pid, arbre: 'j3', argv: p.argv, cwd: p.cwd });
    else if (B && depuisArbre(p, B)) sortie.push({ pid: p.pid, arbre: 'j4', argv: p.argv, cwd: p.cwd });
  }
  return sortie;
}

const virgule = x => String(Math.round(x * 100) / 100).replace('.', ',');
const minutes = ms => `${Math.round(ms / 60000)} min`;

/**
 * Attend qu'aucun processus ne gêne (et, en voie 2, une charge ≤ 1,5), en vérifiant tous les `pas` ms, au plus
 * `attenteMax` ms : { ok, attenteMs, verifications, charge, genants, raison? }.
 */
export async function attendreCalme({
  genants, charge = () => loadavg()[0], voie = 3, horloge = Date.now, dormir = ms => new Promise(r => setTimeout(r, ms)),
  attenteMax = ATTENTE_MAX_MS, pas = PAS_MS,
} = {}) {
  const t0 = horloge();
  let verifications = 0;
  for (;;) {
    verifications++;
    const g = genants(), c = charge();
    const chargeOk = voie !== 2 || c <= CHARGE_VOIE_2;
    const ecoule = horloge() - t0;
    if (!g.length && chargeOk) return { ok: true, attenteMs: ecoule, verifications, charge: c, genants: [] };
    if (ecoule + pas > attenteMax) {
      const raisons = [];
      if (g.length) {
        const parArbre = {};
        for (const p of g) (parArbre[p.arbre] ??= []).push(p.pid);
        for (const [a, pids] of Object.entries(parArbre)) raisons.push(`node tourne depuis l'arbre de ${a} (processus ${pids.join(', ')})`);
      }
      if (!chargeOk) raisons.push(`charge ${virgule(c)} > ${virgule(CHARGE_VOIE_2)} (voie 2)`);
      return { ok: false, attenteMs: ecoule, verifications, charge: c, genants: g, raison: `${raisons.join(' ; ')} après ${minutes(ecoule)}` };
    }
    await dormir(pas);
  }
}

// ----------------------------------------------------------------------------------- ligne de commande

function lireArguments(argv) {
  const k = argv.indexOf('--');
  const options = k >= 0 ? argv.slice(0, k) : argv, commande = k >= 0 ? argv.slice(k + 1) : [];
  const o = { voie: 3, releve: null, attente: ATTENTE_MAX_MS, pas: PAS_MS, commande };
  for (let i = 0; i < options.length; i++) {
    const n = options[i], v = options[i + 1];
    if (n === '--voie') { o.voie = Number(v); i++; }
    else if (n === '--releve') { o.releve = v; i++; }
    else if (n === '--attente') { o.attente = Number(v) * 1000; i++; }
    else if (n === '--pas') { o.pas = Number(v) * 1000; i++; }
    else throw new Error(`option inconnue ${n}`);
  }
  if (![1, 2, 3, 4].includes(o.voie)) throw new Error(`voie ${o.voie} (1 à 4 : banc, conteneur calme, entrelacé, sous charge)`);
  if (!(o.attente >= 0) || !(o.pas > 0)) throw new Error('--attente et --pas : des secondes');
  if (o.releve === undefined) throw new Error('--releve : un fichier');
  if (!o.commande.length) throw new Error('il faut une commande après « -- »');
  return o;
}

async function principal() {
  let o;
  try { o = lireArguments(process.argv.slice(2)); } catch (e) { console.error(`verrou-mesure : ${e.message}`); process.exitCode = 2; return; }
  const j3 = process.env.PLASMODE_J3;
  if (!j3) { console.error('verrou-mesure : PLASMODE_J3 (l\'arbre de j3 au conteneur) n\'est pas donné ; refus'); process.exitCode = 2; return; }
  const j4 = process.env.PLASMODE_J4 || fileURLToPath(new URL('..', import.meta.url));
  const v = prendreVerrou();
  if (!v.ok) { console.error(`verrou-mesure : ${v.raison} ; refus`); process.exitCode = 3; return; }
  let rendu = false;
  const rendre = () => { if (!rendu) { rendu = true; rendreVerrou(v.chemin); } };
  for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => { rendre(); process.exit(130); });
  try {
    if (v.repris !== undefined) console.error(`verrou-mesure : verrou périmé (processus ${v.repris}) repris`);
    const a = await attendreCalme({ genants: () => processusGenants(listerProcessus(), { j3, j4 }), voie: o.voie, attenteMax: o.attente, pas: o.pas });
    if (!a.ok) { console.error(`verrou-mesure : ${a.raison} ; refus, la mesure revient au directeur`); process.exitCode = 4; return; }
    const debut = new Date(), chargeDebut = loadavg()[0];
    const code = await new Promise(r => {
      const p = spawn(o.commande[0], o.commande.slice(1), { stdio: 'inherit' });
      p.on('error', e => { console.error(`verrou-mesure : ${e.message}`); r(127); });
      p.on('exit', (c, s) => r(c ?? (s ? 128 : 1)));
    });
    const fin = new Date();
    const ligne = JSON.stringify({ verrou: {
      debut: debut.toISOString(), fin: fin.toISOString(), dureeS: (fin - debut) / 1000, attenteS: a.attenteMs / 1000, voie: o.voie,
      chargeDebut, chargeFin: loadavg()[0], commande: o.commande, code,
    } });
    if (o.releve) appendFileSync(o.releve, ligne + '\n'); else console.error(ligne);
    process.exitCode = code;
  } finally { rendre(); }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) await principal();
