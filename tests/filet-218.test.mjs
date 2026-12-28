// Décision 218 du J3 (cahier, § 0.100), lot T2b-10, côté écran : tant que son cœur est en vue, la carte montre d'où il mange (champ 57), un filet bleu du flocon au cœur, plus pâle là où tu
// n'as jamais vu la case. Il paraît quand la Lame est armée, sur son cœur et sur l'Objectif, à la souris, au doigt posé et au clavier ; la première fois, seul, trois secondes, avec une ligne.
// L'aperçu d'une coupe chez elle dit une phrase, une seule : « Son cœur ne mangera plus », « Son cœur mangera encore, par là », « Tu ne vois pas son cœur » (et « ne mange déjà plus »).
// L'écran ne devine rien : il montre ce que la trame porte, et rien d'autre d'elle.
// Mutations qui doivent faire échouer un essai : tools/sondes/mutations-t2b10.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as F from '../src/interface/lecteur-trame.js';
import { COULEURS_FILET, filetDit, filetUtile, prisesDuFilet, tracerFilet } from '../src/interface/filet-coeur.js';
import { creerPremieres, DUREE_PREMIERE, SIGNES_DITS } from '../src/interface/premieres.js';
import { COULEURS_SIGNES, creerSignes } from '../src/interface/signes.js';
import { LEGENDE_SIGNES } from '../src/interface/textes/signes.js';
import { creerHud, disposition, modeleHud, texteFantome } from '../src/interface/hud.js';
import { creerEcranJ2 } from '../src/interface/ecran-j2.js';
import { versEcran } from '../src/interface/camera.js';
import { creerLentilles } from '../src/interface/lentilles.js';
import { chercher, creerDocument, role } from './aides/dom.mjs';
import { doigt, ondesDe, vueDe } from './aides/viser-163.mjs';
import { cameraDe, pageDe, toileQuiNote } from './aides/signes-206.mjs';
import { descriptionEveil, segment, goutte } from './aides/eveil-trame.mjs';
import { codeAzur } from './aides/gestes-s1.mjs';
import { relever, decrireManques } from './aides/lexique.mjs';

const AZUR = 2, COEUR = [76, 60], W = 104, net = t => (t ?? '').replaceAll('\u00a0', ' '), { rien, plus, encore, pasVu, dejaPlus } = F.PHRASES_LAME, { couper } = F.COMMANDES;
const CORPS = [...goutte(40, 52), ...segment(43, 52, 60, 52)], ELLE = [...goutte(76, 60, 20), ...segment(76, 60, 88, 60), ...segment(76, 60, 76, 74)].map(([x, y]) => [x, y, AZUR]);
/** Le pas d'une cellule à sa voisine, comme le champ 57 l'écrit (PAS_X, PAS_Y, plus un). */
const pas = ([x, y], [u, w]) => { for (let q = 0; q < 8; q++) if (x + F.PAS_X[q] === u && y + F.PAS_Y[q] === w) return q + 1; throw new Error('pas une voisine'); };
/** Le champ 57 de chemins, chacun du flocon au cœur ; `decale` : 0, ce qui est ; RP_RESTE, ce qui resterait. */
function champ(chemins, decale = 0, repas = {}) { for (const c of chemins) c.forEach((q, k) => { const i = q[1] * W + q[0]; repas[i] = (repas[i] ?? 0) & ~(15 << decale) | (k === c.length - 1 ? F.RP_COEUR : pas(q, c[k + 1])) << decale; }); return repas; }
const DROITE = segment(86, 60, 76, 60), BAS = segment(76, 72, 76, 60), un = ([x, y]) => y * W + x;
/** Une page où son cœur mange par DROITE et BAS ; `reste` : l'aperçu d'une coupe, le chemin qui reste à chaque flocon, ou null ; `phrase` : ce qu'il annonce. */
function vue({ chemins = [DROITE, BAS], reste = null, phrase = rien, voile = false, jamais = [], repas = null, epingles = [], taches = [], gisements = [] } = {}) {
  const c = champ(chemins); if (reste !== null) champ(reste.filter(l => l !== null), F.RP_RESTE, c);
  const v = vueDe(descriptionEveil({ corps: CORPS, etrangers: ELLE, gisements, taches, epingles, coeurs: [{ x: 40, y: 52 }], jetons: { libres: 1 }, tic: 300,
    j2: codeAzur(CORPS.length, ELLE.length), s1: { vivres: voile ? [-1, -1, 200, 1, 0, 0] : [...COEUR, 200, 1, 0, 0], repas: repas ?? c, repasPhrase: phrase, repasFlocons: chemins.map((l, r) => [4 + r, un(l[0]), reste?.[r] ? un(reste[r][0]) : -1]) } }));
  v.revele.fill(1); for (const q of jamais) v.revele[un(q)] = 0; return v;
}
/** La toile d'une image du filet : ses traits, et ses points (`ronds`) à leur couleur. */
function toile() { const { c, N } = toileQuiNote(), remplir = c.fill; let rond = null; N.ronds = []; c.arc = (x, y, r) => { rond = [x, y, r]; }; c.fill = () => { if (rond !== null) N.ronds.push({ couleur: c.fillStyle, x: rond[0], y: rond[1] }); rond = null; remplir(); }; return { c, N }; }
const tracer = (v, camera = cameraDe(v)) => { const { c, N } = toile(); tracerFilet(c, v, camera, 1); return { N, camera }; };
/** Les pas d'un filet tracé dans `couleur`, en « x,y>x,y » de centre à centre, et ceux d'un chemin. */
const segments = (N, couleur, tirets = false) => N.traits.filter(t => t.couleur === couleur && (t.tirets.length > 0) === tirets).flatMap(t => t.chemins.map(([a, b]) => `${a}>${b}`)).sort();
const centre = (camera, [x, y]) => { const p = versEcran(camera, x + 0.5, y + 0.5); return [Math.round(p.x), Math.round(p.y)]; };
const pasDe = (camera, l) => l.slice(1).map((q, k) => `${centre(camera, l[k])}>${centre(camera, q)}`).sort();

test('218 (b) : le filet va de chaque flocon à son cœur, le long du chemin que la trame porte, sur un liseré noir, un point au bout qui mange ; de la couleur d\'Azur', () => {
  const v = vue(), { N, camera } = tracer(v), { trait, lisere } = COULEURS_FILET;
  assert.deepEqual(segments(N, trait), [...pasDe(camera, DROITE), ...pasDe(camera, BAS)].sort()); assert.deepEqual(segments(N, lisere), segments(N, trait), 'le liseré sous lui');
  const ordre = N.traits.filter(t => t.n > 1).map(t => [t.couleur, t.epais]); assert.equal(ordre.findIndex(t => t[0] === lisere) < ordre.findIndex(t => t[0] === trait), true); assert.ok(ordre.find(t => t[0] === lisere)[1] > ordre.find(t => t[0] === trait)[1]);
  assert.deepEqual(N.ronds.map(r => [r.x, r.y, r.couleur]), [[...centre(camera, DROITE[0]), trait], [...centre(camera, BAS[0]), trait]]);
  assert.equal(segments(N, COULEURS_FILET.pale).length, 0, 'tout est vu');
  assert.match(trait, /^#6cb2ff$/i, 'le bleu de ses signes');
});
test('218 (b) : plus pâle là où tu n\'as jamais vu la case ; hors de vue de son cœur, rien, quoi que porte la page', () => {
  const v = vue({ jamais: [[84, 60], [85, 60], [86, 60]] }), { N, camera } = tracer(v), p = pasDe(camera, DROITE.slice(0, 4)), reste = [...pasDe(camera, DROITE.slice(3)), ...pasDe(camera, BAS)].sort();
  assert.deepEqual(segments(N, COULEURS_FILET.pale), p, 'un pas entre une case vue et une jamais vue est pâle'); assert.deepEqual(segments(N, COULEURS_FILET.trait), reste);
  assert.deepEqual(N.ronds.map(r => r.couleur), [COULEURS_FILET.pale, COULEURS_FILET.trait]);
  const cache = vue({ voile: true, chemins: [], repas: {} }); assert.equal(filetDit(cache), false); assert.deepEqual([tracer(cache).N.traits.length, tracer(cache).N.ronds.length], [0, 0]);
  for (const etat of [{ lame: true }, { fantome: { type: 'couper' } }, { surCoeurAzur: true }, { surObjectif: true }]) assert.equal(filetUtile(cache, etat, true), false);
});
test('218 (b) : l\'aperçu d\'une coupe : le chemin qui reste garde son trait, celui qui s\'arrête devient des tirets ; un détour est tracé, lui seul', () => {
  const v = vue({ reste: [null, BAS], phrase: encore }), { N, camera } = tracer(v);
  assert.deepEqual(segments(N, COULEURS_FILET.trait), pasDe(camera, BAS)); assert.deepEqual(segments(N, COULEURS_FILET.pale, true), pasDe(camera, DROITE)); assert.equal(segments(N, COULEURS_FILET.trait, true).length, 0);
  const DETOUR = [...segment(86, 60, 82, 60), ...segment(81, 61, 77, 61), [76, 60]], autre = tracer(vue({ chemins: [DROITE], reste: [DETOUR], phrase: encore }));
  assert.deepEqual(segments(autre.N, COULEURS_FILET.trait), pasDe(camera, DETOUR)); assert.deepEqual(segments(autre.N, COULEURS_FILET.pale, true), pasDe(camera, DROITE.slice(4)), 'ce qui ne sert plus, en tirets');
  const rienNeReste = tracer(vue({ phrase: plus })); assert.equal(segments(rienNeReste.N, COULEURS_FILET.trait).length, 0); assert.deepEqual(segments(rienNeReste.N, COULEURS_FILET.pale, true), [...pasDe(camera, DROITE), ...pasDe(camera, BAS)].sort());
});
test('218 (b) : la vue bouge, le filet suit ; la même vue et la même trame, le même filet ; et la peau courbée l\'emporte avec elle', () => {
  const v = vue(), camera = cameraDe(v), a = tracer(v, camera).N, b = tracer(v, camera).N; assert.deepEqual(a.traits, b.traits);
  camera.cx += 6; const c = tracer(v, camera); assert.deepEqual(segments(c.N, COULEURS_FILET.trait), [...pasDe(camera, DROITE), ...pasDe(camera, BAS)].sort()); assert.notDeepEqual(c.N.traits, a.traits);
  const w = vue({ chemins: [BAS] }); assert.deepEqual(segments(tracer(w, camera).N, COULEURS_FILET.trait), pasDe(camera, BAS), 'une autre trame au même tic');
  const courbe = cameraDe(v), droit = segments(tracer(v, courbe).N, COULEURS_FILET.trait); courbe.ondes = ondesDe(4); courbe.cx += 1; const q = tracer(v, courbe); assert.deepEqual(segments(q.N, COULEURS_FILET.trait), [...pasDe(courbe, DROITE), ...pasDe(courbe, BAS)].sort()); assert.notDeepEqual(segments(q.N, COULEURS_FILET.trait), droit);
});
test('218 (b) : il se tait en dehors du besoin ; un autre ordre que la Lame ne l\'appelle pas', () => {
  const v = vue(), calme = { lame: false, fantome: null, surCoeurAzur: false, surObjectif: false };
  for (const [e, attendu] of [[calme, false], [{ ...calme, lame: true }, true], [{ ...calme, fantome: { type: 'couper' } }, true], [{ ...calme, fantome: { type: 'mordre' } }, false], [{ ...calme, arme: 'route' }, false], [{ ...calme, surCoeurAzur: true }, true], [{ ...calme, surObjectif: true }, true]]) assert.equal(filetUtile(v, e), attendu, JSON.stringify(e));
  assert.equal(filetUtile(v, calme, true), true, 'la première fois');
});
test('218 (b) : sur son cœur, à la souris, au doigt et au clavier, l\'écran le sait ; ailleurs non ; la carte se refait quand on y entre et quand on en sort', () => {
  for (const genre of ['souris', 'doigt']) {
    const v = vue({ epingles: [{ numero: 3, x: 76, y: 60, t0: 100, type: 2 }] }), d = doigt(v, { genre, camera: { cx: 68, cy: 56, echelle: 6.5, palier: 1 }, page: {} }), c = d.ecran(...COEUR);
    const t = d.toucher(c); assert.equal(t.etat.feuille?.genre, 'rivale'); assert.equal(t.ctl.etat().surCoeurAzur, true, `${genre} : sa feuille, ouverte à son cœur`);
    // (refondu, décision 244 : sa feuille dit d'où son cœur mange, et la carte le montre, où qu'on l'ait touchée. Forme d'avant : sur son cœur seulement)
    const peau = d.toucher(d.ecran(76, 74)); assert.equal(peau.etat.feuille?.genre, 'rivale'); assert.equal(peau.ctl.etat().surCoeurAzur, true, `${genre} : sa peau, loin de son cœur`); peau.ctl.bouton('fermer'); peau.ctl.image(9000, 0); assert.equal(peau.ctl.etat().surCoeurAzur, false, `${genre} : fermée`);
  }
  const v = vue(), d = doigt(v, { camera: { cx: 68, cy: 56, echelle: 6.5, palier: 1 }, page: {} }), c = d.ecran(...COEUR), { ctl } = d.toucher(d.ecran(40, 30)); let t = 9000;
  ctl.bouton('fermer'); const survol = ([x, y]) => { ctl.gestes.pointeur({ phase: 'bouge', id: 1, x, y, t: t += 40, genre: 'souris', bouton: -1 }); ctl.image(t, 0); return [ctl.etat().surCoeurAzur, ctl.version()]; };
  const loin = survol(d.ecran(50, 30)), dessus = survol([c[0] + 5, c[1] - 4]), encoreDessus = survol([c[0] + 4, c[1] - 4]), parti = survol(d.ecran(50, 30));
  assert.deepEqual([loin[0], dessus[0], encoreDessus[0], parti[0]], [false, true, true, false]); assert.ok(dessus[1] > loin[1], 'la carte se refait en entrant'); assert.equal(encoreDessus[1], dessus[1], 'pas à chaque pas de la souris'); assert.ok(parti[1] > encoreDessus[1], 'et en sortant');
  // la croix du clavier, sur la cellule de son cœur et nulle part ailleurs
  const k = doigt(v, { camera: { cx: 68, cy: 56, echelle: 6.5, palier: 1 }, page: {} }).toucher(d.ecran(40, 30)).ctl; k.bouton('fermer');
  const touche = (code, maj = false) => { k.gestes.touche({ phase: 'bas', code, maj, t: t += 40, repete: false }); k.gestes.touche({ phase: 'haut', code, maj, t: t += 40, repete: false }); k.image(t, 0); };
  touche('KeyC'); let { x, y } = k.etat().croix; while (x < COEUR[0]) { touche('ArrowRight'); x++; } assert.equal(k.etat().surCoeurAzur, y === COEUR[1]); while (y < COEUR[1]) { touche('ArrowDown'); y++; } while (y > COEUR[1]) { touche('ArrowUp'); y--; }
  assert.deepEqual([k.etat().croix.x, k.etat().croix.y, k.etat().surCoeurAzur], [...COEUR, true]); touche('ArrowRight'); assert.equal(k.etat().surCoeurAzur, false);
});
test('218 (b) : l\'Objectif, sous la souris, le doigt posé ou le clavier, le montre ; sorti, il se tait', () => {
  const v = vue(), { ctl } = doigt(v).toucher([5, 5]); ctl.bouton('fermer'); assert.equal(ctl.etat().surObjectif, false); const n = ctl.version(); ctl.surObjectif(true); assert.equal(ctl.etat().surObjectif, true); assert.ok(ctl.version() > n); const m = ctl.version(); ctl.surObjectif(true); assert.equal(ctl.version(), m); ctl.surObjectif(false); assert.equal(ctl.etat().surObjectif, false);
  const dits = [], document = creerDocument(), hud = creerHud({ document, racine: document.body, controle: { bouton: () => true, etat: () => ({}), surObjectif: oui => dits.push(oui) } }), o = role(hud.racine, 'objectif');
  for (const type of ['pointerenter', 'pointerleave', 'pointerdown', 'pointerup', 'focus', 'blur', 'pointerdown', 'pointercancel']) o.declencher(type, {}); assert.deepEqual(dits, [true, false, true, false, true, false, true, false]);
  assert.equal(o.getAttribute('tabindex'), '0', 'au clavier');
});
test('218 (b) : sur l\'écran entier, la Lame armée ou son aperçu, son cœur ou l\'Objectif, ou la première fois ; sinon rien de lui', () => {
  const v = vue(), document = creerDocument(), controle = { bouton: () => true, etat: () => ({}) }, d = { j2: true, u1: true }, hud = creerHud({ document, racine: document.body, controle }), ecran = creerEcranJ2({ document, hud: hud.racine, controle }), camera = cameraDe(v);
  hud.disposer(1400, 966, d); ecran.disposer(1400, 966, d);
  const image = (etat, options = {}) => {
    const J2 = role(hud.racine, 'couches-j2').getContext('2d'); J2.appels.length = 0;
    ecran.image({ boutons: { pouls: false, lame: false, lameArmee: false }, menace: null, feuille: null, pouls: null, fantome: null, pioche: null }, v, camera, { lentille: 0, lame: false, fantome: null, ...etat }, options);
    return J2.appels.some(a => a[0] === '=strokeStyle' && a[1] === COULEURS_FILET.trait);
  };
  assert.deepEqual([image({}), image({ lame: true }), image({}), image({ surCoeurAzur: true }), image({ surObjectif: true }), image({}, { premiere: true }), image({}, { premiere: false })], [false, true, false, true, true, true, false]);
});
test('218 (c) : l\'aperçu d\'une coupe chez Azur dit une phrase, une seule, celle que la trame porte ; « Cette coupe affame Azur » et le doute ont disparu', () => {
  const dit = phrase => { const v = vue({ phrase }), c = { type: 'couper', x0: 80, y0: 58, x1: 80, y1: 62, cible: AZUR }; v.pause[1] = 2; return net(texteFantome(v, c)); };
  const D = { [plus]: 'Son cœur ne mangera plus', [encore]: 'Son cœur mangera encore, par là', [pasVu]: 'Tu ne vois pas son cœur', [dejaPlus]: 'Son cœur ne mange déjà plus' };
  for (const [p, phrase] of Object.entries(D)) { const t = dit(+p); assert.ok(t.includes(phrase), t); assert.equal(Object.values(D).filter(q => t.includes(q)).length, 1, t); assert.doesNotMatch(t, /affame|peut-être|semble/i); }
  assert.equal(Object.values(D).some(q => dit(rien).includes(q)), false, 'une coupe ailleurs que chez elle n\'en dit rien');
});
test('218 (b) : la première fois que son cœur est vu, sa ligne : « Voilà d\'où son cœur mange : coupe là », et le filet, seul, trois secondes ; une seule fois', () => {
  const k = SIGNES_DITS.indexOf('repas'); assert.equal(k, 18, 'un signe neuf va à la fin : le masque de la campagne garde ses bits ; (refondu, décision 249 c, T2b-19) la pierre grise et la chair sombre viennent après lui, puis la plaie d\'une coupe (260 d) ; forme d\'avant : le dernier'); assert.equal(LEGENDE_SIGNES.at(-4).cle, 'repas');
  const q = pageDe(vue(), { signes: creerSignes() }), o = q.signes.premiers[k]; assert.notEqual(o, null); assert.equal(net(q.signes.phraseDuSigne(o)), 'Voilà d\'où son cœur mange : coupe là.'); assert.deepEqual([o.wx, o.wy], COEUR);
  assert.equal(pageDe(vue({ voile: true, chemins: [], repas: {} })).signes.premiers[k], null); assert.equal(pageDe(vue({ chemins: [], repas: {} })).signes.premiers[k], null, 'son cœur vu, mais rien ne le nourrit');
  const P = creerPremieres({ vus: (1 << k) - 1 }), L = []; for (let t = 0; t <= 200; t++) { P.trame(t, t / 10, q.signes); P.avancer(t / 10, false); const b = P.bulle(); L.push(b !== null && !b.partante && b.signe === k); }
  const debut = L.indexOf(true), dure = L.filter(Boolean).length; assert.ok(debut >= 9 && debut <= 12, `${debut}`); assert.ok(dure >= 29 && dure <= 31, `trois secondes : ${dure / 10} s`); assert.equal(L.lastIndexOf(true) - debut + 1, dure, 'd\'un trait'); assert.equal((P.vus() >> k) & 1, 1, 'dite'); assert.ok(DUREE_PREMIERE > 3, 'les autres gardent leur temps');
  // cachée, elle attend : le filet et elle reviennent ensemble
  const R = creerPremieres({ vus: (1 << k) - 1 }); let vues = 0; for (let t = 0; t <= 200; t++) { const cachee = t > 15 && t < 60; R.trame(t, t / 10, q.signes); R.avancer(t / 10, cachee); const b = R.bulle(); if (!cachee && b !== null && !b.partante) vues++; } assert.ok(vues >= 29 && vues <= 32, `${vues}`);
  const src = readFileSync(new URL('../src/jeu/principal.js', import.meta.url), 'utf8'); assert.match(src, /optionsEcranJ2\.premiere = filetAvecBulle\(bulleVue\)/);
});

// (décision 227, vu sur la vraie page à 823 px : le filet passait sur le « e » du mot « Coupe » du trait que tu traces) un mot ne se fait jamais barrer par un signe
test('227 : le mot du trait que tu traces se met hors du filet, quand il reste une place ; sinon hors des signes, comme avant', () => {
  const v = vue(), camera = cameraDe(v, 823, 707), dans = (l, x, y) => l.some(r => Math.abs(x - r.x - r.l / 2) <= r.l / 2 && Math.abs(y - r.y - r.h / 2) <= r.h / 2);
  for (const zoom of [3, 1]) {   // de près, un pas du filet fait plus de vingt pixels ; à la fin, l'image d'ici
    const pres = { ...camera, echelle: zoom * camera.echelle }; tracer(v, pres); const tout = prisesDuFilet([]);
    for (const l of [DROITE, BAS]) for (let k = 1; k < l.length; k++) for (const p of [0, 0.25, 0.5, 0.75, 1]) { const [a, b] = [centre(pres, l[k - 1]), centre(pres, l[k])]; assert.ok(dans(tout, a[0] + (b[0] - a[0]) * p, a[1] + (b[1] - a[1]) * p), 'toute sa longueur'); }
  }
  const F1 = prisesDuFilet([]).map(r => ({ ...r }));
  const ecrit = (x, y, eviterRuban, eviterFilet) => {
    const mots = [], ctx = new Proxy({}, { get: (_, k) => (k === 'measureText' ? q => ({ width: 7 * q.length }) : (...q) => { if (k === 'fillText') mots.push(q); return { addColorStop() {} }; }), set: () => true });
    creerLentilles({ toile: { getContext: () => ctx, width: 0, height: 0 }, densite: () => 1 }).dessiner(v, { lentille: 0, ruban: { x0: x - 60, y0: y + 30, x, y, genre: 'lame', valide: true, de: 0, a: 1 } }, camera, { largeur: 823, hauteur: 707, u1: true, eviter: [], eviterRessenti: [], eviterRuban, eviterFilet });
    const m = mots.find(q => q[0] === 'Coupe'); return [m[1], m[2]];
  };
  const barre = ([x, y]) => F1.some(r => Math.abs(x - r.x - r.l / 2) < (r.l + 35) / 2 && Math.abs(y - r.y - r.h / 2) < (r.h + 12) / 2); let changes = 0, n = 0;
  for (const c of [DROITE[3], DROITE[6], BAS[3], BAS[6], BAS[9]]) for (const [a, b] of [[0, 20], [0, 34], [20, 30], [-20, 30], [30, 10]]) {
    const [x, y] = centre(camera, c), sans = ecrit(x + a, y + b, [], []), m = ecrit(x + a, y + b, [], F1); n++; assert.ok(!barre(m), `${c}, ${a}, ${b}`); if (barre(sans)) changes++;
  }
  assert.ok(changes >= 5, `${changes} sur ${n}`);
  // aucune place hors du filet : il se met où les signes ne passent pas
  const partout = [{ x: 0, y: 0, l: 823, h: 707 }], signe = [{ x: 390, y: 200, l: 20, h: 125 }]; assert.deepEqual(ecrit(400, 340, signe, [...signe, ...partout]), ecrit(400, 340, signe, [])); assert.notDeepEqual(ecrit(400, 340, signe, []), ecrit(400, 340, [], []));
  assert.match(readFileSync(new URL('../src/jeu/principal.js', import.meta.url), 'utf8'), /const montreFilet = filetUtile\(vue, etat, filetAvecBulle\(bulleVue\)\);[\s\S]+if \(ecrit && montreFilet\) \{ for \(const p of entreeLentilles\.eviterRuban\) entreeLentilles\.eviterFilet\.push\(p\); prisesDuFilet\(entreeLentilles\.eviterFilet, d\.e\); \}/);
});

// (décision 227, vu sur la vraie page à 1 400 px : le bord de la lumière de la Lame posait un accent sur « Coupe ») la toile de l'écran, au-dessus de celle du mot, lui laisse sa place
test('227 : ni la lumière de la Lame, ni les cellules que l\'aperçu éteint ne passent sur le mot du trait que tu traces', () => {
  const v = vue(), camera = cameraDe(v, 823, 707), [x, y] = centre(camera, DROITE[3]), ctx = new Proxy({}, { get: (_, k) => (k === 'measureText' ? q => ({ width: 7 * q.length }) : () => ({ addColorStop() {} })), set: () => true });
  const scene = etat => creerLentilles({ toile: { getContext: () => ctx, width: 0, height: 0 }, densite: () => 1 }).dessiner(v, etat, camera, { largeur: 823, hauteur: 707, u1: true, eviter: [], eviterRessenti: [] });
  const mot = scene({ lentille: 0, ruban: { x0: x - 60, y0: y + 30, x, y, genre: 'lame', valide: true, de: 0, a: 1 } }).motRuban; assert.ok(mot.l > 20 && mot.h > 10 && Math.abs(mot.x - x) < 200, JSON.stringify(mot)); assert.equal(scene({ lentille: 0, ruban: null }).motRuban, null, 'sans trait, sans mot');
  const document = creerDocument(), controle = { bouton: () => true, etat: () => ({}) }, d = { j2: true, u1: true }, hud = creerHud({ document, racine: document.body, controle }), ecran = creerEcranJ2({ document, hud: hud.racine, controle }); hud.disposer(823, 707, d); ecran.disposer(823, 707, d);
  const image = options => {
    const J2 = role(hud.racine, 'couches-j2').getContext('2d'); J2.appels.length = 0; v.fantome = new Uint16Array(v.N).fill(1);
    ecran.image({ boutons: { pouls: false, lame: true, lameArmee: true }, menace: null, feuille: null, pouls: null, fantome: null, pioche: null }, v, camera, { lentille: 0, lame: true, fantome: null }, options); return J2.appels;
  };
  const trou = a => a[0] === 'clearRect' && a[1] === mot.x - mot.l / 2 && a[2] === mot.y - mot.h / 2 && a[3] === mot.l && a[4] === mot.h, A = image({ mot }), k = A.findIndex(trou); assert.ok(k > 0, 'sa place est rendue');
  assert.ok(A.slice(0, k).some(a => a[0] === 'fillRect'), 'la lumière et les cellules d\'abord'); assert.equal(A.slice(k + 1).some(a => a[0] === 'fillRect'), false, 'rien ne revient dessus'); assert.equal(image({}).some(trou), false);
  assert.match(readFileSync(new URL('../src/jeu/principal.js', import.meta.url), 'utf8'), /optionsEcranJ2\.mot = sceneVue\.motRuban;/);
});

// ---------------------------------------------------------------- décision 246 (lot T2b-16) : le point bleu a son mot, et le flocon dessous un cercle
test('246 : la légende dit ce qu\'est le point bleu au bout du filet : « là où il mange »', () => {
  // (90 signes au plus, 206 b : « quand tu le vois » s'en va, la première fois le dit déjà)
  const dit = net(LEGENDE_SIGNES.find(s => s.cle === 'repas').dit); assert.equal(dit, 'par où mange le cœur d\'une rivale. La Lame y coupe. Le point, là où il mange.'); const m = relever(dit); assert.deepEqual(m, [], decrireManques(dit, m));
});
// (refondu, décision 251 b : le cercle vient avec « Azur mange ici », de son bleu, tracé par les signes ; la carte des flocons n'en trace plus. Forme d'avant : `LE.CERCLE_PALE`, un vert pâle, sur la toile des lentilles)
test('246 : un flocon senti de loin, qui n\'est qu\'une tache, a un cercle, avec son mot, tant qu\'il nourrit un cœur que tu vois ; ni un autre, ni quand ce cœur sort de ta vue ; il contient le point qui mange', () => {
  // le flocon 3 (4 dans la trame du filet, qui compte depuis un) nourrit son cœur par DROITE ; le 6, non ; un flocon que tu vois garde son cercle net, sans l'autre
  const taches = [{ numero: 3, cx: 87, cy: 57, rayon: 8, classe: 1 }, { numero: 6, cx: 30, cy: 30, rayon: 8, classe: 2 }], gisements = [{ numero: 4, x: 76, y: 75, reste: 90, resteInitial: 100 }];
  /** Les cercles pleins, de l'encre du mot, autour d'une tache ; la carte, sans les signes, n'en trace aucun. */
  const cercles = v => {
    const o = { strokeStyle: '' }, arcs = []; let a = [], tirets = []; const rien = { addColorStop() {} };
    const c = new Proxy(o, { get: (q, k) => (k === 'beginPath' ? () => { a = []; } : k === 'arc' ? (x, y, r) => a.push([x, y, r]) : k === 'setLineDash' ? t => { tirets = t; } : k === 'stroke' ? () => { for (const [x, y, r] of a) arcs.push({ couleur: o.strokeStyle, plein: tirets.length === 0, x, y, r }); } : k === 'measureText' ? t => ({ width: 7 * String(t).length }) : /^create/.test(k) ? () => rien : k === 'getImageData' ? (x, y, l, h) => ({ data: new Uint8ClampedArray(4 * l * h) }) : k in o ? o[k] : () => {}), set: (q, k, w) => { o[k] = w; return true; } });
    const camera = cameraDe(v), scene = creerLentilles({ toile: { getContext: () => c, width: 1400, height: 966, style: {} }, densite: () => 1 }).dessiner(v, { lentille: 0 }, camera, { largeur: 1400, hauteur: 966, u1: true, echelle: 1 });
    const autour = q => q.plein && scene.taches.some(t => Math.hypot(q.x - t.x, q.y - t.y) < 0.5 && Math.abs(q.r - t.r) < 0.5); assert.deepEqual(arcs.filter(autour), []);
    return { arcs: pageDe(v).N.ronds.filter(q => autour(q) && q.couleur === COULEURS_SIGNES.bleu), scene, camera };
  };
  const { arcs, scene, camera } = cercles(vue({ taches, gisements })), t = scene.taches[0]; assert.equal(arcs.length, 1, 'un seul'); assert.deepEqual([arcs[0].x, arcs[0].y, arcs[0].r], [t.x, t.y, t.r], 'sur la tache elle-même : sa place exacte ne se dit pas (217-2)');
  const p = versEcran(camera, DROITE[0][0] + 0.5, DROITE[0][1] + 0.5); assert.ok(Math.hypot(p.x - arcs[0].x, p.y - arcs[0].y) < arcs[0].r, 'le point du filet est dedans');
  assert.equal(cercles(vue({ taches, gisements, voile: true, chemins: [], repas: {} })).arcs.length, 0, 'son cœur hors de vue'); assert.equal(cercles(vue({ taches: taches.slice(1), gisements })).arcs.length, 0, 'une autre tache');
});
