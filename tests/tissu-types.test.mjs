// J3-02 (cahier du jalon 3, partie 1 § 2.2 et § 3 ; lot C1) : la matière de tissu par cellule, mt[k], et les types de
// tissu. Six points, égalités à 1e-12 : (1) à la naissance, mt[k] = comp_k(ordinaire) × m0, soit [0,75 ; 0] pour m0 = 0,5
// (Divergence D-1 : la composition ordinaire est [1,5 ; 0]) ; (2) une perte de biomasse Δm retire exactement Δm/m de
// chaque mt[k] ; (3) la matière de tissu de matiereOrganisme vaut Σ_i mt[k][i] ; (4) un tissu ordinaire n'entretient pas de
// P, un organe brûle 0,010 P par seconde et par unité de biomasse (à sa satisfaction en P) ; (5) la satisfaction d'un
// organe privé de P est 0, même nourri en S ; (6) la sortie et la mort d'une cellule rendent mt[k][i], et non plus
// composition × m.
//
// Montage : une cellule seule de 7 × 7 (aucune arête), à K = 2, sans périssable (perte [0 ; 0] : le périssable est J3-01,
// essayé à part) ; le type d'une cellule est posé sans paiement par poserTypeTissu (le changement payé au chantier est
// J3-03). Les fonctions sont lues par espace de noms : un nom absent fait échouer l'essai sur sa valeur, pas au chargement.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { creerMonde, matiere, avancer } from '../src/logique/monde.js';
import { installerRegles } from '../src/logique/regles.js';
import { creerCorps, naitre, sortirCellule, mourirAuSol } from '../src/logique/corps.js';
import { transporter } from '../src/logique/transport.js';
import { ajusterTissu } from '../src/logique/tissu.js';
import * as TISSU from '../src/logique/tissu.js';
import * as PARAMETRES from '../src/logique/parametres.js';
import { matiereOrganisme } from '../src/logique/bilan.js';
import { sceneDeuxNutriments } from '../src/logique/scenes.js';
import { readFileSync } from 'node:fs';
import { instantane, restaurer } from '../src/logique/monde.js';
import { placerCoeur } from '../src/logique/coeur.js';
import { etapeContacts } from '../src/logique/contact.js';
import { fonteRendre } from '../src/logique/rendre.js';
import { perirHorsTissu } from '../src/logique/perir.js';
import { creerPartie, avancerPartie, copierEtat, tailleEtat, restaurerPartie, empreintePartie, mondeDe } from '../src/jeu/partie.js';

const DT = 0.1, ORGANE = 1;
const proche = (x, y, tol = 1e-12) => Math.abs(x - y) <= tol * Math.max(1, Math.abs(y));
const mt = (monde, k, i) => (typeof TISSU.matiereTissu === 'function' ? TISSU.matiereTissu(monde, k, i) : NaN);
const poser = (monde, i, type) => {
  assert.equal(typeof TISSU.poserTypeTissu, 'function', 'tissu.js doit exporter poserTypeTissu(monde, i, type)');
  TISSU.poserTypeTissu(monde, i, type);
};

function celluleSeule({ m0 = 1, surcharges = {} } = {}) {
  const monde = creerMonde({ largeur: 7, hauteur: 7, graine: 1, nutriments: 2 });
  installerRegles(monde, {});
  monde.etat.acte = 2;
  const org = creerCorps(monde, { nom: 'seule', joueur: true, surcharges: { perte: [0, 0], gExploratrice: 0, ...surcharges } });
  const i = 3 * 7 + 3;
  assert.ok(naitre(monde, org, i, m0));
  monde.cible[i] = m0;
  return { monde, org, i };
}

test('J3-02, point 1 : la composition ordinaire est [1,5 ; 0] (D-1) et une cellule née à m0 = 0,5 porte mt = [0,75 ; 0], type ordinaire', () => {
  assert.deepEqual(Array.from(PARAMETRES.parametres({}, 2).composition), [1.5, 0]);
  assert.deepEqual(Array.from(PARAMETRES.COMPOSITIONS?.[0] ?? []), [1.5, 0, 0], 'COMPOSITIONS[0] : ordinaire [1,5 ; 0 ; 0]');
  assert.deepEqual(Array.from(PARAMETRES.COMPOSITIONS?.[ORGANE] ?? []), [1.5, 0.5, 0], 'COMPOSITIONS[1] : organe [1,5 ; 0,5 ; 0]');
  const { monde, i } = celluleSeule({ m0: 0.5 });
  assert.equal(monde.typeTissu?.[i], 0);
  assert.ok(proche(mt(monde, 0, i), 0.75), `mt[0] = ${mt(monde, 0, i)}`);
  assert.ok(proche(mt(monde, 1, i), 0), `mt[1] = ${mt(monde, 1, i)}`);
  // et toute cellule ordinaire née par la croissance de la scène à deux nutriments (graine 1, 300 tics)
  const { monde: s, org } = sceneDeuxNutriments({ graine: 1 });
  for (let t = 0; t < 300; t++) avancer(s);
  assert.ok(org.n > 0);
  for (let a = 0; a < org.n; a++) {
    const j = org.liste[a];
    assert.ok(proche(mt(s, 0, j), 1.5 * s.m[j]) && proche(mt(s, 1, j), 0), `cellule ${j} : mt = [${mt(s, 0, j)} ; ${mt(s, 1, j)}], m = ${s.m[j]}`);
  }
});

test('J3-02, point 2 : une perte de biomasse Δm (résorption puis autodigestion) retire exactement Δm/m de chaque mt[k], matière exacte', () => {
  const { monde, org, i } = celluleSeule({ m0: 1 });
  poser(monde, i, ORGANE);
  assert.ok(proche(mt(monde, 0, i), 1.5) && proche(mt(monde, 1, i), 0.5), `organe posé : mt = [${mt(monde, 0, i)} ; ${mt(monde, 1, i)}]`);
  monde.sat[i] = 0;   // affamée : l'autodigestion s'ajoute à la résorption (aucun usage, la cible tombe sous m)
  const m0 = monde.m[i], a0 = mt(monde, 0, i), a1 = mt(monde, 1, i), M0 = [matiere(monde, 0), matiere(monde, 1)];
  ajusterTissu(monde);
  const m1 = monde.m[i];
  assert.ok(m1 < m0, `la cellule doit perdre de la biomasse (${m0} → ${m1})`);
  assert.ok(proche(mt(monde, 0, i), a0 * m1 / m0), `mt[0] : ${mt(monde, 0, i)} contre ${a0 * m1 / m0}`);
  assert.ok(proche(mt(monde, 1, i), a1 * m1 / m0), `mt[1] : ${mt(monde, 1, i)} contre ${a1 * m1 / m0}`);
  for (let k = 0; k < 2; k++) assert.ok(proche(matiere(monde, k), M0[k]), `matière ${k} : ${matiere(monde, k)} contre ${M0[k]}`);
  assert.equal(org.n, 1);
});

test('J3-02, point 3 : la matière de tissu de matiereOrganisme vaut Σ mt[k] (un organe posé y ajoute 0,5 × m de P)', () => {
  const { monde, org, i } = celluleSeule({ m0: 0.8 });
  matiereOrganisme(monde, org);
  const avant = Array.from(org.etat.bilan.matiere);
  const hors = [0, 1].map(k => avant[k] - mt(monde, k, i));   // (lu avant la pose : tout sauf le tissu de la cellule)
  poser(monde, i, ORGANE);
  matiereOrganisme(monde, org);
  for (let k = 0; k < 2; k++) assert.ok(proche(org.etat.bilan.matiere[k], hors[k] + mt(monde, k, i)), `k = ${k} : ${org.etat.bilan.matiere[k]}`);
  assert.ok(proche(org.etat.bilan.matiere[1] - avant[1], 0.5 * 0.8), `P : ${org.etat.bilan.matiere[1] - avant[1]} contre 0,4`);
  assert.ok(proche(org.etat.bilan.matiere[0] - avant[0], 0), `S : ${org.etat.bilan.matiere[0] - avant[0]} contre 0`);
});

function entretienP(type) {
  const { monde, org, i } = celluleSeule({ m0: 1, surcharges: { capacite: [0.2, 1] } });
  if (type !== 0) poser(monde, i, type);
  const C = org.P.capacite[1] * monde.m[i];
  monde.phi[0][i] = 1; monde.phi[1][i] = 2 / C;
  const e0 = org.etat.cumul.entretien[1], M1 = matiere(monde, 1);
  transporter(monde); monde.tic++;
  return { de: org.etat.cumul.entretien[1] - e0, s: monde.travail.sK[1][i], m: monde.m[i], dM: matiere(monde, 1) - M1 };
}

test('J3-02, point 4 : un tissu ordinaire n\'entretient pas de P ; un organe en brûle 0,010 par seconde et par unité de biomasse', () => {
  assert.ok(proche(PARAMETRES.entretienType?.(ORGANE, 1) ?? NaN, 0.010), 'entretienType(organe, P) = 0,010');
  assert.equal(PARAMETRES.entretienType?.(0, 1), 0);
  const ord = entretienP(0);
  assert.equal(ord.de, 0, `ordinaire : ${ord.de} de P brûlé à l'entretien`);
  const org = entretienP(ORGANE);
  assert.ok(org.s > 0 && org.s < 1);
  assert.ok(proche(org.de, 0.010 * org.m * org.s * DT), `organe : ${org.de} contre ${0.010 * org.m * org.s * DT}`);
  assert.ok(Math.abs(org.dM) <= 1e-12, `matière de P : ${org.dM}`);
});

test('J3-02, point 5 : un organe privé de P a une satisfaction 0, même nourri en S ; un ordinaire dans le même cas reste satisfait de S', () => {
  const cas = type => {
    const { monde, i } = celluleSeule({ m0: 1 });
    if (type !== 0) poser(monde, i, type);
    monde.phi[0][i] = 2; monde.phi[1][i] = 0; monde.provision[1][i] = 0; monde.chantier[1][i] = 0;
    transporter(monde); monde.tic++;
    return monde.sat[i];
  };
  assert.equal(cas(ORGANE), 0);
  assert.ok(cas(0) > 0.8, `ordinaire : sat = ${cas(0)}`);
});

test('J3-02, point 6 : la sortie et la mort d\'une cellule organe rendent mt[k] (0,5 × m de P), et non composition × m', () => {
  for (const voie of ['sortie', 'sol']) {
    const { monde, org, i } = celluleSeule({ m0: 1 });
    poser(monde, i, ORGANE);
    const M0 = [matiere(monde, 0), matiere(monde, 1)], t1 = mt(monde, 1, i), t0 = mt(monde, 0, i);
    const cu = org.etat.cumul, avant = voie === 'sortie' ? Array.from(monde.etatJ2.sorti) : Array.from(cu.detritus);
    if (voie === 'sortie') sortirCellule(monde, org, i); else mourirAuSol(monde, org, i);
    const apres = voie === 'sortie' ? monde.etatJ2.sorti : cu.detritus;
    assert.ok(proche(apres[1] - avant[1], t1) && proche(t1, 0.5), `${voie} : P rendu ${apres[1] - avant[1]} contre mt[1] = ${t1}`);
    assert.ok(proche(apres[0] - avant[0], t0), `${voie} : S rendu ${apres[0] - avant[0]} contre mt[0] = ${t0}`);
    for (let k = 0; k < 2; k++) assert.ok(proche(matiere(monde, k), M0[k]), `${voie}, matière ${k} : ${matiere(monde, k)} contre ${M0[k]}`);
    assert.equal(org.n, 0);
  }
});

// ------------------------------------------------------------------------------------------------------------------
// Décision 70 (e) du J3 (mineurs m1 et m5 de docs/v2/j3/contre-c1a.md, tâche T3) : mt sous la morsure, la fonte de Rendre
// et la mort (mtEcart remis à 0) ; le transport, perirHorsTissu et les types à K = 3 ; l'état creux et restaurer avec des
// champs j3 non neutres. Le code de ces chemins était juste à la lecture (contre-c1a.md, § 4) ; ce qui manquait est l'essai :
// chacun est vu en échec sous la mutation que la contre-épreuve laissait survivre (rapport docs/v2/j3/lot-t3.md).

// deux organismes face à face (le joueur et une rivale de souche 3) ; le joueur livre sur son front, x = 16
function deuxCorps() {
  const monde = creerMonde({ largeur: 34, hauteur: 15, graine: 4, nutriments: 2 });
  installerRegles(monde, { structures: false });
  monde.etat.acte = 2;
  const L = monde.L, a = creerCorps(monde, { nom: 'joueur', joueur: true }), b = creerCorps(monde, { nom: 'rivale' });
  b.etatJ2.souche = 3;
  for (let y = 3; y <= 11; y++) for (let x = 9; x <= 16; x++) {
    for (const [org, xx] of [[a, x], [b, 33 - x]]) {
      const i = y * L + xx;
      assert.ok(naitre(monde, org, i, 1));
      for (const k of [0, 1]) { monde.phi[k][i] = 0.5; monde.provision[k][i] = 0.2; }
      if (org === a && x === 16) org.livre[i] = 0.6;
    }
  }
  placerCoeur(monde, a, 7 * L + 11); placerCoeur(monde, b, 7 * L + 22);
  return { monde, a, b, j: 7 * L + 17 };
}

test('J3-02, décision 70 (e) du J3 : la morsure d\'un organe retire exactement Δm/m de chaque mt[k] (écart compris), matière exacte', () => {
  const { monde, b, j } = deuxCorps();
  poser(monde, j, ORGANE);
  const M0 = [matiere(monde, 0), matiere(monde, 1)], m0 = monde.m[j], t0 = [mt(monde, 0, j), mt(monde, 1, j)], e0 = monde.mtEcart[1][j];
  assert.ok(proche(t0[1], 0.5) && proche(e0, 0.5), `organe posé : mt[1] = ${t0[1]}, écart ${e0}`);
  etapeContacts(monde);
  assert.equal(monde.proprio[j], b.id, 'la cellule mordue survit');
  const m1 = monde.m[j];
  assert.ok(m1 < m0, `la morsure prend de la biomasse (${m0} → ${m1})`);
  for (let k = 0; k < 2; k++) assert.ok(proche(mt(monde, k, j), t0[k] * m1 / m0), `mt[${k}] : ${mt(monde, k, j)} contre ${t0[k] * m1 / m0}`);
  assert.ok(proche(monde.mtEcart[1][j], e0 * m1 / m0), `écart : ${monde.mtEcart[1][j]} contre ${e0 * m1 / m0}`);
  assert.equal(monde.typeTissu[j], ORGANE);
  for (let k = 0; k < 2; k++) assert.ok(Math.abs(matiere(monde, k) - M0[k]) <= 1e-12 * M0[k], `matière ${k} : ${matiere(monde, k)} contre ${M0[k]}`);
});

test('J3-02, décision 70 (e) du J3 : la fonte de Rendre d\'un organe retire exactement Δm/m de chaque mt[k] ; ce qui fond va au recyclé et aux pertes, matière exacte au brûlé près', () => {
  const { monde, org, i } = celluleSeule({ m0: 1 });
  poser(monde, i, ORGANE);
  monde.rendue[i] = 1;
  const K = monde.K, M0 = [matiere(monde, 0), matiere(monde, 1)], m0 = monde.m[i], t0 = [mt(monde, 0, i), mt(monde, 1, i)];
  const cu = org.etat.cumul, r0 = Array.from(cu.recycle), p0 = Array.from(cu.pertes), b0 = Array.from(monde.travail.bruleOrg);
  fonteRendre(monde);
  const m1 = monde.m[i];
  assert.ok(m1 < m0, `la fonte prend de la biomasse (${m0} → ${m1})`);
  for (let k = 0; k < 2; k++) {
    const t1 = mt(monde, k, i);
    assert.ok(proche(t1, t0[k] * m1 / m0), `mt[${k}] : ${t1} contre ${t0[k] * m1 / m0}`);
    assert.ok(proche(cu.recycle[k] - r0[k] + cu.pertes[k] - p0[k], t0[k] - t1), `k = ${k} : recyclé + pertes ${cu.recycle[k] - r0[k] + cu.pertes[k] - p0[k]} contre Δmt ${t0[k] - t1}`);
    const brule = monde.travail.bruleOrg[org.id * K + k] - b0[org.id * K + k];
    assert.ok(Math.abs(matiere(monde, k) + brule - M0[k]) <= 1e-12 * M0[k], `matière ${k} : ${matiere(monde, k)} + brûlé ${brule} contre ${M0[k]}`);
  }
  assert.ok(cu.pertes[1] - p0[1] > 0, 'la fonte de l\'organe perd aussi du P');
});

test('J3-02, décision 70 (e) du J3 : à la mort d\'un organe (sol ou sortie), mtEcart revient à 0 et le type à l\'ordinaire ; une cellule née sur son indice porte mt = composition × m', () => {
  for (const voie of ['sol', 'sortie']) {
    const { monde, org, i } = celluleSeule({ m0: 1 });
    poser(monde, i, ORGANE);
    if (voie === 'sortie') sortirCellule(monde, org, i); else mourirAuSol(monde, org, i);
    for (let k = 0; k < monde.K; k++) assert.equal(monde.mtEcart[k][i], 0, `${voie} : mtEcart[${k}] à la mort`);
    assert.equal(monde.typeTissu[i], 0, `${voie} : type à la mort`);
    assert.ok(naitre(monde, org, i, 0.5));
    assert.ok(proche(mt(monde, 0, i), 0.75) && mt(monde, 1, i) === 0, `${voie} : née sur l'indice d'un organe mort, mt = [${mt(monde, 0, i)} ; ${mt(monde, 1, i)}]`);
    assert.equal(monde.typeTissu[i], 0);
  }
});

// un disque de 13 cellules à K = 3, types ordinaire, organe et blindé en alternance, stocks des trois nutriments, chantiers
function disqueK3() {
  const monde = creerMonde({ largeur: 11, hauteur: 11, graine: 3, nutriments: 3 });
  installerRegles(monde, {});
  monde.etat.acte = 2;
  const org = creerCorps(monde, { nom: 'disque', joueur: true });
  const L = monde.L, cs = [];
  for (let y = 0; y < 11; y++) for (let x = 0; x < 11; x++) {
    const dx = x - 5, dy = y - 5;
    if (dx * dx + dy * dy <= 4) { const i = y * L + x; assert.ok(naitre(monde, org, i, 0.8 + 0.02 * cs.length)); cs.push(i); }
  }
  placerCoeur(monde, org, 5 * L + 5);
  cs.forEach((i, n) => {
    const t = [0, ORGANE, 3][n % 3];
    if (t) poser(monde, i, t);
    for (let k = 0; k < 3; k++) { monde.provision[k][i] = 1 + k + 0.1 * n; monde.chantier[k][i] = 0.5; monde.phi[k][i] = 0.3 + 0.05 * k; }
  });
  return { monde, org, cs };
}

test('J3-01, J3-02, décision 70 (e) du J3 : à K = 3, perirHorsTissu fait périr le chantier et le trésor de P seuls, jamais le tissu ; le périssable va au brûlé, matière exacte', () => {
  const { monde, org, cs } = disqueK3();
  assert.equal(monde.K, 3);
  assert.deepEqual(Array.from(org.P.perte).map(v => v > 0), [false, true, false], 'seul P périt (PERTE_PAR_K)');
  const h = org.etat.coeurs[0];
  for (let k = 0; k < 3; k++) h.tresor[k] = 1;
  const M0 = [0, 1, 2].map(k => matiere(monde, k)), c0 = [0, 1, 2].map(k => cs.map(i => monde.chantier[k][i]));
  const t0 = [0, 1, 2].map(k => cs.map(i => mt(monde, k, i))), per0 = Array.from(org.etat.cumul.perissable), b0 = Array.from(monde.travail.bruleOrg);
  perirHorsTissu(monde);
  const per = [0, 1, 2].map(k => org.etat.cumul.perissable[k] - per0[k]);
  assert.ok(per[1] > 0 && per[0] === 0 && per[2] === 0, `périssable : ${per}`);
  for (const k of [0, 2]) {
    assert.deepEqual(cs.map(i => monde.chantier[k][i]), c0[k], `chantier ${k} intact`);
    assert.equal(h.tresor[k], 1, `trésor ${k} intact`);
  }
  assert.ok(cs.every((i, n) => monde.chantier[1][i] < c0[1][n]) && h.tresor[1] < 1, 'le chantier et le trésor de P périssent');
  const perduChantier = cs.reduce((s, i, n) => s + c0[1][n] - monde.chantier[1][i], 0);
  assert.ok(proche(per[1], perduChantier + 1 - h.tresor[1]), `périssable ${per[1]} contre chantier ${perduChantier} + trésor ${1 - h.tresor[1]}`);
  for (let k = 0; k < 3; k++) {
    assert.deepEqual(cs.map(i => mt(monde, k, i)), t0[k], `tissu ${k} intact`);
    const brule = monde.travail.bruleOrg[org.id * 3 + k] - b0[org.id * 3 + k];
    assert.ok(proche(brule, per[k]), `brûlé ${k} : ${brule} contre ${per[k]}`);
    assert.ok(Math.abs(matiere(monde, k) + brule - M0[k]) <= 1e-12 * M0[k], `matière ${k} : ${matiere(monde, k)} + ${brule} contre ${M0[k]}`);
  }
});

test('J3-01, J3-02, décision 70 (e) du J3 : à K = 3, 600 tics de transport et d\'ajustement du tissu gardent la matière des trois nutriments (1e-12), mt = comp(type) × m pour chaque type, P périt', () => {
  const { monde, org, cs } = disqueK3();
  const M0 = [0, 1, 2].map(k => matiere(monde, k));
  let pire = 0;
  for (let t = 0; t < 600; t++) {
    transporter(monde); ajusterTissu(monde); monde.tic++;
    for (let k = 0; k < 3; k++) pire = Math.max(pire, Math.abs(matiere(monde, k) - M0[k]) / M0[k]);
  }
  assert.ok(pire <= 1e-12, `écart de matière relatif au pire : ${pire}`);
  const per = Array.from(org.etat.cumul.perissable);
  assert.ok(per[1] > 0 && per[0] === 0 && per[2] === 0, `périssable : ${per}`);
  const types = new Set();
  for (const i of cs) {
    if (monde.proprio[i] !== org.id) continue;
    const type = monde.typeTissu[i];
    types.add(type);
    for (let k = 0; k < 3; k++) {
      const att = TISSU.compType(org.P, type, k) * monde.m[i];
      assert.ok(Math.abs(mt(monde, k, i) - att) <= 1e-12 * Math.max(1, att), `cellule ${i}, type ${type}, k = ${k} : mt ${mt(monde, k, i)} contre ${att}`);
    }
  }
  assert.deepEqual([...types].sort(), [0, ORGANE, 3], 'les trois types restent en vie');
  // et la table du cahier (partie 1 § 2.2), lue sans compType : l'organe porte 0,5 × m de P, le blindé 0,25 × m de M
  for (const i of cs) {
    if (monde.proprio[i] !== org.id) continue;
    const t = monde.typeTissu[i], mi = monde.m[i];
    const att = [1.5 * mi, t === ORGANE ? 0.5 * mi : 0, t === 3 ? 0.25 * mi : 0];
    for (let k = 0; k < 3; k++) assert.ok(Math.abs(mt(monde, k, i) - att[k]) <= 1e-12 * Math.max(1, att[k]), `cellule ${i}, type ${t}, k = ${k} : mt ${mt(monde, k, i)} contre ${att[k]}`);
  }
});

test('J3-18, décision 70 (e) du J3 : instantane puis restaurer rendent typeTissu et mtEcart non neutres (un organe et un blindé posés, K = 3)', () => {
  const a = disqueK3(), b = disqueK3();
  // b part du même disque, sans types : restaurer doit y écrire ceux de a
  for (const i of b.cs) { b.monde.typeTissu[i] = 0; for (let k = 0; k < 3; k++) b.monde.mtEcart[k][i] = 0; }
  for (let t = 0; t < 20; t++) { transporter(a.monde); ajusterTissu(a.monde); a.monde.tic++; }
  assert.ok(a.cs.some(i => a.monde.typeTissu[i] === 3) && a.cs.some(i => a.monde.mtEcart[1][i] > 0), 'champs j3 non neutres');
  restaurer(b.monde, instantane(a.monde));
  assert.deepEqual(b.monde.typeTissu, a.monde.typeTissu);
  for (let k = 0; k < 3; k++) assert.deepEqual(b.monde.mtEcart[k], a.monde.mtEcart[k], `mtEcart[${k}]`);
  for (const i of a.cs) for (let k = 0; k < 3; k++) assert.equal(mt(b.monde, k, i), mt(a.monde, k, i));
});

test('J3-18, décision 70 (e) du J3 : l\'état creux de version 4 (copierEtat puis restaurerPartie) garde typeTissu et mtEcart non neutres, même empreinte', () => {
  const lieu = JSON.parse(readFileSync(new URL('../src/logique/lieux/eveil.json', import.meta.url), 'utf8'));
  const P = creerPartie(lieu, { graine: 2 });
  avancerPartie(P, 300);
  const m = mondeDe(P), j = m.organismes.findIndex(o => o && o.joueur), org = m.organismes[j];
  assert.ok(org.n >= 3);
  // des valeurs posées à la main sur trois cellules du joueur (aucun type ne se pose encore dans un lieu de l'acte I)
  const cs = [org.liste[0], org.liste[1], org.liste[2]];
  cs.forEach((i, n) => { m.typeTissu[i] = [ORGANE, 3, 6][n]; m.mtEcart[0][i] = 0.125 * (n + 1); });
  const tampon = new ArrayBuffer(tailleEtat(P)), nOct = copierEtat(P, tampon);
  // (décision 101 e du J3, lot R5 : l'état creux passe en version 5 pour la prise par paire ; typeTissu et mtEcart y
  // restent, entrés en version 4. Forme d'avant : « assert.equal(new DataView(tampon).getUint32(4, true), 4, 'version 4'); »
  // ; le titre de l'essai, qui nomme la version 4, est gardé)
  // (lot S1-1a du sprint S1 : version 6, pour les champs du service des épingles. Forme d'avant : « assert.equal(new
  // DataView(tampon).getUint32(4, true), 5, 'version 5 (typeTissu et mtEcart depuis la version 4)'); »)
  assert.equal(new DataView(tampon).getUint32(4, true), 6, 'version 6 (typeTissu et mtEcart depuis la version 4)');
  const R = restaurerPartie(lieu, tampon.slice(0, nOct)), r = mondeDe(R);
  assert.deepEqual(cs.map(i => r.typeTissu[i]), [ORGANE, 3, 6]);
  assert.deepEqual(cs.map(i => r.mtEcart[0][i]), [0.125, 0.25, 0.375]);
  assert.deepEqual(r.typeTissu, m.typeTissu);
  assert.deepEqual(r.mtEcart[0], m.mtEcart[0]);
  assert.equal(empreintePartie(R), empreintePartie(P), 'même empreinte (elle lit les champs j3 non neutres)');
});
