// PLASMODE v2 — les mutations du lot T2b-14 (docs/v2/s1/lot-t2b-14.md), sur le modèle de mutations-t2b12.mjs.
// P : l'étiquette d'un aperçu passe devant les signes ; A : la ligne du bas après une vraie coupe ; B : une bulle de première fois se ferme quand elle n'est plus vraie. Relevé :
// docs/v2/s1/releves/t2b14-mutations.jsonl.
//
// Usage : node tools/sondes/mutations-t2b14.mjs <copie> [--json] [--seules=P1,B2,…]
//         node tools/sondes/mutations-t2b14.mjs <dépôt> --verifier [--json]
//   <copie> : une copie jetable du dépôt ; le dépôt de la sonde lui-même est refusé (code 2). Code 1 si un motif manque ou se répète, ou si une mutation
//   survit.
import { readFileSync, writeFileSync, realpathSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { jugerEssais, verdictMutation, compileApres, avecCompilation } from './juger-mutation.mjs';

const SI = 'src/interface/signes.js', TO = 'src/interface/trace-ordres.js', RE = 'src/interface/ressenti.js', TR = 'src/interface/textes/ressenti.js', RC = 'src/interface/rencontres.js', VE = 'src/interface/vue-ecran.js', PR = 'src/interface/premieres.js',
  ape = ['tests/apercu-t2b14.test.mjs'], cou = ['tests/apres-coupe-t2b14.test.mjs'], bul = ['tests/bulles-vraies-t2b14.test.mjs'];
const MUTATIONS = [
  // [id, nom, fichier, motif, remplacement, essais]
  // P : l'étiquette d'un aperçu
  ['P1', 'les signes ne fuient pas l\'étiquette (la forme d\'avant)', SI, 'if (s.ordres && s.ordres.apercu) centre(s.ordres.bulle);', '', ape],
  ['P2', 'ils la fuient comme la carte, au bout d\'une seconde de jeu, et la partie est en pause', SI, 'if (s.ordres && s.ordres.apercu) centre(s.ordres.bulle);   // (T2b-14) l\'étiquette d\'un aperçu passe d\'abord, comme un panneau : la partie est en pause, un signe dessous ne s\'en irait jamais\n    panneaux = reserves.n;', 'panneaux = reserves.n; if (s.ordres && s.ordres.apercu) centre(s.ordres.bulle);', ape],
  ['P3', 'ils fuient aussi le mot d\'une visée, qui suit la souris', SI, 'if (s.ordres && s.ordres.apercu) centre', 'if (s.ordres && s.ordres.bulle) centre', ape],
  ['P4', 'le prix d\'une Poussée ne passe pas d\'abord', TO, 'q1.texte, false, camera, mesurer); o.bulle = t.bulle; o.apercu = true;', 'q1.texte, false, camera, mesurer); o.bulle = t.bulle;', ape],
  ['P5', 'la place du cœur ne passe pas d\'abord', TO, 'mesurer); o.bulle = t.bulle; o.apercu = true; o.yVise = p.y;\n  }\n  if (parti', 'mesurer); o.bulle = t.bulle; o.yVise = p.y;\n  }\n  if (parti', ape],   // (motif refondu, T2b-20)
  ['P6', 'l\'aperçu fermé, le mot d\'une visée passe encore d\'abord', TO, 'o.bulle = null; o.apercu = false;', 'o.bulle = null;', ape],
  // A : après une vraie coupe
  ['A1', '« Pas de coupe » juste après une coupe (la forme d\'avant)', RE, 'org === coupePar && t - coupeA < APRES_COUPE', 'false', cou],
  ['A2', 'neuf secondes suffisent', RE, 'export const APRES_COUPE = 100;', 'export const APRES_COUPE = 90;', cou],
  ['A3', 'dix secondes comprises', RE, 't - coupeA < APRES_COUPE', 't - coupeA <= APRES_COUPE', cou],
  ['A4', 'la coupe d\'une autre rivale compte', RE, 'org === coupePar && t - coupeA', 't - coupeA', cou],
  ['A5', 'une coupe qui n\'a rien pris compte', RE, 'if (a2 > 0) { coupeA = t; coupePar = coupeur; }', 'coupeA = t; coupePar = coupeur;', cou],
  ['A6', 'une partie recommencée garde la coupe d\'avant', RE, 'finCoupe = coupeA = -Infinity;', 'finCoupe = -Infinity;', cou],
  ['A7', 'la coupe jouée sans rien prendre garde la phrase d\'avant', RE, 'sansCoupe(t, coupeur, souche, annonceTombee(GENRES_INTENTION.coupeEtrangere, souche, \'\'), \'\')', 'ligneParee(GENRES_INTENTION.coupeEtrangere, annonceTombee(GENRES_INTENTION.coupeEtrangere, souche, \'\'))', cou],
  ['A8', 'une Morsure qui n\'a pas lieu parle de coupe', RE, 'texte: coupe ? sansCoupe(t, a1, souche, texte, issue) : ligneParee(a3, texte, issue)', 'texte: sansCoupe(t, a1, souche, texte, issue)', cou],
  ['A9', 'une coupe parée ne le dit plus', RE, ' && issue !== \'paree\' ? ligneSansSuite', ' ? ligneSansSuite', cou],
  ['A10', 'la cause se perd : le bras perdu', TR, 'issue === \'perdue\' ? ` : ${nomSouche(souche)} a perdu ce bout de bras` : issue === \'loin\' ? ` :', 'issue === \'perdue\' ? \'\' : issue === \'loin\' ? ` :', cou],
  ['A11', 'la cause se perd : la distance', TR, 'issue === \'loin\' ? ` : ${nomSouche(souche)} n\'est plus assez près` : \'\'}.`', '\'\'}.`', cou],
  // B : les bulles
  ['B1', 'une bulle fausse reste', RC, 'if (!fin && (vrai & (1 << courante)) === 0) {', 'if (false) {', bul],
  ['B2', 'une bulle qui attend et n\'est plus vraie vient quand même', RC, '    attente &= vrai;\n', '', bul],
  ['B3', 'partie avant d\'être lue, elle ne revient pas', RC, 'if (efface < 0 && (montrees[courante] += maintenant - depuis) < LUE && ++venues[courante] < VENUES) vu &= ~(1 << courante); fin = true;', 'fin = true;', bul],
  ['B4', 'lue, elle revient', RC, 'if (efface < 0 && (montrees[courante] += maintenant - depuis) < LUE && ++venues[courante] < VENUES) vu &=', 'if (efface < 0) vu &=', bul],
  ['B5', 'effacée au bout de ses dix secondes, elle revient', RC, 'if (efface < 0 && (montrees[courante] += maintenant - depuis) < LUE && ++venues[courante] < VENUES) vu &=', 'if (maintenant - depuis < LUE || efface >= 0) vu &=', bul],
  ['B6', 'fermée par son geste, elle revient si la chose part au même tic', RC, 'if (!fin && (vrai & (1 << courante)) === 0) {', 'if ((vrai & (1 << courante)) === 0) {', bul],
  ['B7', 'une part recousue reste « déliée » tant que le compte du pouls le dit', VE, 'const j = celluleDeliee(vue); return j < 0 ? RELIEES : j;', 'const j = celluleDeliee(vue); return j < 0 ? i : j;', bul],
  ['B8', '« Délié » saute d\'une part à l\'autre', VE, 'if (i >= 0 && vue.proprio[i] === JOUEUR && marques[i] < g0) return i;', '', bul],
  ['B9', '« Délié » reste sur la part recousue', VE, 'if (i >= 0 && vue.proprio[i] === JOUEUR && marques[i] < g0) return i;', 'if (i >= 0) return i;', bul],
  ['B10', '« Délié » reste sur une cellule morte', VE, 'if (i >= 0 && vue.proprio[i] === JOUEUR && marques[i] < g0) return i;', 'if (i >= 0 && marques[i] < g0) return i;', bul],
  ['B11', 'un pont disparu reste montré', RC, 'if (p >= 0) { if (libre(K.pont))', 'tient(K.pont); if (p >= 0) { if (libre(K.pont))', bul],
  ['B12', '« Pont » saute d\'un pont à l\'autre', RC, 'if (p < 0 || S[b + ST_NUMERO] === a.numero) p = b;', 'if (p < 0) p = b;', bul],
  ['B13', 'une structure d\'un autre type passe pour le pont', RC, 'if (S[b + ST_NUMERO] === VIDE || typeDeCode(S[b + ST_TYPE]) !== TYPES_STRUCTURE.pont) continue;', 'if (S[b + ST_NUMERO] === VIDE || (typeDeCode(S[b + ST_TYPE]) !== TYPES_STRUCTURE.pont && S[b + ST_NUMERO] !== a.numero)) continue;', bul],
  ['B14', 'le scalpel a coupé, il « coupera ici »', RC, '      tient(K.menace);\n    }\n', '    }\n    tient(K.menace);\n', bul],
  ['B15', '« Cœur repu » quand il ne l\'est plus', RC, '    // le cœur repu (S), la Poussée ouverte\n', '    tient(K.repu);\n', bul],
  ['B16', '« Tu mords », « Ton corps tient » : l\'épingle levée, la bulle reste', RC, 'vrai = TOUJOURS;', 'vrai = TOUJOURS | (1 << K.morsure) | (1 << K.tenir);', bul],
  ['B17', 'l\'épingle d\'un autre numéro passe pour la sienne', RC, 'if (ancres[k].numero === n) tient(k);', 'tient(k);', bul],
  ['B18', 'une colonie vidée reste', RC, 'if (n === a.numero) { tient(K.colonie); break; }', 'if (n === a.numero) break; }\n      tient(K.colonie); {', bul],
  ['B19', 'le site a choisi sa carte, la bulle la propose encore', RC, 'vue.sitesOrgane[a.numero * SG_LARGEUR + SG_ETAT] === ETATS_SITE.mur) tient', 'vue.sitesOrgane) tient', bul],
  ['B20', 'le raid a eu lieu, la bulle l\'annonce encore', RC, 'if (a.valeur > 0) tient(K.raid);', 'if (a.numero > 0) tient(K.raid);', bul],
  ['B21', 'lue au bout de trois secondes', RC, 'export const LUE = 4;', 'export const LUE = 3;', bul],
  ['B22', 'ses venues ne s\'ajoutent pas : elle clignote sans fin', RC, '(montrees[courante] += maintenant - depuis) < LUE', '(montrees[courante] = maintenant - depuis) < LUE', bul],
  ['B23', 'le scalpel attend son tour avec le temps d\'avant', RC, 'if (suivie(K.menace)) {', 'if (libre(K.menace) || courante === K.menace) {', bul],
  ['B24', 'Azur attend son tour à sa place d\'avant', RC, 'if (suivie(K.azur)) {', 'if (libre(K.azur) || courante === K.azur) {', bul],
  ['B25', 'Carmin attend son tour à sa place d\'avant', RC, 'if (suivie(K.carmin)) {', 'if (libre(K.carmin) || courante === K.carmin) {', bul],
  ['B26', 'montrée, elle ne suit plus', RC, '(vu & (1 << k)) === 0 || courante === k;', '(vu & (1 << k)) === 0;', bul],
  ['B27', 'ses venues ne se comptent pas : une chose d\'une demi-seconde la fait clignoter', RC, ' && ++venues[courante] < VENUES)', ')', bul],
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
const usage = () => { console.error('usage : node tools/sondes/mutations-t2b14.mjs <copie> [--json] [--seules=W1,G2,…] | <dépôt> --verifier [--json]'); process.exit(2); };
if (!ok || !existsSync(join(pos[0], 'src'))) usage();
const R = realpathSync(pos[0]), MOI = realpathSync(fileURLToPath(new URL('../..', import.meta.url)));
if (!opts.verifier && R === MOI) { console.error('mutations-t2b14 : le dépôt lui-même est refusé ; donner une copie jetable (git worktree add --detach …)'); process.exit(2); }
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
