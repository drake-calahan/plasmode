// PLASMODE v2 — les mutations du lot S1-1b (sprint S1, paires B et T, décision 153 : docs/v2/s1/SPEC.md § 2.6, § 2.7,
// § 2.9, § 2.10 et § 4.3 ; docs/v2/s1/lot-s1-1b.md), versées au dépôt par les décisions 78 (f) et 86 (j) du cahier du J3, sur
// le modèle de mutations-s1a.mjs : celles que le § 4.3 nomme pour les paires B et T, et d'autres du lot.
//
// Usage : node tools/sondes/mutations-s1b.mjs <copie> [--json] [--seules=B1,T1,…]
//         node tools/sondes/mutations-s1b.mjs <dépôt> --verifier [--json]
//   <copie> : une copie jetable du dépôt (git worktree add --detach …) ; le dépôt de la sonde lui-même est refusé (code
//   2). Une mutation à la fois : son motif, unique dans son fichier, est remplacé ; les essais nommés tournent (node
//   --test, dans la copie ; --test-name-pattern restreint le fichier à ses essais) ; le fichier est rendu à son texte
//   d'avant. Rend, par mutation, le nombre d'essais et d'échecs, et `prise` (au moins un essai nommé en échec, juger-
//   mutation.mjs). --verifier : sans rien changer, compte chaque motif dans son fichier (1 attendu) et dit si le texte
//   muté se lit ; code 1 si un motif manque ou se répète. Code 1 aussi si une mutation survit.
import { readFileSync, writeFileSync, realpathSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { jugerEssais, verdictMutation, compileApres, avecCompilation } from './juger-mutation.mjs';

const TR = 'src/logique/traiter.js', RI = 'src/logique/rivales/rivale.js', TE = 'src/logique/tenir.js', IN = 'src/logique/intention.js', CO = 'src/logique/commandes.js';
const HU = 'src/interface/hud.js', VE = 'src/interface/vue-ecran.js', A1 = 'src/interface/textes/acte1.js', CT = 'src/interface/controle.js';
const essai = (motif, fichier) => [`--test-name-pattern=${motif}`, fichier];
const siege = section => essai(`S1 § ${section}`, 'tests/siege-s1.test.mjs'), tenir = section => essai(`S1 § ${section}`, 'tests/tenir-s1.test.mjs');
const ecran = essai('S1 § 3', 'tests/tenir-ecran-s1.test.mjs'), merci = ['tests/merci-ecran-s1.test.mjs'];
const MUTATIONS = [
  // [id, nom, fichier, motif, remplacement, essais]
  // § 2.9, le siège sans brèche
  ['B1', 'la condition de brèche remise', TR, 'monde.etatJ2.brecheC === 1 || (monde.etat.lieu', 'monde.etatJ2.brecheC === 1 || (false && monde.etat.lieu', siege('2.9')],
  ['B2', 'le siège compte sans lire assiegee', TR, '=== soucheVisee(monde) && assiegee(monde, O[q], null, c) ? 1 : 0;', '=== soucheVisee(monde) ? 1 : 0;', siege('2.9')],
  ['B3', 'le siège vaut pour toute attaquante', TR, 'siegeOuvert(monde) && O[o].joueur && ', 'siegeOuvert(monde) && ', siege('2.9')],
  ['B4', 'l\'estimateur de l\'expert garde la brèche', 'src/logique/lieux/objectifs.js', '(C === 1 || siegeSansBreche(ob))', '(C === 1)', siege('2.9')],
  // § 2.10, la riposte (donnée riposte10, non posée à Premier contact)
  ['R1', 'la riposte hors siège', RI, 'soucheVisee(monde) || !assiegee(monde, org)) return;', 'soucheVisee(monde)) return;', siege('2.10')],
  ['R2', 'la riposte sur tout Appel', RI, 'if (g !== 0 && Gs[g].reste > 0 && tient(monde, Gs[g], 1)) c.U *= facteur;', 'c.U *= facteur;', siege('2.10')],
  ['R3', 'la riposte sur une utilité négative', RI, ' || !(c.U > 0)) continue;', ') continue;', siege('2.10')],
  // § 2.6, l'ordre
  // (tâche S1-2a1 : ordreValide juge les ordres d'ORDRES ; motifs d'avant : « const raison = ordre !== 'tenir' ? 'ordre invalide' : »
  // et « notionOuverte(monde, 'tenir') ? null »)
  ['O1', 'un ordre inconnu accepté', CO,
    // (tâche S1-2a2 : la pose, Route ou Relier ; motif d'avant : "if (!ORDRES.includes(ordre) || (ordre === 'route'")
    'if (!ORDRES.includes(ordre) || (pose ', 'if ((pose ', tenir('2.6')],
  ['O2', 'la notion tenir ignorée', CO, "else if (ordre === 'tenir' && !notionOuverte(monde, 'tenir')) raison", "else if (false) raison", tenir('2.6')],
  ['O3', 'l\'ordre perdu au remplacer', CO, "c.ordre === 'tenir' || (c.ordre === undefined && org.etat.intentions[rangEpingle(org, c.epingle)].type === TYPE_TENIR)", "c.ordre === 'tenir'", tenir('2.7')],
  ['O4', 'Tenir posée sur le sol libre', TE, '  if (monde.proprio[i] === org.id) return true;\n', '  if (monde.proprio[i] === org.id || monde.proprio[i] === 0) return true;\n', tenir('2.6')],
  // § 2.7, Tenir
  ['T1', 'FACTEUR_TENIR à 1', TE, 'FACTEUR_TENIR = 4;', 'FACTEUR_TENIR = 1;', tenir('2.7')],
  ['T2', 'le rayon de Z à 5', TE, 'RAYON_TENIR = 6,', 'RAYON_TENIR = 5,', tenir('2.7')],
  ['T3', 'le rayon de Z à 7', TE, 'RAYON_TENIR = 6,', 'RAYON_TENIR = 7,', tenir('2.7')],
  ['T4', 'Z en carré', TE, ' || dx * dx + dy * dy > r2) continue;', ') continue;', tenir('2.7')],
  ['T5', 'Z déborde sur une autre souche', TE, 'if (proprio[i] !== o || dx', 'if (dx', tenir('2.7')],
  ['T6', 'Tenir atteinte à sa tenue ou sur le corps', IN, "t.type === TYPE_SOIN || t.type === TYPE_TENIR || !(", 't.type === TYPE_SOIN || !(', tenir('2.7')],
  ['T7', 'Tenir usée', IN, 'if (t.type !== TYPE_TENIR && attire(monde, t)) progresser(', 'if (attire(monde, t)) progresser(', tenir('2.7')],
  ['T8', 'l\'attrait éteint sur un gisement', IN, 'return type === TYPE_TENIR ? attireTenir(monde, t) : ', 'return type === TYPE_TENIR ? false : ', tenir('2.7')],
  ['T9', 'l\'attrait allumé sur le corps', IN, 'return type === TYPE_TENIR ? attireTenir(monde, t) : ', 'return type === TYPE_TENIR ? true : ', tenir('2.7')],
  // § 3.2 et § 3.3, l'écran de Tenir
  ['E1', 'T ne garde pas l\'ordre de la question', CT, "(q.ordre === 'tenir' ? { type: 'remplacer'", "(false ? { type: 'remplacer'", ecran],
  ['E2', 'le disque de Z dessiné à 5 cellules', VE, 'export const RAYON_Z = 6;', 'export const RAYON_Z = 5;', ecran],
  // décision 153
  ['M1', 'un texte dit 5 s au lieu de 6', A1, 'Prive-la de flocons, 6 s de suite : à ta merci, choisis', 'Prive-la de flocons, 5 s de suite : à ta merci, choisis', merci],
  ['M2', 'l\'état du siège tiré du compte', HU, '(V[VO_SIEGE] & VO_ASSIEGEE) !== 0', '(V[VO_PRESSION] | 0) > 0', merci],
  ['M3', 'l\'autre voie sans son état', HU, 'p.etape = vu ? autreVoie(vue, mange) : w.etape;', 'p.etape = w.etape;', merci],   // (motif refondu, décision 260 d)
  ['M4', 'la mort d\'Azur attendue de l\'événement seul', VE, '(mort || (vue.voies && vue.voies[VO_RESTE] === 0))', 'mort', merci],
  ['M5', 'la bulle de début redonne la Morsure comme voie', A1, 'Prive-la de flocons, 6 s de suite : à ta merci, choisis', "Mords-la jusqu'à son cœur : à ta merci, choisis", merci],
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
const usage = () => { console.error('usage : node tools/sondes/mutations-s1b.mjs <copie> [--json] [--seules=B1,T1,…] | <dépôt> --verifier [--json]'); process.exit(2); };
if (!ok || !existsSync(join(pos[0], 'src'))) usage();
const R = realpathSync(pos[0]), MOI = realpathSync(fileURLToPath(new URL('../..', import.meta.url)));
if (!opts.verifier && R === MOI) { console.error('mutations-s1b : le dépôt lui-même est refusé ; donner une copie jetable (git worktree add --detach …)'); process.exit(2); }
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
