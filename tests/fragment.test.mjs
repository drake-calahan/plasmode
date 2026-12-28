// J1-09 Fragment (cahier du jalon 1, § 2.3 ; § 7.4, tâche 11) : le Fragment est la composante du corps sans cœur ni
// relais, et non plus « hors de la plus grande ». Scène `barre` (sceneBarre, § 2.2) : une barre de 40 × 5 cellules,
// le cœur en (12, 10), aucun gisement ; une coupe passe par le journal au tic 100. Coupe A, de (44, 8) à (44, 12) :
// elle enlève les colonnes 43 à 45 et laisse 20 cellules sans cœur. Coupe B, de (22, 8) à (22, 12) : elle laisse 55
// cellules avec le cœur et 130 sans ; l'ancienne règle y appelait Fragment le morceau du cœur, le plus petit.
// Seuil : le Fragment est annoncé moins de 300 tics après chaque coupe, sur chaque graine (1 à 5, 600 tics) ; après la
// coupe B, le Fragment annoncé a pour cellules celles du morceau de 130.

import test from 'node:test';
import assert from 'node:assert/strict';
import { avancer, soumettre } from '../src/logique/monde.js';
import { sceneBarre } from '../src/logique/scenes.js';
import { lireStructures } from '../src/logique/structures/index.js';

const GRAINES = [1, 2, 3, 4, 5];
const croissant = (a, b) => a - b;

/**
 * Une partie de la scène barre, coupée au tic 100 le long de la colonne xCoupe (y de 8 à 12), jouée 600 tics. Rend la
 * coupe publiée, les morceaux juste après elle, la première annonce d'un Fragment (son tic, son empreinte et les cellules
 * de l'organisme au-delà de la coupe à ce moment) et les colonnes de toutes les empreintes de Fragment vues.
 */
function jouerBarre(graine, xCoupe) {
  const { monde, org } = sceneBarre({ graine }), L = monde.L, sortie = [];
  let coupe = null, apres = null, annonce = null, xMinFragment = Infinity;
  const auDela = () => { const t = []; for (let a = 0; a < org.n; a++) { const i = org.liste[a]; if (i % L > xCoupe + 1) t.push(i); } return t.sort(croissant); };
  while (monde.tic < 600) {
    if (monde.tic === 100) soumettre(monde, { type: 'couper', org: org.id, x0: xCoupe, y0: 8, x1: xCoupe, y1: 12 });
    avancer(monde);
    for (const e of monde.evenements) {
      if (e.type === 'coupe') coupe = e;
      if (e.type !== 'structure' || e.structure !== 'fragment') continue;
      if (annonce === null && (e.genre === 'premier' || e.genre === 'naissance')) {
        const n = lireStructures(monde, org, sortie), f = sortie.slice(0, n).find(s => s.id === e.id);
        annonce = { tic: e.tic, id: e.id, cellules: f ? Array.from(f.cellules).sort(croissant) : null, morceau: auDela() };
      }
    }
    monde.evenements.length = 0;
    const n = lireStructures(monde, org, sortie);
    for (let s = 0; s < n; s++) if (sortie[s].type === 'fragment') for (const i of sortie[s].cellules) xMinFragment = Math.min(xMinFragment, i % L);
    if (monde.tic === 101) {
      let avant = 0, coupees = 0;
      for (let a = 0; a < org.n; a++) { const x = org.liste[a] % L; if (x < xCoupe - 1) avant++; else if (x <= xCoupe + 1) coupees++; }
      apres = { avant, coupees, auDela: auDela().length, coeur: org.etat.coeurs.map(c => c.cellule % L) };
    }
  }
  return { coupe, apres, annonce, xMinFragment };
}

test('J1-09 : coupe A (colonne 44), le morceau de 20 cellules sans cœur est annoncé Fragment moins de 300 tics après la coupe (graines 1 à 5, 600 tics)', () => {
  for (const graine of GRAINES) {
    const r = jouerBarre(graine, 44), m = `graine ${graine} : ${JSON.stringify({ coupe: r.coupe, apres: r.apres, annonce: r.annonce && { tic: r.annonce.tic, id: r.annonce.id } })}`;
    assert.ok(r.coupe && r.coupe.cellules === 15 && r.coupe.partiel === 0, m);
    assert.deepEqual(r.apres, { avant: 165, coupees: 0, auDela: 20, coeur: [12] }, m);
    assert.ok(r.annonce !== null, `${m} : aucun Fragment annoncé`);
    assert.ok(r.annonce.tic > 100 && r.annonce.tic - 100 < 300, m);
    assert.ok(r.annonce.cellules !== null && r.annonce.cellules.length > 0, m);
    assert.deepEqual(r.annonce.cellules, r.annonce.morceau, `${m} : l'empreinte du Fragment est le morceau sans cœur`);
    assert.ok(r.xMinFragment >= 46, `${m} : un Fragment porte une cellule du côté du cœur (colonne ${r.xMinFragment})`);
  }
});

test('J1-09 : coupe B (colonne 22), le Fragment annoncé est le morceau de 130 cellules sans cœur, et non celui du cœur, plus petit (graines 1 à 5, 600 tics)', () => {
  for (const graine of GRAINES) {
    const r = jouerBarre(graine, 22), m = `graine ${graine} : ${JSON.stringify({ coupe: r.coupe, apres: r.apres, annonce: r.annonce && { tic: r.annonce.tic, id: r.annonce.id, n: r.annonce.cellules && r.annonce.cellules.length } })}`;
    assert.ok(r.coupe && r.coupe.cellules === 15 && r.coupe.partiel === 0, m);
    assert.deepEqual(r.apres, { avant: 55, coupees: 0, auDela: 130, coeur: [12] }, m);
    assert.ok(r.annonce !== null, `${m} : aucun Fragment annoncé`);
    assert.ok(r.annonce.tic > 100 && r.annonce.tic - 100 < 300, m);
    assert.ok(r.annonce.cellules !== null && r.annonce.cellules.length > 0, m);
    assert.deepEqual(r.annonce.cellules, r.annonce.morceau, `${m} : l'empreinte du Fragment est le morceau sans cœur`);
    assert.ok(r.annonce.cellules.every(i => i % 60 >= 24), m);
    assert.ok(r.xMinFragment >= 24, `${m} : un Fragment porte une cellule du côté du cœur (colonne ${r.xMinFragment})`);
  }
});
