// Le lecteur de trame (src/interface/lecteur-trame.js) sur des trames fabriquées (tests/aides/fabrique-trame.mjs) : aller-
// retour champ par champ, octets aux décalages du § 3.5 relus sans le lecteur, une vue par tampon (3 au plus), tampons
// refusés, tables de codes réexportées, et aucune allocation après les trois premières trames.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import * as L from '../src/interface/lecteur-trame.js';
import * as F from '../src/logique/trame-format.js';
import { fabriquerTrame } from './aides/fabrique-trame.mjs';

const f32 = Math.fround;

// Une petite maille dont chaque champ porte des valeurs reconnaissables. '#' mur, '.' libre, '1' à '4' organisme.
const CARTE = [
  '########',
  '#11..2.#',
  '#111.2.#',
  '#.1#...#',
  '#..1..1#',
  '########',
];
const W = 8, H = 6, N = W * H, id = (x, y) => y * W + x;
const RICHE = {
  carte: CARTE, tic: 125,
  m: (x, y) => 1 + x / 8 + y / 64, sat: (x, y) => 0.5 + x / 16, jeunesse: (x, y) => y / 8, stock: (x, y) => x * y / 10,
  phi: (x, y) => 0.25 + x / 32, structure: (x, y) => (x === 2 ? 3 : 0),
  revele: (x, y) => x < 4, resteSol: (x, y) => 10 + x + y / 4,
  coupees: [[1, 1, 2, 1]], aretes: [{ x: 2, y: 2, k: F.ARETE_S, D: 7.5, Qm: -0.25 }, { x: 1, y: 2, k: F.ARETE_E, Qm: 1.5 }],
  gisements: [{ numero: 0, x: 2, y: 2, reste: 299.5, resteInitial: 300, debit: 1.25, tenu: 1, rayon: 2 }, { numero: 3, x: 6, y: 4, reste: 18 }],
  taches: [{ numero: 4, cx: 5, cy: 3, rayon: 8, classe: 2 }, { numero: 2, cx: 1, cy: 4 }],
  epingles: [{ numero: 7, x: 6, y: 1, type: 'etendue', t0: 120 }],
  jetons: { verrous: [{}, { fin: 180, x: 4, y: 4, type: 'gisement' }] },
  coeurs: [{ x: 2, y: 2, tresor: [12.5, 0, 0], plafond: [60, 0, 0], repu: [true, false, true], provisoire: true, faim: 2, cible: [5, 4] }],
  bilan: { S: { revenu: 15, entretien: 2, pertes: 0.5, echanges: -1, surplus: 11.5, arrondi: 0.25, ecart: -0.125 }, P: { echanges: 3 } },
  lignes: { S: [1, 2, 3, 4, 5, 6, 7, 8], M: [0, 0, 0, 0, 0, 0, 0, 9.5] },
  delie: { n: 2, x: 4.75 },
  objectif: { id: 1, progres: 2, cible: 3, fin: 4800 },
  structures: [{ numero: 4, t: 0, c: 1, x: 2, y: 2, sursis: true, longueur: 9 }, { numero: 1, t: 5, x: 1, y: 2, longueur: 3 }],
  troncons: [{ x0: 1, y0: 1, x1: 2, y1: 3, debit: 6.5, classe: 2 }],
  evenements: [{ type: 'gisementRevele', a1: 3, a2: 1 }, { type: F.EVENEMENTS.refus, a1: 1, a2: 2, a3: 0 }, { type: 'lieuPerdu', a1: 2 }],
};

test('lecteur : aller-retour fabrique → lecteur, champ par champ', () => {
  const v = L.creerLecteur().lire(fabriquerTrame(RICHE));
  assert.deepEqual([v.tic, v.pouls, v.W, v.H, v.N, v.vivantes], [125, 2, W, H, N, 10]);
  const joueur = i => CARTE[(i / W) | 0][i % W] === '1';
  for (let i = 0; i < N; i++) {
    const x = i % W, y = (i / W) | 0, ch = CARTE[y][x];
    assert.equal(v.proprio[i], ch === '#' ? 255 : ch === '.' ? 0 : Number(ch), `proprio ${x},${y}`);
    const attendu = joueur(i) ? [f32(1 + x / 8 + y / 64), f32(0.5 + x / 16), f32(y / 8), f32(x * y / 10)] : [0, 0, 0, 0];
    assert.deepEqual([...v.cellules.subarray(4 * i, 4 * i + 4)], attendu, `cellules ${x},${y}`);
    assert.equal(v.phi[i], joueur(i) ? f32(0.25 + x / 32) : 0, `phi ${x},${y}`);
    assert.equal(v.structure[i], x === 2 ? 3 : 0, `structure ${x},${y}`);
    assert.equal(v.revele[i], x < 4 ? 1 : 0, `revele ${x},${y}`);
    assert.equal(v.resteSol[i], x < 4 ? f32(10 + x + y / 4) : 0, `resteSol ${x},${y} : 0 hors du révélé`);
  }
  // Veines : D = 1 sur chaque pas ouvert entre deux cellules du joueur, sauf l'arête coupée et celle réglée.
  const D = (x, y, k) => v.veines[8 * id(x, y) + F.VE_D + k], Qm = (x, y, k) => v.veines[8 * id(x, y) + F.VE_QM + k];
  assert.equal(D(1, 1, F.ARETE_E), 0, 'arête coupée');
  assert.equal(D(1, 1, F.ARETE_SE), 1, 'diagonale ouverte, ses deux coins au joueur');
  assert.equal(D(2, 1, F.ARETE_SO), 1);
  assert.equal(D(2, 2, F.ARETE_E), 1);
  assert.equal(D(2, 2, F.ARETE_S), 7.5, 'arête réglée');
  assert.equal(Qm(2, 2, F.ARETE_S), -0.25);
  assert.equal(D(1, 2, F.ARETE_E), 1, 'Qm réglé seul : D par défaut');
  assert.equal(Qm(1, 2, F.ARETE_E), 1.5);
  assert.equal(D(1, 2, F.ARETE_SE), 1, 'coin libre : la diagonale reste ouverte');
  assert.equal(D(2, 3, F.ARETE_SE), 0, 'coin en mur : diagonale fermée');
  assert.equal(D(3, 2, F.ARETE_SO), 0, 'coin en mur : diagonale fermée');
  assert.equal(D(2, 2, F.ARETE_SE), 0, 'vers un mur : pas d\'arête');
  assert.equal(D(3, 4, F.ARETE_E), 0, 'vers le sol libre : pas d\'arête');
  assert.equal(D(6, 4, F.ARETE_E), 0);
  let aretes = 0;
  for (let i = 0; i < N; i++) for (let k = 0; k < 4; k++) if (v.veines[8 * i + k] > 0) aretes++;
  assert.equal(aretes, 9, 'les arêtes du joueur : (1,1) S et SE, (2,1) S, SE et SO, (1,2) E et SE, (2,2) E et S ; aucune autre');
  // Listes.
  const ligne = (t, r, l) => [...t.subarray(r * l, r * l + l)];
  assert.deepEqual(ligne(v.gisements, 0, 7), [0, 2, 2, 299.5, 300, 1.25, 5]);
  assert.deepEqual(ligne(v.gisements, 1, 7), [3, 6, 4, 18, 18, 0, 4], 'reste initial = reste, débit 0, tenu 0, rayon 2 par défaut');
  for (let r = 2; r < 32; r++) assert.equal(v.gisements[7 * r], -1, `gisement ${r} : ligne vide`);
  assert.deepEqual(ligne(v.taches, 0, 5), [4, 5, 3, 8, 2]);
  assert.deepEqual(ligne(v.taches, 1, 5), [2, 1, 4, 8, 1], 'rayon 8 et classe moyenne par défaut');
  for (let r = 2; r < 32; r++) assert.equal(v.taches[5 * r], -1);
  assert.deepEqual(ligne(v.epingles, 0, 5), [7, 6, 1, 2, 120]);
  for (let r = 1; r < 6; r++) assert.deepEqual(ligne(v.epingles, r, 5), [-1, 0, 0, 0, 0]);
  assert.equal(v.jetons[F.JE_LIBRES], 0, 'par défaut : 2 jetons, moins les épingles et les jetons verrouillés');
  assert.deepEqual([...v.jetons.subarray(1, 25)], [-1, -1, -1, 0, 180, 4, 4, 1, ...Array(4).fill([-1, -1, -1, 0]).flat()]);
  assert.deepEqual(ligne(v.coeurs, 0, 12), [2, 2, 12.5, 0, 0, 60, 0, 0, 1 + 4 + 8, 2, 5, 4]);
  for (let r = 1; r < 4; r++) assert.deepEqual(ligne(v.coeurs, r, 12), [-1, ...Array(11).fill(0)], `cœur ${r} : ligne vide`);
  assert.deepEqual([...v.bilan], [15, 2, 0.5, -1, 11.5, 0.25, -0.125, 0, 0, 0, 3, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
  assert.deepEqual([...v.lignes], [1, 2, 3, 4, 5, 6, 7, 8, ...Array(8).fill(0), 0, 0, 0, 0, 0, 0, 0, 9.5]);
  assert.equal(v.delieN, 2); assert.equal(v.delieX, 4.75);
  // refondu au lot U1a du J3 (U1-3, décision 125 b : OB_GISEMENT et OB_ETAPE au champ 14, deux Int32 de plus, les champs 15 à 46 décalés de 8 octets ; la trame fait 78·N + 17 432 octets) ; forme d'avant : « assert.deepEqual([...v.objectif], [1, 2, 3, 4800]); »
  assert.deepEqual([...v.objectif], [1, 2, 3, 4800, -1, -1]);
  assert.deepEqual(ligne(v.structures, 0, 5), [4, 16, 2, 2, 1 + 2 * 9]);
  assert.deepEqual(ligne(v.structures, 1, 5), [1, 5, 1, 2, 6]);
  for (let r = 2; r < 64; r++) assert.equal(v.structures[5 * r], -1);
  assert.deepEqual(ligne(v.troncons, 0, 6), [1, 1, 2, 3, 6.5, 2]);
  for (let r = 1; r < 256; r++) assert.equal(v.troncons[6 * r], -1);
  assert.deepEqual(ligne(v.evenements, 0, 4), [1, 3, 1, 0]);
  assert.deepEqual(ligne(v.evenements, 1, 4), [14, 1, 2, 0]);
  assert.deepEqual(ligne(v.evenements, 2, 4), [21, 2, 0, 0]);
  for (let r = 3; r < 32; r++) assert.deepEqual(ligne(v.evenements, r, 4), [0, 0, 0, 0], 'événement vide : type 0');
});

test('fabrique : les octets sont aux décalages du § 3.5 (relus sans le lecteur, petit-boutistes)', () => {
  const t = fabriquerTrame(RICHE), o = new DataView(t), n = N;
  // refondu au lot C2 du J3 (J3-19, décision 70 c : les six essais de taille refondus une fois ; champs 36 à 38) ; forme
  // d'avant : « assert.equal(t.byteLength, 63 * n + 13812, 'refondu au J2 … : 63·N + 13 812 octets, au J1 59·N + 9 788') »
  // refondu à la tâche I1b du J3 (décision 82 d : le champ 38 gagne les colonnes RE_EQ_0 à RE_EQ_2, 32 × 9 Float32, 1 152 octets ; les essais de taille refondus une fois) ; forme d'avant : « assert.equal(t.byteLength, 76 * n + 14580, '… au lot C2 du J3 : 76·N + 14 580') »
  // refondu à la tâche I2 du J3 (décisions 85 d et 89 b : les champs 39 à 45 suivent le champ 38, la trame fait 78·N + 17 412 octets ; les essais de taille refondus une fois) ; forme d'avant : « assert.equal(t.byteLength, 76 * n + 14964, … ; à I1b : 76·N + 14 964') »
  // refondu à la tâche I2b du J3 (décision 92 e : le champ 46, autodigestion, suit le champ 45 ; la trame fait 78·N + 17 424 octets ; les essais de taille refondus une fois) ; forme d'avant : « assert.equal(t.byteLength, 78 * n + 17412, … ; à I2 : 78·N + 17 412') »
  // refondu au lot U1a du J3 (U1-3, décision 125 b : OB_GISEMENT et OB_ETAPE au champ 14, deux Int32 de plus, les champs 15 à 46 décalés de 8 octets ; la trame fait 78·N + 17 432 octets) ; forme d'avant : « assert.equal(t.byteLength, 78 * n + 17424, 'refondu au J2 (cahier du jalon 2, § 3.5) : 63·N + 13 812 octets, au J1 59·N + 9 788 ; au lot C2 du J3 : 76·N + 14 580 ; à I1b : 76·N + 14 964 ; à I2 : 78·N + 17 412 ; à I2b : 78·N + 17 424'); »
  // refondu au lot V1 du J3 (décision 148 b : le champ 47, « Voies de la rivale », Int32 × 4, suit le champ 46 ; la trame fait 78·N + 17 448 octets) ; forme d'avant : « assert.equal(t.byteLength, 78 * n + 17432, 'refondu au J2 (cahier du jalon 2, § 3.5) : 63·N + 13 812 octets, au J1 59·N + 9 788 ; au lot C2 du J3 : 76·N + 14 580 ; à I1b : 76·N + 14 964 ; à I2 : 78·N + 17 412 ; à I2b : 78·N + 17 424 ; au lot U1a : 78·N + 17 432'); »
  // refondu au lot S1-1a (docs/v2/s1/SPEC.md § 3.1 : le champ 50, « Ordres et routes », Int32 × 6 × 17, suit le champ 47, 48 et 49 réservés ; la trame fait 78·N + 17 856 octets) ; forme d'avant : « assert.equal(t.byteLength, 78 * n + 17448, 'refondu au J2 (cahier du jalon 2, § 3.5) : 63·N + 13 812 octets, au J1 59·N + 9 788 ; au lot C2 du J3 : 76·N + 14 580 ; à I1b : 76·N + 14 964 ; à I2 : 78·N + 17 412 ; à I2b : 78·N + 17 424 ; au lot U1a : 78·N + 17 432 ; au lot V1 : 78·N + 17 448'); »
  // refondu au lot S1-1c (docs/v2/s1/SPEC.md § 2.11, § 2.17 et § 3.1 : les champs 48, « Échéances », Int32 × 6 × 8, et 49, « Budget du pouls », Float32 × 8, suivent le champ 50 ; la trame fait 78·N + 18 080 octets) ; forme d'avant : « assert.equal(t.byteLength, 78 * n + 17856, 'refondu au J2 (cahier du jalon 2, § 3.5) : 63·N + 13 812 octets, au J1 59·N + 9 788 ; au lot C2 du J3 : 76·N + 14 580 ; à I1b : 76·N + 14 964 ; à I2 : 78·N + 17 412 ; à I2b : 78·N + 17 424 ; au lot U1a : 78·N + 17 432 ; au lot V1 : 78·N + 17 448 ; au lot S1-1a : 78·N + 17 856'); »
  // refondu à la décision 162 (e) (cahier du J3, § 0.44 : le champ 51, « Vivres de la rivale », Int32 × 6, suit le champ 49 ; la trame fait 78·N + 18 104 octets) ; forme d'avant : « assert.equal(t.byteLength, 78 * n + 18080, 'refondu au J2 (cahier du jalon 2, § 3.5) : 63·N + 13 812 octets, au J1 59·N + 9 788 ; au lot C2 du J3 : 76·N + 14 580 ; à I1b : 76·N + 14 964 ; à I2 : 78·N + 17 412 ; à I2b : 7… »
  // refondu à la décision 172 (c) (cahier du J3, § 0.54 : les champs 52, « Chemins des cœurs », Int32 × 9 × 4, et 53, « Portée de la Lame », Uint8 × N, suivent le champ 51 ; la trame fait 79·N + 18 248 octets) ; forme d'avant : « assert.equal(t.byteLength, 78 * n + 18104, 'refondu au J2 (cahier du jalon 2, § 3.5) : 63·N + 13 812 octets, au J1 59·N + 9 788 ; au lot C2 du J3 : 76·N + 14 580 ; à I1b : 76·N + 14 964 ; à I2 : 78·N + 17 412 ; à I2b : 78·N + 17 424 ; au lot U1a : 78·N + 17 43… »
  // refondu à la décision 194 (b et d) (cahier du J3, § 0.76 : le champ 54, « Coups du joueur sur la rivale », Int32 × 9, suit le champ 53 ; le champ 55, « Comptes du gain », Float32 × 44, le suit ; puis à la décision 182 (c), § 0.64 : le champ 56, « Chemins de la Poussée », Int32 × 30 × 2, suit le champ 55 ; la trame fait 79·N + 18 700 octets) ; forme d'avant : « assert.equal(t.byteLength, 79 * n + 18248, 'refondu au J2 (cahier du jalon 2, § 3.5) : 63·N + 13 812 octets, au J1 59·N + 9 788 ; au lot C2 du J3 : 76·N + 14 580 ; à I1b : 76·N + 14 964 ; à I2 : 78·N + 17 412 ; à I2b : 78·N + 17 424 ; au lot U1a : 78·N + 17 432 ; au lot V1 : 78·N + 17 448 ; au lot S… »
  // refondu à la décision 203 (d) (cahier du J3, § 0.85 : le champ 58, « Seconds cœurs et cœur pressé », Int32 8 × 8 puis × 6, suit le champ 56 ; la trame fait 79·N + 18 980 octets) ; forme d'avant : « 79 * n + 18700 »
  // refondu à la décision 199 (b) (cahier du J3, § 0.81 : le champ 59, « Passages des Appels », Int32 × 18 × 6, suit le champ 56 ; la trame fait 79·N + 19 132 octets) ; forme d'avant : « assert.equal(t.byteLength, 79 * n + 18700, 'refondu au J2 (cahier du jalon 2, § 3.5) : 63·N + 13 812 octets, au J1 59·N + 9 788 ; au lot C2 du J3 : 76·N + 14 580 ; à I1b : 76·N + 14 964 ; à I2 : 78·N + 17 412 ; à I2b : 78·N + 17 424 ; au lot U1a : 78·N + 17 432 ; au lot V1 : 78·N + 17 448 ; au lot S1-1a : 78·N + 17 856 ; au lot S1-1c : 78·N + 18 080 ; à la décision 162 : 78·N + 18 104 ; à la décision 172 : 79·N + 18 248 ; à la réunion de T2b : 79·N + 18 700'); »
  // à la quatrième réunion (T2b-5 et T2b-1c), les deux ensemble : 58, puis 59, 79·N + 19 412 octets
  // à la réunion de T3-1 (décision 230 a : le champ 60, trajets) et de T2b-10 (décisions 218 et 224 d), les champs 57 et 61 suivent le champ 60 : 61 champs, 80·N + 20 208 octets
  // à la décision 266 (c) (lot T2b-22), le champ 63 suit le champ 61 : 62 champs, 80·N + 20 328 octets
  assert.equal(t.byteLength, 80 * n + 20328, 'refondu au J2 (cahier du jalon 2, § 3.5) : 63·N + 13 812 octets, au J1 59·N + 9 788 ; au lot C2 du J3 : 76·N + 14 580 ; à I1b : 76·N + 14 964 ; à I2 : 78·N + 17 412 ; à I2b : 78·N + 17 424 ; au lot U1a : 78·N + 17 432 ; au lot V1 : 78·N + 17 448 ; au lot S1-1a : 78·N + 17 856 ; au lot S1-1c : 78·N + 18 080 ; à la décision 162 : 78·N + 18 104 ; à la décision 172 : 79·N + 18 248 ; à la réunion de T2b : 79·N + 18 700 ; avec le champ 59 : 79·N + 19 412 ; à la décision 266 : 80·N + 20 328');
  assert.deepEqual([0, 4, 8, 12, 16].map(a => o.getUint32(a, true)), [125, 2, W, H, 10]);
  const i = id(2, 3);
  assert.equal(o.getFloat32(20 + 16 * i + 4, true), f32(0.5 + 2 / 16), 'sat de (2, 3)');
  assert.equal(o.getUint8(20 + 16 * n + id(5, 1)), 2, 'propriétaire');
  assert.equal(o.getUint8(20 + 16 * n + id(3, 3)), 255, 'mur');
  assert.equal(o.getUint8(20 + 17 * n + id(2, 4)), 3, 'structure par cellule');
  assert.equal(o.getFloat32(20 + 18 * n + 32 * id(2, 2) + 4, true), 7.5, 'D_S de (2, 2)');
  assert.equal(o.getFloat32(20 + 18 * n + 32 * id(2, 2) + 20, true), -0.25, 'Qm_S de (2, 2)');
  assert.equal(o.getUint8(20 + 50 * n + id(3, 1)), 1, 'révélé');
  assert.equal(o.getFloat32(20 + 51 * n + 4 * id(1, 4), true), 12, 'reste du sol');
  assert.equal(o.getFloat32(20 + 55 * n + 24, true), 5, 'gisement 0 : tenu + 2·rayon');
  assert.equal(o.getFloat32(20 + 55 * n + 28 + 12, true), 18, 'gisement 1 : reste');
  assert.equal(o.getInt16(916 + 55 * n + 10 + 2, true), 1, 'tache 1 : cx');
  assert.equal(o.getInt16(916 + 55 * n + 8, true), 2, 'tache 0 : classe');
  assert.equal(o.getInt32(1236 + 55 * n + 12, true), 2, 'épingle 0 : type');
  assert.equal(o.getInt32(1236 + 55 * n + 20, true), -1, 'épingle 1 : ligne vide');
  assert.equal(o.getInt32(1356 + 55 * n, true), 0, 'jetons libres');
  assert.equal(o.getInt32(1356 + 55 * n + 4 + 16, true), 180, 'jeton 1 : fin du verrou');
  assert.equal(o.getInt32(1356 + 55 * n + 4 + 16 + 12, true), 1, 'jeton 1 : type de la cible');
  assert.equal(o.getFloat32(1456 + 55 * n + 32, true), 13, 'cœur 0 : repu');
  assert.equal(o.getFloat32(1456 + 55 * n + 48, true), -1, 'cœur 1 : ligne vide');
  assert.equal(o.getFloat32(1648 + 55 * n + 4 * 10, true), 3, 'bilan : Échanges de P');
  assert.equal(o.getInt32(1732 + 55 * n, true), 2, 'délié : n');
  assert.equal(o.getFloat32(1736 + 55 * n, true), 4.75, 'délié : x');
  assert.equal(o.getInt32(1740 + 55 * n + 12, true), 4800, 'objectif : fin');
  // refondu au lot U1a du J3 (U1-3, décision 125 b : OB_GISEMENT et OB_ETAPE au champ 14, deux Int32 de plus, les champs 15 à 46 décalés de 8 octets ; la trame fait 78·N + 17 432 octets) ; forme d'avant : « assert.equal(o.getInt32(1756 + 55 * n + 4, true), 16, 'structure 0 : Artère'); »
  assert.equal(o.getInt32(1764 + 55 * n + 4, true), 16, 'structure 0 : Artère');
  // refondu au lot U1a du J3 (U1-3, décision 125 b : OB_GISEMENT et OB_ETAPE au champ 14, deux Int32 de plus, les champs 15 à 46 décalés de 8 octets ; la trame fait 78·N + 17 432 octets) ; forme d'avant : « assert.equal(o.getInt32(1756 + 55 * n + 20 + 16, true), 6, 'structure 1 : état'); »
  assert.equal(o.getInt32(1764 + 55 * n + 20 + 16, true), 6, 'structure 1 : état');
  // refondu au lot U1a du J3 (U1-3, décision 125 b : OB_GISEMENT et OB_ETAPE au champ 14, deux Int32 de plus, les champs 15 à 46 décalés de 8 octets ; la trame fait 78·N + 17 432 octets) ; forme d'avant : « assert.equal(o.getFloat32(3036 + 55 * n + 20, true), 2, 'tronçon 0 : classe'); »
  assert.equal(o.getFloat32(3044 + 55 * n + 20, true), 2, 'tronçon 0 : classe');
  // refondu au lot U1a du J3 (U1-3, décision 125 b : OB_GISEMENT et OB_ETAPE au champ 14, deux Int32 de plus, les champs 15 à 46 décalés de 8 octets ; la trame fait 78·N + 17 432 octets) ; forme d'avant : « assert.equal(o.getInt32(9180 + 55 * n + 16 + 4, true), 1, 'événement 1 : a1'); »
  assert.equal(o.getInt32(9188 + 55 * n + 16 + 4, true), 1, 'événement 1 : a1');
  // refondu au lot U1a du J3 (U1-3, décision 125 b : OB_GISEMENT et OB_ETAPE au champ 14, deux Int32 de plus, les champs 15 à 46 décalés de 8 octets ; la trame fait 78·N + 17 432 octets) ; forme d'avant : « assert.equal(o.getFloat32(9692 + 55 * n + 4 * 23, true), 9.5, 'lignes : L7 de M'); »
  assert.equal(o.getFloat32(9700 + 55 * n + 4 * 23, true), 9.5, 'lignes : L7 de M');
  // refondu au lot U1a du J3 (U1-3, décision 125 b : OB_GISEMENT et OB_ETAPE au champ 14, deux Int32 de plus, les champs 15 à 46 décalés de 8 octets ; la trame fait 78·N + 17 432 octets) ; forme d'avant : « assert.equal(o.getFloat32(9788 + 55 * n + 4 * id(6, 4), true), f32(0.25 + 6 / 32), 'phi de (6, 4)'); »
  assert.equal(o.getFloat32(9796 + 55 * n + 4 * id(6, 4), true), f32(0.25 + 6 / 32), 'phi de (6, 4)');
});

test('fabrique : description refusée', () => {
  const trop = (k, n) => ({ W: 4, H: 4, [k]: Array.from({ length: n }, (_, r) => ({ numero: r, x: 1, y: 1, cx: 1, cy: 1, x0: 1, y0: 1, x1: 1, y1: 1, t: 0, type: 1 })) });
  for (const [k, n] of [['gisements', 33], ['taches', 33], ['epingles', 7], ['coeurs', 5], ['structures', 65], ['troncons', 257], ['evenements', 33]])
    assert.throws(() => fabriquerTrame(trop(k, n)), RangeError, k);
  assert.throws(() => fabriquerTrame({ W: 4, H: 4, jetons: { verrous: Array(7).fill({}) } }), RangeError);
  assert.throws(() => fabriquerTrame({ carte: ['####', '#1.', '####', '####'] }), RangeError, 'lignes de longueurs inégales');
  assert.throws(() => fabriquerTrame({ carte: ['####', '#x.#', '#..#', '####'] }), RangeError, 'caractère inconnu');
  assert.throws(() => fabriquerTrame({ W: 4, H: 4, carte: ['##', '##'] }), RangeError, 'carte et maille différentes');
  assert.throws(() => fabriquerTrame({ W: 3, H: 4 }), RangeError, 'maille impaire');
  assert.throws(() => fabriquerTrame({ W: 4, H: 4, evenements: [{ type: 'inconnu' }] }), RangeError, 'événement inconnu');
  assert.throws(() => fabriquerTrame({ W: 4, H: 4 }, new ArrayBuffer(10)), RangeError, 'tampon trop court');
});

test('lecteur : une vue par tampon, trois au plus, recâblée sur son tampon', () => {
  const lecteur = L.creerLecteur(), d = { W: 6, H: 4 };
  const [A, B, C, D] = [1, 2, 3, 4].map(tic => fabriquerTrame({ ...d, tic }));
  const vA = lecteur.lire(A);
  assert.deepEqual(Object.keys(vA), ['tic', 'pouls', 'W', 'H', 'N', 'vivantes', 'cellules', 'proprio', 'structure', 'veines', 'revele',
    'resteSol', 'gisements', 'taches', 'epingles', 'jetons', 'coeurs', 'bilan', 'delieN', 'delieX', 'objectif', 'structures', 'troncons',
    'evenements', 'lignes', 'phi',
    // refondé au J2 (tâche I0 du lot I ; cahier du jalon 2, § 3.5 et § 8, « test d'une règle retirée ») : la vue porte aussi
    // les parties des champs 20 à 35, dans l'ordre de la disposition ; l'ancienne liste s'arrêtait à phi
    'territoire', 'contact', 'fantome', 'souches', 'intentionsAutres', 'feuilles', 'observateur', 'annonces', 'poussees',
    'mercisCicatrices', 'tableauBord', 'pioche', 'apercusCartes', 'pause', 'additionFantome', 'structuresAutres', 'marques', 'profilFin',
    'contactIndices', 'contactForces', 'epinglesJetons',
    // refondu au lot C2 du J3 (J3-19, point 4 : lecteur-trame.js lit les champs neufs par nom ; cahier du jalon 3, partie 1
    // § 5.4) : la vue porte aussi les parties des champs 36 à 38 ; l'ancienne liste s'arrêtait à epinglesJetons
    'cellulesP', 'tissus', 'retenue',
    // refondu à la tâche I2 du J3 (décisions 85 d et 89 b : les champs 39 à 45 suivent le champ 38) : la vue porte les parties des champs 39 à 45 ; la liste d'avant s'arrêtait à 'retenue'
    'relations', 'phage', 'sitesOrgane', 'ambitions', 'selHab', 'objectifActe', 'apercuActe',
    // refondu à la tâche I2b du J3 (décision 92 e : le champ 46, autodigestion, suit le champ 45 ; la trame fait 78·N + 17 424 octets ; les essais de taille refondus une fois) ; forme d'avant : la liste close sur 'apercuActe'
    // refondu au lot V1 du J3 (décision 148 b : le champ 47, « Voies de la rivale », Int32 × 4, suit le champ 46 ; la trame fait 78·N + 17 448 octets) ; forme d'avant : « 'autodigestion'], »
    // refondu au lot S1-1a (docs/v2/s1/SPEC.md § 3.1 : le champ 50, « Ordres et routes », Int32 × 6 × 17, suit le champ 47, 48 et 49 réservés ; la trame fait 78·N + 17 856 octets) ; forme d'avant : « 'autodigestion', 'voies'], »
    // refondu au lot S1-1c (docs/v2/s1/SPEC.md § 2.11, § 2.17 et § 3.1 : les champs 48, « Échéances », Int32 × 6 × 8, et 49, « Budget du pouls », Float32 × 8, suivent le champ 50 ; la trame fait 78·N + 18 080 octets) ; forme d'avant : « 'autodigestion', 'voies', 'ordres'], »
    // refondu à la décision 162 (e) (cahier du J3, § 0.44 : le champ 51, « Vivres de la rivale », Int32 × 6, suit le champ 49 ; la trame fait 78·N + 18 104 octets) ; forme d'avant : « 'autodigestion', 'voies', 'ordres', 'echeances', 'budget'], »
    // refondu à la décision 172 (c) (cahier du J3, § 0.54 : les champs 52, « Chemins des cœurs », Int32 × 9 × 4, et 53, « Portée de la Lame », Uint8 × N, suivent le champ 51 ; la trame fait 79·N + 18 248 octets) ; forme d'avant : « 'autodigestion', 'voies', 'ordres', 'echeances', 'budget', 'vivres'], »
    // refondu à la décision 194 (b et d) (cahier du J3, § 0.76 : le champ 54, « Coups du joueur sur la rivale », Int32 × 9, suit le champ 53 ; le champ 55, « Comptes du gain », Float32 × 44, le suit ; puis à la décision 182 (c), § 0.64 : le champ 56, « Chemins de la Poussée », Int32 × 30 × 2, suit le champ 55 ; la trame fait 79·N + 18 700 octets) ; forme d'avant : « 'autodigestion', 'voies', 'ordres', 'echeances', 'budget', 'vivres', 'chemins', 'porteeLame'], »
    // refondu à la décision 203 (d) (cahier du J3, § 0.85 : le champ 58, « Seconds cœurs et cœur pressé », Int32 8 × 8 puis × 6, suit le champ 56 ; la trame fait 79·N + 18 980 octets) ; forme d'avant : « 'cheminsPoussee'] »
    // refondu à la décision 199 (b) (cahier du J3, § 0.81 : le champ 59, « Passages des Appels », Int32 × 18 × 6, suit le champ 56 ; la trame fait 79·N + 19 132 octets) ; forme d'avant : « 'autodigestion', 'voies', 'ordres', 'echeances', 'budget', 'vivres', 'chemins', 'porteeLame', 'coups', 'comptes', 'cheminsPoussee'], »
    // à la quatrième réunion (T2b-5 et T2b-1c), les deux ensemble : 58, puis 59, 79·N + 19 412 octets
    // à la réunion de T3-1 (décision 230 a : le champ 60, trajets) et de T2b-10 (décisions 218 et 224 d), les champs 57 et 61 suivent le champ 60 : 61 champs, 80·N + 20 208 octets
    // à la décision 266 (c) (lot T2b-22), le champ 63 suit le champ 61 : 62 champs, 80·N + 20 328 octets
    'autodigestion', 'voies', 'ordres', 'echeances', 'budget', 'vivres', 'chemins', 'porteeLame', 'coups', 'comptes', 'cheminsPoussee', 'seconds', 'presse', 'passages', 'trajets', 'repas', 'repasFlocons', 'repasPhrase', 'traitsAnnonces', 'tauxHate', 'refusPoussees', 'plaiesTouchees'],
    'les champs de la vue (§ 3.7 du J1, § 3.5 du J2, § 5.4 de la partie 1 du J3, § 3.1 du J3), et N');
  const n = 24, longueurs = { cellules: 4 * n, proprio: n, structure: n, veines: 8 * n, revele: n, resteSol: n, gisements: 224, taches: 160,
    // refondu au lot U1a du J3 (U1-3, décision 125 b : OB_GISEMENT et OB_ETAPE au champ 14, deux Int32 de plus, les champs 15 à 46 décalés de 8 octets ; la trame fait 78·N + 17 432 octets) ; forme d'avant : « epingles: 30, jetons: 25, coeurs: 48, bilan: 21, objectif: 4, structures: 320, troncons: 1536, evenements: 128, lignes: 24, phi: n }; »
    epingles: 30, jetons: 25, coeurs: 48, bilan: 21, objectif: 6, structures: 320, troncons: 1536, evenements: 128, lignes: 24, phi: n };
  const types = { cellules: Float32Array, proprio: Uint8Array, structure: Uint8Array, veines: Float32Array, revele: Uint8Array, resteSol: Float32Array,
    gisements: Float32Array, taches: Int16Array, epingles: Int32Array, jetons: Int32Array, coeurs: Float32Array, bilan: Float32Array,
    objectif: Int32Array, structures: Int32Array, troncons: Float32Array, evenements: Int32Array, lignes: Float32Array, phi: Float32Array };
  for (const [k, l] of Object.entries(longueurs)) {
    assert.ok(vA[k] instanceof types[k], k); assert.equal(vA[k].length, l, k); assert.equal(vA[k].buffer, A, `${k} : sur son tampon`);
  }
  assert.equal(lecteur.lire(A), vA, 'le même tampon rend la même vue');
  assert.equal(vA.tic, 1);
  fabriquerTrame({ ...d, tic: 61, delie: { n: 1, x: 0.5 } }, A);   // le tampon est réécrit : la vue relit son en-tête
  assert.equal(lecteur.lire(A), vA);
  assert.deepEqual([vA.tic, vA.pouls, vA.delieN, vA.delieX], [61, 1, 1, 0.5]);
  const vB = lecteur.lire(B), vC = lecteur.lire(C);
  assert.notEqual(vB, vA); assert.notEqual(vC, vB); assert.notEqual(vC, vA);
  assert.deepEqual([lecteur.lire(A), lecteur.lire(B), lecteur.lire(C)], [vA, vB, vC], 'trois tampons, trois vues gardées');
  assert.deepEqual([vA.tic, vB.tic, vC.tic], [61, 2, 3]);
  // Un quatrième tampon prend la place de la vue lue il y a le plus longtemps (A, ci-dessus lue avant B et C).
  const vD = lecteur.lire(D);
  assert.equal(vD.tic, 4);
  assert.equal(lecteur.lire(B), vB); assert.equal(lecteur.lire(C), vC); assert.equal(lecteur.lire(D), vD);
  const vA2 = lecteur.lire(A);
  assert.notEqual(vA2, vA, 'la vue de A a été rendue');
  assert.equal(vA2.tic, 61);
  assert.equal(lecteur.lire(C), vC, 'C, lu après B, reste ; B, lu il y a le plus longtemps, a cédé sa place à A');
  assert.notEqual(lecteur.lire(B), vB);
  // Deux lecteurs ne partagent rien.
  assert.notEqual(L.creerLecteur().lire(C), vC);
});

test('lecteur : une autre maille dans le même tampon recâble la vue', () => {
  const lecteur = L.creerLecteur(), t = fabriquerTrame({ W: 8, H: 8, tic: 5 });
  const v = lecteur.lire(t);
  assert.equal(v.phi.length, 64);
  fabriquerTrame({ W: 4, H: 4, tic: 6, carte: ['####', '#11#', '#..#', '####'] }, t);
  const w = lecteur.lire(t);
  assert.deepEqual([w.W, w.H, w.N, w.tic, w.phi.length, w.proprio[5]], [4, 4, 16, 6, 16, 1]);
});

test('lecteur : tampon refusé', () => {
  const lecteur = L.creerLecteur(), t = fabriquerTrame({ W: 4, H: 4 });
  for (const x of [new Uint8Array(t), {}, null, undefined, 3]) assert.throws(() => lecteur.lire(x), TypeError);
  assert.throws(() => lecteur.lire(new ArrayBuffer(F.tailleTrame(4, 4) - 4)), RangeError, 'tampon jamais écrit (maille 0 × 0)');
  const court = new ArrayBuffer(F.tailleTrame(4, 4) - 4);
  new Uint32Array(court, 0, 5).set([0, 0, 4, 4, 0]);
  assert.throws(() => lecteur.lire(court), RangeError, 'plus court que sa trame');
  const impair = t.slice(0);
  new Uint32Array(impair, 0, 5)[2] = 3;
  assert.throws(() => lecteur.lire(impair), RangeError, 'maille impaire');
});

test('lecteur : il réexporte les tables de codes de trame-format.js, les mêmes objets', () => {
  for (const k of ['EVENEMENTS', 'COMMANDES', 'RAISONS', 'GENRES', 'DEBORDEMENTS', 'TYPES_EPINGLE', 'CLASSES_TACHE', 'CLASSES_TRONCON',
    'CAUSES_PERTE', 'CAUSES_DEPLACEMENT', 'OBJECTIFS', 'TYPES_STRUCTURE', 'NOMS_EVENEMENTS', 'NOMS_RAISONS', 'disposition', 'tailleTrame'])
    assert.equal(L[k], F[k], k);
  for (const k of Object.keys(F)) assert.equal(L[k], F[k], `${k} : tout trame-format.js passe par le lecteur`);
});

// Mesuré dans un processus à part (tests/aides/allocations-trame.mjs), avec --expose-gc pour partir d'un tas ramassé et
// --no-concurrent-recompilation pour que l'optimisation ne dépende pas de la charge de la machine : l'interpréteur met
// en boîte les nombres à virgule qu'il lit (delieX), si bien que la mesure suit une chauffe. 100 000 lectures en rotation
// sur trois tampons ; une seule allocation par lecture ferait au moins 1,6 Mo.
test('lecteur : aucune allocation après les trois premières trames (100 000 lectures après chauffe, aucun ramassage)', () => {
  const r = spawnSync(process.execPath, ['--expose-gc', '--no-concurrent-recompilation',
    fileURLToPath(new URL('./aides/allocations-trame.mjs', import.meta.url)), 'lecteur'], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  const m = JSON.parse(r.stdout.trim().split('\n').pop());
  assert.equal(m.groupe, 'lecteur');
  assert.equal(m.ramassages, 0, r.stdout);
  assert.ok(m.nouveaux < 1024, `${m.nouveaux} octets pour ${m.appels} lectures\n${r.stdout}`);
});
