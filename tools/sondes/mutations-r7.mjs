// PLASMODE v2 — les mutations du lot R7 du J3 (le Tribut et le Pacte, J3-29 ; décision 104 e ; décision 110 m4 ; lot-r7.md),
// versées au dépôt par les décisions 78 (f) et 86 (j) du cahier du J3, sur le modèle de tools/sondes/mutations-r6.mjs.
// B1 à B8 portent sur le Tribut (B1 : « plafond de +3 ôté », la mutation que nomme la partie 2 § 6.1 pour R7), K1 à K11
// sur le Pacte (signature, durée, fin, rupture), N1 à N6 sur les candidats et les échéances de la rivale sous Pacte (et la
// garde du gué), G1 sur la réserve du jeton du Lichen (décision 110 m4), C1 et C2 sur le contact et la merci de la paire,
// T1 à T3 sur la trame (champ 23 bit 5, champ 39 colonne 1, événement tribut), A1 sur l'arène (NOTION_DE_COMMANDE,
// décision 90 e) ; X6 et X8 reprennent les deux mutations survivantes de la seconde contre-épreuve du lot R6
// (docs/v2/j3/contre-r6-b.md, n1), que les essais ajoutés en tête de R7 doivent prendre.
//
// Usage : node tools/sondes/mutations-r7.mjs <copie> [--json] [--seules=B1,B2,…]
//         node tools/sondes/mutations-r7.mjs <dépôt> --verifier [--json]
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
const T_TP = ['tests/tribut-pacte.test.mjs'], T_LICHEN = ['tests/lichen.test.mjs'], T_TROC = ['tests/troc.test.mjs'];
const T_PROP = ['tests/troc-propose.test.mjs'];
const MUTATIONS = [
  // le Tribut (partie 2 § 3.4)
  ['B1', 'plafond de +3 ôté (partie 2 § 6.1)', TROC,
    'const delta = Math.max(0, Math.min(Math.floor(v * x / PAR_HUMEUR), reste));', 'const delta = Math.floor(v * x / PAR_HUMEUR); void reste;', T_TP],
  ['B2', 'v lu après le don', TROC,
    '  const v = valeurNutriment(monde, R, k1, hr);\n  J.etat.coeurs[hj].tresor[k1] -= x; R.etat.coeurs[hr].tresor[k1] += x;\n',
    '  J.etat.coeurs[hj].tresor[k1] -= x; R.etat.coeurs[hr].tresor[k1] += x;\n  const v = valeurNutriment(monde, R, k1, hr);\n', T_TP],
  ['B3', 'le débordement du trésor de la rivale n\'est plus refusé', TROC,
    "if (hr < 0 || R.etat.coeurs[hr].tresor[k1] + x > plafondCoeur(monde, R, k1, hr)) return 'Troc refusé';", "if (hr < 0) return 'Troc refusé';", T_TP],
  ['B4', '« trésor insuffisant » ne lit plus le trésor', TROC,
    "if (hj < 0 || J.etat.coeurs[hj].tresor[k1] < x) return 'trésor insuffisant';", "if (hj < 0) return 'trésor insuffisant';", T_TP],
  ['B5', 'la ligne Échanges du Tribut n\'est pas tenue', TROC,
    'J.etatJ2.echange[k1] -= x; R.etatJ2.echange[k1] += x;', '', T_TP],
  ['B6', 'le Tribut ne compte pas à donsRonde (plafond non partagé)', TROC,
    "  if (delta > 0) E.donsRonde += delta;\n  publier(monde, 'tribut'", "  publier(monde, 'tribut'", T_TP],
  ['B7', 'le Tribut demande une Humeur ≥ 0', TROC,
    "if (contact === -1) return 'pas de contact';", "if (contact === -1) return 'pas de contact';\n  if (R.humeur[0] < 0) return 'Humeur insuffisante';", T_TP],
  ['B8', 'ordre : « Troc refusé » avant « trésor insuffisant »', TROC,
    "  if (hj < 0 || J.etat.coeurs[hj].tresor[k1] < x) return 'trésor insuffisant';\n  if (hr < 0 || R.etat.coeurs[hr].tresor[k1] + x > plafondCoeur(monde, R, k1, hr)) return 'Troc refusé';",
    "  if (hr < 0 || R.etat.coeurs[hr].tresor[k1] + x > plafondCoeur(monde, R, k1, hr)) return 'Troc refusé';\n  if (hj < 0 || J.etat.coeurs[hj].tresor[k1] < x) return 'trésor insuffisant';", T_TP],
  // le Pacte (partie 2 § 3.5)
  ['K1', 'le Pacte signé à Humeur +4', TROC,
    "if (R.humeur[0] < PACTE.seuil) return 'Humeur insuffisante';", "if (R.humeur[0] < PACTE.seuil - 1) return 'Humeur insuffisante';", T_TP],
  ['K2', 'le Pacte dure 8 999 tics', TROC,
    'const fin = monde.tic + PACTE.duree;', 'const fin = monde.tic + PACTE.duree - 1;', T_TP],
  ['K3', '« pacte en cours » ôté (un second Pacte prolonge le premier)', TROC,
    "if (sousPacte(monde, r)) return 'pacte en cours';", '', T_TP],
  ['K4', 'la fin d\'un Pacte expiré n\'est pas remise à −1', TROC,
    'if (p !== undefined && p.fin >= 0 && p.fin <= monde.tic) p.fin = -1;', 'void p;', T_TP],
  ['K5', 'les Morsures de la rivale sur le joueur restent à la signature', TROC,
    'if (I[a].type === TYPE_MORSURE && I[a].cible === 1) leverEpingle(monde, R, I[a].n);\n    else a++;', 'a++;', T_TP],
  ['K6', 'une Morsure du joueur ne rompt pas le Pacte', 'src/logique/commandes.js',
    '  rompreSiPacte(monde, org.id, c.cible);\n', '', T_TP],
  ['K7', 'une coupe du joueur ne rompt pas le Pacte', 'src/logique/coupe.js',
    '  if (org.joueur) rompreSiPacte(monde, o, q);\n', '', T_TP],
  ['K8', 'la rupture vaut −5 d\'Humeur', TROC,
    'rupture: -6', 'rupture: -5', T_TP],
  ['K9', 'la rupture ne pose pas le Pacte rompu (le seuil du Front commun ne baisse pas)', TROC,
    'R.etatJ2.pacteRompu.fin = monde.tic + FRONT_COMMUN.dureePacteRompu;', '', T_TP],
  ['K10', 'pacteRompu non publié', TROC,
    "publier(monde, 'pacteRompu', { org: 1, rivale: r });", '', T_TP],
  ['K11', 'la rupture laisse courir le Pacte', TROC,
    'R.etatJ2.pacte.fin = -1;\n  R.etatJ2.pacteRompu.fin', 'R.etatJ2.pacteRompu.fin', T_TP],
  // la rivale sous Pacte (rivales/rivale.js)
  ['N1', 'candidats Morsure sur le joueur gardés sous Pacte', RIV,
    '    if (pacte && adv[b] === 1) continue;\n    const q = adv[b], H = humeurEnvers(org, q);\n    const h = coeurVu', '    const q = adv[b], H = humeurEnvers(org, q);\n    const h = coeurVu', T_TP],
  ['N2', 'candidats coupe sur le joueur gardés sous Pacte', RIV,
    '    if (pacte && adv[b] === 1) continue;\n    const q = adv[b], H = humeurEnvers(org, q);\n    const np', '    const q = adv[b], H = humeurEnvers(org, q);\n    const np', T_TP],
  ['N3', 'préemption : l\'Appel d\'un gisement du joueur gardé sous Pacte', RIV,
    ' || (pacte && tient(monde, f, 1))', '', T_TP],
  // (N4 à N6, motifs refondus à la décision 162 f : l'échéance vit dans jouer(), « continue » y est « return »)
  ['N4', 'une Morsure télégraphiée avant le Pacte joue sous Pacte', RIV,
    "      if (cible === 1 && sousPacte(monde, o)) { refuser(monde, c, o, 'pacte en cours'); return; }\n      if (monde.proprio[i]", '      if (monde.proprio[i]', T_TP],
  ['N5', 'une coupe télégraphiée avant le Pacte joue sous Pacte', RIV,
    "      if (cible === 1 && sousPacte(monde, o)) { refuser(monde, c, o, 'pacte en cours'); return; }\n      preparerEstimateurs", '      preparerEstimateurs', T_TP],
  ['N6', 'une coupe du gué télégraphiée avant le Pacte joue sous Pacte', RIV,
    '      if (sousPacte(monde, o)) return;\n', '', T_LICHEN],
  ['G1', 'décision 110 m4 : la réserve du jeton gardée sous Pacte', 'src/logique/rivales/lichen.js',
    ' && !sousPacte(monde, org.id) ? 1 : 0;', ' ? 1 : 0;', T_LICHEN],
  // le contact (contact.js) et la merci (traiter.js) de la paire
  ['C1', 'la paire sous Pacte n\'est pas sautée au contact', 'src/logique/contact.js',
    'if (T.unPacte === 0) return true;', 'return true;', T_TP],
  ['C2', 'la merci de la paire sous Pacte évaluée', 'src/logique/traiter.js',
    'if (T.unPacte === 1 && ((o === 1 && T.pacteDe[q] === 1) || (q === 1 && T.pacteDe[o] === 1))) continue;', '',
    [...T_TP, 'tests/traiter.test.mjs']],
  // la trame
  ['T1', 'champ 23 : le bit 5 (sous Pacte) jamais posé', TRAME,
    ' | (x.etatJ2.pacte.fin > tic ? SO_PACTE : 0)', '', T_TP],
  ['T2', 'champ 39 : la fin du Pacte à 0', TROC,
    'rel[b + 1] = E.pacte.fin;', 'rel[b + 1] = 0;', [...T_TP, 'tests/trame-rivales.test.mjs']],
  ['T3', 'tribut : a3 sans le gain d\'Humeur', TRAME,
    "case 'tribut': ranger(E, T, e.rivale | 0, (e.k1 | 0) + 16 * (e.x | 0), e.humeur | 0); break;", "case 'tribut': ranger(E, T, e.rivale | 0, (e.k1 | 0) + 16 * (e.x | 0), 0); break;", T_TP],
  ['A1', 'l\'arène lit traiter { acte: \'tribut\' | \'pacte\' } sous la notion traiter', 'tools/arene-acte2.mjs',
    "  if (c !== null && c.type === 'traiter' && ACTES_DE_NOTION.includes(c.acte)) return c.acte;\n", '', ['tests/arene-acte2.test.mjs']],
  // reprise de contre-r6-b.md (n1) : les deux mutations survivantes du lot R6
  ['X6', 'accepter ne refuse « y changé » que si y a baissé', TROC,
    "if (y !== P.y) return 'y changé';", "if (y < P.y) return 'y changé';", T_PROP],
  ['X8', 'le Troc du joueur ne refuse « y changé » que si y a baissé', TROC,
    "if (y !== c.y) return 'y changé';", "if (y < c.y) return 'y changé';", T_TROC],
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
const usage = () => { console.error('usage : node tools/sondes/mutations-r7.mjs <copie> [--json] [--seules=F1,F2,…] | <dépôt> --verifier [--json]'); process.exit(2); };
if (!ok || !existsSync(join(pos[0], 'src'))) usage();
const R = realpathSync(pos[0]), MOI = realpathSync(fileURLToPath(new URL('../..', import.meta.url)));
if (!opts.verifier && R === MOI) { console.error('mutations-r7 : le dépôt lui-même est refusé ; donner une copie jetable (git worktree add --detach …)'); process.exit(2); }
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
