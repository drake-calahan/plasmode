// PLASMODE v2 — les mutations du lot T2b-4 (décisions 204 et 206 du cahier du J3, § 0.86 et 0.88 ; docs/v2/s1/lot-t2b-4.md), sur le modèle de mutations-s2i.mjs.
// F : la flèche d'un combat (208 b, 2, et ses retouches du 26/12 ; d'abord des dents ; F31 à F33, F48 à F56 : 216 a ; F57 à F70 : 219 b) ; C : la coupe d'Azur ; B : les bras ; X : les croix ; K : ton cœur ; P : la place des signes ; T : les textes ; A : ce
// qui est à Azur (A13 à A23 : son cœur sorti de ta vue, 216 b) ; N : les nombres (208 b, 1) ; D : le trait d'un bras coupé (208 b, 3) ; L : la ligne du bas (208 b, 4) ; M : les mots (208 b, 5) ; G : la première fois d'un signe et sa page (206 b, 5 ; G30, G31 : 219 c) ; R : ce qui retient un bras (208). Relevé : docs/v2/s1/releves/t2b4-mutations.jsonl.
// E : le mot d'un combat, et ce que 225 change à sa flèche (F3, F7, F9, F10, F15, F19, F21, F22, F29 à F33 et F46 à F48 y sont, refaites) ; S : une part coupée et son second cœur ; O : l'ordre et l'odeur (219 d) ; Q : ce que la réunion dit une seule fois.
//
// Usage : node tools/sondes/mutations-t2b4.mjs <copie> [--json] [--seules=F1,P2,…]
//         node tools/sondes/mutations-t2b4.mjs <dépôt> --verifier [--json]
//   <copie> : une copie jetable du dépôt ; le dépôt de la sonde lui-même est refusé (code 2). Code 1 si un motif manque ou se répète, ou si une mutation
//   survit.
import { readFileSync, writeFileSync, realpathSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { jugerEssais, verdictMutation, compileApres, avecCompilation } from './juger-mutation.mjs';

const FR = 'src/interface/front.js', CG = 'src/interface/cote-gagnant.js', FI = 'src/interface/fil-coupe.js', LB = 'src/interface/ligne-bas.js', VU = 'src/interface/vue-ecran.js', SI = 'src/interface/signes.js', TS = 'src/interface/textes/signes.js', RE = 'src/interface/ressenti.js', TR = 'src/interface/textes/ressenti.js', HU = 'src/interface/hud.js', LE = 'src/interface/lentilles.js', DE = 'src/interface/dessins-signes.js', E2 = 'src/interface/ecran-j2.js', ET = 'src/interface/etiquettes.js', BA = 'src/interface/barre.js', AR = 'src/interface/arret.js', RO = 'src/interface/route.js';
const front = ['tests/front-206.test.mjs'], coupe = ['tests/coupe-206.test.mjs'], bras = ['tests/bras-206.test.mjs'], croix = ['tests/croix-206.test.mjs'], coeur = ['tests/coeur-206.test.mjs'];
const CP = 'src/interface/coeur-perdu.js', retour = ['tests/fleche-216.test.mjs'], touche = ['tests/fleche-219.test.mjs', 'tests/fleche-208.test.mjs'], perdu = ['tests/coeur-perdu-216.test.mjs'];
const MEL = 'tools/sondes/cout-melee.mjs', cout = ['tests/cout-melee-225.test.mjs'], sucre = ['tests/neuf-190.test.mjs'], fleche = ['tests/fleche-208.test.mjs'], cote = ['tests/fleche-cote-208.test.mjs'], azur = ['tests/azur-206.test.mjs'], nombres = ['tests/nombres-208.test.mjs'], trait = ['tests/fil-208.test.mjs'], bulles = ['tests/bulles-208.test.mjs'], mots = ['tests/mots-208.test.mjs'], depart = ['tests/coeur-172.test.mjs'], fois = ['tests/premiere-206.test.mjs'], PR = 'src/interface/premieres.js', LS = 'src/interface/legende-signes.js', EN = 'src/jeu/enregistrement.js', PJ = 'src/jeu/principal.js', causes = ['tests/causes-208.test.mjs'], rentre = ['tests/poussee-rentre-204.test.mjs'], croixClavier = ['tests/signes-clavier-204.test.mjs'];
const NU = 'src/interface/numeros.js', DL = 'src/interface/delies.js', FO = 'src/interface/formes.js', TF = 'src/interface/textes/formes.js', CJ = 'src/interface/conseil.js', TO = 'src/interface/trace-ordres.js', LL = 'src/interface/lumiere-lame.js', CM = 'src/interface/camera.js', CT = 'src/interface/controle.js';
const TA = 'src/interface/textes/acte1.js', TG = 'src/interface/textes/gain.js', TN = 'src/interface/textes/fins.js', CC = 'src/interface/ce-qui-a-compte.js', FA = 'src/interface/fin-azur.js', GA = 'src/interface/gain.js', listes = ['tests/listes-204.test.mjs'];
const places = ['tests/fleche-places-219.test.mjs'], parts = ['tests/seconds-signes-204.test.mjs'], marques = ['tests/marques-219.test.mjs'], reunion = ['tests/reunion-204.test.mjs'], vrai = ['tests/dit-vrai-203.test.mjs'];
const SE = 'src/interface/seconds.js', EJ = 'src/interface/ecran-j2.js', TV = 'src/interface/textes/eveil.js';
const le = ['tests/mot-225.test.mjs'];
const croix225 = ['tests/croix-225.test.mjs'], NO = 'src/interface/noms-carte.js', coupes = ['tests/bras-coupe-228.test.mjs'], noms = ['tests/noms-228.test.mjs'];
const MUTATIONS = [
  // (lot T3-1, décision 230 : motifs refaits, la mutation reste la même ; L1, L4 : la ligne du bas attend aussi sous une feuille)
  // [id, nom, fichier, motif, remplacement, essais]
  ['E1', 'le mot naît deux pouls avant', FR, 'BIENTOT = 3,', 'BIENTOT = 2,', le],
  ['E2', 'la flèche et son mot restent une seconde sur un combat fini', FR, 'if (fleches[k].suivi !== lecture)', 'if (lecture - fleches[k].suivi > 10)', le],
  ['E3', 'un combat que rien n\'annonce a sa flèche', FR, 'if (vue.contact[i] > BIENTOT) return;', 'if (i < 0) return;', fleche],
  ['E4', 'celui qui perd le dernier donne le sens et le mot', FR, 'const toi = sien < moi,', 'const toi = sien > moi,', le],
  ['E5', 'la flèche et son mot ne changent jamais de camp', FR, 'if (f.toi !== toi) { f.toi = toi; f.fin = fin; f.grandit = -1; }', 'if (f.toi !== toi) f.grandit = -1;', le],
  ['E6', 'retournée, c\'est une autre flèche', FR, 'if (f.toi !== toi) { f.toi = toi;', 'if (f.toi !== toi) { f.toi = toi; f.cle = naissances++;', retour],
  ['E7', 'l\'autre camp reprend le compte du premier', FR, 'f.toi = toi; f.fin = fin; f.grandit = -1; } else', 'f.toi = toi; f.grandit = -1; } else', le],
  ['E8', 'une flèche change de taille dans la seconde', FR, 'tic - f.grandit >= AVANCE', 'tic - f.grandit >= 0', fleche],
  ['E9', 'chaque combat a son mot', FR, 'const f = fleches[k]; f.mot = false;', 'const f = fleches[k]; f.mot = f.vive;', le],
  ['E10', 'le mot va au combat qui tombe le dernier', FR, 'if (m === null || f.fin < m.fin) m = f;', 'if (m === null || f.fin > m.fin) m = f;', le],
  ['E11', 'le mot change de combat sans une seconde d\'avance', FR, 'if (tient !== null && m.fin > tient.fin - AVANCE) m = tient;', '', le],
  ['E12', 'le mot ne quitte pas son combat', FR, 'if (tient !== null && m.fin > tient.fin - AVANCE) m = tient;', 'if (tient !== null) m = tient;', le],
  ['E13', 'le compte ignore les forces du contact', FR, 'return ici.ligne < 0 || !(exces > 0) || !(m > 0)', 'return ici.ligne < 99 || !(exces > 0) || !(m > 0)', le],   // (motif refondu, décision 260 d)
  ['E14', 'le compte dépasse ce que promet le champ 21', FR, 'n : Math.min(n, Math.max(n - PAR_POULS + 0.1, m / (PERTE * exces)));', 'n : Math.max(n - PAR_POULS + 0.1, m / (PERTE * exces));', le],
  ['E15', 'le compte est plus court que le pouls du champ 21', FR, 'Math.max(n - PAR_POULS + 0.1, m / (PERTE * exces))', 'm / (PERTE * exces)', le],
  ['E16', 'la part perdue n\'est pas celle de la règle', FR, 'export const PERTE = 0.667;', 'export const PERTE = 0.5;', le],
  ['E17', 'la cellule tombera plus tôt, et le compte ne le dit pas', FR, 'else if (fin < f.fin || fin > f.fin + AVANCE) f.fin = fin;', 'else if (fin > f.fin + AVANCE) f.fin = fin;', le],
  ['E18', 'le compte remonte pour moins d\'une seconde', FR, 'else if (fin < f.fin || fin > f.fin + AVANCE) f.fin = fin;', 'else f.fin = fin;', le],
  ['E19', 'le compte ne remonte jamais', FR, 'else if (fin < f.fin || fin > f.fin + AVANCE) f.fin = fin;', 'else if (fin < f.fin) f.fin = fin;', le],
  ['E20', 'le mot écrit « 0 s »', FR, 'f.secondes = Math.max(1,', 'f.secondes = Math.max(0,', le],
  ['E21', 'le compte part de l\'image, et non du contact', FR, 'fin = tic - (tic + SECONDE - 1) % SECONDE + SECONDE', 'fin = tic + SECONDE', le],
  ['E22', 'en pause, une trame refaite du même tic est un autre combat', FR, 'lecture++;', 'lecture = tic;', le],
  ['E23', 'le combat d\'une partie finie garde son mot', FR, 'if (vue.tic < tic) for', 'if (vue.tic < 0) for', le],
  ['E24', 'le mot se tait', SI, 'if (parlee !== null && !apres) motDe(parlee, fleche);', '', le],   // (motif refondu, décision 247)
  ['E25', 'le mot est du côté de la pointe', SI, 'const u = -SENS_X[fleche.vise], w = -SENS_Y[fleche.vise],', 'const u = SENS_X[fleche.vise], w = SENS_Y[fleche.vise],', le],
  ['E26', 'le mot a l\'encre de sa flèche', SI, 'm.couleur = C.orange; m.h = 18 * e; m.ax = o.x', 'm.couleur = o.couleur; m.h = 18 * e; m.ax = o.x', le],
  ['E27', 'le mot n\'a pas de cerne', SI, 'ecrire(ctx, o.texte, o.x, o.y + 0.5 * e, o.couleur, 15, true); else if (o.genre === \'ordreAzur\')', 'ecrire(ctx, o.texte, o.x, o.y + 0.5 * e, o.couleur, 15); else if (o.genre === \'ordreAzur\')', le],
  ['E28', 'loin de sa flèche, rien n\'y tient le mot', SI, 'if (o.nom === \'mot\') tenir(ctx, o); else if', 'if (o.nom === \'mot\') continue; else if', le],
  ['E29', 'le mot garde sa place sous une flèche qui vient', SI, 'if ((q.genre === \'combat\' || (q.genre', 'if (((q.genre', le],
  ['E30', 'une flèche ne prend pas la place d\'un mot', SI, 'else m.posee = false; m.cede = true;', 'else m.posee = false;', le],
  ['E31', 'le mot se pose avant les autres flèches', SI, 'if (q.mot) { parlee = q; fleche = o; }', 'if (q.mot) { fleche = o; motDe(q, o); }', le],
  ['E32', 'trop près d\'un autre texte, le mot ne va pas plus loin', SI, 'm.recule === 0 && reculer(m, texte, long, places);', 'false;', le],
  ['E33', 'le mot est un quatrième texte', SI, '    if (textes < TEXTES_MAX) {\n      if (m.recule', '    if (textes < 99) {\n      if (m.recule', le],
  ['E34', 'le mot ne compte pas parmi les textes', SI, 'if (la) { textes++; if (m.proche) textesPres++; } else m.posee = false;', 'if (!la) m.posee = false;', le],
  ['E35', 'le mot bouge avec la largeur de son compte', SI, 'long = largeur(motCombat(!f.toi, souche, 10), 15) + 8 * e;', 'long = largeur(motCombat(!f.toi, souche, f.secondes), 15) + 8 * e;', le],   // (motif refondu, décision 251 c, 2)
  ['E36', 'la souris dit l\'autre camp que la flèche', SI, 'return phraseCombat(f === undefined || f.toi !== q.soi ? q : { ...q, soi: !f.toi });', 'return phraseCombat(q);', le],
  ['E37', 'la flèche et son mot ne disent rien à la souris', SI, 'return combatA(p.x, p.y, PRES_COMBAT); }', 'return null; }', le],
  ['E38', 'la flèche compte parmi les trois signes', SI, 'cheminer(o); if (q.mot)', 'cheminer(o); retenir(o); if (q.mot)', fleche],
  ['E39', 'toucher le mot n\'ouvre rien', ET, 'perte: \'rivale\',', 'perte: null,', le],
  ['E40', 'toucher la flèche n\'ouvre rien', ET, 'combat: \'rivale\', perte:', 'combat: null, perte:', fleche],
  ['E41', 'le mot est un signe de plus de la première fois', SI, 'o.nom === \'mot\' ? -1 :', 'o.nom === \'mot\' ? RECULE :', le],
  ['E42', 'le mot nomme la mauvaise rivale', TS, '`${nomSouche(cle)} perd ici`', '`${nomSouche(2)} perd ici`', le],   // (motif refondu, décision 251 c, 2)
  // (225 f) le premier mot du sucre
  ['E43', 'le sucre et le tour d\'une autre se comptent chacun seul', AR, 'if (neuf && duSucre(cause)) {', 'if (false) {', sucre],
  ['E44', 'un mot déjà écrit suit chaque bouchée d\'une autre', AR, 'frequente(l, tic, cause, d.cause === null)', 'frequente(l, tic, cause, true)', sucre],
  ['E45', 'une cause d\'un autre remède se compte avec le sucre', AR, 'if (neuf && duSucre(cause)) {', 'if (neuf) {', sucre],
  ['E46', 'seul le tour d\'une autre reçoit le compte des deux', AR, 'compte[a] = compte[b] = compte[a] + compte[b];', 'compte[b] = compte[a] + compte[b];', sucre],
  ['E55', 'la sonde du sucre oublie les épingles mieux placées', 'tools/sondes/sucre-190.mjs', "d.cause === 'sucre' || (d.cause === 'dabord' && d.place === true)", "d.cause === 'sucre'", ['tests/sondes-s2i.test.mjs']],
  ['E56', 'la sonde du sucre compte aussi un « d\'abord » donné', 'tools/sondes/sucre-190.mjs', "(d.cause === 'dabord' && d.place === true)", "d.cause === 'dabord'", ['tests/sondes-s2i.test.mjs']],
  // (225) la sonde du coût en mêlée
  ['E47', 'la même copie passe la première à tous les tics lourds', MEL, '(t + Math.floor(t / 10) + Math.floor(t / 60)) % 2', 't % 2', cout],
  ['E48', 'la dizaine alterne, le pouls non', MEL, '(t + Math.floor(t / 10) + Math.floor(t / 60)) % 2', '(t + Math.floor(t / 10)) % 2', cout],
  ['E49', 'la copie d\'avant est toujours chargée la première', MEL, '(k - 1) % 4 === 0 || (k - 1) % 4 === 3 ? [0, 1] : [1, 0]', 'k > 0 ? [0, 1] : [1, 0]', cout],
  ['E50', 'A B A B au lieu de A B B A', MEL, '(k - 1) % 4 === 0 || (k - 1) % 4 === 3 ? [0, 1] : [1, 0]', 'k % 2 === 1 ? [0, 1] : [1, 0]', cout],
  ['E51', 'à la place contraire, les deux copies échangent leur nom', MEL, 'place.map(q => C[q])', 'C', cout],
  ['E52', 'des essais impairs se jouent', MEL, 'Number(val(\'essais\', 8)) % 4 !== 0', 'false', cout],
  ['E53', 'le bilan ne fait pas de paires', MEL, 'l.length > 0 && l.every(x => x.place !== undefined)', 'false', cout],
  ['E54', 'deux essais de la même place font une paire', MEL, 'l[k + 1] === undefined || l[k].place[0] === l[k + 1].place[0]', 'l[k + 1] === undefined', cout],
  ['F4', 'un contact sans perte a sa flèche', FR, 'vue.contact[i] > 0 && vue.contact[i] !== CONTACT_SANS_PERTE', 'vue.contact[i] > 0', fleche],
  ['F1', 'la flèche a la couleur de celui qui perd', SI, 'o.azur = !q.toi; o.couleur = q.toi ? C.or : C.bleu;', 'o.azur = q.toi; o.couleur = q.toi ? C.bleu : C.or;', fleche],
  ['F2', 'la flèche se pose du côté de celui qui perd', SI, 'duCoteGagnant(vue, a, b, f.toi, u, w,', 'duCoteGagnant(vue, a, b, !f.toi, u, w,', cote],
  ['F5', 'une seule taille de flèche', FR, 'return n >= FORCE_DURE; }', 'return false; }', fleche],
  ['F6', 'la taille compte tout le combat, et non ce qui tombe ici', FR, 'pasDe(vue, i, j) <= PRES_FRONT) n +=', 'pasDe(vue, i, j) <= 99) n +=', fleche],
  ['F8', 'deux combats loin l\'un de l\'autre n\'ont qu\'une flèche', FR, 'PRES_COMBAT = 8;', 'PRES_COMBAT = 80;', fleche],
  ['F16', 'un corps loin d\'elle suffit à la flèche', CG, 'if (!vu && s > demi + jusqu.corps) return false; ', '', places],
  ['F34', 'la flèche passe par le corps de celui qui perd', CG, 'else if (!vu || d - s > jusqu.bout) return false;', '', places],
  ['F35', 'sans aucun corps, la flèche montre le vide', CG, 'return vu;\n}', 'return true;\n}', places],
  ['F17', 'posée de côté, la flèche montre le vide', SI, 's = sensDe(Math.atan2(-dy, -dx))', 's = sensDe(Math.atan2(0, -dx))', places],
  ['F24', 'la flèche montre ce qui est entre elle et la cellule qui tombe', SI, '(claire && !degagee(', '(false && !degagee(', places],
  ['F25', 'sans place dégagée, la flèche se tait', SI, 'relier(o, f, true, true) || relier(o, f, true, false);', 'relier(o, f, true, true);', fleche],
  ['F37', 'la place manque pour une grande : aucune flèche', SI, 'toucher(o, f, false) || toucher(o, f, true) || relier(o, f, false, true) || relier(o, f, true, true) || relier(o, f, true, false);', 'toucher(o, f, false) || relier(o, f, false, true);', cote],
  ['F38', 'la place vient à manquer : elle ne rapetisse pas', SI, 'else if (vautLa(o, f, i, X, Y, o.vise, petite, tenir)) ici = o.petite = true;', '', cote],
  ['F39', 'la place revient : elle reste petite', SI, '{ ici = true; o.petite = false; }', '{ ici = true; if (o.petite) o.l = o.h = petite; }', cote],
  ['F40', 'la flèche hésite entre ses deux tailles', SI, 'grande, o.petite ? (o.fil ? PRENDRE : TOUCHER) : tenir)', 'grande, tenir)', cote],
  ['F41', 'une petite flèche n\'a pas la place de grandir', SI, 'l = FLECHES[petite ? 0 : 1] * e, s0 =', 'l = FLECHES[petite || !f.forte ? 0 : 1] * e, s0 =', places],
  ['F42', 'le contact bouge d\'une case : la flèche change de place', CG, 'TENIR = Object.freeze({ trait: 24, corps: 5, bout: 3.5, contact: 0, couvre: 4 })', 'TENIR = TOUCHER', touche],
  ['F43', 'un panneau s\'ouvre sur elle : elle attend une seconde', SI, ' && !touche(o, x, y, panneaux) && !surCroix(x, y, o.l, o.h) && !surLui(', ' && !surCroix(x, y, o.l, o.h) && !surLui(', cote],
  ['F44', 'mal placée, elle bouge aussitôt', SI, 'tic - o.depuis < PATIENCE) && !dehors(', 'false) && !dehors(', cote],
  ['F45', 'la carte change de taille : la flèche change d\'endroit', SI, 'zoome = o.posee && o.echelle !== camera.echelle, avant', 'zoome = false, avant', places],
  ['F26', 'un signe de ce qui n\'est qu\'à Azur garde sa place devant une flèche', SI, 'q.demandee && q.montree && !q.cede && dessus(', 'q.demandee && q.montree && dessus(', fleche],
  ['F27', 'un signe d\'Azur reste une seconde sous la flèche', SI, '(o.cede || touche(', '(touche(', fleche],
  ['F28', 'son cœur est entre la flèche et sa cellule', SI, '(i - i % vue.W) / vue.W, p); reserves.ajouter(p.x, p.y, la, la); }', '(i - i % vue.W) / vue.W, p); }', ['tests/signes-parlants-241.test.mjs']],
  ['F18', 'la flèche suit la première cellule de case en case', SI, 'if (!duCombat(f, j, a, b, PRES_COMBAT)) continue;', 'if (!duCombat(f, j, a, b, 0)) continue;', places],
  ['F20', 'sans les couleurs, la flèche d\'Azur est la tienne', DE, 'if (azur) ctx.lineTo(', 'if (false) ctx.lineTo(', fleche],
  ['F23', 'un signe ou une flèche se pose sur ce que l\'écran tient déjà', SI, 'if (dehors(x, y, o.l, o.h) || touche(o, x, y, reserves.n)) return false;', 'if (dehors(x, y, o.l, o.h)) return false;', bras],
  ['F11', 'la carte écrit encore le combat', LE, 'optionsRess.muets = muets;', 'optionsRess.muets = null;', front],
  ['F12', 'le combat se dit en pouls', TR, 'const enMoins = n => `en moins de ${6 * n} s`;', 'const enMoins = n => `dans ${n} pouls`;', front],
  ['F13', 'un combat lent ne se dit pas à la souris', RE, 'modele.combats.push(dit); if (K[mieux] > TOMBE_MAX) continue;', 'if (K[mieux] > TOMBE_MAX) continue; modele.combats.push(dit);', front],
  ['F14', 'la carte de lecture ne porte pas le mot du front', HU, 'if (dite !== null) lignes.unshift(dite);', '', front],
  ['C1', 'l\'anneau reste plein', DE, 'RESTE[0] = bord * Math.min(1, part);', 'RESTE[0] = bord;', coupe],
  ['C2', 'la coupe la plus lointaine a la phrase', SI, 'annonces.lignes[rangs[k - 1]].decompte > l.decompte', 'annonces.lignes[rangs[k - 1]].decompte < l.decompte', coupe],
  ['C3', 'chaque coupe a sa phrase', SI, 'dite = dite || coupe;', '', coupe],
  ['C4', 'le sort prend la phrase de la coupe', SI, 'coupe = l.genre === G.coupeEtrangere; annoncer(l, coupe && !dite);', 'coupe = l.genre === G.coupeEtrangere; annoncer(l, !dite);', coupe],
  ['C5', 'un cœur épargné a des mâchoires', SI, 'l.genre === G.sort && l.cible === JOUEUR', 'l.genre === G.sort', coupe],
  ['C6', 'la coupe s\'écrit deux fois', SI, '\'service\', \'poussee\', \'coupeEtrangere\', \'sort\',', '\'service\', \'poussee\', \'sort\',', coupe],
  ['C7', 'aucun trait ne mène à l\'endroit visé', SI, 'if (o.genre !== \'combat\') fil(ctx, o);', 'if (o.genre !== \'combat\') ;', coupe],
  ['C8', 'la parade ne dépend pas des Appels libres', SI, 'cible: q.cible, libres: jetonsVus(vue).libres, faim:', 'cible: q.cible, libres: 3, faim:', coupe],
  ['C9', 'l\'endroit visé ne dit rien à la souris', SI, '<= 10 * e) return phraseDe(o);', '<= 0) return phraseDe(o);', coupe],
  ['C10', 'toucher la coupe n\'ouvre rien', ET, "coupeAzur: 'epingleRivale'", 'coupeAzur: null', coupe],
  ['C11', 'le toucher ne connaît pas les signes', SI, 'if (entree.noter) for', 'if (entree.rien) for', coupe],
  ['C12', 'la coupe se pose sur le cœur', SI, 'for (let k = 0; k < s.coeurs.length; k++) {', 'for (let k = 0; k < 0; k++) {', coupe],
  ['C13', 'les secondes d\'un signe s\'arrêtent en dessous', SI, 'const s = Math.ceil(l.decompte / 10);', 'const s = Math.floor(l.decompte / 10);', coupe],
  ['C14', 'la coupe cherche mieux pendant son compte', SI, 'o.fidele = true; o.couleur = C.rouge;', 'o.couleur = C.rouge;', coupe],
  // (T2b-15, décision 241 a) B1, B2, B3 (le signe d'un bras selon sa cause, et sous une coupe) sont parties avec les pastilles : un mot par état, mutations-t2b15.mjs, E, A et S
  ['B4', 'les bras qui se perdent passent après les autres', SI, 'bras(0); parts(false); mis.clear(); neuf = false; for (let tour = 0; tour < 3; tour++) for (let rang = 1; rang < ETATS.length; rang++) bras(rang, tour);', 'parts(false); mis.clear(); neuf = false; for (let tour = 0; tour < 3; tour++) for (let rang = 1; rang < ETATS.length; rang++) bras(rang, tour); bras(0);', bras],   // (motif refondu, décision 247)
  ['B5', 'quatre signes près du contact', SI, 'SIGNES_MAX = 3,', 'SIGNES_MAX = 4,', bras],
  ['B6', 'le bras d\'une épingle passe avant la coupe', SI, 'azurAnnonce(0); combats(); if (pressee()) motDeLui(); azurAnnonce(1); coeurs(2);\n    motsCourts(); bras(0);', 'bras(0); azurAnnonce(0); combats(); if (pressee()) motDeLui(); azurAnnonce(1); coeurs(2);\n    motsCourts();', bras],   // (motif refondu, décision 247)
  ['B7', 'un signe loin du contact compte parmi les trois', SI, 'if (o.montree && o.proche) { if (pres', 'if (o.montree) { if (pres', bras],
  ['B9', 'le temps d\'un bras se dit en minutes', TS, 'phraseArret(nu(ligne), tic, souche, enSecondes)', 'phraseArret(nu(ligne), tic, souche)', bras],
  ['B10', 'le compte d\'un bras s\'arrondit au-dessus, quand sa feuille arrondit au-dessous', TS, 'Math.max(1, Math.floor(tics / 10))', 'Math.max(1, Math.ceil(tics / 10))', bras],
  ['B11', 'une épingle seule a un numéro', SI, 'modele.services.length > 1 && numeros() ? q.rang ?? 0 : 0', 'q.rang ?? 0', bras],
  ['B12', 'la carte écrit encore ce qui arrête un bras', SI, "new Set(['tombe', 'usure',", "new Set(['tombe',", bras],
  ['B13', 'un bras qui grandit de ses secondes se pose sur son épingle', SI, 'if (o.posee && (o.large > 0 || (o.genre === \'bras\' && Math.abs(o.dx) > o.avant / 2)) && o.l !== o.avant)', 'if (false)', bras],
  ['B14', 'le signe d\'un bras n\'ouvre rien', ET, 'bras: \'epingle\', brasCoupe:', 'bras: null, brasCoupe:', bras],
  ['B15', 'une épingle sans signe ne dit rien à la souris', SI, 'return epingle(q) ?? combatA(x, y); }', 'return combatA(x, y); }', bras],
  ['B16', 'ta Morsure qui s\'éteint est un bras bloqué', SI, '(finit(o) ? \'finit\' : null)', '(finit(o) ? \'bloque\' : null)', bras],
  ['B17', 'l\'anneau d\'un bras part au milieu de son compte', SI, 'o.part = q.dans / DERNIERES;', 'o.part = q.dans / 200;', bras],
  ['B18', 'le signe couvre la tête de son épingle', SI, 'for (let k = 0; k < s.epingles.length; k++) { const q = s.epingles[k]; reserves', 'for (let k = 0; k < 0; k++) { const q = s.epingles[k]; reserves', bras],
  ['X1', 'la croix d\'une rupture s\'écrit encore', SI, "'sort', 'rupture', 'saut'", "'sort', 'saut'", croix],
  ['X2', 'une croix ne dit pas quoi faire', RE, 'dit: ligneRupture(cause, souche, reste), t0', 't0', croix],
  ['X3', 'une croix se lit de trop loin', SI, 'jusqua(x, y, o.x, o.y, o.x, o.y) <= 10 * e', 'jusqua(x, y, o.x, o.y, o.x, o.y) <= 30 * e', croix],
  ['X4', 'la flèche du cœur ne se lit qu\'à son bout', SI, 'jusqua(x, y, o.x0, o.y0, o.x1, o.y1) <= 10 * e', 'jusqua(x, y, o.x1, o.y1, o.x1, o.y1) <= 10 * e', croix],
  ['X5', 'un passage fermé pour une cellule', RE, 'delie >= ROMPU_MIN && t', 'delie > 0 && t', croix],
  ['X6', 'une annonce parée se tait', RE, "annonces.push({ cle: 'paree', texte: coupe ? sansCoupe(t, a1, souche, texte, issue) : ligneParee(a3, texte, issue), presse: coupe });", '', croix],   // (refait à T2b-14)
  ['X7', 'le passage perdu ne dit pas sa cause', RE, 'texte: PASSAGE_PERDU, dit: texteChuteRelier(a2), t0', 'texte: PASSAGE_PERDU, t0', croix],
  ['X8', 'un passage fermé ne dit rien à la souris', RE, 'texte: passageFerme(souche), dit, t0', 'texte: passageFerme(souche), t0', croix],
  ['X9', 'le trou garde la phrase de sa naissance seulement', RE, 'dit: ligneTrou(o.n), t0: L[k].t0', 't0: L[k].t0', croix],
  ['K1', 'un cœur en route porte encore son mot', SI, 'if (m === null || m === 0 || m < -1) {', 'if (m === null || m < -1) {', coeur],
  ['K2', 'un cœur dont le corps gagne porte le mot', SI, 'if (m === null || m === 0 || m < -1) {', 'if (m === null || m === 0) {', coeur],
  ['K3', 'un cœur repu porte la goutte', SI, 'm = T[b + CO_X] < 0 || (T[b + CO_REPU] & 1) === 1 ? null : marcheDuCoeur(vue, r); if', 'm = T[b + CO_X] < 0 ? null : marcheDuCoeur(vue, r); if', coeur],   // (motif refondu, décision 247)
  ['K4', 'un cœur qui ne reçoit rien a la couleur d\'un autre', SI, 'o.couleur = affame(r) ? C.orange : C.or;', 'o.couleur = C.or;', coeur],
  ['K5', 'le départ se compte en pouls', SI, 'motDepart(Math.max(1, Math.ceil(departDuCoeur(vue, r) / 10)))', 'motDepart(Math.max(1, Math.ceil(departDuCoeur(vue, r) / 60)))', coeur],   // (motif refondu, décision 247)
  ['K6', 'un flocon vide n\'a plus de mot (forme d\'avant 228 b)', SI, '\'fleche\', \'azur\', \'reste\',', '\'fleche\', \'vide\', \'azur\', \'reste\',', coupes],
  ['K7', 'les mots de la flèche du cœur reviennent', LE, "if (fleche !== null && muets !== null && muets.has('fleche'))", 'if (false)', coeur],
  ['K8', 'la flèche part avec ses mots', LE, 'fleche.l = 0; if (!fleche.trait) fleche = null;', 'fleche.l = 0; fleche = null;', coeur],
  ['K9', 'un second cœur n\'est pas creux', LE, 'o.second = (C[b + CO_REPU] & REPU_PROVISOIRE) !== 0;', 'o.second = false;', coeur],
  ['K10', 'un second cœur parle de faim', SI, 'const coeur = r => (second(r) ? PHRASE_SECOND : ', 'const coeur = r => (false ? PHRASE_SECOND : ', coeur],
  ['K11', 'la flèche du cœur ne se lit pas', SI, 'if (mene < 0 || !f || !f.trait) return null;', 'if (true) return null;', coeur],
  ['K12', 'la phrase compte en pouls', TS, 'part dans ${Math.max(1, Math.ceil(depart / 10))} s,', 'part dans ${Math.max(1, Math.ceil(depart / 60))} pouls,', coeur],
  ['K13', 'sans Appel libre, la phrase en conseille un', TS, ': phraseFaim(marche, { gain, affame, libres });', ': phraseFaim(marche, { gain, affame, libres: 1 });', coeur],
  ['K14', 'le second cœur se dessine plein', LE, 'if (c.second) { ctx.fillStyle', 'if (false) { ctx.fillStyle', coeur],
  ['P1', 'un signe se pose sur le contact', SI, 'return auContact(x, y, o.l, o.h, loin) >= loin;', 'return true;', front],
  ['P2', 'un signe change de place à la première meilleure place', SI, 'PATIENCE = 10;', 'PATIENCE = 1;', front],
  ['P3', 'un signe sous un panneau y reste sa seconde', SI, 'o.cede || touche(o, o.ax + o.dx, o.ay + o.dy, panneaux) || surCroix', 'o.cede || surCroix', coupe],
  ['P4', 'aucune réserve n\'est un panneau', SI, 'panneaux = reserves.n;', '', coupe],
  ['P5', 'les panneaux ne se mesurent que sous une bulle', 'src/interface/ecran-j2.js', ' || muets !== null || m.feuille != null);', ' || m.feuille != null);', ['tests/fenetre-s1.test.mjs']],
  ['T1', 'un contact sans perte se tait', SI, 'return frontCalme(soucheDe(vue, org));', 'return null;', front],
  // A : ce qui est à Azur (206 b et c, 204 c)
  ['A1', 'son cœur n\'a pas de signe', SI, 'if (i < 0 && !perdu()) return;', 'if (i >= 0 || !perdu()) return;', azur],
  ['A2', 'son Humeur est dite, même nulle', TS, '${humeur === 0 ? \'\' :', '${false ? \'\' :', azur],   // (motif refondu, T3-1 : l'Humeur vient en dernier ; décision 244 : celle d'Azur ne se dit plus)
  ['A4', 'là où elle vient manger, rien', SI, 'if (faim === (quoi === 0) && (faim || (force(l) < 0 && muet(l)))) epingler(l);', 'if (!faim && quoi === 1 && force(l) < 0 && muet(l)) epingler(l);', azur],
  ['A5', 'toutes ses épingles sont dites « elle vient manger »', SI, 'faim: vientMangerLa(vue, q, souche)', 'faim: true', azur],
  ['A6', 'sa Morsure annoncée n\'a pas de signe', SI, 'l.genre === G.morsure && l.cible === JOUEUR ? 1 : -1', '-1', azur],
  ['A7', 'sa Morsure pour une autre a un signe', SI, 'l.genre === G.morsure && l.cible === JOUEUR ? 1', 'l.genre === G.morsure ? 1', azur],
  ['A8', 'un reste use encore, même mort de faim', SI, '${phraseReste(souche, resteUse(vue, i))}', '${phraseReste(souche, true)}', azur],
  ['A12', 'd\'une part à une autre, le même signe saute', SI, '2000 + q.numero % 900', '2000', azur],
  ['A9', 'ce qui est à elle passe avant tes bras', SI, 'azurAnnonce(0); combats(); if (pressee()) motDeLui(); azurAnnonce(1); coeurs(2);\n    motsCourts();', 'azur(); azurAnnonce(0); combats(); if (pressee()) motDeLui(); azurAnnonce(1); coeurs(2);\n    motsCourts();', azur],   // (motif refondu, décision 247)
  ['A10', 'toucher son cœur n\'ouvre rien', ET, 'coeurAzur: \'rivale\'', 'coeurAzur: null', azur],
  ['A11', 'la carte écrit encore son nom', SI, '\'fleche\', \'azur\', \'reste\',', '\'fleche\', \'reste\',', azur],
  // N : un nombre porte son mot (208 a et b, 1), et 204-1
  ['N1', 'le temps d\'un bras s\'écrit sans son mot', TS, 'motExtinction = comptes(\'Appel s\\\'éteint\')', 'motExtinction = comptes(\'\')', nombres],
  ['N2', 'le compte d\'un bras s\'écrit dès qu\'il court', SI, 'o.dans !== null && o.dans <= DERNIERES', 'o.dans !== null', nombres],
  ['N3', 'le départ du cœur s\'écrit de loin', SI, 'depart >= 0 && depart <= DERNIERES ? 2', 'depart >= 0 ? 2', nombres],   // (motif refondu, décision 247)
  ['N4', 'une seconde coupe écrit son temps', SI, 'ecrite ? motCoupeCourt(s) : null', 'motCoupeCourt(s)', nombres],
  ['N5', 'une coupe sans place pour sa phrase se tait', SI, 'ecrite ? motCoupeCourt(s) : null', 'null', nombres],
  ['N6', 'quatre textes sur la carte', SI, 'TEXTES_MAX = 3', 'TEXTES_MAX = 9', nombres],
  ['N7', 'deux textes près d\'un contact', SI, 'TEXTES_PRES = 1', 'TEXTES_PRES = 9', nombres],
  ['N8', 'les textes de l\'écran ne comptent pas', SI, 'centre(b); textes++;', 'centre(b);', nombres],
  ['N9', 'un signe dont le texte change repart ailleurs', SI, 'if (o.posee && (o.large > 0 || (o.genre === \'bras\' && Math.abs(o.dx) > o.avant / 2)) && o.l !== o.avant)', 'if (false)', nombres],
  // D : le trait d'un bras coupé (208 b, 3)
  ['D1', 'le trait d\'un bras coupé reste plein', RE, 'if (o.coupe) { tracerCoupe(', 'if (false) { tracerCoupe(', trait],
  ['D2', 'le trait passe la croix', RE, 'ctx.lineTo(o.x0, o.y0); ctx.lineTo(o.xc, o.yc); ctx.stroke(); }', 'ctx.lineTo(o.x0, o.y0); ctx.stroke(); }', trait],
  ['D3', 'la croix d\'une autre rupture', FI, 'if (q.soi === true && loin(q.x, q.y) <= PRES_CROIX) c = q;', 'if (q.soi === true) c = q;', trait],
  ['D4', 'la rupture d\'Azur est la tienne', FI, 'if (q.soi === true && loin', 'if (loin', trait],
  ['D5', 'le trait saute quand la croix de la rupture s\'efface', FI, 'loin(avant.x, avant.y) <= PRES_CROIX) c = avant;', 'false) c = avant;', trait],
  ['D6', 'un bras coupé ne dit rien le long de son trait', SI, '<= 8 * e || jusqua(x, y, f.ax, f.ay, f.x, f.y) <= 8 * e)) return epingle(q); }', '<= 0)) return epingle(q); }', trait],
  ['D8', 'le trait dépasse la croix, et y revient', FI, '{ f.ax = f.x; f.ay = f.y; }', '{}', trait],
  ['D7', 'le liseré orange d\'un bras qui s\'use vient au milieu de son compte', RE, '(muets === null || o.dans <= DERNIERES)', 'true', trait],
  // L : la ligne du bas (206 d, 208 b, 4)
  ['L1', 'la bulle et la ligne du carnet se couvrent', LB, 'return bulle !== null || feuille ? null : carnet.ligne();', 'return carnet.ligne();', bulles],
  ['L2', 'la ligne remplacée n\'attend pas', LB, 'if (oui) depuis = t; else', 'if (oui) return; else', bulles],
  ['L3', 'la ligne perd le temps passé sous la bulle', LB, 'perdu += Math.max(0, t - depuis);', '', bulles],
  ['L4', 'une ligne qui répète la bulle revient après elle', LB, 'bulle !== null ? !redite(bulle, dite)', 'bulle !== null ? true', bulles],
  ['L5', 'la bulle pend sous le bas de la ligne', HU, 'bas = C.y + C.h - h;', 'bas = C.y;', bulles],
  ['L6', 'la bulle couvre ce qu\'elle désigne', HU, 'let couvre = u > 0 && v > 0 ? u * v * 100 : 0;', 'let couvre = 0;', bulles],
  ['L7', 'elle couvre la légende d\'une lentille', HU, 'z.liste[10] = legende !== null ? legende.place : null;', 'z.liste[10] = null;', bulles],
  ['L8', 'elle redescend à la première place libre', HU, 'if (meme && couvertureBulle(', 'if (false && couvertureBulle(', bulles],
  ['L9', 'elle monte plus haut que l\'écran plutôt que de se faire étroite', HU, 'for (let y = bas; y >= marge; y -= PAS_LIGNE * e)', 'for (let y = bas; y >= -1e4; y -= PAS_LIGNE * e)', bulles],
  ['L10', 'ce qu\'elle désigne n\'est pas entouré', SI, 'else if (bulle.vise !== null) coins(ctx, bulle.vise);', '', bulles],
  ['L11', 'une bulle partie entoure encore', SI, 'if (bulle && !bulle.partante) {', 'if (bulle) {', bulles],
  ['L12', 'les coins se ferment en cadre', DE, 'Math.min(12 * e, 0.3 * l, 0.3 * h)', 'Math.max(l, h) / 2', bulles],
  ['M1', 'la Lame sans Appel libre perd ses tirets', BA, "attribut(f.b, 'data-prive', prive !== null ? '1' : '0');", '', mots],
  ['M2', 'la phrase de la Lame ne vient pas au survol', BA, "b.addEventListener('pointerenter', venir); ", '', mots],
  ['M3', 'la phrase de la Lame ne vient pas au clavier', BA, "b.addEventListener('focus', venir); ", '', mots],
  ['M4', 'un doigt posé compte pour un survol', BA, "if (ev?.pointerType !== 'touch') survolee = c.nom;", 'survolee = c.nom;', mots],
  ['M5', 'avec un Appel libre, la phrase vient encore', BA, "survolee === 'lame' && !(libres > 0) ?", "survolee === 'lame' ?", mots],
  ['M6', 'la phrase reste quand la souris est partie', BA, 'if (survolee === c.nom) survolee = null; };', '};', mots],
  ['M7', 'elle prend la place de l\'ordre armé', BA, 'aideOrdre(etat, libres, eclaire, attente) ?? (survolee', 'null ?? (survolee', mots],
  ['M8', 'un lecteur d\'écran ne sait pas qu\'il manque un Appel', BA, 'f.b.setAttribute(\'aria-label\', prive.nom);', '', mots],
  ['M9', 'un passage fermé ne dit pas par quoi', RE, 'const org = fermeur(vue, i),', 'const org = 0,', croix],
  ['M10', 'une Morsure qui s\'éteint est dite un Appel', SI, 'dire(o, motMorsure(', 'dire(o, motExtinction(', nombres],
  ['M11', 'le départ du cœur s\'arrondit au pouls', VU, 'Math.max(1, Math.ceil(t / 10)); };', '6 * Math.ceil(t / 60); };', depart],
  ['M12', 'une durée des textes d\'ordre se dit en pouls', 'src/interface/textes/ordres.js', ' dans ton corps en 18 s`', ' dans ton corps en 3 pouls`', mots],   // (refondu au lot T3-5, décision 254 c, 4 : la phrase dit où va ce S ; formes d'avant : « S en 18 s${cote », et avant T3-2 « S en 18 s`); »)
  ['L13', 'les coins ne prennent que la pointe d\'une épingle', SI, 'y = q.y - SOMMET_EPINGLE / 2; l = 2 * RAYON_TETE + 14 * e; h = SOMMET_EPINGLE + 14 * e;', '', bulles],
  ['G1', 'un signe qui passe a sa phrase', PR, 'tic - depuis[k] < VU ||', '', fois],
  ['G2', 'la phrase reste quand son signe est parti', PR, 'courante < 0 || signes.premiers[courante] !== null', 'true', fois],
  ['G3', 'une phrase partie trop tôt compte pour dite', PR, 'if (age >= lueDe(courante)) vu |=', 'vu |=', fois],
  ['G4', 'une phrase lue revient', PR, 'if (age >= lueDe(courante)) vu |= 1 << courante;', '', fois],
  ['G5', 'elles se disent dans l\'ordre du masque, et non dans celui de l\'urgence', PR, 'const k = URGENCE[r];', 'const k = r;', fois],
  ['G6', 'cachée, elle vieillit', PR, 'if (!cachee) age += passe;', 'age += passe;', fois],
  ['G7', 'ses coins sont autour de ce que le signe nomme', SI, 'if (bulle.signe >= 0) coinsDuSigne(ctx, premiers[bulle.signe]); else if', 'if', fois],
  ['G8', 'un bras coupé n\'a pas de première fois', SI, 'coupee.wy = f.y; premiers[COUPE] = coupee;', 'coupee.wy = f.y;', fois],
  ['G9', 'fermée à la croix, elle revient', PR, 'vu |= 1 << courante; finir();', 'finir();', fois],
  ['G10', 'le texte ne suit pas le temps du signe', PR, 'if (efface < 0) suivre(L[courante], signes); return;', 'return;', fois],
  ['G11', 'les signes dits restent quand la campagne s\'efface', EN, 'memoire.removeItem(CLE_SIGNES);', '', fois],
  ['G12', 'les signes dits se gardent avec les bulles', EN, 'signes: () => masque(CLE_SIGNES),', 'signes: () => masque(CLE_RENCONTRES),', fois],
  ['G13', 'la page montre les signes d\'une rivale là où il n\'y en a pas', TS, 's.notion === undefined || (Array.isArray(notions) && notions.includes(s.notion))', 'true', fois],
  ['G14', 'un signe de la page n\'a pas de dessin', LS, 'if (c) { c.scale(FIN, FIN); dessin(c); }', '', fois],
  ['G15', 'la page donne à la flèche d\'une rivale la couleur de la tienne', LS, '1, 0, 30, C.bleu, true, 1)', '1, 0, 30, C.or, true, 1)', fois],
  ['G16', 'la phrase passe d\'un signe à un autre pareil', SI, 'if (premiers[k] === null || o.cle === cles[k]) premiers[k] = o;', 'if (premiers[k] === null) premiers[k] = o;', fois],
  ['G17', 'une bulle de première rencontre attend la phrase d\'un signe', PJ, 'rencontres.bulle() ?? premieres.bulle()', 'premieres.bulle() ?? rencontres.bulle()', fois],
  ['R1', 'un bras que rien ne sert dit encore « en attente »', SI, 'fond: f, dans: q.dans,', 'fond: null, dans: q.dans,', causes],
  ['R2', 'sans sucre, il dit d\'abord ce qu\'il faut faire, comme à dix secondes', TR, '(cause.cause === \'sucre\' ? `', '(false ? `', causes],
  ['R3', 'une épingle mieux placée ne passe pas d\'abord : « il attend du sucre »', AR, 'premiere === 0 ? (servie >= 0 && ARRET_PLACE * servie < plus ? servi : 0) :', 'premiere === 0 ? 0 :', causes],
  ['R4', 'la plus servie passe avant elle-même', AR, '(servie >= 0 && ARRET_PLACE * servie < plus ? servi : 0)', 'servi', causes],
  ['R5', 'derrière une épingle mieux placée, son signe vient à cinq secondes', AR, 'S.cause === \'sucre\' || (S.cause === \'dabord\' && S.place) ? tic', 'S.cause === \'sucre\' ? tic', causes],
  ['R6', 'on lui dit de retirer un [D\'abord] que personne ne porte', TR, 'arret.cause === \'dabord\' && arret.place ? \'place\' : arret.cause', 'arret.cause', causes],
  // (T2b-15, décision 241 a) R7, « bloqué, sans dire que c'est le sucre », est partie avec la pastille ; mutations-t2b15.mjs, E
  ['R8', 'une part qui vit seule sur le flocon n\'en dit rien', AR, 'if ((tient ??= corpsQuiTient(vue))[y * vue.W + x] === 0) S.cause = \'seule\'; else if', 'if', causes],
  ['R9', 'un second cœur tient un flocon', RO, '(seconds || (coeurs', '(true || (coeurs', causes],
  ['R10', 'la feuille n\'en dit la cause que quand son compte court', HU, ' || retenu.cause === \'seule\' || O[b + OR_SERVIE] === 0)', ')', causes],
  ['R11', 'la feuille dit deux fois que rien ne pousse', HU, 'return dite && (premiere === 0 || premiere === r + 1) ? null : ', 'return ', causes],
  ['R12', 'la page ne donne pas les causes au panneau', PJ, 'causes: ressenti.modele.causes, ', '', causes],
  ['R13', 'arrivé, il lui manque des cellules : il ne dit pas pourquoi', AR, 'else if (servie === 0 && O[b + OR_TENUES] < O[b + OR_SEUIL])', 'else if (false)', causes],
  ['R14', 'entre le sucre et une épingle mieux placée, le mot change à la seconde', AR, 'cause === \'dabord\' && place ? REMEDES.sucre : ', '', causes],
  ['R15', 'ses cellules tenues cachent la cause', TS, '`${tenu} ${retenu}`', 'tenu', causes],
  ['R16', 'au contact, la cause change à chaque tic', AR, ' && !frequente(l, tic, S.cause)) return;', ' && false) return;', causes],
  ['R17', 'toutes ses cellules prises, il attend encore', AR, 'servie === 0 && O[b + OR_TENUES] < O[b + OR_SEUIL]', 'servie === 0', causes],
  // 204 a : un bras qui se rétracte n'est plus « déjà là » ; « bras » partout
  ['U1', 'la trame ne dit pas quel bras se rétracte', 'src/logique/rendre.js', 'PL_RENDUE * (rendue[i] !== 0 ? 1 : 0)', '0', rentre],
  ['U2', 'tout le corps passe pour un bras qui se rétracte', 'src/logique/rendre.js', 'PL_RENDUE * (rendue[i] !== 0 ? 1 : 0)', 'PL_RENDUE', rentre],
  ['U3', '[Poussée] se grise sur un bras qui se rétracte', 'src/interface/offre.js', ' && (vue.porteeLame[y * W + x] & PL_RENDUE) === 0', '', rentre],
  ['U4', 'l\'écran dit encore « branche »', 'src/interface/textes/gain.js', '\'Ton bras se rétracte\'', '\'Ta branche se rétracte\'', mots],
  // 204-4 : au clavier, la croix lit
  ['V1', 'la croix du clavier ne lit rien', HU, 'if (!lu && signes !== null && e.croix', 'if (false && e.croix', croixClavier],
  ['V2', 'la croix lit par-dessus sa feuille ouverte', HU, 'e.croix && !e.feuille &&', 'e.croix &&', croixClavier],
  ['V3', 'la croix passe avant la souris', HU, 'if (!lu && signes !== null && e.croix', 'if (signes !== null && e.croix', croixClavier],
  ['V4', 'la croix ouvre une carte là où aucun signe n\'a de mot', HU, 'if (dite !== null) lu = q;', 'lu = q;', croixClavier],
  ['V5', 'la flèche d\'une rivale a la forme de la tienne', DE, 'if (azur) ctx.lineTo(', 'if (false) ctx.lineTo(', croixClavier],
  // W : les listes laissées à ce lot (204 e : 192 e, 193 c, 197 f, 199 d, 203 b)
  ['W1', 'une seule épingle porte un numéro', NU, 'return n > 1 ? NUMEROS.epingles : n === 1', 'return n > 0 ? NUMEROS.epingles : n === 1', listes],
  ['W2', 'les épingles gardent leurs numéros pendant qu\'on pose une Route', NU, 'if (pointsDe(etat.arme ?? null) !== null || (etat.visee?.depart ?? null) !== null) return NUMEROS.esquisse;\n', '\n', listes],
  ['W3', 'deux numérotations pendant « Remplacer quelle épingle ? »', NU, 'if ((etat.question ?? null) !== null) return NUMEROS.question;', '', listes],
  ['W4', 'la tête d\'une épingle ne porte plus son numéro', LE, 'if (p.chiffre !== \'\') { ctx.fillStyle = COULEURS.epingleBord; ctx.font = POLICE_NUMERO; ctx.fillText(insecable(p.chiffre), x, y - TETE_EPINGLE); ctx.font = police; continue; }', '', listes],
  ['W5', 'le numéro d\'une épingle n\'est pas celui des feuilles', LE, 'numerotees ? CHIFFRES[r + 1] : \'\'', 'numerotees ? CHIFFRES[EP_LIGNES - r] : \'\'', listes],
  ['W6', 'une Route garde tous ses rangs à côté d\'épingles numérotées', TO, 'numeros === NUMEROS.jalons ? CHIFFRES[k] :', 'numeros !== NUMEROS.esquisse ? CHIFFRES[k] :', listes],
  ['W7', 'le jalon où va la Route ne dit pas le numéro de son épingle', TO, 'numeros === NUMEROS.epingles && k === courant ? CHIFFRES[r + 1] : \'\'', '\'\'', listes],
  ['W8', 'les jalons qu\'on pose n\'ont plus de rang', TO, 'numeros === NUMEROS.esquisse ? CHIFFRES[n + 1] : \'\'', '\'\'', listes],
  ['W9', 'numérotée, Tenir perd sa forme', LE, 'if (p.chiffre !== \'\' && p.type === \'tenir\') carreEpingle(x, y); else', '', listes],
  ['W10', '« Au contact » ailleurs qu\'au contact', HU, 'tenue: F[l * CT_LARGEUR + CT_TENUE], ici: false }', 'tenue: F[l * CT_LARGEUR + CT_TENUE], ici: true }', listes],
  ['W11', 'une force négative écrite telle quelle', TA, 'return f < 0 ? `${ou} : elle pousse plus fort que toi. Mords un bras plus fin.` : `', 'return `', listes],
  ['W12', 'la zone de la Lame ne se voit plus sur le sol', LL, '0.13)\'', '0.07)\'', listes],
  ['W13', 'la puce d\'une forme n\'ouvre rien', CT, ' ?? trouver({ genre: \'forme\', numero: k, t })', '', listes],
  ['W14', 'la feuille d\'une forme lui survit', CT, 'feuille.genre === \'forme\' && ligneForme(v, feuille.numero, feuille.t) < 0', 'false', listes],
  ['W15', 'un Isthme n\'a pas sa phrase', TF, '  [T.isthme]: \'Le passage étroit entre deux grandes parts de ton corps.\',\n', '', listes],
  ['W16', 'une miette se compte comme un corps délié', DL, 'if (fin >= ROMPU_MIN) n++;', 'n++;', listes],
  // (réunion de T3-1, décision 230 : motif refait, la mutation reste la même ; forme d'avant : « F[0] === 0 », au code de T2b-4)
  ['W17', 'le trajet du cœur, payé au Trésor, dit « ton sucre »', HU, 'c.type === \'deplacerCoeur\' && Math.max(', 'c.type === \'jamais\' && Math.max(', listes],
  ['W18', 'sans Appel libre, « Pose un Appel » reste', CJ, 'texte === null || vue.jetons[JE_LIBRES] > 0', 'true', listes],
  ['W19', 'une épingle à lever, et l\'écran dit d\'attendre', TR, 'poses > 0 ? \'Lève une épingle, puis pose son Appel \' : \'Ton Appel revient, pose-le \'', '\'Ton Appel revient, pose-le \'', listes],
  ['W20', 'la feuille d\'une épingle garde le conseil impossible', HU, 'base.pourquoi = [conseilDe(vue, (', 'base.pourquoi = [((_, t) => t)(vue, (', listes],
  ['W21', 'le carnet garde le conseil impossible', RE, 'texte: conseilDe(vue, ligneRupture(cause, souche, reste))', 'texte: ligneRupture(cause, souche, reste)', listes],
  ['W22', 'la feuille du gain garde le conseil impossible', TG, 'I(conseilLibre(suite, libres, poses))', 'I(suite)', listes],
  ['W23', 'la feuille du gain ne sait pas s\'il reste un Appel', GA, 'phraseCause(modele.cause, vue.jetons[JE_LIBRES], nombreEpingles(vue))', 'phraseCause(modele.cause)', listes],
  ['W24', 'sous la souris, le conseil impossible reste', SI, '(vue === null ? null : conseilDe(vue, dite(x, y)))', '(vue === null ? null : dite(x, y))', listes],
  ['W25', '« ton bras y est déjà » deux cases avant', TR, 'mot: () => \'ton bras y arrive\'', 'mot: () => \'ton bras y est déjà\'', listes],
  ['W26', 'la carte de fin date par le temps écoulé', TN, 'const datee = fin => fin >= 0', 'const datee = fin => false', listes],
  ['W27', 'le suivi ne lit pas la fin du lieu', CC, 's.fin = vue.objectif !== undefined ? vue.objectif[OB_FIN] : -1;', '', listes],
  ['W28', 'la fin d\'Azur ne porte pas la fin du lieu', FA, 'fin: vue.objectif[OB_FIN], n:', 'fin: -1, n:', listes],
  ['W29', 'la vue reste montée', CM, 'return rendre ? viser(c, { cx: a.cx, cy: a.cy, echelle: a.echelle }) : c;', 'return c;', listes],
  ['W30', 'la vue redescend même si tu l\'as bougée', CM, 'const rendre = montee(c);', 'const rendre = true;', listes],
  ['W31', 'une seconde feuille oublie la place d\'avant la première', CM, 'if (!montee(c)) c.avantFeuille = {', 'c.avantFeuille = {', listes],
  ['W32', 'au contrôle, fermer une feuille ne rend pas la vue', CT, 'if (camera.avantFeuille && feuille === null &&', 'if (false && feuille === null &&', listes],
  ['W37', 'la vue redescend sous un geste en cours', CT, 'const calme = machine.etat() === \'repos\' && loupe === null;', 'const calme = loupe === null;', listes],
  ['W38', 'la vue qui redescend glisse sous la loupe', CT, 'const calme = machine.etat() === \'repos\' && loupe === null;', 'const calme = machine.etat() === \'repos\';', ['tests/viser-dessin-157.test.mjs']],
  ['W39', 'la vue en route continue sous le doigt', CT, '(calme || descente === null || camera.cible !== descente) && animer(camera, s)', 'animer(camera, s)', listes],
  ['W40', 'une autre visée attend aussi le doigt', CT, ' || descente === null || camera.cible !== descente) && animer', ') && animer', listes],
  ['W41', 'la visée du joueur est prise pour la descente', CT, 'descente = camera.cible === c ? null : camera.cible;', 'descente = camera.cible;', listes],
  ['W42', 'le sol nu se lit derrière le mot d\'un signe', HU, 'vue.proprio[i] === 0 && l.flocon === null && l.tache === null', 'false', ['tests/front-206.test.mjs']],
  ['W43', 'ton corps ne se lit plus sous un signe', HU, 'vue.proprio[i] === 0 && l.flocon === null && l.tache === null', 'l.flocon === null && l.tache === null', ['tests/front-206.test.mjs']],
  ['W44', 'la carte gardée traîne encore le sol nu', HU, 'if (dite !== null && solNu(vue, i, l)) { /* son mot seul */ }', 'if (false) { /* son mot seul */ }', ['tests/front-206.test.mjs']],
  // 204-4, vu sur la vraie page : la croix prend la lecture à une souris qui dort
  ['W45', 'une souris qui dort garde la lecture', CT, 'function croixLit() { parCroix = true; if (lecture !== null && !lecture.doigt) lecture = null; }', 'function croixLit() { parCroix = true; }', ['tests/signes-clavier-204.test.mjs']],
  ['W46', 'la croix prend la lecture à un doigt posé', CT, 'if (lecture !== null && !lecture.doigt) lecture = null; }\n  function montrerCroix()', 'lecture = null; }\n  function montrerCroix()', ['tests/signes-clavier-204.test.mjs']],
  ['W47', 'Tab mène la croix, et la souris garde la lecture', CT, 'y: vue.epingles[b + EP_Y] }; croixLit(); }', 'y: vue.epingles[b + EP_Y] }; parCroix = true; }', ['tests/signes-clavier-204.test.mjs']],
  ['W48', 'la case P reste en petit, collée au bord', HU, 'width: max-content !important; padding: 0 calc(10px * var(--e, 1)); font-size: var(--t, 14px); white-space: nowrap; }', 'padding: 0 10px; }', listes],
  // 208 b 3, vu au second passage : un bras coupé le dit après deux secondes
  ['W49', 'un bras coupé attend cinq secondes sans progrès', 'src/interface/arret.js', "arrete || (S.cause === 'coupe' && tic - l.coupee >= ARRET_COUPE) ? S.cause : null", 'arrete ? S.cause : null', ['tests/causes-208.test.mjs']],
  ['W50', 'une coupe attend d\'être la cause la plus fréquente', 'src/interface/arret.js', "cause !== null && cause !== 'coupe' && !frequente", 'cause !== null && !frequente', ['tests/causes-208.test.mjs']],
  ['W51', 'une coupe se dit au premier tic', 'src/interface/arret.js', 'export const ARRET_COUPE = 20;', 'export const ARRET_COUPE = 0;', ['tests/causes-208.test.mjs']],
  ['W52', 'recousu puis recoupé, le compte ne repart pas', 'src/interface/arret.js', "if (S.cause !== 'coupe') l.coupee = -1; else if (l.coupee < 0) l.coupee = tic;", "if (S.cause === 'coupe' && l.coupee < 0) l.coupee = tic;", ['tests/causes-208.test.mjs']],
  ['W53', 'deux textes près du même contact', 'src/interface/signes.js', 'const serre = o => o.proche && textesPres >= TEXTES_PRES;', 'const serre = () => false;', ['tests/nombres-208.test.mjs']],
  ['W54', 'le second se tait au lieu de s\'écrire plus loin', 'src/interface/signes.js', ' || reculer(o, texte, long, places);', ';', ['tests/nombres-208.test.mjs']],
  ['W55', 'il revient contre son épingle dès que l\'autre texte s\'en va', 'src/interface/signes.js', 'if (o.recule < 1 && !serre(o)) la', 'if (!serre(o)) la', ['tests/nombres-208.test.mjs']],
  ['W56', 'il ne s\'écarte que du contact lui-même', 'src/interface/signes.js', 'o.posee = false; o.recule = 1; if (poserCompte(o, texte, long, places, PRES_SIGNE)) return true;', 'o.posee = false; o.recule = 1; if (poserCompte(o, texte, long, places, ECART_CONTACT)) return true;', ['tests/nombres-208.test.mjs']],
  ['W58', 'un contact naît près de lui : il attend une image sans texte', 'src/interface/signes.js', 'la = (o.recule === 1 && poserCompte(o, texte, long, places, PRES_SIGNE)) || reculer(', 'la = o.recule === 1 ? poserCompte(o, texte, long, places, PRES_SIGNE) : reculer(', ['tests/nombres-208.test.mjs']],
  ['W60', 'la phrase d\'un bras passe sous le titre d\'un autre signe', 'src/interface/signes.js', ': change(o) ? null : phraseDe(o))', ': phraseDe(o))', ['tests/premiere-206.test.mjs']],
  ['W61', 'un bras recousu garde la phrase de sa coupe', 'src/interface/signes.js', 'return (q.coupe ?? null) === null ? null : epingle(q);', 'return epingle(q);', ['tests/premiere-206.test.mjs']],
  ['F49', 'retournée, elle ne change pas de côté', SI, 'placerFleche(o, q, o.posee && o.chez !== q.toi);', 'placerFleche(o, q, false);', retour],
  ['F50', 'elle change de côté sans tourner sa pointe', SI, 'o.vise = trouvee.sens; ', '', retour],
  ['F51', 'elle se retourne d\'un coup', SI, 'const PIVOT = 0.25;', 'const PIVOT = 0.001;', retour],
  ['F52', 'elle met une seconde à se retourner', SI, 'const PIVOT = 0.25;', 'const PIVOT = 1;', retour],
  ['F53', 'elle ne finit pas de tourner en pause', SI, 'heure = entree.temps ?? tic / 10;', 'heure = tic / 10;', retour],
  ['F54', 'retournée en chemin, elle saute', SI, 'o.vx = o.wx + (o.tx - o.ax) / camera.echelle; o.vy = o.wy + (o.ty - o.ay) / camera.echelle;', 'o.vx = o.wx + (o.x - o.ax) / camera.echelle; o.vy = o.wy + (o.y - o.ay) / camera.echelle;', retour],
  ['F55', 'elle tourne par le plus long', SI, 'd => d - TAU * Math.floor(d / TAU + 0.5);', 'd => d - TAU * Math.floor(d / TAU);', retour],
  ['F56', 'une flèche neuve arrive en chemin', SI, 'bouge = o.posee && !zoome; o.va = false;', 'bouge = o.posee && !zoome;', places],
  ['F57', 'sa pointe s\'arrête à trente pixels du contact', CG, 'TOUCHE = 12;', 'TOUCHE = 30;', touche],
  ['F58', 'loin du contact, rien ne l\'y relie', SI, 'else if (o.relie && !o.va) relierA(', 'else if (false) relierA(', touche],
  ['F59', 'en chemin, elle traîne son trait', SI, 'else if (o.relie && !o.va) relierA(', 'else if (o.relie) relierA(', places],
  ['F60', 'elle couvre ce qui se perd', CG, 'bout: 1.5, contact: 0, couvre: 0 })', 'bout: 1.5, contact: 0, couvre: 9 })', places],
  ['F61', 'un flocon tient le carré où il est, et non son rond', SI, 'k >= rond0 && k < rond1)', 'false)', places],
  ['F62', 'en travers, elle tient toute sa boîte', SI, 'if (dessus(x, y, s, l, R[4 * k], R[4 * k + 1], R[4 * k + 2], R[4 * k + 3], k >= rond0 && k < rond1)) return false;', 'if (Math.abs(x - R[4 * k]) < (l + R[4 * k + 2]) / 2 + 2 && Math.abs(y - R[4 * k + 1]) < (l + R[4 * k + 3]) / 2 + 2) return false;', touche],
  ['F63', 'la cellule qui tombe est prise : elle ne touche rien d\'autre du même contact', SI, 'duCombat(f, j, a, b, PRES_FRONT)', 'duCombat(f, j, a, b, 0)', touche],
  ['F64', 'elle touche un contact à huit cases de ce qui tombe', SI, 'duCombat(f, j, a, b, PRES_FRONT)', 'duCombat(f, j, a, b, PRES_COMBAT)', places],
  ['F65', 'un trait de cent pixels', SI, '> PRENDRE.trait * e ||', '> 99 * e ||', touche],
  ['F66', 'le combat est parti loin d\'elle : elle attend une seconde', SI, ' && Math.hypot(X - o.ax, Y - o.ay) <= GARDER.trait * e;', ';', touche],
  ['F67', 'elle ne vient pas de par où est le corps de celui qui avance', SI, 's0 = sensDe(parOu(vue, x, y, f.toi))', 's0 = 0', touche],
  ['F68', 'un coin de case du gagnant suffit à sa flèche', CG, 'FROLE = 0.15;', 'FROLE = -1;', touche],
  ['F69', 'elle est sur un flocon', SI, 'for (let k = panneaux; k < fermes; k++) if (dessus(', 'for (let k = fermes; k < fermes; k++) if (dessus(', touche],
  ['F70', 'le trait va à l\'autre bout de la flèche', SI, 'o.tx + o.r * Math.cos(o.angle), o.ty + o.r * Math.sin(o.angle), 2.5', 'o.tx - o.r * Math.cos(o.angle), o.ty - o.r * Math.sin(o.angle), 2.5', touche],
  ['G30', 'en pause, la phrase survit à son signe', PR, '(signes !== null && orpheline(signes))', 'false', fois],
  ['G31', 'son signe parti, la phrase s\'efface en une demi-seconde', PR, 'noter(); finir(); return true;', 'partir(); return true;', fois],
  ['A23', 'son cœur sorti de ta vue n\'est plus nulle part (232 d ; avant : garde un anneau plein)', LE, 'a.perdu = dernier >= 0;', 'a.perdu = false;', perdu],
  ['A13', 'un cœur que tu vois perd son anneau (232 d ; avant : un anneau en tirets)', LE, 'a.corps = !repere && !a.perdu && coeurAzur(vue) < 0;', 'a.corps = !repere && !a.perdu;', [...perdu, 'tests/signes-parlants-241.test.mjs']],
  ['A14', 'là où la trame ne parle pas de son cœur, une place est prise au milieu d\'elle (232 d ; avant : un anneau, 241 c)', LE, 'a.corps = !repere && !a.perdu && coeurAzur(vue) < 0;', 'a.corps = !repere && !a.perdu && coeurAzur(vue) < 0 && vue.vivres[5] >= 0;', [...perdu, 'tests/signes-parlants-241.test.mjs']],
  ['A15', '(forme d\'avant) son anneau va au milieu de son corps', LE, 'const i = dernier >= 0 ? dernier : celluleAzur(vue);', 'const i = celluleAzur(vue);', perdu],
  ['A16', 'un cœur jamais vu prend la place d\'un autre', CP, 'const r = rangCoeurAzur(vue), V', 'const r = Math.min(0, rangCoeurAzur(vue)), V', perdu],
  ['A17', 'l\'anneau d\'une partie passe à la suivante', CP, 'if (vue.tic < tic) vus.fill(-1);', '', perdu],
  ['A18', 'au portrait, son cœur perdu n\'a pas de losange', LE, 'u1 === true || (muets !== null && coeurPerdu >= 0) ?', 'u1 === true ?', perdu],
  ['A19', 'au portrait, ce losange vient sans les signes', LE, '(muets !== null && coeurPerdu >= 0)', 'coeurPerdu >= 0', perdu],
  ['A20', 'au portrait, ce losange écrit son nom', LE, 'if (u1 !== true && sortie.azur !== null) sortie.azur.etiquette.cachee = true;', '', perdu],
  ['A21', 'son losange évidé ne dit pas « Vu ici »', TS, 'perdu > 0 ? ` Vu ici il y a ${perdu} s.` : cache ?', 'cache ?', perdu],
  ['A22', 'seul le milieu du losange se lit', SI, '<= scene.azur.r + 2 * e) return azurIci();', '<= 6 * e) return azurIci();', perdu],
  ['S1', 'l\'anneau d\'une part ne se vide pas', SI, 'q.mien ? C.or : C.bleu, q.part);', 'q.mien ? C.or : C.bleu, 1);', parts],
  ['S4', 'la part d\'Azur est ronde', SI, 'pastilleDe(o, !q.mien, q.mien ? C.or : C.bleu', 'pastilleDe(o, false, q.mien ? C.or : C.bleu', parts],
  ['S5', 'ta part a la couleur de la sienne', SI, 'q.mien ? C.or : C.bleu, q.part', 'C.bleu, q.part', parts],
  ['S6', 'trois comptes, et non les trois plus pressés', SI, 'while (k > 0 && L[presses[k - 1]].part > L[r].part)', 'while (false)', parts],
  ['S7', 'une part passe avant ton bras qui s\'éteint', SI, 'bras(0); parts(false);', 'parts(false); bras(0);', parts],   // (motif refondu, décision 247)
  ['S8', 'une part qui n\'aura pas de cœur montre encore le cœur promis', SI, 'if (L[r].fin !== \'\' || L[r].mien !== mienne) continue;', 'if (L[r].fin === \'ne\' || L[r].mien !== mienne) continue;', parts],   // (motif refondu, décision 247)
  ['S9', 'né, son cœur garde aussi le signe de la part', SI, 'if (L[r].fin !== \'\' || L[r].mien !== mienne) continue;', 'if ((L[r].fin !== \'\' && L[r].fin !== \'ne\') || L[r].mien !== mienne) continue;', parts],   // (motif refondu, décision 247)
  ['S10', 'son vrai cœur mort, celui qui compte est creux', SI, 'demander(\'secondAzur\', cle, \'coeur\', x, y)', 'demander(\'secondAzur\', cle, rang === 1 ? \'creux\' : \'coeur\', x, y)', parts],
  ['S11', 'ton second cœur est un losange', SI, 'pastilleDe(o, false, C.or, -1);', 'pastilleDe(o, true, C.or, -1);', parts],
  ['S12', 'la promesse revenue, c\'est un autre signe', SE, 'numero: vieille !== null ? vieille.numero : ++numero', 'numero: ++numero', parts],
  ['S15', 'l\'anneau de son cœur pressé ne dit que son Humeur', SI, 'modele.pression.texte !== \'\' && !perdu() ?', 'false ?', parts],
  ['S16', 'le carnet dit la fin d\'une part que tu n\'as pas coupée', RE, 'p.mien || p.coupee ? lignePart(', 'true ? lignePart(', parts],
  ['S17', 'le compte qui retombe se redit à chaque chute', RE, 'silences.set(\'presse\', vue.tic); ', '', parts],
  ['S18', 'le compte remonte, la ligne dit encore qu\'il descend', RE, 'tient: () => e.chute', 'tient: () => true', parts],
  ['S19', 'son vrai cœur mort, le carnet parle d\'un second cœur', SE, 'else if (p.fin !== \'ne\' || !tous.some(h => h.compte && h.org === p.org)) finies.push(p);', 'else finies.push(p);', parts],
  ['S20', 'l\'anneau gris d\'un reste revient', RE, 'if (m.restes && muets === null)', 'if (m.restes)', parts],
  ['S21', 'le cercle gris d\'une part double son signe', RE, 'if (m.parts && muets === null)', 'if (m.parts)', parts],
  ['S22', 'le disque d\'un second cœur double son signe', RE, 'if (m.nes && muets === null)', 'if (m.nes)', parts],
  ['S23', 'son compte écrit, la pastille quitte sa place', SI, 'souhaiter(t, 0); souhaiter(-t, 0); souhaiter(g + o.large, 0);', 'souhaiter(g + o.large, 0);', parts],
  ['S24', 'la fin d\'une Morsure ne se dit nulle part', RE, 'for (const o of issues.finies) annonces.push({ cle: \'morsureFinie\', texte: ligneMorsureFinie(o.prise, o.n) });', '', vrai],
  ['S25', 'une cellule grise tait la promesse que sa règle lui fait', SI, '${promis === null ? \'\' : ` ${promis.lignes[0]}`}', '', parts],
  ['S26', 'son cœur que tu presses n\'a pas de première fois', SI, 'if (o.compte > 0) premiers[PRESSE] = o;', '', parts],
  ['S27', 'un second cœur s\'écrit encore sur la carte', SI, '\'reste\', \'appel\', \'morsure\', \'second\', ', '\'reste\', \'appel\', \'morsure\', ', parts],
  ['O1', 'une coupe d\'Azur a une épingle en plus de ses ciseaux', SI, '(faim || (force(l) < 0 && muet(l)))', '(faim || muet(l))', marques],
  ['O2', 'un raid a une épingle en plus de son mot', SI, '(faim || (force(l) < 0 && muet(l)))', '(faim || force(l) < 0)', marques],
  ['O3', 'son épingle est sous la tienne', SI, 'if (la === null) mis = planterLa(o, 0);', 'mis = planterLa(o, 0);', marques],
  ['O4', 'son épingle se dessine sur un panneau', SI, ' && !touche(o, o.x, o.y, panneaux);\n    for (let k = 0; o.montree', ';\n    for (let k = 0; o.montree', marques],
  ['O5', 'le point bleu revient', EJ, 'if (!muette(\'intention\', e)) {', 'if (true) {', marques],
  ['O6', 'à côté de la tienne, elle pend sous la case', SI, 'if (planter(o, -o.demi, dx) &&', 'if (planter(o, dx === 0 ? -o.demi : o.demi, dx) &&', marques],
  ['O7', 'son épingle ne compte pas parmi les trois signes', SI, 'planterLa(o, x - o.ax); }\n    retenir(o);', 'planterLa(o, x - o.ax); }', marques],
  ['O8', 'la première odeur dite est la dernière lue, et non la plus proche', SI, 'if (d < mieux) { mieux = d; la = b; }', '{ mieux = d; la = b; }', marques],
  ['O9', 'la phrase passe d\'une tache à une autre', SI, 'T[b + TA_NUMERO] === cles[ODEUR] ? -1 : ', '', marques],
  ['O10', 'l\'odeur parle par-dessus le carnet', PR, '((k === ODEUR || k === MUR) && !calme) || ', '', marques],
  ['O11', 'la page ne dit pas que le carnet parle', PJ, 'premieres.trame(vue.tic, temps, signes, carnet.ligne() === null);', 'premieres.trame(vue.tic, temps, signes);', marques],
  ['O12', 'la première phrase d\'une odeur ne dit pas quoi faire', TS, 'Un flocon caché. Pose un Appel ici pour le voir.', 'Un flocon caché.', marques],   // (motif refondu, décision 251 c, 5)
  ['O13', '(forme d\'avant) une tache est « un reste caché »', TV, 'CLASSES[0]} : l’odeur d’un flocon caché`', 'CLASSES[0]} : son reste est caché`', marques],
  ['O14', 'une odeur sous un panneau a sa première phrase', SI, 'dehors(p.x, p.y, 0, 0) || touche(odeur, p.x, p.y, panneaux)', 'dehors(p.x, p.y, 0, 0)', marques],
  ['O15', 'son épingle couvre un signe plus fort', SI, 'Math.abs(o.y - q.y) < (o.h + q.h) / 2) o.montree = false; }', 'Math.abs(o.y - q.y) < (o.h + q.h) / 2) ; }', marques],
  ['Q1', 'l\'épingle qui suit son cœur ne le dit pas à la souris', SI, '`${dit} ${mot}`', 'dit', reunion],
  ['Q2', 'la tête d\'une épingle posée sur son cœur parle de lui', SI, '{ const dit = epingle(q); if (dit !== null) return dit; }', '{}', reunion],
  ['Q3', '« Son cœur est sorti de ta vue » s\'écrit deux fois', SI, '\'trou\', \'paree\', \'faim\'', '\'trou\', \'faim\'', reunion],
  ['Q4', 'la croix d\'une boucle rompue ne dit rien', RE, 'texte: BOUCLE_PERDUE, dit, t0', 'texte: BOUCLE_PERDUE, t0', reunion],
  ['Q5', 'le cœur qui a arrêté ta coupe ne dit pas pourquoi', SI, '<= 16 * e) return ARRETEE;', '<= 16 * e) continue;', reunion],
  ['Q6', 'une épingle ne dit pas de qui est le cœur qu\'elle suit', SI, 'suitSonCoeur(suit === 1, org > JOUEUR && org <= SO_LIGNES ? soucheDe(vue, org) : 0)', 'suitSonCoeur(suit === 1, 0)', reunion],
  ['Q7', 'perdu de vue, elle dit encore qu\'elle le suit', SI, 'suitSonCoeur(suit === 1,', 'suitSonCoeur(true,', reunion],
  ['W33', 'la vue redescend sous une feuille ouverte', CT, 'if (camera.avantFeuille && feuille === null &&', 'if (camera.avantFeuille &&', listes],
  ['W34', '« Tes 1 S gagnés »', TG, 'if (gain === 1) return', 'if (gain === -1) return', listes],
  ['W35', 'le nom d\'une forme prend le doigt du cœur', HU, '(dessus ? SUR_COEUR : 0)', '0', listes],
  ['W36', 'les coins ne servent pas à laisser le cœur', HU, '((choisie >= 0 && moindre < SUR_COEUR) || !sous)', '(choisie >= 0 || !sous)', listes],
  // (décision 228) Y : « Bras coupé » (a) ; Z : le mot « vide » (b), le nom d'une structure (c), l'épingle bleue et le cercle en tirets (d)
  ['Y1', 'ton corps est plus près de l\'épingle, en cases, et le mot se dit', AR, 'return detache < tete;', 'return detache < Infinity;', coupes],
  ['Y3', 'le bras est recousu, son mot reste', SI, 'if (f === null || L[k].rompu !== true) continue;', 'if (f === null) continue;', coupes],
  ['Y4', 'le jalon suivant d\'une Route garde les cases du premier', AR, 'distancesVers(vue, y * vue.W + x, l.dist); l.compte = false;', 'distancesVers(vue, y * vue.W + x, l.dist);', coupes],
  ['Y5', 'il va à la plus petite part', SI, 'if (q === null || n > gros) {', 'if (q === null || n < gros) {', coupes],
  ['Y6', 'il change de bras pour une cellule de plus', SI, 'AVANCE_BRAS = 1.1;', 'AVANCE_BRAS = 1;', coupes],
  ['Y7', 'il se dit d\'une croix sous un panneau', SI, 'ecran(f.x, f.y, p); if (dehors(p.x, p.y, 0, 0) || sousPanneau(p.x, p.y)) continue;', 'ecran(f.x, f.y, p); if (dehors(p.x, p.y, 0, 0)) continue;', coupes],
  ['Y8', 'il se dit d\'une croix hors de l\'écran', SI, 'ecran(f.x, f.y, p); if (dehors(p.x, p.y, 0, 0) || sousPanneau(p.x, p.y)) continue;', 'ecran(f.x, f.y, p); if (sousPanneau(p.x, p.y)) continue;', coupes],
  // (T2b-15, décision 241 a) Y9, « la pastille d'un bras coupé porte la flèche contre une barre », est partie avec elle ; mutations-t2b15.mjs, S7
  ['Y10', 'le mot du combat se pose avant lui', SI, 'motDuBras(); if (parlee === null', 'if (parlee !== null) motDe(parlee, fleche); motDuBras(); if (parlee === null', coupes],   // (motif refondu, décision 247)
  ['Y11', 'il se pose avant la coupe d\'Azur', SI, 'azurAnnonce(0); combats(); if (pressee()) motDeLui(); azurAnnonce(1); coeurs(2);\n    motsCourts();', 'combats(); if (pressee()) motDeLui(); azurAnnonce(1); coeurs(2);\n    motsCourts(); azurAnnonce(0);', coupes],   // (motif refondu, décision 247)
  ['Y12', 'le mot du combat reste sur une croix qui vient', SI, ' || surCroix(o.ax + o.dx, o.ay + o.dy, o.l, o.h)', '', croix225],
  ['Y13', 'le mot du combat reste sous « Bras coupé »', SI, '(q.genre === \'brasCoupe\' && m.genre === \'perte\')', 'false', coupes],
  ['Y15', 'une croix n\'a pas de place à elle', SI, 'if (q.coupe) reserves.ajouter(', 'if (q === null) reserves.ajouter(', [...coupes, ...croix225]],
  ['Y16', 'toucher le mot ouvre la feuille de l\'épingle la plus proche', SI, 'if (o.genre === \'brasCoupe\') aSonEpingle(o.numero); ', '', coupes],
  ['Y17', 'le mot ne dit rien à la souris', SI, 'if (o.genre === \'bras\' || o.genre === \'brasCoupe\') {', 'if (o.genre === \'bras\') {', coupes],
  ['Y2', 'toucher le mot n\'ouvre rien', ET, 'brasCoupe: \'epingle\'', 'brasCoupe: null', coupes],
  ['Y14', 'la grosseur d\'une part compte aussi le tronc', RO, 'let n = debut, m = 0; if', 'let n = debut, m = debut; if', coupes],
  ['Z1', 'un signe se pose sur le mot « vide »', SI, 'k < s.vides.length; k++) centre(s.vides[k]);', 'k < 0; k++) centre(s.vides[k]);', coupes],
  ['Z2', 'le mot « vide » compte parmi les trois', SI, 'k++) centre(s.vides[k]);', 'k++) mot(s.vides[k]);', coupes],
  ['Z3', 'le nom d\'une structure s\'écrit dans la mêlée', NO, 'TEXTES || azurLa(b, x, y)) return false;', 'TEXTES) return false;', noms],
  ['Z4', 'Azur près de lui, il s\'écrit encore', NO, 'PRES_AZUR = 6;', 'PRES_AZUR = 3;', noms],
  ['Z5', 'un reste gris le fait taire', NO, ' && !estReste(vue, k)) return true;', ') return true;', noms],
  ['Z6', 'Azur que tu ne vois pas le fait taire', NO, ' || R[k] !== 1) continue;', ') continue;', noms],
  ['Z7', 'il couvre le contact', NO, 'for (let k = 0; k < T.n; k++) {', 'for (let k = 0; k < 0; k++) {', noms],
  ['Z8', 'il couvre une croix', NO, 'if (L[k].coupe && touche(', 'if (L === null && touche(', noms],
  ['Z9', 'il couvre un signe', NO, 'if (o.cle < 0 || !o.montree) continue;', 'if (o.cle < 0 || o.cle > 0) continue;', noms],
  ['Z10', 'sans place, il s\'écrit sur ce qui s\'y trouve', HU, '(fortes > 0 || sous || garde !== null)', '(fortes > 0)', noms],
  ['Z11', 'un signe neuf naît sous lui, et il reste', NO, 'L.length = n; return ote;', 'return 0;', noms],
  ['Z12', 'la page ne refait pas le HUD sans lui', PJ, 'if (signes.image(ecranJ2.contexte(), entreeSignes) > 0) hud.image(m);', 'signes.image(ecranJ2.contexte(), entreeSignes);', noms],
  ['Z13', 'un signe s\'écarte de lui', SI, 'coin(m.bulle);   // (228 c)', 'coin(m.bulle); if (m.emergences) for (let k = 0; k < m.emergences.length; k++) coin(m.emergences[k].boite);   // (228 c)', noms],
  ['Z18', 'il est un quatrième texte', NO, 'if (etat.textes + poses >= TEXTES || azurLa(', 'if (azurLa(', noms],
  ['Z14', 'son cœur vu plus tôt n\'a pas de première fois', SI, 'o.genre === \'coeurPerdu\' ? PERDU :', 'o.genre === \'coeurPerdu\' ? -1 :', coupes],
  ['Z15', 'sa bulle est vide', SI, 'if (o.genre === \'coeurAzur\' || o.genre === \'coeurPerdu\' || o.genre === \'motCoeur\') return azurIci();', 'if (o.genre === \'coeurAzur\' || o.genre === \'motCoeur\') return azurIci();', coupes],
  ['Z16', 'elle ne passe jamais son tour', PR, '\'secondAzur\', \'coeurPerdu\', \'ordreAzur\', \'plaie\', \'grise\',', '\'secondAzur\', \'ordreAzur\', \'plaie\', \'grise\',', [...fois, ...coupes]],   // (motif refondu, décision 260 d)
  ['Z17', 'sans avoir vu son cœur, son corps ne dit pas pourquoi', TS, ' : cache ? ` ${COEUR_PAS_EN_VUE}` : \'\'', ' : \'\'', azur],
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
const usage = () => { console.error('usage : node tools/sondes/mutations-t2b4.mjs <copie> [--json] [--seules=F1,P2,…] | <dépôt> --verifier [--json]'); process.exit(2); };
if (!ok || !existsSync(join(pos[0], 'src'))) usage();
const R = realpathSync(pos[0]), MOI = realpathSync(fileURLToPath(new URL('../..', import.meta.url)));
if (!opts.verifier && R === MOI) { console.error('mutations-t2b4 : le dépôt lui-même est refusé ; donner une copie jetable (git worktree add --detach …)'); process.exit(2); }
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
