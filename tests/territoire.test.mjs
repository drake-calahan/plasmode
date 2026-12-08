// Cahier du jalon 2, § 3.10.2 et J2-11 (a) : le territoire. Après la passe de l'organisme o (étape 12), une recherche à
// plusieurs sources, bornée à 6 cellules (chanfrein 5-7 : 30), calcule D_o(c) = min(d(c, A_o) + 3 ; d(c, T_o) + 1 ;
// d(c, H_o)) : A_o, les cellules des arêtes de o de D ≥ 72 ; T_o, celles de ses arêtes de classe tronc (D ≥ 100) ; H_o,
// ses cellules de cœur. Les murs et les cellules vivantes d'un autre organisme bloquent ; une cellule étrangère reçoit sa
// distance sans la transmettre. c est à o si D_o(c) ≤ 6 et D_o(c) < D_q(c) pour toute autre souche q ; à égalité, à
// personne. Effets : vision (révélées à o), préemption (une pointe étrangère dont la cible est dans le territoire de o
// perd 3 points : point d'appel pointsPointe), attrition (une cellule étrangère y paie 1,5 fois : point d'appel
// facteurEntretien).
import test from 'node:test';
import assert from 'node:assert/strict';
import { creerMonde, avancer } from '../src/logique/monde.js';
import { installerRegles } from '../src/logique/regles.js';
import { creerCorps, naitre } from '../src/logique/corps.js';
import { placerCoeur } from '../src/logique/coeur.js';
import { calculerTerritoire } from '../src/logique/territoire.js';
import { sceneContact } from '../src/logique/scenes.js';

const W = 40, H = 30;
/** Un monde vide de l'acte I, deux organismes (joueur, Azur) sans cellule. */
function monde2(acte = 1) {
  const monde = creerMonde({ largeur: W, hauteur: H, graine: 1 });
  installerRegles(monde, { structures: false });
  monde.etat.acte = acte;
  const a = creerCorps(monde, { nom: 'joueur', joueur: true }), b = creerCorps(monde, { nom: 'azur' });
  return { monde, a, b };
}
const ix = (x, y) => y * W + x;
const ter = (monde, x, y) => monde.territoire[ix(x, y)];
/** Arête vers l'est de la cellule (x, y). */
const areteE = (x, y) => 4 * ix(x, y);

test('J2-11 a : territoire d\'un cœur — ≤ 6 cellules', () => {
  const { monde, a } = monde2();
  naitre(monde, a, ix(10, 15), 1); placerCoeur(monde, a, ix(10, 15));
  calculerTerritoire(monde, 1);
  assert.equal(ter(monde, 10, 15), 1, 'la cellule du cœur');
  assert.equal(ter(monde, 16, 15), 1, 'à 6 cellules');
  assert.equal(ter(monde, 17, 15), 0, 'à 7 cellules');
  assert.equal(ter(monde, 10, 21), 1, 'à 6 cellules vers le sud');
  assert.equal(ter(monde, 10, 22), 0, 'à 7 cellules vers le sud');
});

test('J2-11 a : territoire d\'un tronc (D ≥ 100) — ≤ 5 cellules ; d\'une arête de D ≥ 72 — ≤ 3 cellules ; sous 72, rien', () => {
  for (const [D, portee] of [[150, 5], [80, 3], [50, -1]]) {
    const { monde, a } = monde2();
    naitre(monde, a, ix(10, 15), 1); naitre(monde, a, ix(11, 15), 1);
    monde.D[areteE(10, 15)] = D;
    calculerTerritoire(monde, 1);
    if (portee < 0) { assert.ok(monde.territoire.every(v => v === 0 || v === 255), `D ${D} : aucun territoire`); continue; }
    assert.equal(ter(monde, 11 + portee, 15), 1, `D ${D} : à ${portee} cellules de l'arête`);
    assert.equal(ter(monde, 12 + portee, 15), 0, `D ${D} : à ${portee + 1} cellules`);
    assert.equal(ter(monde, 10 - portee, 15), 1, `D ${D} : à ${portee} cellules à l'ouest`);
    assert.equal(ter(monde, 9 - portee, 15), 0, `D ${D} : à ${portee + 1} cellules à l'ouest`);
  }
});

test('J2-11 a : égalité de deux souches, à personne ; plus près, à la plus proche', () => {
  const { monde, a, b } = monde2();
  naitre(monde, a, ix(10, 15), 1); placerCoeur(monde, a, ix(10, 15));
  naitre(monde, b, ix(20, 15), 1); placerCoeur(monde, b, ix(20, 15));
  calculerTerritoire(monde, 1);
  assert.equal(ter(monde, 15, 15), 0, 'à 5 cellules de chacun : à personne');
  assert.equal(ter(monde, 14, 15), 1, 'plus près du joueur');
  assert.equal(ter(monde, 16, 15), 2, 'plus près d\'Azur');
});

test('J2-11 a : les murs et les cellules d\'une autre souche bloquent ; une cellule étrangère reçoit sa distance sans la transmettre', () => {
  const { monde, a, b } = monde2();
  naitre(monde, a, ix(10, 15), 1); placerCoeur(monde, a, ix(10, 15));
  for (let y = 1; y < H - 1; y++) naitre(monde, b, ix(13, y), 0.5);   // une colonne d'Azur, d'un bord à l'autre, sans cœur ni veine
  calculerTerritoire(monde, 1);
  assert.equal(ter(monde, 13, 15), 1, 'la cellule étrangère au contact est dans le territoire du joueur (attrition)');
  assert.equal(ter(monde, 14, 15), 0, 'le territoire ne passe pas au travers');
  const m2 = monde2();
  naitre(m2.monde, m2.a, ix(10, 15), 1); placerCoeur(m2.monde, m2.a, ix(10, 15));
  for (let y = 1; y < H - 1; y++) m2.monde.mur[ix(13, y)] = 1;
  calculerTerritoire(m2.monde, 1);
  assert.equal(ter(m2.monde, 12, 15), 1, 'devant le mur');
  assert.equal(ter(m2.monde, 14, 15), 0, 'derrière le mur');
});

test('J2-11 a : effets — vision (cellules du territoire révélées), préemption (−3 points à une pointe étrangère), attrition (× 1,5)', () => {
  const { monde, a, b } = monde2();
  naitre(monde, a, ix(10, 15), 1); placerCoeur(monde, a, ix(10, 15));
  naitre(monde, b, ix(14, 15), 0.5); naitre(monde, b, ix(25, 15), 0.5); placerCoeur(monde, b, ix(25, 15));
  a.revele.fill(0);
  calculerTerritoire(monde, 1);
  assert.equal(a.revele[ix(10, 19)], 1, 'une cellule du territoire est révélée au joueur');
  assert.equal(a.revele[ix(18, 15)], 0, 'hors du territoire : pas révélée');
  assert.equal(a.revele[ix(14, 15)], 1, 'la cellule d\'Azur dans le territoire du joueur lui est révélée');
  const pp = monde.appels.pointsPointe, fe = monde.appels.facteurEntretien;
  assert.equal(pp(monde, 2, ix(12, 16), 0), -3, 'pointe d\'Azur vers une cellule du territoire du joueur');
  assert.equal(pp(monde, 1, ix(12, 16), 0), 0, 'pointe du joueur dans son propre territoire');
  assert.equal(pp(monde, 2, ix(20, 5), 0), 0, 'cible à personne');
  assert.equal(pp(monde, 1, ix(22, 15), 0), -3, 'pointe du joueur vers le territoire d\'Azur');
  assert.equal(fe(monde, ix(14, 15)), 1.5, 'cellule d\'Azur dans le territoire du joueur : 1,5 fois');
  assert.equal(fe(monde, ix(10, 15)), 1, 'cellule du joueur dans son territoire');
  assert.equal(fe(monde, ix(25, 15)), 1, 'cellule d\'Azur dans le sien');
});

test('territoire : rien à l\'acte 0 ni avec un seul organisme (les mondes du jalon 1 gardent leur tic) ; l\'étape le calcule après la passe de o', () => {
  const m0 = monde2(0);
  naitre(m0.monde, m0.a, ix(10, 15), 1); placerCoeur(m0.monde, m0.a, ix(10, 15));
  naitre(m0.monde, m0.b, ix(25, 15), 1); placerCoeur(m0.monde, m0.b, ix(25, 15));
  calculerTerritoire(m0.monde, 1);
  assert.ok(m0.monde.territoire.every(v => v === 0), 'acte 0 : aucun territoire');
  const seul = creerMonde({ largeur: W, hauteur: H, graine: 1 });
  installerRegles(seul, { structures: false }); seul.etat.acte = 1;
  const o = creerCorps(seul, { nom: 'joueur', joueur: true }); naitre(seul, o, ix(10, 15), 1); placerCoeur(seul, o, ix(10, 15));
  calculerTerritoire(seul, 1);
  assert.ok(seul.territoire.every(v => v === 0), 'un seul organisme : aucun territoire');
  const { monde } = sceneContact({ graine: 1 });
  avancer(monde);   // tic 0 → 1
  assert.ok(monde.territoire.every(v => v === 0 || v === 255), 'avant la première passe : rien');
  avancer(monde);   // tic 1 : passe et territoire de l'organisme 1
  assert.ok(monde.territoire.some(v => v === 1), 'après la passe de l\'organisme 1 : son territoire');
  for (let t = 0; t < 2; t++) avancer(monde);   // tic 3 : celui de l'organisme 2
  assert.ok(monde.territoire.some(v => v === 2), 'après la passe de l\'organisme 2 : le sien');
});
