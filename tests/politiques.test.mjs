// Les politiques des automates (src/interface/automates/politique-eveil.js et politique-minimale.js) sur des trames
// fabriquées (cahier du J1, § 2.2) : candidats, notes, règle des 50 %, épingle sur une tache, cible en attente comptée
// comme épinglée, plus petit numéro à égalité, au plus 2 Appels, pureté.
import test from 'node:test';
import assert from 'node:assert/strict';
import { creerLecteur } from '../src/interface/lecteur-trame.js';
import { distancesCorps } from '../src/interface/vue-ecran.js';
import { politiqueEveil } from '../src/interface/automates/politique-eveil.js';
import { politiqueMinimale } from '../src/interface/automates/politique-minimale.js';
import { fabriquerTrame } from './aides/fabrique-trame.mjs';

// Une maille de 32 × 30 bordée de murs ; le corps est la cellule (2, 15) sauf mention. Depuis elle, la distance d'écran
// vaut 10 cellules jusqu'à (12, 15) et (2, 25), 20 jusqu'à (22, 15), 14 jusqu'à (12, 5), 15,6 jusqu'à (14, 6) et (14, 24),
// 27,6 jusqu'à (26, 6).
function trame({ W = 32, H = 30, joueur = [[2, 15]], tic = 59, ...reste } = {}) {
  const proprio = new Uint8Array(W * H);
  for (let i = 0; i < W * H; i++) { const x = i % W, y = (i - x) / W; if (x === 0 || y === 0 || x === W - 1 || y === H - 1) proprio[i] = 255; }
  for (const [x, y] of joueur) proprio[y * W + x] = 1;
  return { W, H, proprio, tic, ...reste };
}
const A = { numero: 1, x: 12, y: 15, reste: 110 };   // note 110 / (1 + 10) = 10
const B = { numero: 2, x: 2, y: 25, reste: 220 };    // note 20
const C = { numero: 3, x: 22, y: 15, reste: 210 };   // note 10, à égalité avec A
const D = { numero: 4, x: 12, y: 5, reste: 0 };      // vide
const E = { numero: 0, x: 2, y: 15, reste: 999 };    // centre occupé par le corps
const T1 = { numero: 6, cx: 14, cy: 24, rayon: 3 }, T2 = { numero: 7, cx: 26, cy: 6, rayon: 3 }, T3 = { numero: 5, cx: 14, cy: 6, rayon: 3 };

function decider(politique, description) {
  const v = creerLecteur().lire(fabriquerTrame(description));
  const distances = distancesCorps(v, new Int32Array(v.N)), sortie = [{ type: 'ancienne' }];
  const n = politique(v, distances, sortie);
  assert.equal(n, sortie.length, 'le nombre rendu est celui des commandes');
  return sortie;
}
const appeler = (x, y, typeAppel) => ({ type: 'appeler', x, y, typeAppel });
const remplacer = (epingle, x, y) => ({ type: 'remplacer', epingle, x, y });

test('politiqueEveil : elle ne décide qu\'en fin de pouls (tic ≡ 59 mod 60)', () => {
  for (const tic of [0, 9, 58, 60, 119, 179]) {
    const attendu = tic % 60 === 59 ? [appeler(2, 25, 'gisement'), appeler(12, 15, 'gisement')] : [];
    assert.deepEqual(decider(politiqueEveil, trame({ tic, gisements: [A, B, C] })), attendu, `tic ${tic}`);
  }
});

test('politiqueEveil : candidats et notes, reste/(1 + d) ; à note égale, le plus petit numéro', () => {
  // Deux jetons libres : B (note 20), puis A (note 10, numéro 1) plutôt que C (note 10, numéro 3) ; ni le flocon vide D
  // ni E, dont le corps occupe le centre, malgré son reste.
  assert.deepEqual(decider(politiqueEveil, trame({ gisements: [E, D, C, B, A] })), [appeler(2, 25, 'gisement'), appeler(12, 15, 'gisement')]);
  // Le reste compte autant que la distance : C à 420 (note 20, numéro 3) passe devant A, et à égalité avec B (numéro 2).
  assert.deepEqual(decider(politiqueEveil, trame({ gisements: [A, B, { ...C, reste: 420 }] })), [appeler(2, 25, 'gisement'), appeler(22, 15, 'gisement')]);
  // Un seul jeton libre (l'autre tient une épingle ailleurs, sur le sol) : un seul Appel.
  assert.deepEqual(decider(politiqueEveil, trame({ gisements: [A, B, C], epingles: [{ numero: 9, x: 25, y: 25, type: 'etendue' }] })), [appeler(2, 25, 'gisement')]);
});

test('politiqueEveil : un flocon épinglé, ou visé par une cible en attente, n\'est pas candidat', () => {
  // Épingle au centre de B, puis ailleurs dans son disque (rayon 2) : A gagne le jeton libre.
  for (const [x, y] of [[2, 25], [3, 26], [2, 23]])
    assert.deepEqual(decider(politiqueEveil, trame({ gisements: [A, B, C], epingles: [{ numero: 4, x, y, type: 'gisement' }] })), [appeler(12, 15, 'gisement')], `épingle en (${x}, ${y})`);
  // Hors du disque de B (dx² + dy² = 5 > 4), l'épingle ne le couvre pas.
  assert.deepEqual(decider(politiqueEveil, trame({ gisements: [A, B, C], epingles: [{ numero: 4, x: 4, y: 26, type: 'etendue' }] })), [appeler(2, 25, 'gisement')]);
  // Une cible en attente dans un jeton verrouillé compte comme épinglée.
  assert.deepEqual(decider(politiqueEveil, trame({ gisements: [A, B, C], jetons: { verrous: [{ fin: 110, x: 2, y: 25, type: 'gisement' }] } })), [appeler(12, 15, 'gisement')]);
});

// Le cas du § 7.6 : sur une trame d'Éveil dont un jeton verrouillé attend une cible sur F2, politiqueEveil ne vise pas F2.
test('politiqueEveil : un jeton verrouillé attend une cible sur F2, elle ne vise pas F2', () => {
  const carte = [];
  for (let y = 0; y < 104; y++) {
    let l = '';
    for (let x = 0; x < 104; x++) { const r2 = (x - 52) * (x - 52) + (y - 52) * (y - 52); l += r2 > 2500 ? '#' : r2 <= 9 ? '1' : '.'; }
    carte.push(l);
  }
  const eveil = {
    carte, tic: 1259,
    gisements: [{ numero: 0, x: 52, y: 52, reste: 299 }, { numero: 1, x: 68, y: 52, reste: 234 }, { numero: 2, x: 72, y: 30, reste: 481 }],
    taches: [{ numero: 3, cx: 12, cy: 50, rayon: 8, classe: 2 }, { numero: 4, cx: 25, cy: 79, rayon: 8, classe: 1 }],
  };
  // Sans la cible en attente, F2 (note 481/28,2 ≈ 17,1) passe devant F1 (234/14 ≈ 16,7) : il prendrait le jeton.
  assert.deepEqual(decider(politiqueEveil, { ...eveil, jetons: { libres: 1, verrous: [{ fin: 1300 }] } }), [appeler(72, 30, 'gisement')]);
  // Avec elle, le jeton libre va à F1.
  const vise = decider(politiqueEveil, { ...eveil, jetons: { libres: 1, verrous: [{ fin: 1300, x: 72, y: 30, type: 'gisement' }] } });
  assert.deepEqual(vise, [appeler(68, 52, 'gisement')]);
  // Sans jeton libre (F1 épinglé, F2 en attente), aucun candidat : rien à remplacer.
  assert.deepEqual(decider(politiqueEveil, { ...eveil, epingles: [{ numero: 3, x: 68, y: 52, type: 'gisement', t0: 600 }], jetons: { libres: 0, verrous: [{ fin: 1300, x: 72, y: 30, type: 'gisement' }] } }), []);
});

test('politiqueEveil : sans candidat, le jeton va au centre de la tache non épinglée la plus proche', () => {
  // T1 et T3 sont à 15,6 cellules, T2 à 27,6 : T3 (numéro 5) gagne l'égalité, puis T1.
  assert.deepEqual(decider(politiqueEveil, trame({ gisements: [D, E], taches: [T2, T1, T3] })), [appeler(14, 6, 'etendue'), appeler(14, 24, 'etendue')]);
  // Un candidat d'abord, puis la tache la plus proche pour le second jeton.
  assert.deepEqual(decider(politiqueEveil, trame({ gisements: [A], taches: [T2, T1, T3] })), [appeler(12, 15, 'gisement'), appeler(14, 6, 'etendue')]);
  // Une tache épinglée (épingle dans son disque) est sautée.
  assert.deepEqual(decider(politiqueEveil, trame({ gisements: [D], taches: [T2, T1, T3], epingles: [{ numero: 2, x: 15, y: 7, type: 'etendue' }] })), [appeler(14, 24, 'etendue')]);
  // Ni candidat ni tache : rien.
  assert.deepEqual(decider(politiqueEveil, trame({ gisements: [D, E] })), []);
});

test('politiqueEveil : sans jeton libre, la règle des 50 % ; une épingle sur une tache a la note 0', () => {
  const surA = { numero: 1, x: 12, y: 15, type: 'gisement' }, surC = { numero: 2, x: 22, y: 15, type: 'gisement' };
  // Épingles sur A (note 10) et sur la tache T1 (note 0) : la plus faible est celle de la tache, remplacée par B.
  assert.deepEqual(decider(politiqueEveil, trame({ gisements: [A, B], taches: [T1], epingles: [surA, { numero: 2, x: 14, y: 24, type: 'etendue' }] })), [remplacer(2, 2, 25)]);
  // Même sur le sol hors de toute tache, une épingle a la note 0.
  assert.deepEqual(decider(politiqueEveil, trame({ gisements: [A, B], epingles: [surA, { numero: 2, x: 25, y: 25, type: 'etendue' }] })), [remplacer(2, 2, 25)]);
  // Épingles sur A et C (notes 10, à égalité : la plus petite, l'épingle 1, est la plus faible) ; B (note 20) les dépasse
  // de 100 %.
  assert.deepEqual(decider(politiqueEveil, trame({ gisements: [A, B, C], epingles: [surC, surA] })), [remplacer(1, 2, 25)]);
  // Un candidat de note 15 dépasse 10 d'au moins 50 % ; un de note 14,9 non.
  assert.deepEqual(decider(politiqueEveil, trame({ gisements: [A, { ...B, reste: 165 }, C], epingles: [surA, surC] })), [remplacer(1, 2, 25)]);
  assert.deepEqual(decider(politiqueEveil, trame({ gisements: [A, { ...B, reste: 163.9 }, C], epingles: [surA, surC] })), []);
  // L'épingle la plus faible est remplacée même quand l'autre flocon épinglé est plus faible que le candidat : une seule
  // commande par décision.
  assert.deepEqual(decider(politiqueEveil, trame({ gisements: [{ ...A, reste: 11 }, B, { ...C, reste: 21 }], epingles: [surA, surC] })), [remplacer(1, 2, 25)]);
  // Une épingle sur un flocon vide a la note 0 elle aussi.
  assert.deepEqual(decider(politiqueEveil, trame({ gisements: [{ ...A, reste: 0 }, B, C], epingles: [surA, surC] })), [remplacer(1, 2, 25)]);
  // Sans candidat, rien ; jetons verrouillés sans épingle : rien à remplacer.
  assert.deepEqual(decider(politiqueEveil, trame({ gisements: [A, C, D], epingles: [surA, surC] })), []);
  assert.deepEqual(decider(politiqueEveil, trame({ gisements: [A, B], jetons: { verrous: [{ fin: 100 }, { fin: 105 }] } })), []);
});

test('politiqueEveil : au plus 2 Appels à la fois', () => {
  const quatre = [A, B, C, { numero: 8, x: 12, y: 25, reste: 140 }];
  assert.deepEqual(decider(politiqueEveil, trame({ gisements: quatre, jetons: { libres: 3 } })), [appeler(2, 25, 'gisement'), appeler(12, 15, 'gisement')], '3 jetons libres, 2 Appels');
  assert.deepEqual(decider(politiqueEveil, trame({ gisements: quatre, epingles: [{ numero: 1, x: 25, y: 25, type: 'etendue' }], jetons: { libres: 2 } })), [appeler(2, 25, 'gisement')], 'une épingle déjà posée : un Appel de plus');
  assert.deepEqual(decider(politiqueEveil, trame({ gisements: quatre, jetons: { libres: 2, verrous: [{ fin: 100, x: 25, y: 25, type: 'etendue' }] } })), [appeler(2, 25, 'gisement')], 'une cible en attente : un Appel de plus');
});

test('politiqueEveil et politiqueMinimale : pures et sans état', () => {
  const t = fabriquerTrame(trame({ gisements: [A, B, C], taches: [T1], epingles: [{ numero: 2, x: 14, y: 24, type: 'etendue' }] }));
  const avant = new Uint8Array(t.slice(0));
  const v = creerLecteur().lire(t), distances = distancesCorps(v, new Int32Array(v.N)), copie = distances.slice();
  const s1 = [], s2 = [];
  politiqueEveil(v, distances, s1); politiqueEveil(v, distances, s2);
  assert.deepEqual(s1, s2); assert.notEqual(s1[0], s2[0], 'des commandes neuves à chaque appel');
  politiqueMinimale(v, distances, s1);
  assert.deepEqual(new Uint8Array(t), avant, 'la trame est intacte');
  assert.deepEqual(distances, copie, 'les distances sont intactes');
});

test('politiqueMinimale : un seul Appel à la fois, vers le gisement révélé non vide le plus proche dont le centre est libre', () => {
  // A et B à 10 cellules : A (numéro 1) ; ni D (vide, à 14) ni E (centre occupé, à 0).
  assert.deepEqual(decider(politiqueMinimale, trame({ gisements: [E, D, C, B, A], taches: [T1] })), [appeler(12, 15, 'gisement')]);
  assert.deepEqual(decider(politiqueMinimale, trame({ gisements: [C, B] })), [appeler(2, 25, 'gisement')]);
  // Elle décide aux tics ≡ 9 (mod 10).
  for (const tic of [0, 8, 10, 58, 60]) assert.deepEqual(decider(politiqueMinimale, trame({ tic, gisements: [A] })), [], `tic ${tic}`);
  for (const tic of [9, 19, 1239]) assert.deepEqual(decider(politiqueMinimale, trame({ tic, gisements: [A] })), [appeler(12, 15, 'gisement')], `tic ${tic}`);
  // Le précédent n'est pas atteint (une épingle posée, ou une cible en attente) : rien. Aucun jeton libre : rien.
  assert.deepEqual(decider(politiqueMinimale, trame({ gisements: [A, B], epingles: [{ numero: 3, x: 22, y: 15, type: 'gisement' }] })), []);
  assert.deepEqual(decider(politiqueMinimale, trame({ gisements: [A, B], jetons: { verrous: [{ fin: 100, x: 22, y: 15, type: 'gisement' }] } })), []);
  assert.deepEqual(decider(politiqueMinimale, trame({ gisements: [A, B], jetons: { libres: 0 } })), []);
  // À défaut de gisement, le centre de la tache la plus proche (T3, numéro 5, à égalité avec T1).
  assert.deepEqual(decider(politiqueMinimale, trame({ gisements: [D, E], taches: [T2, T1, T3] })), [appeler(14, 6, 'etendue')]);
  assert.deepEqual(decider(politiqueMinimale, trame({ gisements: [D, E] })), []);
});
