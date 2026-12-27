// Réunion 164 du J3 (cahier, § 0.46) : un essai pour chacune des douze gardes de la décision 163 que la contre-épreuve du lot A a vues
// sans essai (docs/v2/s1/contre-163a.md, n2 : ses mutations Z4, Z7, Z8, Z10 à Z16, Z18 et Z23 survivaient). Le code était juste : chaque
// essai a été vu échouer sous sa mutation (tools/sondes/mutations-164.mjs, E1 à E12), pas sur le code.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as F from '../src/interface/lecteur-trame.js';
import { creerHud, STYLE } from '../src/interface/hud.js';
import { creerEcranJ2 } from '../src/interface/ecran-j2.js';
import { creerControle } from '../src/interface/controle.js';
import { creerCamera, redimensionner, poserBoite, pointVise } from '../src/interface/camera.js';
import { creerAutomateEcran } from '../src/interface/automates/ecran.js';
import { appelDuSol, refusCouvert, rivaleVisee, rivaleDouteuse } from '../src/interface/visee.js';
import { cellulesDePoussee } from '../src/interface/offre.js';
import { REFUS_ECRAN } from '../src/interface/textes/ressenti.js';
import { doigt, effet, vueDe, NOTIONS } from './aides/viser-163.mjs';
import { descriptionEveil, segment, goutte } from './aides/eveil-trame.mjs';
import { codeAzur } from './aides/gestes-s1.mjs';
import { creerDocument, role } from './aides/dom.mjs';

const CORPS = [...goutte(40, 52), ...segment(43, 52, 60, 52)], FIL = segment(68, 40, 90, 40).map(([x, y]) => [x, y, 2]), G = F.GENRES_INTENTION;
const monde = ({ j2 = {}, ...o } = {}) => { const corps = o.corps ?? CORPS, etrangers = o.etrangers ?? FIL; return vueDe(descriptionEveil({ gisements: [], taches: [], epingles: [], coeurs: [{ x: 40, y: 52 }], jetons: { libres: 1 }, tic: 300, ...o, corps, etrangers,
  j2: { ...codeAzur(corps.length, etrangers.length), ...j2 } })); };
const CAMERA = { cx: 56, cy: 50, rayon: 26 }, sur = (vue, page = {}, extra = {}) => doigt(vue, { camera: CAMERA, page, ...extra });
const mot = (b, texte) => { const m = b.ecrits.find(e => (texte instanceof RegExp ? texte.test(e.texte) : e.texte === texte)); assert.ok(m, `${texte} n'est pas écrit : ${b.ecrits.map(e => e.texte).join(' | ')}`); return m; };
const principal = readFileSync(new URL('../src/jeu/principal.js', import.meta.url), 'utf8');

test('164, gardes de 163 (c) : la page donne au contrôle les mots des deux toiles (la surcouche et l\'écran du J2), et la pause aux puces des premières apparitions', () => {
  // la page (principal.js) ne s'ouvre pas dans la suite : ses deux lignes sont lues, comme tests/carnet-fil.test.mjs lit la sienne
  const appels = l => [...principal.matchAll(l)].map(m => m[1].replace(/\s+/g, ' '));
  assert.deepEqual(appels(/controle\.etiquettes\((.*?)\);/g), ['s.azur ?? null, s, ecranJ2 ? ecranJ2.mots() : null']);
  assert.deepEqual(appels(/emergences\.actives\((.*?)\)[,;]/g), ['vue, temps, ligne, etat.pause']);
  // l'état d'où vient la pause est celui du contrôle, à la même image (refondu à la fusion dans la barre, où la page lit l'état avant de choisir la
  // ligne du carnet, 161 i ; forme d'avant : « const etat = controle.etat(), actives = emergences.actives( », d'un seul tenant)
  const lu = [...principal.matchAll(/const etat = controle\.etat\(\)/g)], demande = principal.indexOf('const actives = emergences.actives(');
  assert.equal(lu.length, 1); assert.ok(demande > lu[0].index && !/^ {2}(?:function|\})/m.test(principal.slice(lu[0].index, demande)), 'dans la même fonction, à la même image');
});

test('164, garde de 163 (c) : les mots de l\'écran du J2 sont ceux de la dernière image : l\'annonce passée, son mot ne se touche plus', () => {
  const document = creerDocument(), controle = { bouton: () => true, etat: () => ({}) }, hud = creerHud({ document, racine: document.body, controle }), ecran = creerEcranJ2({ document, hud: hud.racine, controle });
  const camera = creerCamera({ largeur: 104, hauteur: 104 }); redimensionner(camera, 1400, 966); poserBoite(camera, CAMERA);
  hud.disposer(1400, 966, { u1: true, j2: true }); ecran.disposer(1400, 966, { u1: true, j2: true }); role(hud.racine, 'couches-j2').getContext('2d');
  const image = vue => { ecran.image({ boutons: { pouls: false, lame: false, lameArmee: false }, menace: null, feuille: null, pouls: null, fantome: null, pioche: null }, vue, camera, { lentille: 0 }, { solidite: 0, besoins: false }); return ecran.mots().map(m => m.texte); };
  const annoncee = monde({ j2: { intentionsAutres: [[2, G.coupeEtrangere, 58, 50, 0, 360]] } });
  // (T2b-16, décision 244) Formes d'avant : « Coupe d'Azur dans 3 s »
  const avec = image(annoncee); assert.ok(avec.some(t => /^Azur te coupe/.test(t)), avec.join(' | '));
  assert.deepEqual(image(monde({ tic: 361 })), [], 'plus d\'annonce, plus de mot');
  assert.deepEqual(image(annoncee), avec, 'le même mot, une seule fois');
});

test('164, garde de 163 (b) : un flocon couvert tout entier ne donne pas l\'Appel vers un autre flocon', () => {
  const A = { numero: 0, x: 84, y: 66, reste: 200, resteInitial: 200, rayon: 3 }, B = { numero: 1, x: 84, y: 74, reste: 200, resteInitial: 200, rayon: 3 };
  const couvert = [...FIL, ...goutte(84, 66, 60).map(([x, y]) => [x, y, 2])], sol = { x: 84, y: 66, cible: null, flocon: 0 };
  assert.deepEqual(appelDuSol(monde({ etrangers: couvert, gisements: [A, B] }), sol), { nom: 'appelFlocon', cible: null });
  // une cellule libre au flocon touché : elle, et non une cellule de l'autre
  assert.deepEqual(appelDuSol(monde({ etrangers: couvert.filter(([x, y]) => !(x === 82 && y === 67)), gisements: [A, B] }), sol)?.cible, { x: 82, y: 67, typeAppel: 'gisement' });
});

test('164, garde de 163 (a) : sous la loupe aussi, la peau d\'Azur est à elle, à l\'échelle de la loupe : sa feuille, pas un Appel', () => {
  const vue = monde({ epingles: [{ numero: 3, x: 74, y: 45, t0: 100 }, { numero: 6, x: 75, y: 45, t0: 120 }] }), b = doigt(vue, { camera: { cx: 74, cy: 42, echelle: 7, palier: 1 }, genre: 'doigt' }), point = b.ecran(74.5, 45);
  let vus = 0;
  for (const [x, y] of [[74.5, 41.4], [76, 41.8], [73, 41.6]]) b.toucher([700, 900], (ctl, p) => {
    p('bas', point); p('haut', point); const o = ctl.etat().loupe; assert.ok(o, 'la loupe est ouverte');
    const e = b.ecran(x, y), q = [o.cx + (e[0] - point[0]) * o.facteur, o.cy + (e[1] - point[1]) * o.facteur]; assert.ok(Math.hypot(q[0] - o.cx, q[1] - o.cy) < o.rayon, 'dans la loupe');
    const w = pointVise(b.camera, ...e); assert.equal(vue.proprio[Math.floor(w.y) * vue.W + Math.floor(w.x)], 0, 'le doigt est à côté de ses cellules, sur sa peau');
    p('bas', q); p('haut', q); const f = ctl.etat().feuille; vus++;
    assert.deepEqual([f?.genre, f?.org, f?.y], ['rivale', 2, 40], `(${x}, ${y}) : ${f?.genre ?? ctl.etat().message?.cle}`); ctl.bouton('fermer');
  });
  assert.equal(vus, 3);
});

test('164, garde de 163 (c) : pendant la question « Remplacer quelle épingle ? », le mot d\'autre chose répond aussi : sa feuille, jamais un Appel dessous', () => {
  const vue = monde({ jetons: { libres: 0 }, epingles: [{ numero: 3, x: 50, y: 42, t0: 100 }], gisements: [{ numero: 0, x: 58, y: 50, reste: 90, resteInitial: 200, rayon: 5 }], j2: { intentionsAutres: [[2, G.coupeEtrangere, 58, 50, 0, 360]] } });
  const b = sur(vue), m = mot(b, /^Azur te coupe/);
  const r = b.toucher([m.x, m.y], (ctl, p) => { p('bas', b.ecran(56, 68)); p('haut', b.ecran(56, 68)); assert.ok(ctl.etat().question, 'la question est ouverte'); });
  assert.deepEqual([r.soumis, r.etat.question, r.etat.feuille?.genre], [[], null, 'epingleRivale']);
});

test('164, garde de 163 (e) : le prix d\'une Poussée est celui d\'un cœur posé : un cœur provisoire, plus près, ne paie pas', () => {
  const corps = segment(40, 52, 60, 52), epingles = [{ numero: 3, x: 62, y: 48, t0: 100 }], loin = { x: 40, y: 52, tresor: [100, 0] };
  const seul = cellulesDePoussee(monde({ corps, epingles, coeurs: [loin] }), 3); assert.equal(seul, 15);   // (refondu à la décision 182 (a) du J3 : l'écran dit les cellules que ce cœur peut payer, 0,75 S chacune, quinze au plus ; forme d'avant : « { s: 40, tout: false } », et « { s: 12, tout: true } » plus bas)
  // délié du premier : c'est le corps de chacun qui se mesure (reliés, ils sont à égale distance et le premier paie)
  const delie = monde({ corps: [...segment(40, 52, 49, 52), ...segment(51, 52, 60, 52)], epingles, coeurs: [loin, { x: 60, y: 52, tresor: [6, 0] }] });
  assert.equal(cellulesDePoussee(delie, 3), 8, 'posé, il est le plus proche et paie');
  delie.coeurs[F.CO_LARGEUR + F.CO_REPU] |= F.REPU_PROVISOIRE;
  assert.equal(cellulesDePoussee(delie, 3), seul, 'provisoire, il ne paie pas');
});

test('164, garde de 163 (b) : le refus nomme la rivale qui couvre le flocon : sa souche, pas toujours Azur', () => {
  const v = monde();
  v.souches.fill(-1); [[2, 4], [3, 2]].forEach(([org, souche], r) => { v.souches[r * F.SO_LARGEUR + F.SO_NUMERO] = org; v.souches[r * F.SO_LARGEUR + F.SO_SOUCHE] = souche; });
  assert.deepEqual([refusCouvert(v, 2), refusCouvert(v, 3)], [REFUS_ECRAN.couvert + 4, REFUS_ECRAN.couvert + 2]);
  assert.equal(refusCouvert({ ...v, souches: null }, 2), REFUS_ECRAN.couvert + 2, 'sans table des souches, l\'organisme');
});

test('164, garde de 163 (a) : un site de nœud sous le doigt passe avant la peau d\'Azur, comme une épingle et un cœur', () => {
  const vue = monde(), camera = creerCamera({ largeur: vue.W, hauteur: vue.H }); redimensionner(camera, 1400, 966); poserBoite(camera, { cx: 74, cy: 42, rayon: 20 });
  const b = doigt(vue, { camera: { cx: 74, cy: 42, rayon: 20 } }), w = pointVise(camera, ...b.ecran(78, 41.6)), visee = c => rivaleVisee(vue, w, camera.echelle, 3, c);
  assert.equal(visee([])?.org, 2, 'seule, elle est visée');
  for (const genre of ['epingle', 'epingleRivale', 'coeur', 'site', 'organe', 'gisement']) { assert.equal(visee([{ genre }]), null, genre); assert.equal(rivaleDouteuse(vue, w, camera.echelle, 3, [{ genre }]), null, genre); }
  for (const genre of ['structure', 'structureAutre', 'corps']) assert.equal(visee([{ genre }])?.org, 2, `${genre} ne passe pas avant elle`);
});

// (refondu à S1-2c3, décision 172 b, 2) forme d'avant : « la carte de lecture ouverte par un mot se dit tenue au modèle de l'écran, celle du survol non » :
// `r.etat.lecture` y était ouverte et `r.hud().tenue` vrai. Un mot n'ouvre plus cette carte, et aucune ne prend plus le doigt
test('164, garde de 163 (c) : un mot n\'ouvre pas de carte de lecture ; celle du survol, ouverte, laisse passer le toucher', () => {
  const vue = monde({ gisements: [{ numero: 0, x: 60, y: 62, reste: 0, resteInitial: 200, rayon: 3 }] }), b = sur(vue), m = mot(b, 'vide'), r = b.toucher([m.x, m.y]);
  assert.equal(r.etat.lecture, null); assert.deepEqual(r.soumis.map(c => c.type), ['appeler'], 'le toucher va au flocon vide');
  const s = b.toucher(b.ecran(76, 70)); s.ctl.bouton('fermer'); const q = b.ecran(60, 62);
  s.ctl.gestes.pointeur({ phase: 'bouge', id: 1, x: q[0], y: q[1], t: 9000, genre: 'souris', bouton: -1 }); for (let t = 9000; t < 12000; t += 100) s.ctl.image(t, 0);
  assert.ok(s.ctl.etat().lecture, 'le repos de la souris ouvre la sienne'); assert.equal('tenue' in s.hud(), false); assert.doesNotMatch(STYLE, /\.carte(?![\w-])[^{]*\{[^}]*pointer-events: auto/);
});

test('164, garde de 163 (a) : l\'automate à l\'écran, son glisser vers un flocon tombé sur Azur, passe par [Appel au flocon] de la feuille d\'Azur', () => {
  // une seule cellule libre au flocon, au milieu d'Azur : le doigt tombe sur elle, et l'Appel visait la Morsure
  const flocon = { numero: 0, x: 84, y: 66, reste: 200, resteInitial: 200, rayon: 3 }, etrangers = [...FIL, ...goutte(84, 66, 60).map(([x, y]) => [x, y, 2])].filter(([x, y]) => !(x === 84 && y === 66)), vue = monde({ etrangers, gisements: [flocon], tic: 0 });
  let parLeFlocon = 0;
  for (let graine = 1; graine <= 10; graine++) {
    const camera = creerCamera({ largeur: vue.W, hauteur: vue.H }), soumis = [], presses = []; redimensionner(camera, 823, 707); poserBoite(camera, { cx: 60, cy: 52, rayon: 50 });
    const vrai = creerControle({ camera, notions: NOTIONS, soumettre: c => soumis.push(c), lancerFantome: () => {} });
    const controle = { ...vrai, bouton: (nom, ...a) => { const r = vrai.bouton(nom, ...a); if (r !== false) presses.push(nom); return r; } };
    const automate = creerAutomateEcran({ controle, camera, graine, notions: NOTIONS, parGestes: true, decider: (o, l) => { l.push({ type: 'appeler', x: 84, y: 66, typeAppel: 'gisement' }); } });
    vrai.trame(vue); automate.trame(vue);
    assert.deepEqual([soumis, automate.bilan().manques.length], [[{ type: 'appeler', x: 84, y: 66, typeAppel: 'gisement' }], 0], `graine ${graine} : ${JSON.stringify([soumis, presses])}`);
    if (presses.includes('appelFlocon')) parLeFlocon++;
  }
  assert.ok(parLeFlocon >= 5, `${parLeFlocon} graines sur 10 par [Appel au flocon]`);
});

test('164, garde de 163 (c) : dans l\'anneau de l\'Objectif, le mot d\'une épingle nomme son épingle, pas l\'anneau autour duquel il est écrit', () => {
  // (refondu, décision 186 d : forme d'avant, /s'use dans/) l'Objectif est un flocon où deux épingles sont plantées : celle qui s'éteint, à son bord, et une autre au centre de l'anneau
  const ordre = o => { const l = new Array(F.OR_LARGEUR).fill(-1); for (const [k, v] of Object.entries({ 0: 2, 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0, 15: 1, ...o })) l[k] = v; return l; };
  const vue = monde({ objectif: { id: 1, progres: 1, cible: 8, gisement: 1 }, gisements: [{ numero: 1, x: 60, y: 62, reste: 120, resteInitial: 200, rayon: 4 }],
    epingles: [{ numero: 3, x: 62, y: 62, t0: 100 }, { numero: 5, x: 60, y: 62, t0: 160 }], s1: { ordres: [ordre({ 1: 1, 2: 1, 4: 200, 16: 100 }), ordre({})] } });
  const b = sur(vue), m = mot(b, /s'éteint dans/), O = b.scene.objectif, p = b.ecran(62, 62); assert.ok(Math.hypot(p[0] - O.x, p[1] - O.y) < O.r, `l'épingle est dans l'anneau : ${JSON.stringify([p, O.x, O.y, O.r])}`);
  const r = b.toucher([m.x, m.y]);
  assert.deepEqual([r.etat.feuille?.genre, r.etat.feuille?.numero, r.soumis.length], ['epingle', 3, 0]);
});
