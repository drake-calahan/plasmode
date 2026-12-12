// J3-03 (cahier du jalon 3, partie 1 § 2.3 et § 3 ; modèle formel § 10 et § 13 ; lot C1, seconde partie) : le changement
// de type payé au chantier. Une demande pose typeCible[i] (255 : aucune demande) ; la cible vaut mt'[k] = comp_k(cible)·m,
// relue à chaque tic ; la cellule attend que chantier[k][i] couvre chaque manque max(0 ; mt'[k] − mt[k]) ; le paiement se
// fait d'un bloc (loi du minimum : tous les manques au même tic, ou rien) ; l'excédent max(0 ; mt[k] − mt'[k]) va à la
// réserve de la cellule ; un kyste ne paie ni ne rend. Tant qu'elle attend, la cellule garde son type et son entretien.
// Décision 70 (b) du J3 : sous un allèle de composition, le surcoût du type s'ajoute à l'ordinaire de l'organisme, et
// mtEcart absorbe −Δcomposition·m quand l'allèle s'exprime (mt inchangé).
//
// Six points, égalités à 1e-12 : (1) un organe de 10 cellules à m = 1 prend 5 P au chantier (10 × 0,5 × 1) ; (2) une
// cuirasse rend 1 P par unité de biomasse à la réserve en redevenant ordinaire ; (3) un allèle de composition (S 1,8)
// laisse mt inchangé, et le tissu construit ensuite se construit à 1,8 ; (4) un organe ne se construit pas sans P : la
// cellule reste ordinaire, aucun S n'est pris, l'attente est visible (le bit 7 du champ 37 de la trame vient avec J3-19 au
// lot C2, décision 70 c : il lira typeEnAttente) ; (5) le paiement se fait d'un bloc : 4,9 pour un manque de 5, rien ;
// 5,0, tout au même tic ; (6) matière exacte par k à chaque tic de ces scènes (les points 1 à 5 sont joués aussi dans des
// tics entiers, à K = 2 et à K = 3).
//
// Montage : une bande de cellules sur une ligne (aucune voisine qui compte), à K = 2 ou 3 ; les fonctions sont lues par
// espace de noms : un nom absent fait échouer l'essai sur sa valeur, pas au chargement.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { creerMonde, matiere, avancer } from '../src/logique/monde.js';
import { installerRegles } from '../src/logique/regles.js';
import { creerCorps, naitre } from '../src/logique/corps.js';
import { transporter } from '../src/logique/transport.js';
import { poserGisement } from '../src/logique/sol.js';
import * as TISSU from '../src/logique/tissu.js';
import { placerCoeur } from '../src/logique/coeur.js';

const ORDINAIRE = 0, ORGANE = 1, CUIRASSE = 2, KYSTE = 4, AUCUNE = 255;
const proche = (x, y, tol = 1e-12) => Math.abs(x - y) <= tol * Math.max(1, Math.abs(y));
const mt = (monde, k, i) => (typeof TISSU.matiereTissu === 'function' ? TISSU.matiereTissu(monde, k, i) : NaN);
const poser = (monde, i, type) => { assert.equal(typeof TISSU.poserTypeTissu, 'function'); TISSU.poserTypeTissu(monde, i, type); };
const demander = (monde, i, type) => {
  assert.ok(monde.typeCible instanceof Uint8Array, 'champ typeCible (Uint8, défaut 255) déclaré par installerCorps');
  monde.typeCible[i] = type;
};
const changer = monde => { assert.equal(typeof TISSU.changerTypes, 'function', 'tissu.js doit exporter changerTypes(monde)'); TISSU.changerTypes(monde); };
const enAttente = (monde, i) => { assert.equal(typeof TISSU.typeEnAttente, 'function', 'tissu.js doit exporter typeEnAttente(monde, i)'); return TISSU.typeEnAttente(monde, i); };
const matieres = monde => Array.from({ length: monde.K }, (_, k) => matiere(monde, k));
const memeMatiere = (monde, M0, quoi) => { for (let k = 0; k < monde.K; k++) assert.ok(proche(matiere(monde, k), M0[k]), `${quoi}, matière ${k} : ${matiere(monde, k)} contre ${M0[k]}`); };

// n cellules en ligne, y = 2, x de 2 à n + 1, sans périssable (le périssable est J3-01, essayé à part ; le point 6 le
// remet)
function bande(n, { K = 2, m = 1, perte = true } = {}) {
  const monde = creerMonde({ largeur: n + 4, hauteur: 5, graine: 1, nutriments: K });
  installerRegles(monde, { structures: false });
  monde.etat.acte = 2;
  const surcharges = { gExploratrice: 0 };
  if (perte) surcharges.perte = new Array(K).fill(0);
  const org = creerCorps(monde, { nom: 'bande', joueur: true, surcharges });
  const L = monde.L, cs = [];
  for (let a = 0; a < n; a++) { const i = 2 * L + 2 + a; assert.ok(naitre(monde, org, i, m)); cs.push(i); }
  return { monde, org, cs };
}

test('J3-03 : le champ typeCible est déclaré (Uint8, 255 : aucune demande) ; une cellule née n\'a pas de demande', () => {
  const { monde, cs } = bande(3);
  assert.ok(monde.typeCible instanceof Uint8Array, 'typeCible');
  for (const i of cs) assert.equal(monde.typeCible[i], AUCUNE);
  assert.equal(TISSU.SANS_DEMANDE, AUCUNE, 'tissu.js exporte SANS_DEMANDE = 255');
});

test('J3-03, point 1 : un organe de 10 cellules à m = 1 prend 5 P au chantier (10 × 0,5 × 1) ; mt = [1,5 ; 0,5] ; la demande est servie', () => {
  const { monde, cs } = bande(10);
  for (const i of cs) { demander(monde, i, ORGANE); monde.chantier[1][i] = 0.5; monde.chantier[0][i] = 0.25; }
  const M0 = matieres(monde), c0 = cs.reduce((s, i) => s + monde.chantier[1][i], 0);
  changer(monde);
  const pris = c0 - cs.reduce((s, i) => s + monde.chantier[1][i], 0);
  assert.ok(proche(pris, 5), `P pris au chantier : ${pris} contre 5`);
  for (const i of cs) {
    assert.equal(monde.typeTissu[i], ORGANE, `cellule ${i} : type`);
    assert.equal(monde.typeCible[i], AUCUNE, `cellule ${i} : la demande servie est effacée`);
    assert.ok(proche(mt(monde, 1, i), 0.5) && proche(mt(monde, 0, i), 1.5), `cellule ${i} : mt = [${mt(monde, 0, i)} ; ${mt(monde, 1, i)}]`);
    assert.equal(monde.chantier[0][i], 0.25, 'aucun S pris : le manque de S est nul');
    assert.equal(enAttente(monde, i), false);
  }
  memeMatiere(monde, M0, 'point 1');
});

test('J3-03, point 2 : une cuirasse rend 1 P par unité de biomasse à la réserve en redevenant ordinaire (m = 1 et m = 0,7)', () => {
  const { monde, cs } = bande(2);
  monde.m[cs[1]] = 0.7;
  for (const i of cs) { poser(monde, i, CUIRASSE); monde.provision[1][i] = 0.125; monde.chantier[1][i] = 0.375; demander(monde, i, ORDINAIRE); }
  assert.ok(proche(mt(monde, 1, cs[0]), 1) && proche(mt(monde, 1, cs[1]), 0.7), 'cuirasse posée : mt[1] = m');
  const M0 = matieres(monde);
  changer(monde);
  for (const [i, m] of [[cs[0], 1], [cs[1], 0.7]]) {
    assert.equal(monde.typeTissu[i], ORDINAIRE);
    assert.ok(proche(monde.provision[1][i], 0.125 + m), `réserve de P : ${monde.provision[1][i]} contre ${0.125 + m}`);
    assert.ok(Math.abs(mt(monde, 1, i)) <= 1e-12, `mt[1] = ${mt(monde, 1, i)}`);
    assert.ok(proche(mt(monde, 0, i), 1.5 * m));
    assert.equal(monde.chantier[1][i], 0.375, 'le chantier ne paie rien : rien ne manque');
    assert.equal(monde.typeCible[i], AUCUNE);
  }
  memeMatiere(monde, M0, 'point 2');
});

test('J3-03, point 2 : un kyste ne paie ni ne rend (il garde son mt), dans un sens comme dans l\'autre', () => {
  const { monde, cs } = bande(1);
  const i = cs[0];
  poser(monde, i, CUIRASSE); monde.chantier[1][i] = 2;
  const t0 = [mt(monde, 0, i), mt(monde, 1, i)], M0 = matieres(monde);
  demander(monde, i, KYSTE); changer(monde);
  assert.equal(monde.typeTissu[i], KYSTE);
  assert.deepEqual([mt(monde, 0, i), mt(monde, 1, i)], t0, 'le kyste garde le mt de la cuirasse');
  assert.equal(monde.chantier[1][i], 2); assert.equal(monde.provision[1][i], 0);
  memeMatiere(monde, M0, 'kyste');
});

test('J3-03, point 3 (décision 70 b) : un allèle de composition (S 1,8) laisse mt inchangé ; le surcoût du type s\'ajoute à l\'ordinaire ; le tissu construit ensuite prend 1,8 de S par unité', () => {
  const { monde, org, cs } = bande(3);
  monde.m[cs[2]] = 0.7; poser(monde, cs[1], ORGANE); poser(monde, cs[2], CUIRASSE);
  const t0 = cs.map(i => [mt(monde, 0, i), mt(monde, 1, i)]), M0 = matieres(monde);
  assert.equal(typeof TISSU.changerComposition, 'function', 'tissu.js doit exporter changerComposition(monde, org, composition)');
  TISSU.changerComposition(monde, org, [1.8, 0]);
  assert.deepEqual(Array.from(org.P.composition), [1.8, 0]);
  cs.forEach((i, n) => { for (let k = 0; k < 2; k++) assert.ok(proche(mt(monde, k, i), t0[n][k]), `cellule ${n}, k = ${k} : mt ${mt(monde, k, i)} contre ${t0[n][k]}`); });
  memeMatiere(monde, M0, 'expression de la composition');
  assert.ok(proche(TISSU.compType(org.P, ORDINAIRE, 0), 1.8) && proche(TISSU.compType(org.P, ORGANE, 0), 1.8) && proche(TISSU.compType(org.P, ORGANE, 1), 0.5));
  assert.ok(proche(TISSU.compType(org.P, CUIRASSE, 1), 1));
  // la cellule ordinaire épaissit (cible 1,2) : le tissu neuf prend 1,8 de S par unité (le compte construit), l'ancien reste
  const i = cs[0], cu = org.etat.cumul;
  monde.cible[i] = 1.2; monde.chantier[0][i] = 10; monde.phi[0][i] = 2;
  const c0 = cu.construit[0], m0 = monde.m[i];
  transporter(monde);
  const dm = monde.m[i] - m0;
  assert.ok(dm > 0, `la cellule doit épaissir (Δm = ${dm})`);
  assert.ok(proche(cu.construit[0] - c0, 1.8 * dm), `S construit : ${cu.construit[0] - c0} contre 1,8 × ${dm}`);
  assert.ok(proche(mt(monde, 0, i), t0[0][0] + 1.8 * dm), `mt[0] : ${mt(monde, 0, i)} contre ${t0[0][0]} + 1,8 × Δm`);
});

test('J3-03, point 4 : sans P, un tissu organe ne se construit pas : la cellule reste ordinaire, aucun S n\'est pris, l\'attente est visible', () => {
  const { monde, cs } = bande(1);
  const i = cs[0];
  demander(monde, i, ORGANE);
  monde.chantier[1][i] = 0; monde.chantier[0][i] = 5; monde.provision[1][i] = 3;   // (la réserve ne paie pas : le chantier seul)
  const M0 = matieres(monde), t0 = [mt(monde, 0, i), mt(monde, 1, i)];
  changer(monde);
  assert.equal(monde.typeTissu[i], ORDINAIRE);
  assert.equal(monde.typeCible[i], ORGANE, 'la demande reste');
  assert.equal(monde.chantier[0][i], 5, 'aucun S pris');
  assert.equal(monde.provision[1][i], 3);
  assert.deepEqual([mt(monde, 0, i), mt(monde, 1, i)], t0);
  assert.equal(enAttente(monde, i), true, 'attente visible');
  memeMatiere(monde, M0, 'point 4');
  // une cellule sans demande, ou dont la demande est son type, n'attend pas
  const { monde: m2, cs: c2 } = bande(2);
  demander(m2, c2[1], ORDINAIRE);
  assert.equal(enAttente(m2, c2[0]), false); assert.equal(enAttente(m2, c2[1]), false);
});

test('J3-03, point 4 (§ 13 du modèle) : à K = 3, une bande sans aucun P qui demande l\'organe reste ordinaire 300 tics ; matière et identité exactes par k à chaque tic', () => {
  const { monde, org, cs } = bande(6, { K: 3, perte: false });
  poserGisement(monde, { k: 0, x: 4, y: 2, rayon: 3, quantite: 50, richesse: 1.5, odorat: 0 });
  poserGisement(monde, { k: 2, x: 4, y: 2, rayon: 3, quantite: 5, richesse: 1.5, odorat: 0 });
  for (const i of cs) { monde.phi[0][i] = 1; monde.phi[2][i] = 0.5; demander(monde, i, ORGANE); }
  const M0 = matieres(monde), cu = org.etat.cumul;
  for (let t = 0; t < 300; t++) {
    avancer(monde); monde.evenements.length = 0;
    memeMatiere(monde, M0, `tic ${t + 1}`);
    for (const i of cs) if (monde.proprio[i] === org.id) {
      assert.equal(monde.typeTissu[i], ORDINAIRE, `tic ${t + 1}, cellule ${i}`);
      assert.equal(enAttente(monde, i), true);
      assert.equal(monde.chantier[1][i], 0, 'aucun P au chantier');
    }
  }
  assert.ok(cs.some(i => monde.proprio[i] === org.id), 'la bande vit');
  assert.equal(cu.construit[1], 0);
});

test('J3-03, point 5 : le paiement se fait d\'un bloc ; 10 cellules à 0,49 de P (4,9 pour un manque de 5) : rien n\'est pris ; à 0,5 (5,0) : tout, au même appel', () => {
  const { monde, cs } = bande(10);
  for (const i of cs) { demander(monde, i, ORGANE); monde.chantier[1][i] = 0.49; }
  const M0 = matieres(monde);
  changer(monde);
  for (const i of cs) {
    assert.equal(monde.typeTissu[i], ORDINAIRE); assert.equal(monde.chantier[1][i], 0.49);
    assert.ok(Math.abs(mt(monde, 1, i)) <= 0, 'rien de pris');
    assert.equal(enAttente(monde, i), true);
  }
  memeMatiere(monde, M0, 'à 4,9');
  for (const i of cs) monde.chantier[1][i] = 0.5;
  const M1 = matieres(monde);
  changer(monde);
  for (const i of cs) {
    assert.equal(monde.typeTissu[i], ORGANE);
    assert.ok(Math.abs(monde.chantier[1][i]) <= 1e-12 && proche(mt(monde, 1, i), 0.5));
  }
  memeMatiere(monde, M1, 'à 5,0');
});

test('J3-03, point 5 : la loi du minimum sur deux nutriments ; sous la composition 1,8, une cellule ordinaire de l\'ancienne composition qui devient organe paie 0,3 S et 0,5 P d\'un bloc, ou rien', () => {
  const cas = (cS, cP) => {
    const { monde, org, cs } = bande(1);
    const i = cs[0];
    TISSU.changerComposition(monde, org, [1.8, 0]);
    demander(monde, i, ORGANE);
    monde.chantier[0][i] = cS; monde.chantier[1][i] = cP;
    const M0 = matieres(monde), t0 = [mt(monde, 0, i), mt(monde, 1, i)];
    changer(monde);
    memeMatiere(monde, M0, `chantier [${cS} ; ${cP}]`);
    return { type: monde.typeTissu[i], ch: [monde.chantier[0][i], monde.chantier[1][i]], t0, t: [mt(monde, 0, i), mt(monde, 1, i)] };
  };
  for (const [cS, cP] of [[0.31, 0.49], [0.29, 0.6]]) {
    const r = cas(cS, cP);
    assert.equal(r.type, ORDINAIRE, `[${cS} ; ${cP}] : rien ne change`);
    assert.deepEqual(r.ch, [cS, cP], `[${cS} ; ${cP}] : aucun chantier touché`);
    assert.deepEqual(r.t, r.t0);
  }
  const r = cas(0.31, 0.6);
  assert.equal(r.type, ORGANE);
  assert.ok(proche(r.ch[0], 0.01, 1e-9) && proche(r.ch[1], 0.1, 1e-9), `chantier après : [${r.ch}]`);
  assert.ok(proche(r.t[0], 1.8) && proche(r.t[1], 0.5), `mt = [${r.t}]`);
});

// Le point 6 joué dans des tics entiers. Correction de l'essai avant son code (premier état, e4ee510 : la bande sans cœur,
// avec le périssable de P, devait devenir organe en 900 tics ; elle ne pouvait pas : un corps sans cœur est délié et
// n'absorbe pas, et sous le périssable le chantier, plafonné au besoin par le transport puis entamé par perirHorsTissu
// avant changerTypes, ne couvre jamais le manque : docs/v2/j3/lot-c1.md, « Seconde partie », au directeur). Le montage des
// points 1 à 5 (sans périssable) avec un cœur ; puis la même bande sous le périssable, où seules la matière et mt sont
// jugées.
function bandeNourrie(perte) {
  const r = bande(8, { perte });
  const { monde, org, cs } = r;
  poserGisement(monde, { k: 0, x: 5, y: 2, rayon: 4, quantite: 50, richesse: 1.5, odorat: 0 });
  poserGisement(monde, { k: 1, x: 5, y: 2, rayon: 4, quantite: 50, richesse: 1.5, odorat: 0 });
  for (const i of cs) { monde.phi[0][i] = 1; monde.phi[1][i] = 1; }
  placerCoeur(monde, org, cs[0]);
  return r;
}
function jouerBande({ monde, org, cs }, tics) {
  const M0 = matieres(monde);
  let premier = -1;
  for (let t = 0; t < tics; t++) {
    if (t === 10) for (const i of cs) demander(monde, i, ORGANE);
    avancer(monde); monde.evenements.length = 0;
    memeMatiere(monde, M0, `tic ${t + 1}`);
    for (const i of cs) if (monde.proprio[i] === org.id) {
      const ty = monde.typeTissu[i];
      for (let k = 0; k < 2; k++) { const att = TISSU.compType(org.P, ty, k) * monde.m[i]; assert.ok(proche(mt(monde, k, i), att), `tic ${t + 1}, cellule ${i}, k = ${k} : mt ${mt(monde, k, i)} contre ${att}`); }
    }
    if (premier < 0 && cs.some(i => monde.typeTissu[i] === ORGANE)) premier = t + 1;
  }
  return premier;
}

test('J3-03, point 6 : matière exacte par k à chaque tic ; une bande nourrie de S et de P, avec un cœur, qui demande l\'organe le devient par l\'appétit de son chantier, et mt = comp(type) × m', () => {
  const b = bandeNourrie(true), { monde, org, cs } = b;
  const premier = jouerBande(b, 900);
  assert.ok(premier > 11, `le premier organe vient du chantier rempli par l'appétit, après la demande (tic ${premier})`);
  const vivantes = cs.filter(i => monde.proprio[i] === org.id);
  assert.ok(vivantes.length > 0 && vivantes.every(i => monde.typeTissu[i] === ORGANE && monde.typeCible[i] === AUCUNE), `toutes organes : ${vivantes.map(i => monde.typeTissu[i])}`);
  assert.ok(org.etat.cumul.construit[1] > 0, 'du P construit');
});

test('J3-03, point 6 : sous le périssable de P (0,0174), la même bande garde la matière exacte par k à chaque tic et mt = comp(type) × m', () => {
  const b = bandeNourrie(false);
  assert.ok(b.org.P.perte[1] > 0);
  jouerBande(b, 900);
  assert.ok(b.org.etat.cumul.perissable[1] > 0, 'du P a péri');
});

// Décision 73 (a) du J3 (§ 0.11, proposition B de lot-c1.md § 10.6, point 1) : sous le périssable, la part de type du
// besoin du chantier est divisée par (1 − perteCellule·dt) ; le chantier compense ce qui périt pendant qu'il se remplit.
// Avant elle, le transport plafonnait le chantier au manque, perirHorsTissu l'entamait avant changerTypes (chantier /
// manque = 0,998267) et aucun organe ne venait en 3 000 tics. L'essai d'au-dessus (sous le périssable, la matière et mt
// seuls) reste tel quel ; ceux-ci jugent le paiement.
test('J3-03, décision 73 (a) : sous le périssable de P, une cellule dont le chantier déborde garde, après le transport et le périssable, exactement le manque du type demandé ; la demande est servie au tic même', () => {
  for (const sansPerte of [true, false]) {
    const { monde, org, cs } = bande(1, { perte: sansPerte });
    const i = cs[0];
    assert.equal(org.P.perte[1] > 0, !sansPerte);
    demander(monde, i, ORGANE);
    monde.cible[i] = 0; monde.front[i] = 0;   // (aucune croissance : le besoin est la seule part de type)
    monde.chantier[1][i] = 3; monde.phi[1][i] = 1;
    const M0 = matieres(monde);
    transporter(monde);
    const manque = 0.5 * monde.m[i];
    assert.ok(proche(monde.chantier[1][i], manque), `perte ${org.P.perte[1]} : chantier de P après le périssable ${monde.chantier[1][i]} contre le manque ${manque}`);
    changer(monde);
    assert.equal(monde.typeTissu[i], ORGANE, `perte ${org.P.perte[1]} : servie`);
    assert.ok(proche(mt(monde, 1, i), 0.5 * monde.m[i]));
    memeMatiere(monde, M0, `perte ${org.P.perte[1]}`);
  }
});

// Ajouté après le code de la décision 73 (a) (mutation de la tâche C1c qui survivait : la division ôtée de l'appétit du
// chantier, seule la fin du transport la gardant). Un chantier qui vaut exactement le manque doit rester ouvert : sous le
// périssable, il ne le couvrirait plus après perirHorsTissu, et la demande attendrait un tic de plus.
test('J3-03, décision 73 (a) : sous le périssable de P, un chantier qui vaut exactement le manque tire encore du P (l\'appétit lit le besoin divisé par 1 − perte·dt) et couvre le manque après le périssable ; la demande est servie au tic même', () => {
  const { monde, org, cs } = bande(1, { perte: false });
  const i = cs[0];
  assert.ok(org.P.perte[1] > 0);
  demander(monde, i, ORGANE);
  monde.cible[i] = 0; monde.front[i] = 0; monde.phi[1][i] = 1;
  monde.chantier[1][i] = 0.5 * monde.m[i];
  const M0 = matieres(monde);
  transporter(monde);
  assert.ok(proche(monde.chantier[1][i], 0.5 * monde.m[i]), `chantier de P après le périssable ${monde.chantier[1][i]} contre le manque ${0.5 * monde.m[i]}`);
  changer(monde);
  assert.equal(monde.typeTissu[i], ORGANE);
  memeMatiere(monde, M0, 'chantier au manque');
});

// Ajouté par la décision 77 du J3 (§ 0.12 ; mineur m1 de contre-c1c.md) : la grandeur de l'appétit de type sous le
// périssable. Le plafond de la fin du transport ramène le chantier au manque exact, et l'essai d'au-dessus ne lit que
// l'ouverture du chantier : un appétit qui divisait par 1 − perteK (le taux par seconde, dix fois trop) au lieu de
// 1 − perte·dt passait tous les essais. Ici, sur un tic, ce que l'appétit tire vers le chantier (travail.dT, le terme
// d'épaississement du nutriment P, le dernier résolu) contre le calcul, à 1e-12 : sans croissance (cible = 0), dT =
// (0,5·m / (1 − perte[P]·dt)) / tauTissu ; sans périssable, la division par 1. Mutation qui doit le faire échouer :
// « perteK au lieu de perte·dt » à l'appel de l'appétit (transport.js).
test('J3-03, décision 77 : sous le périssable de P, l\'appétit de type d\'une cellule en demande tire, sur un tic, (0,5·m / (1 − perte·dt)) / tauTissu ; sans périssable, 0,5·m / tauTissu', () => {
  for (const sansPerte of [false, true]) {
    const { monde, org, cs } = bande(1, { perte: sansPerte });
    const i = cs[0];
    assert.equal(org.P.perte[1] > 0, !sansPerte);
    demander(monde, i, ORGANE);
    monde.cible[i] = 0; monde.front[i] = 0; monde.phi[1][i] = 1;
    monde.chantier[1][i] = 0;   // (le chantier vide : ouvert)
    const m = monde.m[i];
    transporter(monde);
    assert.ok(monde.travail.dT instanceof Float64Array, 'monde.travail.dT');
    assert.equal(org.liste[0], i);
    const attendu = (0.5 * m / (1 - org.P.perte[1] * monde.dt)) / org.P.tauTissu;
    assert.ok(proche(monde.travail.dT[0], attendu), `perte ${org.P.perte[1]} : appétit de type ${monde.travail.dT[0]} contre ${attendu}`);
  }
});

// Ajouté par la décision 73 (h) du J3 (le signe de mtEcart dans manqueType) : les deux essais de 2239e9d prennent le signe
// changé dans manqueType et à l'appel de l'appétit, mais non à l'appel de la fin du transport (le plafond du chantier),
// qui passait les essais (mutation de la tâche C1c). Le plafond est joué seul ici, des deux signes de l'écart, sans
// périssable : le chantier qui déborde est ramené exactement au manque, max(0 ; SC[cible]·m − mtEcart).
test('J3-03, décision 73 (h) : à la fin du transport, un chantier qui déborde est ramené exactement au manque du type demandé, des deux signes de mtEcart (allèle S 1,8 : 0,3·m de S ; cuirasse vers organe : 0 de P)', () => {
  // sous l'allèle S 1,8, une cellule ordinaire de l'ancienne composition (mtEcart[S] = −0,3·m) qui demande l'organe
  {
    const { monde, org, cs } = bande(1);
    const i = cs[0];
    assert.ok(TISSU.changerComposition(monde, org, [1.8, 0]));
    demander(monde, i, ORGANE);
    monde.cible[i] = 0; monde.front[i] = 0; monde.phi[0][i] = 1; monde.phi[1][i] = 1;
    monde.chantier[0][i] = 3; monde.chantier[1][i] = 3;
    const M0 = matieres(monde);
    transporter(monde);
    assert.ok(proche(monde.chantier[0][i], 0.3 * monde.m[i]), `chantier de S ${monde.chantier[0][i]} contre 0,3·m = ${0.3 * monde.m[i]}`);
    assert.ok(proche(monde.chantier[1][i], 0.5 * monde.m[i]), `chantier de P ${monde.chantier[1][i]} contre 0,5·m`);
    memeMatiere(monde, M0, 'allèle');
  }
  // une cuirasse (mtEcart[P] = m) qui demande l'organe : aucun manque de P, le chantier de P est rendu au stock
  {
    const { monde, cs } = bande(1);
    const i = cs[0];
    poser(monde, i, CUIRASSE);
    demander(monde, i, ORGANE);
    monde.cible[i] = 0; monde.front[i] = 0; monde.phi[1][i] = 1;
    monde.chantier[1][i] = 3;
    const M0 = matieres(monde);
    transporter(monde);
    assert.equal(monde.chantier[1][i], 0, `chantier de P ${monde.chantier[1][i]} contre 0`);
    memeMatiere(monde, M0, 'cuirasse');
  }
});

test('J3-03, décision 73 (a) : sous le périssable de P (0,0174), la bande nourrie qui demande l\'organe le devient, par l\'appétit de son chantier ; matière exacte par k à chaque tic et mt = comp(type) × m', () => {
  const b = bandeNourrie(false), { monde, org, cs } = b;
  assert.ok(org.P.perte[1] > 0);
  const premier = jouerBande(b, 900);
  assert.ok(premier > 11, `un organe vient, payé au chantier sous le périssable (premier au tic ${premier})`);
  const vivantes = cs.filter(i => monde.proprio[i] === org.id);
  assert.ok(vivantes.length > 0 && vivantes.every(i => monde.typeTissu[i] === ORGANE && monde.typeCible[i] === AUCUNE), `toutes organes : ${vivantes.map(i => monde.typeTissu[i])}`);
  assert.ok(org.etat.cumul.perissable[1] > 0, 'du P a péri');
});

// Ajoutés après la contre-épreuve de C1b (docs/v2/j3/contre-c1b.md, m3) : le signe de mtEcart dans le manque que le
// transport tire vers le chantier (max(0 ; SC[cible]·m − mtEcart)) n'était joué dans aucun tic où mtEcart ≠ 0 ; la
// mutation « + mtEcart » passait tous les essais. Deux cas, un de chaque signe de l'écart.
test('J3-03, appétit du chantier sous un allèle de composition (S 1,8, mtEcart[S] = −0,3·m) : la bande nourrie qui demande l\'organe tire aussi le S manquant, et le devient', () => {
  const { monde, org, cs } = bandeNourrie(true);
  assert.ok(TISSU.changerComposition(monde, org, [1.8, 0]));
  const M0 = matieres(monde);
  let premier = -1;
  for (let t = 0; t < 900; t++) {
    if (t === 10) for (const i of cs) demander(monde, i, ORGANE);
    avancer(monde); monde.evenements.length = 0;
    memeMatiere(monde, M0, `tic ${t + 1}`);
    if (premier < 0 && cs.some(i => monde.typeTissu[i] === ORGANE)) premier = t + 1;
  }
  assert.ok(premier > 11, `le premier organe vient du chantier rempli par l'appétit (tic ${premier})`);
  const vivantes = cs.filter(i => monde.proprio[i] === org.id);
  assert.ok(vivantes.length > 0 && vivantes.every(i => monde.typeTissu[i] === ORGANE && monde.typeCible[i] === AUCUNE), `toutes organes : ${vivantes.map(i => monde.typeTissu[i])}`);
  for (const i of vivantes) assert.ok(proche(mt(monde, 0, i), 1.8 * monde.m[i]) && proche(mt(monde, 1, i), 0.5 * monde.m[i]), `mt = [1,8 ; 0,5]·m : [${mt(monde, 0, i)} ; ${mt(monde, 1, i)}]`);
});

test('J3-03, appétit du chantier depuis une cuirasse (mtEcart[P] = m) vers l\'organe : aucun manque, le transport ne tire aucun P vers le chantier ; la demande est servie au même tic (mt[P] = 0,5·m)', () => {
  const jouer = demande => {
    const { monde, cs } = bandeNourrie(true);
    for (const i of cs) poser(monde, i, CUIRASSE);
    const M0 = matieres(monde);
    for (let t = 0; t < 10; t++) { avancer(monde); monde.evenements.length = 0; }
    if (demande) for (const i of cs) demander(monde, i, ORGANE);
    avancer(monde); monde.evenements.length = 0;
    memeMatiere(monde, M0, `demande ${demande}`);
    if (demande) for (const i of cs) assert.ok(proche(mt(monde, 1, i), 0.5 * monde.m[i]), `mt[P] = 0,5·m : ${mt(monde, 1, i)}`);
    return { types: cs.map(i => monde.typeTissu[i]), chantier: cs.map(i => monde.chantier[1][i]) };
  };
  const sans = jouer(false), avec = jouer(true);
  assert.ok(sans.types.every(t => t === CUIRASSE));
  assert.ok(avec.types.every(t => t === ORGANE), `servie au tic même : ${avec.types}`);
  assert.deepEqual(avec.chantier, sans.chantier, 'le chantier de P est celui de la même bande sans demande');
});
