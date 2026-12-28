// Lot T2b-25 (docs/v2/s1/lot-t2b-20.md, § 16) : un Appel visé sur le sol ne se perd plus dans une fiche. Un joueur : « les Appels ne marchent plus sans explication ». À 390 × 844, un doigt exact sur le sol, à moins
// de 12 px d'une forme de son corps, ouvrait la fiche de cette forme, sans [Appel ici] : 902 Appels sur 935 (tools/sondes/sol-260.mjs --corps). L'Appel ne part pas d'office : un doigt qui rate son bras enverrait un bras.
// - toute fiche ouverte par un toucher tombé sur le sol porte [Appel ici], en premier ; un toucher de plus l'envoie ;
// - là où l'Appel ira, une goutte en tirets est dessinée sur la carte, et la fiche ne la couvre pas ;
// - sans Appel libre, il demande quelle épingle remplacer, comme le sol nu (décision 271 c, lot T2b-26 ; forme d'avant : grisé, « Appel ici : aucun Appel libre, lève une épingle ») ; un toucher tombé sur ton corps ne l'a pas ; sur une épingle, sur la peau d'Azur ou sur une croix, la fiche garde ses boutons d'avant.
// Mutations qui doivent faire échouer un essai : tools/sondes/mutations-t2b25.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { modeleHud, disposition } from '../src/interface/hud.js';
import { ordresDans, tracerJalons } from '../src/interface/trace-ordres.js';
import { traitAnnonce } from '../src/interface/vue-feuille.js';
import { TETE_EPINGLE } from '../src/interface/selection.js';
import * as F from '../src/interface/lecteur-trame.js';
import { banc as bancNu, resume, TOUT, AZUR } from './aides/ordres-s2c1.mjs';
import { segment, goutte } from './aides/eveil-trame.mjs';
import { relever, decrireManques } from './aides/lexique.mjs';
import { codeAzur } from './aides/gestes-s1.mjs';
import { creerRessenti, placerRessenti } from '../src/interface/ressenti.js';
import { versEcran } from '../src/interface/camera.js';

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
    ['coeur', { corps: mince, structures: [] }, [52, 54], [52, 54]],
    ['site', { corps: mince, structures: [], j3: { sitesOrgane: [site(66, 54, F.ETATS_SITE.germe)] } }, [66, 56], [66, 56]],
    ['organe', { corps: mince, structures: [], j3: { sitesOrgane: [site(66, 54, F.ETATS_SITE.actif)] } }, [66, 56], [66, 56]],
    // à côté du disque de la colonie : sous le doigt, et non dans son disque ; son bouton d'avant reste, le dernier, et la nomme
    ['gisement', { corps: mince, structures: [], gisements: [F0, { numero: 1, x: 66, y: 62, reste: 200, resteInitial: 200, rayon: 2 }], j3: { retenue: [null, [1, 4, 80.5, 79.6, -1, 3.94]] } }, [66, 66], [66, 66]]];
  for (const t of DOIGTS) for (const [genre, plus, touchee, c] of cas) {
    const b = jouer(t, touchee, plus, ACTE2), m = ou(t, genre); assert.equal(resume(b), `feuille ${genre}`, m); assert.deepEqual(b.soumis, [], m);
    const B = b.boutons(), colonie = genre === 'gisement'; assert.equal(B[0], 'appel', `${m} : ${B}`); assert.deepEqual(B.filter(n => n.startsWith('appel')), colonie ? ['appel', 'appelFlocon'] : ['appel'], m); estLa(b, c, m);
    assert.ok(b.ctl.bouton('appel'), m); appele(b, c, m); if (!colonie) continue;
    const v = jouer(t, touchee, plus, ACTE2), f = v.feuille(); assert.deepEqual([f.appel.nom, net(f.appel.texte), v.boutons().at(-1)], ['appelFlocon', 'Appel au flocon', 'appelFlocon'], m); assert.ok(v.ctl.bouton('appelFlocon'), m); appele(v, [66, 62], `${m} : vers elle`, 'gisement');
  }
  // (T2b-26) un autre flocon, libre, à l'aimant lui aussi, et plus près : [Appel ici] part encore du doigt, et non vers cet autre
  { const b = jouer(DOIGTS[0], [66, 66], { ...cas[3][1], gisements: [...cas[3][1].gisements, { numero: 2, x: 67, y: 68, reste: 200, resteInitial: 200, rayon: 1 }], j3: { retenue: [null, [1, 4, 80.5, 79.6, -1, 3.94], null] } }, ACTE2); assert.equal(resume(b), 'feuille gisement'); assert.equal(b.boutons()[0], 'appel'); assert.ok(b.ctl.bouton('appel')); appele(b, [66, 66], 'entre deux flocons'); }
  // la colonie touchée sur son disque, sur ton corps ou non, garde son [Appel] d'avant, vers son centre (82 f). (T2b-27, décision 274 c) ton corps sur ce centre, il va à la case libre de la colonie la plus proche ; forme d'avant : « [66, 62] » dans les deux cas, et la règle le refusait
  for (const [c, corps] of [[[66, 63], mince], [[66, 62], [...mince, ...segment(66, 53, 66, 62)]]]) { const g = jouer(DOIGTS[0], c, { ...cas[3][1], corps }, ACTE2); assert.equal(resume(g), 'feuille gisement'); assert.equal(g.boutons().at(-1), 'appel'); assert.equal(g.marque(), null); assert.ok(g.ctl.bouton('appel')); appele(g, corps === mince ? [66, 62] : [65, 62], 'colonie', 'gisement'); }
});

test('T2b-26 : sur la peau d\'Azur, rien n\'est grisé, même là où la règle refuserait l\'Appel', () => {
  // sur sa peau, la fiche d'Azur garde ses boutons et leur ordre : la règle n'y est pas relue pour eux
  for (const t of DOIGTS) { const b = banc(t, { etrangers: segment(74, 55, 84, 55).map(([x, y]) => [x, y, 2]), gisements: [], structures: [] }, TOUT, { juger: () => ({ raison: F.RAISONS.dejaLa, detail: 0 }) }); b.clic([80, 56]); assert.equal(resume(b), 'feuille rivale', t[0]); assert.equal(b.etat().feuille.sol?.premier ?? false, false, t[0]); assert.equal(b.etat().refusIci, null, t[0]); assert.ok(!b.boutons().some(n => n.startsWith('appel') && n.endsWith('gris')), t[0]); }
});

test('T2b-25 : un flocon à l\'aimant prend l\'Appel, comme un toucher sur le sol : le bouton dit [Appel au flocon], et la goutte est sur lui', () => {
  for (const t of DOIGTS) {
    const b = jouer(t, [61, 54], { gisements: [F0, { numero: 1, x: 62, y: 57, reste: 200, resteInitial: 200, rayon: 1 }] }); assert.equal(resume(b), 'feuille structure', t[0]); assert.equal(b.boutons()[0], 'appelFlocon', t[0]);
    const { x, y } = b.etat().feuille.sol.cible; estLa(b, [x, y], t[0]); assert.ok(b.ctl.bouton('appelFlocon')); appele(b, [x, y], t[0], 'gisement');
  }
});

// (décision 271 c, lot T2b-26 ; forme d'avant : sans Appel libre, le bouton était grisé, « Appel ici : aucun Appel libre, lève une épingle… », et le presser gardait la fiche)
test('T2b-25 : sans Appel libre, [Appel ici] demande quelle épingle remplacer ; un Appel se libère, il part ; un Appel qui revient, il est noté', () => {
  const EP = [{ numero: 3, x: 30, y: 30, t0: 100 }];
  for (const t of DOIGTS) for (const [c, genre] of [[[61, 54], 'structure'], [[72, 53], 'branche']]) {
    const b = jouer(t, c, { epingles: EP, jetons: { libres: 0 } }), m = ou(t, genre); assert.equal(resume(b), `feuille ${genre}`, m); assert.equal(b.boutons()[0], 'appel', m); assert.doesNotMatch(b.dit(), /aucun Appel libre/i, m); for (const x of b.feuille().pourquoi) conforme(x);
    estLa(b, c, m); const p = jouer(t, c, { epingles: EP, jetons: { libres: 0 } }); assert.ok(p.ctl.bouton('appel'), m); assert.deepEqual([p.soumis, resume(p), p.etat().question.x, p.etat().question.y], [[], 'question', ...c], m);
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
    const b = jouer(t, [64, 54], DEUX); assert.equal(resume(b), 'loupe', t[0]); b.dedans([65, 53]); assert.equal(resume(b), 'feuille structure', t[0]); assert.equal(b.boutons()[0], 'appel', t[0]); estLa(b, [65, 53], t[0]);
    const n = b.etat().feuille.numero, k = b.etat().feuille.puces.findIndex(p => p.numero !== n); assert.ok(k >= 0, 'l\'autre est en puce'); b.ctl.bouton('puce', k); assert.notEqual(b.etat().feuille.numero, n); assert.equal(b.boutons()[0], 'appel', `${t[0]}, puce`); estLa(b, [65, 53], `${t[0]}, puce`);
    assert.ok(b.ctl.bouton('appel')); appele(b, [65, 53], t[0]);
  }
  // du corps à une autre fiche par sa puce : toujours pas
  const c = jouer(DOIGTS[0], [66, 52], DEUX); if (resume(c) === 'loupe') c.dedans([66, 52]); assert.equal(resume(c), 'feuille structure'); for (let k = 0; k < c.etat().feuille.puces.length; k++) { c.ctl.bouton('puce', k); assert.ok(!c.boutons().some(x => x.startsWith('appel')), `${k}`); }
});

test('T2b-25 : sur une épingle, sur la peau d\'Azur, la fiche garde ses boutons d\'avant ; le sol à côté d\'Azur, hors de sa peau, met [Appel ici] en premier', () => {
  const EP = [{ numero: 3, x: 40, y: 34, t0: 100 }], e = banc(DOIGTS[0], { epingles: EP }), q = e.ecran([40, 34]); e.clicEn({ x: q.x, y: q.y - TETE_EPINGLE });   // sa tête : la case dessous est du sol
  // une épingle en route, que la trame ne montre pas encore (T2b-11) : dessus, comme avant ; à côté d'elle, sur le sol, [Appel ici] d'abord
  for (const [dy, noms] of [[0, ['lever']], [-TETE_EPINGLE, ['lever']], [13, ['appel', 'lever']]]) { const a = banc(DOIGTS[0], { jetons: { libres: 2 } }); a.clic([40, 34]); assert.equal(a.soumis.length, 1); const p = a.ecran([40, 34]); a.clicEn({ x: p.x, y: p.y + dy }); assert.equal(resume(a), 'feuille attendue', `${dy}`); assert.deepEqual(a.boutons(), noms, `${dy}`); assert.equal(a.marque() !== null, noms.length > 1); }
  assert.equal(resume(e), 'feuille epingle'); assert.equal(e.boutons()[0], 'lever'); assert.ok(!e.boutons().some(n => n.startsWith('appel'))); assert.equal(e.marque(), null);
  for (const t of DOIGTS) {
    const a = jouer(t, [78, 69], { etrangers: AZUR }); assert.equal(resume(a), 'feuille rivale', t[0]); assert.deepEqual(a.boutons().slice(0, 2), ['morsure', 'appel'], t[0]); estLa(a, [78, 69], t[0]);
    // entre ta forme et son bras, hors de sa peau : la fiche de la forme, et la sienne par sa puce, ont [Appel ici] d'abord
    const s = banc(t, { etrangers: segment(57, 57, 66, 57).map(([x, y]) => [x, y, 2]) }); s.clicEn(s.ecran([61.5, 54.4])); assert.equal(resume(s), 'feuille structure', t[0]); s.ctl.bouton('puce', 1); assert.equal(resume(s), 'feuille rivale', t[0]); assert.deepEqual(s.boutons().slice(0, 2), ['appel', 'morsure'], t[0]); estLa(s, [61, 54], t[0]); assert.ok(s.ctl.bouton('appel')); appele(s, [61, 54], t[0]);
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
  assert.ok(cles.some(([x, y]) => Math.hypot(x - q.x, y - q.y) <= 1), 'sa pointe'); for (const u of [-1, 1]) assert.ok(cles.some(([x, y]) => u * (x - q.x) >= 8 && Math.abs(x - q.x) <= 14 && y <= q.y - 28), 'sa tête');
  // l'Appel ira au flocon voisin, et non sous le doigt : c'est lui qu'elle garde visible
  const v = jouer(DOIGTS[0], [61, 54], { gisements: [F0, { numero: 1, x: 62, y: 57, reste: 200, resteInitial: 200, rayon: 1 }] }), { x: vx, y: vy } = v.etat().feuille.sol.cible, V = traitAnnonce({ etat: v.etat(), vue: v.vue, scene: { ordres: v.ordres() }, services: [], camera: v.camera }).trait, w = v.ecran([vx, vy]); assert.ok(vy > 54); assert.ok(Array.from({ length: V.nc }, (_, k) => Math.hypot(V.cx[k] - w.x, V.cy[k] - w.y)).some(d => d <= 1), 'le flocon où il ira');
  const nu = jouer(DOIGTS[0], [61, 52]), U = traitAnnonce({ etat: nu.etat(), vue: nu.vue, scene: { ordres: nu.ordres() }, services: [], camera: nu.camera }).trait; assert.ok(U.nc < T.nc, 'sur ton corps, rien de plus à montrer');
});

test('T2b-25 : à côté de la croix d\'une rupture, sur le sol, [Appel ici] passe devant [Relier] ; sur la croix, [Relier] d\'abord, comme avant', () => {
  // tests/couture-t2b1b.test.mjs : le bras du haut fait le tour et revient en (70, 58), celui du bas s'arrête en (64, 58) ; la croix au milieu du trou
  const BAS = [...segment(55, 54, 64, 54), ...segment(64, 55, 64, 58)], LOIN = [...segment(70, 58, 80, 58), ...segment(80, 50, 80, 57)], ROMPU = [...goutte(52, 52), ...BAS, ...LOIN], nu = { structures: [], gisements: [] };
  for (const t of DOIGTS) for (const [dy, noms] of [[0, ['recoudre', 'appel']], [-6, ['recoudre', 'appel']], [12, ['appel', 'recoudre']]]) {
    const b = banc(t, { ...nu, corps: ROMPU }), e = creerRessenti(), poser = o => { b.trame(o); e.trame(b.vue); b.ctl.etiquettes(null, { ressenti: placerRessenti(e.modele, b.camera, (x, y) => versEcran(b.camera, x + 0.5, y + 0.5), { mesurer: q => 7 * q.length, echelle: 1 }) }, null); };
    poser({ ...nu, corps: ROMPU }); poser({ ...nu, corps: [...ROMPU, [65, 58], [66, 58], [68, 58], [69, 58]], evenements: [{ type: 'rupture', a1: 1, a2: 58 * 104 + 67, a3: 4 }] }); poser({ ...nu, corps: ROMPU });
    const q = b.ecran([67, 58]), m = ou(t, `croix ${dy}`); b.clicEn({ x: q.x, y: q.y + dy }); assert.equal(resume(b), 'feuille rupture', m); assert.deepEqual(b.boutons(), noms, m);
    if (dy !== 12) continue; const c = [67, Math.floor(58.5 + dy / b.camera.echelle)]; estLa(b, c, m); assert.ok(b.ctl.bouton('appel')); appele(b, c, m);
  }
});

test('T2b-25 : l\'épingle d\'une rivale n\'a que [Appel ici] : dessus, sans Appel libre, il demande quelle épingle remplacer, comme avant ; à côté, dans la loupe, de même', () => {   // (271 c ; forme d'avant : dans la loupe, il était grisé)
  const plus = (x, y, libres) => ({ etrangers: [[90, 90, 2]], jetons: { libres }, epingles: [{ numero: 3, x: 60, y: 80, t0: 100 }], j2: { ...codeAzur(BRAS.length + goutte(52, 52).length, 1), intentionsAutres: [[2, F.GENRES_INTENTION.appel, x, y, F.JOUEUR, 900]] } });
  for (const t of DOIGTS) for (const libres of [1, 0]) {
    for (const dx of [0, 10]) {
      const b = banc(t, plus(40, 30, libres)), q = b.ecran([40, 30]), m = ou(t, `${dx} px, ${libres}`), c = [Math.floor(40.5 + dx / b.camera.echelle), 30]; b.clicEn({ x: q.x + dx, y: q.y }); assert.equal(resume(b), 'feuille epingleRivale', m);
      assert.deepEqual(b.boutons(), ['appel'], m); estLa(b, c, m); assert.equal(b.ctl.bouton('appel'), true, m); if (libres === 1) appele(b, c, m); else assert.deepEqual([b.soumis, resume(b)], [[], 'question'], m);
    }
    const l = jouer(t, [61, 53], plus(61, 57, libres)), m = ou(t, `loupe, ${libres}`); assert.equal(resume(l), 'loupe', m); l.dedans([61.5, 55.9]); assert.equal(resume(l), 'feuille epingleRivale', m); assert.deepEqual(l.boutons(), ['appel'], m); assert.ok(l.ctl.bouton('appel'), m); if (libres === 0) assert.deepEqual([l.soumis, resume(l)], [[], 'question'], m); else assert.equal(l.soumis.length, 1, m);
  }
});

test('T2b-25 : une épingle et son propre flocon ne se disputent rien : à côté d\'elle, pas de second Appel vers lui', () => {
  const EP = [{ numero: 3, x: 40, y: 34, t0: 100, type: F.TYPES_EPINGLE.gisement }], plus = { epingles: EP, gisements: [F0, { numero: 1, x: 40, y: 34, reste: 200, resteInitial: 200, rayon: 1 }] };
  for (const t of DOIGTS) { const b = banc(t, plus), q = b.ecran([40, 34]); b.clicEn({ x: q.x, y: q.y + 13 }); if (resume(b) !== 'feuille epingle') continue; assert.ok(!b.boutons().some(n => n.startsWith('appel')), `${t[0]} : ${b.boutons()}`); assert.equal(b.marque(), null); }
});

test('T2b-25 : un glisser entre ta peau et celle d\'Azur, après un toucher sur le sol : sa fiche ne garde rien du doigt d\'avant, et son Appel demande quelle épingle remplacer', () => {
  const plus = { etrangers: segment(74, 55, 84, 55).map(([x, y]) => [x, y, 2]), epingles: [{ numero: 3, x: 30, y: 30, t0: 100 }], jetons: { libres: 0 }, gisements: [] };
  for (const t of DOIGTS) {
    const b = jouer(t, [61, 54], plus); assert.equal(resume(b), 'feuille structure', t[0]); assert.equal(b.boutons()[0], 'appel');   // (271 c ; forme d'avant : 'appel gris')
    b.glisser([66, 52], [78.5, 54.3]); assert.equal(resume(b), 'feuille rivale', t[0]); assert.deepEqual(b.boutons().slice(0, 2), ['morsure', 'appel'], t[0]);
  }
});
test('T2b-25 : la goutte est tracée sur la carte, en tirets, sa pointe à l\'endroit et un « + » dans sa tête ; sur ton corps, rien n\'est tracé', () => {
  const tracer = c => { const b = jouer(DOIGTS[0], c), vu = { traits: [], textes: [], points: [] }; let tirets = []; const ctx = new Proxy({ setLineDash: d => { tirets = [...d]; }, stroke: () => vu.traits.push(tirets.length), fillText: (t, x, y) => vu.textes.push([t, x, y]), moveTo: (x, y) => vu.points.push([x, y]), lineTo: (x, y) => vu.points.push([x, y]) }, { get: (o, k) => o[k] ?? (() => {}), set: () => true }); tracerJalons(ctx, b.ordres(), 1, 'sans', 700); return { ...vu, q: b.ecran(c) }; };
  const { traits, textes, points, q } = tracer([61, 55]); assert.ok(traits.length > 0); assert.ok(traits.at(-1) > 0, 'en tirets'); assert.deepEqual(textes.map(t => t[0]), ['+']); assert.ok(Math.abs(textes[0][1] - q.x) <= 1 && textes[0][2] < q.y - 10); assert.ok(points.some(([x, y]) => Math.hypot(x - q.x, y - q.y) <= 1.5), JSON.stringify(points));
  const nu = tracer([61, 52]); assert.deepEqual([nu.traits, nu.textes], [[], []]);
});
