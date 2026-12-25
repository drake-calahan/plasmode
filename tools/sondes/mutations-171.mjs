// PLASMODE v2 — les mutations de la décision 171 (Azur voit venir : la hâte, A ; la reprise, B ; l'Appel gardé, C ; rivales/rivale.js) ;
// docs/v2/s1/lot-171.md. Sur le modèle de mutations-162.mjs.
//
// Usage : node tools/sondes/mutations-171.mjs <copie> [--json] [--seules=A1,B2,…]
//         node tools/sondes/mutations-171.mjs <dépôt> --verifier [--json]
//   <copie> : une copie jetable du dépôt (git worktree add --detach …) ; le dépôt de la sonde lui-même est refusé (code
//   2). Code 1 si un motif manque ou se répète, ou si une mutation survit.
import { readFileSync, writeFileSync, realpathSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { jugerEssais, verdictMutation, compileApres, avecCompilation } from './juger-mutation.mjs';

const RI = 'src/logique/rivales/rivale.js', essais = ['tests/prevoyance-171.test.mjs'];
const MUTATIONS = [
  // [id, nom, fichier, motif, remplacement, essais]
  ['A1', 'elle ne se presse que par la faim', RI, 'if (faim || (!servie(monde, org, corps) && pressee(monde, org))) affamer(monde, T);', 'if (faim) affamer(monde, T);', essais],
  ['A2', 'servie, elle se presse encore', RI, '(!servie(monde, org, corps) && pressee(monde, org))', '(pressee(monde, org))', essais],
  ['A3', 'un Appel de l\'autre chez lui la presse', RI, ' && loinDuCoeur(monde, org, f.x, f.y) < loinDuCoeur(monde, O[q], f.x, f.y)) return true;', ') return true;', essais],
  ['A4', 'un Appel de l\'autre dans le vide la presse', RI, 'if (f.reste > 0 && dx * dx + dy * dy <= R * R && loin', 'if (f.reste > 0 && loin', essais],
  ['A5', 'le bord du flocon oublié', RI, 'R = f.rayon + CONDUITE.cote;', 'R = f.rayon;', essais],
  ['A6', 'un flocon vidé la presse', RI, 'if (f.reste > 0 && dx * dx', 'if (dx * dx', essais],
  ['A7', 'une bouchée compte pour un flocon', RI, 'sousElle(monde, Gs[k], org.id, corps) > CONDUITE.bouchee) n++;', 'sousElle(monde, Gs[k], org.id, corps) > 0) n++;', essais],
  ['B1', 'elle laisse son bras coupé', RI, 'reprendre(monde, org, T, corps, pacte);\n', ';\n', essais],
  ['B2', 'la première reprise, non la plus nourrie', RI, 'if (v > bv) {', 'if (bi < 0 && v > bv) {', essais],
  ['B3', 'elle reprend un bras qui ne la nourrit pas', RI, 'bq = 0, bv = CONDUITE.bouchee;', 'bq = 0, bv = -1;', essais],
  ['B4', 'elle coupe contre une pierre', RI, 'if (mur[ca] !== 0 || mur[cb] !== 0) continue;', '', essais],
  ['B5', 'la reprise passe après le reste', RI, 'c.U = CONDUITE.reprise + c.valeur;', 'c.U += 0;', essais],
  ['B6', 'sans Appel, la reprise est annoncée et tombe', RI, 'jetonsDisponibles(org) < 0) leverLaPlusLoin(monde, org);', 'false) leverLaPlusLoin(monde, org);', essais],
  ['B7', 'elle lève l\'épingle la plus proche de son cœur', RI, 'if (d > m) { m = d; n = I[a].n; }', 'if (n < 0 || d < m) { m = d; n = I[a].n; }', essais],
  ['B8', 'elle lève une épingle sans en avoir besoin', RI, 'conduite(monde) && jetonsDisponibles(org) < 0) lever', 'conduite(monde)) lever', essais],
  ['B9', 'sous Pacte, elle coupe le joueur', RI, 'if (q === 0 || (pacte && q === 1)) continue;', 'if (q === 0) continue;', essais],
  ['C1', 'elle dépense son dernier Appel', RI, 'if (libre && !garde && notionOuverte', 'if (libre && notionOuverte', essais],
  ['C2', 'affamée, elle garde encore', RI, 'const garde = reglee && !faim && ', 'const garde = reglee && ', essais],
  ['C3', 'mal servie, elle garde encore', RI, 'jetonsDisponibles(org) < 2 && servie(monde, org, corps);', 'jetonsDisponibles(org) < 2;', essais],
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
const usage = () => { console.error('usage : node tools/sondes/mutations-171.mjs <copie> [--json] [--seules=A1,B2,…] | <dépôt> --verifier [--json]'); process.exit(2); };
if (!ok || !existsSync(join(pos[0], 'src'))) usage();
const R = realpathSync(pos[0]), MOI = realpathSync(fileURLToPath(new URL('../..', import.meta.url)));
if (!opts.verifier && R === MOI) { console.error('mutations-171 : le dépôt lui-même est refusé ; donner une copie jetable (git worktree add --detach …)'); process.exit(2); }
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
