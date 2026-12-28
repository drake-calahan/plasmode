// PLASMODE v2 — les mutations du lot T3-5 (docs/v2/s1/lot-t3-5.md), sur le modèle de mutations-t33.mjs.
// T : un Tenir qui prend le sucre du cœur se nomme ; P : ce que [Garde Forte] promet, et quand elle se conseille ; B : le conseil mène à son bouton, et la feuille du cœur le porte ;
// R : [Rétracter] dit où va le sucre, et la boucle que le bras rendu fermait n'est pas rompue ; N : « Encore N pas » qui remonte dit de combien ; C : la décision 259, sous [Garde Forte] tes Tenir et ton cœur
// partagent, dans la règle et dans les mots ; D : la décision 261 (a), le dernier pas ; F : 261 (f), son cœur arrêté par un toucher ; W : 261 (b), où appeler son corps.
// Relevé : docs/v2/s1/releves/t35-mutations.jsonl.
//
// Usage : node tools/sondes/mutations-t35.mjs <copie> [--json] [--seules=T1,P2,…]
//         node tools/sondes/mutations-t35.mjs <dépôt> --verifier [--json]
//   <copie> : une copie jetable du dépôt ; le dépôt de la sonde lui-même est refusé (code 2). Code 1 si un motif manque ou se répète, ou si une mutation
//   survit.
import { readFileSync, writeFileSync, realpathSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { jugerEssais, verdictMutation, compileApres, avecCompilation } from './juger-mutation.mjs';

const AL = 'src/interface/allure.js', CD = 'src/interface/compte-dedale.js', HU = 'src/interface/hud.js', CT = 'src/interface/controle.js', A2 = 'src/interface/textes/acte2.js', FI = 'src/interface/textes/fins.js',
  OR = 'src/interface/textes/ordres.js', BO = 'src/interface/boucle.js', RE = 'src/interface/reperes.js', TR = 'src/logique/transport.js', verite = ['tests/verite-t35.test.mjs'], partage = ['tests/partage-t35.test.mjs'],
  CO = 'src/logique/coeur.js', VU = 'src/interface/vue-ecran.js', PP = 'src/interface/propositions.js', RC = 'src/interface/rencontres.js', pas = ['tests/dernier-pas-t35.test.mjs'], arret = ['tests/coeur-arret-t35.test.mjs'], attend = ['tests/coeur-attend-t35.test.mjs'];
const MUTATIONS = [
  // [id, nom, fichier, motif, remplacement, essais]
  // T : un Tenir se nomme
  ['T1', 'un Tenir posé, que rien ne sert, prend le sucre', AL, '=== TYPES_EPINGLE.tenir && vue.ordres[r * OR_LARGEUR + OR_SERVIE] > 0) n++;', '=== TYPES_EPINGLE.tenir) n++;', verite],
  ['T2', 'un Appel compte pour un Tenir', AL, 'vue.ordres[r * OR_LARGEUR + OR_ORDRE] === TYPES_EPINGLE.tenir && ', '', verite],
  ['T3', 'le Tenir passe avant le bras', AL, 'if (bras === tic) return ALLURES.bras;', '', verite],
  ['T4', 'plusieurs se disent comme un seul', AL, 'return n > 1 ? ALLURES.tenirs : ALLURES.tenir;', 'return ALLURES.tenir;', verite],
  ['T5', 'son bras arrivé cache le Tenir', AL, 'if (n > 0) return n > 1', 'if (n > 0 && bras < 0) return n > 1', verite],
  ['T6', 'la feuille du cœur ne le dit pas', A2, '(allure < 6 || allure > 8)', '(allure < 6)', verite],
  ['T7', 'la carte de fin ne le compte pas', CD, 'else if (a === A.tenir) c.parTenir += dt;', '', verite],
  ['T8', 'plusieurs Tenir ne comptent pas', CD, 'a = dite === A.tenirs ? A.tenir : dite,', 'a = dite,', verite],
  ['T9', 'ce qui a manqué : le bras, pas le Tenir', CD, 'c.parTenir > Math.max(c.parVide, c.parBras) ? \'tenir\' : ', '', verite],
  ['T10', 'la carte de fin perd la ligne des deux allures', FI, ' || m === \'tenir\' ? lent', ' ? lent', verite],
  ['T11', 'le geste se dit à toute heure', AL, 'o.leve = nomme && pas > LEVE_PAS && (o.leve || pointesTenir(vue) >= LEVE_POINTES);', 'o.leve = nomme;', verite],
  ['T12', 'le geste se dit à deux pas de la sortie', AL, 'nomme && pas > LEVE_PAS && (', 'nomme && (', verite],
  ['T13', 'dit, le geste s\'en va au pouls d\'après', AL, '(o.leve || pointesTenir(vue) >= LEVE_POINTES)', '(pointesTenir(vue) >= LEVE_POINTES)', verite],
  ['T14', 'cent pointes suffisent', AL, 'LEVE_POINTES = 300', 'LEVE_POINTES = 100', verite],
  ['T15', 'les pointes du plus gros Tenir, pas de tous', AL, 'n += Math.max(0, vue.ordres[r * OR_LARGEUR + OR_SERVIE]);', 'n = Math.max(n, vue.ordres[r * OR_LARGEUR + OR_SERVIE]);', verite],
  ['T16', 'l\'Objectif ne dit pas le geste', HU, 'allureDite(sortie.allure, sortie.leve === true)', 'allureDite(sortie.allure, false)', verite],
  ['T17', 'la feuille du cœur ne dit pas le geste', A2, 'allureDite(allure, leve)', 'allureDite(allure, false)', verite],
  ['T18', 'le geste reste quand aucun Tenir ne se nomme', AL, 'o.leve = nomme && pas', 'o.leve = (nomme || o.leve) && pas', verite],
  // P : la promesse de [Garde Forte], et quand elle se conseille
  ['P1', 'la promesse d\'un seul pouls', AL, 'Math.min(promis[0], promis[1], promis[2])', 'vue.tableauBord[TB_APERCU_GARDE]', verite],
  ['P2', 'sans jeu, le conseil clignote au bord de son seuil', AL, 'MARGE = 1;', 'MARGE = 0;', verite],
  ['P3', 'le jeu vaut aussi pour une promesse plus haute', AL, 'avant > 0 && avant <= PROMESSES[k][1]', 'avant > 0', verite],
  ['P4', 'une allure qu\'il a déjà', AL, 'if (faite < o.va) o.garde = faite;', 'o.garde = faite;', verite],
  ['P5', 'son allure crue avant trois pouls', AL, 'if (tic - ordre < RYTHME || tic - premier < RYTHME || n === 0) return;', 'if (n === 0) return;', verite],
  ['P6', 'moins de trois S, et elle promet encore', AL, '[5, 3], [3, 4]]', '[5, 3], [1, 4]]', verite],
  ['P7', 'huit S, et rien qu\'un pas toutes les 3 s', AL, '[[8, 2], [5, 3]', '[[9, 2], [5, 3]', verite],
  ['P8', 'le conseil sans promesse', HU, '|| !(sortie.garde > 0) ', '', verite],
  ['P9', 'conseillée quand elle est déjà tenue', HU, '|| gardeForte(vue) || (reglages', '|| (reglages', verite],
  ['P10', 'choisie, elle se conseille encore jusqu\'au prochain pouls', HU, ' || (reglages?.garde ?? -1) === RANGEES.garde[0]) return', ') return', verite],
  ['P11', 'un Trésor vide suffit, son chemin à faire', HU, '(lent && sortie.tenu) ?', 'lent ?', verite],
  ['P12', 'à un pas par seconde, elle se conseille encore', HU, 'a === ALLURES.court || a === ALLURES.tenir ||', 'a === ALLURES.court || a === ALLURES.vite || a === ALLURES.tenir ||', verite],
  ['P13', 'son bras arrivé, le prix se dit encore', HU, 'CONSEIL_SORTIE(sortie.garde, sortie.va, sortie.tenu ? 1 : 0)', 'CONSEIL_SORTIE(sortie.garde, sortie.va, 0)', verite],
  ['P14', 'l\'allure promise et celle d\'aujourd\'hui échangées', HU, 'CONSEIL_SORTIE(sortie.garde, sortie.va,', 'CONSEIL_SORTIE(sortie.va, sortie.garde,', verite],
  // B : le conseil mène à son bouton
  ['B1', 'toucher le conseil plie l\'Objectif', HU, 'obConseil.addEventListener(\'click\', ev => { if (ev && typeof ev.stopPropagation === \'function\') ev.stopPropagation(); const n', 'obConseil.addEventListener(\'click\', () => { const n', verite],   // (motif refondu, T3-6 : la ligne de la dernière minute mène à sa colonie)
  ['B2', 'il ne se touche pas', HU, ' else controle.bouton(\'conseilGarde\'); });', ' });', verite],
  ['B3', 'sans conseil, sa ligne reste', HU, 'montrer(obConseil, vu && !!p.conseil);', 'montrer(obConseil, vu);', verite],
  ['B4', 'le toucher deux fois referme le panneau', CT, 'if (feuille !== null && feuille.genre === \'pouls\') return true;', '', verite],
  ['B5', 'un aperçu en cours empêche le panneau', CT, 'return true;\n        if (fantome) annuler();\n        return boutonJ2(\'pouls\');', 'return true;\n        return boutonJ2(\'pouls\');', verite],
  ['B6', 'la Garde fermée, il ouvre le panneau', CT, 'if (!ouverte(\'garde\')) return false;\n        if (feuille', 'if (feuille', verite],
  ['B7', 'le bouton de la feuille du cœur choisit Moyenne', CT, 'choisirReglage(\'garde\', RANGEES.garde[0])', 'choisirReglage(\'garde\', RANGEES.garde[1])', verite],
  ['B8', 'il répond sans la feuille du cœur', CT, 'feuille !== null && feuille.genre === \'coeur\' && ouverte(\'garde\') && choisir', 'ouverte(\'garde\') && choisir', verite],
  ['B9', 'la Garde fermée, la feuille du cœur porte son bouton', HU, 'rang === 0 && ouverte(\'garde\') ? conseilSortie', 'rang === 0 ? conseilSortie', verite],
  ['B10', 'sous son verrou, le bouton n\'est pas grisé', HU, '...(tenue ? { inactif: true } : {}) }); if (tenue)', '}); if (tenue)', verite],
  ['B11', 'sous son verrou, sa cause se tait', HU, 'if (tenue) causes.push(causeBouton(nomGarde(0),', 'if (false) causes.push(causeBouton(nomGarde(0),', verite],
  ['B12', 'la feuille du cœur porte le bouton sans la phrase', A2, '...(conseil !== \'\' ? [conseil] : [])', '', verite],
  // R : un bras rétracté
  ['R1', 'où va le sucre ne se dit plus', OR, ' dans ton corps en 18 s`);', ' en 18 s`);', verite],
  ['R2', 'un seul S au pluriel', OR, 'Math.round(s) > 1 ? \'nent\' : \'t\'', 'Math.round(s) >= 0 ? \'nent\' : \'t\'', verite],
  ['R3', 'le bras que tu rends rompt ta boucle', BO, 'if (nb < 2 || nr === nm) return;', 'if (nb < 2) return;', verite],
  ['R4', 'une seule cellule rendue tait toute la brèche', BO, 'nr === nm) return;', 'nr > 0) return;', verite],
  ['R5', 'les cellules rendues ne sont pas retenues d\'une trame à l\'autre', BO, 'rendue[i] = (vue.porteeLame[i] & PL_RENDUE) !== 0 ? 1 : 0;', 'rendue[i] = 0;', verite],
  // N : « Encore N pas » qui remonte
  ['N1', 'il remonte sans le dire', RE, 'o.plus = o.pas - bas; monte = tic;', 'monte = tic;', verite],
  ['N2', 'un ou deux pas du même chemin se disent', RE, 'if (meme && o.pas <= dit + REMONTE) o.pas = dit; else', 'if (false) o.pas = dit; else', verite],
  ['N3', 'il le dit un seul pouls', RE, 'DE_PLUS = 180', 'DE_PLUS = 60', verite],
  ['N4', 'il le dit toujours', RE, 'tic - monte >= DE_PLUS || o.pas <= bas', 'o.pas <= bas', verite],
  ['N5', 'deux remontées : la seconde seule', RE, 'if (o.plus === 0) bas = dit; o.plus', 'bas = dit; o.plus', verite],
  ['N6', 'son chemin d\'avant revenu, il dit encore de plus', RE, ' || o.pas <= bas || dit - o.pas > REMONTE) o.plus = 0;', ') o.plus = 0;', verite],
  ['N7', 'une partie rejouée remonte', RE, 'if (tic < lu || dit < 0', 'if (dit < 0', verite],
  ['N8', 'plié, l\'Objectif ne le dit pas', HU, 'sortie.allure | 0, sortie.plus | 0);', 'sortie.allure | 0, 0);', verite],
  ['N9', 'ouvert, il ne le dit pas', HU, 'ETAPE_SORTIE(sortie.pas, sortie.plus | 0)', 'ETAPE_SORTIE(sortie.pas, 0)', verite],
  // C : la décision 259, la règle et ses mots
  ['C1', 'Tenir passe avant ton cœur, comme avant', TR, 'const phiE = T.phiEpingle, pins = org.etat.intentions, forte = P.phiCoeur[0] <= GARDE_FORTE;', 'const phiE = T.phiEpingle, pins = org.etat.intentions, forte = false;', partage],
  ['C2', 'à toute Garde', TR, 'forte = P.phiCoeur[0] <= GARDE_FORTE;', 'forte = true;', partage],
  ['C3', 'un Appel et une Route partagent aussi', TR, ' && pins[r - 1].type === TYPE_TENIR ? P.phiCoeur[0]', ' ? P.phiCoeur[0]', partage],
  ['C4', 'l\'épingle d\'à côté partage à sa place', TR, 'r > 0 && r <= pins.length && pins[r - 1].type', 'r >= 0 && r < pins.length && pins[r].type', partage],
  ['C5', 'servie au-dessus du seuil, elle prend comme avant, plus bas que lui', TR, 'pr = servie ? phiS :', 'pr = servie ? phiG :', partage],
  ['C6', '« ton cœur d\'abord », un Tenir posé', HU, 'k === 0 && poses > 0 ? PARTAGE_TENIR', 'false ? PARTAGE_TENIR', verite],
  ['C7', 'chaque Garde dit qu\'elle partage', HU, 'k === 0 && poses > 0 ? PARTAGE_TENIR', 'poses > 0 ? PARTAGE_TENIR', verite],
  ['C8', 'plusieurs Tenir se disent comme un seul', HU, 'PARTAGE_TENIR[poses > 1 ? 1 : 0]', 'PARTAGE_TENIR[0]', verite],
  ['C9', 'une Route posée se dit un Tenir', AL, '!== VIDE && vue.epingles[r * EP_LARGEUR + EP_TYPE] === TYPES_EPINGLE.tenir) n++;', '!== VIDE) n++;', verite],
  ['C10', 'sous [Garde Forte], un Tenir qui partage se nomme encore', AL, 'if (vue.tableauBord[TB_PHI_COEUR] <= RANGEES.garde[0]) return 0;', '', verite],
  // D : le dernier pas
  ['D1', 'le dernier pas : il attend, comme avant', CO, 'solDepuis(monde, org, t, X, dehorsDuCorps(monde, org, c, t, X))', 'solDepuis(monde, org, t, X)', pas],
  ['D2', 'dans un lieu sans sortie aussi', CO, 'if (!o || o.type !== \'sortie\') return -1;', 'if (!o || !o.zone) return -1;', pas],
  ['D3', 'un autre de ses cœurs aussi', CO, 'H === null || H.cellule !== c || ', 'H === null || ', pas],
  ['D4', 'envoyé dedans, il va dehors', CO, '!horsDe(monde, t, z) || horsDe(monde, c, z)', 'horsDe(monde, c, z)', pas],
  ['D5', 'déjà dehors, il change de cellule', CO, '!horsDe(monde, t, z) || horsDe(monde, c, z)) return -1;', '!horsDe(monde, t, z)) return -1;', pas],
  ['D6', 'la cellule dehors la plus loin de lui', CO, '(b < 0 || dist[i] < dist[b] || (dist', '(b < 0 || dist[i] > dist[b] || (dist', pas],
  ['D7', 'à égalité, la dernière', CO, '(dist[i] === dist[b] && i < b)) && horsDe(monde, i, z)', '(dist[i] === dist[b] && i > b)) && horsDe(monde, i, z)', pas],
  ['D8', 'une part coupée de lui compte', CO, 'if (X.gen[i] === X.g && (b < 0 || dist[i]', 'if ((b < 0 || dist[i]', pas],
  ['D9', 'sur le bord, c\'est déjà dehors', CO, 'return dx * dx + dy * dy > z.rayon * z.rayon;', 'return dx * dx + dy * dy >= (z.rayon - 1) * (z.rayon - 1);', pas],
  ['D10', 'son trajet s\'arrête à la première cellule trouvée par le sol', CO, 'if (vers >= 0 ? i === vers : X.gen', 'if (X.gen', pas],
  // F : son cœur arrêté par un toucher
  ['F1', 'l\'aperçu dit « il y est déjà »', A2, 'enRoute ? \'il s\\\'arrête ici, son ordre s\\\'efface\' : ', '', arret],
  ['F2', 'il dit qu\'il s\'arrête, sans un ordre', A2, 'enRoute: ordre > 0 }', 'enRoute: true }', arret],
  ['F3', 'arrêté, rien ne le dit', CT, 'else if (c.type === \'deplacerCoeur\') arrete = arretDe(c);', '', arret],
  ['F4', 'toucher une autre case l\'arrête aussi', CT, ' || vue.coeurs[h + CO_X] !== c.x || vue.coeurs[h + CO_Y] !== c.y ? null', ' ? null', arret],
  ['F5', 'sans un ordre, il s\'arrête quand même', CT, 'T === undefined || T[t + TJ_ETAT] === 0 || vue', 'T === undefined || vue', arret],
  ['F6', '[Repartir] l\'envoie où il est', CT, 'x: arrete.vers.x, y: arrete.vers.y }', 'x: arrete.x, y: arrete.y }', arret],
  ['F7', '[Repartir] pour un cœur mort', CT, '|| !(vue.coeurs[arrete.coeur * CO_LARGEUR + CO_X] >= 0)) return false;', ') return false;', arret],
  ['F8', 'la ligne se dit avant que l\'ordre soit effacé', PP, '|| T[a.coeur * TJ_LARGEUR + TJ_ETAT] !== 0) return null;', ') return null;', arret],
  ['F9', 'il a quitté sa case, et la ligne reste', PP, 'return vue.coeurs[a.coeur * CO_LARGEUR + CO_X] === a.x && vue.coeurs[a.coeur * CO_LARGEUR + CO_Y] === a.y ? a : null;', 'return a;', arret],
  ['F10', 'la ligne attend son tour', PP, 'else if (tient[ARRETE] > 0 && !finie(ARRETE)) k = ARRETE;', '', arret],
  ['F11', 'une fois par lieu', PP, 'cause: causeArrete, revient: 1,', 'cause: causeArrete,', arret],
  ['F12', 'l\'écran ne le sait pas', CT, 'jusquici, arrete, pioche:', 'jusquici, pioche:', arret],
  ['F13', 'au portrait, « Aucun Appel » s\'écrit sur la ligne', HU, 'if (d.portrait && (m.bulle !== null || e.fantome)) m.etatCorps = null;', 'if (d.portrait && e.fantome) m.etatCorps = null;', arret],
  ['F14', 'au portrait, « Aucun Appel » s\'écrit sur l\'aperçu', HU, 'if (d.portrait && (m.bulle !== null || e.fantome)) m.etatCorps = null;', 'if (d.portrait && m.bulle !== null) m.etatCorps = null;', arret],
  ['F15', 'plus large aussi, il se tait', HU, 'if (d.portrait && (m.bulle !== null || e.fantome)) m.etatCorps = null;', 'if (m.bulle !== null || e.fantome) m.etatCorps = null;', arret],
  // W : où appeler son corps
  ['W1', 'là où il va, si loin que ce soit', VU, 'Math.min(APPEL_LOIN, T[t + TJ_AU_DELA], TJ_CHEMIN)', 'Math.min(T[t + TJ_AU_DELA], TJ_CHEMIN)', attend],
  ['W2', 'douze pas, même au-delà de l\'endroit demandé', VU, 'Math.min(APPEL_LOIN, T[t + TJ_AU_DELA], TJ_CHEMIN)', 'APPEL_LOIN', attend],
  ['W3', 'sans un Appel libre', VU, ' || !(vue.jetons[JE_LIBRES] > 0) || coeurCoupe', ' || coeurCoupe', attend],
  ['W4', 'coupé de son corps', VU, ' || coeurCoupe(vue, r) !== 0) return null;', ') return null;', attend],
  ['W5', 'il va encore', VU, 'if (!coeurAttendCorps(vue, r) || !(vue.jetons', 'if (!(vue.jetons', attend],
  ['W6', 'un ordre y tire déjà', VU, 'if (pres(E[b + EP_X], E[b + EP_Y])) return null;', '', attend],
  ['W7', 'une Morsure ferait venir ton corps', VU, ' || E[b + EP_TYPE] === TYPE_MORSURE) continue;', ') continue;', attend],
  ['W8', 'une Route qui y passe ne compte pas', VU, 'if (E[b + EP_TYPE] === TYPES_EPINGLE.route) for (let j = 0; j', 'if (false) for (let j = 0; j', attend],
  ['W9', 'à six cases, ton corps y vient déjà', VU, 'APPEL_PRES = 5', 'APPEL_PRES = 6', attend],
  ['W10', 'une case qu\'une rivale tient', VU, 'n <= 0 || vue.proprio[y * vue.W + x] !== PROPRIO_LIBRE', 'n <= 0', attend],
  ['W11', 'dès qu\'il attend', PP, 'tient: 60 / PAS_PROPOSITION, lache: 1', 'tient: 1, lache: 1', attend],
  ['W12', 'une fois par lieu', PP, 'cause: appelerIci, revient: REVIENT_ATTEND,', 'cause: appelerIci,', attend],
  ['W13', '[Appel ici] ne pose rien', CT, 'appel(cibleAppel(vue, c.x + 0.5, c.y + 0.5, camera.echelle, 0)); return true;', 'return true;', attend],
  ['W14', 'la ligne d\'avant se redit après elle', RC, ', attend: [\'coeur.attend\'] }', ' }', attend],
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
const usage = () => { console.error('usage : node tools/sondes/mutations-t35.mjs <copie> [--json] [--seules=T1,P2,…] | <dépôt> --verifier [--json]'); process.exit(2); };
if (!ok || !existsSync(join(pos[0], 'src'))) usage();
const R = realpathSync(pos[0]), MOI = realpathSync(fileURLToPath(new URL('../..', import.meta.url)));
if (!opts.verifier && R === MOI) { console.error('mutations-t35 : le dépôt lui-même est refusé ; donner une copie jetable (git worktree add --detach …)'); process.exit(2); }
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
