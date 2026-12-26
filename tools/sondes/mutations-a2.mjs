// PLASMODE v2 — les mutations du lot A2 du J3 (les candidats de l'expert Troc, accepter, Tribut, Pacte et Fusionner ;
// cahier du J3, § 7.1 rang 18 bis ; lot-a2.md), versées au dépôt par les décisions 78 (f) et 86 (j) du cahier du J3, sur
// le modèle de tools/sondes/mutations-r8.mjs. Le cahier n'en nomme aucune pour A2 ; X2a à X2e sont celles que nomme
// l'en-tête de tests/expert-a2.test.mjs (A2 (1)).
// X2a à X2h portent sur le Troc, X2i à X2l sur accepter, X2m à X2o sur le Tribut, X2p à X2s sur le Pacte, X2t et X2u sur
// Fusionner (src/jeu/automates/expert.js) ; X2v à X2y sur le ΔA des échanges (src/logique/lieux/objectifs-acte2.js).
//
// Usage : node tools/sondes/mutations-a2.mjs <copie> [--json] [--seules=X2a,X2b,…]
//         node tools/sondes/mutations-a2.mjs <dépôt> --verifier [--json]
//   <copie> : une copie jetable du dépôt (git worktree add --detach …) ; le dépôt de la sonde lui-même est refusé (code
//   2). Une mutation à la fois : son motif, unique dans son fichier, est remplacé ; les essais nommés tournent (node
//   --test, dans la copie) ; le fichier est rendu à son texte d'avant. Rend, par mutation, le nombre d'essais et
//   d'échecs, et `prise` (au moins un échec d'un essai nommé). --verifier : sans rien changer, compte chaque motif dans son
//   fichier (1 attendu) ; code 1 si un motif manque ou se répète. Code 1 aussi si une mutation survit.
import { readFileSync, writeFileSync, realpathSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { jugerEssais, verdictMutation, compileApres, avecCompilation } from './juger-mutation.mjs';

const EX = 'src/jeu/automates/expert.js', OB = 'src/logique/lieux/objectifs-acte2.js';
const T = ['tests/expert-a2.test.mjs'];
const MUTATIONS = [
  // le Troc (A2 (1))
  ['X2a', 'le candidat Troc ôté', EX,
    "if (notionOuverte(monde, 'troc') && R.humeur[0] >= 0) {", 'if (false) {', T],
  ['X2b', 'le Troc qui ne recalcule pas y', EX,
    'const y = trocRendu(monde, r, k1, x, k2);', 'const y = x;', T],
  ['X2c', 'le gain d\'Humeur du Troc ignoré', EX,
    'C.prixHumeur * humeurEchange(R, vR[k1] * x - vR[k2] * y)', '0', T],
  ['X2d', 'le x du Troc pris au plus grand', EX,
    'if (b === null || g > b.g) b = { x, y, g };', 'b = { x, y, g };', T],
  ['X2e', 'l\'Humeur ≥ 0 du Troc ignorée', EX,
    "if (notionOuverte(monde, 'troc') && R.humeur[0] >= 0) {", "if (notionOuverte(monde, 'troc')) {", T],
  ['X2f', 'l\'échange pris à H/10 (pas d\'un coup)', EX,
    'if (c.unCoup !== undefined) c.dR += c.unCoup;', 'if (c.unCoup !== undefined) c.dR += s * c.unCoup;', T],
  ['X2g', 'le plafond de la ronde ignoré (Troc, accepter)', EX,
    'return d <= libre ? d : Math.max(libre, 0);', 'return d;', T],
  ['X2h', 'le débordement du joueur ignoré (Troc)', EX,
    'if (y < 1 || Tr[k1] + x > plafondCoeur(monde, R, k1, hr) || Tj[k2] + y > plafondCoeur(monde, J, k2, hj)) continue;',
    'if (y < 1 || Tr[k1] + x > plafondCoeur(monde, R, k1, hr)) continue;', T],
  // accepter (A2 (2))
  ['X2i', 'accepter sans recalculer y', EX,
    'if (y !== P.y || y < 1 || Tr[k1] < x) continue;', 'if (P.y < 1 || Tr[k1] < x) continue;', T],
  ['X2j', 'accepter une proposition échue', EX,
    'if (!estRivaleTroc(monde, r) || !propositionOuverte(monde, r)) continue;',
    'if (!estRivaleTroc(monde, r) || monde.organismes[r].etatJ2.trocPropose.fin < 0) continue;', T],
  ['X2k', 'l\'Humeur d\'accepter lue à l\'envers (net vu du joueur)', EX,
    'humeurEchange(R, vR[k2] * y - vR[k1] * x)', 'humeurEchange(R, vR[k1] * x - vR[k2] * y)', T],
  ['X2l', 'accepter sous la notion troc fermée', EX,
    "monde.etat.acte >= 2 && notionOuverte(monde, 'troc')) candidatsAccepter", 'monde.etat.acte >= 2) candidatsAccepter', T],
  // le Tribut (A2 (3))
  ['X2m', 'le x du Tribut pris au plus grand', EX,
    'if (b === null || g > b.g) b = { x, g };', 'b = { x, g };', T],
  ['X2n', 'le Tribut sous condition d\'Humeur ≥ 0', EX,
    "if (notionOuverte(monde, 'tribut')) {", "if (notionOuverte(monde, 'tribut') && R.humeur[0] >= 0) {", T],
  ['X2o', 'le gain d\'Humeur du Tribut sans le plafond de la ronde', EX,
    'Math.max(0, Math.min(Math.floor(vR[k1] * x / PAR_HUMEUR), libre))', 'Math.max(0, Math.floor(vR[k1] * x / PAR_HUMEUR))', T],
  // le Pacte (A2 (4))
  ['X2p', 'le Pacte proposé sous Pacte', EX,
    '&& !sousPacte(monde, r)) {', ') {', T],
  ['X2q', 'l\'attrition non bornée par la matière de la cellule', EX,
    's += Math.min(m[i], D.horizon * m[i] / t);', 's += D.horizon * m[i] / t;', T],
  ['X2r', 'le Pacte à Humeur +4', EX,
    'R.humeur[0] >= PACTE.seuil', 'R.humeur[0] >= PACTE.seuil - 1', T],
  ['X2s', 'l\'attrition comptée d\'un coup (pas à H/10)', EX,
    'case CODE.traiter: if (c.attrition !== undefined) dR = c.attrition; break;',
    'case CODE.traiter: if (c.attrition !== undefined) c.unCoup = c.attrition; break;', T],
  // Fusionner (A2 (5))
  ['X2t', 'Fusionner sans ses conditions', EX,
    '&& conditionsFusion(monde, r, null)) {', ') {', T],
  ['X2u', 'la matière des cellules de la rivale ôtée de la valeur de la Fusion', EX,
    'if (rev[rl[a]] === 1) s += m[rl[a]];', ';', T],
  // le ΔA des échanges (A2 (8))
  ['X2v', 'le ΔA du Troc de signe inverse', OB,
    "if (c.acte === 'troc') return (c.k2 === k ? c.y : 0) - (c.k1 === k ? c.x : 0);",
    "if (c.acte === 'troc') return (c.k1 === k ? c.x : 0) - (c.k2 === k ? c.y : 0);", T],
  ['X2w', 'le ΔA des échanges sous sain ôté', OB,
    "&& (ob.type === 'sain' || ob.type === 'stock')) return present + gainEchange", "&& (ob.type === 'stock')) return present + gainEchange", T],
  ['X2x', 'le ΔA d\'accepter compté sur une proposition échue', OB,
    'if (P === undefined || !(P.fin >= 0 && monde.tic < P.fin)) return 0;', 'if (P === undefined) return 0;', T],
  ['X2y', 'sain sans le facteur du temps', OB,
    "const poids = ob.type === 'sain' ? Math.min(1, (monde.tic + 60 * H) / ob.a) : 0.5;", "const poids = ob.type === 'sain' ? 1 : 0.5;", T],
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
const usage = () => { console.error('usage : node tools/sondes/mutations-a2.mjs <copie> [--json] [--seules=X2a,X2b,…] | <dépôt> --verifier [--json]'); process.exit(2); };
if (!ok || !existsSync(join(pos[0], 'src'))) usage();
const R = realpathSync(pos[0]), MOI = realpathSync(fileURLToPath(new URL('../..', import.meta.url)));
if (!opts.verifier && R === MOI) { console.error('mutations-a2 : le dépôt lui-même est refusé ; donner une copie jetable (git worktree add --detach …)'); process.exit(2); }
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
  const mute = avant.replace(motif, () => remplacement), lu = compileApres(fichier, mute);
  writeFileSync(p, mute);
  let r;
  try { r = spawnSync(process.execPath, ['--test', ...essais], { cwd: R, encoding: 'utf8', timeout: 900000 }); }
  finally { writeFileSync(p, avant); }
  const j = avecCompilation(jugerEssais(r.stdout), lu), l = { id, nom, fichier, essais, motifs: 1, tests: j.tests, echecs: j.echecs, prise: j.prise, invalide: j.invalide, noms: (r.stdout ?? '').split('\n').filter(x => x.startsWith('not ok')).map(x => x.slice(0, 160)) };
  if (!l.prise) code = 1;
  console.log(opts.json ? JSON.stringify(l) : `${id} ${nom} : ${l.echecs} échec(s) sur ${l.tests} — ${verdictMutation(l)}${l.noms.length ? ' ; ' + l.noms.join(' | ') : ''}`);
}
process.exit(code);
