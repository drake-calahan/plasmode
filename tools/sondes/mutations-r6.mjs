// PLASMODE v2 — les mutations du lot R6 du J3 (le Troc, J3-27 ; le Troc proposé, J3-28 ; J3-20 points 4 et 5 ; la
// Retenue dynamique d'Azur, décision 116 b ; les colonnes du champ 39, décision 116 d ; lot-r6.md), versées au dépôt par
// les décisions 78 (f) et 86 (j) du cahier du J3, sur le modèle de tools/sondes/mutations-r5.mjs. T1 à T14 portent sur le
// Troc du joueur (valeurs, formule de y, refus, Humeur, Échanges, bilan ; T15 et T16 après la contre-épreuve : signe de
// la valeur nette, ordre « y changé » puis « Troc refusé »), P1 à P9 sur le Troc proposé (fenêtre, ronde, x, y du joueur,
// créneau d'action, accepter ; P8 et P9 après la contre-épreuve : fermeture à l'acceptation, pas de raison 32), R1 à R4
// sur la Retenue d'Azur, C1 à C5 sur la trame (champ 39, champ 24, événements), F1 sur le fantôme, A1 sur l'arène
// (NOTION_DE_COMMANDE, décision 90 e).
//
// Usage : node tools/sondes/mutations-r6.mjs <copie> [--json] [--seules=T1,T2,…]
//         node tools/sondes/mutations-r6.mjs <dépôt> --verifier [--json]
//   <copie> : une copie jetable du dépôt (git worktree add --detach …) ; le dépôt de la sonde lui-même est refusé (code
//   2). Une mutation à la fois : son motif, unique dans son fichier, est remplacé ; les essais nommés tournent (node
//   --test, dans la copie) ; le fichier est rendu à son texte d'avant. Rend, par mutation, le nombre d'essais et
//   d'échecs, et `prise` (au moins un échec). --verifier : sans rien changer, compte chaque motif dans son fichier (1
//   attendu) ; code 1 si un motif manque ou se répète. Code 1 aussi si une mutation survit.
import { readFileSync, writeFileSync, realpathSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { jugerEssais, verdictMutation, compileApres, avecCompilation } from './juger-mutation.mjs';

const TROC = 'src/logique/troc.js', RIV = 'src/logique/rivales/rivale.js', TRAME = 'src/logique/trame.js';
const T_TROC = ['tests/troc.test.mjs'], T_PROP = ['tests/troc-propose.test.mjs'], T_TRAME = ['tests/trame-rivales.test.mjs'];
const T_AZUR = ['tests/retenue-azur.test.mjs'], T_CARMIN = ['tests/carmin.test.mjs'];
const MUTATIONS = [
  ['T1', 'l\'excès à 0,5 du plafond (et non 0,8)', TROC,
    'if (org.etat.coeurs[h].tresor[k] >= EXCES * plafondCoeur(monde, org, k, h)) return 0;', 'if (org.etat.coeurs[h].tresor[k] >= 0.5 * plafondCoeur(monde, org, k, h)) return 0;', T_TROC],
  ['T2', 'le manque ne vaut jamais 2', TROC,
    'return satisfactionOrganisme(monde, org, k) < MANQUE ? 2 : 1;', 'return satisfactionOrganisme(monde, org, k) < MANQUE ? 1 : 1;', T_TROC],
  ['T3', 'y sans arrondi vers le bas', TROC,
    'Math.floor(v1 * x / Math.max(1, v2))', 'v1 * x / Math.max(1, v2)', T_TROC],
  ['T4', 'y divisé par v(k1) et non v(k2)', TROC,
    'v1 * x / Math.max(1, v2)', 'v1 * x / Math.max(1, v1)', T_TROC],
  ['T5', 'la part libre ôtée : tout le trésor de k2 est offert', TROC,
    'Math.floor(t2 - PART * p2)', 'Math.floor(t2)', T_TROC],
  ['T6', 'le plafond d\'Humeur (+3 par ronde) ôté', TROC,
    'if (delta > reste) delta = reste > 0 ? reste : 0;', 'void reste;', T_TROC],
  ['T7', 'donsRonde jamais remis à 0 en fin de ronde', TROC,
    'if (E !== undefined && E.donsRonde !== 0) E.donsRonde = 0;', 'void E;', T_TROC],
  ['T8', '« pas de contact » ôté', TROC,
    "if (contact < 0) return 'pas de contact';", '', T_TROC],
  ['T9', '« Humeur insuffisante » ôté', TROC,
    "if (R.humeur[0] < 0) return 'Humeur insuffisante';", '', T_TROC],
  ['T10', '« trésor insuffisant » ne lit plus le trésor', TROC,
    "if (hj < 0 || !(J.etat.coeurs[hj].tresor[k1] >= x)) return 'trésor insuffisant';", "if (hj < 0) return 'trésor insuffisant';", T_TROC],
  ['T11', '« y changé » ôté', TROC,
    "if (y !== c.y) return 'y changé';", '', T_TROC],
  ['T12', 'les débordements de trésor ne sont plus refusés', TROC,
    " || R.etat.coeurs[hr].tresor[k1] + x > plafondCoeur(monde, R, k1, hr) || J.etat.coeurs[hj].tresor[k2] + y > plafondCoeur(monde, J, k2, hj)) return 'Troc refusé';", ") return 'Troc refusé';", T_TROC],
  ['T13', 'la ligne Échanges n\'est pas tenue', TROC,
    'ej[k1] -= x; ej[k2] += y; er[k1] += x; er[k2] -= y;', '', T_TROC],
  ['T14', 'le Troc n\'entre pas aux Échanges du bilan', 'src/logique/bilan.js',
    '+ cx.sol[k] + ec[k], M', '+ cx.sol[k], M', T_TROC],
  // (après la contre-épreuve du lot R6, contre-r6.md : M1, M2 de la contre-épreuve, devenues T15 et T16)
  ['T15', 'signe : net = v(k1)·x + v(k2)·y', TROC,
    'net = vr1 * x - vr2 * y;', 'net = vr1 * x + vr2 * y;', [...T_TROC, ...T_PROP]],
  ['T16', 'ordre : « Troc refusé » vérifié avant « y changé » (Troc du joueur)', TROC,
    "  if (y !== c.y) return 'y changé';\n  if (y < 1 || R.etat.coeurs[hr].tresor[k1] + x > plafondCoeur(monde, R, k1, hr) || J.etat.coeurs[hj].tresor[k2] + y > plafondCoeur(monde, J, k2, hj)) return 'Troc refusé';",
    "  if (y < 1 || R.etat.coeurs[hr].tresor[k1] + x > plafondCoeur(monde, R, k1, hr) || J.etat.coeurs[hj].tresor[k2] + y > plafondCoeur(monde, J, k2, hj)) return 'Troc refusé';\n  if (y !== c.y) return 'y changé';", T_TROC],
  ['P1', 'la fenêtre de la proposition dure 179 tics', TROC,
    'P.fin = monde.tic + OUVERTURE;', 'P.fin = monde.tic + OUVERTURE - 1;', T_PROP],
  ['P2', 'plus d\'une proposition par ronde', TROC,
    'if (P.ronde === ronde || propositionOuverte(monde, o)', 'if (propositionOuverte(monde, o)', T_PROP],
  ['P3', 'x, le plus petit de {20, 40, 80} et non le plus grand', TROC,
    'if (TAILLES[a] <= libre && TAILLES[a] > x) x = TAILLES[a];', 'if (TAILLES[a] <= libre && x === 0) x = TAILLES[a];', T_PROP],
  ['P4', 'le y de la proposition sur les valeurs de la rivale', TROC,
    'const y = yDe(monde, J, hj, k1, x, k2);\n      if (y < 1) continue;', 'const y = yDe(monde, R, hr, k1, x, k2);\n      if (y < 1) continue;', T_PROP],
  ['P5', 'la proposition prend le créneau d\'action', RIV,
    'if (appliquer(monde, O[o], ch, sortie, 8 * o, T) !== 0) n++;', "if (!(notionOuverte(monde, 'troc') && proposerTroc(monde, o)) && appliquer(monde, O[o], ch, sortie, 8 * o, T) !== 0) n++;", T_PROP],
  ['P6', 'accepter sans « y changé »', TROC,
    "if (y !== P.y) return 'y changé';", '', T_PROP],
  ['P7', 'l\'Humeur d\'accepter lit les valeurs à l\'envers', TROC,
    'echanger(monde, r, hj, hr, k2, y, k1, x, vr2, vr1);', 'echanger(monde, r, hj, hr, k2, y, k1, x, vr1, vr2);', T_PROP],
  // (après la contre-épreuve du lot R6, contre-r6.md : M3 de la contre-épreuve, devenue P8 ; P9, le refus 32 d'avant D3)
  ['P8', 'accepter ne ferme pas la proposition', TROC,
    '  fermer(P);\n', '', [...T_PROP, ...T_TRAME]],
  ['P9', 'accepter refuse « trésor insuffisant » (32) avant « y changé »', TROC,
    '  const y = yDe(monde, J, hj, k1, x, k2);\n  if (y !== P.y)', "  if (hj < 0 || !(J.etat.coeurs[hj].tresor[k2] >= P.y)) return 'trésor insuffisant';\n  const y = yDe(monde, J, hj, k1, x, k2);\n  if (y !== P.y)", T_PROP],
  ['R1', 'Azur récolte sous 0,5 et pille au-dessus', RIV,
    'satisfactionOrganisme(monde, org, 1) < 0.5 ? 2 : 1', 'satisfactionOrganisme(monde, org, 1) < 0.5 ? 1 : 2', T_AZUR],
  ['R2', 'le cran du lieu (rivales[].retenue) ne retient plus la règle', RIV,
    'E.retenueLieu === true || ', '', T_AZUR],
  ['R3', 'à chaque décision et non une fois par pouls', RIV,
    'monde.tic % per !== PHASE_RIVALES || !notionOuverte(monde, \'retenue\')', 'monde.tic % 10 !== PHASE_RIVALES || !notionOuverte(monde, \'retenue\')', T_AZUR],
  ['R4', 'toute rivale suit la règle d\'Azur', RIV,
    '(E.souche | 0) !== DONNEES_RIVALES.azur.souche || ', '', T_AZUR],
  ['C1', 'les colonnes v_0, v_1, v_2 du champ 39 à 0', TROC,
    'rel[b + 16 + k] = valeurNutriment(monde, org, k, h);', 'rel[b + 16 + k] = 0;', T_TRAME],
  ['C2', 'le seuil du Front commun au champ 39 × 100', TROC,
    'Math.round(1000 * FC.seuil)', 'Math.round(100 * FC.seuil)', T_TRAME],
  ['C3', 'le champ 39 écrit à l\'acte I', TROC,
    'if ((monde.etat.acte | 0) < 2 || J2 === undefined) { rel.fill(0); return; }', 'if (J2 === undefined) { rel.fill(0); return; }', T_TRAME],
  ['C4', 'la ligne du champ 24 un tic de trop', TRAME,
    'monde.tic >= Pr.fin', 'monde.tic > Pr.fin', T_TRAME],
  ['C5', 'trocPropose : k1 et k2 échangés dans a2', TRAME,
    "case 'trocPropose': ranger(E, T, e.rivale | 0, (e.k1 | 0) + 4 * (e.k2 | 0)", "case 'trocPropose': ranger(E, T, e.rivale | 0, (e.k2 | 0) + 4 * (e.k1 | 0)", T_TRAME],
  ['F1', 'le fantôme ne calcule pas y', 'src/jeu/fantome.js',
    'c.y = trocRendu(src, c.cible, c.k1, c.x, c.k2);', 'c.y = 0;', T_TROC],
  ['A1', 'l\'arène lit traiter { acte: \'troc\' } sous la notion traiter', 'tools/arene-acte2.mjs',
    "traiter: c => (c.acte === 'troc' ? 'troc' : 'traiter')", "traiter: () => 'traiter'", ['tests/arene-acte2.test.mjs']],
  ['J1', 'Carmin propose comme une autre rivale (v de Carmin lu sans son plafond infini)', TROC,
    'const libre = T[k1] - PART * plafondCoeur(monde, R, k1, hr);', 'const libre = T[k1] - PART * Math.min(120, plafondCoeur(monde, R, k1, hr));', T_CARMIN],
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
const usage = () => { console.error('usage : node tools/sondes/mutations-r6.mjs <copie> [--json] [--seules=F1,F2,…] | <dépôt> --verifier [--json]'); process.exit(2); };
if (!ok || !existsSync(join(pos[0], 'src'))) usage();
const R = realpathSync(pos[0]), MOI = realpathSync(fileURLToPath(new URL('../..', import.meta.url)));
if (!opts.verifier && R === MOI) { console.error('mutations-r6 : le dépôt lui-même est refusé ; donner une copie jetable (git worktree add --detach …)'); process.exit(2); }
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
