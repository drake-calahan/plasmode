// Cahier du jalon 2, § 3.10.5 et J2-06 : Rendre (Rétracter). `rendre { org, structure }` : une structure visible de org
// (sinon 16), dont l'empreinte ne porte aucune cellule de cœur (sinon 3). Branche aval : l'empreinte, plus les cellules du
// corps qui ne sont plus reliées au cœur quand on l'ôte (connexité de composerCorps). Pour ces cellules : mC = 0 (plus de
// construction, de pointe ni de naissance depuis elles) ; à chaque tic, m ← m − dt·m/τM (τM = 6 s), 0,8 de la matière
// libérée au stock de la cellule, le reste brûlé (destination de la part non recyclée d'une mort du J1) ; sous mMort, la
// cellule meurt avec ce recyclage de 0,8. Une branche déjà rendue entièrement : refus 16. `retracte` est publié.
// Aperçu (§ 5.8, décision 45) : 0,8 × (1 − e^−3) de la matière de la branche aval, et 0,6 × (1 − e^−3) à la résorption.
import test from 'node:test';
import assert from 'node:assert/strict';
import { soumettre, avancer, instantane, restaurer, empreinteMonde, matiere } from '../src/logique/monde.js';
import { verserBrule } from '../src/logique/corps.js';
import { releverMorts, enterrer } from '../src/logique/croissance.js';
import { lireStructures } from '../src/logique/structures/index.js';
import * as REGLE from '../src/logique/rendre.js';
import { mondeDessin, veine, grain, coeur, passer, poserArete, parType, vivant } from './aides-structures.mjs';
import { reference } from './aides.mjs';

// Le dessin de J2-20 (c) (tests/structures-suivi.test.mjs) : un tronc de 40 cellules entre deux gisements, cœur à
// l'ouest, et une branche morte de 8 cellules vers le sud depuis (35, 30), détectée Veine en déclin (VD1) après 3 passes.
function dessin({ rallonge = false } = {}) {
  const d = mondeDessin(); grain(d, 15, 30); grain(d, 55, 30); coeur(d, 15, 30);
  veine(d, [[15, 30], [55, 30]], 40, 2);
  const br = veine(d, [[35, 30], [35, 38]], 40, 0.05);
  for (let k = 0; k + 1 < br.length; k++) d.monde.empreinte[poserArete(d, br[k], br[k + 1], 40, 0.05)] = 0;
  const r = passer(d, 3);
  d.V = parType(r, 'declin')[0];
  assert.ok(d.V, 'une Veine en déclin visible');
  d.empreinte = [...d.V.cellules];
  // rallonge : 6 cellules posées après la détection au bout de la branche (hors de l'empreinte), reliées au cœur par elle
  d.rallonge = [];
  if (rallonge) for (const [x, y] of [[35, 39], [34, 40], [35, 40], [36, 40], [35, 41], [35, 42]]) d.rallonge.push(vivant(d, x, y));
  d.monde.evenements.length = 0;
  return d;
}
const exec = (monde, c) => monde.executeurs[c.type](monde, c);
const refus = monde => monde.evenements.filter(e => e.type === 'refus').map(e => e.code);
const sansEv = monde => { const t = instantane(monde); delete t.evenements; return JSON.stringify(t); };
const rendues = monde => { const r = []; for (let i = 0; i < monde.N; i++) if (monde.rendue[i]) r.push(i); return r; };
const trier = t => [...t].sort((a, b) => a - b);
const DECROIT = 1 - 0.1 / 6;   // (1 − dt/τM) par tic
// (par l'espace de noms : avant la règle, la souche n'exporte que rendre, et chaque essai échoue pour lui-même)
const { RENDRE, apercuRendre } = REGLE;

test('J2-06 : RENDRE porte τM = 6 s et le recyclage 0,8 (cahier, § 3.10.5)', () => {
  assert.equal(RENDRE.tauM, 6); assert.equal(RENDRE.recyclage, 0.8);
  assert.ok(Object.isFrozen(RENDRE));
});

test('J2-06 : refus — notion fermée (1), structure inconnue (16), cœur dans l\'empreinte (3) ; état intact', () => {
  const cas = [
    [d => { d.monde.notions = ['appel']; return { structure: d.V.id }; }, 1],
    [() => ({ structure: 'VD99' }), 16],
    [() => ({ structure: 'XX1' }), 16],
    [() => ({ structure: null }), 16],
    [() => ({ structure: 99 }), 16],
    [() => ({}), 16],
    [d => { coeur(d, 35, 34); return { structure: d.V.id }; }, 3],
  ];
  for (const [prep, code] of cas) {
    const d = dessin(), arg = prep(d), avant = sansEv(d.monde);
    exec(d.monde, { type: 'rendre', org: 1, ...arg });
    assert.deepEqual(refus(d.monde), [code], `${JSON.stringify(arg)} : refus ${code}`);
    assert.equal(sansEv(d.monde), avant, `${JSON.stringify(arg)} : état intact`);
    assert.ok(!d.monde.evenements.some(e => e.type === 'retracte'));
  }
  // un monde sans structures : toute structure est inconnue
  const d = dessin(); d.org.structEtat = null;
  exec(d.monde, { type: 'rendre', org: 1, structure: d.V.id });
  assert.deepEqual(refus(d.monde), [16]);
});

test('J2-06 : rendre accepte une structure visible (identité ou numéro sans ambiguïté) ; la branche aval est l\'empreinte et ce qu\'elle seule reliait ; mC = 0, plus de pointe ; retracte publié ; refus 16 une fois rendue entièrement', () => {
  for (const structure of ['VD1', 1]) {
    const d = dessin({ rallonge: true }), m = d.monde;
    for (const i of d.rallonge) m.front[i] = 1;
    exec(m, { type: 'rendre', org: 1, structure });
    assert.deepEqual(refus(m), [], `${structure} : aucun refus`);
    const attendu = trier([...d.empreinte, ...d.rallonge]);
    assert.deepEqual(rendues(m), attendu, `${structure} : l'empreinte et la rallonge, rien d'autre`);
    const ev = m.evenements.filter(e => e.type === 'retracte');
    assert.deepEqual(ev.map(e => [e.org, e.identite, e.cellules]), [[1, 1, attendu.length]], 'retracte { org, identite, cellules }');
    for (const i of attendu) { assert.equal(m.cible[i], 0, 'mC = 0'); assert.equal(m.front[i], 0, 'plus de pointe'); }
    // la passe des pointes ne les rallume pas
    m.tic += 4; m.etapes.find(e => e.nom === 'pointes').fonction(m);
    for (const i of attendu) assert.equal(m.front[i], 0, 'pointes : aucune depuis une cellule rendue');
    m.evenements.length = 0;
    exec(m, { type: 'rendre', org: 1, structure });
    assert.deepEqual(refus(m), [16], 'déjà rendue entièrement');
  }
});

test('J2-06 : à chaque tic, m ← m − dt·m/τM sur la branche rendue (le tissu ne la résorbe pas en plus), 0,8 au stock de la cellule, le reste brûlé ; matière à 1e-12', () => {
  const d = dessin(), m = d.monde, comp = d.org.P.composition[0];
  exec(m, { type: 'rendre', org: 1, structure: 'VD1' });
  const tissu = m.etapes.find(e => e.nom === 'tissu').fonction, M0 = matiere(m, 0);
  for (let t = 0; t < 30; t++) {
    const avant = d.empreinte.map(i => [m.m[i], m.provision[0][i]]), b0 = m.brule[0];
    m.tic++; tissu(m);
    let brule = 0;
    d.empreinte.forEach((i, a) => {
      const [m0, p0] = avant[a], dm = m0 * 0.1 / RENDRE.tauM;
      assert.ok(Math.abs(m.m[i] - (m0 - dm)) <= 1e-15, `tic ${t} : m ${m.m[i]} attendu ${m0 - dm}`);
      assert.ok(Math.abs(m.provision[0][i] - (p0 + 0.8 * comp * dm)) <= 1e-15, `tic ${t} : stock`);
      brule += 0.2 * comp * dm;
    });
    // (le reste du corps se résorbe aussi : le brûlé du tic compte au moins celui de la branche)
    assert.ok(m.brule[0] - b0 >= brule - 1e-12, `tic ${t} : brûlé ${m.brule[0] - b0} ≥ ${brule}`);
    assert.ok(Math.abs(matiere(m, 0) - M0) <= 1e-12 * Math.max(1, M0), `tic ${t} : matière`);
  }
  // le brûlé de la branche seule : sans le reste du corps (cible tenue à la biomasse), exactement 0,2 de la matière libérée
  const e = dessin(), n = e.monde;
  exec(n, { type: 'rendre', org: 1, structure: 'VD1' });
  const b0 = n.brule[0], m0 = e.empreinte.reduce((s, i) => s + n.m[i], 0);
  n.tic++; n.appels.fonteRendre(n); verserBrule(n);
  assert.ok(Math.abs((n.brule[0] - b0) - 0.2 * comp * m0 * 0.1 / RENDRE.tauM) <= 1e-14, 'fonte seule : 0,2 de la matière libérée brûle');
});

test('J2-06 : sous mMort, la cellule rendue meurt avec un recyclage de 0,8 (sa voisine vivante reçoit 0,8 de son tissu et ses stocks)', () => {
  const d = dessin(), m = d.monde, P = d.org.P, comp = P.composition[0];
  exec(m, { type: 'rendre', org: 1, structure: 'VD1' });
  const bout = d.empreinte.find(i => i === 38 * m.L + 35), voisine = 37 * m.L + 35;
  m.m[bout] = 0.081; m.provision[0][bout] = 0.3;
  const M0 = matiere(m, 0);
  m.tic++; m.appels.fonteRendre(m); verserBrule(m);
  const mb = m.m[bout], pb = m.provision[0][bout], pv = m.provision[0][voisine], b0 = m.brule[0];
  assert.ok(mb <= P.mMort, `sous mMort (${mb})`);
  releverMorts(m); enterrer(m);
  assert.equal(m.proprio[bout], 0, 'morte');
  assert.equal(m.rendue[bout], 0, 'le drapeau suit la cellule');
  assert.ok(Math.abs(m.provision[0][voisine] - (pv + pb + 0.8 * comp * mb)) <= 1e-15, 'la voisine reçoit 0,8 du tissu et le stock');
  assert.ok(Math.abs(m.brule[0] - b0 - 0.2 * comp * mb) <= 1e-15, '0,2 du tissu brûle');
  assert.ok(Math.abs(matiere(m, 0) - M0) <= 1e-12 * M0, 'matière');
});

// La mesure du cahier, branche synthétique sans flux : la branche de 8 cellules du dessin, portée à m = 2, rendue, et les
// seules étapes qui la touchent quand rien ne coule (la fonte, le brûlé versé, les morts) ; la part de sa matière rendue au
// corps en 180 tics est le recyclé (au stock de ses cellules, puis aux voisines vivantes à leur mort) sur sa matière de
// départ.
// Essai refondé par la décision 54 du cahier du jalon 2 (§ 0.10) : la branche synthétique a m = 2, pour que la cellule ne
// meure pas, ce que suppose le seuil 0,760. L'essai d'avant, « J2-06 : branche synthétique de cellules à m = 1 sans flux —
// part rendue au corps en 180 tics : 0,8 × (1 − e^−3) = 0,760 à 0,01 près », gardait m = 1 : ses cellules passaient sous
// mMort (0,08) au tic 151, et la suite partait par leguer (0,7447). Le seuil ne change pas.
/** Porte à `mb` la biomasse des cellules de la branche du dessin (état fabriqué, hors de toute règle). */
function porterBranche(d, mb) { for (const i of d.empreinte) d.monde.m[i] = mb; }
test('J2-06 : branche synthétique de cellules à m = 2 sans flux (décision 54) — part rendue au corps en 180 tics : 0,8 × (1 − e^−3) = 0,760 à 0,01 près, sans mort', () => {
  const d = dessin(), m = d.monde, comp = d.org.P.composition[0], cu = d.org.etat.cumul;
  porterBranche(d, 2);
  for (const i of d.empreinte) assert.equal(m.m[i], 2);
  const M0 = comp * 2 * d.empreinte.length, r0 = cu.recycle[0];
  exec(m, { type: 'rendre', org: 1, structure: 'VD1' });
  assert.deepEqual(refus(m), []);
  for (let t = 0; t < 180; t++) { m.tic++; m.appels.fonteRendre(m); verserBrule(m); releverMorts(m); enterrer(m); }
  for (const i of d.empreinte) assert.equal(m.proprio[i], d.org.id, 'aucune cellule de la branche ne meurt en 180 tics');
  const part = (cu.recycle[0] - r0) / M0;
  console.log(`J2-06 : part rendue en 180 tics ${part.toFixed(4)} (cahier 0,760 ; sans mort ${(0.8 * (1 - DECROIT ** 180)).toFixed(4)})`);
  assert.ok(Math.abs(part - 0.8 * (1 - Math.exp(-3))) <= 0.01, `part ${part}`);
});

// Essai refondé par la décision 54 du cahier du jalon 2 (§ 0.10) : le seuil de la résorption se tire de tauTissu = 10 s,
// 0,6 × (1 − e^−1,8) ≈ 0,50 à 0,01 près ; le 0,570 du cahier supposait τ = 6 s. L'essai d'avant, « J2-06 : résorption de la
// même branche, sans Rétracter : 0,6 × (1 − e^−3) = 0,570 à 0,01 près en 180 tics », mesurait 0,5017. La branche est celle
// de l'essai précédent (m = 2).
test('J2-06 : résorption de la même branche, sans Rétracter (décision 54) : 0,6 × (1 − e^−1,8) = 0,50 à 0,01 près en 180 tics (tauTissu = 10 s)', () => {
  const d = dessin(), m = d.monde, comp = d.org.P.composition[0];
  porterBranche(d, 2);
  assert.equal(d.org.P.tauTissu, 10, 'tauTissu du J1');
  const M0 = comp * 2 * d.empreinte.length, tissu = m.etapes.find(e => e.nom === 'tissu').fonction;
  for (let t = 0; t < 180; t++) { m.tic++; tissu(m); }
  // sans flux ni mort, le recyclé de chaque cellule reste dans sa réserve
  const part = d.empreinte.reduce((s, i) => s + m.provision[0][i], 0) / M0;
  console.log(`J2-06 : résorption en 180 tics ${part.toFixed(4)} (décision 54 : 0,50 ; tauTissu ${d.org.P.tauTissu} s)`);
  assert.ok(Math.abs(part - 0.50) <= 0.01, `part ${part}`);
});

test('J2-06 : la même règle, sans mort, rend 0,8 × (1 − (1 − dt/τM)^n) de la branche à 1e-12 (n = 150, avant mMort)', () => {
  const d = dessin(), m = d.monde, comp = d.org.P.composition[0], cu = d.org.etat.cumul;
  const M0 = comp * d.empreinte.length, r0 = cu.recycle[0];
  exec(m, { type: 'rendre', org: 1, structure: 'VD1' });
  for (let t = 0; t < 150; t++) { m.tic++; m.appels.fonteRendre(m); verserBrule(m); releverMorts(m); enterrer(m); }
  for (const i of d.empreinte) assert.equal(m.proprio[i], d.org.id, 'vivante à 150 tics');
  const part = (cu.recycle[0] - r0) / M0;
  assert.ok(Math.abs(part - 0.8 * (1 - DECROIT ** 150)) <= 1e-12, `part ${part}`);
});

// Essai refondu après la contre-épreuve du lot corps (défaut 10), selon la décision 54 : la résorption de l'aperçu se tire
// de tauTissu, comme le seuil de J2-06 (0,6 × (1 − e^(−18/τ)), 180 tics de 0,1 s ; τ = 10 s : ≈ 0,50 de la matière).
// L'essai d'avant, « J2-06 : aperçu de Rétracter — cellules, matière de la branche aval (S), 0,8 et 0,6 × (1 − e^−3) de
// cette matière ; rien pour une structure refusée », figeait 0,6 × (1 − e^−3) ≈ 0,57 (τ = 6 s), que la simulation ne
// suit plus. La part de Rétracter, 0,8 × (1 − e^−3) (τM = 6 s), ne change pas.
test('J2-06 : aperçu de Rétracter — cellules, matière de la branche aval (S), 0,8 × (1 − e^−3) et 0,6 × (1 − e^(−18/tauTissu)) de cette matière (décision 54) ; rien pour une structure refusée', () => {
  const d = dessin({ rallonge: true }), m = d.monde, comp = d.org.P.composition[0];
  for (const [a, i] of d.rallonge.entries()) m.m[i] = 0.5 + 0.1 * a;
  const sortie = new Float64Array(4);
  assert.equal(apercuRendre(m, 1, 'VD1', sortie), true);
  const cellules = [...d.empreinte, ...d.rallonge], M = comp * cellules.reduce((s, i) => s + m.m[i], 0), f = 1 - Math.exp(-3);
  assert.equal(d.org.P.tauTissu, 10, 'tauTissu du J1 : 10 s');
  const fT = tau => 1 - Math.exp(-18 / tau);
  assert.equal(sortie[0], cellules.length);
  assert.ok(Math.abs(sortie[1] - M) <= 1e-12, `matière ${sortie[1]} attendue ${M}`);
  assert.ok(Math.abs(sortie[2] - 0.8 * f * M) <= 1e-12);
  assert.ok(Math.abs(sortie[3] - 0.6 * fT(10) * M) <= 1e-12, `résorption ${sortie[3] / M} de la matière, attendue ${0.6 * fT(10)}`);
  // la part suit tauTissu de l'organisme : à 6 s, l'ancienne 0,6 × (1 − e^−3) ; à 20 s, 0,6 × (1 − e^−0,9)
  for (const tau of [6, 20]) {
    d.org.P.tauTissu = tau; apercuRendre(m, 1, 'VD1', sortie);
    assert.ok(Math.abs(sortie[3] - 0.6 * fT(tau) * M) <= 1e-12, `tauTissu ${tau} : ${sortie[3] / M}`);
  }
  d.org.P.tauTissu = 10;
  assert.ok(rendues(m).length === 0, 'l\'aperçu ne rend rien');
  const avant = sansEv(m);
  for (const s of ['VD99', null]) { sortie.fill(7); assert.equal(apercuRendre(m, 1, s, sortie), false); assert.ok(sortie.every(v => v === 0)); }
  coeur(d, 35, 34); sortie.fill(7);
  assert.equal(apercuRendre(m, 1, 'VD1', sortie), false, 'cœur dans l\'empreinte'); assert.ok(sortie.every(v => v === 0));
  coeur(d, 15, 30);
  assert.equal(sansEv(m), avant, 'état intact');
});

test('J2-06 : l\'état de la fonte est déclaré — l\'instantané pris pendant la fonte reprend au bit près (rien dans monde.travail)', () => {
  const A = dessin({ rallonge: true });
  soumettre(A.monde, { type: 'rendre', org: 1, structure: 'VD1' });
  for (let t = 0; t < 40; t++) avancer(A.monde);
  assert.ok(rendues(A.monde).length > 0, 'pendant la fonte');
  const s = JSON.parse(JSON.stringify(instantane(A.monde)));
  assert.ok(s.champs.rendue, 'le champ rendue est dans l\'instantané');
  const B = dessin({ rallonge: true });
  restaurer(B.monde, s);
  assert.equal(empreinteMonde(B.monde), empreinteMonde(A.monde));
  for (let t = 0; t < 120; t++) { avancer(A.monde); avancer(B.monde); }
  assert.equal(empreinteMonde(B.monde), empreinteMonde(A.monde), 'même empreinte 120 tics après la reprise');
  // et l'empreinte voit le drapeau
  const e0 = empreinteMonde(B.monde), i = B.org.liste[0], v = B.monde.rendue[i];
  B.monde.rendue[i] = 1 - v; assert.notEqual(empreinteMonde(B.monde), e0); B.monde.rendue[i] = v;
});

test('J2-06 : scène de référence à 300 s — Rétracter une structure sans cœur : branche drapée, ni construction ni pointe, m ≤ m0·(1 − dt/τM)^n, matière à 1e-12 à chaque tic ; un numéro ambigu est refusé (16)', () => {
  const s = reference({ graine: 1 }), m = s.monde, org = s.org;
  for (let t = 0; t < 3000; t++) { s.joueur.tic(); avancer(m); }
  const S = [], n = lireStructures(m, org, S), coeurs = org.etat.coeurs.map(c => c.cellule);
  const cible = S.slice(0, n).find(x => x.type !== 'charniere' && x.nCellules >= 8 && ![...x.cellules].some(i => coeurs.includes(i)));
  assert.ok(cible, 'une structure sans cœur à 300 s');
  // numéro partagé par deux types (T1 et CH1, par exemple) : ambigu
  const nums = S.slice(0, n).map(x => x.numero), ambigu = nums.find((v, a) => nums.indexOf(v) !== a);
  assert.ok(ambigu !== undefined, 'un numéro porté par deux types');
  m.evenements.length = 0; exec(m, { type: 'rendre', org: 1, structure: ambigu });
  assert.deepEqual(refus(m), [16], 'numéro ambigu');
  const empreinte = [...cible.cellules];
  soumettre(m, { type: 'rendre', org: 1, structure: cible.id });
  m.evenements.length = 0; avancer(m);
  assert.deepEqual(refus(m), []);
  const ev = m.evenements.find(e => e.type === 'retracte');
  assert.ok(ev, 'retracte publié');
  const branche = rendues(m);
  assert.equal(ev.cellules, branche.length);
  // (T3-2, décision 242 b) son rang depuis la fourche, le même jusqu'à sa mort : le bras meurt par le bout. Forme d'avant : 1 partout, ici et plus bas
  const rang = new Map(branche.map(i => [i, m.rendue[i]])); assert.ok(new Set(rang.values()).size > 1, 'plus d\'un rang');
  for (const i of empreinte) assert.ok(m.rendue[i] > 0, 'l\'empreinte est rendue');
  for (const i of branche) { assert.equal(m.proprio[i], org.id); assert.ok(!coeurs.includes(i), 'aucune cellule de cœur'); }
  const m0 = new Map(branche.map(i => [i, m.m[i]])), M0 = matiere(m, 0);
  for (let t = 1; t <= 180; t++) {
    s.joueur.tic(); avancer(m);
    assert.ok(Math.abs(matiere(m, 0) - M0) <= 1e-12 * M0, `tic ${t} : matière`);
    for (const [i, v] of m0) {
      if (m.proprio[i] !== org.id) continue;
      assert.equal(m.rendue[i], rang.get(i)); assert.equal(m.cible[i], 0, 'mC = 0'); assert.equal(m.front[i], 0, 'aucune pointe');
      assert.ok(m.m[i] <= v * DECROIT ** t + 1e-12, `tic ${t} : m ${m.m[i]} > ${v * DECROIT ** t}`);
    }
  }
  console.log(`J2-06, référence graine 1 : ${cible.id} rendue au tic 3 000, ${branche.length} cellules ; vivantes 180 tics plus tard : ${[...m0.keys()].filter(i => m.proprio[i] === org.id).length}`);
});
