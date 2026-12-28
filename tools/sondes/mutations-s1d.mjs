// PLASMODE v2 — les mutations du lot S1-1d (sprint S1, paire D : docs/v2/s1/SPEC.md § 2.11, § 3.2 à § 3.5 et § 4.3 ;
// docs/v2/s1/lot-s1-1d.md), versées au dépôt par les décisions 78 (f) et 86 (j) du cahier du J3, sur le modèle de
// mutations-s1c.mjs : celles que le § 4.3 nomme pour la paire D (B1, une bulle qui laisse passer le clic ; M1, le décompte du
// scalpel avant l'annonce), et d'autres du lot : les gestes (G), les coups subis (X), la Menace (M), le P (P), l'écran (E),
// les corrections après la contre-épreuve (C).
//
// Usage : node tools/sondes/mutations-s1d.mjs <copie> [--json] [--seules=B1,M1,…]
//         node tools/sondes/mutations-s1d.mjs <dépôt> --verifier [--json]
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

const CT = 'src/interface/controle.js', GE = 'src/interface/gestes.js', RE = 'src/interface/ressenti.js', HU = 'src/interface/hud.js', VE = 'src/interface/vue-ecran.js';
const TR = 'src/interface/textes/ressenti.js', EJ = 'src/interface/ecran-j2.js', CA = 'src/interface/carnet.js', RC = 'src/interface/rencontres.js', EC = 'src/interface/ecoute.js';
const essai = (motif, fichier) => [`--test-name-pattern=${motif}`, fichier];
const gestes = ['tests/gestes-s1.test.mjs'], ressenti = ['tests/ressenti-s1.test.mjs'], fenetre = ['tests/fenetre-s1.test.mjs'];
const MUTATIONS = [
  // [id, nom, fichier, motif, remplacement, essais]
  // § 3.2, les gestes
  // (B1 renversée à S1-2c2, décision 164 h : la bulle laisse passer le toucher, sa croix seule le prend. Forme d'avant : « une bulle qui laisse passer le clic », auto rendu à none)
  ['B1', 'une bulle qui prend le toucher donné à la carte', HU, 'rgba(0, 0, 0, 0.6); pointer-events: none; z-index: 3; }', 'rgba(0, 0, 0, 0.6); pointer-events: auto; z-index: 3; }', gestes],
  ['G1', 'le glisser gauche de la souris bouge la vue', GE, "} else if (videSansVue && contact.genre === 'souris') {", '} else if (false) {', gestes],
  ['G2', 'un glisser parti à côté du corps ne dit rien', CT, "else dire(vue === null ? 'ouverture' : 'depart'); }", '}', gestes],
  ['G3', 'un glisser vers un mur ne dit rien', CT, "dire(proprioSous(cx, cy) === PROPRIO_MUR ? 'mur' : 'dehors');", '', gestes],
  ['G4', 'Tab gardée quand une feuille est ouverte', CT, 'return lettres && vue !== null && feuille === null && question === null && loupe === null && fantome === null && pioche === null && epingleVoisine(0, 1) !== 0;', 'return vue !== null;', gestes],
  ['G5', 'Maj et Tab vont dans le même sens que Tab', CT, 'parcourir(maj ? -1 : 1);', 'parcourir(1);', gestes],
  ['G6', 'un refus sans organisme tu', CT, 'if (!RAISONS_ORGANISME.includes(raison) && reponseAttendue(a1, v.tic)) {', 'if (false) {', gestes],
  ['G7', 'la Morsure ne reprend pas au jeton rendu', CT, '    rendreMorsure(v);\n', '', gestes],
  ['G8', 'un ordre soumis ne se voit qu\'au tic suivant', CT, 'attendus = [...attendus, o];', 'attendus = [o];', gestes],
  ['G9', 'le mot « Azur » n\'est plus une cible', CT, 'if (j2 && surAzur(sx, sy, false)) return effet(choisirAzur);', '', gestes],   // (motif refondu, décisions 163 c et 211 a ; forme d'avant : « if (j2 && azurToile !== null) { »)
  ['G10', 'deux touchers sur une épingle ferment sa feuille', CT, 'instant - d.t <= DOUBLE_TOUCHER &&', 'instant - d.t < 0 &&', gestes],
  ['G11', 'Maj ralentit encore', GE, "KeyB: 'lent',", "KeyB: 'lent', ShiftLeft: 'lent',", gestes],
  ['G12', 'le cran de la Retenue attend la trame', HU, 'tenu: k === (feuille.cranChoisi ?? l.cran) };', 'tenu: k === l.cran };', ['tests/gestes-acte2.test.mjs']],
  ['G13', 'la réponse d\'un geste raté sans place au portrait des panneaux', HU, ': d.panneaux ? hautAuPortrait(P, h, pris) : d.alerte', ': d.alerte', fenetre],
  // S1-03, les coups subis
  // (motif refondu, décision 205 e ; forme d'avant : « if (delie && t - ticRupture > APPARIEMENT) { »)
  ['X1', 'une séparation sans mort reste muette', RE, 'if (delie >= ROMPU_MIN && t - ticRupture > APPARIEMENT) separe(vue, delie);', '', ressenti],
  ['X2', 'une séparation dite en plus de sa rupture', RE, 'export const APPARIEMENT = 10;', 'export const APPARIEMENT = 0;', ressenti],
  ['X3', 'Azur morte ne se dit pas', RE, "annonces.push({ cle: 'rivaleMorte', texte: ligneRivaleMorte(v.souche), grave: true, tient: () => modele.ruptures.includes(croix) });", '', ressenti],
  ['X4', 'Azur dite morte dès que sa voie est à zéro', RE, 'vue.voies[VO_RESTE] === 0 && !(S[b + SO_CELLULES] > 0)', 'vue.voies[VO_RESTE] === 0', ressenti],
  // (motif refondu, décision 155 c ; forme d'avant : « k <= FAIM_MORTELLE && !repuEn(vue, x, y) », mis à « k <= FAIM_MORTELLE »)
  ['X5', 'un cœur repu dit affamé', RE, 'C[b + CO_X] < 0 || (C[b + CO_REPU] & 1) === 1 ? null', 'C[b + CO_X] < 0 ? null', ressenti],
  ['X6', 'une épingle sans service en trait plein', RE, 'const servie = O[b + OR_SERVIE] > 0,', 'const servie = true,', ressenti],
  ['X7', 'une cellule à toi dite à elle', RE, 'soi = P[mieux] === JOUEUR, reste = ', 'soi = P[mieux] !== JOUEUR, reste = ', ressenti],   // (155 e : une étiquette par combat ; avant, dans `texte: tombe(K[mieux], soi)`)
  ['X8', 'une annonce attend la fin de la ligne du carnet', CA, 'ligne: () => courante ?? c.ligne(),', 'ligne: () => c.ligne() ?? courante,', ressenti],
  ['X9', 'le compte des cellules tenues dépasse le seuil', RE, 'serviceTenues(Math.min(O[b + OR_TENUES], O[b + OR_SEUIL]), ', 'serviceTenues(O[b + OR_TENUES], ', ressenti],
  // § 2.11 et § 3.3 point 9, la Menace
  ['M1', 'le décompte du scalpel avant l\'annonce', HU, 'const t = titreScalpelPossible(Math.round(a.effet / 10) * 10);', 'const t = titreScalpelPossible(a.effet - vue.tic);', ressenti],
  ['M2', 'le sort d\'une rivale sort de la Menace', HU, 'const s = sorts[k], reste = s.tEffet - vue.tic;', 'const s = sorts[k], reste = 0;', ressenti],
  // S1-06, le P
  ['P1', 'le P stocké arrondi vers le haut au bandeau', HU, 'ec.stockP = aP ? STOCK_P(Math.floor(', 'ec.stockP = aP ? STOCK_P(Math.ceil(', ressenti],
  ['P2', 'les petites pertes de P tues', HU, 'aP && Math.abs(G[BP_POURRI_P]) > 0 ?', 'aP && Math.abs(G[BP_POURRI_P]) >= 0.5 ?', ressenti],
  ['P3', 'le portrait sans P stocké', HU, 'if (portrait && K === 2 && places.menaceEtage != null && eco !== null && eco.stockP !== null) {', 'if (false) {', ressenti],
  ['P4', 'la carte de fin sans P stocké', EJ, 'if (Number.isFinite(carte.stockP) && (stock === null || !JUGEES.has(carte.cause))) phrases.push(ligneStockFin(carte.stockP));', '', ressenti],   // (motif refondu, T3-6 : une cause de la dernière minute dit déjà le stock)
  // § 3.4 et § 3.5, les textes et la place
  ['E1', '« ronde » de retour dans les faits des marques', TR, 'organe actif 3:00 de suite', 'organe actif toute une ronde', essai('S1-07 : carmin', 'tests/ecran-s1.test.mjs')],
  ['E2', 'une cellule d\'Azur dite « de ton corps »', HU, 'return org > 0 && org !== JOUEUR ? MOTS_AUTRE', 'return false ? MOTS_AUTRE', ressenti],
  ['E3', 'la ligne du carnet reste sur une épingle', HU, 'for (let k = 0; k < T.n; k++) if (sousLigne(', 'for (let k = 0; k < T.n; k++) if (false && sousLigne(', ressenti],   // (S1-2c1 : chaque jalon d'une Route aussi)
  ['E4', 'deux sites collés, deux étiquettes', RE, 'SITES_JOINTS = 3;', 'SITES_JOINTS = -1;', ressenti],
  ['E5', 'la bulle se pose sur [Carnet]', HU, "'pouls', 'lame', 'barre', 'carnetPage']", "'pouls', 'lame', 'barre']", fenetre],
  ['E6', 'la bulle et la ligne du carnet disent la même phrase', RC, 'REDITES[bulle.id].includes(ligne.id)', 'false', fenetre],
  ['E7', 'le cran choisi attend la trame', HU, "return k >= 0 ? k : proche(RANGEES[p], v); };", 'return proche(RANGEES[p], v); };', ressenti],
  ['E8', 'le bouton focalisé perd Entrée', EC, "|| (e.code === 'Enter' && !!e.target && e.target.tagName === 'BUTTON')", '', ['tests/ecoute.test.mjs']],
  ['E9', 'au portrait de l\'acte I, l\'étiquette de l\'objectif sous la ligne du carnet', 'src/interface/lentilles.js', 'cederAuCarnet(sortie.objectif, carnet); if (sousPlace', 'if (sousPlace', fenetre],
  ['E10', 'la bulle sur l\'aperçu d\'un acte', HU, 'z.liste[0] = fantome ? z.fantome : null;', 'z.liste[0] = null;', fenetre],
  ['E11', 'la bulle sous la réponse d\'un geste', HU, 'z.liste[1] = refus !== null ? z.refus : null;', 'z.liste[1] = null;', fenetre],
  // les corrections après la contre-épreuve (contre-s1-1d.md) ; C1 à C12 : les douze qui survivaient (Y4 à Y6, Y19, Y8 à Y12, Y16, Y18, Y20)
  ['C1', 'une partie neuve garde les silences de l\'autre', RE, 'silences.clear(); ', '', ressenti],
  ['C2', 'une partie neuve garde les croix de l\'autre', RE, 'modele.ruptures.length = 0; ', '', ressenti],
  ['C3', 'une partie neuve garde les marques de l\'autre', RE, 'modele.marques.length = 0; ', '', ressenti],
  ['C4', 'l\'étape de La lampe reste cochée quand le tic recule', HU, 'p.cacheTrouve === undefined || vue.tic < p.cacheTic', 'p.cacheTrouve === undefined', ressenti],
  ['C5', 'un refus de réglage garde le cran choisi', CT, 'if (a1 === COMMANDES.regler) reglages = reglagesTenus;', '', gestes],
  ['C6', 'le relais du cœur d\'une rivale dit au joueur', RE, 'type === EVENEMENTS.coeurSuccede && a3 === JOUEUR', 'type === EVENEMENTS.coeurSuccede', ressenti],
  ['C7', 'l\'épingle usée d\'une rivale dite au joueur', RE, 'type === EVENEMENTS.morsureUsee) && a2 === JOUEUR && a3 >= 0', 'type === EVENEMENTS.morsureUsee) && a3 >= 0', ressenti],
  ['C8', 'la rupture d\'une rivale dite au joueur', RE, 'type === EVENEMENTS.rupture && a1 === JOUEUR', 'type === EVENEMENTS.rupture', ressenti],
  ['C9', 'la séparation d\'une rivale dite au joueur', RE, 'type === EVENEMENTS.delie && a1 === JOUEUR', 'type === EVENEMENTS.delie', ressenti],
  ['C10', 'le carnet lit les annonces avant la trame', RE, '  ressenti.trame(vue);\n  for (const a of ressenti.annonces()) carnet.annoncer(a, temps);\n', '  for (const a of ressenti.annonces()) carnet.annoncer(a, temps);\n  ressenti.trame(vue);\n', ressenti],
  ['C11', 'Échap ne lâche plus une Morsure due', CT, 'else if (morsureDue) { reprendre(morsureDue.leve); morsureDue = null; message = null; }', '', gestes],
  ['C12', 'un sort gardé un tic de trop', RE, 'modele.sorts[0].tEffet <= vue.tic', 'modele.sorts[0].tEffet < vue.tic', ressenti],
  // D1 et D2, le panneau Pouls
  ['C13', 'le panneau Pouls dans une feuille trop basse au portrait de l\'acte II', HU, 'if (h <= f.h) return f;', 'return f;', fenetre],
  ['C14', 'au portrait, rien ne dit le cran en cours ni son verrou', EJ, 'if (d.portrait && k === 0 && R.etat) {', 'if (false) {', fenetre],
  ['C15', 'le panneau Pouls monté sur la Menace descendue', EJ, 'if (y === pp.y) return pp;', 'return pp;', fenetre],
  ['C16', 'la réponse d\'un geste sous l\'Économie élargie', HU, 'Math.max(E.l, economie)', 'E.l', fenetre],
  ['C17', 'une quatrième ligne dans le cran de Curiosité verrouillé', EJ, 'cr.effet && cr.court ? cr.court : cr.detail', 'cr.detail', fenetre],
  ['C18', 'le refus et le carnet sous le panneau Pouls monté du portrait', HU, "d.portrait && pouls !== null && pouls.place !== d.places.feuille", 'false', fenetre],
  ['C19', 'le panneau monté du portrait sur la menace du bas', HU, 'o.y = haut;\n    return o;', 'o.y += 0;\n    return o;', fenetre],
  // m1, m2, m4
  ['C20', '« il faut 5 S » à Carmin et au Dédale', 'src/jeu/page.js', ': POUSSEE.tresorMin);', ': 5);', gestes],
  ['C21', 'un cran verrouillé se montre accepté jusqu\'à la trame', CT, 'if (verrouille(p)) {', 'if (false) {', gestes],
  ['C22', 'le verrou d\'un réglage dit des trois', HU, 'const fin = verrous ? verrous[p] : T[TB_VERROU];', 'const fin = T[TB_VERROU];', gestes],
  ['C23', 'un réglage peut-être libre refusé sans la règle', CT, 'verrous[p] !== finCommune && verrous[p]', 'verrous[p]', gestes],
  ['C24', 'une Morsure due attend derrière une feuille', CT, 'if (pioche || fantome || question || feuille) { morsureDue', 'if (pioche || fantome || question || feuille) return; if (false) { morsureDue', gestes],
  ['C25', 'une Morsure due sans borne', CT, 'ATTENTE_MORSURE = 120;', 'ATTENTE_MORSURE = Infinity;', gestes],
  ['C26', 'le message d\'une Morsure due perdu au premier bouton', CT, ": morsureDue ? { cle: morsureDue.droit ? 'morsureDeplacee' : 'morsureDue' } : appelsDus", ': appelsDus', gestes],   // (motif refondu, décision 211-4)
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
const usage = () => { console.error('usage : node tools/sondes/mutations-s1d.mjs <copie> [--json] [--seules=B1,M1,…] | <dépôt> --verifier [--json]'); process.exit(2); };
if (!ok || !existsSync(join(pos[0], 'src'))) usage();
const R = realpathSync(pos[0]), MOI = realpathSync(fileURLToPath(new URL('../..', import.meta.url)));
if (!opts.verifier && R === MOI) { console.error('mutations-s1d : le dépôt lui-même est refusé ; donner une copie jetable (git worktree add --detach …)'); process.exit(2); }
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
