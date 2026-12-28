// Décision 204 du J3 (cahier, § 0.86), critère 204-4, lot T2b-4 : chaque marque de la carte a son mot au survol, au doigt et au clavier ; elle se voit (3 pour 1 au moins contre
// ce qui l'entoure), et ne se reconnaît jamais à sa seule couleur. Au clavier, la croix (C, puis les flèches ; Tab d'épingle en épingle) lit ce qu'elle touche, comme la souris.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { modeleHud, disposition } from '../src/interface/hud.js';
import { COULEURS_SIGNES } from '../src/interface/dessins-signes.js';
import { pageDesSignes } from '../src/interface/legende-signes.js';
import { GENRES_INTENTION as G } from '../src/interface/lecteur-trame.js';
import { codeAzur } from './aides/gestes-s1.mjs';
import { CORPS, AZUR, lire, pageDe } from './aides/signes-206.mjs';
import { banc, CORPS_NU, EPINGLE, NU } from './aides/ordres-s2c1.mjs';

const net = t => (t ?? '').replaceAll('\u00a0', ' '), TAILLES = [[1400, 966], [823, 707], [390, 844]];
const vue = () => lire([], { tic: 300, jetons: { libres: 1 }, j2: { ...codeAzur(CORPS.length, AZUR.length), contact: () => 0, intentionsAutres: [[2, G.coupeEtrangere, 62, 52, 1, 360]] } });

test('204-4 : au clavier, la croix posée sur ce qu\'un signe nomme en dit le mot, comme la souris au même endroit ; ailleurs, elle ne dit rien', () => {
  for (const [l, h] of TAILLES) {
    const v = vue(), q = pageDe(v, { l, h }), d = disposition(l, h, { j2: true, u1: l > h, portraitU1: l <= h }), sortie = {};
    const lu = etat => { const m = modeleHud({ vue: v, etat, camera: q.camera, disposition: d, signes: q.signes }, sortie); return m.lecture === null ? null : m.lecture.lignes.map(net); };
    // (T2b-16, décision 244) Formes d'avant : « Coupe d'Azur dans 3 s »
    const ici = { x: 62, y: 52 }, dit = net(q.au(62, 52)); assert.match(dit, /^Azur te coupe/);
    const croix = lu({ croix: ici }); assert.ok(croix !== null, `${l} : rien`); assert.equal(croix[0], dit, `${l}`);
    assert.equal(lu({ croix: { x: 30, y: 20 } }), null, `${l} : rien là`); assert.equal(lu({ croix: null }), null);
    // une feuille ouverte par Entrée dit déjà tout ; la souris qui lit ailleurs passe avant la croix
    assert.equal(lu({ croix: ici, feuille: { genre: 'corps', x: 62, y: 52 } }), null, `${l} : sa feuille est ouverte`);
    const p = q.au(62, 52), loin = lu({ croix: ici, lecture: { x: l / 2, y: h / 3, doigt: false } }); assert.ok(p !== null && (loin === null || loin[0] !== dit), `${l} : la souris d'abord`);
  }
});
test('204-4 : la croix qui ne bouge pas relit sans rien refaire', () => {
  const v = vue(), q = pageDe(v), d = disposition(1400, 966, { j2: true, u1: true }), sortie = {}, etat = { croix: { x: 62, y: 52 } }, lire1 = () => modeleHud({ vue: v, etat, camera: q.camera, disposition: d, signes: q.signes }, sortie).lecture;
  const a = lire1(), l0 = a.lignes; assert.equal(lire1(), a); assert.equal(lire1().lignes, l0);
});
test('204-4, vu sur la vraie page : une souris qui dort sur la carte ne garde pas la lecture ; la croix la prend dès qu\'elle bouge, la souris la reprend en bougeant', () => {
  // (refondu à la réunion avec 211 a : le sol nu n'a plus rien à lire, la souris se pose sur ton corps ; un signe posé sur lui, comme l'épingle ici, se lit toujours. Forme d'avant : sur le sol nu)
  const mots = [], b = banc({ motSous: (x, y) => mots.find(([c]) => { const p = b.ecran(c); return Math.hypot(p.x - x, p.y - y) < 10; })?.[1] ?? null }), lit = () => b.etat().lecture; b.survol(NU); b.attendre(600); assert.equal(lit(), null, 'le sol nu ne se lit pas'); b.survol(CORPS_NU); b.attendre(600); assert.equal(lit()?.doigt, false, 'la souris posée lit');
  b.touche('KeyC'); assert.ok(b.etat().croix !== null); assert.equal(lit(), null, 'C : la croix lit'); b.attendre(1000); assert.equal(lit(), null, 'la souris dort toujours');
  b.survol(EPINGLE); b.attendre(600); assert.equal(lit(), null, 'sans rien à dire, elle se tait'); b.survol(NU); mots.push([EPINGLE, 'Il attend du sucre.']); b.survol(EPINGLE); b.attendre(600); assert.equal(lit()?.doigt, false, 'elle bouge : elle lit le signe'); b.touche('ArrowRight'); assert.equal(lit(), null, 'une flèche : la croix lit'); b.attendre(1000); assert.equal(lit(), null);
  b.survol(CORPS_NU); b.attendre(600); assert.equal(lit()?.doigt, false); b.touche('Tab'); assert.deepEqual([b.etat().croix.x, b.etat().croix.y], [EPINGLE.x ?? EPINGLE[0], EPINGLE.y ?? EPINGLE[1]]); assert.equal(lit(), null, 'Tab : la croix lit l\'épingle');
  // un doigt qui lit, lui, garde sa lecture
  const d = banc({ genre: 'doigt' }); d.p('bas', d.ecran(NU)); d.attendre(500); assert.equal(d.etat().lecture?.doigt, true); d.touche('KeyC'); assert.equal(d.etat().lecture?.doigt, true);
});

// ---------------------------------------------------------------- ce qui se voit
const canal = c => { const x = c / 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }, clair = hex => { const [r, g, b] = [1, 3, 5].map(k => canal(parseInt(hex.slice(k, k + 2), 16))); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const contraste = (a, b) => { const [x, y] = [clair(a), clair(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
test('204-4 : chaque dessin se voit à 3 pour 1 au moins contre le noir de sa pastille', () => {
  // (la pastille est à 92 % : au pire, sur du blanc)
  const NOIR = '#1a1c18'; for (const nom of ['or', 'bleu', 'orange', 'rouge', 'gris', 'blanc', 'creme']) assert.ok(contraste(COULEURS_SIGNES[nom], NOIR) >= 3, `${nom} : ${contraste(COULEURS_SIGNES[nom], NOIR).toFixed(1)}`);
  assert.ok(contraste(COULEURS_SIGNES.encre, COULEURS_SIGNES.plaque) >= 4.5, 'le mot d\'une alerte sur sa plaque');
});
test('204-4 : sans les couleurs, deux signes ne se ressemblent jamais : chaque dessin de la page « Les signes » a sa forme', () => {
  // une toile qui note chaque appel, sauf la couleur
  const formes = []; let suite = null;
  const toile = new Proxy({}, { get: (_, nom) => (...a) => { suite.push([nom, ...a.flat().map(x => (typeof x === 'number' ? Math.round(x) : x))].join(' ')); }, set: (_, nom, x) => { if (nom !== 'fillStyle' && nom !== 'strokeStyle') suite.push(`${nom} ${x}`); return true; } });
  const element = (role = null) => ({ role, style: {}, setAttribute(nom, x) { if (nom === 'data-signe') formes.push([x, suite = []]); }, getContext: () => toile });
  pageDesSignes((tag, classe, role) => element(role), ['appel', 'poussee', 'morsure']);
  const traces = formes.map(([cle, s]) => [cle, s.join('\n')]); assert.ok(traces.length >= 12, `${traces.length} signes`);
  for (const [cle, t] of traces) for (const [autre, u] of traces) if (cle < autre) assert.notEqual(t, u, `${cle} et ${autre} ne diffèrent que par la couleur`);
});
