// Sprint S1, lot S1-1d : ce que l'écran dit d'une partie entière (tools/sondes/ecran-s1.mjs) — S1-07, aucun mot du code dans
// les textes rendus sur les trames des six lieux ; S1-06, une seule grandeur de P à Carmin, la perte affichée ; S1-03, chaque
// coup subi a son lieu et sa cause dans les 10 tics (docs/v2/s1/SPEC.md § 5). Les parties sont celles des Scriptés.
import './aides/contact-avant-253.mjs';   // (décision 253 a) ses parties se rejouent sur le lieu où elles ont été vues ; à importer en premier
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { jouerEcran, coupsMuets, INTERDITS, textesDe } from '../tools/sondes/ecran-s1.mjs';

const LIEUX = ['eveil', 'detour', 'contact', 'lampe', 'carmin', 'dedale'], releves = new Map();
const de = (lieu, graine = 1) => { const c = `${lieu}.${graine}`; if (!releves.has(c)) releves.set(c, jouerEcran(lieu, { graine })); return releves.get(c); };

for (const lieu of LIEUX) test(`S1-07 : ${lieu}, graine 1, aucun mot du code dans les textes rendus (bandeau, panneaux, feuilles, bulles, carnet, ressenti, carte de fin)`, () => {
  const r = de(lieu);
  assert.ok(r.trames >= 900 && r.textes >= 300, `${r.trames} trames, ${r.textes} textes`);
  assert.deepEqual(r.interdits, []);
});

test('S1-07 : en portrait (369 × 905), Le détour et Carmin, 1 500 tics : aucun mot du code, aucune addition sans mots', () => {
  for (const lieu of ['detour', 'carmin']) assert.deepEqual(jouerEcran(lieu, { largeur: 369, hauteur: 905, duree: 1500 }).interdits, [], lieu);
});

test('S1-06 : Carmin, graines 1 et 6, à chaque fin de pouls (90 par partie, 180 : plus que les 100 trames du cahier) : bandeau = panneau = champ 49, la perte affichée ; la carte de fin dit la même valeur', () => {
  // (refondu, lot T3-6, décision 256 : La moisson finit à 9:00, une partie n'a plus que 90 pouls ; les 100 trames du cahier se prennent sur deux graines. Forme d'avant : la graine 1 seule, « S.pouls >= 100 »)
  let pouls = 0;
  for (const g of [1, 6]) {
    const S = de('carmin', g).stock; pouls += S.pouls; assert.equal(S.pouls, 90, `graine ${g}`);
    assert.equal(S.egaux, S.pouls); assert.ok(S.pertes > 0); assert.equal(S.pertesDites, S.pertes); assert.equal(S.carte, true);
  }
  assert.ok(pouls >= 100, String(pouls));
});

test('S1-06 : Carmin, graine 6, les petites pertes aussi (46 pouls sur 120 sous 0,5 P, tus avant)', () => {
  const S = de('carmin', 6).stock;
  assert.equal(S.egaux, S.pouls); assert.equal(S.pertesDites, S.pertes);
});

test('S1-03 : chaque coup subi des parties jouées a son lieu et sa cause dans les 10 tics, une séparation sans mort (Premier contact, graines 14 et 45) comprise', () => {
  let coups = 0; const genres = new Set(), petits = [];
  for (const [lieu, g] of [['detour', 1], ['contact', 14], ['contact', 15], ['contact', 45], ['carmin', 1], ['dedale', 1]]) {
    const r = de(lieu, g);
    coups += r.coups.length; for (const c of r.coups) genres.add(c.genre);
    assert.deepEqual(coupsMuets(r), [], `${lieu} ${g}`); for (const p of r.petits) petits.push([lieu, g, p.tic, p.cellules]);
  }
  // forme d'avant : toute part déliée était un coup. La décision 190 (e) tait celles de moins de cinq cellules ; deux dans ces cinq parties, de trois cellules, parties
  // en moins de cinq secondes ; elles restent comptées
  // (refondu, lot T2b-1a, décisions 182 a et 191 a : la Poussée et le cœur changent les parties ; la graine 5 n'a plus de séparation sans mort, la 7 en a une. Forme d'avant : graines 2 et 5,
  // [['contact', 2, 2509, 3], ['contact', 5, 1119, 3]])
  // (refondu, décision 197 a et b, un relevé de parties. Forme d'avant : [['contact', 2, 2539, 3], ['contact', 7, 2699, 3]])
  // (refondu, décision 199 b : l'Appel va droit, les graines 2 et 7 n'ont plus de petite part ; 12 et 17 en ont une. Les graines 14 et 15 ont une grande part séparée deux et huit tics après une
  // petite rupture tue : l'écran n'en disait rien, il la dit. Forme d'avant : graines 2 et 7, [['contact', 2, 2539, 3], ['contact', 7, 2369, 4]])
  // (refondu, lot T2b-9, décision 215 d : une coupe d'Azur se paie, les parties changent. La grande part cachée par une petite rupture tue est aux graines 14 et 45, trouvées en remettant la forme
  // d'avant dans l'écran sur les graines 1 à 60. Forme d'avant : graines 12, 14, 15 et 17, [['contact', 12, 1399, 4], ['contact', 17, 4899, 3]])
  // (refondu, lot T2b-10, décision 224 a : la Lame s'arrête à sa portée, la graine 15 change après 1939. Forme d'avant : ['contact', 15, 5059, 4])
  // (refondu, lot T3-1, décision 230 b : un ordre du cœur ne tombe plus quand sa cible sort du corps, la partie de la graine 15 change après lui. Forme d'avant : ['contact', 15, 5969, 4])
  // (refondu, lot T3-6, décision 267 c : à La moisson, le joueur part à [Récolter], la partie de la graine 1 change et a une petite part. Forme d'avant : les quatre premières)
  // (refondu, lot T3-6, décision 279 a : La moisson obéit comme Premier contact, la partie de la graine 1 change et n'a plus de petite part. Forme d'avant : une cinquième, ['carmin', 1, 4629, 4])
  assert.deepEqual(petits, [['contact', 15, 1939, 4], ['contact', 15, 2869, 3], ['contact', 45, 2299, 4], ['contact', 45, 2699, 3]]);
  assert.ok(coups >= 12, String(coups));
  for (const g of ['delie', 'scalpel', 'fin']) assert.ok(genres.has(g), g);
});

test('S1-07 : la sonde prend chaque mot interdit, là où il est, et laisse « ronde 3 sur 4 »', () => {
  const vus = [], prises = t => INTERDITS.filter(([, re]) => re.test(t)).map(([n]) => n);
  textesDe({ genre: 'lysat', a: ['un', { b: 'deux', nom: 'trois' }] }, t => vus.push(t));
  assert.deepEqual(vus, ['un', 'deux'], 'les codes ne sont pas des textes');
  assert.deepEqual(prises('Fin datée'), ['Fin datée']); assert.deepEqual(prises('Vigilance 8/6'), ['Vigilance n/m']);
  assert.deepEqual(prises('+ 15 − 14 − 0 − 2'), ['addition sans mots']); assert.deepEqual(prises('+ 28 − 24 = + 4'), ['addition sans mots']); assert.deepEqual(prises('Gains de la ronde'), ['ronde sans « sur 4 »']);
  assert.deepEqual(prises('U −15,4 · prix 15,6'), ['U −']); assert.deepEqual(prises('Examen à 12:00 (ronde 4 sur 4)'), []);
});

test('fumée : tools/sondes/ecran-s1.mjs en ligne de commande, une partie courte ; usage refusé', () => {
  const racine = fileURLToPath(new URL('..', import.meta.url)), lancer = (...a) => spawnSync(process.execPath, ['tools/sondes/ecran-s1.mjs', ...a], { cwd: racine, encoding: 'utf8', timeout: 170000 });
  const r = lancer('--lieux', 'eveil', '--joueur', 'seul', '--duree', '300', '--json');
  const l = JSON.parse(r.stdout.trim());
  assert.deepEqual([l.lieu, l.graine, l.joueur, l.muets], ['eveil', 1, 'seul', []]); assert.ok(l.trames >= 290);
  for (const a of [['--lieux', 'noir'], ['--graines', '3-1'], ['--duree']]) assert.equal(lancer(...a).status, 2, a.join(' '));
});
