// PLASMODE v2 — les mutations de la décision 249 b (cahier du J3, § 0.131), sur le modèle de mutations-t2b17.mjs : sans Appel libre, [Relier] prend celui d'une épingle posée sur la part qu'il recoud.
// R : la règle (intention.js, relier.js) ; E : la même, lue par l'écran (recoudre.js, route.js) ; C : ce que l'écran dit et fait (controle.js, hud.js, numeros.js, trace-ordres.js).
// Relevé : docs/v2/s1/releves/249-mutations.jsonl.
//
// Usage : node tools/sondes/mutations-249.mjs <copie> [--json] [--seules=R1,E1…]
//         node tools/sondes/mutations-249.mjs <dépôt> --verifier [--json]
//   <copie> : une copie jetable du dépôt ; le dépôt de la sonde lui-même est refusé (code 2). Code 1 si un motif manque ou se répète, ou si une mutation
//   survit.
import { readFileSync, writeFileSync, realpathSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { jugerEssais, verdictMutation, compileApres, avecCompilation } from './juger-mutation.mjs';

const IN = 'src/logique/intention.js', RL = 'src/logique/relier.js', RC = 'src/interface/recoudre.js', RO = 'src/interface/route.js', CT = 'src/interface/controle.js', HU = 'src/interface/hud.js', NU = 'src/interface/numeros.js',
  TO = 'src/interface/trace-ordres.js', OT = 'src/interface/textes/ordres.js';
const essais = ['tests/recoudre-249.test.mjs'];
const MUTATIONS = [
  // [id, nom, fichier, motif, remplacement, essais]
  // R : la règle
  ['R1', 'sans Appel libre, toujours refusé', IN, '    const a = epingleARecoudre(monde, org, chemin);', '    const a = -1;', essais],
  ['R2', 'il reprend un Appel même quand un autre est libre', IN, '  if (jetonDans(org, LIBRE) < 0) {\n    const a = epingleARecoudre(monde, org, chemin);\n    if (a < 0) return -1;\n    retirerEpingle(org, a);\n    org.etat.jetons[jetonDans(org, PRIS)].etat = LIBRE;\n  }', '  { const a = epingleARecoudre(monde, org, chemin); if (a < 0 && jetonDans(org, LIBRE) < 0) return -1; if (a >= 0) { retirerEpingle(org, a); org.etat.jetons[jetonDans(org, PRIS)].etat = LIBRE; } }', essais],
  ['R3', 'un soin, une Morsure ou un autre Relier se reprennent', IN, '    if (t.type !== TYPE_GISEMENT && t.type !== TYPE_ETENDUE && t.type !== TYPE_ROUTE && t.type !== TYPE_TENIR) continue;\n', '', essais],
  ['R4', 'une Route ne se reprend pas', IN, 't.type !== TYPE_ETENDUE && t.type !== TYPE_ROUTE && t.type !== TYPE_TENIR) continue;', 't.type !== TYPE_ETENDUE && t.type !== TYPE_TENIR) continue;', essais],
  ['R5', 'un Tenir ne se reprend pas', IN, 't.type !== TYPE_ROUTE && t.type !== TYPE_TENIR) continue;', 't.type !== TYPE_ROUTE) continue;', essais],
  ['R6', 'un Appel posé ailleurs se reprend aussi', IN, 'if (dedans < dehors && de[milieu] < d)', 'if (de[milieu] < d)', essais],
  ['R7', 'à égale distance de la part et du reste, il est à la part', IN, 'if (dedans < dehors && de[milieu] < d)', 'if (dedans <= dehors && de[milieu] < d)', essais],
  ['R8', 'la première posée, non la plus proche', IN, 'if (dedans < dehors && de[milieu] < d)', 'if (dedans < dehors && mieux < 0)', essais],
  ['R9', 'à égalité, la dernière posée', IN, 'if (dedans < dehors && de[milieu] < d)', 'if (dedans < dehors && de[milieu] <= d)', essais],
  ['R10', 'la plus proche de la part, non du passage', IN, '{ mieux = a; d = de[milieu]; }', '{ mieux = a; d = dedans; }', essais],
  ['R11', 'les murs ne se contournent pas', IN, 'T.distances.calculer(monde.mur, T.cibles, 1);\n    const de = T.distances.de;\n    let dedans', 'T.distances.calculer(new Uint8Array(monde.N), T.cibles, 1);\n    const de = T.distances.de;\n    let dedans', essais],
  ['R12', 'la part est celle du premier bout, même s\'il tient au cœur', RL, '    if (tenu === 1) continue;\n', '', essais],
  ['R13', 'le second bout n\'est jamais lu', RL, '  for (let k = 0; k < 2; k++) {\n    T.cibles[0] = chemin[k === 0', '  for (let k = 0; k < 1; k++) {\n    T.cibles[0] = chemin[k === 0', essais],
  ['R14', 'son jeton passe sous un verrou', IN, 'if (a < 0) return -1;\n    retirerEpingle(org, a);\n    org.etat.jetons[jetonDans(org, PRIS)].etat = LIBRE;', 'if (a < 0) return -1;\n    retirerEpingle(org, a);\n    verrouiller(monde, org.etat.jetons[jetonDans(org, PRIS)], -1, -1, 0); return 0;', essais],
  // E : la même lecture, à l'écran
  ['E1', 'l\'écran prend la première', RC, 'dist[milieu] < d) { mieux', 'mieux === null) { mieux', essais],
  ['E2', 'l\'écran prend la dernière à égalité, et tout ce qui est aussi loin', RC, 'if (dedans < dehors &&', 'if (dedans <= dehors &&', essais],
  ['E3', 'l\'écran promet une épingle d\'ailleurs', RC, 'if (dedans < dehors && dist', 'if (dist', essais],
  ['E4', 'l\'écran promet une Morsure', RC, ' || !REPRISES.includes(E[b + EP_TYPE])) continue;', ') continue;', essais],
  ['E5', 'l\'écran ne lit qu\'un bout', RC, ' && !partDetachee(vue, chemin[chemin.length - 1], part)) return null;', ') return null;', essais],
  ['E6', 'la part comprend tout le corps', RO, 'sortie.fill(0); for (let k = debut; k < n; k++) sortie[t.corps[k]] = 1; return true;', 'sortie.fill(0); for (let k = 0; k < n; k++) sortie[t.corps[k]] = 1; return true;', essais],
  ['E7', 'le numéro est celui de la partie, non celui de la carte', RC, '{ rang: r + 1, numero:', '{ rang: E[b + EP_NUMERO], numero:', essais],
  ['E8', 'deux Morsures et un Appel : tout mord', RC, "if (E[b + EP_TYPE] !== TYPE_MORSURE) return 0; n++;", "if (E[b + EP_TYPE] === TYPE_MORSURE) n++;", essais],
  // C : ce que l'écran dit et fait
  ['C1', 'l\'écran ne lit pas la reprise', CT, "pointsDe(r.commande.ordre)?.reprend !== true || aLaPlace !== 0 ? null : prise(r.chemin);", 'true ? null : prise(r.chemin);', essais],
  ['C2', 'un Appel libre n\'empêche pas la reprise', CT, "if (sortAppel() !== null || enVol > 0 || attendus", 'if (enVol > 0 || attendus', essais],
  ['C3', 'à la pause, le même Appel est promis deux fois', CT, 'if (sortAppel() !== null || enVol > 0 || attendus', 'if (sortAppel() !== null || attendus', essais],
  ['C4', 'une épingle qu\'on vient de remplacer est promise', CT, 'enVol > 0 || attendus.some(a => a.remplace !== undefined)) return null;', 'enVol > 0) return null;', essais],
  ['C5', 'l\'ordre repris passe par la question', CT, "    if ((r.prise ?? null) !== null) { poster(c); return; }", "    if (false) { poster(c); return; }", essais],
  ['C6', 'les Morsures : [Relier] ouvre la question', CT, 'const r = direPrise(reponseCouture(feuille.couture)); if (r.refus !== null) { refuserReponse(r); return false; }', 'const r = direPrise(reponseCouture(feuille.couture)); if (r.refus !== null) { poserQuestion({ x: r.x, y: r.y }); return true; }', essais],
  ['C7', 'les Morsures : la feuille offre [Relier]', HU, "[mordent ? { ...decision('recoudre'), inactif: true } : decision('recoudre'),", "[decision('recoudre'),", essais],
  ['C8', 'les Morsures : la feuille se tait', HU, 'if (mordent) causes.push(`${appelsMordent(q.mordent)}.`);', '', essais],
  ['C9', 'la feuille de la croix garde ses mots d\'avant', HU, 'q !== null && !mordent ? feuilleReprise(n, q.rang) : feuilleCouture(n)', 'feuilleCouture(n)', essais],
  ['C10', 'les numéros des épingles se taisent', NU, "  if ((etat.visee?.prise?.rang ?? 0) > 0) return NUMEROS.epingles;", '', essais],
  ['C11', 'le bout visé garde son « 2 » à côté du numéro cité', TO, "'vise', vise.x, vise.y, null, numeros === NUMEROS.esquisse ? CHIFFRES[js.length + 1] : '');", "'vise', vise.x, vise.y, null, CHIFFRES[js.length + 1]);", essais],
  ['C12', 'un signe passe sur la bulle de la feuille', TO, "o.apercu = f !== null && f.genre === 'rupture'; o.yVise", 'o.yVise', essais],
  ['C13', 'le glisser jusqu\'à la croix ne dit pas l\'Appel repris', CT, "r: direPrise(reponseCouture(c)), depart: [c.a] };", 'r: reponseCouture(c), depart: [c.a] };', essais],
  ['C14', 'deux Appels qui mordent se disent « trois »', OT, "['', '', 'deux', 'trois',", "['', '', 'trois', 'trois',", essais],
];

const args = process.argv.slice(2), pos = args.filter(a => !a.startsWith('--'));
const opts = { json: false, verifier: false, seules: null };
let ok = pos.length === 1;
for (const a of args.filter(x => x.startsWith('--'))) {
  if (a === '--json') opts.json = true;
  else if (a === '--verifier') opts.verifier = true;
  else if (/^--seules=[\w,]+$/.test(a)) opts.seules = a.slice(9).split(',');
  else ok = false;
}
const usage = () => { console.error('usage : node tools/sondes/mutations-249.mjs <copie> [--json] [--seules=R1,E1…] | <dépôt> --verifier [--json]'); process.exit(2); };
if (!ok || !existsSync(join(pos[0], 'src'))) usage();
const R = realpathSync(pos[0]), MOI = realpathSync(fileURLToPath(new URL('../..', import.meta.url)));
if (!opts.verifier && R === MOI) { console.error('mutations-249 : le dépôt lui-même est refusé ; donner une copie jetable (git worktree add --detach …)'); process.exit(2); }
const liste = MUTATIONS.filter(m => !opts.seules || opts.seules.includes(m[0]));
if (opts.seules && liste.length !== opts.seules.length) usage();

let code = 0;
const compte = (s, a) => s.split(a).length - 1;
for (const [id, nom, fichier, motif, remplacement, essais] of liste) {
  const p = join(R, fichier), avant = readFileSync(p, 'utf8'), n = compte(avant, motif);
  if (opts.verifier || n !== 1) {
    const c = n === 1 ? compileApres(fichier, avant.replace(motif, remplacement)) : { compile: false, erreur: null };
    if (n !== 1 || !c.compile) code = 1;
    const l = { id, nom, fichier, essais, motifs: n, compile: c.compile, erreur: c.erreur };
    console.log(opts.json ? JSON.stringify(l) : `${id} ${nom} : motif trouvé ${n} fois dans ${fichier}${c.compile ? '' : ` ; le texte muté ne se lit pas (${c.erreur ?? 'motif absent'})`}`);
    continue;
  }
  const mute = avant.replace(motif, remplacement), lu = compileApres(fichier, mute);
  writeFileSync(p, mute);
  let r;
  try { r = spawnSync(process.execPath, ['--test', ...essais], { cwd: R, encoding: 'utf8', timeout: 900000 }); }
  finally { writeFileSync(p, avant); }
  const j = avecCompilation(jugerEssais(r.stdout), lu), l = { id, nom, fichier, essais, motifs: 1, tests: j.tests, echecs: j.echecs, prise: j.prise, invalide: j.invalide, noms: (r.stdout ?? '').split('\n').filter(x => x.startsWith('not ok')).map(x => x.slice(0, 120)) };
  if (!l.prise) code = 1;
  console.log(opts.json ? JSON.stringify(l) : `${id} ${nom} : ${l.echecs} échec(s) sur ${l.tests} — ${verdictMutation(l)}${l.noms.length ? ' ; ' + l.noms.join(' | ') : ''}`);
}
process.exit(code);
