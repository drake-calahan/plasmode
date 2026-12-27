// Décision 249 b du cahier du J3 (§ 0.131) : sans Appel libre, [Relier] prend l'Appel d'une épingle posée sur la part qu'il recoud. Le lecteur S8 a eu « Aucun Appel libre » devant la croix
// d'un bras coupé (Premier contact, graine 6018, plan « assaut », tic 1855) : un de ses Appels poussait ce bras même, et n'y pouvait plus rien.
// - « Sur la part » : la cible de l'épingle est au-delà de la coupe. Par le chemin, murs contournés, la cellule de ton corps la plus proche d'elle est sur la part que le passage recoud, celle qui ne
//   tient à aucun de tes cœurs ; c'est la mesure du mot « Bras coupé » (src/interface/arret.js). La branche servie ne le dit pas : à S8, elle partait d'un reste de deux cellules, entre les deux bords ;
// - entre plusieurs, la plus proche du milieu du passage ; jamais une Morsure, un soin ni un autre Relier ;
// - l'Appel change de travail, il ne se libère pas : aucun verrou. Avec un Appel libre, rien ne change ;
// - l'écran le dit avant : « Relier : l'Appel 1 recoud ce bras. », du numéro qu'il porte sur la carte, et l'ordre part sans question. Tous les Appels mordent : il refuse, et dit quoi lever. Des Appels
//   posés ailleurs : « Remplacer quelle épingle ? », comme avant.
// Mutations qui doivent faire échouer un essai : tools/sondes/mutations-249.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { composerCorps } from '../src/logique/coeur.js';
import { soumettre } from '../src/logique/monde.js';
import { poserGisement } from '../src/logique/sol.js';
import * as INTENTION from '../src/logique/intention.js';
import * as F from '../src/logique/trame-format.js';
import { creerRessenti, placerRessenti } from '../src/interface/ressenti.js';
import { modeleHud, disposition } from '../src/interface/hud.js';
import { versEcran } from '../src/interface/camera.js';
import { echelleEcran } from '../src/interface/echelle.js';
import { NUMEROS, numerosDe } from '../src/interface/numeros.js';
import { TYPE_MORSURE } from '../src/interface/lecteur-trame.js';
import { ordresDans } from '../src/interface/trace-ordres.js';
import { apercuRelier } from '../src/interface/relier.js';
import { appelQuiRecoud } from '../src/interface/recoudre.js';
import { petiteScene, poser, oter, coeurEn } from './aides/s1.mjs';
import { segment, goutte } from './aides/eveil-trame.mjs';
import { relever, decrireManques } from './aides/lexique.mjs';
import { banc, resume, TOUT } from './aides/ordres-s2c1.mjs';

const PRIS = 1, IMMOBILISE = 2, GISEMENT = 1, ETENDUE = 2, SOIN = 3, ROUTE = 4, MORSURE = 5, TENIR = 6, RELIER = 7;
const net = t => (t ?? '').replaceAll('\u00a0', ' '), conforme = t => { const m = relever(net(t)); assert.deepEqual(m, [], decrireManques(t, m)); };
const rect = (x0, y0, x1, y1) => { const t = []; for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) t.push([x, y]); return t; };

// ------------------------------------------------------------------------------------------- la règle

/** Un tronc de (20, 20) à (20, 35), son cœur au milieu, deux bras vers l'est jusqu'à x = 40 ; celui du haut coupé en (22, 20), sauf avec `coupe` à false. */
const PEIGNE = [[20, 28], ...rect(20, 20, 20, 27), ...rect(20, 29, 20, 35), ...rect(21, 20, 40, 20), ...rect(21, 35, 40, 35)];
/** `epingles` : [type, x, y], dans l'ordre, un jeton pour chacune ; `libres` : les jetons de plus. Le passage recousu : la colonne x = 40, de la ligne 20 à la ligne 35. */
function lieu({ epingles = [], libres = 0, coupe = true, murs = [], cellules = PEIGNE } = {}) {
  const { monde: m, org } = petiteScene({ L: 90, H: 70, murs }), E = org.etat;
  poserGisement(m, { k: 0, quantite: 40, x: 60, y: 12, rayon: 2 });
  poser(m, org, cellules); coeurEn(m, org, ...cellules[0]); if (coupe) oter(m, org, [[22, 20]]); composerCorps(m, org);
  for (let i = 0; i < m.N; i++) org.revele[i] = 1;
  m.etatJ2.lieu.pousseChoisie = 1; INTENTION.installerService(m, { service: 'relatif', usure: 300 });
  while (E.jetons.length > epingles.length + libres) E.jetons.length--;
  while (E.jetons.length < epingles.length + libres) E.jetons.push(INTENTION.nouveauJeton());
  epingles.forEach(([type, x, y], k) => {
    const n = ++E.numeroIntention, t = { n, x, y, type, t0: 0 };
    if (type === ROUTE) { t.jalons = [x, y]; t.jalon = 0; }
    if (type === MORSURE) t.cible = 2;
    if (type === RELIER) Object.assign(t, { x2: x, y2: y + 2, chemin: [0, 1, 2].map(d => (y + d) * m.L + x), tenu: 0 });
    E.intentions.push(t); E.jetons[k].etat = type === MORSURE || type === SOIN ? IMMOBILISE : PRIS;
  });
  return { m, org };
}
const HAUT = [40, 20], BAS = [40, 35], relier = (a = HAUT, b = BAS) => ({ type: 'appeler', org: 1, ordre: 'relier', x: a[0], y: a[1], x2: b[0], y2: b[1] });
/** Joue le Relier ; rend [les refus, les épingles restantes (numéro et type), les états des jetons]. */
function jouer({ m, org }, c = relier()) {
  const e0 = m.evenements.length; soumettre(m, c); m.etapes.find(e => e.nom === 'commandes').fonction(m);
  return [m.evenements.slice(e0).map(e => `${e.type} ${e.raison ?? ''}`.trim()), org.etat.intentions.map(t => [t.n, t.type]), org.etat.jetons.map(j => j.etat)];
}
const refus = (epingles, plus = {}) => { const s = lieu({ epingles, ...plus }), avant = JSON.stringify([s.org.etat.intentions, s.org.etat.jetons]); assert.deepEqual(jouer(s)[0], ['refus aucun jeton']); assert.equal(JSON.stringify([s.org.etat.intentions, s.org.etat.jetons]), avant); };

test('249 b, la règle : sans Appel libre, Relier prend celui dont la cible est au-delà de la coupe ; il ne se libère pas, aucun verrou ; l\'autre reste', () => {
  assert.deepEqual(jouer(lieu({ epingles: [[ETENDUE, 60, 12], [ETENDUE, 60, 60]] })), [[], [[2, ETENDUE], [3, RELIER]], [PRIS, PRIS]]);
  assert.deepEqual(jouer(lieu({ epingles: [[ETENDUE, 60, 60], [ETENDUE, 60, 12]] })), [[], [[1, ETENDUE], [3, RELIER]], [PRIS, PRIS]]);
  // le bras coupé donné en premier ou en second, c'est la même part
  assert.deepEqual(jouer(lieu({ epingles: [[ETENDUE, 60, 12], [ETENDUE, 60, 60]] }), relier(BAS, HAUT))[1], [[2, ETENDUE], [3, RELIER]]);
  // une cible que la part tient déjà est sur elle
  assert.deepEqual(jouer(lieu({ epingles: [[ETENDUE, 60, 60], [TENIR, 38, 20]] }))[1], [[1, ETENDUE], [3, RELIER]]);
});

test('249 b, la règle : un Appel libre passe avant ; les épingles gardent les leurs', () => {
  assert.deepEqual(jouer(lieu({ epingles: [[ETENDUE, 60, 12], [ETENDUE, 60, 60]], libres: 1 })), [[], [[1, ETENDUE], [2, ETENDUE], [3, RELIER]], [PRIS, PRIS, PRIS]]);
});

test('249 b, la règle : entre deux Appels sur la part, le plus proche du milieu du passage, quel que soit leur ordre ; à égalité, le premier posé', () => {
  assert.deepEqual(jouer(lieu({ epingles: [[ETENDUE, 60, 12], [ETENDUE, 48, 22]] }))[1], [[1, ETENDUE], [3, RELIER]]);
  assert.deepEqual(jouer(lieu({ epingles: [[ETENDUE, 48, 22], [ETENDUE, 60, 12]] }))[1], [[2, ETENDUE], [3, RELIER]]);
  // le plus proche de la part n'est pas le plus proche du passage
  assert.deepEqual(jouer(lieu({ epingles: [[ETENDUE, 26, 18], [ETENDUE, 50, 22]] }))[1], [[1, ETENDUE], [3, RELIER]]);
  assert.deepEqual(jouer(lieu({ epingles: [[ETENDUE, 56, 22], [ETENDUE, 54, 17]] }))[1], [[2, ETENDUE], [3, RELIER]]);
  assert.deepEqual(jouer(lieu({ epingles: [[ETENDUE, 54, 17], [ETENDUE, 56, 22]] }))[1], [[2, ETENDUE], [3, RELIER]]);
});

test('249 b, la règle : un flocon, une Route et un Tenir se reprennent aussi ; une Morsure, un soin et un autre Relier, jamais', () => {
  for (const type of [GISEMENT, ETENDUE, ROUTE, TENIR]) assert.deepEqual(jouer(lieu({ epingles: [[type, 60, 12]] })), [[], [[2, RELIER]], [PRIS]], `type ${type}`);
  for (const type of [MORSURE, SOIN, RELIER]) refus([[type, 60, 12]]);
  // trois jetons, deux Morsures plus près du passage que l'Appel : c'est l'Appel (S8)
  assert.deepEqual(jouer(lieu({ epingles: [[ETENDUE, 60, 12], [MORSURE, 44, 22], [MORSURE, 45, 23]] })), [[], [[2, MORSURE], [3, MORSURE], [4, RELIER]], [PRIS, IMMOBILISE, IMMOBILISE]]);
});

test('249 b, la règle : refusé comme avant, et rien ne change, si les Appels sont ailleurs, ou si les deux bras tiennent à ton cœur', () => {
  refus([[ETENDUE, 60, 60], [ETENDUE, 10, 40]]);
  refus([[ETENDUE, 60, 12], [ETENDUE, 60, 60]], { coupe: false });
  // aussi loin de la part que du reste : il n'est pas à elle (la ligne 27 serait au milieu ; de 40, 20 à 40, 34 le bras du bas est d'une cellule plus haut)
  refus([[ETENDUE, 60, 27]], { cellules: [...PEIGNE, [40, 34]] });
  // un mur : à vol d'oiseau la part est la plus proche ; par le chemin, c'est l'autre bras
  refus([[ETENDUE, 60, 12]], { murs: rect(44, 1, 44, 32) });
});

test('249 b, la règle : « d\'abord » s\'en va avec l\'épingle reprise, reste à une autre, et les compteurs suivent leur rang', () => {
  const s = lieu({ epingles: [[ETENDUE, 60, 12], [ETENDUE, 60, 60]] }); s.org.epingleDabord[0] = 1; s.org.sansProgres.set([7, 9]); jouer(s);
  assert.deepEqual([s.org.epingleDabord[0], s.org.sansProgres[0], s.org.sansProgres[1]], [0, 9, 0]);
  const t = lieu({ epingles: [[ETENDUE, 60, 12], [ETENDUE, 60, 60]] }); t.org.epingleDabord[0] = 2; jouer(t); assert.equal(t.org.epingleDabord[0], 2);
  // le passage attire aussitôt : ses deux têtes, et plus la cible reprise
  const u = lieu({ epingles: [[ETENDUE, 60, 12]] }); jouer(u); assert.ok(u.org.attrait[21 * 90 + 40] > 0 && u.org.attrait[34 * 90 + 40] > 0); assert.equal(u.org.attrait[12 * 90 + 60], 0);
});

test('249 b : l\'écran lit la même épingle que la règle, sur 400 scènes au sort', () => {
  let hasard = 249; const tirer = n => { hasard = (hasard * 48271) % 2147483647; return Math.floor(hasard / 2147483647 * n); }, compte = { prise: 0, refus: 0, seconde: 0 };
  for (let k = 0; k < 400; k++) {
    const murs = tirer(2) === 0 ? [] : rect(44, 1 + tirer(20), 44, 30 + tirer(20)), libre = () => { for (;;) { const x = 2 + tirer(86), y = 2 + tirer(66); if (!murs.some(([a, b]) => a === x && b === y)) return [x, y]; } };
    const epingles = Array.from({ length: 1 + tirer(3) }, () => [[GISEMENT, ETENDUE, ETENDUE, ROUTE, MORSURE, TENIR][tirer(6)], ...libre()]);
    const s = lieu({ epingles, murs, coupe: tirer(6) !== 0 }), vue = vueDe(s), a = apercuRelier(vue, HAUT, BAS); assert.equal(a.refus, null);
    const q = appelQuiRecoud(vue, a.chemin), [r, reste] = jouer(s);
    if (q === null) { assert.deepEqual(r, ['refus aucun jeton'], JSON.stringify(epingles)); compte.refus++; continue; }
    assert.deepEqual(r, []); assert.ok(!reste.some(([n]) => n === q.numero), JSON.stringify([epingles, q, reste])); assert.equal(q.rang, q.numero); compte.prise++; if (q.rang > 1) compte.seconde++;
  }
  assert.ok(compte.prise > 80 && compte.refus > 80 && compte.seconde > 20, JSON.stringify(compte));
});
/** Ce que l'écran lit d'une petite scène : la maille, à qui est chaque cellule, les cœurs et les épingles du joueur (comme tests/relier-s1.test.mjs). */
function vueDe({ m, org }) {
  const proprio = Uint8Array.from(m.proprio, (p, i) => (m.mur[i] ? F.PROPRIO_MUR : p)), coeurs = new Int16Array(F.CO_LIGNES * F.CO_LARGEUR).fill(-1), epingles = new Int32Array(F.EP_LIGNES * F.EP_LARGEUR);
  org.etat.coeurs.forEach((c, r) => { coeurs[r * F.CO_LARGEUR + F.CO_X] = c.cellule % m.L; coeurs[r * F.CO_LARGEUR + F.CO_Y] = Math.floor(c.cellule / m.L); });
  for (let r = 0; r < F.EP_LIGNES; r++) epingles[r * F.EP_LARGEUR + F.EP_NUMERO] = -1;
  org.etat.intentions.forEach((t, r) => { const b = r * F.EP_LARGEUR; epingles[b + F.EP_NUMERO] = t.n; epingles[b + F.EP_X] = t.x; epingles[b + F.EP_Y] = t.y; epingles[b + F.EP_TYPE] = t.type; });
  return { W: m.L, H: m.H, N: m.N, proprio, coeurs, epingles };
}

// ------------------------------------------------------------------------------------------- l'écran

const W = 104, TAILLES = [[1400, 966, 'souris'], [823, 707, 'souris'], [390, 844, 'doigt']];
/** La scène de tests/couture-t2b1b.test.mjs : le bras du bas s'arrête en (64, 58), la part coupée commence en (70, 58) et monte en (80, 50) ; cinq cellules libres, la croix au milieu. */
const TENU = [...goutte(52, 52), ...segment(55, 54, 64, 54), ...segment(64, 55, 64, 58)], PART = [...segment(70, 58, 80, 58), ...segment(80, 50, 80, 57)], ROMPU = [...TENU, ...PART], CROIX = [67, 58];
const SUR = { numero: 3, x: 92, y: 58, t0: 100 }, AILLEURS = { numero: 9, x: 40, y: 80, t0: 200 }, mord = (numero, x) => ({ numero, x, y: 70, type: TYPE_MORSURE, t0: 200 });
const DIT = 'Relier : l\'Appel 1 recoud ce bras', MORDENT = 'Tes trois Appels mordent : lève une Morsure';
function scene({ epingles = [SUR, AILLEURS], jetons = { libres: 0 }, ...plus } = {}) {
  const monde = { structures: [], gisements: [], epingles, jetons }, b = banc({ notions: TOUT, monde: { corps: ROMPU, ...monde }, ...plus }), r = creerRessenti(), l = plus.largeur ?? 823, h = plus.hauteur ?? 707, e = echelleEcran(l, h);
  b.poser = (o = {}, ...suite) => {
    b.trame({ corps: ROMPU, ...monde, ...o }, ...suite); r.trame(b.vue);
    b.ctl.etiquettes(null, { ressenti: placerRessenti(r.modele, b.camera, (x, y) => versEcran(b.camera, x + 0.5, y + 0.5), { mesurer: t => 7 * t.length, echelle: e }) }, null); return b;
  };
  b.poser(); b.poser({ corps: [...ROMPU, ...segment(65, 58, 69, 58).filter(([x]) => x !== CROIX[0])], etrangers: [], evenements: [{ type: 'rupture', a1: 1, a2: CROIX[1] * W + CROIX[0], a3: 4 }] }); b.poser();
  b.modele = () => modeleHud({ vue: b.vue, etat: b.etat(), camera: b.camera, disposition: disposition(l, h, { j2: true, u1: true }), notions: TOUT });
  return b;
}
const commande = c => [c.type, c.ordre, ...[[c.x, c.y], [c.x2, c.y2]].sort((p, q) => p[0] - q[0]).flat()], RECOUD = ['appeler', 'relier', 64, 58, 70, 58];

test('249 b, l\'écran : la feuille de la croix dit quel Appel recoud, avant le geste ; [Relier] part tout de suite, sans question, aux trois tailles', () => {
  for (const [largeur, hauteur, genre] of TAILLES) {
    const b = scene({ largeur, hauteur, genre }); b.clic(CROIX); assert.equal(resume(b), 'feuille rupture', `${largeur} × ${hauteur}`);
    const f = b.modele().feuille, v = b.etat().visee, dit = [...f.vu, ...f.pourquoi].map(net);
    assert.equal(dit[0], `${DIT}.`); assert.ok(dit.some(t => /5 cellules/.test(t)), dit.join(' | ')); assert.ok(!dit.some(t => /1 Appel/.test(t)), dit.join(' | ')); for (const t of dit) conforme(t);
    assert.deepEqual([v.nom, net(v.mot), v.refus, v.chemin.length], ['relier', DIT, false, 7]); conforme(v.mot);
    assert.deepEqual(f.decisions.map(d => [d.nom, d.inactif ?? false])[0], ['recoudre', false]);
    // le numéro se lit sur la carte tant que l'aperçu le cite : aucun autre chiffre, et aucun signe sur la bulle (199 d, 227)
    const o = ordresDans({}, b.vue, b.etat(), b.camera, t => 7 * t.length); assert.equal(numerosDe(b.vue, b.etat()), NUMEROS.epingles); assert.deepEqual(o.jalons.map(j => [j.genre, j.chiffre]), [['pose', ''], ['vise', '']]); assert.equal(net(o.bulle.texte), DIT); assert.equal(o.apercu, true);
    assert.ok(b.ctl.bouton('recoudre')); assert.equal(resume(b), 'repos'); assert.deepEqual(b.soumis.map(commande), [RECOUD]);
  }
});

test('249 b, l\'écran : le numéro dit est celui de la carte, le rang de l\'épingle, non son numéro dans la partie', () => {
  const b = scene({ epingles: [AILLEURS, { ...SUR, numero: 12 }] }); b.clic(CROIX); assert.equal(net(b.modele().feuille.vu[0]), 'Relier : l\'Appel 2 recoud ce bras.');
});

test('249 b, l\'écran : un Appel libre, ou un Appel qui revient : rien ne change', () => {
  const b = scene({ jetons: { libres: 1 } }); b.clic(CROIX); assert.equal(net(b.modele().feuille.vu[0]), 'Relier : 5 cellules à pousser, 1 Appel'); assert.equal(net(b.etat().visee.mot), 'Relier · 5 cellules'); assert.equal(numerosDe(b.vue, b.etat()), NUMEROS.esquisse); assert.deepEqual(ordresDans({}, b.vue, b.etat(), b.camera, t => 7 * t.length).jalons.map(j => j.chiffre), ['1', '2']);
  b.ctl.bouton('recoudre'); assert.deepEqual(b.soumis.map(commande), [RECOUD]);
  // une épingle levée il y a peu : l'ordre se note, et part avec l'Appel qui revient
  const r = scene({ jetons: { libres: 0, verrous: [{ fin: 340 }] } }); r.clic(CROIX); assert.equal(net(r.etat().visee.mot), 'Relier · 5 cellules'); r.ctl.bouton('recoudre'); assert.deepEqual([r.soumis, resume(r)], [[], 'repos']);
  r.poser({ jetons: { libres: 1 } }); r.attendre(20); assert.deepEqual(r.soumis.map(commande), [RECOUD]);
});

test('249 b, l\'écran : tes Appels sont tous ailleurs : la question, comme avant', () => {
  const b = scene({ epingles: [{ ...SUR, x: 30, y: 58 }, AILLEURS] }); b.clic(CROIX); assert.equal(net(b.modele().feuille.vu[0]), 'Relier : 5 cellules à pousser, 1 Appel');
  b.ctl.bouton('recoudre'); assert.deepEqual([b.soumis, resume(b)], [[], 'question']);
});

test('249 b, l\'écran : tous tes Appels mordent : [Relier] est gris, la feuille dit quoi lever, rien ne part', () => {
  const trois = [mord(3, 60), mord(5, 64), mord(6, 68)], b = scene({ epingles: trois }); b.clic(CROIX);
  const f = b.modele().feuille; assert.equal(f.decisions[0].nom, 'recoudre'); assert.equal(f.decisions[0].inactif, true);
  assert.ok([...f.vu, ...f.pourquoi].map(net).includes(`${MORDENT}.`), [...f.vu, ...f.pourquoi].join(' | ')); conforme(MORDENT);
  b.ctl.bouton('recoudre'); assert.deepEqual(b.soumis, []); assert.notEqual(resume(b), 'question'); assert.equal(net(b.modele().refus?.texte), `${MORDENT}.`);
  // deux Appels seulement, et un qui n'en est pas une : la question
  const d = scene({ epingles: trois.slice(0, 2) }); d.clic(CROIX); assert.ok(d.modele().feuille.pourquoi.map(net).includes('Tes deux Appels mordent : lève une Morsure.'));
  const q = scene({ epingles: [...trois.slice(0, 2), AILLEURS] }); q.clic(CROIX); q.ctl.bouton('recoudre'); assert.equal(resume(q), 'question');
});

test('249 b, l\'écran : le glisser jusqu\'à la croix et les deux touchers de [Relier] disent et font la même chose', () => {
  const glisse = (b, a) => { const d = b.ecran([60, 54]), f = b.ecran(a); b.p('bas', d); for (let k = 1; k <= 5; k++) { b.attendre(20); b.p('bouge', { x: d.x + (f.x - d.x) * k / 5, y: d.y + (f.y - d.y) * k / 5 }); } b.attendre(20); return () => { b.p('haut', f); b.attendre(10); }; };
  const b = scene(), lacher = glisse(b, CROIX); assert.deepEqual([b.etat().ruban.valide, net(b.etat().visee.mot)], [true, DIT]); lacher(); assert.deepEqual([b.soumis.map(commande), resume(b)], [[RECOUD], 'repos']);
  const a = scene(); a.ordre('relier'); a.clic([64, 57]); a.survol([72, 58]); assert.equal(net(a.etat().visee.mot), DIT); a.clic([72, 58]); assert.deepEqual([a.soumis.map(c => c.ordre), resume(a)], [['relier'], 'repos']);
  // les Morsures : la bulle le dit, et le toucher garde l'ordre armé, sans question
  const trois = [mord(3, 60), mord(5, 64), mord(6, 68)], m = scene({ epingles: trois }), fin = glisse(m, CROIX); assert.deepEqual([m.etat().ruban.valide, net(m.etat().visee.mot)], [false, MORDENT]); fin(); assert.deepEqual([m.soumis, resume(m)], [[], 'repos']); assert.equal(net(m.modele().refus?.texte), `${MORDENT}.`);
  const r = scene({ epingles: trois }); r.ordre('relier'); r.clic([64, 57]); r.clic([72, 58]); assert.deepEqual([r.soumis, resume(r)], [[], 'relier 1']); assert.equal(net(r.modele().refus?.texte), `${MORDENT}.`);
});

test('249 b, l\'écran : pendant la pause, un ordre déjà parti à ce tic : l\'écran ne promet plus un Appel, il demande', () => {
  const question = b => { b.clic(CROIX); assert.equal(resume(b), 'feuille rupture'); assert.equal(net(b.modele().feuille.vu[0]), 'Relier : 5 cellules à pousser, 1 Appel'); const n = b.soumis.length; b.ctl.bouton('recoudre'); assert.deepEqual([b.soumis.length, resume(b)], [n, 'question']); };
  // le même Appel promis deux fois
  const b = scene(); b.clic(CROIX); b.ctl.bouton('recoudre'); assert.equal(b.soumis.length, 1); question(b);
  // l'épingle qui serait reprise vient d'être remplacée
  const r = scene(); r.glisser([60, 54], [30, 30]); assert.equal(resume(r), 'question'); r.clic([92, 58]); assert.deepEqual(r.soumis, [{ type: 'remplacer', epingle: 3, x: 30, y: 30 }]); question(r);
});

test('fumée : tools/sondes/mutations-249.mjs porte la règle (R), sa lecture à l\'écran (E), ce que l\'écran dit et fait (C) ; chaque motif une fois, le texte muté se lit ; son relevé, aucune ne survit', () => {
  const racine = fileURLToPath(new URL('..', import.meta.url)), noeud = args => spawnSync(process.execPath, ['tools/sondes/mutations-249.mjs', racine, ...args], { cwd: racine, encoding: 'utf8' }), lignes = t => t.trim().split('\n').map(x => JSON.parse(x));
  const r = noeud(['--verifier', '--json']); assert.equal(r.status, 0, r.stdout + r.stderr); const l = lignes(r.stdout), par = {}; for (const m of l) par[m.id[0]] = (par[m.id[0]] ?? 0) + 1;
  assert.deepEqual(par, { R: 14, E: 8, C: 14 }); assert.ok(l.every(m => m.motifs === 1 && m.compile === true)); assert.equal(noeud([]).status, 2, 'le dépôt lui-même est refusé');
  const releve = lignes(readFileSync(new URL('../docs/v2/s1/releves/249-mutations.jsonl', import.meta.url), 'utf8')); assert.deepEqual(releve.map(m => [m.id, m.prise]), l.map(m => [m.id, true]));
});
