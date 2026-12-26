// Décision 194 (d) du J3 (cahier § 0.76), les points b et 172 (d) : à Premier contact, la carte de fin nomme la coupe qui a pris à Azur ses derniers S avant ses 6 s
// sans flocon ; et, gagnée ou perdue, elle dit combien de cellules tes coupes ont tuées, combien de coupes lui ont ôté de quoi manger, et la plus forte.
// La décision dit « sinon la plus forte ». La mesure la contredit en partie : la même partie rejouée sans la coupe la plus forte, quand ce n'est pas elle qui a pris
// les derniers S, passe à ta merci aussi tôt deux fois sur neuf (trancher, graines 4 et 9 ; tools/sondes/coups-194.mjs --compter) ; sans celle des derniers S,
// jamais (dix fois sur dix). La plus forte se dit donc comme un fait, avec ce qu'elle a pris, et plus jamais « Ce qui a compté ».
import test from 'node:test';
import assert from 'node:assert/strict';
import * as F from '../src/logique/trame-format.js';
import { carte, FAIM, PRESSION } from './aides/carte-194.mjs';

const COUPE = F.GENRES_COUP.coupe, MORSURE = F.GENRES_COUP.morsure;
const VOIE = 'Azur est restée 6 s sans flocon : à ta merci, tu l\'as épargnée.', SANS = 'Ce qui a compté : tu tenais 2 flocons, et Azur ne mangeait plus sur aucun.';
/** Une victoire par la faim dont la règle a relevé `coups`. */
const gagnee = coups => carte([{ tic: 3000, coups }, { tic: 3060, reste: 0, flocons: 0, merci: FAIM, coups }]);
/** Ce que la carte dit de tes coupes, et rien d'autre. */
const desCoupes = coups => { const l = gagnee(coups); assert.equal(l[0], VOIE); assert.match(l[1], /^Ce qui a compté/); assert.ok(l.length <= 3); return l[2] ?? null; };

test('194 (d) b : la coupe qui a pris ses derniers S est « ce qui a compté » ; la plus forte, quand ce n\'est pas elle, se dit sans l\'être', () => {
  const l = gagnee({ coupes: 3, tuees: 11, utiles: 2, dernier: [COUPE, 2990, 98], fort: [COUPE, 1372, 507] });
  assert.equal(l[1], 'Ce qui a compté : ta coupe, quand il restait 5:01 (− 98 S pour Azur).');
  assert.equal(l[2], 'Tes 3 coupes ont tué 11 cellules d\'Azur. 2 lui ont ôté de quoi manger, la plus forte quand il restait 7:42 (− 507 S).');
  // forme d'avant (194 d, 167 b ; 163 j) : « Ce qui a compté : ta coupe de 2:17 (− 507 S pour Azur). »
  const f = gagnee({ coupes: 3, tuees: 11, utiles: 2, fort: [COUPE, 1372, 507] });
  assert.deepEqual(f, [VOIE, SANS, 'Tes 3 coupes ont tué 11 cellules d\'Azur. 2 lui ont ôté de quoi manger, la plus forte quand il restait 7:42 (− 507 S).']);
  // une Morsure aussi
  assert.equal(gagnee({ dernier: [MORSURE, 2990, 98], fort: [MORSURE, 2990, 98] })[1], 'Ce qui a compté : ta Morsure, quand il restait 5:01 (− 98 S pour Azur).');
  assert.deepEqual(gagnee({ fort: [MORSURE, 904, 319] }), [VOIE, SANS, 'Ta Morsure, quand il restait 8:29, lui a ôté de quoi manger (− 319 S).']);
});

// Rejouée à la sonde de vérité (tools/sondes/verite-194.mjs), une merci se mène parfois au bout par un pas de pression et cinq de faim (vivres, graine 245) : « Azur est restée 6 s
// sans flocon » y était faux. La règle compte elle-même les pas de faim (champ 47, VO_FAIMS). (Première forme, jamais livrée : la trame d'avant le pas disait si elle mangeait ; 3
// victoires sur 219 y lisaient « ou le cœur pressé » d'une faim entière, son dernier flocon vidé au tic même du pas : trancher 236 et 264, assaut 291.)
test('194, point 4 : sa merci menée au bout par la faim et par la pression dit les deux ; la carte ne dit pas lequel a compté, et ce que tes coups ont pris reste un fait', () => {
  // elle mange encore à la trame d'avant chaque pas, et n'a plus rien à celle du pas : ni l'une ni l'autre ne dit ce que la règle a compté
  const coups = { dernier: [MORSURE, 2951, 2], fort: [MORSURE, 2941, 2] };
  const pas = faims => faims.flatMap((f, k) => { const t = 2941 + 10 * k, n = faims.slice(0, k + 1).reduce((a, b) => a + b, 0); return [{ tic: t - 1, reste: 2, flocons: 1, merci: [k, 0, n - f], coups }, { tic: t, reste: 0, flocons: 0, merci: [k + 1, F.VO_ASSIEGEE, n], coups }]; });
  const MELEE = c => `Azur est restée 6 s sans flocon ou le cœur pressé : à ta merci, tu l'as ${c}.`, PRESSEE = 'Tu as pressé le cœur d\'Azur 6 s : à ta merci, tu l\'as épargnée.';
  // (refondu, décision 195 b : à moins de 3 S, la Morsure dite est celle qui a pris ses derniers S, à 4:55. Forme d'avant : la plus forte, « Ta Morsure de 4:54 … (− 2 S). »)
  assert.deepEqual(carte(pas([1, 0, 0, 0, 1, 1])), [MELEE('épargnée'), 'Ta Morsure, quand il restait 5:04, lui a ôté de quoi manger (− 2 S).']);
  assert.equal(carte(pas([0, 1, 1, 1, 1, 1]), { choix: 'devoree' })[0], MELEE('dévorée')); assert.equal(carte(pas([1, 1, 1, 1, 1, 0]))[0], MELEE('épargnée'));
  assert.deepEqual(carte(pas([1, 1, 1, 1, 1, 1])).slice(0, 2), [VOIE, 'Ce qui a compté : ta Morsure, quand il restait 5:04 (− 2 S pour Azur).']);
  assert.equal(carte(pas([0, 0, 0, 0, 0, 0]))[0], PRESSEE);
  // une page qui n'a vu que la dernière trame en sait autant
  assert.equal(carte(pas([0, 1, 1, 1, 1, 1]).slice(-1))[0], MELEE('épargnée')); assert.equal(carte(pas([1, 1, 1, 1, 1, 1]).slice(-1))[0], VOIE);
  // un compte tombé repart : la faim d'avant ne s'y ajoute pas
  assert.equal(carte([{ tic: 2901, reste: 0, flocons: 0, merci: [1, F.VO_ASSIEGEE, 1] }, { tic: 2911, merci: [0, 0, 0] }, ...pas([0, 0, 0, 0, 0, 0])])[0], PRESSEE);
  // un compte qui courait dans une sauvegarde d'avant ce relevé : la trame du pas, comme avant
  assert.equal(carte([{ tic: 3000, reste: 0, flocons: 0, merci: [6, F.VO_ASSIEGEE] }])[0], VOIE); assert.equal(carte([{ tic: 3000, merci: [6, 0] }])[0], PRESSEE);
});

test('172 (d) : la carte dit ce que tes coupes ont tué, et si elles lui ont ôté de quoi manger', () => {
  assert.equal(desCoupes({}), null, 'aucune coupe : rien à en dire');
  assert.equal(desCoupes({ coupes: 1 }), 'Ta coupe n\'a tué aucune cellule d\'Azur.');
  assert.equal(desCoupes({ coupes: 2 }), 'Tes 2 coupes n\'ont tué aucune cellule d\'Azur.');
  assert.equal(desCoupes({ coupes: 1, tuees: 1 }), 'Ta coupe a tué 1 cellule d\'Azur, sans rien lui ôter à manger.');
  assert.equal(desCoupes({ coupes: 4, tuees: 12 }), 'Tes 4 coupes ont tué 12 cellules d\'Azur, sans rien lui ôter à manger.');
  assert.equal(desCoupes({ coupes: 1, tuees: 5, utiles: 1, fort: [COUPE, 2280, 271] }), 'Ta coupe, quand il restait 6:12, a tué 5 cellules d\'Azur et lui a ôté de quoi manger (− 271 S).');
  assert.equal(desCoupes({ coupes: 4, tuees: 12, utiles: 1, fort: [COUPE, 2280, 271] }), 'Tes 4 coupes ont tué 12 cellules d\'Azur. Une seule lui a ôté de quoi manger, quand il restait 6:12 (− 271 S).');
  assert.equal(desCoupes({ coupes: 2, tuees: 12, utiles: 2, fort: [COUPE, 2280, 271] }), 'Tes 2 coupes ont tué 12 cellules d\'Azur. Toutes lui ont ôté de quoi manger, la plus forte quand il restait 6:12 (− 271 S).');
});

test('172 (d) : la coupe que « ce qui a compté » nomme déjà ne se dit pas deux fois', () => {
  const u = { dernier: [COUPE, 2990, 98], fort: [COUPE, 2990, 98] };
  assert.equal(desCoupes({ coupes: 1, tuees: 5, utiles: 1, ...u }), 'Ta coupe a tué 5 cellules d\'Azur.');
  assert.equal(desCoupes({ coupes: 4, tuees: 12, utiles: 1, ...u }), 'Tes 4 coupes ont tué 12 cellules d\'Azur. Une seule lui a ôté de quoi manger.');
  assert.equal(desCoupes({ coupes: 4, tuees: 12, utiles: 3, ...u }), 'Tes 4 coupes ont tué 12 cellules d\'Azur. 3 lui ont ôté de quoi manger.');
  const m = { dernier: [MORSURE, 2990, 98], fort: [MORSURE, 2990, 98] };
  assert.equal(desCoupes(m), null, 'la Morsure est déjà nommée');
  assert.equal(desCoupes({ coupes: 2, tuees: 3, ...m }), 'Tes 2 coupes ont tué 3 cellules d\'Azur, sans rien lui ôter à manger.');
});

test('172 (d) : quand une Morsure a pris plus que toute coupe, la carte ne lui prête pas l\'heure d\'une coupe', () => {
  const m = { fort: [MORSURE, 904, 319] };
  assert.equal(desCoupes({ coupes: 4, tuees: 12, utiles: 1, ...m }), 'Tes 4 coupes ont tué 12 cellules d\'Azur. Une seule lui a ôté de quoi manger. Ta Morsure, quand il restait 8:29, aussi (− 319 S).');
  assert.equal(desCoupes({ coupes: 4, tuees: 12, ...m }), 'Tes 4 coupes ont tué 12 cellules d\'Azur, sans rien lui ôter à manger. Ta Morsure, quand il restait 8:29, lui a ôté de quoi manger (− 319 S).');
  assert.equal(desCoupes({ coupes: 1, tuees: 5, utiles: 1, ...m }), 'Ta coupe a tué 5 cellules d\'Azur et lui a ôté de quoi manger. Ta Morsure, quand il restait 8:29, aussi (− 319 S).');
});

test('172 (d) : une partie reprise d\'une sauvegarde d\'avant ne sait pas combien de coupes : la carte n\'en compte aucune, et dit la plus forte depuis', () => {
  assert.equal(desCoupes({ coupes: -1 }), null);
  assert.equal(desCoupes({ coupes: -1, utiles: 2, fort: [COUPE, 2280, 271] }), 'Ta coupe, quand il restait 6:12, lui a ôté de quoi manger (− 271 S).');
});

test('172 (d) : la ligne de tes coupes se dit aussi d\'une partie perdue, ou gagnée en pressant son cœur ; jamais ailleurs qu\'à Premier contact', () => {
  const coups = { coupes: 4, tuees: 12, utiles: 1, fort: [COUPE, 2280, 271] }, dite = 'Tes 4 coupes ont tué 12 cellules d\'Azur. Une seule lui a ôté de quoi manger, quand il restait 6:12 (− 271 S).';
  const trames = [{ tic: 3000, coups }, { tic: 5999, coups }];
  for (const cause of ['finDatee', 'plusDeCellule', 'plusDeCoeur']) assert.equal(carte(trames, { cause }).filter(l => l === dite).length, 1, cause);
  assert.deepEqual(carte([{ tic: 3000, coups }, { tic: 3060, merci: PRESSION, coups }]), ['Tu as pressé le cœur d\'Azur 6 s : à ta merci, tu l\'as épargnée.', dite]);
  for (const cause of ['objectif', 'finDatee']) assert.ok(!carte(trames, { cause, lieu: 'detour' }).includes(dite), cause);
  // une partie recommencée repart de rien
  assert.ok(!carte([...trames, { tic: 10 }], { cause: 'finDatee' }).some(l => /coupe a |coupes ont/.test(l)));
});
