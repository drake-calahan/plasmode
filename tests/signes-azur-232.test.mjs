// Décision 232 (d) du J3 (cahier, § 0.114), lot T2b-13 : « les signes d'Azur ». Le losange bleu sur sa tige est dit incompris par presque tous les lecteurs, deux tests de suite ; une épingle
// blanche, ils savent que c'est un ordre. L'ordre d'Azur prend donc la même épingle que le tien, en bleu, cerclée de sombre. Et la croix rouge d'une rupture et la croix orange d'un bras
// coupé disent la même chose : une seule croix.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { creerSignes, COULEURS_SIGNES } from '../src/interface/signes.js';
import { creerLentilles } from '../src/interface/lentilles.js';
import { tracerRessenti } from '../src/interface/ressenti.js';
import { RAYON_TETE, SOMMET_EPINGLE, TETE_EPINGLE } from '../src/interface/selection.js';
import { GENRES_INTENTION as G, OR_LARGEUR, TYPES_EPINGLE, creerLecteur } from '../src/interface/lecteur-trame.js';
import { versEcran } from '../src/interface/camera.js';
import { pageDesSignes } from '../src/interface/legende-signes.js';
import { legendeSignes } from '../src/interface/textes/signes.js';
import { trameEveil, segment, goutte } from './aides/eveil-trame.mjs';
import { codeAzur } from './aides/gestes-s1.mjs';
import { CORPS, AZUR, lire, pageDe } from './aides/signes-206.mjs';

const TAILLES = [[1400, 966], [823, 707], [390, 844]], { bleu: BLEU, orange: ORANGE, noir: NOIR } = COULEURS_SIGNES, net = t => (t ?? '').replaceAll('\u00a0', ' ').replaceAll('’', '\'');
/** Une toile qui note chaque tracé en px de l'écran : `{ quoi: 'trait' | 'plein', couleur, epais, chemins }`, un arc en vingt-quatre points. */
function toile() {
  const T = []; let m = [0, 0, 1, 1], pile = [], chemins = [];
  const P = (x, y) => [m[0] + m[2] * x, m[1] + m[3] * y], noter = (quoi, c) => T.push({ quoi, couleur: quoi === 'plein' ? c.fillStyle : c.strokeStyle, epais: c.lineWidth, chemins: chemins.map(L => [...L]) });
  const c = new Proxy({
    save() { pile.push([...m]); }, restore() { m = pile.pop(); }, translate(x, y) { const [u, v] = P(x, y); m = [u, v, m[2], m[3]]; }, scale(x, y) { m = [m[0], m[1], m[2] * x, m[3] * y]; },
    beginPath() { chemins = []; }, moveTo(x, y) { chemins.push([P(x, y)]); }, lineTo(x, y) { chemins.at(-1).push(P(x, y)); }, closePath() { const L = chemins.at(-1); if (L) L.push(L[0]); },
    arc(x, y, r, a, b) { const L = chemins.at(-1) ?? (chemins.push([]), chemins.at(-1)); for (let k = 0; k <= 24; k++) L.push(P(x + r * Math.cos(a + (b - a) * k / 24), y + r * Math.sin(a + (b - a) * k / 24))); },
    fill() { noter('plein', c); }, stroke() { noter('trait', c); }, measureText: t => ({ width: 7 * String(t).length }), createRadialGradient: () => ({ addColorStop() {} }), createLinearGradient: () => ({ addColorStop() {} }), getImageData: (x, y, l, h) => ({ data: new Uint8ClampedArray(4 * l * h) }),
  }, { get: (o, k) => (k in o ? o[k] : k === 'canvas' ? { width: 1, height: 1 } : () => {}), set: (o, k, v) => { o[k] = v; return true; } });
  return { c, T };
}
const boite = L => { const X = L.map(p => p[0]), Y = L.map(p => p[1]); return [Math.min(...X), Math.min(...Y), Math.max(...X), Math.max(...Y)]; }, pres = (a, b, d) => a.length === b.length && a.every((v, k) => Math.abs(v - b[k]) <= d);
const vue = (annonces = [], o = {}) => lire([], { tic: 300, gisements: [], taches: [], jetons: { libres: 1 }, s1: { vivres: [-1, -1, 60, 32, 0, 0] }, j2: { ...codeAzur(CORPS.length, AZUR.length), contact: () => 0, intentionsAutres: annonces }, ...o });
const ORDRE = [2, G.appelEtendue, 60, 40, 0, -1], ordres = q => q.signes.pose.filter(o => o.genre === 'ordreAzur');
/** Les tracés des signes d'une page, et ceux de l'écran du J2 dessous. */
const signesDe = q => { const { c, T } = toile(); q.signes.tracer(c, null); return T; };
const carteDe = (v, l, h) => { const { c, T } = toile(), lentilles = creerLentilles({ toile: { getContext: () => c, width: l, height: h, style: {} }, densite: () => 1 }), q = pageDe(v, { l, h, lentilles }); return { q, T }; };

test('232 d : l\'ordre d\'Azur est ton épingle, en bleu : la même goutte, la même taille, sa pointe sur la case, aux trois tailles', () => {
  for (const [l, h] of TAILLES) {
    // la tienne, telle que l'écran la trace : son plein, vu de sa pointe
    const { q: a, T } = carteDe(vue([], { epingles: [{ numero: 1, x: 60, y: 40, t0: 100 }] }), l, h), p = versEcran(a.camera, 60.5, 40.5), la = t => t.quoi === 'plein' && t.chemins.length === 1, mienne = T.filter(la).map(t => boite(t.chemins[0])).filter(b => Math.abs(b[3] - p.y) <= 1 && Math.abs((b[0] + b[2]) / 2 - p.x) <= 1 && b[3] - b[1] > 15);
    assert.equal(mienne.length, 1, `${l} : ton épingle est tracée`); const M = mienne[0], taille = b => [b[2] - b[0], b[3] - b[1]]; assert.ok(pres(taille(M), [2 * RAYON_TETE, SOMMET_EPINGLE], 0.3));
    const b = pageDe(vue([ORDRE]), { l, h }), [o] = ordres(b); assert.ok(o, `${l}`); assert.equal(o.couleur, BLEU);
    assert.ok(o.l >= 2 * RAYON_TETE && o.h >= SOMMET_EPINGLE, `${l} : sa place, ${o.l} sur ${o.h}, tient tout son dessin`); for (const u of [-0.9, 0.9]) assert.match(net(b.signes.phraseSous(o.ax + u * RAYON_TETE, o.ay - TETE_EPINGLE)), /Azur/, `${l} : sa tête se touche d'un bord à l'autre`);
    const S = signesDe(b), bleus = S.filter(t => la(t) && t.couleur === BLEU).map(t => boite(t.chemins[0])); assert.equal(bleus.length, 1, `${l} : un seul plein bleu`);
    assert.ok(pres(taille(bleus[0]), taille(M), 0.3), `${l} : ${taille(bleus[0])}, la tienne ${taille(M)} ; forme d'avant : un losange de 13 px sur une tige`); assert.ok(Math.hypot((bleus[0][0] + bleus[0][2]) / 2 - o.ax, bleus[0][3] - o.ay) <= 0.6, 'sa pointe sur la case');
    // la tête est ronde : à la hauteur de son centre, elle est la plus large
    const L = S.find(t => la(t) && t.couleur === BLEU).chemins[0], r = L.filter(([x, y]) => Math.abs(Math.hypot(x - o.ax, y - (o.ay - TETE_EPINGLE)) - RAYON_TETE) < 0.2); assert.ok(r.length >= 20, `${l} : ${r.length} points sur la tête`);
  }
});
test('232 d : elle est cerclée de sombre, et se voit donc sur un corps bleu comme sur un flocon ; sans les couleurs, sa tête garde le losange d\'une rivale', () => {
  for (const [l, h] of TAILLES) {
    const q = pageDe(vue([ORDRE]), { l, h }), [o] = ordres(q), S = signesDe(q), plein = S.findIndex(t => t.quoi === 'plein' && t.couleur === BLEU), bord = S.slice(0, plein).filter(t => t.quoi === 'trait' && t.couleur === NOIR && pres(boite(t.chemins[0]), boite(S[plein].chemins[0]), 0.3));
    assert.equal(bord.length, 1, `${l} : son bord, tracé avant elle`); assert.ok(bord[0].epais >= 4, `${bord[0].epais} px, dont la moitié dehors`);
    const [oeil, ...plus] = S.slice(plein + 1).filter(t => t.quoi === 'plein' && t.couleur === NOIR); assert.ok(oeil, `${l}`); assert.equal(plus.length, 0); const b = boite(oeil.chemins[0]), cx = (b[0] + b[2]) / 2, cy = (b[1] + b[3]) / 2; assert.ok(Math.hypot(cx - o.ax, cy - (o.ay - TETE_EPINGLE)) < 0.3, 'au milieu de la tête');
    assert.equal(new Set(oeil.chemins[0].map(String)).size, 4, 'quatre sommets'); for (const [x, y] of oeil.chemins[0]) assert.ok(Math.abs(Math.abs(x - cx) + Math.abs(y - cy) - (b[2] - b[0]) / 2) < 0.1, 'un losange');
  }
});
test('232 d, 238 c : ton épingle est sur la même case : la sienne se met à côté, la tête en haut', () => {
  for (const [l, h] of TAILLES) {
    const q = pageDe(vue([ORDRE], { epingles: [{ numero: 1, x: 60, y: 40, t0: 100 }] }), { l, h }), [o] = ordres(q); assert.ok(o, `${l}`); const [L] = signesDe(q).filter(t => t.quoi === 'plein' && t.couleur === BLEU).map(t => t.chemins[0]), b = boite(L);
    // (238 c) forme d'avant : dessous, la même goutte renversée ; deux lecteurs sur quatre y ont vu une autre chose
    assert.ok(Math.abs(b[3] - o.ay) <= 0.6 && Math.abs(b[1] - o.ay + SOMMET_EPINGLE) <= 0.6, `${l} : sa pointe à la hauteur de sa case, sa tête ${SOMMET_EPINGLE} px au-dessus`); assert.ok(Math.abs(o.x - o.ax) >= 2 * RAYON_TETE, `${l} : à côté de la tienne`);
    assert.ok(L.filter(([x, y]) => Math.abs(Math.hypot(x - o.x, y - (o.ay - TETE_EPINGLE)) - RAYON_TETE) < 0.2).length >= 20);
  }
});
test('232 d : « Les signes » la nomment par ce qu\'on en voit', () => {
  const l = cle => { const s = legendeSignes(['appel', 'poussee']).find(q => q.cle === cle); return s && net(`${s.nom} : ${s.dit}`); };
  assert.equal(l('ordreAzur'), 'Épingle bleue : une rivale envoie son corps ici.', 'forme d\'avant : « Épingle à tête en losange »'); assert.equal(l('coupe'), 'Croix orange : ton corps est coupé là. Le trait mène au bras qui ne pousse plus.', 'forme d\'avant : « Croix au bout d\'un trait : ce bras est coupé de ton cœur, là. »');
});

// ---------------------------------------------------------------- une seule croix
const TRONC = [...goutte(52, 52), ...segment(55, 52, 60, 52)], BOUT = segment(63, 52, 70, 52), ligne = () => { const l = new Array(OR_LARGEUR).fill(-1); l[0] = 2; l[1] = 0; l[2] = 1; l[3] = 0; l[4] = 60; l[5] = 0; l[6] = 0; l[15] = 1; l[16] = 240; return l; };
const trame = (tic, bout, ou = []) => { const corps = [...TRONC, ...bout]; return creerLecteur().lire(trameEveil({ corps, epingles: [{ numero: 3, x: 80, y: 52, t0: 100, type: TYPES_EPINGLE.etendue }], jetons: { libres: 1 }, tic, gisements: [], taches: [], evenements: ou.map(([x, y]) => ({ type: 'rupture', a1: 1, a2: y * 104 + x, a3: 2 })), s1: { ordres: [ligne()] }, j2: codeAzur(corps.length, 0) })); };
/** Un bras relié au tic 299, coupé au tic 300 ; `ou` : les cellules des ruptures dites. */
const coupee = (ou, [l, h], modele = null) => pageDe(trame(300, BOUT, ou), { l, h, modele, avant: [trame(299, [...segment(61, 52, 62, 52), ...BOUT])] });
/** Les croix que la carte trace, sans leur bord sombre : leur milieu et leur couleur. */
const croix = q => { const { c, T } = toile(); tracerRessenti(c, q.s.ressenti, q.d.e); return T.filter(t => t.quoi === 'trait' && t.couleur !== NOIR && !/^rgba\(/.test(t.couleur) && t.chemins.length === 2 && t.chemins.every(L => L.length === 2)).map(t => { const b = boite(t.chemins.flat()); return { x: (b[0] + b[2]) / 2, y: (b[1] + b[3]) / 2, couleur: t.couleur, large: b[2] - b[0] }; }).filter(k => k.large > 6); };

test('232 d : un bras coupé là où ton corps s\'est rompu : une seule croix, orange, aux trois tailles', () => {
  for (const T of TAILLES) {
    const q = coupee([[62, 52]], T), K = croix(q), p = versEcran(q.camera, 62.5, 52.5); assert.equal(q.s.ressenti.traits.filter(t => t.coupe).length, 1); assert.equal(q.s.ressenti.croix.length, 1, 'la rupture est là, et se touche');
    assert.equal(K.length, 1, `${T[0]} ; forme d'avant : une croix rouge et une croix orange, l'une sur l'autre`); assert.equal(K[0].couleur, ORANGE); assert.ok(Math.hypot(K[0].x - p.x, K[0].y - p.y) < 1);
  }
});
test('232 d : deux croix qui se toucheraient n\'en font qu\'une ; loin l\'une de l\'autre, deux croix pareilles', () => {
  for (const T of TAILLES) {
    const q0 = coupee([[62, 52]], T), cases = Math.ceil(20 * q0.d.e / q0.camera.echelle) + 1, une = coupee([[62, 52], [62, 53]], T); assert.equal(une.s.ressenti.croix.length, 2); assert.equal(croix(une).length, 1, `${T[0]} : à une case`);
    const deux = croix(coupee([[62, 52]], T, m => m.ruptures.unshift({ ...m.ruptures[0], y: 52 - cases, t0: 290 }))); assert.equal(deux.length, 2, `${T[0]} : à ${cases} cases`); assert.deepEqual([...new Set(deux.map(k => `${k.couleur} ${k.large.toFixed(1)}`))].length, 1, 'le même dessin'); assert.equal(deux[0].couleur, ORANGE);
  }
});
test('232 d : une croix que l\'autre cache se touche encore, et dit encore ce qui l\'a faite', () => {
  const q = coupee([[62, 52], [62, 53]], TAILLES[0]); assert.ok(q.s.ressenti.coutures.some(k => k.x === 62 && k.y === 53)); assert.match(net(q.au(62, 53)), /^Rompu ici|coupe|coupé/i);
});
/** La même page, ses ruptures posées en px de l'écran, comptées depuis la croix du bras coupé : ce qui se trace. */
const posees = (q, places) => { const [o] = q.s.ressenti.croix, k = q.s.ressenti.traits.find(t => t.coupe); q.s.ressenti.croix = places.map(([x, y]) => ({ ...o, x: k.xc + x, y: k.yc + y })); return croix(q); };
test('232 d : deux croix se touchent quand leurs dessins se touchent, dans les deux sens à la fois, à l\'échelle de l\'écran', () => {
  for (const T of TAILLES) {
    const q = coupee([[62, 52]], T), e = q.d.e, d = 20 * e, n = places => posees(q, places).length;   // 20 px à l'échelle 1 : la croix et son bord sombre
    assert.deepEqual([n([[0.9 * d, 0.9 * d]]), n([[1.1 * d, 0]]), n([[0, 1.1 * d]])], [1, 2, 2], `${T[0]} : contre celle du bras coupé`);
    // loin d'elle, entre deux ruptures : l'une contre l'autre, une ; à la même hauteur ou l'une sous l'autre, deux
    assert.deepEqual([n([[200, 200], [200 + 0.9 * d, 200]]), n([[200, 200], [200 + 3 * d, 200]]), n([[200, 200], [200, 200 + 3 * d]])], [2, 3, 3], `${T[0]} : entre deux ruptures`);
    // une croix que celle du bras coupé remplace n'en efface pas une troisième, qui ne touche rien de tracé
    assert.equal(n([[0.8 * d, 0], [1.6 * d, 0]]), 2, `${T[0]} : de proche en proche`);
  }
});
test('232 d : seul un bras coupé remplace la croix d\'une rupture : dans le coin de l\'écran, un bras entier n\'en cache aucune', () => {
  const q = coupee([[62, 52]], TAILLES[0]), [o] = q.s.ressenti.croix; q.s.ressenti.traits = q.s.ressenti.traits.map(t => ({ ...t, coupe: false, xc: 0.5, yc: 0.5 })); q.s.ressenti.croix = [{ ...o, x: 6, y: 6 }]; assert.equal(croix(q).length, 1);
});
test('232 d : la page « Les signes » dessine ce que la carte dessine : l\'épingle bleue, le cœur plein, et le même losange évidé', () => {
  const traces = {}; let T = null; const element = () => ({ style: {}, setAttribute(nom, x) { if (nom === 'data-signe') traces[x] = T = []; }, getContext() { const t = toile(), la = T; return new Proxy(t.c, { get: (o, k) => (k === 'canvas' ? null : o[k]), set: (o, k, v) => { o[k] = v; la.lus = t.T; return true; } }); } });
  pageDesSignes(() => element(), ['appel', 'poussee', 'morsure']); const de = cle => traces[cle].lus ?? [], pleins = (cle, c) => de(cle).filter(t => t.quoi === 'plein' && t.couleur === c);
  const [goutte1, ...plus] = pleins('ordreAzur', BLEU); assert.ok(goutte1, 'l\'épingle bleue'); assert.equal(plus.length, 0); const b = boite(goutte1.chemins[0]); assert.ok(b[3] - b[1] > 1.3 * (b[2] - b[0]), 'une goutte, sa pointe en bas'); assert.equal(pleins('ordreAzur', COULEURS_SIGNES.or).length, 0);
  assert.equal(pleins('coeurAzur', BLEU).length, 1, 'un cœur vu : plein'); assert.equal(pleins('coeurPerdu', BLEU).length, 0, 'vu plus tôt : évidé'); assert.ok(de('coeurPerdu').filter(t => t.quoi === 'trait' && t.couleur === BLEU).length >= 2, 'son losange et son cœur, au trait');
});
