// La disposition de la trame (src/logique/trame-format.js) contre le § 3.5 du cahier du J1, ses codes contre le § 3.6, et
// docs/v2/trame.md (écrit par le lot A) relu contre elle dès qu'il existe.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import * as F from '../src/logique/trame-format.js';
import { TYPES } from '../src/logique/structures/types.js';
import { DEBORDEMENTS as DEBORDEMENTS_STRUCTURES } from '../src/logique/structures/etat.js';

// Extrait du tableau du § 3.5 : numéro, champ, puis les colonnes Type, Taille (octets) et Décalage, telles qu'écrites.
// refondu au lot U1a du J3 (U1-3, décision 125 b : OB_GISEMENT et OB_ETAPE au champ 14, deux Int32 de plus, les champs 15 à 46 décalés de 8 octets ; la trame fait 78·N + 17 432 octets) : les lignes 14 à 19 portent l'errata de la décision ; forme d'avant, telle qu'écrite au § 3.5 du J1 : « | 14 | Objectif | Int32 × 4 | 16 | 1 740 + 55N | », « | 15 | Structures visibles | Int32 × 5 | 1 280 | 1 756 + 55N | », « | 16 | Tronçons épais | Float32 × 6 | 6 144 | 3 036 + 55N | », « | 17 | Événements du tic | Int32 × 4 | 512 | 9 180 + 55N | », « | 18 | Lignes du bilan | Float32 × 24 | 96 | 9 692 + 55N | », « | 19 | Concentration | Float32 | 4·N | 9 788 + 55N | »
const TABLEAU_35 = `
| 1 | En-tête | Uint32 × 5 | 20 | 0 |
| 2 | Cellules | Float32 × 4 | 16·N | 20 |
| 3 | Propriétaire | Uint8 | N | 20 + 16N |
| 4 | Structure par cellule | Uint8 | N | 20 + 17N |
| 5 | Veines | Float32 × 8 | 32·N | 20 + 18N |
| 6 | Pénombre | Uint8 ; Float32 | 5·N | 20 + 50N |
| 7 | Gisements révélés | Float32 × 7 | 896 | 20 + 55N |
| 8 | Taches floues | Int16 × 5 | 320 | 916 + 55N |
| 9 | Épingles | Int32 × 5 | 120 | 1 236 + 55N |
| 10 | Jetons | Int32 × 25 | 100 | 1 356 + 55N |
| 11 | Cœurs | Float32 × 12 | 192 | 1 456 + 55N |
| 12 | Bilan du pouls | Float32 × 21 | 84 | 1 648 + 55N |
| 13 | Délié | Int32 ; Float32 | 8 | 1 732 + 55N |
| 14 | Objectif | Int32 × 6 | 24 | 1 740 + 55N |
| 15 | Structures visibles | Int32 × 5 | 1 280 | 1 764 + 55N |
| 16 | Tronçons épais | Float32 × 6 | 6 144 | 3 044 + 55N |
| 17 | Événements du tic | Int32 × 4 | 512 | 9 188 + 55N |
| 18 | Lignes du bilan | Float32 × 24 | 96 | 9 700 + 55N |
| 19 | Concentration | Float32 | 4·N | 9 796 + 55N |
`;

// « 20 + 16N », « 16·N », « 1 236 + 55N », « N » → [a, b], pour a + b·N.
function expression(texte) {
  const t = texte.replace(/[\s   ]/g, '');
  let a = 0, b = 0;
  for (const terme of t.split('+')) {
    const m = /^(\d*)[·*×]?N$/.exec(terme);
    if (m) b += m[1] === '' ? 1 : Number(m[1]);
    else if (/^\d+$/.test(terme)) a += Number(terme);
    else throw new Error(`expression illisible : « ${texte} »`);
  }
  return [a, b];
}

// Les lignes d'un tableau Markdown dont la première cellule est un numéro de champ : le numéro, le champ (2e cellule) et
// les trois dernières cellules (Type, Taille, Décalage). Le tableau du § 3.5 a une colonne de plus (le contenu), que cette
// lecture saute.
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

// Compare la disposition d'une maille W × H aux lignes lues, champ par champ.
// Refondu au J2 (cahier du jalon 2, § 3.5 ; § 8, test d'une règle retirée) : au J1, le tableau et la disposition avaient
// 19 champs et la trame finissait avec le champ 19 ; au J2, les 19 champs du J1 gardent leurs décalages, les champs 20 à
// 35 les suivent (tests/trame-j2.test.mjs), et la trame finit avec le champ 35. `lignes` : les 19 champs du J1 (le
// tableau du § 3.5 du J1) ou les 35 (docs/v2/trame.md).
// Refondu au lot C2 du J3 (J3-19, décision 70 c : les champs 36 à 38 de l'acte II, cahier du jalon 3, partie 1 § 5.4) :
// la disposition a 38 champs et la trame finit avec le champ 38 ; docs/v2/trame.md porte les 38. Forme d'avant :
// « assert.ok(n === 19 || n === 35, `le tableau a 19 champs (J1) ou 35 (J2), pas ${n}`) ; assert.equal(d.champs.length,
// 35) » et, pour 35 lignes, « assert.equal(fin, d.taille, `… : la trame finit avec le champ 35`) » ; 35 lignes finissent
// désormais à 63·N + 13 812, où commence le champ 36.
function comparer(lignes, W, H, titres) {
  const d = F.disposition(W, H), N = W * H, n = lignes.length;
  // refondu à la tâche I2 du J3 (décisions 85 d et 89 b : les champs 39 à 45 suivent le champ 38, la trame fait 78·N + 17 412 octets ; les essais de taille refondus une fois) ; forme d'avant : « assert.ok(n === 19 || n === 35 || n === 38, …) ; assert.equal(d.champs.length, 38) » et,
  // pour 38 lignes, « assert.equal(fin, d.taille, `… : la trame finit avec le champ 38`) » ; 38 lignes finissent
  // désormais à 76·N + 14 964, où commence le champ 39
  // refondu à la tâche I2b du J3 (décision 92 e : le champ 46, autodigestion, suit le champ 45 ; la trame fait 78·N + 17 424 octets ; les essais de taille refondus une fois) ; forme d'avant : « assert.ok(n === 19 || n === 35 || n === 38 || n === 45, …) ; assert.equal(d.champs.length, 45) » et, pour
  // 45 lignes, « assert.equal(fin, d.taille, `… : la trame finit avec le champ 45`) » ; 45 lignes finissent désormais à
  // 78·N + 17 412, où commence le champ 46
  // refondu au lot V1 du J3 (décision 148 b : le champ 47, « Voies de la rivale », Int32 × 4, suit le champ 46 ; la trame fait 78·N + 17 448 octets) ; forme d'avant : « assert.ok(n === 19 || n === 35 || n === 38 || n === 45 || n === 46, `le tableau a 19 champs (J1), 35 (J2), 38 (acte II, partie 1), 45 ou 46 (acte II), pas ${n}`); »
  // refondu au lot S1-1a (docs/v2/s1/SPEC.md § 3.1 : le champ 50, « Ordres et routes », Int32 × 6 × 17, suit le champ 47, 48 et 49 réservés ; la trame fait 78·N + 17 856 octets) ; forme d'avant : « assert.ok(n === 19 || n === 35 || n === 38 || n === 45 || n === 46 || n === 47, `le tableau a 19 champs (J1), 35 (J2), 38 (acte II, partie 1), 45, 46 ou 47 (acte II), pas ${n}`); »
  // refondu au lot S1-1c (docs/v2/s1/SPEC.md § 2.11, § 2.17 et § 3.1 : les champs 48, « Échéances », Int32 × 6 × 8, et 49, « Budget du pouls », Float32 × 8, suivent le champ 50 ; la trame fait 78·N + 18 080 octets) ; forme d'avant : « assert.ok(n === 19 || n === 35 || n === 38 || n === 45 || n === 46 || n === 47 || n === 48, `le tableau a 19 champs (J1), 35 (J2), 38 (acte II, partie 1), 45, 46 ou 47 (acte II), 48 (S1), pas ${n}`); »
  // refondu à la décision 162 (e) (cahier du J3, § 0.44 : le champ 51, « Vivres de la rivale », Int32 × 6, suit le champ 49 ; la trame fait 78·N + 18 104 octets) ; forme d'avant : « assert.ok(n === 19 || n === 35 || n === 38 || n === 45 || n === 46 || n === 47 || n === 48 || n === 50, `le tableau a 19 champs (J1), 35 (J2), 38 (acte II, partie 1), 45, 46 ou 47 (acte II), 48 ou 50 (S1), pas ${n}`); »
  // refondu à la décision 172 (c) (cahier du J3, § 0.54 : les champs 52, « Chemins des cœurs », Int32 × 9 × 4, et 53, « Portée de la Lame », Uint8 × N, suivent le champ 51 ; la trame fait 79·N + 18 248 octets) ; forme d'avant : « assert.ok(n === 19 || n === 35 || n === 38 || n === 45 || n === 46 || n === 47 || n === 48 || n === 50 || n === 51, `le tableau a 19 champs (J1), 35 (J2), 38 (acte II, partie 1), 45, 46 ou 47 (acte II), 48, 50 ou 51 (S1), pas ${n}`); »
  // refondu à la décision 194 (b et d) (cahier du J3, § 0.76 : le champ 54, « Coups du joueur sur la rivale », Int32 × 9, suit le champ 53 ; le champ 55, « Comptes du gain », Float32 × 44, le suit ; puis à la décision 182 (c), § 0.64 : le champ 56, « Chemins de la Poussée », Int32 × 30 × 2, suit le champ 55 ; la trame fait 79·N + 18 700 octets) ; forme d'avant : « assert.ok(n === 19 || n === 35 || n === 38 || n === 45 || n === 46 || n === 47 || n === 48 || n === 50 || n === 51 || n === 53, `le tableau a 19 champs (J1), 35 (J2), 38 (acte II, partie 1), 45, 46 ou 47 (acte II), 48, 50, 51 ou 53 (S1), pas ${n}`); »
  // refondu à la décision 203 (d) (cahier du J3, § 0.85 : le champ 58, « Seconds cœurs et cœur pressé », Int32 8 × 8 puis × 6, suit le champ 56 ; la trame fait 79·N + 18 980 octets) ; forme d'avant : « n === 53 || n === 56, `… 53 ou 56 (S1)…` »
  // refondu à la décision 199 (b) (cahier du J3, § 0.81 : le champ 59, « Passages des Appels », Int32 × 18 × 6, suit le champ 56 ; la trame fait 79·N + 19 132 octets) ; forme d'avant : « assert.ok(n === 19 || n === 35 || n === 38 || n === 45 || n === 46 || n === 47 || n === 48 || n === 50 || n === 51 || n === 53 || n === 56, `le tableau a 19 champs (J1), 35 (J2), 38 (acte II, partie 1), 45, 46 ou 47 (acte II), 48, 50, 51, 53 ou 56 (S1), pas ${n}`); »
  // à la quatrième réunion (T2b-5 et T2b-1c), les deux ensemble : 58, puis 59, 79·N + 19 412 octets
  // à la réunion de T3-1 (décision 230 a : le champ 60, trajets) et de T2b-10 (décisions 218 et 224 d), les champs 57 et 61 suivent le champ 60 : 61 champs, 80·N + 20 208 octets
  // à la décision 266 (c) (lot T2b-22), le champ 63 suit le champ 61 : 62 champs, 80·N + 20 328 octets
  assert.ok(n === 19 || n === 35 || n === 38 || n === 45 || n === 46 || n === 47 || n === 48 || n === 50 || n === 51 || n === 53 || n === 56 || n === 57 || n === 58 || n === 59 || n === 60 || n === 61 || n === 62, `le tableau a 19 champs (J1), 35 (J2), 38 (acte II, partie 1), 45, 46 ou 47 (acte II), 48, 50, 51, 53, 56, 57, 58, 59, 60, 61 ou 62 (S1), pas ${n}`);
  // refondu au lot V1 du J3 (décision 148 b : le champ 47, « Voies de la rivale », Int32 × 4, suit le champ 46 ; la trame fait 78·N + 17 448 octets) ; forme d'avant : « assert.equal(d.champs.length, 46); »
  // refondu au lot S1-1a (docs/v2/s1/SPEC.md § 3.1 : le champ 50, « Ordres et routes », Int32 × 6 × 17, suit le champ 47, 48 et 49 réservés ; la trame fait 78·N + 17 856 octets) ; forme d'avant : « assert.equal(d.champs.length, 47); »
  // refondu au lot S1-1c (docs/v2/s1/SPEC.md § 2.11, § 2.17 et § 3.1 : les champs 48, « Échéances », Int32 × 6 × 8, et 49, « Budget du pouls », Float32 × 8, suivent le champ 50 ; la trame fait 78·N + 18 080 octets) ; forme d'avant : « assert.equal(d.champs.length, 48); »
  // refondu à la décision 162 (e) (cahier du J3, § 0.44 : le champ 51, « Vivres de la rivale », Int32 × 6, suit le champ 49 ; la trame fait 78·N + 18 104 octets) ; forme d'avant : « assert.equal(d.champs.length, 50); »
  // refondu à la décision 172 (c) (cahier du J3, § 0.54 : les champs 52, « Chemins des cœurs », Int32 × 9 × 4, et 53, « Portée de la Lame », Uint8 × N, suivent le champ 51 ; la trame fait 79·N + 18 248 octets) ; forme d'avant : « assert.equal(d.champs.length, 51); »
  // refondu à la décision 194 (b et d) (cahier du J3, § 0.76 : le champ 54, « Coups du joueur sur la rivale », Int32 × 9, suit le champ 53 ; le champ 55, « Comptes du gain », Float32 × 44, le suit ; puis à la décision 182 (c), § 0.64 : le champ 56, « Chemins de la Poussée », Int32 × 30 × 2, suit le champ 55 ; la trame fait 79·N + 18 700 octets) ; forme d'avant : « assert.equal(d.champs.length, 53); »
  // refondu à la décision 203 (d) (cahier du J3, § 0.85 : le champ 58, « Seconds cœurs et cœur pressé », Int32 8 × 8 puis × 6, suit le champ 56 ; la trame fait 79·N + 18 980 octets) ; forme d'avant : « champs.length, 56 »
  // refondu à la décision 199 (b) (cahier du J3, § 0.81 : le champ 59, « Passages des Appels », Int32 × 18 × 6, suit le champ 56 ; la trame fait 79·N + 19 132 octets) ; forme d'avant : « assert.equal(d.champs.length, 56); »
  // à la quatrième réunion (T2b-5 et T2b-1c), les deux ensemble : 58, puis 59, 79·N + 19 412 octets
  // à la réunion de T3-1 (décision 230 a : le champ 60, trajets) et de T2b-10 (décisions 218 et 224 d), les champs 57 et 61 suivent le champ 60 : 61 champs, 80·N + 20 208 octets
  // à la décision 266 (c) (lot T2b-22), le champ 63 suit le champ 61 : 62 champs, 80·N + 20 328 octets
  assert.equal(d.champs.length, 62);
  let fin = 0;
  for (let k = 0; k < n; k++) {
    const l = lignes[k], c = d.champs[k], nom = `champ ${k + 1} (${l.champ}), maille ${W} × ${H}`;
    // refondu au lot S1-1a (docs/v2/s1/SPEC.md § 3.1 : le champ 50, « Ordres et routes », Int32 × 6 × 17, suit le champ 47, 48 et 49 réservés ; la trame fait 78·N + 17 856 octets) ; forme d'avant : « assert.equal(l.numero, k + 1, `${nom} : numéro`); »
    // refondu au lot S1-1c (docs/v2/s1/SPEC.md § 2.11, § 2.17 et § 3.1 : les champs 48, « Échéances », Int32 × 6 × 8, et 49, « Budget du pouls », Float32 × 8, suivent le champ 50 ; la trame fait 78·N + 18 080 octets) ; forme d'avant : « assert.equal(l.numero, k < 47 ? k + 1 : 50, `${nom} : numéro`); »
    // refondu à la décision 162 (e) (cahier du J3, § 0.44 : le champ 51, « Vivres de la rivale », Int32 × 6, suit le champ 49 ; la trame fait 78·N + 18 104 octets) ; forme d'avant : « assert.equal(l.numero, k < 47 ? k + 1 : [50, 48, 49][k - 47], `${nom} : numéro`); »
    // refondu à la décision 172 (c) (cahier du J3, § 0.54 : les champs 52, « Chemins des cœurs », Int32 × 9 × 4, et 53, « Portée de la Lame », Uint8 × N, suivent le champ 51 ; la trame fait 79·N + 18 248 octets) ; forme d'avant : « assert.equal(l.numero, k < 47 ? k + 1 : [50, 48, 49, 51][k - 47], `${nom} : numéro`); »
    // refondu à la décision 194 (b et d) (cahier du J3, § 0.76 : le champ 54, « Coups du joueur sur la rivale », Int32 × 9, suit le champ 53 ; le champ 55, « Comptes du gain », Float32 × 44, le suit ; puis à la décision 182 (c), § 0.64 : le champ 56, « Chemins de la Poussée », Int32 × 30 × 2, suit le champ 55 ; la trame fait 79·N + 18 700 octets) ; forme d'avant : « assert.equal(l.numero, k < 47 ? k + 1 : [50, 48, 49, 51, 52, 53][k - 47], `${nom} : numéro`); »
    // refondu à la décision 203 (d) (cahier du J3, § 0.85 : le champ 58, « Seconds cœurs et cœur pressé », Int32 8 × 8 puis × 6, suit le champ 56 ; la trame fait 79·N + 18 980 octets) ; forme d'avant : « 54, 55, 56] »
    // refondu à la décision 199 (b) (cahier du J3, § 0.81 : le champ 59, « Passages des Appels », Int32 × 18 × 6, suit le champ 56 ; la trame fait 79·N + 19 132 octets) ; forme d'avant : « assert.equal(l.numero, k < 47 ? k + 1 : [50, 48, 49, 51, 52, 53, 54, 55, 56][k - 47], `${nom} : numéro`); »
    // à la quatrième réunion (T2b-5 et T2b-1c), les deux ensemble : 58, puis 59, 79·N + 19 412 octets
    // à la réunion de T3-1 (décision 230 a : le champ 60, trajets) et de T2b-10 (décisions 218 et 224 d), les champs 57 et 61 suivent le champ 60 : 61 champs, 80·N + 20 208 octets
    // à la décision 266 (c) (lot T2b-22), le champ 63 suit le champ 61 : 62 champs, 80·N + 20 328 octets
    assert.equal(l.numero, k < 47 ? k + 1 : [50, 48, 49, 51, 52, 53, 54, 55, 56, 58, 59, 60, 57, 61, 63][k - 47], `${nom} : numéro`);
    // refondu au lot S1-1a (docs/v2/s1/SPEC.md § 3.1 : le champ 50, « Ordres et routes », Int32 × 6 × 17, suit le champ 47, 48 et 49 réservés ; la trame fait 78·N + 17 856 octets) ; forme d'avant : « assert.equal(c.numero, k + 1, `${nom} : numéro`); »
    // refondu au lot S1-1c (docs/v2/s1/SPEC.md § 2.11, § 2.17 et § 3.1 : les champs 48, « Échéances », Int32 × 6 × 8, et 49, « Budget du pouls », Float32 × 8, suivent le champ 50 ; la trame fait 78·N + 18 080 octets) ; forme d'avant : « assert.equal(c.numero, k < 47 ? k + 1 : 50, `${nom} : numéro`); »
    // refondu à la décision 162 (e) (cahier du J3, § 0.44 : le champ 51, « Vivres de la rivale », Int32 × 6, suit le champ 49 ; la trame fait 78·N + 18 104 octets) ; forme d'avant : « assert.equal(c.numero, k < 47 ? k + 1 : [50, 48, 49][k - 47], `${nom} : numéro`); »
    // refondu à la décision 172 (c) (cahier du J3, § 0.54 : les champs 52, « Chemins des cœurs », Int32 × 9 × 4, et 53, « Portée de la Lame », Uint8 × N, suivent le champ 51 ; la trame fait 79·N + 18 248 octets) ; forme d'avant : « assert.equal(c.numero, k < 47 ? k + 1 : [50, 48, 49, 51][k - 47], `${nom} : numéro`); »
    // refondu à la décision 194 (b et d) (cahier du J3, § 0.76 : le champ 54, « Coups du joueur sur la rivale », Int32 × 9, suit le champ 53 ; le champ 55, « Comptes du gain », Float32 × 44, le suit ; puis à la décision 182 (c), § 0.64 : le champ 56, « Chemins de la Poussée », Int32 × 30 × 2, suit le champ 55 ; la trame fait 79·N + 18 700 octets) ; forme d'avant : « assert.equal(c.numero, k < 47 ? k + 1 : [50, 48, 49, 51, 52, 53][k - 47], `${nom} : numéro`); »
    // refondu à la décision 203 (d) (cahier du J3, § 0.85 : le champ 58, « Seconds cœurs et cœur pressé », Int32 8 × 8 puis × 6, suit le champ 56 ; la trame fait 79·N + 18 980 octets) ; forme d'avant : « 54, 55, 56] »
    // refondu à la décision 199 (b) (cahier du J3, § 0.81 : le champ 59, « Passages des Appels », Int32 × 18 × 6, suit le champ 56 ; la trame fait 79·N + 19 132 octets) ; forme d'avant : « assert.equal(c.numero, k < 47 ? k + 1 : [50, 48, 49, 51, 52, 53, 54, 55, 56][k - 47], `${nom} : numéro`); »
    // à la quatrième réunion (T2b-5 et T2b-1c), les deux ensemble : 58, puis 59, 79·N + 19 412 octets
    // à la réunion de T3-1 (décision 230 a : le champ 60, trajets) et de T2b-10 (décisions 218 et 224 d), les champs 57 et 61 suivent le champ 60 : 61 champs, 80·N + 20 208 octets
    // à la décision 266 (c) (lot T2b-22), le champ 63 suit le champ 61 : 62 champs, 80·N + 20 328 octets
    assert.equal(c.numero, k < 47 ? k + 1 : [50, 48, 49, 51, 52, 53, 54, 55, 56, 58, 59, 60, 57, 61, 63][k - 47], `${nom} : numéro`);
    if (titres) assert.equal(c.titre, l.champ, `${nom} : titre`);
    assert.equal(c.decalage, l.decalage[0] + l.decalage[1] * N, `${nom} : décalage`);
    assert.equal(c.longueur, l.taille[0] + l.taille[1] * N, `${nom} : taille`);
    assert.equal(c.decalage, fin, `${nom} : les champs se suivent sans remplissage`);
    assert.deepEqual(c.parties.map(p => p.type), l.types, `${nom} : types`);
    let p0 = c.decalage;
    for (const p of c.parties) {
      assert.equal(p.decalage, p0, `${nom}, partie ${p.nom} : les parties se suivent`);
      assert.equal(p.octets, p.nombre * OCTETS[p.type], `${nom}, partie ${p.nom} : octets`);
      assert.equal(p.nombre, p.lignes * p.largeur, `${nom}, partie ${p.nom} : nombre`);
      assert.equal(p.decalage % 4, 0, `${nom}, partie ${p.nom} : décalage multiple de 4`);
      assert.equal(d.parties[p.nom], p, `${nom}, partie ${p.nom} : rangée sous son nom`);
      p0 += p.octets;
    }
    assert.equal(p0, c.decalage + c.longueur, `${nom} : les parties remplissent le champ`);
    fin = c.decalage + c.longueur;
  }
  // refondu au lot U1a du J3 (U1-3, décision 125 b : OB_GISEMENT et OB_ETAPE au champ 14, deux Int32 de plus, les champs 15 à 46 décalés de 8 octets ; la trame fait 78·N + 17 432 octets) ; forme d'avant : « if (n === 19) assert.equal(fin, 9788 + 59 * N, `maille ${W} × ${H} : les 19 champs du J1 finissent à 59·N + 9 788, où commence le champ 20`); »
  if (n === 19) assert.equal(fin, 9796 + 59 * N, `maille ${W} × ${H} : les 19 champs du J1 finissent à 59·N + 9 796, où commence le champ 20`);
  // refondu au lot U1a du J3 (U1-3, décision 125 b : OB_GISEMENT et OB_ETAPE au champ 14, deux Int32 de plus, les champs 15 à 46 décalés de 8 octets ; la trame fait 78·N + 17 432 octets) ; forme d'avant : « else if (n === 35) assert.equal(fin, 13812 + 63 * N, `maille ${W} × ${H} : les 35 champs du J2 finissent à 63·N + 13 812, où commence le champ 36`); »
  else if (n === 35) assert.equal(fin, 13820 + 63 * N, `maille ${W} × ${H} : les 35 champs du J2 finissent à 63·N + 13 820, où commence le champ 36`);
  // refondu au lot U1a du J3 (U1-3, décision 125 b : OB_GISEMENT et OB_ETAPE au champ 14, deux Int32 de plus, les champs 15 à 46 décalés de 8 octets ; la trame fait 78·N + 17 432 octets) ; forme d'avant : « else if (n === 38) assert.equal(fin, 14964 + 76 * N, `maille ${W} × ${H} : les 38 champs finissent à 76·N + 14 964, où commence le champ 39`); »
  else if (n === 38) assert.equal(fin, 14972 + 76 * N, `maille ${W} × ${H} : les 38 champs finissent à 76·N + 14 972, où commence le champ 39`);
  // refondu au lot U1a du J3 (U1-3, décision 125 b : OB_GISEMENT et OB_ETAPE au champ 14, deux Int32 de plus, les champs 15 à 46 décalés de 8 octets ; la trame fait 78·N + 17 432 octets) ; forme d'avant : « else if (n === 45) assert.equal(fin, 17412 + 78 * N, `maille ${W} × ${H} : les 45 champs finissent à 78·N + 17 412, où commence le champ 46`); »
  else if (n === 45) assert.equal(fin, 17420 + 78 * N, `maille ${W} × ${H} : les 45 champs finissent à 78·N + 17 420, où commence le champ 46`);
  // refondu au lot V1 du J3 (décision 148 b : le champ 47, « Voies de la rivale », Int32 × 4, suit le champ 46 ; la trame fait 78·N + 17 448 octets) ; forme d'avant : « else assert.equal(fin, d.taille, `maille ${W} × ${H} : la trame finit avec le champ 46`); »
  else if (n === 46) assert.equal(fin, 17432 + 78 * N, `maille ${W} × ${H} : les 46 champs finissent à 78·N + 17 432, où commence le champ 47`);
  // refondu au lot S1-1a (docs/v2/s1/SPEC.md § 3.1 : le champ 50, « Ordres et routes », Int32 × 6 × 17, suit le champ 47, 48 et 49 réservés ; la trame fait 78·N + 17 856 octets) ; forme d'avant : « else assert.equal(fin, d.taille, `maille ${W} × ${H} : la trame finit avec le champ 47`); »
  else if (n === 47) assert.equal(fin, 17448 + 78 * N, `maille ${W} × ${H} : les 47 champs finissent à 78·N + 17 448, où commence le champ 50`);
  // refondu au lot S1-1c (docs/v2/s1/SPEC.md § 2.11, § 2.17 et § 3.1 : les champs 48, « Échéances », Int32 × 6 × 8, et 49, « Budget du pouls », Float32 × 8, suivent le champ 50 ; la trame fait 78·N + 18 080 octets) ; forme d'avant : « else assert.equal(fin, d.taille, `maille ${W} × ${H} : la trame finit avec le champ 50`); »
  else if (n === 48) assert.equal(fin, 17856 + 78 * N, `maille ${W} × ${H} : le champ 50 finit à 78·N + 17 856, où commence le champ 48`);
  // refondu à la décision 162 (e) (cahier du J3, § 0.44 : le champ 51, « Vivres de la rivale », Int32 × 6, suit le champ 49 ; la trame fait 78·N + 18 104 octets) ; forme d'avant : « else assert.equal(fin, d.taille, `maille ${W} × ${H} : la trame finit avec le champ 49`); »
  else if (n === 50) assert.equal(fin, 18080 + 78 * N, `maille ${W} × ${H} : le champ 49 finit à 78·N + 18 080, où commence le champ 51`);
  // refondu à la décision 172 (c) (cahier du J3, § 0.54 : les champs 52, « Chemins des cœurs », Int32 × 9 × 4, et 53, « Portée de la Lame », Uint8 × N, suivent le champ 51 ; la trame fait 79·N + 18 248 octets) ; forme d'avant : « else assert.equal(fin, d.taille, `maille ${W} × ${H} : la trame finit avec le champ 51`); »
  else if (n === 51) assert.equal(fin, 18104 + 78 * N, `maille ${W} × ${H} : le champ 51 finit à 78·N + 18 104, où commence le champ 52`);
  // refondu à la décision 194 (b et d) (cahier du J3, § 0.76 : le champ 54, « Coups du joueur sur la rivale », Int32 × 9, suit le champ 53 ; le champ 55, « Comptes du gain », Float32 × 44, le suit ; puis à la décision 182 (c), § 0.64 : le champ 56, « Chemins de la Poussée », Int32 × 30 × 2, suit le champ 55 ; la trame fait 79·N + 18 700 octets) ; forme d'avant : « else assert.equal(fin, d.taille, `maille ${W} × ${H} : la trame finit avec le champ 53`); »
  else if (n === 53) assert.equal(fin, 18248 + 79 * N, `maille ${W} × ${H} : le champ 53 finit à 79·N + 18 248, où commence le champ 54`);
  // refondu à la décision 203 (d) (cahier du J3, § 0.85 : le champ 58, « Seconds cœurs et cœur pressé », Int32 8 × 8 puis × 6, suit le champ 56 ; la trame fait 79·N + 18 980 octets) ; forme d'avant : « else assert.equal(fin, d.taille, `maille ${W} × ${H} : la trame finit avec le champ 56`); »
  // refondu à la décision 199 (b) (cahier du J3, § 0.81 : le champ 59, « Passages des Appels », Int32 × 18 × 6, suit le champ 56 ; la trame fait 79·N + 19 132 octets) ; forme d'avant : « else assert.equal(fin, d.taille, `maille ${W} × ${H} : la trame finit avec le champ 56`); »
  // à la quatrième réunion (T2b-5 et T2b-1c), les deux ensemble : 58, puis 59, 79·N + 19 412 octets ; (décision 230 a, lot T3-1) le champ 60, 79·N + 20 012 octets
  else if (n === 56) assert.equal(fin, 18700 + 79 * N, `maille ${W} × ${H} : le champ 56 finit à 79·N + 18 700, où commence le champ 58`);
  else if (n === 57) assert.equal(fin, 18980 + 79 * N, `maille ${W} × ${H} : le champ 58 finit à 79·N + 18 980, où commence le champ 59`);
  // à la réunion de T3-1 (décision 230 a : le champ 60, trajets) et de T2b-10 (décisions 218 et 224 d), les champs 57 et 61 suivent le champ 60 : 61 champs, 80·N + 20 208 octets
  // à la décision 266 (c) (lot T2b-22), le champ 63 suit le champ 61 : 62 champs, 80·N + 20 328 octets
  else if (n === 58) assert.equal(fin, 19412 + 79 * N, `maille ${W} × ${H} : le champ 59 finit à 79·N + 19 412, où commence le champ 60`);
  else if (n === 59) assert.equal(fin, 20012 + 79 * N, `maille ${W} × ${H} : le champ 60 finit à 79·N + 20 012, où commence le champ 57`);
  else if (n === 60) assert.equal(fin, 20112 + 80 * N, `maille ${W} × ${H} : le champ 57 finit à 80·N + 20 112, où commence le champ 61`);
  else if (n === 61) assert.equal(fin, 20208 + 80 * N, `maille ${W} × ${H} : le champ 61 finit à 80·N + 20 208, où commence le champ 63`);
  else assert.equal(fin, d.taille, `maille ${W} × ${H} : la trame finit avec le champ 63`);
}

const MAILLES = [[2, 2], [4, 6], [104, 104], [120, 90], [118, 118], [2, 1000], [1000, 2]];

// Refondu au J2 : au J1, 59·N + 9 788 octets et 647 932 à Éveil ; au J2 (cahier du jalon 2, § 3.5), 63·N + 13 812 octets
// et 695 220 à Éveil, les 19 champs du J1 gardant leurs décalages.
test('trame-format : la disposition reproduit les décalages, tailles et types du § 3.5 (J1 : 19 champs gardés ; J2 : 63·N + 13 812 octets)', () => {
  const lignes = lireTableau(TABLEAU_35);
  for (const [W, H] of MAILLES) {
    comparer(lignes, W, H, true);
    const d = F.disposition(W, H), N = W * H;
    assert.equal(d.W, W); assert.equal(d.H, H); assert.equal(d.N, N);
    // refondu au lot C2 du J3 (J3-19, décision 70 c : les six essais de taille refondus une fois) : les 35 champs du J2
    // gardent leurs 63·N + 13 812 octets, où commence le champ 36 ; la trame fait 76·N + 14 580 octets avec les champs 36
    // à 38. Forme d'avant : « assert.equal(d.taille, 63 * N + 13812, …) » et « assert.equal(F.tailleTrame(104, 104),
    // 695220, 'Éveil : 695 220 octets') »
    // refondu au lot U1a du J3 (U1-3, décision 125 b : OB_GISEMENT et OB_ETAPE au champ 14, deux Int32 de plus, les champs 15 à 46 décalés de 8 octets ; la trame fait 78·N + 17 432 octets) ; forme d'avant : « assert.equal(d.champs[35].decalage, 63 * N + 13812, `maille ${W} × ${H} : les champs du J2 font 63·N + 13 812 octets`); »
    assert.equal(d.champs[35].decalage, 63 * N + 13820, `maille ${W} × ${H} : les champs du J2 font 63·N + 13 820 octets`);
    // refondu à la tâche I1b du J3 (décision 82 d : le champ 38 gagne les colonnes RE_EQ_0 à RE_EQ_2, 32 × 9 Float32, 1 152 octets ; les essais de taille refondus une fois) ; forme d'avant : « assert.equal(d.taille, 76 * N + 14580, `maille … : 76·N + 14 580 octets`) »
    // refondu à la tâche I2 du J3 (décisions 85 d et 89 b : les champs 39 à 45 suivent le champ 38, la trame fait 78·N + 17 412 octets ; les essais de taille refondus une fois) ; forme d'avant : « assert.equal(d.taille, 76 * N + 14964, `maille … : 76·N + 14 964 octets`) »
    // refondu au lot U1a du J3 (U1-3, décision 125 b : OB_GISEMENT et OB_ETAPE au champ 14, deux Int32 de plus, les champs 15 à 46 décalés de 8 octets ; la trame fait 78·N + 17 432 octets) ; forme d'avant : « assert.equal(d.champs[38].decalage, 76 * N + 14964, `maille ${W} × ${H} : le champ 39 commence à 76·N + 14 964 (85 d)`); »
    assert.equal(d.champs[38].decalage, 76 * N + 14972, `maille ${W} × ${H} : le champ 39 commence à 76·N + 14 972 (85 d)`);
    // refondu à la tâche I2b du J3 (décision 92 e : le champ 46, autodigestion, suit le champ 45 ; la trame fait 78·N + 17 424 octets ; les essais de taille refondus une fois) ; forme d'avant : « assert.equal(d.taille, 78 * N + 17412, `maille … : 78·N + 17 412 octets`) »
    // refondu au lot U1a du J3 (U1-3, décision 125 b : OB_GISEMENT et OB_ETAPE au champ 14, deux Int32 de plus, les champs 15 à 46 décalés de 8 octets ; la trame fait 78·N + 17 432 octets) ; forme d'avant : « assert.equal(d.champs[45].decalage, 78 * N + 17412, `maille ${W} × ${H} : le champ 46 commence à 78·N + 17 412 (92 e)`); »
    assert.equal(d.champs[45].decalage, 78 * N + 17420, `maille ${W} × ${H} : le champ 46 commence à 78·N + 17 420 (92 e)`);
    // refondu au lot U1a du J3 (U1-3, décision 125 b : OB_GISEMENT et OB_ETAPE au champ 14, deux Int32 de plus, les champs 15 à 46 décalés de 8 octets ; la trame fait 78·N + 17 432 octets) ; forme d'avant : « assert.equal(d.taille, 78 * N + 17424, `maille ${W} × ${H} : 78·N + 17 424 octets`); »
    // refondu au lot V1 du J3 (décision 148 b : le champ 47, « Voies de la rivale », Int32 × 4, suit le champ 46 ; la trame fait 78·N + 17 448 octets) ; forme d'avant : « assert.equal(d.taille, 78 * N + 17432, `maille ${W} × ${H} : 78·N + 17 432 octets`); »
    // refondu au lot S1-1a (docs/v2/s1/SPEC.md § 3.1 : le champ 50, « Ordres et routes », Int32 × 6 × 17, suit le champ 47, 48 et 49 réservés ; la trame fait 78·N + 17 856 octets) ; forme d'avant : « assert.equal(d.taille, 78 * N + 17448, `maille ${W} × ${H} : 78·N + 17 448 octets`); »
    // refondu au lot S1-1c (docs/v2/s1/SPEC.md § 2.11, § 2.17 et § 3.1 : les champs 48, « Échéances », Int32 × 6 × 8, et 49, « Budget du pouls », Float32 × 8, suivent le champ 50 ; la trame fait 78·N + 18 080 octets) ; forme d'avant : « assert.equal(d.taille, 78 * N + 17856, `maille ${W} × ${H} : 78·N + 17 856 octets`); »
    // refondu à la décision 162 (e) (cahier du J3, § 0.44 : le champ 51, « Vivres de la rivale », Int32 × 6, suit le champ 49 ; la trame fait 78·N + 18 104 octets) ; forme d'avant : « assert.equal(d.taille, 78 * N + 18080, `maille ${W} × ${H} : 78·N + 18 080 octets`); »
    // refondu à la décision 172 (c) (cahier du J3, § 0.54 : les champs 52, « Chemins des cœurs », Int32 × 9 × 4, et 53, « Portée de la Lame », Uint8 × N, suivent le champ 51 ; la trame fait 79·N + 18 248 octets) ; forme d'avant : « assert.equal(d.taille, 78 * N + 18104, `maille ${W} × ${H} : 78·N + 18 104 octets`); »
    // refondu à la décision 194 (b et d) (cahier du J3, § 0.76 : le champ 54, « Coups du joueur sur la rivale », Int32 × 9, suit le champ 53 ; le champ 55, « Comptes du gain », Float32 × 44, le suit ; puis à la décision 182 (c), § 0.64 : le champ 56, « Chemins de la Poussée », Int32 × 30 × 2, suit le champ 55 ; la trame fait 79·N + 18 700 octets) ; forme d'avant : « assert.equal(d.taille, 79 * N + 18248, `maille ${W} × ${H} : 79·N + 18 248 octets`); »
    // refondu à la décision 203 (d) (cahier du J3, § 0.85 : le champ 58, « Seconds cœurs et cœur pressé », Int32 8 × 8 puis × 6, suit le champ 56 ; la trame fait 79·N + 18 980 octets) ; forme d'avant : « 79 * N + 18700 », « 79·N + 18 700 octets` »
    // refondu à la décision 199 (b) (cahier du J3, § 0.81 : le champ 59, « Passages des Appels », Int32 × 18 × 6, suit le champ 56 ; la trame fait 79·N + 19 132 octets) ; forme d'avant : « assert.equal(d.taille, 79 * N + 18700, `maille ${W} × ${H} : 79·N + 18 700 octets`); »
    // à la quatrième réunion (T2b-5 et T2b-1c), les deux ensemble : 58, puis 59, 79·N + 19 412 octets
    // à la réunion de T3-1 (décision 230 a : le champ 60, trajets) et de T2b-10 (décisions 218 et 224 d), les champs 57 et 61 suivent le champ 60 : 61 champs, 80·N + 20 208 octets
    // à la décision 266 (c) (lot T2b-22), le champ 63 suit le champ 61 : 62 champs, 80·N + 20 328 octets
    assert.equal(d.taille, 80 * N + 20328, `maille ${W} × ${H} : 80·N + 20 328 octets`);
    assert.equal(F.tailleTrame(W, H), d.taille);
  }
  // refondu au lot U1a du J3 (U1-3, décision 125 b : OB_GISEMENT et OB_ETAPE au champ 14, deux Int32 de plus, les champs 15 à 46 décalés de 8 octets ; la trame fait 78·N + 17 432 octets) ; forme d'avant : « assert.equal(F.disposition(104, 104).champs[35].decalage, 695220, 'Éveil : 695 220 octets pour les champs du J2'); »
  assert.equal(F.disposition(104, 104).champs[35].decalage, 695228, 'Éveil : 695 228 octets pour les champs du J2');
  // refondu à la tâche I1b du J3 (décision 82 d, essais de taille refondus une fois, reste de 1e66926) ; forme d'avant : « assert.equal(F.tailleTrame(104, 104), 836596, 'Éveil : 836 596 octets') »
  // refondu à la tâche I2 du J3 (décisions 85 d et 89 b : les champs 39 à 45 suivent le champ 38, la trame fait 78·N + 17 412 octets ; les essais de taille refondus une fois) ; forme d'avant : « assert.equal(F.tailleTrame(104, 104), 836980, 'Éveil : 836 980 octets') »
  // refondu à la tâche I2b du J3 (décision 92 e : le champ 46, autodigestion, suit le champ 45 ; la trame fait 78·N + 17 424 octets ; les essais de taille refondus une fois) ; forme d'avant : « assert.equal(F.tailleTrame(104, 104), 861060, 'Éveil : 861 060 octets') »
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
  // La lecture du tableau elle-même : une expression mal écrite est refusée, pas lue de travers.
  assert.deepEqual(expression('1 236 + 55N'), [1236, 55]);
  assert.deepEqual(expression('N'), [0, 1]);
  assert.throws(() => expression('20 + 16 M'), /illisible/);
});

test('trame-format : les parties, leurs lignes et leurs colonnes', () => {
  const W = 10, H = 8, N = W * H, d = F.disposition(W, H);
  const attendu = {   // nom : [type, lignes, largeur]
    entete: ['Uint32', 1, 5], cellules: ['Float32', N, 4], proprio: ['Uint8', N, 1], structure: ['Uint8', N, 1],
    veines: ['Float32', N, 8], revele: ['Uint8', N, 1], resteSol: ['Float32', N, 1], gisements: ['Float32', 32, 7],
    taches: ['Int16', 32, 5], epingles: ['Int32', 6, 5], jetons: ['Int32', 1, 25], coeurs: ['Float32', 4, 12],
    // refondu au lot U1a du J3 (U1-3, décision 125 b : OB_GISEMENT et OB_ETAPE au champ 14, deux Int32 de plus, les champs 15 à 46 décalés de 8 octets ; la trame fait 78·N + 17 432 octets) ; forme d'avant : « bilan: ['Float32', 3, 7], delieN: ['Int32', 1, 1], delieX: ['Float32', 1, 1], objectif: ['Int32', 1, 4], »
    bilan: ['Float32', 3, 7], delieN: ['Int32', 1, 1], delieX: ['Float32', 1, 1], objectif: ['Int32', 1, 6],
    structures: ['Int32', 64, 5], troncons: ['Float32', 256, 6], evenements: ['Int32', 32, 4], lignes: ['Float32', 3, 8],
    phi: ['Float32', N, 1],
    // refondu au J2 : les parties des champs 20 à 35 suivent (cahier du jalon 2, § 3.5 ; tests/trame-j2.test.mjs)
    territoire: ['Uint8', N, 1], contact: ['Uint8', N, 1], fantome: ['Uint16', N, 1], souches: ['Int32', 4, 10],
    intentionsAutres: ['Int32', 24, 6], feuilles: ['Float32', 3, 10], observateur: ['Int32', 1, 8], annonces: ['Int32', 4, 12],
    poussees: ['Float32', 4, 5], mercisCicatrices: ['Int32', 20, 4], tableauBord: ['Float32', 1, 24], pioche: ['Int32', 1, 20],
    apercusCartes: ['Float32', 1, 12], pause: ['Int32', 1, 4], additionFantome: ['Float32', 1, 8], structuresAutres: ['Int32', 32, 10],
    marques: ['Int32', 1, 14], profilFin: ['Float32', 1, 6], contactIndices: ['Int32', 64, 1], contactForces: ['Float32', 64, 2],
    epinglesJetons: ['Int32', 12, 3],
    // refondu au J3 (correction de C2, J3-19) : les parties des champs 36 à 38 de l'acte II suivent (tests/trame-j3.test.mjs) ;
    // forme d'avant : la liste close sur epinglesJetons
    // refondu à la tâche I1b du J3 (décision 82 d : le champ 38 gagne les colonnes RE_EQ_0 à RE_EQ_2, 32 × 9 Float32, 1 152 octets ; les essais de taille refondus une fois) ; forme d'avant : « retenue: ['Float32', 32, 6] »
    cellulesP: ['Float32', N, 3], tissus: ['Uint8', N, 1], retenue: ['Float32', 32, 9],
    // refondu à la tâche I2 du J3 (décisions 85 d et 89 b : les champs 39 à 45 suivent le champ 38, la trame fait 78·N + 17 412 octets ; les essais de taille refondus une fois) ; forme d'avant : la liste close sur retenue
    relations: ['Int32', 4, 19], phage: ['Uint8', N, 1], sitesOrgane: ['Int32', 32, 16], ambitions: ['Int32', 1, 8],
    selHab: ['Uint8', N, 1], objectifActe: ['Int32', 1, 8], apercuActe: ['Int32', 1, 8],
    // refondu à la tâche I2b du J3 (décision 92 e : le champ 46, autodigestion, suit le champ 45 ; la trame fait 78·N + 17 424 octets ; les essais de taille refondus une fois) ; forme d'avant : la liste close sur apercuActe
    // refondu au lot V1 du J3 (décision 148 b : le champ 47, « Voies de la rivale », Int32 × 4, suit le champ 46 ; la trame fait 78·N + 17 448 octets) ; forme d'avant : « autodigestion: ['Float32', 1, 3], »
    autodigestion: ['Float32', 1, 3],
    // refondu au lot S1-1a (docs/v2/s1/SPEC.md § 3.1 : le champ 50, « Ordres et routes », Int32 × 6 × 17, suit le champ 47, 48 et 49 réservés ; la trame fait 78·N + 17 856 octets) ; forme d'avant : « voies: ['Int32', 1, 4], »
    voies: ['Int32', 1, 4],
    // refondu au lot S1-1c (docs/v2/s1/SPEC.md § 2.11, § 2.17 et § 3.1 : les champs 48, « Échéances », Int32 × 6 × 8, et 49, « Budget du pouls », Float32 × 8, suivent le champ 50 ; la trame fait 78·N + 18 080 octets) ; forme d'avant : « ordres: ['Int32', 6, 17], »
    // refondu à la décision 162 (e) (cahier du J3, § 0.44 : le champ 51, « Vivres de la rivale », Int32 × 6, suit le champ 49 ; la trame fait 78·N + 18 104 octets) ; forme d'avant : « ordres: ['Int32', 6, 17], echeances: ['Int32', 8, 6], budget: ['Float32', 1, 8], »
    // refondu à la décision 172 (c) (cahier du J3, § 0.54 : les champs 52, « Chemins des cœurs », Int32 × 9 × 4, et 53, « Portée de la Lame », Uint8 × N, suivent le champ 51 ; la trame fait 79·N + 18 248 octets) ; forme d'avant : la liste close sur vivres
    // refondu à la décision 194 (b et d) (cahier du J3, § 0.76 : le champ 54, « Coups du joueur sur la rivale », Int32 × 9, suit le champ 53 ; le champ 55, « Comptes du gain », Float32 × 44, le suit ; puis à la décision 182 (c), § 0.64 : le champ 56, « Chemins de la Poussée », Int32 × 30 × 2, suit le champ 55 ; la trame fait 79·N + 18 700 octets) ; forme d'avant : « ordres: ['Int32', 6, 17], echeances: ['Int32', 8, 6], budget: ['Float32', 1, 8], vivres: ['Int32', 1, 6], chemins: ['Int32', 4, 9], porteeLame: ['Uint8', N, 1], »
    // refondu à la décision 203 (d) (cahier du J3, § 0.85 : le champ 58, « Seconds cœurs et cœur pressé », Int32 8 × 8 puis × 6, suit le champ 56 ; la trame fait 79·N + 18 980 octets) ; forme d'avant : « cheminsPoussee: ['Int32', 2, 30], »
    // refondu à la décision 199 (b) (cahier du J3, § 0.81 : le champ 59, « Passages des Appels », Int32 × 18 × 6, suit le champ 56) ; forme d'avant : la liste close sur cheminsPoussee
    // à la quatrième réunion (T2b-5 et T2b-1c), les deux ensemble : 58, puis 59, 79·N + 19 412 octets ; (décision 230 a, lot T3-1) le champ 60, 79·N + 20 012 octets
    ordres: ['Int32', 6, 17], echeances: ['Int32', 8, 6], budget: ['Float32', 1, 8], vivres: ['Int32', 1, 6], chemins: ['Int32', 4, 9], porteeLame: ['Uint8', N, 1], coups: ['Int32', 1, 9], comptes: ['Float32', 1, 44], cheminsPoussee: ['Int32', 2, 30],
    // à la réunion de T3-1 (décision 230 a : le champ 60, trajets) et de T2b-10 (décisions 218 et 224 d), les champs 57 et 61 suivent le champ 60 : 61 champs, 80·N + 20 208 octets
    // à la décision 266 (c) (lot T2b-22), le champ 63 suit le champ 61 : 62 champs, 80·N + 20 328 octets
    seconds: ['Int32', 8, 8], presse: ['Int32', 1, 6], passages: ['Int32', 6, 18], trajets: ['Int32', 5, 30], repas: ['Uint8', N, 1], repasFlocons: ['Int32', 8, 3], repasPhrase: ['Int32', 1, 1], traitsAnnonces: ['Float32', 4, 6],
    tauxHate: ['Int32', 1, 2], refusPoussees: ['Int32', 6, 2], plaiesTouchees: ['Int32', 16, 1],
  };
  assert.deepEqual(Object.keys(d.parties), Object.keys(attendu), 'les parties, dans l\'ordre de la trame');
  for (const [nom, [type, lignes, largeur]] of Object.entries(attendu)) {
    const p = d.parties[nom];
    assert.equal(p.nom, nom); assert.equal(p.type, type, nom); assert.equal(p.lignes, lignes, nom); assert.equal(p.largeur, largeur, nom);
  }
  assert.deepEqual(d.champs.map(c => c.nom), ['entete', 'cellules', 'proprio', 'structure', 'veines', 'penombre', 'gisements',
    'taches', 'epingles', 'jetons', 'coeurs', 'bilan', 'delie', 'objectif', 'structures', 'troncons', 'evenements', 'lignes', 'phi',
    // refondu au J2 : les champs 20 à 35
    'territoire', 'contact', 'fantome', 'souches', 'intentionsAutres', 'feuilles', 'observateur', 'poussees', 'mercisCicatrices',
    'tableauBord', 'pioche', 'pause', 'structuresAutres', 'marques', 'contacts', 'epinglesJetons',
    // refondu au J3 (correction de C2, J3-19) : les champs 36 à 38 ; forme d'avant : la liste close sur epinglesJetons
    'cellulesP', 'tissus', 'retenue',
    // refondu à la tâche I2 du J3 (décisions 85 d et 89 b : les champs 39 à 45 suivent le champ 38, la trame fait 78·N + 17 412 octets ; les essais de taille refondus une fois) ; forme d'avant : la liste close sur 'retenue'
    'relations', 'phage', 'sitesOrgane', 'ambitions', 'selHab', 'objectifActe', 'apercuActe',
    // refondu à la tâche I2b du J3 (décision 92 e : le champ 46, autodigestion, suit le champ 45 ; la trame fait 78·N + 17 424 octets ; les essais de taille refondus une fois) ; forme d'avant : la liste close sur 'apercuActe'
    // refondu au lot V1 du J3 (décision 148 b : le champ 47, « Voies de la rivale », Int32 × 4, suit le champ 46 ; la trame fait 78·N + 17 448 octets) ; forme d'avant : la liste close sur 'autodigestion'
    // refondu au lot S1-1a (docs/v2/s1/SPEC.md § 3.1 : le champ 50, « Ordres et routes », Int32 × 6 × 17, suit le champ 47, 48 et 49 réservés ; la trame fait 78·N + 17 856 octets) ; forme d'avant : « 'autodigestion', 'voies']); »
    // refondu au lot S1-1c (docs/v2/s1/SPEC.md § 2.11, § 2.17 et § 3.1 : les champs 48, « Échéances », Int32 × 6 × 8, et 49, « Budget du pouls », Float32 × 8, suivent le champ 50 ; la trame fait 78·N + 18 080 octets) ; forme d'avant : « 'autodigestion', 'voies', 'ordres']); »
    // refondu à la décision 162 (e) (cahier du J3, § 0.44 : le champ 51, « Vivres de la rivale », Int32 × 6, suit le champ 49 ; la trame fait 78·N + 18 104 octets) ; forme d'avant : « 'autodigestion', 'voies', 'ordres', 'echeances', 'budget']); »
    // refondu à la décision 172 (c) (cahier du J3, § 0.54 : les champs 52, « Chemins des cœurs », Int32 × 9 × 4, et 53, « Portée de la Lame », Uint8 × N, suivent le champ 51 ; la trame fait 79·N + 18 248 octets) ; forme d'avant : la liste close sur 'vivres'
    // refondu à la décision 194 (b et d) (cahier du J3, § 0.76 : le champ 54, « Coups du joueur sur la rivale », Int32 × 9, suit le champ 53 ; le champ 55, « Comptes du gain », Float32 × 44, le suit ; puis à la décision 182 (c), § 0.64 : le champ 56, « Chemins de la Poussée », Int32 × 30 × 2, suit le champ 55 ; la trame fait 79·N + 18 700 octets) ; forme d'avant : « 'autodigestion', 'voies', 'ordres', 'echeances', 'budget', 'vivres', 'chemins', 'porteeLame']); »
    // refondu à la décision 203 (d) (cahier du J3, § 0.85 : le champ 58, « Seconds cœurs et cœur pressé », Int32 8 × 8 puis × 6, suit le champ 56 ; la trame fait 79·N + 18 980 octets) ; forme d'avant : « 'cheminsPoussee'] »
    // refondu à la décision 199 (b) (cahier du J3, § 0.81 : le champ 59, « Passages des Appels », Int32 × 18 × 6, suit le champ 56 ; la trame fait 79·N + 19 132 octets) ; forme d'avant : « 'autodigestion', 'voies', 'ordres', 'echeances', 'budget', 'vivres', 'chemins', 'porteeLame', 'coups', 'comptes', 'cheminsPoussee']); »
    // à la quatrième réunion (T2b-5 et T2b-1c), les deux ensemble : 58, puis 59, 79·N + 19 412 octets
    // à la réunion de T3-1 (décision 230 a : le champ 60, trajets) et de T2b-10 (décisions 218 et 224 d), les champs 57 et 61 suivent le champ 60 : 61 champs, 80·N + 20 208 octets
    // à la décision 266 (c) (lot T2b-22), le champ 63 suit le champ 61 : 62 champs, 80·N + 20 328 octets
    'autodigestion', 'voies', 'ordres', 'echeances', 'budget', 'vivres', 'chemins', 'porteeLame', 'coups', 'comptes', 'cheminsPoussee', 'seconds', 'passages', 'trajets', 'repas', 'traitsAnnonces', 'hater']);
  assert.equal(d.parties.resteSol.decalage, 20 + 51 * N, 'resteSol suit les N octets de revele');
  assert.equal(d.parties.delieX.decalage, 1736 + 55 * N);

  // Colonnes, dans l'ordre du contenu de chaque champ du § 3.5.
  assert.deepEqual([F.EN_TIC, F.EN_POULS, F.EN_W, F.EN_H, F.EN_VIVANTES, F.EN_LARGEUR], [0, 1, 2, 3, 4, 5]);
  assert.deepEqual([F.CE_M, F.CE_SAT, F.CE_JEUNESSE, F.CE_STOCK, F.CE_LARGEUR], [0, 1, 2, 3, 4]);
  assert.deepEqual([F.VE_D, F.VE_QM, F.VE_LARGEUR], [0, 4, 8]);
  assert.deepEqual([F.ARETE_E, F.ARETE_S, F.ARETE_SE, F.ARETE_SO], [0, 1, 2, 3]);
  assert.deepEqual([...F.ARETE_DX], [1, 0, 1, -1], 'arêtes « avant » : E, S, SE, SO');
  assert.deepEqual([...F.ARETE_DY], [0, 1, 1, 1]);
  assert.deepEqual([F.GI_NUMERO, F.GI_X, F.GI_Y, F.GI_RESTE, F.GI_RESTE_INITIAL, F.GI_DEBIT, F.GI_TENU_RAYON, F.GI_LARGEUR, F.GI_LIGNES],
    [0, 1, 2, 3, 4, 5, 6, 7, 32]);
  assert.deepEqual([F.TA_NUMERO, F.TA_CX, F.TA_CY, F.TA_RAYON, F.TA_CLASSE, F.TA_LARGEUR, F.TA_LIGNES], [0, 1, 2, 3, 4, 5, 32]);
  assert.deepEqual([F.EP_NUMERO, F.EP_X, F.EP_Y, F.EP_TYPE, F.EP_T0, F.EP_LARGEUR, F.EP_LIGNES], [0, 1, 2, 3, 4, 5, 6]);
  assert.deepEqual([F.JE_LIBRES, F.JE_PREMIER, F.JE_FIN, F.JE_X, F.JE_Y, F.JE_TYPE, F.JE_LARGEUR, F.JE_LIGNES], [0, 1, 0, 1, 2, 3, 4, 6]);
  assert.equal(F.JE_PREMIER + F.JE_LIGNES * F.JE_LARGEUR, d.parties.jetons.nombre, 'jetons libres, puis 6 jetons de 4 valeurs');
  assert.deepEqual([F.CO_X, F.CO_Y, F.CO_TRESOR, F.CO_PLAFOND, F.CO_REPU, F.CO_FAIM, F.CO_CIBLE_X, F.CO_CIBLE_Y, F.CO_LARGEUR, F.CO_LIGNES],
    [0, 1, 2, 5, 8, 9, 10, 11, 12, 4]);
  assert.equal(F.REPU_PROVISOIRE, 8, 'repu : bit 3, provisoire');
  assert.deepEqual([F.BI_REVENU, F.BI_ENTRETIEN, F.BI_PERTES, F.BI_ECHANGES, F.BI_SURPLUS, F.BI_ARRONDI, F.BI_ECART, F.BI_LARGEUR, F.BI_LIGNES],
    [0, 1, 2, 3, 4, 5, 6, 7, 3]);
  assert.deepEqual([...F.NUTRIMENTS], ['S', 'P', 'M']);
  assert.deepEqual([F.OB_ID, F.OB_PROGRES, F.OB_CIBLE, F.OB_FIN], [0, 1, 2, 3]);
  assert.deepEqual([F.ST_NUMERO, F.ST_TYPE, F.ST_X, F.ST_Y, F.ST_ETAT, F.ST_LARGEUR, F.ST_LIGNES], [0, 1, 2, 3, 4, 5, 64]);
  assert.deepEqual([F.TR_X0, F.TR_Y0, F.TR_X1, F.TR_Y1, F.TR_DEBIT, F.TR_CLASSE, F.TR_LARGEUR, F.TR_LIGNES], [0, 1, 2, 3, 4, 5, 6, 256]);
  assert.deepEqual([F.EV_TYPE, F.EV_A1, F.EV_A2, F.EV_A3, F.EV_LARGEUR, F.EV_LIGNES], [0, 1, 2, 3, 4, 32]);
  assert.deepEqual([F.LI_LARGEUR, F.LI_LIGNES], [8, 3]);
  assert.deepEqual([F.VIDE, F.PROPRIO_LIBRE, F.PROPRIO_MUR, F.JOUEUR], [-1, 0, 255, 1]);
  // Les largeurs et nombres de lignes des constantes sont ceux des parties.
  for (const [nom, L, n] of [['gisements', F.GI_LARGEUR, F.GI_LIGNES], ['taches', F.TA_LARGEUR, F.TA_LIGNES], ['epingles', F.EP_LARGEUR, F.EP_LIGNES],
    ['coeurs', F.CO_LARGEUR, F.CO_LIGNES], ['bilan', F.BI_LARGEUR, F.BI_LIGNES], ['structures', F.ST_LARGEUR, F.ST_LIGNES],
    ['troncons', F.TR_LARGEUR, F.TR_LIGNES], ['evenements', F.EV_LARGEUR, F.EV_LIGNES], ['lignes', F.LI_LARGEUR, F.LI_LIGNES],
    ['cellules', F.CE_LARGEUR, N], ['veines', F.VE_LARGEUR, N], ['entete', F.EN_LARGEUR, 1]]) {
    assert.equal(d.parties[nom].largeur, L, `${nom} : largeur`); assert.equal(d.parties[nom].lignes, n, `${nom} : lignes`);
  }
});

test('trame-format : une maille impaire, nulle, non entière ou trop grande est refusée', () => {
  for (const [W, H] of [[3, 4], [4, 3], [0, 4], [4, 0], [-2, 4], [2.5, 4], [NaN, 4], [4, Infinity], ['4', 4], [4, null], [undefined, 4], [32770, 2], [2, 32770]]) {
    assert.throws(() => F.disposition(W, H), RangeError, `${W} × ${H}`);
    assert.throws(() => F.tailleTrame(W, H), RangeError, `${W} × ${H}`);
  }
  assert.equal(F.disposition(32768, 2).N, 65536, 'la plus grande largeur : x ≤ 32 767 tient dans un Int16 (champ 8)');
});

test('trame-format : codes des événements et de leurs arguments (§ 3.6)', () => {
  const ev = ['gisementRevele', 'gisementAtteint', 'gisementEpuise', 'intentionAtteinte', 'coupe', 'delie', 'coeurAffame', 'coeurDeplace',
    'coeurRepu', 'coeurProvisoire', 'coeurFondu', 'coeurPerdu', 'organismeMort', 'refus', 'structure', 'debordement', 'objectifAtteint',
    'floconTenu', 'premierTronc', 'lieuGagne', 'lieuPerdu',
    // refondu au J2 (cahier du jalon 2, § 3.6) : les codes 22 à 37 suivent les 21 du J1
    'coeurAMerci', 'sortAnnonce', 'annonce', 'intervention', 'marque', 'piocheOuverte', 'telegraphe', 'poussee', 'retracte', 'entaille',
    'expression', 'humeur', 'devore', 'epargne', 'contactNoue', 'merciLeve'];
  // refondu par la décision 68 (a) du J3 : coeurSuccede (décision 63 e) prend le code 59, les codes 38 à 58 restant ceux de
  // l'acte II (cahier du J3, § 3.2) ; avant, « assert.deepEqual(F.EVENEMENTS, Object.fromEntries(ev.map((n, k) => [n, k + 1])))
  // ; assert.deepEqual([...F.NOMS_EVENEMENTS], [null, ...ev]) »
  // refondu au lot C2 du J3 (cahier du jalon 3, § 3.2 ; J3-05) : `lysat` prend le code 39 ; forme d'avant :
  // « assert.deepEqual(F.EVENEMENTS, { ...Object.fromEntries(ev.map((n, k) => [n, k + 1])), coeurSuccede: 59 }) ;
  // assert.deepEqual([...F.NOMS_EVENEMENTS], [null, ...ev, ...new Array(58 - 37).fill(null), 'coeurSuccede']) »
  // refondu au lot C2 du J3, après contre-épreuve (décision 73 f : `typeEnAttente` prend le code 38, § 3.2) ; forme
  // d'avant : « assert.deepEqual(F.EVENEMENTS, { ...Object.fromEntries(ev.map((n, k) => [n, k + 1])), coeurSuccede: 59,
  // lysat: 39 }) ; assert.deepEqual([...F.NOMS_EVENEMENTS], [null, ...ev, null, 'lysat', ...new Array(58 - 39).fill(null),
  // 'coeurSuccede']) »
  // refondu au lot E4 du J3 (partie 3 § 5 : siteNe 50, siteMur 51, voeu 52, organeActif 53, organeEtiole 54, sphincter 55) ;
  // forme d'avant : « assert.deepEqual(F.EVENEMENTS, { ...Object.fromEntries(ev.map((n, k) => [n, k + 1])), coeurSuccede: 59,
  // lysat: 39, typeEnAttente: 38 }) ; assert.deepEqual([...F.NOMS_EVENEMENTS], [null, ...ev, 'typeEnAttente', 'lysat',
  // ...new Array(58 - 39).fill(null), 'coeurSuccede']) »
  // refondu au lot R4 du J3 (partie 2 § 5.4 : mortPhage 49) ; forme d'avant : « assert.deepEqual(F.EVENEMENTS, {
  // ...Object.fromEntries(ev.map((n, k) => [n, k + 1])), coeurSuccede: 59, lysat: 39, typeEnAttente: 38,
  // ...Object.fromEntries(e4.map((n, k) => [n, 50 + k])) }) ; assert.deepEqual([...F.NOMS_EVENEMENTS], [null, ...ev,
  // 'typeEnAttente', 'lysat', ...new Array(49 - 39).fill(null), ...e4, null, null, null, 'coeurSuccede']) »
  // refondu au lot R5 du J3 (partie 2 § 5.4 : frontCommun 48) ; forme d'avant : « assert.deepEqual(F.EVENEMENTS, {
  // ...Object.fromEntries(ev.map((n, k) => [n, k + 1])), coeurSuccede: 59, lysat: 39, typeEnAttente: 38,
  // ...Object.fromEntries(e4.map((n, k) => [n, 50 + k])), mortPhage: 49 }) ; assert.deepEqual([...F.NOMS_EVENEMENTS], [null,
  // ...ev, 'typeEnAttente', 'lysat', ...new Array(48 - 39).fill(null), 'mortPhage', ...e4, null, null, null, 'coeurSuccede']) »
  const e4 = ['siteNe', 'siteMur', 'voeu', 'organeActif', 'organeEtiole', 'sphincter'];
  assert.deepEqual(F.EVENEMENTS, { ...Object.fromEntries(ev.map((n, k) => [n, k + 1])), coeurSuccede: 59, lysat: 39, typeEnAttente: 38,
    ...Object.fromEntries(e4.map((n, k) => [n, 50 + k])), mortPhage: 49, frontCommun: 48, trocPropose: 42, troc: 43, tribut: 44, pacte: 45, pacteRompu: 46,
    // refondu au lot S1-1c (docs/v2/s1/SPEC.md § 2.16 : l'événement rupture, 61, s'ajoute) ; forme d'avant : « fusion: 47, raidAnnonce: 40, raidFini: 41, piochePassee: 58, epingleUsee: 60 }); »
    // refondu au lot S1-1f (décision 154 e du J3 : l'événement morsureUsee, 62, s'ajoute) ; forme d'avant : « fusion: 47, raidAnnonce: 40, raidFini: 41, piochePassee: 58, epingleUsee: 60, rupture: 61 }); »
    fusion: 47, raidAnnonce: 40, raidFini: 41, piochePassee: 58, epingleUsee: 60, rupture: 61, morsureUsee: 62, annonceTombee: 63,   // (décision 162 f : annonceTombee, 63, s'ajoute ; avant, la table close sur morsureUsee)
    // refondu à la tâche S1-2a2 (décision 158 d : relie, 64, et relierTombe, 65) ; forme d'avant : la même table close sur « annonceTombee: 63 »
    // refondu à la tâche S1-2c3 (décision 161 k : odeurSuivie, 66) ; forme d'avant : la même table close sur « relierTombe: 65 », et la liste des noms sur 'relierTombe'
    // refondu au lot T2b-7 (décision 212 a : coeurHorsDeVue, 67) ; forme d'avant : la même table close sur « odeurSuivie: 66 », et la liste des noms sur 'odeurSuivie'
    // refondu au lot T3-1 (décision 230 b : coeurArrive, 68, et coeurArrete, 69) ; forme d'avant : la même table close sur « coeurHorsDeVue: 67 », et la liste des noms sur 'coeurHorsDeVue'
    // refondu au lot T2b-22 (décision 266 a : hate, 70) ; forme d'avant : la même table close sur « coeurArrete: 69 », et la liste des noms sur 'coeurArrete'
    relie: 64, relierTombe: 65, odeurSuivie: 66, coeurHorsDeVue: 67, coeurArrive: 68, coeurArrete: 69, hate: 70 });
  // (refondu au lot S1-1a du sprint S1, docs/v2/s1/SPEC.md § 2.4 : epingleUsee 60 ; forme d'avant : la table close sur
  // « piochePassee: 58 », et la liste des noms ci-dessous close sur « 'coeurSuccede' »)
  // (refondu au lot R6 du J3, partie 2 § 5.6 : trocPropose 42 et troc 43 ; forme d'avant : la table sans eux, et
  // « assert.deepEqual([...F.NOMS_EVENEMENTS], [null, ...ev, 'typeEnAttente', 'lysat', ...new Array(47 - 39).fill(null), 'frontCommun', 'mortPhage', ...e4, null, null, null, 'coeurSuccede']) »)
  // (refondu au lot R7 du J3, partie 2 § 5.6 : tribut 44, pacte 45 et pacteRompu 46 ; forme d'avant : la table close sur
  // « troc: 43 », et « assert.deepEqual([...F.NOMS_EVENEMENTS], [null, ...ev, 'typeEnAttente', 'lysat', null, null, 'trocPropose', 'troc', null, null, null, null, 'frontCommun', 'mortPhage', ...e4, null, null, null, 'coeurSuccede']) »)
  // (refondu au lot R8 du J3, partie 2 § 5.6 : fusion 47 ; forme d'avant : la table close sur « pacteRompu: 46 », et
  // « assert.deepEqual([...F.NOMS_EVENEMENTS], [null, ...ev, 'typeEnAttente', 'lysat', null, null, 'trocPropose', 'troc', 'tribut', 'pacte', 'pacteRompu', null, 'frontCommun', 'mortPhage', ...e4, null, null, null, 'coeurSuccede']) »)
  // (refondu au lot R9 du J3, partie 2 § 2.8 : raidAnnonce 40 et raidFini 41 ; forme d'avant : la table close sur
  // « fusion: 47 », et « assert.deepEqual([...F.NOMS_EVENEMENTS], [null, ...ev, 'typeEnAttente', 'lysat', null, null, 'trocPropose', 'troc', 'tribut', 'pacte', 'pacteRompu', 'fusion', 'frontCommun', 'mortPhage', ...e4, null, null, null, 'coeurSuccede']) »)
  // (refondu au lot E3b du J3, partie 3 § 2.5 et § 5, décision 120 g : piochePassee 58 ; forme d'avant : la table close sur
  // « raidFini: 41 », et « assert.deepEqual([...F.NOMS_EVENEMENTS], [null, ...ev, 'typeEnAttente', 'lysat', 'raidAnnonce', 'raidFini', 'trocPropose', 'troc', 'tribut', 'pacte', 'pacteRompu', 'fusion', 'frontCommun', 'mortPhage', ...e4, null, null, null, 'coeurSuccede']) »)
  // refondu au lot S1-1c (docs/v2/s1/SPEC.md § 2.16 : l'événement rupture, 61, s'ajoute) ; forme d'avant : « assert.deepEqual([...F.NOMS_EVENEMENTS], [null, ...ev, 'typeEnAttente', 'lysat', 'raidAnnonce', 'raidFini', 'trocPropose', 'troc', 'tribut', 'pacte', 'pacteRompu', 'fusion', 'frontCommun', 'mortPhage', ...e4, null, null, 'piochePassee', 'coeurSuccede', 'epingleUsee']); »
  assert.deepEqual([...F.NOMS_EVENEMENTS], [null, ...ev, 'typeEnAttente', 'lysat', 'raidAnnonce', 'raidFini', 'trocPropose', 'troc', 'tribut', 'pacte', 'pacteRompu', 'fusion', 'frontCommun', 'mortPhage', ...e4, null, null, 'piochePassee', 'coeurSuccede', 'epingleUsee', 'rupture', 'morsureUsee', 'annonceTombee', 'relie', 'relierTombe', 'odeurSuivie', 'coeurHorsDeVue', 'coeurArrive', 'coeurArrete', 'hate']);   // (S1-1f : la même liste close sur 'rupture' ; S1-2a2 : close sur 'annonceTombee')
  // refondu au J2 (§ 3.4) : codes 8 à 13 et raisons 11 à 20 ajoutés aux tables du J1 ; refondu au lot C2 du J3 (§ 3.2) :
  // `retenue` 14 (forme d'avant : la même table close sur pioche: 13)
  // ; refondu au lot E4 du J3 (partie 3 § 5) : vouer 16, fermer 17, ouvrir 18 (forme d'avant : la même table close sur retenue: 14)
  // ; refondu au lot R6 du J3 (§ 3.2) : accepter 15 (forme d'avant : la même table sans accepter: 15)
  assert.deepEqual(F.COMMANDES, { appeler: 1, remplacer: 2, rappeler: 3, couper: 4, regler: 5, deplacerCoeur: 6, autre: 7, rendre: 8, pousser: 9,
    mordre: 10, traiter: 11, exprimer: 12, pioche: 13, retenue: 14, accepter: 15, vouer: 16, fermer: 17, ouvrir: 18, prioriser: 19, hater: 20 });   // (T2b-22, décision 266 : hater 20 ; forme d'avant : la même table close sur prioriser: 19)
  // (refondu au lot S1-1a du sprint S1, § 2.2 : prioriser 19 ; forme d'avant : la même table close sur ouvrir: 18)
  // refondu au lot E2 du J3 (§ 3.2 du cahier du J3 : raisons 29 greffeExclue et 30 alleleNonAcquis de la partie 3 ; les
  // raisons 21 à 28 de la partie 2 viennent avec leurs lots) ; forme d'avant : la même table close sur expressionEnAttente: 20
  assert.deepEqual(F.RAISONS, { notionFermee: 1, aucunJeton: 2, coeur: 3, commandeInconnue: 4, invalide: 5, verrou: 6,
    epingleInconnue: 7, organismeInconnu: 8, organismeMort: 9, horsDePortee: 10, horsTerritoire: 11, lieuGagne: 12, exclu: 13,
    pasAMerci: 14, dejaEpargnee: 15, structureInconnue: 16, tresorVide: 17, cibleInvalide: 18, pasDePioche: 19, expressionEnAttente: 20,
    greffeExclue: 29, alleleNonAcquis: 30, sitePasMur: 31,
    yChange: 21, trocRefuse: 22, pasDeContact: 23, humeurInsuffisante: 24, pasDeProposition: 25, tresorInsuffisant: 32, pacteEnCours: 28,
    // refondu au lot S1-1f (décision 154 f du J3 : dejaLa 35) ; forme d'avant : « fusionImpossible: 26, fusionDejaFaite: 27, ordreInvalide: 34 }); »
    // refondu à la tâche S1-2a1 (§ 2.8 : jalonHorsDePortee 33) ; forme d'avant : « fusionImpossible: 26, fusionDejaFaite: 27, ordreInvalide: 34, dejaLa: 35 }); »
    fusionImpossible: 26, fusionDejaFaite: 27, jalonHorsDePortee: 33, ordreInvalide: 34, dejaLa: 35,
    // refondu à la décision 182 (b) (cahier du J3, § 0.64 : les cinq refus de la Poussée, 36 à 40) ; forme d'avant : « ordreInvalide: 34, dejaLa: 35 }); »
    // refondu à la réunion de T2b-1b (décision 201, § 0.83 du cahier du J3 : une Poussée ne part pas d'un bras qui se rétracte) ; forme d'avant : « rivaleDevant: 39, murDevant: 40 }); »
    brasDejaLa: 36, brasCoupe: 37, plaieFraiche: 38, rivaleDevant: 39, murDevant: 40, brasSeRetracte: 41 });
  // (refondu au lot S1-1b du sprint S1, § 2.6 : la raison 34 ordreInvalide ; forme d'avant : la même table close sur
  // fusionDejaFaite: 27)
  // (refondu au lot R8 du J3, partie 2 § 5.5 : les raisons 26 fusionImpossible et 27 fusionDejaFaite ; forme d'avant : la
  // même table close sur pacteEnCours: 28)
  // (refondu au lot R7 du J3, partie 2 § 5.5 : la raison 28 pacteEnCours ; forme d'avant : la même table close sur
  // tresorInsuffisant: 32)
  // (refondu au lot R6 du J3, § 3.2 : les raisons 21 à 25 et 32 du Troc ; forme d'avant : la même table close sur
  // sitePasMur: 31)
  // (refondu au lot E4 du J3, partie 3 § 5 : sitePasMur 31 ; forme d'avant : la même table close sur alleleNonAcquis: 30)
  assert.deepEqual(F.GENRES, { premier: 1, naissance: 2, fin: 3, retour: 4, classe: 5, reseau: 6 });
  // refondu au lot S1-1b (sprint S1, § 2.7 : Tenir, 6) ; forme d'avant : { gisement: 1, etendue: 2, soin: 3, route: 4 }
  // refondu à la tâche S1-2a2 (décision 158 d : Relier, type 7) ; forme d'avant : « { gisement: 1, etendue: 2, soin: 3, route: 4, tenir: 6 } »
  assert.deepEqual(F.TYPES_EPINGLE, { gisement: 1, etendue: 2, soin: 3, route: 4, tenir: 6, relier: 7 });
  assert.deepEqual(F.CLASSES_TACHE, { petite: 0, moyenne: 1, riche: 2 });
  assert.deepEqual(F.CLASSES_TRONCON, { veine: 1, tronc: 2, artere: 3 });
  // refondu au J2 (§ 3.6) : lieuPerdu gagne la cause 4, objectif manqué
  // (refondu au lot L1 du J3, J3-62 : les codes neufs de la partie 4 § 2.4 et du § 3.2 du cahier du J3 s'ajoutent, les
  // anciens restent ; forme d'avant : assert.deepEqual(F.CAUSES_PERTE, { finDatee: 1, plusDeCellule: 2, plusDeCoeur: 3, objectifManque: 4 }))
  assert.deepEqual(F.CAUSES_PERTE, { finDatee: 1, plusDeCellule: 2, plusDeCoeur: 3, objectifManque: 4, stockInsuffisant: 5, colonieSousSeuil: 6, fievreAuCoeur: 7, coeurDepartMort: 8, revenuEffondre: 9 });
  assert.deepEqual(F.CAUSES_DEPLACEMENT, { faim: 1, commande: 2, refuge: 3, morceau: 4 });
  // refondu au J2 (§ 3.5) : identifiants 2 relie, 3 rivale, 4 tenir, 5 ouvrage
  // (refondu au lot L1 du J3, J3-62 : les codes neufs de la partie 4 § 2.4 et du § 3.2 du cahier du J3 s'ajoutent, les
  // anciens restent ; forme d'avant : assert.deepEqual(F.OBJECTIFS, { flocons: 1, relie: 2, rivale: 3, tenir: 4, ouvrage: 5 }))
  assert.deepEqual(F.OBJECTIFS, { flocons: 1, relie: 2, rivale: 3, tenir: 4, ouvrage: 5, stock: 7, rive: 8, sain: 9, poles: 10, sortie: 11, revenu: 12 });
  // Chaque table a sa table inverse (code → nom, null aux codes libres), et aucune ne se modifie.
  for (const [table, noms] of [[F.EVENEMENTS, F.NOMS_EVENEMENTS], [F.COMMANDES, F.NOMS_COMMANDES], [F.RAISONS, F.NOMS_RAISONS],
    [F.GENRES, F.NOMS_GENRES], [F.DEBORDEMENTS, F.NOMS_DEBORDEMENTS], [F.TYPES_EPINGLE, F.NOMS_TYPES_EPINGLE],
    [F.CLASSES_TACHE, F.NOMS_CLASSES_TACHE], [F.CLASSES_TRONCON, F.NOMS_CLASSES_TRONCON], [F.CAUSES_PERTE, F.NOMS_CAUSES_PERTE],
    [F.CAUSES_DEPLACEMENT, F.NOMS_CAUSES_DEPLACEMENT], [F.OBJECTIFS, F.NOMS_OBJECTIFS]]) {
    assert.ok(Object.isFrozen(table) && Object.isFrozen(noms));
    for (const [nom, code] of Object.entries(table)) assert.equal(noms[code], nom);
    assert.equal(noms.filter(n => n !== null).length, Object.keys(table).length);
  }
  // La disposition rend les mêmes tables (§ 3.7).
  const codes = F.disposition(4, 4).codes;
  assert.equal(codes.evenements, F.EVENEMENTS); assert.equal(codes.commandes, F.COMMANDES); assert.equal(codes.raisons, F.RAISONS);
  assert.equal(codes.genres, F.GENRES); assert.equal(codes.debordements, F.DEBORDEMENTS); assert.equal(codes.typesEpingle, F.TYPES_EPINGLE);
  assert.equal(codes.classesTache, F.CLASSES_TACHE); assert.equal(codes.classesTroncon, F.CLASSES_TRONCON);
  assert.equal(codes.causesPerte, F.CAUSES_PERTE); assert.equal(codes.causesDeplacement, F.CAUSES_DEPLACEMENT);
  assert.equal(codes.objectifs, F.OBJECTIFS); assert.equal(codes.typesStructure, F.TYPES_STRUCTURE);
});

test('trame-format : débordements, 1 stock, 2 solveur, puis ceux des structures dans l\'ordre de DEBORDEMENTS', () => {
  assert.equal(F.DEBORDEMENTS.stock, 1);
  assert.equal(F.DEBORDEMENTS.solveur, 2);
  assert.equal(Object.keys(F.DEBORDEMENTS).length, 2 + DEBORDEMENTS_STRUCTURES.length);
  DEBORDEMENTS_STRUCTURES.forEach((nom, k) => assert.equal(F.DEBORDEMENTS[nom], 10 + k, nom));
  assert.equal(F.DEBORDEMENT_STRUCTURES, 10);
});

test('trame-format : types et classes des structures (champ 15), ordre de la Sélection (§ 6.3)', () => {
  assert.deepEqual([...F.NOMS_TYPES_STRUCTURE], TYPES.map(t => t.nom), 'les types, dans l\'ordre de TYPES');
  assert.deepEqual(F.CLASSES_STRUCTURE.map(c => [...c]), TYPES.map(t => t.classes), 'les classes de chaque type');
  TYPES.forEach((t, k) => assert.equal(F.TYPES_STRUCTURE[t.nom], k));
  assert.equal(F.coderStructure(0, 1), 16, 'Artère : t = 0, c = 1');
  for (let t = 0; t < 12; t++) for (let c = 0; c < F.CLASSES_STRUCTURE[t].length; c++) {
    const code = F.coderStructure(t, c);
    assert.equal(code, t + 16 * c); assert.equal(F.typeDeCode(code), t); assert.equal(F.classeDeCode(code), c);
  }
  // la Veine en déclin (rang 12 de TYPES, lot 0b du J2) se range avec l'Empreinte (rang 7 de la Sélection ; proposé au directeur)
  assert.deepEqual([...F.RANG_SELECTION], [4, 2, 1, 6, 6, 0, 8, 5, 3, 2, 7, 6, 7]);
  // Plexus > Anneau ou Boucle > Delta, Éventail ou Étoile > Fourche > Tronc ou Artère > Avancée > Pont, Isthme ou
  // Charnière > Empreinte ou Veine en déclin > Fragment ; puis l'ordre des types, puis le numéro.
  const ordre = TYPES.map((t, k) => k).sort((a, b) => F.cleSelection(a, 0) - F.cleSelection(b, 0));
  assert.deepEqual(ordre.map(k => TYPES[k].nom), ['plexus', 'boucle', 'delta', 'etoile', 'fourche', 'tronc', 'avancee', 'pont',
    'charniere', 'isthme', 'empreinte', 'declin', 'fragment']);
  assert.ok(F.cleSelection(5, 999999) < F.cleSelection(2, 0), 'le rang passe avant le numéro');
  assert.ok(F.cleSelection(1, 7) < F.cleSelection(9, 1), 'à rang égal, l\'ordre des types passe avant le numéro');
  assert.ok(F.cleSelection(0, 3) < F.cleSelection(0, 4), 'à type égal, le plus petit numéro d\'abord');
});

test('trame-format : codages en bits (tenu et rayon, état et longueur)', () => {
  for (const [tenu, rayon] of [[0, 2], [1, 2], [1, 0], [0, 7], [1, 31]]) {
    const v = F.coderTenu(tenu, rayon);
    assert.equal(v, tenu + 2 * rayon); assert.equal(F.tenuDe(v), tenu); assert.equal(F.rayonDe(v), rayon);
    assert.equal(F.tenuDe(Math.fround(v)), tenu, 'relu d\'un Float32');
  }
  for (const [sursis, longueur] of [[false, 0], [true, 0], [false, 37], [true, 37], [true, 10000]]) {
    const e = F.coderEtat(sursis, longueur);
    assert.equal(e, (sursis ? 1 : 0) + 2 * longueur); assert.equal(F.sursisDe(e), sursis ? 1 : 0); assert.equal(F.longueurDe(e), longueur);
  }
});

// TRAME_MD=<fichier> fait relire un autre fichier à la place de docs/v2/trame.md (pour essayer cette lecture sur le
// tableau complet du § 3.5, à six colonnes, avant que le lot A écrive le document).
test('trame-format : docs/v2/trame.md (lot A) relu contre la disposition', (t) => {
  const chemin = process.env.TRAME_MD ? pathToFileURL(process.env.TRAME_MD) : new URL('../docs/v2/trame.md', import.meta.url);
  if (!existsSync(chemin)) { t.skip('docs/v2/trame.md n\'existe pas encore (lot A)'); return; }
  const lignes = lireTableau(readFileSync(chemin, 'utf8'));
  assert.ok(lignes.length > 0, 'docs/v2/trame.md doit porter le tableau des champs du § 3.5 (| # | Champ | … | Type | Taille | Décalage |)');
  for (const [W, H] of MAILLES) comparer(lignes, W, H, false);
});
