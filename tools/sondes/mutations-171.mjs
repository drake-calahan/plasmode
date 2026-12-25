// PLASMODE v2 — les mutations de la décision 171 (Azur voit venir : la hâte, A ; l'Appel gardé, C ; rivales/rivale.js ; et le
// Scripté qui s'approche du bras avant de reprendre un flocon et tranche deux bras de suite, D ; politique-contact.js, coupe-affame.js), et de la
// décision 175 (un cœur provisoire ne se met pas à merci tant qu'un vrai cœur vit, E ; traiter.js) ;
// docs/v2/s1/lot-171.md. Sur le modèle de mutations-162.mjs.
//
// Usage : node tools/sondes/mutations-171.mjs <copie> [--json] [--seules=A1,C2,…]
//         node tools/sondes/mutations-171.mjs <dépôt> --verifier [--json]
//   <copie> : une copie jetable du dépôt (git worktree add --detach …) ; le dépôt de la sonde lui-même est refusé (code
//   2). Code 1 si un motif manque ou se répète, ou si une mutation survit.
import { readFileSync, writeFileSync, realpathSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { jugerEssais, verdictMutation, compileApres, avecCompilation } from './juger-mutation.mjs';

const RI = 'src/logique/rivales/rivale.js', essais = ['tests/prevoyance-171.test.mjs'];
const PC = 'src/interface/automates/politique-contact.js', scripte = ['tests/scriptes.test.mjs'], APPROCHE = 'if (bras.lieu >= 0 && libres > 0 && !memoire.sansCoupe && demander(vue, sortie, memoire, etendue(bras.lieu, W), DELAI_BRAS)) libres--;';
const CA = 'src/interface/automates/coupe-affame.js', TR = 'src/logique/traiter.js', merci = ['tests/traiter.test.mjs'];
const MUTATIONS = [
  // [id, nom, fichier, motif, remplacement, essais]
  ['A1', 'elle ne se presse que par la faim', RI, 'if (reglee && (faim || (!servie(monde, org, corps) && pressee(monde, org)))) affamer(monde, T);', 'if (faim) affamer(monde, T);', essais],
  ['A2', 'servie, elle se presse encore', RI, '(!servie(monde, org, corps) && pressee(monde, org))', '(pressee(monde, org))', essais],
  ['A3', 'un Appel de l\'autre chez lui la presse', RI, ' && loinDuCoeur(monde, org, f.x, f.y) < loinDuCoeur(monde, O[q], f.x, f.y)) return true;', ') return true;', essais],
  ['A4', 'un Appel de l\'autre dans le vide la presse', RI, 'if (f.reste > 0 && dx * dx + dy * dy <= R * R && loin', 'if (f.reste > 0 && loin', essais],
  ['A5', 'le bord du flocon oublié', RI, 'R = f.rayon + CONDUITE.cote;', 'R = f.rayon;', essais],
  ['A6', 'un flocon vidé la presse', RI, 'if (f.reste > 0 && dx * dx', 'if (dx * dx', essais],
  ['A7', 'une bouchée compte pour un flocon', RI, 'sousElle(monde, Gs[k], org.id, corps) > CONDUITE.bouchee) n++;', 'sousElle(monde, Gs[k], org.id, corps) > 0) n++;', essais],
  ['C1', 'elle dépense son dernier Appel', RI, 'if (libre && !garde && notionOuverte', 'if (libre && notionOuverte', essais],
  ['C2', 'affamée, elle garde encore', RI, 'const garde = reglee && !faim && ', 'const garde = reglee && ', essais],
  ['C3', 'mal servie, elle garde encore', RI, 'jetonsDisponibles(org) < 2 && servie(monde, org, corps);', 'jetonsDisponibles(org) < 2;', essais],
  ['D1', 'le Scripté ne s\'approche plus du bras', PC, `  ${APPROCHE}\n`, '', scripte],
  ['D2', 'l\'approche ne compte pas son jeton', PC, APPROCHE, APPROCHE.replace(' libres--;', ' ;'), scripte],
  ['D3', 'au carrefour, aucun premier trait', PC, "bras = { etat: 'nourri', ...coupeQuiPrive(vue, vu, distances) };", ';', scripte],
  ['D4', 'il s\'approche d\'un bras qui ne mène à rien', CA, '      if (n >= tous) continue;\n', '', scripte],
  ['D5', 'au carrefour, il ne s\'approche pas', CA, 'distances[j]; lieu = j; restentLieu = n; }', 'distances[j]; restentLieu = n; }', scripte],
  ['E1', 'un cœur provisoire se met à merci', TR, ' || (coeurs[h].provisoire === 1 && aUnVraiCoeur(coeurs))', '', merci],
  ['E2', 'seul, un cœur provisoire ne compte jamais', TR, ' && aUnVraiCoeur(coeurs)', '', merci],
  ['E3', 'la garde ne vaut que pour le joueur', TR, '(coeurs[h].provisoire === 1 &&', '(O[q].joueur && coeurs[h].provisoire === 1 &&', merci],
  ['E4', 'un cœur provisoire compte pour un vrai', TR, 'if (coeurs[h].provisoire !== 1 && coeurs[h].cellule >= 0) return true;', 'if (coeurs[h].cellule >= 0) return true;', merci],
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
const usage = () => { console.error('usage : node tools/sondes/mutations-171.mjs <copie> [--json] [--seules=A1,C2,…] | <dépôt> --verifier [--json]'); process.exit(2); };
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
