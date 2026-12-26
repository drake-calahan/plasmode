// PLASMODE v2 — les mutations du lot T2b-6 (décision 209 du cahier du J3, § 0.91 ; docs/v2/s1/lot-t2b-6.md), sur le modèle de mutations-t2b3b.mjs.
// T : [Tenir] se tait, et sa ligne garde sa place ; D : [D'abord] aussi ; C : [Cœur] aussi (209-2) ; R : un Appel pris se dit, et se rend (209-3). Relevé : docs/v2/s1/releves/t2b6-mutations.jsonl.
//
// Usage : node tools/sondes/mutations-t2b6.mjs <copie> [--json] [--seules=T1,D1…]
//         node tools/sondes/mutations-t2b6.mjs <dépôt> --verifier [--json]
//   <copie> : une copie jetable du dépôt ; le dépôt de la sonde lui-même est refusé (code 2). Code 1 si un motif manque ou se répète, ou si une mutation
//   survit.
import { readFileSync, writeFileSync, realpathSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { jugerEssais, verdictMutation, compileApres, avecCompilation } from './juger-mutation.mjs';

const PR = 'src/interface/propositions.js', TO = 'src/interface/textes/ordres.js', A1 = 'src/interface/textes/acte1.js', CT = 'src/interface/controle.js', HU = 'src/interface/hud.js', SU = 'tools/sondes/suivre-ecran.mjs';
const conseils = ['tests/conseils-209.test.mjs'];
const LIGNE = "  ligne({ id: 'tenir', ordre: 'tenir', notion: 'tenir', texte: null, cause: null }),\n", DABORD = LIGNE.replaceAll('tenir', 'dabord').replace("notion: 'dabord'", "notion: 'priorite'");
const MUTATIONS = [
  // [id, nom, fichier, motif, remplacement, essais]
  // T : [Tenir] se tait (209-1), et sa ligne garde sa place
  ['T1', '[Tenir] se propose encore', PR, "notion: 'tenir', texte: null, cause: null }),", "notion: 'tenir', texte: 'Ce bras', cause: () => ({ x: 64, y: 52 }) }),", conseils],
  ['T2', 'sa ligne ôtée, le masque gardé ment', PR, LIGNE, '', conseils],
  ['T3', 'une ligne muette fait tomber qui lit une trame', PR, 'const c = p.cause !== null && Array.isArray', 'const c = Array.isArray', conseils],
  ['T4', 'une ligne muette fait tomber la partie', PR, 'ouverte = PROPOSITIONS.map(p => p.cause !== null && Array.isArray', 'ouverte = PROPOSITIONS.map(p => Array.isArray', conseils],
  ['T5', 'son texte revient', TO, "  route: I('La Route est", "  tenir: I('Ce bras s\\'amincit : tiens-le'), route: I('La Route est", conseils],
  ['T6', 'la bulle de première fois ne dit plus comment rendre l\'Appel', A1, 'Ton corps tient cet endroit. Pour arrêter, lève l\\\'épingle.', 'Ton corps tient cet endroit.', conseils],
  // D : [D'abord] se tait (209-1), et sa ligne garde sa place
  ['D1', '[D\'abord] se propose encore', PR, "notion: 'priorite', texte: null, cause: null }),", "notion: 'priorite', texte: 'Tes bras', cause: () => ({ x: 30, y: 60 }) }),", conseils],
  ['D2', 'sa ligne ôtée, un masque gardé perd son bit', PR, DABORD, '', conseils],
  ['D3', 'son texte revient', TO, "  route: I('La Route est", "  dabord: I('Tes bras se partagent : dis lequel passe d\\'abord'), route: I('La Route est", conseils],
  // C : [Cœur] se tait (209-2), sa ligne garde sa place, et [Cœur] armé marque toujours où manger
  ['C1', '[Cœur] se propose encore', PR, "notion: 'deplacerCoeur', texte: null, cause: null }),", "notion: 'deplacerCoeur', texte: 'Ton cœur', cause: vue => conseilCoeur(vue) }),", conseils],
  ['C2', 'sa ligne ôtée, un masque gardé perd son bit', PR, "  ligne({ id: 'coeur', ordre: 'coeur', notion: 'deplacerCoeur', texte: null, cause: null }),\n", '', conseils],
  ['C3', 'son texte revient', TO, "  route: I('La Route est", "  coeur: I('Ton cœur a faim ici : rapproche-le du flocon'), route: I('La Route est", conseils],
  ['C4', '[Cœur] armé ne montre plus où l\'envoyer', PR, 'if (pas[M[r]] > LOIN_DU_FLOCON) return { coeur', 'if (false) return { coeur', conseils],
  ['C5', 'la sonde mène le cœur de qui ne suit rien', SU, 'if (coeur && suit && vue.tic', 'if (coeur && vue.tic', ['tests/sondes-t2b6.test.mjs']],
  // R : un Appel pris se dit, et se rend (209-3)
  ['R1', 'Relier ne dit plus qu\'il prend un Appel', TO, "relier: prix('Le scalpel", "relier: I('Le scalpel", conseils],
  ['R2', 'la bulle vient dès l\'épingle posée', PR, 'TENU_ASSEZ = 600;', 'TENU_ASSEZ = 60;', conseils],
  ['R3', 'elle vient d\'un bras coupé du cœur, ou qui n\'est plus là', PR, 'if (corpsRelie(vue).includes(y * vue.W + x)) return { x, y, numero', 'return { x, y, numero', conseils],
  ['R4', 'elle vient d\'un [Tenir] sur un flocon', PR, ' || tenirAttire(vue, x, y)) continue;', ') continue;', conseils],
  ['R5', 'elle vient d\'un Appel ordinaire', PR, ' || E[b + EP_TYPE] !== TYPES_EPINGLE.tenir || vue.tic', ' || vue.tic', conseils],
  ['R6', 'son bouton ne sait pas quelle épingle lever', HU, 'if (b.numero > 0) controle.bouton(b.bouton, b.numero); else controle.bouton(b.bouton);', 'controle.bouton(b.bouton);', conseils],
  ['R7', 'le modèle perd le numéro', HU, 'o.numero = bulle.numero ?? 0;', 'o.numero = 0;', conseils],
  ['R8', 'levée deux fois, l\'épingle part deux fois', CT, 'EP_NUMERO, k) || enLevee(k)) return false;\n          soumettre', 'EP_NUMERO, k)) return false;\n          soumettre', conseils],
  ['R9', 'le bouton lève une épingle qui n\'est pas là', CT, 'if (!vue || !cherche(vue.epingles, EP_LIGNES, EP_LARGEUR, EP_NUMERO, k) || enLevee(k)) return false;\n          soumettre', 'if (enLevee(k)) return false;\n          soumettre', conseils],
  ['R10', 'l\'épingle levée, la bulle reste', PR, '!(p.bouton === null && k === montree', '!(k !== MORDRE && k === montree', conseils],
  ['R11', 'elle ne revient jamais', PR, 'cause: causeLever, revient: REVIENT_LEVER,', 'cause: causeLever, revient: 0,', conseils],
  ['R12', 'elle se redit au même [Tenir], qu\'on garde exprès', PR, 'calme: vue => causeLever(vue) === null }', 'calme: () => true }', conseils],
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
const usage = () => { console.error('usage : node tools/sondes/mutations-t2b6.mjs <copie> [--json] [--seules=T1,D1…] | <dépôt> --verifier [--json]'); process.exit(2); };
if (!ok || !existsSync(join(pos[0], 'src'))) usage();
const R = realpathSync(pos[0]), MOI = realpathSync(fileURLToPath(new URL('../..', import.meta.url)));
if (!opts.verifier && R === MOI) { console.error('mutations-t2b6 : le dépôt lui-même est refusé ; donner une copie jetable (git worktree add --detach …)'); process.exit(2); }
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
