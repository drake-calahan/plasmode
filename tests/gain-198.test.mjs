// Décision 198 du J3 (cahier, § 0.80), trois points sur la feuille du gain et la carte de fin. (b) La ligne « écart · arrondi » quitte la feuille : un compte d'outil, que les essais gardent
// (tests/bilan.test.mjs, tests/matiere-acte1.test.mjs, tests/gain-194.test.mjs). (d) La feuille ne dit l'état du corps que s'il va dans le sens de la cause écrite au-dessus de lui. (e) Le
// seuil de 3 S s'écrit une seule fois, pour la cause d'une chute (194 b) et pour une Morsure (195 b). Mutations : tools/sondes/mutations-t2b3a.mjs, H et R ; mutations-t2b3b.mjs, L.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import * as F from '../src/interface/lecteur-trame.js';
import { feuilleDe, modeleHud, creerHud, disposition } from '../src/interface/hud.js';
import { creerCamera } from '../src/interface/camera.js';
import { corpsSur, GISEMENTS, jouer, net, pouls, vueDe } from './aides/gain-194.mjs';
import { creerDocument, role } from './aides/dom.mjs';
import { carte } from './aides/carte-194.mjs';

const n = k => corpsSur([], k), OUTIL = /écart|arrondi/i, ETAT = /^Ton corps (grandit|garde du sucre|épaissit|tient|maigrit|puise dans son sucre)/;
/** Deux pouls comme `avant`, puis `apres` : ce que dit le panneau au troisième, et l'état du corps sur sa feuille (null : tu). */
const suite = (avant, ...apres) => { const d = jouer([avant, avant, ...apres]).at(-1); return { ...d, etat: d.vu.find(t => ETAT.test(t)) ?? null }; };

test('198 (b) : la feuille du gain ne dit plus « écart » ni « arrondi », à aucun pouls, ni avant le premier ; sans rien à y dire, son « Pourquoi » s\'ôte', () => {
  const compte = o => { const v = vueDe(F.creerLecteur(), pouls(), o); v.bilan[F.BI_ECART] = 0.5; v.bilan[F.BI_ARRONDI] = -0.2; return v; };
  for (const p of [pouls(), pouls({ maigre: 6 }), pouls({ cede: 4, pris: 3 })]) for (const d of jouer([pouls(), pouls(), p])) { assert.ok(d.pourquoi.length >= 4); assert.deepEqual([...d.vu, ...d.pourquoi].filter(t => OUTIL.test(t)), []); assert.match(d.pourquoi.at(-1), /^Échanges /); }
  const v = compte(30), f = { genre: 'bilan', leve: false, puces: [] };
  for (const o of [null, { notions: ['morsure'] }]) { const q = feuilleDe(v, f, o); assert.match(net(q.vu[0]), /^Revenu /); assert.deepEqual(q.pourquoi, []); assert.deepEqual(q.vu.filter(t => OUTIL.test(t)), []); }
  for (const [l, h] of [[1400, 966], [823, 707], [390, 844]]) for (const u1 of [false, true]) {
    const doc = creerDocument(), hud = creerHud({ document: doc, racine: doc.body, controle: { bouton: () => true, etat: () => ({}) } }), camera = creerCamera({ largeur: v.W, hauteur: v.H, j2: true }), d = disposition(l, h, { j2: true, u1 });
    hud.disposer(l, h, { u1 }); hud.image(modeleHud({ vue: v, etat: { feuille: f }, camera, disposition: d, notions: u1 ? ['morsure'] : undefined }));
    const s = role(hud.racine, 'feuille'); assert.equal(s.hidden, false); assert.doesNotMatch(net(s.textContent), OUTIL); assert.ok(pourquoiCache(s), `${l} × ${h} : « Pourquoi », vide, ne s'écrit pas`);
  }
});
/** La section « Pourquoi » de la feuille est-elle cachée ? */
function pourquoiCache(e) { const file = [e]; while (file.length > 0) { const x = file.shift(); if (/(^| )pourquoi( |$)/.test(x.className ?? '')) return x.hidden === true; file.push(...(x.children ?? [])); } return true; }

test('198 (d) : sous une chute, la feuille dit que ton corps maigrit ou puise dans son sucre ; elle tait qu\'il tient, grandit, épaissit ou garde du sucre', () => {
  // « Des cellules maigrissent » : le gain passe de + 10 à + 5 ou de 0 à − 5, et le corps fait ceci
  const bas = { flocons: { 0: 4 } }, dit = (o, avant = pouls()) => suite(avant, { ...avant, maigre: 6, ...o });
  assert.equal(dit({ corps: n(37) }, pouls(bas)).etat, 'Ton corps maigrit : − 3 cellules.'); assert.equal(dit({ m: 0.9 }, pouls(bas)).etat, 'Ton corps maigrit.'); assert.equal(dit({}, pouls(bas)).etat, 'Ton corps puise dans son sucre.');
  for (const [o, avant] of [[{ corps: n(44) }], [{ m: 1.2 }], [{}], [{ flocons: { 0: 9 }, maigre: 6 }, pouls({ flocons: { 0: 9 } })]]) {
    const d = dit(o, avant); assert.equal(d.ton, 'perte'); assert.match(d.vu[0], /^Des cellules maigrissent : 5 S de moins$/); assert.equal(d.etat, null, d.vu.join(' | '));
  }
  // une cause reste écrite deux pouls au moins : l'état se juge à chacun, contre elle ; la capture de la décision, « Ton corps tient » sous « Des cellules maigrissent »
  const tient = suite(pouls(bas), pouls({ ...bas, maigre: 6, corps: n(37) }), pouls({ ...bas, corps: n(37) })); assert.equal(tient.ton, 'perte'); assert.match(tient.vu[0], /^Des cellules maigrissent/); assert.equal(tient.etat, null, tient.vu.join(' | '));
  // une autre cause : un flocon vide, et ton corps grandit encore
  const vide = suite(pouls({ flocons: { 0: 14, 1: 8 }, corps: corpsSur([1]) }), pouls({ corps: [...corpsSur([1]), [52, 60], [52, 61]], gisements: GISEMENTS.map(g => ({ ...g, reste: g.numero === 1 ? 0 : g.reste })) }));
  assert.equal(vide.vu[0], 'Le flocon riche est vide : 8 S de moins'); assert.equal(vide.etat, null, vide.vu.join(' | '));
});

test('198 (d) : sous une chute où c\'est ton corps qui coûte plus, il a grandi : la feuille dit qu\'il grandit, jamais qu\'il maigrit', () => {
  const avant = pouls({ veines: 2, tissu: 1 }), dit = o => suite(avant, { ...avant, ...o }), G = { veines: 2.6, tissu: 5.4 };
  const plus = dit({ ...G, corps: n(60) }); assert.equal(plus.vu[0], 'Ton corps a grandi : 4 S de moins'); assert.equal(plus.etat, 'Ton corps grandit : + 20 cellules.');
  const V = { veines: 6.4, tissu: 1.5 }, garde = dit(V); assert.equal(garde.vu[0], 'Tes veines ont épaissi : 4 S de moins'); assert.equal(garde.etat, null, garde.vu.join(' | ')); assert.equal(dit({ ...V, m: 1.2 }).etat, 'Ton corps épaissit.');
  const moins = suite(pouls({ flocons: { 0: 4 } }), pouls({ flocons: { 0: 4 }, ...V, corps: n(37) })); assert.equal(moins.vu[0], 'Tes veines ont épaissi : 4 S de moins'); assert.equal(moins.etat, null, moins.vu.join(' | '));
});

test('198 (d) : sous une hausse, elle dit qu\'il grandit, épaissit ou garde du sucre, jamais qu\'il maigrit ; sans cause écrite, elle dit toujours où il en est', () => {
  const pose = { epingles: [{ numero: 7, x: 80, y: 52, type: 1, t0: 5 }] }, avant = pouls(pose), sur = o => pouls({ ...pose, flocons: { 0: 14, 1: 8 }, corps: corpsSur([1]), ...o });
  const plus = suite(avant, sur()); assert.equal(plus.ton, 'hausse'); assert.match(plus.etat, /^Ton corps grandit : \+ \d+ cellules\.$/);
  const creux = pouls({ ...pose, flocons: {}, maigre: 1 }), moins = suite(creux, sur({ flocons: { 1: 3.6 }, corps: corpsSur([], 37) })); assert.equal(moins.ton, 'hausse', moins.vu.join(' | ')); assert.equal(moins.etat, null, moins.vu.join(' | '));
  const bas = pouls({ flocons: { 0: 4 } });
  for (const [a, b, etat] of [[pouls(), pouls({ corps: n(44) }), 'Ton corps grandit : + 4 cellules.'], [pouls(), pouls(), 'Ton corps garde du sucre.'], [pouls(), pouls({ m: 1.2 }), 'Ton corps épaissit.'], [bas, bas, 'Ton corps tient.'], [bas, { ...bas, corps: n(37) }, 'Ton corps maigrit : − 3 cellules.']]) {
    const d = suite(a, b); assert.equal(d.ton, 'etat'); assert.equal(d.etat, etat);
  }
});

test('198 (c), avec la Poussée à chemin (182 a) : ton Trésor baisse parce que ta Poussée se paie, la feuille le dit ; sans Poussée payée dans ce pouls, ou s\'il ne baisse pas, rien', () => {
  const DIT = 'Ton Trésor a payé ta Poussée.', P = pouls(), dits = (l, o) => jouer(l, o).map(d => d.vu.filter(t => t === DIT).length);
  // elle paie 9 S, puis 2 de plus, et finit ; son prix n'est pas une perte : le gain ne bouge pas, et aucune cause ne s'écrit
  const J = [{ ...P, tresor: 15 }, { ...P, tresor: 6, paye: 9 }, { ...P, tresor: 4, paye: 11.25 }, { ...P, tresor: 2 }]; assert.deepEqual(dits(J), [0, 1, 1, 0]); assert.ok(jouer(J).every(d => d.ton === 'etat'));
  // finie avant la fin du pouls : vue en route, elle compte encore
  assert.deepEqual(dits([{ ...P, tresor: 15 }, { ...P, tresor: 9 }], { entre: k => (k === 1 ? [{ decalage: 20, paye: 3 }, { decalage: 30, paye: 6 }] : []) }), [0, 1]);
  for (const [l, quoi] of [[[{ tresor: 15 }, { tresor: 6 }], 'il baisse sans elle'], [[{ tresor: 9 }, { tresor: 9, paye: 6 }], 'il ne baisse pas'], [[{ tresor: 9 }, { tresor: 12, paye: 6 }], 'il monte'], [[{ tresor: 15, paye: 6 }, { tresor: 12, paye: 6 }], 'elle n\'a plus rien payé'], [[{ tresor: 15 }, { tresor: 12, paye: 0 }], 'rien n\'est né']]) assert.equal(dits(l.map(o => ({ ...P, ...o }))).at(-1), 0, quoi);
  // une seconde Poussée repart de zéro
  assert.deepEqual(dits([{ ...P, tresor: 15 }, { ...P, tresor: 6, paye: 9 }, { ...P, tresor: 4.5, paye: 1.5 }]), [0, 1, 1]);
});

// (banc de la réunion, joueur qui pousse : au Dédale 481, à 6479, son Trésor a pris 10 S et ta Poussée les a payés ; l'écran disait « rien n'y arrive ». Quatre fois sur 9 108 lectures du Trésor, 140 parties)
test('198 (c) : ton Trésor reste au même point parce que ta Poussée boit ce qui y arrive : il « reste », jamais « rien n\'y arrive » ; au pouls d\'après, sans elle, la phrase revient', () => {
  const sec = pouls({ phi: 0.4, tresor: 6 }), dit = l => jouer(l).map(d => [d.tresor, d.vu.some(t => t.startsWith('Rien n\'arrive'))]);
  assert.deepEqual(dit([sec, sec]).at(-1), [4, true], 'le témoin'); assert.deepEqual(dit([sec, { ...sec, paye: 5 }, { ...sec, paye: 5 }]).slice(1), [[3, false], [4, true]]);
});

test('198 (c) : dans une vraie partie du Détour où le joueur pousse souvent, le livre du monde confirme chaque « Ton Trésor a payé ta Poussée. », et tout ce que la feuille dit à côté', async () => {
  const { juger } = await import('../tools/sondes/juger-194.mjs'), J = await juger('detour', 241, { fin: 3000, pousser: true });
  assert.ok(J.poussees >= 2, `${J.poussees} dites`); assert.deepEqual([J.pousseesJustes, J.pousseesTues, J.contraires], [J.poussees, 0, 0]); assert.equal(J.etatsJustes, J.etats); assert.equal(J.tresorsJustes, J.tresors); assert.deepEqual(J.ecarts, []);
});

test('198 (e) : le seuil de 3 S s\'écrit une seule fois, dans textes/gain.js : une chute a sa cause, et une Morsure sa ligne, à partir de lui, pas en dessous', async () => {
  const { SEUIL_DIT } = await import('../src/interface/textes/gain.js'); assert.equal(SEUIL_DIT, 3);
  const cause = s => suite(pouls(), pouls({ maigre: 1 + s })).ton; assert.equal(cause(SEUIL_DIT), 'perte'); assert.equal(cause(SEUIL_DIT - 1), 'etat');
  const mordue = s => carte([{ tic: 1 }, { tic: 5999, coups: { fort: [F.GENRES_COUP.morsure, 904, s] } }], { cause: 'finDatee' }).filter(t => /Morsure de/.test(t)).length; assert.equal(mordue(SEUIL_DIT), 1); assert.equal(mordue(SEUIL_DIT - 1), 0);
  const dir = new URL('../src/interface/', import.meta.url), lus = f => readFileSync(new URL(f, dir), 'utf8');
  for (const [f, fois] of [['gain.js', 3], ['textes/fins.js', 1]]) { assert.match(lus(f), /import \{[^}]*\bSEUIL_DIT\b[^}]*\} from '\.\/(textes\/)?gain\.js'/, f); assert.equal(lus(f).match(/(>=|<=) -?SEUIL_DIT\b/g).length, fois, f); }   // une chute, d'un pouls à l'autre et en deux pouls, et une hausse (forme d'avant : 2, une chute en deux pouls seulement, décision 199 a) ; une Morsure
  assert.equal(readdirSync(dir, { recursive: true }).filter(f => f.endsWith('.js')).filter(f => /\b(SEUIL_DIT|BAISSE|MORSURE_DITE)\s*=\s*\d/.test(lus(f))).length, 1);
});
