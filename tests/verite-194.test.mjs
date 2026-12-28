// Décision 194 du J3 (cahier, § 0.76), point 4 : « une phrase fausse est pire que pas de phrase ». De vraies parties de Premier contact, jouées par un plan
// (tools/sondes/plans-contact.mjs), leur carte écrite comme la page l'écrit, puis chaque phrase jugée par une lecture du monde qui ne prend rien au code de l'écran
// (tools/sondes/verite-194.mjs). Ici, une partie par sorte de phrase, dont celles où une forme d'avant se trompait ; 600 parties au banc :
// docs/v2/s1/releves/t2b3b-verite.jsonl, docs/v2/s1/lot-t2b-3b.md. Mutations : tools/sondes/mutations-t2b3b.mjs.
import './aides/attente-avant-278.mjs';   // (décision 278 a, lot T2b-28) ses parties se rejouent sous l'usure où elles ont été vues ; à importer en premier
import './aides/contact-avant-253.mjs';   // (décision 253 a) ses parties se rejouent sur le lieu où elles ont été vues ; à importer en premier
import test from 'node:test';
import assert from 'node:assert/strict';
import { jouer, juger } from '../tools/sondes/verite-194.mjs';
import { POUR_GAGNER } from '../src/interface/textes/fins.js';

// (refondu, décision 195 c : sous un geste, le but seul ; les trois façons sur une carte sans geste. Forme d'avant : /^Pour gagner : trois façons\./)
// (refait à la réunion de T2b, décisions 182 a, 191 a et 197 : la Poussée suit un chemin, ton cœur ne marche que sur ordre, les parties ne sont plus les mêmes ; chaque sorte de phrase a une autre partie, prise parmi
// 640 aux graines 201 à 360 et 200 aux graines 401 à 440. Formes d'avant : trancher 236, 251 ; vivres 245 ; attendre3 233, 230 ; assaut 227, 228)
// (refait à la troisième réunion, décisions 199 b et 205 : un Appel va droit, du bras le plus près, et un Appel que rien ne sert attend ; les parties ne sont plus les mêmes, chaque sorte de phrase a une
// autre partie, prise parmi 480 aux graines 201 à 320. Formes d'avant : trancher 339, 258, 426 ; vivres 286 ; assaut 284, 264, 402, 220 (celle-ci gagnée « ou le cœur pressé ») ; attendre3 421, 420)
// (refait en partie, lot T2b-9, décision 215 d : une coupe d'Azur a une porteuse et se paie, des parties changent. Formes d'avant, citées sur place : trancher 280 et 209 ; vivres 294 ; assaut 306)
// (refait en partie, lot T2b-10, décision 224 a : ta Lame ne coupe qu'à la portée de tes jetons, les parties du plan « trancher » changent. Formes d'avant, citées sur place : trancher 280, 257 et 217)
// (refait en partie, lot T2b-17, décision 240 c : sur l'épingle d'Azur, la loupe s'ouvre moins. Le plan touche une fois de moins, mord plus tôt, et le bruit de sa main suit. Formes d'avant, citées sur place : assaut 214, 207 et 252)
// (refait en partie, lot T2b-20, décisions 260 a et e : le doigt des plans passe par le contrôle, qui ouvre la loupe quand le sol est disputé et juge un ordre remplacé sans l'ancien. Aucune phrase fausse sur 640 parties,
// graines 201 à 360. Formes d'avant, citées sur place : trancher 280 et 218 ; assaut 235 et 203)
// (refondu à T3-3, retouche de la décision 250 : ce qui s'est passé, une seule cause, un seul geste, chacun sur sa ligne ; la carte lue ici est entière. Formes d'avant : le geste sur la première ligne, « … depuis qu'il restait
// 8:40. Tranche à la Lame le bras qui la nourrit. », puis le but, ôté de ces attentes, « Pour gagner : mets Azur à ta merci, 6 s de suite sans flocon, ou le cœur pressé 6 s. »)
const TRAIT = ['Ce qui a manqué : une coupe. Un seul trait l\'affamait à la fin.', 'Pour gagner : tranche à la Lame le bras qui la nourrit.'], CACHE = ['Ce qui a manqué : tu ne voyais pas son cœur.', 'Pour gagner : pose un Appel vers elle, puis coupe ce qui la nourrit.'];
const AVANT = (n = 1) => [`Ce qui a manqué : lui prendre ${n === 1 ? 'son dernier flocon' : `ses ${n} flocons`}.`, 'Pour gagner : pose un Appel sur les flocons avant qu\'elle les prenne.'], TENU = (t, n = 1) => [`Ce qui a manqué : lui prendre ${n === 1 ? 'son dernier flocon. Tu le tenais encore' : `ses ${n} flocons. Tu tenais encore le dernier`} quand il restait ${t}.`, 'Pour gagner : dès que tu perds un flocon, repose un Appel dessus.'];
const PRESSER = 'Pour gagner : pose un Appel sur son cœur, et presse-le jusqu\'à ce qu\'elle soit à ta merci.', DESSUS = ['Ce qui a manqué : presser son cœur assez longtemps. Il était posé sur un flocon.', PRESSER], PLUS = (n, geste = PRESSER) => [`Ce qui a manqué : ${n} s de plus.`, geste], PLUS_TOT = 'Pour gagner : presse son cœur plus tôt.', PAREIL = 'Pour gagner : fais la même chose plus tôt.';
const FAIM = 'Azur est restée 6 s sans flocon : à ta merci, tu l\'as épargnée.';
/** Joue la partie, lit sa carte, et la juge. */
function lire(plan, graine) { const p = jouer(plan, graine); assert.deepEqual(juger(p), [], `${plan} ${graine} : une phrase fausse`); return { p, carte: p.carte }; }

// (T2b-4, décision 199 d) la carte date au temps qui restait, celui du compteur, et le juge relit la fin datée dans le monde. Formes d'avant : « de 3:24 », « depuis 1:20 », « jusqu'à 4:29 »
test('194, point 4 : gagnée par la faim, son dernier flocon vidé au tic même où la règle compte — « 6 s sans flocon », rien d\'autre (forme d\'avant : « ou le cœur pressé », lu à la trame d\'avant)', () => {
  const { p, carte } = lire('trancher', 280);
  // (refondu, lot T2b-9 : la même graine, une autre partie ; la règle y compte trois tics après son dernier S, comme avant. Forme d'avant : « tu tenais un flocon qu'elle visait », coupe quand il restait 7:12, − 608 S)
  // (refondu, lot T2b-10, décision 224 a : la même graine, deux Lames à portée au lieu d'une. Forme d'avant : « Ta coupe, quand il restait 5:48, a tué 5 cellules d'Azur et lui a ôté de quoi manger (− 1135 S). »)
  // (refondu, lot T2b-20 : la même graine, une seule coupe. Forme d'avant : « Tes 2 coupes ont tué 5 cellules d'Azur. Toutes lui ont ôté de quoi manger, la plus forte quand il restait 5:24 (− 560 S). »)
  // (refondu, lot T2b-23, décision 260 d : cette coupe a fait tomber celle qu'Azur annonçait ; une parade ne se compte pas parmi tes coupes. Forme d'avant : « Ta coupe, quand il restait 5:48, a tué 4 cellules d'Azur et lui a ôté de quoi manger (− 1135 S). »)
  const PAREE = 'Tu as paré une coupe d\'Azur, et lui as ôté de quoi manger, quand il restait 5:48 (− 1135 S).';
  assert.deepEqual(carte, [FAIM, 'Ce qui a compté : tu tenais 2 flocons, et Azur ne mangeait plus sur aucun.', PAREE]);
  // le juge n'est pas complaisant : chaque phrase changée d'un mot ou d'un nombre est fausse, et une phrase qu'il ne connaît pas aussi
  const faux = l => juger({ ...p, carte: [l] }).length > 0;
  for (const l of [FAIM.replace('épargnée', 'dévorée'), 'Tu as pressé le cœur d\'Azur 6 s : à ta merci, tu l\'as épargnée.', 'Azur est restée 6 s sans flocon ou le cœur pressé : à ta merci, tu l\'as épargnée.', 'Ce qui a compté : ta coupe, quand il restait 5:48 (− 1135 S pour Azur).',
    PAREE.replace('une coupe', '2 coupes'), PAREE.replace('5:48', '5:38'), PAREE.replace('1135', '1035'), 'Tu as paré une coupe d\'Azur.', 'Ta coupe, quand il restait 5:48, a tué 4 cellules d\'Azur et lui a ôté de quoi manger (− 1135 S).', 'Ta coupe a tué 4 cellules d\'Azur.', 'Ta Morsure a tué 1 cellule d\'Azur.', 'Ce qui a compté : tu tenais 9 flocons qu\'elle visait.', 'Azur mangeait encore sur un flocon, depuis le début.', 'Azur a bien joué.']) assert.ok(faux(l), `jugée vraie : ${l}`);
  // (163 j) un flocon pris une fois sa faim comptée n'a rien arrêté : un seul comptait (forme d'avant : « 2 flocons qu'elle visait »). Depuis 199 (b), aucune des 65 parties des graines 201 à 320
  // qui disent un flocon visé n'en prend un si tard : tests/compte-163.test.mjs tient ce cas-là, celle-ci est une partie de cette sorte, sans lui
  // (refondu, lot T2b-9. Forme d'avant : vivres 294, qui dit maintenant deux flocons)
  assert.deepEqual(lire('vivres', 202).carte, [FAIM, 'Ce qui a compté : tu tenais un flocon qu\'elle visait.']);
});
test('194, point 4 : gagnée par la faim après une coupe — la carte nomme celle qui a pris ses derniers S', () => {
  // (refondu, lot T2b-7, décision 210 : à la graine 253, le dernier cœur d'Azur meurt pendant sa merci. Forme d'avant : trancher 253, 3:24, − 278 S, « Tes 2 coupes ont tué 9 cellules d'Azur. Toutes lui ont ôté de quoi manger. »)
  // (refondu, lot T2b-10, décision 224 a : la même graine, la même carte, une autre coupe. Forme d'avant : 4:36, − 165 S, 12 cellules)
  assert.deepEqual(lire('trancher', 257).carte, [FAIM, 'Ce qui a compté : ta coupe, quand il restait 3:36 (− 113 S pour Azur).', 'Tes 2 coupes ont tué 10 cellules d\'Azur. Une seule lui a ôté de quoi manger.']);
});
test('194, point 4 : gagnée par la faim et par la pression à la suite — la carte dit les deux (forme d\'avant : « 6 s sans flocon »)', () => {
  // (refondu, lot T2b-9. Forme d'avant : assaut 306, gagnée maintenant par la faim seule)
  // (refondu, lot T2b-17. Forme d'avant : assaut 214, gagnée maintenant par la faim)
  // (refondu, lot T2b-20. Forme d'avant : assaut 235, perdue maintenant après 3 s de faim)
  assert.deepEqual(lire('assaut', 298).carte, ['Azur est restée 6 s sans flocon ou le cœur pressé : à ta merci, tu l\'as épargnée.', 'Ta Morsure a tué 2 cellules d\'Azur.']);
});
test('194, point 4 : déjà affamée quand ta Morsure tue une de ses cellules — la carte ne crédite pas ta Morsure (forme d\'avant : « ta Morsure de 5:18 (− 2 S pour Azur) », le S que la blessure venait de verser au sol)', () => {
  // (refondu, lot T2b-7, décisions 210, 212 a et 215 b : à la graine 245, ta Morsure de 6:31 prend maintenant 104 S avant la faim. Forme d'avant : assaut 245, la même carte.) Que la partie soit
  // bien de cette sorte se lit : trois fois pendant sa faim, une cellule tuée qui ne prend rien. (refondu, lot T2b-17. Forme d'avant : assaut 207, à 4:56, 4:57 et 4:59 ; sa Morsure prend maintenant 327 S avant la faim)
  // (refondu, lot T2b-20. Forme d'avant : assaut 203, à 3:57, 3:54 et 3:53 ; gagnée maintenant par la faim et par la pression à la suite)
  const { p, carte } = lire('assaut', 220), F = p.faits, k = F.faim.lastIndexOf(0) + 1;
  assert.deepEqual(carte, [FAIM, 'Ce qui a compté : tu tenais 2 flocons, et Azur ne mangeait plus sur aucun.', 'Ta Morsure a tué 9 cellules d\'Azur.']);   // (T2b-23, 260 d : la carte dit ce qu'elle a tué, sans dire qu'elle lui a ôté à manger)
  assert.ok(juger({ ...p, carte: [FAIM, 'Ta Morsure a tué 10 cellules d\'Azur.'] }).length > 0); assert.ok(juger({ ...p, carte: [FAIM, 'Ta Morsure a tué 9 cellules d\'Azur et, quand il restait 2:44, lui a ôté de quoi manger (− 2 S).'] }).length > 0);
  assert.deepEqual(F.vaines.filter(t => t > F.pas[k]), [2981, 3031, 3041]);
});
test('194 (e), point 4 : perdue au temps — depuis quand elle mangeait, et le geste de cette partie-là : trancher, reposer, presser', () => {
  const { p, carte } = lire('attendre3', 305), MANGE = 'Azur mangeait encore sur un flocon, depuis qu\'il restait 8:40.';
  assert.deepEqual(carte, [MANGE, ...TRAIT]);
  const juge = (...l) => juger({ ...p, carte: l }).length;
  assert.equal(juge(...carte), 0);
  for (const l of [[MANGE.replace('8:40', '6:40'), ...TRAIT], [MANGE.replace('un flocon', '2 flocons'), ...TRAIT], [MANGE, ...AVANT()], [MANGE, ...AVANT(2)], [MANGE, ...TENU('6:50')], [MANGE, ...CACHE], [MANGE, ...PLUS(2)], ['Au temps écoulé, Azur n\'avait plus de flocon depuis 5 s : il en faut 6.', ...PLUS(1, PAREIL)], ['Azur n\'a été privée de flocons que 4 s : il en faut 6 de suite.', ...TRAIT],
    ['Au temps écoulé, le compte de son cœur était à 2 s : il en faut 6.', ...PLUS(4, PLUS_TOT)]]) assert.ok(juge(...l) > 0, `jugée vraie : ${l.join(' ')}`);
  // une seule cause, un seul geste, et le geste de cette cause
  for (const l of [[MANGE], [MANGE, TRAIT[0]], [MANGE, TRAIT[1]], [MANGE, ...TRAIT, TRAIT[1]], [MANGE, ...TRAIT, PRESSER], [MANGE, TRAIT[0], PRESSER], [MANGE, TRAIT[0], ...TRAIT], [MANGE, TRAIT[0], 'Pour gagner : joue mieux.']]) assert.ok(juge(...l) > 0, `jugée vraie : ${l.join(' ')}`);
  assert.deepEqual(lire('attendre3', 221).carte, ['Azur mangeait encore sur 2 flocons, depuis qu\'il restait 7:38 et 3:03.', ...TENU('5:19', 2)]);
  // (refondu, lot T2b-7, décision 210-1 : un compte pressé monte et redescend ; la carte dit jusqu'où. Formes d'avant : « Tu as pressé le cœur d'Azur 1 s : il en faut 6 de suite. », et assaut 271,
  // 5 s, gagnée depuis)
  // (refondu, lot T2b-10, décision 224 a : la même graine, la même coupe de 3:36, qui ne tue plus que ce que tes jetons atteignent ; tu n'y presses plus. Forme d'avant : « Tu as pressé le cœur d'Azur jusqu'à
  // 1 s : il en faut 6. À la fin, elle mangeait sur un flocon, depuis qu'il restait 0:12. Tranche à la Lame le bras qui la nourrit. », 11 cellules. Le compte pressé puis redescendu se lit à la graine 242, plus bas)
  assert.deepEqual(lire('trancher', 217).carte, ['Azur mangeait encore sur un flocon, depuis qu\'il restait 8:50.', ...CACHE, 'Ta coupe, quand il restait 3:36, a tué 3 cellules d\'Azur et lui a ôté de quoi manger (− 54 S).']);
  // (ajouté, lot T2b-10) une partie finit maintenant pendant un compte pressé (refondu, lot T2b-20. Forme d'avant : trancher 218, à 4 s, « 2 s de plus » ; elle mange maintenant sur deux flocons à la fin)
  assert.deepEqual(lire('vivres', 341).carte, ['Au temps écoulé, le compte de son cœur était à 1 s : il en faut 6.', ...PLUS(5, PLUS_TOT)]);
  assert.deepEqual(lire('attendre3', 314).carte, ['Azur mangeait encore sur un flocon, depuis qu\'il restait 8:43.', ...DESSUS]);
  // (refondu, lot T2b-17. Forme d'avant : assaut 252, 4:01, − 121 S ; elle ne presse plus que 1 s)
  // (refondu, lot T2b-27, décision 272 : le doigt du plan n'est plus attiré par un flocon que son corps tient, ses Appels vont où il vise, et il pare une coupe de plus. Forme d'avant : la même carte, sans sa dernière phrase)
  const q = lire('assaut', 242), JUSQUA = 'Tu as pressé le cœur d\'Azur jusqu\'à 4 s : il en faut 6.';
  assert.deepEqual(q.carte, [JUSQUA, ...CACHE, 'Ta Morsure a tué 11 cellules d\'Azur et, quand il restait 4:20, lui a ôté de quoi manger (− 295 S). Tu as aussi paré une coupe d\'Azur.']); assert.equal(juger({ ...q.p, carte: q.carte }).length, 0, 'et elle est juste');
  for (const l of [JUSQUA.replace('4 s', '5 s'), JUSQUA.replace('4 s', '3 s'), 'Sans flocon ou le cœur pressé, le compte d\'Azur n\'est monté qu\'à 4 s : il en faut 6.', 'Azur n\'a été privée de flocons que 4 s : il en faut 6 de suite.', 'Tu as pressé le cœur d\'Azur 4 s : il en faut 6 de suite.']) assert.ok(juger({ ...q.p, carte: [l, ...q.carte.slice(1)] }).length > 0, `jugée vraie : ${l}`);
});
test('194 (e), la date d\'un repas : un lien d\'un ou deux tics entre deux lectures du corps ne la nourrit pas, d\'après la règle de la merci ; le juge le comptait, et disait fausses deux cartes justes', () => {
  // (trancher, graine 273 : le bras d'Azur casse quand il reste 6:26 ; la règle ne la compte plus nourrie par ce flocon pendant treize secondes, puis il se refait à 6:13. Si elle n'avait eu que lui, sa merci
  // serait venue. Et attendre3, graine 202, sept secondes)
  const { p, carte } = lire('trancher', 273); assert.deepEqual(carte, ['Azur mangeait encore sur 2 flocons, depuis qu\'il restait 6:13 et 2:55.', ...AVANT(2)]);
  const faux = l => juger({ ...p, carte: [l, ...AVANT(2)] }).length > 0; assert.ok(!faux(carte[0]));
  for (const l of [carte[0].replace('6:13', '8:06'), carte[0].replace('6:13', '6:26'), carte[0].replace('2:55', '2:45'), carte[0].replace('2 flocons', '3 flocons')]) assert.ok(faux(l), `jugée vraie : ${l}`);
});
test('194 (e) : perdue au temps, affamée à la fin moins longtemps qu\'avant : la carte dit la plus longue faim, et c\'est ce qui a manqué ; sans rien de cela, le juge la refuse', () => {
  const { p } = lire('attendre3', 305), PRIVEE = ['Azur n\'a été privée de flocons que 4 s : il en faut 6 de suite.', ...PLUS(2)], F = p.faits, n = F.faim.length;
  const faits = { ...F, faim: F.faim.map((x, k) => ((k >= n - 3) || (k >= n - 12 && k < n - 8) ? 1 : 0)), suite: F.suite.map((x, k) => (k >= n - 3 ? k - n + 4 : k >= n - 12 && k < n - 8 ? k - n + 13 : 0)), fin: F.fin.map(h => ({ ...h, mange: 0, vu: true })), mercis: [] };
  assert.deepEqual(juger({ ...p, carte: PRIVEE, faits }), []); assert.ok(juger({ ...p, carte: PRIVEE.slice(1), faits }).length > 0);
  assert.ok(juger({ ...p, carte: [PRIVEE[0].replace('4 s', '3 s'), ...PLUS(2)], faits }).length > 0); assert.ok(juger({ ...p, carte: [PRIVEE[0], ...PLUS(3)], faits }).length > 0);
});
test('210-1, la faim et la pression dans un compte trop court — « le compte d\'Azur n\'est monté qu\'à » ; à la fin, il peut redescendre : où il en est, non depuis quand', () => {
  // (refondu, lot T2b-9, décision 215 d : aucune des 1 680 parties lues, graines 201 à 440 et 1601 à 1960, ne finit plus ainsi. Le compte mêlé se pose donc à la main dans une vraie partie perdue ; la
  // phrase, elle, se lit à l'écran dans tests/temps-194.test.mjs et tests/ecran-t2b7.test.mjs. Forme d'avant : trancher 209, « … n'est monté qu'à 5 s : il en faut 6. À la fin, elle mangeait sur un
  // flocon. Tranche à la Lame le bras qui la nourrit. »)
  const { p } = lire('assaut', 252), HAUT = 'Sans flocon ou le cœur pressé, le compte d\'Azur n\'est monté qu\'à 5 s : il en faut 6.', juge = (l, faits = p.faits) => juger({ ...p, carte: [l], faits }).filter(f => !/^perdue, 0 gestes$|^0 causes$/.test(f[1]));   // (la première ligne seule)
  // une seule des parties lues finit pendant un compte pressé (vivres 341, plus haut), sans mélange : la fin de celle-ci est changée à la main. Pressé quatre fois, un pas perdu : 3 s ; un pas de siège de plus, puis un
  // pas nourri : ce pas et un autre s'en vont, 2 s
  const F = p.faits, n = F.suite.length - 6, fin = (suite, faim) => ({ ...F, mercis: [], suite: [...F.suite.slice(0, n).map(() => 0), ...suite], faim: [...F.faim.slice(0, n), ...faim] }), DIT = k => `Au temps écoulé, le compte de son cœur était à ${k} s : il en faut 6.`;
  const mele = fin([1, 2, 3, 4, 5, 0], [0, 1, 0, 1, 0, 0]); assert.deepEqual(juge(HAUT, mele), []);
  for (const l of [HAUT.replace('5 s', '4 s'), 'Tu as pressé le cœur d\'Azur jusqu\'à 5 s : il en faut 6.', 'Azur n\'a été privée de flocons que 5 s : il en faut 6 de suite.']) assert.ok(juge(l, mele).length > 0, `jugée vraie : ${l}`);
  for (const faim of [[0, 0, 0, 0, 0, 0], [1, 1, 1, 1, 1, 0]]) assert.ok(juge(HAUT, fin([1, 2, 3, 4, 5, 0], faim)).length > 0, 'un compte tout de faim, ou tout de pression, n\'est pas mêlé');
  assert.deepEqual(juge(DIT(3), fin([0, 1, 2, 3, 4, 3], [0, 0, 0, 0, 0, 0])), []); assert.ok(juge(DIT(4), fin([0, 1, 2, 3, 4, 3], [0, 0, 0, 0, 0, 0])).length > 0);
  assert.deepEqual(juge(DIT(2), fin([1, 2, 3, 4, 2, 2], [0, 0, 0, 1, 0, 0])), []); assert.ok(juge('Au temps écoulé, Azur n\'avait plus de flocon depuis 2 s : il en faut 6.', fin([1, 2, 3, 4, 2, 2], [0, 0, 0, 1, 0, 0])).length > 0);
});
test('195 (b, c) : le juge connaît le geste et le seuil — un seul geste, celui du lieu sans cause seulement, une petite Morsure si elle a pris ses derniers S', () => {
  const { p } = lire('attendre3', 305), LIEU = `Pour gagner : ${POUR_GAGNER.contact}`;
  assert.equal(p.carte.length, 3); const faux = (...l) => juger({ ...p, carte: l }).length > 0;
  assert.ok(faux(...p.carte, LIEU), 'deux conseils'); assert.ok(faux(...p.carte.slice(0, 2)), 'plus de geste'); assert.ok(faux(...p.carte.slice(0, 2), LIEU), 'le geste du lieu, quand la carte sait ce qui a manqué'); assert.ok(faux(LIEU), 'le geste seul');
  // une Morsure de 1 S ne se dit que si elle a pris ses derniers S. Aucune des 480 parties n'en a une : les faits d'une vraie Morsure (assaut 276, 2:32) sont changés à la main (formes d'avant : assaut 228, à 9:11 ; assaut 220, à 5:04)
  // (refondu, lot T2b-7, décision 210 : la même partie finit par la faim. Forme d'avant : « Tu as pressé le cœur d'Azur 6 s : à ta merci, tu l'as épargnée. »)
  // (refondu, lot T2b-23, décision 260 d : ta pression allait tuer son cœur, il s'est rendu avant les six pas. Forme d'avant : la faim, puis « Ce qui a compté : tu tenais 2 flocons, et Azur ne mangeait plus sur aucun. »)
  const q = lire('assaut', 276), CEDE = 'Le cœur d\'Azur a cédé à ta pression : à ta merci, tu l\'as épargnée.', DITE = 'Ta Morsure a tué 10 cellules d\'Azur et, quand il restait 7:27, lui a ôté de quoi manger (− 223 S).'; assert.deepEqual(q.carte, [CEDE, DITE]);
  for (const l of [FAIM, CEDE.replace('ta pression', 'la pression de ta Morsure'), CEDE.replace('épargnée', 'dévorée'), 'Tu as pressé le cœur d\'Azur 6 s : à ta merci, tu l\'as épargnée.', 'Tu as pressé le cœur d\'Azur 6 s avec ta Morsure : à ta merci, tu l\'as épargnée.']) assert.ok(juger({ ...q.p, carte: [l, DITE] }).length > 0, `jugée vraie : ${l}`);
  // (décision 262) perdue après 0:00, ta merci ouverte à 0:00 : aucun plan ne la laisse se refermer, les faits de cette partie sont changés à la main
  const G = 'Pour gagner : choisis Dévorer ou Épargner tant que le temps est arrêté.', zero = (l, o) => juger({ ...q.p, carte: [l, G], faits: { ...q.p.faits, etat: 'perdu', cause: 'finDatee', epargnee: false, echeance: 2520, leves: [2651], ...o } }).length;
  const REFERMEE = 'À 0:00, Azur était à ta merci, mais la merci s\'est refermée avant ta réponse.', MORT = 'À 0:00, Azur était à ta merci, mais son cœur est mort avant ton choix.';
  assert.equal(zero(REFERMEE), 0); assert.equal(zero(MORT, { leves: [2571] }), 0); for (const [l, o] of [[REFERMEE, { leves: [2571] }], [REFERMEE, { echeance: 2700 }], [REFERMEE, { echeance: 2460 }], [REFERMEE, { epargnee: true }], [MORT, { leves: [] }]]) assert.ok(zero(l, o) > 0, `jugée vraie : ${l} ${JSON.stringify(o)}`);
  const F = q.p.faits, m = F.morsures.find(c => Math.floor((c.tic + 1) / 10) === 152), jeune = F.faim.map((x, k) => (F.pas[k] > m.tic + 10 ? 1 : x)); assert.ok(m.pris >= 222);
  const avec = (o, faim = jeune) => juger({ ...q.p, carte: [DITE.replace('223', String(o.pris))], faits: { ...F, faim, morsures: F.morsures.map(c => (c === m ? { ...c, ...o } : c)) } }).length;
  assert.equal(avec({ pris: 1, reste: 0 }), 0); assert.ok(avec({ pris: 1, reste: 5 }) > 0, 'il lui en restait'); assert.ok(avec({ pris: 1, reste: 0 }, F.faim) > 0, 'elle a remangé'); assert.equal(avec({ pris: 3, reste: 5 }), 0, '3 S : toujours dite');
});
