// PLASMODE v2 — les mutations de la tâche S1-2a1 (sprint S1, la Route et le champ ordre : docs/v2/s1/SPEC.md § 2.6 et § 2.8 ;
// décision 158 c du cahier du J3 ; docs/v2/s1/lot-s1-2a1.md), versées au dépôt par les décisions 78 (f) et 86 (j) du cahier
// du J3, sur le modèle de mutations-s1b.mjs. R : la Route ; P : sa pose et ses refus ; U : l'usure et l'issue ; O : le champ
// ordre et la donnée des lieux ; T : la trame ; A : l'aperçu ; E : l'état ; L : l'allocation (S1-13).
//
// Usage : node tools/sondes/mutations-s2a1.mjs <copie> [--json] [--seules=R1,T1,…]
//         node tools/sondes/mutations-s2a1.mjs <dépôt> --verifier [--json]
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

const RO = 'src/logique/route.js', IN = 'src/logique/intention.js', TN = 'src/logique/tenue.js', CO = 'src/logique/commandes.js', TR = 'src/logique/trame.js';
const DE = 'src/interface/automates/politique-dedale.js', SO = 'tools/sondes/route-s1.mjs';
const CH = 'src/logique/lieux/charger.js', MO = 'src/logique/monde.js', PA = 'src/jeu/partie.js', AP = 'src/interface/route.js', EC = 'src/interface/automates/ecran.js';
// `route` : tout le fichier ; `vite` : sans ses trois essais longs (la donnée des lieux, l'état et le journal, les 300 Routes au sort)
// `dedale` : le Scripté du Dédale sur sa vue fabriquée ; `fourche` : le jugement de S1-20
const dedale = ['tests/politique-dedale.test.mjs'], fourche = ['--test-name-pattern=S1-20', 'tests/sondes-s1.test.mjs'];
const route = ['tests/route-s1.test.mjs'], vite = ['--test-skip-pattern=158 b, d|état d.une Route se garde|300 Routes', 'tests/route-s1.test.mjs'], alloc = ['--test-name-pattern=S1-13', 'tests/alloc-s1.test.mjs'];
const MUTATIONS = [
  // [id, nom, fichier, motif, remplacement, essais]
  // § 2.8, un seul jalon attire, le long du chemin montré
  ['R1', 'le jalon suivant jamais pris', IN, 'r = premierJalon(monde, org, t.jalons, t.jalon), passe', 'r = t.jalon, passe', vite],
  ['R2', 'le passage attend une seconde de plus', IN, 'passe = r > t.jalon ? 1 : 0;', 'passe = r > t.jalon && monde.tic % 20 === 9 ? 1 : 0;', vite],
  ['R3', 'le couloir ôté : la Route attire de partout', RO, 'hors[i] = de[i] < LOIN ? 0 : 1;', 'hors[i] = monde.mur[i];', vite],
  ['R4', 'tous les jalons à venir attirent', RO, 'c[0] = t.y * L + t.x;\n  calc.calculer(hors, c, 1,', 'let nc = 0; for (let k = t.jalon; k <= nbJalons(t); k++) c[nc++] = J[2 * k + 1] * L + J[2 * k];\n  calc.calculer(monde.mur, c, nc,', vite],
  ['R5', 'le couloir de la seule étape en cours', RO, 'for (let k = 1; k <= t.jalon; k++) n = ajouterEtape(', 'for (let k = t.jalon; k <= t.jalon; k++) n = ajouterEtape(', vite],
  ['R6', 'le chemin coupe les coins des murs', RO, 'if (d >= 4 && (mur[i - (i % L) + (j % L)] !== 0 || mur[j - (j % L) + (i % L)] !== 0)) continue;', '', vite],
  ['R7', 'à égalité, la voisine du plus grand indice', RO, 'if (suivant < 0 || j < suivant) suivant = j;', 'if (suivant < 0 || j > suivant) suivant = j;', vite],
  ['R8', 'le couloir de rayon 3', RO, 'export const RAYON_ROUTE = 6;', 'export const RAYON_ROUTE = 3;', vite],
  ['R12', 'le couloir mesuré avec le bruit de longueur (K12, m4)', RO, 'calc.calculer(monde.mur, chemin, n, T.rayonRoute * PAS);', 'calc.calculer(monde.mur, chemin, n, T.rayonRoute * PAS, T.facteurRoute);', vite],
  ['R13', 'la distance au jalon mesurée sans le bruit de longueur (m4)', RO, 'calc.calculer(hors, c, 1, bornes[1], droit !== null ? droit(monde, chemin, 0, n) : T.facteurRoute);', 'calc.calculer(hors, c, 1, bornes[1]);', vite],
  ['R9', 'sous « max », une Route attire comme un Appel', IN, 'if (liste[a].type === TYPE_ROUTE) routes++; else c[n++]', 'if (false) routes++; else c[n++]', vite],
  ['R10', 'deux Routes partagent un champ par leur seule cible', IN, 'E.cible[s] === cle && memeChemin(E.jalons, s * CASE_ROUTE, t)', 'E.cible[s] === cle', vite],
  // la pose, les refus 33 et 34
  ['P1', 'le rang du jalon refusé perdu', CO, 'epingle: 0, rang: v.rang });', 'epingle: 0, rang: 0 });', vite],
  ['P2', 'la portée jugée du corps pour tous les jalons', RO, 'if (k > 0) o = jalons[2 * k + 1] * L + jalons[2 * k];\n    else for', 'for', vite],
  ['P3', 'la portée jugée à vol d\'oiseau, murs traversés', RO, 'calc.calculer(mur, c, 1, Math.ceil(portee * PAS));', 'calc.calculer(new Uint8Array(mur.length), c, 1, Math.ceil(portee * PAS));', vite],
  ['P4', 'un jalon dans un mur : refus 33 au lieu de 34', RO, "|| mur[y * L + x] !== 0) return refus('ordre invalide');", "|| mur[y * L + x] !== 0) return refus('jalon hors de portée');", vite],
  ['P5', 'une Route d\'un seul jalon acceptée', RO, 'export const JALONS_MIN = 2, JALONS_MAX = 4;', 'export const JALONS_MIN = 1, JALONS_MAX = 4;', vite],
  ['P6', 'un jeton de plus par jalon', IN, 'E.jetons[j].etat = PRIS;\n  E.intentions.push(t);\n  noterBornes', 'for (let q = 0, k = nb; q < E.jetons.length && k > 0; q++) if (E.jetons[q].etat === LIBRE) { E.jetons[q].etat = PRIS; k--; }\n  E.intentions.push(t);\n  noterBornes', vite],
  ['P7', 'une Route tenue en entier se pose quand même là où l\'on ne pousse que sur ordre', CO, 'monde.etatJ2.lieu.pousseChoisie === 1 && routeDejaTenue(monde, org, v.jalons)', 'false', vite],
  ['P8', 'les jalons déjà occupés ne se passent pas à la pose', IN, 'const jalon = premierJalon(monde, org, jalons, 1), r = E.intentions.length', 'const jalon = 1, r = E.intentions.length', vite],
  ['P9', 'une Route remplace une épingle', CO, "(pose && c.type !== 'appeler')", "(ordre === 'relier' && c.type !== 'appeler')", route],   // (S1-2a2 : la pose, Route ou Relier ; motif d'avant : "(ordre === 'route' && c.type !== 'appeler')")
  ['P11', 'un jalon à la portée tout juste accepté (K6 de contre-s1-2a1.md, m4)', RO, 'd < LOIN && portee - d / PAS > 0;', 'd < LOIN && portee - d / PAS >= 0;', vite],
  ['P12', '« aucun jeton » dit avant le jalon refusé (K7, m4)', CO, "  const v = c.typeAppel === undefined && formeDeRoute(c.jalons) ?", "  if (org.etat.jetons.every(j => j.etat !== 0)) { refuser(monde, c, org.id, 'aucun jeton'); return; }\n  const v = c.typeAppel === undefined && formeDeRoute(c.jalons) ?", vite],
  ['P13', 'à égalité, l\'origine est la cellule du plus grand indice (K8, m4)', RO, '(de[i] === de[o] && i < o)', '(de[i] === de[o] && i > o)', vite],
  ['P14', 'à égalité, l\'origine est la première cellule du corps (m4)', RO, ' || (de[i] === de[o] && i < o)', '', vite],
  ['P10', 'un morceau délié vaut le corps pour le premier jalon', IN, 'return jugerRoute(monde, org, points, compteDelies(monde, org)); }', 'return jugerRoute(monde, org, points, 1); }', vite],
  // l'usure sur le jalon courant, l'issue du dernier
  ['U1', 'les compteurs gardés au passage', IN, 'if (relatif) repartir(monde, org, a); }', '}', vite],
  ['U2', 'le dernier jalon sur un gisement pris à la première cellule', IN, '(relatif && routePrend(monde, org, t) ? prise(monde, org, a) : occupe', '(false ? prise(monde, org, a) : occupe', vite],
  ['U3', 'un jalon de passage sur un gisement se prend', IN, 'return t.jalon === nbJalons(t) && typeDeCible(', 'return typeDeCible(', vite],
  ['U4', 'les tenues d\'une Route jamais relevées', TN, 'return t.jalon === t.jalons.length / 2 - 1 && gisementRevele(monde, monde.gisement[t.y * monde.L + t.x], org) ? 1 : 0;', 'return 0;', vite],
  // § 2.6, le champ ordre et la donnée ordres
  ['O1', 'la donnée ordres ignorée à la commande', CO, '(monde.ordres !== null && !monde.ordres.includes(ordre)) || ', '', route],
  ['O2', 'la donnée ordres non vérifiée au chargement', CH, '  verifierOrdres(d);', '', vite],
  ['O3', '« prendre » accepté hors d\'un gisement révélé', CO, "(t === undefined || t === 'gisement') && typeDeCible(monde, org, c.x, c.y) === TYPE_GISEMENT", "(t === undefined || t === 'gisement')", vite],
  ['O4', '« explorer » sur un gisement devient Prendre', CO, "c.typeAppel === 'etendue' || (c.ordre === 'explorer' && c.typeAppel === undefined)", "c.typeAppel === 'etendue'", vite],
  ['O5', 'l\'automate à l\'écran ne lit pas la notion route', EC, "(c.ordre === 'route' || c.ordre === 'relier') ? c.ordre", "c.ordre === 'relier' ? c.ordre", vite],   // (S1-2a2 : relier aussi ; motif d'avant : "c.type === 'appeler' && c.ordre === 'route' ? 'route'")
  // le champ 50 et le refus 33
  ['T1', 'le jalon courant absent du champ 50', TR, 't[b + OR_JALON] = e.jalon;', 't[b + OR_JALON] = 1;', vite],
  ['T2', 'les jalons écrits depuis l\'origine', TR, 'for (let c = 2; c < e.jalons.length; c++) t[b + OR_X1 + c - 2] = e.jalons[c];', 'for (let c = 0; c < e.jalons.length - 2; c++) t[b + OR_X1 + c] = e.jalons[c];', vite],
  ['T3', 'le refus 33 sans rang dans la trame', TR, '(e.cause === CAUSES_RELIER.loin ? e.cellules : e.rang) | 0', '(e.cause === CAUSES_RELIER.loin ? e.cellules : e.epingle) | 0', vite],   // (S1-2a2 : 33 porte aussi une longueur ; motif d'avant : 'r === REFUS_JALON ? e.rang | 0 : ')
  // l'aperçu de l'écran
  ['A1', 'l\'aperçu s\'arrête au premier jalon', AP, 'k < JALONS_MAX; k++) {\n    const x = jalons[k][0], y = jalons[k][1], rang', 'k < 1; k++) {\n    const x = jalons[k][0], y = jalons[k][1], rang', vite],
  ['A2', 'l\'aperçu part toujours du corps', AP, 'boutDuBras(vue, avant, t) : depart;', 'boutDuBras(vue, avant, t) : -1;', vite],   // (refondue, T2b-11 : la suite d'une Route part de son bras ; forme d'avant, let a = depart)
  ['A3', 'l\'aperçu sans la portée', AP, 'return a < 0 || !(dist[a] < PORTEE_JALON * PAS) ?', 'return a < 0 ?', vite],
  ['A4', 'l\'aperçu mesure depuis un morceau délié', AP, 'for (let q = 0, n = corpsRelieDans(vue, t); q < n; q++) { const i = corps[q]; if (a < 0', 'for (let i = 0; i < proprio.length; i++) { if (proprio[i] !== JOUEUR) continue; if (a < 0', vite],
  ['A6', 'dans l\'aperçu, à égalité, l\'origine est la cellule du plus grand indice (K9, m4)', AP, '(dist[i] === dist[a] && i < a)', '(dist[i] === dist[a] && i > a)', vite],
  ['A7', 'l\'aperçu relie le corps en diagonale entre deux cellules d\'un autre (K18, m4)', AP, '      if (v >= 4 && (proprio[y * W + nx] > JOUEUR || proprio[ny * W + x] > JOUEUR)) continue;\n', '', vite],
  ['A8', 'l\'aperçu ne ferme le coin que si les deux cellules sont à un autre (m4)', AP, '(proprio[y * W + nx] > JOUEUR || proprio[ny * W + x] > JOUEUR)', '(proprio[y * W + nx] > JOUEUR && proprio[ny * W + x] > JOUEUR)', vite],
  ['A5', 'l\'aperçu dit la même cause pour un mur et pour la portée', AP, 'if (proprio[y * W + x] === PROPRIO_MUR) return CAUSES_JALON.mur;', 'if (proprio[y * W + x] === PROPRIO_MUR) return CAUSES_JALON.portee;', vite],
  // l'état, le journal, la file
  ['E1', 'la file ne garde pas les jalons', MO, "cle === 'jalons' ? pointsSimples(v) : null", 'null', route],
  ['E2', 'le journal partage la liste des jalons', PA, 'd.jalons = d.jalons.map(p => (Array.isArray(p) ? p.slice() : p));', '', route],
  // les corrections après la contre-épreuve : D1 (S1-17), le Scripté du Dédale ; D2 (S1-20), le jugement de la fourche
  ['D1', 'le Scripté du Dédale repose un Appel que la logique dira « déjà là »', DE, ' && !corpsRelie(vue).includes(y * W + x)', '', dedale],
  ['D2', 'S1-20 jugé sur toutes les options réunies', SO, 'paires, tient: routes.length > 0 && routes.every(o => paires[o].tient),', 'paires, tient: ecart > ECART_FOURCHE && part <= PART_FOURCHE,', fourche],
  ['D3', 'une seule Route qui tient suffit au lieu', SO, 'routes.every(o => paires[o].tient)', 'routes.some(o => paires[o].tient)', fourche],
  // S1-13, l'allocation
  ['L1', 'le champ d\'une Route alloue à chaque passage', RO, 'const T = monde.travail, calc = T.distances, hors = T.horsRoute,', 'const T = monde.travail, calc = T.distances, hors = new Uint8Array(monde.N),', alloc],
  ['L2', 'la portée relue au passage (un nombre à virgule mis en boîte)', IN, 'champDeRoute(monde, t, E.bornes, ', 'champDeRoute(monde, t, [Math.ceil(org.P.porteeIntention * PAS), Math.ceil(2 * org.P.porteeIntention * PAS)], ', alloc],
  ['R11', 'le jalon passé sans que l\'attrait se recalcule sous le service relatif', IN, 'refairePassages(monde, org); retirees = 1; }', 'refairePassages(monde, org); retirees = 1; } else if (retirees > 0) retirees = 0;', vite],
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
const usage = () => { console.error('usage : node tools/sondes/mutations-s2a1.mjs <copie> [--json] [--seules=R1,T1,…] | <dépôt> --verifier [--json]'); process.exit(2); };
if (!ok || !existsSync(join(pos[0], 'src'))) usage();
const R = realpathSync(pos[0]), MOI = realpathSync(fileURLToPath(new URL('../..', import.meta.url)));
if (!opts.verifier && R === MOI) { console.error('mutations-s2a1 : le dépôt lui-même est refusé ; donner une copie jetable (git worktree add --detach …)'); process.exit(2); }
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
