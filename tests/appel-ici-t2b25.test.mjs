// Lot T2b-25 (docs/v2/s1/lot-t2b-20.md, § 16) : un Appel visé sur le sol ne se perd plus dans une fiche. Un joueur : « les Appels ne marchent plus sans explication ». À 390 × 844, un doigt exact sur le sol, à moins
// de 12 px d'une forme de son corps, ouvrait la fiche de cette forme, sans [Appel ici] : 902 Appels sur 935 (tools/sondes/sol-260.mjs --corps). L'Appel ne part pas d'office : un doigt qui rate son bras enverrait un bras.
// - toute fiche ouverte par un toucher tombé sur le sol porte [Appel ici], en premier ; un toucher de plus l'envoie ;
// - là où l'Appel ira, une goutte en tirets est dessinée sur la carte, et la fiche ne la couvre pas ;
// - sans Appel libre, il est grisé et dit pourquoi ; un toucher tombé sur ton corps ne l'a pas ; sur une épingle, sur la peau d'Azur ou sur une croix, la fiche garde ses boutons d'avant.
// Mutations qui doivent faire échouer un essai : tools/sondes/mutations-t2b25.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { modeleHud, disposition } from '../src/interface/hud.js';
import { ordresDans } from '../src/interface/trace-ordres.js';
import { traitAnnonce } from '../src/interface/vue-feuille.js';
import { TETE_EPINGLE } from '../src/interface/selection.js';
import * as F from '../src/interface/lecteur-trame.js';
import { banc as bancNu, resume, TOUT, AZUR } from './aides/ordres-s2c1.mjs';
import { segment, goutte } from './aides/eveil-trame.mjs';
import { relever, decrireManques } from './aides/lexique.mjs';

const net = t => (t ?? '').replaceAll('\u00a0', ' '), conforme = t => { const m = relever(net(t)); assert.deepEqual(m, [], decrireManques(t, m)); };
const TAILLES = [[1400, 966, 'souris'], [823, 707, 'souris'], [390, 844, 'doigt'], [360, 740, 'doigt'], [412, 915, 'doigt']], DOIGTS = TAILLES.slice(2), ou = (t, c) => `${t[0]}, ${c}`;
// ton cœur (52, 52), un tronc vers l'est jusqu'à un flocon ; une Artère sur lui, de (57, 52) à (66, 52)
const BRAS = segment(55, 52, 80, 52), F0 = { numero: 0, x: 81, y: 52, reste: 200, resteInitial: 200 };
const forme = (numero, t, cellules) => ({ numero, t, x: cellules[Math.floor(cellules.length / 2)][0], y: cellules[Math.floor(cellules.length / 2)][1], cellules });
const ARTERE = forme(7, 'tronc', segment(57, 52, 66, 52));
const scene = (plus = {}) => ({ corps: [...goutte(52, 52), ...BRAS], etrangers: [], epingles: [], gisements: [F0], structures: [ARTERE], ...plus });
function banc([largeur, hauteur, genre], plus = {}, notions = TOUT, o = {}) {
  const b = bancNu({ largeur, hauteur, genre, notions, monde: scene(plus), ...o });
  b.feuille = () => modeleHud({ vue: b.vue, etat: b.etat(), camera: b.camera, disposition: disposition(largeur, hauteur, { j2: true, u1: true }), notions }).feuille;
  b.boutons = () => { const f = b.feuille(); return [...f.decisions, ...(f.appel ? [f.appel] : [])].map(d => (d.inactif ? `${d.nom} gris` : d.nom)); };
  b.dit = () => { const f = b.feuille(); return net([...f.vu, ...f.pourquoi].join(' | ')); };
  b.ordres = () => ordresDans({}, b.vue, b.etat(), b.camera, t => 7 * String(t).length);
  /** La case que la goutte de l'écran montre, ou null. */
  b.marque = () => { const g = b.ordres().ici ?? null; return g === null ? null : g; };
  b.dedans = c => { const l = b.etat().loupe, q = b.ecran(c); return b.clicEn({ x: l.cx + (q.x - l.x) * l.facteur, y: l.cy + (q.y - l.y) * l.facteur }); };
  return b;
}
const jouer = (t, c, plus, notions, o) => { const b = banc(t, plus, notions, o); b.clic(c); return b; };
const estLa = (b, c, m) => { const q = b.ecran(c), g = b.marque(); assert.ok(g !== null, `${m} : la carte marque l'endroit`); assert.ok(Math.hypot(g.x - q.x, g.y - q.y) <= 1, `${m} : la goutte est en (${g.x}, ${g.y}), l'endroit en (${q.x}, ${q.y})`); };
const appele = (b, [x, y], m, typeAppel = 'etendue') => assert.deepEqual([b.soumis, resume(b)], [[{ type: 'appeler', x, y, typeAppel }], 'repos'], m);
// à `px` pixels au-dessous du bord bas de la cellule c : la case de sol que le doigt touche
const sousLui = (b, [x, y], px) => [x, Math.floor(y + 1 + px / b.camera.echelle)];

test('T2b-25 : le sol à moins de 14 px d\'une forme, sous un doigt, ouvre sa fiche avec [Appel ici] en premier ; l\'endroit est marqué, rien n\'est parti ; un toucher de plus l\'envoie là', () => {
  for (const t of DOIGTS) for (const px of [5, 8, 11]) {
    const b = banc(t), c = sousLui(b, [61, 52], px); b.clic(c); const m = ou(t, `${px} px`);
    assert.equal(resume(b), 'feuille structure', m); assert.deepEqual([b.soumis, b.lances], [[], []], m);
    assert.deepEqual(b.boutons(), ['appel', 'retracter', 'trancher'], m); assert.equal(net(b.feuille().decisions[0].texte), 'Appel ici'); assert.equal(b.feuille().decision.nom, 'appel'); estLa(b, c, m);
    assert.equal(b.ctl.bouton('appel'), true, m); appele(b, c, m); assert.equal(b.marque(), null, `${m} : partie, la goutte s'efface`);
  }
  // à la souris et à la croix du clavier, une cellule et demie : la même règle
  for (const t of [...TAILLES.slice(0, 2), [823, 707, 'croix']]) { const b = jouer(t, [61, 53]); if (resume(b) === 'feuille structure') { assert.equal(b.boutons()[0], 'appel', ou(t, 'souris')); estLa(b, [61, 53], ou(t, 'souris')); assert.ok(b.ctl.bouton('appel')); } appele(b, [61, 53], ou(t, 'souris')); }
});

test('T2b-25 : un toucher tombé sur ton corps n\'a pas [Appel ici] : ni la forme, ni le bras, ni le cœur ; aucune goutte, et le bouton ne répond pas', () => {
  for (const t of TAILLES) for (const [c, genre] of [[[61, 52], 'structure'], [[72, 52], 'branche'], [[52, 52], 'coeur']]) {
    const b = jouer(t, c), m = ou(t, c); assert.equal(resume(b), `feuille ${genre}`, m); assert.ok(!b.boutons().some(n => n.startsWith('appel')), `${m} : ${b.boutons()}`); assert.equal(b.marque(), null, m);
    assert.equal(b.ctl.bouton('appel'), false, m); assert.deepEqual(b.soumis, [], m); assert.equal(resume(b), `feuille ${genre}`, m);
  }
});

test('T2b-25 : tout contre un bras, sur le sol, [Appel ici] passe devant [Rétracter] ; l\'endroit est marqué', () => {
  for (const t of DOIGTS) { const b = jouer(t, [72, 53]); assert.equal(resume(b), 'feuille branche', t[0]); assert.deepEqual(b.boutons(), ['appel', 'retracter'], t[0]); estLa(b, [72, 53], t[0]); assert.ok(b.ctl.bouton('appel')); appele(b, [72, 53], t[0]); }
});

const site = (x, y, etat) => { const l = new Array(F.SG_LARGEUR).fill(0); l[0] = 4; l[F.SG_TYPE] = 3; l[F.SG_X] = x; l[F.SG_Y] = y; l[F.SG_MATURITE] = 3; l[F.SG_ETAT] = etat; return l; };
const ACTE2 = [...TOUT, 'soin', 'citerne', 'sphincter', 'retenue'];
test('T2b-25 : ton cœur, un site, un organe et une colonie, touchés à côté d\'eux sur le sol, ont [Appel ici] en premier, et il part là', () => {
  // un corps mince : trois cellules sous le cœur, puis le sol ; un second endroit, loin du bras, pour le site et la colonie
  const mince = [...segment(50, 52, 80, 52)], cas = [
    ['coeur', { corps: mince, structures: [] }, [52, 54]],
    ['site', { corps: mince, structures: [], j3: { sitesOrgane: [site(66, 54, F.ETATS_SITE.germe)] } }, [66, 56]],
    ['organe', { corps: mince, structures: [], j3: { sitesOrgane: [site(66, 54, F.ETATS_SITE.actif)] } }, [66, 56]],
    ['gisement', { corps: mince, structures: [], gisements: [F0, { numero: 1, x: 66, y: 62, reste: 200, resteInitial: 200, rayon: 2 }], j3: { retenue: [null, [1, 4, 80.5, 79.6, -1, 3.94]] } }, [66, 63]]];
  for (const t of DOIGTS) for (const [genre, plus, c] of cas) {
    const b = jouer(t, c, plus, ACTE2), m = ou(t, genre); assert.equal(resume(b), `feuille ${genre}`, m); assert.deepEqual(b.soumis, [], m);
    const B = b.boutons(), nom = genre === 'gisement' ? 'appelFlocon' : 'appel'; assert.equal(B[0], nom, `${m} : ${B}`); assert.equal(B.filter(n => n.startsWith('appel')).length, 1, `${m} : un seul bouton d'Appel, ${B}`); estLa(b, c, m);
    assert.ok(b.ctl.bouton(nom), m); appele(b, c, m, genre === 'gisement' ? 'gisement' : 'etendue');
  }
  // la colonie touchée là où ton corps la tient garde son [Appel] d'avant, vers son centre (82 f)
  const g = jouer(DOIGTS[0], [66, 62], { ...cas[3][1], corps: [...mince, ...segment(66, 53, 66, 62)] }, ACTE2); assert.equal(resume(g), 'feuille gisement'); assert.equal(g.boutons().at(-1), 'appel'); assert.equal(g.marque(), null); assert.ok(g.ctl.bouton('appel')); appele(g, [66, 62], 'colonie', 'gisement');
});

test('T2b-25 : un flocon à l\'aimant prend l\'Appel, comme un toucher sur le sol : le bouton dit [Appel au flocon], et la goutte est sur lui', () => {
  for (const t of DOIGTS) {
    const b = jouer(t, [61, 54], { gisements: [F0, { numero: 1, x: 62, y: 57, reste: 200, resteInitial: 200, rayon: 1 }] }); assert.equal(resume(b), 'feuille structure', t[0]); assert.equal(b.boutons()[0], 'appelFlocon', t[0]);
    const { x, y } = b.etat().feuille.sol.cible; estLa(b, [x, y], t[0]); assert.ok(b.ctl.bouton('appelFlocon')); appele(b, [x, y], t[0], 'gisement');
  }
});

test('T2b-25 : sans Appel libre, [Appel ici] est grisé, la fiche dit pourquoi, et le presser ne ferme rien ; un Appel qui revient le garde actif', () => {
  const EP = [{ numero: 3, x: 30, y: 30, t0: 100 }];
  for (const t of DOIGTS) for (const [c, genre] of [[[61, 54], 'structure'], [[72, 53], 'branche']]) {
    const b = jouer(t, c, { epingles: EP, jetons: { libres: 0 } }), m = ou(t, genre); assert.equal(resume(b), `feuille ${genre}`, m); assert.equal(b.boutons()[0], 'appel gris', m); assert.match(b.dit(), /Appel ici : aucun Appel libre, lève une épingle/, m); for (const x of b.feuille().pourquoi) conforme(x);
    estLa(b, c, m); b.ctl.bouton('appel'); assert.deepEqual([b.soumis, resume(b)], [[], `feuille ${genre}`], m); assert.match(net(b.ligne()), /^Aucun Appel libre/, m);
    // un Appel se libère : le bouton répond
    b.trame({ epingles: EP, jetons: { libres: 1 } }); assert.equal(b.boutons()[0], 'appel', m); assert.doesNotMatch(b.dit(), /aucun Appel libre/, m); assert.ok(b.ctl.bouton('appel')); appele(b, c, m);
  }
  // l'épingle vient d'être levée : son Appel revient, le prochain est noté, comme un toucher sur le sol (157 h)
  const r = jouer(DOIGTS[0], [30, 29], { epingles: EP, jetons: { libres: 0 } }); if (resume(r) === 'loupe') r.dedans([30, 30]); assert.equal(resume(r), 'feuille epingle'); assert.ok(r.ctl.bouton('lever')); r.soumis.length = 0; r.clic([61, 54]); assert.equal(r.boutons()[0], 'appel'); assert.ok(r.ctl.bouton('appel')); assert.deepEqual([r.soumis, r.etat().message?.cle], [[], 'appelDu']);
});

test('T2b-25 : ton corps prend la case touchée pendant que la fiche est ouverte : l\'Appel et sa goutte vont à la case libre la plus proche', () => {
  const b = jouer(DOIGTS[0], [61, 54]); assert.equal(resume(b), 'feuille structure'); b.trame({ corps: [...goutte(52, 52), ...BRAS, [61, 53], [61, 54]] });
  assert.equal(b.boutons()[0], 'appel'); const { x, y } = b.etat().feuille.sol.cible; assert.equal(b.vue.proprio[y * 104 + x], F.PROPRIO_LIBRE); assert.ok(Math.hypot(x - 61, y - 54) <= 1.5, `${x}, ${y}`); estLa(b, [x, y], 'elle suit'); assert.ok(b.ctl.bouton('appel')); appele(b, [x, y], 'elle suit');
});

test('T2b-25 : dans la loupe, sur le sol à côté d\'une forme, la même règle ; d\'une puce à l\'autre, [Appel ici] reste', () => {
  const DEUX = { structures: [ARTERE, forme(9, 'delta', [[66, 51], [66, 52], [66, 53], [67, 52]])], corps: [...goutte(52, 52), ...BRAS, [66, 51], [66, 53]] };
  for (const t of DOIGTS) {
    const b = jouer(t, [64, 54], DEUX); assert.equal(resume(b), 'loupe', t[0]); b.dedans([63, 53]); assert.equal(resume(b), 'feuille structure', t[0]); assert.equal(b.boutons()[0], 'appel', t[0]); estLa(b, [63, 53], t[0]);
    const n = b.etat().feuille.numero, k = b.etat().feuille.puces.findIndex(p => p.numero !== n); assert.ok(k >= 0, 'l\'autre est en puce'); b.ctl.bouton('puce', k); assert.notEqual(b.etat().feuille.numero, n); assert.equal(b.boutons()[0], 'appel', `${t[0]}, puce`); estLa(b, [63, 53], `${t[0]}, puce`);
    assert.ok(b.ctl.bouton('appel')); appele(b, [63, 53], t[0]);
  }
  // du corps à une autre fiche par sa puce : toujours pas
  const c = jouer(DOIGTS[0], [66, 52], DEUX); if (resume(c) === 'loupe') c.dedans([66, 52]); assert.equal(resume(c), 'feuille structure'); for (let k = 0; k < c.etat().feuille.puces.length; k++) { c.ctl.bouton('puce', k); assert.ok(!c.boutons().some(x => x.startsWith('appel')), `${k}`); }
});

test('T2b-25 : sur une épingle, sur la peau d\'Azur, la fiche garde ses boutons d\'avant ; le sol à côté d\'Azur, dans la loupe, met [Appel ici] en premier', () => {
  const EP = [{ numero: 3, x: 40, y: 34, t0: 100 }], e = banc(DOIGTS[0], { epingles: EP }), q = e.ecran([40, 34]); e.clicEn({ x: q.x, y: q.y - TETE_EPINGLE });   // sa tête : la case dessous est du sol
  assert.equal(resume(e), 'feuille epingle'); assert.equal(e.boutons()[0], 'lever'); assert.ok(!e.boutons().some(n => n.startsWith('appel'))); assert.equal(e.marque(), null);
  for (const t of DOIGTS) {
    const a = jouer(t, [78, 69], { etrangers: AZUR }); assert.equal(resume(a), 'feuille rivale', t[0]); assert.deepEqual(a.boutons().slice(0, 2), ['morsure', 'appel'], t[0]); estLa(a, [78, 69], t[0]);
    const s = jouer(t, [78, 66.9], { etrangers: AZUR }); assert.equal(resume(s), 'loupe', t[0]); s.dedans([78.5, 67.2]); if (resume(s) === 'feuille rivale') { assert.equal(s.boutons()[0], 'appel', t[0]); assert.ok(s.ctl.bouton('appel')); } assert.deepEqual([s.soumis.length, s.soumis[0].type], [1, 'appeler'], t[0]);
  }
});

test('T2b-25 : un aperçu ouvert, une destination attendue pour ton cœur : ni le bouton, ni la goutte ; la fiche revenue, ils reviennent', () => {
  const b = jouer(DOIGTS[0], [61, 54]); assert.ok(b.ctl.bouton('retracter')); assert.match(resume(b), /^apercu/); assert.equal(b.marque(), null); b.ctl.bouton('annulerDevis'); assert.equal(resume(b), 'feuille structure'); assert.equal(b.boutons()[0], 'appel'); estLa(b, [61, 54], 'revenue');
  const mince = { corps: [...segment(50, 52, 80, 52)], structures: [] }, c = jouer(DOIGTS[0], [52, 54], mince); assert.equal(resume(c), 'feuille coeur'); assert.ok(c.ctl.bouton('deplacerCoeur')); assert.equal(c.etat().feuille.cible, 'attente'); assert.ok(!c.boutons().some(n => n.startsWith('appel')), `${c.boutons()}`); assert.equal(c.marque(), null); assert.equal(c.ctl.bouton('appel'), false);
});

test('T2b-25 : sans la notion Appel, rien de neuf ; la goutte en tirets n\'a pas de numéro, et la fiche la garde visible', () => {
  const s = jouer(DOIGTS[0], [61, 54], {}, TOUT.filter(n => n !== 'appel')); assert.equal(resume(s), 'feuille structure'); assert.ok(!s.boutons().some(n => n.startsWith('appel'))); assert.equal(s.marque(), null); assert.equal(s.ctl.bouton('appel'), false);
  const b = jouer(DOIGTS[0], [61, 55]), g = b.marque(); assert.equal(resume(b), 'feuille structure'); assert.deepEqual([g.genre, /\d/.test(g.chiffre)], ['ici', false]);
  // ce que la feuille garde visible (vue-feuille.js) : l'endroit et la tête de sa goutte, en plus de la forme
  const T = traitAnnonce({ etat: b.etat(), vue: b.vue, scene: { ordres: b.ordres() }, services: [], camera: b.camera }).trait, q = b.ecran([61, 55]), cles = Array.from({ length: T.nc }, (_, k) => [T.cx[k], T.cy[k]]);
  assert.ok(cles.some(([x, y]) => Math.hypot(x - q.x, y - q.y) <= 1), 'sa pointe'); assert.ok(cles.some(([x, y]) => Math.abs(x - q.x) <= 14 && y < q.y - 14), 'sa tête');
  const nu = jouer(DOIGTS[0], [61, 52]), U = traitAnnonce({ etat: nu.etat(), vue: nu.vue, scene: { ordres: nu.ordres() }, services: [], camera: nu.camera }).trait; assert.ok(U.nc < T.nc, 'sur ton corps, rien de plus à montrer');
});
