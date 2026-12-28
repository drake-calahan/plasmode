// PLASMODE v2 — les mutations du lot T2b-13 (décisions 232 d et 233 du cahier du J3, § 0.114 et 0.115 ; docs/v2/s1/lot-t2b-13.md), sur le modèle de mutations-t2b4.mjs.
// E : l'ordre d'Azur, ton épingle en bleu ; X : une seule croix ; C : un cœur d'Azur, vu, second, ou vu plus tôt ; R : le cercle en tirets, son départ seul ; P : « Son cœur n'est pas en vue » ; L : la page « Les signes » ; U : un bras qui s'use, ou dont la voie est barrée (233 a) ; J : le juge des vérités (233 b) ; N : deux noms de structure à la fois (204-1).
// Relevé : docs/v2/s1/releves/t2b13-mutations.jsonl.
//
// Usage : node tools/sondes/mutations-t2b13.mjs <copie> [--json] [--seules=E1,X2,…]
//         node tools/sondes/mutations-t2b13.mjs <dépôt> --verifier [--json]
//   <copie> : une copie jetable du dépôt ; le dépôt de la sonde lui-même est refusé (code 2). Code 1 si un motif manque ou se répète, ou si une mutation
//   survit.
import { readFileSync, writeFileSync, realpathSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { jugerEssais, verdictMutation, compileApres, avecCompilation } from './juger-mutation.mjs';

const DE = 'src/interface/dessins-signes.js', SI = 'src/interface/signes.js', RE = 'src/interface/ressenti.js', LE = 'src/interface/lentilles.js', CP = 'src/interface/coeur-perdu.js', VU = 'src/interface/vue-ecran.js';
const TS = 'src/interface/textes/signes.js', A1 = 'src/interface/textes/acte1.js', HU = 'src/interface/hud.js', VA = 'src/interface/vivres-azur.js', PR = 'src/interface/premieres.js', LS = 'src/interface/legende-signes.js', PJ = 'src/jeu/principal.js', AR = 'src/interface/arret.js', VE = 'tools/sondes/verites-204.mjs', NO = 'src/interface/noms-carte.js';
const signes = ['tests/signes-azur-232.test.mjs'], coeur = ['tests/coeur-azur-232.test.mjs'], usure = ['tests/usure-233.test.mjs'], arret = [...usure, 'tests/arret-183.test.mjs'], noms = ['tests/noms-228.test.mjs'];

const MUTATIONS = [
  ['E1', 'sa tête est plus petite que la tienne', DE, 'RAYON = RAYON_TETE / DEMI_EPINGLE', 'RAYON = 0.7 * RAYON_TETE / DEMI_EPINGLE', signes],
  ['E2', 'sa tête est plus basse', DE, 'TETE = 1 - TETE_EPINGLE / DEMI_EPINGLE', 'TETE = 1 - 0.7 * TETE_EPINGLE / DEMI_EPINGLE', signes],
  ['E3', 'sa pointe n\'est pas sur la case', DE, 'epingle(c) { c.moveTo(0, 1);', 'epingle(c) { c.moveTo(0, 0.6);', signes],
  ['E4', 'elle n\'a pas de bord sombre', DE, 'haut); ctx.strokeStyle = NOIR; ctx.lineWidth = 5 * e; ctx.stroke(); ctx.fillStyle = couleur;', 'haut); ctx.fillStyle = couleur;', signes],
  ['E5', 'elle n\'a pas de losange dans la tête', DE, '  forme(ctx, \'oeil\', x, y, haut); ctx.fillStyle = NOIR; ctx.fill();\n', '', signes],
  ['E6', 'ce losange est de sa couleur, donc invisible', DE, 'forme(ctx, \'oeil\', x, y, haut); ctx.fillStyle = NOIR;', 'forme(ctx, \'oeil\', x, y, haut); ctx.fillStyle = couleur;', signes],
  ['E7', 'elle a la tête en bas (238 c ; avant : sous la tienne, sa pointe est en bas)', DE, 'ctx.scale(haut / 2, haut / 2)', 'ctx.scale(haut / 2, -haut / 2)', signes],
  ['E8', 'elle est plus haute que la tienne', SI, 'HAUT_ORDRE = SOMMET_EPINGLE', 'HAUT_ORDRE = 22', signes],
  ['E9', 'elle grandit avec l\'écran, pas la tienne', SI, 'o.h = HAUT_ORDRE;', 'o.h = HAUT_ORDRE * e;', signes],
  ['E10', 'sa place est plus étroite que sa tête', SI, 'LARGE_ORDRE = 2 * RAYON_TETE', 'LARGE_ORDRE = 0.5 * RAYON_TETE', signes],
  ['X1', 'la croix d\'une rupture est rouge', RE, 'croix(ctx, o.x, o.y, 7 * e, COULEURS.use, 3 * e); }', 'croix(ctx, o.x, o.y, 7 * e, COULEURS.alerte, 3 * e); }', signes],
  ['X2', 'elle se trace sur celle d\'un bras coupé', RE, 'if (doublee(s, k, 2 * DEMI_CROIX * e)) continue; ', '', signes],
  ['X3', 'celle d\'un bras coupé, au loin, l\'efface', RE, 'if (q.coupe && Math.abs(q.xc - o.x) < d && Math.abs(q.yc - o.y) < d) return true;', 'if (q.coupe) return true;', signes],
  ['X4', 'tout trait, même d\'un bras entier, l\'efface', RE, 'if (q.coupe && Math.abs(q.xc', 'if (Math.abs(q.xc', signes],
  ['X5', 'deux ruptures qui se touchent font deux croix', RE, '&& !doublee(s, j, d)) return true;', '&& false) return true;', signes],
  ['X6', 'une croix qui ne se trace pas en efface une autre', RE, '&& !doublee(s, j, d)) return true;', ') return true;', signes],
  ['X7', 'deux croix à la même hauteur n\'en font qu\'une', RE, 'if (Math.abs(q.x - o.x) < d && Math.abs(q.y - o.y) < d && !doublee', 'if (Math.abs(q.y - o.y) < d && !doublee', signes],
  ['X8', 'deux croix l\'une au-dessus de l\'autre n\'en font qu\'une', RE, 'if (Math.abs(q.x - o.x) < d && Math.abs(q.y - o.y) < d && !doublee', 'if (Math.abs(q.x - o.x) < d && !doublee', signes],
  ['X9', 'la distance ne suit pas l\'échelle de l\'écran', RE, 'doublee(s, k, 2 * DEMI_CROIX * e)', 'doublee(s, k, DEMI_CROIX)', signes],
  ['C1', 'un second cœur d\'elle est creux', SI, 'demander(\'secondAzur\', cle, \'coeur\', x, y)', 'demander(\'secondAzur\', cle, \'creux\', x, y)', coeur],
  ['C2', 'au toucher, un second cœur se dit le premier', SI, '|| soucheMontree(vue); return o.rang === 1 ? ', '|| soucheMontree(vue); return o.rang < 2 ? ', coeur],   // (motif refondu, décision 258 a : la rivale montrée ; avant, Azur)
  ['C3', 'son vrai cœur mort, celui qui compte se dit second', SI, 'q.compte ? 1 : 0, q.org); }', '0, q.org); }', [...coeur, 'tests/seconds-signes-204.test.mjs']],
  ['C4', 'il se dit second sans l\'être, à la première fois', SI, 'o.genre === \'secondAzur\' && o.rang === 0 ? SECOND_AZUR', 'o.genre === \'secondAzur\' ? SECOND_AZUR', [...coeur, 'tests/seconds-signes-204.test.mjs']],
  ['C5', 'né hors de ta vue, il n\'a pas de signe', SI, 'if (q.fin === \'ne\') secondIci(CLE_SECOND + q.y * vue.W + q.x, q.x, q.y, 0, q.org);', '', [...coeur, 'tests/seconds-signes-204.test.mjs']],
  ['C6', 'son cœur vu plus tôt est plein', SI, 'demander(\'coeurPerdu\', CLE_LUI, \'creux\'', 'demander(\'coeurPerdu\', CLE_LUI, \'coeur\'', coeur],   // (motif refondu, décision 241 c : sa marque est un signe, signes.js ; avant : tracée par lentilles.js) ; (motif refondu, décision 247)
  ['C7', 'il garde son cercle', LE, 'if (a.repere) cercleAzur(a);', 'cercleAzur(a);', [...coeur, 'tests/azur-u1.test.mjs']],   // (motif refondu, 241 c)
  ['C8', 'il est gris, comme une part coupée', SI, 'o.couleur = C.bleu; o.r = 8.5 * e; o.pres = 1;', 'o.couleur = C.gris; o.r = 8.5 * e; o.pres = 1;', [...coeur, 'tests/signes-parlants-241.test.mjs']],   // (motif refondu, 241 c)
  ['C9', 'vu plus tôt, il est dans un rond, comme un des tiens', 'src/interface/signes.js', 'const o = lui; o.azur = true;', 'const o = lui;', coeur],
  ['C10', 'il se touche plus loin que son losange', LE, 'a.perdu || a.signe ? demiPastille(RAYON_COEUR_VU * e, true, -1, e)', 'a.perdu || a.signe ? 4 * demiPastille(RAYON_COEUR_VU * e, true, -1, e)', ['tests/signes-parlants-241.test.mjs']],
  ['C11', 'son âge part du premier instant où tu l\'as vu', CP, 'quand[r] = tic; }', 'if (quand[r] < 0) quand[r] = tic; }', coeur],
  ['C12', 'son âge est celui d\'un autre de ses cœurs', CP, 'm.au = quand[r];', 'm.au = Math.max(...quand);', coeur],
  ['C13', 'son âge est en tics', SI, 'Math.floor((vue.tic - vuAu) / 10)', 'Math.floor(vue.tic - vuAu)', coeur],
  ['C14', 'vu à l\'instant, il se dit « il y a 0 s » et ne se dit plus vu', SI, 'Math.max(1, Math.floor((vue.tic - vuAu) / 10))', 'Math.max(0, Math.floor((vue.tic - vuAu) / 10))', coeur],
  ['C15', 'la page n\'en donne pas l\'instant', PJ, ' entreeSignes.vuAu = suiviAzur.perdu.au;', '', coeur],
  ['C16', 'au toucher, il ne dit pas son âge', TS, 'perdu > 0 ? ` Vu ici il y a ${perdu} s.` : cache', 'cache', coeur],
  ['R1', 'une part d\'elle vue, le cercle revient quand elle se cache', VU, 'if (s && (s.org >= 0 || s.choix', 'if (s && (s.choix', coeur],
  ['R2', 'le cercle est au milieu de ce que tu vois d\'elle', LE, 'a.corps ? 0 : a.perdu', 'a.perdu', coeur],
  // (R3 « il s'y trace encore » : retirée, 241 c ; aucun anneau ne se trace plus, ni sur son corps ni sur son cœur, C7)
  ['R4', 'son départ est un cercle plein', LE, 'ctx.setLineDash(POINTILLE_REPERE);', 'ctx.setLineDash(PLEIN);', [...coeur, 'tests/azur-u1.test.mjs']],
  ['R6', 'sans lentille, son nom s\'écrit près de son corps', LE, 'if (sortie.azur !== null && sortie.azur.corps && (sortie.azur.muette || u1 !== true)) sortie.azur = null;', '', coeur],
  ['R7', 'une lentille ouverte ne rend pas son nom', LE, 'sortie.azur.corps && (sortie.azur.muette || u1 !== true)) sortie.azur = null;', 'sortie.azur.corps) sortie.azur = null;', coeur],
  ['P1', 'son corps ne le dit pas', SI, ' ?? corpsAzur(x, y) ?? cercleSous(x, y) ?? plaieSous(x, y) ?? mur(x, y);', ' ?? cercleSous(x, y) ?? plaieSous(x, y) ?? mur(x, y);', coeur],   // (motif refondu, décision 249)
  ['P2', 'son corps le dit, cœur en vue', SI, 'if (!coeurCache(vue)) return null; const w', 'const w', coeur],
  ['P3', 'une part grise le dit, et ne dit plus ce qu\'elle est', SI, 'return coeurSous(x, y) ?? delle(x, y) ?? combatA(x, y) ?? corpsAzur(x, y) ??', 'return coeurSous(x, y) ?? corpsAzur(x, y) ?? delle(x, y) ?? combatA(x, y) ??', coeur],
  ['P4', 'le panneau ne le dit pas', 'src/interface/vivres-azur.js', 'if (coeurCache(vue)) return PRESSER(1);', '', coeur],   // (motif refondu, décision 260 d)
  ['P5', 'le panneau le dit quand son cœur est en vue', VU, 'vue.vivres[VI_COEUR] >= 0 && coeurAzur(vue) < 0;', 'vue.vivres[VI_COEUR] >= 0;', coeur],
  ['P6', 'le panneau le dit d\'une rivale sans cœur', VU, 'vue.vivres !== undefined && vue.vivres[VI_COEUR] >= 0 && coeurAzur(vue) < 0;', 'coeurAzur(vue) < 0;', coeur],
  ['P7', 'sa feuille ne le dit pas', A1, '...(cache ? [COEUR_PAS_EN_VUE] : []), ', '', coeur],
  ['P8', 'sa feuille le dit quand elle est à merci', HU, 'cache: r.souche === soucheMontree(vue) && !aMerci && !r.aMerci && coeurCache(vue)', 'cache: r.souche === soucheMontree(vue) && coeurCache(vue)', coeur],   // (motif refondu, décision 258 a : la rivale montrée ; avant, Azur)
  ['P9', 'au téléphone, la ligne courte ne le dit pas', VA, ' | (coeurCache(vue) ? 16 : 0)', '', coeur],
  ['P10', 'la ligne courte dit un cœur en vue', A1, 'flocons === 1 ? (cache ?', 'flocons === 1 ? (false ?', coeur],   // (motif refondu, décision 253 d)
  ['L1', '« Les signes » décrivent encore un losange', TS, 'nom: \'Épingle bleue\'', 'nom: \'Épingle à tête en losange\'', signes],
  ['L2', 'ils ne montrent pas l\'épingle qu\'on voit', LS, 'tracerEpingle(c, L / 2, H / 2 + 14, 28, C.bleu, 1.2)', 'tracerEpingle(c, L / 2, H / 2 + 14, 28, C.or, 1.2)', [...signes, ...coeur]],
  ['L3', 'un cœur vu plus tôt y est plein', LS, 'coeurPerdu: losange(\'creux\', C.bleu)', 'coeurPerdu: losange(\'coeur\', C.bleu)', signes],
  ['L4', 'la première fois d\'un second cœur n\'a pas de titre', 'src/interface/textes/titres.js', 'secondAzur: titreSecond', 'secondAzur: () => null', ['tests/titres-t2b20.test.mjs', 'tests/premiere-206.test.mjs']],   // (motif refondu, T2b-20, 254 b 7)
  ['U1', 'le pas libre et la mort ne comptent que dix tics', AR, 'ARRET_PAS = 60', 'ARRET_PAS = 10', usure],
  ['U2', 'un pas libre ne se note pas', AR, ' if (libres > 0) l.libre = tic;', '', usure],
  ['U3', 'voie fermée, une mort compte dix secondes', AR, '(S.ferme ? ARRET_PAS : ARRET_USURE)', 'ARRET_USURE', usure],
  ['U4', 'une mort sans pas libre compte aussi', AR, 'if (!ferme || tic - l.libre < ARRET_PAS) S.org = org;', 'S.org = org;', usure],
  ['U5', 'la carte écrit « lui barre le passage » dès que sa voie se ferme', AR, ' S.tot = tic - l.libre < ARRET_PAS;', '', usure],
  ['U6', 'sa voie s\'ouvre et se ferme sans qu\'il avance : la carte attend sans fin', AR, 'if (tic - l.ferme < ARRET_SUCRE && (', 'if ((', usure],
  ['U7', 'il a avancé, et l\'attente d\'avant compte encore', AR, 'l.ferme = -1; if (S.tete < l.record)', 'if (S.tete < l.record)', usure],
  ['U8', 'l\'Appel posé ailleurs garde le pas libre d\'avant', AR, 'l.libre = -Infinity; l.ferme = -1; l.record', 'l.ferme = -1; l.record', usure],
  ['U9', 'pendant l\'attente, « Bras coupé » reste sur un bras recousu', AR, ' && (d.cause === null || d.cause === \'rivale\' || d.cause === \'usure\' || duSucre(d.cause))) {', ') {', usure],
  ['U10', 'l\'attente finie, le mot repart de zéro', AR, 'if (l.vraie !== \'rivale\') { l.vraie = \'rivale\'; l.depuis = tic; } return;', 'return;', arret],
  ['U11', 'pendant l\'attente, la souris ne dit rien', AR, 'if (ferme && S.org === 0) { S.cause = \'rivale\'; S.tot = tic - l.libre < ARRET_PAS;', 'if (ferme && S.org === 0) { S.tot = tic - l.libre < ARRET_PAS; S.cause = S.tot ? null : \'rivale\';', usure],
  ['U12', '« lui barre le passage » garde un pouls la place de « s\'use »', AR, ' || (d.cause === \'rivale\' && cause === \'usure\'))', ')', usure],
  ['U13', 'les dix secondes courent depuis la première fermeture de toutes', AR, 'if (l.ferme < 0 || tic - l.tot > ARRET_PAS) l.ferme = tic;', 'if (l.ferme < 0) l.ferme = tic;', usure],
  ['U14', 'chaque fermeture commence une suite', AR, 'if (l.ferme < 0 || tic - l.tot > ARRET_PAS) l.ferme = tic;', 'if (l.ferme < 0 || tic - l.tot > 1) l.ferme = tic;', usure],
  ['J1', 'le juge oublie les cellules qu\'Azur tue', VE, '((b.touche || b.tuees > 0) && b.gagne <= 0)', '(b.touche && b.gagne <= 0)', usure],
  ['J2', 'il ne regarde pas les dix secondes d\'avant', VE, 'for (let k = 1; k < veilles.length; k++) tuer(m, veilles[k - 1], veilles[k]);', '', usure],
  ['J3', 'il compte toute cellule morte du bras', VE, ' && D[i] >= 0 && D[i] < loin && PAS', ' && PAS', usure],
  ['J4', 'il compte celles qui meurent de faim', VE, ' && PAS.some(([dx, dy]) => a[i + dx + dy * large] === AZUR)) n++;', ') n++;', usure],
  ['J5', 'un bras qui gagne est retenu', VE, '((b.touche || b.tuees > 0) && b.gagne <= 0)', '((b.touche && b.gagne <= 0) || b.tuees > 0)', usure],
  ['J6', 'une diagonale dont Azur tient un coin est libre', VE, 'proprio[j] === AZUR || sien(i, dx, dy) ? \'azur\'', 'proprio[j] === AZUR ? \'azur\'', usure],
  ['J7', 'il faut les deux coins pour la fermer', VE, 'proprio[i + dx] === AZUR || proprio[i + dy * L] === AZUR', 'proprio[i + dx] === AZUR && proprio[i + dy * L] === AZUR', usure],
  ['J8', 'une seule pointe parle pour le bras', VE, 'for (const i of mor.cases) if (D[i] === D[tete]) for', 'for (const i of [tete]) for', usure],
  ['N1', 'le HUD propose chaque nom comme s\'il était seul', HU, '!garde.libre(b, a.x, a.y, n)', '!garde.libre(b, a.x, a.y)', noms],
  ['N2', 'deux noms et deux comptes', NO, 'etat.textes + poses >= TEXTES', 'etat.textes >= TEXTES', noms],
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
const usage = () => { console.error('usage : node tools/sondes/mutations-t2b13.mjs <copie> [--json] [--seules=E1,X2,…] | <dépôt> --verifier [--json]'); process.exit(2); };
if (!ok || !existsSync(join(pos[0], 'src'))) usage();
const R = realpathSync(pos[0]), MOI = realpathSync(fileURLToPath(new URL('../..', import.meta.url)));
if (!opts.verifier && R === MOI) { console.error('mutations-t2b13 : le dépôt lui-même est refusé ; donner une copie jetable (git worktree add --detach …)'); process.exit(2); }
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
