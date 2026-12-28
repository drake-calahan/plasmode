// La vue d'écran (src/interface/vue-ecran.js) sur des trames fabriquées : distance d'écran contre une relaxation lente et
// contre la distance du § 0 d'un monde à b = 0,15, règle du disque, jetons vus, Lobe gras écrit à la main, allocations.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { creerLecteur, GI_NUMERO, TA_NUMERO } from '../src/interface/lecteur-trame.js';
import { distancesCorps, gisementDe, tacheDe, jetonsVus, lobeDe, floconsFin, LOIN, PORTEE_LOBE, LOBE_MAX } from '../src/interface/vue-ecran.js';
import { fabriquerTrame, descriptionDuMonde } from './aides/fabrique-trame.mjs';
import { creerMonde } from '../src/logique/monde.js';
import { installerRegles } from '../src/logique/regles.js';
import { creerCorps, naitre } from '../src/logique/corps.js';
import { semer } from '../src/logique/scenes.js';
import { creerDistances, LOIN as LOIN_LOGIQUE } from '../src/logique/distances.js';
import { creerAlea } from '../src/logique/alea.js';

const lire = d => creerLecteur().lire(fabriquerTrame(d));
const VX = [1, -1, 0, 0, 1, -1, -1, 1], VY = [0, 0, 1, -1, 1, -1, 1, -1];

// Distance d'écran de référence, par relaxation jusqu'à ce que rien ne change (lente, évidente) : sources les cellules du
// joueur, pas de 5 et 7, murs (255) et cellules étrangères (2 à 4) bloquants, diagonale fermée par un coin bloquant.
function distancesLentes(W, H, proprio) {
  const N = W * H, d = new Array(N).fill(LOIN), bloque = i => proprio[i] > 1;
  for (let i = 0; i < N; i++) if (proprio[i] === 1) d[i] = 0;
  for (let change = true; change;) {
    change = false;
    for (let i = 0; i < N; i++) {
      if (d[i] === LOIN) continue;
      const x = i % W, y = (i - x) / W;
      for (let v = 0; v < 8; v++) {
        const nx = x + VX[v], ny = y + VY[v];
        if (nx < 0 || ny < 0 || nx >= W || ny >= H || bloque(ny * W + nx)) continue;
        if (v >= 4 && (bloque(y * W + nx) || bloque(ny * W + x))) continue;
        const nd = d[i] + (v >= 4 ? 7 : 5);
        if (nd < d[ny * W + nx]) { d[ny * W + nx] = nd; change = true; }
      }
    }
  }
  return d;
}

test('vue-ecran : distancesCorps contre une relaxation lente (murs, cellules étrangères, coins, maille sans bord)', () => {
  assert.equal(LOIN, LOIN_LOGIQUE, 'la même distance « loin » que distances.js');
  // Une diagonale est fermée par un coin en mur ou étranger, ouverte par un coin libre.
  for (const [coin, attendu] of [['#', 10], ['2', 10], ['.', 7]]) {
    const v = lire({ carte: ['######', `#1${coin}..#`, '#....#', '######'] });
    const e = distancesCorps(v, new Int32Array(v.N));
    assert.equal(e[2 * 6 + 2], attendu, `coin « ${coin} »`);
    assert.equal(e[1 * 6 + 1], 0, 'source');
    assert.equal(e[0], LOIN, 'mur');
    if (coin !== '.') assert.equal(e[1 * 6 + 2], LOIN, 'cellule bloquante');
  }
  // Mailles tirées au hasard, avec et sans bord de murs ; la sortie est celle donnée, plus longue que N si l'on veut.
  const alea = creerAlea(17);
  for (let essai = 0; essai < 40; essai++) {
    const W = 2 * (2 + alea.entier(9)), H = 2 * (2 + alea.entier(7)), N = W * H, bord = essai % 2 === 0;
    const proprio = new Uint8Array(N);
    for (let i = 0; i < N; i++) {
      const x = i % W, y = (i - x) / W, u = alea.suivant();
      proprio[i] = bord && (x === 0 || y === 0 || x === W - 1 || y === H - 1) ? 255 : u < 0.15 ? 255 : u < 0.25 ? 2 + alea.entier(3) : u < 0.3 ? 1 : 0;
    }
    const v = lire({ W, H, proprio }), sortie = new Int32Array(N + 3).fill(-7);
    assert.equal(distancesCorps(v, sortie), sortie);
    assert.deepEqual([...sortie.subarray(0, N)], distancesLentes(W, H, proprio), `essai ${essai} : ${W} × ${H}`);
    assert.deepEqual([...sortie.subarray(N)], [-7, -7, -7], 'rien d\'écrit au-delà de N');
  }
  const v = lire({ W: 4, H: 4 });
  assert.throws(() => distancesCorps(v, new Int32Array(15)), RangeError);
  assert.throws(() => distancesCorps(v, new Float64Array(16)), RangeError);
});

// § 2.2 : sur un monde de test à b = 0,15 et la trame fabriquée de son état, la distance du § 0 (creerDistances avec
// facteurLongueur, mêmes blocages et mêmes sources) reste entre 0,85 et 1,15 fois la distance d'écran, sur 1 000 cellules
// tirées. Sans facteur, creerDistances rend exactement la distance d'écran.
test('vue-ecran : distance d\'écran et distance du § 0 sur un monde de test à b = 0,15 (1 000 cellules tirées)', () => {
  const L = 64, H = 48, monde = creerMonde({ largeur: L, hauteur: H, graine: 5, nutriments: 1, bruitLongueur: 0.15 });
  installerRegles(monde, { structures: false });
  const mur = (x, y) => { monde.mur[y * L + x] = 1; };
  for (let y = 6; y < 30; y++) mur(20, y);                    // un mur droit
  for (let k = 0; k < 14; k++) mur(36 + k, 8 + k);            // un mur en diagonale (coins : rien ne passe entre ses cellules)
  for (let x = 8; x < 30; x++) mur(x, 38);
  const a = creerCorps(monde, { nom: 'joueur', joueur: true }), b = creerCorps(monde, { nom: 'autre' });
  assert.equal(a.id, 1);
  semer(monde, a, 10, 12, 3); semer(monde, a, 30, 30, 4); semer(monde, a, 55, 40, 2); semer(monde, a, 44, 10, 1);
  semer(monde, b, 28, 16, 3); semer(monde, b, 50, 30, 3);
  for (let k = 0; k < 12; k++) naitre(monde, b, (24 + k) * L + 6 + k, 1);   // une ligne étrangère en diagonale
  const f = monde.facteurLongueur;
  let fmin = Infinity, fmax = -Infinity;
  for (let e = 0; e < f.length; e++) { fmin = Math.min(fmin, f[e]); fmax = Math.max(fmax, f[e]); }
  assert.ok(fmin >= 0.85 && fmax <= 1.15 && fmin < 0.86 && fmax > 1.14, `facteurs de longueur dans [${fmin}, ${fmax}]`);

  const v = creerLecteur().lire(fabriquerTrame(descriptionDuMonde(monde)));
  const ecran = distancesCorps(v, new Int32Array(v.N));
  const N = L * H, bloque = new Uint8Array(N), sources = [];
  for (let i = 0; i < N; i++) {
    bloque[i] = monde.mur[i] || (monde.proprio[i] !== 0 && monde.proprio[i] !== 1) ? 1 : 0;
    if (monde.proprio[i] === 1) sources.push(i);
  }
  const calcul = creerDistances(L, H);
  calcul.calculer(bloque, sources, sources.length);
  assert.deepEqual([...ecran], [...calcul.dist], 'sans facteur, la distance de distances.js est la distance d\'écran');
  calcul.calculer(bloque, sources, sources.length, LOIN_LOGIQUE, f);
  const atteintes = [];
  for (let i = 0; i < N; i++) if (ecran[i] > 0 && ecran[i] < LOIN) atteintes.push(i);
  assert.ok(atteintes.length > 1500, `${atteintes.length} cellules atteintes`);
  const alea = creerAlea(2026);
  let rmin = Infinity, rmax = -Infinity;
  for (let t = 0; t < 1000; t++) {
    const i = atteintes[alea.entier(atteintes.length)], d0 = calcul.dist[i], e = ecran[i];
    assert.ok(d0 >= 0.85 * e && d0 <= 1.15 * e, `cellule ${i} : distance du § 0 ${d0}, distance d'écran ${e}`);
    rmin = Math.min(rmin, d0 / e); rmax = Math.max(rmax, d0 / e);
  }
  for (let i = 0; i < N; i++) assert.equal(calcul.dist[i] === LOIN_LOGIQUE, ecran[i] === LOIN, `cellule ${i} : atteinte des deux côtés ou d'aucun`);
  console.log(`# distance du § 0 / distance d'écran sur 1 000 cellules tirées : de ${rmin.toFixed(4)} à ${rmax.toFixed(4)}`);
});

test('vue-ecran : gisementDe et tacheDe, la règle du disque (rang de la ligne, -1 hors de tout disque)', () => {
  const v = lire({
    W: 24, H: 20,
    gisements: [{ numero: 4, x: 10, y: 10, reste: 50, rayon: 2 }, { numero: 1, x: 13, y: 10, reste: 0, rayon: 2 }, { numero: 6, x: 3, y: 3, reste: 9, rayon: 0 }],
    taches: [{ numero: 2, cx: 15, cy: 8, rayon: 8, classe: 1 }, { numero: 0, cx: 8, cy: 13, rayon: 3, classe: 2 }],
  });
  const W = 24, g = (x, y) => gisementDe(v, y * W + x), t = (x, y) => tacheDe(v, y * W + x);
  assert.equal(g(10, 10), 0);
  assert.equal(g(10, 12), 0, 'dx² + dy² = 4 ≤ 4 : dans le disque');
  assert.equal(g(9, 11), 0); assert.equal(g(8, 10), 0);
  assert.equal(g(9, 12), -1, '1 + 4 = 5 > 4'); assert.equal(g(8, 11), -1); assert.equal(g(10, 13), -1);
  assert.equal(g(12, 10), 1, 'dans les deux disques : le plus petit numéro (1, ligne 1)');
  assert.equal(g(11, 10), 1, 'dans les deux disques');
  assert.equal(g(15, 10), 1, 'gisement vide : la règle du disque vaut encore');
  assert.equal(g(15, 11), -1);
  assert.equal(g(3, 3), 2, 'rayon 0 : la seule cellule du centre'); assert.equal(g(3, 4), -1);
  assert.equal(v.gisements[7 * g(12, 10) + GI_NUMERO], 1);
  assert.equal(t(15, 8), 0); assert.equal(t(15, 16), 0, 'dy = 8 : au bord'); assert.equal(t(15, 17), -1);
  assert.equal(t(9, 2), -1, '36 + 36 = 72 > 64'); assert.equal(t(9, 3), 0, '36 + 25 = 61 ≤ 64');
  assert.equal(t(8, 13), 1); assert.equal(t(5, 13), 1, 'dx = −3 : au bord de la tache 0'); assert.equal(t(4, 13), -1);
  assert.equal(t(9, 12), 1, 'dans les deux disques : le plus petit numéro (0, ligne 1)'); assert.equal(t(11, 13), 1);
  assert.equal(v.taches[5 * t(9, 12) + TA_NUMERO], 0);
  for (const i of [-1, 24 * 20, 2.5, NaN, '3']) { assert.equal(gisementDe(v, i), -1, String(i)); assert.equal(tacheDe(v, i), -1, String(i)); }
  assert.equal(gisementDe(lire({ W: 4, H: 4 }), 5), -1, 'aucun gisement');
  assert.equal(tacheDe(lire({ W: 4, H: 4 }), 5), -1, 'aucune tache');
});

test('vue-ecran : jetonsVus (libres, pris, verrouillés, prochain libre, cibles en attente)', () => {
  const v = lire({
    W: 40, H: 30, tic: 130,
    epingles: [{ numero: 4, x: 20, y: 5, type: 'gisement', t0: 12 }],
    jetons: { libres: 0, verrous: [{ fin: 200, x: 30, y: 12, type: 'gisement' }, {}, { fin: 150 }, {}, { fin: 175, x: 3, y: 4, type: 'etendue' }] },
  });
  assert.deepEqual(jetonsVus(v), { libres: 0, pris: 1, verrouilles: 3, prochainLibre: 150, attentes: [{ x: 30, y: 12, type: 1 }, { x: 3, y: 4, type: 2 }] });
  const sortie = { libres: -1, pris: -1, verrouilles: -1, prochainLibre: -9, attentes: null };
  assert.equal(jetonsVus(v, sortie), sortie, 'la sortie donnée est remplie et rendue');
  assert.deepEqual(sortie, jetonsVus(v));
  const attentes = sortie.attentes;
  jetonsVus(v, sortie);
  assert.equal(sortie.attentes, attentes, 'mêmes objets d\'un appel à l\'autre');
  const w = lire({ W: 4, H: 4 });
  assert.deepEqual(jetonsVus(w, sortie), { libres: 2, pris: 0, verrouilles: 0, prochainLibre: -1, attentes: [] });
  assert.deepEqual(jetonsVus(v, sortie).attentes, [{ x: 30, y: 12, type: 1 }, { x: 3, y: 4, type: 2 }]);
});

// Les cas du Lobe gras. Carte : '#' mur, '.' libre, '2' étranger, '1' cellule du joueur hors du Lobe, 'L' cellule du joueur
// dans le Lobe, 'C' le cœur dont on lit le Lobe (dans son Lobe), 'K' un autre cœur (cellule du joueur, hors de ce Lobe).
function lireCas(lignes) {
  const W = lignes[0].length, lobe = [];
  let coeur = -1, autre = -1;
  const carte = lignes.map((l, y) => [...l].map((ch, x) => {
    if (ch === 'L' || ch === 'C') lobe.push(y * W + x);
    if (ch === 'C') coeur = [x, y];
    if (ch === 'K') autre = [x, y];
    return 'LCK'.includes(ch) ? '1' : ch;
  }).join(''));
  return { carte, lobe, coeur, autre };
}
function lobe(v, c) {
  const sortie = new Int32Array(LOBE_MAX + 2).fill(-5), n = lobeDe(v, c, sortie);
  assert.deepEqual([...sortie.subarray(n)], Array(LOBE_MAX + 2 - n).fill(-5), 'rien d\'écrit après le Lobe');
  return [...sortie.subarray(0, n)];
}
const coeur = ([x, y]) => ({ x, y, tresor: [60, 0, 0] });

test('vue-ecran : lobeDe, distance ≤ 15 sur les pas nominaux (29 cellules au plus)', () => {
  assert.deepEqual([PORTEE_LOBE, LOBE_MAX], [15, 29]);
  const A = lireCas([
    '##########',
    '#111L1111#',
    '#1LLLLL11#',
    '#1LLLLL11#',
    '#LLLCLLL1#',
    '#1LLLLL11#',
    '#1LLLLL11#',
    '#111L1111#',
    '#11111111#',
    '##########',
  ]);
  assert.equal(A.lobe.length, 29);
  assert.deepEqual(lobe(lire({ carte: A.carte, coeurs: [coeur(A.coeur)] }), 0), A.lobe, 'A : le losange entier');
  // Bord de maille sans mur : le losange est rogné à la maille (cœur en (1, 1)).
  const G = lireCas([
    'LLLL1111',
    'LCLLL111',
    'LLLL1111',
    'LLLL1111',
    '1L111111',
    '11111111',
    '11111111',
    '11111111',
  ]);
  assert.equal(G.lobe.length, 18);
  assert.deepEqual(lobe(lire({ carte: G.carte, coeurs: [coeur(G.coeur)] }), 0), G.lobe, 'G : rogné au bord de la maille');
});

test('vue-ecran : lobeDe, murs et cellules étrangères bloquants, diagonale fermée par un coin', () => {
  // B : une colonne de murs à droite du cœur ; (5, 2) et (5, 6) restent à 15 par le haut et par le bas.
  const B = lireCas([
    '##########',
    '#111L1111#',
    '#1LLLL111#',
    '#1LLL#111#',
    '#LLLC#111#',
    '#1LLL#111#',
    '#1LLLL111#',
    '#111L1111#',
    '#11111111#',
    '##########',
  ]);
  assert.equal(B.lobe.length, 20);
  assert.deepEqual(lobe(lire({ carte: B.carte, coeurs: [coeur(B.coeur)] }), 0), B.lobe, 'B : colonne de murs');
  // C : la même colonne en cellules étrangères.
  const Cc = B.carte.map(l => l.replaceAll('#', '2').replace(/^2/, '#').replace(/2$/, '#'));
  Cc[0] = B.carte[0]; Cc[9] = B.carte[9];
  assert.deepEqual(lobe(lire({ carte: Cc, coeurs: [coeur(B.coeur)] }), 0), B.lobe, 'C : colonne étrangère');
  // H : deux murs en coin au sud-est du cœur ; la diagonale vers (5, 5) est fermée, et (5, 5) n'est pas à 15 par
  // ailleurs (sans la règle du coin, elle serait à 7).
  const Hc = lireCas([
    '##########',
    '#111L1111#',
    '#1LLLL111#',
    '#1LLLLL11#',
    '#LLLC#111#',
    '#1LL#1111#',
    '#11L11111#',
    '#11111111#',
    '#11111111#',
    '##########',
  ]);
  assert.equal(Hc.lobe.length, 17);
  assert.deepEqual(lobe(lire({ carte: Hc.carte, coeurs: [coeur(Hc.coeur)] }), 0), Hc.lobe, 'H : coin de murs');
});

test('vue-ecran : lobeDe, corps délié exclu (composante des arêtes D > 0 du champ 5)', () => {
  const D = lireCas([
    '##########',
    '#1L111111#',
    '#LLL11111#',
    '#LLL11111#',
    '#LCL11111#',
    '#LLL11111#',
    '#LLL11111#',
    '#1L111111#',
    '#11111111#',
    '##########',
  ]);
  assert.equal(D.lobe.length, 17);
  // D1 : les deux corps séparés par une colonne libre ; le cœur voit les cellules de l'autre à 15 par le sol libre.
  const D1 = D.carte.map((l, y) => (y === 0 || y === 9 ? l : l.slice(0, 4) + '.' + l.slice(5)));
  assert.deepEqual(lobe(lire({ carte: D1, coeurs: [coeur(D.coeur)] }), 0), D.lobe, 'D1 : séparés par le sol');
  // D2 : les deux corps se touchent, mais toutes les arêtes entre les colonnes 3 et 4 sont coupées.
  const coupees = [];
  for (let y = 1; y <= 8; y++) {
    coupees.push([3, y, 4, y]);
    if (y < 8) coupees.push([3, y, 4, y + 1], [4, y, 3, y + 1]);
  }
  assert.deepEqual(lobe(lire({ carte: D.carte, coupees, coeurs: [coeur(D.coeur)] }), 0), D.lobe, 'D2 : arêtes coupées');
  // Une seule arête gardée relie les deux corps : tout redevient un corps, et le losange entier revient.
  const relie = lobe(lire({ carte: D.carte, coupees: coupees.slice(1), coeurs: [coeur(D.coeur)] }), 0);
  assert.equal(relie.length, 23, 'relié par l\'arête (3, 1)-(4, 1) : le losange, rogné par le mur de gauche (29 − 6)');
  // Un cœur placé avant, mais dans l'autre corps, ne prend rien à celui-ci.
  assert.deepEqual(lobe(lire({ carte: D.carte, coupees, coeurs: [coeur([5, 4]), coeur(D.coeur)] }), 1), D.lobe, 'cœur de l\'autre corps');
});

test('vue-ecran : lobeDe, une cellule à portée de deux cœurs va au premier de coeurs[]', () => {
  const E0 = lireCas([
    '##############',
    '#111L11111111#',
    '#1LLLLL111111#',
    '#1LLLLL111111#',
    '#LLLCLLLK1111#',
    '#1LLLLL111111#',
    '#1LLLLL111111#',
    '#111L11111111#',
    '#111111111111#',
    '##############',
  ]);
  const E1 = lireCas([
    '##############',
    '#1111111L1111#',
    '#111111LLLL11#',
    '#111111LLLL11#',
    '#111K111CLLL1#',
    '#111111LLLL11#',
    '#111111LLLL11#',
    '#1111111L1111#',
    '#111111111111#',
    '##############',
  ]);
  assert.deepEqual(E0.carte, E1.carte);
  assert.deepEqual([E0.lobe.length, E1.lobe.length], [29, 22]);
  const v = lire({ carte: E0.carte, coeurs: [coeur(E0.coeur), coeur(E1.coeur)] });
  assert.deepEqual(lobe(v, 0), E0.lobe, 'premier cœur : son losange entier');
  assert.deepEqual(lobe(v, 1), E1.lobe, 'second cœur : son losange moins les 7 cellules à portée du premier');
  // Dans l'autre ordre, c'est le cœur de droite qui garde son losange.
  const S0 = lireCas([
    '##############',
    '#1111111L1111#',
    '#11111LLLLL11#',
    '#11111LLLLL11#',
    '#111KLLLCLLL1#',
    '#11111LLLLL11#',
    '#11111LLLLL11#',
    '#1111111L1111#',
    '#111111111111#',
    '##############',
  ]);
  const S1 = lireCas([
    '##############',
    '#111L11111111#',
    '#1LLLL1111111#',
    '#1LLLL1111111#',
    '#LLLC111K1111#',
    '#1LLLL1111111#',
    '#1LLLL1111111#',
    '#111L11111111#',
    '#111111111111#',
    '##############',
  ]);
  assert.deepEqual([S0.lobe.length, S1.lobe.length], [29, 22]);
  const w = lire({ carte: E0.carte, coeurs: [coeur(S0.coeur), coeur(S1.coeur)] });
  assert.deepEqual(lobe(w, 0), S0.lobe);
  assert.deepEqual(lobe(w, 1), S1.lobe);
  // Deux cœurs sur la même cellule : le second n'a rien.
  assert.deepEqual(lobe(lire({ carte: E0.carte, coeurs: [coeur(E0.coeur), coeur(E0.coeur)] }), 1), []);
});

test('vue-ecran : lobeDe, ligne de cœur vide, cœur hors du joueur, arguments refusés', () => {
  const carte = ['######', '#11..#', '#12..#', '######'];
  assert.deepEqual(lobe(lire({ carte }), 0), [], 'aucun cœur : ligne vide');
  assert.deepEqual(lobe(lire({ carte, coeurs: [coeur([3, 1])] }), 0), [], 'cœur sur le sol libre');
  assert.deepEqual(lobe(lire({ carte, coeurs: [coeur([2, 2])] }), 0), [], 'cœur sur une cellule étrangère');
  assert.deepEqual(lobe(lire({ carte, coeurs: [coeur([1, 1])] }), 0), [7, 8, 13], 'cœur en (1, 1) : ses trois cellules');
  assert.deepEqual(lobe(lire({ carte, coeurs: [coeur([1, 1])] }), 3), [], 'ligne 3 vide');
  const v = lire({ carte, coeurs: [coeur([1, 1])] });
  for (const c of [-1, 4, 1.5, '0']) assert.throws(() => lobeDe(v, c, new Int32Array(LOBE_MAX)), RangeError, String(c));
  assert.throws(() => lobeDe(v, 0, new Int32Array(LOBE_MAX - 1)), RangeError);
  assert.throws(() => lobeDe(v, 0, []), RangeError);
});

// Mesuré dans un processus à part, après chauffe, comme pour le lecteur : distancesCorps, gisementDe, tacheDe, jetonsVus
// (avec sa sortie) et lobeDe n'allouent rien.
test('vue-ecran : aucune allocation (distancesCorps, gisementDe, tacheDe, jetonsVus avec sortie, lobeDe)', () => {
  const r = spawnSync(process.execPath, ['--expose-gc', '--no-concurrent-recompilation',
    fileURLToPath(new URL('./aides/allocations-trame.mjs', import.meta.url)), 'vue'], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  const m = JSON.parse(r.stdout.trim().split('\n').pop());
  assert.equal(m.groupe, 'vue');
  assert.equal(m.ramassages, 0, r.stdout);
  assert.ok(m.nouveaux < 1024, `${m.nouveaux} octets pour ${m.appels} appels\n${r.stdout}`);
});

// Contrôle final du lot C, arbitrage 3 : la carte de fin disait « 4 flocons tenus » quand F0 (hors de l'objectif d'Éveil,
// exclus [0]) restait tenu à côté des trois flocons de l'objectif. Elle compte les flocons de l'objectif : le progrès du
// champ 14, que la règle du lieu calcule hors des exclus, et jamais les gisements tenus du champ 7.
test('carte de fin : les flocons tenus sont ceux de l\'objectif (champ 14, F0 exclu), pas tous les gisements tenus', () => {
  const W = 20, H = 20, proprio = new Uint8Array(W * H);
  const gisements = [0, 1, 2, 3].map(n => ({ numero: n, x: 3 + 4 * n, y: 5, reste: 50, tenu: 1 }));
  const vue = lire({ W, H, proprio, gisements, objectif: { id: 1, progres: 3, cible: 3 } });
  assert.deepEqual(floconsFin(vue), { tenus: 3, cible: 3 });
  // en cours d'objectif : F0 et F1 tenus, F0 exclu, progrès 1
  const v2 = lire({ W, H, proprio, gisements: gisements.map((g, k) => ({ ...g, tenu: k < 2 ? 1 : 0 })), objectif: { id: 1, progres: 1, cible: 3 } });
  assert.deepEqual(floconsFin(v2), { tenus: 1, cible: 3 });
});
