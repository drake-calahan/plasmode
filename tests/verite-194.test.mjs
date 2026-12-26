// Décision 194 du J3 (cahier, § 0.76), point 4 : « une phrase fausse est pire que pas de phrase ». De vraies parties de Premier contact, jouées par un plan
// (tools/sondes/plans-contact.mjs), leur carte écrite comme la page l'écrit, puis chaque phrase jugée par une lecture du monde qui ne prend rien au code de l'écran
// (tools/sondes/verite-194.mjs). Ici, une partie par sorte de phrase, dont celles où une forme d'avant se trompait ; 600 parties au banc :
// docs/v2/s1/releves/t2b3b-verite.jsonl, docs/v2/s1/lot-t2b-3b.md. Mutations : tools/sondes/mutations-t2b3b.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { jouer, juger } from '../tools/sondes/verite-194.mjs';
import { POUR_GAGNER } from '../src/interface/textes/fins.js';

// (refondu, décision 195 c : sous un geste, le but seul ; les trois façons sur une carte sans geste. Forme d'avant : /^Pour gagner : trois façons\./)
// (refait à la réunion de T2b, décisions 182 a, 191 a et 197 : la Poussée suit un chemin, ton cœur ne marche que sur ordre, les parties ne sont plus les mêmes ; chaque sorte de phrase a une autre partie, prise parmi
// 640 aux graines 201 à 360 et 200 aux graines 401 à 440. Formes d'avant : trancher 236, 251 ; vivres 245 ; attendre3 233, 230 ; assaut 227, 228)
const POUR = /^Pour gagner : (?:trois façons\.|mets Azur à ta merci, 6 s de suite )/, FAIM = 'Azur est restée 6 s sans flocon : à ta merci, tu l\'as épargnée.';
/** Joue la partie, lit sa carte sans la ligne « Pour gagner », et la juge. */
function lire(plan, graine) { const p = jouer(plan, graine); assert.deepEqual(juger(p), [], `${plan} ${graine} : une phrase fausse`); return { p, carte: p.carte.filter(l => !POUR.test(l)) }; }

// (T2b-4, décision 199 d) la carte date au temps qui restait, celui du compteur, et le juge relit la fin datée dans le monde. Formes d'avant : « de 3:24 », « depuis 1:20 », « jusqu'à 4:29 »
test('194, point 4 : gagnée par la faim, son dernier flocon vidé au tic même où la règle compte — « 6 s sans flocon », rien d\'autre (forme d\'avant : « ou le cœur pressé », lu à la trame d\'avant)', () => {
  const { p, carte } = lire('trancher', 339);
  assert.deepEqual(carte, [FAIM, 'Ce qui a compté : tu tenais un flocon qu\'elle visait.', 'Ta coupe, quand il restait 6:36, a tué 11 cellules d\'Azur et lui a ôté de quoi manger (− 306 S).']);
  // le juge n'est pas complaisant : chaque phrase changée d'un mot ou d'un nombre est fausse, et une phrase qu'il ne connaît pas aussi
  const faux = l => juger({ ...p, carte: [l] }).length > 0;
  for (const l of [FAIM.replace('épargnée', 'dévorée'), 'Tu as pressé le cœur d\'Azur 6 s : à ta merci, tu l\'as épargnée.', 'Azur est restée 6 s sans flocon ou le cœur pressé : à ta merci, tu l\'as épargnée.', 'Ce qui a compté : ta coupe, quand il restait 6:36 (− 306 S pour Azur).',
    carte[2].replace('11 cellules', '12 cellules'), carte[2].replace('6:36', '6:26'), carte[2].replace('306', '206'), 'Tes 2 coupes ont tué 11 cellules d\'Azur.', 'Ce qui a compté : tu tenais 9 flocons qu\'elle visait.', 'Azur mangeait encore sur un flocon, depuis le début.', 'Azur a bien joué.']) assert.ok(faux(l), `jugée vraie : ${l}`);
  // (163 j) un flocon pris une fois sa faim comptée n'a rien arrêté : un seul comptait (forme d'avant : « 2 flocons qu'elle visait »)
  assert.deepEqual(lire('vivres', 286).carte, [FAIM, 'Ce qui a compté : tu tenais un flocon qu\'elle visait.']);
});
test('194, point 4 : gagnée par la faim après une coupe — la carte nomme celle qui a pris ses derniers S', () => {
  assert.deepEqual(lire('trancher', 258).carte, [FAIM, 'Ce qui a compté : ta coupe, quand il restait 3:42 (− 504 S pour Azur).', 'Tes 2 coupes ont tué 13 cellules d\'Azur. Toutes lui ont ôté de quoi manger.']);
});
test('194, point 4 : gagnée par la faim et par la pression à la suite — la carte dit les deux (forme d\'avant : « 6 s sans flocon »)', () => {
  assert.deepEqual(lire('assaut', 284).carte, ['Azur est restée 6 s sans flocon ou le cœur pressé : à ta merci, tu l\'as épargnée.']);
});
test('194, point 4 : déjà affamée quand ta Morsure tue une de ses cellules — la carte ne crédite pas ta Morsure (forme d\'avant : « ta Morsure de 5:18 (− 2 S pour Azur) », le S que la blessure venait de verser au sol)', () => {
  assert.deepEqual(lire('assaut', 264).carte, [FAIM, 'Ce qui a compté : tu tenais 2 flocons, et Azur ne mangeait plus sur aucun.']);
});
test('194 (e), point 4 : perdue au temps — depuis quand elle mangeait, et le geste de cette partie-là : trancher, reposer, presser', () => {
  const { p, carte } = lire('attendre3', 421);
  assert.deepEqual(carte, ['Azur mangeait encore sur un flocon, depuis qu\'il restait 8:39. Tranche à la Lame le bras qui la nourrit.']);
  for (const l of [carte[0].replace('8:39', '6:39'), carte[0].replace('un flocon', '2 flocons'), 'Azur mangeait encore sur un flocon, depuis qu\'il restait 8:39. Prends-le avant elle.', 'Azur mangeait encore sur un flocon, depuis qu\'il restait 8:39. Tu le tenais encore quand il restait 6:50 : repose un Appel dessus.', 'Au temps écoulé, Azur n\'avait plus de flocon depuis 5 s : il en faut 6. Fais la même chose plus tôt.', 'Azur n\'a été privée de flocons que 4 s : il en faut 6 de suite.']) assert.ok(juger({ ...p, carte: [l] }).length > 0, `jugée vraie : ${l}`);
  assert.deepEqual(lire('trancher', 426).carte, ['Azur mangeait encore sur 2 flocons, depuis qu\'il restait 8:32 et 3:35. Tu tenais le dernier encore quand il restait 5:31 : repose un Appel dessus.', 'Ta coupe, quand il restait 7:00, a tué 5 cellules d\'Azur et lui a ôté de quoi manger (− 489 S).']);
  assert.deepEqual(lire('attendre3', 420).carte, ['Azur mangeait encore sur un flocon, depuis qu\'il restait 8:38. Son cœur est posé dessus : presse-le.']);
  assert.deepEqual(lire('assaut', 402).carte, ['Tu as pressé le cœur d\'Azur 5 s : il en faut 6 de suite. À la fin, elle mangeait sur un flocon. Son cœur est posé dessus : presse-le.', 'Ta Morsure, quand il restait 2:30, lui a ôté de quoi manger (− 487 S).']);
});
test('195 (b, c) : le juge connaît le but et le seuil — le but sous un geste, les trois façons sans geste seulement, une petite Morsure si elle a pris ses derniers S', () => {
  const { p } = lire('attendre3', 421), BUT = 'Pour gagner : mets Azur à ta merci, 6 s de suite sans flocon ou le cœur pressé.', FACONS = `Pour gagner : ${POUR_GAGNER.contact}`;
  assert.equal(p.carte.length, 2); assert.equal(p.carte[1], BUT);
  const faux = (...l) => juger({ ...p, carte: l }).length > 0;
  assert.ok(faux(p.carte[0], FACONS), 'deux conseils'); assert.ok(faux(p.carte[0]), 'plus de but'); assert.ok(faux(BUT), 'le but sans geste'); assert.ok(faux(p.carte[0], BUT.replace('6 s', '5 s')));
  // une Morsure de 1 S ne se dit que si elle a pris ses derniers S. Aucune des 840 parties n'en a une : les faits d'une vraie Morsure (assaut 220, 5:04) sont changés à la main (forme d'avant : assaut 228, à 9:11)
  const q = lire('assaut', 220), DITE = 'Ta Morsure, quand il restait 4:55, lui a ôté de quoi manger (− 245 S).'; assert.deepEqual(q.carte, ['Azur est restée 6 s sans flocon ou le cœur pressé : à ta merci, tu l\'as épargnée.', DITE]);
  const F = q.p.faits, m = F.morsures.find(c => Math.floor((c.tic + 1) / 10) === 304), jeune = F.faim.map((x, k) => (F.pas[k] > m.tic + 10 ? 1 : x)); assert.ok(m.pris >= 244);
  const avec = (o, faim = jeune) => juger({ ...q.p, carte: [DITE.replace('245', String(o.pris))], faits: { ...F, faim, morsures: F.morsures.map(c => (c === m ? { ...c, ...o } : c)) } }).length;
  assert.equal(avec({ pris: 1, reste: 0 }), 0); assert.ok(avec({ pris: 1, reste: 5 }) > 0, 'il lui en restait'); assert.ok(avec({ pris: 1, reste: 0 }, F.faim) > 0, 'elle a remangé'); assert.equal(avec({ pris: 3, reste: 5 }), 0, '3 S : toujours dite');
});
