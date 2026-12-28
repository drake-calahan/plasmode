// Lot T3-3, point 3 (décision 242 c du cahier du J3) : rien de neuf depuis deux pouls, l'écran propose [× 4] ; touché, le jeu va quatre fois plus vite, et reprend seul sa vitesse au premier événement. Un joueur neuf a
// regardé le dédale 113 s de suite sans rien à décider. Mutations qui doivent faire échouer un essai : tools/sondes/mutations-t33.mjs (V).
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import * as F from '../src/logique/trame-format.js';
import { CALME, creerCalme } from '../src/interface/calme.js';
import { creerControle } from '../src/interface/controle.js';
import { creerCamera, poserBoite, redimensionner } from '../src/interface/camera.js';
import { creerHud, disposition, modeleHud, STYLE } from '../src/interface/hud.js';
import { creerEcranJ2 } from '../src/interface/ecran-j2.js';
import { DUREE_BULLE, LUE } from '../src/interface/rencontres.js';
import { BULLE_CALME, SIGNES_BOUTONS } from '../src/interface/textes/acte1.js';
import { ETIQUETTES } from '../src/interface/textes/eveil.js';
import { AZUR, banc, COEUR, CORPS } from './aides/ordres-s2c1.mjs';
import { codeAzur } from './aides/gestes-s1.mjs';
import { creerDocument, role } from './aides/dom.mjs';
import { decrireManques, relever } from './aides/lexique.mjs';

const net = t => t.replaceAll('\u00a0', ' '), FLOCONS = [{ numero: 0, x: 52, y: 52, tenu: 1, rayon: 3, reste: 200, resteInitial: 300 }, { numero: 1, x: 70, y: 40, tenu: 0, rayon: 3, reste: 200, resteInitial: 300 }];
/** Le banc, une trame par tic : `pas(o, dit)` joue un tic et rend le calme ; `passer(n)`, n tics sans rien. */
function partie(monde = {}, calme = creerCalme()) {
  const b = banc({ monde: { gisements: FLOCONS, etrangers: [], ...monde } }), ecrire = (r, type, a = []) => { const o = r * F.EV_LARGEUR; b.vue.evenements[o + F.EV_TYPE] = F.EVENEMENTS[type]; a.forEach((v, k) => { b.vue.evenements[o + F.EV_A1 + k] = v; }); };
  const pas = (o = {}, { dit = false, occupe = false, arrets = 0, ev = null } = {}) => { b.trame(o); if (ev !== null) ecrire(0, ...ev); return calme.trame(b.vue, dit, occupe, arrets); };
  return { b, calme, pas, passer: n => { let r = false; for (let k = 0; k < n; k++) r = pas(); return r; } };
}

test('242 (c) : un ordre donné, deux pouls sans rien de neuf : le calme ; pas un tic avant ; il dure tant que rien ne change', () => {
  assert.equal(CALME, 120); const p = partie(); assert.equal(p.passer(CALME), false); assert.equal(p.passer(1), true); assert.equal(p.passer(300), true);
});
test('242 (c) : chaque chose neuve le rompt à la trame même, et il faut de nouveau deux pouls', () => {
  const vide = [{ ...FLOCONS[0], reste: 0 }, FLOCONS[1]], tenu = [FLOCONS[0], { ...FLOCONS[1], tenu: 1 }], neuf = [...FLOCONS, { ...FLOCONS[1], numero: 2, x: 30 }], ordre = { cible: [60, 52] };
  const cas = { 'l\'écran parle': [{}, { dit: true }], 'le joueur fait quelque chose': [{}, { occupe: true }], 'un Appel revient': [{ jetons: { libres: 2 } }], 'un Appel est arrêté': [{}, { arrets: 1 }], 'un flocon découvert': [{ gisements: neuf }], 'un flocon tenu': [{ gisements: tenu }],
    'un flocon vidé': [{ gisements: vide }], 'un cœur qui a faim': [{ coeurs: [{ ...COEUR, faim: 4 }] }], 'un second cœur': [{ coeurs: [COEUR, { ...COEUR, x: 60 }] }], 'ton corps rompu': [{}, { ev: ['rupture', [1, 40, 1]] }], 'on te coupe': [{}, { ev: ['coupe', [1, 3, 4]] }],
    'un Appel arrivé': [{}, { ev: ['intentionAtteinte', [3, 1]] }], 'un scalpel annoncé': [{}, { ev: ['annonce', [1, 0]] }], 'un refus': [{}, { ev: ['refus', [1, 1]] }] };
  for (const [nom, [o, x]] of Object.entries(cas)) {
    const p = partie(); assert.equal(p.passer(CALME + 1), true); assert.equal(p.pas(o, x), false, nom);
    let n = 0; const suite = x?.arrets ? { arrets: 1 } : {}; while (!p.pas(o, suite)) assert.ok(++n < 400, nom); assert.equal(n + 1, CALME, `${nom} : deux pouls de nouveau`);
  }
});
test('242 (c) : ce qui ne se décide pas ne le rompt pas : une coupe entre rivales, un Tronc né, ton cœur qui fait un pas ; un cœur en marche suffit à avoir donné un ordre', () => {
  for (const ev of [['coupe', [2, 3, 6]], ['structure', [1, 1]], ['coeurDeplace', [1, 0]], ['gisementRevele', [1, 0]]]) { const p = partie(); p.passer(CALME + 1); assert.equal(p.pas({}, { ev }), true, ev[0]); }
  const sans = partie({ epingles: [] }); assert.equal(sans.passer(3 * CALME), false, 'rien n\'est ordonné : tout est à décider');
});
test('242 (c) : une coupe datée contre toi : jamais le calme tant qu\'elle court', () => {
  const p = partie({ etrangers: AZUR }), datee = { j2: { ...codeAzur(CORPS.length, AZUR.length), intentionsAutres: [[2, F.GENRES_INTENTION.coupeEtrangere, 66, 52, 0, 100000]] } };
  assert.equal(p.passer(CALME + 1), true, 'Azur là, sans rien d\'annoncé'); for (let k = 0; k < 2 * CALME; k++) assert.equal(p.pas(datee), false); assert.equal(p.passer(CALME), true);
});
test('242 (c) : une partie reprise ou rejouée repart de là', () => {
  const p = partie(), C = p.calme; assert.equal(p.passer(CALME + 1), true); assert.equal(p.pas({}, { ev: ['rupture', [1, 40, 1]] }), false); assert.equal(p.passer(CALME), true);
  // du premier tic de la nouvelle partie, non du dernier événement de l'ancienne : deux pouls, ni plus ni moins
  const q = partie({}, C); assert.equal(q.passer(CALME), false); assert.equal(q.passer(1), true);
});

// ---------------------------------------------------------------- la vitesse

function temps() {
  const camera = creerCamera({ largeur: 104, hauteur: 104, j2: true }); redimensionner(camera, 823, 707); poserBoite(camera, { cx: 52, cy: 52, rayon: 50 });
  const R = []; return { R, ctl: creerControle({ camera, notions: ['appel'], soumettre() {}, regler: v => R.push(v) }) };
}
test('242 (c) : au calme, le bouton du temps donne × 4 d\'un coup ; au premier événement, le jeu reprend la vitesse d\'avant, × 1 ou × 2', () => {
  for (const avant of [1, 2]) {
    const { R, ctl } = temps(); if (avant === 2) ctl.bouton('vitesse'); R.length = 0; assert.equal(ctl.etat().passer, false);
    ctl.calme(true); assert.equal(ctl.etat().passer, true); assert.deepEqual(R, [], 'rien ne part seul'); const v = ctl.version(); ctl.bouton('vitesse'); assert.deepEqual(R, [4]); assert.deepEqual([ctl.etat().vitesse, ctl.etat().passer, ctl.etat().passe], [4, false, true]); assert.ok(ctl.version() > v);
    ctl.calme(true); assert.deepEqual(R, [4]); ctl.calme(false); assert.deepEqual(R, [4, avant]); assert.deepEqual([ctl.etat().vitesse, ctl.etat().passe], [avant, false]); ctl.calme(true); ctl.calme(false); assert.deepEqual(R, [4, avant], 'une fois');
  }
});
test('242 (c) : la vitesse que le joueur choisit lui-même reste la sienne : × 4 par le bouton ou la touche, le jeu n\'y revient pas ; touché de nouveau, il repasse à × 1', () => {
  const { R, ctl } = temps(); ctl.bouton('vitesse'); ctl.bouton('vitesse'); assert.deepEqual(R, [2, 4]); ctl.calme(true); assert.equal(ctl.etat().passer, false, 'il y est déjà'); ctl.calme(false); assert.deepEqual(R, [2, 4]);
  const q = temps(); q.ctl.calme(true); q.ctl.bouton('vitesse'); q.ctl.bouton('vitesse'); assert.deepEqual(q.R, [4, 1]); q.ctl.calme(false); assert.deepEqual(q.R, [4, 1]); assert.equal(q.ctl.etat().passe, false);
});
test('242 (c) : en pause, rien ne se propose ; mis en pause à × 4, le jeu repart à la vitesse d\'avant si quelque chose est arrivé', () => {
  const { R, ctl } = temps(); ctl.calme(true); ctl.bouton('pause'); assert.equal(ctl.etat().passer, false); ctl.bouton('pause'); assert.equal(ctl.etat().passer, true);
  ctl.bouton('vitesse'); ctl.bouton('pause'); assert.deepEqual(R, [0, 1, 4, 0]); ctl.calme(false); assert.deepEqual(R, [0, 1, 4, 0], 'la pause reste'); ctl.bouton('pause'); assert.deepEqual(R, [0, 1, 4, 0, 1]);
});

// ---------------------------------------------------------------- ce que l'écran en montre

test('242 (c) : la phrase se dit une fois dans la campagne, dix secondes ; partie avant quatre, elle n\'est pas lue et revient ; touché, le bouton la fait taire ; sous un ordre en cours, elle attend', () => {
  const t = net(`${BULLE_CALME.titre}. ${BULLE_CALME.texte}`); assert.deepEqual(relever(t), [], decrireManques(t, relever(t))); assert.doesNotMatch(t, /[—–]|× 1/, 'vrai à × 2 aussi');
  const suite = (C, l) => l.map(([s, offre, suivi, cachee]) => { C.avancer(s, offre, suivi, cachee); return C.bulle() !== null; });
  const C = creerCalme(); assert.deepEqual(suite(C, [[0, true], [1, true], [DUREE_BULLE - 0.1, true], [DUREE_BULLE, true], [60, true]]), [true, true, true, false, false]); assert.equal(C.dite(), true); assert.equal(creerCalme({ dite: true }).dite(), true);
  const D = creerCalme(); assert.deepEqual(suite(D, [[0, true], [LUE - 1, true], [LUE - 0.9, false], [50, true], [51, true], [52, false], [90, true]]), [true, true, false, true, true, false, false]); assert.equal(D.dite(), true, 'lue en deux fois');
  const E = creerCalme(); assert.deepEqual(suite(E, [[0, true], [1, false, true], [30, true]]), [true, false, false]); assert.equal(E.dite(), true);
  const G = creerCalme(); assert.deepEqual(suite(G, [[0, true, false, true], [20, true, false, true], [21, true]]), [false, false, true]); G.fermer(); assert.equal(G.bulle(), null); assert.equal(G.dite(), true); assert.deepEqual([suite(creerCalme({ dite: true }), [[0, true], [5, true]])], [[false, false]]);
  const b = creerCalme(); b.avancer(0, true); assert.deepEqual([b.bulle().id, b.bulle().ordre, b.bulle().ancre.genre], ['calme', 'vitesse', 'place']);
});
test('242 (c) : le bouton du temps s\'allume et dit ce qu\'il fait, aux trois tailles ; il ne bat que sous sa phrase ; éteint, il dit la vitesse', () => {
  assert.deepEqual([...SIGNES_BOUTONS.passer], ['▶▶', '× 4']); assert.deepEqual(relever(ETIQUETTES.passer), []);
  for (const [L, H] of [[1400, 966], [823, 707], [390, 844]]) {
    const document = creerDocument(), controle = { bouton: () => true }, hud = creerHud({ document, racine: document.body, controle }), ecran = creerEcranJ2({ document, hud: hud.racine, controle }), o = { u1: true, portraitU1: true };
    let d = hud.disposer(L, H, o); d = ecran.disposer(L, H, { ...o, rang: 5 }) ?? d; const p = partie(), C = creerCalme(); C.avancer(0, true); p.passer(1); const camera = creerCamera({ largeur: 104, hauteur: 104, j2: true }); redimensionner(camera, L, H, d.marges); poserBoite(camera, { cx: 52, cy: 52, rayon: 50 });
    const voir = (etat, bulle = null) => { const m = modeleHud({ vue: p.b.vue, etat, camera, disposition: d, notions: ['appel'], vitesse: { choisie: 1, effective: null }, bulle }); hud.image(m); const b = role(document.body, 'vitesse'); const mot = b.children.find(e => e.tagName === 'SPAN' && e.className === 'mot'); return [net((mot ?? b).textContent), b.getAttribute('data-propose'), net(b.getAttribute('aria-label')), m.bulle !== null]; };
    assert.deepEqual(voir({ passer: false }), ['× 1', '0', 'Temps', false], `${L}`); assert.deepEqual(voir({ passer: true }), ['× 4', '1', 'Passer à × 4', false], `${L}`); assert.deepEqual(voir({ passer: true }, C.bulle()), ['× 4', '2', 'Passer à × 4', true], `${L}`); assert.deepEqual(voir({ passer: true, pause: true })[1], '0');
  }
  assert.match(STYLE, /\.moitie\[data-propose="1"\], \.hud \.moitie\[data-propose="2"\] \{ border-color/); assert.match(STYLE, /\.moitie\[data-propose="2"\] \{ animation: ordre-propose/); assert.match(STYLE, /prefers-reduced-motion: reduce\) \{ \.hud \.moitie\[data-propose="2"\] \{ animation: none/);
});
test('242 (c) : la page lit le calme à chaque trame, après tout ce qui parle, et le dit au contrôle ; sa phrase passe la dernière, et reste dite après un rechargement', () => {
  const src = readFileSync(new URL('../src/jeu/principal.js', import.meta.url), 'utf8');
  assert.match(src, /controle\.calme\(calme\.trame\(vue, propositions\.proposition\(\) !== null \|\| rencontres\.montree\(\) \|\| premieres\.bulle\(\) !== null \|\| carnet\.ligne\(\) !== null, occupe\(contexte\.etat\), ressenti\.modele\.arrets\.length\)\);/);
  assert.match(src, /rencontres\.bulle\(\) \?\? premieres\.bulle\(\)\) \?\? calme\.bulle\(\) : null;/); assert.match(src, /calme\.avancer\(temps, e\.passer, e\.passe, ordreEnCours\(e\)\);/);
  assert.match(src, /creerCalme\(\{ dite: enreg\.propositions\('calme'\) > 0 \}\)/); assert.match(src, /calmeNote = true; enreg\.noterPropositions\('calme', 1\);/); assert.match(src, /calme !== null && calme\.bulle\(\) !== null\) calme\.fermer\(\);/);
});
test('fumée de tools/sondes/calme-t33.mjs : une partie abrégée, puis le résumé', () => {
  const l = JSON.parse(execFileSync(process.execPath, ['tools/sondes/calme-t33.mjs', 'dedale', '3841-3841', '--duree', '900'], { encoding: 'utf8', cwd: new URL('..', import.meta.url) })); assert.deepEqual([l.lieu, l.graine], ['dedale', 3841]); assert.ok(l.suites.length >= 1 && l.suites[0][1] >= 60, JSON.stringify(l));
});
