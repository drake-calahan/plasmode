// Décision 251 du J3 (cahier, § 0.133), lot T2b-19 : ce que trois lecteurs neufs sur quatre au moins n'ont pas compris au second test.
//   (b) Le cercle pâle du flocon que tu sens ne se montre plus jamais seul : avec « Azur mange ici », au même instant, dans le bleu d'Azur ; sans la place du mot, pas de cercle.
//   (c) 1. L'Objectif dit « 216 de sucre », au lieu de « 216 S ». 2. « Azur perd ici dans 1 s », « Tu perds ici dans 3 s » ; à l'étroit, la forme d'avant. 3. Son cœur que tu pressais échappe : la cellule
//   est à elle, et le geste est dit. 4. « Un reste d'Azur » est « un bras coupé d'Azur », et la ligne du gain y mène. 5. Une tache jaune, la première fois : « Un flocon caché ».
// Mutations : tools/sondes/mutations-t2b19.mjs, J à N.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as F from '../src/interface/lecteur-trame.js';
import * as A1 from '../src/interface/textes/acte1.js';
import * as R from '../src/interface/textes/ressenti.js';
import * as TS from '../src/interface/textes/signes.js';
import { ligneCause, phraseCause, FAMILLES } from '../src/interface/textes/gain.js';
import { creerSignes } from '../src/interface/signes.js';
import { creerPremieres, SIGNES_DITS } from '../src/interface/premieres.js';
import { creerControle } from '../src/interface/controle.js';
import { creerCamera, redimensionner, poserBoite, versEcran } from '../src/interface/camera.js';
import { creerHud, disposition, modeleHud } from '../src/interface/hud.js';
import { creerRessenti } from '../src/interface/ressenti.js';
import { casesBarre } from '../src/interface/ordres.js';
import { creerDocument, role } from './aides/dom.mjs';
import { goutte, segment } from './aides/eveil-trame.mjs';
import { codeAzur } from './aides/gestes-s1.mjs';
import { pouls, vueDe } from './aides/gain-194.mjs';
import { griser } from './aides/viser-163.mjs';
import { relever, decrireManques } from './aides/lexique.mjs';
import { AZUR, CORPS, cameraDe, lire, pageDe } from './aides/signes-206.mjs';

const net = t => (t ?? '').replaceAll('\u00a0', ' ').replaceAll('’', '\''), TAILLES = [[1400, 966], [823, 707], [390, 844]], W = 104, COEUR = [80, 40];
const conforme = t => { const m = relever(net(t)); assert.deepEqual(m, [], decrireManques(t, m)); }, dit = (t, attendu, pourquoi) => { assert.equal(net(t), attendu, pourquoi); conforme(t); };

// ---------------------------------------------------------------- (b) le cercle et son mot
const SENTI = { numero: 3, cx: 74, cy: 78, rayon: 7, classe: 1 }, AUTRE = { numero: 7, cx: 30, cy: 30, rayon: 7, classe: 1 }, VU = { numero: 5, x: 88, y: 40, reste: 90, resteInitial: 100 };
const pris = n => [[20, 20], [20, 40], [20, 60]].slice(0, n).map(([x, y]) => ({ genre: 'gain', texte: 'un mot', x, y, l: 10, h: 10 }));
/** `mange` : les numéros des flocons qui nourrissent son cœur, en vue ; `libres` : combien des trois places de mots le sont. */
function repas({ signes = creerSignes(), tic = 300, mange = [3], libres = 3, taches = [SENTI, AUTRE], l = 1400, h = 966, coeur = COEUR, contacts = [], ...plus } = {}) {
  const etrangers = [...AZUR, [...COEUR, 2]], v = lire(contacts, { tic, taches, gisements: [VU], etrangers, s1: { vivres: [...coeur, 60, 32, 0, 0], repasFlocons: mange.map(n => [n + 1, COEUR[1] * W + COEUR[0], -1]) }, j2: { ...codeAzur(CORPS.length, etrangers.length), contact: (x, y) => contacts.find(c => c[0] === x && c[1] === y)?.[2] ?? 0 } });
  v.revele.fill(1); return pageDe(v, { signes, l, h, mots: pris(3 - libres), ...plus });
}
const manges = q => q.signes.pose.filter(o => o.genre === 'mange'), autourDe = (q, t) => q.N.ronds.filter(o => Math.hypot(o.x - t.x, o.y - t.y) < 0.5 && Math.abs(o.r - t.r) < 0.5);
test('251 b : le cercle du flocon que tu sens se trace avec son mot, sur la tache, plein, dans l\'encre bleue de ce mot, aux trois tailles', () => {
  for (const [l, h] of TAILLES) {
    const q = repas({ l, h, ...(l === 390 ? { taches: [{ ...SENTI, cy: 28 }, AUTRE] } : {}) }), [o] = manges(q), t = q.s.taches[0], C = autourDe(q, t); assert.equal(net(o?.texte), 'Azur mange ici', `${l}`);
    assert.ok(C.length > 0, `${l} : son cercle, à la même image que son mot`); assert.ok(C.every(c => c.plein)); assert.equal(C.at(-1).couleur, o.couleur, `${l} : la couleur de son mot ; forme d'avant : un vert pâle`); assert.deepEqual(autourDe(q, q.s.taches[1]), [], 'une autre tache n\'en a pas');
  }
});
test('251 b : jamais de cercle sans son mot : ni avant qu\'il soit dit dans la partie, ni après ; ni quand son cœur sort de ta vue ; un flocon que tu vois a son mot sans cercle', () => {
  const signes = creerSignes(), suite = [0, 0, 3, 3, 0, 0, 1, 0, 3, 0, 2, 0]; let avec = 0, sans = 0;
  suite.forEach((libres, k) => { const q = repas({ signes, tic: 300 + 60 * k, libres }), mot = manges(q).length === 1, rond = autourDe(q, q.s.taches[0]).length > 0; assert.equal(rond, mot, `image ${k}, ${libres} places : ${mot ? 'le mot sans son cercle' : 'le cercle sans son mot'}`); if (mot) avec++; else sans++; });
  assert.ok(avec >= 4 && sans >= 4, `${avec} avec, ${sans} sans`);
  assert.equal(repas().s.taches.some(t => t.nourrit), false, 'la carte des flocons ne le trace plus d\'elle-même (forme d\'avant, 249 a : une fois le mot dit, il restait seul)');
  const u = repas({ mange: [5] }), f = u.s.flocons[0]; assert.equal(manges(u).length, 1); assert.deepEqual(autourDe(u, f), []); assert.deepEqual(autourDe(u, u.s.taches[0]), []);
  // sa marque, reprise par un autre signe, n'en garde rien
  { const signes = creerSignes(), P = [[66, 52, 1]]; for (let k = 0; k < 7; k++) { const q = repas({ signes, tic: 300 + 5 * k, mange: k < 3 ? [3] : [], contacts: k < 5 ? [] : P }); assert.deepEqual(q.signes.pose.filter(o => o.cercle).map(o => o.genre), k < 3 ? ['mange'] : [], `${k}`); if (k >= 5) assert.ok(q.signes.pose.length > 1); } }
  const parti = repas({ coeur: [-1, -1] }); assert.deepEqual([manges(parti).length, autourDe(parti, parti.s.taches[0]).length], [0, 0]);
});
test('251 b : la souris là où il serait dit la phrase, avec ou sans le mot', () => {
  const DIT = 'Le cœur d\'Azur mange ici. Coupe entre les deux pour lui ôter ce flocon.';
  for (const libres of [3, 0]) { const q = repas({ libres }), t = q.s.taches[0]; assert.equal(net(q.signes.phraseSous(t.x + 0.6 * t.r, t.y + 0.5 * t.r)), DIT, `${libres} places`); assert.notEqual(net(q.signes.phraseSous(t.x + 1.3 * t.r, t.y)), DIT); }
  assert.notEqual(net(repas().signes.phraseSous(...['x', 'y'].map(k => repas().s.taches[1][k]))), DIT, 'une autre tache');
});

// ---------------------------------------------------------------- (c) 1. à côté de « 6 s de suite », aucun nombre ne se lit en secondes
// (refondu à la réunion avec T2b-2, décision 253 d : l'Objectif dit l'état d'Azur, plus son sucre. Formes d'avant : « Son cœur mange : 216 de sucre », « Cœur hors de vue, il mange : 216 de sucre »,
// « Son cœur a un flocon de plus : 216 de sucre », « Son cœur mange de nouveau : 216 de sucre », « Azur s'étend où elle mange : 445 de sucre ». Ce que l'essai gardait reste : rien ne s'y lit en secondes qui
// n'en soit pas, un nombre ne quitte pas son mot, et la longueur des phrases reste comptée)
test('251 c, 1 : l\'Objectif n\'écrit ni sucre ni « S », au panneau et à la barre du téléphone ; un nombre ne quitte pas son mot, et la barre du téléphone tient en deux lignes', () => {
  const V = (n, avant = false, table = false) => A1.etatDuCoeur(0, 6, false, n, 0, avant, table);
  dit(V(2), 'Prive-la de flocons, 6 s de suite. Son cœur mange sur 2 flocons.'); dit(V(2, true, true), 'Prive-la de flocons, 6 s de suite. Elle en a 2, assez jusqu\'à 0:00.');
  // (refondu, décision 260 d, formes d'avant : « Son cœur est caché. Il mange sur 2 flocons. », quarante-neuf signes, une ligne de plus ; qu'il soit caché se dit à l'autre voie. « Elle a de quoi manger jusqu'à 0:00. », trente-six, était à la place de l'autre voie)
  // les lignes du panneau, mesurées dans la vraie page contre celles d'avant 251 (« encore 216 S ») : autant, trois à 1400 et deux à 823. trente-deux signes après « 6 s de suite. »
  // tiennent encore ; trente-quatre (« Son cœur mange sur un seul flocon. », la première forme de 253 d) prenaient une ligne de plus à 823
  for (const table of [false, true]) for (const [n, avant] of [[1, false], [1, true], [2, true], [5, true]]) { const t = net(V(n, avant, table)).slice(35); assert.ok(t.length <= 32 || (n === 1 && avant && table && t.length <= 40), `${t.length} : ${t}`); }   // (suite de 265) la seule plus longue, mesurée : deux lignes à 823
  const brefs = n => [A1.conditionBreve(0, 6, false, n), A1.conditionBreve(0, 6, false, n, 0, true), A1.conditionBreve(0, 6, false, n, 0, false, true, true), A1.conditionBreve(0, 6, false, n, 0, false, true, true, true), ...[false, true].map(avant => A1.conditionBreve(0, 6, false, n, 0, false, avant, false, true)), A1.FLOCON_DE_PLUS_BREF(n), A1.MANGE_DE_NOUVEAU_BREF];
  // mesuré dans la vraie page à 390 : jusqu'à quarante-quatre signes, deux lignes ; quarante-six, trois
  for (const t of [1, 2, 5].flatMap(brefs)) assert.ok(t.length <= 44, `${t.length} : ${t}`);
  for (const t of [V(2), ...brefs(2).slice(0, 3)]) assert.match(t, /2\u00a0flocons/, t);
  for (const t of [V(1), V(2), V(2, true, true), ...[1, 2, 5].flatMap(brefs), A1.FLOCON_DE_PLUS(2), A1.MANGE_DE_NOUVEAU, A1.voiesRivale(3, 6, false, 2).condition, A1.voiesRivale(0, 6, true, 0).condition]) assert.doesNotMatch(net(t), /\d S\b|sucre/, t);
});

// ---------------------------------------------------------------- (c) 2. « perd ici dans 1 s »
const NU = { gisements: [], taches: [] }, combat = (x, y, pouls, tic = 301) => lire([[x, y, pouls]], { ...NU, tic });
const mots = q => q.signes.pose.filter(o => o.genre === 'perte');
test('251 c, 2 : le compte d\'un combat est une phrase : « Azur perd ici dans 1 s », « Tu perds ici dans 3 s », aux trois tailles ; à l\'étroit, « Tu perds ici : 3 s »', () => {
  dit(TS.motCombat(true, 0, 3), 'Tu perds ici dans 3 s', 'forme d\'avant : « Tu perds ici : 3 s »'); dit(TS.motCombat(false, 2, 1), 'Azur perd ici dans 1 s'); dit(TS.motCombat(false, 3, 4), 'Carmin perd ici dans 4 s'); assert.equal(TS.motCombat(true, 0, 7), TS.motCombat(true, 0, 7), 'gardée : une image n\'en refait pas');
  dit(TS.motCombatCourt(true, 0, 3), 'Tu perds ici : 3 s'); dit(TS.motCombatCourt(false, 2, 1), 'Azur perd ici : 1 s'); assert.equal(TS.motCombatCourt(false, 2, 1), TS.motCombatCourt(false, 2, 1));
  for (const [l, h] of TAILLES) for (const [x, texte] of [[66, /^Tu perds ici dans \d+ s$/], [67, /^Azur perd ici dans \d+ s$/]]) { const [m, ...plus] = mots(pageDe(combat(x, 52, 1), { l, h })); assert.ok(m, `${l}`); assert.equal(plus.length, 0); assert.match(net(m.texte), texte, `${l}`); }
});
/** Un couloir de `large` pixels autour de la flèche du combat : quatre panneaux le ferment. */
function couloir(large, { signes = creerSignes(), tic = 301, libres = 3 } = {}) {
  const v = combat(66, 52, 3, tic), p = versEcran(cameraDe(v), 66.5, 52.5), haut = p.y - 70, bas = p.y + 70, g = p.x - 40;
  return pageDe(v, { signes, mots: pris(3 - libres), boites: [{ x: 0, y: 0, l: g, h: 966 }, { x: g + large, y: 0, l: 1400 - g - large, h: 966 }, { x: g, y: 0, l: large, h: haut }, { x: g, y: bas, l: large, h: 966 - bas }] });
}
test('251 c, 2 : sans la place des mots « dans », sa forme courte ; prise, elle reste jusqu\'à la fin du combat ; jamais les deux', () => {
  const formes = []; for (let large = 90; large <= 420; large += 6) { const M = mots(couloir(large)); assert.ok(M.length <= 1); formes.push(M.length === 0 ? '' : /dans/.test(net(M[0].texte)) ? 'longue' : 'courte'); }
  const suite = formes.filter((f, k) => f !== formes[k - 1]); assert.deepEqual(suite, ['', 'courte', 'longue'], `du plus étroit au plus large : ${formes.join(',')}`); assert.ok(formes.filter(f => f === 'courte').length >= 2, formes.join(','));
  // au bout de la flèche, la courte seule tient ; la longue aurait sa place au-dessus : la courte, à la flèche. Ni l'une ni l'autre n'y tient : la longue, plus loin
  const v = combat(66, 52, 3), libre = pageDe(v), [m] = mots(libre), [f] = libre.signes.pose.filter(o => o.genre === 'combat'), ferme = laisse => { const q = pageDe(v, { boites: [{ x: 0, y: 0, l: 1, h: 1 }, { x: m.x - m.l / 2 + laisse, y: m.y - 60, l: 300, h: 120 }] }), [o] = mots(q); return [texteN(o), Math.abs(o.y - f.y) < 1]; };
  const texteN = o => net(o?.texte).replace(/\d+/, 'N'); assert.ok(m.x > f.x);
  assert.deepEqual([ferme(m.l + 40), ferme(0.93 * m.l), ferme(0.5 * m.l)], [['Tu perds ici dans N s', true], ['Tu perds ici : N s', true], ['Tu perds ici dans N s', false]]);
  const signes = creerSignes(), etroit = 90 + 6 * formes.indexOf('courte'); const texte = q => net(mots(q)[0]?.texte).replace(/\d+/, 'N'); assert.equal(texte(couloir(etroit + 6, { signes })), 'Tu perds ici : N s');
  assert.equal(texte(couloir(420, { signes, tic: 306 })), 'Tu perds ici : N s', 'la place revient : elle ne change pas de forme sous les yeux du joueur'); assert.equal(texte(couloir(420)), 'Tu perds ici dans N s', 'un autre combat');
  // ce combat fini, le suivant ne garde pas la courte, à la même marque
  assert.deepEqual(mots(pageDe(lire([], { ...NU, tic: 311 }), { signes })), []); assert.equal(texte(couloir(420, { signes, tic: 316 })), 'Tu perds ici dans N s', 'le combat suivant');
  // les trois places de la carte prises, puis une libre : ce n'était pas la place de la phrase qui manquait
  const s3 = creerSignes(); assert.deepEqual(mots(couloir(420, { signes: s3, libres: 0 })), []); assert.equal(texte(couloir(420, { signes: s3, tic: 306 })), 'Tu perds ici dans N s');
  // l'inverse : écrite en entier, la place lui manque, elle passe à la courte
  const s2 = creerSignes(); assert.equal(texte(couloir(420, { signes: s2 })), 'Tu perds ici dans N s'); assert.equal(texte(couloir(etroit + 6, { signes: s2, tic: 306 })), 'Tu perds ici : N s');
});

// ---------------------------------------------------------------- (c) 3. sa cellule que tu pressais est morte
test('251 c, 3 : la cellule de son cœur tombe, son cœur passe à une autre : à qui elle était, et le geste ; au téléphone, la forme courte', () => {
  // (refondu, relecture du 27/12 (249 c) : à qui est la cellule, et où avancer ; formes d'avant : « sa cellule que tu pressais est morte, avance », et au téléphone « sa cellule est morte, avance », 44 signes au plus)
  const t = R.compteRetombe('cedee', 2, 0, 0, 3), court = R.compteRetombe('cedee', 2, 0, 0, 3, true);
  dit(t, 'Il redescend : la cellule d\'Azur que tu pressais est morte, avance vers son cœur', 'forme d\'avant : « Il redescend : la cellule pressée est tombée » : ni à qui, ni quoi faire'); dit(R.compteRetombe('cedee', 2), 'Retour à 0 : la cellule d\'Azur que tu pressais est morte, avance vers son cœur');
  dit(court, 'Il baisse : cellule d\'Azur morte, vise son cœur'); assert.ok(court.length <= 47, `${court.length}`); for (const c of ['bouge', 'coupe', 'mange', 'encore', 'tombe', 'force']) assert.equal(R.compteRetombe(c, 2, 3, 16, 3, true), R.compteRetombe(c, 2, 3, 16, 3), c);
  const p = { chute: true, compte: 3, pas: 6, texte: t }; dit(R.phrasePression(2, p), 'Cœur d\'Azur : 3/6. Il redescend : la cellule d\'Azur que tu pressais est morte, avance vers son cœur.'); dit(R.ligneChute(2, p), 'Le compte du cœur d\'Azur redescend : la cellule d\'Azur que tu pressais est morte, avance vers son cœur.');
});

// ---------------------------------------------------------------- (c) 4. un bras coupé d'Azur, et la ligne y mène
const C = o => ({ famille: FAMILLES.combat, etat: 0, nom: 0, part: 7, souche: 2, reste: true, lieu: -1, hausse: false, ...o });
test('251 c, 4 : « un reste d\'Azur » est « un bras coupé d\'Azur », partout où l\'écran nomme ces cellules sombres', () => {
  dit(ligneCause(C()), 'Usé contre un bras coupé d\'Azur : − 7 S', 'forme d\'avant : « Usé contre un reste d\'Azur »'); dit(phraseCause(C({ lieu: 0 }))[0].replace(/,.*:/, ' :'), 'Tes cellules s\'usent contre un bras coupé d\'Azur : 7 S de moins'); dit(ligneCause(C({ reste: false })), 'Usé contre Azur : − 7 S');
  dit(R.motArret({ cause: 'usure', org: 2, reste: true }), 'ce bras s\'use contre un bras coupé d\'Azur'); dit(R.motArretPasse({ cause: 'usure', org: 2, reste: true }), 'ce bras s\'usait contre un bras coupé d\'Azur');
  dit(R.etiquetteRupture(7, 2, true), 'Rompu ici : usé par un bras coupé d\'Azur'); dit(R.etiquetteRupture(7, 0, true), 'Rompu ici : usé par un bras coupé d\'une rivale');
  const Q = { n: 1, soi: true, miennes: 2, leurs: 0, souche: 2, reste: true }; dit(R.combat(Q), '2 cellules à toi s\'usent contre un bras coupé d\'Azur, la première tombe en moins de 6 s'); dit(R.combat({ ...Q, miennes: 1 }, true), 'Ta cellule contre un bras coupé : 6 s');
  dit(R.phraseReste(2, true), 'Bras coupé d\'Azur : il use encore ce qui le touche.', 'forme d\'avant : « Reste d\'Azur : coupé de son cœur, il use encore ce qui le touche. »'); dit(R.phraseReste(2, false), 'Bras coupé d\'Azur : plus rien ne le relie à son cœur.');
  dit(R.resteDe(2, 0, true), 'Bras coupé d\'Azur : il use encore ce qui le touche'); dit(R.resteDe(2, 0, false), 'Bras coupé d\'Azur'); dit(R.resteDe(2, 6, false), 'Bras coupé d\'Azur : il tombe en moins de 36 s'); dit(R.resteCourt(2, true), 'Bras coupé d\'Azur : il use encore');
  dit(TS.LEGENDE_SIGNES.find(s => s.cle === 'grise').dit, 'un bras d\'une rivale, coupé de son cœur.', 'forme d\'avant : « un reste d\'une rivale, coupé de son cœur. »');
  // les restes au sol, eux, sont de la matière à manger : ils gardent leur nom
  assert.match(net(ligneCause(C({ famille: FAMILLES.sol, reste: false }))), /restes au sol/);
});
/** Deux tiers de pouls au contact à droite, la cellule (59, 53) la plus usée ; Azur en face, vive ou grise. */
function usure(gris, { contact = (x, y) => (x === 59 ? (y === 53 ? 1 : F.CONTACT_SANS_PERTE) : 0) } = {}) {
  const corps = [...goutte(52, 52, 40), [59, 52], [59, 53]], elle = [[60, 51], [60, 52], [60, 53], [60, 54]], lecteur = F.creerLecteur(), r = creerRessenti(); let v = null;
  const t = (tic, o = {}) => { v = vueDe(lecteur, pouls({ corps, etrangers: elle.map(([x, y]) => [x, y, 2]), j2: { ...codeAzur(corps.length, elle.length), contact: (x, y) => contact(x, y, tic) }, ...o }), tic); if (gris) griser(v, elle); r.trame(v); };
  t(1); t(59); t(119); for (const k of [139, 159]) t(k); t(179, { combat: 7 }); return { r, v, cause: r.modele.gain.cause };
}
test('251 c, 4 : la cause sait quelle cellule à toi s\'use le plus, et ce qui l\'use : sa voisine, grise si c\'est un bras coupé', async () => {
  const { lieuUsure } = await import('../src/interface/lieu-usure.js');
  for (const gris of [true, false]) {
    const { v, cause } = usure(gris); assert.equal(cause.famille, FAMILLES.combat); assert.equal(cause.reste, gris); const q = lieuUsure(v, cause); assert.deepEqual([q.org, q.x], [2, 60]); assert.ok(Math.abs(q.y - 53) <= 1, `${q.y}`);
  }
  // cette cellule est tombée depuis : la plus proche qui s'use encore ; plus rien ne s'use : l'endroit, et personne
  const { v, cause } = usure(true), i = 53 * W + 59; v.proprio[i] = 0; v.contact[i] = 0; v.contact[52 * W + 59] = 2; { const q = lieuUsure(v, cause); assert.deepEqual([q.org, q.x], [2, 60]); assert.ok(Math.abs(q.y - 52) <= 1); }
  v.contact.fill(0); { const q = lieuUsure(v, cause); assert.deepEqual([q.org, q.x, q.y], [0, 59, 53]); } assert.equal(lieuUsure(v, null), null);
  // une cellule vive et une sombre la touchent : celle que la ligne nomme
  for (const reste of [true, false]) { const w = usure(false), q = [[60, 52], [60, 53], [60, 54]]; griser(w.v, [[60, 53], [60, 54]]); w.v.contact.fill(0); w.v.contact[53 * W + 59] = 1; const u = lieuUsure(w.v, { ...w.cause, reste }); assert.ok(q.some(([x, y]) => x === u.x && y === u.y)); assert.equal(u.y === 52, !reste, `${reste} : ${u.y}`); }
  // la plus usée à ce pouls ; à égalité, celle qui tombe le plus tôt
  const face = (a, b) => (x, y) => (x === 59 ? (y === 52 ? a : b) : 0), rang = o => usure(true, o).cause.ou; assert.equal(rang({ contact: face(5, 1) }), 53 * W + 59); assert.equal(rang({ contact: face(1, 5) }), 52 * W + 59); assert.equal(rang({ contact: (x, y, tic) => (tic < 179 && y === 53 ? 0 : face(5, 1)(x, y)) }), 52 * W + 59, 'usée trois fois, l\'autre une'); assert.equal(rang({ contact: (x, y, tic) => (tic < 179 && y === 52 ? 0 : face(1, 5)(x, y)) }), 53 * W + 59, 'et dans l\'autre sens');
  assert.equal(lieuUsure(v, { ...cause, famille: FAMILLES.maigre }), null, 'une autre cause n\'a pas de lieu à elle');
});
function ecran({ l = 823, h = 707, cx = 52, cy = 52, zoom = 1, q = { org: 2, x: 60, y: 53 }, couverte = () => false } = {}) {
  const { v } = usure(true), camera = creerCamera({ largeur: W, hauteur: W, j2: true }), soumis = []; redimensionner(camera, l, h); poserBoite(camera, { cx: 52, cy: 52, rayon: 50 }); camera.cx = cx; camera.cy = cy; camera.echelle *= zoom; camera.cible = null;
  const ctl = creerControle({ camera, notions: ['appel', 'morsure'], soumettre: c => soumis.push(c), montrerUsure: () => q, couverte }); ctl.trame(v); return { v, camera, ctl, soumis };
}
test('251 c, 4 : le geste : la vue y va si l\'endroit est hors de l\'écran, et la feuille de ce qui t\'use s\'ouvre là ; aucun ordre ne part', () => {
  const a = ecran(); assert.equal(a.ctl.bouton('usure'), true); const f = a.ctl.etat().feuille; assert.deepEqual([f.genre, f.org, f.x, f.y], ['rivale', 2, 60, 53]); assert.equal(a.camera.cible, null, 'à l\'écran : la vue ne bouge pas'); assert.deepEqual(a.soumis, []);
  const b = ecran({ cx: 20, cy: 80, zoom: 4 }); assert.equal(b.ctl.bouton('usure'), true); assert.deepEqual([b.camera.cible.cx, b.camera.cible.echelle], [60.5, b.camera.echelle]); assert.equal(b.ctl.etat().feuille.org, 2);
  { const p = ecran({ couverte: () => true }); assert.equal(p.ctl.bouton('usure'), true); assert.equal(p.camera.cible?.cx, 60.5, 'à l\'écran, mais sous un panneau'); }
  // plus personne : la vue y va, sans feuille ; plus de cause : le geste ne fait rien
  const c = ecran({ cx: 20, cy: 80, zoom: 4, q: { org: 0, x: 59, y: 53 } }); c.ctl.bouton('bilan'); assert.equal(c.ctl.bouton('usure'), true); assert.equal(c.ctl.etat().feuille, null); assert.equal(c.camera.cible.cx, 59.5);
  const d = ecran({ q: null }); d.ctl.bouton('bilan'); assert.equal(d.ctl.bouton('usure'), false); assert.equal(d.ctl.etat().feuille.genre, 'bilan');
  assert.match(readFileSync(new URL('../src/jeu/principal.js', import.meta.url), 'utf8'), /montrerUsure: v => lieuUsure\(v, ressenti\.modele\.gain\.cause\)/);
});
test('251 c, 4 : la ligne se touche, aux trois tailles, et seulement quand elle dit une usure ; ailleurs, elle ouvre le détail du gain, comme avant', () => {
  for (const [l, h] of TAILLES) for (const [famille, geste] of [[FAMILLES.combat, 'usure'], [FAMILLES.maigre, 'bilan']]) {
    const v = vueDe(F.creerLecteur(), pouls({ tresor: 7 }), 299), camera = creerCamera({ largeur: v.W, hauteur: v.H, j2: true }), faits = [], controle = { bouton: g => { faits.push(g); return true; }, etat: () => ({ jalons: [] }) };
    const doc = creerDocument(), hud = creerHud({ document: doc, racine: doc.body, controle }), D = { u1: true, notions: ['morsure'], barre: casesBarre(['morsure']) }, d = disposition(l, h, { j2: true, ...D }), cause = C({ famille }), texte = famille === FAMILLES.combat ? ligneCause(cause) : 'Des cellules maigrissent : − 4 S';
    hud.disposer(l, h, D); hud.image(modeleHud({ vue: v, etat: { jalons: [] }, camera, disposition: d, notions: ['morsure'], gain: { texte, ton: 'perte', cause, tresor: 0, feuille: null, version: 1 } }));
    const e = role(hud.racine, l === 390 ? 'gain' : 'economie-cause'); assert.equal(e.hidden === true, false, `${l}`); assert.equal(net(e.textContent), net(texte)); let arrets = 0; e.declencher('click', { stopPropagation() { arrets++; } }); assert.equal(arrets, geste === 'usure' && l !== 390 ? 1 : 0, 'le clic d\'une usure ne monte pas au panneau, qui ouvrirait le détail'); if (geste === 'usure' || l === 390) assert.deepEqual(faits, [geste], `${l}, ${geste}`); else { assert.deepEqual(faits, [], 'le clic monte au panneau'); role(hud.racine, 'economie').declencher('click'); assert.deepEqual(faits, [geste]); }
    assert.equal(e.getAttribute('data-touche'), geste === 'usure' ? '1' : '0'); assert.equal(net(e.getAttribute('aria-label')), geste === 'usure' ? `${net(texte)}. Montrer où` : '', `${l} : ce que lit un lecteur d'écran`);
  }
});

// ---------------------------------------------------------------- (c) 5. « Un flocon caché »
test('251 c, 5 : la première fois d\'une tache jaune : « Un flocon caché », et quoi faire ; une seule fois', () => {
  const DIT = 'Un flocon caché. Pose un Appel ici pour le voir.', q = repas({ mange: [] }), rang = SIGNES_DITS.indexOf('odeur'), o = q.signes.premiers[rang]; assert.ok(o); dit(q.signes.phraseDuSigne(o), DIT, 'forme d\'avant : « Tache moyenne : l\'odeur d\'un flocon que tu ne vois pas encore. Pose un Appel ici pour le voir. »');
  const P = creerPremieres({ vus: ((1 << SIGNES_DITS.length) - 1) & ~(1 << rang) }); for (let t = 0; t <= 40; t++) P.trame(300 + t, 30 + t / 10, q.signes, true); assert.deepEqual([net(P.bulle()?.titre), net(P.bulle()?.texte)], ['Un flocon caché', 'Pose un Appel ici pour le voir.']);   // (refondu, T2b-20, décision 254 b, 7) forme d'avant : le titre « Tache jaune floue » et DIT tout entier dessous ; le titre dit maintenant la première phrase
  const vus = creerPremieres({ vus: (1 << SIGNES_DITS.length) - 1 }); for (let t = 0; t <= 40; t++) vus.trame(300 + t, 30 + t / 10, q.signes, true); assert.equal(vus.bulle(), null);
});
