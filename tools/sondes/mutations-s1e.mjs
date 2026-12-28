// PLASMODE v2 — les mutations du lot S1-1e (sprint S1, clôture de T1 ; docs/v2/s1/lot-s1-1e.md), sur le modèle de
// mutations-s1f.mjs : P, le trait de service lu par les politiques (observer, vue observée, Le détour, La lampe) ; O, la ligne d'état sous
// une Morsure (154 o.2) et la règle qu'un lieu neuf ne peut pas oublier (154 o.5) ; N, la bulle du Délié (154 p.7, n3) la ligne des refus sous une carte pleine, et la bulle qui évite les épingles. Celles des
// contre-épreuves qui survivaient : L4 à L6, L9, L13 à L15 (n2 de docs/v2/s1/contre-s1-1f-b.md), X2 et sa suite (m2 de
// docs/v2/j3/contre-v1.md) et M3, la garde `fin > tic` de merciDuJoueur (m3 du même).
//
// Usage : node tools/sondes/mutations-s1e.mjs <copie> [--json] [--seules=P1,L4,…]
//         node tools/sondes/mutations-s1e.mjs <dépôt> --verifier [--json]
//   <copie> : une copie jetable du dépôt (git worktree add --detach …) ; le dépôt de la sonde lui-même est refusé (code
//   2). Une mutation à la fois, comme mutations-s1f.mjs : code 1 si un motif manque ou se répète, ou si une mutation survit.
import { readFileSync, writeFileSync, realpathSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { jugerEssais, verdictMutation, compileApres, avecCompilation } from './juger-mutation.mjs';

const IN = 'src/logique/intention.js', CT = 'src/interface/controle.js', HU = 'src/interface/hud.js', EJ = 'src/interface/ecran-j2.js', SE = 'src/interface/selection.js', OB = 'src/interface/observer.js';
const VO = 'src/interface/automates/vue-observee.js', SC = 'src/interface/automates/scripte.js', PD = 'src/interface/automates/politique-detour.js', PL = 'src/interface/automates/politique-lampe.js';
const politique = ['tests/politiques-s1e.test.mjs'], ecran = ['tests/ecran-s1e.test.mjs'], finitions = ['tests/finitions-s1.test.mjs'];
const MUTATIONS = [
  // [id, nom, fichier, motif, remplacement, essais]
  ['P1', 'observer() rend « en attente » pour un trait plein', OB, "O[b + OR_SERVIE] > 0 ? 'plein' : 'attente'", "O[b + OR_SERVIE] > 0 ? 'attente' : 'plein'", politique],
  ['P2', 'observer() dit l\'usure avant que l\'écran l\'écrive', OB, 'use = O[b + OR_SANS_PROGRES] >= SANS_PROGRES && O[b + OR_RESTE] >= 0', 'use = O[b + OR_RESTE] >= 0', politique],
  ['P3', 'observer() tait « d\'abord »', OB, 'dabord: etat !== null && O[b + OR_DABORD] === 1', 'dabord: false', politique],
  ['P4', 'la vue observée ne refait pas l\'usure', VO, 'if (s !== null && s.use !== null) {', 'if (false) {', politique],
  ['P5', 'la vue observée rend toute épingle servie', VO, "s.etat === 'plein' ? 1 : 0;", '1;', politique],
  ['P6', 'au Détour, une Poussée vers l\'épingle la plus proche, même en attente', PD, 'memoire.riche.x, memoire.riche.y, true)', 'memoire.riche.x, memoire.riche.y)', politique],
  ['P7', 'une épingle qui s\'use « avance » encore', SC, 'return !sUse(vue, p) && (', 'return (', politique],
  ['P8', 'une épingle en attente « avance »', SC, 'O[b + OR_ORDRE] === TYPE_MORSURE || O[b + OR_SERVIE] !== 0', 'true', politique],
  ['P9', 'à La lampe, l\'épingle posée à côté de sa cible n\'est pas la sienne', SC, 'export const GESTE2 = 9;', 'export const GESTE2 = 0;', politique],
  ['P10', 'l\'épingle usée laisse son flocon « appelé en vain »', PL, 'if (pres(a[k], a[k + 1], u.x, u.y)) a.splice(k, 3);', ';', politique],
  ['P11', 'le jeton d\'une épingle usée n\'est pas dû', PL, '    memoire.dus++;\n', '', politique],
  ['P12', 'le jeton dû l\'est pour toujours', PL, '    if (memoire.dus > 0) memoire.dus--;\n', '', politique],
  ['P13', 'une épingle levée par le Scripté compte pour usée', SC, 'suivi.usant.filter(u => !la(u.n) && !suivi.levees.includes(u.n))', 'suivi.usant.filter(u => !la(u.n))', politique],
  ['O2a', 'sous une Morsure, la ligne dit ce que ferait le corps', HU, 'if (mordSeulement(vue)) t.etatCorps.texte = ETAT_MORSURES;', '', ecran],
  ['O2b', 'sans épingle, la ligne parle de mordre', HU, 'if (mordSeulement(vue)) t.etatCorps.texte', 't.etatCorps.texte', ecran],
  ['O5a', 'un lieu oublie pousseChoisie', 'src/logique/lieux/eveil.json', ', "pousseChoisie": 1', '', politique],
  ['O5b', 'un lieu où l\'on mord oublie usureMorsure', 'src/logique/lieux/contact.json', '"usureMorsure": 300, ', '', politique],
  // (T2b-4, décision 208 b 4) les bulles sont à la ligne du bas. N1, N5, Z15, T1, T2 et T3 disent la même règle dans leur nouvelle place ; retirées : N2 (le Délié n'est plus posé sous l'Économie),
  // N6 et T4 (elle cherche plus loin dès qu'elle couvre quoi que ce soit : un bord effleuré n'a plus de poids à lui). La suite : mutations-t2b4.mjs, L
  ['N1', 'la bulle du Délié posée sans regarder ce qu\'elle couvre', HU, 'if (couvertureBulle(x, y, l, h, p, e, P, camera, Eco, zones, epingles) === 0) { o.y = y; return o; }', '{ o.y = y; return o; }', ecran],
  ['N3', 'un refus gardé se lit sur la carte de fin, à l\'image d\'après', EJ, 'montrer(refusLigne, dit !== null && montree === null);', 'montrer(refusLigne, dit !== null);', ecran],
  ['N4', 'une carte pleine qui s\'ouvre ne cache pas la ligne des refus', EJ, 'pageCarnet, pioche, refusLigne])', 'pageCarnet, pioche])', ecran],
  ['N5', 'une bulle couvre une autre épingle du joueur', HU, 'return couvre + Math.min(EPINGLES_MAX, cachees);', 'return couvre;', ecran],
  // (finitions de T1 : n2 et n3 de contre-s1-1e.md, décision 154 q.5 ; Z14, le poids plafonné des épingles, n'a plus d'effet depuis T3)
  ['Z7', 'La lampe, étape 5 : pousse vers la plus proche, même en attente', PL, 'epingleLaPlusProche(vue, cp.x, cp.y, true)', 'epingleLaPlusProche(vue, cp.x, cp.y)', finitions],
  ['Z27', 'La lampe, étape 5 : sans épingle qui avance, la Poussée est perdue', PL, 'libres--; memoire.pousserEnAttente = false; }', 'libres--; } memoire.pousserEnAttente = false;', finitions],
  ['Z8', 'La lampe, étape 0 : le rappel exige la cellule exacte', PL, 'if (n === VIDE || !au(E, e, x, y)) continue;', 'if (n === VIDE || E[e + EP_X] !== x || E[e + EP_Y] !== y) continue;', finitions],
  ['Z9', 'La lampe, garde-manger : exige la cellule exacte', PL, 'if (E[e + EP_NUMERO] === VIDE || au(E, e, at.x, at.y)) continue;', 'if (E[e + EP_NUMERO] === VIDE || (E[e + EP_X] === at.x && E[e + EP_Y] === at.y)) continue;', finitions],
  ['Z15', 'la bulle du Délié ne garde pas sa place d\'avant', HU, 'if (meme && couvertureBulle(', 'if (false && couvertureBulle(', finitions],
  ['T1', 'la place cherchée sur l\'écran entier ignore les épingles', HU, 'point, e, P, camera, Eco, zones, epingles), dist', 'point, e, P, camera, Eco, zones, null), dist', finitions],
  ['T2', 'la bulle du Délié posée sur une épingle', HU, 'zones, epingles) === 0) { o.y = y; return o; }', 'zones, null) === 0) { o.y = y; return o; }', finitions],
  ['T3', 'l\'écran entier n\'est pas cherché pour une épingle', HU, 'o.l = etroite; o.h = haute; chercherPlace(o, L, H, marge, x, bas, p, e, P, camera, Eco, zones, epingles);', 'o.y = bas;', finitions],
  ['T5', 'un refus sur la plaque d\'une menace', HU, 'hautRefus(d, menaces);', 'HAUT_REFUS;', finitions],
  ['T6', 'une bulle là où le refus s\'est posé', HU, 'if (d.panneaux) z.refus.y = d.portrait ? hautAuPortrait(d.places, z.refus.h, pris) : haut;', '', finitions],
  ['T7', 'l\'écran garde l\'ancienne hauteur du refus', EJ, ' || m.hautRefus !== refusHaut', '', finitions],
  ['T8', 'le mot de service sur une épingle voisine', 'src/interface/ressenti.js', '(tour && surEpingle(o)) || ', '', finitions],
  ['T9', 'le mot de service sous l\'anneau de l\'Objectif', 'src/interface/ressenti.js', 'if (a !== null && Math.hypot(p.x - a.x', 'if (false && Math.hypot(p.x - a.x', finitions],
  ['T10', 'la toile ne donne pas l\'anneau', 'src/interface/lentilles.js', 'optionsRess.anneau = s.objectif;', '', finitions],
  ['L4', 'une Morsure qui porte « d\'abord » ne s\'use plus', IN, 'usure && !suspendue(org, t.n);', 'usure && org.epingleDabord[0] === 0;', ecran],
  ['L5', 'le compteur d\'une Morsure qui porte « d\'abord » ne court plus', IN, 't.vu < monde.tic && suspendue(org, t.n)) t.vu++;', 't.vu < monde.tic && org.epingleDabord[0] !== 0) t.vu++;', ecran],
  ['L6', 'à travers la loupe, l\'aimant de [Appel] à l\'échelle de la carte', CT, 'cible: cibleAppel(vue, w.x, w.y, echelle, aimant(), w)', 'cible: cibleAppel(vue, w.x, w.y, camera.echelle, aimant(), w)', ecran],
  ['L9', 'la feuille d\'une proposition sans [Appel]', HU, "[decision('accepter'), ...ici] : ici));", "[decision('accepter')] : []));", ecran],
  ['L13', 'la largeur vraie de l\'Économie ignorée', EJ, 'l = h === 0 ? 0 : L > 0 ? L : p.l;', 'l = h === 0 ? 0 : p.l;', ecran],
  ['L14', 'la descente de la Menace ignorée', EJ, 'y = h === 0 ? 0 : p.y + bas;', 'y = h === 0 ? 0 : p.y;', ecran],
  ['L15', 'la hauteur vraie de l\'Objectif ignorée', HU, 'z.liste[3] = v && v.objectif;', '', ecran],
  ['X2', 'la Vigilance passe avant la merci', HU, '  if (merci !== null) return merci;\n', '  if (merci !== null && !(observateurDe(vue, travailMenace).vigilance > 0)) return merci;\n', ecran],
  ['X2s', 'le scalpel daté passe avant la merci', HU, '  if (merci !== null) return merci;\n', '  if (merci !== null && !(observateurDe(vue, travailMenace).n > 0)) return merci;\n', ecran],
  ['X2r', 'le raid passe avant la merci', HU, '  if (merci !== null) return merci;\n', '  if (merci !== null && !raidAnnonce(vue)) return merci;\n', ecran],
  ['M3', 'une merci finie compte encore (garde fin > tic)', HU, ' || !(M[b + ME_FIN] > vue.tic)) continue;', ') continue;', ecran],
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
const usage = () => { console.error('usage : node tools/sondes/mutations-s1e.mjs <copie> [--json] [--seules=P1,L4,…] | <dépôt> --verifier [--json]'); process.exit(2); };
if (!ok || !existsSync(join(pos[0], 'src'))) usage();
const R = realpathSync(pos[0]), MOI = realpathSync(fileURLToPath(new URL('../..', import.meta.url)));
if (!opts.verifier && R === MOI) { console.error('mutations-s1e : le dépôt lui-même est refusé ; donner une copie jetable (git worktree add --detach …)'); process.exit(2); }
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
