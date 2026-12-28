// J3-85 (champs 43, 44, 45), lot I2 (cahier du jalon 3, § 3.1 ; partie 4 § 7.4 ; partie 5 § 2.5 ; décisions 85 d et
// 89 b) : les champs 39 à 45 suivent le champ 38, à partir de 76·N + 14 964 ; la trame finit à 78·N + 17 412.
// - 39 à 42 (relations, phage, sitesOrgane, ambitions) : réservés par I2 à leur place et à leur taille, à 0 tant que
//   leurs lots ne les écrivent pas ;
// - 43 selHab (Uint8 × N) : bit 7, du sel sur la case (monde.sel ≠ 0) d'une cellule révélée au joueur ; bits 0 à 6,
//   round(100·hab) sur ses cellules vivantes (Choix du lot I2 : le sel se voit sous le masque de pénombre, comme le sol) ;
// - 44 objectifActe (Int32 1 × 8) : type (7 à 12, 0 sinon), millièmes, tenus, seuil, R(réf.), R(ronde en cours),
//   ι max au cœur × 1 000, tic de fin. Le sens de « seuil » et de « tic de fin » par type est un Choix du lot I2, porté au
//   directeur (lot-i2.md) : seuil = quantite (stock, sain), duree (rive, poles), l0 (sortie), part1000 (revenu) ; fin =
//   a (stock, sain), avant ou la fin du lieu (sortie), ronde·1 800 (revenu), la fin du lieu (rive, poles) ; R en S × 1 000
//   par pouls, la référence étant la ronde rondeRef (le « R(2) » du cahier) ;
// - 45 apercuActe (Int32 1 × 8) : 0 hors du fantôme (ecrireFantome le remplit, tests/fantome-acte2.test.mjs).
// Montage : un lieu de l'acte II n'est pas livré (Le dédale, Mer de sel) ; les essais tournent sur le couloir des essais
// de sortie (tests/aides/couloir-sortie.mjs), à qui l'on donne chacun des six objectifs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as F from '../src/logique/trame-format.js';
import * as PARTIE from '../src/jeu/partie.js';
import { creerLecteur } from '../src/interface/lecteur-trame.js';
import { fabriquerTrame } from './aides/fabrique-trame.mjs';
import { lieuCouloir } from './aides/couloir-sortie.mjs';
import { sansS1 } from '../tools/moteurs/lieux-s1.js';

const MAILLES = [[2, 2], [4, 6], [104, 104], [114, 114], [120, 90], [2, 1000]];
const eveil = () => JSON.parse(readFileSync(new URL('../src/logique/lieux/eveil.json', import.meta.url), 'utf8'));

test('J3-85 (39 à 45) : les champs 39 à 45 aux décalages de la décision 85 (d) ; la trame finit à 78·N + 17 412', () => {
  for (const [W, H] of MAILLES) {
    const d = F.disposition(W, H), N = W * H, nom = `${W} × ${H}`;
    // refondu à la tâche I2b du J3 (décision 92 e : le champ 46, autodigestion, suit le champ 45 ; la trame fait 78·N + 17 424 octets ; les essais de taille refondus une fois) ; forme d'avant : « assert.equal(d.champs.length, 45, `${nom} : 45 champs`) » et, plus bas, « assert.equal(d.taille, 78 * N + 17412,
    // `${nom} : fin de la trame`) » : le champ 45 finit à 78·N + 17 412, où commence le champ 46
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
    // à la décision 266 (c) (lot T2b-22), le champ 63 suit le champ 61 : 62 champs, 80·N + 20 324 octets
    assert.equal(d.champs.length, 62, `${nom} : 62 champs`);
    const attendu = [
      // refondu au lot U1a du J3 (U1-3, décision 125 b : OB_GISEMENT et OB_ETAPE au champ 14, deux Int32 de plus, les champs 15 à 46 décalés de 8 octets ; la trame fait 78·N + 17 432 octets) ; forme d'avant : « [39, 'relations', 76 * N + 14964, 304, [['relations', 'Int32', 4, 19]]], »
      [39, 'relations', 76 * N + 14972, 304, [['relations', 'Int32', 4, 19]]],
      // refondu au lot U1a du J3 (U1-3, décision 125 b : OB_GISEMENT et OB_ETAPE au champ 14, deux Int32 de plus, les champs 15 à 46 décalés de 8 octets ; la trame fait 78·N + 17 432 octets) ; forme d'avant : « [40, 'phage', 76 * N + 15268, N, [['phage', 'Uint8', N, 1]]], »
      [40, 'phage', 76 * N + 15276, N, [['phage', 'Uint8', N, 1]]],
      // refondu au lot U1a du J3 (U1-3, décision 125 b : OB_GISEMENT et OB_ETAPE au champ 14, deux Int32 de plus, les champs 15 à 46 décalés de 8 octets ; la trame fait 78·N + 17 432 octets) ; forme d'avant : « [41, 'sitesOrgane', 77 * N + 15268, 2048, [['sitesOrgane', 'Int32', 32, 16]]], »
      [41, 'sitesOrgane', 77 * N + 15276, 2048, [['sitesOrgane', 'Int32', 32, 16]]],
      // refondu au lot U1a du J3 (U1-3, décision 125 b : OB_GISEMENT et OB_ETAPE au champ 14, deux Int32 de plus, les champs 15 à 46 décalés de 8 octets ; la trame fait 78·N + 17 432 octets) ; forme d'avant : « [42, 'ambitions', 77 * N + 17316, 32, [['ambitions', 'Int32', 1, 8]]], »
      [42, 'ambitions', 77 * N + 17324, 32, [['ambitions', 'Int32', 1, 8]]],
      // refondu au lot U1a du J3 (U1-3, décision 125 b : OB_GISEMENT et OB_ETAPE au champ 14, deux Int32 de plus, les champs 15 à 46 décalés de 8 octets ; la trame fait 78·N + 17 432 octets) ; forme d'avant : « [43, 'selHab', 77 * N + 17348, N, [['selHab', 'Uint8', N, 1]]], »
      [43, 'selHab', 77 * N + 17356, N, [['selHab', 'Uint8', N, 1]]],
      // refondu au lot U1a du J3 (U1-3, décision 125 b : OB_GISEMENT et OB_ETAPE au champ 14, deux Int32 de plus, les champs 15 à 46 décalés de 8 octets ; la trame fait 78·N + 17 432 octets) ; forme d'avant : « [44, 'objectifActe', 78 * N + 17348, 32, [['objectifActe', 'Int32', 1, 8]]], »
      [44, 'objectifActe', 78 * N + 17356, 32, [['objectifActe', 'Int32', 1, 8]]],
      // refondu au lot U1a du J3 (U1-3, décision 125 b : OB_GISEMENT et OB_ETAPE au champ 14, deux Int32 de plus, les champs 15 à 46 décalés de 8 octets ; la trame fait 78·N + 17 432 octets) ; forme d'avant : « [45, 'apercuActe', 78 * N + 17380, 32, [['apercuActe', 'Int32', 1, 8]]], »
      [45, 'apercuActe', 78 * N + 17388, 32, [['apercuActe', 'Int32', 1, 8]]],
    ];
    for (const [numero, nomChamp, decalage, longueur, parties] of attendu) {
      const c = d.champs[numero - 1];
      assert.equal(c.numero, numero, `${nom}, champ ${numero}`);
      assert.equal(c.nom, nomChamp, `${nom}, champ ${numero} : nom`);
      assert.equal(c.decalage, decalage, `${nom}, champ ${numero} : décalage`);
      assert.equal(c.longueur, longueur, `${nom}, champ ${numero} : octets`);
      assert.equal(c.decalage % 4, 0, `${nom}, champ ${numero} : aligné sur 4`);
      assert.deepEqual(c.parties.map(p => [p.nom, p.type, p.lignes, p.largeur]), parties, `${nom}, champ ${numero} : parties`);
    }
    // refondu au lot U1a du J3 (U1-3, décision 125 b : OB_GISEMENT et OB_ETAPE au champ 14, deux Int32 de plus, les champs 15 à 46 décalés de 8 octets ; la trame fait 78·N + 17 432 octets) ; forme d'avant : « assert.equal(d.champs[44].decalage + d.champs[44].longueur, 78 * N + 17412, `${nom} : le champ 45 finit à 78·N + 17 412`); »
    assert.equal(d.champs[44].decalage + d.champs[44].longueur, 78 * N + 17420, `${nom} : le champ 45 finit à 78·N + 17 420`);
    // refondu au lot U1a du J3 (U1-3, décision 125 b : OB_GISEMENT et OB_ETAPE au champ 14, deux Int32 de plus, les champs 15 à 46 décalés de 8 octets ; la trame fait 78·N + 17 432 octets) ; forme d'avant : « assert.equal(d.champs[45].decalage, 78 * N + 17412, `${nom} : le champ 46 commence là`); »
    assert.equal(d.champs[45].decalage, 78 * N + 17420, `${nom} : le champ 46 commence là`);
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
    // à la décision 266 (c) (lot T2b-22), le champ 63 suit le champ 61 : 62 champs, 80·N + 20 324 octets
    assert.equal(d.taille, 80 * N + 20324, `${nom} : fin de la trame`);
    assert.equal(F.tailleTrame(W, H), d.taille);
  }
  // colonnes
  assert.deepEqual([F.SH_SEL, F.SH_HAB], [128, 127]);
  assert.deepEqual([F.OA_TYPE, F.OA_PROGRES, F.OA_TENUS, F.OA_SEUIL, F.OA_R_REF, F.OA_R_RONDE, F.OA_IOTA_MAX, F.OA_FIN, F.OA_LARGEUR],
    [0, 1, 2, 3, 4, 5, 6, 7, 8]);
  assert.deepEqual([F.AA_CODE, F.AA_CIBLE, F.AA_K1, F.AA_X, F.AA_K2, F.AA_Y, F.AA_COUT, F.AA_RAISON, F.AA_LARGEUR], [0, 1, 2, 3, 4, 5, 6, 7, 8]);
});

test('J3-85 (43 à 45) : fabrique → lecteur, chaque valeur relue égale la valeur écrite ; les champs 39 à 42 restent à 0', () => {
  const W = 10, H = 6, N = W * H;
  const SH = (x, y, i) => ((i % 5 === 0) ? F.SH_SEL : 0) | (i % 101);
  const OA = [11, 437, 0, 21, 0, 0, 0, 2400], AA = [F.COMMANDES.deplacerCoeur, 3 * W + 4, 7, 0, 0, 0, 14000, 0];
  const t = fabriquerTrame({ W, H, tic: 77, j3: { selHab: SH, objectifActe: OA, apercuActe: AA } });
  const v = creerLecteur().lire(t);
  assert.ok(v.selHab instanceof Uint8Array && v.objectifActe instanceof Int32Array && v.apercuActe instanceof Int32Array);
  for (let i = 0; i < N; i++) { const x = i % W, y = (i - x) / W; assert.equal(v.selHab[i], SH(x, y, i), `cellule ${i}`); }
  assert.deepEqual(Array.from(v.objectifActe), OA);
  assert.deepEqual(Array.from(v.apercuActe), AA);
  for (const nom of ['relations', 'phage', 'sitesOrgane', 'ambitions']) assert.ok(v[nom].every(x => x === 0), `${nom} à 0`);
  assert.throws(() => fabriquerTrame({ W, H, j3: { objectifActe: new Array(9).fill(0) } }), RangeError);
});

// les colonnes attendues du champ 44, calculées ici depuis l'état du lieu (et non par la fonction qui écrit la trame)
function attendu44(monde) {
  const L = monde.etat.lieu, o = L.objectif, E = L.etatObjectif, org = monde.organismes[1];
  const code = F.OBJECTIFS[o.type];
  if (!(code >= 7 && code <= 12)) return [0, 0, 0, 0, 0, 0, 0, 0];
  const r = [code, E.progres, 0, 0, 0, 0, 0, L.fin];
  if (o.type === 'rive' || o.type === 'poles') { r[2] = E.tenus; r[3] = o.duree; }
  if (o.type === 'stock' || o.type === 'sain') { r[3] = o.quantite; r[7] = o.a; }
  if (o.type === 'sain') r[6] = Math.round(1000 * E.iotaMax);
  if (o.type === 'sortie') { r[3] = E.l0; if (o.avant !== undefined) r[7] = o.avant; }
  if (o.type === 'revenu') {
    let tot = 0; for (const x of org.etat.cumul.extraitGisement) tot += x;
    r[3] = o.part1000; r[4] = Math.round(1000 * E.revenus[o.rondeRef - 1]); r[5] = Math.round(1000 * (tot - E.cumul0) / 30); r[7] = 1800 * o.ronde;
  }
  return r;
}

const OBJECTIFS_ESSAI = {
  sortie: { type: 'sortie', zone: { cx: 52, cy: 52, rayon: 20 }, avant: 2400 },
  stock: { type: 'stock', k: 1, quantite: 40, colonies: 0, a: 1200 },
  sain: { type: 'sain', iota1000: 500, k: 1, quantite: 40, a: 1200 },
  rive: { type: 'rive', cellules: 4, duree: 600, zone: { x0: 46, y0: 46, x1: 58, y1: 58 } },
  poles: { type: 'poles', n: 1, rayon: 6, dCalibre: 0, duree: 600 },
  revenu: { type: 'revenu', rondeRef: 1, ronde: 2, part1000: 800, plancher10: 5 },
};

test('J3-85 (44) : objectifActe égale l\'état de l\'objectif de l\'acte II (six types, couloir, tics 0 à 1 900), 0 à l\'acte I', () => {
  const lecteur = creerLecteur();
  for (const [type, ob] of Object.entries(OBJECTIFS_ESSAI)) {
    const d = lieuCouloir(); d.objectif = ob;
    const P = PARTIE.creerPartie(d, { graine: 1 }), monde = PARTIE.mondeDe(P);
    let vus = 0;
    // (forme de 4a08160 : « while (monde.tic < tic) PARTIE.avancerPartie(P, 1) », qui ne finit pas quand l'issue est
    // décidée — stock et sain à a = 1 200 : avancerPartie ne joue plus aucun tic ; la boucle s'arrête à l'issue)
    for (const tic of [1, 61, 600, 1201, 1801, 1900]) {
      while (monde.tic < tic && PARTIE.avancerPartie(P, 1) > 0);
      PARTIE.republierTrame(P);
      const t = PARTIE.prendreTrame(P), v = lecteur.lire(t.buffer);
      assert.deepEqual(Array.from(v.objectifActe), attendu44(monde), `${type}, tic ${monde.tic}`);
      assert.equal(v.objectifActe[F.OA_TYPE], F.OBJECTIFS[type]);
      vus++;
      PARTIE.rendreTrame(P, t.buffer);
    }
    assert.equal(vus, 6);
    assert.ok(monde.tic >= 61, `${type} : au moins un pouls joué (tic ${monde.tic})`);
  }
  // Éveil (acte I, flocons) : 0 partout
  const P = PARTIE.creerPartie(eveil(), { graine: 1 });
  PARTIE.avancerPartie(P, 61); PARTIE.republierTrame(P);
  const v = lecteur.lire(PARTIE.prendreTrame(P).buffer);
  assert.deepEqual(Array.from(v.objectifActe), [0, 0, 0, 0, 0, 0, 0, 0]);
  assert.ok(v.selHab.every(x => x === 0), 'Éveil : aucun sel, aucun hab');
});

test('J3-85 (43) : selHab — bit 7 du sel sur les cases révélées, round(100·hab) sur les cellules vivantes du joueur (couloir salé)', () => {
  const P = PARTIE.creerPartie(lieuCouloir(), { graine: 1 }), monde = PARTIE.mondeDe(P), org = monde.organismes[1], L = monde.L;
  // une bande de sel sur le couloir (x 50 à 56), et une case de sel au fond, hors de la vue du joueur
  for (let y = 46; y <= 58; y++) for (let x = 50; x <= 56; x++) monde.sel[y * L + x] |= 1;
  monde.sel[52 * L + 95] |= 2;
  const lecteur = creerLecteur();
  let salees = 0, habs = 0;
  for (const tic of [60, 300, 900]) {
    while (monde.tic < tic) PARTIE.avancerPartie(P, 1);
    PARTIE.republierTrame(P);
    const t = PARTIE.prendreTrame(P), v = lecteur.lire(t.buffer);
    for (let i = 0; i < monde.N; i++) {
      const sel = org.revele[i] !== 0 && monde.sel[i] !== 0 ? 128 : 0, hab = monde.proprio[i] === 1 ? Math.round(100 * monde.hab[i]) : 0;
      assert.equal(v.selHab[i], sel | hab, `tic ${monde.tic}, cellule ${i}`);
      if (sel) salees++;
      if (hab > 0) habs++;
    }
    PARTIE.rendreTrame(P, t.buffer);
  }
  assert.ok(salees > 0 && habs > 0, `des cases salées vues (${salees}) et des hab non nuls (${habs})`);
});

// Refondu au lot E4 du J3 (partie 3 § 5 : « hors des lieux à sites, le champ 41 existe et vaut −1 sur la colonne piste ») :
// sitesOrgane porte −1 en colonne piste de chaque ligne vide, 0 ailleurs. Forme d'avant : sitesOrgane dans la liste des
// champs tout à 0, « for (const nom of ['relations', 'phage', 'sitesOrgane', 'ambitions', 'apercuActe']) assert.ok(v[nom].every(x
// => x === 0), ...) ».
test('J3-85 (39 à 42, 45) : une trame de la logique porte 0 aux champs réservés et à apercuActe hors du fantôme', () => {
  const P = PARTIE.creerPartie(lieuCouloir(), { graine: 1 }), monde = PARTIE.mondeDe(P), lecteur = creerLecteur();
  for (const tic of [1, 60, 61, 600]) {
    while (monde.tic < tic) PARTIE.avancerPartie(P, 1);
    for (const republier of [false, true]) {
      if (republier) PARTIE.republierTrame(P);
      const t = PARTIE.prendreTrame(P);
      if (t === null) continue;
      const v = lecteur.lire(t.buffer);
      for (const nom of ['relations', 'phage', 'ambitions', 'apercuActe']) assert.ok(v[nom].every(x => x === 0), `tic ${monde.tic}, ${nom} à 0`);
      assert.ok(v.sitesOrgane.every((x, k) => x === (k % 16 === 0 ? -1 : 0)), `tic ${monde.tic}, sitesOrgane : −1 en colonne piste, 0 ailleurs`);
      PARTIE.rendreTrame(P, t.buffer);
    }
  }
});

// Ajout après la contre-épreuve d'I2 (contre-i2.md, m1) : la garde « cellule vivante du joueur » des bits 0 à 6 du champ
// 43. Une cellule morte n'a plus de hab (retirer, monde.js, remet les champs « vivants » à 0 : la coupe d'une cellule
// habituée le montre) ; mais habituer (sel.js) habitue les cellules de tous les organismes, et une rivale sur du sel a
// donc un hab non nul que le champ 43, qui ne parle que du joueur, ne doit pas porter. Montage : la maille d'Éveil à
// l'acte II, une rivale (souche 3) sur un gisement à l'est, du sel sous elle.
function lieuRivaleSalee() {
  const d = sansS1(eveil());  // (S1 : un lieu de l'acte II fabriqué, sans les données S1 d'Éveil)
  d.nom = 'essaiSelRivale'; d.rang = 4; d.acte = 2; d.nutriments = 2; d.refLieu = 300; d.succession = false; d.observateur = null;
  const g = d.gisements.length;
  d.gisements.push({ numero: g, x: 86, y: 52, rayon: 2, parCellule: 40, richesse10: 15, odorat: 6 });
  d.notions = ['appel', 'cran', 'poussee', 'coupe'];
  d.rivales = [{ souche: 3, numero: 2, depart: { x: 86, y: 52 }, goutte: 40, gisementSous: g, jetons: 3, humeur: 0, genome: 'sauvage', retenue: 1,
    notions: ['appel', 'cran', 'poussee', 'coupe'] }];
  d.fin = 3000;
  d.objectif = { type: 'stock', k: 1, quantite: 100, colonies: 0, a: 2400 };
  return d;
}

test('J3-85 (43) : les bits 0 à 6 ne portent que le hab des cellules vivantes du joueur — 0 sur une rivale habituée, 0 sur une cellule coupée', () => {
  const lecteur = creerLecteur();
  // une rivale habituée au sel
  const P = PARTIE.creerPartie(lieuRivaleSalee(), { graine: 1 }), monde = PARTIE.mondeDe(P), L = monde.L;
  for (let y = 40; y <= 64; y++) for (let x = 74; x <= 98; x++) monde.sel[y * L + x] |= 1;
  let rivales = 0;
  for (const tic of [60, 300]) {
    while (monde.tic < tic) PARTIE.avancerPartie(P, 1);
    PARTIE.republierTrame(P);
    const t = PARTIE.prendreTrame(P), v = lecteur.lire(t.buffer);
    for (let i = 0; i < monde.N; i++) {
      if (monde.proprio[i] !== 2 || !(monde.hab[i] > 0)) continue;
      rivales++;
      assert.equal(v.selHab[i] & F.SH_HAB, 0, `tic ${monde.tic}, cellule ${i} de la rivale (hab ${monde.hab[i]})`);
    }
    PARTIE.rendreTrame(P, t.buffer);
  }
  assert.ok(rivales > 0, 'des cellules de la rivale habituées');
  // une cellule habituée du joueur, coupée : plus de hab, 0 au champ 43
  const Q = PARTIE.creerPartie(lieuCouloir(), { graine: 1 }), mq = PARTIE.mondeDe(Q), Lq = mq.L;
  for (let y = 46; y <= 58; y++) for (let x = 50; x <= 56; x++) mq.sel[y * Lq + x] |= 1;
  PARTIE.avancerPartie(Q, 600);
  const visees = [];
  for (let i = 0; i < mq.N; i++) if (mq.proprio[i] === 1 && mq.hab[i] > 0 && Math.abs(i % Lq - 57) <= 1 && Math.abs((i - i % Lq) / Lq - 58) <= 1) visees.push(i);
  assert.ok(visees.length > 0, 'des cellules habituées autour de (57, 58)');
  PARTIE.soumettreJoueur(Q, { type: 'couper', x0: 57, y0: 58, x1: 57, y1: 58 });
  PARTIE.avancerPartie(Q, 1);
  PARTIE.republierTrame(Q);
  const v = lecteur.lire(PARTIE.prendreTrame(Q).buffer);
  let coupees = 0;
  for (const i of visees) {
    if (mq.proprio[i] === 1) continue;
    coupees++;
    assert.equal(mq.hab[i], 0, `cellule ${i} coupée : hab remis à 0`);
    assert.equal(v.selHab[i] & F.SH_HAB, 0, `cellule ${i} coupée : 0 au champ 43`);
  }
  assert.ok(coupees > 0, 'des cellules habituées coupées');
});
