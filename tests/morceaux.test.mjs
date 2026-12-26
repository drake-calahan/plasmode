// PLASMODE v2 — la mesure de J1-08 (tools/morceaux.mjs, partie08) : une famine réelle (plus de sol à portée : moins de
// 1 S de sol, détritus compris, à 20 cellules ou moins d'une cellule vivante, distance du § 0) termine la mesure au tic de
// la famine, qui se publie (arbitrage 2 du directeur sur le rapport du lot A) ; les secondes d'avant restent comptées.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { partie07, partie08 } from '../tools/morceaux.mjs';
import { jouer } from '../tools/arene.mjs';
import { mondeDe, etatPartie } from '../src/jeu/partie.js';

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
  // la taille finale est publiée (arbitrage 1 du directeur sur la correction 3 du lot A) : le corps du cœur, et l'organisme
  assert.ok(Number.isInteger(r.corpsFinal) && r.corpsFinal >= 15 && r.corpsFinal <= r.cellulesFinales, `corps ${r.corpsFinal}, cellules ${r.cellulesFinales}`);
});

// un lieu de test : la goutte de 40 posée sur un seul petit gisement (rayon 2, 2 S par cellule), tenu dès le départ ;
// le gisement s'épuise et la famine tombe après des secondes comptées (arbitrage 5 du 07/12, 14 h 30 : la mutation
// « remise à zéro à la famine » doit tuer un essai)
const petitGisement = () => ({
  ...sansSol(), nom: 'petitGisement',
  gisements: [{ numero: 0, x: 52, y: 52, rayon: 2, parCellule: 2, richesse10: 15, odorat: 6 }],
});

test('J1-08 : une famine après des secondes reliées ne remet pas le compte à zéro ; les secondes d\'avant restent comptées et la part est publiée', () => {
  const r = partie08({ source: petitGisement(), graine: 1, automate: 'inerte', duree: 300 });
  assert.equal(r.famine, 129);
  // les secondes des tics 9 à 119 (12), toutes reliées : le gisement est tenu sous la goutte
  assert.equal(r.secondesComptees, 12);
  assert.equal(r.part, 1);
  assert.equal(r.passe, true);
});

// toute mesure de l'arène s'arrête à l'issue « perdu » (arbitrage 1 du directeur sur la correction 2 du lot A) : avant,
// partie08 continuait avec un cœur provisoire devenu coeurs[0] et comptait des secondes après la défaite
test('arène : une partie s\'arrête à l\'issue « perdu » (jouer, donc partie07, partie08 et les critères de l\'arène)', () => {
  let tue = false;
  const { P } = jouer({
    source: { scene: 'reference' }, graine: 1, automate: 'inerte', duree: 600,
    suivre: (P, ev, t) => { if (t === 100) { const m = mondeDe(P), org = m.organismes[1]; for (let a = 0; a < org.n; a++) m.m[org.liste[a]] = 0.01; tue = true; } },
  });
  const e = etatPartie(P);
  assert.ok(tue);
  assert.equal(e.etat, 'perdu');
  assert.ok(e.tic < 120, `arrêtée au tic de la défaite (${e.tic}), pas au tic 599`);
});

// J1-07 : une partie perdue (plus de cœur, ou plus de cellule) échoue (point 4 de la correction 4 du lot A). Avant,
// partie07 ne jugeait que la mort de l'organisme : jouer s'arrête à « perdu », souvent avant toute mort, et une partie
// perdue par plusDeCoeur, avec des cellules et du sol à portée, passait J1-07.
test('J1-07 : une partie perdue par plusDeCoeur (la région du cœur tuée aux tics 300 à 339) échoue', () => {
  const r = partie07({
    source: { scene: 'reference' }, graine: 1, automate: 'minimal', duree: 2000,
    suivre: (P, ev, t) => {
      const m = mondeDe(P), org = m.organismes[1], H = org.etat.coeurs[0];
      if (t < 300 || t >= 340 || H === undefined) return;
      const c = H.cellule, L = m.L;
      for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) { const i = c + dy * L + dx; if (m.proprio[i] === org.id) m.m[i] = 0.01; }
    },
  });
  assert.equal(r.issue.etat, 'perdu'); assert.equal(r.issue.cause, 'plusDeCoeur');
  assert.equal(r.mort, null, 'l\'organisme vit encore (seul le cœur est perdu)');
  assert.equal(r.passe, false, 'une partie perdue échoue J1-07');
});

test('J1-07 : une partie perdue par plusDeCellule (toutes les cellules tuées au tic 100) échoue', () => {
  const r = partie07({
    source: { scene: 'reference' }, graine: 1, automate: 'minimal', duree: 600,
    suivre: (P, ev, t) => { if (t === 100) { const m = mondeDe(P), org = m.organismes[1]; for (let a = 0; a < org.n; a++) m.m[org.liste[a]] = 0.01; } },
  });
  assert.equal(r.issue.etat, 'perdu');
  assert.equal(r.passe, false);
});

test('J1-07 : une partie en cours (référence, graine 1, 600 tics, scripté minimal) passe', () => {
  const r = partie07({ source: { scene: 'reference' }, graine: 1, automate: 'minimal', duree: 600 });
  assert.notEqual(r.issue.etat, 'perdu'); assert.equal(r.passe, true);
});
