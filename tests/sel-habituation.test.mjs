// J3-61, première moitié (cahier du jalon 3, partie 4 § 5, J3-61 ; § 2.3 : sel et habituation ; lot L1) : sur des scènes
// fabriquées (scenes.js, ou un monde construit ici), les points 1, 2, 3 et 7 du critère :
//   (1) une cellule à hab = h sur le sel, isolée et sans transport : après 60 tics d'autodigestion,
//       m = m0·(1 − 0,005(1 − h))^60, pour h ∈ {0 ; 0,5 ; 1} ; le brûlé reçoit exactement la perte, et mt baisse au
//       prorata (le stock mobile reste le même : la concentration suit, comme dans ajusterTissu) ;
//   (2) à la fin de pouls, hab +0,1 sur le sel et −0,02 hors du sel, bornée à [0 ; 1] ; jamais à un autre tic ;
//   (3) une cellule née prend le hab de sa mère ; une cellule morte rend le sien à 0 ;
//   (7) la matière est exacte à chaque tic d'une scène salée, et un instantané pris pendant le sel et rejoué donne la
//       même empreinte.
// Mutations qui doivent faire échouer l'essai : (a) hab non hérité (point 3) ; (b) autodigestion rendue au stock
// (point 1 : le brûlé, la provision) ; (c) habituation à chaque tic (point 2, essai « jamais à un autre tic »).
// Les points 4 à 6 (interventions 2 et 3 du laborantin, niveau) sont dans tests/laborantin-acte2.test.mjs.
//
// Montage : sel.js, neuf au lot L1, est importé par espace de noms (un nom absent fait échouer l'essai sur sa valeur,
// pas au chargement).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { creerMonde, avancer, matiere, instantane, restaurer, empreinteMonde, retirer } from '../src/logique/monde.js';
import { installerRegles } from '../src/logique/regles.js';
import { creerCorps, naitre } from '../src/logique/corps.js';
import { placerCoeur } from '../src/logique/coeur.js';
import { matiereTissu } from '../src/logique/tissu.js';
import * as SCENES from '../src/logique/scenes.js';

const SEL = await import('../src/logique/sel.js').catch(() => ({}));

const proche = (x, y, tol = 1e-12) => Math.abs(x - y) <= tol * Math.max(1, Math.abs(y));
const f32 = Math.fround;

// un monde de 9 × 9 à deux nutriments, acte II : une seule cellule vivante au centre (son cœur à côté, sur une autre
// cellule, pour que la cellule mesurée ne porte pas de cœur), rien d'autre ; aucun pas du tic n'est joué
function celluleIsolee(h) {
  const monde = creerMonde({ largeur: 9, hauteur: 9, graine: 1, nutriments: 2 });
  installerRegles(monde, { structures: false });
  monde.etat.acte = 2;
  const org = creerCorps(monde, { nom: 'joueur', joueur: true });
  const i = 4 * 9 + 4, c = 4 * 9 + 6;
  naitre(monde, org, i, 0.8); naitre(monde, org, c, 0.8);
  placerCoeur(monde, org, c);
  for (let k = 0; k < 2; k++) { monde.phi[k][i] = 0.6; monde.provision[k][i] = 0.3; monde.mtEcart[k][i] = 0.01 * (k + 1); }
  monde.sel[i] = 1; monde.hab[i] = h;
  return { monde, org, i };
}

test('J3-61 (1) : 60 tics d\'autodigestion sur le sel donnent m0·(1 − 0,005(1 − h))^60 ; le brûlé reçoit la perte, mt baisse au prorata', () => {
  assert.equal(typeof SEL.autodigerer, 'function', 'sel.js exporte autodigerer');
  for (const h of [0, 0.5, 1]) {
    const { monde, org, i } = celluleIsolee(h);
    const m0 = monde.m[i], mt0 = [matiereTissu(monde, 0, i), matiereTissu(monde, 1, i)], b0 = [monde.brule[0], monde.brule[1]];
    const stock0 = [0, 1].map(k => (org.P.capacite[k] * m0 + org.P.capaciteVeine[k] * monde.vol[i]) * monde.phi[k][i]);
    const prov0 = [monde.provision[0][i], monde.provision[1][i]], M0 = [matiere(monde, 0), matiere(monde, 1)];
    for (let t = 0; t < 60; t++) SEL.autodigerer(monde);
    const attendu = m0 * Math.pow(1 - 0.005 * (1 - h), 60);
    assert.ok(proche(monde.m[i], attendu), `h ${h} : m ${monde.m[i]} contre ${attendu}`);
    for (let k = 0; k < 2; k++) {
      const mt = matiereTissu(monde, k, i);
      assert.ok(proche(mt / mt0[k], monde.m[i] / m0), `h ${h}, k ${k} : mt au prorata de m (${mt / mt0[k]} contre ${monde.m[i] / m0})`);
      assert.ok(proche(monde.brule[k] - b0[k], mt0[k] - mt), `h ${h}, k ${k} : le brûlé reçoit exactement la perte`);
      assert.equal(monde.provision[k][i], prov0[k], `h ${h}, k ${k} : rien n'est rendu au stock (Choix du § 2.3)`);
      const stock = (org.P.capacite[k] * monde.m[i] + org.P.capaciteVeine[k] * monde.vol[i]) * monde.phi[k][i];
      assert.ok(proche(stock, stock0[k]), `h ${h}, k ${k} : le stock mobile reste le même`);
      assert.ok(proche(matiere(monde, k), M0[k]), `h ${h}, k ${k} : matière exacte`);
    }
    if (h === 1) assert.equal(monde.m[i], m0, 'h = 1 : aucune perte');
  }
});

// Essai neuf de la contre-épreuve de L1 (docs/v2/j3/contre-l1.md, m2 ; mutation C11, la perte hors des Pertes de
// l'organisme, survivait) : la perte d'autodigestion entre aux Pertes de l'organisme (cumul `pertes`), et aux Pertes du
// délié (`pertesDelie`) pour une cellule déliée seulement. (Le cahier écrit une ligne « Autodigestion » des Pertes : L1
// n'en fait pas une ligne propre, écart au rapport, au directeur.)
test('J3-61 (1) : la perte d\'autodigestion entre aux Pertes de l\'organisme, et aux Pertes du délié pour une cellule déliée', () => {
  for (const delie of [false, true]) {
    const { monde, org, i } = celluleIsolee(0);
    if (delie) monde.tDelie[i] = 0;
    const cu = org.etat.cumul, mt0 = [matiereTissu(monde, 0, i), matiereTissu(monde, 1, i)];
    const p0 = Array.from(cu.pertes), pd0 = Array.from(cu.pertesDelie);
    for (let t = 0; t < 60; t++) SEL.autodigerer(monde);
    for (let k = 0; k < 2; k++) {
      const perte = mt0[k] - matiereTissu(monde, k, i);
      assert.ok(perte > 0, `k ${k} : une perte`);
      assert.ok(proche(cu.pertes[k] - p0[k], perte), `délié ${delie}, k ${k} : aux Pertes (${cu.pertes[k] - p0[k]} contre ${perte})`);
      assert.ok(proche(cu.pertesDelie[k] - pd0[k], delie ? perte : 0), `délié ${delie}, k ${k} : aux Pertes du délié seulement pour une cellule déliée`);
    }
  }
});

test('J3-61 (1) : hors du sel, une cellule ne perd rien ; une case de sel sans cellule ne fait rien', () => {
  const { monde, i } = celluleIsolee(0);
  monde.sel[i] = 0; monde.sel[i + 1] = 1;
  const m0 = monde.m[i], b0 = [monde.brule[0], monde.brule[1]];
  for (let t = 0; t < 60; t++) SEL.autodigerer(monde);
  assert.equal(monde.m[i], m0);
  assert.deepEqual([monde.brule[0], monde.brule[1]], b0);
});

test('J3-61 (2) : à la fin de pouls, hab +0,1 sur le sel, −0,02 hors du sel, bornée à [0 ; 1]', () => {
  assert.equal(typeof SEL.habituer, 'function', 'sel.js exporte habituer');
  const cas = [[1, 0, 0.1], [1, 0.3, 0.4], [1, 0.95, 1], [1, 1, 1], [0, 0.5, 0.48], [0, 0.01, 0], [0, 0, 0]];
  for (const [sel, h, attendu] of cas) {
    const { monde, i } = celluleIsolee(h);
    monde.sel[i] = sel;
    SEL.habituer(monde);
    const voulu = sel ? Math.min(1, f32(h) + 0.1) : Math.max(0, f32(h) - 0.02);
    assert.equal(monde.hab[i], f32(voulu), `sel ${sel}, hab ${h} : ${monde.hab[i]} contre ${voulu}`);
    assert.ok(Math.abs(monde.hab[i] - attendu) < 1e-6, `sel ${sel}, hab ${h} → ${attendu}`);
  }
});

test('J3-61 (2) : dans le tic, l\'habituation ne joue qu\'en fin de pouls (tic ≡ 59 mod 60)', () => {
  const { monde, org } = SCENES.sceneColonie({ graine: 1 });
  for (let a = 0; a < org.n; a++) monde.sel[org.liste[a]] = 1;
  const avant = new Float32Array(monde.N);
  let changes = 0;
  for (let t = 0; t < 130; t++) {
    avant.set(monde.hab);
    const tic = monde.tic;
    avancer(monde);
    let change = false;
    for (let a = 0; a < org.n; a++) { const i = org.liste[a]; if (monde.hab[i] !== avant[i]) change = true; }
    if (tic % 60 === 59) { assert.ok(change, `tic ${tic} : fin de pouls, hab change`); changes++; }
    else assert.ok(!change, `tic ${tic} : hab ne change pas hors de la fin de pouls`);
  }
  assert.equal(changes, 2);
  assert.ok(Math.abs(monde.hab[org.liste[0]] - 0.2) < 1e-6, 'deux fins de pouls sur le sel : hab 0,2');
});

test('J3-61 (3) : une cellule née prend le hab de sa mère ; une cellule morte rend le sien à 0', () => {
  const { monde, org } = SCENES.sceneReference({ graine: 3 });
  const h = f32(0.7);
  for (let a = 0; a < org.n; a++) monde.hab[org.liste[a]] = h;
  const n0 = org.n, nees = new Set();
  const vivantes = () => { const s = new Set(); for (let a = 0; a < org.n; a++) s.add(org.liste[a]); return s; };
  let avant = vivantes();
  // la scène de référence est de l'acte I : l'habituation n'y joue pas (sel.js), hab ne bouge que par les naissances
  assert.ok(!(monde.etat.acte >= 2));
  while (monde.tic < 600) {
    avancer(monde);
    const apres = vivantes();
    for (const i of apres) if (!avant.has(i)) nees.add(i);
    avant = apres;
  }
  assert.ok(nees.size > 0 && org.n > n0, `des cellules sont nées (${nees.size})`);
  for (const i of nees) if (monde.proprio[i] === org.id) assert.equal(monde.hab[i], h, `cellule ${i}, née : le hab de sa mère`);
  const i = org.liste[org.n - 1];
  assert.equal(monde.hab[i], h);
  retirer(monde, i);
  assert.equal(monde.hab[i], 0, 'une cellule morte rend son hab à 0');
});

test('J3-61 (2, 3) : habMoyenne rend la moyenne de hab sur les cellules vivantes de l\'organisme', () => {
  assert.equal(typeof SEL.habMoyenne, 'function', 'sel.js exporte habMoyenne');
  const { monde, org } = SCENES.sceneColonie({ graine: 1 });
  let s = 0;
  for (let a = 0; a < org.n; a++) { const v = f32((a % 5) / 4); monde.hab[org.liste[a]] = v; s += v; }
  assert.ok(proche(SEL.habMoyenne(monde, org), s / org.n));
  monde.hab[0] = 1;   // (une case hors du corps ne compte pas)
  assert.ok(proche(SEL.habMoyenne(monde, org), s / org.n));
});

test('J3-61 (7) : la matière est exacte à chaque tic d\'une scène salée ; un instantané pris dans le sel et rejoué donne la même empreinte', () => {
  const scene = () => {
    const r = SCENES.sceneColonie({ graine: 2 });
    for (let i = 0; i < r.monde.N; i++) if (i % r.monde.L < 16) r.monde.sel[i] = 1;   // la moitié ouest, où est le cœur
    return r;
  };
  const { monde, org } = scene();
  const M0 = [matiere(monde, 0), matiere(monde, 1)];
  let s = null;
  for (let t = 0; t < 400; t++) {
    avancer(monde);
    for (let k = 0; k < 2; k++) assert.ok(proche(matiere(monde, k), M0[k]), `tic ${monde.tic}, matière ${k} : ${matiere(monde, k)} contre ${M0[k]}`);
    if (monde.tic === 150) s = instantane(monde);
  }
  // le sel a mordu : la biomasse du corps a baissé là où il y a du sel, et hab a monté
  let h = 0; for (let a = 0; a < org.n; a++) { const i = org.liste[a]; if (monde.sel[i]) h = Math.max(h, monde.hab[i]); }
  assert.ok(h > 0.5, `hab monte sur le sel (${h})`);
  const e1 = empreinteMonde(monde);
  const b = scene().monde;
  restaurer(b, s);
  while (b.tic < 400) avancer(b);
  assert.equal(empreinteMonde(b), e1, 'instantané au tic 150 rejoué : même empreinte au tic 400');
});

// Décision 89 (g) (lot I2) : la perte d'autodigestion a son cumul propre, `autodigestion[k]`, compté dans les Pertes
// (il en est une part : cumul.pertes reçoit la même quantité, essai ci-dessus). Mesure faite avant (lot-i2.md § 3) : une
// clé de plus dans org.etat.cumul change les empreintes des journaux du J2 (J2-45, 4 échecs sur 6) ; la clé va donc
// dans l'état du J2, org.etatJ2.autodigestion, un tableau de K nombres, porté par l'instantané.
test('J3-61 (1), décision 89 (g) : etatJ2.autodigestion[k] reçoit exactement la perte d\'autodigestion, la même part que les Pertes, et l\'instantané le porte', () => {
  const { monde, org, i } = celluleIsolee(0.25);
  const A = org.etatJ2.autodigestion;
  assert.ok(A !== undefined && A.length === 2, 'etatJ2.autodigestion : un nombre par nutriment');
  assert.deepEqual(Array.from(A), [0, 0], 'à 0 avant le sel');
  const cu = org.etat.cumul, p0 = Array.from(cu.pertes), mt0 = [matiereTissu(monde, 0, i), matiereTissu(monde, 1, i)];
  for (let t = 0; t < 60; t++) SEL.autodigerer(monde);
  for (let k = 0; k < 2; k++) {
    const perte = mt0[k] - matiereTissu(monde, k, i);
    assert.ok(perte > 0, `k ${k} : une perte`);
    assert.ok(proche(org.etatJ2.autodigestion[k], perte), `k ${k} : autodigestion ${org.etatJ2.autodigestion[k]} contre ${perte}`);
    assert.ok(proche(org.etatJ2.autodigestion[k], cu.pertes[k] - p0[k]), `k ${k} : la même part que les Pertes (comptée dedans)`);
  }
  // (forme de 49807ef : un monde vide en cible, refusé par restaurer, « instantané d'un autre nombre d'organismes » ;
  // la cible est une seconde cellule isolée, aux mêmes organismes)
  const s = instantane(monde), b = celluleIsolee(0.25).monde;
  restaurer(b, s);
  assert.deepEqual(Array.from(b.organismes[org.id].etatJ2.autodigestion), Array.from(org.etatJ2.autodigestion), 'l\'instantané porte le cumul');
});

test('décision 89 (g) : à l\'acte I, etatJ2.autodigestion reste à 0 (le sel est de l\'acte II)', () => {
  const { monde, org } = celluleIsolee(0);
  monde.etat.acte = 1;
  for (let t = 0; t < 60; t++) SEL.autodigerer(monde);
  const A = org.etatJ2.autodigestion;
  assert.ok(A !== undefined && A.length === 2, 'etatJ2.autodigestion déclaré à l\'acte I aussi');
  assert.deepEqual(Array.from(A), [0, 0]);
});
