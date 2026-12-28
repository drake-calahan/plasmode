// PLASMODE v2 — les mutations de la tâche T2b-3b (décision 194 d, e, f du cahier du J3, § 0.76 ; docs/v2/s1/lot-t2b-3b.md), sur le modèle de mutations-s2i.mjs.
// A : ce que tes coups prennent se mesure au tic même ; B : la carte nomme le coup qui a compté ; C : ce que tes coupes ont tué ; D : perdue au temps, ce qui a manqué ;
// E : depuis quand elle mangeait ; F : le geste ; G : les six gardes ; H : [Confirmer] relance le temps ; I : la Menace à la reprise ; J : « en sauve 3 » ;
// K : [D'abord] prévient ; L : une Morsure à partir de 3 S, et un seul conseil par carte (décision 195 b, c). Relevé : docs/v2/s1/releves/t2b3b-mutations.jsonl.
//
// Usage : node tools/sondes/mutations-t2b3b.mjs <copie> [--json] [--seules=A1,H2,…]
//         node tools/sondes/mutations-t2b3b.mjs <dépôt> --verifier [--json]
//   <copie> : une copie jetable du dépôt ; le dépôt de la sonde lui-même est refusé (code 2). Code 1 si un motif manque ou se répète, ou si une mutation
//   survit.
import { readFileSync, writeFileSync, realpathSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { jugerEssais, verdictMutation, compileApres, avecCompilation } from './juger-mutation.mjs';

const CP = 'src/logique/coups.js', CO = 'src/logique/contact.js', MO = 'src/logique/monde.js', CR = 'src/logique/corps.js', TR = 'src/logique/trame.js', QC = 'src/interface/ce-qui-a-compte.js', FI = 'src/interface/textes/fins.js', FA = 'src/interface/fin-azur.js', RA = 'src/interface/repas-azur.js';
const NO = 'src/interface/nourrice.js', EC = 'src/interface/ecran-j2.js', VI = 'src/interface/visee.js', CA = 'src/interface/carnet.js', VE = 'src/interface/vue-ecran.js', PM = 'src/interface/portee-morsure.js', CT = 'src/interface/controle.js', RE = 'src/interface/ressenti.js', A1 = 'src/interface/textes/acte1.js';
const AN = 'src/interface/annonces.js', FT = 'src/jeu/fantome.js', PA = 'src/jeu/partie.js', HU = 'src/interface/hud.js', TE = 'src/interface/textes/ressenti.js', OF = 'src/interface/offre.js', OR = 'src/interface/ordres.js', TO = 'src/interface/textes/ordres.js';
const coups = ['tests/coups-194.test.mjs'], lignes = ['tests/coupes-carte-194.test.mjs'], compter = ['tests/compte-163.test.mjs'], temps = ['tests/temps-194.test.mjs'], gardes = ['tests/gardes-194.test.mjs'], carte195 = ['tests/carte-195.test.mjs'], restes = ['tests/restes-194.test.mjs'], carteFin = ['tests/carte-fin-t33.test.mjs'];
// (T3-3, retouche de la décision 250 : la carte perdue de Premier contact dit ce qui s'est passé, une cause, un geste ; D2, D6 à D9, D19, F1, F7 et L6 à L13 suivent sa forme. Avant : le geste sur la première ligne, « À la
// fin, elle mangeait sur … », et le but dessous)
const MUTATIONS = [
  // [id, nom, fichier, motif, remplacement, essais]
  // A : ce que tes coups prennent se mesure au tic même (194 d, 167 entière ; T5, T13, T17)
  ['A1', 'une coupe prend tout ce que son cœur atteignait, ce qu\'il garde compris', CP, 'p = V[h] - r;', 'p = V[h];', coups],
  ['A2', 'à deux cœurs, la coupe se juge au mieux nourri', CP, 'pris === 0 || r < reste', 'pris === 0 || r > reste', coups],
  ['A3', 'un cœur provisoire compte', CP, 'h < cs.length && coeurCompte(cs, h) &&', 'h < cs.length &&', coups],
  ['A4', 'une coupe qui laisse encore à manger prend ses derniers S', CP, 'if (reste === 0) { C.dernierGenre', 'if (reste >= 0) { C.dernierGenre', coups],
  ['A5', 'la dernière coupe est la plus forte', CP, 'if (pris > C.fortS)', 'if (pris > 0)', coups],
  ['A6', 'le coup reste le dernier quand elle a retrouvé de quoi manger', CP, 'if (vus > 0) { C.dernierGenre', 'if (false) { C.dernierGenre', coups],
  ['A7', 'à ta merci, ce qu\'elle retrouve efface le coup', CP, 'M[a].attaquant === 1 && M[a].fin >= 0) return;', 'M[a].attaquant === 1 && M[a].fin >= 0) break;', coups],
  ['A8', 'une usure sans Morsure est à toi', CP, 'vise |= (cou[i] >> q) & 1;', 'vise |= 1;', coups],
  ['A9', 'les autres morts du même pas sont à ta Morsure', CP, "(mordues & mordue[j]) === 0", 'mordues === 0', coups],
  ['A10', 'une coupe sans effet compte comme utile', CP, 'if (cellules > 0 && noter(monde, cible, paree ? GENRES_COUP.parade : GENRES_COUP.coupe) > 0) {', 'if (cellules > 0) { noter(monde, cible, paree ? GENRES_COUP.parade : GENRES_COUP.coupe);', coups],   // (motif refondu, décision 260 d)
  ['A11', 'le relevé se fait partout, sans la donnée conduite', CP, 'monde.etatJ2.lieu.conduite === 1 && ', '', coups],
  ['A12', 'une pierre dans un coin n\'arrête pas son corps', CP, 'if (mur[a] || mur[b] ||', 'if (', coups],
  ['A16', 'une cellule à toi dans un coin ne l\'arrête pas', CP, ' || (pa !== 0 && pa !== id && mourante[a] === 0) || (pb !== 0 && pb !== id && mourante[b] === 0)) continue;', ') continue;', coups],
  ['A17', 'ta Morsure prend le S qu\'elle vient de faire tomber', CO, 'if (monde.gisement[j] !== 0) garderSol(monde, j);', '', coups],
  ['A13', 'le relevé entre dans l\'empreinte', MO, "k !== 'comptes' && k !== 'coups' &&", "k !== 'comptes' &&", coups],
  ['A14', 'une partie reprise d\'avant se dit sans coupe', CP, 'C.coupes = -1; ', '', coups],
  ['A15', 'le relevé se publie là où il ne se fait pas', TR, 'if (releveCoups(monde, az)) ecrireCoups', 'if (true) ecrireCoups', coups],   // (motif refondu, décision 258 a : la rivale montrée n'est plus celle de `conduite: 1` seule)
  // B : la carte nomme le coup qui a compté, jamais le plus fort à sa place (194 d ; T14, T15)
  ['B1', 'sans dernier coup, le plus fort est « ce qui a compté »', FI, "if (compte.baisse > 0) return `Ce qui a compté", "if (compte.forte > 0) return `Ce qui a compté", coups],
  ['B2', 'une Morsure se dit une coupe', QC, 's.parMorsure = C[CJ_DERNIER_GENRE] === GENRES_COUP.morsure;', 's.parMorsure = false;', coups],
  ['B3', 'la carte dit l\'heure du plus fort', QC, 's.quand = C[CJ_DERNIER_TIC];', 's.quand = C[CJ_FORT_TIC];', coups],
  ['B4', 'elle dit ce que le plus fort a pris', QC, 's.baisse = C[CJ_DERNIER_S];', 's.baisse = C[CJ_FORT_S];', coups],
  ['B5', 'une partie recommencée garde le coup de celle d\'avant', QC, 'if (tic < s.tic) { s.baisse = 0; s.quand = -1;', 'if (false) { s.baisse = 0; s.quand = -1;', ['tests/coups-194.test.mjs', 'tests/compte-163.test.mjs', 'tests/coupes-carte-194.test.mjs']],
  ['B6', 'la trame qui suit sa fin efface le relevé', QC, 'if (C[CJ_FORT_S] < 0) return;', '', coups],
  ['B7', 'la carte ne dit plus que ses flocons à toi, sans dire qu\'elle ne mange plus', FI, ', et Azur ne mangeait plus sur aucun.`', '.`', compter],
  // C : ce que tes coupes ont tué, et si elles lui ont ôté de quoi manger (172 d)
  ['C1', 'une coupe sans effet ne se dit pas telle', FI, '`${tes}, sans rien lui ôter à manger.`', '`${tes}.`', lignes],
  ['C2', 'la carte compte les coupes utiles comme toutes', FI, "u === n ? 'Toutes' : u", "'Toutes'", lignes],
  ['C3', 'la coupe déjà nommée se redit', FI, 'const forte = compte.forte > 0 && !(dernier && compte.quand === compte.forteQuand)', 'const forte = compte.forte > 0', lignes],
  ['C4', 'l\'heure d\'une Morsure est prêtée à une coupe', FI, 'laCoupe = forte && !compte.forteMorsure && !compte.forteParade;', 'laCoupe = forte && !compte.forteParade;', lignes],   // (motif refondu, décision 260 d)
  ['C5', 'la Morsure la plus forte se tait', FI, 'if (compte.forte >= SEUIL_DIT) l.push', 'if (false) l.push', lignes],
  ['C6', 'une partie reprise d\'avant compte ses coupes', FI, 'if (n < 0 && laCoupe) l.push', 'if (false) l.push', lignes],
  ['C7', 'une partie perdue n\'en dit rien', FI, "const c = lieu === 'contact' && azur !== null ? ligneCoupes(azur.compte) : null;", 'const c = null;', lignes],
  ['C8', 'une seule coupe utile se dit comme plusieurs', FI, 'else if (u === 1) l.push', 'else if (false) l.push', lignes],
  ['C9', 'une coupe qui n\'a tué personne en tue zéro', FI, 'tuees === 0 ? \'aucune cellule\' : cellules(tuees)', 'cellules(tuees)', lignes],   // (motif refondu, décision 260 d)
  // D : perdue au temps, ce qui a manqué (194 e)
  ['D1', 'la carte garde la phrase générale', EC, "lieu === 'contact' ? releverFin(derniere, azur)", "lieu === 'contact' ? null", temps],
  ['D2', 'le compte qui courait encore se tait', FI, 'if (courait(azur, f)) return `Au temps', 'if (false) return `Au temps', temps],
  ['D3', 'un compte plus court que le plus long passe pour lui', FI, 'f.compte > 0 && f.compte === azur.serie', 'f.compte > 0', temps],
  ['D4', 'la faim se dit pression', FI, 'Au temps écoulé, ${f.siege ? ', 'Au temps écoulé, ${!f.siege ? ', temps],
  ['D5', 'deux secondes de faim suffisent pour « la même chose plus tôt »', FI, 'ASSEZ = 3', 'ASSEZ = 1', temps],
  ['D6', 'affamée trop peu, la carte ne dit plus combien', FI, 'if (azur.serie > 0) return tropPeu(azur);', '', temps],
  ['D7', 'sans plus un flocon, elle « mangeait »', FI, 'return f.n > 0 ? `Azur mangeait', 'return f.n >= 0 ? `Azur mangeait', temps],
  ['D8', 'à ta merci sans choix, la carte ne dit pas quoi faire', FI, 'choisis Dévorer ou Épargner tant que le temps est arrêté.`]', 'choisis.`]', temps],
  ['D9', 'son cœur mort avant ton choix se dit comme un choix trop lent', FI, "`Azur a été à ta merci, mais ${azur.merci === 'coeurMort' ? 'son cœur est mort avant ton choix' : ", '`Azur a été à ta merci, mais ${', temps],   // (motif refondu, décision 262)
  ['D10', 'La lampe : l\'inverse de ce qui a manqué', FI, "export const finLampe = tenu => (tenu ?", 'export const finLampe = tenu => (!tenu ?', temps],
  ['D11', 'La lampe : tenu sans avoir touché le caché passe pour non tenu', EC, 'derniere.objectif[OB_PROGRES] >= 999', 'derniere.objectif[OB_PROGRES] >= 1000', temps],
  ['D12', 'La lampe garde la phrase générale', EC, "lieu === 'lampe' && derniere.objectif[OB_ID] === OBJECTIFS.tenir ?", "lieu === 'lampe' && false ?", temps],
  // la faim et la pression comptées de suite ensemble (point 4)
  ['D13', 'une merci mêlée se dit toute de faim', VE, 's.siege = s.faims === k; s.melee = s.faims > 0 && s.faims < k;', 's.siege = s.faims > 0; s.melee = false;', lignes],
  ['D14', 'tout pas compté passe pour de la faim', CP, 'if (F[a] >= 0 && l.coeur >= 0 && assiegee(monde, org, null, org.etat.coeurs[l.coeur].cellule)) F[a]++;', 'F[a]++;', coups],
  ['D15', 'un compte neuf garde la faim de celui d\'avant', CP, 'C.faims[a] = 0; C.mordus[a] = 0;', 'C.mordus[a] = 0;', coups],   // (motif refondu, décision 260 d)
  ['D24', 'un cœur mort au tic même d\'un pas de siège arrête le tic', CP, 'F[a] >= 0 && l.coeur >= 0 && ', 'F[a] >= 0 && ', ['tests/panne-siege.test.mjs']],
  ['D16', 'gagnée ainsi, la carte ne dit que la faim', FI, "${azur.melee ? ' ou le cœur pressé' : ''}", '', lignes],
  ['D17', 'elle nomme ce qui a compté', FI, 'azur.siege && (azur.compte.merci', '(azur.siege || azur.melee) && (azur.compte.merci', lignes],   // (motif refondu, décision 260 d)
  ['D18', 'perdue, trop peu de temps, elle ne dit que la pression', FI, "azur.melee ? 'Sans flocon ou le cœur pressé, le compte d\\'Azur n\\'est monté qu\\'à' : ", '', temps],
  ['D19', 'le compte qui court encore ne dit que la pression', FI, 'if (!f.siege && !f.melee) return [plus', 'if (!f.siege) return [plus', temps],
  ['D20', 'à ta merci, ses pas de faim montent encore', CP, ' || (l.fin >= 0 && l.fin !== monde.tic + MERCI.duree)', '', coups],
  ['D21', 'un compte repris d\'une sauvegarde d\'avant se dit connu', CP, 'C.faims.fill(-1 - MERCI.pas);', '', coups],
  ['D22', 'un compte inconnu se dit toujours de pression', VE, '(V[VO_SIEGE] & VO_ASSIEGEE) !== 0 ? k : 0;', '0;', lignes],
  ['D23', 'la trame du pas passe avant la règle', VE, 'f >= 0 ? f : ', '', lignes],
  // E : depuis quand elle mangeait (194 e)
  ['E1', 'un trou de six secondes coupe son repas', RA, 'tic - s.parti[g] > TROU)) s.debut[g]', 'tic - s.parti[g] >= TROU)) s.debut[g]', temps],
  ['E2', 'aucun trou ne coupe son repas', RA, '(s.debut[g] === JAMAIS || tic - s.parti[g] > TROU)', 's.debut[g] === JAMAIS', temps],
  ['E3', 'une faim comptée ne recommence pas son repas', RA, 'faim = f > s.faims;', 'faim = false;', temps],
  ['E4', 'une partie reprise dit « depuis le début »', RA, 'tic <= DEPART ? 0 : INCONNU', '0', temps],
  ['E5', 'un second cœur garde les dates du premier', RA, 's.plusieurs = true; }', '}', temps],
  ['E6', 'une partie recommencée garde les dates d\'avant', RA, 'premiere = s.tic < 0 || tic < s.tic', 'premiere = s.tic < 0', temps],
  ['E7', 'un flocon touché en passant se dit tenu', RA, 'if (tic - s.prise[g] >= TROU) s.tenu[g] = tic;', 's.tenu[g] = tic;', temps],
  ['E8', 'une date inconnue se dit quand même', FA, '!s.plusieurs && l.every(g => s.debut[g] >= 0)', '!s.plusieurs', temps],
  ['E9', 'la même date se dit deux fois', FI, '[...new Set(dates.map(t => (t === 0 ? \'le début\' : datee(fin) ? reste(t, fin) : duree(t + 1))))]', 'dates.map(t => (t === 0 ? \'le début\' : datee(fin) ? reste(t, fin) : duree(t + 1)))', temps],
  ['E10', 'son dernier flocon est le premier', FA, 'l.sort((a, b) => s.debut[a] - s.debut[b] || a - b);', 'l.sort((a, b) => s.debut[b] - s.debut[a] || a - b);', temps],
  // F : le geste, un par façon de perdre (194 e)
  ['F1', 'un trait qui l\'affame ne se conseille pas', FI, 'if (f.trait) return', 'if (false) return', temps],
  ['F2', 'un trait se conseille sans être sûr', FA, 'trait: vu && l.length > 0 && unTraitAffame(vue, coeur)', 'trait: vu && l.length > 0', temps],
  ['F3', 'une voisine dans l\'ombre ne compte pas pour un flocon', FA, '!coeurMange(vue, coeur, ote, true)) return true;', '!coeurMange(vue, coeur, ote, false)) return true;', temps],
  ['F4', 'un trait posé sur son cœur passe', FA, 'if (!ote(coeur) && !coeurMange', 'if (!coeurMange', temps],
  ['F5', 'un flocon gagné tôt se conseille', FI, 'f.dernier >= A_PORTEE && !f.encore', 'f.dernier >= 0 && !f.encore', temps],
  ['F6', 'un flocon que tu tiens toujours se conseille', FI, 'f.dernier >= A_PORTEE && !f.encore', 'f.dernier >= A_PORTEE', temps],
  ['F7', 'un flocon que tu tenais se dit jamais tenu', FI, 'if (f.tenu < 0) return', 'if (true) return', temps],
  ['F8', 'son cœur posé sur son flocon ne se dit pas', FI, 'if (f.dessus) return', 'if (false) return', temps],
  ['F9', 'son cœur caché, la carte dit de le presser', FI, 'if (!f.vu) return', 'if (false) return', temps],
  ['F10', 'l\'ombre autour d\'elle ne se dit pas', FI, 'return f.ombre && f.n > 0 ?', 'return false ?', temps],
  ['F11', 'le chemin de son repas s\'arrête avant son cœur', NO, 'l.push(i); if (i === coeur) return l;', 'if (i === coeur) return l; if (l.length === 0) l.push(i);', temps],
  ['F12', 'un flocon vide sous son cœur passe pour celui qui la nourrit', FA, '(bits >> g & 1) === 1 && ', '', temps],
  // G : les six gardes qui n'avaient pas d'essai (170 f)
  ['G1', 'au glisser, l\'anneau de son cœur ne vise rien', VI, "!surSonCoeur(vue, vue.proprio[c.y * vue.W + c.x], c.x, c.y)), anneau);", "!surSonCoeur(vue, vue.proprio[c.y * vue.W + c.x], c.x, c.y)), false);", gardes],
  ['G2', 'un flocon est un carré', QC, 'if (dx * dx + dy * dy <= rayon * rayon && P[i] > JOUEUR', 'if (P[i] > JOUEUR', gardes],
  ['G3', 'une pierre compte pour elle', QC, ' && P[i] !== PROPRIO_MUR', '', gardes],
  ['G4', 'une autre annonce passe pour le délai de sa Morsure', CA, 'I[b] === VIDE || I[b + IA_GENRE] !== GENRES_INTENTION.morsure || I[b + IA_T_EFFET] <= vue.tic', 'I[b] === VIDE || I[b + IA_T_EFFET] <= vue.tic', gardes],
  ['G5', 'à deux diagonales, ton corps la touche', PM, 'loin > VOISINE && loin <= A_L_IMAGE && loin < mieux', 'loin > VOISINE && loin < mieux', gardes],
  ['G6', 'de tes deux cœurs, le dernier décide', PM, 'relie = Math.min(relie, approche(', 'relie = (approche(', gardes],
  // H : [Confirmer] relance le temps que la page a arrêté (194 f)
  ['H1', 'le temps reste arrêté après ton choix', CT, "if (c.type === 'traiter' && arretDeLaPage && vitesse === 0) basculerPause();", '', restes],
  ['H2', 'il repart même si le joueur l\'avait arrêté', CT, "c.type === 'traiter' && arretDeLaPage && vitesse === 0", "c.type === 'traiter' && vitesse === 0", restes],
  ['H3', 'tout ordre confirmé le relance', CT, "if (c.type === 'traiter' && arretDeLaPage", 'if (arretDeLaPage', restes],
  ['H4', 'l\'arrêt de la page passe pour celui du joueur', CT, 'basculerPause(); arretDeLaPage = true;', 'basculerPause();', restes],
  // I : la Menace à la reprise, et le mot de son sort sur la carte (194 f)
  ['I1', 'reprise, la partie tait la Menace', RE, 'if (reprise) { reprendreSorts(vue);', 'if (reprise) {', restes],
  ['I2', 'le cœur qu\'elle va épargner est menacé', RE, 'T[b + IA_CIBLE] === JOUEUR && T[b + IA_T_EFFET] > vue.tic', 'T[b + IA_T_EFFET] > vue.tic', restes],
  ['I3', 'la menace se relit à chaque trame', RE, 'if (reprise) { reprendreSorts(vue);', 'reprendreSorts(vue); if (reprise) {', restes],
  ['I4', 'la trame ne dit pas si elle épargne', TR, '(t.genre === GENRES_INTENTION.sort && t.acte === ACTES_SORT.epargner) || seTranche', 'seTranche', restes],
  ['I5', 'sur la carte, elle dévore toujours', A1, "cible > 0 ? 'dévore' : 'va épargner'", "'dévore'", restes],
  ['I6', 'le cœur d\'une autre se dit le tien', A1, '(genre | 0) === GENRE_SORT && Math.abs(cible) === 1', '(genre | 0) === GENRE_SORT', restes],
  ['I7', 'le mot ne lit pas à qui est le cœur', AN, 'epingleDans(l.genre, souche, l.decompte, l.cible)', 'epingleDans(l.genre, souche, l.decompte)', restes],
  // J : « en sauve 3 » (181 d, 194 f)
  ['J1', 'l\'aperçu ne relève pas ce que l\'acte sauve', FT, 'C.sauvees[ns++] = i;', 'ns = 0;', restes],
  ['J2', 'une cellule qui tombe quand même est sauvée', FT, 'proprio[i] === avant[i] && tDelie[i] < 0) C.sauvees', 'proprio[i] === avant[i]) C.sauvees', restes],
  ['J3', 'la trame perd ce bit', PA, 'fb[i] & (7 | FANTOME_SAUVEE)', 'fb[i] & 7', restes],
  ['J4', 'la ligne ne le dit pas', HU, 'const morts = parSouche(1), sauves = tient ? [] : parSouche(FANTOME_SAUVEE);', 'const morts = parSouche(1), sauves = [];', restes],
  ['J5', 'une Morsure qui ne prend rien en sauve', HU, 'sauves = tient ? [] : parSouche(FANTOME_SAUVEE);', 'sauves = parSouche(FANTOME_SAUVEE);', ['tests/restes-194.test.mjs', 'tests/affichage-s2c3.test.mjs']],
  ['J6', 'les cellules d\'Azur se disent les tiennes', TE, "a = m => `à ${m.nom ?? 'toi'}`;", "a = () => 'à toi';", restes],
  // K : [D'abord] prévient que l'autre bras va ralentir (194 f)
  ['K1', 'la bulle ne prévient pas', OR, 'return n > 0 ? bulleDabord(verbe, n) : sec;', 'return sec;', restes],
  ['K2', 'elle prévient sans autre bras', OR, 'return n > 0 ? bulleDabord(verbe, n) : sec;', 'return bulleDabord(verbe, n);', restes],
  ['K3', 'un bras qui n\'avance pas ralentit aussi', OF, 'vue.ordres[b + OR_SERVIE] >= BRAS_AVANCE', 'vue.ordres[b + OR_SERVIE] >= 0', restes],
  ['K4', 'l\'épingle servie se ralentit elle-même', OF, 'e !== VIDE && e !== numero &&', 'e !== VIDE &&', restes],
  ['K5', 'une Morsure ralentit, sans mesure', OF, '(t === TYPES_EPINGLE.gisement || t === TYPES_EPINGLE.etendue || t === TYPES_EPINGLE.route) && ', '', restes],
  ['K6', 'plusieurs bras se disent un seul', TO, "`${verbe} d'abord : ${n > 1 ?", "`${verbe} d'abord : ${n > 9 ?", restes],
  ['K7', 'la feuille ne le dit pas', HU, 'if (lents > 0) causes.push(dabordRalentit(lents));', '', restes],
  ['K8', 'la feuille le dit de l\'épingle qui passe déjà d\'abord', HU, 'const lents = feuille.numero !== epinglePremiere(vue) && ', 'const lents = ', restes],
  // L : une Morsure se dit à partir de 3 S ; un seul conseil par carte, le but gardé (195 b, c)
  ['L1', 'une Morsure se dit dès 1 S (forme d\'avant)', FI, 'compte.forte >= SEUIL_DIT', 'compte.forte >= 1', carte195],
  ['L2', 'une Morsure de 3 S se tait', FI, 'compte.forte >= SEUIL_DIT', 'compte.forte > SEUIL_DIT', carte195],
  ['L3', 'la petite Morsure qui a pris ses derniers S se tait', FI, 'else if (!nommee && compte.baisse > 0 && compte.parMorsure) l.push', 'else if (false) l.push', carte195],
  ['L4', '« ce qui a compté » et la ligne d\'après nomment la même petite Morsure', FI, 'else if (!nommee && compte.baisse > 0', 'else if (compte.baisse > 0', carte195],
  ['L5', 'une coupe qui a pris ses derniers S passe pour une Morsure', FI, 'compte.baisse > 0 && compte.parMorsure) l.push', 'compte.baisse > 0) l.push', carte195],
  ['L6', 'sous un geste, celui du lieu se redit (forme d\'avant)', FI, 'if (!lignes.some(l => l?.startsWith(GAGNER))) lignes.push', 'lignes.push', carte195],
  ['L7', 'le geste de cette partie se perd, celui du lieu revient', FI, ', `${GAGNER}${geste}`]; }', ']; }', carte195],
  ['L8', 'la carte ne dit plus ce qui a manqué', FI, ', `${MANQUE}${manque}`', '', carte195],
  ['L9', 'tes coupes se lisent comme une cause', FI, 'lignes.push(FAIT + c);', 'lignes.push(c);', carteFin],
  ['L10', 'à ta merci sans choix, une cause redit la première ligne', FI, "'tu n\\'as pas choisi à temps'}.`, ", "'tu n\\'as pas choisi à temps'}.`, `${MANQUE}un choix.`, ", carte195],
  ['L11', 'dévoré par Azur, le geste du lieu revient', FI, ', `${GAGNER}tranche à la Lame ce qui presse ton cœur, sans attendre.`]', ']', carte195],
  ['L12', 'ton cœur mort sans elle, la carte l\'accuse', FI, 'return azur.devore ? [', 'return true ? [', carte195],
  ['L13', 'les secondes qui manquaient sont celles de la règle', FI, 'secondes(azur.pas - azur.serie)', 'secondes(azur.pas)', temps],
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
const usage = () => { console.error('usage : node tools/sondes/mutations-t2b3b.mjs <copie> [--json] [--seules=A1,H2,…] | <dépôt> --verifier [--json]'); process.exit(2); };
if (!ok || !existsSync(join(pos[0], 'src'))) usage();
const R = realpathSync(pos[0]), MOI = realpathSync(fileURLToPath(new URL('../..', import.meta.url)));
if (!opts.verifier && R === MOI) { console.error('mutations-t2b3b : le dépôt lui-même est refusé ; donner une copie jetable (git worktree add --detach …)'); process.exit(2); }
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
