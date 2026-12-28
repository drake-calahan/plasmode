// PLASMODE v2 — lot T3-6 (docs/v2/s1/lot-t3-6.md), décision 267 : la fin de « La moisson » ne tient plus à six secondes.
//   (1) le cran de départ du joueur se lit au lieu (267 c), et La moisson donne [Récolter] ;
//   (2) La moisson se gagne dans sa dernière minute : 75 P et deux colonies au-dessus de 60 P, ensemble (267 b) ; le lieu d'avant, celui du jugement de 264, reste entier (avant267) ;
//   (3) les phrases disent ces nombres et cette heure, et plus rien de l'ancienne fin.
// La règle de la dernière minute : tests/objectifs-acte2.test.mjs ; l'écran : tests/fin-stock-267.test.mjs et tests/fin-ecran-267.test.mjs. Mutations : tools/sondes/mutations-t36.mjs (K).
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { chargerLieu, verifierLieu } from '../src/logique/lieux/charger.js';
import * as S1 from '../tools/moteurs/lieux-s1.js';
import { AIDE_GESTES_ACTE_II, BULLES_ACTE_II, LIGNES_ACTE_II, LIGNES_ISSUE } from '../src/interface/textes/acte2.js';
import { POUR_GAGNER, ligneStockFin } from '../src/interface/textes/fins.js';

const lire = nom => JSON.parse(readFileSync(new URL(`../src/logique/lieux/${nom}.json`, import.meta.url), 'utf8')), avec = plus => ({ ...lire('carmin'), ...plus });

// ---------------------------------------------------------------- (1) le cran de départ
test('267 (c) : le cran de départ du joueur sur toute colonie se lit au lieu ; sans la donnée, [Piller], comme avant ; celui de la rivale n\'en dépend pas', () => {
  const crans = d => { const m = chargerLieu(d, { graine: 1 }); return [1, 2].map(o => [...new Set(m.organismes[o].retenue)]); };
  const nu = lire('carmin'); delete nu.retenueDepart; assert.equal(nu.rivales[0].retenue, 1, 'Carmin, elle, a le sien : [Récolter]'); assert.deepEqual(crans(nu), [[2], [1]]);
  for (const v of [0, 1, 2]) assert.deepEqual(crans(avec({ retenueDepart: v })), [[v], [1]]);
  for (const v of [3, -1, true, '1', null]) assert.throws(() => verifierLieu(avec({ retenueDepart: v })), /lieu : retenueDepart/, JSON.stringify(v));
  assert.throws(() => verifierLieu({ ...lire('detour'), retenueDepart: 1 }), /lieu : retenueDepart/, 'sans colonie, la donnée ne veut rien dire');
});
test('267 (c) : à La moisson, le joueur part à [Récolter] : un réglage qu\'il n\'a pas choisi ne le fait pas perdre', () => { assert.equal(lire('carmin').retenueDepart, 1); });

// ---------------------------------------------------------------- (2) la dernière minute
test('267 (b) : La moisson se gagne entre 1:00 et 0:00, dès que 75 P et ses deux colonies au-dessus de 60 P y sont ensemble', () => {
  const d = lire('carmin'); assert.deepEqual(d.objectif, { type: 'stock', k: 1, quantite: 75, colonies: 60, ouvre: 4800, a: 5400 }); assert.equal(d.fin, 5410); assert.equal(verifierLieu(d), true);
});
test('267 : avant267 rend le lieu jugé en 264, à l\'octet ; les autres lieux passent tels quels ; avant263 rend toujours le sien', () => {
  const sceau = d => createHash('sha256').update(JSON.stringify(d)).digest('hex').slice(0, 16); assert.equal(sceau(S1.avant267(lire('carmin'))), '4f068a3057e6dd65', 'le carmin.json de la tête bbc6e4d3, clés dans l\'ordre');
  assert.equal(sceau(S1.avant263(lire('carmin'))), '27eeef12d3f7f181'); const c = lire('contact'); assert.equal(S1.avant267(c), c);
});

// ---------------------------------------------------------------- (3) les phrases
test('267 : les phrases du lieu disent ses nombres et 1:00 ; plus rien de 90 P, ni des 30 dernières secondes', () => {
  const { quantite, colonies, ouvre, a } = lire('carmin').objectif, heure = `${Math.floor((a - ouvre) / 600)}:00`, debut = LIGNES_ACTE_II.find(l => l.id === 'carmin.debut').texte; assert.equal(heure, '1:00');
  const dites = [...LIGNES_ACTE_II.filter(l => l.id.startsWith('carmin.')).map(l => l.texte), ...Object.values(LIGNES_ISSUE.carmin), POUR_GAGNER.carmin, ligneStockFin(12)]; assert.ok(dites.length >= 12);
  for (const t of dites) assert.doesNotMatch(t, /90 P|sur 90|30 dernières|100 P|ronde|—|–/, t);
  for (const t of [debut, POUR_GAGNER.carmin]) for (const mot of [`${quantite} P`, `${colonies} P`, '2 colonies', heure, 'en même temps', '[Piller]']) assert.ok(t.includes(mot), `« ${t} » dit ${mot}`);
  // (gagnée, la partie s'arrête à cet instant : « à 0:00 » serait faux)
  assert.ok(LIGNES_ISSUE.carmin.objectif.includes(`${quantite} P`) && !LIGNES_ISSUE.carmin.objectif.includes('0:00'));
});

// ---------------------------------------------------------------- (4) la Citerne (décision 269 : qui n'en construit jamais gagne autant, 83 parties contre 82 ; l'écran n'ordonne pas une dépense qui ne rapporte rien)
test('269 : aucune phrase de La moisson n\'ordonne une Citerne, ni l\'ouverture, ni le conseil du site mûr, ni sa bulle ; ce qu\'elle fait se dit encore', () => {
  const lignes = LIGNES_ACTE_II.filter(l => l.id.startsWith('carmin.')).map(l => [l.id, l.texte]), dits = [...lignes, ['bulle', BULLES_ACTE_II.citerne.texte()], ['gagner', POUR_GAGNER.carmin], ...Object.entries(LIGNES_ISSUE.carmin)];
  for (const [id, t] of dits.filter(([, t]) => /Citerne/.test(t))) assert.doesNotMatch(t, /garde-le|Touche|Bâtis|Fais|Voue|\[Confirmer\]/, `${id} : ${t}`);
  // (formes d'avant : « Un site mûr offre la Citerne : P perdu ÷ 2 dedans. Touche le site, la carte Citerne, puis [Confirmer]. », « Ce site mûr peut devenir une Citerne : P perdu ÷ 2 dedans. Touche-le, la carte Citerne, puis [Confirmer]. »)
  assert.equal(Object.fromEntries(lignes)['carmin.siteMur'], 'Un site mûr peut devenir une Citerne : P perdu ÷ 2 dedans.'); assert.equal(BULLES_ACTE_II.citerne.texte(), 'Ce site mûr peut devenir une Citerne : P perdu ÷ 2 dedans.');
  assert.match(AIDE_GESTES_ACTE_II.citerne, /Touche un site mûr de ton corps/, 'et l\'aide dit toujours comment en faire un organe');
});
