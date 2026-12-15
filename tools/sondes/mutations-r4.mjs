// PLASMODE v2 — les mutations du lot R4 du J3 (le Phage ; lot-r4.md), versées au dépôt par les décisions 78 (f) et 86 (j)
// du cahier du J3, sur le modèle de tools/sondes/mutations-r3.mjs. La partie 2 § 6.1 nomme pour R4 « f_i ôté de q_e » (P1) ;
// P2 à P16 portent chacune sur une autre règle livrée : la source et les absorbeuses, la croissance logistique, le
// dénominateur du mélange, le facteur de conductance du Sphincter, le flux sortant du transport, tPhage et la mort au
// 30e tic, la ligne « Mort par Phage » et l'événement mortPhage, le champ 40 de la trame et le chargeur des lieux.
// P17 à P22 (après la contre-épreuve, docs/v2/j3/contre-r4.md) : C8 à C11 de la contre-épreuve, qui survivaient (ι et
// tPhage non remis à 0 à la mort, une fuite de 1e-9 du stock de S, σ_i pris à la fin du transport), σ du début recalculé
// à la fin, et tPhage non déterministe hors de la graine 1 (le point 6 ne jouait que la graine 1, m1). P23 (lot R34b,
// décision 105 a) : la forme d'avant de l'étiquette sur un Sphincter ouvert (× 0,8) ; P5 suit le code neuf.
//
// Usage : node tools/sondes/mutations-r4.mjs <copie> [--json] [--seules=P1,P2,…]
//         node tools/sondes/mutations-r4.mjs <dépôt> --verifier [--json]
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

const PHAGE = 'src/logique/rivales/phage.js';
const R4 = ['tests/phage.test.mjs'];
const R4M = ['tests/phage.test.mjs', 'tests/rivales-matiere.test.mjs'];
const MUTATIONS = [
  ['P1', 'f_i ôté de q_e (partie 2 § 6.1)', PHAGE,
    'part[i] = Oi > 0 ? s * f / Oi : 0; qOut[i] = iota[i] * s * f;', 'part[i] = Oi > 0 ? s / Oi : 0; qOut[i] = iota[i] * s;', R4],
  ['P2', 'la source n\'est pas posée à ι = 1', PHAGE,
    '  for (let s = 0; s < 3; s++) { const i = Ph.source[s]; if (proprio[i] !== 0) iota[i] = PHAGE.source; }\n', '', R4],
  ['P3', 'la croissance logistique ôtée', PHAGE, 'iota[j] = v + PHAGE.taux * v * (1 - v) * dt;', 'iota[j] = v;', R4],
  ['P4', 'le dénominateur à la lettre (σ_j,nouveau seul)', PHAGE, 'den = litt ? sn : (sn > m ? sn : m);', 'den = sn;', R4],
  // (P5 suit le code de la décision 105 a, lot R34b ; motif d'avant : « const fe = lireG === 1 ? (fG[i] < fG[j] ? fG[i] :
  // fG[j]) : 1; »)
  ['P5', 'l\'étiquette ne lit pas le facteur de conductance du Sphincter', PHAGE,
    'const fe = lireG === 1 && (fG[i] < fG[j] ? fG[i] : fG[j]) === FACTEUR_FERME ? FACTEUR_FERME : 1;', 'const fe = 1;', R4],
  ['P6', 'le flux négatif d\'une arête n\'est pas cumulé (un seul sens)', PHAGE,
    'if (F > 0) fs[8 * i + 2 * k] += F; else if (F < 0) fs[8 * j + 2 * k + 1] -= F;', 'if (F > 0) fs[8 * i + 2 * k] += F;', R4],
  ['P7', 'le mélange sans le reste de la cellule (ι_j·σ_j,reste ôté)', PHAGE, 'v = (v * reste + qIn[j]) / den;', 'v = qIn[j] / den;', R4],
  ['P8', 'tPhage ne revient pas à 0 sous le seuil', PHAGE,
    't = iota[i] > PHAGE.seuil ? (tP[i] < 255 ? tP[i] + 1 : 255) : 0;', 't = iota[i] > PHAGE.seuil ? (tP[i] < 255 ? tP[i] + 1 : 255) : tP[i];', R4],
  ['P9', 'la mort au 31e tic', PHAGE, 'if (t >= PHAGE.tics && mourante[i] === 0)', 'if (t > PHAGE.tics && mourante[i] === 0)', R4],
  ['P10', 'la cellule marquée ne meurt pas au même tic (enterrerPhage ôté de l\'étape des morts)', 'src/logique/regles.js',
    '  enterrerPhage(monde);\n', '', R4],
  ['P11', 'la ligne « Mort par Phage » ne compte pas la réserve', PHAGE,
    'monde.phi[k][i] + monde.provision[k][i] + monde.chantier[k][i];\n    mourirAuSol', 'monde.phi[k][i] + monde.chantier[k][i];\n    mourirAuSol', R4],
  ['P12', 'l\'événement mortPhage n\'est pas publié', PHAGE,
    "publier(monde, 'mortPhage', { cellules: Ph.morts });", 'void 0;', R4],
  ['P13', 'le seuil de mort à ι ≥ 0,5 (et non > 0,5)', PHAGE, 'iota[i] > PHAGE.seuil ?', 'iota[i] >= PHAGE.seuil ?', R4],
  ['P14', 'le champ 40 sur toutes les cellules, révélées ou non', 'src/logique/trame.js',
    'ph[i] = (revele[i] !== 0) & (proprio[i] !== 0) ? Math.round(255 * iota[i]) : 0;', 'ph[i] = proprio[i] !== 0 ? Math.round(255 * iota[i]) : 0;', R4],
  ['P15', 'le chargeur ne pose pas le Phage', 'src/logique/lieux/charger.js', '  if (d.phage !== undefined) installerPhage(monde, d.phage);\n', '', R4],
  ['P16', 'les absorbeuses du gisement source ne prennent pas ι ≥ 0,5', PHAGE,
    'if (g > 0 && gis[i] === g && abs[i] > 0 && iota[i] < PHAGE.absorbe) iota[i] = PHAGE.absorbe;', 'void g;', R4],
  ['P17', 'ι non remis à 0 à la mort (champ non vivant ; C8 de contre-r4.md)', PHAGE,
    "champ(monde, 'iota', { j3: true });", "champ(monde, 'iota', { j3: true, vivant: false });", R4],
  ['P18', 'tPhage non remis à 0 à la mort (champ non vivant ; C9 de contre-r4.md)', PHAGE,
    "champ(monde, 'tPhage', { type: Uint8Array, j3: true });", "champ(monde, 'tPhage', { type: Uint8Array, j3: true, vivant: false });", R4],
  ['P19', 'fuite de 1e-9 du stock de S d\'une cellule à chaque tic, dans propagerPhage (C10 de contre-r4.md)', PHAGE,
    '  stocks(monde, sN);\n', '  stocks(monde, sN);\n  { const c0 = O[1].liste[0]; monde.phi[0][c0] *= 1 - 1e-9; }\n', R4M],
  ['P20', 'σ_i pris à la fin du transport dans f_i, q_e et le reste (C11 de contre-r4.md)', PHAGE,
    'const i = liste[a], b = 8 * i, s = sA[i];', 'const i = liste[a], b = 8 * i, s = sN[i];', R4],
  ['P21', 'σ du début recalculé à la fin du transport', PHAGE, '  stocks(monde, sN);\n', '  stocks(monde, sN);\n  stocks(monde, sA);\n', R4],
  ['P22', 'tPhage non déterministe hors de la graine 1 (m1 de contre-r4.md)', PHAGE,
    'const i = liste[a], t = iota[i] > PHAGE.seuil ? (tP[i] < 255 ? tP[i] + 1 : 255) : 0;',
    'const i = liste[a], t = iota[i] > PHAGE.seuil ? (tP[i] < 255 ? tP[i] + 1 + (monde.graine !== 1 && Math.random() < 0.5 ? 1 : 0) : 255) : 0;', R4],
  // lot R34b, décision 105 (a) : la forme d'avant (le Choix du lot R4), l'étiquette × min(facteurG_i ; facteurG_j) sur toute
  // arête, donc × 0,8 sur un Sphincter ouvert
  ['P23', 'l\'étiquette × facteurG sur un Sphincter ouvert (forme d\'avant de la décision 105 a)', PHAGE,
    'const fe = lireG === 1 && (fG[i] < fG[j] ? fG[i] : fG[j]) === FACTEUR_FERME ? FACTEUR_FERME : 1;',
    'const fe = lireG === 1 ? (fG[i] < fG[j] ? fG[i] : fG[j]) : 1;', R4],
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
const usage = () => { console.error('usage : node tools/sondes/mutations-r4.mjs <copie> [--json] [--seules=P1,P2,…] | <dépôt> --verifier [--json]'); process.exit(2); };
if (!ok || !existsSync(join(pos[0], 'src'))) usage();
const R = realpathSync(pos[0]), MOI = realpathSync(fileURLToPath(new URL('../..', import.meta.url)));
if (!opts.verifier && R === MOI) { console.error('mutations-r4 : le dépôt lui-même est refusé ; donner une copie jetable (git worktree add --detach …)'); process.exit(2); }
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
