// PLASMODE v2 — les mutations du lot T2b-1d (décision 211 du cahier du J3, § 0.93 ; docs/v2/s1/lot-t2b-1d.md), sur le modèle de mutations-t2b1c.mjs.
// S : le trait au survol (211 a), ce qu'il montre, ce qu'il dit, quand il se tait et quand il se relit ; C : la carte de lecture ; M : les mots de la carte ne bougent pas sous la souris ; T : ses toiles, qui ne refont pas la carte ;
// R : [Remplacer] garde l'ordre (211-4) ; P : la plaie qui arrête un bras (211-5) ; B : la boucle perdue (211-6) ; D : au doigt, le mot du ruban et la croix d'une bulle éteinte (211, 211-7) ;
// K : la Poussée contourne Azur, et le trait de l'épingle est son chemin (211 d).
// Relevé : docs/v2/s1/releves/t2b1d-mutations.jsonl.
//
// Usage : node tools/sondes/mutations-t2b1d.mjs <copie> [--json] [--seules=S1,C2,…]
//         node tools/sondes/mutations-t2b1d.mjs <dépôt> --verifier [--json]
//   <copie> : une copie jetable du dépôt ; le dépôt de la sonde lui-même est refusé (code 2). Code 1 si un motif manque ou se répète, ou si une mutation
//   survit.
import { readFileSync, writeFileSync, realpathSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { jugerEssais, verdictMutation, compileApres, avecCompilation } from './juger-mutation.mjs';

const CO = 'src/interface/controle.js', LE = 'src/interface/lentilles.js', TO = 'src/interface/trace-ordres.js', SU = 'src/interface/survol.js', JP = 'src/jeu/principal.js', EJ = 'src/interface/ecran-j2.js', AR = 'src/interface/arret.js', CP = 'src/logique/coupe.js', BO = 'src/interface/boucle.js', RE = 'src/interface/ressenti.js', TX = 'src/interface/textes/ressenti.js', HU = 'src/interface/hud.js', OR = 'src/interface/ordres.js',
  vu = ['tests/survol-211.test.mjs'], rem = ['tests/remplacer-211.test.mjs'], pla = ['tests/plaie-211.test.mjs'], bou = ['tests/boucle-211.test.mjs'], doi = ['tests/doigt-211.test.mjs'], tou = ['tests/poussee-211.test.mjs'], cas = ['tests/sondes-t2b1c.test.mjs'];
const CH = 'src/logique/chemin-poussee.js', PA = 'src/interface/passage-appel.js', RS = 'src/interface/ressenti.js';
const MUTATIONS = [
  // [id, nom, fichier, motif, remplacement, essais]
  // S : le trait au survol
  ['S1', 'à la souris, aucun trait avant le clic, comme avant', CO, "&& caseMaj !== null) ? 'survol' : null;", '&& caseMaj !== null) ? null : null;', vu],
  ['S2', 'Maj tenue, il promet l\'Appel que le clic ne posera pas', CO, "droit && !(majTenue && genre === 'souris' && caseMaj !== null) ? 'survol'", "droit ? 'survol'", vu],
  ['S3', 'Maj tenue, il se tait où elle ne commence aucune Route', CO, "genre === 'souris' && caseMaj !== null) ? 'survol'", "genre === 'souris') ? 'survol'", vu],
  ['S4', 'une feuille ouverte, il se trace encore', CO, "if (feuille !== null) return attenteRemplacer() ? 'remplacer' : null;", '', vu],
  ['S5', 'là où l\'Appel ne va pas droit, il en promet un', CO, "? 'appel' : droit && !(majTenue", "? 'appel' : !(majTenue", vu],
  ['S6', 'sans Appel libre, il promet', CO, 'const pose = nouvelle !== null || sortAppel() !== null,', 'const pose = true,', vu],
  ['S7', 'un Appel qui revient dans la seconde ne compte pas', CO, 'const pose = nouvelle !== null || sortAppel() !== null,', "const pose = nouvelle !== null || sortAppel() === 'part',", vu],
  ['S8', 'sans Appel libre, il ne dit rien', CO, '!pose ? ETIQUETTES.question :', '!pose ? null :', vu],
  ['S9', 'trop loin, il ne dit rien', CO, ': loin ? BULLES.tropLoin : limite ? BULLES.limite : null, x: c.x', ': limite ? BULLES.limite : null, x: c.x', vu],
  ['S10', 'à la limite, il ne dit rien', CO, ': loin ? BULLES.tropLoin : limite ? BULLES.limite : null, x: c.x', ': loin ? BULLES.tropLoin : null, x: c.x', vu],
  ['S11', 'trop loin, son mot n\'est pas un refus', CO, 'refus: pose && loin,', 'refus: false,', vu],
  ['S12', 'à la limite, son trait est doré', CO, 'limite: pose && limite, survol: true', 'limite: false, survol: true', vu],
  ['S13', 'la croix d\'une rupture ne montre pas son passage', CO, 'if (e.couture !== null) return { ...viseeCouture(e.couture), survol: true };', '', vu],
  ['S14', 'une couture refusée ne montre pas l\'Appel que le clic pose', CO, 'direCouture(c); }, e.appel); }', 'direCouture(c); }); }', vu],
  ['S15', 'un flocon déjà appelé promet un second Appel', CO, 'if (a !== null) return effet(() => ouvrirAttendue(a));', 'if (a !== null) return effet(() => ouvrirAttendue(a), c);', vu],   // (motif refondu, T2b-11 : la feuille de l'épingle en route)
  ['S16', 'la part détachée se recoud sans aperçu', CO, '// (T2b-11) forme d\'avant : « Un Appel part déjà vers ce flocon », et rien à toucher\n    return effet(() => appel(c), c);', '\n    return effet(() => appel(c));', vu],   // (motif refondu, T2b-20)
  ['S17', 'il ne se relit qu\'une fois par seconde', CO, 'tic = survol ? vue.tic : Math.floor(vue.tic / 10)', 'tic = Math.floor(vue.tic / 10)', vu],
  ['S18', 'un mot de la carte passe sous la souris, il ne le voit pas', CO, ' && (!survol || dessins === vDessins)', '', vu],
  ['S19', 'à la pause, il se retrace sans fin', CO, 'if (!memeVisee(v, visee)) poserVisee(v); return;', 'poserVisee(v); return;', vu],
  ['S20', 'la croix du clavier garde la main, la souris bouge en vain', CO, 'survole = { x: g.x, y: g.y }; viserEn(g.x, g.y);', 'survole = { x: g.x, y: g.y }; if (parCroix) pointe = survole; else viserEn(g.x, g.y);', vu],
  ['S21', 'la souris sortie de la table, il reste', CO, 'survole = null; pointe = null;', 'survole = null;', vu],
  ['S22', 'Maj relâchée ailleurs que sur la table, il ne revient pas', CO, "{ majTenue = entree.phase === 'bas'; if (!majTenue) relacherMaj(); }", "{ if (entree.phase !== 'bas') relacherMaj(); }", vu],
  ['S23', 'la souris bouge Maj tenue, il ne le voit pas', CO, 'genre = entree.genre; majTenue = entree.maj === true;', 'genre = entree.genre;', vu],
  // C : la carte de lecture
  ['C1', 'la carte s\'ouvre encore sur le sol nu', CO, 'if (arme !== null || solNu(g.x, g.y)) break;', 'if (arme !== null) break;', vu],
  ['C2', 'elle reste ouverte quand le bras n\'y est plus', CO, 'if (lecture !== null && !lecture.doigt && solNu(lecture.x, lecture.y)) lecture = null;', '', vu],
  ['C3', 'une tache ne se lit plus', CO, ' && gisementDe(vue, i) < 0 && tacheDe(vue, i) < 0 &&', ' && gisementDe(vue, i) < 0 &&', vu],
  ['C4', 'un flocon ne se lit plus', CO, ' && gisementDe(vue, i) < 0 && tacheDe(vue, i) < 0 &&', ' && tacheDe(vue, i) < 0 &&', vu],
  ['C5', 'ton corps ne se lit plus', CO, 'return proprioSous(x, y) === PROPRIO_LIBRE && gisementDe', 'return gisementDe', vu],
  ['C6', 'au doigt, la carte du sol se ferme', CO, 'lecture !== null && !lecture.doigt && solNu(', 'lecture !== null && solNu(', vu],
  // M : les mots de la carte
  ['M1', 'accepté, il porte une bulle vide', TO, 'if (v.mot === null) return o;', '', vu],
  ['M2', 'la carte ne sait pas que le passage d\'une rupture est un survol', TO, 'o.survol = v !== null && v.survol === true;', '', vu],
  ['M3', 'sa bulle pousse les puces', LE, 'if (s.ordres && !s.ordres.survol) {', 'if (s.ordres) {', vu],
  ['M4', 'le passage d\'une rupture pousse les mots de la carte', LE, " && !(s.ordres.survol && (j.genre === 'pose' || j.genre === 'vise'))", '', vu],
  ['M5', 'le passage d\'une rupture ne se dit pas un survol', CO, 'return { ...viseeCouture(e.couture), survol: true };', 'return viseeCouture(e.couture);', vu],
  ['M6', 'l\'aperçu d\'un Appel se trace encore avec la carte', CO, 'limite: pose && limite, survol: true };', 'limite: pose && limite };', vu],
  // T : ses toiles (211-2, 211-3)
  ['T1', 'chaque pixel de la souris refait la carte', CO, "if (g.type !== 'survol' || lecture !== null) version++;", 'version++;', vu],
  ['T2', 'l\'aperçu qui change refait la carte', CO, 'if (!aPart(visee) || !aPart(v)) version++; visee = v;', 'version++; visee = v;', vu],
  ['T3', 'le passage d\'une rupture ne la refait pas', CO, 'if (!aPart(visee) || !aPart(v)) version++; visee = v;', 'visee = v;', vu],
  ['T4', 'la carte de lecture fermée reste peinte', CO, "if (g.type !== 'survol' || lecture !== null) version++;", "if (g.type !== 'survol') version++;", vu],
  ['T5', 'le trait passe par-dessus les épingles et les cœurs', SU, 'racine.insertBefore(toile, sous);', 'racine.insertBefore(toile, sous.nextSibling);', vu],
  ['T6', 'ses toiles prennent la souris', SU, "toile.style.pointerEvents = mot.style.pointerEvents = 'none';", '', vu],
  ['T7', 'elles naissent sans souris', SU, "      const v = apercuDuClic(etat.visee);\n", "      const v = apercuDuClic(etat.visee); if (toile === null) naitre();\n", vu],
  ['T8', 'il se retrace à chaque image', SU, 'if (!refait && v === vu && camera.cx === vx', 'if (false && camera.cx === vx', vu],
  ['T9', 'la caméra bouge, il reste', SU, 'v === vu && camera.cx === vx && ', 'v === vu && ', vu],
  ['T10', 'la carte refaite, il ne se replace pas', SU, 'if (!refait && v === vu', 'if (v === vu', vu],
  ['T11', 'la souris sortie, son trait reste peint', SU, 'vu = null; effacer(); cacherMot();', 'vu = null; cacherMot();', vu],
  ['T12', 'la souris sortie, son mot reste', SU, 'vu = null; effacer(); cacherMot();', 'vu = null; effacer();', vu],
  ['T13', 'le trait d\'avant reste sous le neuf', SU, "ctx.lineJoin = 'round'; } else effacer();", "ctx.lineJoin = 'round'; }", vu],
  ['T14', 'il n\'en efface que le milieu', SU, 'const c = montre.chemins[0], m = Math.ceil(4 * echelle) + MARGE;', 'const c = montre.chemins[0], m = -9;', vu],
  ['T15', 'son mot se réécrit à chaque image', SU, 'if (b.texte !== texte || b.refus !== refus || d !== dMot || echelle !== eMot) {', '{', vu],
  ['T16', 'accepté, le mot d\'avant reste', SU, 'poserMot(montre.bulle); else cacherMot();', 'poserMot(montre.bulle);', vu],
  ['T17', 'son mot couvre l\'étiquette de l\'objectif', TO, 'if (E !== null) cederBulle(o, E, camera, eviter);', '', vu],
  ['T18', 'la page ne le montre que si la carte se refait', JP, 'if (pareil) { survol.image(etat, camera, d.e, entreeLentilles.eviterRessenti, sceneVue); return ts; }', 'if (pareil) return ts;', vu],
  ['T19', 'la ligne « Aucun Appel : … » couvre son mot : elle ne donne pas sa place', EJ, 'd.ligneDite = dit !== null && montree === null && !muet ? ligneDite : null;', 'd.ligneDite = null;', vu],
  ['T20', 'la ligne partie, sa place reste prise', EJ, 'd.ligneDite = dit !== null && montree === null && !muet ? ligneDite : null;', 'd.ligneDite = ligneDite;', vu],
  ['T21', 'muette à l\'œil, elle garde sa place', EJ, 'd.ligneDite = dit !== null && montree === null && !muet ?', 'd.ligneDite = dit !== null && montree === null ?', vu],
  ['T22', 'la page ne lit pas cette place', JP, 'if (d.ligneDite) entreeLentilles.eviterRessenti.push(d.ligneDite);', '', vu],
  ['T23', 'son mot couvre une épingle', TO, 'for (let k = 0; k < e.length; k++) n = boite(', 'for (let k = 0; k < 0; k++) n = boite(', vu],
  ['T24', 'il couvre une épingle qui part', TO, 'for (let k = 0; k < a.length; k++) n = boite(', 'for (let k = 0; k < 0; k++) n = boite(', vu],
  ['T25', 'il couvre un cœur', TO, 'for (let k = 0; k < c.length; k++) n = boite(', 'for (let k = 0; k < 0; k++) n = boite(', vu],
  ['T26', 'pour éviter une épingle, il passe sous un panneau', TO, 'if (t.eviter !== eviter && sousPanneau(t.bulle, eviter)) {', 'if (false) {', vu],
  // R : [Remplacer] garde l'ordre de l'épingle (211-4)
  ['R1', 'une Morsure déplacée devient un Appel, comme avant', CO, 'if (type === TYPE_MORSURE) {\n      const m', 'if (false) {\n      const m', rem],
  ['R2', 'l\'ancienne Morsure reste', CO, "if (libre && droit) soumettre(m);\n    soumettre({ type: 'rappeler', epingle: numero }); compte.levees++;", "if (libre && droit) { soumettre(m); return; }\n    soumettre({ type: 'rappeler', epingle: numero }); compte.levees++;", rem],
  ['R3', 'sans Appel libre, la Morsure n\'est jamais reposée', CO, 'else if (!libre) { morsureDue = { cible: m.cible, x: m.x, y: m.y, droit, tic: vue.tic, leve: partis.at(-1) }; message = null; }', '', rem],
  ['R4', 'sans Appel libre, elle attend que le joueur ait tout refermé', CO, 'const ici = morsureDue.droit === true && libres() > 0', 'const ici = morsureDue.droit === true && feuille === null && libres() > 0', rem],
  ['R5', 'la place ne la porte plus : elle part quand même', CO, 'libres() > 0 ? contactPres(v, morsureDue) : null;', 'libres() > 0 ? { x: morsureDue.x, y: morsureDue.y } : null;', rem],
  ['R6', 'l\'écran n\'annonce pas qu\'elle revient', CO, "morsureDue.droit ? 'morsureDeplacee' : 'morsureDue'", "'morsureDue'", rem],
  ['R7', 'une place hors de portée la perd', CO, "return defaut !== null ? non(DEFAUTS_QUESTION[defaut], 'morsureRestee', { defaut }, m.x, m.y) : oui(", 'return oui(', rem],
  ['R8', 'sur le sol, le toucher annule l\'attente, comme avant', CO, 'refus: true, faire: () => dire(cle, plus), appel: null', 'refus: true, faire: () => { feuille = null; dire(cle, plus); }, appel: null', rem],
  ['R9', 'sur sa propre cellule, elle se lève et se repose', CO, "if (m.x === feuille.x && m.y === feuille.y) return non(BULLES.dejaMordue, 'dejaMordue', null, m.x, m.y);", '', rem],
  ['R10', 'à la souris, rien ne se dit avant le clic', CO, "if (feuille !== null) return attenteRemplacer() ? 'remplacer' : null;", 'if (feuille !== null) return null;', rem],
  ['R11', 'le corps pousse sous une souris immobile, le mot ne suit pas', CO, "const survol = nom === 'survol' || nom === 'remplacer';", "const survol = nom === 'survol';", rem],
  ['R12', 'à la croix du clavier, le mot est celui de la souris', CO, 'parCroix ? aLaCroix(viseeSurvol) : viseeSurvol(x, y)', 'viseeSurvol(x, y)', rem],
  ['R13', 'un Tenir déplacé devient un Appel, comme avant', CO, 'if (type === TYPES_EPINGLE.tenir) {\n      const c = cibleTenirSous', 'if (false) {\n      const c = cibleTenirSous', rem],
  ['R14', 'un Tenir part sur le sol nu, pour être refusé', CO, "return c === null || !tenirConvient(vue, c.x, c.y) ? non(BULLES.tenirRien, 'tenirCible') : oui(", 'return c === null ? non(BULLES.tenirRien, \'tenirCible\') : oui(', rem],
  ['R15', 'un Appel déplacé ne montre pas son trait', CO, 'compte.remplacements++; }), appel: c };', 'compte.remplacements++; }), appel: null };', rem],
  ['R16', 'une Route devient un Appel, comme avant', CO, 'if (meme !== undefined) { const { numero } = feuille;', 'if (false) { const { numero } = feuille;', rem],
  ['R17', 'la nouvelle Route laisse l\'ancienne', CO, "if (!poster(c)) return; const p = partis.at(-1); soumettre({ type: 'rappeler', epingle: remplace }); compte.levees++; p.leve = partis.at(-1); return; }", 'poster(c); return; }', rem],
  ['R18', 'sans Appel libre, l\'écran demande quelle épingle remplacer', CO, "if (rangEpinglePosee(remplace) >= 0) { if (sort !== 'part') { repondre(remplace, c); return; }", "if (sort === 'part' && rangEpinglePosee(remplace) >= 0) {", rem],
  ['R19', 'Échap oublié : la Route d\'après remplace encore', CO, 'function oublierOrdre() { arme = null; aLaPlace = 0;', 'function oublierOrdre() { arme = null;', rem],
  ['R20', 'l\'ordre réarmé ne dit pas ce qu\'il attend', CO, 'aLaPlace = numero; dire(pointsDe(meme).mots.remplace); return true; }', 'aLaPlace = numero; return true; }', rem],
  ['R21', 'la feuille qui attend demande « la nouvelle cible » à une Morsure', HU, 'LIGNES_REMPLACER[type] ?? LIGNE_REMPLACER', 'LIGNE_REMPLACER', rem],
  // P : un bras arrêté devant une plaie (211-5)
  ['P1', 'sans pointe qui la vise, la plaie se tait, comme avant', AR, 'if (!S.bute && plaies > 0 && libres === 0) { S.bute = true; S.fin = ouvre; }', '', pla],
  ['P2', 'une plaie devant lui suffit, même si une cellule est ouverte', AR, '!S.bute && plaies > 0 && libres === 0', '!S.bute && plaies > 0', pla],
  ['P3', 'le temps est celui de la dernière cellule', AR, 'if (f > 0 && (ouvre === 0 || f < ouvre)) ouvre = f; }', 'if (f > ouvre) ouvre = f; }', pla],
  ['P4', 'la règle ne dit plus le sol fermé', CP, 'if (vive) for (let i = 0; i < N; i++) sortie[i] |=', 'if (false) for (let i = 0; i < N; i++) sortie[i] |=', pla],
  ['P5', 'une plaie refermée ferme encore', CP, 'PL_SOL_EN_PLAIE * enPlaie(cicatrice[i], tic)', 'PL_SOL_EN_PLAIE * (cicatrice[i] !== 0 ? 1 : 0)', pla],
  // B : une boucle perdue, et un organe qui se détache (211-6)
  ['B1', 'une boucle perdue ne se dit pas, comme avant', RE, 'if (perdue !== null) boucle(vue, perdue);', '', bou],
  ['B2', 'un pore dans un bras épais est une boucle', BO, 'export const DETOUR_BOUCLE = 10;', 'export const DETOUR_BOUCLE = 4;', bou],
  ['B3', 'seules les grandes boucles se disent', BO, 'export const DETOUR_BOUCLE = 10;', 'export const DETOUR_BOUCLE = 14;', bou],
  ['B4', 'un pas en diagonale passe entre deux cellules d\'Azur', BO, '(v >= 4 && (P[y * W + a] > JOUEUR || P[b * W + x] > JOUEUR))', 'false', bou],
  ['B5', 'une boucle déjà détachée du cœur se dit', BO, 'if (tenu[j] !== 1) { breche[j] = n; file[fin++] = j; } else if', 'if (P[j] !== JOUEUR) { breche[j] = n; file[fin++] = j; } else if', bou],
  ['B6', 'chaque cellule d\'une coupe est sa propre brèche', BO, 'if (tenu[j] !== 1) { breche[j] = n; file[fin++] = j; } else if', 'if (tenu[j] !== 1) { if (P[j] === JOUEUR) { breche[j] = n; file[fin++] = j; } } else if', bou],
  ['B7', 'la croix est sur la première cellule morte', BO, 'if (P[i] !== JOUEUR && u * u + w * w < mieux)', 'if (false)', bou],
  ['B8', 'une partie reprise casse une boucle', BO, 'suite = !preparer(vue.N) && vue.tic > dernier;', 'suite = !preparer(vue.N);', bou],
  ['B9', 'la même trame relue la redit', BO, '&& vue.tic > dernier;', '&& vue.tic >= dernier;', bou],
  ['B10', 'deux croix pour une rupture', RE, 'if (modele.ruptures.some(r => r.t0 === t && r.soi && boucles.la(r.y * W + r.x))) return;', '', bou],
  ['B11', 'une rupture ailleurs la tait', RE, 'r.t0 === t && r.soi && boucles.la(r.y * W + r.x)', 'r.t0 === t && r.soi', bou],
  ['B12', 'refaite, sa croix reste', RE, 'boucles.refaite(vue, L[k].a, L[k].b)) L.splice(k, 1);', 'false) L.splice(k, 1);', bou],
  ['B13', 'refaite, elle emporte la croix d\'une rupture', RE, 'if (L[k].a !== undefined && boucles.refaite(', 'if (L[k].a === undefined || boucles.refaite(', bou],
  ['B14', 'sa phrase se répète à chaque perte', RE, "if (seDit(t, 'boucle', q?.cause)) annonces", 'annonces', bou],
  ['B15', 'elle prend la cause d\'une rupture qui est ailleurs', RE, 'tues.find(r => r.t === t && boucles.la(r.c))', 'tues.find(r => r.t === t)', bou],
  ['B16', 'sa cause se tait', RE, 'ligneBoucle(q?.cause ?? 0,', 'ligneBoucle(0,', bou],
  ['B17', 'l\'usure ne nomme pas la rivale', RE, 'q?.cause === CAUSES_RUPTURE.usure ? soucheAutour(vue, q.c) : 0;', '0;', bou],
  ['B18', 'sa croix ne se touche pas', RE, 'texte: BOUCLE_PERDUE, dit, t0: t, soi: true,', 'texte: BOUCLE_PERDUE, dit, t0: t,', bou],
  ['B19', '« Un seul bras ici » à la croix d\'une petite boucle', CO, 'if (c !== null || !k.boucle) direCouture(c);', 'direCouture(c);', bou],
  ['B20', 'un organe dans un petit morceau se perd sans un mot', RE, ' && !organePerdu(vue, a2)', '', bou],
  ['B21', 'un germe se dit un organe', BO, 's === null || s.etat === ETATS_SITE.germe || s.etat === ETATS_SITE.mur ||', 's === null ||', bou],
  ['B22', 'l\'organe resté du côté du cœur se dit perdu', BO, 'if (tenu[i] === 1) continue;', '', bou],
  ['B23', 'sur une plaie fraîche, elle conseille un Appel qui n\'y recoud rien', RE, ', (vue.porteeLame[o.c] & PL_SOL_EN_PLAIE) !== 0);', ');', bou],
  // D : au doigt, le mot du ruban et la croix d'une bulle éteinte (211, 211-7)
  ['D1', 'le mot du ruban passe sous la ligne, comme avant', LE, 'poserRuban(MOT_RUBAN, r, haut, largeur, hauteur, eviter)', 'poserRuban(MOT_RUBAN, r, haut, largeur, hauteur)', doi],
  ['D2', 'il se met du côté d\'où vient le doigt', TO, 'sens = x1 < x0 ? -1 : 1,', 'sens = x1 < x0 ? 1 : -1,', doi],
  ['D3', 'il se met sous le doigt', TO, 'cote = RAYON_DOIGT + m + B.l / 2,', 'cote = 0,', doi],
  ['D4', 'près du bord, il sort de l\'écran', TO, 'if (B.x === borner(B.x) && !sousPanneau(B, eviter)) return B; }', 'if (!sousPanneau(B, eviter)) return B; }', doi],
  ['D5', 'sans place à côté, il reste sous la ligne', TO, 'if (B.y + B.h / 2 + m <= hauteur && !sousPanneau(B, eviter)) return B;', '', doi],
  ['D6', 'nulle part de libre, il finit sous le doigt', TO, '  B.y = y; return B;\n', '  return B;\n', doi],
  ['D7', 'la croix d\'une bulle éteinte n\'est gardée que 300 ms', HU, 'export const DUREE_GARDE = 1000;', 'export const DUREE_GARDE = 300;', doi],
  ['D8', 'une bulle remplacée ne garde rien', HU, '(bu === null || bu.id !== croixVue.id)', '(bu === null)', doi],
  // K : la Poussée contourne Azur (211 d)
  ['K1', 'elle se refuse devant Azur, comme avant', CH, 'return org.id === 1 && appelDroit(monde); }', 'return false; }', tou],
  ['K2', 'une rivale contourne aussi le joueur', CH, 'return org.id === 1 && appelDroit(monde); }', 'return appelDroit(monde); }', tou],
  ['K3', 'elle contourne là où l\'Appel ne va pas droit', CH, 'return org.id === 1 && appelDroit(monde); }', 'return org.id === 1; }', tou],
  ['K4', 'un chemin accepté devient un tour', CH, '&& (passage || avance(W, gain))) return n;', '&& (passage || avance(W, gain))) return !passage && contourne(monde, org) ? chercher(monde, org, lab, max, gain, 0, W.ouvert) : n;', tou],
  ['K5', 'le tour passe par une plaie', CH, 'return chercher(monde, org, lab, max, gain, 0, monde.travail.cheminPoussee.ouvert);', 'return chercher(monde, org, lab, max, gain, SANS_PLAIE, monde.travail.cheminPoussee.ouvert);', tou],   // (motif refait, lot T2b-22 : la même réponse, moins chère)
  ['K6', 'le tour touche Azur', CH, 'return chercher(monde, org, lab, max, gain, 0, monde.travail.cheminPoussee.ouvert);', 'return chercher(monde, org, lab, max, gain, SANS_RIVALE, monde.travail.cheminPoussee.ouvert);', tou],   // (motif refait, lot T2b-22 : la même réponse, moins chère)
  ['K7', 'le tour part pour une cellule gagnée', CH, 'return chercher(monde, org, lab, max, gain, 0, monde.travail.cheminPoussee.ouvert);', 'return chercher(monde, org, lab, max, PAS, 0, monde.travail.cheminPoussee.ouvert);', tou],   // (motif refait, lot T2b-22 : la même réponse, moins chère)
  ['K8', 'le tour part du coin opposé du corps, et recule', CH, 'W, best, sans, de === W.ouvert ? de : null);', 'W, best, sans, null);', tou],
  ['K9', 'un chemin accepté se remonte autrement', CH, 'W, best, sans, de === W.ouvert ? de : null);', 'W, best, sans, de);', tou],
  ['K10', 'refait en route, il revient buter sur Azur', CH, 'if (passage || !contourne(monde, org)) return tracerPoussee(monde, org, e, lab, max, gain, passage);', 'return tracerPoussee(monde, org, e, lab, max, gain, passage);', tou],
  ['K11', 'refait en route, sans tour, elle s\'arrête', CH, 'return tour > 0 ? tour : tracerPoussee(monde, org, e, lab, max, gain, false);', 'return tour;', tou],
  ['K12', 'refait en route, un chemin qui gagne devient un tour', CH, '  if (n > 0 && avance(W, gain)) return n;\n  const tour', '  const tour', tou],
  ['K13', 'elle part, et sa cause reste écrite', CH, '{ W.cause = 0; W.detail = 0; return W.n; }', '{ return W.n; }', cas],
  ['K14', 'le trait reste celui du passage, tout droit', RS, 'const pousse = traitPousse(vue, r);', 'const pousse = null;', tou],
  ['K15', 'à l\'aperçu, le trait reste celui du passage', PA, 'l < PP_LIGNES; l++', 'l < 1; l++', tou],
  ['K16', 'la Poussée d\'une épingle change le trait d\'une autre', PA, '|| T[b + PP_EPINGLE] !== E[e + EP_NUMERO]', '', tou],
  ['K17', 'le chemin fini, le trait y reste', PA, ' || T[b + PP_FAITES] >= n) continue;', ') continue;', tou],
  ['K18', 'le trait saute la dernière cellule née', PA, 'Math.max(0, T[b + PP_FAITES] - 1)', 'T[b + PP_FAITES]', tou],
  ['K19', 'le trait passe par les seuls tournants, à côté des ronds', PA, 'for (let k = de + 1; k < n - 1; k++) detour', 'for (let k = de + 1; k < n - 1; k++) if (T[c + k + 1] - T[c + k] !== T[c + k] - T[c + k - 1]) detour', tou],
  ['K20', 'arrivé à l\'épingle, le trait y passe deux fois', PA, 'if (x !== E[e + EP_X] || y !== E[e + EP_Y]) detour.push', 'detour.push', tou],
  ['K21', 'au bout du chemin, la suite du passage est perdue', PA, 'detour.push(x, y, ...(detourAppel(vue, r, x, y) ?? []));', 'detour.push(x, y);', tou],
  ['K22', 'le trait part encore du bras', RS, 'x0: pousse?.x ?? p.x, y0: pousse?.y ?? p.y,', 'x0: p.x, y0: p.y,', tou],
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
const usage = () => { console.error('usage : node tools/sondes/mutations-t2b1d.mjs <copie> [--json] [--seules=S1,C2,…] | <dépôt> --verifier [--json]'); process.exit(2); };
if (!ok || !existsSync(join(pos[0], 'src'))) usage();
const R = realpathSync(pos[0]), MOI = realpathSync(fileURLToPath(new URL('../..', import.meta.url)));
if (!opts.verifier && R === MOI) { console.error('mutations-t2b1d : le dépôt lui-même est refusé ; donner une copie jetable (git worktree add --detach …)'); process.exit(2); }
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
