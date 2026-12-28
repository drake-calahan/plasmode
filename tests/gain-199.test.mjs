// Décision 199 (a) du J3 (cahier, § 0.81) : la ligne du gain ne se trompe plus au pire moment. Le septième joueur neuf (docs/v2/s1/neuf-s1-1-g.md, défauts 2, 3 et 14) a lu « Des cellules
// maigrissent : − 2 S » quand Azur venait de lui prendre 10 S, un vert « te nourrit : + 4 S » quand son gain tombait de + 12 à + 6, et « Ton corps dépense plus qu'il ne gagne » à côté
// d'un + 3. Sa partie se rejoue ici ; le livre du monde (tools/sondes/gain-194.mjs) juge chaque pouls (tools/sondes/juger-194.mjs). Mutations : tools/sondes/mutations-t2b3a.mjs, T.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as F from '../src/interface/lecteur-trame.js';
import { creerRessenti, direRessenti } from '../src/interface/ressenti.js';
import { avecAnnonces, creerCarnet, DUREE_LIGNE } from '../src/interface/carnet.js';
import { phraseFaim } from '../src/interface/textes/eveil.js';
import { feuilleDe } from '../src/interface/hud.js';
import { scene } from '../src/interface/lentilles.js';
import { creerCamera, redimensionner, poserBoite } from '../src/interface/camera.js';
import { juger, tombe } from '../tools/sondes/juger-194.mjs';
import { corpsSur, GISEMENTS, jouer, net, pouls } from './aides/gain-194.mjs';
import { trameEveil, goutte } from './aides/eveil-trame.mjs';
import { relever, decrireManques } from './aides/lexique.mjs';

const m = (maigre, o = {}) => pouls({ maigre, ...o }), dits = P => jouer(P).map(d => (d.ton === 'etat' ? '' : d.texte)), G = (n, o) => GISEMENTS.map(g => (g.numero === n ? { ...g, ...o } : { ...g }));
const COUPE = 'Une rivale t\'a coupé : − 10 S';

test('199 (a) : la partie 42 du septième joueur neuf — « Azur t\'a coupé » à 8:06 et à 7:00, le flocon vide à 7:30, et chaque chute nomme la perte la plus lourde du livre', async () => {
  const { ecarts, phrases, ...J } = await juger('neuf-g', 42); assert.deepEqual(ecarts, []);
  assert.ok(J.pertes >= 6 && J.nommeesUn === J.pertes, JSON.stringify(J)); assert.ok(J.grosses >= 3 && J.grossesNommees === J.grosses, JSON.stringify(J)); assert.deepEqual([J.coupures, J.coupuresNommees, J.vertes], [2, 2, 0]);
  // (refondu, décision 249 c, T2b-19 ; forme d'avant : « Flocon de départ … : − 9 S »)
  // (réuni avec T3-3, décision 245 b : son nom est sa place dans la boîte ; forme d'avant : « Flocon sous ton cœur vide »)
  assert.equal(phrases.filter(t => /^Azur t'a coupé : − 10 S$/.test(t)).length, 1, phrases.join(' | ')); assert.ok(phrases.some(t => /^Flocon de gauche vide : vises-en un autre$/.test(t)), phrases.join(' | '));   // (T2b-2) forme d'avant : « tout à gauche » ; celui du centre est « du milieu »
});

test('199 (a, 1) : une cause nouvelle prend la place de celle qui est écrite dès qu\'elle pèse plus qu\'elle ; plus légère, elle attend deux pouls', () => {
  const C = 'Des cellules maigrissent : − 5 S', plus = pouls({ maigre: 6, coupe: 9 });
  assert.deepEqual(dits([m(1), m(1), m(6), plus]), ['', '', C, 'Ta coupe : − 9 S'], 'plus lourde : tout de suite (forme d\'avant : jetée, puis oubliée)');
  assert.deepEqual(dits([m(1), m(1), m(6), pouls({ maigre: 6, coupe: 4 }), pouls({ maigre: 6, coupe: 9 })]), ['', '', C, C, 'Ta coupe : − 9 S'], 'plus légère : elle attend');
  // la faim écrite, 15 S, repasse à 4 quand ta coupe prend 8 S : le chiffre remonte, et 8 ne prennent pas la place de 15
  assert.deepEqual(dits([m(1), m(1), m(16), m(5, { coupe: 8 })]).slice(2), ['Des cellules maigrissent : − 15 S', 'Des cellules maigrissent : − 15 S']);
  // la même, plus lourde ou plus légère, dit sa part de maintenant
  assert.equal(dits([m(1), m(1), m(6), m(14)]).at(-1), 'Des cellules maigrissent : − 13 S');
});

test('199 (a, 1) : ce que fait une rivale, le scalpel ou la lampe prend toujours la place, même plus léger que la cause écrite', () => {
  const lourd = m(16), base = [m(1), m(1), lourd], ecrit = 'Des cellules maigrissent : − 15 S';
  for (const [o, dit] of [[{ coupeElle: 10 }, COUPE], [{ combat: 6 }, 'Usé au contact : − 6 S'], [{ scalpel: 8 }, 'Le scalpel t\'a pris : − 8 S'], [{ lampe: 8 }, 'Brûlé par la lampe : − 8 S']]) assert.deepEqual(dits([...base, m(16, o)]), ['', '', ecrit, dit]);
  assert.equal(dits([...base, m(16, { coupe: 8 })]).at(-1), ecrit, 'ta coupe à toi attend');
});

test('199 (a, 2) : la baisse se juge sur le pouls d\'avant et sur celui d\'avant encore, la plus forte des deux', () => {
  // + 4, + 10, + 4 : rien n'a changé en deux pouls, et le joueur a vu tomber son chiffre de 6
  const bas = m(7), haut = m(1); assert.deepEqual(dits([bas, bas, haut, bas]), ['', '', '', 'Des cellules maigrissent : − 6 S']);
  // + 10, + 8, + 6 : 2 S, puis 2 S ; la chute est de 4, comme avant
  assert.equal(dits([m(1), m(1), m(3), m(5)]).at(-1), 'Des cellules maigrissent : − 4 S');
  // deux pertes différentes : la plus lourde depuis le pouls où la chute est la plus forte
  assert.equal(dits([m(1), m(1), m(3), pouls({ maigre: 3, coupe: 5 })]).at(-1), 'Ta coupe : − 5 S'); assert.equal(dits([m(1), m(7), m(1), pouls({ maigre: 1, coupe: 7 })]).at(-1), 'Ta coupe : − 7 S');
  // + 15, + 18, + 12 : la chute est plus forte depuis le pouls d'avant, où c'est le flocon ; depuis celui d'avant encore, ce serait le sol
  const sol = pouls({ sol: 5 }); assert.equal(dits([sol, sol, pouls({ flocons: { 0: 22 } }), pouls({ flocons: { 0: 16 } })]).at(-1), 'Flocon sous ton cœur donne moins : − 6 S', '(249 c) forme d\'avant : « Flocon de départ »');
});

test('199 (a, 4) : un tiers du gain, ou son signe, a sa cause même sous 3 S ; ni un S de moins sur dix, ni un arrondi', () => {
  const g = (s, maigre) => pouls({ flocons: { 0: s + 4 }, maigre });   // gain s à maigre 1
  assert.equal(dits([g(5, 1), g(5, 1), g(5, 3)]).at(-1), 'Des cellules maigrissent : − 2 S', '+ 5 → + 3'); assert.equal(dits([g(8, 1), g(8, 1), g(8, 3)]).at(-1), '', '+ 8 → + 6');
  assert.equal(dits([g(0, 1), g(0, 1), g(0, 2)]).at(-1), 'Des cellules maigrissent : − 1 S', '± 0 → − 1 : il a perdu son signe'); assert.equal(dits([g(-3, 1), g(-3, 1), g(-3, 3)]).at(-1), '', '− 3 → − 5 : ni un tiers, ni 3 S');
  assert.equal(dits([g(1, 1), g(1, 1), g(1.4, 1), g(0.8, 1.3)]).at(-1), '', 'aucune perte d\'un demi-S : pas de phrase');
  for (const [a, b, oui] of [[12, 8, true], [12, 9, false], [6, 4, true], [7, 5, false], [3, 2, true], [1, 0, true], [0, -1, true], [2, -1, true], [-1, -2, false], [-1, -5, true], [5, 5, false], [5, 9, false], [20, 16, true]]) assert.equal(tombe(a, b), oui, `${a} → ${b}`);
});

test('199 (a, 2) : jamais de ligne verte à un pouls où le chiffre baisse, si peu que ce soit ; elle s\'efface, et ne revient pas', () => {
  const pose = { epingles: [{ numero: 7, x: 80, y: 52, type: 1, t0: 5 }] }, avant = pouls(pose), sur = (riche, o = {}) => pouls({ ...pose, flocons: { 0: 14, 1: riche }, corps: corpsSur([1]), ...o }), tons = P => jouer(P).map(d => d.ton);
  assert.deepEqual(tons([avant, avant, sur(8), sur(8)]), ['etat', 'etat', 'hausse', 'hausse'], 'le témoin');
  assert.deepEqual(tons([avant, avant, sur(8), sur(7)]), ['etat', 'etat', 'hausse', 'etat'], '+ 18 → + 17'); assert.deepEqual(tons([avant, avant, sur(8), sur(7), sur(12)]).at(-1), 'etat', 'ce flocon a dit son arrivée');
  // la partie 42 : + 6, + 12, + 6 ; le flocon de départ se vide au pouls où l'autre arrive
  const vide = jouer([avant, avant, sur(8), sur(8, { flocons: { 0: 5, 1: 8 }, gisements: G(0, { reste: 0 }) })]); assert.equal(vide.at(-1).ton, 'perte'); assert.equal(vide.at(-1).texte, 'Flocon sous ton cœur vide : vises-en un autre', '(249 c) forme d\'avant : « Flocon de départ vide : − 9 S »');
  // elle ne naît pas non plus sur une baisse : + 10, + 21, + 17, soit + 7 en deux pouls
  assert.equal(tons([avant, sur(0), sur(11, { flocons: { 0: 14, 1: 5 }, sol: 6 }), sur(9, { flocons: { 0: 14, 1: 9 } })]).at(-1) === 'hausse', false);
});

// ---------------------------------------------------------------- (a, 3) la faim du cœur

const CORPS = goutte(52, 52), vueFaim = (surplus, { libres = 1, tresor = 0, faim = 3, tic = 300 } = {}) => F.creerLecteur().lire(trameEveil({ corps: CORPS, tic, bilan: { S: { surplus } }, jetons: { libres }, coeurs: [{ x: 52, y: 52, tresor: [tresor, 0, 0], plafond: [60, 0, 0], faim }], s1: { echeances: [[4, 240, -1, 52, 52, Math.min(faim, 3)]] } }));
const DEPENSE = /dépense plus qu.il ne gagne/, APPEL = /Pose un Appel/;

test('199 (a, 3) : « Ton corps dépense plus qu\'il ne gagne » ne se dit que d\'un gain négatif ; sinon la phrase dit que le cœur a faim, ou qu\'il lui arrive peu de sucre ; et jamais « Pose un Appel » sans un Appel libre', () => {
  const dit = v => { const r = creerRessenti(); r.trame(v); return r.annonces().filter(a => a.cle === 'faim').map(a => net(a.texte)).join(' | '); }, feuille = v => feuilleDe(v, { genre: 'coeur', rang: 0, puces: [] }).pourquoi.map(net).join(' ');
  for (const lire of [dit, feuille]) {
    assert.match(lire(vueFaim(-3)), DEPENSE); assert.match(lire(vueFaim(-3)), APPEL); assert.match(lire(vueFaim(-3, { libres: 0 })), DEPENSE); assert.doesNotMatch(lire(vueFaim(-3, { libres: 0 })), APPEL);
    for (const libres of [0, 2]) { const t = lire(vueFaim(0, { libres })); assert.doesNotMatch(t, DEPENSE); assert.match(t, /^Ton cœur a faim : il ne reçoit rien\./); assert.equal(APPEL.test(t), libres > 0); }
    // un Trésor qui n'est pas vide : le cœur prend encore un peu, même quand le corps perd (forme d'avant : « ton cœur ne reçoit rien », faux au premier pouls une fois sur deux, jusqu'à 4 S pris)
    assert.match(lire(vueFaim(-3, { tresor: 9 })), /^Ton corps dépense plus qu.il ne gagne : peu de sucre arrive à ton cœur\. Pose un Appel vers un flocon\./); assert.match(lire(vueFaim(-3)), /ne gagne : ton cœur ne reçoit rien\./);
    // (décision 181 a) « a faim » se dit d'un Trésor vide seulement
    assert.match(lire(vueFaim(0.3, { tresor: 9 })), /^Peu de sucre arrive à ton cœur\. Pose un Appel vers un flocon\./);
  }
  for (const gain of [-2, 0]) for (const affame of [true, false]) for (const libres of [0, 1]) { const t = phraseFaim(-1, { gain, affame, libres }), q = relever(net(t)); assert.deepEqual(q, [], decrireManques(t, q)); }
});

test('199 (a, 3) : au cœur, l\'étiquette dit de même : « Ton cœur ne reçoit rien » d\'un Trésor vide, sinon « Peu de sucre arrive ici »', () => {
  const camera = creerCamera({ largeur: 104, hauteur: 104 }); redimensionner(camera, 823, 707); poserBoite(camera, { cx: 52, cy: 52, rayon: 50 });
  const mot = v => scene(v, { lentille: 0 }, camera).fleche?.texte;
  assert.equal(mot(vueFaim(-3)), 'Ton cœur ne reçoit rien'); assert.equal(mot(vueFaim(-3, { tresor: 9 })), 'Peu de sucre arrive ici'); assert.deepEqual(relever('Peu de sucre arrive ici'), []);
});

test('199 (a, 3) : dans une vraie partie, le livre du monde confirme ce que la phrase dit du cœur (vivres 1, à 7:36 : il prenait 2,8 S, « ton cœur ne reçoit rien »)', async () => {
  const { ecarts, ...J } = await juger('vivres', 1, { fin: 1500 }); assert.deepEqual(ecarts, []); assert.ok(J.faims >= 1 && J.faimsJustes === J.faims, JSON.stringify(J));
});

test('199 (a, 3) : au carnet, la phrase attend son tour derrière une autre ; elle ne se montre plus, et s\'efface, dès que ton gain n\'est plus celui qu\'elle dit (forme d\'avant : à + 3 S, deux pouls après)', () => {
  const partie = () => { const c = avecAnnonces(creerCarnet()), r = creerRessenti(); c.commencer?.(0); return { c, voir: (v, t) => { direRessenti(r, v, c, t); c.avancer(t); const l = c.ligne(); return l && l.cle === 'faim' ? net(l.texte) : ''; } }; };
  const a = partie(); assert.match(a.voir(vueFaim(-2, { tic: 300 }), 0), DEPENSE); assert.match(a.voir(vueFaim(-2, { tic: 330 }), 3), DEPENSE); assert.equal(a.voir(vueFaim(3, { tic: 360 }), 4), '', 'le gain remonte : elle s\'efface');
  const b = partie(); b.c.annoncer({ cle: 'rupture', texte: 'Un chemin est rompu.' }, 0); assert.equal(b.voir(vueFaim(-2, { tic: 300 }), 1), ''); assert.equal(b.voir(vueFaim(3, { tic: 360 }), DUREE_LIGNE + 1), '', 'périmée dans la file : jamais montrée');
  const d = partie(); d.c.annoncer({ cle: 'rupture', texte: 'Un chemin est rompu.' }, 0); d.voir(vueFaim(-2, { tic: 300 }), 1); assert.match(d.voir(vueFaim(-4, { tic: 360 }), DUREE_LIGNE + 1), DEPENSE, 'encore vraie : montrée à son tour');
  // l'Appel qu'elle demandait est posé : elle s'efface
  const e = partie(); assert.match(e.voir(vueFaim(-2, { tic: 300 }), 0), APPEL); assert.equal(e.voir(vueFaim(-2, { libres: 0, tic: 310 }), 1), '');
});
