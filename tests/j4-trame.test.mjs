// PLASMODE v2 — la trame du J4 : ses champs 60 à 75 et sa taille (cahier du J4, § 3.3 ; Divergence A-3 du § 3.2 ;
// J4-16 (c) ; lot K4 pour la forme, puis chaque lot de L11 à L17 pour son champ).
//
// Divergence A-3 : tests/trame-format.test.mjs (refondu au lot K4) ne tient plus la taille de la trame entière, seulement
// la fin du champ 46 (78·N + 17 432) ; la taille de la trame est tenue ici. Les décalages des champs du J4 sont relatifs à
// B4, la fin du dernier champ présent avant eux (§ 3.3 : « le lecteur les lit par nom dans disposition().parties, jamais
// par nombre ») ; un champ n'est présent qu'une fois son lot passé. Tant qu'aucun champ du J4 n'est posé (lot K4), la trame
// finit au champ 46, à 78·N + 17 432 octets ; chaque lot qui pose un champ le vérifie ici à son décalage, et la taille
// suit (sans champ de j3 : 93·N + 21 520 avec les seize).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as F from '../src/logique/trame-format.js';
import { avancer } from '../src/logique/monde.js';
import { creerEcrivain, ecrireTrame } from '../src/logique/trame.js';
import { creerLecteur } from '../src/interface/lecteur-trame.js';
import { matiereTissu } from '../src/logique/tissu.js';
import { sceneDisqueNourri } from '../src/logique/scenes.js';
import { sceneDisqueM } from '../src/logique/scenes-j4.js';

// § 3.3 : numéro → [nom, type, lignes (0 : N), largeur, décalage relatif à B4 : [a, b] pour a + b·N]
const CHAMPS_J4 = {
  60: ['cellulesM', 'Float32', 0, 3, [0, 0]],
  61: ['marquesJ4', 'Uint8', 0, 1, [0, 12]],
  62: ['spores', 'Int32', 32, 7, [0, 13]],
  63: ['economieJ4', 'Float32', 1, 12, [896, 13]],
  64: ['gisementsJ4', 'Int32', 32, 4, [944, 13]],
  65: ['signal', 'Uint16', 0, 1, [1456, 13]],
  66: ['enRoute', 'Int32', 48, 8, [1456, 15]],
  67: ['reflexes', 'Int32', 9, 12, [2992, 15]],
  68: ['phaseRelais', 'Float32', 1, 8, [3424, 15]],
  69: ['humeursPaires', 'Int32', 4, 4, [3456, 15]],
  70: ['verdict', 'Int32', 1, 4, [3520, 15]],
  71: ['organesGuerre', 'Float32', 8, 8, [3536, 15]],
  72: ['entreRivales', 'Int32', 8, 6, [3792, 15]],
  73: ['lieuJ4', 'Float32', 1, 8, [3984, 15]],
  74: ['reservoirs', 'Int32', 3, 3, [4016, 15]],
  75: ['glucoseLieu', 'Int32', 3, 3, [4052, 15]],
};
const OCTETS = { Uint8: 1, Uint16: 2, Int16: 2, Int32: 4, Uint32: 4, Float32: 4 };
const MAILLES = [[2, 2], [104, 104], [120, 90], [2, 1000]];

test('J4-16 (c), forme : le tableau du § 3.3 se tient (seize champs contigus, fin à B4 + 15N + 4 088, soit 93·N + 21 520 sans champ de j3)', () => {
  for (const [W, H] of MAILLES) {
    const N = W * H;
    let fin = 0;
    for (const [n, [nom, type, l, largeur, [a, b]]] of Object.entries(CHAMPS_J4)) {
      assert.equal(a + b * N, fin, `champ ${n} (${nom}) : décalage relatif à B4`);
      fin += (l === 0 ? N : l) * largeur * OCTETS[type];
    }
    assert.equal(fin, 4088 + 15 * N, `${W} × ${H} : les seize champs font 15N + 4 088 octets`);
    assert.equal(17432 + 78 * N + fin, 21520 + 93 * N);
  }
});

test('J4-16 (c) : chaque champ du J4 présent est à son décalage relatif à B4 ; la trame finit avec son dernier champ', () => {
  for (const [W, H] of MAILLES) {
    const d = F.disposition(W, H), N = W * H;
    const fin46 = d.champs[45].decalage + d.champs[45].longueur;
    assert.equal(fin46, 78 * N + 17432, 'le champ 46 finit à 78·N + 17 432');
    const j4 = d.champs.filter(c => c.numero >= 60 && c.numero <= 89);
    const avant = d.champs.filter(c => c.numero < 60);
    const B4 = avant.at(-1).decalage + avant.at(-1).longueur;
    for (const c of j4) {
      const attendu = CHAMPS_J4[c.numero];
      assert.ok(attendu, `champ ${c.numero} : pas au § 3.3`);
      const [nom, type, l, largeur, [a, b]] = attendu;
      assert.equal(c.nom, nom, `champ ${c.numero}`);
      assert.equal(c.decalage, B4 + a + b * N, `champ ${c.numero} (${nom}) : B4 + ${a} + ${b}N`);
      assert.deepEqual(c.parties.map(p => [p.type, p.lignes, p.largeur]), [[type, l === 0 ? N : l, largeur]], `champ ${c.numero} (${nom})`);
    }
    const dernier = d.champs.at(-1);
    assert.equal(d.taille, dernier.decalage + dernier.longueur, 'la trame finit avec son dernier champ');
    assert.equal(F.tailleTrame(W, H), d.taille);
    // (refondu au lot L11 du J4, tâche 1a : le champ 60 cellulesM, Float32 × N × 3, posé à B4, 12·N octets de plus ; la
    // trame fait 90·N + 17 432 octets) ; forme d'avant (lot K4) : « // (lot K4 : aucun champ du J4 n'est encore posé ; le
    // premier lot qui en pose un refond cette ligne et cite cette forme) assert.equal(j4.length, 0, 'au lot K4, aucun
    // champ du J4'); assert.equal(d.taille, 78 * N + 17432); »
    assert.deepEqual(j4.map(c => c.numero), [60], 'au lot L11 (tâche 1a), le champ 60 seul');
    assert.equal(d.taille, 90 * N + 17432);
  }
});

// Le champ 60 (lot L11, tâche 1a ; § 3.3) : par cellule, mt[M] (composition[2]·m + mtEcart[2]), la satisfaction en M du
// dernier transport (travail sK[2]), le stock de M (stock mobile (capacite·m + capaciteVeine·vol)·φ plus la réserve), sur
// les cellules vivantes du joueur ; 0 ailleurs, et partout à K < 3. Le modèle est le champ 36 (cellulesP, J3-19).
// Mutations qui doivent faire échouer cet essai (tools/sondes/mutations-l11-1a.mjs) : le stock de M sans la réserve ; les
// colonnes du champ 60 lues sur P (k = 1).
const f32 = x => Math.fround(x);
test('J4-16 (c), champ 60 : mt[M], satisfaction en M et stock de M des cellules du joueur, 0 ailleurs et à K < 3', () => {
  assert.deepEqual([F.CM_MT, F.CM_SAT, F.CM_STOCK, F.CM_LARGEUR], [0, 1, 2, 3]);
  const { monde, org } = sceneDisqueM({ graine: 1 });
  const lecteur = creerLecteur(), tampon = new ArrayBuffer(F.tailleTrame(monde.L, monde.H)), E = creerEcrivain(monde, [tampon]);
  let joueur = 0, stockVu = 0;
  for (const tics of [1, 59, 300]) {
    for (let t = 0; t < tics; t++) avancer(monde);
    ecrireTrame(E, 0);
    const v = lecteur.lire(tampon), cm = v.cellulesM, P = org.P, sK = monde.travail.sK[2];
    assert.ok(cm instanceof Float32Array && cm.length === 3 * monde.N, 'lecteur : le champ 60 par nom');
    for (let i = 0; i < monde.N; i++) {
      const j = F.CM_LARGEUR * i, c = `tic ${monde.tic}, cellule ${i}`;
      if (monde.proprio[i] !== 1) { assert.deepEqual([cm[j], cm[j + 1], cm[j + 2]], [0, 0, 0], `${c} : hors du joueur`); continue; }
      joueur++;
      const stock = (P.capacite[2] * monde.m[i] + P.capaciteVeine[2] * monde.vol[i]) * monde.phi[2][i] + monde.provision[2][i];
      assert.equal(cm[j + F.CM_MT], f32(matiereTissu(monde, 2, i)), `${c} : mt[M]`);
      assert.equal(cm[j + F.CM_SAT], f32(sK[i]), `${c} : satisfaction en M`);
      assert.equal(cm[j + F.CM_STOCK], f32(stock), `${c} : stock de M`);
      stockVu += monde.provision[2][i] > 0 ? 1 : 0;
    }
  }
  assert.ok(joueur > 0 && stockVu > 0, `des cellules du joueur (${joueur}) et de la réserve de M (${stockVu})`);
  // K = 2 : le champ 60 existe et vaut 0
  const d2 = sceneDisqueNourri({ graine: 1, nutriments: 2, acte: 2 }), m2 = d2.monde;
  const t2 = new ArrayBuffer(F.tailleTrame(m2.L, m2.H)), E2 = creerEcrivain(m2, [t2]);
  for (let t = 0; t < 30; t++) avancer(m2);
  ecrireTrame(E2, 0);
  assert.ok(lecteur.lire(t2).cellulesM.every(x => x === 0), 'K = 2 : champ 60 à 0');
});
