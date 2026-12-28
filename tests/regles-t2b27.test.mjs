// Lot T2b-27 (docs/v2/s1/lot-t2b-20.md, § 21) : trois règles que ses essais ne gardaient plus. Cinq mutations y survivaient : T2b-26 D1, D2 et D3, T2b-27 A5 et E2. Les parties des six lieux ne passent plus par ces scènes,
// depuis qu'un flocon tenu n'attire plus l'Appel ; elles restent possibles, pour une colonie que tu ne tiens qu'en partie ou qu'une part détachée de ton corps occupe. Ces essais les posent à la main.
import test from 'node:test';
import assert from 'node:assert/strict';
import { cibleColonie } from '../src/interface/appel-ici.js';
import { cibleAppel } from '../src/interface/selection.js';
import { corpsTient, gisementDe, retenueDe, bordARecoudre } from '../src/interface/vue-ecran.js';
import { pointVise, versEcran } from '../src/interface/camera.js';
import { PROPRIO_LIBRE, JOUEUR } from '../src/interface/lecteur-trame.js';
import { banc, TOUT } from './aides/ordres-s2c1.mjs';
import { segment, goutte } from './aides/eveil-trame.mjs';

const DOIGTS = [[390, 844], [360, 740], [412, 915]], ARTERE = { numero: 7, t: 'tronc', x: 64, y: 52, cellules: segment(60, 52, 68, 52) };
// le flocon (70, 52), de rayon 2 : treize cases, dont les neuf du haut
const HAUT = [[70, 50], ...segment(69, 51, 71, 51), ...segment(68, 52, 72, 52)], TON = [...goutte(52, 52), ...segment(55, 52, 59, 52)], PONT = segment(60, 52, 64, 52), BOUT = segment(65, 52, 67, 52);
const FLOCONS = [{ numero: 0, x: 30, y: 30, reste: 299, resteInitial: 299 }, { numero: 5, x: 70, y: 52, reste: 200, resteInitial: 200, rayon: 2 }], RETENUE = { retenue: [null, [2, -1, 80, 90, -1, 4, 110, 95, 40]] };
const EN_PARTIE = { corps: [...TON, ...PONT, ...BOUT, ...HAUT.slice(0, 7)] }, DETACHEE = { corps: [...TON, ...BOUT, ...HAUT], delie: { n: 1, x: 66 } };
const page = ([largeur, hauteur], scene, { structures = [], colonie = true } = {}) => banc({ largeur, hauteur, genre: 'doigt', notions: [...TOUT, 'retenue'], monde: { etrangers: [], epingles: [], gisements: FLOCONS, taches: [], structures, jetons: { libres: 2 }, ...(colonie ? { j3: RETENUE } : null), ...scene } });

test('T2b-26, 271 : entre ton cœur et une colonie en partie à toi, la fiche du cœur s\'ouvre et [Appel ici] part du doigt, et non de la colonie ; un flocon libre au même endroit, lui, prend l\'Appel', () => {
  // la colonie (58, 52), deux de ses treize cases à toi
  const pres = { corps: [...goutte(52, 52), ...segment(55, 52, 58, 52)], gisements: [FLOCONS[0], { ...FLOCONS[1], x: 58 }] };
  for (const t of DOIGTS) for (const c of [[55, 50], [55, 54]]) {
    const lire = colonie => { const b = page(t, pres, { colonie }); assert.equal(retenueDe(b.vue, 1) !== null, colonie); b.clic(c); const f = b.etat().feuille; assert.deepEqual([f?.genre, f?.sol?.premier], ['coeur', true], `${t[0]}, ${c}`); return f.sol.cible; };
    assert.deepEqual(lire(true), { x: c[0], y: c[1], typeAppel: 'etendue' }, `${t[0]}, ${c} : la colonie`); assert.equal(lire(false).typeAppel, 'gisement', `${t[0]}, ${c} : le flocon`);
  }
});

test('T2b-26, 271 : à côté d\'une forme, quand le sol nu enverrait l\'Appel à la colonie, [Appel ici] l\'y envoie aussi', () => {
  let vers = 0;
  for (const [nom, scene] of [['en partie', EN_PARTIE], ['part détachée', DETACHEE]]) for (const t of DOIGTS.slice(0, 2)) for (let y = 47; y <= 57; y++) for (let x = 62; x <= 76; x++) {
    const a = page(t, scene, { structures: [ARTERE] }), i = y * a.vue.W + x, m = `${nom}, ${t[0]}, ${x}, ${y}`; if (a.vue.proprio[i] !== PROPRIO_LIBRE || gisementDe(a.vue, i) >= 0) continue;
    a.clic([x, y]); const f = a.etat().feuille; if (f?.genre !== 'structure' || !f.sol) continue;
    const nu = page(t, scene); nu.clic([x, y]); if (nu.soumis[0]?.typeAppel !== 'gisement') continue;   // le même toucher, sans la forme : le sol nu
    vers++; const { type, ...c } = nu.soumis[0]; assert.deepEqual(f.sol.cible, c, m);
  }
  assert.ok(vers >= 3, `${vers} vers la colonie`);
});

test('T2b-27 : le doigt à côté d\'une part détachée posée sur un flocon : l\'Appel vise cette part, pour la recoudre, et non une case libre du flocon', () => {
  for (const t of DOIGTS) {
    const b = page(t, DETACHEE, { colonie: false }), e = versEcran(b.camera, 70.5, 49.5), w = pointVise(b.camera, e.x, e.y), c = cibleAppel(b.vue, w.x, w.y, b.camera.echelle, 14, w);
    assert.deepEqual(c, { x: 70, y: 50, typeAppel: 'gisement' }, `${t[0]}`); assert.equal(b.vue.proprio[50 * b.vue.W + 70], JOUEUR); assert.ok(bordARecoudre(b.vue, 50 * b.vue.W + 70) >= 0, `${t[0]} : détachée`);
  }
});

test('T2b-27, 82 f : l\'[Appel] d\'une colonie dont ton corps n\'a pas le centre va à ce centre ; quand il l\'a, à sa case libre la plus proche', () => {
  for (const t of DOIGTS) {
    const sans = page(t, { corps: [...TON, ...PONT, ...BOUT, ...HAUT.filter(([x, y]) => x !== 70 || y !== 52)] }); assert.notEqual(retenueDe(sans.vue, 1), null); assert.ok(corpsTient(sans.vue, 1), `${t[0]} : huit cases, tenue`);
    assert.deepEqual(cibleColonie(sans.vue, 1), { x: 70, y: 52, typeAppel: 'gisement' }, `${t[0]} : son centre`);
    const avec = page(t, { corps: [...TON, ...PONT, ...BOUT, ...HAUT] }); assert.deepEqual(cibleColonie(avec.vue, 1), { x: 70, y: 53, typeAppel: 'gisement' }, `${t[0]} : la case libre`);
  }
});
