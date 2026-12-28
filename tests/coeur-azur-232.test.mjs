// Décision 232 (d) du J3 (cahier, § 0.114) et la réponse du coordinateur au lot T2b-13 : un signe, un sens, pour le cœur d'Azur.
//   Un cœur d'elle que tu vois, le premier ou un second : le losange au cœur plein ; au toucher, lequel. Forme d'avant : un second, le même losange au cœur creux.
//   Son cœur vu plus tôt : ce losange, évidé, là où il était, et son âge au toucher. Forme d'avant : un cercle bleu en tirets.
//   Le cercle en tirets ne dit plus que « Azur est par là, tu ne l'as pas encore vue ». Une part d'elle vue, il s'en va pour de bon : au milieu de ce qu'on voit d'elle, il montrait un endroit
//   où son cœur n'est pas. « Son cœur est caché » (avant 255 : « n'est pas en vue ») se dit sur son corps, sur sa feuille et au panneau, sans endroit sur la carte ; et un geste qui passait par ce cercle passe sur son corps.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { creerLentilles } from '../src/interface/lentilles.js';
import { modeleHud, disposition, feuilleDe } from '../src/interface/hud.js';
import { celluleSouche, coeurCache, creerSuiviAzur, suivreAzur, repereAzur } from '../src/interface/vue-ecran.js';
import { readFileSync } from 'node:fs';
import { creerSignes, COULEURS_SIGNES } from '../src/interface/signes.js';
import { creerControle } from '../src/interface/controle.js';
import { creerCamera, redimensionner, poserBoite, versEcran } from '../src/interface/camera.js';
import { ETATS_SECOND } from '../src/interface/lecteur-trame.js';
import { SIGNES_DITS } from '../src/interface/premieres.js';
import { LEGENDE_SIGNES, legendeSignes } from '../src/interface/textes/signes.js';
import * as F from '../src/logique/trame-format.js';
import { creerLecteur } from '../src/interface/lecteur-trame.js';
import { vifAuPortrait } from '../src/interface/vivres-azur.js';
import { trameEveil } from './aides/eveil-trame.mjs';
import { codeAzur } from './aides/gestes-s1.mjs';
import { griser } from './aides/viser-163.mjs';
import { relever, decrireManques } from './aides/lexique.mjs';
import { CORPS, AZUR, lire, pageDe } from './aides/signes-206.mjs';

const net = t => (t ?? '').replaceAll('\u00a0', ' ').replaceAll('’', '\''), TAILLES = [[1400, 966], [823, 707], [390, 844]], { bleu: BLEU } = COULEURS_SIGNES, ANNEAU = '#6cb2ff', DEPART = { x: 80, y: 60 };
const conforme = t => { const m = relever(net(t)); assert.deepEqual(m, [], decrireManques(t, m)); };
/** Une toile qui note les cercles et les losanges : centre, demi-largeur, couleur, en trait ou plein, en tirets ou non. */
function toile() {
  const T = []; let m = [0, 0, 1, 1], pile = [], L = [], arcs = [], tirets = []; const P = (x, y) => [m[0] + m[2] * x, m[1] + m[3] * y];
  const noter = (quoi, c) => { for (const [x, y, r] of arcs) T.push({ forme: 'cercle', quoi, x, y, r, couleur: quoi === 'plein' ? c.fillStyle : c.strokeStyle, tirets: tirets.length > 0 }); if (L.length >= 4 && arcs.length === 0) { const X = L.map(p => p[0]), Y = L.map(p => p[1]); T.push({ forme: L.length === 4 ? 'losange' : 'autre', quoi, x: (Math.min(...X) + Math.max(...X)) / 2, y: (Math.min(...Y) + Math.max(...Y)) / 2, r: (Math.max(...X) - Math.min(...X)) / 2, couleur: quoi === 'plein' ? c.fillStyle : c.strokeStyle }); } };
  const c = new Proxy({ setLineDash(t) { tirets = [...t]; }, save() { pile.push([...m]); }, restore() { m = pile.pop(); }, translate(x, y) { const [u, v] = P(x, y); m = [u, v, m[2], m[3]]; }, scale(x, y) { m = [m[0], m[1], m[2] * x, m[3] * y]; }, beginPath() { L = []; arcs = []; }, moveTo(x, y) { L.push(P(x, y)); }, lineTo(x, y) { L.push(P(x, y)); }, bezierCurveTo(a, b, u, v, x, y) { L.push(P(a, b), P(u, v), P(x, y)); }, arc(x, y, r) { arcs.push([...P(x, y), r * m[2]]); }, stroke() { noter('trait', c); }, fill() { noter('plein', c); }, measureText: t => ({ width: 7 * String(t).length }), createRadialGradient: () => ({ addColorStop() {} }) }, { get: (o, k) => (k in o ? o[k] : k === 'canvas' ? { width: 1400, height: 966 } : () => {}), set: (o, k, v) => { o[k] = v; return true; } });
  return { c, T };
}
/** Azur au tic `tic` : `coeur`, la place de son cœur ([−1, −1] : hors de ta vue) ; `vues`, ses cellules que tu vois. */
function vue(tic, coeur, { vues = AZUR, rang = 0, humeur = 0, seconds = [], ...o } = {}) {
  const j2 = { ...codeAzur(CORPS.length, vues.length), voies: [0, 6, 47, 0] }; j2.souches = j2.souches.map(l => (l[1] === 2 ? [...l.slice(0, 5), humeur, ...l.slice(6)] : l));
  return lire([], { tic, gisements: [], taches: [], etrangers: vues, s1: { vivres: [...coeur, 60, 32, 0, rang], seconds }, j2, ...o });
}
/** Une partie : `voir(tic, coeur, options)`, la page de cette image et ce que les deux toiles ont tracé. */
function partie([l, h] = TAILLES[0], plus = {}) {
  const signes = creerSignes(), suivi = creerSuiviAzur(); return (tic, coeur, o = {}) => {
    const { c, T } = toile(), lentilles = creerLentilles({ toile: { getContext: () => c, width: l, height: h, style: {} }, densite: () => 1 }), v = vue(tic, coeur, o); suivreAzur(v, suivi);
    const q = pageDe(v, { l, h, signes, lentilles, coeurPerdu: suivi.perdu.ou, vuAu: suivi.perdu.au, azur: repereAzur(v, suivi, DEPART), ...plus }), n = T.length; signes.tracer(c, null); return { ...q, T, carte: T.slice(0, n), suivi };
  };
}
const la = (q, x, y) => versEcran(q.camera, x + 0.5, y + 0.5), pres = (a, b, d = 1.5) => Math.hypot(a.x - b.x, a.y - b.y) <= d;
/** Les cercles d'Azur de l'écran, en tirets ou pleins ; ses losanges au cœur : leur place, et si le cœur est plein. */
const tirets = q => q.T.filter(t => t.forme === 'cercle' && t.couleur === ANNEAU && t.tirets), pleins = q => q.T.filter(t => t.forme === 'cercle' && t.couleur === ANNEAU && !t.tirets && t.r > 8);
const coeurs = (q, couleur = BLEU) => q.T.filter(t => t.forme === 'losange' && t.quoi === 'trait' && t.couleur === couleur && t.r > 8).map(t => ({ x: t.x, y: t.y, r: t.r, plein: q.T.some(k => k.forme === 'autre' && k.quoi === 'plein' && k.couleur === couleur && pres(k, t, 3)) }));

test('232 d : son cœur sort de ta vue : son losange au cœur, évidé, là où tu l\'as vu en dernier ; plus de cercle en tirets ; aux trois tailles', () => {
  for (const T of TAILLES) {
    // (241 c) loin des boutons du portrait : ils le feraient se mettre à côté ; forme d'avant : en (80, 60), tracé avec la carte, sous eux
    const voir = partie(T); let q = voir(300, [80, 50]); assert.deepEqual(tirets(q), []); assert.equal(coeurs(q).length, 1, `${T[0]} : vu`); assert.equal(coeurs(q)[0].plein, true);
    for (const t of [311, 900]) { q = voir(t, [-1, -1]); assert.deepEqual(tirets(q), [], `${T[0]}, tic ${t} ; forme d'avant : un cercle en tirets`); assert.deepEqual(pleins(q), []); const [k, ...plus] = coeurs(q); assert.ok(k, `${T[0]}, tic ${t}`); assert.equal(plus.length, 0); assert.equal(k.plein, false, 'évidé'); assert.ok(pres(k, la(q, 80, 50)), 'sur sa cellule'); }
    q = voir(901, [70, 60]); assert.equal(coeurs(q)[0].plein, true, 'revu');
  }
});
test('232 d : au toucher, depuis combien de secondes ; à la souris, au doigt et au clavier, sur tout le losange', () => {
  for (const T of TAILLES) {
    const voir = partie(T); voir(300, [80, 60]);
    for (const [tic, s] of [[301, 1], [315, 1], [320, 2], [540, 24], [1500, 120]]) {
      const q = voir(tic, [-1, -1]), p = la(q, 80, 60), dit = `Cœur d'Azur. Vu ici il y a ${s} s.`; assert.equal(net(q.signes.phraseSous(p.x, p.y)), dit, `${T[0]}, tic ${tic}`); conforme(dit); const r = coeurs(q)[0].r; for (const [u, v] of [[0.8, 0], [-0.8, 0], [0, 0.8], [0, -0.8]]) assert.equal(net(q.signes.phraseSous(p.x + u * r, p.y + v * r)), dit);
      const m = modeleHud({ vue: q.vue, etat: { croix: { x: 80, y: 60 } }, camera: q.camera, disposition: q.d, signes: q.signes }, {}); assert.equal(net(m.lecture?.lignes[0]), dit, `${T[0]} : la croix du clavier`);
    }
  }
  const voir = partie(); voir(300, [80, 60]); assert.equal(net(voir(540, [-1, -1], { humeur: -10 }).au(80, 60)), 'Cœur d\'Azur. Vu ici il y a 24 s.', '(T2b-16, décision 244) forme d\'avant : « … Humeur − 10 envers toi. »');
  // c'est le dernier instant où tu l'as vu qui compte, et celui de ce cœur-là
  const deux = partie(); deux(300, [80, 60]); deux(400, [82, 60]); deux(600, [70, 60], { rang: 1 }); assert.equal(net(deux(640, [-1, -1]).au(82, 60)), 'Cœur d\'Azur. Vu ici il y a 24 s.'); assert.equal(net(deux(640, [-1, -1], { rang: 1 }).au(70, 60)), 'Cœur d\'Azur. Vu ici il y a 4 s.');
});
test('232 d : la première fois, sa phrase est la même, et ses coins sont autour du losange seul, son âge à côté (260 a, 4 ; forme d\'avant : autour des deux, collés)', () => {
  const voir = partie(); voir(300, [80, 60]); const q = voir(540, [-1, -1]), s = q.signes.premiers[SIGNES_DITS.indexOf('coeurPerdu')]; assert.ok(s); assert.deepEqual([s.wx, s.wy], [80, 60]); assert.equal(net(q.signes.phraseDuSigne(s)), 'Cœur d\'Azur. Vu ici il y a 24 s.'); const k = coeurs(q)[0]; assert.ok(Math.abs(s.large - k.r) <= 5 * q.d.e); assert.deepEqual([Math.abs(s.x - k.x) < 1, Math.abs(s.y - k.y) < 1, s.l <= 2 * k.r + 10 * q.d.e], [true, true, true], JSON.stringify([s.x, s.y, s.l, k, q.d.e])); const [m, ...plus] = q.signes.pose.filter(o => o.genre === 'motCoeur'); assert.equal(net(m.texte), 'Vu il y a 24 s'); assert.equal(plus.length, 0);
});
test('232 d : son cœur jamais vu : aucun cercle au milieu de ce que tu vois d\'elle, à aucune taille ; son corps le dit', () => {
  for (const T of TAILLES) {
    const q = partie(T)(300, [-1, -1]); assert.deepEqual([tirets(q), pleins(q), coeurs(q)], [[], [], []], `${T[0]} ; forme d'avant : un cercle en tirets au milieu d'elle`); const i = celluleSouche(q.vue, 2), n = q.vue.W;
    for (const [x, y] of [[i % n, (i - i % n) / n], [70, 60], [84, 60], [78, 60]]) assert.equal(net(q.au(x, y)), 'Azur. Son cœur est caché.', `${T[0]} : ${x}, ${y}`); assert.equal(q.au(75, 40), null, 'à côté d\'elle, rien');
  }
  // son cœur en vue, son corps se tait, comme avant ; un reste gris dit ce qu'il est
  assert.equal(partie()(300, [84, 60]).au(70, 60), null); { const q = pageDe(griser(vue(300, [-1, -1]), [[70, 60]])); assert.match(net(q.au(70, 60)), /^Bras coupé d'Azur/, '(décision 251 c, 4) forme d\'avant : « Reste d\'Azur »'); }
});
test('232 d : une lentille ouverte rend le nom d\'Azur près de son corps, sans cercle', () => {
  const q = partie(TAILLES[0], { lentille: 2 })(300, [-1, -1]); assert.deepEqual([tirets(q), pleins(q)], [[], []]); assert.equal(net(q.s.azur?.etiquette.texte), 'Azur'); assert.equal(q.s.azur.etiquette.cachee, false);
  assert.deepEqual(q.T.filter(t => t.forme === 'cercle' && t.couleur === ANNEAU), [], 'pas même un point'); { const a = q.s.azur, E = a.etiquette; assert.equal(a.r, 0, 'aucun anneau où viser'); if (!(a.place > 0)) assert.ok(E.x - E.l / 2 - a.x <= 9 * q.d.e, `son nom touche son corps : ${E.x - E.l / 2 - a.x} px`); }
  const voir = partie(TAILLES[0], { lentille: 2 }); voir(300, [80, 60]); const r = voir(311, [-1, -1]); assert.equal(net(r.s.azur.etiquette.texte), 'Azur'); assert.equal(coeurs(r).length, 1);
});
test('232 d : tant qu\'aucune part d\'elle n\'est vue, le cercle en tirets et « Azur » à son départ, sur la carte ou au bord ; une part vue, il s\'en va pour de bon', () => {
  for (const T of TAILLES.slice(0, 2)) {
    const voir = partie(T), pas = { vues: [], j2: { ...codeAzur(CORPS.length, 0), voies: [0, 6, 47, 0] } }; pas.j2.souches = pas.j2.souches.slice(0, 1); let q = voir(100, [-1, -1], pas);
    assert.equal(q.s.azur?.repere, true, `${T[0]}`); assert.equal(tirets(q).length, 1); assert.equal(net(q.s.azur.etiquette.texte), 'Azur'); assert.equal(q.s.azur.etiquette.cachee, false); assert.ok(pres(tirets(q)[0], la(q, DEPART.x, DEPART.y)));
    // cachée de nouveau, sa ligne du champ 23 disparaît, comme avant qu'on la voie : seul le suivi sait
    voir(110, [-1, -1]); q = voir(200, [-1, -1], pas); assert.deepEqual([tirets(q), pleins(q)], [[], []], `${T[0]} : cachée de nouveau ; forme d'avant : le cercle revenait à son départ`); assert.equal(q.s.azur, null);
  }
  const s = creerSuiviAzur(); assert.equal(repereAzur(vue(100, [-1, -1], { vues: [], j2: { ...codeAzur(CORPS.length, 0), souches: [[1, 1, 60, 0, 0, 0, 1, CORPS.length, 0, 0]] } }), s, DEPART), DEPART, 'jamais vue');
});
test('232 d : un second cœur d\'Azur que tu vois est un cœur d\'Azur : le même losange, plein ; au toucher, et la première fois, lequel c\'est', () => {
  const E = ETATS_SECOND, PART = []; for (let y = 30; y < 36; y++) for (let x = 80; x < 86; x++) PART.push([x, y, 2]);
  for (const T of TAILLES) {
    const q = partie(T)(300, [84, 60], { vues: [...AZUR, ...PART], seconds: [[2, E.ne, 82, 32, 0, 36, 1, 1]] }), K = coeurs(q), second = K.find(k => pres(k, la(q, 82, 32))), premier = K.find(k => k !== second); assert.equal(K.length, 2, `${T[0]}`); assert.ok(second && premier); assert.deepEqual([second.plein, premier.plein], [true, true], 'forme d\'avant : un cœur creux'); assert.ok(Math.abs(second.r - premier.r) < 0.01, 'le même dessin');
    assert.match(net(q.au(82, 32)), /^Second cœur d'Azur : il ne nourrit que cette part\. Le presser ne met pas Azur à ta merci\.$/); const s = q.signes.premiers[SIGNES_DITS.indexOf('secondAzur')]; assert.ok(s); assert.match(net(q.signes.phraseDuSigne(s)), /^Second cœur d'Azur/); assert.equal(q.signes.premiers[SIGNES_DITS.indexOf('coeurAzur')]?.genre, 'coeurAzur');
  }
  // son vrai cœur mort, celui qui compte est son cœur : la première fois aussi
  { const q = partie()(300, [-1, -1], { vues: [...AZUR, ...PART], seconds: [[2, E.compte, 82, 32, 0, 36, 1, 1]] }), [o] = q.signes.pose.filter(p => p.genre === 'secondAzur'), de = cle => q.signes.premiers[SIGNES_DITS.indexOf(cle)] ?? null; assert.ok(o); assert.equal(de('secondAzur'), null); assert.equal(de('coeurAzur')?.genre, 'secondAzur'); assert.match(net(q.signes.phraseDuSigne(de('coeurAzur'))), /^Cœur d'Azur\./); }
  // né hors de ta vue, sa part de nouveau vive : le même losange plein
  { const places = PART.map(p => p.slice(0, 2)), toute = v => { v.revele.fill(1); return v; }, avant = toute(griser(vue(300, [-1, -1], { vues: [...AZUR, ...PART], seconds: [[2, E.attend, 82, 32, 480, 9, 0, 1]] }), places)), q = pageDe(toute(vue(480, [-1, -1], { vues: [...AZUR, ...PART] })), { avant: [avant] }), [o] = q.signes.pose.filter(p => p.genre === 'secondAzur'); assert.ok(o); assert.deepEqual([o.nom, o.couleur], ['coeur', BLEU]); }
  // la part grise dit autre chose : son cœur creux et l'anneau qui se vide ; (décision 238 b) bleus, avec leur mot, forme d'avant : gris, et muets
  const g = pageDe(griser(vue(300, [84, 60], { vues: [...AZUR, ...PART], seconds: [[2, E.attend, 82, 32, 480, 36, 1, 1]] }), PART.map(p => p.slice(0, 2)))), [o] = g.signes.pose.filter(p => p.genre === 'part'); assert.deepEqual([o.nom, o.couleur, o.azur, net(o.texte)], ['creux', BLEU, true, 'Second cœur d\'Azur dans 18 s']);
});
test('232 d : « Les signes » : le cercle en tirets et le cœur creux d\'un second n\'y sont plus ; la place de chaque signe dit reste la sienne', () => {
  const l = cle => { const s = legendeSignes(['appel', 'poussee']).find(q => q.cle === cle); return s === undefined ? null : net(`${s.nom} : ${s.dit}`); };
  assert.equal(l('coeurAzur'), 'Cœur dans un losange : un cœur d\'une rivale. Touche-le, il dit lequel.'); assert.equal(l('coeurPerdu'), 'Cœur creux dans un losange : le cœur d\'une rivale, vu là plus tôt, et plus en vue.'); assert.equal(l('secondAzur'), null);
  for (const s of LEGENDE_SIGNES) { assert.doesNotMatch(s.nom, /tirets/); conforme(s.dit); } assert.equal(new Set(LEGENDE_SIGNES.map(s => s.nom)).size, LEGENDE_SIGNES.length, 'un nom, un signe');
  // les bits d'une sauvegarde ne bougent pas
  assert.deepEqual([SIGNES_DITS.indexOf('secondAzur'), SIGNES_DITS.indexOf('coeurPerdu'), SIGNES_DITS.indexOf('repas')], [13, 17, 18], '(réunion avec T2b-10 : le filet de 218 b vient après eux ; forme d\'avant : dix-huit signes)');
});

// ---------------------------------------------------------------- là où elle se dit, et les gestes
const page = (coeur, { faim = 0, vues = AZUR } = {}) => { const j2 = { ...codeAzur(CORPS.length, vues.length), voies: [0, 6, 47, 0] }; return creerLecteur().lire(trameEveil({ corps: CORPS, etrangers: vues, epingles: [], jetons: { libres: 1 }, gisements: [], taches: [], tic: 300, objectif: { id: F.OBJECTIFS.rivale, fin: 6000 }, s1: { vivres: [...coeur, 57, 1, faim, 0] }, j2 })); };
const hud = (v, etat = {}, [l, h] = TAILLES[0]) => { const c = creerCamera({ largeur: v.W, hauteur: v.H, j2: true }), d = disposition(l, h, { j2: true, u1: l > h, portraitU1: l <= h }); redimensionner(c, l, h); poserBoite(c, { cx: 60, cy: 52, rayon: 40 }); return modeleHud({ vue: v, etat, camera: c, disposition: d }, {}); };
test('232 d : « Son cœur est caché » se dit au panneau et sur sa feuille, tant que c\'est vrai', () => {
  // (refondu, décision 253 d : l'état d'Azur, plus son sucre. Formes d'avant : « … mange : encore 57 S. », et au téléphone « Cœur hors de vue, il mange : encore 57 S »)
  const panneauDe = v => { const p = hud(v).bandeau.panneau; return net(`${p.condition} ${p.etape}`); }, panneau = (...a) => panneauDe(page(...a)); assert.equal(panneau([84, 60]), 'Prive-la de flocons, 6 s de suite. Un seul flocon nourrit son cœur. ou presse son cœur, 6 s : tu ne le touches pas.');
  const CACHE = 'Prive-la de flocons, 6 s de suite. Un seul flocon nourrit son cœur. ou presse son cœur, 6 s : il est caché.';   // (refondu, décision 260 d : dit à l'autre voie, un cœur caché ne se presse pas ; forme d'avant : « … Son cœur est caché. Un seul flocon le nourrit. »)
  assert.equal(panneau([-1, -1]), CACHE, 'forme d\'avant : « Son cœur mange », comme si on le voyait'); assert.equal(panneau([-1, -1], { faim: 1 }), CACHE, '(décisions 238 a et 246) formes d\'avant : « Azur a faim : plus que 57 S. », puis « Son cœur n\'est pas en vue. Azur a faim : plus que 57 S. »'); conforme(panneau([-1, -1]));
  // sans cœur, ou sans rien qu'on en sache, il n'y a pas de cœur à chercher
  { const sans = page([-1, -1]); sans.vivres[F.VI_COEUR] = -1; assert.equal(coeurCache(sans), false); assert.doesNotMatch(panneauDe(sans), /caché/); const tait = page([-1, -1]); tait.vivres = undefined; assert.equal(coeurCache(tait), false); assert.equal(coeurCache(page([-1, -1])), true); }
  const rien = page([-1, -1], { vues: [] }); assert.equal(panneauDe(rien), CACHE, 'pas encore vue : c\'est vrai aussi');
  // la barre du téléphone : deux lignes de vingt signes
  const bref = v => net(vifAuPortrait(v, { progres: 0, alerte: false, condition: '' }, {}, null).texte), t = bref(page([-1, -1])); assert.equal(bref(page([84, 60])), 'Azur a un flocon, rien ne presse son cœur', '(refondu, 260 d : les deux voies) forme d\'avant : « Le cœur d\'Azur mange sur un seul flocon »'); assert.equal(t, 'Cœur d\'Azur caché, un seul flocon'); { let lignes = 1, l = 0; for (const mot of t.split(' ')) { if (l > 0 && l + 1 + mot.length > 20) { lignes++; l = mot.length; } else l += (l > 0 ? 1 : 0) + mot.length; } assert.ok(lignes <= 2, `${lignes} lignes`); }
  const pourquoi = v => feuilleDe(v, { genre: 'rivale', org: 2, x: 70, y: 60 }, { notions: ['morsure'], u1: true }).pourquoi.map(net); assert.ok(pourquoi(page([-1, -1])).includes('Son cœur est caché.')); assert.ok(!pourquoi(page([84, 60])).some(k => /caché/.test(k)));
  // à ta merci, il n'y a plus de cœur à trouver : sa feuille ne parle que du choix
  { const v = page([-1, -1]); for (let r = 0; r < F.SO_LIGNES; r++) if (v.souches[r * F.SO_LARGEUR + F.SO_NUMERO] === 2) v.souches[r * F.SO_LARGEUR + F.SO_ETAT] |= F.SO_A_MERCI; assert.ok(!pourquoi(v).some(k => /caché/.test(k)), 'à ta merci'); }
});
test('232 d : ce qui se faisait sur le cercle se fait sur son corps : le toucher ouvre sa feuille, un glisser du corps la mord ; là où il était, le sol est le sol', () => {
  // son corps en arc : le milieu de ce qu'on voit d'elle, où le cercle se posait, est loin de ses autres cellules
  for (const genre of ['souris', 'doigt']) for (const T of TAILLES) {
    const voir = partie(T), q = voir(300, [-1, -1]), soumis = [], lances = [], ctl = creerControle({ camera: q.camera, notions: ['appel', 'cran', 'poussee', 'coupe', 'morsure', 'traiter', 'priorite', 'tenir'], priorite: true, soumettre: c => soumis.push(c), lancerFantome: c => lances.push(c) }); ctl.trame(q.vue); ctl.etiquettes(q.s.azur ?? null, q.s, null);
    let t = 1000; const p = (phase, x, y) => { const z = la(q, x, y); ctl.gestes.pointeur({ phase, id: 1, x: z.x, y: z.y, t: t += 20, genre, bouton: 0 }); };
    p('bas', 76, 60); p('haut', 76, 60); assert.deepEqual([ctl.etat().feuille?.genre, ctl.etat().feuille?.org], ['rivale', 2], `${genre}, ${T[0]}`); ctl.fermer?.();
    p('bas', 62, 52); for (let k = 1; k <= 5; k++) p('bouge', 62 + (76 - 62) * k / 5, 52 + (60 - 52) * k / 5); p('haut', 76, 60); assert.deepEqual(lances.filter(c => c.type === 'mordre').map(c => c.cible), [2], `${genre}, ${T[0]} : sa Morsure`);
  }
  const q = partie()(300, [-1, -1]); assert.equal(q.s.azur, null, 'aucun anneau où viser');
});
test('232 d : la vraie page donne aux signes le tic où ce cœur a été vu, et l\'endroit', () => {
  // (la suite n'ouvre pas principal.js : ses lignes s'y lisent)
  const src = readFileSync(new URL('../src/jeu/principal.js', import.meta.url), 'utf8'); assert.match(src, /entreeSignes\.vuAu = suiviAzur\.perdu\.au;/); assert.match(src, /entreeLentilles\.coeurPerdu = suiviAzur\.perdu\.ou;/);
});
