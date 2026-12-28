// Champ 46 « autodigestion » et la ligne « Autodigestion » sous Pertes (cahier du jalon 3, décision 92 e ; décision
// 89 g ; lot I2b) : Float32 × 3 à 78·N + 17 412, la trame finit à 78·N + 17 424 ; la perte d'autodigestion du sel du
// dernier pouls, par nutriment, prise d'une fin de pouls à l'autre sur org.etatJ2.autodigestion (le cumul posé au lot
// I2), au même instant que les lignes du champ 18 ; la feuille du bilan l'écrit sous les lignes des Pertes. Les
// La ligne s'écrit « · autodigestion du sel n S », en minuscules comme les huit lignes du champ 18 (Choix du lot I2b).
// Les empreintes du J2 ne changent pas (tests/journaux-j2.test.mjs, dans npm test, et l'essai 4 ci-dessous).
// docs/v2/trame.md (champ 46) écrit le même libellé que le code (contre-épreuve d'I2b, m4 : il écrivait « · Autodigestion
// n S »).
// Montage : aucun lieu de l'acte II n'est livré (Mer de sel non plus) ; la partie réelle tourne sur le couloir des essais
// de sortie (tests/aides/couloir-sortie.mjs), salé par l'essai, comme tests/trame-acte2-i2.test.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as F from '../src/logique/trame-format.js';
import * as PARTIE from '../src/jeu/partie.js';
import { creerLecteur } from '../src/interface/lecteur-trame.js';
import { feuilleDe } from '../src/interface/hud.js';
import { BILAN } from '../src/interface/textes/eveil.js';
import { fabriquerTrame } from './aides/fabrique-trame.mjs';
import { relever } from './aides/lexique.mjs';
import { lieuCouloir } from './aides/couloir-sortie.mjs';

const MAILLES = [[2, 2], [4, 6], [104, 104], [114, 114], [120, 90], [2, 1000]];
const f32 = Math.fround;

test('champ 46 (décision 92 e) : autodigestion, Float32 × 3 à 78·N + 17 412 ; la trame finit à 78·N + 17 424', () => {
  for (const [W, H] of MAILLES) {
    const d = F.disposition(W, H), N = W * H, nom = `${W} × ${H}`;
    // refondu au lot V1 du J3 (décision 148 b : le champ 47, « Voies de la rivale », Int32 × 4, suit le champ 46 ; la trame fait 78·N + 17 448 octets) ; forme d'avant : « assert.equal(d.champs.length, 46, `${nom} : 46 champs`); »
    // refondu au lot S1-1a (docs/v2/s1/SPEC.md § 3.1 : le champ 50, « Ordres et routes », Int32 × 6 × 17, suit le champ 47, 48 et 49 réservés ; la trame fait 78·N + 17 856 octets) ; forme d'avant : « assert.equal(d.champs.length, 47, `${nom} : 47 champs`); »
    // refondu au lot S1-1c (docs/v2/s1/SPEC.md § 2.11, § 2.17 et § 3.1 : les champs 48, « Échéances », Int32 × 6 × 8, et 49, « Budget du pouls », Float32 × 8, suivent le champ 50 ; la trame fait 78·N + 18 080 octets) ; forme d'avant : « assert.equal(d.champs.length, 48, `${nom} : 48 champs`); »
    // refondu à la décision 162 (e) (cahier du J3, § 0.44 : le champ 51, « Vivres de la rivale », Int32 × 6, suit le champ 49 ; la trame fait 78·N + 18 104 octets) ; forme d'avant : « assert.equal(d.champs.length, 50, `${nom} : 50 champs`); »
    // refondu à la décision 172 (c) (cahier du J3, § 0.54 : les champs 52, « Chemins des cœurs », Int32 × 9 × 4, et 53, « Portée de la Lame », Uint8 × N, suivent le champ 51 ; la trame fait 79·N + 18 248 octets) ; forme d'avant : « assert.equal(d.champs.length, 51, `${nom} : 51 champs`); »
    // refondu à la décision 194 (b et d) (cahier du J3, § 0.76 : le champ 54, « Coups du joueur sur la rivale », Int32 × 9, suit le champ 53 ; le champ 55, « Comptes du gain », Float32 × 44, le suit ; puis à la décision 182 (c), § 0.64 : le champ 56, « Chemins de la Poussée », Int32 × 30 × 2, suit le champ 55 ; la trame fait 79·N + 18 700 octets) ; forme d'avant : « assert.equal(d.champs.length, 53, `${nom} : 53 champs`); »
    // refondu à la décision 203 (d) (cahier du J3, § 0.85 : le champ 58, « Seconds cœurs et cœur pressé », Int32 8 × 8 puis × 6, suit le champ 56 ; la trame fait 79·N + 18 980 octets) ; forme d'avant : « champs.length, 56 », « ${nom} : 56 champs »
    // refondu à la décision 199 (b) (cahier du J3, § 0.81 : le champ 59, « Passages des Appels », Int32 × 18 × 6, suit le champ 56 ; la trame fait 79·N + 19 132 octets) ; forme d'avant : « assert.equal(d.champs.length, 56, `${nom} : 56 champs`); »
    // à la quatrième réunion (T2b-5 et T2b-1c), les deux ensemble : 58, puis 59, 79·N + 19 412 octets
    // à la réunion de T3-1 (décision 230 a : le champ 60, trajets) et de T2b-10 (décisions 218 et 224 d), les champs 57 et 61 suivent le champ 60 : 61 champs, 80·N + 20 208 octets
    // à la décision 266 (c) (lot T2b-22), le champ 63 suit le champ 61 : 62 champs, 80·N + 20 328 octets
    assert.equal(d.champs.length, 62, `${nom} : 62 champs`);
    const c = d.champs[45];
    // refondu au lot U1a du J3 (U1-3, décision 125 b : OB_GISEMENT et OB_ETAPE au champ 14, deux Int32 de plus, les champs 15 à 46 décalés de 8 octets ; la trame fait 78·N + 17 432 octets) ; forme d'avant : « assert.deepEqual([c.numero, c.nom, c.decalage, c.longueur], [46, 'autodigestion', 78 * N + 17412, 12], `${nom} : le champ 46`); »
    assert.deepEqual([c.numero, c.nom, c.decalage, c.longueur], [46, 'autodigestion', 78 * N + 17420, 12], `${nom} : le champ 46`);
    assert.equal(c.decalage % 4, 0, `${nom} : aligné sur 4`);
    assert.deepEqual(c.parties.map(p => [p.nom, p.type, p.lignes, p.largeur]), [['autodigestion', 'Float32', 1, 3]]);
    // le champ 45 ne bouge pas
    // refondu au lot U1a du J3 (U1-3, décision 125 b : OB_GISEMENT et OB_ETAPE au champ 14, deux Int32 de plus, les champs 15 à 46 décalés de 8 octets ; la trame fait 78·N + 17 432 octets) ; forme d'avant : « assert.equal(d.champs[44].decalage, 78 * N + 17380, `${nom} : le champ 45 garde sa place`); »
    assert.equal(d.champs[44].decalage, 78 * N + 17388, `${nom} : le champ 45 garde sa place`);
    // refondu au lot U1a du J3 (U1-3, décision 125 b : OB_GISEMENT et OB_ETAPE au champ 14, deux Int32 de plus, les champs 15 à 46 décalés de 8 octets ; la trame fait 78·N + 17 432 octets) ; forme d'avant : « assert.equal(d.taille, 78 * N + 17424, `${nom} : fin de la trame`); »
    // refondu au lot V1 du J3 (décision 148 b : le champ 47, « Voies de la rivale », Int32 × 4, suit le champ 46 ; la trame fait 78·N + 17 448 octets) ; forme d'avant : « assert.equal(d.taille, 78 * N + 17432, `${nom} : fin de la trame`); »
    // refondu au lot S1-1a (docs/v2/s1/SPEC.md § 3.1 : le champ 50, « Ordres et routes », Int32 × 6 × 17, suit le champ 47, 48 et 49 réservés ; la trame fait 78·N + 17 856 octets) ; forme d'avant : « assert.equal(d.taille, 78 * N + 17448, `${nom} : fin de la trame`); »
    // refondu au lot S1-1c (docs/v2/s1/SPEC.md § 2.11, § 2.17 et § 3.1 : les champs 48, « Échéances », Int32 × 6 × 8, et 49, « Budget du pouls », Float32 × 8, suivent le champ 50 ; la trame fait 78·N + 18 080 octets) ; forme d'avant : « assert.equal(d.taille, 78 * N + 17856, `${nom} : fin de la trame`); »
    // refondu à la décision 162 (e) (cahier du J3, § 0.44 : le champ 51, « Vivres de la rivale », Int32 × 6, suit le champ 49 ; la trame fait 78·N + 18 104 octets) ; forme d'avant : « assert.equal(d.taille, 78 * N + 18080, `${nom} : fin de la trame`); »
    // refondu à la décision 172 (c) (cahier du J3, § 0.54 : les champs 52, « Chemins des cœurs », Int32 × 9 × 4, et 53, « Portée de la Lame », Uint8 × N, suivent le champ 51 ; la trame fait 79·N + 18 248 octets) ; forme d'avant : « assert.equal(d.taille, 78 * N + 18104, `${nom} : fin de la trame`); »
    // refondu à la décision 194 (b et d) (cahier du J3, § 0.76 : le champ 54, « Coups du joueur sur la rivale », Int32 × 9, suit le champ 53 ; le champ 55, « Comptes du gain », Float32 × 44, le suit ; puis à la décision 182 (c), § 0.64 : le champ 56, « Chemins de la Poussée », Int32 × 30 × 2, suit le champ 55 ; la trame fait 79·N + 18 700 octets) ; forme d'avant : « assert.equal(d.taille, 79 * N + 18248, `${nom} : fin de la trame`); »
    // refondu à la décision 203 (d) (cahier du J3, § 0.85 : le champ 58, « Seconds cœurs et cœur pressé », Int32 8 × 8 puis × 6, suit le champ 56 ; la trame fait 79·N + 18 980 octets) ; forme d'avant : « 79 * N + 18700 »
    // refondu à la décision 199 (b) (cahier du J3, § 0.81 : le champ 59, « Passages des Appels », Int32 × 18 × 6, suit le champ 56 ; la trame fait 79·N + 19 132 octets) ; forme d'avant : « assert.equal(d.taille, 79 * N + 18700, `${nom} : fin de la trame`); »
    // à la quatrième réunion (T2b-5 et T2b-1c), les deux ensemble : 58, puis 59, 79·N + 19 412 octets
    // à la réunion de T3-1 (décision 230 a : le champ 60, trajets) et de T2b-10 (décisions 218 et 224 d), les champs 57 et 61 suivent le champ 60 : 61 champs, 80·N + 20 208 octets
    // à la décision 266 (c) (lot T2b-22), le champ 63 suit le champ 61 : 62 champs, 80·N + 20 328 octets
    assert.equal(d.taille, 80 * N + 20328, `${nom} : fin de la trame`);
    assert.equal(F.tailleTrame(W, H), d.taille);
  }
  // refondu au lot U1a du J3 (U1-3, décision 125 b : OB_GISEMENT et OB_ETAPE au champ 14, deux Int32 de plus, les champs 15 à 46 décalés de 8 octets ; la trame fait 78·N + 17 432 octets) ; forme d'avant : « assert.equal(F.tailleTrame(104, 104), 861072, 'Éveil : 861 072 octets'); »
  // refondu au lot V1 du J3 (décision 148 b : le champ 47, « Voies de la rivale », Int32 × 4, suit le champ 46 ; la trame fait 78·N + 17 448 octets) ; forme d'avant : « assert.equal(F.tailleTrame(104, 104), 861080, 'Éveil : 861 080 octets'); »
  // refondu au lot S1-1a (docs/v2/s1/SPEC.md § 3.1 : le champ 50, « Ordres et routes », Int32 × 6 × 17, suit le champ 47, 48 et 49 réservés ; la trame fait 78·N + 17 856 octets) ; forme d'avant : « assert.equal(F.tailleTrame(104, 104), 861096, 'Éveil : 861 096 octets'); »
  // refondu au lot S1-1c (docs/v2/s1/SPEC.md § 2.11, § 2.17 et § 3.1 : les champs 48, « Échéances », Int32 × 6 × 8, et 49, « Budget du pouls », Float32 × 8, suivent le champ 50 ; la trame fait 78·N + 18 080 octets) ; forme d'avant : « assert.equal(F.tailleTrame(104, 104), 861504, 'Éveil : 861 504 octets'); »
  // refondu à la décision 162 (e) (cahier du J3, § 0.44 : le champ 51, « Vivres de la rivale », Int32 × 6, suit le champ 49 ; la trame fait 78·N + 18 104 octets) ; forme d'avant : « assert.equal(F.tailleTrame(104, 104), 861728, 'Éveil : 861 728 octets'); »
  // refondu à la décision 172 (c) (cahier du J3, § 0.54 : les champs 52, « Chemins des cœurs », Int32 × 9 × 4, et 53, « Portée de la Lame », Uint8 × N, suivent le champ 51 ; la trame fait 79·N + 18 248 octets) ; forme d'avant : « assert.equal(F.tailleTrame(104, 104), 861752, 'Éveil : 861 752 octets'); »
  // refondu à la décision 194 (b et d) (cahier du J3, § 0.76 : le champ 54, « Coups du joueur sur la rivale », Int32 × 9, suit le champ 53 ; le champ 55, « Comptes du gain », Float32 × 44, le suit ; puis à la décision 182 (c), § 0.64 : le champ 56, « Chemins de la Poussée », Int32 × 30 × 2, suit le champ 55 ; la trame fait 79·N + 18 700 octets) ; forme d'avant : « assert.equal(F.tailleTrame(104, 104), 872712, 'Éveil : 872 712 octets'); »
  // refondu à la décision 203 (d) (cahier du J3, § 0.85 : le champ 58, « Seconds cœurs et cœur pressé », Int32 8 × 8 puis × 6, suit le champ 56 ; la trame fait 79·N + 18 980 octets) ; forme d'avant : « assert.equal(F.tailleTrame(104, 104), 873164, 'Éveil : 873 164 octets'); »
  // refondu à la décision 199 (b) (cahier du J3, § 0.81 : le champ 59, « Passages des Appels », Int32 × 18 × 6, suit le champ 56 ; la trame fait 79·N + 19 132 octets) ; forme d'avant : « assert.equal(F.tailleTrame(104, 104), 873164, 'Éveil : 873 164 octets'); »
  // à la quatrième réunion (T2b-5 et T2b-1c), les deux ensemble : 58, puis 59, 79·N + 19 412 octets
  // à la réunion de T3-1 (décision 230 a : le champ 60, trajets) et de T2b-10 (décisions 218 et 224 d), les champs 57 et 61 suivent le champ 60 : 61 champs, 80·N + 20 208 octets
  // à la décision 266 (c) (lot T2b-22), le champ 63 suit le champ 61 : 62 champs, 80·N + 20 328 octets
  assert.equal(F.tailleTrame(104, 104), 885608, 'Éveil : 885 608 octets');
  // refondu au lot U1a du J3 (U1-3, décision 125 b : OB_GISEMENT et OB_ETAPE au champ 14, deux Int32 de plus, les champs 15 à 46 décalés de 8 octets ; la trame fait 78·N + 17 432 octets) ; forme d'avant : « assert.equal(F.tailleTrame(114, 114), 1031112, '114 × 114 : 1 031 112 octets'); »
  // refondu au lot V1 du J3 (décision 148 b : le champ 47, « Voies de la rivale », Int32 × 4, suit le champ 46 ; la trame fait 78·N + 17 448 octets) ; forme d'avant : « assert.equal(F.tailleTrame(114, 114), 1031120, '114 × 114 : 1 031 120 octets'); »
  // refondu au lot S1-1a (docs/v2/s1/SPEC.md § 3.1 : le champ 50, « Ordres et routes », Int32 × 6 × 17, suit le champ 47, 48 et 49 réservés ; la trame fait 78·N + 17 856 octets) ; forme d'avant : « assert.equal(F.tailleTrame(114, 114), 1031136, '114 × 114 : 1 031 136 octets'); »
  // refondu au lot S1-1c (docs/v2/s1/SPEC.md § 2.11, § 2.17 et § 3.1 : les champs 48, « Échéances », Int32 × 6 × 8, et 49, « Budget du pouls », Float32 × 8, suivent le champ 50 ; la trame fait 78·N + 18 080 octets) ; forme d'avant : « assert.equal(F.tailleTrame(114, 114), 1031544, '114 × 114 : 1 031 544 octets'); »
  // refondu à la décision 162 (e) (cahier du J3, § 0.44 : le champ 51, « Vivres de la rivale », Int32 × 6, suit le champ 49 ; la trame fait 78·N + 18 104 octets) ; forme d'avant : « assert.equal(F.tailleTrame(114, 114), 1031768, '114 × 114 : 1 031 768 octets'); »
  // refondu à la décision 172 (c) (cahier du J3, § 0.54 : les champs 52, « Chemins des cœurs », Int32 × 9 × 4, et 53, « Portée de la Lame », Uint8 × N, suivent le champ 51 ; la trame fait 79·N + 18 248 octets) ; forme d'avant : « assert.equal(F.tailleTrame(114, 114), 1031792, '114 × 114 : 1 031 792 octets'); »
  // refondu à la décision 194 (b et d) (cahier du J3, § 0.76 : le champ 54, « Coups du joueur sur la rivale », Int32 × 9, suit le champ 53 ; le champ 55, « Comptes du gain », Float32 × 44, le suit ; puis à la décision 182 (c), § 0.64 : le champ 56, « Chemins de la Poussée », Int32 × 30 × 2, suit le champ 55 ; la trame fait 79·N + 18 700 octets) ; forme d'avant : « assert.equal(F.tailleTrame(114, 114), 1044932, '114 × 114 : 1 044 932 octets'); »
  // refondu à la décision 203 (d) (cahier du J3, § 0.85 : le champ 58, « Seconds cœurs et cœur pressé », Int32 8 × 8 puis × 6, suit le champ 56 ; la trame fait 79·N + 18 980 octets) ; forme d'avant : « assert.equal(F.tailleTrame(114, 114), 1045384, '114 × 114 : 1 045 384 octets'); »
  // refondu à la décision 199 (b) (cahier du J3, § 0.81 : le champ 59, « Passages des Appels », Int32 × 18 × 6, suit le champ 56 ; la trame fait 79·N + 19 132 octets) ; forme d'avant : « assert.equal(F.tailleTrame(114, 114), 1045384, '114 × 114 : 1 045 384 octets'); »
  // à la quatrième réunion (T2b-5 et T2b-1c), les deux ensemble : 58, puis 59, 79·N + 19 412 octets
  // à la réunion de T3-1 (décision 230 a : le champ 60, trajets) et de T2b-10 (décisions 218 et 224 d), les champs 57 et 61 suivent le champ 60 : 61 champs, 80·N + 20 208 octets
  // à la décision 266 (c) (lot T2b-22), le champ 63 suit le champ 61 : 62 champs, 80·N + 20 328 octets
  assert.equal(F.tailleTrame(114, 114), 1060008, '114 × 114 : 1 060 008 octets');
});

test('champ 46 : fabrique → lecteur, chaque valeur relue égale la valeur écrite (Float32 à l\'égalité binaire)', () => {
  const v = creerLecteur().lire(fabriquerTrame({ carte: ['1.', '..'], tic: 60, j3: { autodigestion: [1.25, 0.3, 7] } }));
  assert.deepEqual(Array.from(v.autodigestion), [1.25, f32(0.3), 7]);
  const vide = creerLecteur().lire(fabriquerTrame({ carte: ['1.', '..'], tic: 60 }));
  assert.deepEqual(Array.from(vide.autodigestion), [0, 0, 0], 'sans description : 0');
});

// La perte du dernier pouls, mesurée par l'essai : etatJ2.autodigestion relu à chaque fin de pouls (tic ≡ 59 mod 60),
// la différence d'une fin à l'autre ; comparée au champ 46 de la trame republiée après chaque pouls.
test('champ 46 : sur une partie réelle (couloir salé), la perte d\'autodigestion du dernier pouls, d\'une fin de pouls à l\'autre ; une part de L4', () => {
  const P = PARTIE.creerPartie(lieuCouloir(), { graine: 1 }), monde = PARTIE.mondeDe(P), org = monde.organismes[1], L = monde.L;
  for (let y = 46; y <= 58; y++) for (let x = 46; x <= 58; x++) monde.sel[y * L + x] |= 1;
  const lecteur = creerLecteur(), K = monde.K;
  let avant = Array.from({ length: K }, () => 0), nonNuls = 0, pouls = 0;
  while (monde.tic < 900) {
    if (PARTIE.avancerPartie(P, 1) === 0) break;
    if (monde.tic % 60 !== 0) continue;   // le pouls fini au tic 59 mod 60 : la trame de ce tic le porte
    const maintenant = Array.from(org.etatJ2.autodigestion), attendu = maintenant.map((a, k) => f32(a - avant[k]));
    avant = maintenant;
    PARTIE.republierTrame(P);
    const t = PARTIE.prendreTrame(P), v = lecteur.lire(t.buffer);
    for (let k = 0; k < 3; k++) assert.equal(v.autodigestion[k], k < K ? attendu[k] : 0, `tic ${monde.tic}, nutriment ${k}`);
    // la perte du pouls est une part de la ligne « part non recyclée » (L4) du même pouls
    for (let k = 0; k < K; k++) assert.ok(v.autodigestion[k] <= v.lignes[8 * k + 4] + 1e-3, `tic ${monde.tic}, nutriment ${k} : ${v.autodigestion[k]} ≤ L4 ${v.lignes[8 * k + 4]}`);
    if (v.autodigestion[0] > 0) nonNuls++;
    pouls++;
    PARTIE.rendreTrame(P, t.buffer);
  }
  assert.ok(pouls >= 10, `${pouls} pouls relus`);
  assert.ok(nonNuls >= 5, `des pertes d'autodigestion non nulles (${nonNuls} pouls)`);
});

test('champ 46 : 0 hors du sel (Éveil, acte I ; couloir sans sel)', () => {
  const eveil = JSON.parse(readFileSync(new URL('../src/logique/lieux/eveil.json', import.meta.url), 'utf8'));
  for (const [nom, d] of [['Éveil', eveil], ['couloir sans sel', lieuCouloir()]]) {
    const P = PARTIE.creerPartie(d, { graine: 1 });
    PARTIE.avancerPartie(P, 241); PARTIE.republierTrame(P);
    const v = creerLecteur().lire(PARTIE.prendreTrame(P).buffer);
    assert.deepEqual(Array.from(v.autodigestion), [0, 0, 0], nom);
    // l'état neuf du J2 reste à sa valeur de chargement : l'empreinte d'un monde de l'acte I ne le voit pas
    const J = PARTIE.mondeDe(P).organismes[1].etatJ2;
    assert.ok(J.autodigestionPouls.every(x => x === 0) && J.autodigestionDernier.every(x => x === 0), `${nom} : autodigestionPouls et autodigestionDernier à 0`);
  }
});

test('ligne « Autodigestion » sous Pertes : la feuille du bilan l\'écrit après les lignes des Pertes, au dixième, lue au champ 46', () => {
  const lignes = [10, 2, 3, 1, 4.5, 0.5, 0, 0.25];
  const avec = creerLecteur().lire(fabriquerTrame({ carte: ['1.', '..'], tic: 60, bilan: { S: { pertes: -5 } }, lignes: { S: lignes }, j3: { autodigestion: [1.25, 0, 0] } }));
  const f = feuilleDe(avec, { genre: 'bilan' });
  const rang = f.vu.findIndex(l => l.startsWith('· autodigestion du sel'));
  assert.ok(rang > 0, `la ligne est écrite (${f.vu.join(' | ')})`);
  assert.equal(f.vu[rang], '· autodigestion du sel 1,3 S', 'au dixième, comme les lignes du champ 18 (1,25 → 1,3)');
  assert.ok(f.vu[rang - 1].startsWith(`· ${BILAN.lignes[7]}`), 'après la dernière ligne des Pertes');
  assert.ok(f.vu[rang + 1].startsWith(BILAN.termes[3]), 'avant le terme Échanges');
  const termePertes = f.vu.findIndex(l => l.startsWith(BILAN.termes[2]));
  assert.ok(termePertes >= 0 && termePertes < rang, 'sous le terme Pertes');
  assert.deepEqual(relever(f.vu[rang]), [], 'la ligne passe le lexique');
  // champ 46 à 0 : la feuille du J1, sans la ligne
  const sans = creerLecteur().lire(fabriquerTrame({ carte: ['1.', '..'], tic: 60, lignes: { S: lignes } }));
  const g = feuilleDe(sans, { genre: 'bilan' });
  assert.ok(!g.vu.some(l => l.includes('autodigestion du sel')), 'aucune ligne hors du sel');
  assert.equal(g.vu.length, f.vu.length - 1);
});

test('ligne d\'autodigestion : docs/v2/trame.md (champ 46) écrit le libellé du code (contre-épreuve d\'I2b, m4)', async () => {
  const { ligneAutodigestion } = await import('../src/interface/textes/acte2.js');
  const doc = readFileSync(new URL('../docs/v2/trame.md', import.meta.url), 'utf8');
  const libelle = ligneAutodigestion(1.5).replace('1,5', 'n');
  assert.equal(libelle, '· autodigestion du sel n S');
  assert.ok(doc.includes(`« ${libelle} »`), `trame.md écrit « ${libelle} »`);
  assert.ok(!doc.includes('« · Autodigestion n S »'), 'plus l\'ancien libellé');
});
