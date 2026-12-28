// Lot T3-6, décision 267 (d) du J3 (cahier, § 0.149 ; docs/v2/s1/lot-t3-6.md) : la dernière minute, de la trame à l'écran. Le suivi (fin-stock.js) a ses essais dans fin-stock-267.test.mjs ; ici, l'Objectif, le
// toucher de sa ligne, et la feuille d'une colonie. Mutations : tools/sondes/mutations-t36.mjs (K).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as F from '../src/interface/lecteur-trame.js';
import { chercher, creerDocument, role, visible } from './aides/dom.mjs';
import { creerRessenti } from '../src/interface/ressenti.js';
import { creerHud, disposition, feuilleDe, modeleHud } from '../src/interface/hud.js';
import { carteFinLieuModele, creerEcranJ2 } from '../src/interface/ecran-j2.js';
import { LIEUX_CAMPAGNE } from '../src/jeu/campagne.js';
import { relever } from './aides/lexique.mjs';
import { casesBarre } from '../src/interface/ordres.js';
import { STYLE_DOIGT } from '../src/interface/feuille-doigt.js';
import { creerCamera, redimensionner } from '../src/interface/camera.js';
import { ecranDuLieu } from '../src/jeu/page.js';
import { lireLieu } from '../tools/automates/scriptes.mjs';
import { trameEveil, goutte } from './aides/eveil-trame.mjs';
import { banc, TOUT } from './aides/ordres-s2c1.mjs';

const CARMIN = lireLieu('carmin'), lieu = o => ecranDuLieu({ ...CARMIN, objectif: { type: 'stock', k: 1, quantite: 75, colonies: 60, a: 5400, ...o } }), LIEU = lieu({ ouvre: 4800 });
const G7 = { numero: 7, x: 20, y: 32, reste: 100, rayon: 2 }, G8 = { numero: 8, x: 46, y: 92, reste: 100, rayon: 2 }, net = t => (t ?? '').replace(/\u00a0/g, ' ');
/** Une vue de La moisson : le stock vrai de ce tic, celui que porte le champ 49 (au dernier pouls), les deux colonies et leurs crans. */
function vue(tic, stock, n, { crans = [1, 1], pouls = stock, type = F.OBJECTIFS.stock } = {}) {
  const v = F.creerLecteur().lire(trameEveil({ corps: goutte(52, 52), epingles: [], tic, gisements: [G7, G8], j3: { retenue: n.map((p, k) => [crans[k], 4, p, 80, -1, 3]) } }));
  v.objectifActe.fill(0); v.objectifActe[F.OA_TYPE] = type; v.objectifActe[F.OA_SEUIL] = 75; v.objectifActe[F.OA_FIN] = 5400; v.objectifActe[F.OA_PROGRES] = Math.min(999, Math.round(500 * Math.min(1, stock / 75) + 500 * Math.min(1, Math.min(...n) / 60)));
  v.budget[F.BP_STOCK_P] = pouls; return v;
}
/** L'écran après ces vues, comme la page : le ressenti les lit toutes, le bandeau se redessine à chacune ; `boutons` : ce que ses touchers demandent. */
function ecran(vues, { lieuEcran = LIEU, taille = [1400, 966], etat = {} } = {}) {
  const document = creerDocument(), boutons = [], hud = creerHud({ document, racine: document.body, controle: { bouton: (...n) => { boutons.push(n); return true; } } }), d = hud.disposer(...taille, { j2: true, u1: true, portraitU1: true });
  const camera = creerCamera({ largeur: 114, hauteur: 114, j2: true }), r = creerRessenti(lieuEcran), sortie = {}; redimensionner(camera, ...taille); let m = null;
  for (const v of vues) { r.trame(v); m = modeleHud({ vue: v, etat, camera, disposition: d, notions: ['appel', 'retenue'], lieuEcran, venues: r.modele.venues, fin: r.modele.fin }, sortie); hud.image(m); }
  return { m, p: m.bandeau.panneau, r: n => role(document.body, n), boutons, fin: r.modele.fin, document, hud, camera, vue: vues.at(-1) };
}

test('267 (d) : la page donne à l\'écran l\'heure où la dernière minute s\'ouvre, et rien à un lieu qui n\'en a pas', () => {
  assert.equal(LIEU.objectif.ouvre, 4800); assert.equal('ouvre' in lieu({}).objectif, false);
});

test('267 (d) : avant 1:00, l\'Objectif dit ce qui manque au stock, et quand il est jugé ; dès 1:00, sa ligne remplace l\'étape et le temps', () => {
  const a = ecran([vue(4000, 67.2, [80, 81])]); assert.deepEqual([net(a.p.but), net(a.p.etape), a.p.conseil ?? ''], ['Stocke 75 P', 'Manque 8 P', '']); assert.match(net(a.p.temps), /2:20/);
  // (décision 276 c : « dès 1:00 » se lisait de deux façons, et le reste se compte ; forme d'avant : « Jugé dès 1:00 »)
  assert.equal(net(ecran([vue(4000, 76, [80, 81])]).p.etape), 'Jugé dans 1:20'); assert.equal(net(ecran([vue(4000, 76, [80, 81])], { lieuEcran: lieu({}) }).p.etape), 'Stock tenu', 'sans dernière minute, la phrase d\'avant'); const g = vue(4800, 76, [80, 81]); g.objectifActe[F.OA_PROGRES] = 1000; const q = ecran([g]).p; assert.deepEqual([net(q.etape), q.conseil, q.progres], ['Stock tenu', '', 1000], 'gagné : plus rien à attendre, plus rien qui manque');
  const b = ecran([vue(4000, 67.2, [80, 81]), vue(4800, 67.2, [80, 81])]); assert.deepEqual([net(b.p.conseil), net(b.p.etape), b.p.temps], ['Encore 1:00 : il te manque 8 P. Presse [Piller].', 'Dernière minute', '']);
  assert.ok(visible(b.r('objectif-conseil'))); assert.equal(net(b.r('objectif-conseil').textContent), 'Encore 1:00 : il te manque 8 P. Presse [Piller].'); assert.ok(!visible(b.r('objectif-temps')));
  assert.equal(net(ecran([vue(5000, 70, [80, 57.5])]).p.conseil), 'Encore 0:40 : il te manque 5 P, et ta colonie du bas a 57 P, il lui en faut plus de 60.');
});

test('267 (d) : dans la dernière minute, la barre suit le stock de la seconde, pas celui du dernier pouls : elle dit ce que dit la ligne', () => {
  assert.equal(ecran([vue(5000, 69, [80, 81], { pouls: 54 })]).p.progres, 920); assert.equal(ecran([vue(4000, 69, [80, 81], { pouls: 54 })]).p.progres, 720);
});

test('267 (d) : toucher la ligne demande la feuille de la colonie qui compte ; le conseil du dédale mène toujours à la Garde', () => {
  const e = ecran([vue(4800, 67.2, [80, 85])]), c = e.r('objectif-conseil'); let monte = true; c.declencher('click', { stopPropagation: () => { monte = false; } }); assert.deepEqual([e.boutons, monte], [[['conseilColonie', 8]], false]);
  const bas = ecran([vue(4800, 67.2, [57, 85])]); bas.r('objectif-conseil').declencher('click', {}); assert.deepEqual(bas.boutons, [['conseilColonie', 7]]);
  assert.equal(e.p.colonie, 8);
});

test('267 (d) : la feuille s\'ouvre sur cette colonie, du même toucher si un aperçu était là ; déjà ouverte, elle le reste ; une colonie inconnue n\'ouvre rien', () => {
  const monde = { gisements: [{ ...G7, x: 40, y: 40 }, { ...G8, x: 62, y: 62 }], j3: { retenue: [[1, 4, 80, 80, -1, 3], [1, 4, 85, 80, -1, 3]] } }, b = banc({ notions: [...TOUT, 'retenue'], monde }); b.trame();
  const f = () => { const q = b.ctl.etat().feuille; return q && [q.genre, q.numero]; };
  assert.equal(b.ctl.bouton('conseilColonie', 8), true); assert.deepEqual(f(), ['gisement', 8]); assert.equal(b.ctl.bouton('conseilColonie', 8), true); assert.deepEqual(f(), ['gisement', 8], 'elle ne se referme pas');
  assert.equal(b.ctl.bouton('piller'), true); assert.deepEqual(b.soumis.at(-1), { type: 'retenue', gisement: 8, cran: 2 }); b.ctl.bouton('conseilColonie', 8); assert.equal(b.ctl.etat().feuille.cranChoisi, 2, 'et garde le cran qui vient d\'être pressé'); assert.equal(b.ctl.bouton('conseilColonie', 7), true); assert.deepEqual(f(), ['gisement', 7]);
  assert.equal(b.ctl.bouton('conseilColonie', 5), false); assert.deepEqual(f(), ['gisement', 7]);
  const g = banc({ notions: [...TOUT, 'retenue'], monde }); g.trame(); g.ordre('coeur'); g.clic([60, 52]); assert.ok(g.ctl.etat().fantome, 'un aperçu est là'); g.ctl.bouton('conseilColonie', 7); assert.deepEqual([g.ctl.etat().fantome, g.ctl.etat().feuille?.numero], [null, 7]);
});

test('267 (d) : sous [Piller], la feuille de l\'une ou l\'autre colonie dit la plus basse des deux, et quand elle passera sous 60 P', () => {
  const vues = [0, 1, 2, 3].map(k => vue(3000 + 10 * k, 70, [90, 80 - 2 * k], { crans: [2, 1] })), dit = numero => ecran(vues, { etat: { feuille: { genre: 'gisement', numero } } }).m.feuille.vu.map(net);
  // (vu à 390 × 844 : au téléphone, seule la première ligne est au-dessus des boutons ; en troisième, celle-ci ne se voyait pas)
  for (const n of [7, 8]) { assert.equal(dit(n)[0], 'Ta colonie du bas : 74 P, sous 60 P dans 7 s.'); assert.match(dit(n)[1], /^Gisement de P · reste/); assert.equal(dit(n).length, 3); }
  const rien = ecran([vue(3000, 70, [90, 80])], { etat: { feuille: { genre: 'gisement', numero: 7 } } }).m.feuille.vu; assert.equal(rien.length, 2, 'sans [Piller], rien de plus');
  assert.equal(feuilleDe(vue(3000, 70, [90, 80], { crans: [2, 2] }), { genre: 'gisement', numero: 7 }, { notions: ['retenue'] }).vu.length, 2, 'sans le suivi, la feuille d\'avant');
});

// ---------------------------------------------------------------- la carte de fin (267 b : « la carte dit laquelle des deux manquait et de combien »)
const carte = (cause, stock, o = {}) => carteFinLieuModele({ rang: LIEUX_CAMPAGNE.indexOf('carmin'), cause, tic: 5400, pic: 300, stockP: 41.2, stock, ...o }).lignes.slice(3).map(net), fini = (...a) => ecran([vue(5390, 60, [80, 81]), vue(5400, ...a)]).fin;

test('267 (b) : perdue à 0:00, la carte dit laquelle des deux manquait, et de combien, à l\'instant du jugement ; les deux, si les deux manquaient', () => {
  assert.equal(carte('stockInsuffisant', fini(67.2, [80, 81]))[0], 'À 0:00, il te manquait 8 P.'); assert.equal(carte('colonieSousSeuil', fini(78, [80, 57.4]))[0], 'À 0:00, ta colonie du bas avait 57 P, il lui en fallait plus de 60.');
  assert.equal(carte('stockInsuffisant', fini(70, [59.9, 81]))[0], 'À 0:00, il te manquait 5 P, et ta colonie de gauche avait 59 P, il lui en fallait plus de 60.');
  assert.deepEqual(relever(carte('stockInsuffisant', fini(70, [59.9, 81])).join(' ')), []);
});

test('267 (b) : le stock du dernier pouls, d\'un autre nombre, ne s\'écrit plus à côté ; ni sur une victoire, qui l\'a dépassé ; une partie perdue avant l\'heure le garde', () => {
  for (const cause of ['objectif', 'stockInsuffisant', 'colonieSousSeuil']) assert.ok(!carte(cause, fini(67.2, [80, 81])).some(l => /P stocké/.test(l)), cause);
  assert.ok(carte('plusDeCellule', ecran([vue(3000, 41.5, [80, 81])]).fin).includes(`P stocké 41 sur ${CARMIN.objectif.quantite} à la fin.`));
  assert.match(readFileSync(new URL('../src/jeu/principal.js', import.meta.url), 'utf8'), /ecranJ2\.fin\(\{ \.\.\.carte, .*stock: ressenti\.modele\.fin/, 'la page le passe à la carte');
  // (sans le suivi, la phrase du lieu, sans nombre : une partie reprise à sa carte)
  assert.match(carte('stockInsuffisant', null)[0], /^À 0:00, tu avais moins de \d+ P en stock\.$/); assert.match(carte('colonieSousSeuil', null)[0], /^À 0:00, une colonie/);
});

// (vu à 390 × 844 : une seconde après [Piller], la ligne passait à deux lignes à côté de la pause, la fiche montait, et les trois boutons changeaient de rangée sous le doigt)
test('267 (d) : au téléphone, le haut de la fiche d\'une colonie garde ses deux lignes, que la ligne soit là ou non : presser [Piller] ne déplace aucun bouton ; ailleurs, rien ne change', () => {
  const haut = (v, o = {}, numero = 7) => { const e = ecran([v], { taille: [390, 844], etat: { feuille: { genre: 'gisement', numero } }, ...o }), page = creerEcranJ2({ document: e.document, hud: e.hud.racine, controle: { bouton: () => true, etat: () => ({}) } }); page.disposer(390, 844, { j2: true, u1: true, portraitU1: true, barre: casesBarre(['appel', 'cran', 'poussee', 'rendre', 'coupe', 'morsure', 'traiter']) }); page.image(e.m, e.vue, e.camera, { jalons: [] }, {}); return e.r('fiche-titre'); };
  const rien = haut(vue(3000, 70, [90, 80])), la = haut(vue(3000, 70, [90, 80], { crans: [2, 1] })); assert.match(net(rien.textContent), /^Gisement de P/); assert.match(net(la.textContent), /^La plus basse/);
  assert.deepEqual([rien.getAttribute('data-haut'), la.getAttribute('data-haut')], ['2', '2']); assert.equal(haut(vue(3000, 70, [90, 80]), { lieuEcran: lieu({}) }).getAttribute('data-haut'), '1');
  assert.match(STYLE_DOIGT, /\.fiche-titre\[data-haut="2"\] \{ min-height: calc\(34px \* var\(--e, 1\)\); \}/);
});

// (vu à l'écran : « Pillersans plafondaucun équilibre : pour presser, un toucher bref. »)
test('267 (d) : tenir [Piller] du doigt le lit, avec ce qu\'il fait, en mots séparés ; il ne le presse pas', () => {
  const e = ecran([vue(4800, 67.2, [80, 85])], { etat: { feuille: { genre: 'gisement', numero: 7 } } }), page = creerEcranJ2({ document: e.document, hud: e.hud.racine, controle: { bouton: () => true, etat: () => ({}) } }); page.disposer(1400, 966, { j2: true, u1: true });
  page.image(e.m, e.vue, e.camera, {}); const dits = chercher(e.document.body, b => /^(cueillir|recolter|piller)$/.test(b.getAttribute?.('data-nom') ?? '')).map(b => net(b.lireHud));
  assert.deepEqual(dits, ['Cueillir : ≤ 2 P par pouls, aucun équilibre. Pour choisir, un toucher bref.', 'Récolter : ≤ 4 P par pouls, aucun équilibre. Pour choisir, un toucher bref.', 'Piller : sans plafond, aucun équilibre. Pour choisir, un toucher bref.']);
});
