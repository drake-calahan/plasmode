// PLASMODE v2 — les mutations du lot T2b-4 (décisions 204 et 206 du cahier du J3, § 0.86 et 0.88 ; docs/v2/s1/lot-t2b-4.md), sur le modèle de mutations-s2i.mjs.
// F : la flèche d'un combat (208 b, 2 ; d'abord des dents) ; C : la coupe d'Azur ; B : les bras ; X : les croix ; K : ton cœur ; P : la place des signes ; T : les textes ; A : ce
// qui est à Azur ; N : les nombres (208 b, 1) ; D : le trait d'un bras coupé (208 b, 3) ; L : la ligne du bas (208 b, 4). Relevé : docs/v2/s1/releves/t2b4-mutations.jsonl.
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

const FR = 'src/interface/front.js', FI = 'src/interface/fil-coupe.js', LB = 'src/interface/ligne-bas.js', VU = 'src/interface/vue-ecran.js', SI = 'src/interface/signes.js', TS = 'src/interface/textes/signes.js', RE = 'src/interface/ressenti.js', TR = 'src/interface/textes/ressenti.js', HU = 'src/interface/hud.js', LE = 'src/interface/lentilles.js', DE = 'src/interface/dessins-signes.js', E2 = 'src/interface/ecran-j2.js', ET = 'src/interface/etiquettes.js';
const front = ['tests/front-206.test.mjs'], coupe = ['tests/coupe-206.test.mjs'], bras = ['tests/bras-206.test.mjs'], croix = ['tests/croix-206.test.mjs'], coeur = ['tests/coeur-206.test.mjs'];
const fleche = ['tests/fleche-208.test.mjs'], azur = ['tests/azur-206.test.mjs'], nombres = ['tests/nombres-208.test.mjs'], trait = ['tests/fil-208.test.mjs'], bulles = ['tests/bulles-208.test.mjs'];
const MUTATIONS = [
  // [id, nom, fichier, motif, remplacement, essais]
  ['F4', 'un contact sans perte a sa flèche', FR, 'vue.contact[i] > 0 && vue.contact[i] !== CONTACT_SANS_PERTE', 'vue.contact[i] > 0', fleche],
  ['F1', 'la flèche a la couleur de celui qui perd', SI, 'o.azur = !f.toi; o.couleur = f.toi ? C.or : C.bleu;', 'o.azur = f.toi; o.couleur = f.toi ? C.bleu : C.or;', fleche],
  ['F2', 'la flèche se pose du côté de celui qui perd', FR, 'Math.atan2(-ny, -nx)', 'Math.atan2(ny, nx)', fleche],
  ['F3', 'celui qui perd le dernier donne le sens', FR, '(j < 0 || vue.contact[i] < vue.contact[j] ||', '(j < 0 || vue.contact[i] > vue.contact[j] ||', fleche],
  ['F5', 'une seule taille de flèche', FR, 'forte = force >= FORCE_DURE;', 'forte = false;', fleche],
  ['F6', 'la taille compte tout le combat, et non ce qui tombe ici', FR, 'pasDe(vue, i, j) > PRES_FRONT) continue;', 'pasDe(vue, i, j) > 99) continue;', fleche],
  ['F7', 'un combat où rien ne tombe bientôt a sa flèche', FR, 'BIENTOT = 1, ENCORE = 2', 'BIENTOT = 3, ENCORE = 3', fleche],
  ['F8', 'deux combats loin l\'un de l\'autre n\'ont qu\'une flèche', FR, 'PRES_COMBAT = 8;', 'PRES_COMBAT = 80;', fleche],
  ['F9', 'une flèche s\'en va dans la seconde', FR, 'if (f.lue !== tic && tic - f.nee >= PATIENCE_FRONT) f.vive = false;', 'if (f.lue !== tic) f.vive = false;', fleche],
  ['F10', 'une flèche se retourne dans la seconde', FR, '{ if (tic - f.nee < PATIENCE_FRONT) return; regler(', '{ regler(', fleche],
  ['F15', 'une flèche change de taille dans la seconde', FR, 'f.grandit >= 0 && tic - f.grandit >= PATIENCE_FRONT', 'f.grandit >= 0', fleche],
  ['F16', 'la flèche passe devant celui qui avance avant tout', SI, 'entourer(o, DERRIERE, 1.6, ux, uy); entourer(o, DEVANT, 0.6, ux, uy);', 'entourer(o, DEVANT, 0.6, ux, uy); entourer(o, DERRIERE, 1.6, ux, uy);', fleche],
  ['F17', 'posée de côté, la flèche montre le vide', SI, 'Math.atan2(y, x) * SENS_X.length / TAU', 'Math.atan2(uy, ux) * SENS_X.length / TAU', fleche],
  ['F24', 'la flèche montre ce qui est entre elle et la cellule qui tombe', SI, 'if (k === 0) o.clair = nSouhaits;', '', fleche],
  ['F25', 'sans place dégagée, la flèche se tait', SI, 'if (k === 0) o.clair = nSouhaits;', 'o.clair = nSouhaits;', fleche],
  ['F26', 'un signe de ce qui n\'est qu\'à Azur garde sa place devant une flèche', SI, ' && !(q.cede && o.clair > 0)', '', fleche],
  ['F27', 'un signe d\'Azur reste une seconde sous la flèche', SI, '(o.cede || touche(', '(touche(', fleche],
  ['F28', 'l\'anneau d\'un reste est entre la flèche et sa cellule', SI, 'k < s.ressenti.restes.length;', 'k < 0;', fleche],
  ['F18', 'la flèche suit la première cellule de case en case', SI, 'o.tient = true; o.loin = 0; o.azur', 'o.tient = false; o.loin = 0; o.azur', fleche],
  ['F19', 'la flèche compte parmi les trois signes', SI, 'const neuve = !o.posee; placer(o);', 'const neuve = !o.posee; placer(o); retenir(o);', fleche],
  ['F20', 'sans les couleurs, la flèche d\'Azur est la tienne', DE, 'if (azur) ctx.lineTo(', 'if (false) ctx.lineTo(', fleche],
  ['F21', 'la flèche ne dit rien à la souris', SI, 'if (o.genre === \'combat\') return combatA(o.ax, o.ay);', 'if (o.genre === \'combat\') return null;', fleche],
  ['F22', 'toucher la flèche n\'ouvre rien', ET, 'combat: \'rivale\', bras:', 'combat: null, bras:', fleche],
  ['F23', 'un signe ou une flèche se pose sur ce que l\'écran tient déjà', SI, 'if (dehors(x, y, o.l, o.h) || touche(o, x, y, reserves.n)) return false;', 'if (dehors(x, y, o.l, o.h)) return false;', bras],
  ['F11', 'la carte écrit encore le combat', LE, 'optionsRess.muets = muets;', 'optionsRess.muets = null;', front],
  ['F12', 'le combat se dit en pouls', TS, 'combat(q, false, true)', 'combat(q)', front],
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
  ['B3', 'un bras coupé de ton cœur, qui s\'éteint, n\'a plus de signe', SI, 'finit(o) || (a === null && o.dans !== null) ? \'barre\' : null);', 'a === null && o.dans !== null ? \'barre\' : null);', bras],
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
  ['X2', 'une croix ne dit pas quoi faire', RE, 'dit: ligneRupture(a3, souche, reste), t0', 't0', croix],
  ['X3', 'une croix se lit de trop loin', SI, 'jusqua(x, y, o.x, o.y, o.x, o.y) <= 10 * e', 'jusqua(x, y, o.x, o.y, o.x, o.y) <= 30 * e', croix],
  ['X4', 'la flèche du cœur ne se lit qu\'à son bout', SI, 'jusqua(x, y, o.x0, o.y0, o.x1, o.y1) <= 10 * e', 'jusqua(x, y, o.x1, o.y1, o.x1, o.y1) <= 10 * e', croix],
  ['X5', 'un passage fermé pour une cellule', RE, 'delie >= ROMPU_MIN && t', 'delie > 0 && t', croix],
  ['X6', 'une annonce parée se tait', RE, "annonces.push({ cle: 'paree', texte: ligneParee(a3, texte) }); }", '}', croix],
  ['X7', 'le passage perdu ne dit pas sa cause', RE, 'texte: PASSAGE_PERDU, dit: texteChuteRelier(a2), t0', 'texte: PASSAGE_PERDU, t0', croix],
  ['X8', 'un passage fermé ne dit rien à la souris', RE, 'texte: PASSAGE_FERME, dit: LIGNE_PASSAGE, t0', 'texte: PASSAGE_FERME, t0', croix],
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
  ['A9', 'ce qui est à elle passe avant tes bras', SI, 'azurAnnonce(0); combats(); bras(true); bras(false); azurAnnonce(1); coeurs(); azur();', 'azurAnnonce(0); combats(); azur(); azurAnnonce(1); bras(true); bras(false); coeurs();', azur],
  ['A10', 'toucher son cœur n\'ouvre rien', ET, 'coeurAzur: \'rivale\'', 'coeurAzur: null', azur],
  ['A11', 'la carte écrit encore son nom', SI, '\'vide\', \'azur\', \'reste\',', '\'vide\', \'reste\',', azur],
  // N : un nombre porte son mot (208 a et b, 1), et 204-1
  ['N1', 'le temps d\'un bras s\'écrit sans son mot', TS, 'motExtinction = comptes(\'s\\\'éteint\')', 'motExtinction = comptes(\'\')', nombres],
  ['N2', 'le compte d\'un bras s\'écrit dès qu\'il court', SI, 'o.dans !== null && o.dans <= DERNIERES', 'o.dans !== null', nombres],
  ['N3', 'le départ du cœur s\'écrit de loin', SI, 'depart > DERNIERES ? -1 : depart', 'depart', nombres],
  ['N4', 'une seconde coupe écrit son temps', SI, 'ecrite ? motCoupeCourt(s) : null', 'motCoupeCourt(s)', nombres],
  ['N5', 'une coupe sans place pour sa phrase se tait', SI, 'ecrite ? motCoupeCourt(s) : null', 'null', nombres],
  ['N6', 'quatre textes sur la carte', SI, 'TEXTES_MAX = 3', 'TEXTES_MAX = 9', nombres],
  ['N7', 'deux textes près d\'un contact', SI, 'TEXTES_PRES = 1', 'TEXTES_PRES = 9', nombres],
  ['N8', 'les textes de l\'écran ne comptent pas', SI, 'centre(b); textes++;', 'centre(b);', nombres],
  ['N9', 'un signe dont le texte change repart ailleurs', SI, 'if (o.posee && o.large > 0 && o.l !== o.avant)', 'if (false)', nombres],
  // D : le trait d'un bras coupé (208 b, 3)
  ['D1', 'le trait d\'un bras coupé reste plein', RE, 'if (o.coupe) { fil(', 'if (false) { fil(', trait],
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
  ['L10', 'ce qu\'elle désigne n\'est pas entouré', SI, 'if (bulle && bulle.vise !== null && !bulle.partante) coins(ctx, bulle.vise);', '', bulles],
  ['L11', 'une bulle partie entoure encore', SI, 'bulle.vise !== null && !bulle.partante)', 'bulle.vise !== null)', bulles],
  ['L12', 'les coins se ferment en cadre', DE, 'Math.min(12 * e, 0.3 * l, 0.3 * h)', 'Math.max(l, h) / 2', bulles],
  ['L13', 'les coins ne prennent que la pointe d\'une épingle', SI, 'y = q.y - SOMMET_EPINGLE / 2; l = 2 * RAYON_TETE + 14 * e; h = SOMMET_EPINGLE + 14 * e;', '', bulles],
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
