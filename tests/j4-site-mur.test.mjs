// PLASMODE v2 — l'événement siteMur en base 16 (cahier du J4, § 0.5, décision 2 ; § 3.2 ; lot L11, tâche 1a, avant le
// premier vœu Œil, vocation 7). a2 = c1 + 16·c2 + 256·c3 (trois codes de vocation, 0 : pas de carte).
// Forme d'avant (lot E4 du J3, src/logique/organes/sites-organe.js l. 268 à 61ab479) : « cartes: S[b + S_CARTE] + 8 *
// S[b + S_CARTE + 1] + 64 * S[b + S_CARTE + 2] », décodée par carnet.js (lot L2-5, décision 119 b) en « [a2 & 7, (a2 >> 3)
// & 7, (a2 >> 6) & 7] » : la base 8 casse dès la vocation 8 (8 + 8·0 = 0 + 8·1).
//   (1) coderCartesSiteMur et decoderCartesSiteMur (trame-format.js) se répondent sur toutes les vocations 0 à 13 (les
//       codes VOCATIONS_SITE du § 3.4, 7 à 13 compris), et le code vaut c1 + 16·c2 + 256·c3 ;
//   (2) l'événement siteMur publié par majSitesOrgane porte ses cartes en base 16 ;
//   (3) le carnet (cartesSiteMur) lit la base 16, une vocation ≥ 8 comprise.
// Mutations qui doivent faire échouer cet essai (tools/sondes/mutations-l11-1a.mjs) : le codeur rendu à la base 8 ; le
// décodeur rendu à la base 8.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as F from '../src/logique/trame-format.js';
import { sceneDisqueNourri } from '../src/logique/scenes.js';
import { majSitesOrgane, fabriquerSite, poserScore, lireSite, ETATS_SITE, VOCATIONS } from '../src/logique/organes/sites-organe.js';
import { tauxPerteCiterne } from '../src/logique/organes/organes.js';
import { cartesSiteMur } from '../src/interface/carnet.js';

test('décision 2 du J4 : siteMur en base 16, codeur et décodeur sur les vocations 0 à 13 (a2 = c1 + 16·c2 + 256·c3)', () => {
  let n = 0;
  for (let c1 = 0; c1 <= 13; c1++) for (let c2 = 0; c2 <= 13; c2++) for (let c3 = 0; c3 <= 13; c3++) {
    const a2 = F.coderCartesSiteMur(c1, c2, c3);
    assert.equal(a2, c1 + 16 * c2 + 256 * c3, `${c1}, ${c2}, ${c3}`);
    assert.deepEqual(F.decoderCartesSiteMur(a2), [c1, c2, c3], `${c1}, ${c2}, ${c3} : décodé`);
    n++;
  }
  assert.equal(n, 14 ** 3);
  // la forme d'avant (base 8) confondait la vocation 8 seule et la vocation 1 en deuxième carte
  assert.equal(8 + 8 * 0 + 64 * 0, 0 + 8 * 1 + 64 * 0, 'base 8 : (8, 0, 0) et (0, 1, 0) ont le même code');
  assert.notEqual(F.coderCartesSiteMur(8, 0, 0), F.coderCartesSiteMur(0, 1, 0), 'base 16 : deux codes distincts');
  assert.deepEqual(F.decoderCartesSiteMur(F.coderCartesSiteMur(13, 7, 12)), [13, 7, 12]);
});

test('décision 2 du J4 : l\'événement siteMur publié porte ses cartes en base 16', () => {
  const { monde, org } = sceneDisqueNourri({ graine: 3, cellules: 200, acte: 2, nutriments: 2, regles: { appels: { tauxPerte: tauxPerteCiterne } } });
  const coeurs = new Set(org.etat.coeurs.map(h => h.cellule)), cellules = [];
  for (let a = 0; a < org.n && cellules.length < 10; a++) if (!coeurs.has(org.liste[a])) cellules.push(org.liste[a]);
  // (un delta : Bouche, Jardin, Citerne éligibles, dont Bouche et Citerne ouvertes à l'acte II, deux cartes ; forme d'avant :
  // « type: F.TYPES_STRUCTURE.fourche », Relais et Citerne éligibles, la Citerne seule ouverte, une carte)
  const s = fabriquerSite(monde, org, { type: F.TYPES_STRUCTURE.delta, cellules, maturite: 9 });
  // tous les scores à 0,6 : la vocation la mieux notée de chaque carte n'importe pas, seul leur codage compte
  const n = monde.evenements.length;
  for (const nom of ['src', 'pont', 'flux', 'moy', 'enc', 'con', 'loin']) poserScore(org, s, nom, 0.6);
  majSitesOrgane(monde, org);
  const site = lireSite(org, s);
  assert.equal(site.etat, ETATS_SITE.mur);
  const codes = site.cartes.map(nom => VOCATIONS[nom]);
  assert.ok(codes.length >= 2, `au moins deux cartes (${site.cartes})`);
  while (codes.length < 3) codes.push(0);
  const mur = monde.evenements.slice(n).filter(e => e.type === 'siteMur');
  assert.equal(mur.length, 1);
  assert.equal(mur[0].cartes, codes[0] + 16 * codes[1] + 256 * codes[2], `cartes ${site.cartes} (${codes}) : ${mur[0].cartes}`);
});

test('décision 2 du J4 : le carnet lit les cartes d\'un siteMur en base 16, une vocation ≥ 8 comprise', () => {
  const V = F.VOCATIONS_SITE;
  assert.deepEqual(cartesSiteMur(F.coderCartesSiteMur(V.bouche, V.jardin, V.enclos)), ['bouche', 'jardin', 'enclos']);
  assert.deepEqual(cartesSiteMur(F.coderCartesSiteMur(V.citerne, 0, V.relais)), ['citerne', 'relais']);
  // 3 + 16·4 = 67 : en base 8, (3, 0, 1), Relais et Citerne ; en base 16, Relais et Bouche
  assert.deepEqual(cartesSiteMur(F.coderCartesSiteMur(V.relais, V.bouche, 0)), ['relais', 'bouche']);
  // une vocation de code 8 ou plus (les vocations du J4 viennent avec leurs lots, § 3.4) se décode sans déborder sur la
  // carte suivante ; le carnet ne nomme que les vocations connues
  assert.deepEqual(F.decoderCartesSiteMur(F.coderCartesSiteMur(V.citerne, 9, V.enclos)), [V.citerne, 9, V.enclos]);
  assert.deepEqual(cartesSiteMur(F.coderCartesSiteMur(V.citerne, 9, V.enclos)), ['citerne', 'enclos']);
  assert.deepEqual(cartesSiteMur(0), []);
});
