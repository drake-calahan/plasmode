// Les corrections de la barre d'ordres après sa contre-épreuve (tâche S1-2c1 ; docs/v2/s1/contre-s1-2c1.md, D1, D2, m1 et m2 ; décisions 160
// et 161 du cahier du J3). Le critère 1 de la décision 161 : « aucun état ne perd un ordre sans un mot » ; 161 (b) : l'écran montre avant ce
// que l'ordre fera ; docs/v2/s1/SPEC.md § 2.2 : la commande pose « d'abord », et le retire si l'épingle le porte déjà.
// Trames fabriquées (tests/aides/ordres-s2c1.mjs) et vraies parties (tests/aides/partie-s2c1.mjs), où la règle répond.
// D3 (les allocations d'une Route) : tests/ecran-allocations.test.mjs. Mutations : tools/sondes/mutations-s2c1.mjs, F, G et X.
import './aides/attente-avant-278.mjs';   // (décision 278 a, lot T2b-28) ses parties se rejouent sous l'usure où elles ont été vues ; à importer en premier
import './aides/contact-avant-253.mjs';   // (décision 253 a) ses parties se rejouent sur le lieu où elles ont été vues ; à importer en premier
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { OR_ORDRE, OR_DABORD, OR_SERVIE, OR_LARGEUR, TYPES_EPINGLE } from '../src/interface/lecteur-trame.js';
import { MESSAGES_GESTE, NOUVELLES } from '../src/interface/textes/ressenti.js';
import { scene } from '../src/interface/lentilles.js';
import { versEcran } from '../src/interface/camera.js';
import { mondeDe } from '../src/jeu/partie.js';
import { codeAzur } from './aides/gestes-s1.mjs';
import { bancPartie } from './aides/partie-s2c1.mjs';
import { banc, resume, appeler, route, ETATS, AZUR, CORPS, EPINGLE, DEPART, FLOCON, TACHE, NU, CORPS_NU, JALONS, LOIN, MUR, PIOCHE_OUVERTE } from './aides/ordres-s2c1.mjs';

const net = t => (t ?? null) === null ? null : t.replaceAll('\u00a0', ' ').replaceAll('’', '\'');
const mot = b => net(b.etat().visee?.mot), message = b => b.etat().message?.cle ?? null;
const prioriser = epingle => ({ type: 'prioriser', epingle }), A = (c, ordre) => appeler(c, c === FLOCON ? 'gisement' : 'etendue', ordre);
const pose = (numero, [x, y], type) => ({ numero, x, y, t0: 100, ...(type === undefined ? null : { type }) });
const tenir = (numero, [x, y]) => ({ type: 'remplacer', epingle: numero, x, y, ordre: 'tenir' });
/** Le champ 50 de ces épingles : `premiere`, le rang de celle qui passe « d'abord ». */
const ordres = (n, premiere = -1) => ({ ordres: Array.from({ length: n }, (_, r) => { const l = new Array(OR_LARGEUR).fill(-1); l[OR_ORDRE] = 1; l[OR_DABORD] = r === premiere ? 1 : 0; l[OR_SERVIE] = 1; return l; }) });
/** Ce que la toile montre des ordres (trace-ordres.js), et le genre de ses jalons. */
const toile = (b, sortie = {}) => scene(b.vue, b.etat(), b.camera, { u1: true, sortie }).ordres, genres = b => toile(b).jalons.map(j => j.genre);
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
  // (refondu à la fusion de la décision 163 : un second Appel, à l'écart — seul, le premier n'a rien à passer « d'abord », 163 e. Forme d'avant : lui seul)
  // (refondu, décision 194 f : la bulle prévient que l'autre bras ralentira, quand la règle lui a servi 20 pointes ou plus au dernier pouls. Forme d'avant : « Servir d'abord » toujours)
  const b = bancPartie({ tic: 161 }); b.clic([48, 61]); b.clic([40, 30]); b.jouer(3); const [[n, x, y]] = b.epingles(); assert.equal(b.epingles().length, 2);
  const autre = () => { const o = mondeDe(b.P).organismes[1], t = o.serviesEpingles, k = o.etat.intentions.findIndex(e => e.n !== n) + 1; let s = 0; for (let c = 0; c < t.length; c += t.length / 6) s += t[c + k]; return s; };
  for (const [attendu, premiere, dit] of [[SERVIR, n, null], [DEJA, 0, 'dabordOte'], [SERVIR, n, null]]) {
    b.ordre('dabord'); b.survol([x, y]); assert.equal(mot(b), attendu === SERVIR && autre() >= 20 ? `${SERVIR} : l'autre bras ralentira` : attendu); b.clic([x, y]); assert.equal(b.message(), dit); b.jouer(2); assert.equal(b.premiere(), premiere);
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
  // forme d'avant : le clic sur l'épingle à remplacer tombait 40 ms après la question. Depuis S1-2c2 la vue monte alors pour garder la cible au-dessus de
  // la question (garderAuDessus, comme une feuille) : 40 px dans le premier dixième, moins d'une cellule au bout d'un quart de seconde, le temps de lire
  const vise = () => versEcran(b.camera, 60.5, 80.5).y, dessous = vise(); for (let k = 0; k < 15; k++) b.attendre(1000 / 60);
  assert.ok(vise() < dessous && vise() < 707 - 190, `la cible au-dessus de la question : ${dessous} puis ${vise()}`);
  const [[, x, y]] = b.epingles(); b.clic([x, y]); assert.equal(b.soumis.at(-1).type, 'remplacer'); b.jouer(80);
  const neuve = b.epingles().find(e => e[1] === 60 && e[2] === 80); assert.ok(neuve, JSON.stringify(b.epingles())); assert.equal(b.premiere(), neuve[0]); assert.equal(neuve[3], true);
});

// ---------------------------------------------------------------- D2 : une question que l'écran recouvre de lui-même revient

const PLEIN = { jetons: { libres: 0 } }, MERCI = { ...PLEIN, evenements: [{ type: 'coeurAMerci', a1: 0, a2: 2, a3: 1 }], j2: codeAzur(CORPS.length, AZUR.length, { merci: true }) };
/** Chaque ordre qui ouvre la question « Remplacer quelle épingle ? », sans jeton libre ; ce qu'elle garde ; la réponse qui le sert. */
const QUESTIONS = {
  Appel: [b => b.glisser(DEPART, NU), { x: 40, y: 30, typeAppel: 'etendue' }, { type: 'remplacer', epingle: 3, x: 40, y: 30 }, A(NU)],
  Tenir: [b => { b.ordre('tenir'); b.clic(CORPS_NU); }, { x: 60, y: 52, typeAppel: 'etendue', ordre: 'tenir' }, { type: 'remplacer', epingle: 3, x: 60, y: 52, ordre: 'tenir' }, A(CORPS_NU, 'tenir')],
  'D\'abord': [b => { b.ordre('dabord'); b.clic(TACHE); }, { x: 72, y: 30, typeAppel: 'etendue', dabord: true }, { type: 'remplacer', epingle: 3, x: 72, y: 30 }, A(TACHE)],
  Route: [b => { b.ordre('route'); b.clic(JALONS[0]).clic(JALONS[1]); b.ordre('route'); }, { ordre: 'route', jalons: JALONS.slice(0, 2), x: JALONS[0][0], y: JALONS[0][1] }, { type: 'rappeler', epingle: 3 }, route(JALONS.slice(0, 2))],
  // (refondu, S1-2c3, décision 172 b, 1 : la question garde aussi l'Appel que ce glisser pouvait vouloir dire. Forme d'avant : sans `ici`)
  Morsure: [b => b.glisser(DEPART, [78, 70]), { type: 'mordre', cible: 2, x: 78, y: 70, ici: { x: 78, y: 69, typeAppel: 'etendue' } }, { type: 'rappeler', epingle: 3 }, null],
};
const demander = nom => { const b = banc({ monde: PLEIN }); QUESTIONS[nom][0](b); assert.deepEqual([b.etat().question, b.soumis, resume(b)], [QUESTIONS[nom][1], [], 'question'], nom); return b; };
/** Ce que l'écran ouvre par-dessus la question, et comment on le referme. */
const OUVERTURES = {
  'la pioche': [b => b.trame(PLEIN, PIOCHE_OUVERTE), 'pioche', b => { b.ctl.bouton('carte', 0); b.ctl.bouton('prendre'); b.soumis.length = 0; b.trame(PLEIN); }],
  'Azur à merci': [b => b.trame(MERCI), 'feuille traiter', b => b.ctl.bouton('fermer')],
  'Azur à merci, dévorée': [b => b.trame(MERCI), 'feuille traiter', b => { assert.ok(b.ctl.bouton('devorer')); assert.ok(b.ctl.bouton('confirmer')); b.soumis.length = 0; }],
  'l\'addition': [b => b.ctl.bouton('bilan'), 'feuille bilan', b => b.touche('Escape')],
};

test('D2, 161 critère 1 : la pioche qui s\'ouvre, Azur qui tombe à merci, l\'addition touchée — la question ouverte, quel que soit son ordre, revient dès que rien ne la couvre, et la réponse sert l\'ordre', () => {
  for (const nom of Object.keys(QUESTIONS)) for (const [quoi, [ouvrir, attendu, fermer]] of Object.entries(OUVERTURES)) {
    const b = demander(nom), cas = `${nom}, ${quoi}`; ouvrir(b); assert.equal(resume(b), attendu, cas); assert.equal(b.etat().question, null, `${cas} : recouverte`);
    b.attendre(100); assert.equal(resume(b), attendu, cas);
    fermer(b); b.attendre(20); assert.deepEqual([b.etat().question, b.soumis, resume(b)], [QUESTIONS[nom][1], [], 'question'], cas);
    assert.ok(b.ctl.bouton('remplacer', 3)); assert.deepEqual(b.soumis, [QUESTIONS[nom][2]], cas);
  }
});

test('D2, 161 (g) : un jeton s\'est libéré pendant ce temps — l\'ordre part au retour de la question, et l\'écran le dit', () => {
  for (const nom of ['Appel', 'Tenir', 'D\'abord', 'Route']) {
    let b = demander(nom); b.trame(PLEIN, PIOCHE_OUVERTE); b.trame({ jetons: { libres: 1 } }, PIOCHE_OUVERTE); assert.deepEqual(b.soumis, [], nom);
    b.trame({ jetons: { libres: 1 } }); assert.deepEqual([b.soumis, resume(b), message(b)], [[QUESTIONS[nom][3]], 'repos', 'ordreServi'], nom);
    // Azur à merci met le jeu en pause : sans une trame de plus
    b = demander(nom); b.trame({ ...MERCI, jetons: { libres: 1 } }); if (b.soumis.length === 0) { b.ctl.bouton('fermer'); b.attendre(20); }
    assert.deepEqual([b.soumis, message(b), b.etat().question], [[QUESTIONS[nom][3]], 'ordreServi', null], nom);
  }
});

test('D2 : un glisser commencé sur la question, puis perdu (relâché sur un mur, ou annulé) la rend ; abouti, il la remplace ; une case armée l\'annule et le dit', () => {
  for (const nom of Object.keys(QUESTIONS)) {
    let b = demander(nom); b.glisser(DEPART, MUR); assert.deepEqual([b.etat().question, message(b)], [QUESTIONS[nom][1], 'mur'], nom);
    b = demander(nom); const q = b.ecran(DEPART), f = b.ecran(NU); b.p('bas', q); b.attendre(20); b.p('bouge', { x: (q.x + f.x) / 2, y: (q.y + f.y) / 2 }); b.attendre(20); b.p('bouge', f); b.attendre(20);
    assert.deepEqual([b.etat().question, b.etat().ruban?.genre], [null, 'appel'], `${nom} : pendant le glisser`); b.trame(PLEIN); assert.equal(b.etat().question, null);
    b.p('annule', f); b.attendre(20); assert.deepEqual(b.etat().question, QUESTIONS[nom][1], `${nom} : annulé`);
    b = demander(nom); b.glisser(DEPART, TACHE); assert.deepEqual([b.etat().question, b.soumis], [{ x: 72, y: 30, typeAppel: 'etendue' }, []], `${nom} : la cible neuve`);
    // (refondu, décision 164 h : l'ordre neuf qui prend la place d'une question recouverte le dit, quel qu'il soit. Forme d'avant : null hors d'une Route)
    assert.equal(message(b), nom === 'Route' ? 'routeRangee' : 'questionRemplacee'); b.touche('Escape'); b.attendre(20); assert.equal(resume(b), 'repos', `${nom} : la remplacée ne revient pas`);
    b = demander(nom); b.trame(MERCI); b.ordre('tenir'); assert.deepEqual([resume(b), message(b)], ['tenir', 'questionFermee'], nom); b.touche('Escape'); b.attendre(20); assert.equal(resume(b), 'repos');
  }
});

test('D2, 161 critère 1 : l\'écran qui s\'ouvre de lui-même — un ordre armé le reste, l\'esquisse d\'une Route aussi ; la Lame rangée et l\'aperçu fermé le disent', () => {
  const rien = { arme: null, lame: false, fantome: null }, vu = b => { const e = b.etat(); return { arme: e.arme, lame: e.lame, fantome: e.fantome }; };
  for (const [quoi, ouvrir] of Object.entries({ 'la pioche': b => b.trame({}, PIOCHE_OUVERTE), 'Azur à merci': b => b.trame({ ...MERCI, jetons: { libres: 1 } }) })) {
    for (const nom of ['tenir', 'dabord', 'route', 'jalons']) {
      const b = ETATS[nom](), avant = resume(b); ouvrir(b); assert.equal(message(b), null, `${nom}, ${quoi}`); if (quoi === 'la pioche') b.trame(); else b.ctl.bouton('fermer'); b.attendre(20); assert.equal(resume(b), avant, `${nom}, ${quoi}`);
    }
    const l = ETATS.lame(); ouvrir(l); assert.deepEqual([vu(l), message(l)], [rien, 'lameRangee'], quoi); assert.match(l.ligne(), /Lame rangée/, quoi);
  }
  const a = ETATS.apercu(); a.trame({ ...MERCI, jetons: { libres: 1 } }); assert.deepEqual([vu(a), message(a), a.soumis], [rien, 'apercuFerme', []]);
  // rien à dire quand rien ne s'est perdu
  for (const nom of ['repos', 'feuille']) { const b = ETATS[nom](); b.trame({}, PIOCHE_OUVERTE); assert.equal(message(b), null, nom); }
});

test('D2, trouvé en corrigeant : un Tenir promis à un Appel qui n\'a pas pris attend la réponse à la question ouverte, puis pose la sienne ; T après un glisser vise aussi la question recouverte', () => {
  const b = banc(); b.clic(FLOCON); b.ordre('tenir'); b.clic(FLOCON); b.glisser(DEPART, NU); assert.deepEqual([b.soumis, b.etat().question], [[A(FLOCON)], QUESTIONS.Appel[1]]);
  for (let k = 0; k < 3; k++) { b.trame(PLEIN); assert.deepEqual(b.etat().question, QUESTIONS.Appel[1], 'forme d\'avant : la question du Tenir prenait sa place'); }
  b.ctl.bouton('remplacer', 3); b.trame(PLEIN); assert.deepEqual(b.etat().question, { x: FLOCON[0], y: FLOCON[1], typeAppel: 'gisement', ordre: 'tenir' });
  // Azur à merci entre le relâcher et T : l'Appel de la question devient Tenir, un seul ordre
  // (refondu, S1-2c3, 161 d : d'un point de ton corps à un autre, le glisser est déjà un Tenir ; l'Appel vise ici un flocon tenu. Forme d'avant : glisser(DEPART, CORPS_NU))
  const c = banc({ monde: PLEIN }); c.glisser(DEPART, FLOCON); c.trame(MERCI); c.touche('KeyT'); assert.equal(resume(c), 'feuille traiter'); c.ctl.bouton('fermer'); c.attendre(20);
  assert.deepEqual(c.etat().question, { x: FLOCON[0], y: FLOCON[1], typeAppel: 'gisement', ordre: 'tenir' }); c.ctl.bouton('remplacer', 3); assert.deepEqual(c.soumis, [{ type: 'remplacer', epingle: 3, x: FLOCON[0], y: FLOCON[1], ordre: 'tenir' }]);
});

test('D2 : à l\'Éveil (table du J1), un glisser perdu rend aussi la question', () => {
  const b = banc({ notions: null, monde: PLEIN }); b.glisser(DEPART, NU); assert.equal(resume(b), 'question');
  b.glisser(DEPART, MUR); assert.deepEqual([b.etat().question, message(b)], [{ x: 40, y: 30, typeAppel: 'etendue' }, 'mur']);
});

test('D2, en vraie partie (Premier contact, graine 1, le journal de tests/donnees/s1-2c2-merci-g1.json) : Azur tombe à merci une question ouverte ; la feuille Traiter refermée, elle est là, et le jeu attend la réponse', () => {
  // (refondu à la tâche S1-2c2, décision 166 f : un journal joué sous la donnée `conduite: 1` de Premier contact, le lieu livré tel quel ;
  // l'ancien, j2-contact-g1.json, reste pour ce qu'il garde. Forme d'avant : « journal: 'j2-contact-g1', tic: 4006, sans: ['conduite'] »,
  // et avant la fusion de la décision 162 le même sans `sans`. Le journal vient de `merci-contact-v1.mjs --graines 1 --joueurs ecran --journal`)
  const J = JSON.parse(readFileSync(new URL('./donnees/s1-2c2-merci-g1.json', import.meta.url), 'utf8'));
  assert.equal(JSON.parse(readFileSync(new URL('../src/logique/lieux/contact.json', import.meta.url), 'utf8')).conduite, 1, 'le lieu livré');
  const b = bancPartie({ journal: 's1-2c2-merci-g1', graine: J.graine, tic: J.ticMerci - 12 });
  for (const c of [[40, 74], [50, 80], [30, 60], [60, 80]]) { if (b.etat().question !== null) break; b.clic(c); }
  const q = b.etat().question; assert.ok(q !== null); const n = b.soumis.length;
  for (let k = 0; k < 20 && b.etat().feuille === null; k++) { assert.deepEqual(b.etat().question, q); b.jouer(1); }
  assert.deepEqual([b.etat().feuille.genre, b.etat().question, b.etat().pause], ['traiter', null, true]);
  b.ctl.bouton('fermer'); b.attendre(20); assert.deepEqual([b.etat().question, b.etat().feuille, b.soumis.length], [q, null, n]);
  const [[numero]] = b.epingles(); assert.ok(b.ctl.bouton('remplacer', numero)); assert.deepEqual(b.soumis.at(-1), { type: 'remplacer', epingle: numero, x: q.x, y: q.y });
});

// ---------------------------------------------------------------- m2 : les règles que l'essai ne gardait pas (mutations X2 à X13 ; X4 : barre-s2c1)

test('m2 (X2), 161 (e) : pendant que la vue rejoint la croix, une flèche de plus ne la vise pas de nouveau — elle se juge de là où la caméra va', () => {
  for (const [d, axe] of [['Left', 'cx'], ['Right', 'cx'], ['Up', 'cy'], ['Down', 'cy']]) {
    const b = banc(); b.ctl.bouton('plus'); b.ctl.bouton('plus'); for (let k = 0; k < 60; k++) b.attendre(50);
    b.touche('KeyC'); assert.equal(b.camera.cible, null, 'la croix se voit, la vue ne bouge pas');
    for (let k = 0; k < 20 && b.camera.cible === null; k++) b.touche(`Shift+Arrow${d}`);
    const but = { ...b.camera.cible }; assert.ok(Math.abs(but[axe] - 52.5) > 20, `${d} : ${JSON.stringify(but)}`);
    for (const f of [`Arrow${d}`, `Shift+Arrow${d}`]) { b.touche(f); assert.ok(b.camera.cible !== null && Math.abs(b.camera[axe] - but[axe]) > 10, `${f} : la caméra n'y est pas encore`); assert.deepEqual({ ...b.camera.cible }, but, f); }
  }
});

test('m2 (X7, X9), 161 (c) : le jalon refusé s\'efface avec son esquisse — envoyée, ou reprise d\'un jalon — et la toile n\'en montre plus rien', () => {
  const refuse = () => { const b = banc(); b.ordre('route'); b.clic(JALONS[0]).clic(JALONS[1]).clic(LOIN); assert.equal(b.etat().jalonRefuse?.cause, 'portee'); assert.deepEqual(genres(b), ['pose', 'pose', 'refuse']); return b; };
  let b = refuse(); b.ordre('route'); assert.deepEqual(b.soumis, [route(JALONS.slice(0, 2))]); assert.equal(b.etat().jalonRefuse, null, 'la Route est partie');
  b.trame(); b.ordre('route'); assert.deepEqual(genres(b), [], 'la Route suivante commence sans lui');
  b = refuse(); b.touche('Backspace'); assert.deepEqual([b.etat().jalonRefuse, b.etat().jalons], [null, [JALONS[0]]]); assert.deepEqual(genres(b), ['pose']);
});

test('m2, D3 : un jalon refusé dit sa cause du moment, pas celle du refus d\'avant', () => {
  const b = banc(), sortie = {}; b.ordre('route'); b.clic(JALONS[0]);   // la même toile d'une image à l'autre : elle garde le texte (D3)
  for (const [c, dit] of [[LOIN, 'Jalon 2 : trop loin'], [MUR, 'Jalon 2 : un mur'], [LOIN, 'Jalon 2 : trop loin']]) { b.clic(c); assert.equal(net(toile(b, sortie).jalons.find(j => j.genre === 'refuse')?.texte), dit); }
});

test('m2 (X11), 161 (b) : « d\'abord » donné à une cible neuve s\'oublie quand son Appel n\'a pas d\'épingle après 12 tics ; une épingle posée là plus tard ne le reçoit pas', () => {
  for (const [tics, recu] of [[6, true], [14, false]]) {
    const b = banc({ monde: { jetons: { libres: 2 } } }); b.ordre('dabord'); b.clic(TACHE); assert.deepEqual(b.soumis, [A(TACHE)]);
    for (let k = 0; k < tics; k++) b.trame();
    b.trame({ epingles: [pose(3, EPINGLE), pose(8, TACHE)] }); assert.deepEqual(b.soumis.slice(1), recu ? [prioriser(8)] : [], `${tics} tics`);
  }
});

test('m2 (X12), 161 (e) : [Lame] rangée oublie le premier bout de son trait — réarmée, Entrée pose un premier bout, elle ne coupe pas', () => {
  // (décision 224 a : le premier bout dit aussi s'il est à portée et de quelle part à quelle part la Lame coupera ; forme d'avant : « { x, y } » seuls)
  const bout = b => { const { x, y } = b.etat().boutTrait; return { x, y }; };
  const b = banc(); b.touche('KeyC'); b.ordre('lame'); b.touche('Enter'); assert.deepEqual(bout(b), { x: 52, y: 52 });
  b.ordre('lame'); assert.deepEqual([b.etat().lame, b.etat().boutTrait], [false, null]);
  b.ordre('lame'); for (let k = 0; k < 2; k++) b.touche('Shift+ArrowRight'); b.touche('Enter');
  assert.deepEqual([bout(b), resume(b), b.lances, b.soumis, message(b)], [{ x: 62, y: 52 }, 'lame', [], [], null]);
});

test('m2 (X13), 161 (c) : la fenêtre perd la main, Maj tenue — l\'esquisse reste, et un relâcher de Maj, plus tard, n\'envoie rien', () => {
  const b = banc(); b.majBas(); b.clic(JALONS[0]).clic(JALONS[1]); assert.equal(resume(b), 'route 2');
  b.ctl.gestes.annuler(5000); b.majHaut(); assert.deepEqual([b.soumis, resume(b)], [[], 'route 2']);
  b.majBas(); b.majHaut(); assert.deepEqual([b.soumis, resume(b)], [[], 'route 2'], 'une frappe de Maj sans jalon n\'envoie rien');
  b.ordre('route'); assert.deepEqual(b.soumis, [route(JALONS.slice(0, 2))], '[Envoyer] l\'envoie');
});
