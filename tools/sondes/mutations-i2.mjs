// PLASMODE v2 — les mutations du lot I2 du J3 (lot-i2.md § 4), versées au dépôt par les décisions 78 (f) et 86 (j) du
// cahier du J3 : chaque mutation dont le rapport cite le résultat (essais des décisions 89 g, 89 j, 90 g ; champs 43 à
// 45 ; fantôme de deplacerCoeur ; lentille Traces), sur le modèle de mutations-i1.mjs.
//
// Usage : node tools/sondes/mutations-i2.mjs <copie> [--json] [--seules=G1,J1,…]
//         node tools/sondes/mutations-i2.mjs <dépôt> --verifier [--json]
//   <copie> : une copie jetable du dépôt (git worktree add --detach …) ; le dépôt de la sonde lui-même est refusé (code
//   2). Une mutation à la fois : son motif, unique dans son fichier, est remplacé ; les essais nommés tournent (node
//   --test, dans la copie) ; le fichier est rendu à son texte d'avant. Rend, par mutation, le nombre d'essais et
//   d'échecs, et `prise` (au moins un échec). --verifier : sans rien changer, compte chaque motif dans son fichier (1
//   attendu) ; code 1 si un motif manque ou se répète. Code 1 aussi si une mutation survit.
import { readFileSync, writeFileSync, realpathSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
// (lot L2-5, décision 120 h) le juge commun : une mutation est prise si un essai nommé échoue ; un fichier d'essais qui ne
// se charge pas la dit invalide (code 1) ; --verifier dit si le texte muté se lit. Forme d'avant : la prise lue sur le
// seul « # fail » de node --test, qui compte aussi l'échec d'un fichier.
import { jugerEssais, verdictMutation, compileApres, avecCompilation } from './juger-mutation.mjs';

const MUTATIONS = [
  // (lot T3-1, décision 230 : motifs refaits, la mutation reste la même ; F1 : resteActe lit aussi le compte des pas « C.suivi[2] »)
  // [id, nom, fichier, motif, remplacement, essais]
  ['G1', 'autodigestion hors de son cumul (89 g)', 'src/logique/sel.js',
    ' cu.pertes[k] += q; ad[k] += q;', ' cu.pertes[k] += q;', ['tests/sel-habituation.test.mjs']],
  ['J1', 'diagonale fermée par un mur de coin ignorée (89 j)', 'src/logique/lieux/objectifs-acte2.js',
    'if (vu[j] === gen || (mur[j] | mur[i + pasX[d]] | mur[i + pasY[d]]) !== 0) continue;', 'if (vu[j] === gen || mur[j] !== 0) continue;', ['tests/objectifs-acte2.test.mjs']],
  ['A1', 'sain sans le stock S (90 g)', 'src/logique/lieux/objectifs-acte2.js',
    'return f(S + H * neuf.parPouls) - f(S + H * avant.parPouls);', 'return f(H * neuf.parPouls) - f(H * avant.parPouls);', ['tests/expert-acte2.test.mjs']],
  ['T1', 'champ 43 : sel hors de la vue', 'src/logique/trame.js',
    'const s = (revele[i] !== 0) & (sel[i] !== 0) ? SH_SEL : 0;', 'const s = sel[i] !== 0 ? SH_SEL : 0;', ['tests/trame-acte2-i2.test.mjs']],
  ['T2', 'champ 44 : fin de stock oubliée', 'src/logique/lieux/objectifs-acte2.js',
    "case 'stock': sortie[o0 + 3] = o.quantite; sortie[o0 + 7] = o.a; break;", "case 'stock': sortie[o0 + 3] = o.quantite; break;", ['tests/trame-acte2-i2.test.mjs']],
  ['T3', 'champ 45 non remis à 0', 'src/logique/trame.js',
    // (lot I2b : le champ 46 suit le champ 45 dans ecrireJ3 ; forme d'avant du motif : « '  v.apercuActe.fill(0);\n}' » → « '}' »)
    '  v.apercuActe.fill(0);\n', '', ['tests/fantome-acte2.test.mjs', 'tests/trame-acte2-i2.test.mjs']],   // (survivait avant l'essai « les trois tampons »)
  // (contre-i2.md, m1 : survivait, aucun organisme autre que le joueur n'était habitué dans les essais)
  ['T4', 'champ 43 : hab écrit hors des cellules du joueur', 'src/logique/trame.js',
    'sh[i] = proprio[i] === 1 ? s | Math.round(100 * hab[i]) : s;', 'sh[i] = s | Math.round(100 * hab[i]);', ['tests/trame-acte2-i2.test.mjs', 'tests/lentille-traces.test.mjs']],
  // (F1 de la première passe, « a[3] = F.fini ? F.acteReste : -1 » → « a[3] = F.acteReste », survivait. Le rapport la
  // disait équivalente ; elle ne l'était pas : un refus prévu écrivait x = −1 en calcul, elle 0, et aucun essai ne
  // regardait un refus en calcul (contre-i2.md, m2). Remplacée par l'oubli du calcul des pas restants. Depuis la
  // correction de m2, qui pose x = 0 pour un refus dès le calcul, elle est équivalente au code : F3 tient la branche.)
  ['F1', 'pas restants jamais lus à la fin du fantôme', 'src/jeu/fantome.js',
    '  resteActe(m, F, C.suivi[2]);\n', '', ['tests/fantome-acte2.test.mjs']],
  ['F2', 'coût sans le prix du pas', 'src/jeu/fantome.js',
    'C.suivi[1] : F.actePrix * F.actePas);', 'C.suivi[1] : F.actePas);', ['tests/fantome-acte2.test.mjs']],
  // (contre-i2.md, m2 et m3)
  ['F3', 'champ 45 : x d\'un refus prévu à −1 pendant le calcul', 'src/jeu/fantome.js',
    'a[3] = F.fini || F.refus !== 0 ? F.acteReste : -1;', 'a[3] = F.fini ? F.acteReste : -1;', ['tests/fantome-acte2.test.mjs']],
  ['F4', 'champ 45 : cible hors de la maille non mise à −1', 'src/jeu/fantome.js',
    'if (Number.isInteger(c.x) && Number.isInteger(c.y) && c.x >= 0 && c.y >= 0 && c.x < L && c.y < m.H) F.acteCible = c.y * L + c.x;',
    'F.acteCible = c.y * L + c.x;', ['tests/fantome-acte2.test.mjs']],
  ['F5', 'pas de deplacerCoeur brûlant plus que le coût annoncé', 'src/logique/coeur.js',
    'org.etat.cumul.pertes[0] += PRIX_PAS_COEUR;', 'org.etat.cumul.pertes[0] += PRIX_PAS_COEUR + 1;', ['tests/fantome-acte2.test.mjs']],
  ['L1', 'Traces dans la rotation sans le lieu', 'src/interface/controle.js',
    '(k === LENTILLE_TRACES && j2 && traces)', '(k === LENTILLE_TRACES && j2)', ['tests/lentille-traces.test.mjs']],
  ['L2', 'Traces : le sel lu sur tout le champ', 'src/interface/lentilles.js',
    'o.sel = (v & SH_SEL) !== 0;', 'o.sel = v !== 0;', ['tests/lentille-traces.test.mjs']],
  // (contre-i2.md, D1 : le facteur 0,6 du premier passage)
  ['L3', 'Traces : opacité du voile à 0,6·hab', 'src/interface/lentilles.js',
    'o.opacite = hab;', 'o.opacite = 0.6 * hab;', ['tests/lentille-traces.test.mjs']],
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
const usage = () => { console.error('usage : node tools/sondes/mutations-i2.mjs <copie> [--json] [--seules=G1,J1,…] | <dépôt> --verifier [--json]'); process.exit(2); };
if (!ok || !existsSync(join(pos[0], 'src'))) usage();
const R = realpathSync(pos[0]), MOI = realpathSync(fileURLToPath(new URL('../..', import.meta.url)));
if (!opts.verifier && R === MOI) { console.error('mutations-i2 : le dépôt lui-même est refusé ; donner une copie jetable (git worktree add --detach …)'); process.exit(2); }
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
  try { r = spawnSync(process.execPath, ['--test', ...essais], { cwd: R, encoding: 'utf8', timeout: 600000 }); }
  finally { writeFileSync(p, avant); }
  const j = avecCompilation(jugerEssais(r.stdout), lu), l = { id, nom, fichier, essais, motifs: 1, tests: j.tests, echecs: j.echecs, prise: j.prise, invalide: j.invalide, noms: (r.stdout ?? '').split('\n').filter(x => x.startsWith('not ok')).map(x => x.slice(0, 120)) };
  if (!l.prise) code = 1;
  console.log(opts.json ? JSON.stringify(l) : `${id} ${nom} : ${l.echecs} échec(s) sur ${l.tests} — ${verdictMutation(l)}${l.noms.length ? ' ; ' + l.noms.join(' | ') : ''}`);
}
process.exit(code);
