// PLASMODE v2 — lot T3-6 (docs/v2/s1/lot-t3-6.md), décision 267 : la fin de « La moisson » ne tient plus à six secondes.
//   (1) le cran de départ du joueur se lit au lieu (267 c), et La moisson donne [Récolter] ;
//   (2) La moisson se gagne dans sa dernière minute : 75 P et deux colonies au-dessus de 60 P, ensemble (267 b) ; le lieu d'avant, celui du jugement de 264, reste entier (avant267) ;
//   (3) les phrases disent ces nombres et cette heure, et plus rien de l'ancienne fin.
// La règle de la dernière minute : tests/objectifs-acte2.test.mjs ; l'écran : tests/fin-stock-267.test.mjs et tests/fin-ecran-267.test.mjs. Mutations : tools/sondes/mutations-t36.mjs (K).
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { chargerLieu, verifierLieu } from '../src/logique/lieux/charger.js';
import * as S1 from '../tools/moteurs/lieux-s1.js';
import { BULLES_ACTE_II, LIGNES_ACTE_II, LIGNES_ISSUE, feuilleObjectif } from '../src/interface/textes/acte2.js';
import { POUR_GAGNER, ligneStockFin } from '../src/interface/textes/fins.js';
import { creerCarnetActe1, creerCarnetActe2, dureeOuverture, DUREE_LIGNE } from '../src/interface/carnet.js';
import { EVENEMENTS, creerLecteur } from '../src/interface/lecteur-trame.js';
import { fabriquerTrame } from './aides/fabrique-trame.mjs';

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

// ---------------------------------------------------------------- (4) la Citerne (décision 269 : mesurée sur 4801 à 4900, elle est un des deux chemins du lieu, pas une dépense obligée. Qui presse [Piller] à la fin gagne 83 parties
// sans elle et 82 avec ; qui ne le presse jamais, 60 avec elle et 0 sans)
test('269 : l\'ouverture de La moisson dit les deux chemins, garder tôt ou piller tard ; ailleurs, aucune phrase n\'ordonne une Citerne : le conseil du site mûr et sa bulle disent ce qu\'elle fait, et comment en faire une', () => {
  const lignes = LIGNES_ACTE_II.filter(l => l.id.startsWith('carmin.')).map(l => [l.id, l.texte]), dits = [...lignes, ['bulle', BULLES_ACTE_II.citerne.texte()], ['gagner', POUR_GAGNER.carmin], ...Object.entries(LIGNES_ISSUE.carmin)], ligne = Object.fromEntries(lignes);
  assert.match(ligne['carmin.debut'], /Le P pourrit : garde-le dans une Citerne, ou remplis ton stock à 1:00 avec \[Piller\]\.$/);
  for (const [id, t] of dits.filter(([id, t]) => /Citerne/.test(t) && id !== 'carmin.debut')) assert.doesNotMatch(t, /garde-le|(^|\. )Touche|Bâtis|Voue/, `${id} : ${t}`);
  // (formes d'avant : « Un site mûr offre la Citerne : P perdu ÷ 2 dedans. Touche le site, la carte Citerne, puis [Confirmer]. », « Ce site mûr peut devenir une Citerne : P perdu ÷ 2 dedans. Touche-le, la carte Citerne, puis [Confirmer]. »)
  assert.equal(ligne['carmin.siteMur'], 'Un site mûr peut devenir une Citerne : P perdu ÷ 2 dedans. Pour en faire une : touche-le, la carte Citerne, puis [Confirmer].');
  assert.equal(BULLES_ACTE_II.citerne.texte(), 'Ce site mûr peut devenir une Citerne : P perdu ÷ 2 dedans. Pour en faire une : touche-le, la carte Citerne, puis [Confirmer].');
});

// ---------------------------------------------------------------- (5) le temps de lire l'ouverture (vu sur la vraie page : les 35 mots de La moisson restaient 6 s, et rien ne les redit avant 1:00)
// (refondu, règle du directeur : la durée suit les mots, dans tous les lieux. Forme d'avant, au même lot : 12 s à La moisson, 6 s ailleurs)
test('une ouverture reste le temps de la lire : trois mots par seconde, 6 s au moins, 12 s au plus, dans tous les lieux ; les autres lignes gardent leurs 6 s', () => {
  const trame = (evenements = []) => creerLecteur().lire(fabriquerTrame({ W: 8, H: 8, tic: 0, evenements }));
  const reste = (creer, lieu) => { const c = creer({ lieu }); c.trame(trame(), 0); let k = 0; const l = c.ligne(); while (k < 600 && c.ligne()?.id === l.id) c.avancer(++k / 10); return [l.id, l.texte.split(/\s+/).filter(m => /[\p{L}\p{N}]/u.test(m)).length, k / 10]; };
  // (décision 276 c : « Pendant la dernière minute » pour « Dès 1:00 », 37 mots au lieu de 35, 12 s toujours)
  assert.deepEqual([...['detour', 'contact', 'lampe'].map(l => reste(creerCarnetActe1, l)), ...['dedale', 'carmin'].map(l => reste(creerCarnetActe2, l))],
    [['detour.debut', 16, 6], ['contact.debut', 27, 9], ['lampe.debut', 15, 6], ['dedale.debut', 18, 6], ['carmin.debut', 37, 12]]);
  assert.deepEqual([dureeOuverture('Un'), dureeOuverture(Array(19).fill('mot').join(' ')), dureeOuverture(Array(60).fill('mot').join(' ')), dureeOuverture('un : deux ' + Array(16).fill('mot').join(' '))], [DUREE_LIGNE, 7, 12, 6]);
  // la suivante attend qu'elle finisse, et part à cet instant, même si l'image d'après vient tard ; elle, 6 s, ses 22 mots compris
  const c = creerCarnetActe2({ lieu: 'carmin' }); c.trame(trame([{ type: EVENEMENTS.gisementAtteint, a1: 7, a2: 1, a3: 0 }]), 0, { notions: ['retenue'] }); c.avancer(23.9);
  assert.deepEqual(c.historique.slice(0, 3).map(h => [h.id, h.debut]), [['carmin.debut', 0], ['carmin.colonie.aparte', 12], ['carmin.colonie.conseil', 18]]); assert.equal(c.ligne().id, 'carmin.colonie.conseil'); c.avancer(24); assert.equal(c.ligne(), null);
});

// ---------------------------------------------------------------- (6) l'Objectif touché redit l'ouverture (vu sur la vraie page : sa fiche disait encore « À la fin : un stock d'au moins 75 dans ton corps », ce qui est faux depuis 267 b)
test('267 (b) : l\'Objectif touché dit la règle de La moisson, celle de son ouverture, et plus « À la fin »', () => {
  const debut = LIGNES_ACTE_II.find(l => l.id === 'carmin.debut').texte, f = feuilleObjectif({ type: 7, progres: 480, seuil: 75, reste: 3000 });
  assert.equal(f.pourquoi[0], debut); assert.doesNotMatch(f.pourquoi.join(' '), /À la fin/); assert.equal(f.pourquoi.length, 2);
  // (vu sur la vraie page, à 0:26, sans une colonie prise : « Avancement 56 % », quand la barre du panneau en montrait 12. L'avancement compte pour moitié les colonies que personne n'a entamées ; le panneau dit déjà ce qui manque)
  assert.deepEqual(f.vu, ['Amasser un stock']); assert.deepEqual(feuilleObjectif({ type: 11, progres: 480, seuil: 20 }).vu.at(-1), 'Avancement 48 %');
  // la phrase est celle de La moisson : aucun autre lieu n'a un objectif de stock
  assert.deepEqual(readdirSync(new URL('../src/logique/lieux/', import.meta.url)).filter(n => n.endsWith('.json')).filter(n => lire(n.slice(0, -5)).objectif?.type === 'stock'), ['carmin.json']);
});
