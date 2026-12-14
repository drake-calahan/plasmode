// PLASMODE v2 — les mutations du lot R5 du J3 (Front commun, rivale contre rivale, prise par paire, mineurs de la
// décision 110 et ligne « apporté » de 104 i ; lot-r5.md), versées au dépôt par les décisions 78 (f) et 86 (j) du cahier
// du J3, sur le modèle de tools/sondes/mutations-r4.mjs. La partie 2 § 6.1 nomme pour R5 « × 0,25 ôté » (F1) ; F2 à F11
// portent chacune sur une autre règle du Front commun (× 2, hystérésis, souches vivantes, Pacte rompu et sa fin,
// Humeur, publication, acte II, trame, genres visés) ; Q1 à Q5 sur la prise par paire (décision 101 e : contact, coupe,
// Rancune, g_R du sort, état de version 4) ; M4 et M5 sont celles de contre-r34b.md (décision 110 m1, m2) ; A1 et A2 la
// ligne « apporté » du sucre (décision 104 i) ; E1 l'empreinte du J2 sous la prise par paire ; C1 et C2 le contre-allèle
// d'une rivale qui revient (J3-26).
//
// Usage : node tools/sondes/mutations-r5.mjs <copie> [--json] [--seules=F1,F2,…]
//         node tools/sondes/mutations-r5.mjs <dépôt> --verifier [--json]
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

const FC = 'src/logique/rivales/front-commun.js', RIV = 'src/logique/rivales/rivale.js', LICHEN = 'src/logique/rivales/lichen.js';
const T_FC = ['tests/front-commun.test.mjs'];
const T_RR = ['tests/rivales-entre-elles.test.mjs'];
const T_PRISE = ['tests/rivales-entre-elles.test.mjs', 'tests/rivale.test.mjs', 'tests/branchements.test.mjs'];
const T_SAUVE = ['tests/sauvegarde-j2.test.mjs'];
const T_LICHEN = ['tests/lichen.test.mjs'];
const MUTATIONS = [
  ['F1', '× 0,25 ôté (partie 2 § 6.1) : U d\'un candidat sur une autre rivale inchangé sous le Front commun', FC,
    '? FACTEURS_FRONT.joueur : FACTEURS_FRONT.rivale;', '? FACTEURS_FRONT.joueur : 1;', T_FC],
  ['F2', '× 2 ôté : U d\'un candidat sur le joueur inchangé sous le Front commun', FC,
    '? FACTEURS_FRONT.joueur : FACTEURS_FRONT.rivale;', '? 1 : FACTEURS_FRONT.rivale;', T_FC],
  ['F3', 'sans hystérésis : sortie sous le seuil d\'entrée', FC,
    'part < seuil - FRONT_COMMUN.hysteresis', 'part < seuil', T_FC],
  ['F4', 'n compte aussi les organismes morts', FC,
    'if (c > 0) { n++; tous += c; }', 'n++; tous += c;', T_FC],
  ['F5', 'le Pacte rompu ne baisse pas le seuil', FC,
    '(pacteRompuEnCours(monde) ? FRONT_COMMUN.baissePacteRompu : 0)', '0', T_FC],
  ['F6', 'le Pacte rompu dure un tic de plus (fin ≥ tic)', FC,
    'p.fin > monde.tic', 'p.fin >= monde.tic', T_FC],
  ['F7', 'l\'Humeur entre au seuil', FC,
    'const seuil = seuilFrontCommun(monde, n > 0 ? n : 1);', 'const seuil = seuilFrontCommun(monde, n > 0 ? n : 1) - 0.01 * (O.length > 2 ? O[2].humeur[0] : 0);', T_FC],
  ['F8', 'frontCommun publié à chaque calcul', FC,
    'if (FC.actif !== avant) publier(', 'publier(', T_FC],
  ['F9', 'le Front commun calculé à l\'acte I aussi', 'src/logique/humeur.js',
    'if ((monde.etat.acte | 0) >= 2) etatFrontCommun(monde);', 'etatFrontCommun(monde);', T_FC],
  ['F10', 'la trame porte la part × 100 (et non × 1 000)', 'src/logique/trame.js',
    'Math.round(1000 * e.part)', 'Math.round(100 * e.part)', T_FC],
  ['F11', 'le Front commun s\'applique aussi aux Appels (tout genre dont la cible est un organisme vivant)', RIV,
    'if (c.genre === G.morsure || c.genre === G.coupeEtrangere) c.U *= facteurFront(monde, c.cible);',
    'if (c.genre === G.morsure || c.genre === G.coupeEtrangere || (c.cible >= 1 && c.cible < monde.organismes.length)) c.U *= facteurFront(monde, c.cible);', T_FC],
  ['Q1', 'la prise du contact au seul indice du joueur (forme d\'avant de 101 e)', 'src/logique/contact.js',
    'vict.etatJ2.prise[proprio[i]] += q;', 'vict.etatJ2.prise[1] += q;', T_RR],
  ['Q2', 'la prise d\'une coupe au seul indice du joueur', 'src/logique/coupe.js',
    'cib.etatJ2.prise[o] +=', 'cib.etatJ2.prise[1] +=', T_PRISE],
  ['Q3', 'la Rancune lit la prise du joueur, quelle que soit la cible', 'src/logique/rivales/estimateurs.js',
    'return org.etatJ2.prise[q] * (tombe === 1 ? 1 : 0.5);', 'return org.etatJ2.prise[1] * (tombe === 1 ? 1 : 0.5);', T_RR],
  ['Q4', 'g_R du sort lit la prise du joueur, quel que soit le cœur', RIV,
    'sortie[1] = org.etatJ2.prise[q];', 'sortie[1] = org.etatJ2.prise[1];', T_RR],
  ['Q5', 'un état de version 4 relit sa prise à l\'indice 0', 'src/logique/corps.js',
    'lu.prise = nombres(ORGANISMES_MAX + 1); lu.prise[1] = p;', 'lu.prise = nombres(ORGANISMES_MAX + 1); lu.prise[0] = p;', T_SAUVE],
  ['M4', 'le seuil de la coupe du gué sur le Dmax du Lichen (contre-r34b.md, M4)', RIV,
    'monde.D[e] >= SEUIL_COUPE_GUE * monde.organismes[1].P.Dmax', 'monde.D[e] >= SEUIL_COUPE_GUE * org.P.Dmax', T_LICHEN],
  ['M5', 'le signe de dy dans areteDuSegment (contre-r34b.md, M5)', LICHEN,
    'dy = sx > 0.5 ? -1 : sx < -0.5 ? 1 : 0;', 'dy = sx > 0.5 ? 1 : sx < -0.5 ? -1 : 0;', T_LICHEN],
  ['A1', 'la ligne « apporté » du Lichen n\'est pas tenue', LICHEN,
    'org.etatJ2.apporte[0] += total;', 'void total;', T_LICHEN],
  ['A2', 'le sucre n\'entre pas au Revenu du bilan', 'src/logique/bilan.js',
    'const tR = l0 + l1 + ap[k],', 'const tR = l0 + l1,', T_LICHEN],
  ['E1', 'la prise par paire du seul joueur entre à l\'empreinte en liste (les empreintes du J2 changent)', 'src/logique/monde.js',
    "k === 'prise' ? priseEmpreinte(etatJ2[k]) : etatJ2[k]", 'etatJ2[k]', T_RR],
  ['C1', 'le contre-allèle n\'est pas posé au retour d\'une rivale', 'src/jeu/partie.js',
    '    if (contres !== null && appliquerContre(monde, a, contres) !== null) exprimerGenome(o);\n', '', ['tests/campagne-rivales.test.mjs']],
  ['C2', 'le contre-allèle posé mais pas exprimé', 'src/jeu/partie.js',
    'appliquerContre(monde, a, contres) !== null) exprimerGenome(o);', 'appliquerContre(monde, a, contres) !== null) void o;', ['tests/campagne-rivales.test.mjs']],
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
const usage = () => { console.error('usage : node tools/sondes/mutations-r5.mjs <copie> [--json] [--seules=F1,F2,…] | <dépôt> --verifier [--json]'); process.exit(2); };
if (!ok || !existsSync(join(pos[0], 'src'))) usage();
const R = realpathSync(pos[0]), MOI = realpathSync(fileURLToPath(new URL('../..', import.meta.url)));
if (!opts.verifier && R === MOI) { console.error('mutations-r5 : le dépôt lui-même est refusé ; donner une copie jetable (git worktree add --detach …)'); process.exit(2); }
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
