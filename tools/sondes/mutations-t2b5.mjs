// PLASMODE v2 — les mutations de la tâche T2b-5, « Azur se lit » (décision 203 d du cahier du J3, § 0.85 ; docs/v2/s1/lot-t2b-5.md), sur le modèle de mutations-s2i.mjs.
// A : la trame (champ 58) ; B : la part détachée, son compte à rebours, ses trois fins ; C : le cœur d'Azur pressé, son compte et sa chute ; D : la carte et la feuille disent comment ;
// E : une annonce tombée, une Morsure qui a pris ; F : le sucre qui remonte ; G : un reste qui reprend vie. Relevé : docs/v2/s1/releves/t2b5-mutations.jsonl.
//
// Usage : node tools/sondes/mutations-t2b5.mjs <copie> [--json] [--seules=A1,H2,…]
//         node tools/sondes/mutations-t2b5.mjs <dépôt> --verifier [--json]
//   <copie> : une copie jetable du dépôt ; le dépôt de la sonde lui-même est refusé (code 2). Code 1 si un motif manque ou se répète, ou si une mutation
//   survit.
import { readFileSync, writeFileSync, realpathSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { jugerEssais, verdictMutation, compileApres, avecCompilation } from './juger-mutation.mjs';

const KO = 'src/logique/coeur.js', TR = 'src/logique/trame.js', CD = 'src/logique/commandes.js', CP = 'src/logique/coupe.js', SE = 'src/interface/seconds.js', PR = 'src/interface/pression.js', FE = 'src/interface/feuille-azur.js', IS = 'src/interface/issues.js';
const AR = 'src/interface/arret.js', RE = 'src/interface/ressenti.js', LE = 'src/interface/lentilles.js', VI = 'src/interface/vivres-azur.js', HU = 'src/interface/hud.js', TE = 'src/interface/textes/ressenti.js', A1 = 'src/interface/textes/acte1.js';
const trame = ['tests/seconds-203.test.mjs'], parts = ['tests/seconds-ecran-203.test.mjs'], pression = ['tests/pression-203.test.mjs'], comment = ['tests/presser-comment-203.test.mjs'], vrai = ['tests/dit-vrai-203.test.mjs'], arret = ['tests/arret-183.test.mjs'];
const MUTATIONS = [
  ['A1', 'le compte à rebours part de la dernière cellule détachée', KO, 'if (tDelie[i] < P.depuis[p]) P.depuis[p] = tDelie[i];', 'if (tDelie[i] > P.depuis[p]) P.depuis[p] = tDelie[i];', trame],
  ['A2', 'une part sans droit est promise', KO, 'if (tDelie[i] < 0 || droit[i] !== 1) continue;', 'if (tDelie[i] < 0) continue;', trame],
  ['A3', 'un flocon épuisé promet encore', KO, 'if (gis[i] !== 0 && !G[gis[i]].epuise) P.etat[p]', 'if (gis[i] !== 0) P.etat[p]', trame],
  ['A4', 'quatre cœurs déjà, la part est encore promise', KO, 'if (org.etat.coeurs.length >= COEURS_MAX) P.etat[p] = ETATS_SECOND.plein;\n    else if', 'if', trame],
  ['A5', 'la part se montre à sa cellule vue la plus lointaine', KO, 'if (d < mieux) { mieux = d; P.vue[p] = i; }', 'if (mieux === 0x3fffffff || d > mieux) { mieux = d; P.vue[p] = i; }', trame],
  ['A6', 'une cellule cachée se montre', KO, 'if (corps[i] !== P.corps[p] || revele[i] !== 1) continue;', 'if (corps[i] !== P.corps[p]) continue;', trame],
  ['A7', 'la trame dit entière une part vue à moitié', TR, 't[b + SC_ENTIERE] = mien || P.vues[p] === P.cellules[p] ? 1 : 0;', 't[b + SC_ENTIERE] = 1;', trame],
  ['A8', 'une part usée se dit tranchée', TR, 't[b + SC_COUPEE] = o.etat.ticCoupe <= P.depuis[p] && o.etat.ticCoupe > P.depuis[p] - 10 ? 1 : 0;', 't[b + SC_COUPEE] = 1;', trame],
  ['A9', 'un second cœur caché se montre', TR, 'if (cs[h].provisoire !== 1 || c < 0 || org.revele[c] !== 1) continue;', 'if (cs[h].provisoire !== 1 || c < 0) continue;', trame],
  ['A10', 'le vrai cœur d\'Azur passe pour un second', TR, 'if (cs[h].provisoire !== 1 || c < 0 || org.revele[c] !== 1) continue;', 'if (c < 0 || org.revele[c] !== 1) continue;', trame],
  ['A11', 'le cœur pressé se dit même caché', TR, 'if (org !== null && org.revele[c] === 1) { vi[VI_X] = c % monde.L; vi[VI_Y] = (c / monde.L) | 0; ecrirePresse(monde, az, c, v.presse); }', 'if (org !== null && org.revele[c] === 1) { vi[VI_X] = c % monde.L; vi[VI_Y] = (c / monde.L) | 0; } ecrirePresse(monde, az, c, v.presse);', trame],
  ['A12', 'la cellule qui cède le moins', TR, 'F[j] - R[j] <= F[mieux] - R[mieux])) continue;', 'F[j] - R[j] >= F[mieux] - R[mieux])) continue;', trame],
  ['A13', 'pressée dès que tu la touches', TR, 'pr[PR_PRESSE] = F[mieux] > R[mieux] ? 1 : 0;', 'pr[PR_PRESSE] = 1;', trame],
  ['A14', 'le cœur qui arrête une coupe n\'est pas le bon', CP, 'tStar = PROJECTION[0]; COEUR_ARRETANT[0] = i; }', 'tStar = PROJECTION[0]; COEUR_ARRETANT[0] = -1; }', ['tests/seconds-203.test.mjs', 'tests/second-coeur-157.test.mjs', 'tests/seconds-ecran-203.test.mjs']],
  ['A15', 'la première part promise désoptimise la trame', 'src/logique/chauffe-corps.js', '  promesses();\n  roderTic();', '  roderTic();', ['tests/chauffe-corps.test.mjs']],
  ['A16', 'son dernier cœur se dit encore un second', TR, 'coeurCompte(cs, h) ? ETATS_SECOND.compte : ETATS_SECOND.ne', 'ETATS_SECOND.ne', trame],
  ['A17', 'son vrai cœur mort, un cœur né d\'une part ne se montre plus', TR, 'if (cs[h].provisoire !== 1 || c < 0 || org.revele[c] !== 1) continue;', 'if (cs[h].provisoire !== 1 || c < 0 || org.revele[c] !== 1 || coeurCompte(cs, h)) continue;', trame],
  ['B1', 'le compte à rebours s\'arrête une seconde trop tôt', SE, 'Math.max(0, Math.ceil((p.tic - t) / 10))', 'Math.max(0, Math.floor((p.tic - t) / 10))', parts],
  ['B2', 'une part usée a son mot', SE, 'if (p.mien !== mien || (!mien && !p.coupee)) continue;', 'if (p.mien !== mien) continue;', parts],
  ['B3', 'recousue, elle se dit perdue', SE, 'p.fin = p.cache ? \'ne\' : vive ? \'recousue\' : \'perdue\'; if (!vive) p.cause = \'petite\';', 'p.fin = p.cache ? \'ne\' : \'perdue\'; p.cause = \'petite\';', parts],
  ['B4', 'une part sortie de la vue a une fin', SE, 'if (p.org !== JOUEUR && vue.revele[i] !== 1) return false;', '', parts],
  ['B5', 'sans flocon, la cause se tait', SE, 'p.cause = e === ETATS_SECOND.sansFlocon ? \'flocon\' : \'\';', 'p.cause = \'\';', parts],
  ['B6', 'né, sa marque de part reste', SE, '((p.fin !== \'ne\' || p.cache) && t - p.t1 <= DUREE_FIN)', '(t - p.t1 <= DUREE_FIN)', parts],
  ['B7', 'la fin se dessine sans fin', SE, 't - p.t1 <= DUREE_FIN)) parts.push(p);', 'true)) parts.push(p);', parts],
  ['B8', 'la part la moins pressée parle', SE, 'if (q >= rang) continue;', 'if (rang !== Infinity && q <= rang) continue;', parts],
  ['B9', 'une coupe arrêtée par un cœur caché le montre', SE, 'i > 0 && i < vue.N && vue.revele[i] === 1) butes.push', 'i > 0 && i < vue.N) butes.push', parts],
  ['B10', 'tout refus de coupe montre un cœur', SE, '&& E[b + EV_A2] === RAISONS.coeur && i > 0', '&& i > 0', parts],
  ['B11', 'une partie recommencée garde ses parts', SE, 'if (t < tic) { suivies.length = 0; butes.length = 0; tous.length = 0; }', '', parts],
  ['B12', 'deux parts se confondent', SE, 'pris[r] = 1; const b = r * SC_LARGEUR; p.x', 'const b = r * SC_LARGEUR; p.x', parts],
  ['B13', 'le nombre de cellules se dit d\'une part vue à moitié', SE, 'p.tic = T[b + SC_TIC]; p.n = T[b + SC_ENTIERE] === 1 ? T[b + SC_CELLULES] : 0; }', 'p.tic = T[b + SC_TIC]; p.n = T[b + SC_CELLULES]; }', parts],
  ['B14', 'la part promise dit aussi « Reste d\'Azur »', RE, 'const f = promise ? 0 : touche > 0', 'const f = touche > 0', parts],
  ['B15', 'le second cœur du joueur garde son nom toute sa vie', RE, 'if (t - ticSecond <= DUREE_NOMME) L.push', 'L.push', parts],
  ['B16', 'un mot peut couvrir la marque', RE, 'const q = K.versEcran(o.x, o.y, PA); EVITES.ajouter(q.x, q.y, 2 * r, 2 * r);', 'const q = K.versEcran(o.x, o.y, PA);', parts],
  ['B17', 'né hors de vue, il se dit recousu', SE, 'p.cache = vive && p.org !== JOUEUR && vue.tic >= p.tic;', 'p.cache = false;', parts],
  ['B18', 'recousu une seconde trop tôt, il se dit né', SE, 'vue.tic >= p.tic; p.fin', 'vue.tic + 10 >= p.tic; p.fin', parts],
  ['B19', 'il entre dans ta vue : deux marques', SE, 'if (p.cache && neuf(vue, p) !== null) p.cache = false;', '', parts],
  ['B20', 'né hors de vue, sa marque est celle d\'une couture', RE, 'if (o.fin === \'ne\') s.nes.push(rond(o, rayonMarque(10, e, ech), null)); else ', '', parts],
  ['B21', 'l\'étiquette d\'Azur couvre la marque d\'une part', LE, 'couvreMarques(E, t.detachees.parts, camera, p, e) || ', '', pression],
  ['B22', 'l\'étiquette d\'Azur couvre son second cœur', LE, ' || couvreMarques(E, t.detachees.nes, camera, p, e)', '', pression],
  ['B23', 'un cœur qui compte, que le champ 51 ne montre pas, n\'a pas de marque', SE, 'if (!h.compte || vue.vivres === undefined || h.x !== vue.vivres[VI_X] || h.y !== vue.vivres[VI_Y]) nes.push(h);', 'if (!h.compte) nes.push(h);', parts],
  ['B24', 'le cœur du champ 51 a deux marques', SE, 'if (!h.compte || vue.vivres === undefined || h.x !== vue.vivres[VI_X] || h.y !== vue.vivres[VI_Y]) nes.push(h);', 'nes.push(h);', parts],
  ['B25', 'un cœur qui compte se dit « second »', SE, 'souche === 0 || tous.some(h => h.compte && h.org === p.org) ? null', 'souche === 0 ? null', parts],
  ['C1', 'le compte se dit sans être pressé', PR, 'if (n > 0 && n !== compte) { tPas = t; coeur = h; siege = M[VI_RESTE] === 0; }', 'if (n > 0 && n !== compte) { tPas = t; coeur = h; siege = false; }', pression],
  ['C2', 'la chute se tait', PR, 'if (n < compte && compte < pas) { chute = pourquoi(vue, h); tChute = t; }', '', pression],
  ['C3', 'Azur dévorée passe pour une chute', PR, 'if (n < compte && compte < pas) {', 'if (n < compte) {', pression],
  ['C4', 'la chute se dit d\'un cœur caché', PR, 'if (h < 0) { chute = \'\'; return; }', 'if (h < 0) return;', pression],
  ['C5', 'le cœur a bougé, l\'écran accuse ta force', PR, '    if (h !== coeur) return compteRetombe(\'bouge\', SOUCHE_AZUR);\n', '', pression],
  ['C6', 'ton bras coupé, l\'écran compte des cellules tombées', PR, '    if (mortes + coupees > 0 && tCoupe >= tPas) return compteRetombe(\'coupe\', SOUCHE_AZUR);\n', '', pression],
  ['C7', 'la cellule pressée est tombée, l\'écran accuse ta force', PR, '    if (sienne >= 0 && vue.proprio[sienne] <= JOUEUR) return compteRetombe(\'cedee\', SOUCHE_AZUR);\n', '', pression],
  ['C8', 'tes cellules mortes se taisent', PR, '    if (mortes > 0) return compteRetombe(\'tombe\', SOUCHE_AZUR, mortes);\n', '', pression],
  ['C9', 'la cause reste dite six secondes', PR, 'export const DUREE_CHUTE = 30;', 'export const DUREE_CHUTE = 60;', pression],
  ['C10', 'l\'anneau compte une part de trop', RE, 'q < (k < o.compte ? 2 : 1)', 'q < (k <= o.compte ? 2 : 1)', pression],
  ['C11', 'le téléphone n\'a pas de cercle à son cœur', RE, 'seul: azur === null, compte', 'seul: false, compte', pression],
  ['C12', 'au téléphone, la condition ne cède pas sa place', VI, 'if (pression !== null && pression.texte !== \'\'', 'if (false && pression.texte !== \'\'', pression],
  ['C13', 'la force et la tenue échangées', TE, '`${leCoeur(souche)} : ta force ${force}, sa tenue ${tenue}`', '`${leCoeur(souche)} : ta force ${tenue}, sa tenue ${force}`', pression],
  ['C15', 'il a mangé entre deux pas, la chute se tait', PR, "tMange > tPas ? compteRetombe('encore', SOUCHE_AZUR) : ''", "''", pression],
  ['C16', 'ce qu\'il mangeait avant le pas compté passe pour la cause', PR, 'tMange > tPas ?', 'tMange >= 0 ?', pression],
  ['D1', 'la carte ne dit pas comment presser', A1, 'ou presse son cœur 6 s : un Appel contre lui, 2 ou 3 cellules, une Morsure.', 'ou presse son cœur.', comment],
  ['D2', 'la feuille du cœur parle du front', HU, 'if (ici !== null) f.pourquoi =', 'if (false) f.pourquoi =', comment],
  ['D3', 'le cœur se touche de loin', FE, 'const PRES = 2;', 'const PRES = 3;', comment],
  ['D4', 'le compte ne se lit pas sur la feuille', FE, 'R[PR_TENUE], n, pas), gestePresser(pas)]', 'R[PR_TENUE], 0, pas), gestePresser(pas)]', comment],
  ['D5', 'sans flocon, la feuille dit qu\'il n\'est pas pressé', FE, 'M[VI_RESTE] === 0 && n > 0 && !presse ? coeurIciAffame(n, pas) : ', '', comment],
  ['D6', 'la part grise ne dit pas son compte à rebours', FE, 'if (estReste(vue, i)) { const r = promesseDe(vue, i, org); return r === null ? null : { reste: true, lignes: [r] }; }', 'if (estReste(vue, i)) return null;', comment],
  ['D7', 'deux promesses sur la même part, la première parle', FE, '      if (b0 >= 0) return null;\n', '', comment],
  ['D8', 'toute part grise est promise', FE, ' || !vus.has(T[b + SC_Y] * W + T[b + SC_X])) continue;', ') continue;', comment],
  ['D9', 'le second cœur se tait sur sa feuille', FE, 'if (T[b + SC_ETAT] === ETATS_SECOND.ne) return', 'if (false) return', comment],
  ['D10', 'à merci, la feuille dit encore de presser', HU, 'const ici = aMerci || r.aMerci ? null : pourquoiIci', 'const ici = pourquoiIci', comment],
  ['D11', 'sa faim se tait sur la feuille de son cœur', HU, '...(!ici.reste && aFaimAzur(vue, r.souche) ? [ligneFaimRivale(nomSouche(r.souche))] : []), ...ici.lignes', '...ici.lignes', comment],
  ['D12', 'au téléphone, sa faim ne montre pas son cœur', RE, '(m.nes.length > 0 || p.faim)', '(m.nes.length > 0)', comment],
  ['D13', '« ici » se dit d\'une part grise qui en touche une autre', FE, ' && !surUnFlocon(vue, vus));', ');', comment],
  ['D14', 'un flocon vide compte encore', FE, 'if (!(G[b + GI_RESTE] > 0)) continue;', '', comment],
  ['D15', 'un cœur né qui compte n\'a pas sa feuille', FE, 'if (T[b + SC_ETAT] === ETATS_SECOND.compte && V !== undefined', 'if (false && V !== undefined', comment],
  ['E1', 'elle s\'en va, la Lame est créditée sans avoir coupé', IS, 'if (coupee) a.coupe', 'a.coupe', vrai],
  ['E2', 'elle s\'en va seule, c\'est une parade', IS, 'else if (a.pres === 1 && vue.tic - a.coupe < SUITE_COUPE) a.paree = true;', 'else a.paree = true;', vrai],
  ['E3', 'elle est revenue, la parade reste', IS, 'if (p !== 0) a.paree = false; else', '', vrai],
  ['E4', 'plus rien d\'elle à trois cellules', IS, '    if ((u - x) * (u - x) + (v - y) * (v - y) > PORTEE * PORTEE) continue;\n', '', vrai],
  ['E5', 'son territoire ne compte pas', IS, '  if (territoire !== undefined && territoire[i] === org) return 1;\n', '', vrai],
  ['E6', 'une cellule cachée passe pour vide', IS, 'if (revele[j] !== 1 && proprio[j] !== PROPRIO_MUR) cachee = true;', '', vrai],
  ['E7', 'le territoire met trois trames à suivre', IS, 'const SUITE_COUPE = 2;', 'const SUITE_COUPE = 4;', vrai],
  ['E8', 'toute cible disparue est prise', IS, 's.prise = s.contre && vue.tic % PAS_CONTACT === 1;', 's.prise = true;', vrai],
  ['E9', 'prise sans une cellule à toi contre elle', IS, 's.prise = s.contre && vue.tic % PAS_CONTACT === 1;', 's.prise = vue.tic % PAS_CONTACT === 1;', vrai],
  ['E10', 'prise hors d\'un pas de contact', IS, 's.prise = s.contre && vue.tic % PAS_CONTACT === 1;', 's.prise = s.contre;', vrai],
  ['E11', 'usée, elle se dit deux fois', IS, ' || usee(vue, n)) continue;', ') continue;', vrai],
  ['E12', 'cachée, sa cible se dit partie', IS, '|| vue.revele[s.i] !== 1;', ';', vrai],
  ['E13', 'un Appel ordinaire est une Morsure', IS, '|| E[b + EP_TYPE] !== TYPE_MORSURE) continue;', ') continue;', vrai],
  ['E14', 'la Morsure qui a pris se tait', RE, 'for (const o of issues.finies) modele.parees.push', 'for (const o of []) modele.parees.push', vrai],
  ['E15', 'une partie recommencée garde ses Morsures', IS, 'if (vue.tic < tic) { annonces.length = 0; morsures.clear(); coupes = -1; }', '', vrai],
  ['E16', '« plus assez près » se dit aussi d\'une Poussée', TE, 'issue === \'loin\' && genre === GENRES_INTENTION.coupeEtrangere ?', 'issue === \'loin\' ?', vrai],
  ['E17', 'deux Morsures ensemble, deux fois la même phrase', IS, 'if (avec !== undefined) avec.n++; else finies.push', 'finies.push', vrai],
  ['E18', 'deux Morsures loin l\'une de l\'autre, une seule phrase', IS, ' && (o.x - x) * (o.x - x) + (o.y - y) * (o.y - y) <= ENSEMBLE * ENSEMBLE', '', vrai],
  ['E19', 'celle qui n\'a pas pris passe pour prise', IS, 'finies.find(o => o.prise === s.prise && ', 'finies.find(o => ', vrai],
  ['E20', 'une seule Morsure est dite, il y en avait deux', IS, 'avec.n++; else', ';  else', vrai],
  ['E21', 'arrêtée par ton cœur, sa coupe se dit trop loin', IS, "butee(vue, org, i) ? '' : ", '', vrai],
  ['E22', 'ton cœur est là, plus rien ne se dit même sans Azur', IS, '  const r = BOUT + PORTEE, R = Math.ceil(r);', '  return true; const r = BOUT + PORTEE, R = Math.ceil(r);', vrai],
  ['E23', 'un cœur trop loin l\'aurait arrêtée', IS, 'BUTOIR = 7;', 'BUTOIR = 9;', vrai],
  ['E24', 'son sol, au bout qu\'on ne voit pas, ne compte pas', IS, ' || d <= BOUT * BOUT && territoire !== undefined && territoire[j] === org) return true;', ') return true;', vrai],
  ['E25', 'une cellule cachée, à l\'autre bout, passe pour vide', IS, '(proprio[j] === org || (revele[j] !== 1 && proprio[j] !== PROPRIO_MUR))', '(proprio[j] === org)', vrai],
  ['F1', 'un arrondi est une hausse', VI, 'export const HAUSSE = 10;', 'export const HAUSSE = 1;', vrai],
  ['F2', 'la hausse reste dite au-dessous de là où elle était', VI, ' && M[VI_RESTE] > s.base)', ')', vrai],
  ['F3', 'un flocon retrouvé se dit de plus', VI, '(s.retrouve ? FLOCON_RETROUVE : FLOCON_DE_PLUS)', 'FLOCON_DE_PLUS', vrai],
  ['F4', 'au téléphone, la hausse se tait', VI, 'o.alerte || p.hausse === true ? p.condition', 'o.alerte ? p.condition', vrai],
  ['F5', 'la hausse dite sans fin', VI, 's.hausse >= 0 && vue.tic - s.hausse < DUREE_DE_PLUS &&', 's.hausse >= 0 &&', vrai],
  ['F6', 'les vivres d\'un autre cœur passent pour une hausse', VI, 'M[VI_COEUR] === s.coeur && reste - s.reste >= HAUSSE', 'reste - s.reste >= HAUSSE', vrai],
  ['F7', 'la hausse passe devant le compte', VI, '  p.hausse = false;\n  if (compte > 0) return;\n  if (vient', '  p.hausse = false;\n  if (vient', vrai],
  ['G1', 'le reste a repris vie, le bras s\'use encore contre un reste', AR, 'S.reste = (vues > 0 ? ici : n) > 0;', 'S.reste = n > 0;', arret],
  ['G2', 'il ne le dit qu\'un pouls plus tard', AR, "    if (d.cause === 'usure' && S.cause === 'usure' && S.org === d.org) d.reste = S.reste;", '', arret],
  ['G4', 'l\'Appel et le reste disent deux fois la même chose', RE, "ditReste = ditReste || (o.reste && s.etiquettes.length > n);", '', arret],
  ['G5', 'l\'Appel s\'use contre Azur, le reste perd son mot', RE, '(o.reste && s.etiquettes.length > n)', '(s.etiquettes.length > n)', arret],
  ['G3', 'le reste est mort, il perd son nom', AR, 'S.reste = (vues > 0 ? ici : n) > 0;', 'S.reste = ici > 0;', arret],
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
const usage = () => { console.error('usage : node tools/sondes/mutations-t2b5.mjs <copie> [--json] [--seules=A1,H2,…] | <dépôt> --verifier [--json]'); process.exit(2); };
if (!ok || !existsSync(join(pos[0], 'src'))) usage();
const R = realpathSync(pos[0]), MOI = realpathSync(fileURLToPath(new URL('../..', import.meta.url)));
if (!opts.verifier && R === MOI) { console.error('mutations-t2b5 : le dépôt lui-même est refusé ; donner une copie jetable (git worktree add --detach …)'); process.exit(2); }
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
