// PLASMODE v2 — les mutations du lot T2b-18 (les quatre suites du lot T2b-15 ; décision 241 a du cahier du J3, § 0.123 ; docs/v2/s1/lot-t2b-18.md), sur le modèle de mutations-t2b15.mjs.
// (décision 247, § 0.129) E : trois mots sur la carte, et l'ordre où ils sont servis.
// (décision 249 a, § 0.131) F : trois mots que des lecteurs neufs ne lisaient pas, et l'âge de son cœur.
// A : « S'use contre Azur », un pouls après le mot d'un combat ; B : « Bras affamé » (avant 249, « Peu de sucre ») après « L'Appel 2 d'abord » ; C : toucher « 2 bras coupés » ; D : « vide » cède le premier. Une mutation par règle.
// Relevé : docs/v2/s1/releves/t2b18-mutations.jsonl.
//
// Usage : node tools/sondes/mutations-t2b18.mjs <copie> [--json] [--seules=A1,B2,…]
//         node tools/sondes/mutations-t2b18.mjs <dépôt> --verifier [--json]
//   <copie> : une copie jetable du dépôt ; le dépôt de la sonde lui-même est refusé (code 2). Code 1 si un motif manque ou se répète, ou si une mutation
//   survit.
import { readFileSync, writeFileSync, realpathSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { jugerEssais, verdictMutation, compileApres, avecCompilation } from './juger-mutation.mjs';

const SI = 'src/interface/signes.js', SO = 'tools/sondes/signes-204.mjs', EB = 'src/interface/etat-bras.js', MP = 'src/interface/montrer-part.js', PP = 'src/jeu/principal.js', LE = 'src/interface/lentilles.js', suite = ['tests/suite-t2b18.test.mjs'], ordre = ['tests/ordre-247.test.mjs'], mots = ['tests/mots-249.test.mjs'], MB = 'src/interface/textes/mots-bras.js', RE = 'src/interface/textes/ressenti.js', ET = 'src/interface/etiquettes.js';

const MUTATIONS = [
  ['A1', 'le mot revient dès que celui du combat s\'est tu', SI, 'return tic >= t && tic - t < POULS;', 'return false;', suite],
  ['A2', 'il ne revient que deux pouls après', SI, 'return tic >= t && tic - t < POULS;', 'return tic >= t && tic - t < 2 * POULS;', suite],
  ['A3', 'un combat qui se rouvre ne recommence pas l\'attente', SI, '{ combatDit.set(o.numero, tic); return true; }', '{ if (!combatDit.has(o.numero)) combatDit.set(o.numero, tic); return true; }', suite],
  ['A4', 'le combat fait taire toutes les épingles, non celles qui sont à côté', SI, 'const t = combatDit.get(o.numero) ?? -POULS;', 'const t = Math.max(-POULS, ...combatDit.values());', suite],
  ['A5', 'une date à venir fait attendre', SI, 'return tic >= t && tic - t < POULS;', 'return tic - t < POULS;', suite],
  ['A6', 'l\'attente vaut aussi pour un bras arrêté depuis dix secondes', SI, 'if (etat !== \'usure\' || tic - causeDe(o).depuis >= COMBAT_PARLE) return false;', 'if (etat !== \'usure\') return false; if (tic - causeDe(o).depuis >= COMBAT_PARLE) { const z = combatDit.get(o.numero) ?? -POULS; return tic >= z && tic - z < POULS; }', suite],
  ['A7', 'à côté du combat, le mot parle : seule sa fin fait attendre', SI, '{ combatDit.set(o.numero, tic); return true; }', '{ combatDit.set(o.numero, tic); return false; }', suite],
  ['B1', '« Bras affamé » s\'écrit aussitôt après « L\'Appel 2 d\'abord »', EB, '  if (m.etat === RIEN && m.suite && vrai === SUCRE && tic >= m.vus[DABORD] && tic - m.vus[DABORD] < POULS) return null;\n', '', suite],
  ['B2', 'il attend deux pouls', EB, 'tic - m.vus[DABORD] < POULS', 'tic - m.vus[DABORD] < 2 * POULS', suite],
  ['B3', 'une date à venir fait attendre', EB, 'tic >= m.vus[DABORD] && ', '', suite],
  ['B4', 'l\'attente fait taire aussi les autres états', EB, 'm.etat === RIEN && m.suite && vrai === SUCRE && tic', 'm.etat === RIEN && m.suite && vrai !== DABORD && tic', suite],
  ['B5', 'pendant l\'attente, l\'état d\'avant reste écrit', EB, 'tic - m.vus[DABORD] < POULS) return null;', 'tic - m.vus[DABORD] < POULS) return ETATS_BRAS[DABORD];', suite],
  ['B6', 'le mot de l\'autre épingle, qui tient encore, s\'efface un tic sur deux', EB, 'if (m.etat === RIEN && m.suite && vrai === SUCRE && tic', 'if (vrai === SUCRE && tic', ['tests/mots-bras-241.test.mjs', 'tests/dabord-245.test.mjs']],
  ['B7', 'il attend après tout autre mot, si « L\'Appel 2 d\'abord » a été vrai entre-temps', EB, 'm.suite = vrai === DABORD;', 'm.suite = true;', suite],
  ['B8', 'il attend même si « L\'Appel 2 d\'abord » n\'a jamais été écrit', EB, 'm.etat === RIEN && m.suite && ', 'm.etat === RIEN && ', suite],
  ['B9', 'un bras qui repart garde l\'attente de son arrêt d\'avant', EB, 'm.etat = RIEN; m.suite = false; return null; }', 'm.etat = RIEN; return null; }', suite],
  ['C1', 'le premier toucher montre la croix que le joueur voit déjà', PP, 'signes?.croixDite() ?? null', 'null', suite],
  ['C2', 'la croix déjà dite ne passe pas après les autres', MP, 'const autre = p => dite === null || p.x !== dite.x || p.y !== dite.y;', 'const autre = () => true;', suite],
  ['C3', 'la colonne seule reconnaît la croix déjà dite', MP, 'p.x !== dite.x || p.y !== dite.y', 'p.x !== dite.x', suite],
  ['C4', 'la ligne seule', MP, 'p.x !== dite.x || p.y !== dite.y', 'p.y !== dite.y', suite],
  ['C5', 'le tour fini, il recommence par celle qu\'on voit', MP, 'q = L.find(autre) ?? L[0]; }', 'q = L[0]; }', suite],
  ['C6', 'un seul bras coupé, déjà dit : le toucher ne mène nulle part', MP, 'q = L.find(autre) ?? L[0]; }', 'q = L.find(autre); if (q === undefined) return null; }', suite],
  ['C7', 'le mot ne va pas à l\'Appel que le joueur demande', SI, 'const n = L[k].numero === voulu ? Infinity : f.masse', 'const n = f.masse', suite],
  ['C8', 'il ne va pas à la part que rien n\'appelle', SI, 'if (o.coupe !== true || o.montree !== true) continue;', 'continue;', suite],
  ['C9', 'il y reste au-delà de dix-huit secondes', SI, 'M !== null && tic <= M.jusqua ? M.numero : -1', 'M !== null ? M.numero : -1', suite],
  ['C10', 'il en part un tic trop tôt', SI, 'tic <= M.jusqua', 'tic < M.jusqua', suite],
  ['C11', 'l\'Appel demandé d\'avant garde le mot quand une rupture est demandée', MP, 'modele.montree = { numero: q.fixe ? q.numero : -1, jusqua: t + duree };', 'if (q.fixe) modele.montree = { numero: q.numero, jusqua: t + duree };', suite],
  ['C12', 'la rupture demandée d\'avant garde le mot quand un Appel est demandé', MP, 'for (const o of modele.ruptures) o.montree = false;', '', suite],
  ['C13', 'la croix demandée prend le mot même hors de l\'écran', SI, 'ecran(o.x, o.y, p); if (!dehors(p.x, p.y, 0, 0) && !sousPanneau(p.x, p.y)) c = o; }', 'c = o; }', suite],
  ['C14', 'la page ne sait pas quelle croix porte le mot', SI, 'if (pose[k].genre === \'brasCoupe\') return', 'if (false) return', suite],
  ['C15', 'toute épingle dite passe pour la croix qui porte le mot', SI, 'if (pose[k].genre === \'brasCoupe\') return', 'return', ordre],
  ['D1', '« vide » ne cède pas', SI, 'plein = tic; muets.add(\'vide\');', 'plein = tic;', suite],
  ['D2', 'il cède à deux mots', SI, 'if (n >= TEXTES_MAX) { plein', 'if (n >= TEXTES_MAX - 1) { plein', suite],
  ['D3', 'il ne cède qu\'à quatre', SI, 'if (n >= TEXTES_MAX) { plein', 'if (n > TEXTES_MAX) { plein', suite],
  ['D4', 'les noms des structures ne comptent pas', SI, 'taireVides(textes + (N ? N.length : 0));', 'taireVides(textes);', suite],
  ['D5', 'il revient dès qu\'une place se libère', SI, 'tic < plein || tic - plein >= POULS', 'true', suite],
  ['D6', 'il ne revient pas', SI, 'muets.delete(\'vide\');', ';', suite],
  ['D7', 'une date à venir le fait attendre', SI, 'tic < plein || tic - plein >= POULS', 'tic - plein >= POULS', suite],
  ['D8', 'une place libre un instant : l\'attente ne recommence pas', SI, 'plein = tic; muets.add(\'vide\');', 'if (!muets.has(\'vide\')) plein = tic; muets.add(\'vide\');', suite],
  ['D9', 'une autre partie garde les mots tus par la première', SI, 'const muets = new Set(MUETS); let plein', 'const muets = MUETS; let plein', suite],   // (motif refondu, décision 251 b)
  ['D10', '« vide » s\'en va, et son cercle en tirets avec', LE, 'o.vide = !(reste > 0);', 'o.vide = !(reste > 0) && !(muets !== null && muets.has(\'vide\'));', suite],
  ['E1', 'le compte du combat passe toujours devant les bras', SI, 'textes + attendus() >= TEXTES_MAX', 'false', ordre],
  ['E2', 'il passe toujours après eux, et son mot se déplace', SI, 'textes + attendus() >= TEXTES_MAX', 'true', ordre],
  ['E3', 'les mots déjà là ne comptent pas', SI, 'textes + attendus() >= TEXTES_MAX', 'attendus() >= TEXTES_MAX', ordre],
  ['E4', 'les bras arrêtés ne prennent pas sa place', SI, ' if (etat !== null && !(etat === \'usure\' && parPlus(q))) n++;', '', ordre],
  ['E5', 'celui qui s\'use à côté de lui la prend', SI, 'if (etat !== null && !(etat === \'usure\' && parPlus(q))) n++;', 'if (etat !== null) n++;', ordre],
  ['E6', 'ton cœur qui a faim ne la prend pas', SI, 'if (faimDe(r) === 1 && premiere(CLE_FAIM + r)) n++;', '', ordre],
  ['E7', 'ton second cœur ne la prend pas', SI, 'if (vue.coeurs[r * CO_LARGEUR + CO_X] >= 0 && second(r) && premiere(CLE_MIEN + r)) n++;', '', ordre],
  ['E8', 'une part qui attend, la tienne ou la sienne, ne la prend pas', SI, 'if (modele.parts[k].fin === \'\') n++;', ';', ordre],
  ['E9', 'une part finie la prend encore', SI, 'if (modele.parts[k].fin === \'\') n++;', 'n++;', ordre],
  ['E10', 'l\'âge de son cœur ne la prend pas', SI, 'return ageDit() ? n + 1 : n;', 'return n;', ordre],
  ['E11', 'arrêté depuis dix secondes, il laisse encore le combat parler pour lui', SI, 'vue.tic - causeDe(q).depuis < COMBAT_PARLE && (presDe(', '(presDe(', ordre],
  ['E12', 'seule son épingle dit s\'il est à côté du combat', SI, '(presDe(q.x1, q.y1, parlee) || presDe(q.x0, q.y0, parlee))', 'presDe(q.x1, q.y1, parlee)', ordre],
  ['E13', 'la première fois dure vingt secondes', SI, 'const DURABLE = 100;', 'const DURABLE = 200;', ordre],
  ['E14', 'ses dix secondes se comptent sans son mot', SI, 'const d = o.texte === null ? undefined : durables.get(o.cle);', 'const d = durables.get(o.cle);', ordre],
  ['E15', 'disparu, il n\'est plus jamais neuf', SI, 'd === undefined || tic < d.au || tic - d.au >= DURABLE', 'd === undefined || tic < d.au', ordre],
  ['E16', 'une partie reprise plus tôt garde ce qui a été dit', SI, 'd === undefined || tic < d.au || tic - d.au >= DURABLE', 'd === undefined || tic - d.au >= DURABLE', ordre],
  ['E17', 'ses dix secondes d\'absence partent de sa première image', SI, ' d.au = tic; const f = ouverte;', ' const f = ouverte;', ordre],
  ['E18', 'toucher son signe ne ramène pas son mot', SI, 'ouverte = entree.feuille ?? null;', 'ouverte = null;', ordre],
  ['E19', 'la feuille d\'un autre cœur le ramène', SI, 'f.genre === \'coeur\' && f.rang === cle % 100', 'f.genre === \'coeur\'', ordre],
  ['E20', 'celle de la rivale ne ramène pas l\'âge de son cœur', SI, 'cle === CLE_PERDU ? f.genre === \'rivale\'', 'cle === CLE_PERDU ? false', ordre],
  ['E21', 'servi après les bras, il se pose sur eux', SI, '(o.genre === \'perte\' && !apres)', 'o.genre === \'perte\'', ordre],
  ['E22', 'servi après eux, il les fait reculer', SI, 'm.cede = apres;', 'm.cede = false;', ordre],
  ['E23', 'sa place d\'avant reste prise', SI, '    if (apres) for (let k = 0; k < marques.length; k++) if (marques[k].genre === \'perte\') marques[k].demandee = false;', '    ', ordre],
  ['E24', 'un combat fini fait encore taire les bras', SI, ' if (parlee === null || leDit === null || leDit.cle !== CLE_MOT + parlee.cle) leDit = null;', '', ordre],
  ['E25', 'ton cœur qui part passe après « Bras coupé »', SI, 'azurAnnonce(1); coeurs(2);\n    motsCourts(); bras(0); parts(false);', 'azurAnnonce(1);\n    motsCourts(); coeurs(2); bras(0); parts(false);', ordre],
  ['E26', 'la part d\'Azur passe après les bras arrêtés', SI, 'parts(false); mis.clear(); neuf = false; for (let tour = 0; tour < 3; tour++) for (let rang = 1; rang < ETATS.length; rang++) bras(rang, tour);', 'mis.clear(); neuf = false; for (let tour = 0; tour < 3; tour++) for (let rang = 1; rang < ETATS.length; rang++) bras(rang, tour); parts(false);', ordre],
  ['E27', 'ta part qui attend passe devant les bras', SI, 'azurAnnonce(1); coeurs(2);\n    motsCourts(); bras(0); parts(false);', 'azurAnnonce(1); coeurs(2);\n    motsCourts(); bras(0); parts(false); parts(true);', ordre],
  ['E28', '« Peu de sucre » de ton cœur passe devant les bras', SI, 'azurAnnonce(1); coeurs(2);\n    motsCourts(); bras(0); parts(false);', 'azurAnnonce(1); coeurs(2);\n    motsCourts(); bras(0); parts(false); coeurs(1, true);', ordre],
  ['E29', 'ton second cœur passe devant les bras', SI, 'azurAnnonce(1); coeurs(2);\n    motsCourts(); bras(0); parts(false);', 'azurAnnonce(1); coeurs(2);\n    motsCourts(); bras(0); parts(false); secondsCoeurs(true);', ordre],
  ['E30', 'sans place pour son mot, ton second cœur n\'a plus de signe', SI, ' poserCompte(o, null, 0, surPlace, ECART_CONTACT); } retenir(o);', ' continue; } retenir(o);', ordre],
  ['E31', 'sans son mot, son signe change de place', SI, '{ Object.assign(o, { posee, dx, dy, avant, recule }); poserCompte(', '{ poserCompte(', ordre],
  ['E32', 'le repère de son cœur se pose deux fois', SI, 'if (motMis || lui === null || !lui.montree) return; motMis = true;', 'if (lui === null || !lui.montree) return;', ordre],
  ['E33', 'servi après les bras, il ne l\'est jamais', SI, '    if (apres) motDe(parlee, fleche);\n', '', ordre],
  ['E34', 'dits une fois, les états durables passent encore devant lui', SI, 'if (apres) motDe(parlee, fleche);\n    coeurs(1, false); secondsCoeurs(false);', 'coeurs(1, false); secondsCoeurs(false); if (apres) motDe(parlee, fleche);\n   ', ordre],
  ['E35', 'l\'âge de son cœur passe toujours devant lui', SI, ' && premiere(CLE_PERDU);', ';', ordre],
  ['E36', 'la page ne dit pas quelle feuille est ouverte', PP, 'entreeSignes.feuille = etat.feuille;', '', ordre],
  ['E37', 'la part d\'Azur passe devant ton Appel qui s\'éteint', SI, 'bras(0); parts(false);', 'parts(false); bras(0);', ordre],
  ['E38', 'elle passe devant « Bras coupé »', SI, 'motsCourts(); bras(0); parts(false);', 'parts(false); motsCourts(); bras(0);', ordre],
  ['E39', 'un mot lu qui a cédé revient aussitôt', SI, ' || (tour === 3 && tic >= o.ditAu && tic - o.ditAu < RETOUR)', '', [...ordre, 'tests/mots-bras-241.test.mjs']],
  ['E40', 'il ne revient jamais', SI, '(tour === 3 && tic >= o.ditAu && tic - o.ditAu < RETOUR)', 'tour === 3', [...ordre, 'tests/mots-bras-241.test.mjs']],
  ['E41', 'une place perdue, il la reprend à l\'image d\'après', SI, ' else if (tour === 3 && !o.montree && la) o.ditAu = tic;', '', [...ordre, 'tests/mots-bras-241.test.mjs']],
  ['E42', 'reprise plus tôt, il attend une date à venir', SI, 'tour === 3 && tic >= o.ditAu && ', 'tour === 3 && ', [...ordre, 'tests/mots-bras-241.test.mjs']],
  ['E43', 'il revient avant le compte du combat et les états durables', SI, 'for (let tour = 0; tour < 3; tour++)', 'for (let tour = 0; tour < 4; tour++)', [...ordre, 'tests/mots-bras-241.test.mjs']],
  // F (décision 249 a, § 0.131) : « Bras affamé », « Tu bloques son second cœur », « Azur mange ici », et l'âge de son cœur dès qu'il y a la place
  ['F1', 'le bras garde « Peu de sucre »', MB, 'insecable(\'Bras affamé\')', 'insecable(\'Peu de sucre\')', mots],
  ['F2', 'sa phrase d\'avant', RE, '\'Ce bras a faim : il pousse lentement.\'', '\'Peu de sucre arrive : ce bras pousse lentement.\'', mots],
  ['F3', 'le geste d\'avant', RE, 'sucre: \'Ce bras a faim : garde', 'sucre: \'Peu de sucre arrive au bout de ce bras. Garde', mots],
  ['F4', 'la part touchée garde « Garde le contact »', RE, '`Tu bloques son ${second(0)}`', '`Garde le contact : pas de ${second(0)}`', mots],
  ['F5', 'sans la place du mot, elle dit son compte', SI, 'if (q.touche) dire(o, MOT_CONTACT, longueur(MOT_CONTACT), surPlace); else if (o.courte', 'if (q.touche && dire(o, MOT_CONTACT, longueur(MOT_CONTACT), surPlace)); else if (o.courte', mots],
  ['F6', 'le cercle seul se montre avant son mot', SI, 'for (let k = 0; k < pose.length; k++) if (pose[k].cercle) cercler(ctx, pose[k]);', 'for (let k = 0; k < nTables; k++) { const q = tables[k]; ecran(q.x, q.y, p); if (!q.vu) cercler(ctx, { ax: p.x, ay: p.y, vide: q.r, couleur: C.bleu }); }', mots],   // (motif refondu, décision 251 b)
  ['F7', 'il ne se montre jamais, son mot dit ou non', SI, 'o.cercle = !q.vu;', 'o.cercle = false;', mots],   // (motif refondu, décision 251 b)
  // F8, « une partie reprise plus tôt garde le cercle » : ôtée à la décision 251 b, le cercle n'a plus de mémoire (mutations-t2b19.mjs, J1 et J5)
  ['F9', 'le plus loin de son cœur d\'abord', SI, 'tables[k - 1].d > q.d', 'tables[k - 1].d < q.d', mots],
  ['F10', 'un flocon que tu vois ne porte pas le mot', SI, 'if (q.numero < 0 || !placeDe(q)) continue;', 'if (q.numero < 0 || !placeDe(q) || q.vu) continue;', mots],
  ['F11', 'un flocon senti non plus', SI, 'if (q.numero < 0 || !placeDe(q)) continue;', 'if (q.numero < 0 || !placeDe(q) || !q.vu) continue;', mots],
  ['F12', 'un flocon ni vu ni senti le porte, là où était le précédent', SI, 'if (q.numero < 0 || !placeDe(q)) continue;', 'if (q.numero < 0) continue; placeDe(q);', mots],
  ['F13', 'son cœur sorti de ta vue, le mot reste', SI, 'if (R === undefined || i < 0) return;', 'if (R === undefined) return;', mots],
  ['F14', 'chaque flocon a ses dix secondes devant le combat', SI, '(k === 0 && premiere(CLE_MANGE + q.numero)) !== neufs', 'premiere(CLE_MANGE + q.numero) !== neufs', mots],
  ['F15', 'aucun ne les a', SI, 'if (ageDit()) motDeLui(); mange(true);', 'if (ageDit()) motDeLui();', mots],
  ['F16', 'dites, elles passent encore devant le combat', SI, 'azur(); mange(false);', 'azur();', mots],
  ['F17', 'il passe devant les bras arrêtés', SI, 'motsCourts(); bras(0); parts(false); mis.clear();', 'motsCourts(); bras(0); parts(false); mange(true); mis.clear();', mots],
  ['F18', 'un mot de bras cherche sa place à côté de lui', SI, ' || ((q.genre === \'mange\' || q.genre === \'plaie\') && (o.genre === \'bras\' || o.genre === \'brasCoupe\'))', '', mots],   // (motif refondu, décision 260 d)
  ['F19', 'le bras qui revient passe après lui', SI, 'for (let rang = 1; rang < ETATS.length; rang++) bras(rang, 3); azur(); mange(false);', 'azur(); mange(false); for (let rang = 1; rang < ETATS.length; rang++) bras(rang, 3);', mots],
  ['F20', 'sa première fois ne prend pas la place du combat', SI, 'if (nTables > 0 && premiere(CLE_MANGE + tables[0].numero)) n++; ', '', mots],
  ['F21', 'senti, il s\'écrit au bord de son cercle, non dedans', SI, 'const aTable = o => { for (let k = 0; k < 5;', 'const aTable = o => { for (let k = 0; k < 0;', mots],
  ['F22', 'le milieu du cercle pris, il en sort', SI, 'const aTable = o => { for (let k = 0; k < 5;', 'const aTable = o => { for (let k = 0; k < 1;', mots],
  ['F23', 'le premier seul le porte', SI, 'for (let k = 0; k < nTables; k++) {\n      const q = tables[k]; if ((k', 'for (let k = 0; k < Math.min(1, nTables); k++) {\n      const q = tables[k]; if ((k', mots],
  ['F24', 'le cercle sans son mot ne dit rien à la souris', SI, ' ?? cercleSous(x, y)', '', mots],
  ['F25', 'son mot ne dit rien', SI, 'if (o.genre === \'mange\') return phraseMange(soucheMange());', 'if (o.genre === \'mange\') return null;', mots],
  ['F26', 'le mot ouvre une feuille', ET, 'mange: null', 'mange: \'gisement\'', mots],
  ['F27', 'la feuille de n\'importe quel flocon le ramène', SI, 'f.genre === \'gisement\' && f.numero === cle - CLE_MANGE', 'f.genre === \'gisement\'', mots],
  ['F28', 'celle du sien ne le ramène pas', SI, 'f.genre === \'gisement\' && f.numero === cle - CLE_MANGE', 'false', mots],
  ['F29', 'une épingle à toi sur son cœur vu plus tôt : son âge se tait', SI, 'texte = vu ? motMerci(q) : motAge(s);', 'texte = vu ? motMerci(q) : camera.ecarts.n > 0 ? null : motAge(s);', mots],
  ['F30', '« Azur mange ici » revient à la place qu\'il préfère', SI, 'o.fidele = true; o.couleur = C.bleu; o.h = 18 * e; o.vide = q.r;', 'o.couleur = C.bleu; o.h = 18 * e; o.vide = q.r;', mots],
  ['F31', 'gêné, il saute', SI, 'if (tic - des >= PATIENCE) return;', 'return;', mots],
  ['F32', 'gêné, il attend sans fin', SI, 'if (tic - des >= PATIENCE) return;', '', mots],
  ['F33', 'une partie reprise attend une date à venir', SI, 'const des = depuis < 0 || depuis > tic ? tic : depuis;', 'const des = depuis < 0 ? tic : depuis;', mots],
  ['F34', 'tu, il tient encore une place', SI, 'if (o.montree) { textes--; if (o.proche) textesPres--; }', '', mots],
  ['F35', 'à une autre échelle, il attend', SI, 'const tenait = o.posee && o.echelle === camera.echelle,', 'const tenait = o.posee,', mots],
  ['F36', 'tu, il perd sa place', SI, 'o.montree = false; o.posee = true; o.dx = dx; o.dy = dy; o.recule = recule; o.depuis = des;', 'o.montree = false; o.posee = false; o.recule = recule; o.depuis = des;', mots],
  ['F37', 'la sonde compte un saut quand un mot paraît à côté d\'une pastille immobile', SO, 'return p !== null && q.pastille !== null &&', 'return false && p !== null && q.pastille !== null &&', ['tests/signes-204.test.mjs']],
  ['F38', 'elle ne voit plus une pastille qui monte ou descend', SO, ' && Math.abs(q.y - o.y) <= BOUGE; };', '; };', ['tests/signes-204.test.mjs']]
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
const usage = () => { console.error('usage : node tools/sondes/mutations-t2b18.mjs <copie> [--json] [--seules=A1,B2,…] | <dépôt> --verifier [--json]'); process.exit(2); };
if (!ok || !existsSync(join(pos[0], 'src'))) usage();
const R = realpathSync(pos[0]), MOI = realpathSync(fileURLToPath(new URL('../..', import.meta.url)));
if (!opts.verifier && R === MOI) { console.error('mutations-t2b18 : le dépôt lui-même est refusé ; donner une copie jetable (git worktree add --detach …)'); process.exit(2); }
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
