// Les corrections de la barre d'ordres après sa contre-épreuve (tâche S1-2c1 ; docs/v2/s1/contre-s1-2c1.md, D1, D2, m1 et m2 ; décisions 160
// et 161 du cahier du J3). Le critère 1 de la décision 161 : « aucun état ne perd un ordre sans un mot » ; 161 (b) : l'écran montre avant ce
// que l'ordre fera ; docs/v2/s1/SPEC.md § 2.2 : la commande pose « d'abord », et le retire si l'épingle le porte déjà.
// Trames fabriquées (tests/aides/ordres-s2c1.mjs) et vraies parties (tests/aides/partie-s2c1.mjs), où la règle répond.
// D3 (les allocations d'une Route) : tests/ecran-allocations.test.mjs. Mutations : tools/sondes/mutations-s2c1.mjs, F, G et X.
import test from 'node:test';
import assert from 'node:assert/strict';
import { OR_ORDRE, OR_DABORD, OR_SERVIE, OR_LARGEUR, TYPES_EPINGLE } from '../src/interface/lecteur-trame.js';
import { MESSAGES_GESTE, NOUVELLES } from '../src/interface/textes/ressenti.js';
import { codeAzur } from './aides/gestes-s1.mjs';
import { bancPartie } from './aides/partie-s2c1.mjs';
import { banc, resume, appeler, route, AZUR, CORPS, EPINGLE, DEPART, FLOCON, TACHE, NU, CORPS_NU, JALONS, LOIN, MUR, PIOCHE_OUVERTE } from './aides/ordres-s2c1.mjs';

const net = t => (t ?? null) === null ? null : t.replaceAll('\u00a0', ' ').replaceAll('’', '\'');
const mot = b => net(b.etat().visee?.mot), message = b => b.etat().message?.cle ?? null;
const prioriser = epingle => ({ type: 'prioriser', epingle }), A = (c, ordre) => appeler(c, c === FLOCON ? 'gisement' : 'etendue', ordre);
const pose = (numero, [x, y], type) => ({ numero, x, y, t0: 100, ...(type === undefined ? null : { type }) });
const tenir = (numero, [x, y]) => ({ type: 'remplacer', epingle: numero, x, y, ordre: 'tenir' });
/** Le champ 50 de ces épingles : `premiere`, le rang de celle qui passe « d'abord ». */
const ordres = (n, premiere = -1) => ({ ordres: Array.from({ length: n }, (_, r) => { const l = new Array(OR_LARGEUR).fill(-1); l[OR_ORDRE] = 1; l[OR_DABORD] = r === premiere ? 1 : 0; l[OR_SERVIE] = 1; return l; }) });
const SERVIR = 'Servir d\'abord', DEJA = 'Déjà servie d\'abord : ne plus l\'être';

// ---------------------------------------------------------------- D1 : la bulle dit ce que « d'abord » fera, l'écran dit ce qu'il a fait

test('D1, 161 (b) : [D\'abord] sur l\'épingle qui passe déjà d\'abord, ou sur son flocon — la bulle dit qu\'elle l\'est et que le toucher l\'ôte, l\'écran dit que c\'est fait ; sur une autre, rien n\'a changé', () => {
  const deux = [pose(3, EPINGLE), pose(4, FLOCON, TYPES_EPINGLE.gisement)];
  for (const [rang, cible] of [[0, EPINGLE], [1, FLOCON], [1, [70, 53]]]) {
    const b = banc({ monde: { epingles: deux, s1: ordres(2, rang) } }); b.ordre('dabord');
    b.survol(cible); assert.equal(mot(b), DEJA, `${cible}`); assert.equal(b.etat().visee.refus, false);
    b.clic(cible); assert.deepEqual(b.soumis, [prioriser(3 + rang)]); assert.equal(message(b), 'dabordOte', `${cible}`); assert.equal(resume(b), 'repos');
    // l'autre épingle passe d'abord, et l'ordre donné n'a rien à dire de plus
    const c = banc({ monde: { epingles: deux, s1: ordres(2, 1 - rang) } }); c.ordre('dabord');
    c.survol(cible); assert.equal(mot(c), SERVIR, `${cible}`); c.clic(cible); assert.deepEqual([c.soumis, message(c)], [[prioriser(3 + rang)], null]);
  }
  assert.match(net(MESSAGES_GESTE.dabordOte), /ne passe plus d'abord/); assert.ok(NOUVELLES.includes('dabordOte'), 'un ordre servi, pas un refus');
});

test('D1 : la même réponse par F, par le bouton de la feuille et par deux touchers', () => {
  const voies = { F: b => { b.survol(EPINGLE); b.touche('KeyF'); }, feuille: b => { b.clic(EPINGLE); assert.equal(b.ctl.bouton('dabord'), true); }, 'deux touchers': b => { b.clic(EPINGLE); b.clic(EPINGLE); } };
  for (const [voie, faire] of Object.entries(voies)) for (const [premiere, dit] of [[0, 'dabordOte'], [-1, null]]) {
    const b = banc({ monde: { s1: ordres(1, premiere) } }); faire(b); assert.deepEqual([b.soumis, message(b)], [[prioriser(3)], dit], `${voie}, ${premiere}`);
  }
});

test('D1 : à la pause, la trame ne montre pas encore l\'ordre qu\'on vient de donner ; la bulle le sait', () => {
  const b = banc({ monde: { epingles: [pose(3, EPINGLE), pose(4, FLOCON, TYPES_EPINGLE.gisement)], s1: ordres(2) } });
  const donner = (cible, attendu, dit) => { b.ordre('dabord'); b.survol(cible); assert.equal(mot(b), attendu); b.clic(cible); assert.equal(message(b), dit); };
  donner(EPINGLE, SERVIR, null); donner(EPINGLE, DEJA, 'dabordOte'); donner(EPINGLE, SERVIR, null); donner(FLOCON, SERVIR, null); donner(EPINGLE, SERVIR, null);
  assert.deepEqual(b.soumis, [3, 3, 3, 4, 3].map(prioriser));
  // le tic suivant : la trame décide de nouveau
  b.trame({ s1: ordres(2, 1) }); b.ordre('dabord'); b.survol(FLOCON); assert.equal(mot(b), DEJA); b.survol(EPINGLE); assert.equal(mot(b), SERVIR);
});

test('D1, en vraie partie (Premier contact, graine 1) : deux fois [D\'abord] sur la même épingle — ce que la bulle annonce est ce que la règle fait', () => {
  const b = bancPartie({ tic: 161 }); b.clic([48, 61]); b.jouer(3); const [[n, x, y]] = b.epingles();
  for (const [attendu, premiere, dit] of [[SERVIR, n, null], [DEJA, 0, 'dabordOte'], [SERVIR, n, null]]) {
    b.ordre('dabord'); b.survol([x, y]); assert.equal(mot(b), attendu); b.clic([x, y]); assert.equal(b.message(), dit); b.jouer(2); assert.equal(b.premiere(), premiere);
  }
});

// ---------------------------------------------------------------- m1 : l'Appel qui part reçoit l'ordre, sans second jeton

const LIBRES = { jetons: { libres: 2 } };
/** [ordre] armé puis donné à la cible, la bulle lue avant. */
const donnerA = (b, ordre, cible) => { b.ordre(ordre); b.survol(cible); const m = mot(b); b.clic(cible); assert.equal(resume(b), 'repos', `${ordre} ${cible}`); return m; };

test('m1, 157 (b) : à la pause, [D\'abord] ou [Tenir] sur le flocon d\'un Appel déjà parti — cet Appel-là reçoit l\'ordre à sa première trame, et aucun second jeton ne part', () => {
  for (const cible of [FLOCON, [70, 53]]) {
    let b = banc({ monde: LIBRES }); b.clic(FLOCON); assert.deepEqual(b.soumis, [A(FLOCON)]);
    assert.equal(donnerA(b, 'dabord', cible), SERVIR); assert.deepEqual([b.soumis, message(b)], [[A(FLOCON)], null], 'un seul Appel');
    b.trame({ epingles: [pose(3, EPINGLE), pose(5, FLOCON, 1)], jetons: { libres: 1 } }); assert.deepEqual(b.soumis, [A(FLOCON), prioriser(5)]);
    b.trame({ epingles: [pose(3, EPINGLE), pose(5, FLOCON, 1)], s1: ordres(2, 1) }); assert.equal(b.soumis.length, 2, 'une fois');
    b = banc({ monde: LIBRES }); b.clic(FLOCON);
    assert.equal(donnerA(b, 'tenir', cible), 'Tenir ce flocon'); assert.deepEqual([b.soumis, message(b)], [[A(FLOCON)], null], 'un seul Appel');
    b.trame({ epingles: [pose(3, EPINGLE), pose(5, FLOCON, 1)], jetons: { libres: 1 } }); assert.deepEqual(b.soumis, [A(FLOCON), tenir(5, FLOCON)]);
    b.trame({ epingles: [pose(3, EPINGLE)], jetons: { libres: 1, verrous: [{ fin: 400, x: FLOCON[0], y: FLOCON[1], type: 'tenir' }] } }); b.trame({ epingles: [pose(3, EPINGLE), pose(6, FLOCON, TYPES_EPINGLE.tenir)] }, null, 60);
    assert.equal(b.soumis.length, 2, 'une fois');
  }
});

test('m1 : [D\'abord] sur la cellule, ou sur la goutte dessinée, d\'un Appel au sol qui part : le même Appel', () => {
  for (const pas of [[0, 0], [0, -13], [5, -15]]) {
    const b = banc({ monde: LIBRES }); b.clic(NU); b.ordre('dabord'); const q = b.ecran(NU); b.clicEn({ x: q.x + pas[0], y: q.y + pas[1] });
    assert.deepEqual(b.soumis, [A(NU)], `à ${pas} px`); b.trame({ epingles: [pose(3, EPINGLE), pose(5, NU)] }); assert.deepEqual(b.soumis[1], prioriser(5));
  }
  // à côté d'elle, un Appel de plus, comme avant
  const b = banc({ monde: LIBRES }); b.clic(NU); b.ordre('dabord'); b.clic([NU[0], NU[1] + 6]); assert.equal(b.soumis.length, 2);
});

test('m1 : les deux ordres sur le même Appel qui part — il devient Tenir, puis passe d\'abord quand sa nouvelle épingle est posée', () => {
  for (const suite of [['dabord', 'tenir'], ['tenir', 'dabord']]) {
    const b = banc({ monde: LIBRES }); b.clic(FLOCON); for (const o of suite) donnerA(b, o, FLOCON);
    const verrou = { epingles: [pose(3, EPINGLE)], jetons: { libres: 1, verrous: [{ fin: 400, x: FLOCON[0], y: FLOCON[1], type: 'tenir' }] } };
    b.trame({ epingles: [pose(3, EPINGLE), pose(5, FLOCON, 1)] }); assert.deepEqual(b.soumis.slice(1), [tenir(5, FLOCON)], 'pas « d\'abord » à une épingle qui s\'en va');
    for (let k = 0; k < 6; k++) b.trame(verrou, null, 10);
    assert.equal(b.soumis.length, 2); b.trame({ epingles: [pose(3, EPINGLE), pose(6, FLOCON, TYPES_EPINGLE.tenir)] }); assert.deepEqual(b.soumis.slice(2), [prioriser(6)], String(suite));
  }
  // une épingle posée qui devient Tenir à la pause : elle part, la nouvelle vient ; « d'abord » l'attend
  const b = banc({ monde: { epingles: [pose(4, FLOCON, 1)] } }); donnerA(b, 'tenir', FLOCON); assert.deepEqual(b.soumis, [tenir(4, FLOCON)]);
  b.ordre('tenir'); b.clic(FLOCON); assert.deepEqual([b.soumis.length, message(b)], [1, 'dejaTenu'], 'elle le devient déjà'); b.ordre('tenir');
  donnerA(b, 'dabord', FLOCON); assert.equal(b.soumis.length, 1);
  b.trame({ epingles: [], jetons: { libres: 1, verrous: [{ fin: 400, x: FLOCON[0], y: FLOCON[1], type: 'tenir' }] } }); assert.equal(b.soumis.length, 1);
  b.trame({ epingles: [pose(6, FLOCON, TYPES_EPINGLE.tenir)] }, null, 60); assert.deepEqual(b.soumis.slice(1), [prioriser(6)]);
});

test('m1 : [D\'abord] redonné à l\'Appel qui part l\'ôte et le dit ; le dernier « d\'abord » donné l\'emporte ; [Tenir] redonné dit qu\'il l\'est déjà', () => {
  let b = banc({ monde: LIBRES }); b.clic(FLOCON); donnerA(b, 'dabord', FLOCON);
  assert.equal(donnerA(b, 'dabord', FLOCON), DEJA); assert.equal(message(b), 'dabordOte');
  b.trame({ epingles: [pose(3, EPINGLE), pose(5, FLOCON, 1)] }); assert.deepEqual(b.soumis, [A(FLOCON)]);
  // promis à l'Appel qui part, puis donné à une épingle posée : elle le garde
  b = banc({ monde: LIBRES }); b.clic(FLOCON); donnerA(b, 'dabord', FLOCON); assert.equal(donnerA(b, 'dabord', EPINGLE), SERVIR);
  b.trame({ epingles: [pose(3, EPINGLE), pose(5, FLOCON, 1)], s1: ordres(2, 0) }); assert.deepEqual(b.soumis, [A(FLOCON), prioriser(3)]);
  // l'épingle posée l'avait déjà : elle le garde sans rien soumettre (la commande l'ôterait)
  b = banc({ monde: { ...LIBRES, s1: ordres(1, 0) } }); b.clic(FLOCON); donnerA(b, 'dabord', FLOCON); assert.equal(donnerA(b, 'dabord', EPINGLE), SERVIR);
  assert.equal(message(b), null); b.trame({ epingles: [pose(3, EPINGLE), pose(5, FLOCON, 1)], s1: ordres(2, 0) }); assert.deepEqual(b.soumis, [A(FLOCON)]);
  b = banc({ monde: LIBRES }); b.clic(FLOCON); donnerA(b, 'tenir', FLOCON); b.ordre('tenir'); b.survol(FLOCON); assert.equal(b.etat().visee.refus, true); b.clic(FLOCON);
  assert.deepEqual([b.soumis, message(b)], [[A(FLOCON)], 'dejaTenu']);
});

test('m1, 157 (h) : un Appel noté, qui attend son jeton, reçoit aussi l\'ordre ; il part avec lui', () => {
  const v1 = { epingles: [pose(3, EPINGLE)], jetons: { libres: 0, verrous: [{ fin: 340 }] } };
  let b = banc({ monde: v1 }); b.clic(FLOCON); assert.equal(message(b), 'appelDu'); donnerA(b, 'tenir', FLOCON); assert.deepEqual([b.soumis, b.etat().question], [[], null]);
  b.trame({ jetons: { libres: 1 } }); assert.deepEqual(b.soumis, [A(FLOCON, 'tenir')]);
  b = banc({ monde: v1 }); b.clic(FLOCON); donnerA(b, 'dabord', FLOCON); assert.deepEqual([b.soumis, b.etat().question], [[], null]);
  b.trame({ jetons: { libres: 1 } }); assert.deepEqual(b.soumis, [A(FLOCON)]); b.trame({ epingles: [pose(3, EPINGLE), pose(5, FLOCON, 1)] }); assert.deepEqual(b.soumis[1], prioriser(5));
});

test('m1 : un Tenir promis ne se perd ni parce qu\'on arme une autre case, ni parce qu\'on en promet un second', () => {
  const b = banc({ monde: { jetons: { libres: 3 } } }); b.clic(FLOCON); b.glisser(DEPART, [52, 52]); assert.equal(b.soumis.length, 2);
  donnerA(b, 'tenir', FLOCON); donnerA(b, 'tenir', [52, 52]); b.ordre('route'); b.touche('Escape');
  b.trame({ epingles: [pose(3, EPINGLE), pose(5, FLOCON, 1), pose(6, [52, 52], 1)] }); assert.deepEqual(b.soumis.slice(2), [tenir(5, FLOCON), tenir(6, [52, 52])]);
  // T juste après le relâcher (S1-1b), à la pause, puis une case armée
  const c = banc({ monde: LIBRES }); c.glisser(DEPART, FLOCON); c.touche('KeyT'); c.ordre('dabord'); c.trame({ epingles: [pose(3, EPINGLE), pose(5, FLOCON, 1)] }); assert.deepEqual(c.soumis, [A(FLOCON), tenir(5, FLOCON)]);
});

test('m1, en vraie partie (Premier contact, graine 1, tic 161) : flocon touché, puis l\'ordre au même flocon — une seule épingle, un seul jeton pris, l\'ordre pris', () => {
  let b = bancPartie({ tic: 161 }); const libres = b.libres(); b.clic([34, 34]); donnerA(b, 'dabord', [34, 34]); b.jouer(4);
  let E = b.epingles(); assert.deepEqual(E.map(e => e.slice(1)), [[34, 34, true]]); assert.equal(b.premiere(), E[0][0]); assert.equal(b.libres(), libres - 1);
  b = bancPartie({ tic: 161 }); b.clic([34, 34]); donnerA(b, 'dabord', [34, 34]); donnerA(b, 'dabord', [34, 34]); b.jouer(4); E = b.epingles(); assert.deepEqual([E.length, b.premiere(), b.libres()], [1, 0, libres - 1]);
});

test('160, trouvé en corrigeant m1 (vraie partie, Premier contact, graine 1) : [D\'abord] sur une cible neuve, sans jeton, puis l\'épingle remplacée — un pouls plus tard la nouvelle passe d\'abord', () => {
  // forme d'avant : l'ordre s'oubliait après 12 tics, et une épingle remplacée ne renaît qu'au bout de son verrou, 60 tics
  const b = bancPartie({ tic: 161 }); for (const c of [[48, 61], [60, 70], [40, 74]]) { b.clic(c); b.jouer(2); }
  assert.equal(b.libres(), 0); b.ordre('dabord'); b.clic([60, 80]); assert.equal(resume(b), 'question');
  const [[, x, y]] = b.epingles(); b.clic([x, y]); assert.equal(b.soumis.at(-1).type, 'remplacer'); b.jouer(80);
  const neuve = b.epingles().find(e => e[1] === 60 && e[2] === 80); assert.ok(neuve, JSON.stringify(b.epingles())); assert.equal(b.premiere(), neuve[0]); assert.equal(neuve[3], true);
});
