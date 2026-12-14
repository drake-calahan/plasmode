// J3-28 Troc proposé par une rivale, accepté depuis sa feuille (cahier du J3, partie 2 § 3.3 ; lot R6). Points 1 à 4 et 6
// ici ; le point 5 (champ 39 et genre 11 du champ 24 pendant toute la fenêtre) est dans tests/trame-rivales.test.mjs.
//   1. une rivale à v(k1) = 0 et v(k2) = 2 propose au plus une fois par ronde, avec le x du § 3.3, et le y calculé sur les
//      valeurs du joueur ;
//   2. la proposition reste ouverte 180 tics : `accepter` à t + 179 réussit, à t + 180 est refusé « pas de proposition » ;
//   3. `accepter` après un changement du trésor du joueur est refusé « y changé » ;
//   4. la proposition ne prend pas le créneau d'action : la rivale agit au même tic de décision, si un candidat a U > 0 ;
//   6. acceptée, la matière est exacte, et l'Humeur suit la règle du Troc.
// Montage : tests/aides/troc.mjs, la scène avec Azur (souche 2) pour rivale. Les trésors sont épinglés avant chaque tic :
// le joueur [50 S, 60,5 P], la rivale [110 S, 0 P]. Chez la rivale, v(S) = 0 (110 ≥ 0,8 × 120) et v(P) = 2 quand sa
// satisfaction en P est sous 0,5 (sans P dans la scène, elle y tombe) : elle propose S contre P, x = 40 (le plus grand de
// {20, 40, 80} sous 110 − 60 = 50) et y = min(v_joueur(S)·40 / max(1 ; v_joueur(P)) ; floor(P − 30)) = 30 (v_joueur(P) =
// 0, le trésor de P du joueur étant au-dessus de 48).
// (Refondu au lot R6 avant tout code vert : la première forme épinglait 60 P, « tresorJoueur = [50, 60] ». Le cœur du
// joueur dépense de son P pendant le tic, avant l'étape des rivales (mesuré : 60 → 59,8956 au tic 462 de la graine 1,
// sonde de la session) : y valait 29 à la proposition et 30 à accepter, épinglé de nouveau à 60, d'où « y changé ». À
// 60,5 P, les deux lectures donnent 30.)
import test from 'node:test';
import assert from 'node:assert/strict';
import { avancer, matiere, soumettre } from '../src/logique/monde.js';
import { PHASE_RIVALES } from '../src/logique/rivales/rivale.js';
import { sceneTroc, poserTresor, yAttendu, valeurAttendue, NOTIONS_TROC } from './aides/troc.mjs';

const SANS_TROC = NOTIONS_TROC.filter(n => n !== 'troc');

// une partie épinglée : `tresorRivale(tic)` donne le S de la rivale avant le tic (110 par défaut) ; `avant(tic)` est
// appelée après l'épinglage, avant le tic ; rend la scène et les propositions vues (événements trocPropose)
function jouer({ tics, notions = NOTIONS_TROC, tresorJoueur = [50, 60.5], tresorRivale = () => 110, avant = () => {}, arret = () => false }) {
  const s = sceneTroc({ souche: 2, notions }), { monde, joueur, lichen } = s, propositions = [], decisions = new Map();
  for (let t = 0; t < tics; t++) {
    const tic = monde.tic;
    poserTresor(joueur, 0, tresorJoueur); poserTresor(lichen, 0, [tresorRivale(tic), 0]);
    avant(tic, s);
    const n = monde.evenements.length;
    avancer(monde);
    for (let a = n; a < monde.evenements.length; a++) { const e = monde.evenements[a]; if (e.type === 'trocPropose') propositions.push({ ...e, tic }); }
    if (tic % 10 === PHASE_RIVALES) decisions.set(tic, { genre: monde.travail.decisionRivale[16], U: lichen.etatJ2.feuille.U, ligne: Array.from(monde.travail.decisionRivale.subarray(16, 24)) });
    if (arret(tic, s, propositions)) break;
  }
  return { ...s, propositions, decisions };
}

test('J3-28 (1) : une rivale à v(k1) = 0 et v(k2) = 2 propose au plus une fois par ronde, x du § 3.3, y sur les valeurs du joueur', () => {
  const s = jouer({ tics: 3600 });
  const { propositions } = s;
  assert.ok(propositions.length >= 1, 'au moins une proposition');
  const parRonde = new Map();
  for (const p of propositions) parRonde.set(Math.floor(p.tic / 1800), (parRonde.get(Math.floor(p.tic / 1800)) ?? 0) + 1);
  for (const [r, n] of parRonde) assert.equal(n, 1, `ronde ${r} : ${n} propositions`);
  const p = propositions[0];
  assert.equal(p.tic % 10, PHASE_RIVALES, 'au tic de décision');
  assert.deepEqual([p.rivale, p.k1, p.x, p.k2, p.y, p.fin], [2, 0, 40, 1, 30, p.tic + 180]);
  // y suit les valeurs du joueur : avec 120 P au trésor du joueur (part libre 90), y = min(v_joueur(S)·40 ; 90)
  const t = jouer({ tics: 600, tresorJoueur: [50, 120], arret: (tic, sc, ps) => ps.length > 0 });
  const q = t.propositions[0];
  assert.ok(q !== undefined, 'une proposition avec 120 P au joueur');
  // (le y attendu, lu après le tic de la proposition : ni les trésors ni la satisfaction ne bougent après l'étape des rivales)
  assert.equal(q.y, yAttendu(t.monde, t.joueur, 0, 40, 1), 'y du joueur');
  assert.ok(q.y === 40 || q.y === 80, `y = ${q.y}`);
  // sans la notion troc, aucune proposition
  assert.equal(jouer({ tics: 600, notions: SANS_TROC }).propositions.length, 0);
});

// la première proposition de la partie épinglée, et le tic où elle est faite
function premiere() {
  const s = jouer({ tics: 900, arret: (tic, sc, ps) => ps.length > 0 });
  assert.equal(s.propositions.length, 1);
  return s.propositions[0].tic;
}

// rejoue la partie épinglée jusqu'au tic `tic` (exclu), soumet `accepter` et joue ce tic ; rend les événements du tic
function accepterAu(tic, { avant = () => {} } = {}) {
  let evs = null;
  const s = jouer({ tics: tic + 1, avant: (t, sc) => {
    if (t !== tic) return;
    avant(sc);
    soumettre(sc.monde, { type: 'accepter', org: 1, rivale: 2 });
    sc.n0 = sc.monde.evenements.length;
  } });
  evs = s.monde.evenements.slice(s.n0);
  return { ...s, evs };
}

test('J3-28 (2) : la proposition reste ouverte 180 tics — accepter à t + 179 réussit, à t + 180 est refusé « pas de proposition »', () => {
  const t = premiere();
  const a = accepterAu(t + 179);
  assert.equal(a.evs.find(e => e.type === 'refus'), undefined, `à t + 179 : ${JSON.stringify(a.evs.filter(e => e.type === 'refus'))}`);
  assert.ok(a.evs.some(e => e.type === 'troc'), 'à t + 179 : le Troc a lieu');
  const b = accepterAu(t + 180), r = b.evs.find(e => e.type === 'refus');
  assert.ok(r !== undefined); assert.equal(r.raison, 'pas de proposition'); assert.equal(r.code, 25);
});

test('J3-28 (3) : accepter après un changement du trésor du joueur est refusé « y changé »', () => {
  const t = premiere();
  // 40 P au lieu de 60,5 : la part libre du joueur tombe à 10, y passe de 30 à 10 (et v_joueur(P) de 0 à 1 ou 2)
  const a = accepterAu(t + 10, { avant: sc => { sc.joueur.etat.coeurs[0].tresor[1] = 40; } }), r = a.evs.find(e => e.type === 'refus');
  assert.ok(r !== undefined); assert.equal(r.raison, 'y changé'); assert.equal(r.code, 21);
  assert.equal(a.evs.some(e => e.type === 'troc'), false);
});

test('J3-28 (4) : la proposition ne prend pas le créneau d\'action — la rivale agit au même tic de décision', () => {
  // Les tics de décision où Azur agit, rivale à 50 S (v(S) ≠ 0 : aucune proposition) ; pour chacun, la même partie fait
  // monter la rivale à 110 S à ce tic : avec la notion troc, elle propose à ce tic ; sans, elle ne propose pas. Son
  // action à ce tic est la même dans les deux parties, et c'est une action (U > 0).
  const base = jouer({ tics: 600, tresorRivale: () => 50, notions: SANS_TROC });
  const actifs = [...base.decisions].filter(([, d]) => d.genre !== 0 && d.U > 0).map(([t]) => t);
  assert.ok(actifs.length > 0, 'Azur agit au moins une fois en 600 tics');
  // (Refondu au lot R6 avant tout code vert : la première forme ne prenait que les quatre premiers tics d'action,
  // « for (const b of actifs.slice(0, 4)) { » ; mesuré à la graine 1, ce sont 192, 202, 212 et 262, où la rivale n'est
  // pas au contact du joueur (le contact de départ se perd au tic 42 et revient aux tics 282 à 302, puis 402 à 542) : aucun
  // n'admet de proposition. Tous les tics d'action des 600 tics sont pris, jusqu'à deux où elle propose et agit.)
  let vu = 0;
  for (const b of actifs) {
    if (vu >= 2) break;
    const bascule = tic => (tic >= b ? 110 : 50);
    const avec = jouer({ tics: b + 1, tresorRivale: bascule }), sans = jouer({ tics: b + 1, tresorRivale: bascule, notions: SANS_TROC });
    if (avec.propositions.length !== 1 || avec.propositions[0].tic !== b) continue;
    assert.equal(sans.propositions.length, 0);
    const da = avec.decisions.get(b), ds = sans.decisions.get(b);
    assert.deepEqual(da.ligne, ds.ligne, `tic ${b} : la même action avec et sans la proposition`);
    if (da.genre !== 0 && da.U > 0) vu++;
  }
  assert.ok(vu >= 1, `au moins un tic où la rivale propose et agit (${vu})`);
});

test('J3-28 (6) : acceptée, la matière est exacte et l\'Humeur suit la règle du Troc (+floor(net/20), plafond +3)', () => {
  const t = premiere();
  let m0 = null, h0 = 0;
  const a = accepterAu(t + 1, { avant: sc => { m0 = [matiere(sc.monde, 0), matiere(sc.monde, 1)]; h0 = sc.lichen.humeur[0]; } });
  for (const k of [0, 1]) assert.ok(Math.abs(matiere(a.monde, k) - m0[k]) <= 1e-12 * m0[k], `matière de ${k}`);
  const tr = a.evs.find(e => e.type === 'troc');
  assert.ok(tr !== undefined, JSON.stringify(a.evs.filter(e => e.type === 'refus')));
  // vu du joueur : il donne y = 30 de P (k1 du Troc), il reçoit x = 40 de S ; chez la rivale, net = v(P)·30 − v(S)·40 = 60
  assert.deepEqual([tr.rivale, tr.k1, tr.x, tr.k2, tr.y, tr.humeur], [2, 1, 30, 0, 40, 3]);
  const hu = a.evs.filter(e => e.type === 'humeur' && e.cause === 'troc');
  assert.equal(hu.length, 1); assert.equal(hu[0].valeur, h0 + 3);
  for (const k of [0, 1]) assert.equal(a.joueur.etatJ2.echange[k] + a.lichen.etatJ2.echange[k], 0, `Échanges de ${k}`);
  assert.deepEqual(Array.from(a.joueur.etatJ2.echange), [40, -30]);
});

// Ajouté après la contre-épreuve du lot R6 (docs/v2/j3/contre-r6.md, défaut D2) : rien ne gardait la fermeture de la
// proposition après accepter ; sans elle, le joueur acceptait deux fois la même proposition et troquait deux fois, contre
// « au plus une fois par ronde » (§ 3.3). Deux accepter de suite dans la fenêtre : le second est refusé.
test('J3-28 (2) suite : acceptée, la proposition se ferme — un second accepter au tic suivant est refusé « pas de proposition » (25)', () => {
  const t = premiere(), n = new Map();
  const s = jouer({ tics: t + 3, avant: (tic, sc) => {
    if (tic !== t + 1 && tic !== t + 2) return;
    soumettre(sc.monde, { type: 'accepter', org: 1, rivale: 2 });
    n.set(tic, sc.monde.evenements.length);
  } });
  const e1 = s.monde.evenements.slice(n.get(t + 1), n.get(t + 2)), e2 = s.monde.evenements.slice(n.get(t + 2));
  assert.equal(e1.find(e => e.type === 'refus'), undefined, `premier accepter : ${JSON.stringify(e1.filter(e => e.type === 'refus'))}`);
  assert.equal(e1.filter(e => e.type === 'troc').length, 1, 'premier accepter : un Troc');
  const r = e2.find(e => e.type === 'refus');
  assert.ok(r !== undefined, 'second accepter : un refus');
  assert.equal(r.raison, 'pas de proposition'); assert.equal(r.code, 25);
  assert.equal(e2.some(e => e.type === 'troc'), false, 'second accepter : aucun Troc');
  assert.equal(s.lichen.etatJ2.trocPropose.fin, -1, 'la proposition est fermée');
  assert.deepEqual(Array.from(s.joueur.etatJ2.echange), [40, -30], 'un seul Troc aux Échanges');
});

// Ajouté après la contre-épreuve du lot R6 (docs/v2/j3/contre-r6.md, défaut D3) : J3-28 (3) n'était joué qu'avec un trésor
// de P du joueur (40) resté au-dessus du y proposé (30) ; tombé sous y, accepter rendait « trésor insuffisant » (32). La
// reprise M2 du § 3.3 (partie 2) dit : « accepter n'a pas besoin de la raison 32 […] un trésor qui a baissé change y,
// d'où « y changé » » ; l'étape 5 de la feuille de Troc attend le refus 21 avec le nouveau y.
test('J3-28 (3) suite : un trésor du joueur tombé sous y fait refuser accepter « y changé » (21), et non « trésor insuffisant »', () => {
  const t = premiere();
  for (const p of [20, 0]) {
    const a = accepterAu(t + 10, { avant: sc => { sc.joueur.etat.coeurs[0].tresor[1] = p; } }), r = a.evs.find(e => e.type === 'refus');
    assert.ok(r !== undefined, `${p} P pour y = 30 : un refus`);
    assert.equal(r.raison, 'y changé', `${p} P pour y = 30`); assert.equal(r.code, 21);
    assert.equal(a.evs.some(e => e.type === 'troc'), false);
    assert.deepEqual(Array.from(a.joueur.etatJ2.echange), [0, 0], `${p} P : rien n'est échangé`);
  }
});

// Ajouté après la contre-épreuve du lot R6 (docs/v2/j3/contre-r6.md, défaut D1) : J3-28 (6) n'acceptait qu'une proposition
// où le nutriment que donne la rivale (S) vaut 0 pour elle ; le terme v(k2)·y n'y était pas éprouvé. Ici, la rivale n'a
// plus que 90 S au tic d'accepter (sous 0,8 × 120) : v(S) = 1 et v(P) = 2 chez elle (mesuré, graine 1, tic 463 ;
// satisfaction en S 0,756, en P 0,479). Elle reçoit 30 P et donne 40 S : Humeur + floor((2·30 − 1·40)/20) = +1 (le
// signe inverse donne floor(100/20) = 5, plafonné à +3).
test('J3-28 (6) suite : acceptée quand le nutriment que donne la rivale vaut pour elle (v(S) = 1), l\'Humeur ôte v(S)·x', () => {
  const t = premiere();
  let v = null;
  const a = accepterAu(t + 1, { avant: sc => { poserTresor(sc.lichen, 0, [90, 0]); v = [valeurAttendue(sc.monde, sc.lichen, 0), valeurAttendue(sc.monde, sc.lichen, 1)]; } });
  assert.deepEqual(v, [1, 2], 'v(S), v(P) de la rivale avant le tic');
  const tr = a.evs.find(e => e.type === 'troc');
  assert.ok(tr !== undefined, JSON.stringify(a.evs.filter(e => e.type === 'refus')));
  assert.deepEqual([tr.k1, tr.x, tr.k2, tr.y], [1, 30, 0, 40]);
  assert.equal(tr.humeur, Math.floor((2 * 30 - 1 * 40) / 20), 'gain publié : +1');
  assert.equal(tr.humeur, 1);
  const hu = a.evs.filter(e => e.type === 'humeur' && e.cause === 'troc');
  assert.equal(hu.length, 1); assert.equal(a.lichen.etatJ2.donsRonde, 1);
});

// Ajouté au lot R7, en tête du lot, sur la proposition de la seconde contre-épreuve du lot R6 (docs/v2/j3/contre-r6-b.md,
// défaut n1 ; cas E) : « y changé » d'accepter n'était éprouvé que pour un trésor du joueur qui baisse ; la mutation X6
// (« refuser seulement si y < P.y ») survivait. Ici, le joueur tient 45,5 P jusqu'à la proposition (y demandé 15 P), puis
// 60,5 P : y recalculé monte à 30, refus « y changé » (21), aucun Troc, rien d'échangé.
test('J3-28 (3) suite (contre-r6-b n1, cas E) : un trésor du joueur monté après la proposition (y a monté) fait refuser accepter « y changé »', () => {
  const s = jouer({ tics: 900, tresorJoueur: [50, 45.5], arret: (tic, sc, ps) => ps.length > 0 });
  assert.equal(s.propositions.length, 1);
  const p = s.propositions[0], t = p.tic;
  assert.equal(p.y, 15, 'y demandé à 45,5 P : 15');
  let evs = null;
  const a = jouer({ tics: t + 11, tresorJoueur: [50, 45.5], avant: (tic, sc) => {
    if (tic > t) sc.joueur.etat.coeurs[0].tresor[1] = 60.5;
    if (tic === t + 10) { soumettre(sc.monde, { type: 'accepter', org: 1, rivale: 2 }); sc.n0 = sc.monde.evenements.length; }
  } });
  evs = a.monde.evenements.slice(a.n0);
  const r = evs.find(e => e.type === 'refus');
  assert.ok(r !== undefined, 'accepter refusé'); assert.equal(r.raison, 'y changé'); assert.equal(r.code, 21);
  assert.equal(evs.some(e => e.type === 'troc'), false);
  assert.deepEqual(Array.from(a.joueur.etatJ2.echange), [0, 0], 'rien n\'est échangé');
});
