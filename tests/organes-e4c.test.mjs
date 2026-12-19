// J3-53 Sites, vocations et organes (cahier du jalon 3, partie 3 § 2.8 ; § 31 du modèle), suite du lot E4c (décision 100
// du cahier, § 0.18, point g ; rang 20 bis).
// - Les deux essais manquants de contre-e4b.md : (m1) le retour à 1 des facteurs fu et absorption quand un organe cesse
//   (étiolement, perte du tissu organe ; mutations CB3 et CB6 de contre-e4b) ; (m2) l'ordre de perteComposee, la Citerne
//   puis l'antibiotique (mutation CB2).

import test from 'node:test';
import assert from 'node:assert/strict';
import { sceneDisqueNourri } from '../src/logique/scenes.js';
import { poserTypeTissu, perteCellule } from '../src/logique/tissu.js';
import { transporter } from '../src/logique/transport.js';
import { installerAppels } from '../src/logique/appels.js';
import * as F from '../src/logique/trame-format.js';
import { majSitesOrgane, fabriquerSite, lireSite, poserScore, refaireOrganes, ETATS_SITE } from '../src/logique/organes/sites-organe.js';
import { PERTE_CITERNE } from '../src/logique/organes/organes.js';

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
