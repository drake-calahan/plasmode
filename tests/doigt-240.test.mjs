// Décisions 240 (c) et 245 (c) du J3 (cahier, § 0.122 et § 0.127), lot T2b-17 : le doigt. Ce que le contrôle fait d'un toucher, d'un glissement, d'un appui long.
// Les défauts viennent d'un joueur au doigt (390 × 844) et du banc tools/sondes/doigt-236.mjs. Mutations : tools/sondes/mutations-t2b17.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as F from '../src/interface/lecteur-trame.js';
import { VERROU_REGLAGE } from '../src/interface/controle.js';
import { RAYON_COEUR_GONFLE, RAYON_EPINGLE, TETE_EPINGLE, loupeOuverte } from '../src/interface/selection.js';
import { VERROU_REGLAGE as REGLE_VERROU } from '../src/logique/parametres.js';
import { scene } from '../src/interface/lentilles.js';
import { creerHud, modeleHud, panneauPouls } from '../src/interface/hud.js';
import { creerEcranJ2 } from '../src/interface/ecran-j2.js';
import { casesBarre } from '../src/interface/ordres.js';
import { refusCoupe, surLaLame, traitALaPortee } from '../src/interface/offre.js';
import { parade } from '../src/interface/parer.js';
import { banc, resume, TOUT, CORPS, AZUR as ELLE } from './aides/ordres-s2c1.mjs';
import { codeAzur } from './aides/gestes-s1.mjs';
import { bancBras, HAUT } from './aides/relier-s2c3.mjs';
import { creerDocument, chercher, visible } from './aides/dom.mjs';
import { goutte, segment } from './aides/eveil-trame.mjs';
import { relever, decrireManques } from './aides/lexique.mjs';

const AZUR = 2, COEUR_ICI = [52, 52], R = F.RAISONS, net = t => (t ?? '').replaceAll('\u00a0', ' ').replaceAll('’', '\'');
const conforme = t => { const q = relever(t); assert.deepEqual(q, [], decrireManques(t, q)); assert.doesNotMatch(t, /—|–/); };
const doigt = (o = {}) => banc({ genre: 'doigt', largeur: 390, hauteur: 844, ...o });

// ---------------------------------------------------------------- les feuilles et la vue

test('245 (c) : la case du revenu ouvre son panneau, et le referme ; d\'une autre feuille, elle l\'ouvre', () => {
  const b = doigt(); b.ctl.bouton('bilan'); assert.equal(b.etat().feuille?.genre, 'bilan');
  b.ctl.bouton('bilan'); assert.equal(b.etat().feuille, null, 'retouchée, elle ferme');
  b.ctl.bouton('pouls'); b.ctl.bouton('bilan'); assert.equal(b.etat().feuille?.genre, 'bilan'); b.ctl.bouton('bilan'); assert.equal(b.etat().feuille, null);
});

test('245 (c) : glisser la vue, une feuille ouverte : la feuille se ferme et la vue suit le doigt, du même geste', () => {
  // au doigt, deux doigts font glisser la vue ; un aperçu ouvert, lui, garde son geste : le glissement le ferme et ne bouge rien
  const pousser = b => {
    const p = (phase, id, x, y) => b.ctl.gestes.pointeur({ phase, id, x, y, t: 5000 + 30 * p.n++, genre: 'doigt', bouton: 0 }); p.n = 0;
    p('bas', 1, 150, 400); p('bas', 2, 220, 400); for (let k = 1; k <= 6; k++) { p('bouge', 1, 150 + 10 * k, 400 + 5 * k); p('bouge', 2, 220 + 10 * k, 400 + 5 * k); } p('haut', 1, 210, 430); p('haut', 2, 280, 430);
    return [b.camera.cx, b.camera.cy];
  };
  const zoom = o => { const b = doigt(o); b.ctl.bouton('plus'); b.ctl.bouton('plus'); b.attendre(1000); return b; };
  const libre = zoom(), avant = [libre.camera.cx, libre.camera.cy], apres = pousser(libre); assert.ok(Math.hypot(apres[0] - avant[0], apres[1] - avant[1]) > 3, `le témoin bouge : ${avant} → ${apres}`);
  for (const nom of ['bilan', 'pouls']) { const b = zoom(); b.ctl.bouton(nom); assert.ok(b.etat().feuille); assert.deepEqual(pousser(b), apres, nom); assert.equal(b.etat().feuille, null, nom); }
});

// ---------------------------------------------------------------- la loupe
// Relevé avant (tools/sondes/loupe-240.mjs, 60 parties, 8 px d'erreur) : à 390 la tête d'une épingle à lui répondait du premier coup 61 fois sur cent, son cœur 29 ; le premier choix de la loupe était
// presque toujours le bon. Elle ne reste que là où deux choses proches donnent des ordres différents.

const E390 = 3.69, dans = (...candidats) => ({ candidats }), ep = (numero, bord, x = 60, y = 40) => ({ genre: 'epingle', numero, x, y, bord, distance: bord + RAYON_EPINGLE });
const COEUR = d => ({ genre: 'coeur', rang: 0, distance: d + RAYON_COEUR_GONFLE * E390 }), SIENNE = d => ({ genre: 'epingleRivale', org: 2, rang: 0, distance: d + RAYON_EPINGLE }), PUCE = puce => ({ genre: 'structure', numero: 7, distance: 0, puce }), ELLE_LA = { genre: 'rivale', org: 2, distance: 0 };
test('240 (c) : la loupe ne s\'ouvre que si ce qui est sous le doigt donne des ordres différents : son cœur et la goutte d\'une épingle s\'ouvrent du premier coup', () => {
  const ouvre = (...c) => loupeOuverte(dans(...c), E390);
  assert.equal(ouvre(COEUR(0), PUCE(0)), false, 'son cœur ouvre sa feuille, son corps est en puce'); assert.equal(ouvre(COEUR(9), PUCE(40), ELLE_LA), false, 'à côté de lui, sans puce près du doigt, lui aussi');
  // à côté de son cœur, la puce d'une structure plus près du doigt, ou presque aussi près : la loupe demande
  for (const [bord, puce, oui] of [[2, 1, true], [2, 2, false], [4, 3.9, true], [4, 4, false], [5, 12.9, true], [5, 13, false]]) assert.equal(ouvre(COEUR(bord), PUCE(puce)), oui, `${bord} px de son cœur, ${puce} px de la puce`);
  // sur la goutte de son épingle, à quatre pixels près : son corps, sa structure ou le corps d'en face ne font pas hésiter ; à côté d'elle, oui
  for (const q of [PUCE(0), ELLE_LA]) { for (const bord of [0, 4]) assert.equal(ouvre(ep(3, bord), q), false, `${q.genre} ${bord}`); for (const bord of [4.5, 13]) assert.equal(ouvre(ep(3, bord), q), true, `${q.genre} ${bord}`); }
  // deux épingles : la même case, une seule réponse, l'autre en puce ; deux cases, l'ordre partirait ailleurs, la loupe demande
  assert.equal(ouvre(ep(3, 0), ep(5, 0)), false); assert.equal(ouvre(ep(3, 0), ep(5, 0, 63, 40)), true); assert.equal(ouvre(ep(3, 0), ep(5, 0), PUCE(0)), false);
  // l'épingle d'une rivale ou son cœur à lui, presque aussi près : la loupe ; bien plus loin : non
  for (const q of [COEUR, SIENNE]) { assert.equal(ouvre(ep(3, 0), q(7)), true, q(0).genre); assert.equal(ouvre(ep(3, 0), q(8)), false, q(0).genre); assert.equal(ouvre(ep(3, 3), q(10)), true, q(0).genre); }
  // le reste ne change pas : deux structures, l'épingle d'une rivale sur un corps, et rien à partir de huit pixels la case
  assert.equal(ouvre(PUCE(0), { ...PUCE(9), numero: 9 }), true); assert.equal(ouvre(SIENNE(0), ELLE_LA), true); assert.equal(ouvre(ELLE_LA, PUCE(0)), false); assert.equal(ouvre(ep(3, 0)), false); assert.equal(loupeOuverte(dans(ep(3, 13), PUCE(0)), 8), false); assert.equal(loupeOuverte({ candidats: [] }, E390), false);
});
test('240 (c), 245 (c) : au doigt, à 390, son cœur ouvre sa feuille du premier toucher, sa structure en puce ; une épingle posée sur son corps aussi, tête ou case ; huit pixels à côté du cœur, encore', () => {
  const pose = { epingles: [{ numero: 3, x: 60, y: 52, t0: 100 }] }, juste = b => { assert.equal(b.etat().loupe, null); return b.etat().feuille; };
  for (const [dx, dy] of [[0, 0], [8, 0], [0, -8], [-6, 5]]) { const b = doigt({ monde: pose }), q = b.ecran(COEUR_ICI); b.clicEn({ x: q.x + dx, y: q.y + dy }); const f = juste(b); assert.equal(f?.genre, 'coeur', `${dx}, ${dy}`); }
  for (const haut of [0, TETE_EPINGLE]) { const b = doigt({ monde: pose }), q = b.ecran([60, 52]); b.clicEn({ x: q.x, y: q.y - haut }); const f = juste(b); assert.deepEqual([f?.genre, f?.numero], ['epingle', 3], `${haut}`); assert.ok(f.puces.some(p => p.genre === 'structure'), 'le bras reste en puce'); }
});

// ---------------------------------------------------------------- les réglages

// le tableau de bord : les trois réglages et la fin de verrou la plus lointaine (trame.js) ; un banc dont le panneau Pouls est ouvert
const tableau = ({ cran = 1, curiosite = 1, garde = 0.6, verrou = -1 } = {}) => { const t = new Array(F.TB_LARGEUR).fill(0); t[F.TB_CRAN] = cran; t[F.TB_CURIOSITE] = curiosite; t[F.TB_PHI_COEUR] = garde; t[F.TB_VERROU] = verrou; return { j2: { ...codeAzur(CORPS.length, ELLE.length), tableauBord: [t] } }; };
const pouls = o => { const b = doigt({ monde: tableau(o) }); b.ctl.bouton('pouls'); return b; };
const cran = (b, v, p = 'cran') => b.ctl.bouton('cran', p, v), arret = b => { b.ctl.bouton('pause'); assert.equal(b.etat().pause, true); return b; };
const panneau = b => panneauPouls(b.vue, TOUT, b.etat().reglages, b.etat().verrous, b.etat().reglagesTenus);
test('245 (c) : un choix fait à l\'arrêt se reprend avant de partir : rien ne part à l\'arrêt, le dernier choix part à la reprise, et revenir au réglage d\'avant n\'envoie rien', () => {
  const b = arret(pouls()); assert.equal(cran(b, 2), true); assert.equal(cran(b, 4), true, 'il change d\'avis');
  assert.deepEqual(b.soumis, []); assert.deepEqual(b.etat().reglages, { cran: 4 }); assert.equal(b.etat().refus, null);
  const etat = net(panneau(b).rangees[0].etat); assert.equal(etat, 'Fort · part à la reprise'); conforme(etat); assert.equal(panneau(b).rangees[0].crans.find(c => c.courant).effet, 'part à la reprise');
  b.ctl.bouton('pause'); assert.deepEqual(b.soumis, [{ type: 'regler', parametre: 'cran', valeur: 4 }], 'à la reprise, une seule commande');
  assert.equal(net(panneau(b).rangees[0].etat), 'Fort en cours · au prochain pouls');
  assert.equal(cran(b, 1), false, 'parti, il ne se reprend plus'); assert.equal(b.etat().refus?.raison, R.verrou);
  // chaque façon de repartir, une seule fois ; deux réglages, deux commandes
  for (const reprise of [c => c.ctl.bouton('vitesse'), c => c.ctl.bouton('pause'), c => c.trame(tableau())]) { const c = arret(pouls()); cran(c, 2); cran(c, 2, 'curiosite'); reprise(c); assert.deepEqual(c.soumis.map(x => [x.parametre, x.valeur]), [['cran', 2], ['curiosite', 2]], String(reprise)); c.trame(tableau()); assert.equal(c.soumis.length, 2); }
  // revenir au réglage que la trame tient : rien ne part, et rien ne se verrouille
  const d = arret(pouls()); cran(d, 4); cran(d, 1); assert.equal(d.etat().reglages, null); d.ctl.bouton('pause'); assert.deepEqual(d.soumis, []);
  // sous son verrou, à l'arrêt aussi, il se refuse dès le toucher ; en marche, il part tout de suite, comme avant
  const v = pouls(); cran(v, 2); v.trame(tableau({ cran: 2, verrou: 602 })); arret(v); assert.equal(cran(v, 4), false); assert.equal(v.soumis.length, 1);
  const e = pouls(); cran(e, 4); assert.equal(e.soumis.length, 1);
});

test('245 (c) : la fin du verrou est écrite là où l\'écran l\'annonce : dans le refus, en secondes, les mêmes qu\'au panneau, et elles baissent', () => {
  // (forme d'avant : « Réglage verrouillé : attends la fin du verrou, écrite au panneau Pouls. », et le panneau n'en disait rien tant que la trame n'avait pas pris le choix)
  const b = pouls(); cran(b, 4); assert.equal(cran(b, 1), false); assert.equal(net(b.ligne()), 'Réglage verrouillé : encore 30 s.'); conforme(net(b.ligne()));
  b.trame(tableau({ cran: 4, verrou: b.vue.tic + 301 })); const fin = b.vue.tableauBord[F.TB_VERROU];
  for (let k = 0; k < 40; k++) b.trame(tableau({ cran: 4, verrou: fin }));
  assert.equal(cran(b, 2), false); const reste = Math.ceil((fin - b.vue.tic) / 10); assert.equal(net(b.ligne()), `Réglage verrouillé : encore ${reste} s.`); assert.equal(net(panneau(b).rangees[0].verrou), `verrouillé · ${reste} s`);
  for (let k = 0; k < 20; k++) b.trame(tableau({ cran: 4, verrou: fin })); assert.equal(net(b.ligne()), `Réglage verrouillé : encore ${reste - 2} s.`);
  // refusé tout près de la fin, le mot s'en va avec le verrou, pas après lui
  while (b.vue.tic < fin - 30) b.trame(tableau({ cran: 4, verrou: fin })); assert.equal(cran(b, 1), false); assert.equal(net(b.ligne()), 'Réglage verrouillé : encore 3 s.'); while (b.vue.tic < fin) b.trame(tableau({ cran: 4, verrou: fin })); assert.equal(b.ligne(), null, 'le verrou fini, il n\'y a plus rien à attendre');
});

// ---------------------------------------------------------------- la Lame et Relier

const P = [66, 52], MOI = [...goutte(52, 52), ...segment(55, 52, 64, 52)], BRAS = [[66, 50], [66, 54], ...segment(66, 52, 84, 52)].map(([x, y]) => [x, y, AZUR]), SEUL = { budget: [0, 0, 0, 0, 0, 0, 0, 3] };   // (un lieu à `pousseChoisie` : la zone de la trame porte PL_TRAIT)
const EN_TRAVERS = (x, y) => (x === 66 && y >= 49 && y <= 55 ? F.PL_TRAIT | F.PL_BOUT : 0);   // la Lame porte tout au long de cette colonne
const ciseaux = (s1 = {}, elle = BRAS) => { const b = doigt({ monde: { corps: MOI, etrangers: elle, epingles: [], structures: [], jetons: { libres: 2 }, j2: { ...codeAzur(MOI.length, elle.length), intentionsAutres: [[AZUR, F.GENRES_INTENTION.coupeEtrangere, ...P, -F.JOUEUR, 460]] }, s1: { ...SEUL, ...s1 } } }); b.vue.revele.fill(1); b.ordre('lame'); return b; };
test('240 (c) : à la Lame, un trait tracé à travers les ciseaux pare, dans un sens comme dans l\'autre : si son cœur l\'arrête d\'un bout, la coupe part de l\'autre, et le trait sous le doigt le montre', () => {
  const b0 = ciseaux(), p = parade(b0.vue, AZUR, ...P); assert.equal(p.raison, 0);
  for (const s1 of [{}, { porteeLame: EN_TRAVERS, vivres: [66, 54, 200, 3, 0, 0] }, { porteeLame: EN_TRAVERS, vivres: [66, 50, 200, 3, 0, 0] }]) for (const [de, a] of [[[66, 48], [66, 56]], [[66, 56], [66, 48]]]) {
    const b = ciseaux(s1); b.glisser(de, a); const c = b.etat().fantome ?? b.soumis[0]; assert.ok(c, JSON.stringify([s1, de, b.etat().refus, b.etat().message]));
    const court = traitALaPortee(b.vue, c); assert.ok(c.cible === AZUR && surLaLame(court, ...P)); assert.equal(refusCoupe(b.vue, c, ...P), 0, 'son cœur ne l\'arrête pas avant les ciseaux');
    const envers = s1.vivres !== undefined && (s1.vivres[1] - P[1]) * (de[1] - P[1]) > 0; assert.deepEqual([c.y0, c.y1], envers ? [a[1], de[1]] : [de[1], a[1]], envers ? 'elle part de l\'autre bout' : 'elle part du doigt');
    // sous le doigt, la part que la Lame prendra, dans le sens du doigt
    const q = ciseaux(s1), p0 = q.ecran(de), p1 = q.ecran(a); q.p('bas', p0); for (let k = 1; k <= 6; k++) q.p('bouge', { x: p0.x + (p1.x - p0.x) * k / 6, y: p0.y + (p1.y - p0.y) * k / 6 }); const r = q.etat().ruban, t = traitALaPortee(q.vue, c), D = t.de ?? 0, B = t.a ?? 1;
    assert.equal(r.valide, true); for (const [vu, veut] of [[r.de, envers ? 1 - B : D], [r.a, envers ? 1 - D : B]]) assert.ok(Math.abs(vu - veut) < 1e-9, JSON.stringify([r, t]));
  }
  // un trait à côté des ciseaux n'est pas une parade : la Lame part du doigt, et son cœur l'arrête, l'écran le dit
  const la = (x, y) => (x === 74 && y >= 49 && y <= 55 ? F.PL_TRAIT | F.PL_BOUT : 0), loin = ciseaux({ porteeLame: la, vivres: [74, 50, 200, 3, 0, 0] }, [...BRAS, [74, 50, AZUR]]); loin.glisser([74, 48], [74, 56]); assert.deepEqual([loin.etat().fantome, loin.soumis.length, loin.etat().refus?.raison], [null, 0, R.coeur]);
});

const toile = b => scene(b.vue, b.etat(), b.camera, { mesurer: t => 7 * t.length, sortie: {} });
test('240 (c) : un Relier refusé montre les deux bras touchés, « 1 » et « 2 » ; le sol touché n\'en a qu\'un', () => {
  for (const genre of ['doigt', 'souris']) {
    const b = bancBras({ genre }); b.ordre('relier'); b.clic(HAUT); b.clic([66, 45]); assert.equal(b.soumis.length, 0); assert.notEqual(b.ligne(), null, 'il dit pourquoi');
    const J = toile(b).ordres.jalons; assert.deepEqual(J.map(j => [j.rang, j.genre]), [[1, 'pose'], [2, 'refuse']], genre); const q = b.ecran([66, 45]); assert.ok(Math.hypot(J[1].x - q.x, J[1].y - q.y) <= 1, `${J[1].x},${J[1].y} ; ${q.x},${q.y}`);
    const s = bancBras({ genre }); s.ordre('relier'); s.clic(HAUT); s.clic([30, 30]); assert.deepEqual(toile(s).ordres.jalons.map(j => [j.rang, j.genre]), [[1, 'pose']]);
  }
});
test('245 (c) : la durée du verrou que l\'écran compte est celle de la règle', () => { assert.equal(VERROU_REGLAGE, REGLE_VERROU); });

// ---------------------------------------------------------------- l'appui long sur un bouton

// une page réduite, son vrai contrôle : `presse(b, ms)` pose un doigt sur le bouton, le lève après `ms`, et le navigateur envoie le clic
function page(notions = TOUT, [l, h] = [390, 844]) {
  const b = doigt({ notions, monde: tableau() }), document = creerDocument(), hud = creerHud({ document, racine: document.body, controle: b.ctl }), ecran = creerEcranJ2({ document, hud: hud.racine, controle: b.ctl });
  const o = { j2: true, u1: true, barre: casesBarre(notions) }; hud.disposer(l, h, o); const d = ecran.disposer(l, h, { ...o, rang: 1 }); let t = 50000;
  const p = { b, image() { const m = modeleHud({ vue: b.vue, etat: b.etat(), camera: b.camera, disposition: d, notions }); hud.image(m); ecran.image(m, b.vue, b.camera, b.etat(), {}); return p; },
    boutons: () => chercher(document.body, e => e.tagName?.toLowerCase() === 'button' && visible(e)), un: f => p.boutons().find(f),
    presse(e, ms, pointerType = 'touch') { e.declencher('pointerdown', { pointerType, timeStamp: t }); for (let k = 0; k < ms; k += 50) b.ctl.image(t + k, 0.05); t += ms; e.declencher('pointerup', { pointerType, timeStamp: t }); e.declencher('click', { timeStamp: t, detail: 1 }); t += 300; return p; } };
  return p.image();
}
test('245 (c) : l\'appui long sur un bouton lit ce qu\'il fait et ne le presse jamais ; un toucher bref, la souris, le clavier le pressent', () => {
  const p = page(); p.b.ctl.bouton('pouls'); p.image(); const fort = () => p.un(e => e.getAttribute('data-parametre') === 'cran' && e.getAttribute('data-valeur') === '4');
  p.presse(fort(), 700); assert.deepEqual(p.b.soumis, []); assert.equal(p.b.etat().reglages, null); assert.equal(net(p.b.ligne()), 'Fort : plus de chemins, cher. Pour choisir, un toucher bref.'); conforme(net(p.b.ligne()));
  p.image().presse(fort(), 120); assert.deepEqual(p.b.soumis.map(c => c.valeur), [4], 'le toucher bref d\'après choisit');
  const k = page(); k.b.ctl.bouton('pouls'); k.image().presse(k.un(e => e.getAttribute('data-parametre') === 'cran' && e.getAttribute('data-valeur') === '4'), 700); k.un(e => e.getAttribute('data-parametre') === 'cran' && e.getAttribute('data-valeur') === '4').declencher('click'); assert.equal(k.b.soumis.length, 1, 'une lecture ne tait qu\'un clic : Entrée, ensuite, choisit');
  const s = page(); s.b.ctl.bouton('pouls'); s.image().presse(s.un(e => e.getAttribute('data-valeur') === '4' && e.getAttribute('data-parametre') === 'cran'), 700, 'mouse'); assert.equal(s.b.soumis.length, 1, 'la souris n\'a pas d\'appui long');
  const c = page(); c.b.ctl.bouton('pouls'); c.image().un(e => e.getAttribute('data-valeur') === '4' && e.getAttribute('data-parametre') === 'cran').declencher('click'); assert.equal(c.b.soumis.length, 1, 'Entrée non plus');
  // sans image entre l'appui et le lever, il lit aussi
  const v = page(); v.b.ctl.bouton('pouls'); v.image(); const f = v.un(e => e.getAttribute('data-valeur') === '4' && e.getAttribute('data-parametre') === 'cran'); f.declencher('pointerdown', { pointerType: 'touch', timeStamp: 90000 }); f.declencher('pointerup', { pointerType: 'touch', timeStamp: 90900 }); f.declencher('click', {}); assert.equal(v.b.soumis.length, 0); assert.match(net(v.b.ligne()), /^Fort : /);
});
test('245 (c) : chaque bouton de l\'écran se lit ainsi : la case d\'un ordre dit son geste sans l\'armer, les autres disent leur nom', () => {
  const p = page(), avant = resume(p.b), cases = p.boutons().filter(e => e.getAttribute('data-ordre')); assert.ok(cases.length >= 6, String(cases.length));
  for (const e of cases) { p.presse(e, 700); assert.equal(resume(p.b), avant, e.getAttribute('data-ordre')); const l = net(p.b.ligne()); assert.ok(l.length >= 20 && l.length <= 100, l); assert.doesNotMatch(l, /pour presser/, 'elle dit son geste'); conforme(l); }
  const autres = p.boutons().filter(e => !e.getAttribute('data-ordre')); assert.ok(autres.length >= 4);
  for (const e of autres) { const v = JSON.stringify([p.b.etat().feuille, p.b.etat().vitesse, p.b.etat().lentille, p.b.etat().palier, p.b.soumis.length]); p.presse(e, 700); assert.equal(JSON.stringify([p.b.etat().feuille, p.b.etat().vitesse, p.b.etat().lentille, p.b.etat().palier, p.b.soumis.length]), v, e.textContent); assert.ok((p.b.ligne() ?? '').length > 0, e.textContent); }
});
