// Lot T2b-12, point 4 (docs/v2/s1/lot-t2b-12.md), vu sur la vraie page : après une Poussée, « Trésor plein : dépense-le » restait à côté de « Trésor baisse à 9 / 15 S ». L'alerte lisait le compte du dernier
// pouls (champ 49), la ligne du Trésor la trame. Deux lignes du même panneau ne se contredisent jamais : l'alerte lit ce que la ligne écrit.
import test from 'node:test';
import assert from 'node:assert/strict';
import { modeleHud, disposition } from '../src/interface/hud.js';
import { creerCamera, redimensionner, poserBoite } from '../src/interface/camera.js';
import { BP_PLEIN } from '../src/logique/trame-format.js';
import { descriptionEveil } from './aides/eveil-trame.mjs';
import { vueDe } from './aides/viser-163.mjs';
import { CORPS } from './aides/ordres-s2c1.mjs';
import * as F from '../src/interface/lecteur-trame.js';
import { creerRessenti } from '../src/interface/ressenti.js';
import { corpsSur, GISEMENTS, jouer, net, pouls, vueDe as vueDuPouls } from './aides/gain-194.mjs';

const E = await import('../tools/sondes/panneau-t2b12.mjs');
function economie(tresor, pouls, sens = 0, repu = 0) {
  const d = disposition(823, 707, { j2: true, u1: true }), camera = creerCamera({ largeur: 104, hauteur: 104, j2: true }); redimensionner(camera, 823, 707, d.marges); poserBoite(camera, { cx: 52, cy: 52, rayon: 50 });
  const vue = vueDe(descriptionEveil({ corps: CORPS, epingles: [{ numero: 3, x: 60, y: 40, t0: 100 }], jetons: { libres: 1 }, coeurs: [{ x: 52, y: 52, tresor: [tresor, 0, 0], plafond: [15, 0, 0], repu: repu }], gisements: [], taches: [], tic: 300 })); vue.budget[BP_PLEIN] = pouls;
  return modeleHud({ vue, etat: { jalons: [] }, camera, disposition: d, notions: ['poussee', 'deplacerCoeur'], gain: { tresor: sens, texte: '', ton: 'etat' } }).bandeau.economie;
}

test('T2b-12, 4 : « Trésor plein : dépense-le » ne se dit qu\'à côté d\'un Trésor écrit plein, à la trame même ; et toujours depuis deux pouls', () => {
  const nu = t => t.replaceAll('\u00a0', ' ');
  for (const [tresor, pouls, sens, dit, ligne] of [[15, 3, 0, true, 'Trésor 15 / 15 S'], [14.6, 2, 0, true, 'Trésor 15 / 15 S'], [15, 1, 0, false, 'Trésor 15 / 15 S'], [14.4, 3, 2, false, 'Trésor baisse à 14 / 15 S'], [9, 5, 2, false, 'Trésor baisse à 9 / 15 S'], [4, 5, 0, false, 'Trésor 4 / 15 S']]) {
    const e = economie(tresor, pouls, sens); assert.equal(nu(e.tresor), ligne); assert.equal(e.plein !== null, dit, `${ligne}, plein depuis ${pouls} pouls : ${e.plein}`);
  }
});

// une trame seulement, celle où la Poussée se paie : la règle lit le Trésor avant le paiement. Mais une pause posée là la gardait
test('T2b-12, 4 : « Cœur repu » ne se dit pas à côté d\'un Trésor sous neuf dixièmes, même quand la trame le porte encore ; à quatorze sur quinze, il l\'est', () => {
  for (const [tresor, dit] of [[15, true], [14, true], [13.4, false], [4, false]]) assert.equal(economie(tresor, 0, 0, 1).puces.repu, dit, `Trésor à ${tresor} sur 15`);
});

test('T2b-12, 4 : une partie du Détour, un joueur qui suit l\'alerte et donne sa Poussée : à aucune trame elle ne contredit la ligne du Trésor', () => {
  const r = E.mesurer('detour+pousse', 1, null, 2000); assert.ok(r.poussees >= 1 && r.plein > 50, `témoin : ${JSON.stringify(r)}`); assert.equal(r.pleinSous, 0, `« Trésor plein » à côté d'un Trésor écrit moins plein : ${r.pleinSous} trames`);
});

// (relevé du point 4, docs/v2/s1/releves/t2b12-panneau.jsonl : une partie sur cinq) la cause de la baisse se choisit une fois par pouls, et « Flocon riche coupé de toi » restait jusqu'à onze secondes après que
// le bras y était revenu, le corps délié parti de la même colonne et « Reste relié » écrit à côté
test('T2b-12, 4 : « coupé de toi », « perdu », « vide » et « Fragment coupé de toi » s\'en vont à la trame où ce n\'est plus vrai, du panneau et de sa feuille ; tant que c\'est vrai, ils restent', () => {
  const D = pouls({ flocons: { 0: 14, 1: 9 }, corps: corpsSur([1]) }), trou = corpsSur([1]).filter(([x]) => x < 66 || x > 70), sec = GISEMENTS.map(g => (g.numero === 1 ? { ...g, reste: 0.3 } : { ...g }));
  for (const [apres, dit, faux] of [
    [{ flocons: { 0: 14 }, corps: trou }, 'Flocon riche coupé de toi : − 9 S', { corps: corpsSur([1]) }],
    [{ flocons: { 0: 14 }, corps: corpsSur([]) }, 'Flocon riche perdu : − 9 S', { corps: corpsSur([1]) }],
    [{ flocons: { 0: 14 }, corps: corpsSur([]) }, 'Flocon riche perdu : − 9 S', { corps: trou }],   // le bras y est revenu, sans être relié : coupé, plus perdu
    [{ flocons: { 0: 14 }, gisements: sec }, 'Flocon riche vide : − 9 S', { gisements: GISEMENTS.map(g => ({ ...g })) }],
    [{ delie: 7, corps: trou }, 'Fragment coupé de toi : − 7 S', { corps: corpsSur([1]) }],
  ]) {
    const r = creerRessenti(), lecteur = F.creerLecteur(), p = { ...D, ...apres }, g = r.modele.gain; jouer([D, D, p], { r, lecteur }); assert.equal(net(g.texte), dit); const tete = g.feuille.vu.slice(0, 2), version = g.version;
    r.trame(vueDuPouls(lecteur, p, 190)); assert.equal(net(g.texte), dit, 'encore vrai'); assert.equal(g.version, version);
    r.trame(vueDuPouls(lecteur, { ...p, ...faux }, 200)); assert.ok(!/coupé|perdu|vide/.test(g.texte), `${dit}, dit encore quand ce n'est plus vrai : ${g.texte}`); assert.equal(g.ton, 'etat'); assert.equal(g.cause, null);
    assert.ok(!g.feuille.vu.some(t => tete.includes(t)), `sa feuille : ${g.feuille.vu}`); assert.notEqual(g.version, version, 'la page refait l\'image');
    r.trame(vueDuPouls(lecteur, { ...p, ...faux }, 210)); assert.equal(g.cause, null); assert.ok(g.feuille.pourquoi.length > 3, 'le reste de la feuille ne bouge pas');
  }
  // un fragment mort dans le pouls n'est pas recousu : ce qu'il a coûté reste dit
  const r = creerRessenti(), lecteur = F.creerLecteur(), p = { ...D, delie: 7, corps: trou }; jouer([D, D, p], { r, lecteur }); r.trame(vueDuPouls(lecteur, { ...p, corps: corpsSur([]) }, 200)); assert.equal(net(r.modele.gain.texte), 'Fragment coupé de toi : − 7 S');
});
