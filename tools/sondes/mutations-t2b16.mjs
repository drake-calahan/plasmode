// PLASMODE v2 — les mutations du lot T2b-16 (docs/v2/s1/lot-t2b-16.md), sur le modèle de mutations-t2b14.mjs.
// C : le cœur d'Azur est son losange, avec ses parts et « À ta merci dans 3 s » ; V : son cœur vu plus tôt ; O : l'épingle bleue ; S : une part, et un second cœur ; F : « Peu de sucre » ;
// M : l'enceinte ; J : l'objectif ; L : les mots de la décision 244. Relevé : docs/v2/s1/releves/t2b16-mutations.jsonl.
//
// Usage : node tools/sondes/mutations-t2b16.mjs <copie> [--json] [--seules=C1,V2,…]
//         node tools/sondes/mutations-t2b16.mjs <dépôt> --verifier [--json]
//   <copie> : une copie jetable du dépôt ; le dépôt de la sonde lui-même est refusé (code 2). Code 1 si un motif manque ou se répète, ou si une mutation
//   survit.
import { readFileSync, writeFileSync, realpathSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { jugerEssais, verdictMutation, compileApres, avecCompilation } from './juger-mutation.mjs';

const SI = 'src/interface/signes.js', LE = 'src/interface/lentilles.js', RE = 'src/interface/ressenti.js', PR = 'src/interface/pression.js', TS = 'src/interface/textes/signes.js', TR = 'src/interface/textes/ressenti.js', TA = 'src/interface/textes/acte1.js', ET = 'src/interface/etiquettes.js',
  fil = ['tests/filet-218.test.mjs'], par = ['tests/signes-parlants-241.test.mjs'], azu = [...par, 'tests/coeur-azur-232.test.mjs'], sec = [...par, 'tests/seconds-signes-204.test.mjs'], pre = [...par, 'tests/pression-203.test.mjs'],
  HU = 'src/interface/hud.js', VA = 'src/interface/vivres-azur.js', EV = 'src/interface/textes/eveil.js', mot = ['tests/mots-244.test.mjs'], neuf = ['tests/neuf-190.test.mjs'];
const MUTATIONS = [
  // [id, nom, fichier, motif, remplacement, essais]
  // C : son cœur, un losange sur sa cellule
  ['C1', 'le grand anneau bleu reste, sous le losange (la forme d\'avant)', LE, 'if (a.repere) cercleAzur(a);', 'if (a.repere || a.signe) cercleAzur(a);', [...azu, 'tests/azur-u1.test.mjs']],
  ['C2', 'l\'anneau de la pression et ses parts vides restent', RE, 'if (p && muets === null && p.x >= 0', 'if (p && p.x >= 0', pre],
  ['C3', 'il prend deux des trois places du contact', SI, 'if (o.proche && !gardee) pres++;', 'if (o.proche) pres++;', par],   // (refondue, 260 a, 4 ; forme d'avant : « trois signes au contact le font taire » ; il se pose maintenant le premier)
  ['C4', 'sa place n\'est pas gardée : ils sont quatre au contact', SI, 'if (gardee) pres = 1;', '', par],
  ['C5', 'un flocon le fait fuir de sa cellule', SI, 'return k >= rondC ? d < 1 : r >= o.demi && d <= r;', 'return k >= rondC && d < 1;', par],
  ['C6', 'un petit flocon disparaît dessous', SI, 'r >= o.demi && d <= r', 'd <= r', par],
  ['C7', 'il couvre le cœur d\'un autre', SI, 'k >= rondC ? d < 1 :', 'k >= rondC ? true :', par],
  ['C8', 'pressé, aucun mot : ses parts seules', SI, 'texte = vu ? motMerci(q) : motAge(s);', 'texte = vu ? \'\' : motAge(s);', par],
  ['C9', 'pressé, sans place pour le mot, les parts restent', SI, 'if (vu && o.montree) { lui.compte', 'if (vu) { lui.compte', par],
  ['C10', 'sans place pour le mot, son cœur n\'a plus de marque', SI, 'if (vu && o.montree) { lui.compte = q.compte; lui.pas = q.pas; }', 'if (vu && o.montree) { lui.compte = q.compte; lui.pas = q.pas; } else lui.montree = false;', par],
  ['C11', 'son mot passe après celui d\'un combat', SI, 'azurAnnonce(0); combats(); if (pressee()) motDeLui(); azurAnnonce(1); coeurs(2);\n    motsCourts();', 'azurAnnonce(0); combats(); azurAnnonce(1); coeurs(2);\n    motsCourts(); if (pressee()) motDeLui();', par],   // (motif refondu, décision 247)
  ['C12', 'le compte redescend, et « dans 3 s » reste', TS, 'p.sens < 0 ? REDESCEND : p.sens > 0 ? versMerci(p.dans) : null', 'versMerci(p.pas - p.compte)', par],   // (motif refondu, décision 260 d)
  ['C13', 'il mange de nouveau, et le compte à rebours court encore', PR, 'siege && M[VI_RESTE] > 0 ? 0 : 1; if (etat.sens', '1; if (etat.sens', par],   // (motif refondu, décision 260 d)
  ['C14', 'une seconde de trop', TS, 'versMerci(p.dans)', 'versMerci(p.dans + 1)', par],   // (motif refondu, décision 260 d)
  ['C15', 'les parts vides autour du losange', RE, 'for (let k = 0; k < compte; k++) for (let q = 0; q < 2; q++) { ctx.strokeStyle = q === 0 ? COULEURS.noir', 'for (let k = 0; k < pas; k++) for (let q = 0; q < 2; q++) { ctx.strokeStyle = q === 0 ? COULEURS.noir', par],
  ['C16', 'la première fois d\'un cœur pressé ne trouve plus son signe', SI, 'if (o.compte > 0) premiers[PRESSE] = o;', '', sec],
  ['C17', 'ses coins sont autour de sa cellule, et non du signe', SI, 'encadrer(ctx, o.x, o.y, o.l + 12 * e, o.h + 12 * e); }', 'encadrer(ctx, o.ax, o.ay, 30 * e, 30 * e); }', ['tests/premiere-206.test.mjs']],   // (motif refondu, T3-2)
  // V : son cœur vu plus tôt
  ['V1', 'le losange évidé passe sous une épingle (la forme d\'avant)', SI, 'if (i < 0 && !perdu()) return;', 'if (i < 0) return;', azu],
  ['V2', 'son âge ne se dit jamais', SI, 'texte = vu ? motMerci(q) : motAge(s);', 'texte = vu ? motMerci(q) : null;', par],   // (motif refondu, décision 249 a, 4)
  // (décision 249 a, 4) V3 et V4, formes d'avant : « son âge se dit toujours » et « six cases comprises » ; il se dit maintenant dès qu'il y a la place
  ['V3', 'son âge ne se dit qu\'à moins de six cases d\'un ordre à toi', SI, 'texte = vu ? motMerci(q) : motAge(s);', 'texte = vu ? motMerci(q) : [...Array(EP_LIGNES).keys()].some(k => vue.epingles[k * EP_LARGEUR + EP_NUMERO] !== VIDE && Math.hypot(vue.epingles[k * EP_LARGEUR + EP_X] - lui.wx, vue.epingles[k * EP_LARGEUR + EP_Y] - lui.wy) < PRES_SIGNE) ? motAge(s) : null;', par],
  ['V4', 'il quitte sa cellule pour dire son âge', SI, 'o.dx = o.dy = 0; o.x = o.ax;', 'o.dx = i < 0 ? 40 * e : 0; o.dy = 0; o.x = o.ax + o.dx;', ['tests/coeur-azur-232.test.mjs', 'tests/mots-249.test.mjs']],
  ['V5', 'vu plus tôt, il est à trois cases de là où tu l\'as vu', SI, '\'creux\', scene.azur.wx, scene.azur.wy)', '\'creux\', scene.azur.wx + 3, scene.azur.wy)', azu],   // (refondue, décision 260 a, 4 : sa place ne dépend plus d'aucune autre marque ; forme d'avant : « vu et perdu, deux marques : l'une chasse l'autre de sa place »)
  ['V6', 'son cœur hors de vue et sans flocon, le panneau ne le dit pas', 'src/interface/vivres-azur.js', 'if (coeurCache(vue)) return PRESSER(1);', '', ['tests/merci-voies-260.test.mjs']],   // (motif refondu, décision 246 : « Azur a faim » n'y est plus)
  ['V7', 'hors de vue et il mange, la barre du portrait ne le dit pas', TA, '`${cache ? \'Cœur d\\\'Azur caché, il\' : \'Le cœur d\\\'Azur\'} mange', '`Le cœur d\\\'Azur mange', par],   // (motif refondu, décisions 246 et 253 d)
  ['V8', 'ni quand il ne mange plus', TA, 'cache ? \'Cœur d\\\'Azur caché, sans flocon\' : \'Le cœur d\\\'Azur ne mange plus\'', '\'Le cœur d\\\'Azur ne mange plus\'', par],
  ['V9', 'le toucher n\'ouvre pas sa feuille', ET, 'coeurPerdu: \'rivale\', ', '', par],
  ['V10', 'l\'écran sans page ne sait pas où il a été vu', 'tools/sondes/carte-204.mjs', ' coeurPerdu: azur.perdu.ou,', '', ['tests/carte-204.test.mjs']],
  ['V11', 'ni quand : son âge y est toujours d\'une seconde', 'tools/sondes/carte-204.mjs', ', vuAu: azur.perdu.au', '', ['tests/carte-204.test.mjs']],
  // O : l'épingle bleue
  ['O1', 'là où elle vient manger, rien', SI, 'if (faim === (quoi === 0) && (faim || (force(l) < 0 && muet(l)))) epingler(l);', 'if (!faim && quoi === 1 && force(l) < 0 && muet(l)) epingler(l);', par],
  ['O2', 'elle se pose sur la tienne', SI, 'if (la === null) mis = planterLa(o, 0);', 'mis = planterLa(o, 0);', par],
  ['O3', 'elle pend sous la case (la forme d\'avant)', SI, 'if (planter(o, -o.demi, dx) &&', 'if (planter(o, dx === 0 ? -o.demi : o.demi, dx) &&', par],
  ['O4', 'elle change de côté quand la tienne bouge', SI, '(o.dx !== 0 ? o.dx > 0 : o.ax >= la.x)', '(o.ax >= la.x)', par],
  ['O5', 'aucun fil ne la tient à sa case', SI, 'if (Math.abs(o.dx) > 1) relierA(ctx, o.ax, o.ay, o.x, o.ay, 1.5, o.couleur, false);', '', par],
  ['O6', 'à côté de la tienne, elle en couvre une autre', SI, 'mis = mienne(x, o.ay) === null && planter', 'mis = planter', par],
  // S : une part coupée, un second cœur
  ['S1', 'la sienne est grise (la forme d\'avant)', SI, 'pastilleDe(o, !q.mien, q.mien ? C.or : C.bleu, q.part);', 'pastilleDe(o, !q.mien, q.mien ? C.or : C.gris, q.part);', sec],
  ['S2', 'le mot attend ses dix dernières secondes', SI, 'if (L[r].fin !== \'\' || L[r].mien !== mienne) continue;', 'if (L[r].fin !== \'\' || L[r].mien !== mienne || L[r].secondes > 10) continue;', sec],   // (motif refondu, décision 247)
  ['S3', 'finie, elle garde son signe trois secondes', SI, 'if (L[r].fin !== \'\' || L[r].mien !== mienne) continue;', 'if (L[r].mien !== mienne) continue;', sec],   // (motif refondu, décision 247)
  ['S4', 'sans place pour le long mot, elle se tait tout de suite', SI, 'o.courte = dire(o, motSecondCourt(s), longueur(motSecondCourt(18)), surPlace);', 'continue;', par],   // (motif refondu, décision 249 a, 2)
  ['S5', 'touchée, son compte court encore', SI, 'if (q.touche) dire(o, MOT_CONTACT, longueur(MOT_CONTACT), surPlace); else if (o.courte', 'if (o.courte', par],   // (motif refondu, décision 249 a, 2)
  ['S6', 'sans place pour le mot, l\'image reste seule', SI, 'if (!la) { o.recule = 0; o.posee = false; o.montree = false; o.texte = null; } return la;', 'if (!la) { o.recule = 0; o.posee = false; poserCompte(o, null, 0, places, ECART_CONTACT); } return la;', sec],
  ['S7', 'ta part se tait', SI, 'if (q.mien) { if (!dire(o, motMonSecond(s), longueur(motMonSecond(18)), surPlace)) continue; }', 'if (q.mien) continue;', sec],
  ['S8', 'ton second cœur reste muet', SI, 'if (!dire(o, MOT_SECOND, longueur(MOT_SECOND), surPlace)) {', '{', sec],   // (motif refondu, décision 247)
  ['S9', 'à la naissance, le second cœur saute à côté de l\'attente', SI, ' || (o.genre === \'part\' && partDe(o)?.fin !== \'\')', '', par],
  // F : le sucre lui manque
  ['F1', '« Peu de sucre » aussitôt', SI, 'tic - manques[r] < POULS ? 0 : 1', '1', par],   // (motif refondu, décision 247)
  ['F2', 'il attend deux pouls', SI, 'tic - manques[r] < POULS', 'tic - manques[r] < 2 * POULS', par],
  ['F3', 'le départ attend aussi un pouls', SI, 'depart >= 0 && depart <= DERNIERES ? 2 : tic - manques[r] < POULS ? 0 : 1', 'tic - manques[r] < POULS ? 0 : depart >= 0 && depart <= DERNIERES ? 2 : 1', par],   // (motif refondu, décision 247)
  ['F4', 'un manque fini compte pour le suivant', SI, '{ manques[r] = -1; return 0; }', 'return 0;', par],   // (motif refondu, décision 247)
  ['F5', 'le départ se dit avant ses dix dernières secondes', SI, 'depart >= 0 && depart <= DERNIERES ? 2', 'depart >= 0 ? 2', par],   // (motif refondu, décision 247)
  ['F6', 'le mot couvre le cœur', SI, 'o.vide = c + 1; bord = c + 8;', 'o.vide = c + 1; o.chezElle = true; bord = 0;', par],
  // M : l'enceinte
  ['M1', 'l\'enceinte se tait', SI, ' ?? mur(x, y);', ';', par],
  ['M2', 'elle parle loin de tout sol', SI, 'if (vue.proprio[b * W + a] !== PROPRIO_MUR) return MESSAGES_GESTE.mur;', 'return MESSAGES_GESTE.mur;', par],
  ['M3', 'elle passe devant ce qui est posé là', SI, 'const phraseSous = (x, y) => (vue === null ? null : conseilDe(vue, dite(x, y)));', 'const phraseSous = (x, y) => (vue === null ? null : conseilDe(vue, mur(x, y) ?? dite(x, y)));', par],
  // J : l'objectif
  ['J1', 'il en faut autant que sa tenue', 'src/interface/textes/acte1.js', 'il en faut ${tenue + 1}`', 'il en faut ${tenue}`', pre],   // (motif refondu, décision 260 d)
  ['J2', 'la forme d\'avant : « sa tenue »', TR, '`Entoure son cœur : ${ilEnFaut(force, tenue)}`', '`${leCoeur(souche)} : ta force ${force}, sa tenue ${tenue}`', pre],
  // L : les mots de la décision 244
  ['L1', 'une coupe portée par sa cellule contre une autre rivale dit « te coupe »', TA, 'Math.abs(cible) > 1 ?', 'cible > 1 ?', mot],
  ['L2', 'la forme d\'avant : « Coupe d\'Azur dans 3 s »', TA, '${gesteDe(genre, souche, cible) ?? `${NOMS_DATES', '${null ?? `${NOMS_DATES', mot],
  ['L3', 'à l\'étroit, « coupe : 3 s »', TS, 'motCoupeCourt = rebours(\'Te coupe\');', 'motCoupeCourt = comptes(\'coupe\');', mot],
  ['L4', 'la coupe d\'une rivale contre une autre porte les ciseaux', SI, '(l.genre === G.coupeEtrangere && Math.abs(l.cible) <= JOUEUR)', 'l.genre === G.coupeEtrangere', mot],
  ['L5', 'la ligne du bas garde « Coupe d\'Azur : trop loin… »', TR, '`${gesteDe(GENRES_INTENTION.coupeEtrangere, souche)} : ${t[0]', '`Coupe ${deSouche(nomSouche(souche))} : ${t[0]', mot],
  ['L6', 'parée, on ne sait pas par qui', TR, 'issue === \'paree\' ? `Tu as paré ${nomSouche(souche)}`', 'issue === \'paree\' ? `Coupe ${deSouche(nomSouche(souche))} parée`', mot],
  ['L7', 'le gain garde « coupe d\'Azur »', 'src/interface/textes/gain.js', '`coupé par ${s > 0 ? nomSouche(s) : \'une rivale\'}`', '`coupe ${s > 0 ? deSouche(nomSouche(s)) : \'d\\\'une rivale\'}`', mot],
  ['L8', 'une Morsure posée, sans date, dit « Azur te mord »', TA, '(decompte >= 0 ? gesteDe(genre, souche, cible) : null) ??', 'gesteDe(genre, souche, cible) ??', mot],
  ['L9', 'la feuille ne lit pas qui est visé', HU, 'coupe, cible: l.cible }), [...decisions', 'coupe }), [...decisions', mot],
  ['L10', '« mange de nouveau » pour un flocon déjà connu, quand il mangeait', VA, 's.retrouve = s.flocons === 0;', 's.retrouve = (neufs & ~s.vus) === 0;', mot],
  ['L11', 'le carnet compte un flocon repris pour un autre', VA, 'if ((neufs & ~s.vus) !== 0) s.autre = true;', 's.autre = true;', ['tests/vivres-azur-163.test.mjs']],
  ['L12', 'elle t\'en veut dès − 4', TA, 'export const RANCUNE = -5;', 'export const RANCUNE = -4;', mot],
  ['L13', 'elle t\'en veut à toute Humeur', TA, '...(enVeut(humeur) ? [ligneRancune(nom)] : [])', '...[ligneRancune(nom)]', mot],
  ['L14', 'sa rancune se dit deux fois', TA, 'p < 0 || (p === 3 && enVeut(humeur)) ?', 'p < 0 ?', mot],
  ['L15', 'elle vise ton cœur même sans le voir', TA, ' t\'en veut : quand elle voit ton cœur, elle mord et coupe au plus près de lui.`', ' t\'en veut : elle mord et coupe au plus près de ton cœur.`', mot],
  ['L16', '[Épargner] promet « Elle ne t\'en veut plus » à qui ne t\'en voulait pas', TA, 'enVeut(humeur) && !enVeut(apresEpargner(humeur)) ?', '!enVeut(apresEpargner(humeur)) ?', mot],
  ['L17', 'épargnée, elle ne remonte que de trois', TA, 'Math.min(10, Math.max(Math.round(h) + 3, 3))', 'Math.min(10, Math.round(h) + 3)', mot],
  ['L18', 'l\'aperçu garde le chiffre à l\'acte I', HU, 'if (r !== null && relationsDe(vue, c.cible) === null) return', 'if (false) return', neuf],
  ['L19', 'l\'aperçu d\'[Épargner] dit l\'écart d\'un pouls', HU, 'epargne ? apresEpargner(r.humeur) - r.humeur : ecart', 'ecart', neuf],
  ['L20', 'à l\'acte II, la carte perd son chiffre', HU, 'humeur: r.humeur, acte2: relationsDe(vue, feuille.org) !== null });', 'humeur: r.humeur });', mot],
  ['L21', 'l\'aperçu dit « t\'en voudra » à chaque baisse', TA, 'enVeut(avant) === enVeut(avant + ecart) ? \'\'', 'ecart === 0 ? \'\'', mot],
  ['L22', 'la puce garde « corps délié »', EV, 'delieEtat = (n, x) => `${entier(n)} bras coupé${', 'delieEtat = (n, x) => `${entier(n)} corps délié${', mot],
  ['L23', 'le téléphone écrit la phrase entière, sur trois lignes', EV, 'deliePortrait = (n, x) => `${entier(n)} coupé${', 'deliePortrait = (n, x) => `${entier(n)} bras coupé${', ['tests/ecran-s2c3.test.mjs']],
  ['L24', 'la bulle garde « Délié »', TA, 'texte: c => `Bras coupé : ${c < 0', 'texte: c => `Délié : ${c < 0', mot],
  ['L25', 'son nom à la lentille porte encore son Humeur', LE, 'coeurAzur(vue) >= 0 ? coeurDe(s) : etiquetteRivale(s);', 'coeurAzur(vue) >= 0 ? `${coeurDe(s)} · Humeur` : etiquetteRivale(s);', ['tests/azur-206.test.mjs']],   // (motif refondu, décision 258 a : la rivale montrée ; avant, Azur)
  ['L26', 'un mot attend sa seconde sur la croix qui naît sous lui', SI, ' || surCroix(o.ax + o.dx, o.ay + o.dy, o.l, o.h)', '', ['tests/signes-parlants-241.test.mjs']],
  ['L27', 'au téléphone, « ± » finit une ligne, et « 0 S » commence l\'autre', EV, '\'±\\u00a00\' : `−${entier(Math.abs(x))}`}\\u00a0S`;', '\'± 0\' : `−${entier(Math.abs(x))}`} S`;', mot],
  ['L28', 'l\'Humeur d\'Azur revient sous son second cœur', SI, 's === SOUCHE_AZUR ? 0 : humeurSouche(vue, s))', 'humeurSouche(vue, s))', ['tests/phrases-t31.test.mjs', 'tests/coeur-azur-232.test.mjs']],
  ['P11', 'la légende ne dit pas ce qu\'est le point du filet', TS, ' La Lame y coupe. Le point, là où il mange.', ' La Lame y coupe.', fil],
  ['P12', 'le flocon qui nourrit son cœur n\'est qu\'une tache (la forme d\'avant)', SI, 'o.cercle = !q.vu;', 'o.cercle = false;', fil],   // (motif refondu, décision 251 b)
  ['P13', 'toute tache a ce cercle', SI, 'for (let k = 0; k < pose.length; k++) if (pose[k].cercle) cercler(ctx, pose[k]);', 'for (let b = 0; b < TA_LIGNES * TA_LARGEUR; b += TA_LARGEUR) if (vue.taches[b + TA_NUMERO] >= 0) { ecran(vue.taches[b + TA_CX], vue.taches[b + TA_CY], p); cercler(ctx, { ax: p.x, ay: p.y, vide: vue.taches[b + TA_RAYON] * camera.echelle, couleur: C.bleu }); }', fil],   // (motif refondu, décision 251 b)
  ['P14', 'le cercle est autour d\'un autre flocon', SI, 'q.numero = R[b + RF_NUMERO] - 1;', 'q.numero = R[b + RF_NUMERO];', fil],   // (motif refondu, décision 251 b)
  ['P15', 'son cercle est celui d\'un flocon que tu vois', SI, 'k === 0 ? C.noir : o.couleur;', 'k === 0 ? C.noir : \'rgb(205, 255, 220)\';', fil],   // (motif refondu, décision 251 b)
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
const usage = () => { console.error('usage : node tools/sondes/mutations-t2b16.mjs <copie> [--json] [--seules=C1,V2,…] | <dépôt> --verifier [--json]'); process.exit(2); };
if (!ok || !existsSync(join(pos[0], 'src'))) usage();
const R = realpathSync(pos[0]), MOI = realpathSync(fileURLToPath(new URL('../..', import.meta.url)));
if (!opts.verifier && R === MOI) { console.error('mutations-t2b16 : le dépôt lui-même est refusé ; donner une copie jetable (git worktree add --detach …)'); process.exit(2); }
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
