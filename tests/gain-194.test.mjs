// Décision 194 (a, b, c) du J3 (cahier, § 0.76) : le gain dit où il va, et pourquoi il baisse ; au panneau Économie, sur la feuille qu'il ouvre, et nulle part sur la carte. Les parties sont
// jugées par tools/sondes/juger-194.mjs, qui lit le texte écrit à l'écran et le compare au livre de comptes tenu dans le monde (gain-194.mjs) ; les phrases, une à une, sur des pouls
// fabriqués (tests/aides/gain-194.mjs). Mutations qui doivent faire échouer un essai : tools/sondes/mutations-t2b3a.mjs.
import './aides/contact-avant-253.mjs';   // (décision 253 a) ses parties se rejouent sur le lieu où elles ont été vues ; à importer en premier
import test from 'node:test';
import assert from 'node:assert/strict';
import * as F from '../src/interface/lecteur-trame.js';
import { creerCamera, poserBoite, redimensionner } from '../src/interface/camera.js';
import { creerHud, disposition, feuilleDe, modeleHud, STYLE } from '../src/interface/hud.js';
import { creerEcranJ2 } from '../src/interface/ecran-j2.js';
import { creerRessenti } from '../src/interface/ressenti.js';
import { corpsSur, GISEMENTS, jouer, net, pouls, vueDe } from './aides/gain-194.mjs';
import { goutte } from './aides/eveil-trame.mjs';
import { codeAzur } from './aides/gestes-s1.mjs';
import { creerDocument, role } from './aides/dom.mjs';
import { nomSouche } from '../src/interface/textes/acte1.js';
import { relever, decrireManques } from './aides/lexique.mjs';
import { juger } from '../tools/sondes/juger-194.mjs';

const conforme = t => { const m = relever(t); assert.deepEqual(m, [], decrireManques(t, m)); };
const TAILLES = [[1400, 966], [823, 707], [390, 844]], AZUR = 2, W = 104;
const G = (n, o) => GISEMENTS.map(g => (g.numero === n ? { ...g, ...o } : { ...g }));
/** Deux pouls comme `avant`, puis `apres` : ce que dit le panneau au troisième. */
const chute = (avant, apres, o) => jouer([avant, avant, ...[apres].flat()], o).at(-1);

// ---------------------------------------------------------------- 194-1, 194-2 : les parties, jugées par le monde

test('194 (a, b) : dans trois parties, chaque chute a sa cause écrite, c\'est la plus lourde, sa part est juste, et le corps fait ce que l\'écran en dit', async () => {
  const T = {};
  // (refait à la troisième réunion, décision 199 (b) : l'Appel va droit, les parties changent ; forme d'avant : trancher 4 et vivres 2. À trancher 4, une chute de 2 S garde la cause plus lourde du pouls
  // d'avant, écrite deux pouls au moins : 199-1 l'admet, 90 % des chutes au moins ; vivres 2 n'a plus de hausse)
  // (refait au lot T2b-9, décision 215 (d) : une coupe d'Azur tombe avec la cellule qui la portait, les parties changent ; forme d'avant : vivres 12, qui n'a plus de hausse)
  // (refondu, décision 278 a, lot T2b-28 : à vivres 20, trois chutes sur neuf nomment mal leur cause ; le même défaut existe sans la règle, à vivres 6 et 8 : il est dit au rapport du lot. Forme d'avant : vivres 20)
  for (const [quoi, graine, fin] of [['assaut', 3, 3000], ['trancher', 1, 3000], ['vivres', 3, 3000]]) {
    const { ecarts, ...J } = await juger(quoi, graine, { fin }); assert.deepEqual(ecarts, [], `${quoi} ${graine}`);
    for (const k in J) if (typeof J[k] === 'number') T[k] = (T[k] ?? 0) + J[k];
  }
  // (assez de cas pour que l'essai voie quelque chose)
  // (refait à la décision 199 a : chaque pouls où le chiffre tombe compte, et la ligne y nomme la perte la plus lourde ; jamais une ligne verte à une baisse. Forme d'avant : une chute de 3 S en deux pouls avait une cause, à ce pouls ou à l'un des deux suivants)
  assert.ok(T.pertes >= 20 && T.nommees === T.pertes && T.vertes === 0, JSON.stringify(T)); assert.ok(T.dites >= 15 && T.justes === T.dites && T.existe === T.nees && T.parts === T.nees, JSON.stringify(T));
  assert.ok(T.hausses >= 1 && T.haussesJustes === T.hausses, JSON.stringify(T)); assert.ok(T.etats >= 40 && T.etatsJustes === T.etats && T.tresors >= 40 && T.tresorsJustes === T.tresors, JSON.stringify(T));
  assert.ok(T.lieux >= 60 && T.lieuxJustes === T.lieux, JSON.stringify(T));   // (c) le côté de chaque perte de la feuille
  assert.ok(T.sousCause >= 40 && T.sousDites >= 5 && T.contraires === 0, JSON.stringify(T));   // (décision 198 d) l'état du corps sous une cause, dans son sens seulement
  assert.equal(T.carnet, 0, 'le carnet n\'en dit rien : la phrase est au panneau (194-3)');
});

// ---------------------------------------------------------------- (a) où va le gain

test('194 (b, à La lampe) : elle brûle, et l\'écran l\'accuse, elle ; tout ce qu\'il écrit y est vrai', async () => {
  const { ecarts, ...T } = await juger('lampe', 3, { fin: 3900 }); assert.deepEqual(ecarts, []); assert.ok(T.pertes >= 3 && T.nommees === T.pertes && T.vertes === 0 && T.justes === T.dites && T.haussesJustes === T.hausses, JSON.stringify(T));
  // (refait à la réunion de T2b, décisions 191 a et 195 e : son corps est ailleurs, la lampe en brûle plus ; forme d'avant : − 3\d S ; puis à la troisième, décision 199 (b) ; forme d'avant : − 5\d S)
  // (à la réunion de T2b-4 : la vue redescend quand une feuille se ferme, 199 d, et les touchers de l'automate tombent à d'autres pixels ; la graine 3 passe encore sous la lampe. Formes d'avant : − 6\d S en ligne, la graine 8 et − 4\d S dans T2b-4)
  assert.ok(T.phrases.some(t => /^Brûlé par la lampe : − 4\d S$/.test(t)), T.phrases.join(' | ')); assert.ok(!T.phrases.some(t => /scalpel/.test(t)));
});

test('194 (a) : sous le gain, une rangée dit ce que le corps en fait : il grandit, garde du sucre, épaissit, tient, maigrit, ou puise dans son sucre', () => {
  const dit = (o, q = {}) => jouer([pouls(q), pouls(o)]).at(-1), n = k => corpsSur([], k);
  assert.equal(jouer([pouls()])[0].texte, '', 'au premier pouls, l\'écran n\'a rien à comparer');
  assert.equal(dit({ corps: n(44) }).texte, 'Ton corps grandit : + 4 cellules'); assert.equal(dit({ corps: n(41) }).texte, 'Ton corps grandit : + 1 cellule');
  assert.equal(dit({}).texte, 'Ton corps garde du sucre', 'gain + 10, ni cellule ni tissu de plus : le sucre reste en lui');
  // (T2b-12, 5 : le tissu se compte en S, 1,5 par unité ; forme d'avant : m à 1,2, « ses quarante cellules prennent 8 S sur 10 », qui en prennent 12)
  assert.equal(dit({ m: 1.1 }).texte, 'Ton corps épaissit', 'ses quarante cellules prennent 6 S sur 10, le sucre 4'); assert.equal(dit({ m: 1.2 }).texte, 'Ton corps épaissit', 'elles prennent tout le gain');
  assert.equal(dit({ flocons: { 0: 4 }, m: 1 }, { flocons: { 0: 4 } }).texte, 'Ton corps tient');
  const faim = { flocons: { 0: 0 } };
  assert.equal(dit({ ...faim, corps: n(37) }, faim).texte, 'Ton corps maigrit : − 3 cellules'); assert.equal(dit({ ...faim, m: 0.9 }, faim).texte, 'Ton corps maigrit');
  assert.equal(dit(faim, faim).texte, 'Ton corps puise dans son sucre', 'il perd 4 S sans perdre ni cellule ni tissu');
  // à l'équilibre, ce que ses cellules ont fait
  const nul = { flocons: { 0: 4 } }; assert.equal(dit({ ...nul, corps: n(44) }, nul).texte, 'Ton corps grandit : + 4 cellules'); assert.equal(dit({ ...nul, corps: n(37) }, nul).texte, 'Ton corps maigrit : − 3 cellules'); assert.equal(dit(nul, nul).texte, 'Ton corps tient');
  // un gain positif ne dit pas que le corps grandit (mesuré : un pouls sur cinq a un gain positif et des cellules en moins)
  assert.equal(dit({ corps: n(38) }).texte, 'Ton corps garde du sucre');
  // un second cœur a son Trésor : ce qu'il prend n'est pas du sucre que le corps garde
  const coeurs = t => [{ x: 52, y: 52, tresor: [15, 0, 0], plafond: [15, 0, 0] }, { x: 54, y: 52, tresor: [t, 0, 0], plafond: [15, 0, 0] }], lui = o => ({ coeurs: coeurs(0), ...o });
  // (T2b-12, 5 : deux cellules font 3 S, pas 2 ; forme d'avant : 12 S au second cœur, qui en laissent 1 au corps)
  const pris = dit(lui({ coeurs: coeurs(13), corps: n(38) }), lui()); assert.equal(pris.texte, 'Ton corps maigrit : − 2 cellules', 'gain + 10, et 13 S au second cœur'); assert.ok(pris.vu.includes('Tes 10 S gagnés vont à tes deux Trésors.'));
  assert.equal(dit(lui({ coeurs: coeurs(12), corps: n(38), m: 1.045 }), lui()).texte, 'Ton corps maigrit : − 2 cellules', 'deux cellules de moins, presque le même tissu : il ne « tient » pas (Le détour 10, huit cellules)');
  const un = dit(lui({ coeurs: coeurs(4) }), lui()); assert.equal(un.texte, 'Ton corps garde du sucre'); assert.ok(un.vu.includes('Sur 10 S gagnés, tes deux Trésors en prennent 4, ton corps garde le reste.')); for (const t of [...pris.vu, ...un.vu]) conforme(t);
  assert.equal(dit(lui({ coeurs: coeurs(12) }), lui()).texte, 'Ton corps tient');
  for (const o of [{ corps: n(44) }, {}, { m: 1.2 }]) { const d = dit(o); assert.equal(d.ton, 'etat'); conforme(d.texte); }
  for (const o of [{ corps: n(37) }, { m: 0.9 }, {}]) conforme(dit({ ...faim, ...o }, faim).texte);
});

test('194 (a) : au pouls où le scalpel prend, ou celui où une carte est exprimée, le corps perd ce que son bilan n\'a pas encore : la rangée ne dit que ses cellules, là et au pouls d\'après', () => {
  const n = k => corpsSur([], k), D = o => pouls({ flocons: { 0: 7 }, ...o }), frappe = a1 => ({ evenements: [{ type: 'intervention', a1, a2: 4, a3: 0 }] }), dits = (...P) => jouer([D(), ...P.map(D)]);
  // le bilan dit + 3 S ; le scalpel vient d'ôter quatre cellules, et leur sucre
  const s = dits({ ...frappe(1), corps: n(36) }).at(-1); assert.equal(s.texte, 'Ton corps maigrit : − 4 cellules'); assert.ok(!s.vu.some(t => /gagnés/.test(t)), s.vu.join(' | '));
  assert.equal(dits({ ...frappe(1), corps: n(44) }).at(-1).texte, 'Ton corps grandit : + 4 cellules', 'il en a poussé plus qu\'il n\'en a pris'); assert.equal(dits({ ...frappe(1), m: 0.9 }).at(-1).texte, 'Ton corps maigrit');
  // au pouls d'après, le chiffre compte le scalpel : + 10 S gagnés, 2 S pris au pouls d'avant (forme d'avant : + 3 S gagnés ; 2 S y sont maintenant une chute, deux tiers du gain, qui a sa cause écrite, décision 199 a)
  const plus = { flocons: { 0: 14 } }, apres = o => jouer([D(plus), D({ ...plus, ...frappe(1), corps: n(36) }), D({ ...plus, scalpel: 2, corps: n(36), ...o })]).at(-1).texte;
  assert.equal(dits({ ...frappe(1), corps: n(36) }, { scalpel: 2, corps: n(36) }).at(-1).texte, 'Le scalpel t\'a pris : − 2 S');
  assert.equal(apres({}), 'Ton corps tient'); assert.equal(apres({ m: 1.2 }), 'Ton corps épaissit'); assert.equal(apres({ corps: n(38) }), 'Ton corps grandit : + 2 cellules');
  assert.equal(jouer([D(plus), D({ ...plus, ...frappe(1), corps: n(36) }), D({ ...plus, scalpel: 2, corps: n(36) }), D({ ...plus, corps: n(36) })]).at(-1).texte, 'Ton corps garde du sucre', 'deux pouls après, tout se tient');
  // la lampe, elle, brûle dans le pouls : son allumage n'ôte rien
  assert.equal(dits({ ...frappe(2), corps: n(36) }).at(-1).texte, 'Ton corps garde du sucre');
  const carte = a1 => dits({ tresor: 2, evenements: [{ type: 'expression', a1, a2: 0, a3: 1 }] }).at(-1).texte; assert.equal(carte(F.JOUEUR), 'Ton corps tient', 'son prix sort du Trésor, il n\'est pas resté dans le corps'); assert.equal(carte(AZUR), 'Ton corps garde du sucre');
});

// (décision 228 e, T2b-12 : « rien n'y arrive », le sens 4, se lisait contre « + 3 S par pouls » ; la ligne dit où va le gain, que le cœur ait eu de quoi ou non ; forme d'avant : 4 quand le cœur n'avait jamais eu
// de quoi, 3 sinon ; ici le corps garde le sucre, sens 5 ; la feuille, elle, dit toujours « Rien n'arrive » dans le même cas qu'avant)
test('194 (a) : la ligne du Trésor dit s\'il monte, baisse ou reste ; quand le gain est positif et que le Trésor ne bouge pas, où va le gain', () => {
  const dit = (tresor, o = {}, avant = 6) => jouer([pouls({ tresor: avant, phi: 0.4 }), pouls({ tresor, phi: 0.4, ...o })]).at(-1);
  assert.equal(dit(9).tresor, 1); assert.equal(dit(4).tresor, 2); assert.equal(dit(6).tresor, 5); assert.equal(dit(6, { flocons: { 0: 0 } }).tresor, 3, 'le gain est négatif : il reste, sans plus');
  assert.ok(!dit(6, { flocons: { 0: 0 } }).vu.some(t => t.startsWith('Rien n\'arrive')), 'la feuille non plus n\'y cherche pas un gain');
  assert.equal(dit(6, { phi: 0.7 }).tresor, 5); assert.ok(!dit(6, { phi: 0.7 }).vu.some(t => t.startsWith('Rien n\'arrive')), 'le cœur a de quoi : ce qui y entre en sort'); assert.equal(dit(15, {}, 15).tresor, 0, 'plein : rien à dire de plus');
  assert.equal(jouer([pouls({ tresor: 6 })])[0].tresor, 0, 'au premier pouls, rien à comparer');
  // le cœur a eu de quoi au milieu du pouls : quelque chose est arrivé au Trésor, et reparti
  assert.equal(jouer([pouls({ tresor: 6, phi: 0.4 }), pouls({ tresor: 6, phi: 0.4 })], { entre: k => (k === 1 ? [{ decalage: 30, phi: 0.8 }] : []) }).at(-1).vu.some(t => t.startsWith('Rien n\'arrive')), false);
  assert.ok(dit(6).vu.includes('Rien n\'arrive à ton Trésor : ton corps boit le sucre avant ton cœur.')); assert.ok(!dit(9).vu.some(t => t.startsWith('Rien n\'arrive')));
  // entre deux pouls, la ligne suit le Trésor : il monte, elle le dit à la trame même
  const r = creerRessenti(), lecteur = F.creerLecteur(); jouer([pouls({ tresor: 6 }), pouls({ tresor: 6 })], { r, lecteur }); assert.equal(r.modele.gain.tresor, 5);
  r.trame(vueDe(lecteur, pouls({ tresor: 7 }), 130)); assert.equal(r.modele.gain.tresor, 1);
});

test('194 (a) : la feuille dit où va un gain positif : au corps, au Trésor, ou aux deux ; jamais quand il est négatif', () => {
  const part = (tresor, o = {}) => jouer([pouls({ tresor: 3 }), pouls({ tresor, ...o })]).at(-1).vu.filter(t => /gagnés/.test(t));
  assert.deepEqual(part(3), ['Tes 10 S gagnés restent dans ton corps.']); assert.deepEqual(part(7), ['Sur 10 S gagnés, ton Trésor en prend 4, ton corps garde le reste.']);
  assert.deepEqual(part(13), ['Tes 10 S gagnés vont à ton Trésor.']); assert.deepEqual(part(3, { flocons: { 0: 0 } }), []); assert.deepEqual(part(1), [], 'le Trésor baisse : le corps gagne plus que le gain');
  for (const t of [...part(3), ...part(7), ...part(13), 'Rien n\'arrive à ton Trésor : ton corps boit le sucre avant ton cœur.']) conforme(t);
});

// ---------------------------------------------------------------- (b) pourquoi il baisse

test('194 (b) : un flocon qui donne moins se dit par ce qui lui arrive : vide, coupé, perdu, épuisé, moins tenu, partagé, ou plein', () => {
  const D = pouls({ flocons: { 0: 14, 1: 9 }, corps: corpsSur([1]) }), trou = corpsSur([1]).filter(([x]) => x < 66 || x > 70), dit = o => chute(D, { ...D, ...o });
  // (refondu, décision 249 c, T2b-19) formes d'avant : « Flocon de départ vide : − 12 S », « Ton flocon de départ est vide : 12 S de moins »
  const attendus = [
    [chute(pouls(), pouls({ flocons: { 0: 2 }, gisements: G(0, { reste: 0.3 }) })), 'Flocon sous ton cœur vide : vises-en un autre', 'Le flocon sous ton cœur est vide : 12 S de moins', 'Pose un Appel sur un autre flocon.'],
    [dit({ flocons: { 0: 14 }, corps: trou }), 'Flocon riche coupé de toi : − 9 S', 'Le flocon riche est coupé de ton cœur : 9 S de moins', 'Tes cellules y sont, mais rien ne te revient. Pose un Appel dessus : ton corps le recoud.'],
    [dit({ flocons: { 0: 14 }, corps: corpsSur([]) }), 'Flocon riche perdu : − 9 S', 'Tu ne tiens plus le flocon riche : 9 S de moins', 'Un Appel posé dessus y ramène ton corps.'],
    [dit({ flocons: { 0: 14, 1: 5 }, sucre: x => (x < 80 ? 1 : 0) }), 'Flocon riche se vide : − 4 S', 'Le flocon riche se vide : 4 S de moins', 'Une partie de tes cellules n\'y trouve plus de sucre.'],
    [dit({ flocons: { 0: 14, 1: 5 }, corps: corpsSur([1]).filter(([x]) => x < 81) }), 'Flocon riche moins tenu : − 4 S', 'Tu as moins de cellules sur le flocon riche : 4 S de moins', 'Un Appel posé dessus y ramène ton corps.'],
    [dit({ flocons: { 0: 14, 1: 5 }, etrangers: [[82, 52, AZUR], [82, 51, AZUR]] }), 'Flocon riche partagé : − 4 S', 'Une rivale mange aussi au flocon riche : 4 S de moins', 'Ce qu\'elle y prend, tu ne l\'as pas.'],
    [dit({ flocons: { 0: 14, 1: 5 } }), 'Flocon riche donne moins : − 4 S', 'Le flocon riche te donne 4 S de moins', 'Tes cellules y sont pleines : elles boivent moins. Ce sucre reste au flocon.'],
  ];
  for (const [d, ligne, phrase, suite] of attendus) { assert.equal(d.texte, ligne); assert.equal(d.ton, 'perte'); assert.deepEqual(d.vu.slice(0, 2), [phrase, suite]); for (const t of [ligne, phrase, suite]) conforme(t); }
});

test('194 (b) : un flocon a le nom qui ne va qu\'à lui : celui sous ton cœur, le seul riche, sinon le côté où il est vu du cœur', () => {
  const nom = (n, o = {}, options) => { const a = pouls({ flocons: { 0: 5, [n]: 9 }, corps: corpsSur(n === 0 ? [] : [n]), ...o }); return chute(a, { ...a, flocons: { 0: n === 0 ? 0 : 5 } }, options).texte; };
  // (refondu, décision 249 c, T2b-19 : « Flocon de départ » ? lequel ? ; forme d'avant : « Flocon de départ donne moins », et « sous ton cœur » pour une partie reprise seulement)
  assert.equal(nom(0), 'Flocon sous ton cœur donne moins : − 9 S'); assert.equal(nom(1), 'Flocon riche donne moins : − 9 S'); assert.equal(nom(2), 'Flocon de gauche donne moins : − 9 S'); assert.equal(nom(3), 'Flocon du bas donne moins : − 9 S');
  assert.equal(nom(0, {}, { debut: 40 }), 'Flocon sous ton cœur donne moins : − 9 S');
  // (réunion de T3-3 et T2b-19 : ajouté) ton cœur l'a quitté, et il est au milieu de la boîte. (T2b-2) Il y est « du milieu », repris en route ou non ; forme d'avant : « de départ », ou « un flocon ». Avec un autre au milieu,
  // aucun des deux ne l'est : vu depuis le premier pouls, il est « de départ » ; repris en route, rien ne dit d'où tu es parti
  const quitte = (o, P = {}) => { const a = pouls({ flocons: { 0: 14 }, ...P }); return chute(a, { ...a, flocons: { 0: 5 }, coeurs: [{ x: 68, y: 52, tresor: [6, 0, 0], plafond: [15, 0, 0] }], corps: corpsSur([1]) }, o).texte; };
  for (const o of [undefined, { debut: 40 }]) assert.equal(quitte(o), 'Flocon du milieu donne moins : − 9 S'); const voisins = { gisements: G(3, { x: 56, y: 58 }) };
  assert.equal(quitte(undefined, voisins), 'Flocon de départ donne moins : − 9 S'); assert.equal(quitte({ debut: 40 }, voisins), 'Un flocon donne moins : − 9 S', 'jamais « de départ » : on ne l\'a pas vu partir');
  // deux flocons riches : aucun n'est « le » riche
  assert.equal(nom(1, { gisements: G(3, { resteInitial: 1300, reste: 1300 }) }), 'Flocon de droite donne moins : − 9 S');
  // deux flocons à gauche : ils se distinguent par leur coin
  const deux = { gisements: [...G(9, {}), { numero: 4, x: 20, y: 50, reste: 500, resteInitial: 500, tenu: 1 }] };
  assert.equal(nom(2, deux), 'Flocon du haut à gauche donne moins : − 9 S');
  // (T3-3 : ajouté) un flocon que l'écran ne connaît pas n'a pas de nom : jamais « sous ton cœur »
  const inconnu = pouls({ flocons: { 0: 5, 9: 9 } }); assert.match(chute(inconnu, { ...inconnu, flocons: { 0: 5 } }).texte, /^Un flocon /);
  for (const t of ['Flocon sous ton cœur donne moins : − 9 S', 'Flocon du haut à gauche donne moins : − 9 S', 'Flocon de droite donne moins : − 9 S']) conforme(t);
});

test('194 (b) : chaque autre cause a sa phrase, et la feuille dit où', () => {
  const D = pouls(), E = codeAzur(40, 12), elle = [[60, 52], [60, 53], [60, 51]].map(([x, y]) => [x, y, AZUR]), usees = { contact: (x, y) => (x === 55 && Math.abs(y - 52) <= 1 ? 2 : 0) };
  const avec = { etrangers: elle, j2: { ...E, ...usees }, corps: [...goutte(52, 52, 40), [57, 52], [58, 52], [59, 52]] };
  const contact = { ...avec, j2: { ...E, contact: (x, y) => (y === 52 && x >= 58 && x < 60 ? 2 : 0) } }, i = 52 * W + 44;
  const cas = [
    [{ maigre: 5 }, {}, 'Des cellules maigrissent : − 4 S', /^Des cellules maigrissent : 4 S de moins$/, 'Mal nourries, elles brûlent leur matière.'],
    [{}, { sol: 4 }, 'Moins de restes au sol : − 4 S', /^Les restes au sol te donnent 4 S de moins$/, null],
    [avec, { ...avec, pris: 5 }, 'Moins pris à Azur : − 5 S', /^Tu prends 5 S de moins à Azur$/, null], [{}, { pris: 5 }, 'Moins pris aux rivales : − 5 S', /^Tu prends 5 S de moins aux rivales$/, null],
    [{ ...contact, combat: 3, cede: 3 }, contact, 'Usé contre Azur : − 6 S', /^Tes cellules s'usent contre Azur, vers la droite : 6 S de moins$/, null],
    [{ combat: 3, cede: 3 }, {}, 'Usé au contact : − 6 S', /^Tes cellules s'usent au contact d'une rivale : 6 S de moins$/, null],
    [{ ...avec, coupeElle: 20, evenements: [{ type: 'coupe', a1: AZUR, a2: 0, a3: 0 }, { type: 'rupture', a1: F.JOUEUR, a2: i, a3: F.CAUSES_RUPTURE.coupeEtrangere }] }, avec, 'Azur t\'a coupé : − 20 S', /^Une coupe d'Azur t'a pris des cellules, vers la gauche : 20 S de moins$/, null],
    [{ coupeElle: 20 }, {}, 'Une rivale t\'a coupé : − 20 S', /^Une coupe d'une rivale t'a pris des cellules : 20 S de moins$/, null],
    [{ coupe: 6, evenements: [{ type: 'rupture', a1: F.JOUEUR, a2: i, a3: F.CAUSES_RUPTURE.coupe }] }, {}, 'Ta coupe : − 6 S', /^Ta coupe a laissé des cellules au sol, vers la gauche : 6 S de moins$/, null],
    [{ delie: 7 }, {}, 'Fragment coupé de toi : − 7 S', /^Un fragment coupé de ton cœur se vide : 7 S de moins$/, 'Pose un Appel dessus : ton corps le recoud.'],
    // (décision 204 a : « bras » partout ; forme d'avant : « Branche rétractée », « Ta branche rétractée se vide », « Elle te rend »)
    [{ rendue: 7 }, {}, 'Bras rétracté : − 7 S', /^Ton bras rétracté se vide : 7 S de moins$/, 'Il te rend une part de sa matière et brûle le reste.'],
    [{ scalpel: 7 }, {}, 'Le scalpel t\'a pris : − 7 S', /^Le scalpel t'a pris des cellules : 7 S de moins$/, null],
    [{ coeur: 7 }, {}, 'Ton cœur s\'est déplacé : − 7 S', /^Ton cœur s'est déplacé : 7 S de moins$/, 'Chaque pas prend 2 S à son Trésor.'],
    [{ isolee: 7 }, {}, 'Cellules isolées mortes : − 7 S', /^Des cellules isolées sont mortes : 7 S de moins$/, 'Leur matière est tombée au sol.'],
    [{ gene: 80 }, {}, 'Carte exprimée : − 80 S', /^Ta carte est exprimée : 80 S de moins$/, 'Son prix est pris à ton Trésor.'],
    [{ sel: 7 }, {}, 'Le sel brûle tes cellules : − 7 S', /^Le sel brûle tes cellules : 7 S de moins$/, null],
    [{ coeurMort: 9 }, {}, 'Un de tes cœurs est mort : − 9 S', /^Un de tes cœurs est mort : 9 S de moins$/, 'Son Trésor est tombé au sol.'],
    [{ trop: 7 }, {}, 'Second cœur fondu : − 7 S', /^Ton second cœur a fondu : 7 S de moins$/, 'Son Trésor n\'avait plus de place dans le premier : le reste a brûlé.'],
  ];
  // refondu à la décision 198 (d) (cahier du J3, § 0.80 : sous une cause, l'état du corps ne se dit que dans son sens) ; forme d'avant : « else assert.match(d.vu[1], /^Ton corps /, 'rien à ajouter : la suite est où en est le corps'); »
  for (const [apres, avant, ligne, phrase, suite] of cas) {
    const d = chute({ ...D, ...avant }, { ...D, ...apres }); assert.equal(d.texte, ligne); assert.match(d.vu[0], phrase); if (suite !== null) assert.equal(d.vu[1], suite); else assert.match(d.vu[1] ?? '', /^$|^Ton corps (maigrit|puise)|^Tes \d+ S gagnés|^Rien n'arrive/, 'rien à ajouter sur la cause');
    for (const t of [ligne, d.vu[0], d.vu[1] ?? '']) conforme(t);
  }
});

test('194 (b, c) : la lampe n\'est pas le scalpel, ni l\'un ni l\'autre la faim : chacun a sa phrase et son côté, celui de son annonce ; ce que l\'écran ne sait pas nommer se tait, et la feuille le compte à part', () => {
  const D = pouls(), an = (genre, x, y, tEffet = 100, etat = 1) => ({ j2: { annonces: [[genre, 0, tEffet, 9999, 0, x, y, 0, -1, -1, -1, etat]] } });
  const l = chute({ ...D, ...an(F.GENRES_ANNONCE.lampe, 52, 80) }, { ...D, ...an(F.GENRES_ANNONCE.lampe, 52, 80), lampe: 33 });
  assert.equal(l.texte, 'Brûlé par la lampe : − 33 S'); assert.deepEqual(l.vu.slice(0, 2), ['Tes cellules ont brûlé sous la lampe, vers le bas : 33 S de moins', 'Tout ce qui pousse sous elle brûle, sauf les cœurs.']); assert.ok(l.pourquoi.includes('· lampe : 33 S, vers le bas'));
  const s = chute(D, { ...D, ...an(F.GENRES_ANNONCE.prelevement, 80, 52, 120, 2), scalpel: 9 }); assert.equal(s.vu[0], 'Le scalpel t\'a pris des cellules, vers la droite : 9 S de moins'); assert.ok(s.pourquoi.includes('· scalpel : 9 S, vers la droite'));
  // l'annonce d'un prélèvement à venir ne dit rien de celui qui vient d'avoir lieu ; celle d'un autre genre non plus
  for (const o of [an(F.GENRES_ANNONCE.prelevement, 80, 52, 1800, 0), an(F.GENRES_ANNONCE.sel, 80, 52)]) assert.equal(chute(D, { ...D, ...o, scalpel: 9 }).vu[0], 'Le scalpel t\'a pris des cellules : 9 S de moins');
  // deux prélèvements d'une ronde à l'autre : c'est le dernier qui vient de prendre
  const deux = [[80, 100], [20, 1000]].map(([x, tEffet]) => [F.GENRES_ANNONCE.prelevement, 0, tEffet, 9999, 0, x, 52, 0, -1, -1, -1, 2]);
  for (const annonces of [deux, [...deux].reverse()]) assert.equal(jouer([D, D, { ...D, j2: { annonces }, scalpel: 9 }], { debut: 20 }).at(-1).vu[0], 'Le scalpel t\'a pris des cellules, vers la gauche : 9 S de moins');
  const autre = chute(D, { ...D, autre: 9, maigre: 5 }); assert.equal(autre.ton, 'etat', 'la plus lourde n\'a pas de nom : la suivante n\'est pas la cause'); assert.ok(autre.pourquoi.includes('· autres pertes : 9 S') && autre.pourquoi.includes('· cellules qui maigrissent : 5 S'));
  // chacune à sa ligne ; le sel garde la sienne, sous les Pertes ; un cœur mort n'use personne
  const f = jouer([D, { ...D, gene: 80, sel: 4, coeurMort: 9, cede: 6 }]).at(-1).pourquoi, P = f.findIndex(t => t.startsWith('Pertes')); assert.deepEqual(f.slice(P, P + 7), ['Pertes − 97 S', '· carte exprimée : 80 S', '· Trésor d\'un cœur mort : 9 S', '· usure au contact : 3 S', '· cellules qui maigrissent : 1 S', '· autodigestion du sel 4,0 S', 'Échanges − 3 S : pris par elles 3']);
  for (const t of [l.texte, ...l.vu.slice(0, 2), s.vu[0], '· autres pertes : 9 S', '· lampe : 33 S, vers le bas', ...f.slice(P, P + 5)]) conforme(t);
});

test('194 (b) : deux flocons du même côté : celui que la direction montre a son nom, l\'autre reste « un flocon », ou « un flocon riche »', () => {
  // La lampe : le cœur en haut, six flocons sous lui
  const L = [[0, 0, 299], [-17, 26, 715], [13, 36, 715], [0, 46, 1404], [-9, 41, 1404], [37, 26, 91]].map(([x, y, s], numero) => ({ numero, x: 52 + x, y: 52 + y, reste: s, resteInitial: s, tenu: 1 }));
  const perte = n => chute(pouls({ gisements: L, flocons: { 0: 5, [n]: 9 } }), pouls({ gisements: L, flocons: { 0: 5 } }));
  assert.deepEqual([1, 2, 3, 4, 5].map(n => perte(n).texte), ['Flocon du bas à gauche perdu : − 9 S', 'Un flocon perdu : − 9 S', 'Flocon du bas perdu : − 9 S', 'Un flocon riche perdu : − 9 S', 'Flocon de droite perdu : − 9 S']);
  assert.equal(perte(2).vu[0], 'Tu ne tiens plus un de tes flocons : 9 S de moins'); assert.equal(perte(4).vu[0], 'Tu ne tiens plus un de tes flocons riches : 9 S de moins');
  const f = jouer([pouls({ gisements: L }), pouls({ gisements: L, flocons: { 0: 5, 2: 9, 4: 7 } })]).at(-1).pourquoi[0]; assert.equal(f, 'Revenu + 21 S : un flocon 9, un flocon riche 7, flocon sous ton cœur 5', '(refondu, 249 c) forme d\'avant : « flocon de départ 5 »');
  const mange = pouls({ gisements: L, flocons: { 0: 14, 2: 9 }, corps: [...goutte(52, 52, 40), ...Array.from({ length: 36 }, (_, k) => [52 + Math.round(13 * (k + 1) / 36), 53 + k]), ...Array.from({ length: 36 }, (_, k) => [53 + Math.round(13 * (k + 1) / 36), 53 + k])] });
  const p = chute(mange, { ...mange, flocons: { 0: 14, 2: 5 }, etrangers: [[65, 89, AZUR]] }); assert.equal(p.texte, 'Un flocon partagé : − 4 S'); assert.equal(p.vu[0], 'Une rivale mange aussi à un de tes flocons : 4 S de moins');
  // (refondu à T3-3, décision 245 b) son nom est sa place dans la boîte : il le garde sans cœur. Forme d'avant : « sans cœur, aucune direction n'a de sens », /^Un flocon coupé de toi|^Un flocon perdu/
  const sans = pouls({ gisements: L, flocons: { 0: 5, 1: 9 } }); assert.match(chute(sans, { ...sans, coeurs: [], flocons: { 0: 5 } }).texte, /^Flocon du bas à gauche (coupé de toi|perdu)/);
  for (const t of [perte(2).texte, perte(2).vu[0], perte(4).texte, perte(4).vu[0], p.vu[0]]) conforme(t);
});

// (refondu, décision 251 c, 4 : ce que l'écran nommait « un reste » est « un bras coupé d'Azur » ; formes d'avant : « Usé contre un reste d'Azur : − 4 S »)
test('194 (b), 184 (c) : « contre un bras coupé d\'Azur » quand il use plus de tes cellules qu\'elle ; où, seulement quand c\'est d\'un côté', () => {
  const corps = [...goutte(52, 52, 40), [59, 52], [59, 53]], elle = [[60, 52], [60, 53]], C = { corps, etrangers: elle.map(([x, y]) => [x, y, AZUR]), j2: { ...codeAzur(42, 2), contact: (x, y) => (x === 59 ? 2 : 0) } };
  const r = creerRessenti(), lecteur = F.creerLecteur(), t = (o, tic, gris) => { const v = vueDe(lecteur, pouls({ ...C, ...o }), tic); if (gris) for (const [x, y] of elle) v.cellules[F.CE_LARGEUR * (y * W + x) + F.CE_SAT] = F.SAT_LAMBEAU; r.trame(v); };
  t({}, 1, true); t({}, 59, true); t({}, 119, true); t({ combat: 4 }, 179, true); assert.equal(net(r.modele.gain.texte), 'Usé contre un bras coupé d\'Azur : − 4 S');
  assert.equal(net(r.modele.gain.feuille.vu[0]), 'Tes cellules s\'usent contre un bras coupé d\'Azur, vers la droite : 4 S de moins'); conforme(net(r.modele.gain.texte)); conforme(net(r.modele.gain.feuille.vu[0]));
  // usé partout : pas de côté
  const autour = { ...C, corps: goutte(52, 52, 40), etrangers: [[60, 52, AZUR]], j2: { ...codeAzur(40, 1), contact: (x, y) => (Math.hypot(x - 52, y - 52) > 3 ? 2 : 0) } };
  assert.equal(chute(pouls(autour), pouls({ ...autour, combat: 4 })).vu[0], 'Tes cellules s\'usent au contact d\'une rivale : 4 S de moins');
  // la maigreur : où le tissu a fondu
  const v = chute(pouls(), pouls({ maigre: 5, m: x => (x >= 54 ? 0.9 : 1) })).vu[0]; assert.equal(v, 'Des cellules maigrissent, surtout vers la droite : 4 S de moins'); conforme(v);
});

test('194 (c) : où des cellules maigrissent : ce que la faim ôte aux cellules reliées, tout au long du pouls ; ni une coupe, ni un morceau coupé, ni ce qui repousse n\'y change rien', () => {
  const lieu = (P, o) => jouer(P, o).at(-1).pourquoi.find(t => t.startsWith('· cellules qui maigrissent')), D = pouls(), droite = x => (x > 54 ? 0.9 : 1), rond = goutte(52, 52, 40);
  // Azur en a coupé neuf à gauche ; la faim, elle, est à droite
  assert.equal(lieu([D, D, { ...D, corps: rond.filter(([x]) => x > 49), coupeElle: 9, maigre: 5, m: droite }]), '· cellules qui maigrissent : 5 S, vers la droite');
  // un morceau coupé de lui se vide à gauche : il a sa ligne à lui
  const loin = Array.from({ length: 9 }, (_, k) => [30 + k % 3, 50 + ((k / 3) | 0)]), avec = { ...D, corps: [...rond, ...loin] };
  assert.equal(lieu([avec, avec, { ...avec, delie: 4, maigre: 5, m: x => (x < 40 ? 0.4 : droite(x)) }]), '· cellules qui maigrissent : 5 S, vers la droite');
  // une cellule morte de faim en était : à droite, les cellules déjà maigres ne sont plus là
  const maigres = { ...D, m: x => (x > 54 ? 0.2 : 1) }; assert.equal(lieu([maigres, maigres, { ...D, corps: rond.filter(([x]) => x <= 54), maigre: 5 }]), '· cellules qui maigrissent : 5 S, vers la droite');
  // ce qu'elles ont perdu au premier tiers du pouls, puis repris, a brûlé quand même
  assert.equal(lieu([D, D, { ...D, maigre: 5 }], { entre: k => (k === 2 ? [{ decalage: 20, m: x => (x > 54 ? 0.7 : 1) }, { decalage: 40 }] : []) }), '· cellules qui maigrissent : 5 S, vers la droite');
});

test('194 (c) : un côté ne se dit qu\'à partir de 2 S, s\'il porte avec ses voisins les trois quarts de la perte, vu du cœur où il est quand tu le lis, et pour ce pouls-là', () => {
  // un bras à droite, un bras à gauche, dix cellules chacun ; `part` : ce que la droite a perdu, sur dix
  const bras = [...goutte(52, 52, 40), ...Array.from({ length: 10 }, (_, k) => [[56 + k, 52], [48 - k, 52]]).flat()], D = pouls({ corps: bras }), fond = part => (x, y) => (y !== 52 || Math.abs(x - 52) < 4 ? 1 : x > 52 ? 1 - part / 50 : 1 - (10 - part) / 50);
  const dit = (P, o, quoi = '· cellules qui maigrissent') => jouer(P, o).at(-1).pourquoi.find(t => t.startsWith(quoi)), perd = (maigre, part) => ({ ...D, maigre, m: fond(part) });
  assert.equal(dit([D, D, perd(5, 8)]), '· cellules qui maigrissent : 5 S, vers la droite'); assert.equal(dit([D, D, perd(5, 7)]), '· cellules qui maigrissent : 5 S', 'sept dixièmes : la faim est des deux côtés');
  assert.equal(dit([D, D, perd(2, 10)]), '· cellules qui maigrissent : 2 S, vers la droite'); assert.equal(dit([D, D, perd(1, 10)]), '· cellules qui maigrissent : 1 S', 'une cellule ou deux : trop peu pour un côté');
  assert.equal(jouer([D, D, perd(5, 7)]).at(-1).vu[0], 'Des cellules maigrissent : 4 S de moins');
  // au pouls d'avant, c'était à gauche
  assert.equal(dit([D, D, perd(5, 0), { ...D, maigre: 5, m: (x, y) => (y === 52 && x > 55 ? 0.8 : fond(0)(x, y)) }]), '· cellules qui maigrissent : 5 S, vers la droite');
  // le cœur a marché dans le pouls : ce qui maigrissait à sa droite est maintenant à sa gauche
  const coeur = x => ({ coeurs: [{ x, y: 52, tresor: [15, 0, 0], plafond: [15, 0, 0] }] }), milieu = (x, y) => (y === 52 && x > 55 && x < 60 ? 0.6 : 1);
  assert.equal(dit([D, D, { ...D, maigre: 5, m: milieu, ...coeur(65) }], { entre: k => (k === 2 ? [{ decalage: 20, ...coeur(52) }, { decalage: 40, ...coeur(65) }] : []) }), '· cellules qui maigrissent : 5 S, vers la gauche');
  // l'usure de même
  const front = { ...D, cede: 10, etrangers: [[58, 51, AZUR]], j2: { ...codeAzur(40, 1), contact: (x, y) => (x === 58 && y === 52 ? 2 : 0) } }, usure = '· usure au contact';
  assert.equal(dit([D, front, front], {}, usure), '· usure au contact : 5 S, vers la droite'); assert.equal(dit([D, front, { ...front, cede: 2 }], {}, usure), '· usure au contact : 1 S');
  const autre = { ...front, cede: 4, etrangers: [[46, 51, AZUR]], j2: { ...codeAzur(40, 1), contact: (x, y) => (x === 46 && y === 52 ? 2 : 0) } }; assert.equal(dit([D, front, autre], {}, usure), '· usure au contact : 2 S, vers la gauche', 'au pouls d\'avant, c\'était à droite');
  assert.equal(dit([D, front, { ...front, ...coeur(65) }], { entre: k => (k === 2 ? [{ decalage: 20, ...coeur(52) }, { decalage: 40, ...coeur(52) }] : []) }, usure), '· usure au contact : 5 S, vers la gauche');
});

test('194 (b), 184 (d) : l\'Entretien qui monte se dit par ce qui coûte : les veines, les cellules, ou les deux, et chacun pour sa part', () => {
  const D = pouls(), dit = o => chute(D, { ...D, ...o });
  const veines = dit({ veines: 6.4, tissu: 1.5 }); assert.equal(veines.texte, 'Tes veines ont épaissi : − 4 S', 'leur part, 4,4 S, pas les 4,9 S de l\'Entretien'); assert.deepEqual(veines.vu.slice(0, 2), ['Tes veines ont épaissi : 4 S de moins', 'Une veine épaisse coûte plus à ton corps.']);
  const corps = dit({ veines: 2.6, tissu: 5.4, corps: corpsSur([], 60) }); assert.equal(corps.texte, 'Ton corps a grandi : − 4 S'); assert.deepEqual(corps.vu.slice(0, 2), ['Ton corps a grandi : 4 S de moins', 'Chaque cellule de plus coûte un peu de sucre.']);
  const deux = dit({ veines: 4, tissu: 3.4, corps: corpsSur([], 60) }); assert.equal(deux.texte, 'Ton corps coûte plus : − 4 S'); assert.equal(deux.vu[0], 'Ton corps coûte plus, cellules et veines : 4 S de moins');
  assert.equal(dit({ veines: 2, tissu: 5.4 }).texte, 'Ton corps coûte plus : − 4 S', 'il n\'a pas une cellule de plus : il n\'a pas grandi');
  for (const d of [veines, corps, deux]) for (const t of [d.texte, ...d.vu.slice(0, 2)]) conforme(t);
});

test('194 (b) : la plus lourde des causes, et sa part à elle ; rien sous 3 S ; rien quand les comptes du pouls ne tombent pas juste', () => {
  const D = pouls({ flocons: { 0: 14 }, sol: 5, maigre: 1 }), d = chute(D, { ...D, flocons: { 0: 11 }, sol: 1, maigre: 3 });
  assert.equal(d.texte, 'Moins de restes au sol : − 4 S', 'le gain perd 9 S : 4 au sol, 3 au flocon, 2 de maigreur');
  assert.equal(chute(pouls(), pouls({ maigre: 3 })).ton, 'etat', 'deux S de moins : trop peu pour le dire'); assert.equal(chute(pouls(), pouls({ maigre: 4 })).ton, 'perte');
  // la chute se compte sur deux pouls : 2 S, puis 2 S
  assert.equal(jouer([pouls(), pouls(), pouls({ maigre: 3 }), pouls({ maigre: 5 })]).at(-1).texte, 'Des cellules maigrissent : − 4 S');
  // le bilan perd 9 S dont aucune ligne ne dit rien : pas de phrase plutôt qu'une phrase fausse
  const r = creerRessenti(), lecteur = F.creerLecteur(); jouer([pouls(), pouls()], { r, lecteur }); const v = vueDe(lecteur, pouls({ maigre: 5 }), 179); v.bilan[F.BI_ECHANGES] = -9; r.trame(v);
  assert.equal(r.modele.gain.texte, ''); assert.equal(r.modele.gain.cause, null);
});

test('194 (b) : l\'écran n\'accuse que ce qu\'il sait : deux rivales, un contact qui n\'use pas, une rivale déjà là, la pompe du cœur, un revenu qui ne tombe pas juste', () => {
  // deux rivales au même endroit : la coupe a son auteur, l'usure n'en a pas
  const E = codeAzur(40, 12), deux = { souches: [...E.souches, [3, 3, 40, 0, 0, -1, 1, 9, 0, 0]] }, D = pouls({ j2: deux });
  const c = chute(D, { ...D, coupeElle: 9, evenements: [{ type: 'coupe', a1: 3, a2: 0, a3: 0 }] }); assert.equal(c.texte, `${nomSouche(3)} t'a coupé : − 9 S`); assert.notEqual(nomSouche(3), 'Azur'); conforme(c.texte);
  assert.equal(chute(D, { ...D, coupeElle: 9 }).texte, 'Une rivale t\'a coupé : − 9 S');
  const elles = pouls({ etrangers: [[60, 52, AZUR], [60, 53, 3]], corps: [...goutte(52, 52, 40), [57, 52], [58, 52], [59, 52]], j2: { ...deux, contact: (x, y) => (y === 52 && x === 59 ? 2 : 0) } });
  assert.equal(chute(elles, { ...elles, combat: 4 }).texte, 'Usé au contact : − 4 S'); assert.equal(chute(elles, { ...elles, pris: 0, maigre: 1 }).ton, 'etat');
  const pris = pouls({ j2: E, pris: 5 }); assert.equal(chute(pris, { ...pris, pris: 0 }).texte, 'Moins pris à Azur : − 5 S', 'une seule rivale au lieu : c\'est elle, même quand plus rien ne la touche');
  // à gauche, des cellules touchent sans s'user : l'usure est à droite
  const bords = pouls({ corps: goutte(52, 52, 40), etrangers: [[60, 52, AZUR]], j2: { ...E, contact: (x, y) => (Math.abs(y - 52) > 1 ? 0 : x >= 55 ? 2 : x <= 49 ? F.CONTACT_SANS_PERTE : 0) } });
  assert.equal(chute(bords, { ...bords, combat: 4 }).vu[0], 'Tes cellules s\'usent au contact d\'une rivale, vers la droite : 4 S de moins');
  // elle y mangeait déjà quand il te nourrissait bien : ce n'est pas elle qui vient de changer
  const la = pouls({ flocons: { 0: 14, 1: 9 }, corps: corpsSur([1]), etrangers: [[82, 52, AZUR], [82, 51, AZUR]] }); assert.equal(chute(la, { ...la, flocons: { 0: 14, 1: 5 } }).texte, 'Flocon riche donne moins : − 4 S');
  assert.equal(chute(pouls(), pouls({ pompe: 4 })).texte, 'Ton corps coûte plus : − 4 S');
  // la somme des flocons n'est pas le revenu (une vieille sauvegarde reprise en route) : rien
  const r = creerRessenti(), lecteur = F.creerLecteur(); jouer([pouls(), pouls()], { r, lecteur }); const v = vueDe(lecteur, pouls({ maigre: 5 }), 179); v.comptes[F.CG_FLOCONS] -= 2; r.trame(v); assert.equal(r.modele.gain.texte, '');
});

test('194 (b) : une cause reste deux pouls au moins, s\'efface quand le gain remonte, ou cinq pouls après la dernière chute ; une autre cause, plus légère, attend ces deux pouls', () => {
  const m = maigre => pouls({ maigre }), T = P => jouer(P).map(d => (d.ton === 'perte' ? d.texte : ''));
  const C = 'Des cellules maigrissent : − 5 S';
  assert.deepEqual(T([m(1), m(1), m(6), m(1), m(1)]), ['', '', C, C, ''], 'remonté au pouls d\'après : encore un pouls, le temps de la lire');
  assert.deepEqual(T([m(1), m(1), m(6), m(6), m(6), m(6), m(6), m(6), m(6), m(6), m(6)]).map(t => t !== ''), [false, false, true, true, true, true, true, true, false, false, false], 'bas et stable : la chute n\'est plus une nouvelle');
  // (refait à la décision 199 a, 1 : ta coupe, 4 S, plus légère ; forme d'avant : le scalpel, 9 S, qui attendait lui aussi ; il prend maintenant la place tout de suite, tests/gain-199.test.mjs)
  const autre = coupe => [m(1), m(1), m(6), pouls({ maigre: 6, coupe }), pouls({ maigre: 6, coupe })];
  assert.deepEqual(T(autre(4)), ['', '', C, C, 'Ta coupe : − 4 S']); assert.deepEqual(T(autre(9)), ['', '', C, 'Ta coupe : − 9 S', 'Ta coupe : − 9 S']);
  // la même cause s'alourdit : elle est écrite depuis deux pouls déjà, une autre peut passer
  assert.equal(T([m(1), m(1), m(6), m(12), pouls({ maigre: 12, scalpel: 20 })]).at(-1), 'Le scalpel t\'a pris : − 20 S');
});

test('194 (b) : une hausse se dit quand ton Appel l\'a causée, une fois, à l\'arrivée ; jamais sans ordre, ni pour un flocon qui te nourrissait', () => {
  const pose = { epingles: [{ numero: 7, x: 80, y: 52, type: 1, t0: 5 }] }, avant = pouls(pose), sur = o => pouls({ flocons: { 0: 14, 1: 8 }, corps: corpsSur([1]), ...o });
  const d = jouer([avant, avant, sur(pose), sur(pose), sur(pose), sur({ ...pose, flocons: { 0: 14, 1: 14 } })]);
  assert.equal(d[2].texte, 'Flocon riche te nourrit : + 8 S'); assert.equal(d[2].ton, 'hausse'); assert.deepEqual(d[2].vu.slice(0, 2), ['Le flocon riche te nourrit : 8 S de plus', 'Ton Appel t\'y a mené.']); for (const t of [d[2].texte, ...d[2].vu.slice(0, 2)]) conforme(t);
  assert.deepEqual(d.map(x => x.ton), ['etat', 'etat', 'hausse', 'hausse', 'etat', 'etat'], 'deux pouls ; elle est arrivée depuis longtemps : ce qu\'elle prend de plus n\'est plus une nouvelle');
  assert.equal(jouer([pouls(), pouls(), sur()]).at(-1).ton, 'etat', 'aucun ordre : ton corps y est allé seul');
  const nourri = pouls({ ...pose, flocons: { 0: 14, 1: 3 }, corps: corpsSur([1]) }); assert.equal(jouer([nourri, nourri, sur(pose)]).at(-1).ton, 'etat', 'il te nourrissait déjà quand l\'Appel est posé');
  const mord = { epingles: [{ numero: 7, x: 80, y: 52, type: 5, t0: 5 }] }; assert.equal(jouer([pouls(mord), pouls(mord), sur(mord)]).at(-1).ton, 'etat', 'une Morsure n\'est pas un Appel');
  // une chute passe devant une hausse encore écrite
  assert.equal(jouer([avant, avant, sur(pose), sur({ ...pose, scalpel: 20 })]).at(-1).texte, 'Le scalpel t\'a pris : − 20 S');
});

test('194 (b) : une partie neuve n\'hérite ni de la cause ni des comptes de l\'ancienne', () => {
  const r = creerRessenti(), lecteur = F.creerLecteur(); jouer([pouls(), pouls(), pouls({ maigre: 6 })], { r, lecteur }); assert.equal(r.modele.gain.ton, 'perte');
  r.trame(vueDe(lecteur, pouls(), 2)); assert.equal(r.modele.gain.texte, ''); assert.equal(r.modele.gain.tresor, 0); assert.equal(r.modele.gain.feuille, null);
  r.trame(vueDe(lecteur, pouls({ maigre: 9 }), 59)); assert.equal(r.modele.gain.texte, '');
});

// ---------------------------------------------------------------- (c) la feuille, le panneau, le portrait

test('194 (c) : la feuille s\'ouvre sur ce que le panneau dit, puis d\'où vient le gain, et nomme les Pertes une à une, la plus lourde d\'abord, avec leur côté', () => {
  const A = pouls({ flocons: { 0: 14, 1: 9 }, corps: corpsSur([1]), sol: 2 }), i = 52 * W + 60, coupe = [{ type: 'rupture', a1: F.JOUEUR, a2: i, a3: F.CAUSES_RUPTURE.coupeEtrangere }, { type: 'coupe', a1: AZUR, a2: 0, a3: 0 }];
  const d = chute(A, { ...A, coupeElle: 20, delie: 3, maigre: 5, cede: 4, pris: 3, combat: 2, pompe: 1, evenements: coupe, etrangers: [[60, 60, AZUR]], j2: codeAzur(60, 1) });
  assert.equal(d.vu[0], 'Une coupe d\'Azur t\'a pris des cellules, vers la droite : 20 S de moins');
  // refondu à la décision 198 (b) (cahier du J3, § 0.80 : la ligne d'outil quitte la feuille ; tests/gain-198.test.mjs) ; forme d'avant : « assert.deepEqual(d.pourquoi.slice(0, -1), […]); assert.match(d.pourquoi.at(-1), /^écart 0,0 S · arrondi
  // 0,0 S$/); », puis, sur un pouls à l'écart de 0,5 et l'arrondi de −0,2, « assert.equal(net(q.modele.gain.feuille.pourquoi.at(-1)), 'écart 0,5 S · arrondi −0,2 S'); »
  assert.deepEqual(d.pourquoi, [
    // (T2b-16, décision 244) Forme d'avant : « · coupe d'Azur : 20 S »
    // (refondu, décision 249 c) Forme d'avant : « flocon de départ 14 »
    'Revenu + 25 S : flocon sous ton cœur 14, flocon riche 9, restes au sol 2', 'Entretien − 6 S : veines 2, combat 2, cellules 1, pompe du cœur 1', 'Pertes − 30 S', '· coupé par Azur : 20 S, vers la droite', '· cellules qui maigrissent : 5 S',
    '· fragment coupé de ton cœur : 3 S', '· usure au contact : 2 S', 'Échanges + 1 S : pris à Azur 3, pris par Azur 2',
  ]);
  for (const o of [{ rendue: 4 }, { scalpel: 4 }, { coeur: 4 }, { coupe: 4 }, { isolee: 4 }, { trop: 4 }]) {
    const nom = { rendue: 'bras rétracté', scalpel: 'scalpel', coeur: 'pas de ton cœur', coupe: 'ta coupe', isolee: 'cellules isolées mortes', trop: 'second cœur fondu' }[Object.keys(o)[0]];
    assert.ok(jouer([pouls(o), pouls(o)]).at(-1).pourquoi.includes(`· ${nom} : 4 S`), nom); conforme(nom);
  }
  // deux rivales : les Échanges ne nomment personne
  const E = codeAzur(40, 12); assert.ok(jouer([pouls(), pouls({ pris: 3, cede: 4, j2: { souches: [...E.souches, [3, 3, 40, 0, 0, -1, 1, 9, 0, 0]] } })]).at(-1).pourquoi.includes('Échanges + 1 S : pris aux rivales 3, pris par elles 2')); conforme('pris aux rivales 3, pris par elles 2');
  assert.ok(jouer([pouls(), pouls({ j3: { autodigestion: [1.5, 0, 0] } })]).at(-1).pourquoi.includes('· autodigestion du sel 1,5 S'));
  for (const t of d.pourquoi) conforme(t);
});

/** Le HUD et l'écran du J2 à cette taille, avec `gain` et `etat` : `image(gain, etat)` pose le modèle et le rend ; `clics` : les boutons demandés au contrôle. */
function ecranA([l, h], o = {}) {
  const v = vueDe(F.creerLecteur(), pouls({ tresor: 7, ...o }), 299), camera = creerCamera({ largeur: v.W, hauteur: v.H, j2: true }), clics = [], controle = { bouton: (...a) => { clics.push(a); return true; }, etat: () => ({}) };
  const doc = creerDocument(), hud = creerHud({ document: doc, racine: doc.body, controle }), d = disposition(l, h, { j2: true, u1: true });
  const j2 = creerEcranJ2({ document: doc, hud: hud.racine, controle }); hud.disposer(l, h, { u1: true }); j2.disposer(l, h, { u1: true });
  const image = (gain, etat = {}, m = undefined) => { const q = modeleHud({ vue: v, etat, camera, disposition: d, notions: ['morsure'], gain }, m); hud.image(q); j2.image(q); return q; };
  return { d, hud, image, clics, r: n => role(hud.racine, n) };
}
const GAIN = o => ({ texte: '', ton: 'etat', cause: null, tresor: 0, feuille: null, version: 1, ...o }), CAUSE = GAIN({ texte: 'Flocon de départ vide : − 12 S', ton: 'perte', tresor: 2, feuille: { vu: ['Ton flocon de départ est vide : 12 S de moins'], pourquoi: ['Pertes − 1 S'] } });

test('194 (a, b, c) : en paysage, le panneau porte la rangée du gain, le Trésor et son verbe, et le signe qui l\'ouvre ; il ne prend qu\'une rangée de plus', () => {
  for (const taille of TAILLES.slice(0, 2)) {
    const { image, r, clics } = ecranA(taille); image(CAUSE);
    assert.equal(net(r('economie-cause').textContent), 'Flocon de départ vide : − 12 S'); assert.equal(r('economie-cause').hidden, false); assert.equal(r('economie-cause').getAttribute('data-ton'), 'perte');
    assert.equal(net(r('economie-tresor-texte').textContent), 'Trésor baisse à 7 / 15 S'); assert.equal(r('economie-jauge').hidden, false);
    const o = r('economie-ouvrir'); assert.equal(net(o.textContent), 'Détail ›'); assert.equal(o.getAttribute('aria-label'), 'Ouvrir le détail de ton gain'); conforme('Ouvrir le détail de ton gain');
    r('economie').declencher('click'); assert.deepEqual(clics, [['bilan']]);
    image(GAIN({ texte: 'Flocon riche te nourrit : + 8 S', ton: 'hausse', tresor: 1 })); assert.equal(r('economie-cause').getAttribute('data-ton'), 'hausse'); assert.equal(net(r('economie-tresor-texte').textContent), 'Trésor monte à 7 / 15 S');
    image(GAIN({ texte: 'Ton corps tient', tresor: 3 })); assert.equal(r('economie-cause').getAttribute('data-ton'), 'etat'); assert.equal(net(r('economie-tresor-texte').textContent), 'Trésor reste à 7 / 15 S');
    image(GAIN({ texte: 'Ton corps tient', tresor: 4 })); assert.equal(net(r('economie-tresor-texte').textContent), 'Trésor 7 / 15 S : le gain va au corps'); assert.equal(r('economie-jauge').hidden, true, 'ses mots prennent la place de la jauge');
    image(GAIN({})); assert.equal(r('economie-cause').hidden, true); assert.equal(net(r('economie-tresor-texte').textContent), 'Trésor 7 / 15 S'); image(null); assert.equal(r('economie-cause').hidden, true);
  }
  for (const t of ['Trésor baisse à 7 / 15 S', 'Trésor monte à 7 / 15 S', 'Trésor reste à 7 / 15 S', 'Trésor 7 / 15 S : le gain va au corps', 'Trésor 7 / 15 S : le corps garde le sucre']) conforme(t);
  // la rangée ne va jamais à la ligne, le signe se touche sur 44 px, une chute ne porte pas la couleur d'une hausse
  assert.match(STYLE, /\.economie\.u1 \{[^}]*white-space: nowrap/); assert.doesNotMatch(/\.hud \.economie \.cause \{([^}]*)\}/.exec(STYLE)[1], /white-space: normal|max-width/); assert.match(/\.economie \.ouvrir::after \{([^}]*)\}/.exec(STYLE)[1], /height: calc\(44px/);
  assert.notEqual(/\.cause\[data-ton="perte"\][^{]*\{ color: (#\w+)/.exec(STYLE)[1], /\.cause\[data-ton="hausse"\][^{]*\{ color: (#\w+)/.exec(STYLE)[1]);
});

test('194 (c) : la feuille ouverte est celle du gain, avec ou sans boutons, et suit le pouls ; avant le premier pouls, l\'addition', () => {
  const v = vueDe(F.creerLecteur(), pouls(), 299), f = { genre: 'bilan', leve: false, puces: [] };
  for (const options of [{ gain: CAUSE }, { gain: CAUSE, notions: ['morsure'] }]) { const q = feuilleDe(v, f, options); assert.deepEqual(q.vu, CAUSE.feuille.vu); assert.deepEqual(q.pourquoi, CAUSE.feuille.pourquoi); }
  assert.match(net(feuilleDe(v, f, { gain: GAIN({}) }).vu[0]), /^Revenu \+ 14 S$/);
  const { image, r } = ecranA([823, 707]), m = image(CAUSE, { feuille: f }); assert.equal(m.feuille.vu[0], CAUSE.feuille.vu[0]); assert.match(net(r('feuille').textContent), /Ton flocon de départ est vide : 12 S de moins/); assert.equal(r('feuille').getAttribute('data-genre'), 'bilan');
  image({ ...CAUSE, version: 2, feuille: { vu: ['Ton corps tient.'], pourquoi: ['Pertes − 2 S'] } }, { feuille: f }, m); assert.match(net(r('feuille').textContent), /Ton corps tient\..*Pertes − 2 S/s);
  // la même trame, une feuille neuve sous le modèle gardé : sans notions aussi (Éveil)
  const camera = creerCamera({ largeur: v.W, hauteur: v.H, j2: true }), d = disposition(823, 707, {}), de = (gain, s) => modeleHud({ vue: v, etat: { feuille: f }, camera, disposition: d, gain }, s), s = {}; assert.deepEqual(de(CAUSE, s).feuille.vu, CAUSE.feuille.vu);
  const w = vueDe(F.creerLecteur(), pouls(), 300), x = modeleHud({ vue: w, etat: { feuille: f }, camera, disposition: d, gain: { ...CAUSE, version: 3, feuille: { vu: ['Ton corps tient.'], pourquoi: [] } } }, s); assert.deepEqual(x.feuille.vu, ['Ton corps tient.']);
});

test('194 (a, b, c) : au portrait, la rangée est sous l\'addition, et l\'ouvre ; un cœur repu ne prend plus sa place ; le Trésor dit son nom et son verbe', () => {
  const { image, r, clics, d } = ecranA(TAILLES[2]); let m = image(CAUSE);
  assert.equal(r('economie').hidden, true); assert.equal(r('gain').hidden, false); assert.equal(net(r('gain').textContent), 'Flocon de départ vide : − 12 S'); assert.equal(r('gain').getAttribute('data-ton'), 'perte'); assert.equal(net(r('tresor-texte').textContent), 'Trésor baisse à 7 / 15 S', '(refondu, décision 249 c, T2b-19 : « monte à 0 / 15 S » ? ; formes d\'avant : « baisse à 7 / 15 S », « reste à 7 / 15 S », « 7 / 15 S »)');
  const A = d.places.addition, P = m.gain.place, O = d.places.objectif; assert.deepEqual([P.x, P.y, P.l], [A.x, A.y + A.h, A.l]); assert.ok(P.x + P.l <= O.x && P.y + P.h <= d.disque.cy - d.disque.rayon, 'dans le bandeau : ni sur l\'Objectif, ni sur le disque');
  r('gain').declencher('click'); assert.deepEqual(clics, [['bilan']]);
  image(GAIN({ texte: 'Ton corps tient', tresor: 4 })); assert.equal(net(r('gain').textContent), 'Ton corps tient'); assert.equal(net(r('tresor-texte').textContent), 'Trésor 7 / 15 S'); image(GAIN({})); assert.equal(r('gain').hidden, true); assert.equal(net(r('tresor-texte').textContent), 'Trésor 7 / 15 S');
  // (refondu, décision 249 c, 5 : « Cœur repu » ne se dit plus, la ligne du Trésor plein suffit ; formes d'avant : il prenait la place de l'état du corps, et cédait à une cause ; T2b-12, 4 : à neuf dixièmes du plafond)
  const repu = ecranA(TAILLES[2], { coeurs: [{ x: 52, y: 52, tresor: [14, 0, 0], plafond: [15, 0, 0], repu: 1 }] });
  repu.image(GAIN({ texte: 'Ton corps tient' })); assert.equal(repu.r('gain').hidden, false); assert.equal(repu.r('alterne').hidden, true); repu.image(CAUSE); assert.equal(repu.r('gain').hidden, false); assert.equal(repu.r('alterne').hidden, true);
  // une menace tient cet étage : la cause prend la place de l'addition, le temps d'être lue ; l'état du corps se tait
  const menace = ecranA(TAILLES[2], { j2: { ...codeAzur(40, 12), mercisCicatrices: [[2, 0, 480, 1]] } }); m = menace.image(CAUSE); assert.ok(m.menace, 'l\'essai veut une menace');
  assert.equal(menace.r('gain').hidden, true); assert.equal(net(menace.r('addition').textContent), 'Flocon de départ vide : − 12 S'); menace.image(GAIN({ texte: 'Ton corps tient' })); assert.equal(menace.r('gain').hidden, true); assert.match(net(menace.r('addition').textContent), /^Revenu/);
  assert.match(STYLE, /\.hud \.addition::after, \.hud \.gain::after \{ content: "›"/);
});

test('194 (a, b, c) : le panneau s\'élargit pour une cause longue, et la bulle le sait ; au portrait, le nom d\'une structure ne se pose pas sur la rangée', () => {
  const v = vueDe(F.creerLecteur(), pouls(), 299), bulle = { id: 'repu', titre: 'Première fois', texte: 'Ton cœur est repu.', ancre: { genre: 'monde', x: 52, y: 52 } };
  const camera = ([l, h]) => { const c = creerCamera({ largeur: v.W, hauteur: v.H, j2: true }); redimensionner(c, l, h); return c; };
  const large = texte => modeleHud({ vue: v, etat: {}, camera: camera(TAILLES[1]), disposition: disposition(...TAILLES[1], { j2: true, u1: true }), bulle, notions: [], gain: GAIN({ texte }) }).bulle.economie.l;
  assert.equal(large('Ton corps tient'), large('Ton corps garde du sucre'), 'il ne change pas de largeur d\'un pouls à l\'autre'); assert.ok(large('Flocon du haut à gauche donne moins : − 12 S') > large('Ton corps tient') + 20);
  // (la caméra de la page, avec les marges de l'écran, et le joueur qui fait glisser le disque) toute structure dont l'ancre se voit sous le bandeau
  const d = disposition(...TAILLES[2], { j2: true, u1: true }); let vus = 0;
  for (const [dx, dy] of [[0, 0], [10, 0], [0, 8], [10, 8], [0, 14], [0, 20]]) {
    const c = camera(TAILLES[2]); redimensionner(c, ...TAILLES[2], d.marges); poserBoite(c, { cx: v.W / 2, cy: v.H / 2, rayon: v.W / 2 - 2 }); c.cx += dx; c.cy += dy;
    for (let y = 2; y < 60; y += 3) for (let x = 2; x < 90; x += 3) {
      const m = Math.hypot(x - 52, y - 52) > 49 ? null : modeleHud({ vue: v, etat: {}, camera: c, disposition: d, notions: [], emergences: [{ numero: 7, t: 0, rang: 0, nom: 'Tronc', x, y }], gain: CAUSE }), P = m?.gain.place;
      for (const { boite: b, y: ancre } of m?.emergences ?? []) if (ancre >= P.y + P.h + 6) { vus++; assert.ok(b.x >= P.x + P.l || b.x + b.l <= P.x || b.y >= P.y + P.h || b.y + b.h <= P.y, `« Tronc » de (${x}, ${y}) sur la rangée`); }
    }
  }
  assert.ok(vus > 50, `${vus} noms`);
});

test('194 (b) : au bord d\'une ligne, le signe, le nombre et le S restent ensemble (vu au téléphone : « Brûlé par la lampe : − », puis « 72 S »)', () => {
  const r = creerRessenti(), lecteur = F.creerLecteur(); let texte = ''; [pouls(), pouls(), pouls({ lampe: 72 })].forEach((p, k) => { r.trame(vueDe(lecteur, p, 60 * k + 59)); texte = r.modele.gain.texte; });
  assert.ok(texte.endsWith('\u00a0: −\u00a072\u00a0S'), JSON.stringify(texte));
});

test('194 (b, 3) : la carte n\'en dit rien : ni le ressenti qu\'elle dessine, ni le carnet', () => {
  const vus = [], r = creerRessenti(), lecteur = F.creerLecteur(); for (const d of jouer([pouls(), pouls(), pouls({ maigre: 6 }), pouls({ flocons: { 0: 0 }, gisements: G(0, { reste: 0 }) })], { r, lecteur })) vus.push(d);
  assert.deepEqual(vus.map(d => d.carnet), [0, 0, 0, 0]); assert.equal(vus.at(-1).ton, 'perte');
  for (const k of Object.keys(r.modele)) if (k !== 'gain') assert.equal((r.modele[k].length ?? 0), 0, k);
});
