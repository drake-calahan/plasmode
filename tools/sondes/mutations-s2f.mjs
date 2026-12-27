// PLASMODE v2 — les mutations de la tâche S1-2f (décision 186 du cahier du J3, § 0.68 ; docs/v2/s1/lot-s1-2f.md), sur le modèle de mutations-s2c2.mjs.
// Q : les phrases fausses de la clôture de T2a (décision 189 a, § 0.71) et son coût (189 e ; docs/v2/s1/lot-s1-2d.md). Relevé : docs/v2/s1/releves/s2f-mutations.jsonl. (Le registre des causes dites, src/interface/arret.js, n'est touché ici que par ce qui le lit.)
//
// Usage : node tools/sondes/mutations-s2f.mjs <copie> [--json] [--seules=A1,F2,…]
//         node tools/sondes/mutations-s2f.mjs <dépôt> --verifier [--json]
//   <copie> : une copie jetable du dépôt ; le dépôt de la sonde lui-même est refusé (code 2). Code 1 si un motif manque ou se répète, ou si une mutation
//   survit.
import { readFileSync, writeFileSync, realpathSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { jugerEssais, verdictMutation, compileApres, avecCompilation } from './juger-mutation.mjs';

const FA = 'src/jeu/fantome.js', CO = 'src/logique/coeur.js', TR = 'src/logique/trame.js', CP = 'src/logique/coupe.js', PA = 'src/jeu/principal.js';
const HU = 'src/interface/hud.js', LE = 'src/interface/lentilles.js', VE = 'src/interface/vue-ecran.js', RE = 'src/interface/ressenti.js', PR = 'src/interface/propositions.js', AN = 'src/interface/annonces.js';
const OF = 'src/interface/offre.js', OR = 'src/interface/ordres.js', RC = 'src/interface/rencontres.js', BA = 'src/interface/barre.js', AU = 'src/interface/automates/ecran.js';
const A2 = 'src/interface/textes/acte2.js', EV = 'src/interface/textes/eveil.js', TE = 'src/interface/textes/ressenti.js', TO = 'src/interface/textes/ordres.js', TS = 'src/interface/textes/structures.js';
const duree = ['tests/duree-coeur-186.test.mjs'], ordonne = ['tests/coeur-ordonne-186.test.mjs'], arrive = ['tests/morsure-arrive-186.test.mjs'], mots = ['tests/mots-186.test.mjs'], petites = ['tests/petites-186.test.mjs'];
const reunion = ['tests/reunion-186.test.mjs'], rejeu = ['tests/automate-ecran-lieux-j2.test.mjs'], cloture = ['tests/cloture-189.test.mjs'], portee = ['tests/coupe-etrangere.test.mjs', 'tests/lame-172.test.mjs', 'tests/cloture-189.test.mjs'];
const MUTATIONS = [
  // (lot T3-1, décision 230 : motifs refaits, la mutation reste la même ; A1, B4, B5, Q1 : la même ligne, allongée ; B1, B2 : le chemin d'un ordre vient d'ecrireTrajet, dans la trame, plus de cheminDuCoeur)
  // [id, nom, fichier, motif, remplacement, essais]
  // A : l'aperçu d'un déplacement dit le prix, ce qu'on a, et la durée au rythme vrai (186 a)
  ['A1', 'la durée ne se sait jamais', FA, 'if (coeur) { suivreMarche(C.J.monde, F, C.suivi[2]); F.suite = F.marche === 0; }', 'if (coeur) { F.suite = false; }', duree],
  ['A2', 'un cœur qui n\'arrive pas se dit « plus de 3 min »', FA, 'F.marche = -1;', 'F.marche = FANTOME.marche;', duree],
  ['A3', 'un pas gratuit se compte payé', FA, 'o.etat.cumul.pertes[0] - p > PRIX_PAS_COEUR - 1e-6) suivi[1]++', 'o.etat.cumul.pertes[0] - p >= 0) suivi[1]++', duree],
  ['A4', 'le prix reste celui du premier pas pour tous', FA, 'PRIX_PAS_COEUR * C.suivi[1] : F.actePrix * F.actePas', 'F.actePrix * F.actePas : F.actePrix * F.actePas', duree],
  ['A5', 'il ne dit pas ce que tu as', A2, ', tu en as ${entier(tresor)}`', '`', duree],
  ['A6', 'la durée pas encore sue, le prix se promet', A2, 'su ? \'\' : \' au plus\'', '\'\'', duree],
  ['A7', 'trois minutes et plus se disent en minutes justes', A2, 'const su = duree > 0 && duree < MARCHE_LONGUE,', 'const su = duree > 0,', duree],
  ['A8', 'un cœur qui n\'arrivera pas ne le dit pas', A2, 'if (duree < 0) return', 'if (duree < -9) return', duree],
  ['A9', 'au portrait, la bande ne dit ni les pas, ni le prix, ni la durée', HU, 'if (d.portrait && m.fantome !== null && e.fantome.type', 'if (d.portrait && m.fantome === null && e.fantome.type', duree],
  // B : la flèche suit un déplacement ordonné (186 b)
  ['B1', 'la trame ne porte que le chemin de la faim', TR, 'long = envoye ? ecrireTrajet(monde, org, cs[h].cellule, D.x, D.y, tj, h * TJ_LARGEUR) : cheminDuCoeur(', 'long = cheminDuCoeur(', ordonne],
  ['B2', 'le chemin d\'un ordre n\'est pas marqué', TR, 'n > 0 && envoye ? CM_ORDONNE : 0', 'n > 0 && envoye ? 0 : 0', ordonne],
  ['B3', 'le premier pas annoncé n\'est pas celui de la règle', CO, 'for (let d = 0; d < 8; d++) { const v = c + voisin[d]; if (gen[v] === g && dist[v] === dist[c] - 1 && ouverte(monde, c, d)) return v; }\n  return -1;\n}\n/**\n * (Décision 186 b) Le chemin', 'for (let d = 7; d >= 0; d--) { const v = c + voisin[d]; if (gen[v] === g && dist[v] === dist[c] + 1 && ouverte(monde, c, d)) return v; }\n  return -1;\n}\n/**\n * (Décision 186 b) Le chemin', ordonne],
  ['B4', 'la flèche d\'un ordre dit la faim', LE, 'COEUR_ATTEND : ordre > 0 ? motOrdre(ordre) : enPlace', 'COEUR_ATTEND : enPlace', ordonne],
  ['B5', 'au téléphone aussi', LE, 'COEUR_ATTEND_COURT : ordre > 0 ? motOrdreCourt(ordre) : affame', 'COEUR_ATTEND_COURT : affame', ordonne],
  ['B6', 'pendant l\'ordre, la faim annonce encore un départ', VE, ' || ordreDuCoeur(vue, r) > 0) return null;', ') return null;', ordonne],
  ['B7', 'la fiche ne dit pas l\'ordre', EV, 'pourquoi: ordre > 0 ? [', 'pourquoi: false ? [', ordonne],
  ['B8', 'pendant l\'ordre, [Cœur] armé marque encore où l\'envoyer', PR, 'envoye = (r, vue) => ordreDuCoeur(vue, r) > 0;', 'envoye = () => false;', ordonne],
  ['B9', 'le cœur en route, « Trésor plein » dit encore de le déplacer', HU, " && ordreDuCoeur(vue, 0) === 0 && ordreDuCoeur(vue, 1) === 0 && deplacerCoute", ' && deplacerCoute', ordonne],
  // C : une Morsure hors de portée qui mordra (186 c)
  ['C1', '« Trop loin » reste, même quand l\'aperçu la voit mordre', HU, '(yArrive(vue, c, defaut) ? MORSURE_ARRIVE : defaut', '(false ? MORSURE_ARRIVE : defaut', arrive],
  ['C2', 'elle le promet sans rien prendre', HU, 'A[AA_Y] > 0 && A[AA_K1] >= 1000 * CELLULE_PRISE', 'A[AA_Y] > 0 && A[AA_K1] >= 0', arrive],
  ['C3', 'elle le promet avant de le savoir', HU, 'A[AA_Y] > 0 && A[AA_K1] >= 1000 * CELLULE_PRISE', 'A[AA_K1] >= 1000 * CELLULE_PRISE', arrive],
  ['C4', 'un bout délié le promet aussi', HU, 'return defaut !== \'delie\' && c.type === \'mordre\'', 'return c.type === \'mordre\'', arrive],
  // D : une épingle s'éteint, un bras s'use (186 d)
  ['D1', 'un Appel s\'use', TE, 'return `${quoi} s\'éteint${tics', 'return `${quoi} s\'use${tics', mots],
  ['D2', 'à l\'étroit, il s\'use', TE, '`${tete}S\'éteint${use >= 10', '`${tete}S\'use${use >= 10', mots],
  ['D3', 'au carnet, une Morsure s\'est épuisée', TE, 's\'est éteinte : elle ne prenait rien.', 's\'est épuisée : elle ne prenait rien.', mots],
  ['D4', 'un Relier sans passage lu dit « 0 cellule sur 0 »', RE, 'mot = p.n === 0 && !p.ouvert ? null : etapeRelier', 'mot = etapeRelier', mots],
  // E : le carnet dit la dernière cause écrite (186 e)
  ['E1', 'il dit « rien n\'y mène », toujours', RE, 'const dite = arrets.derniereDite(a1);', 'const dite = null;', mots],
  ['E2', 'une plaie s\'y dit au présent', TE, 'case \'plaie\': return \'une plaie l\\\'arrêtait\';', 'case \'plaie\': return \'une plaie l\\\'arrête\';', mots],
  ['E3', 'une Route s\'est éteint', TE, 'route ? \'éteinte\' : \'éteint\'', '\'éteint\'', mots],
  ['E4', 'le nord au lieu du haut', TE, "'le haut', 'le haut à droite'];", "'le nord', 'le nord-est'];", mots],
  // F : les cinq points de la contre-épreuve de S1-2c3 (186 f)
  ['F1', '[D\'abord] s\'offre à un Relier plein', OF, '  if (relierPlein(vue, b)) return REFUS_ECRAN.plein;\n  let n', '  let n', petites],
  ['F2', 'la bulle dit qu\'il est seul', OR, 'non === REFUS_ECRAN.plein ? BULLES.dabordPlein : BULLES.dabordSeul', 'BULLES.dabordSeul', petites],
  ['F3', 'le passage ouvert, la bulle du Relier reste', RC, 'if (k === K.relier && passageDe(vue, r).ouvert) continue;', 'if (k === K.relier && passageDe(vue, r).ouvert) { if (ancres[k].numero === n) tient(k); continue; }', petites],   // (refait à T2b-14 : une seule règle pour toutes les bulles)
  ['F4', 'un passage déjà ouvert la fait venir', RC, 'if (k === K.relier && passageDe(vue, r).ouvert) continue;', '', petites],   // (refait à T2b-14 : une seule règle pour toutes les bulles)
  ['F5', 'au portrait, la première rencontre se compte vue sans se voir', HU, '(d.u1 === true || d.portrait || proposition) ?', '(d.u1 === true || proposition) ?', petites],
  // (T2b-4, décision 208 b 4) F6, « haute, elle couvre la ligne du carnet », est retirée : elle a sa place, et la ligne attend (mutations-t2b4.mjs, L)
  ['F7', 'une proposition se pose par-dessus', PA, 'contexte.rencontre = rencontres !== null && rencontres.montree();', 'contexte.rencontre = d?.u1 === true && rencontres.montree();', petites],
  ['F8', 'la case bat six secondes', BA, 'ordre-propose 0.625s ease-in-out 8 alternate', 'ordre-propose 0.75s ease-in-out 8 alternate', petites],
  ['F9', 'son battement fini, plus rien ne la marque', BA, 'box-shadow: 0 0 0 2px ${K.bordArmee}; animation:', 'animation:', petites],
  // R : ce que la réunion faisait se couvrir ou se contredire
  ['R1', 'deux annonces d\'Azur s\'écrivent l\'une sur l\'autre', AN, 'o.y = q.y - (o.h + q.h) / 2 - 2; k = -1;', '', reunion],
  // (R2 et R3 ôtées, lot T2b-6 : la proposition du [Cœur] se tait, et avec elle ses deux textes. Formes d'avant : « a faim » d'un cœur qui a du sucre ; montrée, elle change)
  ['R4', 'deux mots de la mêlée se posent l\'un sur l\'autre', RE, ' POSEES.ajouter(o.x, o.y, o.l, h);', '', mots],
  ['R5', 'l\'automate ne lit pas la loupe de la rivale', AU, 'fermer(); toucher(b); dansLaLoupe(d.x, d.y);', 'fermer(); toucher(b);', rejeu],
  ['R6', 'une fiche ouverte, les mots évitent la place d\'en bas de la ligne du carnet', PA, '? placeCarnet(d, etat, placeLigneMontee) : null', '? d.places.carnet : null', reunion],
  // Q : ce que la clôture de T2a trouvait faux à l'écran (189 a)
  // (lot T2b-1a, décision 191 a : le pas d'un cœur affamé est gratuit partout ; formes d'avant : Q1, « l'aide promet un pas gratuit là où aucun ne l'est »,
  // le motif « ${fixe === true ? » ; Q2, « la page ne dit pas à la barre que le lieu tient le cœur en place », barre qui n'en a plus besoin)
  ['Q1', 'l\'aide du [Cœur] tait le pas gratuit', TO, ', ${court ? \'gratuit et lent sans Trésor\' : \'gratuit s\\\'il a faim\'}`', '`', cloture],
  ['Q2', 'la page ne dit pas au geste que le lieu tient le cœur en place (190 h)', PA, 'coeurFixe: lieu.coeurFixe === 1,', 'coeurFixe: false,', ['tests/neuf-190.test.mjs']],
  ['Q3', '« Trop loin » avant que l\'aperçu ait calculé', HU, 'defaut === \'loin\' && enCalcul(vue) ? MORSURE_CALCUL', 'false ? MORSURE_CALCUL', cloture],
  ['Q4', 'une Morsure refusée se dit « en calcul », pour toujours', HU, '(A[AA_RAISON] === 0 && !(A[AA_Y] > 0))', '!(A[AA_Y] > 0)', cloture],
  ['Q5', 'l\'aperçu d\'un autre acte sait déjà', HU, 'A[AA_CODE] !== COMMANDES.mordre || (A[AA_RAISON]', '(A[AA_RAISON]', cloture],
  ['Q6', 'la question promet encore « Trop loin »', HU, '`${DEFAUTS_QUESTION[d]} · ', '`${DEFAUTS_MORSURE[d]} · ', cloture],
  ['Q7', 'une avancée va vers le nord-est', TS, 'NE: \'le haut à droite\'', 'NE: \'le nord-est\'', cloture],
  ['Q8', 'une Morsure qui prendrait moins que rien reste « en calcul »', FA, 'F.prise = Math.max(0, ', 'F.prise = Math.max(-1e9, ', ['tests/aveux-s2c2.test.mjs']],
  // (189 e) la portée de la Lame lue sur les voisines : une case à deux pas droits, une cellule d'une autre sur le chemin, une diagonale entre deux cellules d'une autre
  ['Q9', 'à deux pas, la Lame ne porte plus', CP, 'if (k >= 0 && k < N && !mur[k] && proprio[k] === o) return true;', '', portee],
  ['Q10', 'une cellule d\'une rivale laisse passer la portée', CP, 'if (proprio[j] !== 0) continue;', '', portee],
  ['Q11', 'une diagonale suffit, même entre deux cellules d\'une rivale', CP, 'for (let d = 0; d < 4; d++) {\n    const j = i + voisin[d]; if (j < 0 || j >= N || mur[j]) continue;', 'for (let d = 0; d < 8; d++) {\n    const j = i + voisin[d]; if (j < 0 || j >= N || mur[j]) continue;', portee],
  // (189 d) La lampe : les points du laborantin, et son seuil
  ['Q12', 'la Menace dit les points du départ de La lampe', HU, 'menaceVigilance(o.points)', 'menaceVigilance(o.vigilance)', ['tests/cloture-189.test.mjs']],
  ['Q13', 'la Menace dit qu\'il agit au-delà de son seuil', 'src/interface/textes/acte1.js', '(dès ${seuil}, il agit)', '(dès ${seuil + 1}, il agit)', ['tests/cloture-189.test.mjs']],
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
const usage = () => { console.error('usage : node tools/sondes/mutations-s2f.mjs <copie> [--json] [--seules=A1,F2,…] | <dépôt> --verifier [--json]'); process.exit(2); };
if (!ok || !existsSync(join(pos[0], 'src'))) usage();
const R = realpathSync(pos[0]), MOI = realpathSync(fileURLToPath(new URL('../..', import.meta.url)));
if (!opts.verifier && R === MOI) { console.error('mutations-s2f : le dépôt lui-même est refusé ; donner une copie jetable (git worktree add --detach …)'); process.exit(2); }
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
