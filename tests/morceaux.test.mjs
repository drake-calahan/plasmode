// PLASMODE v2 — la mesure de J1-08 (tools/morceaux.mjs, partie08) : une famine réelle (plus de sol à portée : moins de
// 1 S de sol, détritus compris, à 20 cellules ou moins d'une cellule vivante, distance du § 0) termine la mesure au tic de
// la famine, qui se publie (arbitrage 2 du directeur sur le rapport du lot A) ; les secondes d'avant restent comptées.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { partie08 } from '../tools/morceaux.mjs';

// un lieu de test : la boîte d'Éveil, la goutte de 40 au centre, aucun gisement (aucun sol à portée dès le départ)
const sansSol = () => ({
  nom: 'sansSol', refLieu: 2000, acte: 1, largeur: 104, hauteur: 104, murs: { boiteRonde: { cx: 52, cy: 52, rayon: 50 } },
  depart: { x: 52, y: 52 }, goutte: 40, gisements: [], notions: ['appel'], fin: null, objectif: null, observateur: null,
  vigilanceDepart: 0, curiositeDepart: 1, zonesCachees: [],
});

test('J1-08 : sans sol à portée, la famine est constatée à la première seconde et termine la mesure', () => {
  const r = partie08({ source: sansSol(), graine: 1, automate: 'inerte', duree: 300 });
  assert.equal(r.famine, 9);
  assert.equal(r.secondesComptees, 0);
  assert.equal(r.part, null);
});

test('J1-08 : dans la boîte, avec du sol à portée, aucune famine dans les 600 premiers tics', () => {
  const r = partie08({ source: { scene: 'reference' }, graine: 1, automate: 'inerte', duree: 600 });
  assert.equal(r.famine, null);
});
