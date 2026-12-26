// Décision 194 du J3 (cahier, § 0.76), point 4 : « une phrase fausse est pire que pas de phrase ». De vraies parties de Premier contact, jouées par un plan
// (tools/sondes/plans-contact.mjs), leur carte écrite comme la page l'écrit, puis chaque phrase jugée par une lecture du monde qui ne prend rien au code de l'écran
// (tools/sondes/verite-194.mjs). Ici, une partie par sorte de phrase, dont celles où une forme d'avant se trompait ; 600 parties au banc :
// docs/v2/s1/releves/t2b3b-verite.jsonl, docs/v2/s1/lot-t2b-3b.md. Mutations : tools/sondes/mutations-t2b3b.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { jouer, juger } from '../tools/sondes/verite-194.mjs';
import { POUR_GAGNER } from '../src/interface/textes/fins.js';

// (refondu, décision 195 c : sous un geste, le but seul ; les trois façons sur une carte sans geste. Forme d'avant : /^Pour gagner : trois façons\./)
const POUR = /^Pour gagner : (?:trois façons\.|mets Azur à ta merci, 6 s de suite )/, FAIM = 'Azur est restée 6 s sans flocon : à ta merci, tu l\'as épargnée.';
/** Joue la partie, lit sa carte sans la ligne « Pour gagner », et la juge. */
function lire(plan, graine) { const p = jouer(plan, graine); assert.deepEqual(juger(p), [], `${plan} ${graine} : une phrase fausse`); return { p, carte: p.carte.filter(l => !POUR.test(l)) }; }

test('194, point 4 : gagnée par la faim, son dernier flocon vidé au tic même où la règle compte — « 6 s sans flocon », rien d\'autre (forme d\'avant : « ou le cœur pressé », lu à la trame d\'avant)', () => {
  const { p, carte } = lire('trancher', 236);
  assert.deepEqual(carte, [FAIM, 'Ce qui a compté : tu tenais un flocon qu\'elle visait.', 'Ta coupe de 4:06 a tué 6 cellules d\'Azur et lui a ôté de quoi manger (− 514 S).']);
  // le juge n'est pas complaisant : chaque phrase changée d'un mot ou d'un nombre est fausse, et une phrase qu'il ne connaît pas aussi
  const faux = l => juger({ ...p, carte: [l] }).length > 0;
  for (const l of [FAIM.replace('épargnée', 'dévorée'), 'Tu as pressé le cœur d\'Azur 6 s : à ta merci, tu l\'as épargnée.', 'Azur est restée 6 s sans flocon ou le cœur pressé : à ta merci, tu l\'as épargnée.', 'Ce qui a compté : ta coupe de 4:06 (− 514 S pour Azur).',
    carte[2].replace('6 cellules', '7 cellules'), carte[2].replace('4:06', '4:16'), carte[2].replace('514', '314'), 'Tes 2 coupes ont tué 6 cellules d\'Azur.', 'Ce qui a compté : tu tenais 9 flocons qu\'elle visait.', 'Azur mangeait encore sur un flocon, depuis le début.', 'Azur a bien joué.']) assert.ok(faux(l), `jugée vraie : ${l}`);
});
test('194, point 4 : gagnée par la faim après une coupe — la carte nomme celle qui a pris ses derniers S', () => {
  assert.deepEqual(lire('trancher', 251).carte, [FAIM, 'Ce qui a compté : ta coupe de 3:54 (− 268 S pour Azur).', 'Tes 2 coupes ont tué 13 cellules d\'Azur. Toutes lui ont ôté de quoi manger.']);
});
test('194, point 4 : gagnée par la faim et par la pression à la suite — la carte dit les deux (forme d\'avant : « 6 s sans flocon »)', () => {
  assert.deepEqual(lire('vivres', 245).carte, ['Azur est restée 6 s sans flocon ou le cœur pressé : à ta merci, tu l\'as épargnée.']);
});
test('194, point 4 : déjà affamée quand ta Morsure tue une de ses cellules — la carte ne crédite pas ta Morsure (forme d\'avant : « ta Morsure de 5:18 (− 2 S pour Azur) », le S que la blessure venait de verser au sol)', () => {
  assert.deepEqual(lire('assaut', 264).carte, [FAIM, 'Ce qui a compté : tu tenais 2 flocons, et Azur ne mangeait plus sur aucun.']);
});
test('194 (e), point 4 : perdue au temps — depuis quand elle mangeait, et le geste de cette partie-là : trancher, reposer, presser', () => {
  const { p, carte } = lire('attendre3', 233);
  assert.deepEqual(carte, ['Azur mangeait encore sur un flocon, depuis 1:35. Tranche à la Lame le bras qui la nourrit.']);
  for (const l of [carte[0].replace('1:35', '3:35'), carte[0].replace('un flocon', '2 flocons'), 'Azur mangeait encore sur un flocon, depuis 1:35. Prends-le avant elle.', 'Azur mangeait encore sur un flocon, depuis 1:35. Tu le tenais jusqu\'à 3:10 : repose un Appel dessus.', 'Au temps écoulé, Azur n\'avait plus de flocon depuis 5 s : il en faut 6. Fais la même chose plus tôt.', 'Azur n\'a été privée de flocons que 4 s : il en faut 6 de suite.']) assert.ok(juger({ ...p, carte: [l] }).length > 0, `jugée vraie : ${l}`);
  assert.deepEqual(lire('assaut', 227).carte, ['Azur mangeait encore sur 2 flocons, depuis 2:51 et 5:48. Tu tenais le dernier jusqu\'à 6:26 : repose un Appel dessus.', 'Ta Morsure de 4:37 lui a ôté de quoi manger (− 453 S).']);
  assert.deepEqual(lire('attendre3', 230).carte, ['Azur mangeait encore sur un flocon, depuis 1:33. Son cœur est posé dessus : presse-le.']);
});
test('195 (b, c) : le juge connaît le but et le seuil — le but sous un geste, les trois façons sans geste seulement, une petite Morsure si elle a pris ses derniers S', () => {
  const { p } = lire('attendre3', 233), BUT = 'Pour gagner : mets Azur à ta merci, 6 s de suite sans flocon ou le cœur pressé.', FACONS = `Pour gagner : ${POUR_GAGNER.contact}`;
  assert.equal(p.carte.length, 2); assert.equal(p.carte[1], BUT);
  const faux = (...l) => juger({ ...p, carte: l }).length > 0;
  assert.ok(faux(p.carte[0], FACONS), 'deux conseils'); assert.ok(faux(p.carte[0]), 'plus de but'); assert.ok(faux(BUT), 'le but sans geste'); assert.ok(faux(p.carte[0], BUT.replace('6 s', '5 s')));
  // une Morsure de 1 S qui a pris ses derniers S : dite ; à 9:10, une autre avait pris 1 S sans la vider, et se disait avant 195 (b)
  const q = lire('assaut', 228), DITE = 'Ta Morsure de 9:11 lui a ôté de quoi manger (− 1 S).'; assert.deepEqual(q.carte, ['Azur est restée 6 s sans flocon ou le cœur pressé : à ta merci, tu l\'as épargnée.', DITE]);
  const F = q.p.faits, m = F.morsures.find(c => Math.floor((c.tic + 1) / 10) === 551); assert.equal(m.reste, 0);
  assert.ok(juger({ ...q.p, faits: { ...F, morsures: F.morsures.map(c => (c === m ? { ...c, reste: 5 } : c)) } }).length > 0);
});
