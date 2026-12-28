// PLASMODE v2 — les mutations de la décision 163, points f à k (docs/v2/s1/lot-163b.md) : les vivres d'Azur comptés à son cœur (F,
// rivales/rivale.js), l'usure au contact (G), le flocon de plus et la barre de l'objectif (H), le lambeau éteint (I), ce qui a compté à la
// carte de fin (J), « Cœur affamé » (K). Sur le modèle de mutations-162.mjs.
//
// Usage : node tools/sondes/mutations-163b.mjs <copie> [--json] [--seules=F1,H2,…]
//         node tools/sondes/mutations-163b.mjs <dépôt> --verifier [--json]
//   <copie> : une copie jetable du dépôt (git worktree add --detach …) ; le dépôt de la sonde lui-même est refusé (code
//   2). Code 1 si un motif manque ou se répète, ou si une mutation survit.
import { readFileSync, writeFileSync, realpathSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { jugerEssais, verdictMutation, compileApres, avecCompilation } from './juger-mutation.mjs';

const RI = 'src/logique/rivales/rivale.js', CT = 'src/logique/contact.js', CO = 'src/logique/coups.js', CS = 'src/logique/corps.js', TA = 'src/logique/trame.js';
const VI = 'src/interface/vivres-azur.js', CP = 'src/interface/ce-qui-a-compte.js', HU = 'src/interface/hud.js', LE = 'src/interface/lentilles.js', RS = 'src/interface/ressenti.js';
const TR = 'src/interface/textes/ressenti.js', EV = 'src/interface/textes/eveil.js', FI = 'src/interface/textes/fins.js', PR = 'src/jeu/principal.js', PE = 'src/v2/peau.js', VE = 'src/interface/vue-ecran.js';
const vivres = ['tests/vivres-coeur-163.test.mjs'], usure = ['tests/usure-163.test.mjs'], barre = ['tests/vivres-azur-163.test.mjs'];
const lambeau = ['tests/lambeau-163.test.mjs'], compter = ['tests/compte-163.test.mjs'], mesurer = ['tests/compte-163.test.mjs', 'tests/coups-194.test.mjs'], faim = ['tests/coeur-faim-163.test.mjs'];
const MUTATIONS = [
  // (lot T3-1, décision 230 : motifs refaits, la mutation reste la même ; H9 : le panneau reçoit aussi versSortie)
  // [id, nom, fichier, motif, remplacement, essais]
  ['F1', 'le lambeau tranché compte encore dans ses vivres', RI, 'if (corps !== 0 && etiquettes[i] !== 0 && etiquettes[i] !== corps) continue;', '', vivres],
  ['F2', 'le mieux nourri de ses cœurs compte', RI, 'if (!vu || v < moins)', 'if (!vu || v > moins)', vivres],
  ['F3', 'le flocon où elle n\'a plus qu\'un lambeau reste le sien', RI, 'sousElle(monde, f, o, corps) > CONDUITE.bouchee', 'sousElle(monde, f, o, 0) > CONDUITE.bouchee', vivres],
  ['F4', 'sa faim compte ses lambeaux', RI, 'faim = reglee && affamee(org, vivresDe(monde, org, corps));', 'faim = reglee && affamee(org, vivresDe(monde, org, 0));', vivres],
  ['F5', 'la règle neuve dans tous les lieux', RI, 'monde.etatJ2.lieu.conduite === 1', 'true', vivres],
  ['F6', 'une cellule pas encore étiquetée ne compte plus dans ses vivres', RI, 'etiquettes[i] !== 0 && etiquettes[i] !== corps', 'etiquettes[i] !== corps', vivres],
  ['G1', 'toute mort au contact est une Morsure (forme d\'avant)', CT, 'return morsure === 1 ? CAUSES_RUPTURE.morsure : CAUSES_RUPTURE.usure;', 'return CAUSES_RUPTURE.morsure;', usure],
  ['G2', 'toute mort au contact est une usure', CT, 'return morsure === 1 ? CAUSES_RUPTURE.morsure : CAUSES_RUPTURE.usure;', 'return CAUSES_RUPTURE.usure;', usure],
  ['G3', 'la Morsure se cherche à 7 cellules', CT, 'export const MORSURE_PRES = 6;', 'export const MORSURE_PRES = 7;', usure],
  ['G4', 'la Morsure se cherche chez le joueur, pas chez la rivale', CT, 'for (let o = 2; o < O.length; o++) {\n    const I = O[o].etat.intentions;', 'for (let o = 1; o < 2; o++) {\n    const I = O[o].etat.intentions;', usure],
  ['G5', 'une Morsure sur une autre rivale est la cause', CT, 'I[a].type === TYPE_MORSURE && I[a].cible === 1 && dx', 'I[a].type === TYPE_MORSURE && dx', usure],
  ['G6', 'un Appel de la rivale est la cause', CT, 'I[a].type === TYPE_MORSURE && I[a].cible === 1 && dx', 'dx', usure],
  ['G7', 'l\'usure ne nomme plus la rivale', RS, 'cause === CAUSES_RUPTURE.usure ? soucheAutour(vue, c) : 0', '0', usure],
  ['G8', 'une Morsure à plus de 6 cellules à l\'ouest est la cause', CT, 'dx >= -MORSURE_PRES && ', '', usure],
  ['G9', 'une Morsure à plus de 6 cellules au nord est la cause', CT, ' && dy >= -MORSURE_PRES', '', usure],
  // (décision 253 d : H1 et H2 ôtées, la barre ne part plus de ses vivres ; elle montre les secondes tenues sur 6, B1 et B2 de mutations-t2b2.mjs)
  ['H3', 'son premier repas dit comme un flocon de plus', VI, 'if (neufs !== 0 && s.vus !== 0 &&', 'if (neufs !== 0 &&', barre],
  ['H4', 'un flocon repris écrit la ligne du carnet', VI, 'if ((neufs & ~s.vus) !== 0) s.autre = true;', 's.autre = true;', barre],   // (décision 244 ; avant : if (!s.retrouve))
  ['H5', 'le flocon d\'un autre cœur dit de plus', VI, 'if (neufs !== 0 && s.vus !== 0 && meme) {', 'if (neufs !== 0 && s.vus !== 0) {', barre],
  ['H6', 'le flocon de plus dit plus de 6 s', VI, 'export const DUREE_DE_PLUS = 60;', 'export const DUREE_DE_PLUS = 90;', barre],
  ['H7', 'le flocon de plus dit d\'un cœur pressé', VI, 'if (compte > 0 || s.flocons === 0) {', 'if (s.flocons === 0) {', barre],   // (motif refondu, décision 260 d)
  ['H8', 'la couleur d\'alerte tue', HU, "attribut(obCondition, 'data-alerte', p.alerte === true ? '1' : '0');", "attribut(obCondition, 'data-alerte', '0');", barre],
  // (motif refondu, T2b-4 : l'entrée du panneau porte aussi les signes ; forme d'avant : « placeLigne: null, suiviAzur }; »)
  ['H9', 'la page ne passe pas son suivi au panneau', PR, 'placeLigne: null, suiviAzur, signes: null, versSortie', 'placeLigne: null, signes: null, versSortie', barre],
  ['H10', 'le flocon repris puis reperdu encore dit', VI, '&& (s.montres & s.deplus) !== 0;', ';', barre],
  ['H11', 'une partie recommencée se souvient des flocons d\'avant', VI, 's.flocons = 0; s.vus = 0; s.deplus = 0;', 's.flocons = 0; s.deplus = 0;', barre],
  ['I1', 'le lambeau éteint dans tous les lieux', TA, 'if (az === null || monde.etatJ2.lieu.conduite !== 1) { v.coups.fill(-1); return; }\n', 'if (az !== null && org !== null) eteindreLambeaux(az.liste, az.n, monde.tDelie, org.revele, v.cellules);\n  if (az === null || monde.etatJ2.lieu.conduite !== 1) { v.coups.fill(-1); return; }\n', lambeau],
  ['I2', 'une cellule cachée du lambeau marquée', TA, 'tDelie[i] >= 0 && revele[i] === 1', 'tDelie[i] >= 0', lambeau],
  ['I3', 'son corps relié éteint aussi', TA, 'tDelie[i] >= 0 && revele[i] === 1', 'revele[i] === 1', lambeau],
  ['I4', 'les cellules du joueur éteintes à sa place', TA, 'eteindreLambeaux(az.liste, az.n,', 'eteindreLambeaux(org.liste, org.n,', lambeau],
  ['I5', 'le bord et les fils minces du lambeau restent vifs', PE, '    if (sat) this._eteindre(alive, sat, nl);\n', '', lambeau],
  ['I6', 'le bord de tout corps s\'éteint', PE, 'if (!(sat[i] < 0)) continue;', '', lambeau],
  ['I7', 'l\'anneau « Azur » se pose sur le lambeau éteint (forme d\'avant)', VE, 'const i = milieuDe(vue, org, true);', 'const i = milieuDe(vue, org, false);', lambeau],
  ['I8', 'le bord d\'un bras vivant d\'Azur s\'éteint avec le lambeau', PE, 'if (!nourrie) tc[4 * j + 2] = 0;', 'tc[4 * j + 2] = 0;', lambeau],
  ['I9', 'le bord du joueur s\'éteint avec le lambeau', PE, 'fo[4 * j] !== o || ', '', lambeau],
  ['I10', 'le joueur nourrit le bord du lambeau', PE, 'if (alive[q * W + p] === o && sat[q * W + p] >= 0)', 'if (alive[q * W + p] && sat[q * W + p] >= 0)', lambeau],
  // (décision 194 d : l'écran ne devine plus, dans une fenêtre de dix tics, ce qui est à toi ; la règle le mesure, src/logique/coups.js. Les motifs J1 à J4, J7, J12 à J14 et
  // J16 à J19 visaient cette fenêtre et ce qu'Azur pouvait manger pendant elle ; chacun vise la garde de la règle qui l'a remplacée)
  ['J1', 'le dernier coup au lieu du plus fort', CO, 'if (pris > C.fortS)', 'if (pris > 0)', mesurer],
  ['J2', 'une mort sans Morsure attribuée au joueur', CO, 'vise |= (cou[i] >> q) & 1;', 'vise |= 1;', mesurer],
  ['J3', 'ce qui lui reste à manger attribué à une coupe', CO, 'p = V[h] - r;', 'p = V[h];', mesurer],
  ['J4', 'une mort loin de la Morsure est à elle', CO, '(mordues & mordue[j]) === 0', 'mordues === 0', mesurer],
  ['J5', 'un flocon tenu qu\'elle ne vise pas', CP, '&& dx * dx + dy * dy <= rayon * rayon) s.vus', ') s.vus', compter],
  ['J6', 'la ligne dite d\'un autre lieu', FI, "parLaFaim = lieu === 'contact' && azur !== null", 'parLaFaim = azur !== null', compter],
  ['J7', 'une partie reprise d\'avant ce relevé se dit sans coupe', CO, 'C.coupes = -1; ', '', mesurer],
  ['J8', 'la page ne suit plus ce qui a compté', VE, 'suivreVivres(vue, s.vivres); suivreCompte(vue, s.compte);', 'suivreVivres(vue, s.vivres);', compter],
  ['J9', 'la marque dit « gagné sans couper ton corps » (forme d\'avant)', TR, "'sans coupe dans ton propre corps'", "'gagné sans couper ton corps'", compter],
  ['J10', 'la ligne dite d\'une victoire en pressant son cœur (forme d\'avant)', FI, 'azur.siege && (azur.compte.merci & CJ_CEDE) === 0 && (aMerci(choix, azur) ||', '(aMerci(choix, azur) ||', compter],   // (motif refondu, décision 260 d)
  ['J11', 'la ligne dite d\'Azur sans plus une cellule', FI, 'azur.siege && (azur.compte.merci & CJ_CEDE) === 0 && (aMerci(choix, azur) || (choix === \'coeurMort\' && azur.serie >= azur.pas));', 'azur.siege;', compter],   // (motif refondu, décision 260 d)
  ['J12', 'une coupe qui prend moins de 100 S tue (forme d\'avant)', CO, 'if (pris === 0) return 0;', 'if (pris < 100) return 0;', mesurer],
  ['J13', 'à deux cœurs, la coupe jugée au mieux nourri', CO, 'pris === 0 || r < reste', 'pris === 0 || r > reste', mesurer],
  ['J14', 'le coup reste le dernier quand elle a retrouvé de quoi manger', CO, 'if (vus > 0) { C.dernierGenre', 'if (false) { C.dernierGenre', mesurer],
  ['J15', 'une partie recommencée garde les flocons qu\'elle visait', CP, 's.merci = 0; s.vus = 0;', 's.merci = 0;', compter],   // (motif refondu, décision 260 d)
  ['J16', 'à ta merci, ce qu\'elle retrouve efface le coup', CO, 'M[a].attaquant === 1 && M[a].fin >= 0) return;', 'M[a].attaquant === 1 && M[a].fin >= 0) break;', mesurer],
  ['J17', 'une coupe sans effet comptée utile', CO, 'if (cellules > 0 && noter(monde, cible, paree ? GENRES_COUP.parade : GENRES_COUP.coupe) > 0) {', 'if (cellules > 0) { noter(monde, cible, paree ? GENRES_COUP.parade : GENRES_COUP.coupe);', mesurer],   // (motif refondu, décision 260 d)
  ['J18', 'un cœur provisoire compte', CO, 'h < cs.length && coeurCompte(cs, h) &&', 'h < cs.length &&', mesurer],
  ['J19', 'une coupe qui lui laisse à manger prend ses derniers S', CO, 'if (reste === 0) { C.dernierGenre', 'if (reste >= 0) { C.dernierGenre', mesurer],
  ['J20', 'un flocon pris une fois sa faim comptée a compté (forme d\'avant, la partie 286)', CP, 'if (auBout(vue.voies)) s.vises = s.vus; else suivreVises(vue, s);', 'suivreVises(vue, s); s.vises = s.vus;', compter],
  ['J21', 'pendant ta merci, ce qu\'elle vise compte encore', CP, 's.vises = s.vus; else suivreVises(vue, s);', 's.vises = s.vus; suivreVises(vue, s);', compter],
  ['J22', 'le compte est au bout un pas trop tôt', CP, 'V[VO_PRESSION] >= V[VO_PAS];', 'V[VO_PRESSION] >= V[VO_PAS] - 1;', compter],
  ['J23', 'une partie recommencée garde ce qui a compté dans la première', CP, 's.vus = 0; s.vises = 0;', 's.vus = 0;', compter],
  ['K1', '« Cœur affamé » malgré un Trésor', EV, '!(tresor >= 0.5) && !(surplus >= 0.5)', '!(surplus >= 0.5)', faim],
  ['K2', '« Cœur affamé » malgré un corps qui gagne', EV, '!(tresor >= 0.5) && !(surplus >= 0.5)', '!(tresor >= 0.5)', faim],
  ['K3', 'l\'étiquette au cœur ne lit ni l\'un ni l\'autre (forme d\'avant)', LE, ': affame ? TEXTE_FAIM : TEXTE_CHERCHE;', ': TEXTE_FAIM;', faim],
  ['K4', 'la feuille ne lit que le gain (forme d\'avant)', EV, 'faim >= 3 && aFaim(t, surplus)', 'faim >= 3 && !(rnd(surplus) > 0)', faim],
  ['K5', 'l\'étiquette reste sur le bouton qu\'elle couvre', LE, 'if (a > 0 && n === 0) glisser(f, eviter, camera.largeurEcran);', '', ['tests/lentilles.test.mjs', 'tests/coeur-155.test.mjs', 'tests/chevauchements-u1.test.mjs', ...faim]],
  ['K6', 'l\'étiquette sort de l\'écran', LE, 'f.x = x >= 0 && x < demi ? demi : x <= L && x > L - demi ? L - demi : x;', 'f.x = x;', faim],
  ['K7', 'l\'étiquette d\'un cœur hors de la vue collée au bord', LE, 'f.x = x >= 0 && x < demi ? demi :', 'f.x = x < demi ? demi :', faim],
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
const usage = () => { console.error('usage : node tools/sondes/mutations-163b.mjs <copie> [--json] [--seules=F1,H2,…] | <dépôt> --verifier [--json]'); process.exit(2); };
if (!ok || !existsSync(join(pos[0], 'src'))) usage();
const R = realpathSync(pos[0]), MOI = realpathSync(fileURLToPath(new URL('../..', import.meta.url)));
if (!opts.verifier && R === MOI) { console.error('mutations-163b : le dépôt lui-même est refusé ; donner une copie jetable (git worktree add --detach …)'); process.exit(2); }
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
