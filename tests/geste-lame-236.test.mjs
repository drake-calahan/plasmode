// Décision 236 du J3 (cahier, § 0.118), lot T2b-10 : la Lame coupe ce que le joueur vise, au doigt comme au programme. Une coupe allait au propriétaire de la première cellule croisée : là où les deux
// corps se touchent, le trait proposé contre Azur coupait le joueur vingt fois sur quarante et une d'un bout, dix fois de l'autre (graines 517 à 541). Le lecteur simulé nomme sa cible ; le doigt, non.
// (a) un trait qui prend une cellule d'une rivale dans la lumière la coupe, d'où qu'il parte ; (b) l'aperçu dit d'abord qui est coupé, et un bouton change de corps quand le trait croise les deux.
// Mutations qui doivent faire échouer un essai : tools/sondes/mutations-t2b10.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { AA_CODE, AA_RAISON, COMMANDES, PL_BOUT, PL_TRAIT, RAISONS } from '../src/interface/lecteur-trame.js';
import { autreCorps, corpsDuTrait, coupeDuTrait, traitALaPortee } from '../src/interface/offre.js';
import { REFUS_ECRAN } from '../src/interface/textes/ressenti.js';
import { creerHud, modeleHud, disposition, zoneFantome } from '../src/interface/hud.js';
import { creerEcranJ2 } from '../src/interface/ecran-j2.js';
import { creerLentilles } from '../src/interface/lentilles.js';
import { poserMotTrait, sousPanneau } from '../src/interface/trace-ordres.js';
import { casesBarre } from '../src/interface/ordres.js';
import { banc, TOUT } from './aides/ordres-s2c1.mjs';
import { segment } from './aides/eveil-trame.mjs';
import { creerDocument, chercher } from './aides/dom.mjs';

const AZUR = 2, SEUL = { budget: [0, 0, 0, 0, 0, 0, 0, 3] }, net = t => (t ?? '').replaceAll('\u00a0', ' ').replaceAll('’', '\'');
/** Azur en colonne, à deux cases du bout de ton bras (66, 50 à 54) : la Lame s'arrête au bord de la lumière. */
const trame = (b, o = {}, colonne = 68) => b.trame({ etrangers: segment(colonne, 40, colonne, 66).map(([x, y]) => [x, y, AZUR]), s1: SEUL, ...o });
const tracer = (b, de, a) => { b.lances.length = 0; if (!b.etat().lame) b.ordre('lame'); b.glisser(de, a); return b.lances.at(-1) ?? null; };
const ligne = ([x0, y0], [x1, y1], cible) => ({ type: 'couper', x0, y0, x1, y1, ...(cible ? { cible } : null) });
const PROPOSE = ligne([68, 47], [68, 56], AZUR);   // le trait que l'écran propose, dans ces essais
const panneau = b => modeleHud({ vue: b.vue, etat: b.ctl.etat(), camera: b.camera, disposition: disposition(823, 707), notions: ['appel', 'coupe', 'morsure'] }).fantome;

test('236 (a) : un trait qui prend une cellule d\'Azur dans la lumière coupe Azur, d\'où qu\'il parte ; forme d\'avant : le propriétaire de la première cellule croisée, toi', () => {
  const b = banc(); trame(b);
  for (const [de, a] of [[[62, 52], [71, 52]], [[64, 50], [70, 54]], [[66, 51], [69, 57]], [[62, 53], [67, 53]]]) for (const [p, q] of [[de, a], [a, de]]) {
    const c = tracer(b, p, q); assert.deepEqual(c, ligne(p, q, AZUR), `${p} vers ${q}`); assert.equal(b.etat().lame, false); b.ctl.bouton('autreCorps'); b.touche('Escape');
  }
});
test('236 (a) : un trait qui ne prend que toi te coupe ; Azur croisée hors de la lumière ne se coupe pas : toi, si le trait te prend aussi, sinon l\'écran dit d\'approcher, et la Lame reste armée', () => {
  const b = banc(); trame(b); assert.deepEqual(tracer(b, [60, 50], [60, 55]), ligne([60, 50], [60, 55]), 'ton bras, loin d\'elle'); assert.equal(b.etat().autreCorps, null); b.touche('Escape');
  trame(b, {}, 84); const Z = b.vue.porteeLame; for (let y = 40; y <= 66; y++) assert.equal(Z[y * b.vue.W + 84] & (PL_TRAIT | PL_BOUT), 0, 'le témoin : elle est dans le noir');
  assert.deepEqual(tracer(b, [62, 52], [90, 52]), ligne([62, 52], [90, 52])); assert.equal(b.etat().autreCorps, null, 'rien à changer : la Lame ne va pas jusqu\'à elle'); b.touche('Escape');
  assert.deepEqual(tracer(b, [90, 52], [62, 52]), ligne([90, 52], [62, 52]), 'dans l\'autre sens aussi'); b.touche('Escape');
  assert.equal(tracer(b, [80, 44], [90, 44]), null); assert.notEqual(b.etat().refus, null); assert.equal(b.etat().lame, true); b.touche('Escape'); assert.equal(tracer(b, [74, 20], [80, 20]), null, 'le vide');
});
// (vu à la graine 504, tic 3 745 : la première case du trait, seule éclairée, arrête la Lame avant Azur ; l'écran disait « Tu te coupes »)
test('236 (a et b) : la lumière coupée entre ton bras et elle : le trait la croise dans la lumière, la Lame s\'arrête avant ; l\'écran dit d\'approcher, sans retomber sur toi, et la Lame reste armée', () => {
  const b = banc(), W = 104; trame(b); const Z = b.vue.porteeLame; for (let y = 48; y <= 56; y++) { Z[y * W + 67] = 0; if (y === 52) assert.notEqual(Z[y * W + 68] & PL_TRAIT, 0, 'le témoin : elle est dans la lumière'); }
  for (const [p, q] of [[[62, 52], [71, 52]], [[64, 50], [70, 54]]]) { assert.equal(coupeDuTrait(b.vue, ligne(p, q)).cible, AZUR); assert.equal(tracer(b, p, q), null); assert.equal(b.etat().refus?.raison, REFUS_ECRAN.courte); assert.equal(b.etat().lame, true); }
  assert.equal(tracer(b, [71, 52], [62, 52]).cible, AZUR, 'par l\'autre bout, la Lame la prend');
});
test('236 (a) : la rivale est la plus prise des deux quand le trait en croise deux ; un seul corps croisé ne s\'échange pas', () => {
  const b = banc(); b.trame({ etrangers: [[68, 51, 2], [67, 52, 3], [67, 53, 3], [68, 52, 3], [68, 53, 3]], s1: SEUL });
  for (const [de, a] of [[[62, 52], [71, 52]], [[71, 52], [62, 52]]]) { const t = ligne(de, a); assert.equal(coupeDuTrait(b.vue, t).cible, 3); assert.deepEqual({ ...corpsDuTrait(b.vue, t) }, { rivale: 3, moi: true, loin: 0 }); }
  trame(b); assert.equal(autreCorps(b.vue, ligne([60, 50], [60, 55])), null); assert.equal(autreCorps(b.vue, ligne([68, 40], [68, 44], AZUR)), null);
});
test('236 (b) : l\'aperçu dit d\'abord qui est coupé ; quand le trait croise les deux corps, un bouton à côté de Confirmer change de corps, et revient', () => {
  const b = banc(); trame(b); const c = tracer(b, [62, 52], [71, 52]), dit = () => net(panneau(b).texte).split('\n')[0].split(' · ')[0]; assert.equal(c.cible, AZUR);
  assert.equal(dit(), 'Tu coupes Azur'); assert.equal(net(panneau(b).autreCorps), 'Plutôt ton bras'); assert.equal(panneau(b).inactif, false); assert.equal(net(panneau(b).confirmer), 'Confirmer');
  assert.equal(b.ctl.bouton('autreCorps'), true); assert.deepEqual(b.lances.at(-1), ligne([62, 52], [71, 52])); assert.equal(dit(), 'Tu te coupes'); assert.equal(net(panneau(b).autreCorps), 'Plutôt Azur');
  b.ctl.bouton('autreCorps'); assert.deepEqual(b.lances.at(-1), c); assert.equal(dit(), 'Tu coupes Azur'); b.ctl.bouton('autreCorps'); b.ctl.bouton('confirmer'); assert.deepEqual(b.soumis, [ligne([62, 52], [71, 52])], 'c\'est celle qu\'il montre qui part');
  assert.equal(b.ctl.bouton('autreCorps'), false, 'plus d\'aperçu');
  tracer(b, [60, 50], [60, 55]); assert.equal(dit(), 'Tu te coupes'); assert.equal(panneau(b).autreCorps, undefined, 'un seul corps : pas de bouton');
});
test('236 (b) : sans Appel libre, l\'aperçu garde Azur et le dit, avec le même bouton ; jamais de changement de cible en silence ; un Appel revenu, il se confirme', () => {
  const b = banc(); trame(b, { jetons: { libres: 0 } }); const c = tracer(b, [62, 52], [71, 52]); assert.deepEqual(c, ligne([62, 52], [71, 52], AZUR));
  assert.equal(net(panneau(b).texte), 'Aucun Appel libre pour couper Azur'); assert.equal(net(panneau(b).autreCorps), 'Plutôt ton bras'); assert.equal(panneau(b).inactif, true);
  assert.notEqual(b.ctl.bouton('confirmer'), true); assert.deepEqual(b.soumis, []); assert.deepEqual(b.etat().fantome, c, 'il reste');
  // la jumelle refuse elle aussi, faute d'Appel : l'aperçu ne se ferme pas (155 d le fermait)
  const refuser = () => { trame(b, { jetons: { libres: 0 } }); const A = b.vue.apercuActe; A[AA_CODE] = COMMANDES.couper; A[AA_RAISON] = RAISONS.aucunJeton; b.ctl.trame(b.vue); }; refuser(); assert.deepEqual(b.etat().fantome, c);
  b.ctl.bouton('autreCorps'); assert.deepEqual(b.lances.at(-1), ligne([62, 52], [71, 52])); assert.equal(net(panneau(b).texte).split(' · ')[0], 'Tu te coupes'); assert.equal(panneau(b).inactif, false); b.ctl.bouton('autreCorps'); assert.equal(panneau(b).inactif, true);
  const n = b.lances.length; trame(b); assert.equal(b.lances.length, n + 1, 'l\'aperçu se recalcule'); assert.deepEqual(b.lances.at(-1), c); assert.equal(panneau(b).inactif, false); b.ctl.bouton('confirmer'); assert.deepEqual(b.soumis, [c]);
  // elle seule sous le trait : la ligne de toujours, et rien à échanger
  trame(b, { jetons: { libres: 0 } }); assert.equal(tracer(b, [68, 51], [68, 53]), null); assert.equal(b.etat().refus.raison, RAISONS.aucunJeton);
});

// (refondu, décision 254 b 1, lot T2b-20 : au portrait, les boutons d'un aperçu viennent sous son texte, l'un après l'autre. Forme d'avant : une grille, « 48px 48px / … », le bouton sous [Confirmer])
test('236 (b) : à l\'écran, le bouton est à côté de [Confirmer] ; pressé, il change de corps ; un seul corps croisé, il se cache', () => {
  for (const [L, H] of [[1400, 966], [823, 707], [390, 844]]) {
    const document = creerDocument(), clics = [], controle = { bouton: n => { clics.push(n); return true; }, etat: () => ({}) }, b = banc();
    const hud = creerHud({ document, racine: document.body, controle }), ecran = creerEcranJ2({ document, hud: hud.racine, controle }); hud.disposer(L, H, { u1: true, j2: true }); ecran.disposer(L, H, { u1: true, j2: true });
    const montre = fantome => ecran.image({ boutons: { pouls: false, lame: false, lameArmee: false }, menace: null, feuille: null, pouls: null, fantome, pioche: null }, b.vue, b.camera, { lentille: 0 }, { solidite: 0, besoins: false });
    trame(b); tracer(b, [62, 52], [71, 52]); montre(panneau(b)); const de = nom => chercher(hud.racine, e => e.getAttribute('data-nom') === nom)[0], autre = de('autreCorps'), confirmer = de('confirmer'), actes = confirmer.parentNode;
    assert.equal(autre.hidden, false, `${L} × ${H}`); assert.equal(net(autre.textContent), 'Plutôt ton bras'); assert.equal(autre.parentNode, actes); assert.ok([...actes.children].indexOf(confirmer) < [...actes.children].indexOf(autre), '[Confirmer] d\'abord');
    assert.equal(actes.style.display, L === 390 ? 'block' : 'flex');
    autre.declencher('click'); assert.deepEqual(clics, ['autreCorps']); b.touche('Escape'); tracer(b, [60, 50], [60, 55]); montre(panneau(b)); assert.equal(autre.hidden, true); assert.equal(actes.style.display, L === 390 ? 'block' : 'flex');
  }
});
test('236 (b), vu à 390 px : la bande de l\'aperçu à deux boutons ne s\'écrit pas sur la ligne du carnet : la ligne se tait dessous, et revient', () => {
  const b = banc({ largeur: 390, hauteur: 844 }), d = disposition(390, 844, { j2: true, u1: true, barre: casesBarre(TOUT) }), ligne = { texte: 'Rompu ici : coupe d\'une rivale.', carnet: true }; trame(b); tracer(b, [62, 52], [71, 52]);
  const carnet = (etat, bande) => { d.bandeFantome = bande; return modeleHud({ vue: b.vue, etat, camera: b.camera, disposition: d, notions: ['appel', 'coupe', 'morsure'], ligne }).carnet; }, z = zoneFantome(d, {}), P = d.places.carnet;
  assert.ok(z.y < P.y && P.y < z.y + 130, 'le témoin : une bande de 130 px passe sur elle'); assert.equal(carnet(b.etat(), 130), null); assert.equal(carnet(b.etat(), 0).texte, ligne.texte, 'une bande basse la laisse'); b.touche('Escape'); assert.equal(carnet(b.etat(), 130).texte, ligne.texte);
});
// (c) « Coupe ici » n'était qu'au bas de l'écran, à 280 px de son trait à 823 px, à 400 px à 390 ; la Lame armée, aucun mot ne le disait plus
const ecart = (m, { x0, y0, x1, y1 }) => { let d = Infinity; for (let k = 0; k <= 200; k++) { const x = x0 + (x1 - x0) * k / 200, y = y0 + (y1 - y0) * k / 200; d = Math.min(d, Math.hypot(Math.max(0, Math.abs(x - m.x) - m.l / 2), Math.max(0, Math.abs(y - m.y) - m.h / 2))); } return d; };
test('236 (c) : le mot est posé contre son trait, à moins de 20 px, sans le barrer, hors de l\'écran jamais, hors de ce que tiennent les signes ; il garde sa place tant qu\'elle est libre ; sans place, rien ne s\'écrit', () => {
  const mot = () => ({ x: 0, y: 0, l: 66, h: 20 }), T = (a, l, x = 400, y = 340) => ({ x0: x - Math.cos(a) * l / 2, y0: y - Math.sin(a) * l / 2, x1: x + Math.cos(a) * l / 2, y1: y + Math.sin(a) * l / 2 }); let n = 0;
  for (let k = 0; k < 16; k++) for (const l of [24, 60, 120]) {
    const t = T(k * Math.PI / 8, l), m = mot(), r = poserMotTrait(m, t, 823, 707, []); assert.equal(r, 0); const d = ecart(m, t); assert.ok(d > 4 && d < 20, `${k}, ${l} : ${d}`);
    const mur = [{ x: m.x - m.l / 2, y: m.y - m.h / 2, l: m.l, h: m.h }], b = mot(), s = poserMotTrait(b, t, 823, 707, mur); if (s >= 0) { n++; assert.ok(!sousPanneau(b, mur)); const e = ecart(b, t); assert.ok(e > 4 && e < 20, `${k}, ${l} : ${e}`); const c = mot(); assert.equal(poserMotTrait(c, t, 823, 707, [], s), s, 'il ne saute pas'); assert.deepEqual(c, b); }
    assert.equal(poserMotTrait(mot(), t, 823, 707, [{ x: 0, y: 0, l: 823, h: 707 }]), -1);
  }
  assert.equal(n, 48); for (const [x, y] of [[20, 20], [810, 690], [12, 340]]) { const m = mot(), t = T(0.4, 40, x, y); if (poserMotTrait(m, t, 823, 707, []) >= 0) assert.ok(m.x - m.l / 2 >= 0 && m.x + m.l / 2 <= 823 && m.y - m.h / 2 >= 0 && m.y + m.h / 2 <= 707); }
});
test('236 (c) : une phrase entière reste contre son trait aussi, quelle que soit sa pente : à moins de 20 px, sans le barrer', () => {
  // (relevé sur la page, 235 : écrite de travers, « Coupe ici : son cœur ne mangera plus » finissait à 55 px de son trait à 390 px, à 80 px à 1400)
  for (const [l, h] of [[66, 20], [150, 20], [250, 20], [250, 30]]) for (let k = 0; k < 16; k++) for (const long of [24, 60, 120]) {
    const a = k * Math.PI / 8, t = { x0: 400 - Math.cos(a) * long / 2, y0: 340 - Math.sin(a) * long / 2, x1: 400 + Math.cos(a) * long / 2, y1: 340 + Math.sin(a) * long / 2 }, m = { x: 0, y: 0, l, h };
    assert.ok(poserMotTrait(m, t, 823, 707, []) >= 0); const d = ecart(m, t); assert.ok(d > 4 && d < 20, `${l} px, pente ${k}, ${long} px : ${d}`);
    for (let r = 1; r < 24; r++) { const b = { x: 0, y: 0, l, h }; if (poserMotTrait(b, t, 823, 707, [], r) === r) { const e = ecart(b, t); assert.ok(e > 4 && e < 20, `${l} px, pente ${k}, ${long} px, place ${r} : ${e}`); } }
  }
});
test('236 (c) : ses places prises, le mot se cale encore par un bord, au-dessus, au-dessous ou à côté d\'un bout, avant de se taire', () => {
  // (relevé sur la page, 235 : en plein combat, « Coupe ici » n'avait plus de place à 390 px, et la phrase entière plus à 1400)
  const t = { x0: 392, y0: 340, x1: 420, y1: 340 }, murs = [{ x: 480, y: 290, l: 20, h: 100 }, { x: 330, y: 339, l: 20, h: 2 }], m = { x: 0, y: 0, l: 250, h: 20 }, r = poserMotTrait(m, t, 823, 707, murs);
  assert.ok(r >= 12, `place ${r}`); assert.ok(!sousPanneau(m, murs)); const d = ecart(m, t); assert.ok(d > 4 && d < 20, String(d));
  const b = { x: 0, y: 0, l: 250, h: 20 }; assert.equal(poserMotTrait(b, t, 823, 707, [], r), r, 'il ne saute pas'); assert.deepEqual(b, m);
});
test('236 (c) : au milieu des signes d\'un combat, sans une place contre lui, le mot s\'écarte de 72 px au plus, et un fil le tient à son trait', () => {
  // (relevé sur la page, 235, graine 549 à 390 px, Lame en main : quarante-sept boîtes autour du trait, plus un mot à l'écran ne disait ce qu'il était)
  const t = { x0: 392, y0: 330, x1: 420, y1: 350 }, murs = [[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1]].map(([u, v]) => ({ x: 406 + 26 * u - 5, y: 340 + 22 * v - 5, l: 10, h: 10 }));
  for (const l of [66, 250]) {
    const m = { x: 0, y: 0, l, h: 20 }; assert.equal(poserMotTrait(m, t, 823, 707, murs), -1, 'aucune place contre lui'); const r = poserMotTrait(m, t, 823, 707, murs, -1, true); assert.ok(r >= 0); assert.ok(!sousPanneau(m, murs));
    const d = ecart(m, t); assert.ok(d > 10 && d <= 72, String(d)); const b = { x: 0, y: 0, l, h: 20 }; assert.equal(poserMotTrait(b, t, 823, 707, [], r, true), r, 'il ne saute pas'); assert.deepEqual(b, m);
  }
});
test('236 (c) : la carte écrit « Coupe ici » contre le trait proposé, avec sa bulle, et ce qui s\'ensuit pour Azur quand la Lame est armée ; sous le doigt, c\'est « Coupe » ; sans trait, ou sans place, rien', () => {
  const b = banc(); trame(b); const ecrit = (etat, trait, eviterRuban = []) => {
    const mots = [], bouts = [], ctx = new Proxy({}, { get: (_, k) => (k === 'measureText' ? q => ({ width: 7 * q.length }) : (...q) => { if (k === 'fillText') mots.push(q); if (k === 'lineTo') bouts.push(q); return { addColorStop() {} }; }), set: () => true });
    const s = creerLentilles({ toile: { getContext: () => ctx, width: 0, height: 0 }, densite: () => 1 }).dessiner(b.vue, { lentille: 0, ...etat }, b.camera, { largeur: 823, hauteur: 707, u1: true, eviter: [], eviterRessenti: [], eviterRuban, trait });
    return [mots.filter(q => /^Coupe/.test(net(q[0]))).map(q => net(q[0])), s.motRuban, trait !== null && bouts.some(([x, y]) => Math.hypot(x - t.x0, y - t.y0) < 1.5 || Math.hypot(x - t.x1, y - t.y1) < 1.5)];
  };
  const p = b.ecran([PROPOSE.x0, PROPOSE.y0]), q = b.ecran([PROPOSE.x1, PROPOSE.y1]), t = { x0: p.x, y0: p.y, x1: q.x, y1: q.y };
  // Lame en main, sa bulle s'est fermée : la phrase entière est contre le trait, ou, sans la place, « Coupe ici »
  for (const [etat, mot] of [[{}, 'Coupe ici'], [{ lame: true }, 'Coupe ici : son cœur ne mangera plus']]) { const [l, m] = ecrit(etat, PROPOSE); assert.deepEqual(l, [mot]); assert.ok(ecart(m, t) < 20); }
  const murs = [{ x: 0, y: 0, l: t.x0 - 100, h: 707 }, { x: t.x0 + 100, y: 0, l: 823, h: 707 }]; assert.deepEqual(ecrit({ lame: true }, PROPOSE, murs)[0], ['Coupe ici']);
  assert.deepEqual(ecrit({ lame: true, ruban: { x0: t.x0, y0: t.y0, x: t.x1, y: t.y1, genre: 'lame', valide: true, de: 0, a: 1 } }, PROPOSE)[0], ['Coupe']);
  // entouré : le mot s'écarte, et un fil va de lui au trait
  const M = [(t.x0 + t.x1) / 2, (t.y0 + t.y1) / 2], ronde = [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]].map(([u, v]) => ({ x: M[0] + 26 * u - 6, y: M[1] + (t.y1 - t.y0) / 2 * v - 30, l: 12, h: 60 })).concat([-1, 1].map(v => ({ x: M[0] - 30, y: M[1] + ((t.y1 - t.y0) / 2 + 20) * v - 6, l: 60, h: 12 })));
  const pres = ecrit({ lame: true }, PROPOSE), loin = ecrit({ lame: true }, PROPOSE, ronde); assert.equal(pres[2], false); assert.deepEqual([loin[0], loin[2]], [['Coupe ici : son cœur ne mangera plus'], true]); assert.ok(ecart(loin[1], t) > 20 && ecart(loin[1], t) <= 72);
  assert.deepEqual(ecrit({}, null), [[], null, false]); assert.deepEqual(ecrit({}, PROPOSE, [{ x: 0, y: 0, l: 823, h: 707 }]), [[], null, false]);
  // la page lui donne le trait de cette image, et les places à éviter, comme au mot du doigt (227)
  const page = readFileSync(new URL('../src/jeu/principal.js', import.meta.url), 'utf8'); assert.match(page, /entreeLentilles\.trait = [^\n]*propositions\.trait\(vue, etat, camera\.echelle\)/); assert.match(page, /const ecrit = etat\.ruban \|\| entreeLentilles\.trait !== null;/);
});

// (d) ce que l'écran propose, un doigt l'obtient. Un trait proposé tient souvent à une case : à 8 px d'erreur par bout, la coupe d'avant ne tenait plus que deux fois sur vingt-huit (graines 517 à 532).
// Le tracé s'aimante donc au trait que l'écran montre, comme un toucher à sa cible (AIMANT_DOIGT, 14 px), dans un sens ou dans l'autre : la commande est la sienne, à la case près.
const main = (b, [x0, y0], [x1, y1], [dx, dy], [ex, ey]) => { b.lances.length = 0; if (!b.etat().lame) b.ordre('lame'); const d = b.ecran([x0, y0]), f = b.ecran([x1, y1]); b.glisserEn({ x: d.x + dx, y: d.y + dy }, { x: f.x + ex, y: f.y + ey }); return b.lances.at(-1) ?? null; };
test('236 (d) : un tracé qui suit le trait proposé, ses deux bouts à un doigt près, dans un sens ou dans l\'autre, est le trait proposé, à la case près ; l\'aperçu le montre', () => {
  for (const genre of ['doigt', 'souris']) {
    const b = banc({ genre }); trame(b); b.ctl.proposer(PROPOSE);
    for (const r of [0, 8, 12]) for (let k = 0; k < 8; k++) for (const [p, q] of [[[68, 47], [68, 56]], [[68, 56], [68, 47]]]) {
      const a = k * Math.PI / 4, e = [r * Math.cos(a), r * Math.sin(a)], f = [r * Math.cos(2.4 * k), r * Math.sin(2.4 * k)];
      assert.deepEqual(main(b, p, q, e, f), PROPOSE, `${genre}, ${r} px, ${k}, ${p}`); assert.deepEqual(b.etat().fantome, PROPOSE); b.touche('Escape');
    }
  }
});
test('236 (d) : un autre tracé reste celui du doigt : un bout ailleurs, la Lame du joueur, aucune proposition à l\'écran', () => {
  const b = banc({ genre: 'doigt' }); trame(b); b.ctl.proposer(PROPOSE);
  assert.deepEqual(tracer(b, [68, 47], [68, 60]), ligne([68, 47], [68, 60], AZUR), 'un bout à quatre cases'); b.touche('Escape');
  assert.deepEqual(tracer(b, [60, 50], [60, 55]), ligne([60, 50], [60, 55]), 'ton bras'); b.touche('Escape');
  b.ctl.proposer(null); const c = main(b, [68, 47], [68, 56], [8, 0], [8, 0]); assert.notDeepEqual(c, PROPOSE); b.touche('Escape');
  // proposé quand le doigt s'est posé, et plus à la fin : c'est lui qu'il suivait
  b.ctl.proposer(PROPOSE); if (!b.etat().lame) b.ordre('lame'); const d = b.ecran([68, 47]), f = b.ecran([68, 56]); b.p('bas', { x: d.x + 6, y: d.y }); b.attendre(20); b.p('bouge', { x: d.x + 6, y: d.y + 20 }); b.ctl.proposer(ligne([60, 20], [60, 30], AZUR)); b.p('bouge', { x: f.x, y: f.y + 6 }); b.p('haut', { x: f.x, y: f.y + 6 });
  assert.deepEqual(b.lances.at(-1), PROPOSE);
});
test('236 (d) : la croix du clavier vise sa case, sans aimant ; sur les deux bouts du trait proposé, c\'est lui, dans son sens', () => {
  const b = banc(); trame(b); b.touche('KeyC'); const va = (x, y) => { for (let k = 0; k < 200; k++) { const c = b.etat().croix, dx = x - c.x, dy = y - c.y; if (dx === 0 && dy === 0) return; b.touche(dx > 0 ? 'ArrowRight' : dx < 0 ? 'ArrowLeft' : dy > 0 ? 'ArrowDown' : 'ArrowUp'); } };
  const trace = (p, q) => { b.lances.length = 0; b.ctl.proposer(PROPOSE); b.touche('KeyL'); va(...p); b.touche('Enter'); va(...q); b.touche('Enter'); const c = b.lances.at(-1); b.touche('Escape'); return c; };
  assert.deepEqual(trace([68, 56], [68, 47]), PROPOSE); assert.deepEqual(trace([68, 48], [68, 55]), ligne([68, 48], [68, 55], AZUR), 'à une case près, c\'est la sienne');
});
test('236 (d) : le ruban sous le doigt dit la même coupe que l\'aperçu : ses parts qui coupent sont celles du trait proposé, à l\'endroit comme à l\'envers', () => {
  const b = banc({ genre: 'doigt' }), long = ligne([68, 52], [80, 52], AZUR); trame(b); b.ctl.proposer(long); b.ordre('lame');
  const parts = (p, q) => { const d = b.ecran(p), f = b.ecran(q); b.p('bas', { x: d.x, y: d.y + 10 }); b.attendre(20); b.p('bouge', { x: (d.x + f.x) / 2, y: d.y }); b.p('bouge', { x: f.x, y: f.y + 10 }); const r = b.etat().ruban; b.p('bouge', d); b.p('haut', d); b.touche('Escape'); if (!b.etat().lame) b.ordre('lame'); return r; };
  const r = parts([68, 52], [80, 52]), e = parts([80, 52], [68, 52]), court = traitALaPortee(b.vue, long);
  assert.equal(r.valide, true); assert.equal(e.valide, true); assert.ok(court.a < 1, 'le témoin : la Lame s\'arrête avant le bout'); assert.deepEqual([r.de, r.a], [court.de, court.a]); assert.deepEqual([e.de, e.a], [1 - court.a, 1 - court.de]);
});
test('236 (d) : un tracé si court que l\'écran le lit comme un toucher suit encore le trait proposé : toucher ce trait, Lame en main, le propose à confirmer ; toucher ailleurs range la Lame', () => {
  // (relevé : assaut, graine 573, tic 2875, à 390 px : 27 px de trait, les deux bouts à 12 px l'un vers l'autre, plus rien ne bougeait assez pour un tracé, et la Lame se rangeait sans un mot)
  const b = banc({ genre: 'doigt' }), touche = ([x, y], [dx, dy]) => { b.lances.length = 0; if (!b.etat().lame) b.ordre('lame'); const q = b.ecran([x, y]); b.p('bas', { x: q.x + dx, y: q.y + dy }); b.p('haut', { x: q.x + dx, y: q.y + dy }); return b.lances.at(-1) ?? null; };
  trame(b); b.ctl.proposer(PROPOSE);
  for (const e of [[0, 0], [12, 0], [-8, 8], [0, -12]]) { assert.deepEqual(touche([68, 47], e), PROPOSE, String(e)); assert.deepEqual(b.etat().fantome, PROPOSE); b.touche('Escape'); }
  assert.deepEqual(touche([68, 52], [10, 0]), PROPOSE, 'au milieu'); b.touche('Escape');
  assert.equal(touche([68, 52], [24, 0]), null, 'à 24 px'); assert.equal(b.etat().lame, false); assert.equal(b.etat().fantome, null);
  b.ctl.proposer(null); assert.equal(touche([68, 52], [0, 0]), null, 'aucun trait proposé'); assert.equal(b.etat().lame, false);
});
