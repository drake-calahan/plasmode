// Lot T2b-14 (docs/v2/s1/lot-t2b-14.md), point 2 : après une vraie coupe, la ligne du bas ne dit pas « Pas de coupe ». Sur l'image « bras-coupe » de la sortie 23, la carte disait « Bras coupé », le
// panneau « Azur t'a coupé : − 8 S », et la ligne du bas, cinq secondes après, « Pas de coupe : Azur a perdu ce bout de bras. » : c'était sa coupe suivante, annulée. On lisait le contraire au pire
// moment. Pendant dix secondes, elle dit de laquelle elle parle : « Pas d'autre coupe : Azur a perdu ce bout de bras. »
// Mutations : tools/sondes/mutations-t2b14.mjs, A1 à A8.
import './aides/contact-avant-253.mjs';   // (décision 253 a) ses parties se rejouent sur le lieu où elles ont été vues ; à importer en premier
import test from 'node:test';
import assert from 'node:assert/strict';
import { creerRessenti } from '../src/interface/ressenti.js';
import * as TR from '../src/interface/textes/ressenti.js';
import { GENRES_INTENTION as G, SO_NUMERO, SO_SOUCHE, SO_LARGEUR } from '../src/interface/lecteur-trame.js';
import { mesurerLignes } from '../tools/sondes/ecran-t2b14.mjs';
import { relever, decrireManques } from './aides/lexique.mjs';
import { segment } from './aides/eveil-trame.mjs';
import { codeAzur } from './aides/gestes-s1.mjs';
import { CORPS, AZUR, lire } from './aides/signes-206.mjs';

const net = t => (t ?? '').replaceAll('\u00a0', ' '), W = 104, PORTEE = [67, 52], ELLE = [...AZUR, ...segment(68, 52, 80, 52).map(([x, y]) => [x, y, 2])];
const coupe = (n, qui = 2) => ({ type: 'coupe', a1: 1, a2: n, a3: 2 * qui }), tombee = (genre = G.coupeEtrangere, qui = 2) => ({ type: 'annonceTombee', a1: qui, a2: PORTEE[1] * W + PORTEE[0], a3: genre });
/** Une trame ; `etat` : ce que montre la carte à la fin de son annonce : elle a perdu la cellule qui la portait, elle n'est plus assez près, ou rien de tout cela. */
function vue(tic, { evenements = [], etat = '', annonce = false, coups = 0 } = {}) {
  const elle = etat === 'loin' ? ELLE.filter(([x, y]) => x > 67 && !(y === 52 && x < 76) && !(x === 68)) : ELLE;
  const v = lire([], { tic, etrangers: elle, evenements, s1: { coups: [coups, 3 * coups, 0, 0] }, j2: { ...codeAzur(CORPS.length, elle.length), contact: () => 0, intentionsAutres: annonce ? [[2, G.coupeEtrangere, ...PORTEE, -1, tic + 60]] : [] } });
  if (etat === 'perdue' || etat === 'paree') v.proprio[PORTEE[1] * W + PORTEE[0]] = 0; return v;
}
/** Ce que dit la ligne du bas d'une coupe tombée au tic `t`, après ces événements `avant` : `[tic, événements]`. */
function dite(t, etat, avant = [], { r = creerRessenti(), evenements = [tombee()], souches = null } = {}) {
  const jouer = (tic, o) => { const v = vue(tic, o); if (souches !== null) { v.souches.fill(-1); souches.forEach(([n, code], k) => { v.souches[k * SO_LARGEUR + SO_NUMERO] = n; v.souches[k * SO_LARGEUR + SO_SOUCHE] = code; }); } r.trame(v); };
  for (const [tic, e] of avant) jouer(tic, { evenements: e }); jouer(t - 1, { annonce: true }); jouer(t, { etat, evenements, coups: etat === 'paree' ? 1 : 0 });
  return r.annonces().filter(a => /coup|paré/i.test(a.texte)).map(a => { assert.equal(a.presse, true); return net(a.texte); });
}
const PERDUE = 'Pas d\'autre coupe : Azur a perdu ce bout de bras.', LOIN = 'Pas d\'autre coupe : Azur n\'est plus assez près.', SANS = 'Pas d\'autre coupe.';
const AVANT = { perdue: 'Pas de coupe : Azur a perdu ce bout de bras.', '': 'Azur n\'a pas coupé : elle n\'a rien tranché.' };

test('T2b-14 (2) : moins de dix secondes après une vraie coupe d\'Azur, la fin de la suivante parle de la suivante ; elle ne dit plus « Pas de coupe »', () => {
  for (const apres of [2, 49, 99]) { assert.deepEqual(dite(500, 'perdue', [[500 - apres, [coupe(8)]]]), [PERDUE], `${apres} tics après`); assert.deepEqual(dite(500, '', [[500 - apres, [coupe(1)]]]), [SANS]); }
  assert.deepEqual(['perdue', 'loin', ''].map(issue => TR.ligneSansSuite(2, issue)).map(net), [PERDUE, LOIN, SANS]);
  for (const t of [PERDUE, LOIN, SANS]) { const m = relever(t); assert.deepEqual(m, [], decrireManques(t, m)); }
});

test('T2b-14 (2) : dix secondes après, sans coupe avant, ou après une annonce qui n\'a rien pris, les phrases d\'avant', () => {
  for (const [etat, texte] of Object.entries(AVANT)) {
    assert.deepEqual(dite(500, etat), [texte]); assert.deepEqual(dite(500, etat, [[400, [coupe(8)]]]), [texte], 'dix secondes');
    assert.deepEqual(dite(500, etat, [[460, [coupe(0)]]]), [texte], 'elle n\'avait rien pris'); assert.deepEqual(dite(500, etat, [[460, [{ type: 'coupe', a1: 1, a2: 5, a3: 0 }]]]), [texte], 'ta propre Lame');
  }
  // une partie recommencée oublie la coupe d'avant
  const r = creerRessenti(); r.trame(vue(900, { evenements: [coupe(8)] })); assert.deepEqual(dite(500, 'perdue', [], { r }), [AVANT.perdue]);
});

test('T2b-14 (2) : la coupe d\'une rivale ne change pas la fin de celle d\'une autre ; une coupe jouée sans rien prendre, si c\'est la même ; une Morsure et une coupe parée gardent la leur', () => {
  const souches = [[2, 2], [3, 3]]; assert.deepEqual(dite(500, 'perdue', [[460, [coupe(8, 3)]]], { souches }), [AVANT.perdue]);
  assert.deepEqual(dite(500, '', [[460, [coupe(8, 3)]]], { souches, evenements: [tombee(G.coupeEtrangere, 3)] }), ['Pas d\'autre coupe : Carmin n\'est plus assez près.']);
  assert.deepEqual(dite(500, '', [[460, [coupe(8)]]], { evenements: [coupe(0)] }), [SANS]); assert.deepEqual(dite(500, '', [], { evenements: [coupe(0)] }), [AVANT['']]);
  assert.deepEqual(dite(500, 'paree', [[460, [coupe(8)]]]), ['Tu as paré Azur : elle n\'a rien tranché.'], 'elle répond à ton geste ; (244) forme d\'avant : « Coupe d\'Azur parée : … »');
  const r = creerRessenti(); r.trame(vue(460, { evenements: [coupe(8)] })); r.trame(vue(500, { evenements: [tombee(G.morsure)] })); assert.deepEqual(r.annonces().map(a => net(a.texte)).filter(t => /mord/.test(t)), ['Azur n\'a pas mordu : elle n\'a rien mordu.']);
});

test('T2b-14 (2) : la vraie partie de l\'image (Premier contact, graine 2) et une autre : jamais « Pas de coupe » dans les dix secondes d\'une vraie coupe, et la fin de la suivante s\'y dit encore', () => {
  let suivantes = 0; for (const [graine, duree] of [[2, 1400], [13, 1900]]) {
    const r = mesurerLignes('contact:trancher', graine, { duree }); assert.ok(r.prises > 0);
    for (const [t, n] of Object.entries(r.pres)) { assert.match(t, /^Pas d'autre coupe/); suivantes += n; } assert.ok(Object.keys(r.tombees).length > 0);
  }
  assert.ok(suivantes >= 3, `${suivantes}`);
});
