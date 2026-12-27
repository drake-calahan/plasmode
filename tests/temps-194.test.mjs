// Décision 194 (e) du J3 (cahier, § 0.76) : une partie de Premier contact perdue au temps dit ce qui a manqué et un geste, vrai pour cette partie-là. Avant, 66 des 106
// parties perdues au temps lisaient « Azur a mangé jusqu'au bout, sur un seul flocon. », et toutes le même « Pour gagner ». Une phrase par façon de perdre, comptée et
// rejouée avec son geste par tools/sondes/gestes-194.mjs (docs/v2/s1/lot-t2b-3b.md). Ici, des trames fabriquées, lues comme la page les lit ; la vérité des phrases en
// vraie partie, jugée par un code qui n'est pas celui de l'écran : tests/verite-194.test.mjs. Mutations : tools/sondes/mutations-t2b3b.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { carte, FAIM, PRESSION } from './aides/carte-194.mjs';
import { segment } from './aides/eveil-trame.mjs';
import { lireLieu } from './aides/s1.mjs';
import { OBJECTIFS } from '../src/logique/trame-format.js';
import { evaluerObjectif } from '../src/logique/lieux/objectifs.js';
import { creerPartie, mondeDe } from '../src/jeu/partie.js';

// le cœur d'Azur, case (74, 60) ; ses flocons : 3 au bout de son bras, 4 au-dessus, 5 sous le cœur même
const SOLS = [{ numero: 3, x: 90, y: 60 }, { numero: 4, x: 74, y: 40 }], SOUS = { numero: 5, x: 74, y: 60 }, [F3, F4, F5] = [8, 16, 32];
const BRAS = segment(74, 60, 90, 60), EPAIS = Array.from({ length: 13 }, (_, k) => segment(72, 54 + k, 92, 54 + k)).flat();
const gisements = (tenu = null, plus = []) => [...SOLS, ...plus].map(f => ({ reste: 300, resteInitial: 300, rayon: 3, tenu: f.numero === tenu ? 1 : 0, ...f }));
// (refondu, décision 195 c : la carte dit le geste, puis le but en une phrase courte, et rien de plus quand la cause dit déjà les 6 s ou ta merci. Forme d'avant : deux lignes
// toujours, la seconde « Pour gagner : trois façons. … » ; elle reste sur une carte sans geste, `FACONS`)
// (refondu, lot T2b-7, décision 210-1 : un compte pressé redescend, il ne repart plus de zéro : « de suite » ne se dit que du siège, et un compte pressé dit jusqu'où il est monté, ou où il en était. Formes d'avant, ici et plus
// bas : « 6 s de suite sans flocon ou le cœur pressé. », « tu pressais le cœur d'Azur depuis 4 s », « Tu as pressé le cœur d'Azur 2 s : il en faut 6 de suite. », « Azur n'a été privée de flocons ou
// pressée au cœur que 3 s : il en faut 6 de suite. », « Azur était sans flocon ou le cœur pressé depuis 5 s »)
const BUT = 'Pour gagner : mets Azur à ta merci, 6 s de suite sans flocon, ou le cœur pressé 6 s.', FACONS = /^Pour gagner : trois façons\. Prends ses flocons avant elle, /, DEJA = / il en faut 6(?: de suite)?\. | elle doit en manquer 6 s de suite\. |^Azur a été à ta merci, /;
/** La ligne de cause d'une partie perdue au temps ; `t` : [tic, flocons qui nourrissent son cœur (bits), autres réglages de la trame]. Par défaut son corps est épais, et tout est révélé. */
function temps(l, commun = {}, geste = true) {
  const lignes = carte(l.map(([tic, flocons, o = {}]) => ({ tic, flocons, reste: flocons === 0 ? 0 : 300, azur: EPAIS, revele: true, gisements: gisements(o.tenu), ...commun, ...o })), { cause: 'finDatee' });
  if (geste) assert.deepEqual(lignes.slice(1), DEJA.test(lignes[0]) ? [] : [BUT]); else { assert.equal(lignes.length, 2); assert.match(lignes[1], FACONS); }
  return lignes[0];
}
// (T2b-4, décision 199 d) la carte compte comme l'écran, au temps qui restait (la fin datée est au tic 6 000). Formes d'avant : « depuis 3:20 », « depuis 1:30 et 3:20 », « Tu le tenais jusqu'à 3:10 »
const FIN = 5999, TARD = [[1, F4], [2000, F3 | F4], [2100, F3], [FIN, F3]];

test('194 (e) : un seul trait l\'aurait affamée — la carte dit de trancher, avant toute autre chose', () => {
  assert.equal(temps([[1, F3], [FIN, F3]], { azur: BRAS }), 'Azur mangeait encore sur un flocon, depuis le début. Tranche à la Lame le bras qui la nourrit.');
  assert.equal(temps(TARD, { azur: BRAS }), 'Azur mangeait encore sur un flocon, depuis qu\'il restait 6:40. Tranche à la Lame le bras qui la nourrit.');
  // le trait se cherche tout le long de son bras, loin de ce qu'elle mange aussi
  assert.match(temps([[1, F3], [FIN, F3]], { azur: [...segment(74, 60, 78, 60), ...EPAIS.filter(([x]) => x > 78)] }), /Tranche à la Lame le bras qui la nourrit\.$/);
  // une cellule cachée à côté de son corps peut la nourrir : l'écran ne promet rien
  const cache = [...BRAS, ...segment(74, 61, 74, 70)], revele = i => Math.floor(i / 104) < 69;
  assert.doesNotMatch(temps([[1, F3], [FIN, F3]], { azur: cache, revele }), /Lame/);
});
test('194 (e) : son dernier flocon gagné à 3:00 ou plus tard, que tu n\'as jamais tenu — le prendre avant elle', () => {
  assert.equal(temps(TARD), 'Azur mangeait encore sur un flocon, depuis qu\'il restait 6:40. Prends-le avant elle.');
  assert.equal(temps([[1, F4], [2000, F3 | F4], [FIN, F3 | F4]]), 'Azur mangeait encore sur 2 flocons, depuis le début et depuis qu\'il restait 6:40. Prends le dernier avant elle.');
  assert.equal(temps([[1, 0, { reste: 300 }], [900, F4], [2000, F3 | F4], [FIN, F3 | F4]]), 'Azur mangeait encore sur 2 flocons, depuis qu\'il restait 8:30 et 6:40. Prends le dernier avant elle.');
  assert.doesNotMatch(temps([[1, F4], [1700, F3 | F4], [1800, F3], [FIN, F3]]), /avant elle/, 'gagné à 2:50 : trop tôt pour que ton corps y soit');
});
test('194 (e) : tu tenais ce dernier flocon avant elle — jusqu\'à quand, et y reposer un Appel ; six secondes au moins, et plus à la fin', () => {
  const tenu = (de, a, fin = FIN) => [[1, F4], [de, F4, { tenu: 3 }], [a, F4, { tenu: 3 }], [a + 10, F4], [2000, F3 | F4], [2100, F3], [fin, F3]];
  assert.equal(temps(tenu(1000, 1900)), 'Azur mangeait encore sur un flocon, depuis qu\'il restait 6:40. Tu le tenais encore quand il restait 6:50 : repose un Appel dessus.');
  assert.equal(temps(tenu(1000, 1900).map(([t, b, o]) => [t, b | F4, o])), 'Azur mangeait encore sur 2 flocons, depuis le début et depuis qu\'il restait 6:40. Tu tenais le dernier encore quand il restait 6:50 : repose un Appel dessus.');
  assert.equal(temps(tenu(1000, 1040)), 'Azur mangeait encore sur un flocon, depuis qu\'il restait 6:40. Prends-le avant elle.', 'touché en passant');
  const deux = temps([[1, F4], [2000, F3 | F4, { tenu: 3 }], [2100, F3, { tenu: 3 }], [FIN, F3, { tenu: 3 }]]); assert.doesNotMatch(deux, /tenais|avant elle/, `tu le tiens encore : ${deux}`);
});
test('194 (e) : son cœur posé sur son flocon — le presser', () => {
  const sur = (bits, plus) => temps([[1, bits], [FIN, bits]], { gisements: gisements(null, [SOUS]), ...plus });
  assert.equal(sur(F5), 'Azur mangeait encore sur un flocon, depuis le début. Son cœur est posé dessus : presse-le.');
  assert.equal(sur(F5 | F3), 'Azur mangeait encore sur 2 flocons, depuis le début. Son cœur est posé sur l\'un d\'eux : presse-le.');
  assert.doesNotMatch(sur(F3), /posé/, 'le flocon sous son cœur ne la nourrit plus : elle mange ailleurs');
});
test('194 (e) : son cœur vu, aucun trait à l\'écran — un Appel vers elle s\'il reste de l\'ombre autour d\'elle, sinon presser son cœur ; jamais « un seul trait ne suffit pas »', () => {
  assert.equal(temps([[1, F3], [FIN, F3]], { revele: i => i % 104 < 80 }), 'Azur mangeait encore sur un flocon, depuis le début. Pose un Appel vers elle, pour voir quoi trancher.');
  assert.equal(temps([[1, F3], [FIN, F3]]), 'Azur mangeait encore sur un flocon, depuis le début. Presse son cœur.');
});
test('194 (e) : son cœur jamais vu — un Appel vers elle, pour voir quoi trancher', () => {
  assert.equal(temps([[1, F3], [FIN, F3]], { x: -1 }), 'Azur mangeait encore sur un flocon, depuis le début. Tu ne voyais pas son cœur : pose un Appel vers elle, pour voir quoi trancher.');
});
test('194 (e) : le compte courait encore au temps écoulé — depuis combien, et le même geste plus tôt, quand il suffisait', () => {
  const f = (k, voie, o = {}) => temps([[1, F3], [5900, F3], [FIN, voie === FAIM ? 0 : F3, { merci: [k, voie[1], voie === FAIM ? k : 0], ...o }]]);
  assert.equal(f(5, FAIM), 'Au temps écoulé, Azur n\'avait plus de flocon depuis 5 s : il en faut 6. Fais la même chose plus tôt.');
  assert.equal(f(3, FAIM), 'Au temps écoulé, Azur n\'avait plus de flocon depuis 3 s : il en faut 6. Fais la même chose plus tôt.');
  assert.equal(f(2, FAIM), 'Au temps écoulé, Azur n\'avait plus de flocon depuis 2 s : il en faut 6. Presse son cœur.');
  assert.equal(f(2, FAIM, { x: -1 }), 'Au temps écoulé, Azur n\'avait plus de flocon depuis 2 s : il en faut 6. Tu ne voyais pas son cœur : pose un Appel vers elle, pour voir quoi trancher.');
  assert.equal(f(0, FAIM), 'Au temps écoulé, Azur venait de perdre son dernier flocon : elle doit en manquer 6 s de suite. Presse son cœur.');
  assert.equal(f(4, PRESSION), 'Au temps écoulé, le compte de son cœur était à 4 s : il en faut 6. Presse-le plus tôt.');
});
test('194 (e) : affamée ou pressée trop peu de temps — le plus long compte, puis où elle mangeait à la fin, et depuis quand', () => {
  const coup = (k, voie) => [[1, F3], [2200, voie === FAIM ? 0 : F3, { merci: [k, voie[1], voie === FAIM ? k : 0] }], [2250, F3], [FIN, F3]];
  assert.equal(temps(coup(4, FAIM)), 'Azur n\'a été privée de flocons que 4 s : il en faut 6 de suite. À la fin, elle mangeait sur un flocon, depuis qu\'il restait 6:15. Prends-le avant elle.');
  assert.equal(temps(coup(2, PRESSION)), 'Tu as pressé le cœur d\'Azur jusqu\'à 2 s : il en faut 6. À la fin, elle mangeait sur un flocon, depuis le début. Presse son cœur.');
  // le plus long compte l'emporte sur celui qui court encore
  assert.equal(temps([...coup(5, FAIM).slice(0, 3), [FIN, 0, { merci: [1, FAIM[1], 1] }]]), 'Azur n\'a été privée de flocons que 5 s : il en faut 6 de suite. Presse son cœur.');
});
test('194, point 4 : la faim et la pression comptées de suite ensemble — la carte dit les deux, trop peu ou jusqu\'à la fin', () => {
  // la règle compte ses pas de faim (champ 47) ; `f` à chaque pas : 1, elle n'a rien à manger, 0, son cœur est pressé et elle mange
  const pas = (de, faims) => faims.map((f, k) => [de + 10 * k, f ? 0 : F3, { merci: [k + 1, f ? FAIM[1] : 0, faims.slice(0, k + 1).reduce((a, b) => a + b, 0)] }]);
  assert.equal(temps([[1, F3], ...pas(2201, [0, 1, 1]), [2300, F3], [FIN, F3]]), 'Sans flocon ou le cœur pressé, le compte d\'Azur n\'est monté qu\'à 3 s : il en faut 6. À la fin, elle mangeait sur un flocon, depuis qu\'il restait 6:10. Prends-le avant elle.');
  assert.equal(temps([[1, F3], ...pas(5951, [0, 1, 1, 1, 1])]), 'Au temps écoulé, le compte de son cœur était à 5 s : il en faut 6. Fais la même chose plus tôt.');
  assert.equal(temps([[1, F3], ...pas(5981, [0, 1])]), 'Au temps écoulé, le compte de son cœur était à 2 s : il en faut 6. Presse son cœur.');
  // la trame du pas trompe dans les deux sens. Sa dernière cellule sur un flocon meurt à un pas de pression : elle mangeait encore, et ce repas-là continue
  assert.equal(temps([[1, F3], [2200, F3], [2201, 0, { merci: [1, FAIM[1], 0] }], [2209, F3, { merci: [1, 0, 0] }], [2211, F3], [FIN, F3]]), 'Tu as pressé le cœur d\'Azur jusqu\'à 1 s : il en faut 6. À la fin, elle mangeait sur un flocon, depuis le début. Presse son cœur.');
  // une cellule y repousse au pas même où la règle a compté sa faim : ce qu'elle mange depuis, elle l'a regagné
  assert.match(temps([[1, F3], [2201, F3, { merci: [1, 0, 1] }], [2202, F3, { merci: [1, 0, 1] }], [2211, F3], [FIN, F3]]), /^Azur n'a été privée de flocons que 1 s : il en faut 6 de suite\. À la fin, elle mangeait sur un flocon, depuis qu'il restait 6:19\./);
});
test('194 (e) : à ta merci sans choix — le geste est de choisir, le temps arrêté', () => {
  const passe = coeur => temps([[1, F3], [2200, 0, { merci: FAIM, evenements: [['coeurAMerci', 0, 2, 1]] }], [2400, F3, { evenements: [['merciLeve', coeur, 2]] }], [FIN, F3]]);
  assert.equal(passe(0), 'Azur a été à ta merci, mais tu n\'as pas choisi à temps. Choisis Dévorer ou Épargner tant que le temps est arrêté.');
  assert.equal(passe(-1), 'Azur a été à ta merci, mais son cœur est mort avant ton choix. Choisis Dévorer ou Épargner tant que le temps est arrêté.');
});
test('194 (e) : « depuis » suit la règle — un trou de 6 s ne compte pas, un plus long repart, une faim comptée repart ; une partie reprise, ou un autre cœur, ne dit pas ce qu\'elle n\'a pas vu', () => {
  const trou = d => temps([[1, F3 | F4], [2000, F4], [2000 + d, F3 | F4], [2200, F3], [FIN, F3]]);
  assert.match(trou(60), /un flocon, depuis le début\./); assert.match(trou(90), /un flocon, depuis qu'il restait 6:31\./);
  assert.equal(temps([[4000, F3], [FIN, F3]]), 'Azur mangeait encore sur un flocon. Presse son cœur.', 'reprise à 6:40');
  assert.equal(temps([[4000, F3], [4500, F3 | F4], [FIN, F4]]), 'Azur mangeait encore sur un flocon, depuis qu\'il restait 2:30. Prends-le avant elle.', 'gagné sous tes yeux, après la reprise');
  assert.equal(temps([[1, F3, { coeur: 0 }], [3000, F4, { coeur: 1 }], [FIN, F4, { coeur: 1 }]]), 'Azur mangeait encore sur un flocon. Presse son cœur.', 'un second cœur y mangeait peut-être déjà');
  // une partie recommencée dans la même page repart de zéro
  assert.match(temps([[1, F4], [3000, F3], [1, F3], [FIN, F3]]), /un flocon, depuis le début\./);
  assert.match(temps([[1, F3], [3000, F4], [5000, F4], [1, F3], [FIN, F3]]), /un flocon, depuis le début\./);
});
test('194 (e) : sans la donnée du champ 51, les lignes d\'avant ; une défaite par le corps, un autre lieu et une victoire n\'en disent rien', () => {
  assert.equal(temps([[1, F3], [FIN, F3, { coeur: -1 }]], {}, false), 'Azur a mangé jusqu\'au bout, sur un seul flocon.');
  const autre = o => carte([{ tic: 1, flocons: F3 }, { tic: FIN, flocons: F3 }], o).join(' ');
  assert.doesNotMatch(autre({ cause: 'plusDeCellule' }), /mangeait/); assert.doesNotMatch(autre({ cause: 'objectif' }), /mangeait/); assert.doesNotMatch(autre({ cause: 'finDatee', lieu: 'detour' }), /mangeait/);
});
test('194 (e), La lampe : perdue au temps, la carte dit laquelle des deux choses a manqué ; à 999 millièmes, le flocon riche était tenu et le flocon caché n\'a pas été touché (objectifs.js)', () => {
  const lampe = progres => carte([{ tic: 7199, objectif: { id: OBJECTIFS.tenir, progres, cible: 1000, fin: 7200 } }], { cause: 'finDatee', lieu: 'lampe' });
  const GAGNER = 'Pour gagner : touche le flocon caché, puis tiens le riche après la lampe.';
  assert.deepEqual(lampe(999), ['Tu tenais le flocon riche, mais tu n\'as pas touché le flocon caché.', GAGNER]);
  for (const p of [0, 640, 998]) assert.deepEqual(lampe(p), ['Le flocon riche n\'était pas tenu à la fin.', GAGNER]);
});
test('194 (e), La lampe : la règle dit bien cela — le flocon riche tenu sans avoir touché le caché, 999 ; touché puis perdu, moins ; Le détour, lui, ne se perd jamais au temps', () => {
  const lieu = lireLieu('lampe'), m = mondeDe(creerPartie(lieu, { graine: 1 })), L = m.etat.lieu, juger = (tenu, touche) => { m.travail.lieuTenu.fill(0); m.travail.lieuCompte.fill(0); m.travail.lieuTenu[lieu.objectif.gisement + 1] = tenu; L.etatObjectif.touche = touche; m.tic = lieu.fin - 10; return [evaluerObjectif(m, L, m.organismes[1]), L.etatObjectif.progres]; };
  assert.equal(juger(1, 1)[0], 1, 'tenu et touché : gagné'); assert.deepEqual(juger(1, 0), [0, 999]); const [perdu, p] = juger(0, 1); assert.equal(perdu, 0); assert.ok(p < 999, `${p}`);
  const d = lireLieu('detour'), derniere = d.objectif.prelevements.at(-1) + d.objectif.duree; assert.ok(derniere - derniere % 10 < d.fin - 1, 'sa dernière évaluation, gagnée ou manquée, passe avant la fin datée');
});
