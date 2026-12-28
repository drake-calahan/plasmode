// J3, lot T3-5 (décision 254 c, « le dédale dit vrai jusqu'au bout ») : deux joueurs neufs ont gagné le dédale, et l'écran leur a menti cinq fois.
//   (1) un Tenir qui prend le sucre du cœur se nomme, à l'Objectif, à la feuille du cœur et dans [Garde Forte], qui disait « ton cœur d'abord » pendant que le cœur s'arrêtait (sa règle : décision 259, tests/partage-t35.test.mjs) ;
//   (2) le conseil [Garde Forte] dit ce qu'il change, « 1 pas toutes les 3 s au moins, au lieu de 6 », ne se donne que si elle le promet, et se touche : il ouvre le panneau Pouls ; la feuille du cœur porte le bouton ;
//   (3) l'heure de sortie ne s'écrit plus : 6 min 10 pour 68 secondes ; aucune formule n'est juste neuf fois sur dix sur la partie d'un joueur ;
//   (4) [Rétracter] dit où va le sucre, « 11 S reviennent dans ton corps », et la boucle que le bras rendu fermait n'est pas « rompue » : l'écran ne propose pas de la recoudre ;
//   (5) « Encore N pas » ne remonte pas sans dire de combien, trois pouls durant.
// Mutations qui doivent faire échouer ces essais : tools/sondes/mutations-t35.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as F from '../src/interface/lecteur-trame.js';
import { creerDocument, role, visible } from './aides/dom.mjs';
import { creerCamera, poserBoite, redimensionner } from '../src/interface/camera.js';
import { creerHud, disposition, feuilleDe, modeleHud, panneauPouls } from '../src/interface/hud.js';
import { creerSortie } from '../src/interface/reperes.js';
import { creerRessenti } from '../src/interface/ressenti.js';
import { cequiManque, creerCompteDedale } from '../src/interface/compte-dedale.js';
import { effetRetracter } from '../src/interface/textes/ordres.js';
import { carteFinLieuModele } from '../src/interface/ecran-j2.js';
import { rangLieu } from '../src/interface/textes/campagne.js';
import { REGLAGES } from '../src/logique/parametres.js';
import { trameEveil, goutte, segment } from './aides/eveil-trame.mjs';
import { codeAzur } from './aides/gestes-s1.mjs';
import { banc, TOUT } from './aides/ordres-s2c1.mjs';
import { relever, decrireManques } from './aides/lexique.mjs';
const A = await import('../src/interface/allure.js'), L = A.ALLURES;

const net = t => (t ?? '').replaceAll('\u00a0', ' ').replaceAll('’', '\''), conforme = t => { const m = relever(net(t)); assert.deepEqual(m, [], decrireManques(t, m)); };
const [FORTE, MOYENNE, FAIBLE] = REGLAGES.garde, ZONE = { cx: 40, cy: 52, rayon: 40 };   // la première cellule de dehors, sur la ligne : (81, 52)
const { tenir: TENIR, route: ROUTE, gisement: APPEL } = F.TYPES_EPINGLE;
/**
 * Une vue : ton cœur en (x, 52), envoyé en (90, 52) par la ligne droite ; ton corps va jusqu'à (`bout`, 52) ; `ordres` : [type, ses pointes du dernier pouls] de chaque épingle, posée au tic 0 ; `promis` : les S par pouls
 * que chaque Garde lui promet (champ 29) ; `boucle` : autant de pas en haut, puis en bas, avant de partir.
 */
function vue({ x = 50, bout = 60, tic = 600, ordres = [], garde = MOYENNE, promis = [6, 3, 1], boucle = 0, cible = 90, tresor = 0 } = {}) {
  const v = F.creerLecteur().lire(trameEveil({ corps: [...goutte(44, 52), ...segment(44, 52, bout, 52)], tic, bilan: { S: { surplus: 8 } }, coeurs: [{ x: 50, y: 52, tresor: [0, 0, 0], plafond: [120, 0, 0] }],
    epingles: ordres.map(([type], k) => ({ numero: k + 1, x: 60 + 4 * k, y: 40, type, t0: 0 })) }));
  v.coeurs[F.CO_X] = x; v.coeurs[F.CO_TRESOR] = tresor; ordres.forEach(([type, servies], k) => { v.ordres[k * F.OR_LARGEUR + F.OR_ORDRE] = type; v.ordres[k * F.OR_LARGEUR + F.OR_SERVIE] = servies; });
  const vers = (dx, dy) => F.PAS_X.findIndex((a, k) => a === dx && F.PAS_Y[k] === dy), pas = [...Array(boucle).fill(vers(0, -1)), ...Array(boucle).fill(vers(0, 1)), ...Array(cible - x).fill(vers(1, 0))];
  const dedans = Math.max(0, Math.min(pas.length, bout - x)), T = v.trajets; T.fill(0);
  T[F.TJ_ETAT] = dedans > 0 ? F.ETATS_TRAJET.va : F.ETATS_TRAJET.attend; T[F.TJ_X] = cible; T[F.TJ_Y] = 52; T[F.TJ_PAS] = dedans; T[F.TJ_AU_DELA] = pas.length - dedans;
  pas.forEach((d, k) => { T[F.TJ_PREMIER + Math.floor(k / F.PAS_PAR_ENTIER)] |= d << (3 * (k % F.PAS_PAR_ENTIER)); });
  v.tableauBord[F.TB_PHI_COEUR] = garde; promis.forEach((s, k) => { v.tableauBord[F.TB_APERCU_GARDE + k] = s; }); v.objectifActe[F.OA_TYPE] = 11; v.objectifActe[F.OA_FIN] = 7200;
  return v;
}
/** Une marche, dix tics par dix : `pas(t)` combien de pas il a faits au tic t depuis le premier. Rend le dernier état, copié. */
function marche(S, de, a, pas, o = {}) { let q; for (let tic = de; tic <= a; tic += 10) q = S.lire(vue({ tic, x: (o.x0 ?? 50) + pas(tic - de), ...o })); return { ...q }; }
const LENT = t => Math.floor(t / 60);
const NOTIONS = ['appel', 'deplacerCoeur', 'garde', 'relier'];
/** L'écran sur la vue `v` et la sortie `sortie` ; `boutons` : ce que ses clics demandent au contrôle. */
function ecran(v, sortie, { etat = {}, taille = [1400, 966] } = {}) {
  const document = creerDocument(), boutons = [], hud = creerHud({ document, racine: document.body, controle: { bouton: (...n) => { boutons.push(n); return true; } } });
  const d = hud.disposer(...taille, { j2: true, u1: true, portraitU1: true }), camera = creerCamera({ largeur: v.W, hauteur: v.H }); redimensionner(camera, ...taille); poserBoite(camera, { cx: 52, cy: 52, rayon: 50 });
  const m = modeleHud({ vue: v, etat, camera, disposition: d, notions: NOTIONS, lieuEcran: { objectif: true, sortie: ZONE }, versSortie: sortie }); hud.image(m);
  return { m, p: m.bandeau.panneau, r: n => role(document.body, n), boutons };
}
const sortie = o => ({ pas: 31, plus: 0, x: 81, y: 52, ux: 1, uy: 0, allure: 0, leve: false, garde: 0, va: 0, tenu: false, ...o });
const feuille = (v, q, o = {}) => feuilleDe(v, { genre: 'coeur', rang: 0 }, { notions: NOTIONS, versSortie: q, ...o });

test('254 (c) 1 : un Tenir qui pousse et prend le sucre de ton cœur se nomme, seul ou à plusieurs ; un Appel ou une Route passe avant lui ; un Tenir que rien ne sert ne prend rien', () => {
  const dit = ordres => marche(creerSortie(ZONE), 600, 780, LENT, { ordres }).allure;
  assert.deepEqual([dit([[TENIR, 12]]), dit([[TENIR, 12], [TENIR, 3]]), dit([[TENIR, 12], [TENIR, 0]])], [L.tenir, L.tenirs, L.tenir]);
  assert.deepEqual([dit([[TENIR, 0]]), dit([]), dit([[TENIR, 12], [APPEL, 4]]), dit([[ROUTE, 9], [TENIR, 2]])], [L.vide, L.vide, L.bras, L.bras], 'rien ne le sert, ou un bras pousse');
  assert.equal(dit([[F.TYPES_EPINGLE.relier, 9]]), L.vide, 'un Relier qui pousse n\'est pas un Tenir');
  assert.equal(marche(creerSortie(ZONE), 600, 780, t => Math.floor(t / 10), { ordres: [[TENIR, 12]], bout: 78 }).allure, L.vite, 'il court : rien à en dire');
  // son bras vient d'arriver : ce n'est pas lui qu'il attend, c'est le Tenir
  const S = creerSortie(ZONE); marche(S, 600, 780, LENT, { ordres: [[ROUTE, 9], [TENIR, 2]], bout: 90 }); assert.equal(marche(S, 790, 860, () => 3, { ordres: [[TENIR, 2]], bout: 90 }).allure, L.tenir);
});

test('254 (c) 1 : ses mots, à l\'Objectif ouvert et plié et à la feuille du cœur, avec le geste qui le rend ; la carte de fin le compte et le dit', () => {
  const v = vue(); for (const [a, court, geste] of [[L.tenir, 'Cœur lent : ton Tenir prend le sucre', ' Lève-le : au moins 2 pas de plus en 30 s.'], [L.tenirs, 'Cœur lent : tes Tenir prennent le sucre', ' Lève-les : au moins 2 pas de plus en 30 s.']]) for (const leve of [false, true]) {
    const q = sortie({ allure: a, leve }), long = `${court}.${leve ? geste : ''}`; assert.equal(net(ecran(v, q).p.condition), long); assert.equal(net(ecran(v, q, { taille: [390, 844], etat: { objectifPlie: true } }).m.objectifCourt).split('\n')[1], court); assert.equal(net(feuille(v, q).pourquoi.flat()[1]), long); conforme(long); conforme(court);
  }
  const c = creerCompteDedale(), S = sortie({ allure: L.tenirs }); let k = 0; for (let tic = 0; tic <= 1200; tic += 10) c.trame(vue({ tic, x: 50 + Math.floor(tic / 60) }), S, false), k++;
  assert.ok(k > 100 && c.compte.parTenir >= 1000 && c.compte.lent >= 1000, JSON.stringify(c.compte)); assert.equal(c.compte.parBras, 0);
  assert.equal(cequiManque(c.compte), 'tenir');
  const fin = carteFinLieuModele({ rang: rangLieu('dedale'), cause: 'finDatee', tic: 7200, pic: 300, coeurs: 0, dedale: c }).lignes.map(net); assert.ok(fin.some(l => /: Tenir prenait le sucre\.$/.test(l)), fin.join(' | ')); assert.ok(fin.includes('Pour gagner : touche une épingle Tenir, puis [Lever], quand ton cœur est lent.')); for (const l of fin) conforme(l);
});

// (décision 259 b) La règle change ce que le geste donne : relevé docs/v2/s1/releves/t35-lever.jsonl
test('259 (b) : « Lève-le » ne se dit que quand il gagne deux pas : un Tenir qui pousse à plein, et plus de 25 pas à faire ; dit, il reste tant que ce Tenir se nomme ; sous [Garde Forte], qui partage, aucun Tenir ne se nomme', () => {
  const S = creerSortie(ZONE), lit = (de, a, pointes) => { const q = marche(S, de, a, t => LENT(de - 600 + t), { ordres: [[TENIR, pointes]], bout: 90 }); return [q.allure, q.leve]; };
  assert.deepEqual([lit(600, 780, 299), lit(790, 810, 300), lit(820, 900, 12)], [[L.tenir, false], [L.tenir, true], [L.tenir, true]]);
  assert.deepEqual(lit(910, 950, 0), [L.vide, false], 'il ne pousse plus, et plus de 25 pas restent'); assert.deepEqual(lit(960, 1100, 299), [L.tenir, false], 'nommé de nouveau, il recommence');
  assert.deepEqual([marche(creerSortie(ZONE), 600, 780, LENT, { ordres: [[TENIR, 200], [TENIR, 150]], bout: 90 })].map(q => [q.allure, q.leve]), [[L.tenirs, true]], 'à deux, leurs pointes s\'ajoutent');
  const pres = x0 => { const q = marche(creerSortie(ZONE), 600, 780, () => 0, { ordres: [[TENIR, 600]], bout: 90, x0 }); return [q.pas, q.leve]; }; assert.deepEqual([pres(55), pres(56)], [[26, true], [25, false]]);
  assert.deepEqual([FORTE, MOYENNE, FAIBLE].map(garde => { const q = marche(creerSortie(ZONE), 600, 780, LENT, { ordres: [[TENIR, 600]], bout: 90, garde }); return [q.allure, q.leve]; }), [[L.vide, false], [L.tenir, true], [L.tenir, true]]);
});

// (refondu, décision 259 b : la règle a changé, et les mots la suivent) Forme d'avant, dans ce même lot : « Tenir passe avant », tant qu'un Tenir poussait
test('259 (b) : [Garde Forte] dit « partage avec ton Tenir », ou « tes Tenir », dès qu\'un Tenir est posé, qu\'il pousse ou non ; sans Tenir, « ton cœur d\'abord »', () => {
  const g = ordres => { const c = panneauPouls(vue({ ordres }), ['garde'], null, null).rangees[0].crans; return [c.map(x => net(x.effet)), c.map(x => net(x.fait))]; }, de = t => [t, 'partage', 'ton corps d\'abord'], UN = de('partage avec ton Tenir'), DEUX = de('partage avec tes Tenir'), COEUR = de('ton cœur d\'abord');
  assert.deepEqual(g([[TENIR, 5]]), [UN, UN]); assert.deepEqual(g([[TENIR, 0]]), [UN, UN]); assert.deepEqual(g([[TENIR, 5], [ROUTE, 5], [TENIR, 0]]), [DEUX, DEUX]); assert.deepEqual(g([[ROUTE, 5]]), [COEUR, COEUR]); assert.deepEqual(g([]), [COEUR, COEUR]);
  for (const t of [UN[0], DEUX[0]]) { conforme(t); assert.ok(t.length <= 24, t); }
});

test('254 (c) 2 : ce que [Garde Forte] promet, au moins : de 8 S par pouls, un pas toutes les 2 secondes ; de 5, toutes les 3 ; de 3, toutes les 4 ; moins, rien ; jamais une allure qu\'il a déjà', () => {
  const lu = (promis, pas = LENT, o = {}) => { const q = marche(creerSortie(ZONE), 600, 840, pas, { ordres: [[ROUTE, 9]], bout: 78, promis: [promis, 1, 1], ...o }); return [q.garde, q.garde > 0 ? q.va : null]; };
  assert.deepEqual([12, 8, 7.9, 5, 4.9, 3, 2.9, 0].map(s => lu(s)[0]), [2, 2, 3, 3, 4, 4, 0, 0]); assert.deepEqual(lu(8), [2, 6], 'un pas toutes les six secondes');
  const deux = t => Math.floor(t / 20), trois = t => Math.floor(t / 30); assert.deepEqual([lu(8, deux), lu(8, trois), lu(5, trois), lu(3, trois)], [[0, null], [2, 3], [0, null], [0, null]], 'pas plus lent, ni autant');
  // le plus bas des trois derniers pouls : une promesse d'un seul pouls ne se dit pas
  const S = creerSortie(ZONE), o = { ordres: [[ROUTE, 9]], bout: 78 }; let q; for (const [p, s] of [[0, 9], [1, 9], [2, 9], [3, 9], [4, 9], [5, 4], [6, 9], [7, 9], [8, 9]]) { q = marche(S, 600 + 60 * p, 650 + 60 * p, () => p, { ...o, promis: [s, 1, 1] }); assert.equal(q.garde, p < 3 ? 0 : p >= 5 && p <= 7 ? 3 : 2, `pouls ${p}`); }
  // faite, elle tient jusqu'à un S sous son seuil : elle ne clignote pas au bord ; plus bas, elle s'en va, et ne revient qu'au seuil
  const M = creerSortie(ZONE), dits = [3, 3, 3, 3, 2, 1.9, 2.5, 2.5, 2.5, 3, 3, 3, 4.5, 4.5, 4.5, 5, 5, 5, 4, 3.9].map((s, p) => marche(M, 600 + 60 * p, 650 + 60 * p, () => p, { ...o, promis: [s, 1, 1] }).garde); assert.deepEqual(dits, [0, 0, 0, 4, 4, 0, 0, 0, 0, 0, 0, 4, 4, 4, 4, 4, 4, 3, 3, 4]);
  // moins de trois pouls en route, ou une partie reprise : pas su
  assert.equal(marche(creerSortie(ZONE), 600, 770, LENT, { ...o, promis: [9, 1, 1] }).garde, 0); const nu = vue({ tic: 860, ...o }); nu.trajets.fill(0); assert.equal(S.lire(nu).garde, 0, 'sans ordre');
});

test('254 (c) 2 : le conseil dit ce qu\'il change, et son prix ; il se donne quand un bras prend le sucre, ou quand tout son chemin est tenu ; jamais sans promesse, ni quand la Garde est Forte ou vient d\'être choisie', () => {
  const v = vue(), dit = (o, w = v, etat = {}) => net(ecran(w, sortie({ garde: 3, va: 6, ...o }), { etat }).p.conseil);
  const PRIX = '[Garde Forte] : 1 pas toutes les 3 s au moins, au lieu de 6. Ton bras pousse moins.', BOUT = '[Garde Forte] : 1 pas toutes les 3 s au moins, au lieu de 6. Ton bras est arrivé.'; conforme(PRIX); conforme(BOUT);
  assert.equal(dit({ allure: L.bras }), PRIX); for (const [k, a] of Object.entries(L)) if (k !== 'bras') assert.equal(dit({ allure: a }), '', k);
  for (const [k, a] of Object.entries(L)) assert.equal(dit({ allure: a, tenu: true }), ['bras', 'vide', 'revient', 'court', 'tenir', 'tenirs'].includes(k) ? BOUT : '', `${k}, tout tenu`);
  const o = { allure: L.bras }; assert.equal(dit({ ...o, garde: 0 }), ''); assert.equal(dit({ ...o, pas: 0 }), ''); assert.equal(dit(o, vue({ garde: FORTE })), ''); assert.equal(dit(o, vue({ garde: FAIBLE })), PRIX);
  assert.equal(dit(o, v, { reglages: { garde: FORTE } }), '', 'choisie, elle attend le prochain pouls'); assert.equal(dit(o, v, { reglages: { garde: FAIBLE } }), PRIX);
  // « Ton bras est arrivé » : ton corps tient tout son chemin jusqu'à la première cellule de dehors, (81, 52) ; une cible dedans, atteinte, n'est pas la sortie
  const tenu = q => creerSortie(ZONE).lire(vue(q)).tenu; assert.deepEqual([tenu({ bout: 90 }), tenu({ bout: 81 }), tenu({ bout: 80 }), tenu({ cible: 70, bout: 78 })], [true, true, false, false]);
});

test('254 (c) 2 : toucher le conseil mène à son bouton : il ouvre le panneau Pouls, le laisse ouvert, et ne touche pas à l\'Objectif', () => {
  const e = ecran(vue(), sortie({ allure: L.bras, garde: 3, va: 6 })), c = e.r('objectif-conseil'); assert.ok(visible(c)); assert.match(net(c.textContent), /^\[Garde Forte\] : 1 pas/); assert.deepEqual([c.getAttribute('role'), c.getAttribute('data-touche')], ['button', '1']);
  let monte = true; c.declencher('click', { stopPropagation: () => { monte = false; } }); assert.deepEqual([e.boutons, monte], [[['conseilGarde']], false]);
  assert.ok(!visible(ecran(vue(), sortie({ allure: L.vide })).r('objectif-conseil')), 'sans conseil, sa ligne s\'en va');
  const b = banc({ notions: [...TOUT, 'garde'] }), genre = () => b.etat().feuille?.genre ?? null; assert.equal(b.ctl.bouton('conseilGarde'), true); assert.equal(genre(), 'pouls'); b.ctl.bouton('conseilGarde'); assert.equal(genre(), 'pouls', 'il ne le referme pas');
  assert.equal(banc().ctl.bouton('conseilGarde'), false, 'la Garde fermée, il n\'y a pas de bouton');
  // l'aperçu en cours s'en va, et le panneau s'ouvre du même toucher
  const f = banc({ notions: [...TOUT, 'garde'] }); f.ordre('coeur'); f.clic([60, 52]); assert.ok(f.etat().fantome, 'un aperçu est là'); f.ctl.bouton('conseilGarde'); assert.deepEqual([f.etat().fantome, f.etat().feuille?.genre], [null, 'pouls']);
});

test('254 (c) 2 : la feuille du cœur porte le conseil et son bouton ; un toucher choisit la Garde ; sous le verrou, il est grisé avec sa cause', () => {
  const v = vue(), q = sortie({ allure: L.bras, garde: 3, va: 6 }), f = feuille(v, q); assert.deepEqual(f.decisions.map(d => [d.nom, net(d.texte), d.inactif === true]), [['deplacerCoeur', 'Déplacer le cœur', false], ['gardeForte', 'Garde Forte', false]]);
  assert.equal(net(f.pourquoi.flat()[2]), '[Garde Forte] : 1 pas toutes les 3 s au moins, au lieu de 6. Ton bras pousse moins.');
  assert.ok(!feuille(v, sortie({ allure: L.vide })).decisions.some(d => d.nom === 'gardeForte'), 'sans conseil, pas de bouton'); assert.ok(!feuille(v, q, { reglages: { garde: FORTE } }).decisions.some(d => d.nom === 'gardeForte'));
  assert.ok(!feuilleDe(v, { genre: 'coeur', rang: 0 }, { notions: ['deplacerCoeur'], versSortie: q }).decisions.some(d => d.nom === 'gardeForte'), 'la Garde fermée');
  const g = feuille(v, q, { verrous: { cran: -1, curiosite: -1, garde: v.tic + 235 } }); assert.equal(g.decisions[1].inactif, true); assert.equal(net(g.pourquoi.flat().at(-1)), 'Garde Forte : verrouillé · 24 s'); conforme(net(g.pourquoi.flat().at(-1)));
  assert.equal(feuille(v, q, { verrous: { cran: v.tic + 200, curiosite: -1, garde: -1 } }).decisions[1].inactif, undefined, 'le verrou d\'un autre réglage');
  const b = banc({ notions: [...TOUT, 'garde'] }); assert.equal(b.ctl.bouton('gardeForte'), false, 'sans la feuille du cœur'); b.clic([52, 52]); assert.equal(b.etat().feuille?.genre, 'coeur'); assert.equal(b.ctl.bouton('gardeForte'), true);
  assert.deepEqual(b.soumis, [{ type: 'regler', parametre: 'garde', valeur: FORTE }]); assert.deepEqual(b.etat().reglages, { garde: FORTE }); b.ctl.bouton('gardeForte'); assert.equal(b.soumis.length, 1, 'déjà choisie');
  // (la réunion avec T2b-2, décision 245 c) à l'arrêt, il est tenu comme au panneau : rien ne part, le conseil s'en va, et le choix part une fois à la reprise ; sous son verrou, le refus dit combien il reste
  const p = banc({ notions: [...TOUT, 'garde'] }); p.clic([52, 52]); p.ctl.bouton('pause'); assert.equal(p.etat().pause, true); assert.equal(p.ctl.bouton('gardeForte'), true); assert.deepEqual([p.soumis, p.etat().reglages, p.etat().reglagesTenus], [[], { garde: FORTE }, { garde: FORTE }]);
  p.ctl.bouton('pause'); assert.deepEqual(p.soumis, [{ type: 'regler', parametre: 'garde', valeur: FORTE }]); p.ctl.bouton('pouls'); assert.equal(p.ctl.bouton('cran', 'garde', 0.6), false); assert.equal(typeof p.etat().refus?.detail, 'number');
});

test('254 (c) 3 : l\'heure de sortie ne s\'écrit plus, même quand tout son chemin est tenu et qu\'il va d\'un pas égal', () => {
  const q = marche(creerSortie(ZONE), 600, 1200, LENT, { bout: 90 }), e = ecran(vue({ bout: 90, x: 60, tic: 1200 }), q); assert.equal(q.tenu, true); assert.equal('dans' in q, false); assert.ok(!visible(e.r('objectif-issue')));
  assert.doesNotMatch(net(e.r('objectif').textContent), /Sorti|min/);
});

test('254 (c) 4 : l\'aperçu de [Rétracter] dit où va le sucre : dans ton corps', () => {
  assert.deepEqual([effetRetracter(26, 11), effetRetracter(26, 11.4, 'gauche'), effetRetracter(1, 0.7), effetRetracter(2, 0.2)].map(net), ['Rétracter : 26 cellules, 11 S reviennent dans ton corps en 18 s', 'Rétracter : 26 cellules à gauche de ton cœur, 11 S reviennent dans ton corps en 18 s',
    'Rétracter : 1 cellule, 1 S revient dans ton corps en 18 s', 'Rétracter : 2 cellules, 0 S revient dans ton corps en 18 s']); for (const c of ['', 'tout', 'gauche', 'droite', 'haut', 'bas', 'deux']) conforme(effetRetracter(26, 11, c));   // (réuni avec T2b-20, décision 257 b : le côté se nomme toujours. Forme d'avant : `true`, « de ce côté de ton cœur »)
});

// le cœur en (52, 52), et un bras qui part de lui, fait le tour d'un grand creux et revient (tests/boucle-211.test.mjs)
const tour = (x0, y0, x1, y1) => [...segment(x0, y0, x1, y0), ...segment(x1, y0 + 1, x1, y1), ...segment(x0, y1, x1 - 1, y1), ...segment(x0, y0 + 1, x0, y1 - 1)], ANNEAU = [...goutte(52, 52), ...tour(55, 44, 70, 52)];
const sans = (corps, ...mortes) => corps.filter(([x, y]) => !mortes.some(([a, b]) => a === x && b === y)), W = 104;
function anneau(tic, corps, rendues = []) {
  const v = F.creerLecteur().lire(trameEveil({ corps, etrangers: [], epingles: [], coeurs: [{ x: 52, y: 52 }], jetons: { libres: 1 }, tic, evenements: [], s1: { ordres: [] }, j2: codeAzur(corps.length, 0) }));
  v.revele.fill(1); for (const [x, y] of rendues) v.porteeLame[y * W + x] |= F.PL_RENDUE; return v;
}
test('254 (c) 4 : le bras que tu rétractes fermait une boucle : ni croix, ni « Pose un Appel dessus : ton corps le recoud » ; rompue ailleurs, ou plus loin que lui, elle se dit comme avant', () => {
  const RENDU = segment(58, 44, 66, 44), jouer = (rendues, ...mortes) => { const r = creerRessenti(); r.trame(anneau(300, ANNEAU, rendues)); r.trame(anneau(301, sans(ANNEAU, ...mortes), rendues.filter(c => !mortes.some(m => m[0] === c[0] && m[1] === c[1])))); return [r.modele.ruptures.length, r.annonces().filter(a => a.cle === 'rupture.boucle').length]; };
  assert.deepEqual(jouer(RENDU, [62, 44]), [0, 0], 'il fond'); assert.deepEqual(jouer([], [62, 44]), [1, 1], 'il se rompt');
  assert.deepEqual(jouer(RENDU, [70, 48]), [1, 1], 'rompue ailleurs'); assert.deepEqual(jouer(RENDU, [66, 44], [67, 44]), [1, 1], 'une cellule morte qu\'il ne rendait pas');
});

test('254 (c) 5 : le compte qui remonte dit de combien, à l\'Objectif, ouvert et plié, trois pouls durant ; un pas ou deux du même chemin se taisent, comme avant', () => {
  const S = creerSortie(ZONE), lu = o => { const q = S.lire(vue({ bout: 78, ...o })); return [q.pas, q.plus]; };
  assert.deepEqual([lu({}), lu({ tic: 610, boucle: 1 }), lu({ tic: 620, boucle: 6 }), lu({ tic: 700, boucle: 6 }), lu({ tic: 799, boucle: 6 }), lu({ tic: 800, boucle: 6 }), lu({ tic: 810, x: 51, boucle: 6 })], [[31, 0], [31, 0], [43, 12], [43, 12], [43, 12], [43, 0], [42, 0]]);
  // il marche pendant qu'elle se dit : « de plus » que le compte d'avant, jamais plus que ce qui reste vrai ; deux remontées s'ajoutent
  const T = creerSortie(ZONE), lit = o => { const q = T.lire(vue({ bout: 78, ...o })); return [q.pas, q.plus]; }; assert.deepEqual([lit({}), lit({ tic: 610, boucle: 6 }), lit({ tic: 640, boucle: 10 })], [[31, 0], [43, 12], [51, 20]]);
  assert.deepEqual(lit({ tic: 650, boucle: 0 }), [31, 0], 'son chemin d\'avant est revenu : rien de plus'); assert.deepEqual(lit({ tic: 300, boucle: 6 }), [43, 0], 'une partie rejouée');
  // l'ordre lui-même : à pied au plus court, puis par le chemin qu'il prend
  const O = creerSortie(ZONE), nu = vue({ tic: 590 }); nu.trajets.fill(0); assert.equal(O.lire(nu).pas, 23); const q = O.lire(vue({ tic: 600 })); assert.deepEqual([q.pas, q.plus], [31, 8]);
  const v = vue(), LONG = 'Encore 43 pas jusqu\'à la sortie, 12 de plus : son chemin a changé'; assert.equal(net(ecran(v, sortie({ pas: 43, plus: 12 })).p.etape), LONG); assert.equal(net(ecran(v, sortie({ pas: 43 })).p.etape), 'Encore 43 pas jusqu\'à la sortie');
  assert.equal(net(ecran(v, sortie({ pas: 43, plus: 12 }), { taille: [390, 844], etat: { objectifPlie: true } }).m.objectifCourt), 'Encore 43 pas, 12 de plus · 11:00'); conforme(LONG); conforme('Encore 43 pas, 12 de plus · 11:00');
});
