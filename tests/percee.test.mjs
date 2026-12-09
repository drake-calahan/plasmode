// Décision 63 du cahier du jalon 2 (§ 0.11) : les mesures de tools/percee.mjs (J2-02 a, J2-01 c et J2-01 d, grille de la
// décision 55) jouent la scène contact avec l'Appel de l'attaquante au-delà du front (option attaque de sceneContact),
// le même montage que les essais J2-01 c et J2-01 d de tests/contact.test.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as Percee from '../tools/percee.mjs';

test('tools/percee.mjs, décision 63 : la percée (J2-02 a) fait attaquer l\'organisme 1, J2-01 c l\'organisme 2 (la veine), J2-01 d l\'organisme 1 ; Morsure de l\'attaquante seule', () => {
  const O = Percee.OPTIONS_MESURE;
  assert.ok(O, 'tools/percee.mjs exporte OPTIONS_MESURE');
  assert.deepEqual({ attaque: O.percee.attaque, morsure: O.percee.morsure }, { attaque: 1, morsure: [1, 0] }, 'J2-02 a');
  assert.deepEqual({ attaque: O.frontVeine.attaque, morsure: O.frontVeine.morsure, veine: O.frontVeine.veine, tenirVeine: O.frontVeine.tenirVeine },
    { attaque: 2, morsure: [0, 1], veine: 900, tenirVeine: true }, 'J2-01 c');
  assert.deepEqual({ attaque: O.tronc.attaque, morsure: O.tronc.morsure, veine: O.tronc.veine, tenirVeine: O.tronc.tenirVeine },
    { attaque: 1, morsure: [1, 0], veine: 400, tenirVeine: true }, 'J2-01 d');
});

test('tools/percee.mjs, décision 63 : une partie de percée (graine 1) joue l\'Appel de l\'organisme 1 en (45, 10)', () => {
  const r = Percee.mesurerPercee(1, { tics: 60 });
  assert.deepEqual(r.appel1, [45, 10], 'l\'épingle de l\'attaquante');
});

// Défaut 16 de la contre-épreuve du lot corps (docs/v2/j2/contre-corps.md) : le verdict « tient » de la grille lit J2-01 d
// comme son essai (tests/contact.test.mjs) : aucune cellule de la veine imposée perdue ET au moins un tic au contact.
test('tools/percee.mjs, défaut 16 : le verdict « tient » de J2-01 d est faux quand la veine imposée n\'est jamais au contact', () => {
  assert.equal(typeof Percee.verdict, 'function', 'tools/percee.mjs exporte verdict');
  const batterieOk = { sansPercee: 0, moyenne: 6 }, chitineOk = { sansPercee: 0, moyenne: 9 }, c = { t0: 10, perdues: 10 };
  assert.equal(Percee.verdict(batterieOk, chitineOk, c, { t0: 394, perdues: 0, pasVeine: 0 }).d, false, 'pasVeine 0 : tient.d faux');
  assert.equal(Percee.verdict(batterieOk, chitineOk, c, { t0: 394, perdues: 0, pasVeine: 1 }).d, true, 'pasVeine 1, aucune perte : tient.d vrai');
  assert.equal(Percee.verdict(batterieOk, chitineOk, c, { t0: 394, perdues: 1, pasVeine: 5 }).d, false, 'une cellule perdue : tient.d faux');
  assert.equal(Percee.verdict(batterieOk, chitineOk, c, { t0: -1, perdues: 0, pasVeine: 0 }).d, false, 'aucun contact : tient.d faux');
});

test('tools/percee.mjs, défaut 16 : au point du cahier (graine 1), la veine imposée n\'est jamais au contact, donc J2-01 d ne tient pas', () => {
  // (décision 68 : mesurerTronc joue désormais le montage du couloir, où la veine va jusqu'au front ; cet essai garde le
  // montage de la décision 63 qu'il jugeait, passé en clair : l'essai d'avant appelait mesurerTronc(1), qui le jouait par
  // défaut ; nom, scène et assertions inchangés)
  const d = Percee.mesurerTronc(1, { veine: 400, tenirVeine: true, morsure: [1, 0], attaque: 1 });
  assert.ok(d.t0 >= 0, 'les corps se touchent');
  assert.equal(d.pasVeine, 0, 'aucun tic au contact pour la veine imposée (comme l\'essai J2-01 d : « 0 tics sur 1 200 »)');
  assert.equal(Percee.verdict({ sansPercee: 0, moyenne: 6 }, { sansPercee: 0, moyenne: 9 }, { t0: 10, perdues: 10 }, d).d, false, 'tient.d faux');
});

// Décision 68 du cahier du jalon 2 (§ 0.12) : les mesures se jouent dans le couloir de murs (option couloir), la veine de
// J2-01 c et d tenue jusqu'au front (option veineFront) ; la grille de la décision 55 est rejouée, puis étendue dans la
// même forme (kC jusqu'à 3, r0 jusqu'à 0,1, mordant jusqu'à 10).
test('tools/percee.mjs, décision 68 : chaque mesure joue le couloir ; J2-01 c et d tiennent leur veine jusqu\'au front', () => {
  const O = Percee.OPTIONS_MESURE;
  for (const n of ['percee', 'frontVeine', 'tronc']) assert.equal(O[n].couloir, true, `${n} : couloir`);
  assert.equal(O.frontVeine.veineFront, true, 'J2-01 c : veineFront');
  assert.equal(O.tronc.veineFront, true, 'J2-01 d : veineFront');
  assert.equal(O.percee.veineFront, undefined, 'J2-02 a : sans veine');
});

test('tools/percee.mjs, décision 68 (c) : les grilles — celle de la décision 55 (49 points r0,kC,force), puis son extension (r0 de 1 à 0,1, kC de 0,1 à 3, mordant 2, 5 et 10) ; lirePoint lit « r0,kC[,force[,mordant]] »', () => {
  assert.equal(typeof Percee.lirePoint, 'function', 'tools/percee.mjs exporte lirePoint');
  assert.deepEqual(Percee.lirePoint('1,0.1'), { r0: 1, kC: 0.1, force: 0, mordant: 1 });
  assert.deepEqual(Percee.lirePoint('0.2,3,0,10'), { r0: 0.2, kC: 3, force: 0, mordant: 10 });
  const G55 = Percee.GRILLE_D55, G68 = Percee.GRILLE_D68;
  assert.equal(G55.length, 49, 'la grille de la décision 55');
  assert.deepEqual(G55[0], { r0: 1, kC: 0.1, force: 0, mordant: 1 }, 'son premier point, celui du cahier');
  assert.ok(G55.every(p => p.mordant === 1), 'mordant 1 dans la grille de la décision 55');
  assert.equal(G68.length, 4 * 7 * 3, 'l\'extension : r0 (1, 0,5, 0,2, 0,1) × kC (0,1, 0,2, 0,5, 0,667, 1, 2, 3) × mordant (2, 5, 10)');
  assert.ok(G68.every(p => p.r0 >= 0.1 && p.r0 <= 1 && p.kC >= 0.1 && p.kC <= 3 && [2, 5, 10].includes(p.mordant) && p.force === 0), 'dans les bornes de la décision 68');
});

// Décision 71 du cahier du jalon 2 (§ 0.13) : la perte du contact se divise par la paroi, Δm_j = min(m_j ; kC·max(0 ;
// N_j − R_j)/paroi_j), la tenue restant r0·m_j·paroi_j·(0,5 + s_j) ; grille sur cette forme : r0 ∈ {0,1 ; 0,2 ; 0,5},
// kC ∈ {0,5 ; 0,667 ; 1}, mordant ∈ {1 ; 2 ; 4} ; si aucun point ne tient le rapport 1,5, la perte se divise par paroi²
// (même grille). Le cinquième champ d'un point, paroiPerte, est l'exposant de la paroi qui divise la perte (0 : la forme
// d'avant, celle des grilles d55 et d68 ; 1 : la décision 71 ; 2 : son repli paroi²).
test('tools/percee.mjs, décision 71 : les grilles sur la forme divisée par la paroi (27 points r0 × kC × mordant), puis par paroi² ; lirePoint lit le cinquième champ paroiPerte ; les points des grilles d55 et d68 se jouent sous la forme d\'avant', () => {
  assert.deepEqual(Percee.lirePoint('0.2,0.667,0,2,1'), { r0: 0.2, kC: 0.667, force: 0, mordant: 2, paroiPerte: 1 });
  assert.deepEqual(Percee.lirePoint('0.5,1,0,4,2'), { r0: 0.5, kC: 1, force: 0, mordant: 4, paroiPerte: 2 });
  const G1 = Percee.GRILLE_D71, G2 = Percee.GRILLE_D71_PAROI2;
  assert.ok(Array.isArray(G1) && Array.isArray(G2), 'tools/percee.mjs exporte GRILLE_D71 et GRILLE_D71_PAROI2');
  for (const [G, e] of [[G1, 1], [G2, 2]]) {
    assert.equal(G.length, 27, `paroi^${e} : 3 × 3 × 3 points`);
    const cle = p => `${p.r0},${p.kC},${p.mordant}`, attendues = [];
    for (const r0 of [0.1, 0.2, 0.5]) for (const kC of [0.5, 0.667, 1]) for (const mordant of [1, 2, 4]) attendues.push(`${r0},${kC},${mordant}`);
    assert.deepEqual(G.map(cle).sort(), attendues.sort(), `paroi^${e} : les points de la décision 71`);
    assert.ok(G.every(p => p.force === 0 && p.paroiPerte === e), `paroi^${e} : force 0, exposant ${e}`);
  }
  assert.equal(Percee.exposantParoi(Percee.GRILLE_D55[0]), 0, 'un point de la grille d55 : la forme d\'avant');
  assert.equal(Percee.exposantParoi(Percee.GRILLE_D68[0]), 0, 'un point de la grille d68 : la forme d\'avant');
  assert.equal(Percee.exposantParoi(G2[0]), 2);
});

// Départage de la décision 71 : parmi les points qui tiennent, le plus proche du point 24 de la décision 68 (r0 0,1,
// kC 0,667, mordant 2). **Choix** de la distance (au directeur) : la somme des |ln| des rapports de r0, kC et mordant.
test('tools/percee.mjs, décision 71 : le départage choisit, parmi les points qui tiennent, le plus proche du point 24 de la décision 68 (somme des |ln| des rapports)', () => {
  assert.deepEqual(Percee.POINT_D68_24, { r0: 0.1, kC: 0.667, mordant: 2 });
  assert.equal(Percee.distanceD68(Percee.POINT_D68_24), 0);
  assert.ok(Math.abs(Percee.distanceD68({ r0: 0.2, kC: 0.667, mordant: 4 }) - 2 * Math.log(2)) <= 1e-12);
  const lignes = [
    { r0: 0.5, kC: 1, mordant: 4, tient: { J2_02a: true, c: true, d: true }, essais: { a: true, b: true, c: true, d: true, e: true, f: true } },
    { r0: 0.1, kC: 0.5, mordant: 2, tient: { J2_02a: true, c: true, d: true }, essais: { a: true, b: true, c: true, d: true, e: true, f: true } },
    { r0: 0.1, kC: 0.667, mordant: 2, tient: { J2_02a: false, c: true, d: true }, essais: { a: true, b: true, c: true, d: true, e: true, f: true } },
    { r0: 0.1, kC: 0.667, mordant: 1, tient: { J2_02a: true, c: true, d: true }, essais: { a: true, b: true, c: true, d: true, e: true, f: false } },
  ];
  assert.equal(Percee.choisirPoint(lignes), lignes[1], 'le plus proche de ceux qui tiennent tout (J2-02 a, J2-01 a à f)');
  assert.equal(Percee.choisirPoint(lignes.slice(2)), null, 'aucun ne tient');
});
