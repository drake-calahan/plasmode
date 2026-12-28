// J3-38 (b), (c) et (d) : déterminisme des actes des rivales à travers un instantané et entre deux processus (cahier du J3,
// partie 2 § 4 ; § 17 du modèle, « Test » ; lot R9, rejeu de R4 à R8).
// (b) un instantané pris à t_A + 200 d'un raid (sceneRaid), restauré dans un second monde, donne les mêmes octets de trame
//     que le monde d'origine pendant 600 tics (graines 1 à 10) ;
// (c) un instantané pris pendant un Troc proposé ouvert (la partie épinglée de troc-propose.test.mjs), `accepter` joué
//     après la restauration, dans les deux mondes : mêmes octets de trame pendant 600 tics, et le Troc a lieu ;
// (d) deux processus, trois souches (tests/aides/trois-souches.mjs, option raids), 6 000 tics : même relevé.
// Les deux mondes ont chacun leur écrivain de trame, créé au même tic (après l'instantané), la liste des événements vidée
// avant : leurs files partent vides.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { avancer, instantane, restaurer, soumettre, empreinteMonde } from '../src/logique/monde.js';
import { sceneRaid } from '../src/logique/scenes.js';
import * as F from '../src/logique/trame-format.js';
import { creerEcrivain, ecrireTrame, validerEvenements } from '../src/logique/trame.js';
import { sceneTroc, poserTresor } from './aides/troc.mjs';

const GRAINES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

// joue n tics dans les deux mondes, avec un écrivain chacun ; `avant(monde, t)` est appelé dans chacun avant le tic t ;
// rend le premier tic où les octets diffèrent (−1 sinon) et les événements de b
function comparer(a, b, n, avant = () => {}) {
  for (const m of [a, b]) m.evenements.length = 0;
  const ta = new ArrayBuffer(F.tailleTrame(a.L, a.H)), tb = new ArrayBuffer(F.tailleTrame(b.L, b.H));
  const Ea = creerEcrivain(a, [ta]), Eb = creerEcrivain(b, [tb]), ua = new Uint8Array(ta), ub = new Uint8Array(tb);
  const evs = [];
  for (let t = 0; t < n; t++) {
    avant(a, t); avant(b, t);
    const nb = b.evenements.length;
    avancer(a); avancer(b);
    for (let k = nb; k < b.evenements.length; k++) evs.push(b.evenements[k]);
    validerEvenements(Ea, ecrireTrame(Ea, 0)); validerEvenements(Eb, ecrireTrame(Eb, 0));
    if (ua.length !== ub.length) return { diff: t, evs };
    for (let i = 0; i < ua.length; i++) if (ua[i] !== ub[i]) return { diff: t, octet: i, evs };
  }
  return { diff: -1, evs, empreintes: [empreinteMonde(a), empreinteMonde(b)] };
}

test('J3-38 (b) : un instantané à t_A + 200 d\'un raid, restauré dans un second monde : mêmes octets de trame 600 tics (graines 1 à 10)', () => {
  for (const g of GRAINES) {
    const A = sceneRaid({ graine: g }).monde;
    let tA = -1;
    while (tA < 0 && A.tic < 1200) { const n = A.evenements.length; avancer(A); const e = A.evenements.slice(n).find(x => x.type === 'raidAnnonce'); if (e) tA = e.tic; A.evenements.length = 0; }
    assert.ok(tA >= 0, `graine ${g} : un raid`);
    while (A.tic < tA + 200) { avancer(A); A.evenements.length = 0; }
    assert.equal(A.organismes[2].etatJ2.raid.phase, 2, `graine ${g} : en pleine Poussée du raid`);
    const B = sceneRaid({ graine: g }).monde;
    restaurer(B, JSON.parse(JSON.stringify(instantane(A))));
    assert.equal(empreinteMonde(B), empreinteMonde(A), `graine ${g} : même empreinte à la restauration`);
    const r = comparer(A, B, 600);
    assert.equal(r.diff, -1, `graine ${g} : octets différents au tic ${r.diff} (octet ${r.octet})`);
    assert.equal(r.evs.filter(e => e.type === 'raidFini').length, 1, `graine ${g} : le raid finit dans le monde restauré`);
  }
});

test('J3-38 (c) : un instantané pendant un Troc proposé ouvert, accepter joué après la restauration : mêmes octets de trame 600 tics, le Troc a lieu', () => {
  // (les graines qui donnent une proposition en 1 800 tics : 1, 2, 3, 4, 6, 9 ; voir rivales-matiere.test.mjs)
  for (const g of [1, 2, 3, 4, 6, 9]) {
    const s = sceneTroc({ souche: 2, graine: g }), A = s.monde;
    let prop = null;
    while (prop === null && A.tic < 1800) {
      poserTresor(s.joueur, 0, [50, 60.5]); poserTresor(s.lichen, 0, [110, 0]);
      const n = A.evenements.length; avancer(A); prop = A.evenements.slice(n).find(e => e.type === 'trocPropose') ?? null; A.evenements.length = 0;
    }
    assert.ok(prop !== null, `graine ${g} : une proposition`);
    // l'instantané est pris au premier tic ≡ 1 (mod 10) à 30 tics au moins de la proposition : le premier tic joué après la
    // restauration est un pas de contact. (Choix du lot R9 : le champ 34 de la trame lit la tenue et la pression du dernier
    // pas de contact, du travail non déclaré, contact.js, « une partie reprise d'un instantané les retrouve au pas
    // suivant » ; pris au tic proposition + 30, l'instantané donnait, à la graine 1, une trame différente au premier tic,
    // octet 142 180, champ 34 contactForces, et la même ensuite. Question au directeur, lot-r9.md.)
    for (let t = 0; t < 30 || A.tic % 10 !== 1; t++) { avancer(A); A.evenements.length = 0; }
    assert.ok(A.organismes[2].etatJ2.trocPropose.fin > A.tic, `graine ${g} : la proposition est ouverte à l'instantané`);
    const B = sceneTroc({ souche: 2, graine: g }).monde;
    restaurer(B, JSON.parse(JSON.stringify(instantane(A))));
    // (au tic d'accepter, les trésors sont épinglés de nouveau dans les deux mondes, comme troc-propose.test.mjs le fait à
    // chaque tic : sans cela le trésor du joueur a bougé et accepter est refusé « y changé »)
    const r = comparer(A, B, 600, (m, t) => {
      if (t !== 1) return;
      poserTresor(m.organismes[1], 0, [50, 60.5]); poserTresor(m.organismes[2], 0, [110, 0]);
      soumettre(m, { type: 'accepter', org: 1, rivale: 2 });
    });
    assert.equal(r.diff, -1, `graine ${g} : octets différents au tic ${r.diff} (octet ${r.octet})`);
    assert.equal(r.evs.filter(e => e.type === 'troc').length, 1, `graine ${g} : le Troc accepté a lieu (${JSON.stringify(r.evs.filter(e => e.type === 'refus'))})`);
  }
});

// Décision 135 (a) du cahier du J3 (lot R9b ; m6 de contre-r9.md) : la tenue et la pression du dernier pas de contact
// (monde.travail.contactTenue, contactPression, que le champ 34 de la trame lit) sont du travail gardé, comme sK
// (décision 91 a) : un instantané pris à un tic ≢ 1 (mod 10), hors d'un pas de contact, rend le même champ 34. Avant ce
// lot, à la graine 1, l'instantané pris à un tic ≡ 2 donnait 9 tics différents sur 30, à un tic ≡ 5, 6 (contre-r9.md,
// instantane-c.mjs) : l'essai J3-38 (c) ci-dessus prend le sien à un tic ≡ 1 pour cela.
test('J3-38 (c), décision 135 (a) : un instantané pris à un tic ≡ 2 ou ≡ 5 (mod 10) pendant un Troc proposé : mêmes octets de trame 60 tics, champ 34 compris', () => {
  let n = 0;
  for (const g of [1, 2, 3, 4, 6, 9]) for (const phase of [2, 5]) {
    const s = sceneTroc({ souche: 2, graine: g }), A = s.monde;
    let prop = null;
    while (prop === null && A.tic < 1800) {
      poserTresor(s.joueur, 0, [50, 60.5]); poserTresor(s.lichen, 0, [110, 0]);
      const k = A.evenements.length; avancer(A); prop = A.evenements.slice(k).find(e => e.type === 'trocPropose') ?? null; A.evenements.length = 0;
    }
    assert.ok(prop !== null, `graine ${g} : une proposition`);
    for (let t = 0; t < 30 || A.tic % 10 !== phase; t++) { avancer(A); A.evenements.length = 0; }
    const B = sceneTroc({ souche: 2, graine: g }).monde, t0 = A.tic;
    restaurer(B, JSON.parse(JSON.stringify(instantane(A))));
    const r = comparer(A, B, 60);
    assert.equal(r.diff, -1, `graine ${g}, instantané au tic ${t0} (≡ ${phase}) : octets différents au tic ${r.diff} (octet ${r.octet})`);
    n++;
  }
  assert.equal(n, 12);
});

// Décision 135 (b) du cahier du J3 (lot R9c) : les deux essais (c) ci-dessus, rejoués sur sceneTrocPropose
// (tests/aides/troc.mjs : une proposition à chaque graine), graines 1 à 10 : l'instantané au premier tic ≡ 1 à 30 tics au
// moins de la proposition, accepter joué après la restauration, mêmes octets 600 tics et le Troc a lieu ; et un
// instantané à un tic ≡ 2 et ≡ 5, mêmes octets 60 tics.
test('J3-38 (c), décision 135 (b) : sur sceneTrocPropose, graines 1 à 10, un instantané pendant le Troc proposé ouvert : accepter après la restauration, mêmes octets 600 tics et le Troc a lieu ; à un tic ≡ 2 ou ≡ 5, mêmes octets 60 tics', async () => {
  const A0 = await import('./aides/troc.mjs');
  assert.equal(typeof A0.sceneTrocPropose, 'function', 'sceneTrocPropose (tests/aides/troc.mjs)');
  let n = 0;
  for (const g of GRAINES) for (const phase of [1, 2, 5]) {
    const s = A0.sceneTrocPropose({ graine: g }), A = s.monde;
    let prop = null;
    while (prop === null && A.tic < 1800) {
      poserTresor(s.joueur, 0, [50, 60.5]); poserTresor(s.lichen, 0, [110, 0]);
      const k = A.evenements.length; avancer(A); prop = A.evenements.slice(k).find(e => e.type === 'trocPropose') ?? null; A.evenements.length = 0;
    }
    assert.ok(prop !== null, `graine ${g} : une proposition`);
    for (let t = 0; t < 30 || A.tic % 10 !== phase; t++) { avancer(A); A.evenements.length = 0; }
    assert.ok(A.organismes[2].etatJ2.trocPropose.fin > A.tic, `graine ${g} : la proposition est ouverte à l'instantané`);
    const B = A0.sceneTrocPropose({ graine: g }).monde, t0 = A.tic;
    restaurer(B, JSON.parse(JSON.stringify(instantane(A))));
    if (phase === 1) {
      const r = comparer(A, B, 600, (m, t) => {
        if (t !== 1) return;
        poserTresor(m.organismes[1], 0, [50, 60.5]); poserTresor(m.organismes[2], 0, [110, 0]);
        soumettre(m, { type: 'accepter', org: 1, rivale: 2 });
      });
      assert.equal(r.diff, -1, `graine ${g} : octets différents au tic ${r.diff} (octet ${r.octet})`);
      assert.equal(r.evs.filter(e => e.type === 'troc').length, 1, `graine ${g} : le Troc accepté a lieu (${JSON.stringify(r.evs.filter(e => e.type === 'refus'))})`);
    } else {
      const r = comparer(A, B, 60);
      assert.equal(r.diff, -1, `graine ${g}, instantané au tic ${t0} (≡ ${phase}) : octets différents au tic ${r.diff} (octet ${r.octet})`);
    }
    n++;
  }
  assert.equal(n, 30);
});

// la partie de tests/aides/trois-souches.mjs, option raids, dans un processus à part ; rend sa ligne JSON
function jouerAPart(T, graine) {
  return new Promise((ok, ko) => {
    const p = spawn('nice', ['-n', '19', process.execPath, fileURLToPath(new URL('./aides/trois-souches.mjs', import.meta.url)), String(T), String(graine), '87', '68', '-', 'raids'], { stdio: ['ignore', 'pipe', 'pipe'] });
    let out = '', err = '';
    p.stdout.on('data', d => { out += d; }); p.stderr.on('data', d => { err += d; });
    p.on('close', code => (code === 0 ? ok(JSON.parse(out.trim().split('\n').pop())) : ko(new Error(`code ${code} : ${err}`))));
  });
}

test('J3-38 (d) : deux processus, trois souches (raids ouverts), 6 000 tics : même relevé (décisions, feuilles, monde)', async () => {
  const [a, b] = await Promise.all([jouerAPart(6000, 1), jouerAPart(6000, 1)]);
  assert.deepEqual(a, b, 'deux processus, mêmes décisions et même monde');
  assert.equal(a.decisions > 0, true);
  assert.equal(typeof a.raidsAnnonces, 'number', 'les raids sont relevés');
  assert.equal(a.feuillesFausses, 0, JSON.stringify(a.feuillesDetail));
});

// Lot R9b (décision 135 f ; m7 de contre-r9.md) : la partie à trois souches de J3-38 (d), « raids ouverts », ne joue
// aucun raid (raidsAnnonces 0 : la règle le permet, Carmin ne le choisit pas). Ici, un raid annoncé et fini : sceneRaid,
// graines 1 et 2, 1 100 tics, dans deux processus (tests/aides/raid-processus.mjs) : même relevé (t_A, raidFini, ses
// événements, l'empreinte du monde).
function raidAPart(graine) {
  return new Promise((ok, ko) => {
    const p = spawn('nice', ['-n', '19', process.execPath, fileURLToPath(new URL('./aides/raid-processus.mjs', import.meta.url)), '1100', String(graine)], { stdio: ['ignore', 'pipe', 'pipe'] });
    let out = '', err = '';
    p.stdout.on('data', d => { out += d; }); p.stderr.on('data', d => { err += d; });
    p.on('close', code => (code === 0 ? ok(JSON.parse(out.trim().split('\n').pop())) : ko(new Error(`code ${code} : ${err}`))));
  });
}

test('J3-38 (d), m7 : deux processus, sceneRaid (graines 1 et 2, 1 100 tics) : un raid annoncé et fini, même relevé', async () => {
  for (const g of [1, 2]) {
    const [a, b] = await Promise.all([raidAPart(g), raidAPart(g)]);
    assert.ok(a.tA >= 0 && a.fini === a.tA + 420, `graine ${g} : un raid annoncé (t_A ${a.tA}) et fini à t_A + 420 (${a.fini})`);
    assert.ok(a.raid.some(([, t]) => t === 'coupe'), `graine ${g} : les coupes du raid relevées`);
    assert.deepEqual(a, b, `graine ${g} : deux processus, même relevé`);
  }
});

