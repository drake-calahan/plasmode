// Décision 195 du J3 (cahier, § 0.77), deux points sur la carte de fin de Premier contact. (b) Une Morsure se dit à partir de 3 S, le seuil de 194 (b) ; en dessous la carte
// n'en parle pas, sauf si c'est elle qui a pris les derniers S d'Azur. (c) Un seul conseil par carte : quand elle dit un geste choisi pour cette partie, elle ne redit pas
// dessous les trois façons de gagner ; elle garde le but, les 6 s, quand la cause ne le dit pas déjà. Mutations : tools/sondes/mutations-t2b3b.mjs, L.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as F from '../src/logique/trame-format.js';
import { POUR_GAGNER } from '../src/interface/textes/fins.js';
import { carte, FAIM, PRESSION } from './aides/carte-194.mjs';

const COUPE = F.GENRES_COUP.coupe, MORSURE = F.GENRES_COUP.morsure, FIN = 5999;
const FACONS = `Pour gagner : ${POUR_GAGNER.contact}`, BUT = 'Pour gagner : mets Azur à ta merci, 6 s de suite sans flocon, ou le cœur pressé 6 s.';   // (refondu, lot T2b-7, décision 210-1. Forme d'avant : « 6 s de suite sans flocon ou le cœur pressé. »)
/** Une partie gagnée par la faim, gagnée en pressant son cœur, ou perdue au temps, dont la règle a relevé `coups` ; la ligne de tes coups, ou null. */
const issues = {
  faim: coups => carte([{ tic: 3000, coups }, { tic: 3060, reste: 0, flocons: 0, merci: FAIM, coups }]),
  pression: coups => carte([{ tic: 3000, coups }, { tic: 3060, merci: PRESSION, coups }]),
  perdue: coups => carte([{ tic: 3000, coups }, { tic: FIN, coups }], { cause: 'finDatee' }),
};
const mordue = l => l.filter(x => /Morsure, quand il restait/.test(x)), DITE = (t, s) => `Ta Morsure, quand il restait ${t}, lui a ôté de quoi manger (− ${s} S).`;   // (T2b-4, décision 199 d) l'heure du compteur ; forme d'avant : « Ta Morsure de 1:30 »

test('195 (b) : la plus forte Morsure se dit à partir de 3 S ; en dessous, rien', () => {
  for (const [k, jouer] of Object.entries(issues)) {
    for (const s of [3, 4, 319]) assert.deepEqual(mordue(jouer({ fort: [MORSURE, 904, s] })), [DITE('8:29', s)], `${k}, ${s} S`);
    for (const s of [1, 2]) assert.deepEqual(mordue(jouer({ fort: [MORSURE, 904, s] })), [], `${k}, ${s} S`);
    // après la ligne de tes coupes aussi ; et le seuil est celui d'une Morsure, pas d'une coupe
    assert.deepEqual(jouer({ coupes: 2, tuees: 3, fort: [MORSURE, 904, 2] }).filter(x => /^Tes 2/.test(x)), ['Tes 2 coupes ont tué 3 cellules d\'Azur, sans rien lui ôter à manger.'], k);
    assert.ok(jouer({ coupes: 1, tuees: 3, utiles: 1, fort: [COUPE, 904, 2] }).includes('Ta coupe, quand il restait 8:29, a tué 3 cellules d\'Azur et lui a ôté de quoi manger (− 2 S).'), k);
  }
});
test('195 (b) : celle qui a pris ses derniers S se dit, si petite soit-elle ; « ce qui a compté » la nomme, une autre carte la dit comme un fait ; jamais deux fois', () => {
  const une = { dernier: [MORSURE, 2951, 1], fort: [MORSURE, 2951, 1] }, deux = { dernier: [MORSURE, 2951, 2], fort: [MORSURE, 904, 2] };
  for (const c of [une, deux]) {
    const s = c.dernier[2];
    assert.deepEqual(mordue(issues.faim(c)), [`Ce qui a compté : ta Morsure, quand il restait 5:04 (− ${s} S pour Azur).`]);
    for (const k of ['pression', 'perdue']) assert.deepEqual(mordue(issues[k](c)), [DITE('5:04', s)], `${k} : son heure et ses S, pas ceux de l'autre petite`);
  }
  // la plus forte passe le seuil : c'est elle qui se dit, comme avant
  assert.deepEqual(mordue(issues.perdue({ dernier: [MORSURE, 2951, 1], fort: [MORSURE, 904, 319] })), [DITE('8:29', 319)]);
  // une coupe a pris les derniers S : la petite Morsure n'y est pour rien
  assert.deepEqual(mordue(issues.perdue({ coupes: 1, tuees: 2, utiles: 1, dernier: [COUPE, 2951, 1], fort: [MORSURE, 904, 2] })), []);
});

// son cœur en (74, 60), sur un corps épais ; le flocon 0 sous ton cœur, le 1 au bout de son corps
const perdue = (trames, o = {}) => carte([{ tic: 1 }, ...trames], { cause: 'finDatee', ...o });
test('195 (c) : un geste choisi pour cette partie, et les trois façons ne se redisent pas dessous ; la carte garde le but, les 6 s, une fois', () => {
  const l = perdue([{ tic: FIN }]); assert.equal(l.length, 2); assert.match(l[0], /^Azur mangeait encore sur un flocon, depuis le début\. \S/); assert.equal(l[1], BUT);
  // le but suit le nombre de pas de la règle, après la ligne de tes coupes
  const c = perdue([{ tic: FIN, coups: { coupes: 1, tuees: 2 } }]); assert.deepEqual(c.slice(1), ['Ta coupe a tué 2 cellules d\'Azur, sans rien lui ôter à manger.', BUT]);
});
test('195 (c) : la cause dit déjà les 6 s, ou que tu l\'as eue à ta merci — le but ne se redit pas', () => {
  const dit = { compte: [{ tic: FIN, reste: 0, flocons: 0, merci: [5, F.VO_ASSIEGEE, 5] }], presse: [{ tic: FIN, merci: [4, 0, 0] }], vide: [{ tic: FIN, reste: 0, flocons: 0 }],
    peu: [{ tic: 2200, reste: 0, flocons: 0, merci: [4, F.VO_ASSIEGEE, 4] }, { tic: 2250 }, { tic: FIN }] };
  for (const [k, t] of Object.entries(dit)) { const l = perdue(t); assert.equal(l.length, 1, `${k} : ${l.join(' | ')}`); assert.match(l[0], / 6( s)?( de suite)?\. /, k); }
  const merci = coeur => perdue([{ tic: 2200, reste: 0, flocons: 0, merci: FAIM, evenements: [['coeurAMerci', 0, 2, F.JOUEUR]] }, { tic: 2400, evenements: [['merciLeve', coeur, 2]] }, { tic: FIN }]);
  for (const k of [0, -1]) { const l = merci(k); assert.equal(l.length, 1, l.join(' | ')); assert.match(l[0], /^Azur a été à ta merci, .* Choisis Dévorer ou Épargner/); }
});
test('195 (c) : dévoré par Azur, le geste est de trancher ce qui te presse — le but dessous, sans les trois façons', () => {
  for (const cause of ['plusDeCellule', 'plusDeCoeur']) {
    const l = carte([{ tic: 1 }, { tic: 2200, evenements: [['devore', F.JOUEUR, 2]] }], { cause }); assert.match(l[0], /À la Lame, tranche ce qui le presse\.$/, l.join(' | ')); assert.deepEqual(l.slice(1), [BUT]);
  }
});
test('195 (c) : une carte sans geste garde les trois façons — ton cœur mort sans qu\'Azur l\'ait dévoré, ou une partie dont la trame ne dit rien d\'Azur ; les autres lieux gardent leur ligne', () => {
  for (const cause of ['plusDeCellule', 'plusDeCoeur']) assert.equal(carte([{ tic: 1 }, { tic: 2000 }], { cause }).at(-1), FACONS, cause);
  assert.equal(perdue([{ tic: FIN, coeur: -1 }]).at(-1), FACONS);
  assert.equal(perdue([{ tic: FIN }], { lieu: 'detour' }).at(-1), `Pour gagner : ${POUR_GAGNER.detour}`); assert.equal(perdue([{ tic: FIN }], { lieu: 'lampe' }).at(-1), `Pour gagner : ${POUR_GAGNER.lampe}`);
});
