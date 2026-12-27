// PLASMODE v2 — les mutations du lot T2b-4 (décisions 204 et 206 du cahier du J3, § 0.86 et 0.88 ; docs/v2/s1/lot-t2b-4.md), sur le modèle de mutations-s2i.mjs.
// F : la flèche d'un combat (208 b, 2, et ses retouches du 26/12 ; d'abord des dents ; F31 à F33, F48 à F56 : 216 a) ; C : la coupe d'Azur ; B : les bras ; X : les croix ; K : ton cœur ; P : la place des signes ; T : les textes ; A : ce
// qui est à Azur (A13 à A23 : son cœur sorti de ta vue, 216 b) ; N : les nombres (208 b, 1) ; D : le trait d'un bras coupé (208 b, 3) ; L : la ligne du bas (208 b, 4) ; M : les mots (208 b, 5) ; G : la première fois d'un signe et sa page (206 b, 5) ; R : ce qui retient un bras (208). Relevé : docs/v2/s1/releves/t2b4-mutations.jsonl.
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
const CP = 'src/interface/coeur-perdu.js', retour = ['tests/fleche-216.test.mjs'], perdu = ['tests/coeur-perdu-216.test.mjs'];
const fleche = ['tests/fleche-208.test.mjs'], cote = ['tests/fleche-cote-208.test.mjs'], azur = ['tests/azur-206.test.mjs'], nombres = ['tests/nombres-208.test.mjs'], trait = ['tests/fil-208.test.mjs'], bulles = ['tests/bulles-208.test.mjs'], mots = ['tests/mots-208.test.mjs'], depart = ['tests/coeur-172.test.mjs'], fois = ['tests/premiere-206.test.mjs'], PR = 'src/interface/premieres.js', LS = 'src/interface/legende-signes.js', EN = 'src/jeu/enregistrement.js', PJ = 'src/jeu/principal.js', causes = ['tests/causes-208.test.mjs'], rentre = ['tests/poussee-rentre-204.test.mjs'], croixClavier = ['tests/signes-clavier-204.test.mjs'];
const NU = 'src/interface/numeros.js', DL = 'src/interface/delies.js', FO = 'src/interface/formes.js', TF = 'src/interface/textes/formes.js', CJ = 'src/interface/conseil.js', TO = 'src/interface/trace-ordres.js', LL = 'src/interface/lumiere-lame.js', CM = 'src/interface/camera.js', CT = 'src/interface/controle.js';
const TA = 'src/interface/textes/acte1.js', TG = 'src/interface/textes/gain.js', TN = 'src/interface/textes/fins.js', CC = 'src/interface/ce-qui-a-compte.js', FA = 'src/interface/fin-azur.js', GA = 'src/interface/gain.js', listes = ['tests/listes-204.test.mjs'];
const MUTATIONS = [
  // [id, nom, fichier, motif, remplacement, essais]
  ['F4', 'un contact sans perte a sa flèche', FR, 'vue.contact[i] > 0 && vue.contact[i] !== CONTACT_SANS_PERTE', 'vue.contact[i] > 0', fleche],
  ['F1', 'la flèche a la couleur de celui qui perd', SI, 'o.azur = !f.toi; o.couleur = f.toi ? C.or : C.bleu;', 'o.azur = f.toi; o.couleur = f.toi ? C.bleu : C.or;', fleche],
  ['F2', 'la flèche se pose du côté de celui qui perd', SI, 'o.chez = f.toi;', 'o.chez = !f.toi;', cote],
  ['F3', 'celui qui perd le dernier donne le sens', FR, '(j < 0 || vue.contact[i] < vue.contact[j] ||', '(j < 0 || vue.contact[i] > vue.contact[j] ||', fleche],
  ['F5', 'une seule taille de flèche', FR, 'return n >= FORCE_DURE; }', 'return false; }', fleche],
  ['F6', 'la taille compte tout le combat, et non ce qui tombe ici', FR, 'pasDe(vue, i, j) <= PRES_FRONT) n +=', 'pasDe(vue, i, j) <= 99) n +=', fleche],
  ['F7', 'un combat où rien ne tombe bientôt a sa flèche', FR, 'BIENTOT = 2,', 'BIENTOT = 3,', fleche],
  ['F8', 'deux combats loin l\'un de l\'autre n\'ont qu\'une flèche', FR, 'PRES_COMBAT = 8;', 'PRES_COMBAT = 80;', fleche],
  ['F9', 'une flèche s\'en va deux secondes après sa cause, même toute neuve', FR, 'tic - f.lue > SURSIS && tic - f.nee >= VIE', 'tic - f.lue > SURSIS', cote],
  ['F10', 'une flèche s\'en va avec sa cause', FR, 'tic - f.lue > SURSIS && tic - f.nee >= VIE', 'tic - f.lue > 0 && tic - f.nee >= VIE', cote],
  ['F29', 'une flèche paraît sans attendre une seconde de cause', FR, 'if (f.compte >= CAUSE) paraitre(', 'if (f.compte >= 1) paraitre(', cote],
  ['F30', 'deux demi-secondes de cause font une seconde', FR, 'f.compte += cause && f.toi === toi ? pas : -pas;', 'f.compte += cause && f.toi === toi ? pas : 0;', cote],
  ['F31', '(216 a ; forme d\'avant) une flèche attend d\'avoir vécu trois secondes pour se retourner', FR, 'if (cause && f.toi !== toi) { f.toi = toi; f.grandit = -1; }', 'if (cause && f.toi !== toi && tic - f.nee >= VIE) { f.toi = toi; f.grandit = -1; }', retour],
  ['F32', 'une flèche se retourne pour une cellule qui ne tombe pas bientôt', FR, 'if (cause && f.toi !== toi) { f.toi = toi; f.grandit = -1; }', 'if (f.toi !== toi) { f.toi = toi; f.grandit = -1; }', retour],
  ['F33', 'une flèche ne se retourne jamais', FR, 'if (cause && f.toi !== toi) { f.toi = toi; f.grandit = -1; }', '', retour],
  ['F15', 'une flèche change de taille dans la seconde', FR, 'tic - f.grandit >= CAUSE', 'tic - f.grandit >= 0', fleche],
  ['F16', 'un corps loin d\'elle suffit à la flèche', CG, 'if (!vu && s > demi + jusqu.corps) return false; ', '', cote],
  ['F34', 'la flèche passe par le corps de celui qui perd', CG, 'else if (d - s > jusqu.bout) return false;', '', cote],
  ['F35', 'sans aucun corps, la flèche montre le vide', CG, 'return vu;\n}', 'return true;\n}', cote],
  ['F17', 'posée de côté, la flèche montre le vide', SI, 'Math.atan2(y, x) * SENS_X.length / TAU', 'Math.atan2(0, x) * SENS_X.length / TAU', fleche],
  ['F24', 'la flèche montre ce qui est entre elle et la cellule qui tombe', SI, '(claire && !degagee(', '(false && !degagee(', fleche],
  ['F25', 'sans place dégagée, la flèche se tait', SI, 'chercherLa(o, f, petite, true) || chercherLa(o, f, petite, false);', 'chercherLa(o, f, petite, true);', fleche],
  ['F37', 'la place manque pour une grande : aucune flèche', SI, 'if (!o.posee) o.petite = o.posee =', 'if (false) o.petite = o.posee =', cote],
  ['F38', 'la place vient à manquer : elle ne rapetisse pas', SI, 'if (!ici && o.posee && vautLa(', 'if (false && vautLa(', cote],
  ['F39', 'la place revient : elle reste petite', SI, 'if (ici) o.petite = false;', 'if (ici && o.petite) o.l = o.h = petite;', cote],
  ['F40', 'la flèche hésite entre ses deux tailles', SI, 'grande, o.petite ? PRENDRE : GARDER)', 'grande, GARDER)', cote],
  ['F41', 'une petite flèche n\'a pas la place de grandir', SI, 'o.posee = chercherLa(o, f, place, true);', 'o.posee = chercherLa(o, f, grande, true);', cote],
  ['F42', 'le contact bouge d\'une case : la flèche change de place', CG, 'GARDER = Object.freeze({ loin: 11, corps: 5, bout: 3.5, contact: 0.8 })', 'GARDER = PRENDRE', cote],
  ['F43', 'un panneau s\'ouvre sur elle : elle attend une seconde', SI, '!touche(o, o.ax + o.dx, o.ay + o.dy, panneaux) && !dehors(', '!dehors(', cote],
  ['F44', 'mal placée, elle bouge aussitôt', SI, 'tic - o.depuis < PATIENCE)) {', 'false)) {', cote],
  ['F45', 'la carte change de taille : la flèche change d\'endroit', SI, 'zoome = o.posee && o.echelle !== camera.echelle; if', 'zoome = false; if', cote],
  ['F26', 'un signe de ce qui n\'est qu\'à Azur garde sa place devant une flèche', SI, ' && !(q.cede && o.passe)', '', fleche],
  ['F27', 'un signe d\'Azur reste une seconde sous la flèche', SI, '(o.cede || touche(', '(touche(', fleche],
  ['F28', 'l\'anneau d\'un reste est entre la flèche et sa cellule', SI, 'k < s.ressenti.restes.length;', 'k < 0;', fleche],
  ['F18', 'la flèche suit la première cellule de case en case', SI, 'o.tient = o.passe = true;', 'o.passe = true;', fleche],
  ['F19', 'la flèche compte parmi les trois signes', SI, 'placerFleche(o, f);\n', 'placerFleche(o, f); retenir(o);\n', fleche],
  ['F46', 'un combat fini laisse une flèche sans mot', SI, ' ?? COMBAT_FINI', '', cote],
  ['F47', 'la flèche ne trouve son mot que sur le contact', SI, 'combatA(o.ax, o.ay, PRES_COMBAT)', 'combatA(o.ax, o.ay)', cote],
  ['F20', 'sans les couleurs, la flèche d\'Azur est la tienne', DE, 'if (azur) ctx.lineTo(', 'if (false) ctx.lineTo(', fleche],
  ['F21', 'la flèche ne dit rien à la souris', SI, 'return combatA(o.ax, o.ay, PRES_COMBAT) ?? COMBAT_FINI;', 'return null;', fleche],
  ['F22', 'toucher la flèche n\'ouvre rien', ET, 'combat: \'rivale\', bras:', 'combat: null, bras:', fleche],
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
  ['C7', 'aucun trait ne mène à l\'endroit visé', SI, 'if (pose[k].genre !== \'combat\') fil(ctx, pose[k]);', ';', coupe],
  ['C8', 'la parade ne dépend pas des Appels libres', SI, 'cible: q.cible, libres: jetonsVus(vue).libres, faim:', 'cible: q.cible, libres: 3, faim:', coupe],
  ['C9', 'l\'endroit visé ne dit rien à la souris', SI, '<= 10 * e) return phraseDe(o);', '<= 0) return phraseDe(o);', coupe],
  ['C10', 'toucher la coupe n\'ouvre rien', ET, "coupeAzur: 'epingleRivale'", 'coupeAzur: null', coupe],
  ['C11', 'le toucher ne connaît pas les signes', SI, 'if (entree.noter) for', 'if (entree.rien) for', coupe],
  ['C12', 'la coupe se pose sur le cœur', SI, 'for (let k = 0; k < s.coeurs.length; k++) {', 'for (let k = 0; k < 0; k++) {', coupe],
  ['C13', 'les secondes d\'un signe s\'arrêtent en dessous', SI, 'const s = Math.ceil(l.decompte / 10);', 'const s = Math.floor(l.decompte / 10);', coupe],
  ['C14', 'la coupe cherche mieux pendant son compte', SI, 'o.fidele = true; o.couleur = C.rouge;', 'o.couleur = C.rouge;', coupe],
  ['B1', 'un mur a son signe à lui', SI, "mur: 'barre'", "mur: 'pause'", bras],
  ['B2', 'un bras coupé de ton cœur est dit bloqué', SI, 'a !== null && a.cause !== \'coupe\' ? ETATS[a.cause] :', 'a !== null ? ETATS[a.cause] ?? \'barre\' :', bras],
  ['B3', 'un bras coupé de ton cœur, qui s\'éteint, n\'a plus de signe', SI, 'finit(o) || (a === null && o.dans !== null) ? enFond', 'a === null && o.dans !== null ? enFond', bras],
  ['B4', 'les bras qui se perdent passent après les autres', SI, 'bras(true); bras(false); azurAnnonce(1);', 'bras(false); bras(true); azurAnnonce(1);', bras],
  ['B5', 'quatre signes près du contact', SI, 'SIGNES_MAX = 3,', 'SIGNES_MAX = 4,', bras],
  ['B6', 'le bras d\'une épingle passe avant la coupe', SI, 'azurAnnonce(0); combats(); bras(true); bras(false);', 'bras(true); bras(false); azurAnnonce(0); combats();', bras],
  ['B7', 'un signe loin du contact compte parmi les trois', SI, 'if (o.montree && o.proche) { if (pres', 'if (o.montree) { if (pres', bras],
  ['B9', 'le temps d\'un bras se dit en minutes', TS, 'phraseArret(arret, tic, souche, enSecondes)', 'phraseArret(arret, tic, souche)', bras],
  ['B10', 'le compte d\'un bras s\'arrondit au-dessus, quand sa feuille arrondit au-dessous', TS, 'Math.max(1, Math.floor(tics / 10))', 'Math.max(1, Math.ceil(tics / 10))', bras],
  ['B11', 'une épingle seule a un numéro', SI, 'modele.services.length > 1 ? q.rang ?? 0 : 0', 'q.rang ?? 0', bras],
  ['B12', 'la carte écrit encore ce qui arrête un bras', SI, "new Set(['tombe', 'usure',", "new Set(['tombe',", bras],
  ['B13', 'un bras qui grandit de ses secondes se pose sur son épingle', SI, 'if (o.posee && o.large > 0 && o.l !== o.avant)', 'if (false)', bras],
  ['B14', 'le signe d\'un bras n\'ouvre rien', ET, 'bras: \'epingle\', coeur:', 'bras: null, coeur:', bras],
  ['B15', 'une épingle sans signe ne dit rien à la souris', SI, 'return epingle(q) ?? combatA(x, y); }', 'return combatA(x, y); }', bras],
  ['B16', 'ta Morsure qui s\'éteint est un bras bloqué', SI, '(finit(o) ? \'machoires\' : null)', '(finit(o) ? \'barre\' : null)', bras],
  ['B17', 'l\'anneau d\'un bras part au milieu de son compte', SI, 'finit(q) ? q.dans / DERNIERES : -1;', 'finit(q) ? q.dans / 200 : -1;', bras],
  ['B18', 'le signe couvre la tête de son épingle', SI, 'for (let k = 0; k < s.epingles.length; k++) { const q = s.epingles[k]; reserves', 'for (let k = 0; k < 0; k++) { const q = s.epingles[k]; reserves', bras],
  ['X1', 'la croix d\'une rupture s\'écrit encore', SI, "'sort', 'rupture', 'saut'", "'sort', 'saut'", croix],
  ['X2', 'une croix ne dit pas quoi faire', RE, 'dit: ligneRupture(cause, souche, reste), t0', 't0', croix],
  ['X3', 'une croix se lit de trop loin', SI, 'jusqua(x, y, o.x, o.y, o.x, o.y) <= 10 * e', 'jusqua(x, y, o.x, o.y, o.x, o.y) <= 30 * e', croix],
  ['X4', 'la flèche du cœur ne se lit qu\'à son bout', SI, 'jusqua(x, y, o.x0, o.y0, o.x1, o.y1) <= 10 * e', 'jusqua(x, y, o.x1, o.y1, o.x1, o.y1) <= 10 * e', croix],
  ['X5', 'un passage fermé pour une cellule', RE, 'delie >= ROMPU_MIN && t', 'delie > 0 && t', croix],
  ['X6', 'une annonce parée se tait', RE, "annonces.push({ cle: 'paree', texte: ligneParee(a3, texte) }); }", '}', croix],
  ['X7', 'le passage perdu ne dit pas sa cause', RE, 'texte: PASSAGE_PERDU, dit: texteChuteRelier(a2), t0', 'texte: PASSAGE_PERDU, t0', croix],
  ['X8', 'un passage fermé ne dit rien à la souris', RE, 'texte: passageFerme(souche), dit, t0', 'texte: passageFerme(souche), t0', croix],
  ['X9', 'le trou garde la phrase de sa naissance seulement', RE, 'dit: ligneTrou(o.n), t0: L[k].t0', 't0: L[k].t0', croix],
  ['K1', 'un cœur en route porte encore la goutte', SI, 'if (m === null || m === 0 || m < -1) continue;', 'if (m === null || m < -1) continue;', coeur],
  ['K2', 'un cœur dont le corps gagne porte la goutte', SI, 'if (m === null || m === 0 || m < -1) continue;', 'if (m === null || m === 0) continue;', coeur],
  ['K3', 'un cœur repu porte la goutte', SI, 'const b = r * CO_LARGEUR, m = T[b + CO_X] < 0 || (T[b + CO_REPU] & 1) === 1 ? null :', 'const b = r * CO_LARGEUR, m = T[b + CO_X] < 0 ? null :', coeur],
  ['K4', 'un cœur qui ne reçoit rien a la couleur d\'un autre', SI, 'o.couleur = affame(r) ? C.orange : C.or;', 'o.couleur = C.or;', coeur],
  ['K5', 'le départ se compte en pouls', SI, 'motDepart(Math.max(1, Math.ceil(t / 10)))', 'motDepart(Math.max(1, Math.ceil(t / 60)))', coeur],
  ['K6', 'le mot « vide » revient', LE, "o.vide && !(muets !== null && muets.has('vide'))", 'o.vide', coeur],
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
  ['P3', 'un signe sous un panneau y reste sa seconde', SI, '(o.cede || touche(o, o.ax + o.dx, o.ay + o.dy, panneaux))', 'o.cede', coupe],
  ['P4', 'aucune réserve n\'est un panneau', SI, 'panneaux = reserves.n;', '', coupe],
  ['P5', 'les panneaux ne se mesurent que sous une bulle', 'src/interface/ecran-j2.js', ' || muets !== null);', ');', ['tests/fenetre-s1.test.mjs']],
  ['T1', 'un contact sans perte se tait', SI, 'return frontCalme(soucheDe(vue, org));', 'return null;', front],
  // A : ce qui est à Azur (206 b et c, 204 c)
  ['A1', 'son cœur n\'a pas de signe', SI, 'if (i >= 0) { const o = demander(\'coeurAzur\'', 'if (false) { const o = demander(\'coeurAzur\'', azur],
  ['A2', 'son Humeur est dite, même nulle', TS, 'Math.round(humeur) === 0 ? \'\' :', 'false ? \'\' :', azur],
  ['A4', 'là où elle vient manger, rien', SI, 'if (!vientMangerLa(vue, l, soucheDe(vue, l.org))) continue;', 'continue;', azur],
  ['A5', 'toutes ses épingles sont dites « elle vient manger »', SI, 'if (!vientMangerLa(vue, l, soucheDe(vue, l.org))) continue;', '', azur],
  ['A6', 'sa Morsure annoncée n\'a pas de signe', SI, 'l.genre === G.morsure && l.cible === JOUEUR ? 1 : -1', '-1', azur],
  ['A7', 'sa Morsure pour une autre a un signe', SI, 'l.genre === G.morsure && l.cible === JOUEUR ? 1', 'l.genre === G.morsure ? 1', azur],
  ['A8', 'un reste use encore, même mort de faim', SI, 'resteUse(vue, i)) : null', 'true) : null', azur],
  ['A12', 'd\'un reste à un autre, le même signe saute', SI, 'reste.n = (reste.n + 1) % 900;', ';', azur],
  ['A9', 'ce qui est à elle passe avant tes bras', SI, 'azurAnnonce(0); combats(); bras(true); bras(false); azurAnnonce(1); coeurs(); azur();', 'azurAnnonce(0); combats(); azur(); azurAnnonce(1); bras(true); bras(false); coeurs();', azur],
  ['A10', 'toucher son cœur n\'ouvre rien', ET, 'coeurAzur: \'rivale\'', 'coeurAzur: null', azur],
  ['A11', 'la carte écrit encore son nom', SI, '\'vide\', \'azur\', \'reste\',', '\'vide\', \'reste\',', azur],
  // N : un nombre porte son mot (208 a et b, 1), et 204-1
  ['N1', 'le temps d\'un bras s\'écrit sans son mot', TS, 'motExtinction = comptes(\'Appel s\\\'éteint\')', 'motExtinction = comptes(\'\')', nombres],
  ['N2', 'le compte d\'un bras s\'écrit dès qu\'il court', SI, 'o.dans !== null && o.dans <= DERNIERES', 'o.dans !== null', nombres],
  ['N3', 'le départ du cœur s\'écrit de loin', SI, 'depart > DERNIERES ? -1 : depart', 'depart', nombres],
  ['N4', 'une seconde coupe écrit son temps', SI, 'ecrite ? motCoupeCourt(s) : null', 'motCoupeCourt(s)', nombres],
  ['N5', 'une coupe sans place pour sa phrase se tait', SI, 'ecrite ? motCoupeCourt(s) : null', 'null', nombres],
  ['N6', 'quatre textes sur la carte', SI, 'TEXTES_MAX = 3', 'TEXTES_MAX = 9', nombres],
  ['N7', 'deux textes près d\'un contact', SI, 'TEXTES_PRES = 1', 'TEXTES_PRES = 9', nombres],
  ['N8', 'les textes de l\'écran ne comptent pas', SI, 'centre(b); textes++;', 'centre(b);', nombres],
  ['N9', 'un signe dont le texte change repart ailleurs', SI, 'if (o.posee && o.large > 0 && o.l !== o.avant)', 'if (false)', nombres],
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
  ['L1', 'la bulle et la ligne du carnet se couvrent', LB, 'return bulle !== null ? null : dite;', 'return dite;', bulles],
  ['L2', 'la ligne remplacée n\'attend pas', LB, 'if (oui) depuis = t; else', 'if (oui) return; else', bulles],
  ['L3', 'la ligne perd le temps passé sous la bulle', LB, 'perdu += Math.max(0, t - depuis);', '', bulles],
  ['L4', 'une ligne qui répète la bulle revient après elle', LB, 'bulle !== null && !redite(bulle, dite)', 'bulle !== null', bulles],
  ['L5', 'la bulle pend sous le bas de la ligne', HU, 'bas = C.y + C.h - h;', 'bas = C.y;', bulles],
  ['L6', 'la bulle couvre ce qu\'elle désigne', HU, 'let couvre = u > 0 && v > 0 ? u * v * 100 : 0;', 'let couvre = 0;', bulles],
  ['L7', 'elle couvre la légende d\'une lentille', HU, 'z.liste[10] = legende !== null ? legende.place : null;', 'z.liste[10] = null;', bulles],
  ['L8', 'elle redescend à la première place libre', HU, 'if (meme && couvertureBulle(', 'if (false && couvertureBulle(', bulles],
  ['L9', 'elle monte plus haut que l\'écran plutôt que de se faire étroite', HU, 'for (let y = bas; y >= marge; y -= PAS_LIGNE * e)', 'for (let y = bas; y >= -1e4; y -= PAS_LIGNE * e)', bulles],
  ['L10', 'ce qu\'elle désigne n\'est pas entouré', SI, 'else if (bulle.vise !== null) coins(ctx, bulle.vise);', '', bulles],
  ['L11', 'une bulle partie entoure encore', SI, 'if (bulle && !bulle.partante) {', 'if (bulle) {', bulles],
  ['L12', 'les coins se ferment en cadre', DE, 'Math.min(12 * e, 0.3 * l, 0.3 * h)', 'Math.max(l, h) / 2', bulles],
  ['M1', 'la Lame sans Appel libre perd ses tirets', BA, "attribut(f.b, 'data-prive', prive ? '1' : '0');", '', mots],
  ['M2', 'la phrase de la Lame ne vient pas au survol', BA, "b.addEventListener('pointerenter', venir); ", '', mots],
  ['M3', 'la phrase de la Lame ne vient pas au clavier', BA, "b.addEventListener('focus', venir); ", '', mots],
  ['M4', 'un doigt posé compte pour un survol', BA, "if (ev?.pointerType !== 'touch') survolee = c.nom;", 'survolee = c.nom;', mots],
  ['M5', 'avec un Appel libre, la phrase vient encore', BA, "survolee === 'lame' && !(libres > 0) ?", "survolee === 'lame' ?", mots],
  ['M6', 'la phrase reste quand la souris est partie', BA, 'if (survolee === c.nom) survolee = null; };', '};', mots],
  ['M7', 'elle prend la place de l\'ordre armé', BA, 'aideOrdre(etat, libres, eclaire) ?? (survolee', 'null ?? (survolee', mots],
  ['M8', 'un lecteur d\'écran ne sait pas qu\'il manque un Appel', BA, 'if (prive) f.b.setAttribute(', 'if (false) f.b.setAttribute(', mots],
  ['M9', 'un passage fermé ne dit pas par quoi', RE, 'const org = fermeur(vue, i),', 'const org = 0,', croix],
  ['M10', 'une Morsure qui s\'éteint est dite un Appel', SI, 'q.type === TYPE_MORSURE ? motMorsure : motExtinction;', 'motExtinction;', nombres],
  ['M11', 'le départ du cœur s\'arrondit au pouls', VU, 'Math.max(1, Math.ceil(t / 10)); };', '6 * Math.ceil(t / 60); };', depart],
  ['M12', 'une durée des textes d\'ordre se dit en pouls', 'src/interface/textes/ordres.js', 'S en 18 s`);', 'S en 3 pouls`);', mots],
  ['L13', 'les coins ne prennent que la pointe d\'une épingle', SI, 'y = q.y - SOMMET_EPINGLE / 2; l = 2 * RAYON_TETE + 14 * e; h = SOMMET_EPINGLE + 14 * e;', '', bulles],
  ['G1', 'un signe qui passe a sa phrase', PR, 'tic - depuis[k] < VU ||', '', fois],
  ['G2', 'la phrase reste quand son signe est parti', PR, 'else if (tic - dernier >= VU || tic < dernier) partir();', '', fois],
  ['G3', 'une phrase partie trop tôt compte pour dite', PR, 'if (age >= LUE) vu |=', 'vu |=', fois],
  ['G4', 'une phrase lue revient', PR, 'if (age >= LUE) vu |= 1 << courante;', '', fois],
  ['G5', 'elles se disent dans l\'ordre du masque, et non dans celui de l\'urgence', PR, 'const k = URGENCE[r];', 'const k = r;', fois],
  ['G6', 'cachée, elle vieillit', PR, 'if (!cachee) age += passe;', 'age += passe;', fois],
  ['G7', 'ses coins sont autour de ce que le signe nomme', SI, 'if (bulle.signe >= 0) coinsDuSigne(ctx, premiers[bulle.signe]); else if', 'if', fois],
  ['G8', 'un bras coupé n\'a pas de première fois', SI, 'coupee.wy = f.y; premiers[COUPE] = coupee;', 'coupee.wy = f.y;', fois],
  ['G9', 'fermée à la croix, elle revient', PR, 'vu |= 1 << courante; finir();', 'finir();', fois],
  ['G10', 'le texte ne suit pas le temps du signe', PR, 'if (L[courante] !== null) suivre(L[courante], signes, tic);', 'if (L[courante] !== null) dernier = tic;', fois],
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
  ['R7', 'son compte court : bloqué, sans dire que c\'est le sucre', SI, 'ETATS[c.cause] ?? \'barre\'', '\'barre\'', causes],
  ['R8', 'une part qui vit seule sur le flocon n\'en dit rien', AR, 'if ((tient ??= corpsQuiTient(vue))[y * vue.W + x] === 0) S.cause = \'seule\'; else if', 'if', causes],
  ['R9', 'un second cœur tient un flocon', RO, '(seconds || (coeurs', '(true || (coeurs', causes],
  ['R10', 'la feuille n\'en dit la cause que quand son compte court', HU, ' || a.cause === \'seule\' || O[b + OR_SERVIE] === 0)', ')', causes],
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
  ['W17', 'le trajet du cœur, payé au Trésor, dit « ton sucre »', HU, 'c.type === \'deplacerCoeur\' && F[0] === 0', 'c.type === \'jamais\' && F[0] === 0', listes],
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
  ['W54', 'le second se tait au lieu de s\'écrire plus loin', 'src/interface/signes.js', 'if (!dite && !o.courte && o.recule >= 0) dite = reculer(o, texte, long, places);', '', ['tests/nombres-208.test.mjs']],
  ['W55', 'il revient contre son épingle dès que l\'autre texte s\'en va', 'src/interface/signes.js', 'if (!o.courte && o.recule < 1 && !serre(o))', 'if (!o.courte && !serre(o))', ['tests/nombres-208.test.mjs']],
  ['W56', 'il ne s\'écarte que du contact lui-même', 'src/interface/signes.js', 'o.posee = false; o.recule = 1; if (poserCompte(o, texte, long, places, PRES_SIGNE)) return true;', 'o.posee = false; o.recule = 1; if (poserCompte(o, texte, long, places, ECART_CONTACT)) return true;', ['tests/nombres-208.test.mjs']],
  ['W57', 'sans place plus loin, son anneau change de place', 'src/interface/signes.js', 'o.recule = -1; o.posee = posee; o.avant', 'o.recule = -1; o.avant', ['tests/nombres-208.test.mjs']],
  ['W58', 'un contact naît près de lui : il attend une seconde sans texte', 'src/interface/signes.js', '&& !o.courte && o.recule >= 0) dite', '&& !o.courte && o.recule === 0) dite', ['tests/nombres-208.test.mjs']],
  ['W59', 'sans place plus loin, son texte grandit de l\'autre côté', 'src/interface/signes.js', 'o.posee = posee; o.avant = avant; return false;', 'o.posee = posee; return false;', ['tests/nombres-208.test.mjs']],
  ['W60', 'la phrase d\'un bras passe sous le titre d\'un autre signe', 'src/interface/signes.js', 'o === coupee ? epingleCoupee() : change(o) ? null : phraseDe(o)', 'o === coupee ? epingleCoupee() : phraseDe(o)', ['tests/premiere-206.test.mjs']],
  ['W61', 'un bras recousu garde la phrase de sa coupe', 'src/interface/signes.js', 'return (q.coupe ?? null) === null ? null : epingle(q);', 'return epingle(q);', ['tests/premiere-206.test.mjs']],
  ['F48', 'retournée, c\'est une autre flèche', FR, 'if (cause && f.toi !== toi) { f.toi = toi; f.grandit = -1; }', 'if (cause && f.toi !== toi) { f.toi = toi; f.cle = naissances++; f.grandit = -1; }', retour],
  ['F49', 'retournée, elle change de place', SI, 'duCoteGagnant(vue, f.x, f.y, o.chez,', 'duCoteGagnant(vue, f.x, f.y, f.toi,', retour],
  ['F50', 'retournée, sa pointe va encore vers la cellule qui tombe', SI, 'const u = o.chez === f.toi ? 1 : -1,', 'const u = 1,', retour],
  ['F51', 'elle se retourne d\'un coup', SI, 'const PIVOT = 0.25;', 'const PIVOT = 0.001;', retour],
  ['F52', 'elle met une seconde à se retourner', SI, 'const PIVOT = 0.25;', 'const PIVOT = 1;', retour],
  ['F53', 'elle ne finit pas de tourner en pause', SI, 'heure = entree.temps ?? tic / 10;', 'heure = tic / 10;', retour],
  ['F54', 'retournée en plein pivot, elle saute', SI, 'const d = la - o.angle; o.de = o.angle; o.tour', 'const d = la - o.angle; o.de = la - Math.PI; o.tour', retour],
  ['F55', 'elle tourne par le plus long', SI, 'o.tour = d - TAU * Math.floor(d / TAU + 0.5);', 'o.tour = d - TAU * Math.floor(d / TAU);', retour],
  ['F56', 'une flèche naît de travers', SI, 'if (neuve) { o.angle = la; o.tour = 0; return; }', '', retour],
  ['A23', 'son cœur sorti de ta vue garde un anneau plein', LE, 'ctx.setLineDash(a.tirets ? POINTILLE_REPERE : PLEIN);', 'ctx.setLineDash(a.repere ? POINTILLE_REPERE : PLEIN);', perdu],
  ['A13', 'un cœur que tu vois a un anneau en tirets', LE, '(rangCoeurAzur(vue) >= 0 && coeurAzur(vue) < 0)', 'rangCoeurAzur(vue) >= 0', perdu],
  ['A14', 'là où la trame ne parle pas de son cœur, l\'anneau est en tirets', LE, '(rangCoeurAzur(vue) >= 0 && coeurAzur(vue) < 0)', 'coeurAzur(vue) < 0', perdu],
  ['A15', '(forme d\'avant) son anneau va au milieu de son corps', LE, 'const i = dernier >= 0 ? dernier : celluleAzur(vue);', 'const i = celluleAzur(vue);', perdu],
  ['A16', 'un cœur jamais vu prend la place d\'un autre', CP, 'const r = rangCoeurAzur(vue), V', 'const r = Math.min(0, rangCoeurAzur(vue)), V', perdu],
  ['A17', 'l\'anneau d\'une partie passe à la suivante', CP, 'if (vue.tic < tic) vus.fill(-1);', '', perdu],
  ['A18', 'au portrait, son cœur perdu n\'a pas d\'anneau', LE, 'u1 === true || (muets !== null && coeurPerdu >= 0) ?', 'u1 === true ?', perdu],
  ['A19', 'au portrait, cet anneau vient sans les signes', LE, '(muets !== null && coeurPerdu >= 0)', 'coeurPerdu >= 0', perdu],
  ['A20', 'au portrait, cet anneau écrit son nom', LE, 'if (u1 !== true && sortie.azur !== null) sortie.azur.etiquette.cachee = true;', '', perdu],
  ['A21', 'l\'anneau en tirets ne dit pas « Vu ici »', TS, 'perdu ? \' Vu ici pour la dernière fois.\' : \'\'', '\'\'', perdu],
  ['A22', 'seul le milieu de l\'anneau se lit', SI, '<= scene.azur.r + 2 * e) return azurIci();', '<= 6 * e) return azurIci();', perdu],
  ['W33', 'la vue redescend sous une feuille ouverte', CT, 'if (camera.avantFeuille && feuille === null &&', 'if (camera.avantFeuille &&', listes],
  ['W34', '« Tes 1 S gagnés »', TG, 'if (gain === 1) return', 'if (gain === -1) return', listes],
  ['W35', 'le nom d\'une forme prend le doigt du cœur', HU, '(dessus ? SUR_COEUR : 0)', '0', listes],
  ['W36', 'les coins ne servent pas à laisser le cœur', HU, '((choisie >= 0 && moindre < SUR_COEUR) || !sous)', '(choisie >= 0 || !sous)', listes],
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
