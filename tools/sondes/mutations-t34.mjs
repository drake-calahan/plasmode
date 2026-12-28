// PLASMODE v2 — les mutations du lot T3-4 (décision 248 ; docs/v2/s1/lot-t3-4.md), sur le modèle de mutations-t32.mjs. Elles visent les sondes de la mesure : le lot ne touche ni le jeu ni ses lieux.
// L : la place de la proposition A et sa Curiosité à elle ; G : les gestes du joueur simulé ; R : la coupe du raid, annoncée et parable ; P : les trois paiements de la proposition B.
// Chaque mutation ne joue que les essais que son motif de nom choisit : le fichier entier joue des parties longues.
// Pas de mutation pour « il attend le nord avant le sud » : à cette place, l'ôter ne change aucune date sur trois graines. « Son cœur s'écarte » et « il ne mène pas son cœur au sucre près d'elle » se
// couvrent l'un l'autre : la G4 ôte les deux.
// Relevé : docs/v2/s1/releves/t34-mutations.jsonl.
//
// Usage : node tools/sondes/mutations-t34.mjs <copie> [--json] [--seules=L1,G2,…]
//         node tools/sondes/mutations-t34.mjs <dépôt> --verifier [--json]
//   <copie> : une copie jetable du dépôt ; le dépôt de la sonde lui-même est refusé (code 2). Code 1 si un motif manque ou se répète, ou si une mutation survit.
import { readFileSync, writeFileSync, realpathSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { jugerEssais, verdictMutation, compileApres, avecCompilation } from './juger-mutation.mjs';

// (décision 263, lot T3-6 : L4 et R1 à R3 visaient des rustines ; le jeu fait maintenant ces quatre choses, et elles le visent)
const C = 'tools/sondes/carmin-t34.mjs', CH = 'src/logique/lieux/charger.js', RC = 'src/logique/rivales/carmin.js', RV = 'src/logique/rivales/rivale.js', ESSAIS = 'tests/sondes-t34.test.mjs';
const MUTATIONS = [
  // [id, nom, fichier, motif, remplacement, ce que le nom de l'essai contient]
  ['L1', 'le but reste à 100 P', C, 'but: v => { d.objectif.quantite = v; }', 'but: () => {}', 'se donne en nombres'],
  ['L2', 'PLACES n\'est pas lue', C, 'process.env.PLACES === undefined ? PLACE : JSON.parse(process.env.PLACES)', 'PLACE', 'se donne en nombres'],
  ['L3', 'sa Curiosité à elle n\'est pas donnée', C, 'eveil: v => { r.curiositeDepart = v; }', 'eveil: () => {}', 'endort'],
  ['L4', 'sa Curiosité à elle n\'est pas lue', CH, 'poserCuriosite(org, r.curiositeDepart ?? curiosite);', 'poserCuriosite(org, curiosite);', 'endort'],
  ['G1', 'il ne va pas au sud', C, 'if (J.sud === true) allerAuSud(vue, sortie);', '', 'sud.*avant'],
  ['G2', 'la Lame de la parade ne part pas', C, 'if (r.commande !== null && r.raison === 0) YEUX.directs.push(r.commande);', '', 'recoud'],
  ['G3', 'il ne recoud pas', C, 'if (J.coud === true) recoudre(vue, sortie);', '', 'recoud'],
  ['G4', 'son cœur ne s\'écarte pas, et va au sucre près d\'elle', C, 'for (const f of suites) { const q', 'for (const f of suites) { if (f === \'fuit\') continue; const q', 'recoud'],
  ['G5', 'son cœur s\'arrête à quatre cases d\'elle', C, 'PRESSE = 3, ABRI = 7', 'PRESSE = 3, ABRI = 4', '`fuit`'],
  ['G6', 'il pille jusqu\'au bout', C, '(J.juste === true || (J.paie', '((J.paie', 'juste'],
  ['R1', 'la coupe du raid n\'est pas annoncée', RC, 'if (annoncer !== null) annoncer(', 'if (false) annoncer(', 'recoud'],
  // (R2 : rejouée sur le code du lot T3-6, l'essai de cette sonde ne la prend plus ; celui du lieu livré la prend, décision 263. Forme d'avant : 'recoud', dans l'essai de cette sonde)
  ['R2', 'le raid coupe encore sans ciseaux', RC, 'if (annoncer === null) couperRaid(monde, r, R, T, pacte);', 'couperRaid(monde, r, R, T, pacte);', 'une coupe, annonc', 'tests/carmin-263.test.mjs'],
  ['R3', 'la Lame ne fait pas tomber la coupe', RV, 'acte === 0 && parable(monde)) porter(', 'acte === 0 && conduite(monde)) porter(', 'recoud'],
  ['P1', 'avec les paiements, il laisse repousser', C, ': J.paie === true && J.juste === true ? 1 :', ':', 'juste.*paiements'],
  ['P2', 'les dates des paiements ne suivent pas l\'examen', C, '[t * FIN / 7200, q]', '[t, q]', 'datent'],
  ['P3', 'avec les paiements, il pille dès que la phrase le dit', C, ' || pouls > TARD)', ')', 'juste.*paiements'],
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
const usage = () => { console.error('usage : node tools/sondes/mutations-t34.mjs <copie> [--json] [--seules=L1,G2,…] | <dépôt> --verifier [--json]'); process.exit(2); };
if (!ok || !existsSync(join(pos[0], 'src'))) usage();
const R = realpathSync(pos[0]), MOI = realpathSync(fileURLToPath(new URL('../..', import.meta.url)));
if (!opts.verifier && R === MOI) { console.error('mutations-t34 : le dépôt lui-même est refusé ; donner une copie jetable (git worktree add --detach …)'); process.exit(2); }
const liste = MUTATIONS.filter(m => !opts.seules || opts.seules.includes(m[0]));
if (opts.seules && liste.length !== opts.seules.length) usage();

let code = 0;
const compte = (s, a) => s.split(a).length - 1;
for (const [id, nom, fichier, motif, remplacement, essai, ou = ESSAIS] of liste) {
  const p = join(R, fichier), avant = readFileSync(p, 'utf8'), n = compte(avant, motif);
  if (opts.verifier || n !== 1) {
    const c = n === 1 ? compileApres(fichier, avant.replace(motif, remplacement)) : { compile: false, erreur: null };
    if (n !== 1 || !c.compile) code = 1;
    const l = { id, nom, fichier, essai, motifs: n, compile: c.compile, erreur: c.erreur };
    console.log(opts.json ? JSON.stringify(l) : `${id} ${nom} : motif trouvé ${n} fois dans ${fichier}${c.compile ? '' : ` ; le texte muté ne se lit pas (${c.erreur ?? 'motif absent'})`}`);
    continue;
  }
  const mute = avant.replace(motif, remplacement), lu = compileApres(fichier, mute);
  writeFileSync(p, mute);
  let r;
  try { r = spawnSync(process.execPath, ['--test', '--test-reporter=tap', `--test-name-pattern=${essai}`, ou], { cwd: R, encoding: 'utf8', timeout: 900000 }); }
  finally { writeFileSync(p, avant); }
  const j = avecCompilation(jugerEssais(r.stdout), lu), l = { id, nom, fichier, essai, motifs: 1, tests: j.tests, echecs: j.echecs, prise: j.prise, invalide: j.invalide, noms: (r.stdout ?? '').split('\n').filter(x => x.startsWith('not ok')).map(x => x.slice(0, 160)) };
  if (!l.prise) code = 1;
  console.log(opts.json ? JSON.stringify(l) : `${id} ${nom} : ${l.echecs} échec(s) sur ${l.tests} — ${verdictMutation(l)}${l.noms.length ? ' ; ' + l.noms.join(' | ') : ''}`);
}
process.exit(code);
