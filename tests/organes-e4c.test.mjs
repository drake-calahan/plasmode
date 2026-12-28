// J3-53 Sites, vocations et organes (cahier du jalon 3, partie 3 § 2.8 ; § 31 du modèle), suite du lot E4c (décision 100
// du cahier, § 0.18, point g ; rang 20 bis).
// - Les deux essais manquants de contre-e4b.md : (m1) le retour à 1 des facteurs fu et absorption quand un organe cesse
//   (étiolement, perte du tissu organe ; mutations CB3 et CB6 de contre-e4b) ; (m2) l'ordre de perteComposee, la Citerne
//   puis l'antibiotique (mutation CB2).
// - 100 (c) : Citerne C × 4. À l'activation, C ← 4·C et φ ← φ/4 dans ses cellules de tissu organe (contenu C·φ inchangé) ;
//   l'inverse à l'étiolement, à la perte du tissu organe et à la mort du site. Le facteur de C est l'état déclaré
//   `monde.facteurC` (1 ailleurs, 4 dans une cellule de Citerne active). Essais de matière exacte d'abord.
// - m1 de contre-e4c.md : les lectures de facteurC qu'aucun essai ne gardait (mutations X4 à X8 de la contre-épreuve) :
//   la naissance depuis une cellule de Citerne active (partage de la croissance) et le trésor rendu au cœur sur une
//   cellule à facteurC 4, en matière exacte ; le stock du corps compté (stockMarque, objectif « stock » de Carmin), la
//   colonne du stock de P du champ 36 de la trame et les stocks σ du Phage, lus à 4·C·φ.

import test from 'node:test';
import assert from 'node:assert/strict';
import { sceneDisqueNourri } from '../src/logique/scenes.js';
import { avancer, instantane, restaurer, matiere, empreinteMonde } from '../src/logique/monde.js';
import { mourirAuSol } from '../src/logique/corps.js';
import { matiereOrganisme } from '../src/logique/bilan.js';
import { poserTypeTissu, perteCellule } from '../src/logique/tissu.js';
import { transporter } from '../src/logique/transport.js';
import { installerAppels } from '../src/logique/appels.js';
import * as F from '../src/logique/trame-format.js';
import { majSitesOrgane, fabriquerSite, lireSite, poserScore, refaireOrganes, ETATS_SITE } from '../src/logique/organes/sites-organe.js';
import { PERTE_CITERNE } from '../src/logique/organes/organes.js';
import { evaluerActeII } from '../src/logique/lieux/objectifs-acte2.js';
import { creerEcrivain, ecrireTrame } from '../src/logique/trame.js';
import { preparerPhage } from '../src/logique/rivales/phage.js';
import { scenePhage } from '../src/logique/scenes.js';

const FOURCHE = F.TYPES_STRUCTURE.fourche, DELTA = F.TYPES_STRUCTURE.delta;
const ORGANE = 1;

function disque() { return sceneDisqueNourri({ graine: 3, cellules: 200, acte: 2, nutriments: 2 }); }
function cellulesDe(monde, org, n) {
  const coeurs = new Set(org.etat.coeurs.map(h => h.cellule)), r = [];
  for (let a = 0; a < org.n && r.length < n; a++) if (!coeurs.has(org.liste[a])) r.push(org.liste[a]);
  return r;
}

// ---- m1 de contre-e4b : fu et absorption reviennent à 1 quand un organe cesse ----

// deux jumeaux du disque, une Bouche (20 cellules) et une Citerne (20 cellules), tissu organe posé et réserve vidée (pour
// que ces cellules absorbent) ; A : les deux organes actifs ; B : les mêmes sites en construction (aucun effet)
function jumeaux() {
  const faire = actif => {
    const { monde, org } = disque(), cel = cellulesDe(monde, org, 40), bo = cel.slice(0, 20), ci = cel.slice(20, 40);
    for (const i of cel) { poserTypeTissu(monde, i, ORGANE); for (let k = 0; k < monde.K; k++) monde.provision[k][i] = 0; }
    const etat = actif ? ETATS_SITE.actif : ETATS_SITE.construction;
    const sb = fabriquerSite(monde, org, { type: DELTA, cellules: bo, maturite: 10, vocation: 'bouche', etat });
    const sc = fabriquerSite(monde, org, { type: FOURCHE, cellules: ci, maturite: 10, vocation: 'citerne', etat });
    return { monde, org, cel, bo, ci, sb, sc };
  };
  return [faire(true), faire(false)];
}
// le rapport A / B, cellule par cellule des organes, de l'entretien d0 et de l'absorption d'un transport
// (et l'entretien brûlé par chaque jumeau dans ce transport, tous nutriments : d0 ne garde que le dernier nutriment, P, nul
// sur le tissu ordinaire)
function rapportsTransport(A, B) {
  const e0 = X => X.org.etat.cumul.entretien.reduce((s, v) => s + v, 0), avant = [e0(A), e0(B)];
  transporter(A.monde); transporter(B.monde);
  const d0 = [], ab = [], entretien = [e0(A) - avant[0], e0(B) - avant[1]];
  for (let a = 0; a < A.org.n; a++) {
    const i = A.org.liste[a];
    if (!A.cel.includes(i)) continue;
    if (B.monde.travail.d0[a] > 0) d0.push(A.monde.travail.d0[a] / B.monde.travail.d0[a]);
    if (B.monde.travail.absorbe[i] > 0) ab.push(A.monde.travail.absorbe[i] / B.monde.travail.absorbe[i]);
  }
  return { d0, ab, entretien };
}

test('J3-53 (5, retour des facteurs ; décision 100 g, m1 de contre-e4b) : une Bouche et une Citerne étiolées ne changent plus l\'entretien ni l\'absorption de leurs cellules au tic suivant', () => {
  // témoin : actifs, les facteurs agissent (Bouche fu 1,3 et absorption 1,5 ; Citerne fu 1,2)
  {
    const [A, B] = jumeaux(), r = rapportsTransport(A, B);
    assert.equal(r.d0.length, 40);
    assert.ok(r.d0.some(x => Math.abs(x - 1.3) <= 1e-12) && r.d0.some(x => Math.abs(x - 1.2) <= 1e-12), 'actifs : fu 1,3 et 1,2');
    assert.ok(r.ab.length > 0 && r.ab.some(x => Math.abs(x - 1.5) <= 1e-12), 'actif : absorption 1,5 dans la Bouche');
  }
  // étiolés : 5 pouls sous 0,3 (majSitesOrgane, scores posés à 0,1) ; B suit les mêmes tics, ses sites restent en
  // construction (refaireOrganes seulement)
  const [A, B] = jumeaux();
  for (let p = 0; p < 5; p++) {
    for (const s of [A.sb, A.sc]) poserScore(A.org, s, 'src', 0.1);
    majSitesOrgane(A.monde, A.org);
    A.monde.tic += 60; B.monde.tic += 60;
  }
  assert.equal(lireSite(A.org, A.sb).etat, ETATS_SITE.etiole, 'Bouche étiolée');
  assert.equal(lireSite(A.org, A.sc).etat, ETATS_SITE.etiole, 'Citerne étiolée');
  refaireOrganes(B.monde);
  const r = rapportsTransport(A, B);
  assert.equal(r.d0.length, 40);
  for (const x of r.d0) assert.ok(Math.abs(x - 1) <= 1e-12, `étiolés : entretien, rapport ${x}`);
  assert.ok(Math.abs(r.entretien[0] / r.entretien[1] - 1) <= 1e-12, `étiolés : entretien du transport ${r.entretien[0]} contre ${r.entretien[1]}`);
  assert.ok(r.ab.length >= 10, `${r.ab.length} cellules absorbent`);
  for (const x of r.ab) assert.ok(Math.abs(x - 1) <= 1e-12, `étiolés : absorption, rapport ${x}`);
});

test('J3-53 (retour des facteurs, tissu perdu ; décision 100 g, m1 de contre-e4b) : une Bouche et une Citerne actives dont les cellules reviennent au tissu ordinaire ne changent plus l\'entretien ni l\'absorption', () => {
  const [A, B] = jumeaux();
  // le tissu des cellules des deux organes revient à l'ordinaire, dans les deux jumeaux ; refaireOrganes (comme à la fin
  // de pouls ou après une commande)
  for (const X of [A, B]) { for (const i of X.cel) poserTypeTissu(X.monde, i, 0); refaireOrganes(X.monde); }
  const r = rapportsTransport(A, B);
  assert.ok(r.entretien[1] > 0 && Math.abs(r.entretien[0] / r.entretien[1] - 1) <= 1e-12, `tissu ordinaire : entretien du transport ${r.entretien[0]} contre ${r.entretien[1]}`);
  for (const x of r.d0) assert.ok(Math.abs(x - 1) <= 1e-12, `tissu ordinaire : entretien, rapport ${x}`);
  assert.ok(r.ab.length >= 10, `${r.ab.length} cellules absorbent`);
  for (const x of r.ab) assert.ok(Math.abs(x - 1) <= 1e-12, `tissu ordinaire : absorption, rapport ${x}`);
});

// ---- m2 de contre-e4b : la Citerne, puis l'antibiotique ----

test('J3-53 (6, ordre ; décision 100 g, m2 de contre-e4b) : sous un antibiotique (point d\'appel tauxPerte × 3 sur P), une cellule de Citerne active perd 0,0085 × 3 ; une cellule ordinaire 0,0174 × 3', () => {
  const { monde, org } = disque(), cel = cellulesDe(monde, org, 21), ci = cel.slice(0, 20), autre = cel[20];
  for (const i of ci) poserTypeTissu(monde, i, ORGANE);
  fabriquerSite(monde, org, { type: FOURCHE, cellules: ci, maturite: 10, vocation: 'citerne', etat: ETATS_SITE.actif });
  installerAppels(monde, { tauxPerte: (m, k, i, t) => (k === 1 ? 3 * t : t) });
  for (const i of ci) assert.ok(Math.abs(perteCellule(monde, 1, i) - 3 * PERTE_CITERNE) <= 1e-15, `cellule ${i} de Citerne : ${perteCellule(monde, 1, i)}`);
  assert.ok(Math.abs(perteCellule(monde, 1, autre) - 3 * org.P.perte[1]) <= 1e-15, `cellule ordinaire : ${perteCellule(monde, 1, autre)}`);
  assert.equal(perteCellule(monde, 0, ci[0]), org.P.perte[0], 'le S inchangé');
});

// ---- 100 (c) : Citerne C × 4 ----

const matieres = monde => Array.from({ length: monde.K }, (_, k) => matiere(monde, k));
function memeMatiere(monde, M0, quoi) {
  for (let k = 0; k < monde.K; k++) assert.ok(Math.abs(matiere(monde, k) - M0[k]) <= 1e-12 * M0[k], `${quoi}, k ${k} : matière ${matiere(monde, k)} contre ${M0[k]}`);
}
const phis = (monde, cel) => cel.map(i => Array.from({ length: monde.K }, (_, k) => monde.phi[k][i]));
// une Citerne de 20 cellules de tissu organe, en construction (construit à 100 %) : elle s'active à la fin de pouls
function citerneEnConstruction() {
  const { monde, org } = disque(), cel = cellulesDe(monde, org, 21), ci = cel.slice(0, 20), autre = cel[20];
  for (const i of ci) poserTypeTissu(monde, i, ORGANE);
  const s = fabriquerSite(monde, org, { type: FOURCHE, cellules: ci, maturite: 10, vocation: 'citerne', etat: ETATS_SITE.construction });
  return { monde, org, ci, autre, s };
}

test('J3-53 (Citerne, C × 4 ; décision 100 c) : à l\'activation, φ ← φ/4 dans ses cellules (facteurC 4), contenu et matière inchangés ; à l\'étiolement, φ ← 4·φ (facteurC 1)', () => {
  const { monde, org, ci, autre, s } = citerneEnConstruction();
  assert.ok(monde.facteurC instanceof Uint8Array, 'monde.facteurC, champ déclaré');
  for (const i of [...ci, autre]) assert.equal(monde.facteurC[i], 1);
  const M0 = matieres(monde), p0 = phis(monde, ci), pa = phis(monde, [autre]);
  // (la matière de l'organisme que lit le bilan du pouls, bilan.js : la même avant et après)
  matiereOrganisme(monde, org);
  const B0 = Array.from(org.etat.bilan.matiere);
  majSitesOrgane(monde, org);
  matiereOrganisme(monde, org);
  for (let k = 0; k < monde.K; k++) assert.ok(Math.abs(org.etat.bilan.matiere[k] - B0[k]) <= 1e-12 * B0[k], `k ${k} : matière du bilan ${org.etat.bilan.matiere[k]} contre ${B0[k]}`);
  assert.equal(lireSite(org, s).etat, ETATS_SITE.actif, 'Citerne active');
  for (const [c, i] of ci.entries()) {
    assert.equal(monde.facteurC[i], 4, `cellule ${i} : facteurC`);
    for (let k = 0; k < monde.K; k++) assert.equal(monde.phi[k][i] * 4, p0[c][k], `cellule ${i}, k ${k} : φ/4`);
  }
  assert.equal(monde.facteurC[autre], 1);
  assert.deepEqual(phis(monde, [autre]), pa, 'hors de la Citerne, φ inchangé');
  memeMatiere(monde, M0, 'activation');
  // une seconde fin de pouls ne change rien (l'activation ne se rejoue pas)
  monde.tic += 60; poserScore(org, s, 'src', 0.6); majSitesOrgane(monde, org);
  for (const [c, i] of ci.entries()) for (let k = 0; k < monde.K; k++) assert.equal(monde.phi[k][i] * 4, p0[c][k]);
  memeMatiere(monde, M0, 'fin de pouls suivante');
  // étiolée : 5 pouls sous 0,3
  for (let p = 0; p < 5; p++) { monde.tic += 60; poserScore(org, s, 'src', 0.1); majSitesOrgane(monde, org); }
  assert.equal(lireSite(org, s).etat, ETATS_SITE.etiole, 'Citerne étiolée');
  for (const [c, i] of ci.entries()) {
    assert.equal(monde.facteurC[i], 1, `cellule ${i} : facteurC rendu à 1`);
    for (let k = 0; k < monde.K; k++) assert.equal(monde.phi[k][i], p0[c][k], `cellule ${i}, k ${k} : φ rendu`);
  }
  memeMatiere(monde, M0, 'étiolement');
});

test('J3-53 (Citerne, C × 4, tissu perdu ; décision 100 c) : une cellule de Citerne active qui revient au tissu ordinaire reprend φ ← 4·φ et facteurC 1, matière inchangée', () => {
  const { monde, org, ci } = citerneEnConstruction();
  majSitesOrgane(monde, org);
  const perdues = ci.slice(0, 5), gardees = ci.slice(5);
  for (const i of perdues) poserTypeTissu(monde, i, 0);
  const M0 = matieres(monde), p0 = phis(monde, ci);
  refaireOrganes(monde);
  for (const [c, i] of ci.entries()) {
    const perdue = perdues.includes(i);
    assert.equal(monde.facteurC[i], perdue ? 1 : 4, `cellule ${i}`);
    for (let k = 0; k < monde.K; k++) assert.equal(monde.phi[k][i], perdue ? 4 * p0[c][k] : p0[c][k], `cellule ${i}, k ${k}`);
  }
  assert.equal(gardees.length, 15);
  memeMatiere(monde, M0, 'tissu perdu');
});

test('J3-53 (Citerne, C × 4, mort ; décision 100 c) : une cellule de Citerne active qui meurt laisse au sol tout son contenu (4·C·φ) ; la cellule morte revient à facteurC 1', () => {
  const { monde, org, ci } = citerneEnConstruction();
  majSitesOrgane(monde, org);
  const i = ci[3];
  assert.equal(monde.facteurC[i], 4);
  const M0 = matieres(monde);
  mourirAuSol(monde, org, i);
  assert.equal(monde.proprio[i], 0);
  assert.equal(monde.facteurC[i], 1, 'cellule morte : facteurC 1');
  memeMatiere(monde, M0, 'mort au sol');
  refaireOrganes(monde);
  memeMatiere(monde, M0, 'refait après la mort');
});

// (sur le disque, aucun gisement : ρ_src du site reste 0, et la Citerne s'étiole au 5e pouls, vers le tic 300 ; les 600
// tics passent donc l'activation, l'effet et le passage de l'étiolement)
test('J3-53 (Citerne, C × 4 ; décision 100 c) : matière exacte par nutriment sur 600 tics (activation, effet, étiolement) ; la Citerne active garde plus de stock que le même tissu sans site ; déterminisme ; instantané pris pendant l\'effet', () => {
  // A : la Citerne activée ; B : le même tissu organe, sans site (un site en construction à 100 % s'activerait à la
  // première fin de pouls)
  const faire = actif => {
    if (!actif) {
      const { monde, org } = disque(), ci = cellulesDe(monde, org, 20);
      for (const i of ci) poserTypeTissu(monde, i, ORGANE);
      return { monde, org, ci };
    }
    const X = citerneEnConstruction();
    majSitesOrgane(X.monde, X.org);
    return X;
  };
  const A = faire(true), B = faire(false), M0 = matieres(A.monde);
  // le stock mobile de chaque nutriment (C·φ, facteurC compris) des cellules du site, vivantes
  const stock = (X, k) => {
    const P = X.org.P;
    let s = 0;
    for (const i of X.ci) if (X.monde.proprio[i] === 1) s += X.monde.facteurC[i] * (P.capacite[k] * X.monde.m[i] + P.capaciteVeine[k] * X.monde.vol[i]) * X.monde.phi[k][i];
    return s;
  };
  let photo = null;
  for (let t = 0; t < 600; t++) {
    avancer(A.monde); avancer(B.monde);
    memeMatiere(A.monde, M0, `tic ${A.monde.tic}`);
    if (t === 237) photo = JSON.stringify(instantane(A.monde));
    if (t === 199) {
      assert.equal(lireSite(A.org, A.s).etat, ETATS_SITE.actif, 'tic 200 : Citerne active');
      for (let k = 0; k < A.monde.K; k++) assert.ok(stock(A, k) > 3 * stock(B, k), `tic 200, k ${k} : stock de la Citerne ${stock(A, k)} contre ${stock(B, k)} sans site`);
    }
  }
  assert.equal(lireSite(A.org, A.s).etat, ETATS_SITE.etiole, 'tic 600 : Citerne étiolée (passage compris)');
  for (const i of A.ci) assert.equal(A.monde.facteurC[i], 1);
  const D = faire(true);
  for (let t = 0; t < 600; t++) avancer(D.monde);
  assert.equal(empreinteMonde(D.monde), empreinteMonde(A.monde), 'déterminisme');
  const c = disque();
  restaurer(c.monde, JSON.parse(photo));
  const d = faire(true);
  for (let t = 0; t < 238; t++) avancer(d.monde);
  assert.equal(empreinteMonde(c.monde), empreinteMonde(d.monde), 'empreinte à la reprise');
  for (let t = 0; t < 120; t++) { avancer(c.monde); avancer(d.monde); }
  assert.equal(empreinteMonde(c.monde), empreinteMonde(d.monde), 'même suite');
});

// ---- m1 de contre-e4c : les lectures de facteurC sans essai (X4 à X8) ----

// le disque ouvert à l'est (les cellules intérieures libres d'abscisse ≥ 21 ne sont plus des murs) : ses cellules qui
// touchent la place libre (8 voisines) et la cellule du cœur forment une Citerne, activée à la fin de pouls (facteurC
// 4) ; repli « mort avec un trésor » allumé (rendreTresor 1) et phiCoeur 1,5, comme l'essai de rendreTresor
// (coeurs.test.mjs) : le cœur a faim à chaque pouls et rend son trésor (30 par nutriment) au stock de sa cellule dès le
// tic 179
function disqueOuvert() {
  const { monde, org } = sceneDisqueNourri({ graine: 3, cellules: 200, acte: 2, nutriments: 2, surcharges: { rendreTresor: 1, phiCoeur: 1.5 } });
  const L = monde.L, H = org.etat.coeurs[0], c = H.cellule;
  for (let i = 0; i < monde.N; i++) if (i % L >= 21 && i % L < L - 1 && i >= L && i < monde.N - L && monde.proprio[i] === 0) monde.mur[i] = 0;
  const front = [];
  for (let a = 0; a < org.n; a++) {
    const i = org.liste[a];
    let libre = false;
    for (let d = 0; d < 8; d++) { const j = i + monde.voisin[d]; if (monde.proprio[j] === 0 && monde.mur[j] === 0) libre = true; }
    if (libre) front.push(i);
  }
  const ci = [...front, c];
  for (const i of ci) poserTypeTissu(monde, i, ORGANE);
  const s = fabriquerSite(monde, org, { type: FOURCHE, cellules: ci, maturite: 10, vocation: 'citerne', etat: ETATS_SITE.construction });
  majSitesOrgane(monde, org);
  for (let k = 0; k < monde.K; k++) H.tresor[k] = 30;
  return { monde, org, H, c, front, ci, s };
}

test('J3-53 (Citerne, C × 4, naissance et trésor rendu ; m1 de contre-e4c) : une cellule de Citerne active donne naissance et un cœur rend son trésor sur une cellule à facteurC 4, matière exacte par nutriment à chaque tic', () => {
  const X = disqueOuvert(), { monde, org, H, c, ci, s } = X;
  assert.ok(X.front.length >= 5, `${X.front.length} cellules de la Citerne touchent la place libre`);
  assert.equal(lireSite(org, s).etat, ETATS_SITE.actif, 'Citerne active');
  for (const i of ci) assert.equal(monde.facteurC[i], 4, `cellule ${i}`);
  const M0 = matieres(monde), dansCi = new Set(ci);
  let nes = 0, premiere = -1, rendus = 0;
  for (let t = 0; t < 600; t++) {
    const actif = lireSite(org, s).etat === ETATS_SITE.actif, avant = H.tresor.slice(), n = org.n, proprio0 = monde.proprio.slice();
    avancer(monde);
    memeMatiere(monde, M0, `tic ${monde.tic}`);
    if (actif && org.n > n) {
      nes += org.n - n;
      // la première naissance : les voisines déjà vivantes de chaque cellule née (sa mère parmi elles) sont des cellules
      // de la Citerne, à facteurC 4
      if (premiere < 0) {
        premiere = monde.tic - 1;
        for (let j = 0; j < monde.N; j++) {
          if (proprio0[j] !== 0 || monde.proprio[j] !== 1) continue;
          for (let d = 0; d < 8; d++) { const v = j + monde.voisin[d]; if (proprio0[v] === 1) assert.ok(dansCi.has(v), `tic ${premiere} : la voisine ${v} de la née ${j} est de la Citerne`); }
        }
      }
    }
    // le cœur rend : il a faim depuis 3 pouls, sa cellule est à facteurC 4, et son trésor baisse
    if (actif && H.cellule === c && monde.facteurC[c] === 4 && H.faim >= 3 && H.tresor.some((x, k) => x < avant[k])) rendus++;
  }
  console.log(`m1 de contre-e4c : ${nes} naissances depuis la Citerne active (la première au tic ${premiere}), ${rendus} tics de trésor rendu sur la cellule du cœur à facteurC 4`);
  assert.ok(nes >= 1 && premiere >= 0, 'une cellule de la Citerne active donne naissance');
  assert.ok(rendus >= 10, `${rendus} tics de trésor rendu sur une cellule à facteurC 4`);
});

test('J3-53 (Citerne, C × 4, lectures du stock ; m1 de contre-e4c) : à l\'activation, le stock du corps compté (objectif « stock », stockMarque), la colonne du stock de P du champ 36 de la trame et les stocks σ du Phage ne changent pas (ils lisent 4·C·φ)', () => {
  // le stock du corps compté et la colonne du champ 36, avant l'activation (facteurC 1 partout) : réserve, stock mobile
  // C·φ et chantier de chaque cellule, plus les trésors des cœurs
  const { monde, org, ci, s } = citerneEnConstruction();
  const P = org.P, stockCellule = (k, i) => (P.capacite[k] * monde.m[i] + P.capaciteVeine[k] * monde.vol[i]) * monde.phi[k][i];
  for (let i = 0; i < monde.N; i++) assert.equal(monde.facteurC[i], 1);
  const S0 = [], champ36 = new Map();
  for (let k = 0; k < monde.K; k++) {
    let x = 0;
    for (let a = 0; a < org.n; a++) { const i = org.liste[a]; x += monde.provision[k][i] + stockCellule(k, i) + monde.chantier[k][i]; }
    for (const H of org.etat.coeurs) x += H.tresor[k];
    S0.push(x);
  }
  for (let a = 0; a < org.n; a++) { const i = org.liste[a]; champ36.set(i, Math.fround(stockCellule(1, i) + monde.provision[1][i])); }
  // l'objectif « stock » de Carmin (stock du corps compté ≥ quantite, sans colonie) se gagne à S0·(1 − 1e-9) et se
  // perd à S0·(1 + 1e-9) : avant l'activation (le calcul d'ici est celui de stockMarque), puis après
  const issue = (k, q) => evaluerActeII(monde, { objectif: { type: 'stock', k, quantite: q, colonies: 0, a: 0 }, etatObjectif: { progres: 0, depuis: -1, compte: 0 } }, org);
  const juger = quoi => {
    for (let k = 0; k < monde.K; k++) {
      assert.equal(issue(k, S0[k] * (1 - 1e-9)), 1, `${quoi}, k ${k} : stock du corps compté ≥ ${S0[k]} (1 − 1e-9)`);
      assert.equal(issue(k, S0[k] * (1 + 1e-9)), F.CAUSES_PERTE.stockInsuffisant, `${quoi}, k ${k} : stock du corps compté < ${S0[k]} (1 + 1e-9)`);
    }
  };
  juger('avant l\'activation');
  // les stocks σ du Phage (Σ_k du stock mobile de chaque cellule) dans la scène du Phage, une Citerne sur 10 cellules de
  // sa ligne ; σ au début du transport (preparerPhage), avant puis après l'activation
  const ph = scenePhage({ graine: 1 }), pci = ph.cellules.slice(10, 20), Pp = ph.org.P;
  for (const i of pci) poserTypeTissu(ph.monde, i, ORGANE);
  const ps = fabriquerSite(ph.monde, ph.org, { type: FOURCHE, cellules: pci, maturite: 10, vocation: 'citerne', etat: ETATS_SITE.construction });
  const sigma = i => { let t = 0; for (let k = 0; k < ph.monde.K; k++) t += (Pp.capacite[k] * ph.monde.m[i] + Pp.capaciteVeine[k] * ph.monde.vol[i]) * ph.monde.phi[k][i]; return t; };
  const sig0 = new Map(ph.cellules.map(i => [i, sigma(i)]));
  preparerPhage(ph.monde);
  for (const i of ph.cellules) assert.equal(ph.monde.travail.phage.sigmaAvant[i], sig0.get(i), `Phage, cellule ${i} : σ avant l'activation`);
  // activation
  majSitesOrgane(monde, org);
  majSitesOrgane(ph.monde, ph.org);
  assert.equal(lireSite(org, s).etat, ETATS_SITE.actif);
  assert.equal(lireSite(ph.org, ps).etat, ETATS_SITE.actif);
  for (const i of ci) assert.equal(monde.facteurC[i], 4);
  for (const i of pci) assert.equal(ph.monde.facteurC[i], 4);
  juger('après l\'activation');
  const tampon = new ArrayBuffer(F.tailleTrame(monde.L, monde.H)), E = creerEcrivain(monde, [tampon]), d = F.disposition(monde.L, monde.H);
  ecrireTrame(E, 0);
  const cp = new Float32Array(tampon, d.parties.cellulesP.decalage, 3 * monde.N);
  for (const [i, v] of champ36) assert.equal(cp[3 * i + 2], v, `champ 36, cellule ${i}${ci.includes(i) ? ' (Citerne)' : ''} : stock de P`);
  preparerPhage(ph.monde);
  for (const i of ph.cellules) assert.ok(Math.abs(ph.monde.travail.phage.sigmaAvant[i] - sig0.get(i)) <= 1e-15 * sig0.get(i), `Phage, cellule ${i}${pci.includes(i) ? ' (Citerne)' : ''} : σ ${ph.monde.travail.phage.sigmaAvant[i]} contre ${sig0.get(i)}`);
});
