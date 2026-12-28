// PLASMODE v2 — les mutations de la tâche S1-2a2 (sprint S1, Relier et Déplacer le cœur à l'acte I : décision 158 d et e du cahier du J3 ;
// docs/v2/s1/lot-s1-2a2.md), versées au dépôt par les décisions 78 (f) et 86 (j) du cahier du J3, sur le modèle de mutations-s2a1.mjs.
// G : le passage (géométrie) ; P : sa pose et ses refus ; T : les têtes ; S : le suivi d'une fois par seconde ; O : l'ouverture dans les
// lieux ; C : le champ 50, les événements et les refus de la trame ; A : l'aperçu ; D : Déplacer le cœur ; L : l'allocation (S1-13) et les désoptimisations.
//
// Usage : node tools/sondes/mutations-s2a2.mjs <copie> [--json] [--seules=G1,T1,…]
//         node tools/sondes/mutations-s2a2.mjs <dépôt> --verifier [--json]
//   <copie> : une copie jetable du dépôt (git worktree add --detach …) ; le dépôt de la sonde lui-même est refusé (code
//   2). Une mutation à la fois : son motif, unique dans son fichier, est remplacé ; les essais nommés tournent (node
//   --test, dans la copie ; --test-skip-pattern et --test-name-pattern restreignent le fichier à ses essais) ; le fichier est rendu à
//   son texte d'avant. Rend, par mutation, le nombre d'essais et d'échecs, et `prise` (au moins un essai nommé en échec, juger-
//   mutation.mjs). --verifier : sans rien changer, compte chaque motif dans son fichier (1 attendu) et dit si le texte
//   muté se lit ; code 1 si un motif manque ou se répète. Code 1 aussi si une mutation survit.
// La tâche S1-2a3 (décision 164 f) a changé la jonction, le refus de près et la sonde : P4, S1, S2, S6, S7, S9, S11, A2, X11, X12 et M1 visent les
// lignes neuves de la même règle ; les mutations de ce qui est neuf sont dans mutations-s2a3.mjs.
import { readFileSync, writeFileSync, realpathSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { jugerEssais, verdictMutation, compileApres, avecCompilation } from './juger-mutation.mjs';

const RE = 'src/logique/relier.js', IN = 'src/logique/intention.js', CO = 'src/logique/commandes.js', TR = 'src/logique/trame.js', CH = 'src/logique/lieux/charger.js';
const SO = 'tools/sondes/relier-s1.mjs', PU = 'src/logique/poussee.js', AP = 'src/interface/relier.js', EC = 'src/interface/automates/ecran.js', PO = 'src/interface/automates/politique-contact.js', S1 = 'tools/moteurs/lieux-s1.js', CT = 'src/logique/lieux/contact.json';
// `relier` : tout le fichier ; `vite` : sans ses trois essais longs (les lieux, l'état et le journal, l'aperçu sur 300 paires) ; `apercu` : l'aperçu
// seul ; `coeur` : Déplacer le cœur à l'acte I ; `scripte` : l'étape du cœur du Scripté de Premier contact
const relier = ['tests/relier-s1.test.mjs'], vite = ['--test-skip-pattern=158 b et d|se garde|refait la règle', 'tests/relier-s1.test.mjs'];
const apercu = ['--test-name-pattern=refait la règle|au plus juste', 'tests/relier-s1.test.mjs'], ouvre = ['--test-name-pattern=158 b et d|automate de l.écran', 'tests/relier-s1.test.mjs'];
const coeur = ['tests/deplacer-acte1.test.mjs'], scripte = ['--test-name-pattern=décision 158 e', 'tests/scriptes.test.mjs'], alloc = ['--test-name-pattern=S1-2a2', 'tests/alloc-s1.test.mjs'];
const reprise = ['--test-name-pattern=contre-épreuve D1', 'tests/relier-s1.test.mjs'], sonde = ['--test-name-pattern=contre-épreuve m1', 'tests/sondes-s1.test.mjs'];
const tardive = ['--test-name-pattern=première commande tardive', 'tests/tic.test.mjs'];
const MUTATIONS = [
  // [id, nom, fichier, motif, remplacement, essais]
  // le passage : le plus court chemin libre
  ['G1', 'le passage traverse un autre organisme', RE, 'passe[i] = mur[i] === 0 && proprio[i] === 0 ? 1 : 0;', 'passe[i] = mur[i] === 0 && proprio[i] !== id ? 1 : 0;', vite],
  ['G2', 'le passage traverse un mur', RE, 'passe[i] = mur[i] === 0 && proprio[i] === 0 ? 1 : 0;', 'passe[i] = proprio[i] === 0 ? 1 : 0;', vite],
  ['G3', 'le passage coupe les coins', RE, "function ferme(mur, proprio, id, c) { return mur[c] !== 0 || (proprio[c] !== 0 && proprio[c] !== id); }", 'function ferme() { return false; }', vite],
  ['G4', 'une diagonale coûte un pas droit', RE, 'const j = i + voisin[d], nd = t + (d < 4 ? PAS : DIAGONALE);', 'const j = i + voisin[d], nd = t + PAS;', vite],
  ['G5', 'à égalité, la voisine du plus grand indice', RE, '=== de[i] && (s < 0 || j < s) && pasOuvert(', '=== de[i] && (s < 0 || j > s) && pasOuvert(', apercu],
  ['G6', 'le bout est la seule cellule choisie', RE, 'const rayon = Math.max(RAYON_BOUT * PAS, bord < LOIN ? bord + PAS : 0);', 'const rayon = 0;', vite],
  ['G7', 'le bout d\'un amas ne va pas à son bord', RE, 'const rayon = Math.max(RAYON_BOUT * PAS, bord < LOIN ? bord + PAS : 0);', 'const rayon = RAYON_BOUT * PAS;', vite],
  ['G8', 'à longueur égale, la cellule du bout n\'est pas la plus proche du clic', RE, 'de[i] === de[m] && (rangs[a] < r || (rangs[a] === r && i < m))', 'de[i] === de[m] && i < m', apercu],
  ['G9', 'les coins d\'un pas du passage ne se jugent pas en redescendant', RE, '(s < 0 || j < s) && pasOuvert(monde, id, i, j)) s = j;', '(s < 0 || j < s)) s = j;', vite],
  // la pose et ses refus
  ['P1', 'la borne de 20 cellules à 21', RE, 'n > T.reglesRelier.max ? C.loin', 'n > T.reglesRelier.max + 1 ? C.loin', vite],
  ['P2', 'la borne de 20 cellules à 19', RE, 'n > T.reglesRelier.max ? C.loin', 'n >= T.reglesRelier.max ? C.loin', vite],
  ['P3', 'deux bras déjà reliés de près acceptés', RE, 'if (detour > 0) { T.cibles[0] = depart;', 'if (false) { T.cibles[0] = depart;', vite],
  ['P4', 'le détour jugé à une fois et demie', RE, 'export const RELIER_MAX = 20, DETOUR_MIN = 1, RAYON_BOUT = 3;', 'export const RELIER_MAX = 20, DETOUR_MIN = 1.5, RAYON_BOUT = 3;', vite],
  ['P5', 'un passage trop long dit « de près » même quand il ne l\'est pas', RE, 'return { cause: C.pres, n, chemin };', 'return { cause: C.loin, n, chemin };', vite],
  ['P6', 'deux parts détachées acceptées', RE, 'return tDelie[a] >= 0 && tDelie[b] >= 0 ? { cause: CAUSES_RELIER.detache, n: 0, chemin: null } : v;', 'return v;', vite],
  ['P7', 'une seule part détachée refusée', RE, 'return tDelie[a] >= 0 && tDelie[b] >= 0 ?', 'return tDelie[a] >= 0 || tDelie[b] >= 0 ?', vite],
  ['P8', 'deux bouts qui se touchent acceptés', RE, 'if (T.distances.de[b] <= A.rayon + B.rayon) return', 'if (a === b) return', vite],
  ['P9', 'un passage trop long refusé 34', CO, "v.cause === CAUSES_RELIER.loin ? 'passage trop long' : 'ordre invalide'", "'ordre invalide'", vite],
  ['P10', 'un typeAppel accepté avec « relier »', CO, 'const v = c.typeAppel === undefined ? jugerRelier(', 'const v = true ? jugerRelier(', vite],
  ['P11', 'un Relier remplace une épingle', CO, "(pose && c.type !== 'appeler')", "(ordre === 'route' && c.type !== 'appeler')", vite],
  ['P12', 'un Relier sans jeton ne dit rien', CO, "if (poserRelier(monde, org, v.chemin) < 0) refuser(monde, c, org.id, 'aucun jeton');", 'poserRelier(monde, org, v.chemin);', vite],
  ['P13', 'un Relier ne prend pas de jeton', IN, 'suivreChemin(monde, org, t, r, chemin);\n  E.jetons[j].etat = PRIS;', 'suivreChemin(monde, org, t, r, chemin);', vite],
  // les têtes
  ['T1', 'une seule tête attire', IN, 'for (let k = 0; k < 2; k++) if (tetes[k] >= 0) maxBloc(', 'for (let k = 0; k < 1; k++) if (tetes[k] >= 0) maxBloc(', vite],
  ['T2', 'les têtes ne se refont qu\'une fois par seconde', IN, 'for (let id = 1; id < O.length; id++) if (poses[id] > 0) poserTetes(monde, O[id], 1);', 'if (monde.tic % 10 === 9) for (let id = 1; id < O.length; id++) if (poses[id] > 0) poserTetes(monde, O[id], 1);', vite],
  ['T3', 'la tête écrase un Appel plus fort', IN, 'for (let k = 0; k < 2; k++) if (tetes[k] >= 0) maxBloc(', 'for (let k = 0; k < 2; k++) if (tetes[k] >= 0) org.attrait[tetes[k]] = -LOIN; for (let k = 0; k < 2; k++) if (tetes[k] >= 0) maxBloc(', vite],
  ['T4', '« d\'abord » sans effet sur un Relier', IN, 'const E = travailEpingles(monde, org.id), dabord = liste[r].n === org.epingleDabord[0] ? 1 : 0;\n    noterTetes(', 'const E = travailEpingles(monde, org.id), dabord = 0;\n    noterTetes(', vite],
  ['T5', 'la première cellule libre seulement si elle touche le bout', RE, 'while (a < n && proprio[c[a]] === id) a++;', 'a = 1;', vite],
  ['T6', 'le Relier attire aussi par un champ, comme un Appel', IN, 'return t.type !== TYPE_RELIER && attire(monde, t);', 'return attire(monde, t);', vite],
  ['T7', 'le compte des Relier posés jamais noté : leurs têtes ne se refont plus à chaque tic', IN, 'T.posesRelier[org.id] = poses;', '', vite],
  // le suivi : la jonction, le chemin refait, l'ordre tombé, l'usure
  ['S1', 'la jonction jamais vue', RE, 'if (siennes === n) return JOINT;', '', vite],
  ['S2', 'la jonction dite à une cellule près', RE, 'if (siennes === n) return JOINT;', 'if (siennes >= n - 1) return JOINT;', vite],
  ['S3', 'un chemin pris par un autre jamais refait', RE, 'if ((p !== 0 && p !== id) || (k > 0 &&', 'if ((k > 0 &&', vite],
  ['S4', 'le chemin refait repart des deux bouts, non de ce qui est poussé', RE, 'if (proprio[c[0]] === id) while (a + 1 < n && proprio[c[a + 1]] === id && pasOuvert(monde, id, c[a], c[a + 1])) a++;', '', vite],
  ['S5', 'un bout mort fait tomber l\'ordre', RE, 'const A = proprio[c[0]] === id ? c[a] : presDe(monde, org, c[0], c),', 'const A = proprio[c[0]] === id ? c[a] : -1,', vite],
  ['S6', 'l\'ordre tombé garde son jeton', IN, "    org.etat.jetons[jetonDans(org, PRIS)].etat = LIBRE;\n    publier(monde, 'relierTombe'", "    publier(monde, 'relierTombe'", vite],
  ['S7', 'un passage refait trop long tenu quand même', IN, 'if (v !== null && v.cause !== 0) {', 'if (v !== null && v.cause !== 0 && v.cause !== 3) {', vite],
  ['S8', 'une cellule poussée ne fait pas repartir l\'usure', IN, 'org.meilleuresTenues[r] = mieux ? fait : p; org.sansProgres[r] = mieux ? 0 : org.sansProgres[r] + pas;', 'org.meilleuresTenues[r] = mieux ? fait : p; org.sansProgres[r] = org.sansProgres[r] + pas;', vite],
  // (T2b-1b : le motif suit la règle de la plaie ; forme d'avant : « … || suspendue(org, t.n) ? 0 : 10); } »)
  ['S9', 'un Relier ne s\'use jamais', IN, 'pousseeVers(monde, org.id, t.n) || suspendue(org, t.n) || A[r] !== 0 || plaieDevant(monde, org.id, t) ? 0 : 10); }\n    else if', '0); }\n    else if', vite],
  ['S10', 'le chemin refait ne fait pas repartir l\'usure', IN, 'org.meilleuresTenues[a] = -1; return 1; }', 'return 1; }', vite],
  ['S11', 'relie sans le nombre de cellules', IN, 'milieu: c[c.length >> 1], cellules: c.length - 2, tenu: 1 });', 'milieu: c[c.length >> 1], cellules: c.length, tenu: 1 });', vite],
  // l'ouverture dans les lieux
  ['O1', 'la notion relier non vérifiée contre les ordres du lieu', CH, "for (const n of ['tenir', 'route', 'relier'])", "for (const n of ['tenir', 'route'])", relier],
  ['O2', 'l\'ordre relier accepté sans sa notion', CO, '(pose && !notionOuverte(monde, ordre))', "(ordre === 'route' && !notionOuverte(monde, ordre))", relier],
  ['O3', 'l\'automate à l\'écran ne lit pas la notion relier', EC, "(c.ordre === 'route' || c.ordre === 'relier') ? c.ordre", "c.ordre === 'route' ? c.ordre", ouvre],
  // la trame
  ['C1', 'les cellules poussées absentes du champ 50', TR, 't[b + OR_JALON] = pousseesDe(monde, org.id, e); t[b + OR_NB_JALONS] = n;', 't[b + OR_JALON] = 0; t[b + OR_NB_JALONS] = n;', vite],
  ['C2', 'le second bout absent du champ 50', TR, 't[b + OR_X1 + 2] = e.x2; t[b + OR_X1 + 3] = e.y2;', '', vite],
  ['C3', 'les pas du chemin décalés', TR, '|= d << (3 * (k % PAS_PAR_ENTIER));', '|= d << (3 * ((k + 1) % PAS_PAR_ENTIER));', vite],
  ['C4', 'le refus 34 d\'un Relier sans sa cause', TR, '(e.org | 0) + PAR_CAUSE * (e.cause | 0)', '(e.org | 0)', vite],
  ['C5', 'le refus 33 d\'un Relier sans son nombre', TR, '(e.cause === CAUSES_RELIER.loin ? e.cellules : e.rang) | 0', '(e.rang) | 0', vite],
  ['C6', 'relierTombe sans sa cause', TR, "ranger(E, T, e.epingle | 0, e.cause | 0, e.milieu | 0); break;", "ranger(E, T, e.epingle | 0, 0, e.milieu | 0); break;", vite],
  // l'aperçu de l'écran
  ['A1', 'l\'aperçu accepte 21 cellules', AP, 'n > RELIER_MAX ? C.loin : 0', 'n > RELIER_MAX + 1 ? C.loin : 0', apercu],
  ['A2', 'l\'aperçu ne dit pas « de près »', AP, 'champ(vue, corps, [depart])[fin] <= DETOUR_MIN * de[fin] ? C.pres :', '', apercu],
  ['A3', 'l\'aperçu coupe les coins', AP, 'return d >= 4 && (ferme(proprio, i + PAS_X[d]) || ferme(proprio, i + W * PAS_Y[d])) ? -1 : ny * W + nx;', 'return ny * W + nx;', apercu],
  ['A4', 'à égalité, l\'aperçu prend un autre chemin', AP, '=== de[i] && (s < 0 || j < s)) s = j;', '=== de[i] && (s < 0 || j > s)) s = j;', apercu],
  ['A5', 'l\'aperçu ne connaît pas les parts détachées', AP, 'if (!relie.has(ca) && !relie.has(cb)) return dire(C.detache);', '', apercu],
  ['A6', 'l\'aperçu du bout ne va pas au bord de l\'amas', AP, 'const rayon = Math.max(RAYON_BOUT * PAS, bord < LOIN ? bord + PAS : 0);', 'const rayon = RAYON_BOUT * PAS;', apercu],
  // l'état
  ['E1', 'une pose sans numéro neuf', IN, 'n = ++E.numeroIntention, r = E.intentions.length, t = { n, x: 0, y: 0, type: TYPE_RELIER,', 'n = E.numeroIntention, r = E.intentions.length, t = { n, x: 0, y: 0, type: TYPE_RELIER,', vite],
  ['E2', 'les têtes ne se refont pas un tic sur dix', IN, 'for (let id = 1; id < O.length; id++) if (poses[id] > 0) poserTetes(monde, O[id], 1);', 'for (let id = 1; id < O.length; id++) if (poses[id] > 0 && monde.tic % 10 !== 5) poserTetes(monde, O[id], 1);', vite],
  // la contre-épreuve (docs/v2/s1/contre-s1-2a2.md) : D1, le compte des Relier posés refait ; m3, quatre gardes ; m1, la sonde ; m5, la Poussée
  ['E3', 'le compte des Relier posés pas refait après une restauration', IN, 'apresRestauration(monde, compterRelier); ', '', reprise],
  ['E4', 'le compte des Relier posés pas refait après une copie', IN, ' apresCopie(monde, compterRelier);', '', reprise],
  ['E5', 'le compte refait vaut toujours zéro', IN, 'n += liste[r].type === TYPE_RELIER ? 1 : 0;', 'n += 0;', reprise],
  ['X6', '« détachées » dit avant « pas deux bras »', RE, 'if (v === null || v.cause === CAUSES_RELIER.bras) return', 'if (v === null || (v.cause === CAUSES_RELIER.bras && !(tDelie[a] >= 0 && tDelie[b] >= 0))) return', vite],
  ['X6b', 'l\'aperçu dit « détachées » avant « pas deux bras »', AP, 'if (A.de[cb] <= A.rayon + B.rayon) return dire(C.bras);', 'if (A.de[cb] <= A.rayon + B.rayon && (new Set(corpsRelie(vue)).has(ca) || new Set(corpsRelie(vue)).has(cb))) return dire(C.bras);', ['--test-name-pattern=X6', 'tests/relier-s1.test.mjs']],
  ['X11', 'une boucle fermée par le corps dite tombée', RE, 'if (v.cause !== CAUSES_RELIER.bras || proprio[c[0]] !== id || proprio[c[n - 1]] !== id) return', 'if (true) return', vite],
  ['X12', 'une boucle dite fermée quand un bout est mort', RE, 'if (v.cause !== CAUSES_RELIER.bras || proprio[c[0]] !== id || proprio[c[n - 1]] !== id) return', 'if (v.cause !== CAUSES_RELIER.bras) return', vite],
  ['X13', 'un bout mort repris sur sa propre pousse', RE, ' && !chemin.includes(i)) { m = i; r = d; }', ') { m = i; r = d; }', vite],
  // (avant 164 f, M1 ôtait le compte refait quand la sonde reprenait l'ordre à la jonction ; la règle le garde, et c'est la règle nue de la sonde qui le rend)
  ['M1', 'l\'ordre rendu par la sonde (variantes 0, 1 et 3) garde son jeton verrouillé', SO, ' j.etat = LIBRE; j.fin = -1;', '', sonde],
  ['M5', 'une Poussée vers un Relier ne presse que son premier bout', PU, 'if (d2 < d) d = d2;', '', vite],
  // Déplacer le cœur à l'acte I
  ['D1', 'Déplacer le cœur ouvert dans tout monde de l\'acte I', CO, "|| (notion === 'deplacerCoeur' && monde.notions !== null)", "|| notion === 'deplacerCoeur'", coeur],
  ['D2', 'Déplacer le cœur fermé à l\'acte I', CO, " || (notion === 'deplacerCoeur' && monde.notions !== null)", '', coeur],
  ['D3', 'Premier contact ne l\'ouvre pas', CT, '"relier", "tenir", "deplacerCoeur"]', '"relier", "tenir"]', coeur],
  ['D4', 'sansS1 garde Déplacer le cœur à l\'acte I', S1, " && !(n === 'deplacerCoeur' && lieu.acte !== 2)", '', coeur],
  ['D5', 'le Scripté ne déplace jamais son cœur', PO, 'deplacerSonCoeur(vue, sortie, memoire); traiter(', 'traiter(', scripte],
  ['D6', 'le Scripté déplace un cœur repu', PO, '!(C[CO_FAIM] >= FAIM_COEUR) || ', '', scripte],
  // (lot T2b-1a, décision 191 a : les pas d'un cœur affamé sont gratuits ; forme d'avant : « le Scripté demande plus de pas que son trésor n'en paie »,
  // « pas = Math.floor(C[CO_TRESOR] / PRIX_PAS); » changé en « pas = 99; »)
  ['D7', 'le Scripté attend d\'avoir de quoi payer un pas gratuit', PO, '!(C[CO_FAIM] >= FAIM_COEUR) || ', '!(C[CO_FAIM] >= FAIM_COEUR) || !(C[2] >= 2) || ', scripte],
  ['D8', 'le Scripté arrête un cœur qui marche déjà seul', PO, 'C[CO_CIBLE_X] >= 0 || ', '', scripte],
  // S1-13, l'allocation (L2) et la désoptimisation d'une première commande tardive (L3)
  // (L1, « les notes d'une tête recalculées une seconde fois à l'étape d'une fois par seconde », ôtée : prise jusqu'à bf757f86, où elle allouait,
  // elle est équivalente depuis le compte des Relier posés (2068d6b1) ; même état, 0 octet sur 98 appels, quatre passages sans échec.)
  ['L2', 'les têtes dans une liste neuve à chaque tic', IN, 'tetes = T.tetesRelier, relatif = serviceRelatif(monde) ? 1 : 0;', 'tetes = [0, 0], relatif = serviceRelatif(monde) ? 1 : 0;', alloc],
  ['L3', 'sans Relier, l\'étape des jetons lit quand même les épingles', IN, 'if (poses[id] > 0) ', '', tardive],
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
const usage = () => { console.error('usage : node tools/sondes/mutations-s2a2.mjs <copie> [--json] [--seules=R1,T1,…] | <dépôt> --verifier [--json]'); process.exit(2); };
if (!ok || !existsSync(join(pos[0], 'src'))) usage();
const R = realpathSync(pos[0]), MOI = realpathSync(fileURLToPath(new URL('../..', import.meta.url)));
if (!opts.verifier && R === MOI) { console.error('mutations-s2a2 : le dépôt lui-même est refusé ; donner une copie jetable (git worktree add --detach …)'); process.exit(2); }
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
