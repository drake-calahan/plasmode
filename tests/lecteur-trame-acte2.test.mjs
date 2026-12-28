// J3-85, champs 36 à 38 (cahier du jalon 3, partie 5 § 10.A ; lot I1) : la lecture des champs de l'acte II par l'écran.
// Une trame fabriquée (tests/aides/fabrique-trame.mjs, clé `j3`) porte des valeurs connues aux champs 36 (P des cellules),
// 37 (tissus) et 38 (Retenue) ; le lecteur (src/interface/lecteur-trame.js) les relit, et vue-ecran.js en tire ce que
// l'écran montre : celluleActe2 (mt, satisfaction et stock de P, type de tissu, changement en attente), retenueDe (cran,
// plafond, colonie, équilibre, épuisement, P prévu, ou null sans colonie) et nutrimentsEnJeu (K, lu aux plafonds du
// champ 11). Puis une trame écrite par la logique sur une partie réelle (la scène colonie de partie.js, graine 1 : aucun
// lieu de l'acte II n'est encore livré, lot L1) est relue et comparée au monde.
// Seuil (§ 10.A) : chaque valeur relue égale la valeur écrite (Float32 à l'égalité binaire, entiers exacts) ; la taille de
// la trame égale la formule de la disposition ; tout décalage est aligné sur 4.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as F from '../src/logique/trame-format.js';
import * as PARTIE from '../src/jeu/partie.js';
import * as TISSU from '../src/logique/tissu.js';
import * as R from '../src/logique/retenue.js';
import { creerLecteur } from '../src/interface/lecteur-trame.js';
import * as VUE from '../src/interface/vue-ecran.js';
import { fabriquerTrame } from './aides/fabrique-trame.mjs';

const f32 = Math.fround;
const CARTE = [
  '##########',
  '#1111....#',
  '#1111..22#',
  '#11.....2#',
  '#........#',
  '##########',
];
const W = 10, H = 6, N = W * H;
// des valeurs connues, différentes par cellule, qui ne tiennent pas toutes en Float32 sans arrondi
const CP = (x, y, i) => [0.1 * i + 1 / 3, (i % 7) / 7, 2.5 * x + y / 9];
const TI = (x, y, i) => (i % 7) | (i % 3 === 0 ? F.TI_ATTENTE : 0);
const RETENUE = [
  [0, 2, 101.25, 104.72135925292969, -1, 1.9876],
  null,
  [2, -1, 33.3, -1, 17, 6.5],
  [1, 4, 80.000001, 80, 600, 3.999],
];
const GISEMENTS = [
  { numero: 0, x: 2, y: 2, reste: 101.25 },
  { numero: 3, x: 7, y: 3, reste: 12 },
  { numero: 1, x: 5, y: 4, reste: 33.3 },
  { numero: 2, x: 4, y: 1, reste: 80 },
];

function trame(o = {}) {
  return fabriquerTrame({
    carte: CARTE, tic: 1234, revele: true, gisements: GISEMENTS,
    coeurs: o.coeurs ?? [{ x: 1, y: 1, tresor: [40, 12, 0], plafond: [120, 60, 0] }],
    j3: o.j3 ?? { cellulesP: CP, tissus: TI, retenue: RETENUE },
  });
}

test('J3-85 (36 à 38) : fabrique → lecteur, chaque valeur relue égale la valeur écrite (Float32 à l\'égalité binaire, entiers exacts)', () => {
  const v = creerLecteur().lire(trame());
  assert.ok(v.cellulesP instanceof Float32Array && v.tissus instanceof Uint8Array && v.retenue instanceof Float32Array);
  for (let i = 0; i < N; i++) {
    const x = i % W, y = (i - x) / W, joueur = CARTE[y][x] === '1';
    const attendu = joueur ? CP(x, y, i).map(f32) : [0, 0, 0];
    assert.deepEqual(Array.from(v.cellulesP.subarray(3 * i, 3 * i + 3)), attendu, `cellule ${i} : champ 36`);
    assert.equal(v.tissus[i], joueur ? TI(x, y, i) : 0, `cellule ${i} : champ 37`);
  }
  for (let r = 0; r < F.RE_LIGNES; r++) {
    const l = Array.from(v.retenue.subarray(F.RE_LARGEUR * r, F.RE_LARGEUR * (r + 1)));
    // refondu à la tâche I1b du J3 (décision 82 d : 9 colonnes au champ 38 ; la fabrique met −1 aux colonnes non données) ;
    // forme d'avant : « RETENUE[r] ? RETENUE[r].map(f32) : [-1, -1, -1, -1, -1, -1] »
    const attendu = Array.from({ length: F.RE_LARGEUR }, (_, c) => (RETENUE[r] && c < RETENUE[r].length ? f32(RETENUE[r][c]) : -1));
    assert.deepEqual(l, attendu, `ligne ${r} : champ 38`);
  }
  // l'égalité binaire, relue sans le lecteur, octet par octet
  const t = trame(), o = new DataView(t), P = F.disposition(W, H).parties;
  for (let k = 0; k < 3 * N; k++) assert.equal(o.getUint32(P.cellulesP.decalage + 4 * k, true), new Uint32Array(new Float32Array([v.cellulesP[k]]).buffer)[0]);
});

test('J3-85 (36 à 38) : la taille de la trame égale la formule de la disposition, chaque décalage est aligné sur 4', () => {
  for (const [w, h] of [[2, 2], [10, 6], [32, 16], [114, 114], [120, 90]]) {
    const d = F.disposition(w, h), n = w * h;
    // refondu à la tâche I1b du J3 (décision 82 d : le champ 38 gagne les colonnes RE_EQ_0 à RE_EQ_2, 32 × 9 Float32, 1 152 octets ; les essais de taille refondus une fois) ; forme d'avant : « 76 * n + 14580 »
    // refondu à la tâche I2 du J3 (décisions 85 d et 89 b : les champs 39 à 45 suivent le champ 38, la trame fait 78·N + 17 412 octets ; les essais de taille refondus une fois) ; forme d'avant : « 76 * n + 14964 »
    // refondu à la tâche I2b du J3 (décision 92 e : le champ 46, autodigestion, suit le champ 45 ; la trame fait 78·N + 17 424 octets ; les essais de taille refondus une fois) ; forme d'avant : « assert.equal(d.taille, 78 * n + 17412, …) »
    // refondu au lot U1a du J3 (U1-3, décision 125 b : OB_GISEMENT et OB_ETAPE au champ 14, deux Int32 de plus, les champs 15 à 46 décalés de 8 octets ; la trame fait 78·N + 17 432 octets) ; forme d'avant : « assert.equal(d.taille, 78 * n + 17424, `${w} × ${h} : taille`); »
    // refondu au lot V1 du J3 (décision 148 b : le champ 47, « Voies de la rivale », Int32 × 4, suit le champ 46 ; la trame fait 78·N + 17 448 octets) ; forme d'avant : « assert.equal(d.taille, 78 * n + 17432, `${w} × ${h} : taille`); »
    // refondu au lot S1-1a (docs/v2/s1/SPEC.md § 3.1 : le champ 50, « Ordres et routes », Int32 × 6 × 17, suit le champ 47, 48 et 49 réservés ; la trame fait 78·N + 17 856 octets) ; forme d'avant : « assert.equal(d.taille, 78 * n + 17448, `${w} × ${h} : taille`); »
    // refondu au lot S1-1c (docs/v2/s1/SPEC.md § 2.11, § 2.17 et § 3.1 : les champs 48, « Échéances », Int32 × 6 × 8, et 49, « Budget du pouls », Float32 × 8, suivent le champ 50 ; la trame fait 78·N + 18 080 octets) ; forme d'avant : « assert.equal(d.taille, 78 * n + 17856, `${w} × ${h} : taille`); »
    // refondu à la décision 162 (e) (cahier du J3, § 0.44 : le champ 51, « Vivres de la rivale », Int32 × 6, suit le champ 49 ; la trame fait 78·N + 18 104 octets) ; forme d'avant : « assert.equal(d.taille, 78 * n + 18080, `${w} × ${h} : taille`); »
    // refondu à la décision 172 (c) (cahier du J3, § 0.54 : les champs 52, « Chemins des cœurs », Int32 × 9 × 4, et 53, « Portée de la Lame », Uint8 × N, suivent le champ 51 ; la trame fait 79·N + 18 248 octets) ; forme d'avant : « assert.equal(d.taille, 78 * n + 18104, `${w} × ${h} : taille`); »
    // refondu à la décision 194 (b et d) (cahier du J3, § 0.76 : le champ 54, « Coups du joueur sur la rivale », Int32 × 9, suit le champ 53 ; le champ 55, « Comptes du gain », Float32 × 44, le suit ; puis à la décision 182 (c), § 0.64 : le champ 56, « Chemins de la Poussée », Int32 × 30 × 2, suit le champ 55 ; la trame fait 79·N + 18 700 octets) ; forme d'avant : « assert.equal(d.taille, 79 * n + 18248, `${w} × ${h} : taille`); »
    // refondu à la décision 203 (d) (cahier du J3, § 0.85 : le champ 58, « Seconds cœurs et cœur pressé », Int32 8 × 8 puis × 6, suit le champ 56 ; la trame fait 79·N + 18 980 octets) ; forme d'avant : « 79 * n + 18700 »
    // refondu à la décision 199 (b) (cahier du J3, § 0.81 : le champ 59, « Passages des Appels », Int32 × 18 × 6, suit le champ 56 ; la trame fait 79·N + 19 132 octets) ; forme d'avant : « assert.equal(d.taille, 79 * n + 18700, `${w} × ${h} : taille`); »
    // à la quatrième réunion (T2b-5 et T2b-1c), les deux ensemble : 58, puis 59, 79·N + 19 412 octets
    // à la réunion de T3-1 (décision 230 a : le champ 60, trajets) et de T2b-10 (décisions 218 et 224 d), les champs 57 et 61 suivent le champ 60 : 61 champs, 80·N + 20 208 octets
    // à la décision 266 (c) (lot T2b-22), le champ 63 suit le champ 61 : 62 champs, 80·N + 20 328 octets
    assert.equal(d.taille, 80 * n + 20328, `${w} × ${h} : taille`);
    assert.equal(F.tailleTrame(w, h), d.taille);
    for (const nom of ['cellulesP', 'tissus', 'retenue']) assert.equal(d.parties[nom].decalage % 4, 0, `${w} × ${h} : ${nom} aligné sur 4`);
    const v = creerLecteur().lire(fabriquerTrame({ W: w, H: h }));
    assert.equal(v.cellulesP.byteOffset, d.parties.cellulesP.decalage); assert.equal(v.cellulesP.length, 3 * n);
    assert.equal(v.tissus.byteOffset, d.parties.tissus.decalage); assert.equal(v.tissus.length, n);
    // refondu à la tâche I1b du J3 (décision 82 d, essais de taille refondus une fois, reste de 1e66926) ; forme d'avant : « v.retenue.length, 192 »
    assert.equal(v.retenue.byteOffset, d.parties.retenue.decalage); assert.equal(v.retenue.length, 288);
  }
});

test('J3-85 (36 à 38) : vue-ecran — celluleActe2, retenueDe (null sans colonie), nutrimentsEnJeu (K aux plafonds du champ 11)', () => {
  const v = creerLecteur().lire(trame());
  const s = {};
  for (let i = 0; i < N; i++) {
    const x = i % W, y = (i - x) / W, joueur = CARTE[y][x] === '1', c = VUE.celluleActe2(v, i, s);
    assert.equal(c, s, 'la sortie donnée est remplie');
    const [mt, sat, stock] = joueur ? CP(x, y, i).map(f32) : [0, 0, 0];
    assert.deepEqual({ ...c }, { mt, sat, stock, type: joueur ? TI(x, y, i) & 7 : 0, attente: joueur && i % 3 === 0 }, `cellule ${i}`);
  }
  assert.equal(VUE.celluleActe2(v, -1), null); assert.equal(VUE.celluleActe2(v, N), null);
  for (let r = 0; r < F.RE_LIGNES; r++) {
    const l = VUE.retenueDe(v, r);
    if (!RETENUE[r]) { assert.equal(l, null, `ligne ${r} : sans colonie`); continue; }
    const [cran, plafond, colonie, equilibre, epuisement, prevu] = RETENUE[r].map(f32);
    assert.deepEqual(l, { rang: r, numero: GISEMENTS[r].numero, cran, plafond, colonie, equilibre, epuisement, prevu }, `ligne ${r}`);
  }
  assert.equal(VUE.retenueDe(v, 32), null); assert.equal(VUE.retenueDe(v, -1), null);
  assert.equal(VUE.nutrimentsEnJeu(v), 2, 'S et P');
  assert.equal(VUE.nutrimentsEnJeu(creerLecteur().lire(trame({ coeurs: [{ x: 1, y: 1, plafond: [15, 0, 0] }] }))), 1, 'acte I');
  assert.equal(VUE.nutrimentsEnJeu(creerLecteur().lire(trame({ coeurs: [{ x: 1, y: 1, plafond: [200, 80, 45] }] }))), 3, 'K = 3');
  assert.equal(VUE.nutrimentsEnJeu(creerLecteur().lire(trame({ coeurs: [null, { x: 2, y: 1, plafond: [120, 60, 0] }].filter(Boolean) }))), 2);
  assert.equal(VUE.nutrimentsEnJeu(creerLecteur().lire(trame({ coeurs: [] }))), 1, 'sans cœur : S seul');
});

test('J3-85 (36 à 38) : une trame écrite par la logique (scène colonie, graine 1) est relue et comparée au monde', () => {
  const P = PARTIE.creerPartie({ scene: 'colonie', cran: 1 }, { graine: 1 }), monde = PARTIE.mondeDe(P), org = monde.organismes[1];
  const lecteur = creerLecteur();
  let vues = 0;
  for (const tic of [60, 600]) {
    while (monde.tic < tic) PARTIE.avancerPartie(P, 1);
    PARTIE.republierTrame(P);
    const t = PARTIE.prendreTrame(P), v = lecteur.lire(t.buffer), sK = monde.travail.sK[1], s = {};
    assert.equal(v.tic, monde.tic - 1, 'la trame du dernier tic joué');
    assert.equal(t.buffer.byteLength >= F.tailleTrame(monde.L, monde.H), true);
    for (let i = 0; i < monde.N; i++) {
      const c = VUE.celluleActe2(v, i, s);
      if (monde.proprio[i] !== 1) { assert.deepEqual([c.mt, c.sat, c.stock, c.type, c.attente], [0, 0, 0, 0, false], `cellule ${i}`); continue; }
      const stock = (org.P.capacite[1] * monde.m[i] + org.P.capaciteVeine[1] * monde.vol[i]) * monde.phi[1][i] + monde.provision[1][i];
      assert.deepEqual([c.mt, c.sat, c.stock, c.type, c.attente],
        [f32(TISSU.matiereTissu(monde, 1, i)), f32(sK[i]), f32(stock), monde.typeTissu[i], TISSU.typeEnAttente(monde, i)], `tic ${tic}, cellule ${i}`);
    }
    for (let r = 0; r < F.RE_LIGNES; r++) {
      const l = VUE.retenueDe(v, r), n = v.gisements[F.GI_LARGEUR * r + F.GI_NUMERO];
      if (n < 0 || !R.estColonie(monde, n + 1)) { assert.equal(l, null, `tic ${tic}, ligne ${r}`); continue; }
      vues++;
      const a = R.apercuRetenue(monde, org, n, org.retenue[n]);
      assert.equal(l.numero, n); assert.equal(l.cran, org.retenue[n]); assert.equal(l.plafond, [2, 4, -1][org.retenue[n]]);
      assert.equal(l.colonie, f32(R.populationColonie(monde, n + 1)), `tic ${tic} : N`);
      assert.equal(l.prevu, f32(a.parPouls), `tic ${tic} : P prévu`); assert.equal(l.equilibre, f32(a.equilibre), `tic ${tic} : N*`);
      assert.equal(l.epuisement, f32(a.epuisement), `tic ${tic} : épuisement`);
    }
    assert.equal(VUE.nutrimentsEnJeu(v), monde.K);
    PARTIE.rendreTrame(P, t.buffer);
  }
  assert.equal(vues, 2, 'la colonie est vue aux deux tics');
});

// Décision 82 (d) du cahier du J3 (tâche I1b ; mineur m5 de docs/v2/j3/contre-i1.md) : le champ 38 gagne trois colonnes,
// RE_EQ_0 à RE_EQ_2, N* de chaque cran (−1 s'il n'existe pas), écrites par la logique d'après apercuRetenue ;
// vue-ecran.equilibreCran(vue, rang, cran) les relit (null sans colonie, hors des 32 lignes ou hors des crans 0 à 2).
// Trame fabriquée (les colonnes données égales à l'écrit, −1 sinon), puis la scène colonie (graine 1) aux tics 60, 300,
// 599 et 600, chaque ligne à colonie comparée à apercuRetenue(monde, org, numero, cran).equilibre pour les trois crans.
test('décision 82 (d) : equilibreCran relit RE_EQ_0 à RE_EQ_2 (N* de chaque cran), égaux à apercuRetenue (scène colonie, graine 1)', () => {
  assert.deepEqual([F.RE_EQ_0, F.RE_EQ_1, F.RE_EQ_2, F.RE_LARGEUR], [6, 7, 8, 9]);
  assert.equal(typeof VUE.equilibreCran, 'function', 'vue-ecran.js doit exporter equilibreCran');
  const lignes = RETENUE.map(l => (l ? [...l, 104.72, 80, -1] : null));
  const v = creerLecteur().lire(trame({ j3: { cellulesP: CP, tissus: TI, retenue: lignes } }));
  for (let r = 0; r < F.RE_LIGNES; r++) {
    for (const k of [0, 1, 2]) {
      const e = VUE.equilibreCran(v, r, k);
      if (!lignes[r]) { assert.equal(e, null, `ligne ${r}, cran ${k} : sans colonie`); continue; }
      assert.equal(e, f32(lignes[r][6 + k]), `ligne ${r}, cran ${k}`);
    }
    if (lignes[r]) { assert.equal(VUE.equilibreCran(v, r, 3), null); assert.equal(VUE.equilibreCran(v, r, -1), null); }
  }
  assert.equal(VUE.equilibreCran(v, 32, 0), null);
  const P = PARTIE.creerPartie({ scene: 'colonie', cran: 1 }, { graine: 1 }), monde = PARTIE.mondeDe(P), org = monde.organismes[1], lecteur = creerLecteur();
  let vues = 0;
  for (const tic of [60, 300, 599, 600]) {
    while (monde.tic < tic) PARTIE.avancerPartie(P, 1);
    PARTIE.republierTrame(P);
    const t = PARTIE.prendreTrame(P), w = lecteur.lire(t.buffer);
    for (let r = 0; r < F.RE_LIGNES; r++) {
      const n = w.gisements[F.GI_LARGEUR * r + F.GI_NUMERO];
      if (n < 0 || !R.estColonie(monde, n + 1)) continue;
      vues++;
      for (const k of [0, 1, 2]) assert.equal(VUE.equilibreCran(w, r, k), f32(R.apercuRetenue(monde, org, n, k).equilibre), `tic ${tic}, ligne ${r}, cran ${k}`);
    }
    PARTIE.rendreTrame(P, t.buffer);
  }
  assert.ok(vues >= 4, `${vues} lignes à colonie relues`);
});
