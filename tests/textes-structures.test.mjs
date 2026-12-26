// Essais du module de textes des structures (src/interface/textes/structures.js) : formats des nombres, phrases du
// journal pour chaque genre d'événement (sur des événements publiés par la logique), descriptions, module pur.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { phraseStructure, decrireStructure, decrire, entier, decimal, pourcent, CLASSES } from '../src/interface/textes/structures.js';
import { avancer } from '../src/logique/monde.js';
import { lireStructures, PARAMETRES, TYPES, typeDe } from '../src/logique/structures/index.js';
import { mondeDessin, grain, veine, coeur, passer, poserArete, sceneJeu } from './aides-structures.mjs';

const N = ' ';
const regler = (d, cells, D, Q) => { for (let k = 0; k + 1 < cells.length; k++) poserArete(d, cells[k], cells[k + 1], D, Q); };
const gele = o => { if (o && typeof o === 'object') { Object.freeze(o); for (const v of Object.values(o)) gele(v); } return o; };

test('textes des structures : nombres arrondis à la française', () => {
  assert.equal(entier(2280.4), `2${N}280`); assert.equal(entier(1234567), `1${N}234${N}567`); assert.equal(entier(7), '7');
  assert.equal(decimal(12.46), '12,5'); assert.equal(decimal(40), '40'); assert.equal(decimal(40.04), '40'); assert.equal(decimal(-0.3), '−0,3');
  assert.equal(decimal(1234.56), `1${N}234,6`);
  assert.equal(pourcent(0.314), `31${N}%`); assert.equal(pourcent(1), `100${N}%`);
});

test('textes des structures : une phrase pour chaque genre d\'événement publié par la logique', () => {
  const d = mondeDessin(); grain(d, 10, 12); grain(d, 45, 12); grain(d, 10, 45); grain(d, 45, 45); coeur(d, 10, 12);
  const A = veine(d, [[10, 12], [45, 12]], 40, 1), B = veine(d, [[10, 45], [45, 45]], 40, 3);
  passer(d, 12); regler(d, B, 40, 0.5); passer(d, 14);
  regler(d, A, 0, 0); passer(d, PARAMETRES.sursis[0] + 2); regler(d, A, 40, 1); passer(d, 2);
  const ph = d.evenements.map(e => phraseStructure(gele(e)));
  const trouve = (genre, id) => phraseStructure(d.evenements.find(e => e.genre === genre && (id === undefined || e.id === id)));
  assert.equal(trouve('premier', 'T1'), `premier tronc (T1 : longueur 35, 13${N}% du flux)`);
  assert.equal(trouve('naissance', 'T2'), `nouvelle artère T2 (longueur 35, 38${N}% du flux)`);
  assert.match(trouve('classe', 'T1'), new RegExp(`^le tronc T1 devient une artère \\(\\d+${N}% du flux\\)$`));
  assert.match(trouve('classe', 'T2'), new RegExp(`^l'artère T2 redevient un tronc \\(\\d+${N}% du flux\\)$`));
  assert.match(trouve('retour', 'T1'), new RegExp(`^l'artère T1 réapparaît \\(absente \\d+${N}s\\)$`));
  assert.equal(trouve('reseau'), 'le réseau de veines relie 2 gisements');
  assert.match(phraseStructure(d.evenements.find(e => e.genre === 'premier' && e.structure === 'pont')), /^premier pont \(P1 : longueur 35, sa coupe isolerait 1 gisement\)$/);
  for (const p of ph) assert.ok(p.length > 0 && !/undefined|NaN|null|\d\.\d/.test(p), `phrase propre : « ${p} »`);
  // fin (durée arrondie) et records du cœur et du maillage, sur des événements construits comme ceux de la logique
  assert.equal(phraseStructure({ genre: 'fin', id: 'B2', structure: 'boucle', classe: 'anneau', duree: 41.6, valeurs: {} }), `l'anneau B2 disparaît (durée 42${N}s)`);
  assert.equal(phraseStructure({ genre: 'fin', id: 'F1', structure: 'fragment', classe: 'lambeau', duree: 12, valeurs: { cause: 'reuni' } }), `le fragment F1 disparaît, réuni au corps (durée 12${N}s)`);
  assert.equal(phraseStructure({ genre: 'reseau', valeurs: { mesure: 'dependanceCoeur', niveau: 2, valeur: 0.5 } }), `le cœur n'est plus indispensable (dépendance 50${N}%)`);
  assert.equal(phraseStructure({ genre: 'reseau', valeurs: { mesure: 'dependanceCoeur', niveau: 1, valeur: 0.66 } }), `le réseau se décentralise (dépendance au cœur 66${N}%)`);
  assert.equal(phraseStructure({ genre: 'reseau', valeurs: { mesure: 'maillage', niveau: 2, valeur: 0.1234 } }), `le réseau se maille (maillage 12,3${N}%)`);
  assert.equal(phraseStructure({ genre: 'premier', id: 'B1', structure: 'boucle', classe: 'anneau', valeurs: { aire: 2280, perimetre: 181.24, enferme: 'obstacle' } }),
    `première boucle (B1 : aire 2${N}280, périmètre 181,2, enferme un obstacle, déjà un anneau)`);
  assert.equal(phraseStructure({ genre: 'naissance', id: 'D3', structure: 'delta', classe: 'eventail', valeurs: { gisement: 4, rayons: 6 } }), 'nouvel éventail D3 (gisement 4, 6 rayons)');
  assert.equal(phraseStructure({ genre: 'classe', id: 'PX1', structure: 'plexus', classe: 'amas', valeurs: { avant: 'carrefour', jonctions: 4 } }), 'le plexus PX1 change de forme (carrefour → amas)');
});

test('textes des structures : phrases et descriptions de toute une partie (sans trou ni chiffre à l\'anglaise)', () => {
  const { monde, org, joueur } = sceneJeu({ graine: 7 }), vus = new Set(); let n = 0;
  for (let t = 0; t < 4000; t++) {
    joueur.tic(); avancer(monde);
    for (const e of monde.evenements) if (e.type === 'structure') { const p = phraseStructure(e); n++; vus.add(e.genre + ' ' + e.structure); assert.ok(p.length > 5 && !/undefined|NaN|null|\d\.\d/.test(p), `« ${p} »`); if (e.id) assert.ok(p.includes(e.id), `l'identité dans « ${p} »`); }
    monde.evenements.length = 0;
  }
  assert.ok(n >= 20 && vus.size >= 6, `${n} événements de ${vus.size} sortes`);
  const s = [], nv = lireStructures(monde, org, s); assert.ok(nv >= 3, `${nv} structures visibles`);
  for (let i = 0; i < nv; i++) { const t = decrireStructure(s[i]); assert.ok(t.length > 5 && !/undefined|NaN|null|\d\.\d/.test(t), `${s[i].id} : « ${t} »`); }
});

test('lexique unique (consigne 7) : Charnière, Fourche, Avancée et Fragment, dans les types, les préfixes, les réglages et les noms montrés', () => {
  const noms = TYPES.map(t => t.nom), classes = TYPES.flatMap(t => t.classes);
  for (const ancien of ['articulation', 'steiner', 'front']) assert.ok(!noms.includes(ancien) && !classes.includes(ancien), `plus de type ni de classe « ${ancien} »`);
  assert.deepEqual(['charniere', 'fourche', 'avancee'].map(n => TYPES[typeDe(n)]?.prefixe), ['CH', 'FO', 'AV'], 'préfixes d\'identité');
  assert.deepEqual(['charniere', 'fourche', 'avancee', 'bouture', 'lambeau'].map(c => CLASSES[c]?.[0]), ['charnière', 'fourche', 'avancée', 'fragment', 'fragment'], 'noms montrés');
  for (const [cl, v] of Object.entries(CLASSES)) assert.ok(!/articulation|steiner|front|morceau/i.test(v.join(' ')), `${cl} : « ${v.join(' ')} »`);
  for (const k of Object.keys(PARAMETRES)) assert.ok(!/steiner|front|artic/i.test(k), `réglage ${k}`);
  for (const k of ['fourcheLong', 'fourcheCosMin', 'fourcheCosMax', 'fourcheCosMinBas', 'fourcheCosMaxBas', 'avanceeAge', 'avanceeTaille', 'avanceeTailleBas']) assert.ok(k in PARAMETRES, `réglage ${k}`);
  assert.match(decrire('charniere', 'charniere', { groupes: 3, gisement: 2 }), /^3 groupes de gisements séparés, sur le gisement 2$/);
  // (refondu, décision 189 a : l'écran dit « haut, bas, gauche, droite » depuis la 186 e ; forme d'avant : « cap nord-est »)
  assert.match(decrire('avancee', 'avancee', { taille: 7, rythme: 1.25, cap: 'NE' }), /^7 cellules jeunes, 1,3 par seconde, vers le haut à droite$/);
  assert.equal(decrire('fourche', 'fourche', {}), 'trois branches à environ 120°');
  assert.equal(phraseStructure({ genre: 'naissance', id: 'CH2', structure: 'charniere', classe: 'charniere', valeurs: { groupes: 2, gisement: 0 } }), 'nouvelle charnière CH2 (2 groupes de gisements séparés)');
  assert.equal(phraseStructure({ genre: 'naissance', id: 'AV1', structure: 'avancee', classe: 'avancee', valeurs: { taille: 6, rythme: 2, cap: '' } }), 'nouvelle avancée AV1 (6 cellules jeunes, 2 par seconde)');
  assert.equal(phraseStructure({ genre: 'fin', id: 'FO3', structure: 'fourche', classe: 'fourche', duree: 9, valeurs: {} }), `la fourche FO3 disparaît (durée 9${N}s)`);
});

test('textes des structures : module pur (aucun import, aucun accès au monde)', () => {
  const src = readFileSync(new URL('../src/interface/textes/structures.js', import.meta.url), 'utf8');
  assert.ok(!/^\s*import\s/m.test(src) && !/\bdocument\b|\bwindow\b|\bmonde\b/.test(src.replace(/\/\/.*$/gm, '')), 'ni import, ni DOM, ni monde');
});
