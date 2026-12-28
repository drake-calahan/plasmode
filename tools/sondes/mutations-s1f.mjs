// PLASMODE v2 — les mutations du lot S1-1f (sprint S1, décision 154 du cahier du J3, « le corps n'obéit qu'au joueur » ;
// docs/v2/s1/lot-s1-1f.md), versées au dépôt par les décisions 78 (f) et 86 (j), sur le modèle de mutations-s1d.mjs : A,
// pousser seul (a, c à la trame) ; C, la ligne d'état et les crans (c) ; D, l'épingle (d) ; E, la Morsure qui s'use (e) ; F, « déjà
// là » et la feuille d'Azur (f) ; G, « d'abord » suspend l'usure (g) ; J, les jetons (i) ; N, les deux mineurs (n) ; S, les Scriptés (m).
// Z1 et Z12 sont celles de docs/v2/s1/contre-s1-1d-b.md, qui survivaient au lot S1-1d. Corrections après la contre-épreuve
// (docs/v2/s1/contre-s1-1f.md) : A7, E8 et E9 sont ses mutations K6b, K8 et K11, qui survivaient (m5) ; F6 et F7, [Appel] près
// d'Azur (m2) ; G3 et G4, « d'abord » et la Morsure (D1) ; B1 à B8, la bulle et le banc de la fenêtre (m6).
//
// Usage : node tools/sondes/mutations-s1f.mjs <copie> [--json] [--seules=A1,E1,…]
//         node tools/sondes/mutations-s1f.mjs <dépôt> --verifier [--json]
//   <copie> : une copie jetable du dépôt (git worktree add --detach …) ; le dépôt de la sonde lui-même est refusé (code
//   2). Une mutation à la fois, comme mutations-s1d.mjs : code 1 si un motif manque ou se répète, ou si une mutation survit.
import { readFileSync, writeFileSync, realpathSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { jugerEssais, verdictMutation, compileApres, avecCompilation } from './juger-mutation.mjs';

const PO = 'src/logique/pointes.js', IN = 'src/logique/intention.js', CM = 'src/logique/commandes.js', TA = 'src/logique/trame.js', AP = 'src/logique/apercus.js', KO = 'src/logique/contact.js', LI = 'src/logique/lieux/charger.js';
const CT = 'src/interface/controle.js', RE = 'src/interface/ressenti.js', HU = 'src/interface/hud.js', EJ = 'src/interface/ecran-j2.js', LE = 'src/interface/lentilles.js', SE = 'src/interface/selection.js', TR = 'src/interface/textes/ressenti.js';
const PG = 'src/jeu/page.js', PC = 'src/interface/automates/politique-contact.js', PD = 'src/interface/automates/politique-detour.js';
const essai = (motif, fichier) => [`--test-name-pattern=${motif}`, fichier];
const bras = ['tests/bras.test.mjs'], pousse = ['tests/pousse-s1f.test.mjs'], attend = ['tests/attend-s1f.test.mjs'], obeit = ['tests/obeit-s1f.test.mjs'], ecran = ['tests/ecran-s1f.test.mjs'], joueur = ['tests/controle-joueur-s1f.test.mjs'];
const fenetre = ['tests/fenetre-s1.test.mjs'];
const MUTATIONS = [
  // [id, nom, fichier, motif, remplacement, essais]
  ['A1', 'le corps explore partout', PO, "org.etat.curiosite : 0;", "org.etat.curiosite : 2;", bras],
  ['A2', 'une rivale choisit aussi sa pousse', PO, 'return org.id === 1 && monde.etatJ2.lieu.pousseChoisie === 1;', 'return monde.etatJ2.lieu.pousseChoisie === 1;', bras],
  ['A3', 'la règle vaut sans la donnée du lieu', PO, 'return org.id === 1 && monde.etatJ2.lieu.pousseChoisie === 1;', 'return org.id === 1;', pousse],
  ['A4', 'le contrôle au repos : une pointe sans attrait passe partout', PO, "  if (!choisitSaPousse(monde, org)) return 2;\n", '  return 2;\n', joueur],
  ['A5', 'la trame dit la règle à l\'envers', TA, '3 - porteeSeule(monde, org) : 0;', '1 + porteeSeule(monde, org) : 0;', attend],
  ['A6', 'l\'aperçu compte chaque cran avec la portée du cran en cours', AP, 'blocsCran(monde, org, 12, 2)', 'blocsCran(monde, org, 12, org.etat.curiosite)', attend],
  ['A7', 'une pointe sans direction garde l\'ancienne (K6b)', PO, "if ((best < -1e8) | (egal === 1)) { front[i] = 0; bdir[i] = choisie === 1 ? 8 : bdir[i]; continue; }", "if ((best < -1e8) | (egal === 1)) { front[i] = 0; continue; }", pousse],
  ['B1', 'la bulle ne compte pas ce qui est ouvert en bas', HU, 'z.liste[2] = ouvert;', '', ecran],
  // (T2b-4, décision 208 b 4) B2, « aucune place cherchée quand toutes celles au-dessus de la ligne du bas coupent un panneau », est T3 de mutations-s1e.mjs
  ['B3', 'au banc de la fenêtre, le temps des images compte encore', PG, 'if (!enTics) temps += rdt;', 'temps += rdt;', ['tests/fenetre-s1.test.mjs']],
  ['B4', 'la bulle ignore la hauteur vraie de l\'Économie', HU, 'z.liste[5] = v && v.economie;', '', fenetre],
  ['B5', 'la bulle ignore la hauteur vraie de la Menace', HU, 'z.liste[4] = v && v.menace;', '', fenetre],
  ['B6', 'une mesure qui change ne demande pas d\'image', EJ, 'o.h = h; V.change = true;', 'o.h = h;', fenetre],
  ['B7', 'la page ne lit pas la mesure qui change', 'src/jeu/principal.js', " && d.vraies?.change !== true;", ';', fenetre],
  ['B8', 'le banc de la fenêtre accepte un lieu sans bulle relevée', 'tools/verifier-ecran.mjs', "if (bulles === 0 && ", 'if (false && ', essai('S1-05', 'tests/verifier-ecran.test.mjs')],
  ['C1', 'la ligne d\'état montrée pendant un Appel', HU, "&& vue.epingles[r * EP_LARGEUR + EP_TYPE] !== TYPE_MORSURE", '&& false', ecran],
  ['C2', 'la ligne d\'état montrée pendant un Appel qui attend son tic', HU, "if (attendus[k].genre === 'appel') return 0;", '', ecran],
  ['C3', 'la ligne d\'état écrite avec un refus', HU, 'const corps = ligneRefus === null && !ordreEnCours(e) && versSortie?.tenu !== true ? etatCorps(vue, e.attendus) : 0;', 'const corps = !ordreEnCours(e) && versSortie?.tenu !== true ? etatCorps(vue, e.attendus) : 0;', ecran],
  ['C4', '« attend » écrit au cran 2', HU, 'texte = ETATS_CORPS[corps];', 'texte = ETATS_CORPS[3];', ecran],
  ['C5', 'la ligne d\'état coupée par le bord du panneau', HU, '.hud .economie .corps { margin-top: 4px; max-width: calc(186px * var(--e, 1)); margin-left: auto; white-space: normal;', '.hud .economie .corps { margin-top: 4px; max-width: calc(186px * var(--e, 1)); margin-left: auto;', ecran],
  ['C6', 'l\'état dans la couleur d\'un refus', EJ, "COULEUR_ETAT = '#f1ead6'", "COULEUR_ETAT = '#f0c0a8'", ecran],
  ['C7', 'l\'Éveil en portrait sans ligne d\'état', EJ, 'refusPortrait = disposee.portrait === true;', '', ecran],
  ['C8', 'la ligne d\'état élargit le panneau Économie sous la bulle', HU, '.hud .economie .corps { margin-top: 4px; max-width: calc(186px', '.hud .economie .corps { margin-top: 4px; max-width: calc(260px', ecran],
  ['D1', 'l\'Appel redessiné en disque sur sa cible', LE, 'else goutteEpingle(x, y); ctx.stroke();', 'else ctx.arc(x, y, 8, 0, 2 * Math.PI); ctx.stroke();', ecran],
  ['D2', 'l\'Appel en attente en disque sur sa cible', LE, "else if (a.genre === 'appel') goutteEpingle(x, bas);", "else if (a.genre === 'appel') ctx.arc(x, bas, 9, 0, 2 * Math.PI);", ecran],
  ['D3', 'la tête d\'une épingle ne se touche pas', SE, 'tete = Math.min(tete, Math.max(0,', 'tete = Math.min(Infinity, Infinity + Math.max(0,', ecran],   // (S1-2c1 : la plus proche des jalons d'une Route)
  ['E1', 'une Morsure sans effet ne s\'use pas', IN, 'return monde.tic - t.vu >= usure && !suspendue(org, t.n);', 'return false;', obeit],
  ['E2', 'une cellule visée morte ne fait pas repartir le compteur', IN, 't.morte === 1 || (t.proche >= 0 && best < t.proche)', 't.proche >= 0 && best < t.proche', obeit],
  ['E3', 'un pas du bras ne fait pas repartir le compteur', IN, 't.morte === 1 || (t.proche >= 0 && best < t.proche)', 't.morte === 1', obeit],
  ['E4', 'le jeton d\'une Morsure usée reste pris', IN, "jeton.etat = LIBRE; jeton.fin = -1; c.cause = 0; c.fin = -1;", "c.cause = 0; c.fin = -1;", obeit],
  ['E5', 'la Morsure usée sans ligne de carnet', RE, '(type === EVENEMENTS.epingleUsee || type === EVENEMENTS.morsureUsee)', '(type === EVENEMENTS.epingleUsee)', ecran],
  ['E6', 'la Morsure usée dite comme un Appel', RE, 'type === EVENEMENTS.morsureUsee ? ligneMorsureUsee : ligneUsure', 'ligneUsure', ecran],
  ['E7', 'la trame tait le temps d\'une Morsure', TA, 'if (usureM > 0 && type === TYPE_MORSURE', 'if (false && type === TYPE_MORSURE', essai('154 e', 'tests/trame-s1.test.mjs')],
  ['E8', 'une Morsure sans chemin ne s\'use jamais (K8)', IN, "  if (morsureEstUsee(monde, org, t, best)) return true;\n  if (co < 0 || best >= LOIN) return false;\n", "  if (co < 0 || best >= LOIN) return false;\n  if (morsureEstUsee(monde, org, t, best)) return true;\n", obeit],
  ['E9', 'la Morsure d\'une rivale reçoit les compteurs (K11)', IN, 'usureMorsure !== undefined && org.id === 1', 'usureMorsure !== undefined', obeit],
  ['F1', 'un Appel sur son corps se pose et s\'éteint', CM, "monde.etatJ2.lieu.pousseChoisie === 1 && dejaTenue(", 'false && dejaTenue(', obeit],
  ['F2', 'un remplacement sur son corps rend l\'épingle', CM, "if (dejaLa(monde, org, c.x, c.y, type)) { refuser(monde, c, org.id, 'déjà là'); return; }\n  const j = remplacerEpingle(", 'const j = remplacerEpingle(', obeit],
  ['F3', 'un flocon tenu en partie se refuse', IN, 'return g !== 0 ? tenuesDe(monde, org, g) >= seuilTenue(monde, g) :', 'return g !== 0 ? tenuesDe(monde, org, g) > 0 :', obeit],
  ['F4', '[Appel] offert sur une cellule d\'Azur', 'src/interface/visee.js', 'sol.cible !== null && vue.proprio[sol.y * vue.W + sol.x] === PROPRIO_LIBRE ?', 'sol.cible !== null ?', ecran],   // (motif refondu, décision 163 b : visee.js, appelDuSol ; forme d'avant dans hud.js, appelIci : « && vue.proprio[s.y * vue.W + s.x] === PROPRIO_LIBRE; »)
  ['F5', 'la feuille d\'Azur sans [Appel]', CT, 'if (solTouche !== null && feuilleDAutrui(feuille.genre)) feuille.sol = touche', 'if (solTouche !== null && feuilleDAutrui(feuille.genre)) feuille.vain = touche', ecran],
  ['F6', '[Appel] près d\'Azur part toujours « étendue », à la cellule touchée', CT, '(nom === \'appelFlocon\' ? lireAppel(c) :', '(nom === \'appelFlocon\' ? effet(() => appel({ ...c, typeAppel: \'etendue\' }), c) :', ecran],
  ['F7', 'les feuilles d\'une structure et d\'une épingle d\'Azur sans [Appel]', SE, "return genre === 'rivale' || genre === 'structureAutre' || genre === 'epingleRivale';", "return genre === 'rivale';", ecran],
  ['G1', '« d\'abord » ne suspend pas l\'usure des autres', IN,
    // (tâche S1-2a2 : un Relier compte aussi les siennes, sur sa ligne ; motif d'avant : '|| suspendue(org, t.n) ? 0 : 10')
    'org.sansProgres, r, pousseeVers(monde, org.id, t.n) || suspendue(org, t.n) || A[r] !== 0 ? 0 : 10', 'org.sansProgres, r, pousseeVers(monde, org.id, t.n) ? 0 : 10', essai('154 g', 'tests/obeit-s1f.test.mjs')],
  ['G2', '« d\'abord » suspend aussi la sienne', IN, 'return dabord !== 0 && dabord !== n;', 'return dabord !== 0;', essai('154 g', 'tests/obeit-s1f.test.mjs')],
  ['G3', '« d\'abord » ne suspend pas l\'usure d\'une Morsure', IN, '  suspendreMorsures(monde);\n', '', essai('154 g', 'tests/obeit-s1f.test.mjs')],
  ['G4', 'une Morsure au compteur déjà plein tombe sous « d\'abord »', IN, ' && !suspendue(org, t.n);', ';', essai('154 g', 'tests/obeit-s1f.test.mjs')],
  ['N1', 'la Morsure due abandonnée accuse le joueur', TR, "Morsure annulée : autre chose s\\'est ouvert.", "Morsure annulée : tu as ouvert autre chose.", ecran],
  // (motif refondu, décision 155 d ; forme d'avant : sans « apercuRefuse(v); », ajouté après refusDuTic)
  ['Z1', 'les verrous lus après les réglages (contre-s1-1d-b.md)', CT, '    verrousDuTic(v);\n    refusDuTic(v);\n    apercuRefuse(v);\n    reglagesDuTic(v);\n', '    refusDuTic(v);\n    apercuRefuse(v);\n    reglagesDuTic(v);\n    verrousDuTic(v);\n', ecran],
  ['Z12', 'le cran tenu, recliqué, ne verrouille rien à l\'écran (contre-s1-1d-b.md)', CT, ' || (reglages !== null && reglages[p] !== undefined && pres(x, reglages[p]))) verrous[p] = fin;', ') verrous[p] = fin;', ecran],
  ['S1', 'Premier contact : sans Appel au repos, la campagne 4 perd', PC, 'if (vue.tic - memoire.repos >= DELAI_REPOS && libres > 0) {', 'if (false) {', ['tests/contact-campagnes-72.test.mjs']],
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
const usage = () => { console.error('usage : node tools/sondes/mutations-s1f.mjs <copie> [--json] [--seules=A1,E1,…] | <dépôt> --verifier [--json]'); process.exit(2); };
if (!ok || !existsSync(join(pos[0], 'src'))) usage();
const R = realpathSync(pos[0]), MOI = realpathSync(fileURLToPath(new URL('../..', import.meta.url)));
if (!opts.verifier && R === MOI) { console.error('mutations-s1f : le dépôt lui-même est refusé ; donner une copie jetable (git worktree add --detach …)'); process.exit(2); }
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
