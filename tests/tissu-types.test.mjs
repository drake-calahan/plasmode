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
