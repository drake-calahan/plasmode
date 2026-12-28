// PLASMODE v2 — les mutations du lot T2b-15 (décisions 237, 238 d, 241 a et 245 d du cahier du J3, § 0.119, 0.120, 0.123 et 0.127 ; docs/v2/s1/lot-t2b-15.md), sur le modèle de mutations-t2b13.mjs.
// C : la croix d'un corps coupé suit sa part, porte « Bras coupé », et se touche ; L : un bras arrêté, et lent ; E, A : l'état que dit son mot ; S : sa place sur la carte ; T : ses phrases ; D : toucher « 1 corps délié » ; N : l'épingle qui passe d'abord, son numéro du moment et sa cause.
// Relevé : docs/v2/s1/releves/t2b15-mutations.jsonl.
//
// Usage : node tools/sondes/mutations-t2b15.mjs <copie> [--json] [--seules=C1,L2,…]
//         node tools/sondes/mutations-t2b15.mjs <dépôt> --verifier [--json]
//   <copie> : une copie jetable du dépôt ; le dépôt de la sonde lui-même est refusé (code 2). Code 1 si un motif manque ou se répète, ou si une mutation
//   survit.
import { readFileSync, writeFileSync, realpathSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { jugerEssais, verdictMutation, compileApres, avecCompilation } from './juger-mutation.mjs';

const SI = 'src/interface/signes.js', RE = 'src/interface/ressenti.js', CX = 'src/interface/croix-coupe.js', RO = 'src/interface/route.js', NO = 'src/interface/noms-carte.js', CT = 'src/interface/controle.js', AR = 'src/interface/arret.js';
const HU = 'src/interface/hud.js', EB = 'src/interface/etat-bras.js', MB = 'src/interface/textes/mots-bras.js', PR = 'src/interface/premieres.js', MP = 'src/interface/montrer-part.js', FC = 'src/interface/fil-coupe.js';
const croix = ['tests/croix-237.test.mjs'], lent = ['tests/lent-237.test.mjs'], bras = ['tests/mots-bras-241.test.mjs'], part = ['tests/montrer-part.test.mjs'], dabord = ['tests/dabord-245.test.mjs'], TR = 'src/interface/textes/ressenti.js', TS = 'src/interface/textes/signes.js', LE = 'src/interface/lentilles.js';

const MUTATIONS = [
  ['C1', 'la croix d\'une rupture ne suit pas sa part', RE, 'dit: ligneRupture(cause, souche, reste), t0: t, soi: true, coupe: true', 'dit: ligneRupture(cause, souche, reste), t0: t, soi: true', croix],
  ['C2', 'celle d\'un passage fermé non plus', RE, 'texte: passageFerme(souche), dit, t0: t, soi: true, coupe: true', 'texte: passageFerme(souche), dit, t0: t, soi: true', croix],
  ['C3', 'aucune croix ne suit la sienne', RE, ' suivreCroix(vue, modele.ruptures);', '', croix],
  ['C4', 'une croix qui ne dit pas une coupe part aussi', CX, 'if (o.coupe !== true) continue;', '', croix],
  ['C5', 'la part se cherche toujours autour de la croix', CX, 'o.part ?? autour(vue, o.x, o.y)', 'autour(vue, o.x, o.y)', croix],
  ['C6', 'une part est toute part détachée', CX, 'for (let v = Math.max(0, y - 1); v <= Math.min(H - 1, y + 1); v++) for (let u = Math.max(0, x - 1); u <= Math.min(W - 1, x + 1); u++) L.push(v * W + u);', 'for (let c = 0; c < W * H; c++) L.push(c);', croix],
  ['C7', 'seule la cellule de la croix compte à sa naissance', CX, 'for (let v = Math.max(0, y - 1); v <= Math.min(H - 1, y + 1); v++) for (let u = Math.max(0, x - 1); u <= Math.min(W - 1, x + 1); u++)', 'for (let v = y; v <= y; v++) for (let u = x; u <= x; u++)', croix],
  ['C8', 'sa grosseur est le nombre de ses cellules, additionné d\'un tic à l\'autre', CX, ' o.masse = 0;\n', ' o.masse ??= 0;\n', croix],
  ['C9', 'une part qui vit d\'un second cœur est reliée', RO, 'debut = corpsRelieDans(vue, t, false)', 'debut = corpsRelieDans(vue, t, true)', croix],
  ['C10', 'une part ne se répand pas : ses seules cellules gardées', RO, ' n = repandre(vue, t, n, n + 1); }\n  return t.corps.slice(debut, n);', ' n++; }\n  return t.corps.slice(debut, n);', croix],
  ['C11', 'la croix d\'une rupture ne garde pas sa place', SI, 'const q = s.ressenti.croix[k]; reserves.ajouter(q.x, q.y, 2 * DEMI_CROIX * e, 2 * DEMI_CROIX * e); }   // (237 b)', 'const q = s.ressenti.croix[k]; }   // (237 b)', croix],
  ['C12', 'une flèche naît sur une croix', SI, 'touche(o, x, y, panneaux) || surCroix(x, y, l, l)) return false; const R', 'touche(o, x, y, panneaux)) return false; const R', croix],
  ['C13', 'une flèche attend sa seconde sur une croix qui naît', SI, ' && !surCroix(x, y, o.l, o.h) && !surLui(', ' && !surLui(', croix],
  ['C14', 'l\'épingle bleue se pose sur une croix', SI, 'if (planter(o, -o.demi, dx) && surCroix(o.x, o.y, o.l, o.h)) o.montree = false;', 'planter(o, -o.demi, dx);', croix],
  ['C15', 'une croix se touche moins loin que son dessin', SI, 'Math.abs(x - R[4 * k]) < (l + R[4 * k + 2]) / 2 && Math.abs(y - R[4 * k + 1]) < (h + R[4 * k + 3]) / 2) return true; return false; }', 'Math.abs(x - R[4 * k]) < R[4 * k + 2] / 2 && Math.abs(y - R[4 * k + 1]) < R[4 * k + 3] / 2) return true; return false; }', croix],
  ['C16', 'la croix d\'une rupture n\'a pas de mot', SI, 'porteuse = c; if (c !== null) ecrireCoupe(', 'porteuse = c; if (c !== null && false) ecrireCoupe(', croix],
  ['C17', 'elle a son mot même quand un Appel porte le sien', SI, 'q.coupe.x, q.coupe.y); return; }\n    if (c === null) for', 'q.coupe.x, q.coupe.y); }\n    if (c === null) for', croix],
  ['C18', 'une croix qui ne dit pas une coupe porte « Bras coupé »', SI, 'const o = X[k]; if (o.coupe !== true) continue; ecran(', 'const o = X[k]; ecran(', croix],
  ['C19', 'le mot va à la première croix, non à la plus grosse part', SI, 'if (c === null || n > gros) { gros = n; c = o; } }\n    porteuse', 'if (c === null) { gros = n; c = o; } }\n    porteuse', croix],
  ['C20', 'le mot passe à l\'autre pour une cellule', SI, 'o.masse * (o === porteuse ? AVANCE_BRAS : 1)', 'o.masse', croix],
  ['C21', 'le mot d\'une rupture n\'a pas de phrase', SI, 'q.x === o.wx && q.y === o.wy) return q.dit; } return null; }   // (238 d)', 'q.x === o.wx && q.y === o.wy) return null; } return null; }   // (238 d)', croix],
  ['C22', 'le mot d\'une rupture se touche comme celui d\'un Appel', SI, 'o.genre === \'brasCoupe\' && o.numero < 0 ? \'rupture\' : o.genre', 'o.genre', croix],
  ['C23', 'toucher le mot n\'ouvre pas la feuille de la rupture', CT, 'if (m !== null && m.e.genre === \'rupture\') {', 'if (m !== null && false) {', croix],
  ['C24', 'le nom d\'une structure se pose sur la croix d\'une rupture', NO, 'X !== null && k < X.length', 'X !== null && false && k < X.length', croix],
  ['L1', 'arrêté dès une demi-seconde', AR, '(tic - l.t0 >= ARRET_PAS || (l.arrete', '(tic - l.t0 >= 5 || (l.arrete', lent],
  ['L2', 'arrêté un tic trop tard', AR, '(tic - l.t0 >= ARRET_PAS || (l.arrete', '(tic - l.t0 > ARRET_PAS || (l.arrete', lent],
  ['L3', 'il ne l\'est plus à la première cellule', AR, '|| (l.arrete && (l.g < LENT_CELLULES', '|| (false && (l.g < LENT_CELLULES', lent],
  ['L4', 'une fois arrêté, il le reste', AR, 'l.g < LENT_CELLULES || tic', 'true || tic', lent],
  ['L5', 'deux cellules par pouls suffisent', AR, 'export const LENT_CELLULES = 3;', 'export const LENT_CELLULES = 2;', lent],
  ['L6', 'il en faut quatre', AR, 'export const LENT_CELLULES = 3;', 'export const LENT_CELLULES = 4;', lent],
  ['L7', 'une rivale, un mur, une plaie en font un bras à qui le sucre manque', AR, 'p.lent = duSucre(p.cause) &&', 'p.lent = p.cause !== null &&', lent],
  ['L8', 'arrivé, il est arrêté', AR, 'l.arrete = S.tete !== 0 && (tic', 'l.arrete = (tic', lent],
  ['L9', 'trois cellules d\'un coup n\'en font qu\'une', AR, 'Math.min(LENT_CELLULES, Math.ceil(', 'Math.min(1, Math.ceil(', lent],
  ['L10', 'une cellule de plus sur son flocon ne compte pas', AR, ' / PAS_DROIT) + Math.max(0, tenues - l.tenues));', ' / PAS_DROIT));', lent],
  ['L11', 'le premier tic d\'une épingle compte pour une avance', AR, 'if (!neuve) for (let n = Math.min(', 'for (let n = Math.min(', lent],
  ['E1', '« bloqué » passe avant « s\'use »', EB, '(use ? USURE : ferme ? (sans >= POULS ? BLOQUE : ENTRE) : libres', '(ferme ? (sans >= POULS ? BLOQUE : ENTRE) : use ? USURE : libres', bras],
  ['E2', '« bloqué » dès qu\'aucun pas n\'est libre', EB, '(sans >= POULS ? BLOQUE : ENTRE)', 'BLOQUE', bras],
  ['E3', 'le sucre se dit d\'une voie à peine ouverte', EB, 'libres < ETAT_SUR ? ENTRE : apres', 'apres', bras],
  ['E4', 'une autre épingle d\'abord ne se dit pas', EB, 'apres ? DABORD : SUCRE', 'SUCRE', bras],
  ['E5', 'le mot du sucre clignote', EB, 'ETAT_GARDE = 30', 'ETAT_GARDE = 1', bras],
  ['E6', '« s\'use » et « bloqué » restent trois secondes après leur cause', EB, '(k === USURE || k === BLOQUE ? 1 :', '(false ? 1 :', bras],
  ['E7', 'le mot du sucre part dès que la voie se ferme', EB, 'entre ? POULS : ETAT_GARDE', 'ETAT_GARDE', bras],
  ['E8', 'un mot part sans avoir eu le temps d\'être lu', EB, 'if (m.etat >= 0 && tic - m.t0 < ETAT_LU && (', 'if (false && (', bras],
  ['E15', '« s\'use » écrit tard dure plus d\'un pouls après sa cause', EB, ' && (m.etat !== USURE || vrai === USURE)) return', ') return', bras],
  ['E9', 'un état plus fort prend la place au premier tic', EB, 'vrai < m.etat && tic - m.depuis >= ETAT_SUR', 'vrai < m.etat', bras],
  ['E10', 'un état plus fort n\'y passe pas', EB, '(vrai < m.etat && tic - m.depuis >= ETAT_SUR)', 'false', bras],
  ['E11', 'il avance, et son mot reste', EB, 'if (!arrete || vrai === RIEN)', 'if (vrai === RIEN)', bras],
  ['E12', 'le mot nomme une épingle levée', EB, ' else if (!la(m.apres)) m.etat = RIEN;', '', bras],
  ['E13', 'il nomme toujours la première', EB, ' else if (vrai === DABORD && tic - m.vue >= ETAT_GARDE) nommer(m, apres, tic);', '', dabord],
  ['E14', 'il change de nom d\'un tic à l\'autre', EB, 'vrai === DABORD && tic - m.vue >= ETAT_GARDE', 'vrai === DABORD', dabord],
  ['A1', '« s\'use » court plus d\'un pouls', AR, 'if (tic - mort[i] < ARRET_PAS) S.use = org;', 'S.use = org;', bras],
  ['A2', 'une plaie ne bloque pas', AR, 'S.ferme = ferme || S.bute;', 'S.ferme = ferme;', bras],
  ['A3', 'un mur ne bloque pas', AR, 'S.cause = \'mur\'; S.ferme = true; return;', 'S.cause = \'mur\'; return;', bras],
  ['A4', 'un pas libre ne se compte pas', AR, 'l.libres += Math.min(ARRET_PAS, Math.max(0, tic - l.vu)); ', '', bras],
  ['A5', 'bloqué, c\'est toujours une rivale', AR, 'm.cause = S.bute ? \'plaie\' : S.cause === \'mur\' ? \'mur\' : \'rivale\';', 'm.cause = \'rivale\';', bras],
  ['A6', 'le mot nomme le rang du moment, non l\'épingle', AR, 'm.rang = rangDe(vue, l.etat.apres);', 'm.rang = S.rang;', dabord],
  ['A7', 'coupé, il dit autre chose', AR, 'S.cause === null || S.cause === \'coupe\' || S.cause === \'seule\'', 'S.cause === null || S.cause === \'seule\'', bras],
  ['A8', 'une Route est un Appel', AR, 'm.appel = o === PRENDRE || o === EXPLORER;', 'm.appel = true;', dabord],
  ['S1', '« s\'use » se dit à côté du mot d\'un combat', SI, 'if (etat !== \'usure\' || tic', 'if (true || tic', bras],
  ['S16', 'un mot lu garde sa place', SI, 'o.etat !== etat || o.lus < MOT_LU ? 0', 'true ? 0', bras],
  ['S17', 'un mot se lit en un tic', EB, 'export const MOT_LU = 60;', 'export const MOT_LU = 1;', bras],
  ['S18', 'tous lus, ils tournent encore', SI, '? 0 : o.dit ? 3 : o.montree ? 1 : 2; }', '? 0 : o.dit ? 3 : o.montree ? 2 : 1; }', bras],
  ['S19', 'un état neuf est déjà lu', SI, 'o.etat = ETATS[rang]; o.lus = 0; o.dit = false; }', 'o.etat = ETATS[rang]; o.dit = false; }', bras],
  ['S20', 'un mot qui a cédé revient à son rang', SI, 'o.dit ? 3 : ', '', bras],
  ['S21', 'poussé par un texte plus pressé, il ne revient plus', SI, 'else if (tour === 1 && !o.montree && neuf) {', 'else if (tour === 1 && !o.montree) {', bras],   // (motif refondu, décision 247)
  ['S22', 'le mot qui se tait près d\'un combat laisse sa marque', SI, 'tic - o.ditAu < RETOUR)) { o.montree = false; continue; }', 'tic - o.ditAu < RETOUR)) { if (tour === 3) o.montree = false; continue; }', bras],   // (motif refondu, décision 247)
  ['S23', 'sa cause a changé, il se tait encore', SI, 'o.etat = ETATS[rang]; o.lus = 0; o.dit = false; }', 'o.etat = ETATS[rang]; o.lus = 0; }', bras],
  ['S24', '« Bras coupé », lu, cède sa place', SI, 'm.numero = numero; m.fidele = true; m.cede = false;', 'if (m.lus >= MOT_LU) return; m.numero = numero; m.fidele = true; m.cede = false;', bras],
  ['S25', 'un mot neuf d\'une image d\'avant ôte encore les lus', SI, 'mis.clear(); neuf = false;', 'mis.clear();', bras],
  ['S13', 'près d\'un combat, « s\'use » ne se dit jamais', SI, ' || tic - causeDe(o).depuis >= COMBAT_PARLE) return false;', ') return false;', bras],
  ['S14', 'il s\'y dit après cinq secondes', EB, 'COMBAT_PARLE = 100', 'COMBAT_PARLE = 50', bras],
  ['S15', 'l\'arrêt se compte de la dernière cellule morte', AR, 'p.depuis = l.t0;', 'p.depuis = tic;', bras],
  ['S2', 'seul le mot du combat compte, non le combat', SI, 'return Math.hypot(x - leDit.wx, y - leDit.wy) < PRES_SIGNE || Math.hypot(', 'return Math.hypot(', bras],
  ['S3', 'le mot d\'un bras déplace celui d\'un combat', SI, '(o.genre === \'perte\' && !apres) || o.genre === \'brasCoupe\';', 'false;', bras],   // (motif refondu, décision 247)
  ['S4', 'il ne lui laisse pas la place à la même image', SI, ' || efface(m, q)) && q.demandee', ' || (m.genre !== \'bras\' && efface(m, q))) && q.demandee', bras],   // (motif refondu, décision 249)
  ['S5', 'le sucre passe avant « s\'use »', SI, 'for (let rang = 1; rang < ETATS.length; rang++) bras(rang, tour);', 'for (let rang = ETATS.length - 1; rang > 0; rang--) bras(rang, tour);', bras],
  ['S6', 'son état passe devant ses dix dernières secondes', SI, ' : finit(o) ? \'finit\' : causeDe(o)?.mot ?? null);', ' : causeDe(o)?.mot ?? (finit(o) ? \'finit\' : null));', bras],
  ['S7', 'coupé, son épingle dit un second mot', SI, '(o.coupe ?? null) !== null && o.rompu === true ? null : ', '', [...bras, 'tests/croix-225.test.mjs']],
  ['S8', 'une Morsure sans place pour son mot garde sa gueule', SI, 'if (dire(o, motMorsure(secondesDe(q.dans)), largeur(motMorsure(10), 15) + 8 * e, cotes)) retenir(o);', 'if (!dire(o, motMorsure(secondesDe(q.dans)), largeur(motMorsure(10), 15) + 8 * e, cotes)) placer(o); retenir(o);', bras],
  ['S9', 'ce qui s\'éteint est en or', SI, 'o.couleur = rang === 0 ? C.orange : C.or; o.vide', 'o.couleur = C.or; o.vide', [...bras, 'tests/bras-206.test.mjs']],
  ['S10', 'un contact naît près d\'un mot écarté : il se tait une image', SI, 'if (!la && m.recule === 1 && m.posee) {', 'if (false) {', ['tests/nombres-208.test.mjs']],
  ['S11', 'le dernier posé s\'écrit, non le plus pressé', SI, 'while (rang === 0 && k > 0 &&', 'while (false && k > 0 &&', ['tests/nombres-208.test.mjs']],
  ['S12', '« S\'use contre Azur » n\'a pas de première fois', SI, 'usure: rangDe(\'bloque\')', 'usure: -1', bras],
  ['T1', 'la souris garde l\'arrêt d\'avant sous un autre mot', MB, '? arret : fond.motif);', '? arret : arret ?? fond.motif);', bras],
  ['T2', 'une autre d\'abord : la phrase du sucre', MB, 'phraseDouce = (fond, numeros = true) => (fond.mot === \'dabord\' ?', 'phraseDouce = (fond, numeros = true) => (false ?', [...bras, ...lent]],
  ['T3', 'la feuille nomme [D\'abord] sans le bouton', MB, 'gesteDabord = bouton => (bouton ?', 'gesteDabord = bouton => (true ?', lent],
  ['T4', 'seule, elle parle d\'autres Appels', MB, 'gesteSucre = autres => (autres ?', 'gesteSucre = autres => (true ?', lent],
  ['T5', 'la feuille ne dit pas quoi faire', MB, ' ${gesteDabord(bouton)}`;', '`;', lent],
  ['T6', 'la première fois d\'un mot n\'a pas son titre', PR, 'titreBulle(cle, souche) ?? (o.nom === \'mot\' ? o.texte : null)', 'titreBulle(cle, souche)', bras],   // (motif refondu, T2b-23)
  ['T7', 'son titre ne suit pas le mot', PR, '    sortie.titre = titre;\n', '    if (!sortie.titre.startsWith(\'Bras\')) sortie.titre = titre;\n', bras],
  ['T8', 'la feuille n\'a pas la phrase du mot', HU, 'if (mot !== null) base.pourquoi = [conseilDe(', 'if (false) base.pourquoi = [conseilDe(', [...bras, ...lent]],
  ['T9', 'une épingle seule en a d\'autres', HU, 'if (k !== r && vue.epingles[k * EP_LARGEUR + EP_NUMERO] !== VIDE', 'if (vue.epingles[k * EP_LARGEUR + EP_NUMERO] !== VIDE', lent],
  ['D1', 'la croix montrée ne repart pas pour dix-huit secondes', MP, 'o.t0 = t; ', 'o.t0 ??= t; ', part],
  ['D2', 'la croix partie ne revient pas', MP, ' if (q.croix === null) modele.ruptures.push(o);', '', part],
  ['D3', 'la plus petite part d\'abord', MP, 'b.masse - a.masse', 'a.masse - b.masse', part],
  ['D4', 'l\'ordre est celui de la carte', MP, 'b.masse - a.masse || ', '', part],
  ['D5', 'chaque toucher montre la même', MP, 'faites.push({ x: q.x, y: q.y, t });', '', part],
  ['D6', 'le tour ne recommence pas', MP, 'if (q === undefined) { faites = []; q = L.find(autre) ?? L[0]; }', 'if (q === undefined) q = L.find(autre) ?? L[0];', part],
  ['D7', 'une croix garde les deux parts qu\'elle a séparées', MP, ' o.part = q.part;', '', part],
  ['D8', '« Bras coupé » va à la plus grosse, non à celle qu\'on demande', SI, 'if (o.coupe !== true || o.montree !== true) continue;', 'continue;', part],
  ['D9', 'une miette se montre', MP, 'if (part.length >= min) L.push', 'L.push', part],
  ['D10', 'la part d\'un Appel coupé a deux croix', MP, 'fixe: true, croix: null, numero: s.numero }; }\n    for', 'fixe: false, croix: null }; }\n    for', part],
  ['D11', 'la vue n\'y va pas', CT, 'feuille = null; versPoint(q.x, q.y, couverte); return true;', 'feuille = null; return true;', part],
  ['D12', 'sous un panneau, elle n\'y va pas', CT, 'versPoint(q.x, q.y, couverte); return true;', 'versPoint(q.x, q.y); return true;', part],   // (motif refondu, décision 251 c, 4)
  ['D13', 'la feuille reste ouverte', CT, 'garderQuestion(); feuille = null; versPoint(q.x, q.y, couverte); return true;', 'garderQuestion(); versPoint(q.x, q.y, couverte); return true;', part],   // (motif refondu, décision 251 c, 4)
  ['D14', 'la ligne ouvre aussi le détail du gain', HU, 'ev.stopPropagation(); controle.bouton(\'delie\'); });', 'ev; controle.bouton(\'delie\'); });', part],
  ['D15', 'au téléphone, « Cœur repu » se touche aussi', HU, 'if (alterne.getAttribute(\'data-touche\') === \'1\') controle', 'controle', part],
  ['D16', 'la croix est sur la part, non entre elle et ton corps', FC, 'x: u + k * dx, y: w + k * dy };', 'x: u, y: w };', part],
  ['D17', 'la croix d\'un Appel coupé s\'en va au bout de dix-huit secondes', SI, 'if (f === null || L[k].rompu !== true) continue;', 'if (f === null || L[k].rompu !== true || tic > 482) continue;', part],
  ['D18', 'la Lame armée, « 1 corps délié » prend le doigt', HU, '.carte, .aideOrdre .dit, .etage2) { pointer-events: none; }', '.carte, .aideOrdre .dit) { pointer-events: none; }', ['tests/lame-dabord-163.test.mjs']],
  ['N1', 'la phrase forte garde le rang qu\'elle a dit', AR, 'd.rang = apres >= 0 ? rangDe(vue, l.apres) : 0; if (', 'if (', dabord],
  ['N2', 'l\'épingle nommée partie, la phrase forte reste', AR, 'if (d.rang === 0) d.cause = null;', '', dabord],
  ['N3', 'elle nomme toujours la première qu\'elle a dite', AR, 'if (apres >= 0) { l.apres = apres; d.place = S.place; }', '', dabord],
  ['N4', 'la souris garde l\'ancien rang sous une cause qui hésite', AR, 'p.rang = apres >= 0 ? rangDe(vue, l.qui) : 0; if (p.rang === 0) p.cause = null;', '', dabord],
  ['N5', 'elle nomme encore une épingle partie', AR, 'if (p.rang === 0) p.cause = null;', '', dabord],
  ['N6', 'la ligne du bas reste six secondes, vraie ou non', RE, ', tient: () => celui() !== undefined, relire: () => ecrire(derniere, celui()) });', ' });', dabord],
  ['N7', 'la ligne du bas garde l\'ancien numéro', RE, ' && (cause !== \'dabord\' || d.rang === rang)', '', dabord],
  ['N8', 'la ligne du bas tient tant que le bras est arrêté, par autre chose', RE, 'd.numero === numero && d.cause === cause && d.org === org', 'd.numero === numero && d.org === org', dabord],
  ['N9', 'pendant qu\'une Route se pose, le mot garde son numéro', SI, 'const numeros = () => scene.numeros !== NUMEROS.esquisse;', 'const numeros = () => true;', dabord],
  ['N10', 'la souris le garde aussi', SI, 'numeros: numeros(), arret: a', 'numeros: true, arret: a', dabord],
  ['N11', 'au passé, un numéro', TR, 'return \'une autre épingle passait d\\\'abord\';', 'return `l\'épingle ${arguments[0].rang} passait d\'abord`;', dabord],
  ['N12', 'la bulle attend la trame suivante', PR, 'if (retard && signes !== null && efface < 0) suivre(signes.premiers[courante], signes);', '', dabord],
  ['N13', 'la scène ne dit pas ce que comptent ses chiffres', LE, '(sortie.numeros = numerosDe(vue, e)) === NUMEROS.epingles', 'numerosDe(vue, e) === NUMEROS.epingles', dabord],
  ['N14', 'la phrase longue, un pouls après, garde le numéro d\'une tête qui se tait', TS, 'const nu = l => (numeros || l.cause !== \'dabord\' ? l : { ...l, rang: 0 });', 'const nu = l => l;', dabord],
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
const usage = () => { console.error('usage : node tools/sondes/mutations-t2b15.mjs <copie> [--json] [--seules=C1,L2,…] | <dépôt> --verifier [--json]'); process.exit(2); };
if (!ok || !existsSync(join(pos[0], 'src'))) usage();
const R = realpathSync(pos[0]), MOI = realpathSync(fileURLToPath(new URL('../..', import.meta.url)));
if (!opts.verifier && R === MOI) { console.error('mutations-t2b15 : le dépôt lui-même est refusé ; donner une copie jetable (git worktree add --detach …)'); process.exit(2); }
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
