// Cahier du jalon 2, § 0.10, décision 57 : « Aperçu de Rétracter : par apercuRendre côté page (proposition B), sans changer
// la trame ». La page lit l'aperçu par src/jeu/partie.js (apercuRetracter, grandeursRetracter), qui appelle apercuRendre
// (rendre.js) sur la structure qu'elle désigne ; la trame n'a aucun champ neuf (taille 63·N + 13 812, J2-44) et la
// partie ne change pas. Les grandeurs r80 et r60 sont celles qu'attendent les conseils du Détour (carnet.js,
// creerCarnetActe1 : « [Rétracter] en rend {r80} S en 3 pouls ; laissée, elle en rendrait {r60} »).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as PARTIE from '../src/jeu/partie.js';
import { apercuRendre } from '../src/logique/rendre.js';
import { lireStructures } from '../src/logique/structures/api.js';
import { tailleTrame } from '../src/logique/trame-format.js';

const { creerPartie, avancerPartie, mondeDe, empreintePartie, prendreTrame, rendreTrame } = PARTIE;

// une partie de la scène disque au tic 1 500, et l'identifiant d'une structure visible du joueur sans cœur (rendre
// l'accepte) et d'une qui porte un cœur (refusée), s'il y en a
function partie() {
  const P = creerPartie({ scene: 'disque', cellules: 2000, K: 1 }, { graine: 1 });
  avancerPartie(P, 1500, { auDela: true });
  const m = mondeDe(P), S = [], n = lireStructures(m, m.organismes[1], S), s4 = new Float64Array(4);
  let acceptee = null, refusee = null;
  for (let a = 0; a < n; a++) {
    if (apercuRendre(m, 1, S[a].id, s4)) { if (acceptee === null) acceptee = S[a].id; } else if (refusee === null) refusee = S[a].id;
  }
  return { P, acceptee, refusee };
}

test('décision 57 : apercuRetracter(P, structure, sortie) rend l\'aperçu de apercuRendre pour le joueur, sans rien changer à la partie ni à la trame', () => {
  assert.equal(typeof PARTIE.apercuRetracter, 'function', 'partie.js exporte apercuRetracter');
  const { P, acceptee, refusee } = partie();
  assert.ok(acceptee !== null, 'une structure que rendre accepte');
  const e0 = empreintePartie(P), attendu = new Float64Array(4), lu = new Float64Array(4).fill(7);
  assert.equal(apercuRendre(mondeDe(P), 1, acceptee, attendu), true);
  assert.equal(PARTIE.apercuRetracter(P, acceptee, lu), true);
  assert.deepEqual([...lu], [...attendu], `aperçu de ${acceptee}`);
  assert.ok(lu[0] > 0 && lu[1] > 0 && lu[2] > lu[3] && lu[3] > 0, `branche, matière, r80 > r60 : ${[...lu]}`);
  assert.equal(empreintePartie(P), e0, 'la partie ne change pas');
  if (refusee !== null) { lu.fill(7); assert.equal(PARTIE.apercuRetracter(P, refusee, lu), false); assert.deepEqual([...lu], [0, 0, 0, 0], `${refusee} : refusée, sortie à 0`); }
  lu.fill(7); assert.equal(PARTIE.apercuRetracter(P, 'VD999', lu), false); assert.deepEqual([...lu], [0, 0, 0, 0]);
  const t = prendreTrame(P); assert.equal(t.buffer.byteLength, tailleTrame(mondeDe(P).L, mondeDe(P).H), 'trame inchangée'); rendreTrame(P, t.buffer);
});

test('décision 57 : grandeursRetracter(P, structure) rend { r80, r60 } pour le carnet du Détour, null quand rendre refuserait', () => {
  assert.equal(typeof PARTIE.grandeursRetracter, 'function', 'partie.js exporte grandeursRetracter');
  const { P, acceptee } = partie();
  const s = new Float64Array(4); apercuRendre(mondeDe(P), 1, acceptee, s);
  assert.deepEqual(PARTIE.grandeursRetracter(P, acceptee), { r80: s[2], r60: s[3] });
  assert.deepEqual(PARTIE.grandeursRetracter(P, 'VD999'), { r80: null, r60: null });
  assert.deepEqual(PARTIE.grandeursRetracter(P, null), { r80: null, r60: null });
});
