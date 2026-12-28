// PLASMODE v2 — les mutations du lot T2b-11 (le ressenti, d'après le huitième joueur neuf ; docs/v2/s1/lot-t2b-11.md), sur le modèle de mutations-t2b1d.mjs.
// A : l'épingle en pointillés se touche et se lève ; E : Échap ferme la carte pleine ; L : la Lentille s'éteint du premier coup ; R : la Route qu'un autre bras a finie le dit ; D : la carte de fin du Détour.
// Relevé : docs/v2/s1/releves/t2b11-mutations.jsonl.
//
// Usage : node tools/sondes/mutations-t2b11.mjs <copie> [--json] [--seules=A1,D2,…]
//         node tools/sondes/mutations-t2b11.mjs <dépôt> --verifier [--json]
//   <copie> : une copie jetable du dépôt ; le dépôt de la sonde lui-même est refusé (code 2). Code 1 si un motif manque ou se répète, ou si une mutation
//   survit.
import { readFileSync, writeFileSync, realpathSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { jugerEssais, verdictMutation, compileApres, avecCompilation } from './juger-mutation.mjs';

const CO = 'src/interface/controle.js', SE = 'src/interface/selection.js', HU = 'src/interface/hud.js', OR = 'src/interface/textes/ordres.js', EC = 'src/interface/ecoute.js', RO = 'src/interface/route.js', TO = 'src/interface/trace-ordres.js', RE = 'src/interface/ressenti.js',
  TX = 'src/interface/textes/ressenti.js', CD = 'src/interface/compte-detour.js', FI = 'src/interface/textes/fins.js', EJ = 'src/interface/ecran-j2.js', JP = 'src/jeu/principal.js',
  att = ['tests/attendue-t2b11.test.mjs'], ges = ['tests/gestes-t2b11.test.mjs'], rou = ['tests/route-t2b11.test.mjs'], car = ['tests/fin-detour-t2b11.test.mjs'];
const MUTATIONS = [
  // [id, nom, fichier, motif, remplacement, essais]
  // A : l'épingle en pointillés
  ['A1', 'toucher l\'épingle en pointillés demande « Remplacer quelle épingle ? », comme avant', CO, "const due = tout.candidats[0]?.genre === 'epingle' ? null : attendueSous(w); if", 'const due = null; if', att],
  ['A2', 'sous la question, elle ne se touche pas', CO, 'const due = attendueSous(w); if (due !== null) { ouvrirAttendue(due); garderSol(w, camera.echelle); return; }   // (T2b-11)', '', att],
  ['A3', '[Lever] ne lève rien : elle se pose', CO, 'leveesDues = [...leveesDues, { x, y, jalons: a.jalons, tic: vue.tic, vu: vue.tic }]; }', '}', att],
  ['A4', 'son Appel n\'est pas compté : un autre demande quelle épingle remplacer', CO, 'let n = rendus + leveesDues.length - appelsDus', 'let n = rendus - appelsDus', att],
  ['A5', 'elle passe avant une épingle posée au même point', CO, "const due = tout.candidats[0]?.genre === 'epingle' ? null : attendueSous(w); if", 'const due = attendueSous(w); if', att],
  ['A6', 'une ancienne épingle au même point se lève à sa place', CO, 'v.epingles[b + EP_T0] >= d.tic && ((x', '((x', att],
  ['A7', 'une Route en route ne se reconnaît pas quand elle se pose', CO, ' || d.jalons?.some(j => j[0] === x && j[1] === y))) return', ' )) return', att],
  ['A8', 'la levée n\'est pas envoyée quand elle se pose', CO, "if (n > 0) { soumettre({ type: 'rappeler', epingle: n }); compte.levees++; continue; }", 'if (n > 0) continue;', att],
  ['A9', 'refusée, sa levée reste due : l\'épingle suivante au même point se lève', CO, 'if (v.tic >= d.tic && v.tic - d.vu <= FENETRE_REFUS) reste.push(d);', 'reste.push(d);', att],
  ['A10', 'notée, elle part quand même', CO, "if (a.etat === 'note') appelsDus = appelsDus.filter(o => !la(o));", "if (a.etat === 'note') {}", att],
  ['A11', 'le Tenir promis reste dû', CO, 'oublierPromesses(x, y);\n    feuille = null; accepter(); return true;', 'feuille = null; accepter(); return true;', att],
  ['A12', 'posée, sa feuille se ferme au lieu de devenir la sienne', CO, 'if (n > 0 && !enLevee(n)) { const q', 'if (false) { const q', att],
  ['A13', 'l\'Appel refusé, sa feuille reste ouverte', CO, 'if (n > 0 || v.tic < feuille.vu || v.tic - feuille.vu > ATTENTE_TRAME) feuille = null;', 'if (n > 0) feuille = null;', att],
  ['A14', 'seule sa pointe se touche, pas sa tête', SE, 'return surGoutte(vise, x, y, echelle, jalon) ? 0 : d <= aimant + RAYON_EPINGLE ? d : Infinity;', 'return d <= aimant + RAYON_EPINGLE ? d : Infinity;', att],
  ['A15', 'levée deux fois : le bouton reste', HU, "decision: feuille.levee ? null : texteBouton('lever')", "decision: texteBouton('lever')", att],
  ['A16', 'sur un flocon, la feuille ne dit plus qu\'un Appel y part déjà', OR, "vu: [I(flocon ? 'Un Appel part déjà vers ce flocon.' : ", "vu: [I(false ? 'Un Appel part déjà vers ce flocon.' : ", att],
  ['A17', 'levée, la feuille dit encore qu\'elle attend', OR, 'pourquoi: [I(levee ? ', 'pourquoi: [I(false ? ', att],
  ['A18', 'la souris promet un Appel que le clic ne pose pas', CO, 'if (due !== null) return effet(() => { ouvrirAttendue(due); garderSol(w, camera.echelle); });', 'if (due !== null) return effet(() => { ouvrirAttendue(due); garderSol(w, camera.echelle); }, { x: due.x, y: due.y });', att],
  // E : Échap ; L : la Lentille
  ['E1', 'Échap ne ferme pas « Gestes », comme avant', EC, 'if (f) { e.preventDefault(); if (e.repeat !== true) f.click(); return; }', '', ges],
  ['E2', 'Échap presse une carte cachée', EC, '.cartePleine:not([hidden]) [data-nom', '.cartePleine [data-nom', ges],
  ['E3', 'tenue, Échap presse encore', EC, 'if (e.repeat !== true) f.click(); return;', 'f.click(); return;', ges],
  ['E4', 'le jeu derrière reçoit aussi Échap', EC, 'if (e.repeat !== true) f.click(); return; }', 'if (e.repeat !== true) f.click(); }', ges],
  ['L1', 'éteindre la Lentille ouvre d\'abord la suivante, comme avant', CO, 'if (lentille > 0) { derniereLentille = lentille; lentille = 0; eteinteA = instant; return; }', 'if (lentille > 0) { lentille = (lentille + 1) % (LENTILLE_TRACES + 1); while (lentille > 0 && !lentilleOuverte(lentille)) lentille = (lentille + 1) % (LENTILLE_TRACES + 1); return; }', ges],
  ['L2', 'elle rallume toujours le Flux', CO, '{ derniereLentille = lentille; lentille = 0;', '{ lentille = 0;', ges],
  ['L3', 'aucune autre lentille ne s\'ouvre plus', CO, 'if (instant - eteinteA < RETOUR_LENTILLE) do', 'if (false) do', ges],
  ['L4', 'rallumée plus tard, elle passe à la suivante', CO, 'if (instant - eteinteA < RETOUR_LENTILLE) do', 'do', ges],
  ['L5', 'elle ouvre une lentille fermée dans ce lieu', CO, 'lentille = lentille % LENTILLE_TRACES + 1; while (!lentilleOuverte(lentille));', 'lentille = lentille % LENTILLE_TRACES + 1; while (false);', ges],
  // R : la Route finie par un autre bras
  ['R1', 'elle s\'efface sans un mot, comme avant', RE, 'if (!routeFinie(vue, a1)) trou(vue, a3); }', 'trou(vue, a3); }', rou],
  ['R2', 'son bras y est, elle dit qu\'un autre l\'a finie', RE, 'if (m.n === 0) return false;   // son bras y est', '', rou],
  ['R3', 'elle ne dit pas ce qui manque sur la carte', RE, 'if (m.n > 0) modele.parees.push(', 'if (false) modele.parees.push(', rou],
  ['R4', 'elle ne le dit pas au carnet', RE, "annonces.push({ cle: 'route', texte: ligneRouteFinie(m.n), relire: () => ligneRouteFinie(manqueDeRoute(derniere, p, c).n) });", '', rou],
  ['R5', 'l\'étiquette est au flocon, pas au bout de son bras', RO, 'MANQUE.c = b; MANQUE.n = b < 0 ? -1 : 0;', 'MANQUE.c = c; MANQUE.n = b < 0 ? -1 : 0;', rou],
  ['R6', 'il manque une cellule de trop', RO, 'if (la(j)) MANQUE.n = pas + 1;', 'if (la(j)) MANQUE.n = pas + 2;', rou],
  ['R7', 'rejoindre l\'autre bras ne compte pas', RO, '{ if (dist[j] < dist[b]) { MANQUE.n = pas; return MANQUE; } continue; }', 'continue;', rou],
  ['R8', 'le bras se cherche jusqu\'au cœur : un autre bras passe pour le sien', RO, 'if (++pas > longueur) break; }', '++pas; }', rou],
  ['R9', 'le trait de la suite part de n\'importe quel bras, comme avant', RO, 'let a = depart < 0 && avant >= 0 ? boutDuBras(vue, avant, t) : depart;', 'let a = depart;', rou],
  ['R10', 'la toile ne passe pas le jalon d\'avant', TO, 'k.chemin(vue, jalons, memo.chemin, memo.avant);', 'k.chemin(vue, jalons, memo.chemin);', rou],
  ['R11', 'un bras maigri d\'une cellule est dit mort', RO, 'const BRAS_PRES = 2,', 'const BRAS_PRES = 0,', rou],
  ['R12', 'ton corps n\'y passe plus, elle donne quand même un compte', TX, '${n > 0 ? ` Celle-ci reste ${courte(n)}.` : \'\'}`', '${` Celle-ci reste ${courte(n)}.`}`', rou],
  // D : la carte de fin du Détour
  ['D1', 'la carte ne dit rien des coupes, comme avant', FI, '|| raison]), ...coupes];', '|| raison])];', car],   // (motif refondu, T3-6 : la cause de la dernière minute s'écrit au même endroit)
  ['D2', 'gagnée, elle ne dit rien des coupes', FI, 'ligneCoupes(azur.compte, parLaFaim) : null, ...coupes].filter', 'ligneCoupes(azur.compte, parLaFaim) : null].filter', car],
  ['D3', 'la carte de fin ne reçoit pas le suivi', EJ, 'azur, fin ?? stock, carte.detour ?? null, ', 'azur, fin ?? stock, null, ', car],   // (motif refondu, T3-6 : la carte reçoit aussi le stock de fin)
  ['D4', 'un petit bout détaché se dit', CD, 'export const PART_MIN = 5;', 'export const PART_MIN = 1;', car],
  ['D5', 'le flocon riche emporté ne se dit pas', CD, 'const flocon = pris > 0 && garde === 0;', 'const flocon = false;', car],
  ['D6', 'tout Relier d\'avant la coupe passe pour son détour', CD, 'if (long >= DETOUR_BOUCLE && long - court > gain)', 'if (long >= DETOUR_BOUCLE && long - court >= gain)', car],
  ['D7', 'un pore passe pour un second chemin', CD, 'else if (court >= DETOUR_BOUCLE) compte.coupes.push', 'else compte.coupes.push', car],
  ['D8', 'n\'importe quelle boucle rompue passe pour le second chemin', CD, 'tenir(vue, U, q.mortes); return d[c] < 0;', 'return true;', car],
  ['D9', 'recousue, elle compte aussi les cellules mortes', CD, 'o.recousue = vue.tic; o.reste = vivent;', 'o.recousue = vue.tic; o.reste = o.n;', car],
  ['D10', 'une part à moitié recousue passe pour recousue', CD, 'if (tenues < vivent) return true;', 'if (tenues === 0) return true;', car],
  ['D11', 'la Poussée qui recoud n\'est pas nommée', CD, "if (nees.includes(T[PP_PREMIER + k])) return 'poussee';", '', car],
  ['D12', 'un Appel d\'avant la coupe passe pour celui qui recoud', CD, '|| E[b + EP_T0] <= coupe) continue;', ') continue;', car],
  ['D13', 'un cœur né dans la part coupée passe pour le tien', CD, 'if (vue.coeurs[b + CO_X] >= 0 && (vue.coeurs[b + CO_REPU] & REPU_PROVISOIRE) === 0) file', 'if (vue.coeurs[b + CO_X] >= 0) file', car],
  ['D14', 'une partie neuve garde les coupes de l\'autre', CD, 'if (vue.tic < dernier) vider();', '', car],
  ['D15', 'l\'heure est celle d\'une seconde plus tôt', FI, 'const heure = t => duree(t + 1);', 'const heure = t => duree(t - 9);', car],
  ['D16', 'le Relier qui recoud n\'est pas nommé', CD, "if (E === vue.epingles && cheminRelier(vue, r)?.some(c => nees.includes(c))) return 'relier'; continue;", 'continue;', car],
  ['D17', 'la page ne donne pas le suivi à la carte', JP, 'detour: ressenti.modele.detour, ', '', car],
  // (T2b-12, décision 226 c) D18 et D19 visaient « coupes.length > 0 && detour.coupes.some(c => c.flocon) ? DETOUR_REPRIS : victoireLieu » ; la même règle est dans victoireDetour, avec une troisième fin
  ['D18', '« resté relié » quand une coupe a détaché le flocon', FI, 'd.coupes.some(c => c.flocon) ? DETOUR_REPRIS : d.lache === true ? DETOUR_RELIE : null', 'null', car],
  ['D19', 'détaché, même quand le flocon a tenu', FI, 'd.coupes.some(c => c.flocon) ? DETOUR_REPRIS', 'd.coupes.length > 0 ? DETOUR_REPRIS', car],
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
const usage = () => { console.error('usage : node tools/sondes/mutations-t2b11.mjs <copie> [--json] [--seules=A1,D2,…] | <dépôt> --verifier [--json]'); process.exit(2); };
if (!ok || !existsSync(join(pos[0], 'src'))) usage();
const R = realpathSync(pos[0]), MOI = realpathSync(fileURLToPath(new URL('../..', import.meta.url)));
if (!opts.verifier && R === MOI) { console.error('mutations-t2b11 : le dépôt lui-même est refusé ; donner une copie jetable (git worktree add --detach …)'); process.exit(2); }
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
