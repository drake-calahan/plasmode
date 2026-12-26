// Cahier du jalon 2, § 0.10, décision 59 (J2-43 b) : les structures visibles du joueur (champ 15, dans l'ordre de la
// Sélection) et le rang par cellule (champ 4) sont rangés à la passe des structures, et la trame ne fait que les
// recopier. Ce rangement n'est pas un état : il se déduit des pistes de l'organisme 1, et il est refait après une
// restauration. Ces essais gardent l'équivalence avec l'écriture de la trame d'avant (tri et puces faits par la trame) :
// une partie restaurée au milieu d'un pouls publie, dès son premier tic, les champs 15 et 4 de la partie jouée sans arrêt.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { creerPartie, avancerPartie, prendreTrame, rendreTrame, instantanePartie, restaurerPartie } from '../src/jeu/partie.js';
import { disposition, VIDE } from '../src/logique/trame-format.js';
import { sansS1 } from '../tools/moteurs/lieux-s1.js';

// les champs 15 (structures) et 4 (structure) d'une trame, en tableaux simples
function champs(P) {
  const t = prendreTrame(P), d = disposition(P.monde.L, P.monde.H);
  const lire = nom => { const p = d.parties[nom], T = { Int32: Int32Array, Uint8: Uint8Array }[p.type]; return Array.from(new T(t.buffer, p.decalage, p.nombre)); };
  const r = { tic: t.tic, structures: lire('structures'), structure: lire('structure') };
  rendreTrame(P, t.buffer);
  return r;
}

const DISQUE = { scene: 'disque', cellules: 2000, K: 1 };   // (une vingtaine à une cinquantaine de structures visibles)

test('décision 59 : une partie restaurée au milieu d\'un pouls publie au premier tic les champs 15 et 4 de la partie jouée sans arrêt (scène disque, graine 1)', () => {
  const source = DISQUE;
  const P = creerPartie(source, { graine: 1 });
  // (tic 1 404 : 1 404 ≢ 1 mod 10, le tic suivant ne porte pas la passe du joueur)
  avancerPartie(P, 1404, { auDela: true }); champs(P);
  const Q = restaurerPartie(source, instantanePartie(P));
  avancerPartie(P, 1, { auDela: true }); avancerPartie(Q, 1, { auDela: true });
  const a = champs(P), b = champs(Q);
  assert.equal(a.tic, b.tic);
  const visibles = a.structures.filter((v, k) => k % 5 === 0 && v !== VIDE).length;
  assert.ok(visibles >= 10, `des structures visibles au tic ${a.tic} (${visibles})`);
  assert.deepEqual(b.structures, a.structures, 'champ 15');
  assert.deepEqual(b.structure, a.structure, 'champ 4');
});

test('décision 59 : les champs 15 et 4 ne changent qu\'aux tics de la passe du joueur (tic ≡ 1 mod 10), et ils suivent ses pistes', () => {
  const P = creerPartie(DISQUE, { graine: 1 });
  avancerPartie(P, 990, { auDela: true });
  let avant = champs(P), changes = 0;
  for (let t = 0; t < 120; t++) {
    avancerPartie(P, 1, { auDela: true });
    const c = champs(P), pareil = JSON.stringify(c.structures) === JSON.stringify(avant.structures) && JSON.stringify(c.structure) === JSON.stringify(avant.structure);
    // la trame du tic t porte l'état à la fin du tic t − 1 (trame.js) : la passe du joueur tombe aux tics ≡ 1 (mod 10)
    if (!pareil) { changes++; assert.equal((c.tic) % 10, 1, `champs changés hors d'une passe du joueur (trame du tic ${c.tic})`); }
    avant = c;
  }
  assert.ok(changes >= 1, `les champs changent à au moins une passe (${changes})`);
});

// Décision 91 a (§ 0.26 du cahier) : le champ 4 porte, par cellule, la première structure qui la couvre dans l'ordre de la
// Sélection ; un Pont posé sur un Tronc pouvait n'y avoir aucune cellule (lot I8, au directeur, point 9 ; j2-detour-g2 :
// le Pont 1 au tic 602, rang 3, sa puce (47, 26) au rang 2). Désormais la puce de chaque structure du champ 15 porte son
// rang au champ 4 ; deux puces sur la même cellule : le premier rang.
test('décision 91 a : chaque structure du champ 15 a sa puce au champ 4 (un Pont posé sur un Tronc compris), j2-detour-g2 jusqu\'au tic 1 800', async () => {
  const { readFileSync } = await import('node:fs');
  const d = JSON.parse(readFileSync(new URL('./donnees/j2-detour-g2.json', import.meta.url), 'utf8'));
  const lieu = JSON.parse(readFileSync(new URL('../src/logique/lieux/detour.json', import.meta.url), 'utf8'));
  const P = creerPartie(sansS1(lieu), { graine: d.graine, porte: d.porte, journal: d.journal });   // (S1 § 0.4 : journal d'avant les données S1)
  let vues = 0, ponts = 0;
  for (let t = 0; t < 1800; t++) {
    avancerPartie(P, 1);
    if (t % 10 !== 2) continue;
    const W = P.monde.L, c = champs(P), v = { tic: c.tic, structures: c.structures, structure: c.structure }, premier = new Map();
    for (let r = 0; r < 64 && v.structures[5 * r] !== VIDE; r++) {
      const i = v.structures[5 * r + 3] * W + v.structures[5 * r + 2];
      if (!premier.has(i)) premier.set(i, r + 1);
      if ((v.structures[5 * r + 1] & 15) === 3) ponts++;
      vues++;
    }
    for (const [i, rang] of premier) assert.equal(v.structure[i], rang, `tic ${v.tic} : la puce en (${i % W}, ${(i - (i % W)) / W}) au rang ${rang}`);
  }
  assert.ok(vues > 0 && ponts > 0, `des structures (${vues}) et des Ponts (${ponts}) vus`);
});
