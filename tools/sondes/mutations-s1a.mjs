// PLASMODE v2 — les mutations du lot S1-1a (sprint S1, paire A : docs/v2/s1/SPEC.md § 2.1 à § 2.5 et § 4.3 ; lot-s1-1a.md),
// versées au dépôt par les décisions 78 (f) et 86 (j) du cahier du J3 : chaque mutation dont le rapport cite le résultat, sur
// le modèle de mutations-l34.mjs. Celles que le § 4.3 nomme pour la paire A (dmin_p ôté, bonus d'abord nul, TENU_MIN à 1,
// usure jamais remise à 0, usure lue à vol d'oiseau, tenuesEpingles non sauvé), et d'autres du lot ; D4, A4 à A6, P4, U6, U7 et T4 viennent de la
// contre-épreuve (docs/v2/s1/contre-s1-1a.md, M1, m1 et m2).
//
// Usage : node tools/sondes/mutations-s1a.mjs <copie> [--json] [--seules=D1,U1,…]
//         node tools/sondes/mutations-s1a.mjs <dépôt> --verifier [--json]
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

const IN = 'src/logique/intention.js', TE = 'src/logique/tenue.js', TR = 'src/logique/trame.js', CO = 'src/logique/commandes.js';
const essai = (motif, fichier) => [`--test-name-pattern=${motif}`, fichier];
const appels = section => essai(`S1 § ${section}`, 'tests/appels-s1.test.mjs');
const T_TRAME = ['tests/trame-s1.test.mjs'];
const MUTATIONS = [
  // [id, nom, fichier, motif, remplacement, essais]
  // § 2.1, le service relatif
  ['D1', 'dmin_p ôté du maximum (l\'attrait redevient portée − d)', IN, 'v = portee - (d - m) / PAS + bonus', 'v = portee - d / PAS + bonus', appels('2.1')],
  ['D2', 'l\'attrait relatif n\'est plus refait chaque seconde', IN, 'refairePassages(monde, org); retirees = 1; }', 'refairePassages(monde, org); }', appels('2.1')],
  // (tâche S1-2a1 : la recherche de la case est à part du calcul ; motif d'avant : « if (s0 >= 0) return s0; », suivi de
  // « if (s0 >= 0) E.cible[s0] = -1; »)
  ['D3', 'le champ d_p recalculé chaque seconde', IN, '  return s >= 0 ? s : calculerCible(monde, org, E, t);\n', '  if (s >= 0) E.cible[s] = -1;\n  return calculerCible(monde, org, E, t);\n', appels('2.1')],
  ['D4', 'epingleDe n\'est pas refait quand une Morsure tombe', IN, 'if (tombees > 0 && serviceRelatif(monde)) recalculerAttrait(monde, org);', '', appels('2.1 et § 3.1')],
  // § 2.2, d'abord (A1, forme d'avant : « export const BONUS_DABORD = 3; » mis à 0)
  ['A1', 'le bonus d\'abord nul', IN, 'bonus = notes[0] * dabord;', 'bonus = 0;', appels('2.2')],
  ['A2', 'le drapeau reste quand l\'épingle part', IN, '  if (org.epingleDabord[0] === liste[a].n) org.epingleDabord[0] = 0;\n', '', appels('2.2')],
  ['A3', 'prioriser accepté sous le service « max »', CO, "  if (!serviceRelatif(monde)) { refuser(monde, c, 0, 'notion fermée'); return; }\n", '', appels('2.2')],
  ['A4', 'le bonus d\'abord fixe, 3 notes (la règle d\'avant contre-s1-1a.md, M1)', IN, 'bonus[0] = P.largeur0 + P.largeur1 * etat.phiMoy + MARGE_DABORD;', 'bonus[0] = 3;', appels('2.2')],
  ['A5', 'epingleDabord non sauvé (état creux)', 'src/jeu/creux.js', 'for (const c of monde.champsOrganisme) if (!(', "for (const c of monde.champsOrganisme) if (c.nom !== 'epingleDabord' && !(", appels('2.3 et § 2.4')],
  ['A6', 'epingleDabord non copié dans la jumelle du fantôme', 'src/logique/monde.js', 'o[co[c].nom].set(q[co[c].nom]);', "if (co[c].nom !== 'epingleDabord') o[co[c].nom].set(q[co[c].nom]);", appels('2.1 : la jumelle')],
  // § 2.3, la prise
  ['P1', 'TENU_MIN à 1', 'src/logique/trame-format.js', 'export const TENU_MIN = 8;', 'export const TENU_MIN = 1;', appels('2.3')],
  ['P2', 'les cellules tenues comptées depuis un cœur provisoire aussi', TE, 'if (cs[h].provisoire !== 0 || c < 0', 'if (c < 0', appels('2.3')],
  ['P3', 'tenuesEpingles non sauvé (état creux)', 'src/jeu/creux.js', 'for (const c of monde.champsOrganisme) if (!(', "for (const c of monde.champsOrganisme) if (c.nom !== 'tenuesEpingles' && !(", appels('2.3 et § 2.4')],
  ['P4', 'les cellules tenues relevées pour le joueur seul', TE, '  for (let id = 1; id < O.length; id++) {\n    const org = O[id], liste = org.etat.intentions;', '  for (let id = 1; id < 2; id++) {\n    const org = O[id], liste = org.etat.intentions;', appels('2.3')],
  // § 2.4, l'usure
  ['U1', 'le compteur d\'usure jamais remis à 0', IN, 'sans[r] = mieuxD | mieuxT ? 0 : sans[r] + pas;', 'sans[r] = sans[r] + pas;', appels('2.4')],
  // (tâche S1-2a1 : la case d'une épingle se cherche par caseDe ; motif d'avant : « caseCible(E, t.y * monde.L + t.x) »)
  ['U2', 'l\'usure lue à vol d\'oiseau (Chebyshev)', IN, 'progresser(E.dmin, caseDe(E, t, monde.L), org.meilleureDist', 'progresser(Float64Array.of(org.liste.subarray(0, org.n).reduce((v, i) => Math.min(v, PAS * Math.max(Math.abs(i % monde.L - t.x), Math.abs(((i / monde.L) | 0) - t.y))), LOIN)), 0, org.meilleureDist', appels('2.4')],
  ['U3', 'le jeton d\'une épingle usée est verrouillé', IN, "    org.etat.jetons[jetonDans(org, PRIS)].etat = LIBRE;\n    publier(monde, 'epingleUsee'", "    { const j = org.etat.jetons[jetonDans(org, PRIS)]; j.etat = VERROUILLE; j.fin = monde.tic + VERROU_JETON; }\n    publier(monde, 'epingleUsee'", appels('2.4')],
  ['U4', 'le compteur avance pendant une Poussée vers l\'épingle', IN,
    // (tâche S1-2a2 : un Relier compte aussi les siennes, sur sa ligne ; motif d'avant : 'pousseeVers(monde, org.id, t.n) || suspendue(')
    'org.sansProgres, r, pousseeVers(monde, org.id, t.n) || suspendue(', 'org.sansProgres, r, suspendue(', appels('2.4')],
  ['U5', 'les compteurs ne suivent plus leur épingle quand une autre part', IN, 'function decaler(t, a, fin) { t.copyWithin(a, a + 1, fin); t[fin - 1] = 0; }', 'function decaler() {}', appels('2.4')],
  ['U6', 'la Poussée d\'un autre organisme arrête le compteur', IN, 'oui |= (l[a].org === id) & (l[a].epingle === n)', 'oui |= (l[a].epingle === n)', appels('2.4')],
  ['U7', 'une Poussée vers une autre épingle arrête le compteur', IN, 'oui |= (l[a].org === id) & (l[a].epingle === n)', 'oui |= (l[a].org === id)', appels('2.4')],
  // § 2.5, les jetons
  ['J1', 'jetonsJoueur ignoré', 'src/logique/lieux/charger.js', 'poserJetons(org, d.jetonsJoueur ?? jetonsActe(d.acte));', 'poserJetons(org, jetonsActe(d.acte));', appels('2.5')],
  // § 3.1, le champ 50 et l'événement 60
  ['T1', 'champ 50 : tenues et sans progrès échangés', TR, 't[b + OR_TENUES] = org.tenuesEpingles[r]; t[b + OR_SANS_PROGRES] = org.sansProgres[r];', 't[b + OR_SANS_PROGRES] = org.tenuesEpingles[r]; t[b + OR_TENUES] = org.sansProgres[r];', T_TRAME],
  ['T2', 'champ 50 : servie donnée au rang suivant', TR, 'org.serviesEpingles[SERVIES_LARGEUR * c + r + 1]', 'org.serviesEpingles[SERVIES_LARGEUR * c + r]', T_TRAME],
  ['T3', 'l\'épingle usée d\'une rivale passe à la trame', TR, "if (type === 'epingleUsee' || type === 'morsureUsee') { if (org === 1) ranger(", "if (type === 'epingleUsee' || type === 'morsureUsee') { ranger(", T_TRAME],
  ['T4', 'les pointes servies ne suivent plus leur épingle quand une autre part', IN, '  for (let c = 1; c <= SERVIES_CASES; c++) decaler(org.serviesEpingles, (c - 1) * SERVIES_LARGEUR + 1 + a, c * SERVIES_LARGEUR);\n', '', appels('3.1')],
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
const usage = () => { console.error('usage : node tools/sondes/mutations-s1a.mjs <copie> [--json] [--seules=D1,U1,…] | <dépôt> --verifier [--json]'); process.exit(2); };
if (!ok || !existsSync(join(pos[0], 'src'))) usage();
const R = realpathSync(pos[0]), MOI = realpathSync(fileURLToPath(new URL('../..', import.meta.url)));
if (!opts.verifier && R === MOI) { console.error('mutations-s1a : le dépôt lui-même est refusé ; donner une copie jetable (git worktree add --detach …)'); process.exit(2); }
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
