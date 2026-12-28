// Décision 249 (c) du J3 (cahier, § 0.131), lot T2b-19 : les panneaux en mots. Neuf lignes que quatre lecteurs neufs n'ont pas comprises ; aucune ligne ne s'ajoute au panneau.
//   1. Les vivres de son cœur : laissé ; la règle qui dit quand aller au cœur d'Azur en décidera. Un temps serait faux une fois sur trois : tools/sondes/temps-vivres-249.mjs.
//   2. Le Trésor garde son nom au téléphone. 3. La Lame sans Appel libre dit « 0 Appel », ou les secondes qui l'en séparent. 4. Ce qu'Azur t'a pris, ce que tu lui as pris, à la place d'« Échanges ».
//   5. « Cœur repu » part des panneaux. 6. L'enceinte et la chair sombre d'Azur ont leur première phrase, comme l'épingle bleue. 7. « Trésor plein » dit le geste.
//   8. Un flocon vide dit où il est, et quoi faire. 9. Les deux traits bleus répondent, et la vitesse nulle se dit « arrêt ».
// Mutations : tools/sondes/mutations-t2b19.mjs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as F from '../src/interface/lecteur-trame.js';
import { creerHud, disposition, modeleHud } from '../src/interface/hud.js';
import { creerEcranJ2 } from '../src/interface/ecran-j2.js';
import { creerCamera, versEcran } from '../src/interface/camera.js';
import { casesBarre } from '../src/interface/ordres.js';
import { aideOrdre } from '../src/interface/textes/ordres.js';
import { BULLES_TEXTES } from '../src/interface/textes/acte1.js';
import { additionNommee } from '../src/interface/textes/eveil.js';
import * as GAINS from '../src/interface/textes/gain.js';
import { GESTES_TRESOR, tresorPlein } from '../src/interface/textes/ressenti.js';
import { LEGENDE_SIGNES } from '../src/interface/textes/signes.js';
import { creerPremieres, SIGNES_DITS } from '../src/interface/premieres.js';
import { GENRES_INTENTION as G } from '../src/interface/lecteur-trame.js';
import { creerSignes } from '../src/interface/signes.js';
import { creerDocument, role } from './aides/dom.mjs';
import { relever, decrireManques } from './aides/lexique.mjs';
import { corpsSur, GISEMENTS, jouer, pouls, vueDe } from './aides/gain-194.mjs';
import { codeAzur } from './aides/gestes-s1.mjs';
import { griser } from './aides/viser-163.mjs';
import { AZUR, CORPS, lire, pageDe } from './aides/signes-206.mjs';

const net = t => (t ?? '').replaceAll('\u00a0', ' ').replaceAll('’', '\''), TAILLES = [[1400, 966], [823, 707], [390, 844]], { ligneTresor, SENS_TRESOR: S } = GAINS, termeEchanges = (x, souche) => GAINS.termeEchanges?.(x, souche);
const conforme = t => { const m = relever(net(t)); assert.deepEqual(m, [], decrireManques(t, m)); };
const dits = (t, attendu, pourquoi) => { assert.equal(net(t), attendu, pourquoi); conforme(t); };
/** La page de l'acte I à une taille : le pouls `o`, les notions `notions` ; `image(gain)` la refait. */
function page([l, h], o = {}, { notions = ['morsure'], tic = 299, gain = null, retouche = () => {} } = {}) {
  const v = vueDe(F.creerLecteur(), pouls({ tresor: 7, ...o }), tic), camera = creerCamera({ largeur: v.W, hauteur: v.H, j2: true }), controle = { bouton: () => true, etat: () => ({ jalons: [] }) }; retouche(v);
  const doc = creerDocument(), hud = creerHud({ document: doc, racine: doc.body, controle }), R = { u1: true, notions, barre: casesBarre(notions) }, d = disposition(l, h, { j2: true, ...R });
  const j2 = creerEcranJ2({ document: doc, hud: hud.racine, controle }); hud.disposer(l, h, R); j2.disposer(l, h, R);
  const etat = { jalons: [] }, m = modeleHud({ vue: v, etat, camera, disposition: d, notions, gain }); hud.image(m); j2.image(m, v, camera, etat);
  return { d, m, v, hud, j2, camera, r: n => role(hud.racine, n), texte: n => net(role(hud.racine, n)?.textContent), la: n => { const e = role(hud.racine, n); return e !== null && e !== undefined && e.hidden !== true; } };
}
const GAIN = o => ({ texte: '', ton: 'etat', cause: null, tresor: 0, feuille: null, version: 1, ...o });

// ---------------------------------------------------------------- 2. le mot Trésor, au téléphone
test('249 c, 2 : au téléphone aussi, la ligne dit « Trésor » ; « monte à 0 » ne se dit pas', () => {
  for (const etroit of [false, true]) {
    dits(ligneTresor('7 / 15 S', S.monte, etroit), 'Trésor monte à 7 / 15 S', 'forme d\'avant, au téléphone : « monte à 7 / 15 S »'); dits(ligneTresor('7 / 15 S', S.baisse, etroit), 'Trésor baisse à 7 / 15 S'); dits(ligneTresor('7 / 15 S', S.reste, etroit), 'Trésor reste à 7 / 15 S');
    dits(ligneTresor('7 / 15 S', 0, etroit), 'Trésor 7 / 15 S'); dits(ligneTresor('0 / 15 S', S.monte, etroit), 'Trésor 0 / 15 S', 'un lecteur : « monte à 0 » ne se comprend pas'); dits(ligneTresor('0 / 15 S', S.baisse, etroit), 'Trésor baisse à 0 / 15 S'); dits(ligneTresor('10 / 15 S', S.monte, etroit), 'Trésor monte à 10 / 15 S', 'dix n\'est pas zéro');
  }
  // où va le gain a sa ligne dessous : au téléphone, celle-ci n'en dit rien
  dits(ligneTresor('7 / 15 S', S.corps, true), 'Trésor 7 / 15 S', 'forme d\'avant : « reste à 7 / 15 S »'); dits(ligneTresor('7 / 15 S', S.sucre, true), 'Trésor 7 / 15 S'); dits(ligneTresor('7 / 15 S', S.corps), 'Trésor 7 / 15 S : le gain va au corps');
  for (const [sens, t] of [[S.monte, 'Trésor monte à 7 / 15 S'], [S.corps, 'Trésor 7 / 15 S'], [0, 'Trésor 7 / 15 S']]) assert.equal(page(TAILLES[2], {}, { gain: GAIN({ texte: 'Ton corps tient', tresor: sens }) }).texte('tresor-texte'), t);
});

// ---------------------------------------------------------------- 3. la Lame sans Appel libre
const verrou = (...L) => ({ jetons: { libres: 0, verrous: L }, epingles: [{ numero: 1, x: 60, y: 40, t0: 100 }, { numero: 2, x: 40, y: 60, t0: 100 }] });
test('249 c, 3 : sans Appel libre, la case de la Lame dit pourquoi et jusqu\'à quand : « 0 Appel », ou les secondes qui l\'en séparent ; elle garde son mot', () => {
  const notions = ['appel', 'coupe', 'morsure', 'poussee'];
  for (const taille of TAILLES) {
    const lame = p => p.r('barre-ordres').children.find(b => b.getAttribute('data-ordre') === 'lame'), compte = p => net(lame(p).children.find(c => c.className === 'signe').textContent);
    const q = page(taille, verrou({ fin: 414 }, { fin: 700 }), { notions }); assert.equal(lame(q).getAttribute('data-prive'), '1'); assert.equal(compte(q), '12 s', `${taille}`); assert.match(net(lame(q).textContent), /Lame/); assert.equal(net(lame(q).getAttribute('aria-label')), 'Lame, prochain Appel dans 12 s');
    // tous tes Appels sont à des épingles : aucun compte ne court
    const p = page(taille, { jetons: { libres: 0 }, epingles: [1, 2, 3].map(n => ({ numero: n, x: 40 + 8 * n, y: 40, t0: 100 })) }, { notions }); assert.equal(compte(p), '0 Appel'); assert.match(net(lame(p).textContent), /Lame/); assert.equal(net(lame(p).getAttribute('aria-label')), 'Lame, 0 Appel libre');
    // un Appel attend déjà le premier qui se libère : celui d'après ; il n'y en a pas d'autre : « 0 Appel »
    const pris = { fin: 340, x: 30, y: 12, type: 1 }; assert.equal(compte(page(taille, verrou(pris, { fin: 419 }), { notions })), '12 s'); assert.equal(compte(page(taille, verrou(pris), { notions })), '0 Appel');
    // l'Appel que ta Lame a pris à une rivale revient en dix-huit secondes : il compte aussi, le plus proche des deux ; celui d'une Morsure n'a pas d'heure
    const garde = (fin, cause) => ({ j2: { epinglesJetons: [...Array(F.JJ_PREMIERE).fill([F.VIDE]), [0, -1, 0], [0, -1, 0], [2, fin, cause]] } }), C = F.CAUSES_JETON;
    assert.equal(compte(page(taille, { ...verrou(), ...garde(460, C.coupeEtrangere) }, { notions })), '17 s'); assert.equal(compte(page(taille, { ...verrou({ fin: 330 }), ...garde(460, C.coupeEtrangere) }, { notions })), '4 s'); assert.equal(compte(page(taille, { ...verrou(), ...garde(-1, C.morsure) }, { notions })), '0 Appel');
    // le même écran, l'Appel venu : son dessin revient, et la case perd ses tirets
    const { hud, j2, camera, d } = q, w = vueDe(F.creerLecteur(), pouls({ tresor: 7, jetons: { libres: 1 } }), 420), e = { jalons: [] }, m = modeleHud({ vue: w, etat: e, camera, disposition: d, notions }); hud.image(m); j2.image(m, w, camera, e);
    assert.deepEqual([lame(q).getAttribute('data-prive'), compte(q), lame(q).children.find(c => c.className === 'signe').getAttribute('data-compte'), lame(q).getAttribute('aria-label') ?? null], ['0', '', '0', null]);
    // un Appel libre : son dessin, sans un mot de plus
    const r = page(taille, { jetons: { libres: 1 } }, { notions }); assert.equal(lame(r).getAttribute('data-prive'), '0'); assert.equal(compte(r), ''); assert.equal(net(lame(r).children.find(c => c.className === 'mot').textContent), 'Lame');
  }
});
test('249 c, 3 : la ligne du bas dit la même chose, au survol et quand on l\'arme', () => {
  dits(aideOrdre({ lame: true }, 0, 0, 12).texte, 'Sans Appel libre, la Lame ne coupe que ton corps. Prochain Appel dans 12 s.'); dits(aideOrdre({ lame: true }, 0, 0, -1).texte, 'Sans Appel libre, la Lame ne coupe que ton corps.'); assert.doesNotMatch(aideOrdre({ lame: true }, 1, 0, 12).texte, /Prochain/);
});

// ---------------------------------------------------------------- 4. les échanges
const DEUX = { ...codeAzur(40, 1), souches: [...codeAzur(40, 1).souches, [3, 3, 30, 0, 0, -1, 1, 1, 5000, 2000]] }, ACTE2 = { coeurs: [{ x: 52, y: 52, tresor: [7, 2, 0], plafond: [15, 10, 0] }] };
test('249 c, 4 : ce qu\'Azur t\'a pris, ce que tu lui as pris : le mot dit qui et quoi, et rien ne s\'écrit quand rien n\'est pris', () => {
  dits(termeEchanges(-2, 2), 'Pris par Azur − 2', 'forme d\'avant : « Échanges − 2 » : avec qui, quoi ?'); dits(termeEchanges(3, 2), 'Pris à Azur + 3'); assert.equal(termeEchanges(0, 2), ''); dits(termeEchanges(-2, 0), 'Pris par elles − 2'); dits(termeEchanges(4, 0), 'Pris aux rivales + 4');
  const de = (x, mot) => net(additionNommee({ revenu: 28, entretien: -16, pertes: -3, echanges: x, mot })); assert.equal(de(-2, 'Pris par Azur − 2'), 'Revenu + 28 · Entretien − 16\nPertes − 3 · Pris par Azur − 2'); assert.equal(de(0, ''), 'Revenu + 28 · Entretien − 16\nPertes − 3'); assert.equal(de(-2), 'Revenu + 28 · Entretien − 16\nPertes − 3 · Échanges − 2', 'à l\'acte II, où un Troc est un échange');
  const azur = { etrangers: [[70, 70, 2], [71, 70, 2]], j2: codeAzur(40, 2) };
  for (const taille of TAILLES.slice(0, 2)) {
    assert.match(page(taille, { ...azur, cede: 8 }).texte('economie-addition'), /Pertes .*· Pris par Azur − 4$/); assert.match(page(taille, { ...azur, pris: 5 }).texte('economie-addition'), /· Pris à Azur \+ 5$/);
    assert.doesNotMatch(page(taille, azur).texte('economie-addition'), /Échanges|Pris/);
    // deux rivales : l'écran ne sait pas laquelle ; un second nutriment (l'acte II) : un Troc est un échange, et le mot reste
    assert.match(page(taille, { ...azur, etrangers: [[70, 70, 2], [80, 70, 3]], j2: DEUX, cede: 8 }).texte('economie-addition'), /· Pris par elles − 4$/); assert.match(page(taille, { ...azur, cede: 8, ...ACTE2 }).texte('economie-addition'), /· Échanges − 4$/);
  }
});

// ---------------------------------------------------------------- 5. « Cœur repu »
test('249 c, 5 : « Cœur repu » n\'est plus au panneau ni au bandeau : « Trésor 15 / 15 S » le dit ; sa bulle parle du Trésor plein', () => {
  const repu = { coeurs: [{ x: 52, y: 52, tresor: [15, 0, 0], plafond: [15, 0, 0], repu: 1 }] };
  for (const taille of TAILLES) { const q = page(taille, repu); for (const n of ['economie', 'alterne', 'addition']) if (q.la(n)) assert.doesNotMatch(q.texte(n), /repu/i, `${taille} : ${n}`); if (taille !== TAILLES[2]) assert.match(q.texte('economie'), /Trésor 15 \/ 15 S/); else assert.equal(q.la('alterne'), false, 'la place reste à un bras coupé'); }
  dits(BULLES_TEXTES.repu.texte(), 'Ton Trésor est plein, ton cœur n\'en prend plus. Touche cette épingle, la marque de ton Appel : sa feuille offre [Poussée].');
});

// ---------------------------------------------------------------- 6. l'enceinte, la chair sombre, l'épingle bleue
const rang = cle => SIGNES_DITS.indexOf(cle), nom = cle => LEGENDE_SIGNES.find(s => s.cle === cle)?.nom, ouvert = v => { v.revele.fill(1); return v; };
test('249 c, 6 : l\'enceinte a sa première phrase, celle de la souris, au mur le plus proche de ton cœur ; un signe neuf va à la fin', () => {
  assert.deepEqual(SIGNES_DITS.slice(-3), ['mur', 'grise', 'plaie'], '(refondu, décision 260 d) la plaie d\'une coupe vient après eux'); assert.equal(nom('mur'), 'Pierre grise'); assert.equal(nom('grise'), 'Chair sombre'); assert.equal(nom('ordreAzur'), 'Épingle bleue');
  // un mur dans le lieu, à côté de son corps ; le bord du plat, lui, n'est pas l'enceinte
  const mure = v => { ouvert(v); for (let y = 40; y <= 46; y++) for (let x = 40; x <= 42; x++) v.proprio[y * v.W + x] = F.PROPRIO_MUR; return v; };
  for (const [l, h] of TAILLES) {
    const signes = creerSignes(), q = pageDe(mure(lire([], { taches: [] })), { signes, l, h }), o = q.signes.premiers[rang('mur')]; assert.ok(o !== null, `${l}`); assert.ok(o.wx >= 40 && o.wx <= 42 && o.wy >= 40 && o.wy <= 46, `${o.wx}, ${o.wy}`);
    dits(q.signes.phraseDuSigne(o), 'Un mur : aucun bras n\'y passe.'); assert.equal(net(q.au(o.wx, o.wy)), net(q.signes.phraseDuSigne(o)));
    assert.equal(pageDe(ouvert(lire([], { taches: [] })), { l, h }).signes.premiers[rang('mur')], null, 'le bord du plat ne compte pas');
  }
});
test('249 c, 6 : de deux murs, le plus proche de ton cœur, puis l\'autre quand un panneau couvre le premier ; il ne parle pas pendant que le carnet parle, la chair sombre si', () => {
  const v = ouvert(lire([], { taches: [] })), bloc = (x0, y0) => { for (let y = y0; y <= y0 + 3; y++) for (let x = x0; x <= x0 + 3; x++) v.proprio[y * v.W + x] = F.PROPRIO_MUR; }; bloc(30, 50); bloc(60, 80);
  const q = pageDe(v), o = q.signes.premiers[rang('mur')]; assert.deepEqual([o.wx, o.wy], [33, 52], 'la cellule la plus proche'); const p = versEcran(q.camera, 32, 52);
  const c = pageDe(v, { boites: [{ x: p.x - 60, y: p.y - 60, l: 120, h: 120 }] }).signes.premiers[rang('mur')]; assert.deepEqual([c.wx, c.wy], [60, 80], 'le premier est sous un panneau');
  // une enceinte ouverte face à ton cœur : la bulle dit « aucun bras n'y passe », et ses coins ne sont jamais sur la brèche (vu à l'image : la cellule la plus proche en était le bord)
  { const o1 = ouvert(lire([], { taches: [] })); for (let y = 30; y <= 74; y++) if (y < 51 || y > 53) for (let x = 70; x <= 71; x++) o1.proprio[y * o1.W + x] = F.PROPRIO_MUR; for (const [l, h] of TAILLES) { const m = pageDe(o1, { l, h }).signes.premiers[rang('mur')]; assert.ok(m !== null, `${l}`); assert.ok(m.wx >= 70 && m.wx <= 71 && Math.abs(m.wy - 52) >= 7 && m.wy >= 36 && m.wy <= 68, `${l} : ${m.wx}, ${m.wy}, ni à la brèche ni à un bout`); } }
  for (const [cle, calme, dit] of [['mur', false, false], ['mur', true, true], ['grise', false, true]]) { const P = creerPremieres(), s = { premiers: SIGNES_DITS.map(k => (k === cle ? { wx: 1, wy: 1 } : null)), phraseDuSigne: () => 'x' }; for (let t = 0; t <= 20; t++) P.trame(t, t / 10, s, calme); assert.equal(P.bulle() !== null, dit, `${cle}, ${calme}`); }
  // ce qui presse passe devant : l'enceinte se dit la dernière
  const P = creerPremieres(), s = { premiers: SIGNES_DITS.map(k => (['mur', 'grise', 'odeur', 'ordreAzur'].includes(k) ? { wx: 1, wy: 1 } : null)), phraseDuSigne: () => 'x', soucheDuSigne: () => 2 }, L = []; for (let t = 0; t <= 500; t++) { P.trame(t, t / 10, s, true); P.avancer(t / 10); const b = P.bulle(); if (b !== null && L.at(-1) !== b.titre) L.push(b.titre); }
  assert.deepEqual(L, ['Ordre d\'Azur', 'Bras coupé d\'Azur', 'Un flocon caché', 'Un mur'], '(décision 254 b 7, T2b-20) le titre dit ce que c\'est ; forme d\'avant, le nom du dessin : « Épingle bleue », « Chair sombre », « Tache jaune floue », « Pierre grise »');
});
test('249 c, 6 : la chair d\'Azur coupée de son cœur a sa première phrase, celle de la souris ; une part à qui un second cœur est promis a déjà la sienne', () => {
  const v = griser(ouvert(lire([], { taches: [] })), AZUR.slice(0, 10)), q = pageDe(v), o = q.signes.premiers[rang('grise')]; assert.ok(o !== null); assert.match(net(q.signes.phraseDuSigne(o)), /^Bras coupé d'Azur : plus rien ne le relie à son cœur/, '(décision 251 c, 4) forme d\'avant : « Reste d\'Azur : coupé de son cœur »'); assert.equal(net(q.au(o.wx, o.wy)), net(q.signes.phraseDuSigne(o)));
  assert.equal(pageDe(ouvert(lire([], { taches: [] }))).signes.premiers[rang('grise')], null);
  // une miette ne se voit pas : la phrase attend six cellules d'un seul tenant (dix fois sur douze parties, elle se disait d'une à cinq cellules, et ne revenait plus)
  const seul = n => pageDe(griser(ouvert(lire([], { taches: [] })), [...AZUR].sort((a, b) => a[1] - b[1] || a[0] - b[0]).slice(0, n))).signes.premiers[rang('grise')]; for (const n of [1, 5]) assert.equal(seul(n), null, `${n} cellules`); assert.ok(seul(6) !== null); assert.ok(seul(12) !== null);
  // une part tranchée à qui un second cœur est promis : son signe a sa phrase, et la chair sombre n'en dit pas une autre
  const part = []; for (let y = 30; y < 36; y++) for (let x = 80; x < 86; x++) part.push([x, y]);
  const etrangers = [...AZUR, ...part.map(([x, y]) => [x, y, 2])], promise = pageDe(ouvert(griser(lire([], { tic: 300, corps: CORPS, etrangers, gisements: [], taches: [], s1: { vivres: [-1, -1, 60, 32, 0, 0], seconds: [[2, F.ETATS_SECOND.attend, 82, 32, 480, 36, 1, 1]], presse: [-1, -1, -1, -1, -1, -1] }, j2: codeAzur(CORPS.length, etrangers.length) }), part)));
  assert.ok(promise.signes.premiers[rang('nait')] !== null); assert.equal(promise.signes.premiers[rang('grise')], null);
  // la phrase suit le monde : la part est revenue à son cœur
  v.cellules.fill(0); assert.equal(q.signes.phraseDuSigne(o), null);
});

test('249 c, 6 : la bulle de la chair sombre montre la chair sombre : ses coins sont dans le gros de la part, non au bout qui te touche ; ils n\'en changent pas tant que la cellule y est', () => {
  // un bras fin te touche, et finit par sept cellules sur sept. Vu à l'image : les coins étaient sur la cellule qui touche, et encadraient ton corps jaune et la chair bleue
  const fin = [...Array(6)].map((_, k) => [67 + k, 53]), gros = []; for (let y = 50; y <= 56; y++) for (let x = 73; x <= 79; x++) gros.push([x, y]);
  const vue = (part, tic = 300) => griser(ouvert(lire([], { taches: [], tic, etrangers: part.map(([x, y]) => [x, y, 2]), j2: codeAzur(CORPS.length, part.length) })), part), lu = (v, o) => { const q = pageDe(v, o), m = q.signes.premiers[rang('grise')]; return m === null ? null : [m.wx, m.wy]; };
  for (const [l, h] of TAILLES) assert.deepEqual(lu(vue([...fin, ...gros]), { l, h }), [76, 53], `${l}`);
  // la part s'use par un bord : les coins ne la suivent pas à chaque tic
  const signes = creerSignes(); assert.deepEqual(lu(vue([...fin, ...gros]), { signes }), [76, 53]); const usee = gros.filter(([x]) => x < 78); assert.deepEqual(lu(vue([...fin, ...usee], 301), { signes }), [76, 53], 'la même cellule'); assert.deepEqual(lu(vue([...fin, ...usee]), {}), [74, 53], 'sans elle, là où il y en a le plus');
  // cette cellule morte : là où il y en a le plus ; et une autre part, plus loin, ne prend jamais les coins de celle que l'écran nomme
  const sans = [...fin, ...usee].filter(([x, y]) => x !== 76 || y !== 53), m = lu(vue(sans, 302), { signes }); assert.ok(m !== null && m[0] >= 73 && m[0] <= 77 && !(m[0] === 76 && m[1] === 53), `${m}`);
  const loin = []; for (let y = 76; y <= 84; y++) for (let x = 60; x <= 68; x++) loin.push([x, y]); assert.deepEqual(lu(vue([...fin, ...gros, ...loin])), [76, 53]);
});

// ---------------------------------------------------------------- 7. « Trésor plein »
test('249 c, 7 : « Trésor plein » dit le geste, par le nom du bouton ; un seul geste, le premier qui se fait', () => {
  dits(tresorPlein([GESTES_TRESOR[0]]), 'Trésor plein : touche une épingle, puis [Poussée]', 'forme d\'avant : « Trésor plein : dépense-le (Poussée) »');
  dits(tresorPlein(GESTES_TRESOR), 'Trésor plein : touche une épingle, puis [Poussée]'); dits(tresorPlein([GESTES_TRESOR[2]]), 'Trésor plein : déplace ton cœur, 2 S par pas'); dits(tresorPlein([GESTES_TRESOR[1]]), 'Trésor plein : exprime une carte');
});

// ---------------------------------------------------------------- 8. un flocon vide
test('249 c, 8 : un flocon vide dit où il est, et quoi faire ; sa part est au détail', () => {
  const vide = n => GISEMENTS.map(g => (g.numero === n ? { ...g, reste: 0 } : { ...g })), chute = (n, o = {}) => jouer([pouls({ flocons: { 0: 7, 3: 7 } }), pouls({ flocons: { 0: 7, 3: 7 } }), pouls({ flocons: { [3 - n]: 7 }, gisements: vide(n), ...o })]).at(-1);
  const q = chute(0); dits(q.texte, 'Flocon sous ton cœur vide : vises-en un autre', 'forme d\'avant : « Flocon de départ vide : − 7 S » : lequel, et quoi faire ?'); assert.match(q.vu[0], /^Le flocon sous ton cœur est vide : 7 S de moins/);
  dits(chute(3).texte, 'Flocon du bas vide : vises-en un autre');
  // (réuni avec T3-3, décision 245 b : son nom est sa place dans la boîte, le même toute la partie ; forme d'avant : vu de ton cœur, qui marche, « Flocon de gauche » quand ton cœur l'a quitté vers la droite)
  // ton cœur a quitté le flocon du départ : il se nomme d'où il est, comme les autres. (T2b-2) Au milieu de la boîte : « du milieu » ; forme d'avant : « Flocon de départ »
  const loin = { coeurs: [{ x: 66, y: 52, tresor: [7, 0, 0], plafond: [15, 0, 0] }] }, P = [pouls({ flocons: { 0: 7, 3: 7 } }), pouls({ flocons: { 0: 7, 3: 7 }, ...loin }), pouls({ flocons: { 0: 7, 3: 7 }, ...loin }), pouls({ flocons: { 3: 7 }, gisements: vide(0), ...loin })];
  const place = O => P.map((p, k) => (k === 3 ? { ...p, gisements: vide(0).map(g => ({ ...g, ...O[g.numero] })) } : p)); dits(jouer(P).at(-1).texte, 'Flocon du milieu vide : vises-en un autre');
  dits(jouer(place({ 0: { x: 26, y: 52 }, 2: { x: 52, y: 20 } })).at(-1).texte, 'Flocon de gauche vide : vises-en un autre');
  // un autre à gauche aussi, aussi loin que lui : aucun côté ne le montre, et son nom d'avant lui reste
  dits(jouer(place({ 0: { x: 30, y: 52 }, 2: { x: 26, y: 52 } })).at(-1).texte, 'Flocon de départ vide : vises-en un autre');
  // celui qui est sous ton cœur a déjà son nom : il ne dispute pas la droite à un autre, même quand ton cœur est une cellule à sa gauche
  const droite = GISEMENTS.map(g => (g.numero === 3 ? { ...g, x: 81, y: 42 } : { ...g })), D = o => pouls({ coeurs: [{ x: 51, y: 52, tresor: [7, 0, 0], plafond: [15, 0, 0] }], gisements: droite.filter(g => g.numero !== 1), ...o });
  dits(jouer([D({ flocons: { 0: 7, 3: 7 } }), D({ flocons: { 0: 7, 3: 7 } }), D({ flocons: { 0: 7 }, gisements: droite.filter(g => g.numero !== 1).map(g => (g.numero === 3 ? { ...g, reste: 0 } : g)) })]).at(-1).texte, 'Flocon de droite vide : vises-en un autre');
  // (réunion avec T3-3 : ajouté) de même quand ton cœur et lui sont à gauche de la boîte : l'autre flocon de gauche est « de gauche », pas « du haut à gauche »
  const G2 = n => vide(n).map(g => (g.numero === 0 ? { ...g, x: 26, y: 52 } : g.numero === 2 ? { ...g, x: 30, y: 40 } : g)), Q = o => pouls({ flocons: { 0: 7, 2: 7 }, coeurs: [{ x: 26, y: 52, tresor: [7, 0, 0], plafond: [15, 0, 0] }], gisements: G2(-1), ...o });
  dits(jouer([Q(), Q(), Q({ flocons: { 0: 7 }, gisements: G2(2) })]).at(-1).texte, 'Flocon de gauche vide : vises-en un autre');
  // il ne le dit que d'un flocon vide : perdu, il garde sa part, et se reprend
  dits(jouer([pouls({ flocons: { 0: 7, 3: 7 }, corps: corpsSur([3]) }), pouls({ flocons: { 0: 7, 3: 7 }, corps: corpsSur([3]) }), pouls({ flocons: { 0: 7 } })]).at(-1).texte, 'Flocon du bas perdu : − 7 S');
});

test('249 c, 8 : au téléphone, la cause garde ses deux lignes : un nom trop long avec son conseil va au détail, que la rangée ouvre', () => {
  const VIDE = { famille: GAINS.FAMILLES.flocon, etat: GAINS.ETATS_FLOCON.vide, hausse: false, nom: 0, part: 7 }, dite = (texte, cause, taille) => { const q = page(taille, {}, { gain: GAIN({ texte, ton: 'perte', cause }) }); return taille === TAILLES[2] ? net(q.m.gain.texte) : q.texte('economie-cause'); };
  // mesuré dans la vraie page à 390 : trois lignes pour les trois premières, deux pour les trois autres
  for (const [t, bref] of [['Flocon sous ton cœur vide : vises-en un autre', true], ['Flocon de gauche vide : vises-en un autre', true], ['Flocon du haut à gauche vide : vises-en un autre', true], ['Flocon du haut vide : vises-en un autre', false], ['Flocon du bas vide : vises-en un autre', false], ['Flocon riche vide : vises-en un autre', false]]) {
    assert.equal(dite(t, VIDE, TAILLES[2]), bref ? 'Flocon vide : vises-en un autre' : t); for (const taille of TAILLES.slice(0, 2)) assert.equal(dite(t, VIDE, taille), t, 'le panneau a la place'); }
  conforme('Flocon vide : vises-en un autre');
  // (T3-6, mesuré dans la vraie page à 390 : la rangée tient deux lignes, et 65 des 156 phrases d'un flocon en prenaient trois, dès trente-sept signes, sur les puces d'à côté) un nom long s'efface devant ce
  // qui arrive ; une phrase courte garde le sien. Forme d'avant : « Flocon du haut à gauche moins tenu : − 4 S » restait entier
  const PERTE = { ...VIDE, etat: GAINS.ETATS_FLOCON.moins }, DEUX_LIGNES = 36;
  for (const [t, bref] of [['Flocon du haut à gauche moins tenu : − 4 S', 'Flocon moins tenu : − 4 S'], ['Flocon sous ton cœur coupé de toi : − 24 S', 'Flocon coupé de toi : − 24 S'], ['Flocon du bas à gauche perdu : − 24 S', 'Flocon perdu : − 24 S'], ['Flocon de gauche moins tenu : − 4 S', null]]) {
    const etat = GAINS.ETATS_FLOCON[t.includes('moins tenu') ? 'moins' : t.includes('coupé') ? 'coupe' : 'perdu'], c = { ...PERTE, etat, part: t.includes('24') ? 24 : 4 }; assert.equal(dite(t, c, TAILLES[2]), bref ?? t); assert.ok((bref ?? t).length <= DEUX_LIGNES); for (const taille of TAILLES.slice(0, 2)) assert.equal(dite(t, c, taille), t, 'le panneau a la place'); if (bref !== null) conforme(bref); }
  const H = { ...PERTE, nom: 5, hausse: true, part: 24 }; assert.equal(dite('Flocon du haut à gauche te nourrit : + 24 S', H, TAILLES[2]), 'Flocon te nourrit : + 24 S'); assert.equal(dite('Colonie du haut à gauche coupée de toi : − 4 S', { ...PERTE, etat: GAINS.ETATS_FLOCON.coupe, nom: GAINS.COLONIE + 5, part: 4 }, TAILLES[2]), 'Colonie coupée de toi : − 4 S');
  // les autres causes gardent leur phrase
  const autre = 'Usé contre un bras coupé d\'Azur : − 120 S'; assert.equal(dite(autre, { ...VIDE, famille: GAINS.FAMILLES.combat }, TAILLES[2]), autre); assert.equal(dite('Ton corps garde du sucre, et grandit encore', null, TAILLES[2]), 'Ton corps garde du sucre, et grandit encore');
});

// ---------------------------------------------------------------- 9. les deux traits bleus, la vitesse nulle
test('249 c, 9 : les deux traits bleus d\'une coupe annoncée répondent, et la phrase des ciseaux les nomme ; sans eux, elle n\'en dit rien', () => {
  const j2 = { ...codeAzur(CORPS.length, AZUR.length), contact: () => 0, intentionsAutres: [[2, G.coupeEtrangere, 66, 53, 1, 360]] }, S1 = { traitsAnnonces: [[2, 360, 60, 48, 60, 56]] };
  for (const [l, h] of TAILLES) {
    const q = pageDe(lire([], { tic: 300, taches: [], j2, s1: S1 }), { l, h }), dit = net(q.au(60, 48)); assert.match(dit, /^Azur te coupe dans 6 s, le long des deux traits bleus\. /, `${l}`); conforme(dit);
    assert.equal(net(q.signes.phraseDuSigne(q.signes.premiers[rang('ciseaux')])), dit); assert.equal(q.au(60, 30), null, 'à côté, rien');
    const sans = pageDe(lire([], { tic: 300, taches: [], j2 }), { l, h }); assert.match(net(sans.signes.phraseDuSigne(sans.signes.premiers[rang('ciseaux')])), /^Azur te coupe dans 6 s\. /);
  }
});
test('249 c, 9 : la vitesse nulle se dit « arrêt », et non « × 0 »', () => {
  const v = vueDe(F.creerLecteur(), pouls(), 299), camera = creerCamera({ largeur: v.W, hauteur: v.H, j2: true }), d = disposition(1400, 966, { j2: true, u1: true });
  assert.equal(modeleHud({ vue: v, etat: {}, camera, disposition: d, notions: [], vitesse: { choisie: 0, effective: null } }).temps.vitesse, 'arrêt', 'forme d\'avant : « × 0 »'); assert.match(net(modeleHud({ vue: v, etat: {}, camera, disposition: d, notions: [], vitesse: { choisie: 1, effective: null } }).temps.vitesse), /× 1/);
});

// ---------------------------------------------------------------- aucune ligne de plus
test('249 c : aucune rangée ne s\'ajoute au panneau Économie, et rien n\'y dépasse la plus longue ligne d\'avant', () => {
  for (const taille of TAILLES.slice(0, 2)) {
    const q = page(taille, { etrangers: [[70, 70, 2]], j2: codeAzur(40, 1), cede: 8, coeurs: [{ x: 52, y: 52, tresor: [15, 0, 0], plafond: [15, 0, 0], repu: 1 }], s1: { budget: [0, 0, 3] } }, { gain: GAIN({ texte: 'Flocon du haut à gauche vide : vises-en un autre', ton: 'perte' }) });
    assert.equal(net(q.texte('economie-addition')).split('\n').length, 2, 'deux lignes, comme avant'); for (const l of [q.texte('economie-cause'), q.texte('economie-tresor-texte'), q.texte('economie-plein'), ...q.texte('economie-addition').split('\n')]) assert.ok((l ?? '').length <= 50, l);
  }
});
