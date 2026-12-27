// Lot T2b-12, point 4 (docs/v2/s1/lot-t2b-12.md), vu sur la vraie page : après une Poussée, « Trésor plein : dépense-le » restait à côté de « Trésor baisse à 9 / 15 S ». L'alerte lisait le compte du dernier
// pouls (champ 49), la ligne du Trésor la trame. Deux lignes du même panneau ne se contredisent jamais : l'alerte lit ce que la ligne écrit.
import test from 'node:test';
import assert from 'node:assert/strict';
import { creerHud, modeleHud, disposition, STYLE } from '../src/interface/hud.js';
import { creerCamera, redimensionner, poserBoite } from '../src/interface/camera.js';
import { BP_PLEIN } from '../src/logique/trame-format.js';
import { descriptionEveil } from './aides/eveil-trame.mjs';
import { vueDe } from './aides/viser-163.mjs';
import { CORPS } from './aides/ordres-s2c1.mjs';
import { creerDocument, role } from './aides/dom.mjs';
import * as F from '../src/interface/lecteur-trame.js';
import { creerRessenti } from '../src/interface/ressenti.js';
import { corpsSur, GISEMENTS, jouer, net, pouls, vueDe as vueDuPouls } from './aides/gain-194.mjs';
import { ligneTresor, SENS_TRESOR } from '../src/interface/textes/gain.js';
import { relever, decrireManques } from './aides/lexique.mjs';
import { juger } from '../tools/sondes/juger-194.mjs';

const E = await import('../tools/sondes/panneau-t2b12.mjs');
function economie(tresor, pouls, sens = 0, repu = 0) {
  const d = disposition(823, 707, { j2: true, u1: true }), camera = creerCamera({ largeur: 104, hauteur: 104, j2: true }); redimensionner(camera, 823, 707, d.marges); poserBoite(camera, { cx: 52, cy: 52, rayon: 50 });
  const vue = vueDe(descriptionEveil({ corps: CORPS, epingles: [{ numero: 3, x: 60, y: 40, t0: 100 }], jetons: { libres: 1 }, coeurs: [{ x: 52, y: 52, tresor: [tresor, 0, 0], plafond: [15, 0, 0], repu: repu }], gisements: [], taches: [], tic: 300 })); vue.budget[BP_PLEIN] = pouls;
  return modeleHud({ vue, etat: { jalons: [] }, camera, disposition: d, notions: ['poussee', 'deplacerCoeur'], gain: { tresor: sens, texte: '', ton: 'etat' } }).bandeau.economie;
}

test('T2b-12, 4 : « Trésor plein : dépense-le » ne se dit qu\'à côté d\'un Trésor écrit plein, à la trame même ; et toujours depuis deux pouls', () => {
  const nu = t => t.replaceAll('\u00a0', ' ');
  for (const [tresor, pouls, sens, dit, ligne] of [[15, 3, 0, true, 'Trésor 15 / 15 S'], [14.6, 2, 0, true, 'Trésor 15 / 15 S'], [15, 1, 0, false, 'Trésor 15 / 15 S'], [14.4, 3, 2, false, 'Trésor baisse à 14 / 15 S'], [9, 5, 2, false, 'Trésor baisse à 9 / 15 S'], [4, 5, 0, false, 'Trésor 4 / 15 S']]) {
    const e = economie(tresor, pouls, sens); assert.equal(nu(e.tresor), ligne); assert.equal(e.plein !== null, dit, `${ligne}, plein depuis ${pouls} pouls : ${e.plein}`);
  }
});

// une trame seulement, celle où la Poussée se paie : la règle lit le Trésor avant le paiement. Mais une pause posée là la gardait
// (refondu, décision 249 c, 5, T2b-19 ; forme d'avant : il se disait dès neuf dixièmes du plafond, et ne se disait pas dessous)
test('T2b-12, 4, et 249 c, 5 : « Cœur repu » n\'est à côté d\'aucun Trésor, plein ou non', () => {
  for (const tresor of [15, 14, 13.4, 4]) assert.equal(economie(tresor, 0, 0, 1).puces.repu, undefined, `Trésor à ${tresor} sur 15`);
});

test('T2b-12, 4 : une partie du Détour, un joueur qui suit l\'alerte et donne sa Poussée : à aucune trame elle ne contredit la ligne du Trésor', () => {
  // (tâche T2b-20, décision 257 ; forme d'avant : la graine 1. L'automate y touchait son propre corps, et ce toucher n'appelle plus : sa partie change, l'alerte n'y tient plus que 40 tics. À la graine 3, 165)
  const r = E.mesurer('detour+pousse', 3, null, 2000); assert.ok(r.poussees >= 1 && r.plein > 50, `témoin : ${JSON.stringify(r)}`); assert.equal(r.pleinSous, 0, `« Trésor plein » à côté d'un Trésor écrit moins plein : ${r.pleinSous} trames`);
});

// (relevé du point 4, docs/v2/s1/releves/t2b12-panneau.jsonl : une partie sur cinq) la cause de la baisse se choisit une fois par pouls, et « Flocon riche coupé de toi » restait jusqu'à onze secondes après que
// le bras y était revenu, le corps délié parti de la même colonne et « Reste relié » écrit à côté
test('T2b-12, 4 : « coupé de toi », « perdu », « vide » et « Fragment coupé de toi » s\'en vont à la trame où ce n\'est plus vrai, du panneau et de sa feuille ; tant que c\'est vrai, ils restent', () => {
  const D = pouls({ flocons: { 0: 14, 1: 9 }, corps: corpsSur([1]) }), trou = corpsSur([1]).filter(([x]) => x < 66 || x > 70), sec = GISEMENTS.map(g => (g.numero === 1 ? { ...g, reste: 0.3 } : { ...g }));
  for (const [apres, dit, faux] of [
    [{ flocons: { 0: 14 }, corps: trou }, 'Flocon riche coupé de toi : − 9 S', { corps: corpsSur([1]) }],
    [{ flocons: { 0: 14 }, corps: corpsSur([]) }, 'Flocon riche perdu : − 9 S', { corps: corpsSur([1]) }],
    [{ flocons: { 0: 14 }, corps: corpsSur([]) }, 'Flocon riche perdu : − 9 S', { corps: trou }],   // le bras y est revenu, sans être relié : coupé, plus perdu
    [{ flocons: { 0: 14 }, gisements: sec }, 'Flocon riche vide : vises-en un autre', { gisements: GISEMENTS.map(g => ({ ...g })) }],
    [{ delie: 7, corps: trou }, 'Fragment coupé de toi : − 7 S', { corps: corpsSur([1]) }],
  ]) {
    const r = creerRessenti(), lecteur = F.creerLecteur(), p = { ...D, ...apres }, g = r.modele.gain; jouer([D, D, p], { r, lecteur }); assert.equal(net(g.texte), dit); const tete = g.feuille.vu.slice(0, 2), version = g.version;
    r.trame(vueDuPouls(lecteur, p, 190)); assert.equal(net(g.texte), dit, 'encore vrai'); assert.equal(g.version, version);
    r.trame(vueDuPouls(lecteur, { ...p, ...faux }, 200)); assert.ok(!/coupé|perdu|vide/.test(g.texte), `${dit}, dit encore quand ce n'est plus vrai : ${g.texte}`); assert.equal(g.ton, 'etat'); assert.equal(g.cause, null);
    assert.ok(!g.feuille.vu.some(t => tete.includes(t)), `sa feuille : ${g.feuille.vu}`); assert.notEqual(g.version, version, 'la page refait l\'image');
    r.trame(vueDuPouls(lecteur, { ...p, ...faux }, 210)); assert.equal(g.cause, null); assert.ok(g.feuille.pourquoi.length > 3, 'le reste de la feuille ne bouge pas');
  }
  // un fragment mort dans le pouls n'est pas recousu : ce qu'il a coûté reste dit
  const r = creerRessenti(), lecteur = F.creerLecteur(), p = { ...D, delie: 7, corps: trou }; jouer([D, D, p], { r, lecteur }); r.trame(vueDuPouls(lecteur, { ...p, corps: corpsSur([]) }, 200)); assert.equal(net(r.modele.gain.texte), 'Fragment coupé de toi : − 7 S');
});

// ---------------------------------------------------------------- décision 228 (e) : « Trésor 12 / 15 S : rien n'y arrive », à côté de « + 3 S par pouls »
// Treize réponses de lecteurs neufs la disent incompréhensible. Relevé d'avant (t2b12-tresor.jsonl) : sur 2 512 pouls, elle s'écrit 534 fois, et « reste à » à côté d'un gain, 414 fois.
test('228 (e) : un gain, et un Trésor qui ne bouge pas : la ligne dit où va le gain, comme la rangée du corps : au corps s\'il grandit ou épaissit, en sucre s\'il le garde ; sans gain, ou quand le bilan ne tranche pas, « reste à »', () => {
  const S = SENS_TRESOR, n = k => corpsSur([], k), dit = (o, q = {}) => jouer([pouls({ tresor: 6, ...q }), pouls({ tresor: 6, ...q, ...o })]).at(-1);
  for (const phi of [0.4, 0.7]) for (const [o, texte, sens] of [[{ corps: n(44) }, /grandit/, S.corps], [{ m: 1.2 }, /épaissit/, S.corps], [{}, /garde du sucre/, S.sucre], [{ corps: n(38) }, /garde du sucre/, S.sucre]]) {
    const d = dit({ phi, ...o }); assert.match(d.texte, texte); assert.equal(d.tresor, sens, `${d.texte}, φ du cœur ${phi}`);
    assert.equal(d.vu.some(t => t.startsWith('Rien n\'arrive à ton Trésor')), phi <= 0.6, 'la feuille, elle, ne dit « rien n\'arrive » que si le cœur n\'a jamais eu de quoi');
  }
  assert.equal(dit({ corps: n(44), flocons: { 0: 4 } }, { flocons: { 0: 4 } }).tresor, S.reste, 'pas de gain : rien à expliquer');
  // moins d'une demi-unité : l'écran écrit « ± 0 S par pouls », et ne dit pas où va un gain qu'il n'écrit pas
  const nul = { flocons: { 0: 4.3 } }, z = dit({ corps: n(44), ...nul }, nul); assert.match(z.texte, /grandit/); assert.equal(z.tresor, S.reste, '± 0 S : pas de gain écrit');
  assert.equal(dit({ corps: n(44), tresor: 7 }).tresor, S.monte); assert.equal(dit({ corps: n(44), tresor: 4 }).tresor, S.baisse);
  // un second cœur prend le gain : il ne va ni au corps, ni en sucre
  const coeurs = t => [{ x: 52, y: 52, tresor: [6, 0, 0], plafond: [15, 0, 0] }, { x: 54, y: 52, tresor: [t, 0, 0], plafond: [15, 0, 0] }], deux = (t, k) => jouer([pouls({ coeurs: coeurs(0) }), pouls({ coeurs: coeurs(t), corps: n(k) })]).at(-1).tresor;
  assert.equal(deux(8, 44), S.reste); assert.equal(deux(2, 44), S.corps, 'il n\'en prend qu\'un peu');
  // le scalpel vient d'ôter des cellules, le bilan ne le compte pas encore
  assert.equal(dit({ corps: n(44), evenements: [{ type: 'intervention', a1: 1, a2: 4, a3: 0 }] }).tresor, S.reste);
});

// (vu au juge : Premier contact 1, tic 239, « Ton corps garde du sucre » quand le livre comptait 6,4 S de tissu et 2,5 S de sucre) le tissu se lit en biomasse, et une unité de biomasse vaut 1,5 S (parametres.js)
test('228 (e) : le tissu et le sucre se comparent en S : quarante cellules qui prennent 0,09 de biomasse chacune ont pris 5,4 S sur 10, plus que le sucre gardé', async () => {
  const { parametres } = await import('../src/logique/parametres.js'), G = await import('../src/interface/gain.js'); assert.equal(G.TISSU_S, parametres().composition[0]);
  const d = m => jouer([pouls({ tresor: 6 }), pouls({ tresor: 6, m })]).at(-1); assert.equal(d(1.09).texte, 'Ton corps épaissit'); assert.equal(d(1.09).tresor, SENS_TRESOR.corps); assert.equal(d(1.07).texte, 'Ton corps garde du sucre'); assert.equal(d(1.07).tresor, SENS_TRESOR.sucre);
});

test('228 (e) : les mots : « Trésor 12 / 15 S : le gain va au corps », « le corps garde le sucre » ; au téléphone, à côté des trois pastilles, « Trésor 12 / 15 S », et la rangée du corps dessous', () => {
  const S = SENS_TRESOR, t = (sens, etroit) => net(ligneTresor('12 / 15 S', sens, etroit));
  assert.equal(t(S.corps), 'Trésor 12 / 15 S : le gain va au corps'); assert.equal(t(S.sucre), 'Trésor 12 / 15 S : le corps garde le sucre'); for (const k of [S.corps, S.sucre]) { assert.equal(t(k, true), 'Trésor 12 / 15 S', '(refondu, décision 249 c, 2, T2b-19) forme d\'avant : « reste à 12 / 15 S »'); const m = relever(t(k)); assert.deepEqual(m, [], decrireManques(t(k), m)); }
  for (const k of Object.values(S)) assert.doesNotMatch(t(k), /rien n'y arrive/);
  for (const sens of [S.corps, S.sucre]) assert.equal(economie(9, 0, sens).sens, sens);
});

// (la vraie page, 390 × 844, le Détour) à côté des trois pastilles, la place du Trésor tient 105 px de mots ; dessous, une ligne libre de 196 px, où s'écrit quand un Appel se libère
test('228 (e) : au téléphone, où va le gain s\'écrit sur sa ligne, sous « Trésor 12 / 15 S » et ses pastilles ; le temps avant un Appel libre passe devant ; en paysage, le panneau le dit déjà', () => {
  const S = SENS_TRESOR, gain = sens => ({ texte: '', ton: 'etat', cause: null, tresor: sens, feuille: null, version: 1 });
  const ecran = ([l, h], jetons = { libres: 1 }) => {
    const doc = creerDocument(), hud = creerHud({ document: doc, racine: doc.body, controle: { bouton: () => true, etat: () => ({}) } }), d = disposition(l, h, { j2: true, u1: true }), camera = creerCamera({ largeur: 104, hauteur: 104, j2: true }); hud.disposer(l, h, { u1: true, j2: true });
    const vue = vueDe(descriptionEveil({ corps: CORPS, epingles: [], jetons, coeurs: [{ x: 52, y: 52, tresor: [12, 0, 0], plafond: [15, 0, 0] }], gisements: [], taches: [], tic: 300 }));
    return sens => { hud.image(modeleHud({ vue, etat: { jalons: [] }, camera, disposition: d, notions: ['appel'], gain: gain(sens) })); const e = role(hud.racine, 'tresor-gain'); return [net(role(hud.racine, 'tresor-texte').textContent), e === null || e.hidden || role(hud.racine, 'tresor').hidden ? null : net(e.textContent)]; };
  };
  const tel = ecran([390, 844]); assert.deepEqual(tel(S.corps), ['Trésor 12 / 15 S', 'le gain va au corps']); assert.deepEqual(tel(S.sucre), ['Trésor 12 / 15 S', 'le corps garde le sucre']); for (const s of [0, S.monte, S.baisse, S.reste]) assert.equal(tel(s)[1], null, `sens ${s}`);
  assert.match(STYLE, /\.hud \.tresor\[data-sens="1"\] \{[^}]*white-space: nowrap/, 'jamais à la ligne');
  assert.equal(ecran([390, 844], { libres: 0, verrous: [{ fin: 340 }] })(S.corps)[1], null, 'sa ligne dit quand un Appel se libère'); assert.equal(ecran([823, 707])(S.corps)[1], null);
});

test('228 (e) : une seule lecture du Trésor : ce que la ligne écrit, sa jauge, « Trésor plein : dépense-le » et le sens que dit le gain disent « plein » à la même trame', () => {
  for (const [tresor, plein] of [[15, true], [14.5, true], [14.49, false], [9, false]]) {
    const e = economie(tresor, 3); assert.equal(e.jauge >= 1000, plein, `${tresor}`); assert.equal(e.plein !== null, plein, `${tresor}`); assert.equal(net(e.tresor).startsWith('Trésor 15 /'), plein);
    assert.equal(jouer([pouls({ tresor }), pouls({ tresor, corps: corpsSur([], 44) })]).at(-1).tresor === 0, plein, `${tresor} : plein, le gain ne dit rien du Trésor`);
  }
});

test('228 (e) : dans deux parties, l\'une d\'un joueur qui attend, l\'autre d\'un joueur qui agit, ce que la ligne dit du gain est vrai au livre du monde', async () => {
  for (const [quoi, o] of [['attendre', {}], ['assaut', { pousser: true }]]) { const J = await juger(quoi, 1, { fin: 2400, ...o }); assert.ok(J.corps >= 5, `témoin : ${quoi}, ${J.corps} et ${J.sucre}`); assert.equal(J.tresorsJustes, J.tresors, J.ecarts.filter(t => /Trésor/.test(t)).join(' | ')); }
});
