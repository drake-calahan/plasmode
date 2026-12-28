// Lot T2b-15, réponse du directeur sur les dix-huit secondes d'une croix (décisions 237 b et 238 d du J3 ; cahier, § 0.119, 0.120 et 0.123). La croix d'une rupture s'en va au bout de dix-huit secondes ; la part
// détachée vit encore, et coûte : le panneau l'écrit, « 1 bras coupé · −2 S par pouls ». Toucher cette ligne montre où elle est : la croix revient dix-huit secondes, et la vue s'y place si elle est hors de
// l'écran. Celle d'un Appel coupé, elle, reste avec « Bras coupé » tant que son bras est coupé : c'est un ordre du joueur qui ne marche plus.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { creerRessenti, DUREE_RUPTURE } from '../src/interface/ressenti.js';
import { creerSignes } from '../src/interface/signes.js';
import { creerControle } from '../src/interface/controle.js';
import { creerCamera, redimensionner, poserBoite, versEcran } from '../src/interface/camera.js';
import { creerHud, modeleHud, disposition } from '../src/interface/hud.js';
import { deliesDits } from '../src/interface/delies.js';
import { creerLecteur, OR_LARGEUR, TYPES_EPINGLE, CAUSES_RUPTURE } from '../src/interface/lecteur-trame.js';
import { trameEveil, segment, goutte } from './aides/eveil-trame.mjs';
import { codeAzur } from './aides/gestes-s1.mjs';
import { pageDe } from './aides/signes-206.mjs';
import { creerDocument, role } from './aides/dom.mjs';
import { relever, decrireManques } from './aides/lexique.mjs';

const TAILLES = [[1400, 966], [823, 707], [390, 844]], W = 104, MOT = 'Bras coupé', net = t => (t ?? '').replaceAll('\u00a0', ' ').replaceAll('’', '\'');
const TRONC = [...goutte(52, 52), ...segment(55, 52, 60, 52)], LIEN = [61, 52], BOUT = segment(62, 52, 70, 52), BAS = segment(52, 60, 52, 74), DEUX = [...TRONC, ...BOUT, ...BAS], COUPE = [...TRONC, ...BOUT];
const ordre = () => { const l = new Array(OR_LARGEUR).fill(-1); l[0] = 2; l[1] = 0; l[2] = 1; l[3] = 0; l[4] = 60; l[5] = 0; l[6] = 0; l[15] = 1; l[16] = 240; return l; };
const lire = (tic, corps, { evenements = [], epingles = [], delie = { n: 1, x: -2 }, ...o } = {}) => { const v = creerLecteur().lire(trameEveil({ corps, etrangers: [], coeurs: [{ x: 52, y: 52 }], epingles: epingles.map(([numero, x, y]) => ({ numero, x, y, t0: 100, type: TYPES_EPINGLE.etendue })), jetons: { libres: 1 }, tic, evenements, gisements: [], taches: [], delie, s1: { ordres: epingles.map(ordre) }, j2: codeAzur(corps.length, 0), ...o })); v.revele.fill(1); return v; };
const mort = ([x, y]) => ({ type: 'rupture', a1: 1, a2: y * W + x, a3: CAUSES_RUPTURE.atrophie }), croix = r => r.modele.ruptures.map(c => [c.x, c.y]), la = q => (q === null ? null : [q.x, q.y]);
/** Une partie suivie de `t0` à `t1` : `corps(t)` ; la coupe est au tic 301. */
function partie(t1, corps = () => COUPE, o = {}) { const r = creerRessenti(); r.trame(lire(300, [...TRONC, LIEN, ...BOUT], o)); r.trame(lire(301, corps(301), { evenements: [mort(LIEN)], ...o })); for (let t = 302; t <= t1; t++) r.trame(lire(t, corps(t), o)); return r; }
const mots = q => q.signes.pose.filter(o => o.nom === 'mot' && net(o.texte) === MOT), page = (r, v, o = {}) => pageDe(v, { ...o, modele: m => { m.ruptures.length = 0; m.ruptures.push(...r.modele.ruptures); } });

test('toucher « 1 bras coupé » : la croix partie revient où ton corps s\'est rompu, au même tic, et reste trois pouls ; recousue ou morte, elle part aussitôt', () => {
  const r = partie(482), v = lire(482, COUPE); assert.deepEqual(croix(r), [], 'ses dix-huit secondes sont finies'); assert.equal(deliesDits(v), 1, 'et le panneau compte encore la part');
  assert.deepEqual(la(r.montrerPart(v)), LIEN); assert.deepEqual(croix(r), [LIEN], 'sans attendre la trame suivante : la partie est peut-être en pause');
  for (let t = 483; t <= 482 + DUREE_RUPTURE; t++) { r.trame(lire(t, COUPE)); assert.deepEqual(croix(r), [LIEN], `${t}`); } r.trame(lire(483 + DUREE_RUPTURE, COUPE)); assert.deepEqual(croix(r), []);
  for (const [nom, corps] of [['recousue', [...TRONC, LIEN, ...BOUT]], ['morte', TRONC]]) { const q = partie(482); q.montrerPart(v); q.trame(lire(483, COUPE)); assert.equal(croix(q).length, 1); q.trame(lire(484, corps)); assert.deepEqual(croix(q), [], nom); }
});
test('la croix encore là : c\'est la même, avec sa cause, et ses dix-huit secondes repartent ; une seule croix par part', () => {
  const r = partie(400), [avant] = r.modele.ruptures, dit = avant.dit; assert.deepEqual(la(r.montrerPart(lire(400, COUPE))), LIEN); assert.equal(r.modele.ruptures.length, 1); assert.equal(r.modele.ruptures[0].dit, dit);
  for (let t = 401; t <= 400 + DUREE_RUPTURE; t++) r.trame(lire(t, COUPE)); assert.deepEqual(croix(r), [LIEN]); r.trame(lire(401 + DUREE_RUPTURE, COUPE)); assert.deepEqual(croix(r), []);
});
test('elle porte « Bras coupé », aux trois tailles, et la souris dit la part et le geste', () => {
  const v = lire(482, COUPE);
  for (const [l, h] of TAILLES) {
    const r = partie(482); assert.deepEqual(mots(page(r, v, { l, h })), []); r.montrerPart(v); const q = page(r, v, { l, h }), M = mots(q); assert.equal(M.length, 1, `${l}`); assert.equal(q.s.ressenti.croix.length, 1);
    const dit = 'Cette part de ton corps n\'est plus reliée à ton cœur. Touche-la pour la recoudre.'; assert.equal(net(q.au(...LIEN)), dit); assert.equal(net(q.signes.phraseSous(M[0].x, M[0].y)), dit); const m = relever(dit); assert.deepEqual(m, [], decrireManques(dit, m));
  }
});
test('deux corps déliés : la plus grosse part d\'abord, puis l\'autre, puis la première encore ; « Bras coupé » est à celle qui vient d\'être montrée', () => {
  const r = partie(482, t => (t < 303 ? COUPE : DEUX)), v = lire(482, DEUX, { delie: { n: 2, x: -4 } }); assert.deepEqual(croix(r), []); assert.equal(deliesDits(v), 2);
  const un = r.montrerPart(v), signes = creerSignes(), ou = () => { const q = page(r, v, { signes }), [m, ...plus] = mots(q); assert.equal(plus.length, 0); return m.ay > versEcran(q.camera, 52, 54).y ? 'bas' : 'droite'; };
  assert.ok(un.x === 52 && un.y >= 56 && un.y <= 60, `entre la part du bas et ton corps : ${la(un)}`); assert.equal(ou(), 'bas');
  for (const [lieu, cote] of [[LIEN, 'droite'], [la(un), 'bas'], [LIEN, 'droite'], [la(un), 'bas']]) { assert.deepEqual(la(r.montrerPart(v)), lieu); assert.equal(croix(r).length, 2); assert.equal(ou(), cote); }
  // une rupture qui sépare deux parts d'un coup n'a qu'une croix ; touchée, chacune a la sienne
  const HAUTE = segment(62, 43, 62, 51), BASSE = segment(62, 53, 62, 58), casse = [...TRONC, ...HAUTE, ...BASSE], q = creerRessenti(); q.trame(lire(300, [...casse, LIEN])); q.trame(lire(301, casse, { evenements: [mort(LIEN)] }));
  const w = lire(302, casse, { delie: { n: 2, x: -4 } }); q.trame(w); assert.deepEqual(croix(q), [LIEN]); assert.equal(deliesDits(w), 2); assert.deepEqual(la(q.montrerPart(w)), LIEN); const b = q.montrerPart(w); assert.notDeepEqual(la(b), LIEN); assert.ok(b.y >= 52 && b.y <= 53, `près de la plus petite : ${la(b)}`);
  q.trame(lire(303, [...TRONC, ...HAUTE])); assert.deepEqual(croix(q), [LIEN], 'morte, elle emporte sa croix, et non l\'autre');
});
test('rien à montrer : une miette de moins de cinq cellules, que le panneau ne compte pas, ou un corps entier', () => {
  const r = partie(482, () => [...TRONC, ...BOUT.slice(0, 4)]), v = lire(482, [...TRONC, ...BOUT.slice(0, 4)]); assert.equal(deliesDits(v), 0); assert.equal(r.montrerPart(v), null); assert.equal(r.montrerPart(lire(483, [...TRONC, LIEN, ...BOUT])), null); assert.deepEqual(croix(r), []);
});
test('la croix d\'un Appel coupé reste, avec « Bras coupé », tant que son bras est coupé, une minute après comme au premier jour ; toucher la ligne montre celle-là, sans en faire une autre', () => {
  const o = { epingles: [[3, 92, 52]] };
  for (const [l, h] of TAILLES) for (const apres of [200, 600]) {
    const avant = [lire(300, [...TRONC, LIEN, ...BOUT], o), lire(301, COUPE, { evenements: [mort(LIEN)], ...o })]; for (let t = 302; t < 301 + apres; t++) avant.push(lire(t, COUPE, o));
    const q = pageDe(lire(301 + apres, COUPE, o), { avant, l, h }); assert.equal(q.modele.ruptures.length, 0, 'la croix de la rupture est partie'); assert.equal(q.s.ressenti.traits.filter(t => t.coupe).length, 1); const [m] = mots(q); assert.ok(m, `${l}, ${apres}`); assert.equal(m.numero, 3);
  }
  const r = partie(700, () => COUPE, o), f = r.modele.services[0].coupe; assert.deepEqual(la(r.montrerPart(lire(700, COUPE, o))), [Math.round(f.x), Math.round(f.y)]); assert.deepEqual(croix(r), [], 'sa croix est déjà là');
  // recousu, elle s'en va avec son mot
  const q = pageDe(lire(702, [...TRONC, LIEN, ...BOUT], o), { avant: [lire(700, COUPE, o), lire(701, COUPE, o)] }); assert.deepEqual(mots(q), []);
});

// ---------------------------------------------------------------- la vue, et le geste
/** Un contrôle et son ressenti, la part détachée loin à droite ; `couverte` : ce que les panneaux cachent. */
function ecran({ l = 823, h = 707, cx = 52, cy = 52, zoom = 1, couverte = undefined } = {}) {
  const r = partie(482), v = lire(482, COUPE), camera = creerCamera({ largeur: 104, hauteur: 104, j2: true }), soumis = []; redimensionner(camera, l, h); poserBoite(camera, { cx: 52, cy: 52, rayon: 50 }); camera.cx = cx; camera.cy = cy; camera.echelle *= zoom; camera.cible = null;
  const ctl = creerControle({ camera, notions: ['appel', 'priorite'], soumettre: c => soumis.push(c), montrerPart: w => r.montrerPart(w), ...(couverte ? { couverte } : null) }); ctl.trame(v); return { r, v, camera, ctl, soumis, ou: () => versEcran(camera, LIEN[0] + 0.5, LIEN[1] + 0.5) };
}
test('la vue s\'y place si elle est hors de l\'écran, ou sous un panneau ; déjà visible, elle ne bouge pas ; aucun ordre ne part, et la feuille ouverte se ferme', () => {
  const b = ecran(); b.ctl.bouton('bilan'); assert.equal(b.ctl.etat().feuille.genre, 'bilan'); const v0 = b.ctl.version(); assert.equal(b.ctl.bouton('delie'), true); assert.equal(b.camera.cible, null, 'à l\'écran : la vue ne bouge pas'); assert.equal(b.ctl.etat().feuille, null); assert.ok(b.ctl.version() > v0, 'l\'image se refait'); assert.deepEqual(croix(b.r), [LIEN]); assert.deepEqual(b.soumis, []);
  const c = ecran({ cx: 20, cy: 80, zoom: 4 }), p = c.ou(); assert.ok(p.x > 823 || p.y < 0, 'hors de l\'écran'); assert.equal(c.ctl.bouton('delie'), true); assert.deepEqual([c.camera.cible.cx, c.camera.cible.cy, c.camera.cible.echelle], [LIEN[0] + 0.5, LIEN[1] + 0.5, c.camera.echelle], 'elle y va, sans changer de taille');
  const d = ecran({ couverte: () => true }); d.ctl.bouton('delie'); assert.deepEqual([d.camera.cible.cx, d.camera.cible.cy], [LIEN[0] + 0.5, LIEN[1] + 0.5], 'sous un panneau');
  // plus rien de détaché : le geste ne fait rien
  const e = ecran(); e.ctl.trame(lire(483, [...TRONC, LIEN, ...BOUT])); e.ctl.bouton('bilan'); assert.equal(e.ctl.bouton('delie'), false); assert.equal(e.ctl.etat().feuille.genre, 'bilan'); assert.equal(e.camera.cible, null);
  assert.equal(creerControle({ camera: b.camera, notions: ['appel'] }).bouton('delie'), false, 'sans ressenti');
});
test('au panneau, la ligne se touche et le montre ; elle n\'ouvre pas le détail du gain, que le reste du panneau ouvre toujours ; au téléphone, la ligne « Délié » de même', () => {
  for (const [l, h] of TAILLES) {
    const v = lire(482, COUPE), camera = creerCamera({ largeur: 104, hauteur: 104, j2: true }), clics = [], controle = { bouton: (...a) => { clics.push(a); return true; }, etat: () => ({}) }, doc = creerDocument(), hud = creerHud({ document: doc, racine: doc.body, controle }), u1 = l > h, d = disposition(l, h, { j2: true, u1 }), r = n => role(hud.racine, n);
    hud.disposer(l, h, { u1 }); const image = w => hud.image(modeleHud({ vue: w, etat: {}, camera, disposition: d, notions: ['appel'] })); image(v);
    const p = r(u1 ? 'puce-delie' : 'alterne'); assert.equal(p.hidden, false); assert.equal(net(p.textContent), u1 ? '1 bras coupé · −2 S par pouls' : '1 coupé, −2 S', `${l} (244 ; formes d'avant : « 1 corps délié · −2 S par pouls », « Délié, −2 S »)`);
    let arrete = 0; p.declencher('click', { stopPropagation() { arrete++; } }); assert.deepEqual(clics, [['delie']], `${l}`); if (u1) assert.equal(arrete, 1, 'le panneau, dessous, n\'ouvre pas sa feuille');
    assert.equal(p.getAttribute('data-touche'), '1'); assert.match(net(p.getAttribute('aria-label')), /^Montrer/); if (u1) { r('economie').declencher('click'); assert.deepEqual(clics.at(-1), ['bilan']); }
  }
  const css = readFileSync(new URL('../src/interface/hud.js', import.meta.url), 'utf8'); assert.match(css, /\.hud \.economie \.puceEtat\[data-etat="delie"\]::after \{ content: "›"/, 'comme les autres lignes qui se touchent (194 c)');
  // au téléphone, sans bras coupé, la place est vide, même quand son cœur est repu : elle ne se touche pas (refondu, décision 249 c, 5, T2b-19 ; forme d'avant : elle disait « Cœur repu »)
  const w = lire(482, COUPE, { delie: { n: 0, x: 0 }, coeurs: [{ x: 52, y: 52, tresor: [15, 0, 0], plafond: [15, 0, 0], faim: 0, repu: 1 }] }), camera = creerCamera({ largeur: 104, hauteur: 104, j2: true }), clics = [], doc = creerDocument(), hud = creerHud({ document: doc, racine: doc.body, controle: { bouton: (...a) => { clics.push(a); return true; }, etat: () => ({}) } }), d = disposition(390, 844, { j2: true });
  hud.disposer(390, 844, {}); hud.image(modeleHud({ vue: w, etat: {}, camera, disposition: d, notions: ['appel'] })); const p = role(hud.racine, 'alterne'); assert.equal(p.hidden, true); assert.doesNotMatch(net(p.textContent), /repu/); assert.notEqual(p.getAttribute('data-touche'), '1'); p.declencher('click'); assert.deepEqual(clics, []);
});
test('la page donne au contrôle le ressenti, et ce que ses panneaux couvrent', () => {
  const src = readFileSync(new URL('../src/jeu/principal.js', import.meta.url), 'utf8'); assert.match(src, /montrerPart: v => ressenti\.montrerPart\(v, signes\?\.croixDite\(\) \?\? null\)/);   // (T2b-18, 3) forme d'avant : montrerPart(v), et le premier toucher menait à la croix que le joueur voyait déjà
  assert.match(src, /couverte: \(x, y\) => /);
});
