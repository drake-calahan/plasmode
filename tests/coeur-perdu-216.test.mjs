// Décision 216 (b) du J3 (cahier, § 0.98), lot T2b-4 : le cœur d'Azur sorti de ta vue est un anneau en tirets, là où tu l'as vu en dernier. Le tiret veut déjà dire « je sais qu'elle
// est par là, je ne la vois pas » (son repère d'avant la première rencontre) ; l'anneau plein est pour un cœur que tu vois. À la souris, au doigt et au clavier : « Vu ici pour la
// dernière fois ». Forme d'avant : un anneau plein, au milieu de ce qu'on voyait de son corps, là où son cœur n'avait jamais été. La phrase ne se dit que d'un cœur vraiment vu là.
// (décision 232 d, lot T2b-13) Un signe, un sens : ce cœur sorti de ta vue est le losange de son cœur, évidé, et sa phrase dit depuis combien de secondes. Formes d'avant, ici : l'anneau en
// tirets au même endroit, « Vu ici pour la dernière fois. », et, pour un cœur jamais vu, le même anneau au milieu de ce que tu voyais d'elle. Le tiret ne dit plus que son départ.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { creerLentilles } from '../src/interface/lentilles.js';
import { modeleHud } from '../src/interface/hud.js';
import { celluleSouche, creerSuiviAzur, suivreAzur } from '../src/interface/vue-ecran.js';
import { creerSignes } from '../src/interface/signes.js';
import { versEcran } from '../src/interface/camera.js';
import { codeAzur } from './aides/gestes-s1.mjs';
import { CORPS, AZUR, lire, pageDe } from './aides/signes-206.mjs';

const net = t => (t ?? '').replaceAll('\u00a0', ' ').replaceAll('’', '\''), TAILLES = [[1400, 966], [823, 707], [390, 844]], BLEU = '#6cb2ff', perduDe = s => `Cœur d'Azur. Vu ici il y a ${s} s.`, PERDU = perduDe(1);
/** Azur vue au tic `tic` : `coeur`, la place de son cœur ([−1, −1] : hors de ta vue ; null : pas de cœur dans la trame), `rang` lequel des siens ; `humeur`, `etrangers`, ses cellules. */
function vue(tic, coeur, { rang = 0, humeur = 0, etrangers = AZUR } = {}) {
  const j2 = codeAzur(CORPS.length, etrangers.length); j2.souches = j2.souches.map(l => (l[1] === 2 ? [...l.slice(0, 5), humeur, ...l.slice(6)] : l));
  return lire([], { tic, gisements: [], etrangers, s1: { vivres: coeur === null ? [-1, -1, -1, -1, -1, -1] : [...coeur, 60, 32, 0, rang] }, j2 });
}
/** Une toile qui note chaque cercle tracé : son centre, son rayon, sa couleur et ses tirets. */
function toile() {
  const cercles = []; let tirets = [], arcs = []; const N = () => {};
  const c = new Proxy({ setLineDash(t) { tirets = [...t]; }, beginPath() { arcs = []; }, arc(x, y, r) { arcs.push([x, y, r]); }, stroke() { for (const [x, y, r] of arcs) cercles.push({ x, y, r, couleur: this.strokeStyle, tirets }); }, measureText: t => ({ width: 7 * String(t).length }), createRadialGradient: () => ({ addColorStop: N }), createLinearGradient: () => ({ addColorStop: N }), createPattern: () => null, getImageData: () => ({ data: [] }) }, { get: (o, k) => (k in o ? o[k] : N) });
  return { cercles, lentilles: creerLentilles({ toile: { getContext: () => c, width: 1400, height: 966, style: {} }, densite: () => 1 }) };
}
/** Une partie : `voir(tic, coeur, options)` rend la page de cette image, avec les anneaux bleus tracés (centre, en tirets ou non), et `creux`, la place du losange évidé, null sans lui. */
function partie([l, h] = TAILLES[0], options = {}) {
  const { cercles, lentilles } = toile(), signes = creerSignes(), suivi = creerSuiviAzur(); return (tic, coeur, o = {}) => {
    cercles.length = 0; const v = vue(tic, coeur, o); suivreAzur(v, suivi); if (o.sansImage) return null;   // une trame lue, et pas d'image
    const q = pageDe(v, { l, h, signes, lentilles, coeurPerdu: suivi.perdu.ou, vuAu: suivi.perdu.au, ...options }), a = q.s.azur; return { ...q, creux: a?.perdu === true ? [Math.round(a.x), Math.round(a.y)] : null, anneaux: cercles.filter(k => k.couleur === BLEU).map(k => [Math.round(k.x), Math.round(k.y), k.tirets.length > 0]) };
  };
}
const la = (q, x, y) => { const p = versEcran(q.camera, x + 0.5, y + 0.5); return [Math.round(p.x), Math.round(p.y)]; }, signe = q => q.signes.pose.filter(o => o.genre === 'coeurAzur').length;

test('216 b, 232 d : son cœur sort de ta vue : son losange évidé, là où tu l\'as vu en dernier ; plein quand tu le vois, et plus d\'anneau (241 c)', () => {
  for (const T of TAILLES) {
    // (241 c) forme d'avant : un anneau bleu plein autour de son cœur, sauf au portrait ; le losange le remplace partout, et l'endroit de son cœur ne reste jamais sans marque
    const voir = partie(T); let q = voir(300, [84, 60]); assert.deepEqual(q.anneaux, [], `${T[0]} : vu`); assert.equal(signe(q), 1);
    q = voir(310, [80, 60]); assert.deepEqual(q.anneaux, [], `${T[0]} : il marche`); assert.equal(signe(q), 1);
    for (const t of [311, 400, 900]) { q = voir(t, [-1, -1]); assert.deepEqual(q.creux, la(q, 80, 60), `${T[0]}, tic ${t} : perdu`); assert.deepEqual(q.anneaux, []); assert.equal(signe(q), 0, 'son signe est pour un cœur que tu vois'); }
    q = voir(901, [70, 60]); assert.deepEqual(q.anneaux, [], `${T[0]} : revu`); assert.equal(signe(q), 1); assert.equal(q.creux, null); q = voir(902, [-1, -1]); assert.deepEqual(q.creux, la(q, 70, 60));
  }
});
test('216 b, 232 d : « Vu ici il y a 1 s », à la souris, sur tout le losange, et au clavier ; son nom reste hors de la carte', () => {
  for (const T of TAILLES) {
    const voir = partie(T); voir(300, [80, 60]); const q = voir(311, [-1, -1]), a = q.s.azur; assert.equal(a.etiquette.cachee, true);
    for (let k = 0; k < 8; k++) for (const r of [0, 0.5, 0.7]) assert.equal(net(q.signes.phraseSous(a.x + r * a.r * Math.cos(k), a.y + r * a.r * Math.sin(k))), PERDU, `${T[0]}, ${k}, ${r}`);
    const m = modeleHud({ vue: q.vue, etat: { croix: { x: 80, y: 60 } }, camera: q.camera, disposition: q.d, signes: q.signes }, {}); assert.equal(net(m.lecture?.lignes[0]), PERDU, `${T[0]} : la croix`);
    assert.notEqual(net(q.signes.phraseSous(a.x + 3 * a.r, a.y - 3 * a.r)), PERDU);
  }
  const voir = partie(); voir(300, [80, 60]); assert.equal(net(voir(311, [-1, -1], { humeur: -10 }).au(80, 60)), PERDU, '(T2b-16, décision 244) forme d\'avant : la même phrase, puis « Humeur − 10 envers toi. »'); assert.equal(net(voir(312, [80, 60]).au(80, 60)), 'Cœur d\'Azur.');
});
test('216 b : au doigt posé, la même phrase ; un toucher bref ouvre sa feuille', () => {
  const voir = partie(); voir(300, [80, 60]); const q = voir(311, [-1, -1]), a = q.s.azur, m = modeleHud({ vue: q.vue, etat: { lecture: { x: a.x, y: a.y, doigt: true } }, camera: q.camera, disposition: q.d, signes: q.signes }, {});
  assert.equal(net(m.lecture?.lignes[0]), PERDU); assert.equal(a.repere, false, 'ce n\'est pas son départ : le toucher ouvre la feuille d\'Azur (controle.js, choisirAzur)');
});
test('216 b, 232 d : son cœur jamais vu : rien au milieu de ce que tu vois d\'elle, et son corps ne dit pas « vu ici »', () => {
  const voir = partie(), q = voir(300, [-1, -1]), i = celluleSouche(q.vue, 2), x = i % q.vue.W, y = (i - x) / q.vue.W; assert.deepEqual(q.anneaux, []); assert.equal(q.creux, null); assert.equal(net(q.au(x, y)), 'Azur. Son cœur n\'est pas en vue.', '(228 d) forme d\'avant : « Azur. », et rien de ses tirets');
  // tu as vu un de ses cœurs, et c'est un autre, jamais vu, dont la trame parle
  const autre = partie(); autre(300, [84, 60]); const r = autre(310, [-1, -1], { rang: 1 }); assert.deepEqual(r.anneaux, []); assert.equal(r.creux, null); assert.equal(net(r.au(84, 60)), 'Azur. Son cœur n\'est pas en vue.', '(232 d) forme d\'avant : rien'); assert.equal(net(autre(320, [-1, -1], { rang: 0 }).au(84, 60)), perduDe(2));
});
test('216 b : ni une autre partie, ni un cœur mort ne gardent ce losange ; là où la trame ne parle pas de son cœur, rien n\'est au milieu d\'elle', () => {
  const voir = partie(); voir(500, [84, 60]); let q = voir(20, [-1, -1]); assert.equal(q.creux, null); assert.doesNotMatch(net(q.au(84, 60)), /Vu ici/, 'une autre partie');
  voir(30, [84, 60]); q = voir(40, null); assert.deepEqual(q.anneaux, [], '(232 d) forme d\'avant : un anneau plein au milieu de ce que tu vois d\'elle'); assert.equal(q.creux, null); assert.equal(q.s.azur, null, '(T2b-16) l\'anneau n\'existe plus : ni place prise, ni rond à toucher au milieu d\'elle'); assert.doesNotMatch(net(q.au(84, 60)), /Vu ici/);
  q = voir(50, null, { etrangers: [] }); assert.deepEqual(q.anneaux, [], 'plus rien d\'elle');
});
test('216 b : au portrait, sans les signes de la carte, rien : ce losange en est un', () => {
  const { lentilles } = toile(), v = vue(311, [-1, -1]), { camera } = pageDe(v, { l: 390, h: 844 }), voir = muets => lentilles.dessiner(v, {}, camera, { largeur: 390, hauteur: 844, muets, coeurPerdu: 60 * v.W + 80 }).azur;
  assert.equal(voir(null), null); assert.equal(voir(creerSignes().muets).perdu, true);
});
test('216 b : vu un instant entre deux images, il a été vu', () => {
  const voir = partie(); voir(300, [84, 60], { sansImage: true }); voir(301, [82, 60], { sansImage: true }); const q = voir(302, [-1, -1]); assert.deepEqual(q.creux, la(q, 82, 60)); assert.equal(net(q.au(82, 60)), PERDU);
});
test('216 b : une lentille ouverte rend son nom à côté du losange évidé', () => {
  const voir = partie(TAILLES[0], { lentille: 2 }); voir(300, [80, 60]); const q = voir(311, [-1, -1]); assert.equal(net(q.s.azur.etiquette.texte), 'Azur'); assert.equal(q.s.azur.etiquette.cachee, false); assert.deepEqual(q.creux, la(q, 80, 60));
});
