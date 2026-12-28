// J3-34 (a) Raid de Carmin : la mécanique (cahier du J3, partie 2 § 2.8 ; lot R9). Six points, graines 1 à 10, n sur n,
// sur sceneRaid (src/logique/scenes.js ; Choix du lot, voir son en-tête) jouée par tests/aides/raid.mjs :
//   1. le calendrier du § 2.8 au tic près : annonce à t_A, Poussée de min(120 ; trésor S) à t_A + 180 (sur 60 tics),
//      épingle levée, Morsure et coupe 1 à t_A + 240, coupe 2 à t_A + 300, Morsure retirée à t_A + 360, raidFini à
//      t_A + 420 ;
//   2. aucun raid avant la ronde `desRonde`, au plus un par ronde, aucun sans 3 jetons libres ;
//   3. la cible est le pont choisi par la règle du § 2.8 (recalculée à part, tests/aides/raid.mjs, pontAttendu) ;
//   4. pendant le raid (t_A à t_A + 360), aucune autre action de Carmin ;
//   5. le genre 10 est au champ 24 de t_A à t_A + 360 (et plus après), raidAnnonce (40) est au champ 17 à t_A avec
//      tEffet = t_A + 180, raidFini (41) à t_A + 420 ; les colonnes 12 à 14 du champ 39 portent phase, pont et t_A ;
//   6. matière exacte à chaque tic du raid (écart relatif ≤ 1e-12 par nutriment, J3-10).
import test from 'node:test';
import assert from 'node:assert/strict';
import { jouerRaid, evsDe, CARMIN } from './aides/raid.mjs';
import { GENRES_INTENTION as G, EVENEMENTS as EV } from '../src/logique/trame-format.js';
import { TYPE_MORSURE } from '../src/logique/intention.js';

const GRAINES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
const cache = new Map();
const raid = (g, o = {}) => { const k = `${g}:${JSON.stringify(o)}`; if (!cache.has(k)) cache.set(k, jouerRaid({ graine: g, ...o })); return cache.get(k); };
const coupesDe = R => R.evs.filter(x => (x.e.type === 'coupe' && x.e.attaquant === CARMIN) || (x.e.type === 'refus' && x.e.org === CARMIN && x.e.commande === 'couper'));
const morsuresDe = R => R.evs.filter(x => x.e.type === 'refus' && x.e.org === CARMIN && x.e.commande === 'mordre');

test('J3-34 (a) 1 : le calendrier du raid au tic près (graines 1 à 10 ; et trésor de S sous 120)', () => {
  for (const g of GRAINES) for (const o of [{}, { tresorCarmin: 0 }]) {
    const R = raid(g, o), tA = R.tA, q = `graine ${g} ${JSON.stringify(o)}`;
    assert.ok(tA >= 0, `${q} : un raid`);
    assert.equal(tA % 10, 2, `${q} : t_A à un tic de décision`);
    const an = evsDe(R, 'raidAnnonce');
    assert.equal(an.length, 1, `${q} : une annonce`); assert.equal(an[0].tic, tA); assert.equal(an[0].e.tEffet, tA + 180, `${q} : tEffet`);
    // la Poussée : à t_A + 180, min(120 ; trésor S lu à la décision de ce tic), sur 60 tics, vers l'épingle du raid
    const po = evsDe(R, 'poussee').filter(x => x.e.org === CARMIN);
    assert.equal(po.length, 1, `${q} : une Poussée de Carmin`); assert.equal(po[0].tic, tA + 180, `${q} : Poussée à t_A + 180`);
    const tr = R.avant.get(tA + 180).tresorS;
    assert.equal(po[0].e.quantite, Math.min(120, tr), `${q} : quantité min(120 ; ${tr})`); assert.equal(po[0].e.fin, tA + 240, `${q} : 60 tics`);
    // l'épingle du raid (son numéro, posée à t_A) vit jusqu'à t_A + 239 et est levée à t_A + 240
    const ep = R.epingles[tA].filter(x => !R.epingles[tA - 1].some(y => y[0] === x[0]));
    assert.equal(ep.length, 1, `${q} : une épingle posée à t_A`);
    const nEp = ep[0][0];
    // (elle vit jusqu'à t_A + 239, sauf si elle est atteinte avant, règle de l'Appel du J1 : intentionAtteinte de cette
    // épingle, puis levée d'elle-même ; elle doit vivre au moins jusqu'à la Poussée, t_A + 180)
    const atteinte = R.evs.find(x => x.e.type === 'intentionAtteinte' && x.e.org === CARMIN && x.e.epingle === nEp);
    for (let t = tA; t < tA + 240; t++) {
      if (R.epingles[t].some(x => x[0] === nEp)) continue;
      assert.ok(atteinte && atteinte.tic <= t && t > tA + 180, `${q} : épingle ôtée au tic ${t} sans avoir été atteinte après la Poussée`);
      break;
    }
    assert.ok(!R.epingles[tA + 240].some(x => x[0] === nEp), `${q} : épingle levée à t_A + 240`);
    // la Morsure : posée à t_A + 240 (ou refusée à ce tic), retirée à t_A + 360
    const mo = R.epingles[tA + 240].filter(x => x[1] === TYPE_MORSURE), ref = morsuresDe(R);
    assert.ok(mo.length === 1 || (ref.length === 1 && ref[0].tic === tA + 240), `${q} : Morsure ou son refus à t_A + 240`);
    if (mo.length === 1) {
      assert.ok(!R.epingles[tA + 239].some(x => x[1] === TYPE_MORSURE), `${q} : pas de Morsure avant t_A + 240`);
      // (elle vit jusqu'à t_A + 359, sauf si elle prend fin d'elle-même avant : sa cible n'est plus au joueur, règle du J2,
      // intention.js, entretenirMorsures ; elle n'est pas alors levée par le raid)
      for (let t = tA + 240; t < tA + 360; t++) {
        if (R.epingles[t].some(x => x[0] === mo[0][0])) continue;
        const c = R.cibleMorsure[t].find(x => x[0] === mo[0][0]);
        assert.ok(c && c[1] !== 1, `${q} : Morsure ôtée au tic ${t} alors que sa cible est au joueur`);
        break;
      }
      assert.ok(!R.epingles[tA + 360].some(x => x[0] === mo[0][0]), `${q} : Morsure retirée à t_A + 360`);
    }
    // les coupes : une à t_A + 240, une à t_A + 300 (faite ou refusée), aucune autre
    assert.deepEqual(coupesDe(R).map(x => x.tic), [tA + 240, tA + 300], `${q} : coupes`);
    const fi = evsDe(R, 'raidFini');
    assert.equal(fi.length, 1, `${q} : un verdict`); assert.equal(fi[0].tic, tA + 420, `${q} : raidFini à t_A + 420`);
    assert.equal(typeof fi[0].e.sauve, 'boolean'); assert.ok(Number.isInteger(fi[0].e.pertes) && fi[0].e.pertes >= 0);
    assert.equal(R.s.carmin.etatJ2.raid.phase, 0, `${q} : raid vidé après le verdict`);
  }
  // (le cas sous 120 est réellement joué : à trésor de départ 0, la Poussée de la graine 1 est sous 120)
  assert.ok(evsDe(raid(1, { tresorCarmin: 0 }), 'poussee').find(x => x.e.org === CARMIN).e.quantite < 120, 'trésor S sous 120');
});

test('J3-34 (a) 2 : aucun raid avant la ronde desRonde, au plus un par ronde, aucun sans 3 jetons libres', () => {
  for (const g of GRAINES) {
    // desRonde 2 : de 600 à 1 799, Carmin a 3 jetons libres et un pont visé à au moins une décision, et ne raide pas
    const R = raid(g, { desRonde: 2, jusqua: 1800, arret: false });
    assert.equal(evsDe(R, 'raidAnnonce').length, 0, `graine ${g} : aucun raid avant la ronde 2`);
    const pret = [...R.avant.entries()].filter(([t, a]) => t >= 600 && a.libres >= 3 && a.attendu && a.attendu.pont);
    assert.ok(pret.length >= 1, `graine ${g} : 3 jetons libres et un pont visé à une décision de la ronde 1 (${pret.length})`);
    // desRonde 1 : un raid, avec 3 jetons libres à sa décision ; jusqu'à la fin de la ronde 1, aucun autre
    const R1 = raid(g, { jusqua: 1800, arret: false });
    const an = evsDe(R1, 'raidAnnonce');
    assert.equal(an.length, 1, `graine ${g} : un seul raid dans la ronde 1`);
    assert.equal(R1.avant.get(an[0].tic).libres, 3, `graine ${g} : 3 jetons libres à l'annonce`);
    // un jeton verrouillé jusqu'au tic 5 000 : jamais 3 libres, aucun raid
    const R2 = raid(g, { jusqua: 1100, arret: false, monter: s => { s.carmin.etat.jetons[2].fin = 5000; } });
    assert.equal(evsDe(R2, 'raidAnnonce').length, 0, `graine ${g} : aucun raid avec 2 jetons libres`);
    assert.ok([...R2.avant.values()].every(a => a.libres <= 2), `graine ${g} : jamais 3 jetons libres`);
  }
  // au plus un par ronde, sur une ronde où le pont tient : la parade « deux » le laisse visible ; Carmin n'en relance pas
  // dans la même ronde même avec 3 jetons libres et un pont visé (relevé), et relance à la ronde suivante si elle le peut
  for (const g of [1, 2, 3]) {
    const R = raid(g, { jusqua: 3600, arret: false, parade: 'deux' });
    const parRonde = new Map();
    for (const x of evsDe(R, 'raidAnnonce')) { const r = Math.floor(x.tic / 1800) + 1; parRonde.set(r, (parRonde.get(r) ?? 0) + 1); }
    for (const [r, n] of parRonde) assert.ok(n <= 1, `graine ${g} : ${n} raids dans la ronde ${r}`);
  }
});

test('J3-34 (a) 3 : la cible est le pont choisi par la règle du § 2.8 (deux ponts : le plus loin, qui isole le plus de matière)', () => {
  for (const g of GRAINES) for (const deuxPonts of [false, true]) {
    const R = raid(g, { deuxPonts }), tA = R.tA, q = `graine ${g}, deuxPonts ${deuxPonts}`;
    assert.ok(tA >= 0, `${q} : un raid`);
    const a = R.avant.get(tA).attendu;
    assert.ok(a && a.pont, `${q} : un pont attendu`);
    if (deuxPonts) assert.ok(a.ponts >= 2, `${q} : deux ponts visibles (${a.ponts})`);
    const an = evsDe(R, 'raidAnnonce')[0];
    assert.equal(an.e.pont, a.pont.cellule, `${q} : la cellule du pont visé`);
  }
});

test('J3-34 (a) 4 : pendant le raid, aucune autre action de Carmin', () => {
  for (const g of GRAINES) {
    const R = raid(g), tA = R.tA, q = `graine ${g}`;
    const avant = new Set(R.epingles[tA - 1].map(x => x[0])), poses = new Set();
    for (let t = tA; t <= tA + 360; t++) for (const x of R.epingles[t]) if (!avant.has(x[0])) poses.add(`${x[0]}:${x[1]}`);
    // l'épingle d'Appel du raid, et au plus la Morsure
    const types = [...poses].map(s => +s.split(':')[1]).sort();
    assert.ok(types.length >= 1 && types.length <= 2, `${q} : épingles posées pendant le raid ${[...poses]}`);
    assert.ok(types.filter(t => t !== TYPE_MORSURE).length === 1, `${q} : une seule épingle d'Appel`);
    // aucun télégraphe, Troc, Tribut, Pacte, Rétracter de Carmin ; ses seules Poussée et coupes sont celles du raid
    const autres = R.evs.filter(x => x.tic >= tA && x.tic <= tA + 360 && (x.e.org === CARMIN || x.e.rivale === CARMIN || x.e.attaquant === CARMIN)
      // (l'Humeur, mise à jour en fin de pouls, n'est pas une action de la rivale)
      && !['raidAnnonce', 'humeur', 'intentionAtteinte', 'structure', 'poussee', 'coupe', 'delie', 'gisementAtteint', 'gisementRevele', 'gisementEpuise', 'coeurAffame', 'coeurDeplace', 'coeurRepu', 'refus'].includes(x.e.type));
    assert.deepEqual(autres.map(x => `${x.tic}:${x.e.type}`), [], `${q} : autres actions`);
    assert.ok(evsDe(R, 'poussee').filter(x => x.e.org === CARMIN && x.tic >= tA && x.tic <= tA + 360).every(x => x.tic === tA + 180), `${q} : Poussée du raid seule`);
    assert.ok(coupesDe(R).filter(x => x.tic >= tA && x.tic <= tA + 360).every(x => x.tic === tA + 240 || x.tic === tA + 300), `${q} : coupes du raid seules`);
    assert.ok(R.evs.filter(x => x.e.type === 'refus' && x.e.org === CARMIN && x.tic >= tA && x.tic <= tA + 360).every(x => (x.e.commande === 'couper' || x.e.commande === 'mordre' || x.e.commande === 'pousser') && [tA + 180, tA + 240, tA + 300].includes(x.tic)), `${q} : refus hors du raid`);
    // la feuille de Carmin porte le raid à chaque tic de t_A à t_A + 359, et la Retenue ne change pas
    for (let t = tA; t < tA + 360; t++) assert.equal(R.feuille[t], G.raid, `${q} : feuille au tic ${t}`);
    const rs = [...R.avant.entries()].filter(([t]) => t >= tA && t <= tA + 360).map(([, a]) => a.retenue.join(','));
    assert.ok(rs.every(r => r === rs[0]), `${q} : Retenue de Carmin inchangée pendant le raid`);
  }
});

test('J3-34 (a) 5 : genre 10 au champ 24 de t_A à t_A + 360, raidAnnonce (40) et raidFini (41) au champ 17, champ 39', () => {
  for (const g of GRAINES) {
    const R = raid(g, { trame: true }), tA = R.tA, q = `graine ${g}`, Rd = R.s.carmin;
    const an = evsDe(R, 'raidAnnonce')[0], fi = evsDe(R, 'raidFini')[0];
    const l10 = t => R.trame[t].l24.filter(l => l[1] === G.raid);
    assert.equal(l10(tA - 1).length, 0, `${q} : rien avant t_A`);
    let cible = null;
    for (let t = tA; t <= tA + 360; t++) {
      const l = l10(t);
      assert.equal(l.length, 1, `${q} : une ligne de genre 10 au tic ${t}`);
      assert.equal(l[0][4], 1, `${q} : cible le joueur`); assert.equal(l[0][5], tA + 180, `${q} : tEffet`);
      if (cible === null) cible = l[0].slice(2, 4); else assert.deepEqual(l[0].slice(2, 4), cible, `${q} : la même cible`);
      const rel = R.trame[t].rel;
      assert.equal(rel[13], an.e.pont, `${q} : colonne 13, le pont, au tic ${t}`); assert.equal(rel[14], tA, `${q} : colonne 14, t_A`);
      assert.ok(rel[12] >= 1 && rel[12] <= 5, `${q} : colonne 12, phase ${rel[12]}`);
    }
    for (let t = tA + 361; t <= tA + 420; t++) assert.equal(l10(t).length, 0, `${q} : plus de genre 10 au tic ${t}`);
    assert.deepEqual(R.trame[tA + 421].rel.slice(12, 15), [0, 0, 0], `${q} : colonnes 12 à 14 à 0 après le verdict`);
    // (le champ 17 a 32 lignes ; les événements en trop passent à la trame suivante, trame.js, file d'attente : l'événement
    // est dans la trame de son tic, ou dans la première qui suit des trames pleines)
    const auChamp = (t0, ligne, quoi) => {
      let t = t0;
      while (t < t0 + 20 && !R.trame[t].l17.some(l => l[0] === ligne[0])) { assert.equal(R.trame[t].l17.length, 32, `${q} : ${quoi} absent d'une trame non pleine au tic ${t}`); t++; }
      assert.deepEqual(R.trame[t].l17.filter(l => l[0] === ligne[0]), [ligne], `${q} : ${quoi} au champ 17`);
    };
    auChamp(tA, [EV.raidAnnonce, CARMIN, an.e.pont, tA + 180], 'raidAnnonce');
    auChamp(tA + 420, [EV.raidFini, CARMIN, fi.e.sauve ? 1 : 0, fi.e.pertes], 'raidFini');
    assert.equal(Rd.etatJ2.raid.phase, 0);
  }
  assert.equal(EV.raidAnnonce, 40); assert.equal(EV.raidFini, 41); assert.equal(G.raid, 10);
});

test('J3-34 (a) 6 : matière exacte à chaque tic du raid (écart relatif ≤ 1e-12, chaque nutriment)', () => {
  for (const g of GRAINES) {
    const R = raid(g), tA = R.tA;
    assert.ok(tA >= 0 && R.fini === tA + 420, `graine ${g} : un raid entier`);
    let pire = 0;
    for (let t = 0; t <= tA + 420; t++) for (let k = 0; k < 2; k++) pire = Math.max(pire, Math.abs(R.mat[k][t] - R.depart[k]) / R.depart[k]);
    assert.ok(pire <= 1e-12, `graine ${g} : écart relatif ${pire}`);
    // (comme contre-r4.md, m3 : la matière de départ reste à l'échelle de la scène, l'écart relatif n'est pas dilué)
    for (let k = 0; k < 2; k++) assert.ok(R.depart[k] <= 10000, `graine ${g}, k ${k} : matière de départ ${R.depart[k]}`);
  }
});

// Après les mutations du lot (lot-r9.md § 5.3) : D5 (« plus d'un raid par ronde ») survivait, la scène d'un pont n'en
// laissant pas d'autre à viser ; avec deux ponts, la mutation relance un raid au tic 1 082 de la même ronde (graines 1
// et 2 ; 1 092 à la graine 3). Mutations qui doivent faire échouer : D5 de tools/sondes/mutations-r9.mjs.
test('J3-34 (a) 2, deux ponts : un seul raid dans la ronde 1, même quand le second pont reste à viser', () => {
  for (const g of [1, 2, 3]) {
    const R = raid(g, { deuxPonts: true, jusqua: 1800, arret: false, sonde: false });
    assert.equal(evsDe(R, 'raidAnnonce').length, 1, `graine ${g} : ${evsDe(R, 'raidAnnonce').map(x => x.tic)}`);
  }
});

// Après les mutations du lot (lot-r9.md § 5.3) : D10 (« pontSauve ne compte pas les cœurs perdus ») survivait, aucun
// raid de sceneRaid ne tuant de cœur. pontSauve est jugé ici sur l'état de départ (tic 0) : le gisement de P de la salle
// est est relié au cœur du joueur ; un cœur de plus à t_A qu'aujourd'hui (le joueur en a perdu un) fait tomber le pont.
test('J3-34, pont sauvé (§ 2.8) : relié et aucun cœur perdu ; un cœur perdu fait tomber le pont', async () => {
  const { sceneRaid, PLAN_RAID } = await import('../src/logique/scenes.js');
  const { pontSauve } = await import('../src/logique/rivales/carmin.js');
  const { monde, joueur, carmin } = sceneRaid({ graine: 1 }), L = monde.L;
  const g = monde.gisement[PLAN_RAID.est.y * L + PLAN_RAID.est.x];
  assert.ok(g > 0, 'le gisement de la salle est');
  const R = carmin.etatJ2.raid;
  R.nGisements = 1; R.gisements[0] = g; R.coeurs = joueur.etat.coeurs.length;
  assert.equal(pontSauve(monde, R), true, 'relié, autant de cœurs');
  R.coeurs = joueur.etat.coeurs.length + 1;
  assert.equal(pontSauve(monde, R), false, 'un cœur perdu depuis t_A');
});

// Lot R9b (décision 135 f ; m2 de contre-r9.md) : la levée de la Morsure à t_A + 360 (D3 de tools/sondes/mutations-r9.mjs
// survivait : la Morsure posée à t_A + 240 prend fin d'elle-même avant, sa cible perdue). Une Morsure de Carmin posée
// après t_A + 300 (sur la cellule du joueur révélée la plus proche de la cible du raid) et notée comme celle du raid
// est encore là à la fin du tic t_A + 359 et levée au tic t_A + 360.
test('J3-34 (a) 1, D3 : une Morsure du raid posée après t_A + 300 est levée au tic t_A + 360 (graines 1 à 10)', async () => {
  const { sceneRaid } = await import('../src/logique/scenes.js');
  const { avancer } = await import('../src/logique/monde.js');
  const { rangEpingle } = await import('../src/logique/intention.js');
  for (const g of GRAINES) {
    const { monde, carmin } = sceneRaid({ graine: g }), R = carmin.etatJ2.raid, L = monde.L, q = `graine ${g}`;
    const pas = () => { avancer(monde); monde.evenements.length = 0; };
    while (R.phase === 0 && monde.tic < 1100) pas();
    const tA = R.tA;
    assert.ok(R.phase > 0, `${q} : un raid`);
    while (monde.tic < tA + 301) pas();
    assert.equal(R.phase, 4, `${q} : coupe 2 jouée`);
    let b = -1, bd = Infinity;
    for (let i = 0; i < monde.N; i++) if (monde.proprio[i] === 1 && carmin.revele[i] === 1) { const x = i % L, y = (i - x) / L, d = (x - R.cibleX) ** 2 + (y - R.cibleY) ** 2; if (d < bd) { bd = d; b = i; } }
    const n0 = carmin.etat.numeroIntention;
    monde.executeurs.mordre(monde, { type: 'mordre', org: carmin.id, cible: 1, x: b % L, y: (b - (b % L)) / L });
    const n = carmin.etat.numeroIntention;
    assert.notEqual(n, n0, `${q} : la Morsure posée`);
    assert.equal(carmin.etat.intentions[rangEpingle(carmin, n)].type, TYPE_MORSURE);
    R.morsure = n;
    while (monde.tic < tA + 360) pas();
    assert.ok(rangEpingle(carmin, n) >= 0, `${q} : la Morsure tenue jusqu'au tic t_A + 359`);
    pas();
    assert.equal(rangEpingle(carmin, n), -1, `${q} : la Morsure levée au tic t_A + 360`);
  }
});

// Lot R9b (décision 135 f ; m3 de contre-r9.md) : la cible est le pont qui isole le plus de matière, pas le premier (D7
// de tools/sondes/mutations-r9.mjs survivait : sur sceneRaid, le plus riche est aussi le premier). Sur la scène dessinée
// de perf --rivales --raid (tests/aides/raid-cout.mjs, 22 Ponts à portée ; Carmin y est l'organisme 3, d'où la
// sélection du lot R9 recopiée là, choixReference, et non pontAttendu, qui lit l'organisme 2), le pont de candidatRaid
// est celui que la sélection recopiée rend, et, à une graine au moins, ce n'est pas le premier pont à portée qui isole
// un gisement.
test('J3-34 (a) 3, D7 : sur la scène dessinée de perf, la cible est le pont le plus riche, qui n\'est pas le premier (graines 1 à 10)', async () => {
  const { sceneRivalesRaid, choixReference } = await import('./aides/raid-cout.mjs');
  const { candidatRaid } = await import('../src/logique/rivales/carmin.js');
  const { nouveauCandidat, preparerEstimateurs, invaliderEstimateurs } = await import('../src/logique/rivales/estimateurs.js');
  let pasPremier = 0, n = 0;
  for (const g of GRAINES) {
    const { monde, carmin } = sceneRivalesRaid({ graine: g }), premier = {};
    monde.tic = 2;
    preparerEstimateurs(monde, carmin.id);
    let existe, a;
    try { existe = candidatRaid(monde, carmin.id, nouveauCandidat(), new Float64Array(5), 3); a = choixReference(monde, premier); } finally { invaliderEstimateurs(monde); }
    assert.ok(a.pont >= 0 && premier.numero >= 0, `graine ${g} : un pont attendu`);
    if (!existe) continue;
    n++;
    const ch = monde.travail.raid.choix;
    assert.equal(ch.pont, a.pont, `graine ${g} : le pont visé`);
    assert.equal(ch.cellulePont, a.cellulePont, `graine ${g} : sa cellule`);
    if (premier.numero !== a.pont) pasPremier++;
  }
  assert.ok(n >= 5, `${n} graines avec un candidat raid`);
  assert.ok(pasPremier >= 1, `le plus riche est le premier à toutes les graines (${pasPremier})`);
});

// Lot R9b (décision 135 f ; m1 de contre-r9.md) : le contenu de raidFini (sauve, pertes) n'était lu par aucun essai au-delà
// de « sauve » faux (S1, O1, E1, E2 de contre-r9.md § 3.2 survivaient). Ici, recalculés à part, par une étape posée juste
// avant celle des rivales (aux tics ≡ 2, comme jouerRaid) : le nombre de cœurs du joueur au tic t_A ; les cellules du
// joueur à ≤ 3 de la cible du raid au tic t_A + 240 (fenêtre 7 × 7), et, parmi elles, celles qui ne sont plus au joueur
// au tic t_A + 360 (pertes) ; au tic t_A + 420, la règle « Pont sauvé » du § 2.8 (chaque gisement servi par le pont à
// t_A atteint depuis un cœur non provisoire à travers les cellules du joueur, pas à 8 voisines sous les murs comme
// carmin.js, et au moins autant de cœurs qu'à t_A). Parades aucune et deux, graines 1 à 10. Puis un cœur perdu pendant
// le raid, le pont encore relié (montage : un second cœur posé au joueur au tic t_A, le gisement servi remplacé à
// t_A + 1 par celui de la salle ouest, celle du joueur, que les coupes ne séparent pas, le second cœur tué à t_A + 1) : sauve faux.
function relie(monde, gis) {
  const J = monde.organismes[1], { proprio, voisin, mur, pasX, pasY, gisement } = monde, vu = new Uint8Array(monde.N), f = [];
  for (const c of J.etat.coeurs) if (c.provisoire === 0 && c.cellule >= 0 && proprio[c.cellule] === 1 && !vu[c.cellule]) { vu[c.cellule] = 1; f.push(c.cellule); }
  for (let a = 0; a < f.length; a++) for (let d = 0; d < 8; d++) {
    const i = f[a], j = i + voisin[d];
    if (proprio[j] === 1 && !vu[j] && (mur[i + pasX[d]] | mur[i + pasY[d]]) === 0) { vu[j] = 1; f.push(j); }
  }
  return gis.every(g => f.some(i => gisement[i] === g));
}
function jouerRaidRecalcule(g, parade, monter = null) {
  return import('../src/logique/scenes.js').then(async ({ sceneRaid }) => {
    const { avancer } = await import('../src/logique/monde.js');
    const { jouerParadeRaid } = await import('./aides/raid.mjs');
    const s = sceneRaid({ graine: g, parade }), { monde, joueur, carmin } = s, R = carmin.etatJ2.raid, L = monde.L;
    const r = { tA: -1, coeursA: -1, gis: null, masque: null, pertes: -1, sauve: null, fini: null };
    const rang = monde.etapes.findIndex(e => e.nom === 'rivales');
    monde.etapes.splice(rang, 0, { nom: 'recalculRaid', periode: 10, phase: 2, fonction: m => {
      if (R.phase === 0 && r.tA < 0) { r.coeursA = joueur.etat.coeurs.length; return; }
      const t = m.tic - r.tA;
      if (t === 240) {
        r.masque = [];
        for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) {
          const X = r.cibleX + dx, Y = r.cibleY + dy;
          if (dx * dx + dy * dy <= 9 && X >= 0 && Y >= 0 && X < L && Y < m.H && m.proprio[Y * L + X] === 1) r.masque.push(Y * L + X);
        }
      } else if (t === 360) r.pertes = r.masque.filter(i => m.proprio[i] !== 1).length;
      else if (t === 420) { r.relie = joueur.n > 0 && relie(m, r.gis); r.sauve = r.relie && joueur.etat.coeurs.length >= r.coeursA; }
    } });
    const etat = { numero: 0, lecture: 'front' };
    while (monde.tic < 1200 && r.fini === null) {
      const t = monde.tic, n0 = monde.evenements.length;
      if (parade !== 'aucune') jouerParadeRaid(monde, s, parade, r, etat);
      if (monter !== null) monter(s, r, t);
      avancer(monde);
      if (r.tA < 0 && R.phase > 0) {
        r.tA = t; r.cibleX = R.cibleX; r.cibleY = R.cibleY; r.coeursR = R.coeurs; r.nGis = R.nGisements;
        r.gis = Array.from(R.gisements).slice(0, R.nGisements);
      }
      for (const e of monde.evenements.slice(n0)) if (e.type === 'raidFini') r.fini = { tic: t, ...e };
      monde.evenements.length = 0;
    }
    return r;
  });
}
test('J3-34 (a), m1 : sauve et pertes de raidFini égaux à un recalcul fait à part (graines 1 à 10, parades aucune et deux) ; un cœur perdu, le pont relié : sauve faux', async () => {
  let pertes = 0;
  for (const g of GRAINES) for (const parade of ['aucune', 'deux']) {
    const r = await jouerRaidRecalcule(g, parade), q = `graine ${g}, ${parade}`;
    assert.ok(r.tA >= 0 && r.fini !== null, `${q} : un raid, fini`);
    assert.equal(r.fini.tic, r.tA + 420, `${q} : raidFini à t_A + 420`);
    assert.ok(r.nGis >= 1 && r.gis.every(x => x > 0), `${q} : le pont visé sert au moins un gisement (${r.nGis})`);
    assert.equal(r.coeursR, r.coeursA, `${q} : les cœurs du joueur notés à t_A`);
    assert.equal(r.fini.pertes, r.pertes, `${q} : pertes`);
    assert.equal(r.fini.sauve, r.sauve, `${q} : sauve`);
    pertes += r.pertes;
  }
  assert.ok(pertes > 0, 'des pertes');
  const { PLAN_RAID } = await import('../src/logique/scenes.js');
  const { nouveauCoeur } = await import('../src/logique/corps.js');
  const { tuerCoeur } = await import('../src/logique/coeur.js');
  for (const g of [1, 2, 3]) {
    const tA = (await jouerRaidRecalcule(g, 'aucune')).tA;
    const r = await jouerRaidRecalcule(g, 'aucune', ({ monde, joueur, carmin }, rr, t) => {
      const L = monde.L, ouest = monde.gisement[PLAN_RAID.ouest.y * L + PLAN_RAID.ouest.x];
      if (t === tA) {
        // une cellule du joueur à distance 2 de son cœur, du côté du cœur
        const c0 = joueur.etat.coeurs[0].cellule, x0 = c0 % L, y0 = (c0 - x0) / L;
        let b = -1;
        for (const [dx, dy] of [[2, 0], [-2, 0], [0, 2], [0, -2]]) { const i = (y0 + dy) * L + x0 + dx; if (b < 0 && monde.proprio[i] === 1) b = i; }
        assert.ok(b >= 0, `graine ${g} : une cellule pour le second cœur`);
        joueur.etat.coeurs.push(nouveauCoeur(monde.K, b, joueur.etat.coeurs[0].prochain, 0));
      } else if (t === tA + 1) {
        const R = carmin.etatJ2.raid;
        R.nGisements = 1; R.gisements.fill(0); R.gisements[0] = ouest; rr.gis = [ouest];
        tuerCoeur(monde, joueur, 1);
      }
    });
    const q = `graine ${g}, un cœur perdu`;
    assert.equal(r.tA, tA, `${q} : même t_A`);
    assert.equal(r.coeursA, 2, `${q} : deux cœurs à t_A`);
    assert.equal(r.coeursR, 2, `${q} : deux cœurs notés`);
    assert.equal(r.relie, true, `${q} : le gisement servi reste relié`);
    assert.equal(r.fini.sauve, false, `${q} : sauve faux`);
    assert.equal(r.sauve, false, `${q} : le recalcul dit de même`);
  }
});

// Décision 139 (c) du cahier du J3 (§ 0.29 ; lot R9c) : le Choix du lot R9 (« le Pont et ses 8 voisines ôtés ») est
// complété : un cœur dans l'anneau reste du côté relié. Lecture du lot (Choix R9c-2, au directeur) : la recherche part, à
// la place d'un cœur non provisoire dont la cellule est ôtée (sur le Pont ou à côté), des cellules non ôtées du joueur les
// plus proches de lui (en pas, 8 voisines, pas ouverts, à travers ses cellules ôtées). Avant (lot R9 et R9b), un cœur
// ôté ne partait de rien : tout le corps était compté isolé, son propre gisement compris (n4 de contre-r9b.md : gisements
// visés [1, 2] aux 10 graines de la scène tenue). Sur sceneRaid tenue, au tic 601 (jetons libres, structures vues), le
// cœur du joueur est posé dans l'anneau du Pont du couloir (x de 16 à 43, y 18 et 19) : en (20, 18), sur le Pont près de
// la salle ouest, et en (15, 18), voisine du Pont dans la salle ouest, le côté isolé est la seule salle est (gisement de
// P) ; en (42, 18), sur le Pont près de la salle est, le côté isolé est la seule salle ouest (gisement de S). Le choix de
// candidatRaid (monde.travail.raid.choix) et la règle recopiée à part (pontAttendu, tests/aides/raid.mjs) le disent tous
// deux. Mutation qui doit faire échouer : la recherche qui part du seul cœur, ôté (la forme d'avant).
// (Corrigé avant le code : la forme d'avant de l'essai jouait « sceneRaid({ graine: g }) », la scène de base, où le tissu
// de la salle est se résorbe avant le tic 601 ; à la graine 5, la salle est n'y touche plus le Pont, et le côté isolé
// d'un cœur en (42, 18) y est, pour la règle recopiée comme pour le code, [1, 2]. La scène tenue garde le tissu.)
test('J3-34, décision 139 (c) : un cœur dans l\'anneau d\'un Pont reste du côté relié (sur le Pont ou à côté ; graines 1 à 10)', async () => {
  const { sceneRaid, PLAN_RAID } = await import('../src/logique/scenes.js');
  const { avancer } = await import('../src/logique/monde.js');
  const { candidatRaid } = await import('../src/logique/rivales/carmin.js');
  const { nouveauCandidat, preparerEstimateurs, invaliderEstimateurs } = await import('../src/logique/rivales/estimateurs.js');
  const { pontAttendu } = await import('./aides/raid.mjs');
  for (const g of GRAINES) {
    const { monde, joueur, carmin } = sceneRaid({ graine: g, tenu: true }), L = monde.L;
    while (monde.tic < 601) { avancer(monde); monde.evenements.length = 0; }
    const gO = monde.gisement[PLAN_RAID.ouest.y * L + PLAN_RAID.ouest.x], gE = monde.gisement[PLAN_RAID.est.y * L + PLAN_RAID.est.x];
    assert.ok(gO > 0 && gE > 0 && gO !== gE);
    const H = joueur.etat.coeurs[0], depart = H.cellule;
    for (const [x, y, attendu] of [[20, 18, [gE]], [15, 18, [gE]], [42, 18, [gO]]]) {
      const c = y * L + x, q = `graine ${g}, cœur en (${x}, ${y})`;
      assert.equal(monde.proprio[c], 1, `${q} : une cellule du joueur`);
      H.cellule = c;
      const sortie = nouveauCandidat(), gains = new Float64Array(5);
      preparerEstimateurs(monde, carmin.id);
      let existe;
      try { existe = candidatRaid(monde, carmin.id, sortie, gains, 3); } finally { invaliderEstimateurs(monde); }
      assert.ok(existe, `${q} : un candidat raid`);
      const ch = monde.travail.raid.choix, gis = Array.from(ch.gis).slice(0, ch.nGis);
      assert.deepEqual(gis, attendu, `${q} : le côté isolé (${gis})`);
      const ref = pontAttendu(monde).pont;
      assert.ok(ref !== null && ref.numero === ch.pont, `${q} : la règle recopiée retient le même Pont`);
      assert.deepEqual(ref.gisements, attendu, `${q} : la règle recopiée (${ref.gisements})`);
      H.cellule = depart;
    }
  }
});
