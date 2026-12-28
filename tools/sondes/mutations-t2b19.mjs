// PLASMODE v2 — les mutations du lot T2b-19, « les panneaux en mots » (décisions 249 c et 251 du cahier du J3, § 0.131 et 0.133 ; docs/v2/s1/lot-t2b-19.md), sur le modèle de mutations-t2b18.mjs.
// (A, les vivres de son cœur, est laissé.) B : le Trésor au téléphone ; C : la Lame sans Appel libre ; D : ce qu'Azur t'a pris ; E : « Cœur repu » ; F : l'enceinte et la chair sombre ; G : « Trésor plein » ; H : un flocon
// vide ; I : les deux traits bleus et la vitesse nulle. Décision 251 : J, le cercle et son mot ; K, « 216 de sucre » ; L, « perd ici dans 3 s » ; M, la cellule morte et le bras coupé d'Azur ; N, « Un flocon caché ». P : les trois mots de la relecture du 27/12 (249 c).
// Une mutation par règle. Relevé : docs/v2/s1/releves/t2b19-mutations.jsonl.
//
// Usage : node tools/sondes/mutations-t2b19.mjs <copie> [--json] [--seules=A1,B2,…]
//         node tools/sondes/mutations-t2b19.mjs <dépôt> --verifier [--json]
//   <copie> : une copie jetable du dépôt ; le dépôt de la sonde lui-même est refusé (code 2). Code 1 si un motif manque ou se répète, ou si une mutation
//   survit.
import { readFileSync, writeFileSync, realpathSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { jugerEssais, verdictMutation, compileApres, avecCompilation } from './juger-mutation.mjs';

const A1 = 'src/interface/textes/acte1.js', GA = 'src/interface/textes/gain.js', GI = 'src/interface/gain.js', EV = 'src/interface/textes/eveil.js', OR = 'src/interface/textes/ordres.js', RE = 'src/interface/textes/ressenti.js', TS = 'src/interface/textes/signes.js',
  HU = 'src/interface/hud.js', BA = 'src/interface/barre.js', E2 = 'src/interface/ecran-j2.js', SI = 'src/interface/signes.js', PR = 'src/interface/premieres.js', VU = 'src/interface/vue-ecran.js', lot = ['tests/panneaux-249.test.mjs'],
  CH = 'src/interface/chair-vue.js', PN = 'src/interface/pression.js', VA = 'src/interface/vivres-azur.js', LU = 'src/interface/lieu-usure.js', CO = 'src/interface/controle.js', JP = 'src/jeu/principal.js', mots = ['tests/mots-251.test.mjs'], relu = ['tests/relecture-249.test.mjs'], presse = ['tests/pression-203.test.mjs'];

const MUTATIONS = [
  ['B1', 'au téléphone, la ligne perd le mot Trésor', GA, '? 0 : sens](nombre));', '? 0 : sens](nombre)).slice(etroit ? 7 : 0);', lot],
  ['B2', '« monte à 0 » s\'écrit', GA, ' || (sens === SENS_TRESOR.monte && nombre.startsWith(\'0 \'))', '', lot],
  ['B3', 'une baisse à 0 se tait aussi', GA, '(sens === SENS_TRESOR.monte && nombre.startsWith(\'0 \'))', 'nombre.startsWith(\'0 \')', lot],
  ['B4', 'au téléphone, la ligne dit aussi où va le gain, qui a la sienne', GA, '(etroit && senSansJauge(sens)) || ', '', lot],
  ['B5', 'dix se prend pour zéro', GA, 'nombre.startsWith(\'0 \')', 'nombre.includes(\'0 \')', lot],
  ['C1', 'la case garde son dessin sans compte', BA, 'f.signe.textContent = insecable(prive.compte); ', '', lot],
  ['C2', 'l\'Appel venu, son dessin ne revient pas', BA, 'else { dessiner(document, f.signe, f.c.signe); if', 'else { if', lot],
  ['C3', 'son compte ne passe pas à la barre', E2, 'm.propose ?? null, m.bandeau?.attente ?? -1);', 'm.propose ?? null);', lot],
  ['C4', 'un Appel qu\'un autre attend compte pour libre', HU, 'f >= 0 && vue.jetons[b + JE_X] < 0 && (fin < 0', 'f >= 0 && (fin < 0', lot],
  ['C5', 'le verrou le plus lointain, non le plus proche', HU, '(fin < 0 || f < fin)) fin = f;', '(fin < 0 || f > fin)) fin = f;', lot],
  ['C6', 'la seconde entamée se perd', HU, 'Math.max(0, Math.ceil((fin - vue.tic) / 10)) | 0;', 'Math.max(0, Math.floor((fin - vue.tic) / 10)) | 0;', lot],
  ['C7', 'sans verrou, « 0 s »', OR, '(attente >= 0 ? ATTENTES', '(attente >= -1 ? ATTENTES[Math.max(0, attente)] ?? ATTENTES', lot],
  ['C8', 'le lecteur d\'écran n\'entend plus pourquoi', BA, ' f.b.setAttribute(\'aria-label\', prive.nom); }', ' }', lot],
  ['C9', 'le lecteur d\'écran l\'entend encore, l\'Appel venu', BA, 'dessiner(document, f.signe, f.c.signe); if (typeof f.b.removeAttribute === \'function\') f.b.removeAttribute(\'aria-label\'); }', 'dessiner(document, f.signe, f.c.signe); }', lot],
  ['C10', 'la ligne du bas ne dit plus jusqu\'à quand', OR, 'texte: lameSansAppel(attente).aide', 'texte: LAME_SANS_APPEL.aide', lot],
  ['C12', 'l\'Appel que la Lame a pris ne compte pas', HU, 'T !== undefined && T[o] === 2 ? T[o + 1] : vue.jetons[b + JE_FIN];', 'vue.jetons[b + JE_FIN];', lot],
  ['C11', 'le compte garde la place d\'un dessin de 22 px', BA, 'attribut(f.signe, \'data-compte\', prive !== null ? \'1\' : \'0\');', 'attribut(f.signe, \'data-compte\', \'1\');', lot],
  ['D1', '« Échanges » revient', HU, 'nutrimentsEnJeu(vue) >= 2 ? ADDITION_NOMMEE(r, e, p, x) : ADDITION_DITE', 'nutrimentsEnJeu(vue) >= 1 ? ADDITION_NOMMEE(r, e, p, x) : ADDITION_DITE', lot],
  ['D2', 'à l\'acte II, un Troc est « pris »', HU, 'nutrimentsEnJeu(vue) >= 2 ? ADDITION_NOMMEE(r, e, p, x) : ADDITION_DITE', 'nutrimentsEnJeu(vue) >= 3 ? ADDITION_NOMMEE(r, e, p, x) : ADDITION_DITE', lot],
  ['D3', 'le mot dit l\'inverse', GA, 'x > 0 ? echangesAvec(souche).pris : echangesAvec(souche).cede', 'x < 0 ? echangesAvec(souche).pris : echangesAvec(souche).cede', lot],
  ['D4', 'rien de pris s\'écrit « ± 0 »', GA, '(x === 0 ? \'\' : I(`${majuscule(x > 0', '(x === 0.5 ? \'\' : I(`${majuscule(x > 0', lot],
  ['D5', 'de deux rivales, l\'écran en nomme une', VU, 'if (qui !== 0) return 0; qui', 'qui', lot],
  ['D6', 'le terme vide garde son point', EV, '${dernier === \'\' ? \'\' : ` · ${dernier}`}', ' · ${dernier}', lot],
  ['D7', 'une perte se lit au mauvais nombre', HU, 'termeEchanges((q - souche) / 8, souche)', 'termeEchanges(Math.trunc(q / 8), souche)', lot],
  ['E1', 'le bandeau du téléphone redit « Cœur repu »', HU, '  b.alterne = delies < 1 ? null :', '  b.alterne = delies < 1 ? (premier >= 0 && coeurRepu(vue, premier) ? \'Cœur repu\' : null) :', lot],
  ['E2', 'la bulle garde « Cœur repu »', A1, '`Ton Trésor est plein, ton cœur n\'en prend plus. Touche', '`Cœur repu : ton Trésor est plein, ton cœur ne tire plus. Touche', lot],
  ['F1', 'le bord du plat compte pour l\'enceinte', SI, 'if (dedans[i] === MUR_INTERIEUR) enceinte.push(i);', 'if (P[i] === PROPRIO_MUR) enceinte.push(i);', lot],
  ['F2', 'le mur le plus loin, non le plus proche', SI, 'if (d < mieux && ici(murVu', 'if ((la < 0 || d > mieux) && ici(murVu', lot],
  ['F3', 'un mur sous un panneau parle', SI, 'if (dehors(p.x, p.y, 0, 0) || touche(o, p.x, p.y, panneaux)) return null; o.x = p.x;', 'if (dehors(p.x, p.y, 0, 0)) return null; o.x = p.x;', lot],
  ['F4', 'l\'enceinte parle pendant que le carnet parle', PR, '((k === ODEUR || k === MUR) && !calme)', '(k === ODEUR && !calme)', lot],
  ['F5', 'l\'enceinte passe devant l\'épingle bleue', PR, '\'coeurPerdu\', \'ordreAzur\', \'plaie\', \'grise\', \'odeur\', \'mur\'].map(', '\'coeurPerdu\', \'mur\', \'ordreAzur\', \'plaie\', \'grise\', \'odeur\'].map(', lot],   // (motif refondu, décision 260 d)
  ['F6', 'la chair sombre n\'a pas de première phrase', SI, 'premiers[GRISE] = laGrise();', '', lot],
  ['F7', 'revenue à son cœur, elle se dit encore coupée', SI, 'o === griseVue ? resteLa(o.wx, o.wy)', 'o === griseVue ? phraseReste(soucheDe(vue, vue.proprio[o.wy * vue.W + o.wx]), false)', lot],
  ['F8', 'une part tranchée qui porte un compte a deux phrases', SI, 'o === null || o.compte === true || o.taille < CHAIR_VUE', 'o === null || o.taille < CHAIR_VUE', lot],
  ['F9', 'une miette use la phrase de la chair sombre', SI, ' || o.taille < CHAIR_VUE', '', lot],
  ['F10', 'cinq cellules suffisent', SI, 'CHAIR_VUE = 6', 'CHAIR_VUE = 5', lot],
  ['F11', 'il en faut sept', SI, 'CHAIR_VUE = 6', 'CHAIR_VUE = 7', lot],
  ['F12', 'la pierre se dit au bord de la brèche', SI, ' if (m > 0) enceinte.length = m;', '', lot],
  ['F13', 'deux cellules de mur suffisent de chaque côté', SI, 'PAN = 6;', 'PAN = 2;', lot],
  ['F14', 'un mur trop court n\'a pas de phrase', SI, 'if (m > 0) enceinte.length = m;', 'enceinte.length = m;', lot],
  ['F15', 'un seul côté suffit', SI, 'if ((bouts & (1 << k)) !== 0 && (bouts & ((1 << ((k + 3) % 8)) | (1 << ((k + 4) % 8)) | (1 << ((k + 5) % 8)))) !== 0) return true;', 'if ((bouts & (1 << k)) !== 0) return true;', lot],
  ['F16', 'les coins restent au bout qui te touche', SI, 'const i = gros(vue, o.x, o.y), x', 'const i = o.y * vue.W + o.x, x', lot],
  ['F17', 'ils changent de cellule à chaque tic', CH, '    if (la >= 0 && la < vue.N && passes[la] === passe) return la;\n', '', lot],
  ['F18', 'ils gardent une cellule morte', CH, 'la < vue.N && passes[la] === passe) return la;', 'la < vue.N) return la;', lot],
  ['F19', 'une cellule de chaque côté suffit', CH, 'const AUTOUR = 3;', 'const AUTOUR = 1;', lot],
  ['G1', '« dépense-le » revient', RE, 'I(`Trésor plein : ${DEPENSER[gestes[0]]()}`)', '`Trésor plein : dépense-le (${gestes.join(\', \')})`', lot],
  ['G2', 'le dernier geste, non le premier', RE, 'DEPENSER[gestes[0]]()', 'DEPENSER[gestes.at(-1)]()', lot],
  ['H1', 'un flocon vide garde sa part, et ne dit pas quoi faire', GA, 'I(c.famille === FAMILLES.flocon && c.etat === ETATS_FLOCON.vide && !c.hausse', 'I(c.famille === FAMILLES.flocon && c.etat === ETATS_FLOCON.vide && c.hausse', lot],
  ['H2', 'tout flocon qui baisse dit d\'en viser un autre', GA, 'I(c.famille === FAMILLES.flocon && c.etat === ETATS_FLOCON.vide && !c.hausse', 'I(c.famille === FAMILLES.flocon && !c.hausse', lot],
  ['H3', 'le flocon du départ garde son nom', GI, 'if (b === undefined) return NOMS_FLOCON.un;', 'if (numero === depart) return NOMS_FLOCON.depart; if (b === undefined) return NOMS_FLOCON.un;', lot],
  ['H4', 'celui d\'où tu es parti, sans côté qui le montre, perd son nom', GI, 'const sans = numero === depart ? NOMS_FLOCON.depart : b.riche', 'const sans = b.riche', lot],
  ['H5', 'le flocon sous ton cœur compte parmi ceux des côtés', GI, 'q !== b && q.numero !== dessous && loin(q)', 'q !== b && loin(q)', lot],
  ['H6', '« ton flocon sous ton cœur »', GA, '${nom === NOMS_FLOCON.depart ? \'ton\' : \'le\'}', '${nom === NOMS_FLOCON.depart || nom === NOMS_FLOCON.sous ? \'ton\' : \'le\'}', lot],
  ['H7', 'au téléphone, un nom long prend trois lignes', HU, 'causeAuTelephone(gain.texte, gain.cause ?? null)', 'gain.texte', lot],
  ['H8', 'au téléphone, aucun flocon vide n\'a de nom', GA, '!c.hausse ? (ligne.length > 40 ? (', '!c.hausse ? (true ? (', lot],   // (motif refondu, lot T3-6 : les autres phrases d'un flocon ont aussi leur forme courte)
  ['H9', 'un flocon moins tenu dit d\'en viser un autre', GA, 'c.etat === ETATS_FLOCON.vide && !c.hausse ? (ligne.length', '!c.hausse ? (ligne.length', lot],   // (motif refondu, lot T3-6 : les autres phrases d'un flocon ont aussi leur forme courte)
  ['H10', 'une usure au nom long se dit d\'un flocon', GA, 'c === null || c.famille !== FAMILLES.flocon ? ligne', 'c === null ? ligne', lot],   // (motif refondu, lot T3-6 : les autres phrases d'un flocon ont aussi leur forme courte)
  ['I1', 'les deux traits ne répondent pas', SI, 'barree(l) && aCote(x, y, barre.x0, barre.y0, barre.x1, barre.y1) <= 8 * e)', 'barree(l) && aCote(x, y, barre.x0, barre.y0, barre.x1, barre.y1) < 0)', lot],
  ['I2', 'ils répondent de loin', SI, 'barre.x1, barre.y1) <= 8 * e) return epingleLa', 'barre.x1, barre.y1) <= 200 * e) return epingleLa', lot],
  ['I3', 'les ciseaux ne nomment pas leurs traits', SI, ', trait: barree(q) });', ' });', lot],
  ['I4', 'ils les nomment quand la carte n\'en montre pas', SI, ', trait: barree(q) });', ', trait: true });', lot],
  ['I5', 'la vitesse nulle redevient « × 0 »', EV, 'VITESSE_NULLE = \'arrêt\';', 'VITESSE_NULLE = \'× 0\';', lot],
  ['J1', 'le cercle se trace même sans son mot', SI, 'for (let k = 0; k < pose.length; k++) if (pose[k].cercle) cercler(ctx, pose[k]);', 'for (let k = 0; k < nTables; k++) { const q = tables[k]; ecran(q.x, q.y, p); if (!q.vu) cercler(ctx, { ax: p.x, ay: p.y, vide: q.r, couleur: C.bleu }); }', mots],
  ['J2', 'le mot sans son cercle', SI, 'o.cercle = !q.vu;', 'o.cercle = false;', mots],
  ['J3', 'un flocon que tu vois a aussi un cercle', SI, 'o.cercle = !q.vu;', 'o.cercle = true;', mots],
  ['J4', 'le cercle n\'est pas de l\'encre de son mot', SI, 'k === 0 ? C.noir : o.couleur;', 'k === 0 ? C.noir : C.creme;', mots],
  ['J5', 'une marque reprise garde le cercle d\'un autre signe', SI, 'o.ecrite = false; o.cercle = false;', 'o.ecrite = false;', mots],
  ['J6', 'le cercle n\'est pas sur le flocon senti', SI, 'ctx.arc(o.ax, o.ay, o.vide, 0, TAU)', 'ctx.arc(o.ax, o.ay, 0.6 * o.vide, 0, TAU)', mots],
  ['J7', 'sans la place du mot, la souris ne dit plus rien là', SI, 'if (!q.vu && Math.hypot(x - p.x, y - p.y) <= q.r) return phraseMange', 'if (!q.vu && pose.some(o => o.cercle) && Math.hypot(x - p.x, y - p.y) <= q.r) return phraseMange', mots],
  // (refondues à la réunion avec T2b-2, décision 253 d : l'Objectif dit l'état d'Azur, plus son sucre. K3 à K7 gardaient « encore » et « de sucre » dans des phrases parties ; ce qu'elles gardaient, les lignes, est à K3)
  ['K1', 'l\'Objectif redit du sucre', A1, '`Son cœur mange sur ${n}\\u00a0flocons.`', '`Son cœur mange : ${100 * n}\\u00a0S.`', mots],   // (motif refondu, décision 260 d)
  ['K2', 'le nombre se sépare de son mot', A1, '`${flocons}\\u00a0flocons`}, assez', '`${flocons} flocons`}, assez', mots],
  ['K3', 'la barre du téléphone prend une troisième ligne', A1, '? \'Cœur d\\\'Azur caché, il\'', '? \'Cœur d\\\'Azur hors de vue, il\'', mots],
  ['L1', 'le compte du combat garde ses deux points', TS, 'long: rebours(qui)', 'long: comptes(qui)', mots],
  ['L2', 'à l\'étroit, la phrase longue', TS, 'court: comptes(qui)', 'court: rebours(qui)', mots],
  ['L3', 'sans la place, elle ne passe pas à la courte', SI, 'if (tientLa(m, long, auBout) || !tientLa(m, court, auBout)) {', 'if (long > 0) { ecrireLa(m, motCombat(!f.toi, souche, f.secondes), long, auBout); return;', mots],
  ['L4', 'la courte partout', SI, 'if (tientLa(m, long, auBout) || !tientLa(m, court, auBout)) {', 'if (long < 0) {', mots],
  ['L5', 'la place revient, elle change de forme', SI, 'm.courte = true; m.posee = false;', 'm.posee = false;', mots],
  ['L6', 'une place de mot qui manque se prend pour un couloir étroit', SI, 'if (m.montree || textes >= TEXTES_MAX) return;', 'if (m.montree) return;', mots],
  ['L7', 'un autre combat hérite de la courte', SI, 'o.fidele = false; o.courte = false; o.proche = false;', 'o.fidele = false; o.proche = false;', mots],
  ['L8', 'la longue se pose loin quand la courte tient à la flèche', SI, 'if (tientLa(m, long, auBout) || !tientLa(m, court, auBout)) {', 'if (tientLa(m, long, auBout) || textes < TEXTES_MAX) {', mots],
  ['M1', '« la cellule pressée est tombée »', RE, '`la ${c} que tu pressais est morte, avance vers son cœur`', '\'la cellule pressée est tombée\'', mots],
  ['M2', 'la barre du téléphone a la phrase entière', RE, 'return court ? `${c} morte, vise son cœur` :', 'return false ? \'\' :', mots],
  ['M3', 'la barre ne prend pas la forme courte', VA, 'o.texte = pression.court;', 'o.texte = pression.texte;', presse],
  ['M4', 'hors d\'une chute, la barre garde la dernière', PN, 'etat.court = etat.chute ? bref : etat.texte;', 'etat.court = bref;', presse],
  ['M5', '« un reste d\'Azur »', RE, 'BRAS_COUPE = \'un bras coupé\';', 'BRAS_COUPE = \'un reste\';', mots],
  ['M6', 'sa phrase, à la souris, dit encore « Reste »', RE, 'phraseReste = (souche, use = true) => `Bras coupé', 'phraseReste = (souche, use = true) => `Reste', mots],
  ['M7', 'son nom dit deux fois qu\'il est coupé', RE, ' : n > 0 ? ` : il tombe', ' : n >= 0 ? ` : coupé de son cœur, il tombe', mots],
  ['M8', 'toute cause du gain mène à un endroit', GA, 'c !== null && c.famille === FAMILLES.combat;', 'c !== null;', mots],
  ['M9', 'la ligne ne se touche pas', GA, 'c !== null && c.famille === FAMILLES.combat;', 'c === undefined;', mots],
  ['M10', 'la première cellule usée, non la plus usée', GI, 'usees[k] > usees[i] || ', '', mots],
  ['M11', 'à égalité, pas celle qui tombe le plus tôt', GI, '&& tot(k) < tot(i)', '&& tot(k) > tot(i)', mots],
  ['M12', 'la première rivale qui touche, vive ou sombre', LU, 'if (estReste(vue, j) === cause.reste) return', 'if (P[j] > JOUEUR) return', mots],
  ['M13', 'la cellule tombée ne mène plus nulle part', LU, 'if (d < mieux) { mieux = d; i = k; }', 'if (d < 1) { mieux = d; i = k; }', mots],
  ['M14', 'plus rien ne s\'use : pas d\'endroit', LU, 'if (i < 0) return { org: 0, x: x0, y: y0 };', 'if (i < 0) return null;', mots],
  ['M15', 'une autre cause a un lieu', LU, 'cause.famille !== FAMILLES.combat || ', '', mots],
  ['M16', 'le geste n\'ouvre pas la feuille', CO, 'if (q.org > 0) { const r = { genre: \'rivale\'', 'if (q.org > 99) { const r = { genre: \'rivale\'', mots],
  ['M17', 'plus personne : une feuille quand même', CO, 'if (q.org > 0) { const r = { genre: \'rivale\'', 'if (q.org >= 0) { const r = { genre: \'rivale\'', mots],
  ['M18', 'la vue n\'y va pas', CO, 'feuille = null; versPoint(q.x, q.y, couverte); if (q.org > 0)', 'feuille = null; if (q.org > 0)', mots],
  ['M19', 'sans endroit, le geste ferme la feuille', CO, 'const q = vue === null ? null : montrerUsure(vue); if (q === null) return false;', 'const q = vue === null ? null : montrerUsure(vue); if (q === null) { feuille = null; return false; }', mots],
  ['M20', 'au téléphone, la ligne ouvre le détail', HU, 'getAttribute(\'data-touche\') === \'1\' ? \'usure\' : \'bilan\'', 'getAttribute(\'data-touche\') === \'2\' ? \'usure\' : \'bilan\'', mots],
  ['M21', 'le clic monte au panneau, qui ouvre aussi le détail', HU, 'if (ev && typeof ev.stopPropagation === \'function\') ev.stopPropagation(); controle.bouton(\'usure\');', 'controle.bouton(\'usure\');', mots],
  ['M22', 'un lecteur d\'écran ne sait pas où elle mène', HU, 'attribut(el, \'aria-label\', ou ? direOu(t) : \'\');', '', mots],
  ['M23', 'la page ne branche pas le geste', JP, 'montrerUsure: v => lieuUsure(v, ressenti.modele.gain.cause),', '', mots],
  ['M24', 'la légende dit encore « un reste »', TS, 'dit: \'un bras d\\\'une rivale, coupé de son cœur.\'', 'dit: \'un reste d\\\'une rivale, coupé de son cœur.\'', mots],
  ['M25', 'sous un panneau, la vue n\'y va pas', CO, 'versPoint(q.x, q.y, couverte); if (q.org > 0)', 'versPoint(q.x, q.y); if (q.org > 0)', mots],
  ['M26', 'plus personne : la feuille d\'avant reste ouverte', CO, 'garderQuestion(); feuille = null; versPoint(q.x, q.y, couverte); if (q.org > 0)', 'garderQuestion(); versPoint(q.x, q.y, couverte); if (q.org > 0)', mots],
  ['N1', '« Tache moyenne : l\'odeur d\'un flocon… »', TS, 'PHRASE_ODEUR = \'Un flocon caché. ', 'PHRASE_ODEUR = \'L\\\'odeur d\\\'un flocon que tu ne vois pas encore. ', mots],
  ['N2', 'elle ne dit pas quoi faire', TS, 'Un flocon caché. Pose un Appel ici pour le voir.', 'Un flocon caché.', mots],
  // la relecture du 27/12 (249 c)
  ['P1', 'la cellule morte n\'est à personne', RE, 'const c = `cellule ${deSouche(nomSouche(souche))}`;', 'const c = \'cellule\';', relu],
  ['P2', '« avance », sans dire où', RE, 'est morte, avance vers son cœur`', 'est morte, avance`', relu],
  ['P3', 'à la barre, son début reste entier : trois lignes', RE, '(court && cause === \'cedee\' ? ', '(false ? ', relu],
  ['P4', 'toutes les causes ont le début court', RE, '(court && cause === \'cedee\' ? ', '(court ? ', relu],
  ['P5', 'la bulle reprend le nom du dessin', PR, 'titreBulle(cle, souche) ?? (', 'cle ?? (', relu],   // (motif refondu, T2b-23)
  ['P6', 'ta part a le titre d\'une rivale', SI, 'return q === null || q.mien ? 0 : soucheDe(vue, q.org); }', 'return q === null ? 0 : soucheDe(vue, q.org) || SOUCHE_AZUR; }', relu],
  ['P7', 'un second cœur qui naît n\'est à personne', TS, '`Second cœur ${deSouche(nomSouche(souche))}` : \'Ton second cœur\'', '\'Second cœur\' : \'Ton second cœur\'', relu],
  ['P8', '« Mords-la » revient', RE, 'MORDS = \'puis [Morsure]\'', 'MORDS = \'puis mords-la\'', relu],
  ['P9', 'couper n\'a pas le nom de son bouton', RE, 'COUPE = \'ou coupe-la avec [Lame].\'', 'COUPE = \'ou coupe-la.\'', relu],
  ['P10', 'un flocon couvert dit « mords-la d\'abord »', RE, '} : [Morsure] d\'abord.`', '} : mords-la d\'abord.`', relu],
  ['P11', 'un bras coupé est « la »', RE, 'arret.reste ? `Touche-le,', 'arret.reste ? `Touche-la,', relu],
  ['P12', 'ton second cœur a le titre d\'une rivale', 'src/interface/textes/titres.js', 'second: () => titreSecond(0)', 'second: titreSecond', relu],   // (motif refondu, T2b-20 ; forme d'avant : il gardait le nom du dessin)
  ['P13', 'sa bulle redit son titre', SI, 'o.genre === \'secondCoeur\' && !change(o) ? BULLE_SECOND : ', '', relu],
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
const usage = () => { console.error('usage : node tools/sondes/mutations-t2b19.mjs <copie> [--json] [--seules=A1,B2,…] | <dépôt> --verifier [--json]'); process.exit(2); };
if (!ok || !existsSync(join(pos[0], 'src'))) usage();
const R = realpathSync(pos[0]), MOI = realpathSync(fileURLToPath(new URL('../..', import.meta.url)));
if (!opts.verifier && R === MOI) { console.error('mutations-t2b19 : le dépôt lui-même est refusé ; donner une copie jetable (git worktree add --detach …)'); process.exit(2); }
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
