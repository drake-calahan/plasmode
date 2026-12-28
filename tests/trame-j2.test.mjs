// La trame du J2 (cahier du jalon 2, § 3.5, § 3.6 ; J2-44) : 63·N + 13 812 octets, les champs 20 à 35 aux décalages du
// tableau du cahier, docs/v2/trame.md relu contre trame-format.js, les codes neufs, le masque de pénombre (une cellule
// d'Azur non révélée changée laisse la trame identique, octet pour octet), la tache floue d'un gisement sansTache
// (§ 3.7 ; § 0.7, décision 26 b), et les champs neufs écrits depuis l'état déclaré.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as F from '../src/logique/trame-format.js';
import { creerPartie, avancerPartie, prendreTrame, rendreTrame, republierTrame, mondeDe, soumettreJoueur } from '../src/jeu/partie.js';

const eveil = () => JSON.parse(readFileSync(new URL('../src/logique/lieux/eveil.json', import.meta.url), 'utf8'));

// Le tableau du § 3.5 du cahier du J2, colonnes numéro, champ, type, taille, décalage, telles qu'écrites (B = 9 788 + 59N).
const TABLEAU_J2 = `
| 20 | Territoire | Uint8 | N | B |
| 21 | Contact | Uint8 | N | B + N |
| 22 | Fantôme et aperçu | Uint16 | 2N | B + 2N |
| 23 | Souches | Int32 × 10 | 160 | B + 4N |
| 24 | Intentions des autres souches | Int32 × 6 | 576 | 160 + B + 4N |
| 25 | Feuille des rivales | Float32 × 10 | 120 | 736 + B + 4N |
| 26 | Observateur | Int32 × 8 ; Int32 × 12 × 4 | 224 | 856 + B + 4N |
| 27 | Poussées | Float32 × 5 | 80 | 1 080 + B + 4N |
| 28 | Merci et cicatrices | Int32 × 4 | 320 | 1 160 + B + 4N |
| 29 | Tableau de bord et aperçus | Float32 × 24 | 96 | 1 480 + B + 4N |
| 30 | Pioche | Int32 × 20 ; Float32 × 12 | 128 | 1 576 + B + 4N |
| 31 | Pause et fantôme | Int32 × 4 ; Float32 × 8 | 48 | 1 704 + B + 4N |
| 32 | Structures des autres souches | Int32 × 10 | 1 280 | 1 752 + B + 4N |
| 33 | Marques | Int32 × 14 ; Float32 × 6 | 80 | 3 032 + B + 4N |
| 34 | Contact | Int32 ; Float32 × 2 | 768 | 3 112 + B + 4N |
| 35 | Épingles et jetons du joueur | Int32 × 3 × 12 | 144 | 3 880 + B + 4N |
`;

// « 1 080 + B + 4N », « 2N », « B » → [a, b] pour a + b·N (B = 9 788 + 59N, § 3.5).
function expression(texte) {
  const t = texte.replace(/[\s   ]/g, '');
  let a = 0, b = 0;
  for (const terme of t.split('+')) {
    const m = /^(\d*)[·*×]?N$/.exec(terme);
    if (m) b += m[1] === '' ? 1 : Number(m[1]);
    // refondu au lot U1a du J3 (U1-3, décision 125 b : OB_GISEMENT et OB_ETAPE au champ 14, deux Int32 de plus, les champs 15 à 46 décalés de 8 octets ; la trame fait 78·N + 17 432 octets) ; forme d'avant : « else if (terme === 'B') { a += 9788; b += 59; } »
    else if (terme === 'B') { a += 9796; b += 59; }
    else if (/^\d+$/.test(terme)) a += Number(terme);
    else throw new Error(`expression illisible : « ${texte} »`);
  }
  return [a, b];
}

function lireTableau(texte) {
  const lignes = [];
  for (const brute of texte.split('\n')) {
    const l = brute.trim();
    if (!l.startsWith('|')) continue;
    const c = l.split('|').slice(1, -1).map(s => s.trim());
    if (c.length < 5 || !/^\d+$/.test(c[0])) continue;
    const n = c.length;
    lignes.push({ numero: Number(c[0]), champ: c[1], types: c[n - 3].split(';').map(s => s.trim().split(/\s/)[0]),
      taille: expression(c[n - 2]), decalage: expression(c[n - 1]) });
  }
  return lignes;
}

const OCTETS = { Uint8: 1, Uint16: 2, Int16: 2, Int32: 4, Uint32: 4, Float32: 4 };
const MAILLES = [[2, 2], [4, 6], [104, 104], [114, 114], [120, 90], [60, 20], [120, 120], [2, 1000]];

// Refondu au lot C2 du J3 (J3-19, décision 70 c : les six essais de taille refondus une fois) : les champs 1 à 35 du J2
// gardent leurs 63·N + 13 812 octets (le champ 36 commence là), et la trame fait 76·N + 14 580 octets avec les champs 36
// à 38 de l'acte II (tests/trame-j3.test.mjs). Forme d'avant : « assert.equal(F.tailleTrame(W, H), 63 * N + 13812) ;
// assert.equal(F.disposition(W, H).taille, 63 * N + 13812) ; assert.equal(F.tailleTrame(114, 114), 832560) ;
// assert.equal(F.tailleTrame(104, 104), 695220) ».
test('trame-j2 : 63·N + 13 812 octets (832 560 à 114 × 114, 695 220 à Éveil)', () => {
  for (const [W, H] of MAILLES) {
    const N = W * H, d = F.disposition(W, H);
    // refondu au lot U1a du J3 (U1-3, décision 125 b : OB_GISEMENT et OB_ETAPE au champ 14, deux Int32 de plus, les champs 15 à 46 décalés de 8 octets ; la trame fait 78·N + 17 432 octets) ; forme d'avant : « assert.equal(d.champs[35].decalage, 63 * N + 13812, `${W} × ${H} : les champs du J2`); »
    assert.equal(d.champs[35].decalage, 63 * N + 13820, `${W} × ${H} : les champs du J2`);
    // refondu à la tâche I1b du J3 (décision 82 d : le champ 38 gagne les colonnes RE_EQ_0 à RE_EQ_2, 32 × 9 Float32, 1 152 octets ; les essais de taille refondus une fois) ; forme d'avant : « 76 * N + 14580 » aux deux lignes
    // refondu à la tâche I2 du J3 (décisions 85 d et 89 b : les champs 39 à 45 suivent le champ 38, la trame fait 78·N + 17 412 octets ; les essais de taille refondus une fois) ; forme d'avant : « 76 * N + 14964 » aux deux lignes
    // refondu à la tâche I2b du J3 (décision 92 e : le champ 46, autodigestion, suit le champ 45 ; la trame fait 78·N + 17 424 octets ; les essais de taille refondus une fois) ; forme d'avant : « 78 * N + 17412 » aux deux lignes
    // refondu au lot U1a du J3 (U1-3, décision 125 b : OB_GISEMENT et OB_ETAPE au champ 14, deux Int32 de plus, les champs 15 à 46 décalés de 8 octets ; la trame fait 78·N + 17 432 octets) ; forme d'avant : « assert.equal(F.tailleTrame(W, H), 78 * N + 17424, `${W} × ${H}`); »
    // refondu au lot V1 du J3 (décision 148 b : le champ 47, « Voies de la rivale », Int32 × 4, suit le champ 46 ; la trame fait 78·N + 17 448 octets) ; forme d'avant : « assert.equal(F.tailleTrame(W, H), 78 * N + 17432, `${W} × ${H}`); »
    // refondu au lot S1-1a (docs/v2/s1/SPEC.md § 3.1 : le champ 50, « Ordres et routes », Int32 × 6 × 17, suit le champ 47, 48 et 49 réservés ; la trame fait 78·N + 17 856 octets) ; forme d'avant : « assert.equal(F.tailleTrame(W, H), 78 * N + 17448, `${W} × ${H}`); »
    // refondu au lot S1-1c (docs/v2/s1/SPEC.md § 2.11, § 2.17 et § 3.1 : les champs 48, « Échéances », Int32 × 6 × 8, et 49, « Budget du pouls », Float32 × 8, suivent le champ 50 ; la trame fait 78·N + 18 080 octets) ; forme d'avant : « assert.equal(F.tailleTrame(W, H), 78 * N + 17856, `${W} × ${H}`); »
    // refondu à la décision 162 (e) (cahier du J3, § 0.44 : le champ 51, « Vivres de la rivale », Int32 × 6, suit le champ 49 ; la trame fait 78·N + 18 104 octets) ; forme d'avant : « assert.equal(F.tailleTrame(W, H), 78 * N + 18080, `${W} × ${H}`); »
    // refondu à la décision 172 (c) (cahier du J3, § 0.54 : les champs 52, « Chemins des cœurs », Int32 × 9 × 4, et 53, « Portée de la Lame », Uint8 × N, suivent le champ 51 ; la trame fait 79·N + 18 248 octets) ; forme d'avant : « assert.equal(F.tailleTrame(W, H), 78 * N + 18104, `${W} × ${H}`); »
    // refondu à la décision 194 (b et d) (cahier du J3, § 0.76 : le champ 54, « Coups du joueur sur la rivale », Int32 × 9, suit le champ 53 ; le champ 55, « Comptes du gain », Float32 × 44, le suit ; puis à la décision 182 (c), § 0.64 : le champ 56, « Chemins de la Poussée », Int32 × 30 × 2, suit le champ 55 ; la trame fait 79·N + 18 700 octets) ; forme d'avant : « assert.equal(F.tailleTrame(W, H), 79 * N + 18248, `${W} × ${H}`); »
    // refondu à la décision 203 (d) (cahier du J3, § 0.85 : le champ 58, « Seconds cœurs et cœur pressé », Int32 8 × 8 puis × 6, suit le champ 56 ; la trame fait 79·N + 18 980 octets) ; forme d'avant : « 79 * N + 18700 »
    // refondu à la décision 199 (b) (cahier du J3, § 0.81 : le champ 59, « Passages des Appels », Int32 × 18 × 6, suit le champ 56 ; la trame fait 79·N + 19 132 octets) ; forme d'avant : « assert.equal(F.tailleTrame(W, H), 79 * N + 18700, `${W} × ${H}`); »
    // à la quatrième réunion (T2b-5 et T2b-1c), les deux ensemble : 58, puis 59, 79·N + 19 412 octets
    // à la réunion de T3-1 (décision 230 a : le champ 60, trajets) et de T2b-10 (décisions 218 et 224 d), les champs 57 et 61 suivent le champ 60 : 61 champs, 80·N + 20 208 octets
    // à la décision 266 (c) (lot T2b-22), le champ 63 suit le champ 61 : 62 champs, 80·N + 20 328 octets
    assert.equal(F.tailleTrame(W, H), 80 * N + 20328, `${W} × ${H}`);
    // refondu au lot U1a du J3 (U1-3, décision 125 b : OB_GISEMENT et OB_ETAPE au champ 14, deux Int32 de plus, les champs 15 à 46 décalés de 8 octets ; la trame fait 78·N + 17 432 octets) ; forme d'avant : « assert.equal(d.taille, 78 * N + 17424, `${W} × ${H}`); »
    // refondu au lot V1 du J3 (décision 148 b : le champ 47, « Voies de la rivale », Int32 × 4, suit le champ 46 ; la trame fait 78·N + 17 448 octets) ; forme d'avant : « assert.equal(d.taille, 78 * N + 17432, `${W} × ${H}`); »
    // refondu au lot S1-1a (docs/v2/s1/SPEC.md § 3.1 : le champ 50, « Ordres et routes », Int32 × 6 × 17, suit le champ 47, 48 et 49 réservés ; la trame fait 78·N + 17 856 octets) ; forme d'avant : « assert.equal(d.taille, 78 * N + 17448, `${W} × ${H}`); »
    // refondu au lot S1-1c (docs/v2/s1/SPEC.md § 2.11, § 2.17 et § 3.1 : les champs 48, « Échéances », Int32 × 6 × 8, et 49, « Budget du pouls », Float32 × 8, suivent le champ 50 ; la trame fait 78·N + 18 080 octets) ; forme d'avant : « assert.equal(d.taille, 78 * N + 17856, `${W} × ${H}`); »
    // refondu à la décision 162 (e) (cahier du J3, § 0.44 : le champ 51, « Vivres de la rivale », Int32 × 6, suit le champ 49 ; la trame fait 78·N + 18 104 octets) ; forme d'avant : « assert.equal(d.taille, 78 * N + 18080, `${W} × ${H}`); »
    // refondu à la décision 172 (c) (cahier du J3, § 0.54 : les champs 52, « Chemins des cœurs », Int32 × 9 × 4, et 53, « Portée de la Lame », Uint8 × N, suivent le champ 51 ; la trame fait 79·N + 18 248 octets) ; forme d'avant : « assert.equal(d.taille, 78 * N + 18104, `${W} × ${H}`); »
    // refondu à la décision 194 (b et d) (cahier du J3, § 0.76 : le champ 54, « Coups du joueur sur la rivale », Int32 × 9, suit le champ 53 ; le champ 55, « Comptes du gain », Float32 × 44, le suit ; puis à la décision 182 (c), § 0.64 : le champ 56, « Chemins de la Poussée », Int32 × 30 × 2, suit le champ 55 ; la trame fait 79·N + 18 700 octets) ; forme d'avant : « assert.equal(d.taille, 79 * N + 18248, `${W} × ${H}`); »
    // refondu à la décision 203 (d) (cahier du J3, § 0.85 : le champ 58, « Seconds cœurs et cœur pressé », Int32 8 × 8 puis × 6, suit le champ 56 ; la trame fait 79·N + 18 980 octets) ; forme d'avant : « 79 * N + 18700 »
    // refondu à la décision 199 (b) (cahier du J3, § 0.81 : le champ 59, « Passages des Appels », Int32 × 18 × 6, suit le champ 56 ; la trame fait 79·N + 19 132 octets) ; forme d'avant : « assert.equal(d.taille, 79 * N + 18700, `${W} × ${H}`); »
    // à la quatrième réunion (T2b-5 et T2b-1c), les deux ensemble : 58, puis 59, 79·N + 19 412 octets
    // à la réunion de T3-1 (décision 230 a : le champ 60, trajets) et de T2b-10 (décisions 218 et 224 d), les champs 57 et 61 suivent le champ 60 : 61 champs, 80·N + 20 208 octets
    // à la décision 266 (c) (lot T2b-22), le champ 63 suit le champ 61 : 62 champs, 80·N + 20 328 octets
    assert.equal(d.taille, 80 * N + 20328, `${W} × ${H}`);
  }
  // refondu au lot U1a du J3 (U1-3, décision 125 b : OB_GISEMENT et OB_ETAPE au champ 14, deux Int32 de plus, les champs 15 à 46 décalés de 8 octets ; la trame fait 78·N + 17 432 octets) ; forme d'avant : « assert.equal(F.disposition(114, 114).champs[35].decalage, 832560); »
  assert.equal(F.disposition(114, 114).champs[35].decalage, 832568);
  // refondu au lot U1a du J3 (U1-3, décision 125 b : OB_GISEMENT et OB_ETAPE au champ 14, deux Int32 de plus, les champs 15 à 46 décalés de 8 octets ; la trame fait 78·N + 17 432 octets) ; forme d'avant : « assert.equal(F.disposition(104, 104).champs[35].decalage, 695220); »
  assert.equal(F.disposition(104, 104).champs[35].decalage, 695228);
  // refondu à la tâche I1b du J3 (décision 82 d, essais de taille refondus une fois, reste de 1e66926) ; forme d'avant : « 1002276 » et « 836596 »
  // refondu à la tâche I2 du J3 (décisions 85 d et 89 b : les champs 39 à 45 suivent le champ 38, la trame fait 78·N + 17 412 octets ; les essais de taille refondus une fois) ; forme d'avant : « 1002660 » et « 836980 »
  // refondu à la tâche I2b du J3 (décision 92 e : le champ 46, autodigestion, suit le champ 45 ; la trame fait 78·N + 17 424 octets ; les essais de taille refondus une fois ; oublié au commit d'essai précédent) ; forme d'avant : « 1031100 » et « 861060 »
  // refondu au lot U1a du J3 (U1-3, décision 125 b : OB_GISEMENT et OB_ETAPE au champ 14, deux Int32 de plus, les champs 15 à 46 décalés de 8 octets ; la trame fait 78·N + 17 432 octets) ; forme d'avant : « assert.equal(F.tailleTrame(114, 114), 1031112); »
  // refondu au lot V1 du J3 (décision 148 b : le champ 47, « Voies de la rivale », Int32 × 4, suit le champ 46 ; la trame fait 78·N + 17 448 octets) ; forme d'avant : « assert.equal(F.tailleTrame(114, 114), 1031120); »
  // refondu au lot S1-1a (docs/v2/s1/SPEC.md § 3.1 : le champ 50, « Ordres et routes », Int32 × 6 × 17, suit le champ 47, 48 et 49 réservés ; la trame fait 78·N + 17 856 octets) ; forme d'avant : « assert.equal(F.tailleTrame(114, 114), 1031136); »
  // refondu au lot S1-1c (docs/v2/s1/SPEC.md § 2.11, § 2.17 et § 3.1 : les champs 48, « Échéances », Int32 × 6 × 8, et 49, « Budget du pouls », Float32 × 8, suivent le champ 50 ; la trame fait 78·N + 18 080 octets) ; forme d'avant : « assert.equal(F.tailleTrame(114, 114), 1031544); »
  // refondu à la décision 162 (e) (cahier du J3, § 0.44 : le champ 51, « Vivres de la rivale », Int32 × 6, suit le champ 49 ; la trame fait 78·N + 18 104 octets) ; forme d'avant : « assert.equal(F.tailleTrame(114, 114), 1031768); »
  // refondu à la décision 172 (c) (cahier du J3, § 0.54 : les champs 52, « Chemins des cœurs », Int32 × 9 × 4, et 53, « Portée de la Lame », Uint8 × N, suivent le champ 51 ; la trame fait 79·N + 18 248 octets) ; forme d'avant : « assert.equal(F.tailleTrame(114, 114), 1031792); »
  // refondu à la décision 194 (b et d) (cahier du J3, § 0.76 : le champ 54, « Coups du joueur sur la rivale », Int32 × 9, suit le champ 53 ; le champ 55, « Comptes du gain », Float32 × 44, le suit ; puis à la décision 182 (c), § 0.64 : le champ 56, « Chemins de la Poussée », Int32 × 30 × 2, suit le champ 55 ; la trame fait 79·N + 18 700 octets) ; forme d'avant : « assert.equal(F.tailleTrame(114, 114), 1044932); »
  // refondu à la décision 203 (d) (cahier du J3, § 0.85 : le champ 58, « Seconds cœurs et cœur pressé », Int32 8 × 8 puis × 6, suit le champ 56 ; la trame fait 79·N + 18 980 octets) ; forme d'avant : « assert.equal(F.tailleTrame(114, 114), 1045384); »
  // refondu à la décision 199 (b) (cahier du J3, § 0.81 : le champ 59, « Passages des Appels », Int32 × 18 × 6, suit le champ 56 ; la trame fait 79·N + 19 132 octets) ; forme d'avant : « assert.equal(F.tailleTrame(114, 114), 1045384); »
  // à la quatrième réunion (T2b-5 et T2b-1c), les deux ensemble : 58, puis 59, 79·N + 19 412 octets
  // à la réunion de T3-1 (décision 230 a : le champ 60, trajets) et de T2b-10 (décisions 218 et 224 d), les champs 57 et 61 suivent le champ 60 : 61 champs, 80·N + 20 208 octets
  // à la décision 266 (c) (lot T2b-22), le champ 63 suit le champ 61 : 62 champs, 80·N + 20 328 octets
  assert.equal(F.tailleTrame(114, 114), 1060008);
  // refondu au lot U1a du J3 (U1-3, décision 125 b : OB_GISEMENT et OB_ETAPE au champ 14, deux Int32 de plus, les champs 15 à 46 décalés de 8 octets ; la trame fait 78·N + 17 432 octets) ; forme d'avant : « assert.equal(F.tailleTrame(104, 104), 861072); »
  // refondu au lot V1 du J3 (décision 148 b : le champ 47, « Voies de la rivale », Int32 × 4, suit le champ 46 ; la trame fait 78·N + 17 448 octets) ; forme d'avant : « assert.equal(F.tailleTrame(104, 104), 861080); »
  // refondu au lot S1-1a (docs/v2/s1/SPEC.md § 3.1 : le champ 50, « Ordres et routes », Int32 × 6 × 17, suit le champ 47, 48 et 49 réservés ; la trame fait 78·N + 17 856 octets) ; forme d'avant : « assert.equal(F.tailleTrame(104, 104), 861096); »
  // refondu au lot S1-1c (docs/v2/s1/SPEC.md § 2.11, § 2.17 et § 3.1 : les champs 48, « Échéances », Int32 × 6 × 8, et 49, « Budget du pouls », Float32 × 8, suivent le champ 50 ; la trame fait 78·N + 18 080 octets) ; forme d'avant : « assert.equal(F.tailleTrame(104, 104), 861504); »
  // refondu à la décision 162 (e) (cahier du J3, § 0.44 : le champ 51, « Vivres de la rivale », Int32 × 6, suit le champ 49 ; la trame fait 78·N + 18 104 octets) ; forme d'avant : « assert.equal(F.tailleTrame(104, 104), 861728); »
  // refondu à la décision 172 (c) (cahier du J3, § 0.54 : les champs 52, « Chemins des cœurs », Int32 × 9 × 4, et 53, « Portée de la Lame », Uint8 × N, suivent le champ 51 ; la trame fait 79·N + 18 248 octets) ; forme d'avant : « assert.equal(F.tailleTrame(104, 104), 861752); »
  // refondu à la décision 194 (b et d) (cahier du J3, § 0.76 : le champ 54, « Coups du joueur sur la rivale », Int32 × 9, suit le champ 53 ; le champ 55, « Comptes du gain », Float32 × 44, le suit ; puis à la décision 182 (c), § 0.64 : le champ 56, « Chemins de la Poussée », Int32 × 30 × 2, suit le champ 55 ; la trame fait 79·N + 18 700 octets) ; forme d'avant : « assert.equal(F.tailleTrame(104, 104), 872712); »
  // refondu à la décision 203 (d) (cahier du J3, § 0.85 : le champ 58, « Seconds cœurs et cœur pressé », Int32 8 × 8 puis × 6, suit le champ 56 ; la trame fait 79·N + 18 980 octets) ; forme d'avant : « assert.equal(F.tailleTrame(104, 104), 873164); »
  // refondu à la décision 199 (b) (cahier du J3, § 0.81 : le champ 59, « Passages des Appels », Int32 × 18 × 6, suit le champ 56 ; la trame fait 79·N + 19 132 octets) ; forme d'avant : « assert.equal(F.tailleTrame(104, 104), 873164); »
  // à la quatrième réunion (T2b-5 et T2b-1c), les deux ensemble : 58, puis 59, 79·N + 19 412 octets
  // à la réunion de T3-1 (décision 230 a : le champ 60, trajets) et de T2b-10 (décisions 218 et 224 d), les champs 57 et 61 suivent le champ 60 : 61 champs, 80·N + 20 208 octets
  // à la décision 266 (c) (lot T2b-22), le champ 63 suit le champ 61 : 62 champs, 80·N + 20 328 octets
  assert.equal(F.tailleTrame(104, 104), 885608);
});

test('trame-j2 : champs 20 à 35 aux décalages, tailles, types et titres du tableau du § 3.5', () => {
  const lignes = lireTableau(TABLEAU_J2);
  assert.equal(lignes.length, 16);
  // refondu au lot U1a du J3 (U1-3, décision 125 b : OB_GISEMENT et OB_ETAPE au champ 14, deux Int32 de plus, les champs 15 à 46 décalés de 8 octets ; la trame fait 78·N + 17 432 octets) ; forme d'avant : « assert.deepEqual(expression('1 080 + B + 4N'), [1080 + 9788, 63]); »
  assert.deepEqual(expression('1 080 + B + 4N'), [1080 + 9796, 63]);
  for (const [W, H] of MAILLES) {
    const d = F.disposition(W, H), N = W * H;
    // (lot C2 du J3 : 38 champs avec ceux de l'acte II ; forme d'avant : « assert.equal(d.champs.length, 35, '35 champs') »)
    // (refondu à la tâche I2 du J3 (décisions 85 d et 89 b : les champs 39 à 45 suivent le champ 38, la trame fait 78·N + 17 412 octets ; les essais de taille refondus une fois) ; forme d'avant : « assert.equal(d.champs.length, 38, '38 champs') »)
    // (refondu à la tâche I2b du J3 (décision 92 e : le champ 46, autodigestion, suit le champ 45 ; la trame fait 78·N + 17 424 octets ; les essais de taille refondus une fois) ; forme d'avant : « assert.equal(d.champs.length, 45, '45 champs') »)
    // refondu au lot V1 du J3 (décision 148 b : le champ 47, « Voies de la rivale », Int32 × 4, suit le champ 46 ; la trame fait 78·N + 17 448 octets) ; forme d'avant : « assert.equal(d.champs.length, 46, '46 champs'); »
    // refondu au lot S1-1a (docs/v2/s1/SPEC.md § 3.1 : le champ 50, « Ordres et routes », Int32 × 6 × 17, suit le champ 47, 48 et 49 réservés ; la trame fait 78·N + 17 856 octets) ; forme d'avant : « assert.equal(d.champs.length, 47, '47 champs'); »
    // refondu au lot S1-1c (docs/v2/s1/SPEC.md § 2.11, § 2.17 et § 3.1 : les champs 48, « Échéances », Int32 × 6 × 8, et 49, « Budget du pouls », Float32 × 8, suivent le champ 50 ; la trame fait 78·N + 18 080 octets) ; forme d'avant : « assert.equal(d.champs.length, 48, '48 champs'); »
    // refondu à la décision 162 (e) (cahier du J3, § 0.44 : le champ 51, « Vivres de la rivale », Int32 × 6, suit le champ 49 ; la trame fait 78·N + 18 104 octets) ; forme d'avant : « assert.equal(d.champs.length, 50, '50 champs'); »
    // refondu à la décision 172 (c) (cahier du J3, § 0.54 : les champs 52, « Chemins des cœurs », Int32 × 9 × 4, et 53, « Portée de la Lame », Uint8 × N, suivent le champ 51 ; la trame fait 79·N + 18 248 octets) ; forme d'avant : « assert.equal(d.champs.length, 51, '51 champs'); »
    // refondu à la décision 194 (b et d) (cahier du J3, § 0.76 : le champ 54, « Coups du joueur sur la rivale », Int32 × 9, suit le champ 53 ; le champ 55, « Comptes du gain », Float32 × 44, le suit ; puis à la décision 182 (c), § 0.64 : le champ 56, « Chemins de la Poussée », Int32 × 30 × 2, suit le champ 55 ; la trame fait 79·N + 18 700 octets) ; forme d'avant : « assert.equal(d.champs.length, 53, '53 champs'); »
    // refondu à la décision 203 (d) (cahier du J3, § 0.85 : le champ 58, « Seconds cœurs et cœur pressé », Int32 8 × 8 puis × 6, suit le champ 56 ; la trame fait 79·N + 18 980 octets) ; forme d'avant : « champs.length, 56 »
    // refondu à la décision 199 (b) (cahier du J3, § 0.81 : le champ 59, « Passages des Appels », Int32 × 18 × 6, suit le champ 56 ; la trame fait 79·N + 19 132 octets) ; forme d'avant : « assert.equal(d.champs.length, 56, '56 champs'); »
    // à la quatrième réunion (T2b-5 et T2b-1c), les deux ensemble : 58, puis 59, 79·N + 19 412 octets
    // à la réunion de T3-1 (décision 230 a : le champ 60, trajets) et de T2b-10 (décisions 218 et 224 d), les champs 57 et 61 suivent le champ 60 : 61 champs, 80·N + 20 208 octets
    // à la décision 266 (c) (lot T2b-22), le champ 63 suit le champ 61 : 62 champs, 80·N + 20 328 octets
    assert.equal(d.champs.length, 62, '62 champs');
    for (const l of lignes) {
      const c = d.champs[l.numero - 1], nom = `champ ${l.numero} (${l.champ}), ${W} × ${H}`;
      assert.equal(c.numero, l.numero, nom);
      assert.equal(c.titre, l.champ, `${nom} : titre`);
      assert.equal(c.decalage, l.decalage[0] + l.decalage[1] * N, `${nom} : décalage`);
      assert.equal(c.longueur, l.taille[0] + l.taille[1] * N, `${nom} : taille`);
      assert.deepEqual(c.parties.map(p => p.type), l.types, `${nom} : types`);
      let p0 = c.decalage;
      for (const p of c.parties) {
        assert.equal(p.decalage, p0, `${nom}, ${p.nom} : les parties se suivent`);
        assert.equal(p.octets, p.nombre * OCTETS[p.type]);
        assert.equal(p.decalage % 2, 0);
        p0 += p.octets;
      }
      assert.equal(p0, c.decalage + c.longueur, `${nom} : les parties remplissent le champ`);
    }
    // les 19 champs du J1 gardent leurs décalages : le champ 20 commence à B
    // refondu au lot U1a du J3 (U1-3, décision 125 b : OB_GISEMENT et OB_ETAPE au champ 14, deux Int32 de plus, les champs 15 à 46 décalés de 8 octets ; la trame fait 78·N + 17 432 octets) ; forme d'avant : « assert.equal(d.champs[19].decalage, 9788 + 59 * N); »
    assert.equal(d.champs[19].decalage, 9796 + 59 * N);
    // (lot C2 du J3 : le champ 36 suit le champ 35 ; forme d'avant : « assert.equal(d.champs[34].decalage +
    // d.champs[34].longueur, d.taille, 'la trame finit avec le champ 35') »)
    assert.equal(d.champs[34].decalage + d.champs[34].longueur, d.champs[35].decalage, 'le champ 36 suit le champ 35');
    // (refondu à la tâche I2 du J3 (décisions 85 d et 89 b : les champs 39 à 45 suivent le champ 38) ; forme d'avant : « assert.equal(d.champs[37].decalage + d.champs[37].longueur, d.taille, 'la trame finit
    // avec le champ 38') »)
    assert.equal(d.champs[37].decalage + d.champs[37].longueur, d.champs[38].decalage, 'le champ 39 suit le champ 38');
    // (refondu à la tâche I2b du J3 (décision 92 e : le champ 46, autodigestion, suit le champ 45 ; la trame fait 78·N + 17 424 octets ; les essais de taille refondus une fois) ; forme d'avant : « assert.equal(d.champs[44].decalage + d.champs[44].longueur, d.taille, 'la trame finit avec le champ 45') »)
    assert.equal(d.champs[44].decalage + d.champs[44].longueur, d.champs[45].decalage, 'le champ 46 suit le champ 45');
    // (refondu au lot V1 du J3 (décision 148 b : le champ 47, « Voies de la rivale », Int32 × 4, suit le champ 46 ; la trame fait 78·N + 17 448 octets) ; forme d'avant : « assert.equal(d.champs[45].decalage + d.champs[45].longueur, d.taille, 'la trame finit avec le champ 46'); »)
    assert.equal(d.champs[45].decalage + d.champs[45].longueur, d.champs[46].decalage, 'le champ 47 suit le champ 46');
    // refondu au lot S1-1a (docs/v2/s1/SPEC.md § 3.1 : le champ 50, « Ordres et routes », Int32 × 6 × 17, suit le champ 47, 48 et 49 réservés ; la trame fait 78·N + 17 856 octets) ; forme d'avant : « assert.equal(d.champs[46].decalage + d.champs[46].longueur, d.taille, 'la trame finit avec le champ 47'); »
    assert.equal(d.champs[46].decalage + d.champs[46].longueur, d.champs[47].decalage, 'le champ 50 suit le champ 47');
    // refondu au lot S1-1c (docs/v2/s1/SPEC.md § 2.11, § 2.17 et § 3.1 : les champs 48, « Échéances », Int32 × 6 × 8, et 49, « Budget du pouls », Float32 × 8, suivent le champ 50 ; la trame fait 78·N + 18 080 octets) ; forme d'avant : « assert.equal(d.champs[47].decalage + d.champs[47].longueur, d.taille, 'la trame finit avec le champ 50'); »
    assert.equal(d.champs[47].decalage + d.champs[47].longueur, d.champs[48].decalage, 'le champ 48 suit le champ 50');
    assert.equal(d.champs[48].decalage + d.champs[48].longueur, d.champs[49].decalage, 'le champ 49 suit le champ 48');
    // refondu à la décision 162 (e) (cahier du J3, § 0.44 : le champ 51, « Vivres de la rivale », Int32 × 6, suit le champ 49 ; la trame fait 78·N + 18 104 octets) ; forme d'avant : « assert.equal(d.champs[49].decalage + d.champs[49].longueur, d.taille, 'la trame finit avec le champ 49'); »
    assert.equal(d.champs[49].decalage + d.champs[49].longueur, d.champs[50].decalage, 'le champ 51 suit le champ 49');
    // refondu à la décision 172 (c) (cahier du J3, § 0.54 : les champs 52, « Chemins des cœurs », Int32 × 9 × 4, et 53, « Portée de la Lame », Uint8 × N, suivent le champ 51 ; la trame fait 79·N + 18 248 octets) ; forme d'avant : « assert.equal(d.champs[50].decalage + d.champs[50].longueur, d.taille, 'la trame finit avec le champ 51'); »
    assert.equal(d.champs[50].decalage + d.champs[50].longueur, d.champs[51].decalage, 'le champ 52 suit le champ 51');
    assert.equal(d.champs[51].decalage + d.champs[51].longueur, d.champs[52].decalage, 'le champ 53 suit le champ 52');
    // refondu à la décision 194 (b et d) (cahier du J3, § 0.76 : le champ 54, « Coups du joueur sur la rivale », Int32 × 9, suit le champ 53 ; le champ 55, « Comptes du gain », Float32 × 44, le suit ; puis à la décision 182 (c), § 0.64 : le champ 56, « Chemins de la Poussée », Int32 × 30 × 2, suit le champ 55 ; la trame fait 79·N + 18 700 octets) ; forme d'avant : « assert.equal(d.champs[52].decalage + d.champs[52].longueur, d.taille, 'la trame finit avec le champ 53'); »
    assert.equal(d.champs[52].decalage + d.champs[52].longueur, d.champs[53].decalage, 'le champ 54 suit le champ 53');
    assert.equal(d.champs[53].decalage + d.champs[53].longueur, d.champs[54].decalage, 'le champ 55 suit le champ 54');
    assert.equal(d.champs[54].decalage + d.champs[54].longueur, d.champs[55].decalage, 'le champ 56 suit le champ 55');
    // refondu à la décision 203 (d) (cahier du J3, § 0.85 : le champ 58, « Seconds cœurs et cœur pressé », Int32 8 × 8 puis × 6, suit le champ 56 ; la trame fait 79·N + 18 980 octets) ; forme d'avant : « assert.equal(d.champs[55].decalage + d.champs[55].longueur, d.taille, 'la trame finit avec le champ 56'); »
    // refondu à la décision 199 (b) (cahier du J3, § 0.81 : le champ 59, « Passages des Appels », Int32 × 18 × 6, suit le champ 56 ; la trame fait 79·N + 19 132 octets) ; forme d'avant : « assert.equal(d.champs[55].decalage + d.champs[55].longueur, d.taille, 'la trame finit avec le champ 56'); »
    // à la quatrième réunion (T2b-5 et T2b-1c), les deux ensemble : 58, puis 59, 79·N + 19 412 octets ; (décision 230 a, lot T3-1) le champ 60, 79·N + 20 012 octets
    assert.equal(d.champs[55].decalage + d.champs[55].longueur, d.champs[56].decalage, 'le champ 58 suit le champ 56'); assert.equal(d.champs[56].decalage + d.champs[56].longueur, d.champs[57].decalage, 'le champ 59 suit le champ 58');
    // (réunion de T3-1 et de T2b-10) le champ 60 suit le champ 59, puis 57 et 61
    assert.equal(d.champs[57].decalage + d.champs[57].longueur, d.champs[58].decalage, 'le champ 60 suit le champ 59'); assert.equal(d.champs[58].decalage + d.champs[58].longueur, d.champs[59].decalage, 'le champ 57 suit le champ 60');
    assert.equal(d.champs[59].decalage + d.champs[59].longueur, d.champs[60].decalage, 'le champ 61 suit le champ 57'); assert.equal(d.champs[60].decalage + d.champs[60].longueur, d.champs[61].decalage, 'le champ 63 suit le champ 61'); assert.equal(d.champs[61].decalage + d.champs[61].longueur, d.taille, 'la trame finit avec le champ 63');
  }
});

test('trame-j2 : parties et colonnes des champs 20 à 35', () => {
  const W = 10, H = 8, N = W * H, d = F.disposition(W, H);
  const attendu = {
    territoire: ['Uint8', N, 1], contact: ['Uint8', N, 1], fantome: ['Uint16', N, 1], souches: ['Int32', 4, 10],
    intentionsAutres: ['Int32', 24, 6], feuilles: ['Float32', 3, 10], observateur: ['Int32', 1, 8], annonces: ['Int32', 4, 12],
    poussees: ['Float32', 4, 5], mercisCicatrices: ['Int32', 20, 4], tableauBord: ['Float32', 1, 24], pioche: ['Int32', 1, 20],
    apercusCartes: ['Float32', 1, 12], pause: ['Int32', 1, 4], additionFantome: ['Float32', 1, 8], structuresAutres: ['Int32', 32, 10],
    marques: ['Int32', 1, 14], profilFin: ['Float32', 1, 6], contactIndices: ['Int32', 64, 1], contactForces: ['Float32', 64, 2],
    epinglesJetons: ['Int32', 12, 3],
  };
  const noms = Object.keys(d.parties);
  // (lot C2 du J3 : les parties des champs 36 à 38 suivent celles du J2 ; forme d'avant : « assert.deepEqual(noms.slice(
  // noms.indexOf('phi') + 1), Object.keys(attendu), …) »)
  assert.deepEqual(noms.slice(noms.indexOf('phi') + 1, noms.indexOf('epinglesJetons') + 1), Object.keys(attendu), 'les parties neuves suivent phi, dans l\'ordre');
  // (refondu à la tâche I2 du J3 (décisions 85 d et 89 b : les champs 39 à 45 suivent le champ 38) ; forme d'avant : la liste close sur 'retenue')
  assert.deepEqual(noms.slice(noms.indexOf('epinglesJetons') + 1), ['cellulesP', 'tissus', 'retenue', 'relations', 'phage', 'sitesOrgane',
    'ambitions', 'selHab', 'objectifActe', 'apercuActe',
    // (refondu à la tâche I2b du J3 (décision 92 e : le champ 46, autodigestion, suit le champ 45 ; la trame fait 78·N + 17 424 octets ; les essais de taille refondus une fois) ; forme d'avant : la liste close sur 'apercuActe')
    // (refondu au lot V1 du J3 (décision 148 b : le champ 47, « Voies de la rivale », Int32 × 4, suit le champ 46 ; la trame fait 78·N + 17 448 octets) ; forme d'avant : la liste close sur 'autodigestion')
    // refondu au lot S1-1a (docs/v2/s1/SPEC.md § 3.1 : le champ 50, « Ordres et routes », Int32 × 6 × 17, suit le champ 47, 48 et 49 réservés ; la trame fait 78·N + 17 856 octets) ; forme d'avant : « 'autodigestion', 'voies'], 'puis celles de l\'acte II'); »
    // refondu au lot S1-1c (docs/v2/s1/SPEC.md § 2.11, § 2.17 et § 3.1 : les champs 48, « Échéances », Int32 × 6 × 8, et 49, « Budget du pouls », Float32 × 8, suivent le champ 50 ; la trame fait 78·N + 18 080 octets) ; forme d'avant : « 'autodigestion', 'voies', 'ordres'], 'puis celles de l\'acte II'); »
    // refondu à la décision 162 (e) (cahier du J3, § 0.44 : le champ 51, « Vivres de la rivale », Int32 × 6, suit le champ 49 ; la trame fait 78·N + 18 104 octets) ; forme d'avant : « 'autodigestion', 'voies', 'ordres', 'echeances', 'budget'], 'puis celles de l\'acte II'); »
    // refondu à la décision 172 (c) (cahier du J3, § 0.54 : les champs 52, « Chemins des cœurs », Int32 × 9 × 4, et 53, « Portée de la Lame », Uint8 × N, suivent le champ 51 ; la trame fait 79·N + 18 248 octets) ; forme d'avant : la liste close sur 'vivres'
    // refondu à la décision 194 (b et d) (cahier du J3, § 0.76 : le champ 54, « Coups du joueur sur la rivale », Int32 × 9, suit le champ 53 ; le champ 55, « Comptes du gain », Float32 × 44, le suit ; puis à la décision 182 (c), § 0.64 : le champ 56, « Chemins de la Poussée », Int32 × 30 × 2, suit le champ 55 ; la trame fait 79·N + 18 700 octets) ; forme d'avant : « 'autodigestion', 'voies', 'ordres', 'echeances', 'budget', 'vivres', 'chemins', 'porteeLame'], 'puis celles de l\'acte II'); »
    // refondu à la décision 203 (d) (cahier du J3, § 0.85 : le champ 58, « Seconds cœurs et cœur pressé », Int32 8 × 8 puis × 6, suit le champ 56 ; la trame fait 79·N + 18 980 octets) ; forme d'avant : « 'cheminsPoussee'] »
    // refondu à la décision 199 (b) (cahier du J3, § 0.81 : le champ 59, « Passages des Appels », Int32 × 18 × 6, suit le champ 56 ; la trame fait 79·N + 19 132 octets) ; forme d'avant : « 'autodigestion', 'voies', 'ordres', 'echeances', 'budget', 'vivres', 'chemins', 'porteeLame', 'coups', 'comptes', 'cheminsPoussee'], 'puis celles de l\'acte II'); »
    // à la quatrième réunion (T2b-5 et T2b-1c), les deux ensemble : 58, puis 59, 79·N + 19 412 octets
    // à la réunion de T3-1 (décision 230 a : le champ 60, trajets) et de T2b-10 (décisions 218 et 224 d), les champs 57 et 61 suivent le champ 60 : 61 champs, 80·N + 20 208 octets
    // à la décision 266 (c) (lot T2b-22), le champ 63 suit le champ 61 : 62 champs, 80·N + 20 328 octets
    'autodigestion', 'voies', 'ordres', 'echeances', 'budget', 'vivres', 'chemins', 'porteeLame', 'coups', 'comptes', 'cheminsPoussee', 'seconds', 'presse', 'passages', 'trajets', 'repas', 'repasFlocons', 'repasPhrase', 'traitsAnnonces', 'tauxHate', 'refusPoussees', 'plaiesTouchees'], 'puis celles de l\'acte II');
  for (const [nom, [type, lignes, largeur]] of Object.entries(attendu)) {
    const p = d.parties[nom];
    assert.deepEqual([p.type, p.lignes, p.largeur], [type, lignes, largeur], nom);
  }
  // (lot C2 du J3 : slice(19, 35), les champs 36 à 38 suivent ; forme d'avant : « d.champs.slice(19) »)
  assert.deepEqual(d.champs.slice(19, 35).map(c => c.nom), ['territoire', 'contact', 'fantome', 'souches', 'intentionsAutres', 'feuilles',
    'observateur', 'poussees', 'mercisCicatrices', 'tableauBord', 'pioche', 'pause', 'structuresAutres', 'marques', 'contacts', 'epinglesJetons']);
  // colonnes, dans l'ordre du contenu de chaque champ du § 3.5
  assert.deepEqual([F.SO_NUMERO, F.SO_SOUCHE, F.SO_PERIODE, F.SO_PHASE, F.SO_ALLELES, F.SO_HUMEUR, F.SO_ETAT, F.SO_CELLULES, F.SO_MATIERE,
    F.SO_TRESOR, F.SO_LARGEUR, F.SO_LIGNES], [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 4]);
  assert.deepEqual([F.SOUCHE_JOUEUR, F.SOUCHE_AZUR], [1, 2]);
  assert.deepEqual([F.SO_VIVANT, F.SO_EPARGNEE, F.SO_DEVOREE, F.SO_A_MERCI], [1, 2, 4, 8], 'état : bits 0 à 3');
  assert.deepEqual([F.IA_ORG, F.IA_GENRE, F.IA_X, F.IA_Y, F.IA_CIBLE, F.IA_T_EFFET, F.IA_LARGEUR, F.IA_LIGNES], [0, 1, 2, 3, 4, 5, 6, 24]);
  // (décision 45 du cahier, § 0.9 : le genre du cran, 9, entre dans les codes de la feuille, champ 25)
  // (refondu au lot R6 du J3, partie 2 § 5.4 : le genre 11, trocPropose, s'ajoute ; forme d'avant :
  // « assert.deepEqual(F.GENRES_INTENTION, { appelGisement: 1, appelEtendue: 2, appelFlair: 3, morsure: 4, poussee: 5, coupeEtrangere: 6, sort: 7, retracter: 8, cran: 9 }) »)
  // (refondu au lot R9 du J3, partie 2 § 2.8 : le genre 10, raid, s'ajoute ; forme d'avant : la même table sans « raid: 10 »)
  assert.deepEqual(F.GENRES_INTENTION, { appelGisement: 1, appelEtendue: 2, appelFlair: 3, morsure: 4, poussee: 5, coupeEtrangere: 6, sort: 7, retracter: 8, cran: 9, raid: 10, trocPropose: 11 });
  assert.deepEqual([F.FE_VORACITE, F.FE_EXPANSION, F.FE_PRUDENCE, F.FE_RANCUNE, F.FE_FLAIR, F.FE_GENRE, F.FE_X, F.FE_Y, F.FE_U, F.FE_PRIX,
    F.FE_LARGEUR, F.FE_LIGNES], [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 3]);
  assert.deepEqual([F.OBS_POINTS, F.OBS_NIVEAU, F.OBS_PLAFOND, F.OBS_FIN_RONDE, F.OBS_PART, F.OBS_EXTRACTION, F.OBS_GAINS, F.OBS_VIGILANCE,
    F.OBS_LARGEUR], [0, 1, 2, 3, 4, 5, 6, 7, 8]);
  assert.deepEqual([F.AN_GENRE, F.AN_T_ANNONCE, F.AN_T_EFFET, F.AN_FIN, F.AN_CIBLE, F.AN_CX, F.AN_CY, F.AN_N, F.AN_C0, F.AN_C1, F.AN_C2,
    F.AN_ETAT, F.AN_LARGEUR, F.AN_LIGNES], [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 4]);
  assert.deepEqual([F.PO_ORG, F.PO_COEUR, F.PO_EPINGLE, F.PO_RESTE, F.PO_FIN, F.PO_LARGEUR, F.PO_LIGNES], [0, 1, 2, 3, 4, 5, 4]);
  assert.deepEqual([F.ME_ORG, F.ME_COEUR, F.ME_FIN, F.ME_ATTAQUANT, F.ME_LIGNES, F.CI_X, F.CI_Y, F.CI_RAYON, F.CI_FIN, F.CI_PREMIERE, F.CI_LIGNES,
    F.MC_LARGEUR], [0, 1, 2, 3, 4, 0, 1, 2, 3, 4, 16, 4]);
  assert.deepEqual([F.TB_COUT, F.TB_LONGUEUR, F.TB_DETOUR, F.TB_FRAGILITE, F.TB_DEPENDANCE, F.TB_ALPHA, F.TB_ENTRETIEN_VEINES, F.TB_ENTRETIEN_TISSU,
    F.TB_APERCU_CRAN, F.TB_APERCU_CURIOSITE, F.TB_APERCU_EXPLORATRICES, F.TB_APERCU_GARDE, F.TB_CRAN, F.TB_CURIOSITE, F.TB_PHI_COEUR,
    F.TB_VERROU, F.TB_LARGEUR], [0, 1, 2, 3, 4, 5, 6, 7, 8, 11, 14, 17, 20, 21, 22, 23, 24]);
  assert.deepEqual([F.PI_ETAT, F.PI_NOMBRE, F.PI_CARTES, F.PI_CARTE_LARGEUR, F.PI_FOCUS, F.PI_LOCUS_ATTENTE, F.PI_ALLELE_ATTENTE, F.PI_LARGEUR],
    [0, 1, 2, 3, 17, 18, 19, 20]);
  assert.deepEqual([F.AC_APERCUS, F.AC_PROGRESSION, F.AC_PERTE, F.AC_LARGEUR], [0, 10, 11, 12]);
  assert.deepEqual([F.PA_REPUBLIEE, F.PA_STATUT, F.PA_PROGRESSION, F.PA_COMMANDE, F.PA_LARGEUR], [0, 1, 2, 3, 4]);
  assert.deepEqual([F.AF_REVENU, F.AF_ENTRETIEN, F.AF_PERTES, F.AF_ECHANGES, F.AF_SURPLUS, F.AF_MEURENT, F.AF_TOMBENT, F.AF_HUMEUR, F.AF_LARGEUR],
    [0, 1, 2, 3, 4, 5, 6, 7, 8]);
  assert.deepEqual([F.SA_ORG, F.SA_NUMERO, F.SA_TYPE, F.SA_X, F.SA_Y, F.SA_ETAT, F.SA_NX, F.SA_NY, F.SA_GISEMENTS, F.SA_CELLULES, F.SA_LARGEUR,
    F.SA_LIGNES], [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 32]);
  assert.deepEqual([F.MA_LIEU, F.MA_CAMPAGNE, F.MA_LARGEUR, F.PF_LARGEUR], [0, 7, 14, 6]);
  assert.deepEqual(F.CATEGORIES_MARQUE, { reseau: 1, predation: 2, alliance: 3, exploration: 4, sobriete: 5, apprentissage: 6, organes: 7 });
  assert.deepEqual([F.CT_LIGNES, F.CT_TENUE, F.CT_PRESSION, F.CT_LARGEUR], [64, 0, 1, 2]);
  assert.deepEqual([F.EJ_NUMERO, F.EJ_TYPE, F.EJ_VISE, F.JJ_ETAT, F.JJ_FIN, F.JJ_CAUSE, F.EJ_LARGEUR, F.EJ_LIGNES, F.JJ_PREMIERE, F.JJ_LIGNES],
    [0, 1, 2, 0, 1, 2, 3, 6, 6, 6]);
  assert.equal(F.TYPE_MORSURE, 5, 'type d\'épingle 5 : Morsure (champ 35)');
  assert.deepEqual(F.CAUSES_JETON, { aucune: 0, poussee: 1, coupeEtrangere: 2, morsure: 3 });
  assert.deepEqual([F.FA_MEURT, F.FA_TOMBE, F.FA_REGION, F.FA_APERCU_DECALAGE], [1, 2, 4, 3], 'champ 22 : bits 0 à 2, aperçu aux bits 3 à 10');
  assert.equal(F.T_DECLIN, 12, 'champ 15 : la Veine en déclin, t = 12');
  assert.equal(F.CONTACT_SANS_PERTE, 255);
});

test('trame-j2 : codes neufs (§ 3.4, § 3.5, § 3.6)', () => {
  const ev = ['coeurAMerci', 'sortAnnonce', 'annonce', 'intervention', 'marque', 'piocheOuverte', 'telegraphe', 'poussee', 'retracte',
    'entaille', 'expression', 'humeur', 'devore', 'epargne', 'contactNoue', 'merciLeve'];
  ev.forEach((n, k) => { assert.equal(F.EVENEMENTS[n], 22 + k, n); assert.equal(F.NOMS_EVENEMENTS[22 + k], n); });
  // (décision 68 a du J3 : coeurSuccede, code 59, s'ajoute aux 37 ; avant, « assert.equal(Object.keys(F.EVENEMENTS).length, 37) »)
  // (J3-05, lot C2 : lysat, code 39, s'ajoute aux 38 ; avant, « assert.equal(Object.keys(F.EVENEMENTS).length, 38) »)
  // (décision 73 f, lot C2 du J3 : typeEnAttente, code 38, s'ajoute aux 39 ; avant, « assert.equal(Object.keys(F.EVENEMENTS).length, 39) »)
  // (lot E4 du J3, partie 3 § 5 : siteNe 50 à sphincter 55 s'ajoutent aux 40 ; avant, « assert.equal(Object.keys(F.EVENEMENTS).length, 40) »)
  // (lot R4 du J3, partie 2 § 5.4 : mortPhage 49 s'ajoute ; avant, « assert.equal(Object.keys(F.EVENEMENTS).length, 46) »)
  // (lot R5 du J3, partie 2 § 5.4 : frontCommun 48 s'ajoute ; avant, « assert.equal(Object.keys(F.EVENEMENTS).length, 47) »)
  // (lot R6 du J3, partie 2 § 5.6 : trocPropose 42 et troc 43 s'ajoutent ; avant, « assert.equal(Object.keys(F.EVENEMENTS).length, 48) »)
  // (lot R7 du J3, partie 2 § 5.6 : tribut 44, pacte 45 et pacteRompu 46 s'ajoutent ; avant, « assert.equal(Object.keys(F.EVENEMENTS).length, 50) »)
  // (lot R8 du J3, partie 2 § 5.6 : fusion 47 s'ajoute ; avant, « assert.equal(Object.keys(F.EVENEMENTS).length, 53) »)
  // (lot R9 du J3, partie 2 § 2.8 : raidAnnonce 40 et raidFini 41 s'ajoutent ; avant, « assert.equal(Object.keys(F.EVENEMENTS).length, 54) »)
  // (lot E3b du J3, partie 3 § 2.5, décision 120 g : piochePassee 58 s'ajoute ; avant, « assert.equal(Object.keys(F.EVENEMENTS).length, 56) »)
  // refondu au lot S1-1a (docs/v2/s1/SPEC.md § 2.4 : l'événement epingleUsee, 60, s'ajoute) ; forme d'avant : « assert.equal(Object.keys(F.EVENEMENTS).length, 57); »
  // refondu au lot S1-1c (docs/v2/s1/SPEC.md § 2.16 : l'événement rupture, 61, s'ajoute) ; forme d'avant : « assert.equal(Object.keys(F.EVENEMENTS).length, 58); »
  // refondu au lot S1-1f (décision 154 e du J3 : l'événement morsureUsee, 62, s'ajoute) ; forme d'avant : « assert.equal(Object.keys(F.EVENEMENTS).length, 59); »
  // refondu à la décision 162 (f) du J3 (l'événement annonceTombee, 63, s'ajoute) ; forme d'avant : « assert.equal(Object.keys(F.EVENEMENTS).length, 61); »
  // refondu à la tâche S1-2a2 (décision 158 d du J3 : les événements relie, 64, et relierTombe, 65, s'ajoutent) ; forme d'avant : « assert.equal(Object.keys(F.EVENEMENTS).length, 61); »
  // refondu à la tâche S1-2c3 (décision 161 k du J3 : l'événement odeurSuivie, 66, s'ajoute) ; forme d'avant : « assert.equal(Object.keys(F.EVENEMENTS).length, 63); »
  // refondu au lot T2b-7 (décision 212 a du J3 : l'événement coeurHorsDeVue, 67, s'ajoute) ; forme d'avant : « assert.equal(Object.keys(F.EVENEMENTS).length, 64); »
  // refondu au lot T3-1 (décision 230 b du J3 : coeurArrive, 68, et coeurArrete, 69, s'ajoutent) ; forme d'avant : « assert.equal(Object.keys(F.EVENEMENTS).length, 65); »
  // refondu au lot T2b-22 (décision 266 a du J3 : l'événement hate, 70, s'ajoute) ; forme d'avant : « assert.equal(Object.keys(F.EVENEMENTS).length, 67); »
  assert.equal(Object.keys(F.EVENEMENTS).length, 68);
  assert.equal(F.EVENEMENTS.typeEnAttente, 38);
  assert.equal(F.EVENEMENTS.coeurSuccede, 59);
  assert.equal(F.EVENEMENTS.lysat, 39);
  for (const [n, c] of [['rendre', 8], ['pousser', 9], ['mordre', 10], ['traiter', 11], ['exprimer', 12], ['pioche', 13]]) assert.equal(F.COMMANDES[n], c, n);
  assert.equal(F.COMMANDES.autre, 7);
  const raisons = ['horsTerritoire', 'lieuGagne', 'exclu', 'pasAMerci', 'dejaEpargnee', 'structureInconnue', 'tresorVide', 'cibleInvalide',
    'pasDePioche', 'expressionEnAttente'];
  raisons.forEach((n, k) => { assert.equal(F.RAISONS[n], 11 + k, n); assert.equal(F.NOMS_RAISONS[11 + k], n); });
  // (lot E2 du J3, § 3.2 : greffeExclue 29 et alleleNonAcquis 30, de la partie 3, s'ajoutent aux 20 ; avant,
  // « assert.equal(Object.keys(F.RAISONS).length, 20) »)
  // (lot E4 du J3, partie 3 § 5 : sitePasMur 31 s'ajoute ; avant, « assert.equal(Object.keys(F.RAISONS).length, 22) »)
  // (lot R6 du J3, § 3.2 : yChange 21 à pasDeProposition 25 et tresorInsuffisant 32 s'ajoutent ; avant,
  // « assert.equal(Object.keys(F.RAISONS).length, 23) »)
  // (lot R7 du J3, partie 2 § 5.5 : pacteEnCours 28 s'ajoute ; avant, « assert.equal(Object.keys(F.RAISONS).length, 29) »)
  // (lot R8 du J3, partie 2 § 5.5 : fusionImpossible 26 et fusionDejaFaite 27 s'ajoutent ; avant,
  // « assert.equal(Object.keys(F.RAISONS).length, 30) »)
  // (lot S1-1b du sprint S1, § 2.6 : ordreInvalide 34 s'ajoute ; avant, « assert.equal(Object.keys(F.RAISONS).length, 32) »)
  // refondu au lot S1-1f (décision 154 f du J3 : dejaLa 35 s'ajoute) ; forme d'avant : « assert.equal(Object.keys(F.RAISONS).length, 33); »
  // refondu à la tâche S1-2a1 (§ 2.8 : jalonHorsDePortee 33 s'ajoute) ; forme d'avant : « assert.equal(Object.keys(F.RAISONS).length, 34); »
  // refondu à la décision 182 (b) (cahier du J3, § 0.64 : les cinq refus de la Poussée, 36 à 40, s'ajoutent) ; forme d'avant : « assert.equal(Object.keys(F.RAISONS).length, 35); »
  // refondu à la réunion de T2b-1b (décision 201, § 0.83 du cahier du J3 : brasSeRetracte 41 s'ajoute) ; forme d'avant : « assert.equal(Object.keys(F.RAISONS).length, 40); »
  assert.equal(Object.keys(F.RAISONS).length, 41);
  assert.equal(F.RAISONS.greffeExclue, 29); assert.equal(F.RAISONS.alleleNonAcquis, 30);
  // (refondu au lot L1 du J3, J3-62 : les codes neufs de la partie 4 § 2.4 et du § 3.2 du cahier du J3 s'ajoutent, les
  // anciens restent ; forme d'avant : assert.deepEqual(F.OBJECTIFS, { flocons: 1, relie: 2, rivale: 3, tenir: 4, ouvrage: 5 }))
  assert.deepEqual(F.OBJECTIFS, { flocons: 1, relie: 2, rivale: 3, tenir: 4, ouvrage: 5, stock: 7, rive: 8, sain: 9, poles: 10, sortie: 11, revenu: 12 });
  assert.equal(F.CAUSES_PERTE.objectifManque, 4);
  assert.deepEqual(F.ACTES_SORT, { devorer: 1, epargner: 2 });
  // (refondu au lot L1 du J3, J3-61 : les genres 3, sel posé, et 4, antibiotique, du laborantin de l'acte II, partie 4
  // § 2.2, s'ajoutent ; forme d'avant : assert.deepEqual(F.GENRES_ANNONCE, { prelevement: 1, lampe: 2 }) ; les codes 1 et
  // 2 restent)
  assert.deepEqual(F.GENRES_ANNONCE, { prelevement: 1, lampe: 2, sel: 3, antibiotique: 4 });
  // (refondu au lot R6 du J3 : la cause 6, troc, de l'Humeur gagnée par un Troc, Choix du lot ; forme d'avant :
  // « assert.deepEqual(F.CAUSES_HUMEUR, { morsure: 1, coupe: 2, chevauchement: 3, retour: 4, epargner: 5 }) »)
  // (refondu au lot R7 du J3 : les causes 7, tribut, et 8, pacteRompu, Choix du lot ; forme d'avant :
  // « assert.deepEqual(F.CAUSES_HUMEUR, { morsure: 1, coupe: 2, chevauchement: 3, retour: 4, epargner: 5, troc: 6 }) »)
  assert.deepEqual(F.CAUSES_HUMEUR, { morsure: 1, coupe: 2, chevauchement: 3, retour: 4, epargner: 5, troc: 6, tribut: 7, pacteRompu: 8 });
  const codes = F.disposition(4, 4).codes;
  for (const nom of ['genresIntention', 'categoriesMarque', 'causesJeton', 'actesSort', 'genresAnnonce', 'causesHumeur'])
    assert.ok(codes[nom] && Object.isFrozen(codes[nom]), nom);
});

test('trame-j2 : docs/v2/trame.md relu contre trame-format.js, les 35 champs', () => {
  const lignes = lireTableau(readFileSync(new URL('../docs/v2/trame.md', import.meta.url), 'utf8'));
  // (lot C2 du J3 : le document porte aussi les champs 36 à 38 ; forme d'avant : « assert.equal(lignes.length, 35,
  // 'docs/v2/trame.md porte les 35 champs du § 3.5') »)
  // (refondu à la tâche I2 du J3 (décisions 85 d et 89 b : les champs 39 à 45 suivent le champ 38, la trame fait 78·N + 17 412 octets ; les essais de taille refondus une fois) ; forme d'avant : « assert.equal(lignes.length, 38, '… puis les champs 36 à 38') »)
  // (refondu à la tâche I2b du J3 (décision 92 e : le champ 46, autodigestion, suit le champ 45 ; la trame fait 78·N + 17 424 octets ; les essais de taille refondus une fois) ; forme d'avant : « assert.equal(lignes.length, 45, '… puis les champs 36 à 45') »)
  // refondu au lot V1 du J3 (décision 148 b : le champ 47, « Voies de la rivale », Int32 × 4, suit le champ 46 ; la trame fait 78·N + 17 448 octets) ; forme d'avant : « assert.equal(lignes.length, 46, 'docs/v2/trame.md porte les 35 champs du § 3.5, puis les champs 36 à 46'); »
  // refondu au lot S1-1a (docs/v2/s1/SPEC.md § 3.1 : le champ 50, « Ordres et routes », Int32 × 6 × 17, suit le champ 47, 48 et 49 réservés ; la trame fait 78·N + 17 856 octets) ; forme d'avant : « assert.equal(lignes.length, 47, 'docs/v2/trame.md porte les 35 champs du § 3.5, puis les champs 36 à 47'); »
  // refondu au lot S1-1c (docs/v2/s1/SPEC.md § 2.11, § 2.17 et § 3.1 : les champs 48, « Échéances », Int32 × 6 × 8, et 49, « Budget du pouls », Float32 × 8, suivent le champ 50 ; la trame fait 78·N + 18 080 octets) ; forme d'avant : « assert.equal(lignes.length, 48, 'docs/v2/trame.md porte les 35 champs du § 3.5, puis les champs 36 à 47 et 50'); »
  // refondu à la décision 162 (e) (cahier du J3, § 0.44 : le champ 51, « Vivres de la rivale », Int32 × 6, suit le champ 49 ; la trame fait 78·N + 18 104 octets) ; forme d'avant : « assert.equal(lignes.length, 50, 'docs/v2/trame.md porte les 35 champs du § 3.5, puis les champs 36 à 47, 50, 48 et 49'); »
  // refondu à la décision 172 (c) (cahier du J3, § 0.54 : les champs 52, « Chemins des cœurs », Int32 × 9 × 4, et 53, « Portée de la Lame », Uint8 × N, suivent le champ 51 ; la trame fait 79·N + 18 248 octets) ; forme d'avant : « assert.equal(lignes.length, 51, 'docs/v2/trame.md porte les 35 champs du § 3.5, puis les champs 36 à 47, 50, 48, 49 et 51'); »
  // refondu à la décision 194 (b et d) (cahier du J3, § 0.76 : le champ 54, « Coups du joueur sur la rivale », Int32 × 9, suit le champ 53 ; le champ 55, « Comptes du gain », Float32 × 44, le suit ; puis à la décision 182 (c), § 0.64 : le champ 56, « Chemins de la Poussée », Int32 × 30 × 2, suit le champ 55 ; la trame fait 79·N + 18 700 octets) ; forme d'avant : « assert.equal(lignes.length, 53, 'docs/v2/trame.md porte les 35 champs du § 3.5, puis les champs 36 à 47, 50, 48, 49 et 51 à 53'); »
  // refondu à la décision 203 (d) (cahier du J3, § 0.85 : le champ 58, « Seconds cœurs et cœur pressé », Int32 8 × 8 puis × 6, suit le champ 56 ; la trame fait 79·N + 18 980 octets) ; forme d'avant : « assert.equal(lignes.length, 56, 'docs/v2/trame.md porte les 35 champs du § 3.5, puis les champs 36 à 47, 50, 48, 49 et 51 à 56'); »
  // refondu à la décision 199 (b) (cahier du J3, § 0.81 : le champ 59, « Passages des Appels », Int32 × 18 × 6, suit le champ 56 ; la trame fait 79·N + 19 132 octets) ; forme d'avant : « assert.equal(lignes.length, 56, 'docs/v2/trame.md porte les 35 champs du § 3.5, puis les champs 36 à 47, 50, 48, 49 et 51 à 56'); »
  // à la quatrième réunion (T2b-5 et T2b-1c), les deux ensemble : 58, puis 59, 79·N + 19 412 octets
  // à la réunion de T3-1 (décision 230 a : le champ 60, trajets) et de T2b-10 (décisions 218 et 224 d), les champs 57 et 61 suivent le champ 60 : 61 champs, 80·N + 20 208 octets
  // à la décision 266 (c) (lot T2b-22), le champ 63 suit le champ 61 : 62 champs, 80·N + 20 328 octets
  assert.equal(lignes.length, 62, 'docs/v2/trame.md porte les 35 champs du § 3.5, puis les champs 36 à 47, 50, 48, 49 et 51 à 56, 58 à 60, 57, 61 et 63');
  for (const [W, H] of MAILLES) {
    const d = F.disposition(W, H), N = W * H;
    lignes.forEach((l, k) => {
      const c = d.champs[k], nom = `docs/v2/trame.md, champ ${k + 1}, ${W} × ${H}`;
      // refondu au lot S1-1a (docs/v2/s1/SPEC.md § 3.1 : le champ 50, « Ordres et routes », Int32 × 6 × 17, suit le champ 47, 48 et 49 réservés ; la trame fait 78·N + 17 856 octets) ; forme d'avant : « assert.equal(l.numero, k + 1, nom); »
      // refondu au lot S1-1c (docs/v2/s1/SPEC.md § 2.11, § 2.17 et § 3.1 : les champs 48, « Échéances », Int32 × 6 × 8, et 49, « Budget du pouls », Float32 × 8, suivent le champ 50 ; la trame fait 78·N + 18 080 octets) ; forme d'avant : « assert.equal(l.numero, k < 47 ? k + 1 : 50, nom); »
      // refondu à la décision 162 (e) (cahier du J3, § 0.44 : le champ 51, « Vivres de la rivale », Int32 × 6, suit le champ 49 ; la trame fait 78·N + 18 104 octets) ; forme d'avant : « assert.equal(l.numero, k < 47 ? k + 1 : [50, 48, 49][k - 47], nom); »
      // refondu à la décision 172 (c) (cahier du J3, § 0.54 : les champs 52, « Chemins des cœurs », Int32 × 9 × 4, et 53, « Portée de la Lame », Uint8 × N, suivent le champ 51 ; la trame fait 79·N + 18 248 octets) ; forme d'avant : « assert.equal(l.numero, k < 47 ? k + 1 : [50, 48, 49, 51][k - 47], nom); »
      // refondu à la décision 194 (b et d) (cahier du J3, § 0.76 : le champ 54, « Coups du joueur sur la rivale », Int32 × 9, suit le champ 53 ; le champ 55, « Comptes du gain », Float32 × 44, le suit ; puis à la décision 182 (c), § 0.64 : le champ 56, « Chemins de la Poussée », Int32 × 30 × 2, suit le champ 55 ; la trame fait 79·N + 18 700 octets) ; forme d'avant : « assert.equal(l.numero, k < 47 ? k + 1 : [50, 48, 49, 51, 52, 53][k - 47], nom); »
      // refondu à la décision 203 (d) (cahier du J3, § 0.85 : le champ 58, « Seconds cœurs et cœur pressé », Int32 8 × 8 puis × 6, suit le champ 56 ; la trame fait 79·N + 18 980 octets) ; forme d'avant : « 54, 55, 56] »
      // refondu à la décision 199 (b) (cahier du J3, § 0.81 : le champ 59, « Passages des Appels », Int32 × 18 × 6, suit le champ 56 ; la trame fait 79·N + 19 132 octets) ; forme d'avant : « assert.equal(l.numero, k < 47 ? k + 1 : [50, 48, 49, 51, 52, 53, 54, 55, 56][k - 47], nom); »
      // à la quatrième réunion (T2b-5 et T2b-1c), les deux ensemble : 58, puis 59, 79·N + 19 412 octets
      // à la réunion de T3-1 (décision 230 a : le champ 60, trajets) et de T2b-10 (décisions 218 et 224 d), les champs 57 et 61 suivent le champ 60 : 61 champs, 80·N + 20 208 octets
      // à la décision 266 (c) (lot T2b-22), le champ 63 suit le champ 61 : 62 champs, 80·N + 20 328 octets
      assert.equal(l.numero, k < 47 ? k + 1 : [50, 48, 49, 51, 52, 53, 54, 55, 56, 58, 59, 60, 57, 61, 63][k - 47], nom);
      assert.equal(c.decalage, l.decalage[0] + l.decalage[1] * N, `${nom} : décalage`);
      assert.equal(c.longueur, l.taille[0] + l.taille[1] * N, `${nom} : taille`);
      assert.deepEqual(c.parties.map(p => p.type), l.types, `${nom} : types`);
    });
  }
});

// ---- écriture ----

// Une trame republiée de la partie, copiée (octets).
function octets(P, options) {
  republierTrame(P, options);
  const t = prendreTrame(P), copie = new Uint8Array(t.buffer.slice(0));
  rendreTrame(P, t.buffer);
  return copie;
}
function partieContact(tics = 30) {
  const P = creerPartie({ scene: 'contact' }, { graine: 1 });
  avancerPartie(P, tics);
  const t = prendreTrame(P); if (t) rendreTrame(P, t.buffer);
  return P;
}
const premiereDifference = (a, b) => { for (let k = 0; k < a.length; k++) if (a[k] !== b[k]) return k; return -1; };

test('trame-j2 : masque de pénombre, une cellule d\'Azur non révélée changée laisse la trame identique, octet pour octet', () => {
  const P = partieContact(), monde = mondeDe(P), azur = monde.organismes[2], revele = monde.organismes[1].revele;
  // une cellule vivante d'Azur que l'organisme 1 ne voit pas
  let i = -1;
  for (let a = 0; a < azur.n; a++) if (revele[azur.liste[a]] === 0) { i = azur.liste[a]; break; }
  assert.ok(i >= 0, 'la scène contact a des cellules d\'Azur non révélées au joueur');
  const avant = octets(P);
  const d = F.disposition(monde.L, monde.H);
  monde.m[i] *= 1.7; monde.sat[i] = 0.123; monde.phi[0][i] += 0.25; monde.provision[0][i] += 0.5;
  for (let k = 0; k < 4; k++) monde.D[4 * i + k] = 77;
  monde.territoire[i] = 2; monde.contactN[i] = 5;
  const apres = octets(P);
  const k = premiereDifference(avant, apres);
  assert.equal(k, -1, k < 0 ? '' : `octet ${k} changé (champ ${d.champs.find(c => k >= c.decalage && k < c.decalage + c.longueur)?.numero})`);
  // la même cellule, révélée : la trame la montre (champs 2, 3, 5 et 20)
  revele[i] = 1;
  const vue = octets(P);
  const lit = (p, j) => new (p.type === 'Float32' ? Float32Array : p.type === 'Uint8' ? Uint8Array : Int32Array)(vue.buffer, p.decalage, p.nombre)[j];
  assert.equal(lit(d.parties.proprio, i), 2, 'champ 3 : Azur sur une cellule révélée');
  assert.equal(lit(d.parties.cellules, 4 * i + F.CE_M), Math.fround(monde.m[i]), 'champ 2 : m d\'Azur sur une cellule révélée');
  // (l'arête vers le sud : la cellule choisie est un coin de la barre d'Azur, sans voisine d'Azur à l'est, et le champ 5
  // n'écrit que les arêtes entre deux cellules du même organisme)
  assert.equal(monde.proprio[i + monde.L], 2, 'la voisine du sud est d\'Azur');
  assert.equal(lit(d.parties.veines, 8 * i + F.VE_D + 1), 77, 'champ 5 : D d\'Azur sur une cellule révélée');
  assert.equal(lit(d.parties.territoire, i), 2, 'champ 20 : territoire sur une cellule révélée');
});

test('trame-j2 : le compte de cellules vivantes du champ 1 est celui du joueur et des cellules révélées', () => {
  const P = partieContact(), monde = mondeDe(P), revele = monde.organismes[1].revele;
  const t = octets(P);
  let n = monde.organismes[1].n;
  for (let id = 2; id < monde.organismes.length; id++) { const o = monde.organismes[id]; for (let a = 0; a < o.n; a++) n += revele[o.liste[a]]; }
  assert.equal(new Uint32Array(t.buffer, 0, 5)[F.EN_VIVANTES], n);
});

test('trame-j2 : un gisement sansTache n\'a pas de tache floue tant qu\'il n\'est pas révélé ; un gisement à 0 garde la sienne', () => {
  const P = creerPartie(eveil(), { graine: 1 }), monde = mondeDe(P);
  avancerPartie(P, 1);
  const t0 = prendreTrame(P); rendreTrame(P, t0.buffer);
  const G = monde.etat.gisements, Rv = monde.etat.gisementsReveles;
  const caches = []; for (let g = 1; g < G.length; g++) if ((Rv[g] & 1) === 0) caches.push(g);
  assert.ok(caches.length >= 2, 'Éveil a au moins deux gisements cachés au départ');
  const [a, b] = caches;
  // (les champs 7 et 8 portent le numéro du gisement dans le lieu, celui du monde − 1 : trame.md)
  const la = a - 1, lb = b - 1;
  assert.equal(monde.etatJ2.sansTache.length, G.length, 'un drapeau par gisement');
  assert.ok([...monde.etatJ2.sansTache].every(v => v === 0), 'sansTache vaut 0 par défaut');
  const d = F.disposition(monde.L, monde.H);
  const taches = v => { const t = new Int16Array(v.buffer, d.parties.taches.decalage, d.parties.taches.nombre), l = []; for (let r = 0; r < 32 && t[5 * r] !== F.VIDE; r++) l.push(t[5 * r]); return l; };
  const gisements = v => { const t = new Float32Array(v.buffer, d.parties.gisements.decalage, d.parties.gisements.nombre), l = []; for (let r = 0; r < 32 && t[7 * r] !== F.VIDE; r++) l.push(t[7 * r]); return l; };
  const v0 = octets(P);
  assert.ok(taches(v0).includes(la) && taches(v0).includes(lb), 'les deux ont leur tache');
  monde.etatJ2.sansTache[a] = 1;
  const v1 = octets(P);
  assert.ok(!taches(v1).includes(la), 'sansTache : pas de tache tant qu\'il n\'est pas révélé');
  assert.ok(taches(v1).includes(lb), 'un gisement à 0 garde sa tache');
  Rv[a] |= 1;
  const v2 = octets(P);
  assert.ok(gisements(v2).includes(la), 'une fois révélé, il s\'écrit au champ 7 comme les autres');
  assert.ok(!taches(v2).includes(la));
});

test('trame-j2 : les champs neufs sont écrits depuis l\'état déclaré', () => {
  const P = partieContact(), monde = mondeDe(P), d = F.disposition(monde.L, monde.H);
  const E = monde.etatJ2, o1 = monde.organismes[1];
  E.poussees[0].org = 1; E.poussees[0].coeur = 0; E.poussees[0].epingle = 2; E.poussees[0].reste = 12.5; E.poussees[0].fin = 777;
  E.mercis[1].org = 2; E.mercis[1].coeur = 0; E.mercis[1].fin = 900; E.mercis[1].attaquant = 1;
  E.cicatrices[0].x = 30; E.cicatrices[0].y = 10; E.cicatrices[0].rayon = 2; E.cicatrices[0].fin = 1200; E.cicatrices[0].actif = 1;
  E.pioche.etat = 1; E.pioche.focus = 3;
  E.observateur.points = 42; E.observateur.niveau = 2;
  o1.marques[0] = 3; o1.marques[7 + 6] = 1;
  const v = octets(P);
  const I = p => new Int32Array(v.buffer, p.decalage, p.nombre), R = p => new Float32Array(v.buffer, p.decalage, p.nombre);
  const so = I(d.parties.souches);
  assert.deepEqual([so[F.SO_NUMERO], so[F.SO_SOUCHE], so[F.SO_CELLULES]], [1, F.SOUCHE_JOUEUR, o1.n], 'champ 23 : la ligne du joueur');
  assert.equal(so[F.SO_ETAT] & F.SO_VIVANT, 1);
  assert.equal(so[F.SO_LARGEUR + F.SO_NUMERO] === 2 || so[F.SO_LARGEUR] === F.VIDE, true, 'champ 23 : ligne d\'Azur, vue ou vide');
  for (let r = monde.organismes.length - 1; r < 4; r++) assert.equal(so[r * F.SO_LARGEUR], F.VIDE, `champ 23 : ligne ${r} vide`);
  assert.deepEqual(Array.from(R(d.parties.poussees).subarray(0, 5)), [1, 0, 2, 12.5, 777], 'champ 27');
  const mc = I(d.parties.mercisCicatrices);
  assert.deepEqual(Array.from(mc.subarray(4, 8)), [2, 0, 900, 1], 'champ 28 : merci');
  assert.deepEqual(Array.from(mc.subarray(F.CI_PREMIERE * 4, F.CI_PREMIERE * 4 + 4)), [30, 10, 2, 1200], 'champ 28 : cicatrice');
  assert.equal(mc[0], F.VIDE, 'champ 28 : merci vide');
  const pi = I(d.parties.pioche);
  assert.deepEqual([pi[F.PI_ETAT], pi[F.PI_FOCUS]], [1, 3], 'champ 30');
  const ob = I(d.parties.observateur);
  assert.deepEqual([ob[F.OBS_POINTS], ob[F.OBS_NIVEAU]], [42, 2], 'champ 26');
  const ma = I(d.parties.marques);
  assert.deepEqual([ma[F.MA_LIEU], ma[F.MA_CAMPAGNE + 6]], [3, 1], 'champ 33');
  const pa = I(d.parties.pause);
  assert.equal(pa[F.PA_REPUBLIEE], 1, 'champ 31 : republiée');
  const ej = I(d.parties.epinglesJetons);
  for (let r = 0; r < 6; r++) assert.equal(ej[F.JJ_PREMIERE * 3 + 3 * r + F.JJ_ETAT] >= 0, true, 'champ 35 : jeton');
});

test('trame-j2 : champ 35, les épingles du joueur dans l\'ordre du champ 9, Morsure comprise', () => {
  const P = partieContact(0), monde = mondeDe(P), d = F.disposition(monde.L, monde.H);
  avancerPartie(P, 2);
  const v = octets(P);
  const ep = new Int32Array(v.buffer, d.parties.epingles.decalage, d.parties.epingles.nombre);
  const ej = new Int32Array(v.buffer, d.parties.epinglesJetons.decalage, d.parties.epinglesJetons.nombre);
  for (let r = 0; r < 6; r++) {
    assert.equal(ej[3 * r + F.EJ_NUMERO], ep[5 * r + F.EP_NUMERO], `épingle ${r} : numéro`);
    if (ep[5 * r] !== F.VIDE) assert.equal(ej[3 * r + F.EJ_TYPE], ep[5 * r + F.EP_TYPE], `épingle ${r} : type`);
  }
  assert.ok(ep[0] !== F.VIDE, 'l\'Appel du tic 0 de la scène contact est une épingle');
});

// ------------------------------------------------------------------- décision 77 (d) : champ 24 (Morsure) et champ 14 (cible)
const lieuJ2 = nom => JSON.parse(readFileSync(new URL(`../src/logique/lieux/${nom}.json`, import.meta.url), 'utf8'));

test('trame-j2, décision 77 (d) : l\'épingle de Morsure d\'une rivale s\'écrit au champ 24 sous le genre 4 (GENRES_INTENTION.morsure), pas sous son type brut 5', () => {
  const P = creerPartie(lieuJ2('contact'), { graine: 1 }), monde = mondeDe(P), d = F.disposition(monde.L, monde.H);
  avancerPartie(P, 2);
  const o1 = monde.organismes[1], azur = monde.organismes[2];
  let i = -1;
  for (let a = 0; a < monde.N && i < 0; a++) if (o1.revele[a] === 1 && monde.mur[a] === 0) i = a;
  assert.ok(i >= 0, 'une cellule révélée au joueur');
  const x = i % monde.L, y = (i / monde.L) | 0;
  azur.etat.intentions.push({ n: 9, x, y, type: 5, t0: monde.tic, cible: 1 });
  const v = octets(P);
  const ia = new Int32Array(v.buffer, d.parties.intentionsAutres.decalage, d.parties.intentionsAutres.nombre);
  let ligne = -1;
  for (let r = 0; r < F.IA_LIGNES; r++) if (ia[r * F.IA_LARGEUR + F.IA_ORG] === 2 && ia[r * F.IA_LARGEUR + F.IA_X] === x && ia[r * F.IA_LARGEUR + F.IA_Y] === y) ligne = r;
  assert.ok(ligne >= 0, 'la ligne de l\'épingle de Morsure d\'Azur');
  assert.equal(ia[ligne * F.IA_LARGEUR + F.IA_GENRE], F.GENRES_INTENTION.morsure);
});

test('trame-j2, décision 77 (d) : la cible du champ 14 vaut 1 000 pour les objectifs des types 2 à 5 (le progrès est en millièmes), objectif.n pour les flocons', () => {
  for (const [nom, type] of [['detour', 2], ['contact', 3], ['lampe', 4]]) {
    const P = creerPartie(lieuJ2(nom), { graine: 1 }), monde = mondeDe(P), d = F.disposition(monde.L, monde.H);
    avancerPartie(P, 2);
    const v = octets(P), ob = new Int32Array(v.buffer, d.parties.objectif.decalage, d.parties.objectif.nombre);
    assert.equal(ob[F.OB_ID], type, `${nom} : type`);
    assert.equal(ob[F.OB_CIBLE], 1000, `${nom} : cible`);
  }
  const l = lieuJ2('eveil'), P = creerPartie(l, { graine: 1 }), monde = mondeDe(P), d = F.disposition(monde.L, monde.H);
  avancerPartie(P, 2);
  const v = octets(P), ob = new Int32Array(v.buffer, d.parties.objectif.decalage, d.parties.objectif.nombre);
  assert.equal(ob[F.OB_ID], 1); assert.equal(ob[F.OB_CIBLE], l.objectif.n, 'Éveil : objectif.n');
});
