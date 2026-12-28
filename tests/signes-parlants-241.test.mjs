// Décisions 238 (a, b, c) et 241 (b, c, d, e) du J3 (cahier, § 0.120 et 0.123), lot T2b-16 : « aucun signe muet ». Ce qui dure moins d'un pouls ne se dit pas ; au-delà, un mot, jamais une
// image seule ; sans place pour le mot, pas de signe.
//   Le cœur d'Azur est son losange, sur son cœur même : le grand anneau bleu et ses parts vides s'en vont. Pressé, ses parts pleines l'entourent, avec « À ta merci dans 3 s ».
//   Sorti de ta vue, il ne passe plus sous une épingle, et porte son âge dès qu'il y a la place (249 a, 4 ; forme d'avant : quand un ordre à toi est là). Son ordre est l'épingle bleue, qu'elle ait faim ou non, à côté de la tienne.
//   Un second cœur se dit du début, le sien et le tien ; « Peu de sucre », au second pouls ; un mur répond au toucher ; l'objectif dit un geste, un nombre, un but.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { creerSignes, COULEURS_SIGNES, TEXTES_MAX, SIGNES_MAX, PRES_SIGNE } from '../src/interface/signes.js';
import { DESSINS } from '../src/interface/dessins-signes.js';
import { creerLentilles } from '../src/interface/lentilles.js';
import { creerRessenti } from '../src/interface/ressenti.js';
import { versEcran, versMonde } from '../src/interface/camera.js';
import { RAYON_TETE, SOMMET_EPINGLE, TETE_EPINGLE } from '../src/interface/selection.js';
import { SUJETS } from '../src/interface/etiquettes.js';
import { SIGNES_DITS } from '../src/interface/premieres.js';
import { creerSuiviAzur, suivreAzur } from '../src/interface/vue-ecran.js';
import { conditionBreve, voiePresser } from '../src/interface/textes/acte1.js';
import { MESSAGES_GESTE, coeurTient, compteRetombe, ligneChute, phrasePression } from '../src/interface/textes/ressenti.js';
import { legendeSignes } from '../src/interface/textes/signes.js';
import * as F from '../src/interface/lecteur-trame.js';
import { segment, trameEveil, goutte } from './aides/eveil-trame.mjs';
import { codeAzur } from './aides/gestes-s1.mjs';
import { griser } from './aides/viser-163.mjs';
import { relever, decrireManques } from './aides/lexique.mjs';
import { CORPS, AZUR, lire, pageDe } from './aides/signes-206.mjs';

const net = t => (t === null || t === undefined ? t : t.replaceAll('\u00a0', ' ').replaceAll('’', '\'')), TAILLES = [[1400, 966], [823, 707], [390, 844]], { or: OR, bleu: BLEU } = COULEURS_SIGNES, G = F.GENRES_INTENTION, E = F.ETATS_SECOND;
const conforme = t => { const m = relever(net(t)); assert.deepEqual(m, [], decrireManques(t, m)); };
const bloc = (x0, y0, l, h) => { const c = []; for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + l; x++) c.push([x, y]); return c; };
/** Azur n'est pas fâchée : son Humeur ne se dit pas. */
const CODE = (n, m) => { const c = codeAzur(n, m); c.souches = c.souches.map(l => (l[1] === 2 ? [...l.slice(0, 5), 0, ...l.slice(6)] : l)); return c; };
/** Azur, son cœur en (80, 40) d'abord, loin des boutons du portrait ; `compte`, les secondes où tu l'as pressé ; `ordres`, ses intentions ; `vives`, `gris` : d'autres cellules d'elle, reliées ou coupées de son cœur. */
function vue({ tic = 300, coeur = [80, 40], reste = 60, faim = 0, rang = 0, compte = 0, baisse = false, force = 17, tenue = 16, ordres = [], vives = [], gris = [], corps = CORPS, epingles = [], contacts = [], flocons = [], seconds = [], coeurs, evenements } = {}) {
  const etrangers = [...AZUR, ...[...vives, ...gris, ...(coeur[0] < 0 ? [] : [coeur])].map(([x, y]) => [x, y, 2])], touche = compte > 0 || baisse;
  const v = lire([], { tic, corps, etrangers, epingles, taches: [], gisements: flocons, ...(coeurs === undefined ? {} : { coeurs }), ...(evenements === undefined ? {} : { evenements }),
    s1: { vivres: [...coeur, reste, 32, faim, rang], seconds, presse: touche ? [...coeur, 3, force, tenue, force > tenue ? 1 : 0] : [-1, -1, -1, -1, -1, -1] },
    j2: { ...CODE(corps.length, etrangers.length), contact: (x, y) => contacts.find(c => c[0] === x && c[1] === y)?.[2] ?? 0, voies: [compte, 6, 47, baisse ? F.VO_REDESCEND : 0], intentionsAutres: ordres } });
  griser(v, gris); v.revele.fill(1); return v;
}
const signe = (q, genre) => q.signes.pose.filter(o => o.genre === genre), la = (q, x, y) => versEcran(q.camera, x + 0.5, y + 0.5), ecrits = q => q.signes.pose.filter(o => o.texte !== null).map(o => net(o.texte));
/** Le milieu de la pastille d'une marque : son texte est de l'autre côté. */
const milieu = o => ({ x: o.x + (o.dx >= 0 ? -1 : 1) * (o.l / 2 - o.large), y: o.y }), loin = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
/** (refondu, décision 260 a, 4) Le mot du cœur d'Azur est une marque à lui, à côté du losange, qui ne quitte plus son cœur ; forme d'avant : le mot collé à lui, qui l'emportait. */
const motDe = q => net(signe(q, 'motCoeur')[0]?.texte ?? null);
/** Une toile qui note chaque tracé : `{ quoi, couleur, epais, chemins, arcs }`, en px de l'écran. */
function toile() {
  const T = []; let m = [0, 0, 1, 1], pile = [], chemins = [], arcs = []; const P = (x, y) => [m[0] + m[2] * x, m[1] + m[3] * y];
  const noter = (quoi, c) => T.push({ quoi, couleur: quoi === 'plein' ? c.fillStyle : c.strokeStyle, epais: c.lineWidth, chemins: chemins.map(L => [...L]), arcs: [...arcs] });
  const c = new Proxy({
    save() { pile.push([...m]); }, restore() { m = pile.pop(); }, translate(x, y) { const [u, v] = P(x, y); m = [u, v, m[2], m[3]]; }, scale(x, y) { m = [m[0], m[1], m[2] * x, m[3] * y]; }, beginPath() { chemins = []; arcs = []; }, moveTo(x, y) { chemins.push([P(x, y)]); }, lineTo(x, y) { (chemins.at(-1) ?? (chemins.push([]), chemins.at(-1))).push(P(x, y)); },
    arc(x, y, r, a, b) { const [u, v] = P(x, y); arcs.push({ x: u, y: v, r: r * Math.abs(m[2]), a, b }); const L = chemins.at(-1) ?? (chemins.push([]), chemins.at(-1)); for (let k = 0; k <= 12; k++) L.push(P(x + r * Math.cos(a + (b - a) * k / 12), y + r * Math.sin(a + (b - a) * k / 12))); },
    fill() { noter('plein', c); }, stroke() { noter('trait', c); }, measureText: t => ({ width: 7 * String(t).length }), createRadialGradient: () => ({ addColorStop() {} }), createLinearGradient: () => ({ addColorStop() {} }), getImageData: (x, y, l, h) => ({ data: new Uint8ClampedArray(4 * l * h) }),
  }, { get: (o, k) => (k in o ? o[k] : k === 'canvas' ? { width: 1, height: 1 } : () => {}), set: (o, k, v) => { o[k] = v; return true; } });
  return { c, T };
}
/** Une page, et tout ce que ses deux toiles tracent : la carte (`carte`), puis les signes (`dessus`). */
function dessinee(v, plus = {}) {
  const { c, T } = toile(), { l = 1400, h = 966 } = plus, lentilles = creerLentilles({ toile: { getContext: () => c, width: l, height: h, style: {} }, densite: () => 1 }), q = pageDe(v, { lentilles, ...plus }), carte = T.splice(0); q.signes.tracer(c, null); return { ...q, carte, dessus: T };
}
/** Les ronds bleus de la carte de plus de 8 px, et ses parts dorées ou sombres : l'ancien anneau. */
const anneaux = q => q.carte.filter(t => t.quoi === 'trait' && /^#(6cb2ff|5fc8ff)$/.test(t.couleur) && t.arcs.some(a => a.r > 8 && Math.abs(a.b - a.a) > 6)), partsDe = L => L.filter(t => t.quoi === 'trait' && t.couleur === '#ffe08a' && t.arcs.length === 1 && Math.abs(t.arcs[0].b - t.arcs[0].a) < 1.1 && t.arcs[0].r > 12);
const boite = (x, y, l, h) => ({ x, y, l, h }), couvre = (a, b) => Math.abs(a.x - b.x) < (a.l + b.l) / 2 && Math.abs(a.y - b.y) < (a.h + b.h) / 2, epingle = (q, x, y) => { const p = la(q, x, y); return boite(p.x, p.y - SOMMET_EPINGLE / 2, 2 * RAYON_TETE, SOMMET_EPINGLE); };
const PLEINE = [{ texte: 'a', x: 20, y: 20, l: 10, h: 10 }, { texte: 'b', x: 20, y: 40, l: 10, h: 10 }, { texte: 'c', x: 20, y: 60, l: 10, h: 10 }];   // trois mots de l'écran : il n'y a plus de place pour un quatrième

// ---------------------------------------------------------------- (c) le cœur d'Azur, et rien d'autre
test('241 c : son cœur vu : son losange, sur sa cellule même, et plus de grand anneau bleu ; aux trois tailles, qu\'il ait faim ou non', () => {
  for (const [l, h] of TAILLES) for (const faim of [0, 1]) {
    const q = dessinee(vue({ faim }), { l, h }), [o] = signe(q, 'coeurAzur'); assert.ok(o, `${l}`); assert.deepEqual([o.nom, o.couleur, o.texte], ['coeur', BLEU, null]); assert.ok(loin(o, la(q, 80, 40)) < 0.6, `${l} : forme d'avant, au-dessus de son anneau`);
    assert.deepEqual(anneaux(q), [], `${l}, faim ${faim} ; forme d'avant : un cercle plein de 15 px autour de lui, et au portrait quand il a faim`); assert.equal(q.s.ressenti.pression, null);
  }
  // (241 c : le grand anneau bleu disparaît partout) même sans les signes de la carte ; forme d'avant : il restait au banc. Le cercle en tirets d'où elle part, tant qu'on ne l'a pas vue, se trace encore (232 d) : ce compte sait donc le voir
  const traces = (v, azur) => { const q = pageDe(vue()), { c, T } = toile(); creerLentilles({ toile: { getContext: () => c, width: 1400, height: 966, style: {} }, densite: () => 1 }).dessiner(v, { lentille: 0 }, q.camera, { largeur: 1400, hauteur: 966, u1: true, echelle: 1, azur }); return anneaux({ carte: T }).length; };
  assert.deepEqual([traces(vue(), null), traces(lire([], { tic: 300, corps: CORPS, etrangers: [], taches: [], gisements: [] }), { x: 80, y: 40 })], [0, 1]);
});
// (refondu, décision 260 a, 4 : deux joueurs neufs ont visé le losange à côté de son cœur ; forme d'avant : « le losange se met à côté, sans la couvrir, et un fil le tient à sa cellule »)
test('241 c, 260 a : ton cœur-à-cœur : une épingle à toi sur son cœur : c\'est elle qui se met à côté, debout sur le losange, qui reste sur sa cellule, sans fil', () => {
  for (const [l, h] of TAILLES) {
    const q = dessinee(vue({ epingles: [{ numero: 1, x: 80, y: 40, t0: 100 }] }), { l, h }), [o] = signe(q, 'coeurAzur'), p = la(q, 80, 40); assert.ok(o, `${l}`); const [e] = q.s.epingles; assert.ok(!couvre(o, boite(e.x, e.y - SOMMET_EPINGLE / 2, 2 * RAYON_TETE, SOMMET_EPINGLE)), `${l} : ${JSON.stringify([e.x - p.x, e.y - p.y])}`); assert.ok(loin(o, p) < 1e-6, `${l} : ${loin(o, p)} px`); assert.ok(loin(e, p) < 48);
    const fils = q.dessus.filter(t => t.quoi === 'trait' && t.couleur === BLEU && t.arcs.length === 0 && t.chemins.length === 1 && t.chemins[0].length === 2 && t.chemins[0].some(([x, y]) => Math.hypot(x - p.x, y - p.y) < 1.5)); assert.equal(fils.length, 0, `${l} : il n'a plus à être tenu à sa cellule`);
    assert.equal(net(q.signes.phraseSous(o.x, o.y)), 'Cœur d\'Azur.');
  }
});
test('241 c : sur un flocon plus grand que lui, il est encore à sa place : l\'anneau du flocon se voit autour ; sur un plus petit aussi (260 a, 4 ; forme d\'avant : il se mettait à côté)', () => {
  const q = pageDe(vue({ flocons: [{ numero: 0, x: 80, y: 40, reste: 1100, resteInitial: 1196 }] })), [o] = signe(q, 'coeurAzur'), f = q.s.flocons[0]; assert.ok(f.r > o.demi, `${f.r} et ${o.demi}`); assert.ok(loin(o, la(q, 80, 40)) < 0.6);
  const r = pageDe(vue({ flocons: [{ numero: 0, x: 80, y: 40, reste: 20, resteInitial: 299 }] }), { l: 390, h: 844 }), [s] = signe(r, 'coeurAzur'), g = r.s.flocons[0]; assert.ok(g.r < s.demi, `${g.r} et ${s.demi}`); assert.ok(loin(s, la(r, 80, 40)) < 1e-6);
});
test('241 c : la place de son cœur lui est gardée : une coupe annoncée sur sa cellule se met au-dessus, et le losange reste sur elle', () => {
  for (const [l, h] of TAILLES) {
    const q = pageDe(vue({ ordres: [[2, G.coupeEtrangere, 80, 40, 1, 330]] }), { l, h }), [o] = signe(q, 'coeurAzur'), [c] = signe(q, 'coupeAzur'), p = la(q, 80, 40);
    assert.ok(o && c, `${l}`); assert.ok(loin(milieu(o), p) < 1, `${l} : ${loin(milieu(o), p)}`); assert.ok(!couvre(c, boite(p.x, p.y, 2 * o.demi, 2 * o.demi)), `${l}`);
  }
});
test('241 c : son cœur se touche là où il est dessiné, pas plus loin, vu ou vu plus tôt', () => {
  for (const [l, h] of TAILLES) {
    const q = pageDe(vue(), { l, h }), [o] = signe(q, 'coeurAzur'); if (l > h) assert.ok(Math.abs(q.s.azur.r - o.demi) < 1, `${l} : ${q.s.azur.r} et ${o.demi}`); else assert.equal(q.s.azur, null, 'au portrait, son signe seul');
    const r = perdu(540, { l, h }), [m] = signe(r, 'coeurPerdu'), sens = signe(r, 'motCoeur')[0].x > m.x ? -1 : 1, dit = k => /Vu ici/.test(r.signes.phraseSous(milieu(m).x + sens * k * m.demi, m.y) ?? ''); assert.deepEqual([dit(0), dit(0.8), dit(2)], [true, true, false], `${l}, du côté où son âge n'est pas (249 a, 4 ; forme d'avant : il ne le portait pas)`);
  }
});
test('241 c : il est la seule image de son cœur : trois autres signes au contact ne le font pas taire, et ils ne sont pas quatre', () => {
  const contacts = [[66, 52, 1], [67, 52, 2]], seconds = [[2, E.attend, 71, 51, 480, 16, 1, 1]], q = pageDe(vue({ coeur: [69, 54], gris: bloc(70, 50, 4, 4), contacts, seconds, ordres: [[2, G.coupeEtrangere, 64, 52, 1, 350], [2, G.morsure, 66, 54, 1, 330], [2, G.appelEtendue, 69, 50, 0, -1], [2, G.appelEtendue, 64, 56, 0, -1]] }));
  assert.equal(signe(q, 'coeurAzur').length, 1); const T = q.signes.pose.filter(o => o.genre !== 'combat' && o.proche); assert.equal(T.length, SIGNES_MAX, `lui et deux autres : ${T.map(o => o.genre).join()}`);
});

// ---------------------------------------------------------------- (c) la pression, autour du losange, avec son mot
test('241 c : pressé : une part dorée par seconde autour du losange, et « À ta merci dans 3 s » ; aucune part vide', () => {
  for (const [l, h] of TAILLES) for (let n = 1; n < 6; n++) {
    const q = dessinee(vue({ compte: n }), { l, h }), [o] = signe(q, 'coeurAzur'); assert.equal(motDe(q), `À ta merci dans ${6 - n} s`, `${l}`); conforme(motDe(q)); const m = milieu(o), P = partsDe(q.dessus); assert.equal(P.length, n, `${l}, ${n} : ${P.length}`);
    for (const t of P) assert.ok(loin(t.arcs[0], m) < 0.6 && t.arcs[0].r > 1.28 * o.r, `${l} : autour de lui`); assert.deepEqual([partsDe(q.carte), anneaux(q), q.s.ressenti.pression], [[], [], null]);
    // plus aucune part vide : rien de sombre au-delà des parts pleines
    assert.equal(q.dessus.filter(t => t.quoi === 'trait' && t.arcs.length === 1 && loin(t.arcs[0], m) < 0.6 && Math.abs(t.arcs[0].b - t.arcs[0].a) < 1.1).length, 2 * n);
  }
  const q = dessinee(vue({ compte: 0, baisse: true, force: 12 })), [o] = signe(q, 'coeurAzur'); assert.ok(o); assert.equal(motDe(q), null, 'rien ne court : pas de mot, pas de part'); assert.equal(partsDe(q.dessus).length, 0);
});
test('241 c : le compte redescend : aucun compte à rebours qui serait faux ; atteint, « À ta merci »', () => {
  const avant = [vue({ tic: 290, compte: 3 }), vue({ tic: 300, compte: 4 })], q = pageDe(vue({ tic: 310, compte: 3, baisse: true, force: 12 }), { avant }); assert.equal(motDe(q), 'Le compte redescend'); conforme(motDe(q));
  // il mange de nouveau, le compte est encore là et attend un pas qui ne montera pas : le losange seul, sans un mot faux ; tant qu'il ne mange rien, le compte à rebours
  const faim = [vue({ tic: 290, compte: 2, reste: 0 }), vue({ tic: 300, compte: 3, reste: 0 })], dit = reste => { const z = pageDe(vue({ tic: 303, compte: 3, reste }), { avant: faim }), [s] = signe(z, 'coeurAzur'); return [motDe(z), s.compte]; }; assert.deepEqual(dit(0), ['À ta merci dans 3 s', 3]); assert.deepEqual(dit(40), [null, 0]);
  const r = dessinee(vue({ compte: 6 })); assert.equal(motDe(r), 'À ta merci'); assert.equal(partsDe(r.dessus).length, 6);
});
test('241 : sans place pour son mot, pas de parts : le losange de son cœur reste seul', () => {
  for (const [l, h] of TAILLES) { const q = dessinee(vue({ compte: 4 }), { l, h, mots: PLEINE }), [o] = signe(q, 'coeurAzur'); assert.ok(o, `${l}`); assert.equal(motDe(q), null); assert.equal(partsDe(q.dessus).length, 0); assert.ok(loin(o, la(q, 80, 40)) < 0.6); assert.equal(q.signes.premiers[SIGNES_DITS.indexOf('presse')], null, 'et pas de première fois'); }
});
// (refondu, décision 251 c, 2 : une phrase, comme les autres comptes à rebours ; forme d'avant, gardée à l'étroit : « Tu perds ici : 5 s »)
test('241 c : son mot passe devant celui d\'un combat, près du contact comme parmi les trois ; la première fois, ses coins sont autour de lui', () => {
  const contacts = [[66, 52, 1], [67, 52, 2]], page = (compte, plus = {}) => pageDe(vue({ coeur: [68, 53], vives: [[68, 53]], compte, contacts }), { modele: m => m.combats.push({ x0: 66, y0: 52, x1: 67, y1: 52, soi: false, souche: 2, secondes: 3 }), ...plus });
  const q = page(3), [o] = signe(q, 'motCoeur'); assert.equal(motDe(q), 'À ta merci dans 3 s'); assert.equal(o.proche, true); for (const m of signe(q, 'perte')) assert.equal(m.proche, false, 'un seul mot près du contact : le sien');
  // il ne reste qu'une place parmi les trois : elle est à lui ; sans pression, au combat
  const deux = { mots: PLEINE.slice(0, 2) }; assert.deepEqual(ecrits(page(0, deux)), ['Tu perds ici dans 5 s']); assert.deepEqual(ecrits(page(3, deux)), ['À ta merci dans 3 s']);
  const s = q.signes.premiers[SIGNES_DITS.indexOf('presse')]; assert.ok(s); const [c] = signe(q, 'coeurAzur'); assert.deepEqual([s.x, s.y], [c.x, c.y], '(260 a, 4) autour du losange ; forme d\'avant : de lui et de son mot, collés'); assert.equal(net(q.signes.phraseDuSigne(s)), 'Cœur d\'Azur pressé : 3/6. À 6, il est à ta merci.');
});

// ---------------------------------------------------------------- (c) l'épingle bleue
const FAIM = [2, G.appelGisement, 60, 40, 0, -1], ORDRE = [2, G.appelEtendue, 60, 40, 0, -1];
test('241 c : là où Azur affamée vient manger, son épingle bleue, comme pour tout ordre d\'elle ; au toucher, « Azur vient manger ici »', () => {
  for (const [l, h] of TAILLES) { const q = pageDe(vue({ faim: 1, ordres: [FAIM] }), { l, h }), [o] = signe(q, 'ordreAzur'); assert.ok(o, `${l} ; forme d'avant : une goutte bleue dans un losange`); assert.deepEqual([o.wx, o.wy, o.couleur, o.texte], [60, 40, BLEU, null]); assert.deepEqual(signe(q, 'mange'), []); assert.match(net(q.signes.phraseSous(o.x, o.y)), /^Azur vient manger ici\. /); }
  assert.equal(DESSINS.mange, undefined); assert.equal(SUJETS.mange, null, '(249 a, 3) le genre est repris par un mot, « Azur mange ici » : au toucher, sa phrase, et pas de feuille ; forme d\'avant : ce genre n\'existait plus'); assert.equal(legendeSignes(['poussee', 'morsure', 'traiter']).some(s => s.cle === 'mange'), false); assert.equal(SIGNES_DITS.indexOf('mange'), 10, 'le masque des signes déjà dits ne bouge pas');
});
/** Les épingles bleues tracées : la pointe et le milieu de la tête. */
const bleues = q => q.dessus.filter(t => t.quoi === 'plein' && t.couleur === BLEU && t.arcs.length === 1 && t.chemins.length === 1).map(t => { const Y = t.chemins[0].map(p => p[1]), a = t.arcs[0]; return { x: a.x, tete: a.y, haut: Math.min(...Y), bas: Math.max(...Y) }; });
test('238 c : ton épingle est sur la même case : la sienne se met à côté, la tête en haut, à une largeur de tête ; jamais à l\'envers', () => {
  for (const [l, h] of TAILLES) for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1]]) {
    const q = dessinee(vue({ ordres: [ORDRE], epingles: [{ numero: 1, x: 60 + dx, y: 40 + dy, t0: 100 }] }), { l, h }), [o] = signe(q, 'ordreAzur'), p = la(q, 60, 40), m = la(q, 60 + dx, 40 + dy); assert.ok(o, `${l}, ${dx}, ${dy}`);
    const [b, ...plus] = bleues(q); assert.ok(b, `${l}`); assert.equal(plus.length, 0); assert.ok(b.tete < b.bas - 5 && Math.abs(b.bas - b.tete - TETE_EPINGLE) < 1, 'forme d\'avant : la tête en bas'); assert.ok(!couvre(boite(b.x, (b.haut + b.bas) / 2, 2 * RAYON_TETE, SOMMET_EPINGLE), epingle(q, 60 + dx, 40 + dy)), `${l}, ${dx}, ${dy} : ${b.x - m.x} px`);
    assert.ok(Math.abs(b.x - p.x) <= 4 * RAYON_TETE + 8, `${l} : ${b.x - p.x} px`); assert.match(net(q.signes.phraseSous(b.x, b.tete)), /Azur/, 'sa tête se touche');
    assert.equal(q.dessus.some(t => t.quoi === 'trait' && t.couleur === BLEU && t.chemins.some(L => L.length === 2 && Math.hypot(L[0][0] - p.x, L[0][1] - p.y) < 1 && Math.hypot(L[1][0] - b.x, L[1][1] - p.y) < 1)), Math.abs(b.x - p.x) > 1, `${l}, ${dx}, ${dy} : un fil la tient à sa case dès qu'elle s'en écarte`);
  }
});
test('238 c : elle va du côté libre, et n\'en change pas ; ta tienne partie, elle revient sur sa case ; sans place, elle se tait et se touche encore', () => {
  const P = (...L) => L.map(([x, y], k) => ({ numero: k + 1, x, y, t0: 100 })), c = 966 / 104, pas = Math.round((2 * RAYON_TETE + 4) / 9), signes = creerSignes(), voir = (tic, ...L) => dessinee(vue({ tic, ordres: [ORDRE], epingles: P(...L) }), { signes }); assert.ok(c > 8);
  const a = bleues(voir(300, [60, 40]))[0].x, x = la(voir(300, [60, 40]), 60, 40).x, cote = Math.sign(a - x); assert.notEqual(cote, 0); const voisine = [60 + cote * pas, 40], b = bleues(voir(301, [60, 40], voisine))[0]; assert.equal(Math.sign(b.x - x), -cote, 'une autre des tiennes est de ce côté : elle prend l\'autre');
  assert.equal(Math.sign(bleues(voir(302, [60, 40]))[0].x - x), -cote, 'elle y reste'); assert.ok(Math.abs(bleues(voir(303))[0].x - x) < 0.6, 'elle revient sur sa case');
  const q = voir(304, [60, 40], [60 - 2 * pas, 40], [60 - pas, 40], [60 + pas, 40], [60 + 2 * pas, 40]); assert.equal(bleues(q).length, 0); assert.match(net(q.au(60, 40)), /./);
});

// ---------------------------------------------------------------- 238 (b) et 241 (b) : les seconds cœurs
const PART = bloc(80, 30, 6, 6), elle = (o = {}) => [2, o.etat ?? E.attend, o.x ?? 82, o.y ?? 32, o.tic ?? 480, o.n ?? 36, 1, o.coupee ?? 1], MIENNE = segment(30, 30, 47, 30), COEUR = { x: 52, y: 52, tresor: [60, 0, 0], plafond: [60, 0, 0], repu: 1 };
test('238 b : la part d\'Azur est bleue, et dit dès le début « Second cœur d\'Azur dans 17 s » ; aux trois tailles', () => {
  for (const [l, h] of TAILLES) for (const [tic, s] of [[300, 18], [310, 17], [380, 10], [471, 1]]) {
    const q = pageDe(vue({ tic, coeur: [-1, -1], gris: PART, seconds: [elle()], coeurs: [COEUR] }), { l, h }), [o] = signe(q, 'part'); assert.ok(o, `${l}`); assert.deepEqual([o.nom, o.couleur, o.azur, net(o.texte)], ['creux', BLEU, true, `Second cœur d'Azur dans ${s} s`], 'forme d\'avant : gris, et muet jusqu\'aux dix dernières secondes'); assert.ok(Math.abs(o.part - (480 - tic) / 180) < 1e-9); conforme(o.texte);
    assert.ok(loin(milieu(o), la(q, 82, 32)) < 0.6, `${l} : sur sa place`);
  }
});
test('241 c : un second cœur d\'Azur qui vient, lui, laisse voir un petit flocon : son signe se met à côté ; un grand se voit autour de lui', () => {
  // (260 a, 4) forme d'avant : son vrai cœur suivait la même règle ; lui ne quitte plus sa cellule
  const sur = rayon => { const q = pageDe(vue({ coeur: [-1, -1], gris: PART, seconds: [elle()], coeurs: [COEUR], flocons: [{ numero: 0, x: 82, y: 32, reste: 200, resteInitial: 299, rayon }] })), [o] = signe(q, 'part'); assert.ok(o); return { demi: o.demi, r: q.s.flocons[0].r, ecart: loin(milieu(o), la(q, 82, 32)) }; };
  const petit = sur(2), grand = sur(8); assert.ok(petit.r < petit.demi && grand.r > grand.demi, `${petit.r} et ${grand.r}, ${petit.demi}`); assert.ok(petit.ecart > petit.r, `${petit.ecart}`); assert.ok(grand.ecart < 1, `${grand.ecart}`);
});
test('238 b et 241 : sans place pour son mot, pas de signe ; un mot plus court d\'abord ; et ce qui est fini ne se dit plus', () => {
  const v = o => vue({ coeur: [-1, -1], gris: PART, seconds: [elle()], coeurs: [COEUR], ...o });
  for (const [l, h] of TAILLES) assert.deepEqual(signe(pageDe(v(), { l, h, mots: PLEINE }), 'part'), [], `${l} ; forme d'avant : l'anneau seul`);
  // entre des panneaux, un couloir où tient le mot court, et non le long
  const q0 = pageDe(v()), p = la(q0, 82, 32), { l: large, h: haut } = signe(q0, 'part')[0], m = haut / 2 + 4, D = p.x - m + large - 40, boites = [{ x: 0, y: 0, l: p.x - m, h: 966 }, { x: D, y: 0, l: 1400 - D, h: 966 }, { x: 0, y: 0, l: 1400, h: p.y - m }, { x: 0, y: p.y + m, l: 1400, h: 966 }], q = pageDe(v(), { boites }), [o] = signe(q, 'part'); assert.ok(o, 'le mot court a sa place'); assert.equal(net(o.texte), 'Second cœur dans 18 s');
  for (const fin of [{ gris: [], vives: PART }, { gris: PART.slice(0, 12) }, { seconds: [elle({ etat: E.sansFlocon })] }]) assert.deepEqual(signe(pageDe(v({ tic: 350, seconds: [], ...fin }), { avant: [v()] }), 'part'), [], 'forme d\'avant : trois secondes, l\'anneau refermé ou le cœur barré'); assert.equal(DESSINS.creuxBarre, undefined);
});
test('238 b : tant que tu la touches, aucun compte ne court : « Tu bloques son second cœur » (249 a, 2 ; forme d\'avant : « Garde le contact ») ; elle parle de nouveau quand tu la lâches', () => {
  const contre = segment(66, 45, 79, 32), corps = [...CORPS, ...segment(66, 46, 66, 48), ...contre], q = pageDe(vue({ coeur: [-1, -1], gris: PART, corps, seconds: [elle()], coeurs: [COEUR] })), [o] = signe(q, 'part'); assert.ok(o); assert.equal(net(o.texte), 'Tu bloques son second cœur');
});
test('241 b : ta part coupée dit « Ton second cœur dans 17 s », puis « Ton second cœur » ; sans place pour le mot, son signe seul (247)', () => {
  const corps = [...CORPS, ...MIENNE], second = { x: 38, y: 30, tresor: [3, 0, 0], plafond: [40, 0, 0], provisoire: true }, moi = [1, E.attend, 38, 30, 480, 18, 1, 1];
  for (const [l, h] of TAILLES) {
    const q = pageDe(vue({ tic: 310, corps, coeurs: [COEUR], seconds: [moi] }), { l, h }), [o] = signe(q, 'part'); assert.deepEqual([o.nom, o.couleur, o.azur, net(o.texte)], ['creux', OR, false, 'Ton second cœur dans 17 s'], `${l}`); conforme(o.texte);
    const r = pageDe(vue({ corps, coeurs: [COEUR, second] }), { l, h }), [s] = signe(r, 'secondCoeur'); assert.deepEqual([s.nom, s.couleur, s.azur, net(s.texte)], ['creux', OR, false, 'Ton second cœur'], `${l} ; forme d'avant : un cœur creux, sans mot`); assert.ok(loin(milieu(s), la(r, 38, 30)) < 0.6, 'sur sa place'); conforme(s.texte);
    // ton vrai cœur est tout près, à droite, où le mot irait d'abord : ni la pastille ni son mot ne le couvrent
    const z = pageDe(vue({ corps: [...CORPS, ...segment(40, 72, 54, 72)], coeurs: [{ ...COEUR, x: 52, y: 72 }], seconds: [[1, E.attend, 42, 72, 480, 18, 1, 1]] }), { l, h }), [w] = signe(z, 'part'), k = z.s.coeurs[0]; assert.ok(w, `${l}`); assert.ok(Math.hypot(Math.max(0, Math.abs(w.x - k.x) - w.l / 2), Math.max(0, Math.abs(w.y - k.y) - w.h / 2)) > k.r, `${l} : ton cœur se voit`);
    // (décision 247) un état durable garde son signe, là où il est, quand son mot n'a pas de place. Forme d'avant (241) : « sans place pour le mot, rien »
    const seul = pageDe(vue({ corps, coeurs: [COEUR, second] }), { l, h, mots: PLEINE }), [n] = signe(seul, 'secondCoeur'); assert.deepEqual([n.nom, n.couleur, n.texte], ['creux', OR, null], `${l}`); assert.ok(loin(n, la(seul, 38, 30)) < 0.6, `${l} : sur sa place`); assert.match(net(r.au(38, 30)), /^Ton second cœur : /);
  }
});

test('241 b : de l\'attente à la naissance, le signe ne bouge pas : ni le tien, ni le sien, ni son cœur qui sort de ta vue ou y revient', () => {
  const corps = [...CORPS, ...MIENNE], second = { x: 38, y: 30, tresor: [3, 0, 0], plafond: [40, 0, 0], provisoire: true }, signes = creerSignes(), a = vue({ tic: 479, corps, coeurs: [COEUR], seconds: [[1, E.attend, 38, 30, 480, 18, 1, 1]] }), b = vue({ tic: 480, corps, coeurs: [COEUR, second] });
  const [o] = signe(pageDe(a, { signes }), 'part'), avant = milieu(o); const [s] = signe(pageDe(b, { signes, avant: [a] }), 'secondCoeur'); assert.ok(s); assert.ok(loin(milieu(s), avant) < 0.6, 'dès la première image');
  const elles = creerSignes(), c = vue({ tic: 479, coeur: [-1, -1], gris: PART, seconds: [elle()], coeurs: [COEUR] }), d = vue({ tic: 480, coeur: [-1, -1], vives: PART, seconds: [elle({ etat: E.ne, tic: 0 })], coeurs: [COEUR] }); pageDe(c, { signes: elles }); const n = pageDe(d, { signes: elles, avant: [c] }), [z] = signe(n, 'secondAzur'); assert.ok(z, 'né, il se montre dès la première image'); assert.ok(loin(z, la(n, 82, 32)) < 0.6);
  const L = creerSignes(); pageDe(vue({ tic: 300 }), { signes: L }); const q = perdu(301, { signes: L }), [p] = signe(q, 'coeurPerdu'); assert.ok(loin(milieu(p), la(q, 80, 40)) < 0.6, 'son losange ; à côté de lui, son âge (249 a, 4)'); const r = pageDe(vue({ tic: 302 }), { signes: L }), [w] = signe(r, 'coeurAzur'); assert.ok(loin(w, la(r, 80, 40)) < 0.6);
});

// ---------------------------------------------------------------- 241 (b) : ton cœur
const FEU = [...goutte(52, 52), ...segment(55, 52, 70, 52)], faim = ({ faim: n = 5, tic = 300, effet = -1, tresor = 10 } = {}) => F.creerLecteur().lire(trameEveil({ corps: FEU, tic, gisements: [], epingles: [], jetons: { libres: 1 }, bilan: { S: { surplus: -4 } }, coeurs: [{ x: 52, y: 52, tresor: [tresor, 0, 0], plafond: [60, 0, 0], faim: n }], j2: codeAzur(FEU.length, 0), s1: { ordres: [], ...(n > 0 ? { echeances: [[4, 240, effet, 52, 52, Math.min(n, 3)]] } : {}) } }));
test('241 b : « Peu de sucre » au second pouls, à côté de ton cœur ; avant, rien ; et plus de goutte', () => {
  for (const [l, h] of TAILLES) {
    const signes = creerSignes(), voir = (tic, o = {}, plus = {}) => signe(pageDe(faim({ tic, ...o }), { l, h, signes, ...plus }), 'coeur').map(o => [o.nom, net(o.texte)]);
    assert.deepEqual(voir(300), [], `${l} ; forme d'avant : la goutte, dès la première image`); assert.deepEqual(voir(359), []); assert.deepEqual(voir(360), [['mot', 'Peu de sucre']], `${l}`); assert.deepEqual(voir(420), [['mot', 'Peu de sucre']]);
    assert.deepEqual(voir(430, { faim: 0 }), [], 'il mange'); assert.deepEqual(voir(440), [], 'un autre manque repart de rien'); assert.deepEqual(voir(500), [['mot', 'Peu de sucre']]); assert.deepEqual(voir(510, {}, { mots: PLEINE }), [], 'sans place, rien');
  }
  conforme('Peu de sucre');
});
test('241 b : ce mot dit son cœur, et se touche ; il ne couvre pas le cœur ; un départ se dit dans ses dix dernières secondes, tout de suite', () => {
  const q = pageDe(faim({ tic: 360 }), { tenu: 60 }), [o] = signe(q, 'coeur'), p = la(q, 52, 52), c = q.s.coeurs[0]; assert.ok(o); assert.ok(!couvre(o, boite(p.x, p.y, 2 * c.r, 2 * c.r))); assert.match(net(q.signes.phraseSous(o.x, o.y)), /peu de sucre/); assert.equal(SUJETS.coeur, 'coeur');
  const r = pageDe(faim({ faim: 2, tic: 330, effet: 419 })), [s] = signe(r, 'coeur'); assert.deepEqual([s.nom, net(s.texte)], ['mot', 'Ton cœur part dans 9 s'], 'forme d\'avant : la goutte et « part : 9 s »'); conforme(s.texte);
  const [z] = signe(pageDe(faim({ faim: 2, tic: 318, effet: 419 }), { tenu: 60 }), 'coeur'); assert.equal(net(z.texte), 'Peu de sucre', 'à onze secondes, pas encore de compte');
});

// ---------------------------------------------------------------- 238 (a) : son cœur vu plus tôt
const perdu = (tic, { l = 1400, h = 966, au = 300, epingles = [], signes = creerSignes(), ...plus } = {}) => { const suivi = creerSuiviAzur(); suivreAzur(vue({ tic: au }), suivi); const v = vue({ tic, coeur: [-1, -1], epingles }); suivreAzur(v, suivi); return dessinee(v, { l, h, signes, coeurPerdu: suivi.perdu.ou, vuAu: suivi.perdu.au, ...plus }); };
test('238 a : son cœur vu plus tôt est un signe : sur sa cellule, au-dessus de la carte, et rien de lui dessous', () => {
  for (const [l, h] of TAILLES) { const q = perdu(540, { l, h }), [o] = signe(q, 'coeurPerdu'); assert.ok(o, `${l} ; forme d'avant : tracé avec la carte`); assert.deepEqual([o.nom, o.couleur, motDe(q), o.wx, o.wy], ['creux', BLEU, 'Vu il y a 24 s', 80, 40], '(249 a, 4) forme d\'avant : sans un ordre à toi près de lui, il ne portait pas son âge'); assert.ok(loin(milieu(o), la(q, 80, 40)) < 0.6); assert.deepEqual(q.carte.filter(t => t.couleur === BLEU), [], 'plus rien sous les épingles'); assert.equal(q.signes.premiers[SIGNES_DITS.indexOf('coeurPerdu')], o); assert.equal(signe(q, 'coeurAzur').length, 0); }
  assert.equal(SUJETS.coeurPerdu, 'rivale');
});
// (refondu, décision 260 a, 4 ; forme d'avant : « il se met à côté »)
test('238 a, 260 a : une épingle à toi sur lui, une autre contre lui : elles se mettent à côté, lui reste sur sa cellule, et son âge se lit', () => {
  for (const [l, h] of TAILLES) {
    const q = perdu(540, { l, h, epingles: [{ numero: 1, x: 80, y: 40, t0: 100 }, { numero: 2, x: 81, y: 40, t0: 100 }] }), [o] = signe(q, 'coeurPerdu'); assert.ok(o, `${l}`); assert.equal(motDe(q), 'Vu il y a 24 s'); conforme(motDe(q)); const m = milieu(o); assert.ok(loin(m, la(q, 80, 40)) < 1e-6); assert.equal(q.s.epingles.length, 2);
    for (const e of q.s.epingles) for (let a = 0; a < 6.28; a += 0.2) assert.ok(Math.abs(e.x + RAYON_TETE * Math.cos(a) - m.x) + Math.abs(e.y - TETE_EPINGLE + RAYON_TETE * Math.sin(a) - m.y) > o.demi, `${l} ; forme d'avant : à demi sous elles`);
    assert.equal(net(q.signes.phraseSous(m.x, m.y)), 'Cœur d\'Azur. Vu ici il y a 24 s.');
  }
});
test('238 a, 249 a : son âge se dit dès qu\'il y a la place, qu\'un ordre à toi soit près de lui ou non (forme d\'avant : à moins de six cases d\'un ordre à toi) ; sans place pour l\'âge, le losange seul', () => {
  const age = (x, y, plus = {}) => { const q = perdu(540, { epingles: [{ numero: 1, x, y, t0: 100 }], ...plus }); assert.equal(signe(q, 'coeurPerdu').length, 1); return motDe(q); };
  for (const [x, y] of [[80, 40], [80 - PRES_SIGNE + 1, 40], [80, 40 - PRES_SIGNE + 1], [76, 43], [80 - PRES_SIGNE, 40], [66, 40], [76, 35]]) assert.equal(age(x, y), 'Vu il y a 24 s', `${x}, ${y}`);
  assert.equal(age(78, 40, { mots: PLEINE }), null); assert.equal(motDe(perdu(305, { epingles: [{ numero: 1, x: 78, y: 40, t0: 100 }] })), 'Vu il y a 1 s');
});
test('238 a : l\'objectif dit que son cœur n\'est plus en vue, qu\'il mange ou qu\'il n\'ait plus rien, au panneau comme au portrait ; en vue, il ne le dit pas', () => {
  const breve = (cache, sans = false) => net(conditionBreve(0, 6, sans, sans ? 0 : 2, 0, cache)), panneau = cache => net(voiePresser(cache ? 'cache' : 'loin'));
  // (refondu, décision 253 d : l'état d'Azur, plus son sucre. Formes d'avant : « Cœur hors de vue, il mange : encore 12 S », « Son cœur mange : encore 12 S »)
  // (réunion avec T2b-10, décision 246 : tant qu'un flocon le nourrit, il mange ; forme d'avant : affamée, « Cœur hors de vue, il a faim : encore 12 S », et avant encore « Azur a faim : plus que 12 S »)
  assert.deepEqual([breve(true), breve(true, true), breve(false)], ['Cœur d\'Azur caché, il mange sur 2 flocons', 'Cœur d\'Azur caché, sans flocon : 0 s sur 6', 'Le cœur d\'Azur mange sur 2 flocons']);
  for (const s of [false, true]) { assert.doesNotMatch(breve(false, s), /caché/); conforme(breve(true, s)); }
  // (refondu, décision 260 d : au panneau, à la voie que cela ferme. Forme d'avant : « Prive-la de flocons, 6 s de suite. Son cœur est caché. Il mange sur 2 flocons. »)
  assert.equal(panneau(true), 'ou presse son cœur, 6 s : il est caché.'); assert.doesNotMatch(panneau(false), /caché/); conforme(panneau(true));
});

// ---------------------------------------------------------------- 241 (d) : l'enceinte
test('241 d : un mur répond au toucher et à la souris : « Un mur : aucun bras n\'y passe. » ; loin de tout sol, l\'écran se tait', () => {
  const MUR = 'Un mur : aucun bras n\'y passe.'; assert.equal(net(MESSAGES_GESTE.mur), MUR, 'forme d\'avant : « Un mur : aucun chemin par là. »'); conforme(MUR);
  for (const [l, h] of TAILLES) { const q = pageDe(vue(), { l, h }), i = 52 * q.vue.W + 1; assert.equal(q.vue.proprio[i], F.PROPRIO_MUR); assert.equal(net(q.au(1, 52)), MUR, `${l}`); assert.equal(q.au(0, 0), null, 'le coin de la carte, loin du lieu'); assert.equal(q.au(40, 40), null, 'le sol nu'); }
  // ce qui est posé là parle d'abord : son cœur contre l'enceinte, dont le losange couvre le mur
  { const v = vue(), y = 52; let u = 90; while (v.proprio[y * v.W + u] !== F.PROPRIO_MUR) u++; const q = pageDe(vue({ coeur: [u - 1, y] })); assert.equal(q.vue.proprio[y * v.W + u], F.PROPRIO_MUR); assert.match(net(q.au(u, y)), /^Cœur d'Azur/); }
});

// ---------------------------------------------------------------- 241 (e) : l'objectif
test('241 e : tes cellules le touchent sans le presser : « Entoure son cœur : ta force 0, il en faut 5 », une de plus que sa tenue ; de même dans la chute', () => {
  assert.equal(net(coeurTient(2, 0, 4)), 'Entoure son cœur : ta force 0, il en faut 5', 'forme d\'avant : « Cœur d\'Azur : ta force 0, sa tenue 4 »'); conforme(coeurTient(2, 0, 4)); assert.equal(net(compteRetombe('force', 2, 12, 16, 3)), 'Il redescend : ta force 12, il en faut 17');
  const p = { chute: false, compte: 0, pas: 6, texte: coeurTient(2, 12, 16) }; assert.equal(net(phrasePression(2, p)), 'Cœur d\'Azur. Entoure son cœur : ta force 12, il en faut 17.'); assert.match(net(ligneChute(2, { chute: true, compte: 3, pas: 6, texte: compteRetombe('force', 2, 12, 16, 3) })), /: ta force 12, il en faut 17\.$/);
  // jamais « il en faut » moins que ce que tu as : égale à sa tenue, ta force ne suffit pas
  for (const [f, t] of [[5, 5], [0, 0], [4, 5]]) { const [, a, b] = net(coeurTient(2, f, t)).match(/force (\d+), il en faut (\d+)/).map(Number); assert.ok(b > a, `${f}, ${t}`); }
  const r = creerRessenti(); r.trame(vue({ compte: 0, baisse: true, force: 0, tenue: 4 })); assert.equal(net(r.modele.pression.texte), 'Entoure son cœur : ta force 0, il en faut 5');
});

// ---------------------------------------------------------------- la règle, sur la carte entière
test('244 : une place gardée (la croix d\'un bras coupé, et le bout d\'un filet) qui naît sous un mot d\'ici le chasse à la même image, sans attendre sa seconde', () => {
  const corps = [...CORPS, ...MIENNE], second = { x: 38, y: 30, tresor: [3, 0, 0], plafond: [40, 0, 0], provisoire: true };
  const bras = c => m => { if (c !== null) m.services.push({ numero: 1, rang: 1, x0: 87, y0: 90, x1: 90, y1: 90, etat: 'plein', dabord: false, texte: null, nu: null, use: null, dans: null, type: 1, garde: null, mot: null, mots: null, motsNus: null, route: false, coupe: { ax: 88, ay: 90, x: c.x, y: c.y } }); };
  const cas = [['part', tic => vue({ tic, corps, coeurs: [COEUR], seconds: [[1, E.attend, 38, 30, 480, 18, 1, 1]] })], ['part', tic => vue({ tic, coeur: [-1, -1], gris: PART, seconds: [elle()], coeurs: [COEUR] })], ['secondCoeur', tic => vue({ tic, corps, coeurs: [COEUR, second] })], ['motCoeur', tic => vue({ tic, compte: 2 })]];
  for (const [l, h] of TAILLES) for (const [k, [genre, v]] of cas.entries()) {
    const signes = creerSignes(), un = pageDe(v(301), { l, h, signes }), m = { ...signe(un, genre)[0] }, x = m.x + (m.dx >= 0 ? 1 : -1) * m.large, a = versMonde(un.camera, x, m.y); assert.ok(m.texte, `${l}, ${k}`);
    const deux = pageDe(v(302), { l, h, signes, modele: bras(a) }), croix = deux.s.ressenti.traits.find(q => q.coupe); assert.ok(croix, `${l}, ${k} : la croix se voit`); assert.ok(couvre(m, { x: croix.xc, y: croix.yc, l: 1, h: 1 }), 'elle est bien sous le mot');
    for (const o of signe(deux, genre)) if (o.texte !== null) assert.ok(!couvre(o, { x: croix.xc, y: croix.yc, l: 12, h: 12 }), `${l}, ${k} : ${net(o.texte)}`);
    assert.ok(signe(deux, genre)[0]?.texte, `${l}, ${k} : il a une autre place`);
  }
});
test('241 : trois mots au plus, et aucun signe d\'attente sans le sien : une part, une pression, un cœur sans sucre', () => {
  const corps = [...CORPS, ...MIENNE], second = { x: 38, y: 30, tresor: [3, 0, 0], plafond: [40, 0, 0], provisoire: true }, lieux = [[20, 70], [82, 32], [30, 84], [50, 84]], gris = lieux.flatMap(([x, y]) => bloc(x - 2, y - 2, 6, 6));
  for (const [l, h] of TAILLES) { const q = pageDe(vue({ gris, corps, compte: 3, coeurs: [COEUR, second], seconds: lieux.map(([x, y], k) => elle({ x, y, tic: 480 - 10 * k })) }), { l, h }); assert.equal(ecrits(q).length, TEXTES_MAX, `${l} : ${ecrits(q).join(' | ')}`); assert.equal(ecrits(q)[0], 'À ta merci dans 3 s'); for (const o of q.signes.pose) if (['part', 'coeur'].includes(o.genre)) assert.notEqual(o.texte, null, `${l} : ${o.genre} muet`); assert.equal(signe(q, 'secondCoeur').length, 1, `${l} : (247) ton second cœur garde son signe ; forme d'avant : il se taisait avec son mot`); }
});
test('241 : « Les signes » disent ce que la carte montre : la goutte pleine n\'y est plus', () => {
  const L = legendeSignes(['appel', 'poussee', 'morsure', 'traiter']), l = cle => { const s = L.find(q => q.cle === cle); return s && net(`${s.nom} : ${s.dit}`); }; assert.equal(l('mange'), undefined);
  assert.equal(l('ordreAzur'), 'Épingle bleue : une rivale envoie son corps ici.'); assert.match(l('presse'), /^Parts dorées : /); assert.match(l('nait'), /^Cœur creux dans un anneau : /); for (const s of L) conforme(`${s.nom} : ${s.dit}`);
});
