// J3, lot T3-1 (décisions 242 a 4 et 243) : trois joueurs neufs ont gagné le dédale, et aucun n'a su par l'écran que son cœur était trop lent, ni pourquoi. Dès que ton premier cœur a son ordre :
//   (1) un seul compte de pas : celui du chemin qu'il suit, jusqu'à la première cellule de dehors, à l'Objectif, à sa flèche, à sa feuille et à l'aperçu ; avant, le plus court chemin à pied (137 affichés, 152 à marcher) ;
//   (2) l'Objectif dit son allure et sa cause : « Cœur lent : ton bras prend le sucre… », « Ton bras est arrivé… », « Ton cœur court : 1 pas par seconde. », ou qu'il attend, ou qu'il est coupé ; plié, au moins son début ;
//   (3) « Sorti dans 1 min 20 », au rythme de ses trois derniers pouls, quand ton corps tient tout son chemin jusqu'à la sortie depuis cinq pouls ; avant, l'heure se trompe (39 fausses alertes sur 39) et ne se dit pas ;
//   (4) sa feuille dit la même chose, et le choix avec son prix : [Garde Forte] ; au menu Pouls, chaque Garde dit ce qu'elle fait.
// Mutations qui doivent faire échouer ces essais : tools/sondes/mutations-t31.mjs (S, A, H et G).
import test from 'node:test';
import assert from 'node:assert/strict';
import * as F from '../src/interface/lecteur-trame.js';
import { creerCamera, poserBoite, redimensionner } from '../src/interface/camera.js';
import { disposition, feuilleDe, modeleHud, panneauPouls } from '../src/interface/hud.js';
import { scene } from '../src/interface/lentilles.js';
import { creerSortie } from '../src/interface/reperes.js';
import { creerCarnetActe2 } from '../src/interface/carnet.js';
import { ordreDuCoeur } from '../src/interface/vue-ecran.js';
import { REGLAGES } from '../src/logique/parametres.js';
import { trameEveil, goutte, segment } from './aides/eveil-trame.mjs';
import { relever, decrireManques } from './aides/lexique.mjs';
const A = await import('../src/interface/allure.js').catch(() => ({ ALLURES: {} }));

const net = t => (t ?? '').replaceAll('\u00a0', ' ').replaceAll('\u2019', '\''), conforme = t => { const m = relever(net(t)); assert.deepEqual(m, [], decrireManques(t, m)); };
const { va: VA, attend: ATTEND } = F.ETATS_TRAJET, ZONE = { cx: 40, cy: 52, rayon: 40 }, L = A.ALLURES;   // la première cellule de dehors, sur la ligne : (81, 52)
/**
 * Une vue : ton cœur en (x, 52), envoyé en (90, 52) par la ligne droite ; ton corps va jusqu'à (`bout`, 52) ; `route` : la Route qui pousse ce bras (ses pointes du dernier pouls), null sans elle ; `detour` : le trajet
 * monte d'abord de `detour` cellules et redescend au bout ; `boucle` : autant de pas droit en haut, puis en bas, avant de partir ; `t0` : quand la Route a été posée.
 */
const PRETES = new Map();   // une trame par corps, reprise : cent marches de cent tics se lisent en une seconde
function vue({ x = 50, bout = 60, tic = 600, route = 30, tresor = 0, etat = null, cible = 90, detour = 0, garde = REGLAGES.garde[1], trou = false, boucle = 0, t0 = 0 } = {}, neuve = true) {
  const cle = `${bout} ${route === null} ${trou}`; let v = neuve ? undefined : PRETES.get(cle);
  if (v === undefined) {
    const corps = [...goutte(44, 52), ...segment(44, 52, trou ? 52 : bout, 52), ...(trou ? segment(56, 52, bout, 52) : [])];
    v = F.creerLecteur().lire(trameEveil({ corps, tic, bilan: { S: { surplus: 8 } }, coeurs: [{ x: 50, y: 52, tresor: [0, 0, 0], plafond: [120, 0, 0] }], epingles: route === null ? [] : [{ numero: 1, x: cible, y: 52, type: F.TYPES_EPINGLE.route, t0: 0 }] }));
    if (!neuve) PRETES.set(cle, v);
  }
  v.tic = tic; v.coeurs[F.CO_X] = x; v.coeurs[F.CO_TRESOR] = tresor;
  if (route !== null) { v.ordres[F.OR_ORDRE] = F.TYPES_EPINGLE.route; v.ordres[F.OR_SERVIE] = route; v.epingles[F.EP_T0] = t0; }
  const vers = (dx, dy) => F.PAS_X.findIndex((a, k) => a === dx && F.PAS_Y[k] === dy), pas = [...Array(boucle).fill(vers(0, -1)), ...Array(boucle).fill(vers(0, 1)), ...Array(detour).fill(vers(1, -1)), ...Array(cible - x - 2 * detour).fill(vers(1, 0)), ...Array(detour).fill(vers(1, 1))];
  const dedans = Math.max(0, Math.min(pas.length, bout - x)), T = v.trajets; T.fill(0);
  T[F.TJ_ETAT] = etat ?? (dedans > 0 ? VA : ATTEND); T[F.TJ_X] = cible; T[F.TJ_Y] = 52; T[F.TJ_PAS] = dedans; T[F.TJ_AU_DELA] = pas.length - dedans;
  pas.forEach((d, k) => { T[F.TJ_PREMIER + Math.floor(k / F.PAS_PAR_ENTIER)] |= d << (3 * (k % F.PAS_PAR_ENTIER)); });
  v.tableauBord[F.TB_PHI_COEUR] = garde; v.objectifActe[F.OA_TYPE] = 11; v.objectifActe[F.OA_FIN] = 7200;
  return v;
}
/** Une marche : `pas(t)` combien de pas il a faits au tic t depuis le premier, `x0` d'où il est parti ; rend [tic, allure, dans] à chaque changement. */
function marche(S, de, a, pas, o = {}) {
  const dits = []; let q;
  for (let tic = de; tic <= a; tic++) { q = S.lire(vue({ tic, x: (o.x0 ?? 50) + pas(tic - de), ...o }, false)); if (dits.length === 0 || dits.at(-1)[1] !== q.allure) dits.push([tic, q.allure]); }
  return { dits, q };
}
const ecran = (v, sortie, { feuille = null, taille = [1400, 966], plie = false } = {}) => { const camera = creerCamera({ largeur: v.W, hauteur: v.H }); redimensionner(camera, ...taille); poserBoite(camera, { cx: 52, cy: 52, rayon: 50 });
  return modeleHud({ vue: v, etat: { feuille, objectifPlie: plie }, camera, disposition: disposition(...taille, { j2: true, u1: true, portraitU1: true }), notions: ['appel', 'deplacerCoeur', 'garde', 'relier'], lieuEcran: { objectif: true, sortie: ZONE }, versSortie: sortie }); };

test('242 (a) 4 : un seul compte de pas, celui du chemin que ton cœur suit : à l\'Objectif, à sa flèche, à sa feuille et à sa phrase ; sans ordre, le plus court chemin', () => {
  const S = creerSortie(ZONE), v = vue({ x: 50, detour: 12 }); let q = S.lire(v);   // 40 pas jusqu'à (90, 52) ; il sort plus haut que la ligne droite
  assert.ok(q.pas >= 27 && q.pas < 40, String(q.pas)); const n = q.pas; assert.equal(ordreDuCoeur(v, 0), n, 'la même partout');
  assert.match(net(ecran(v, q).bandeau.panneau.etape), new RegExp(`^Encore ${n} pas`)); assert.match(net(feuilleDe(v, { genre: 'coeur', rang: 0 }, { notions: ['deplacerCoeur'] }).pourquoi.flat()[0]), new RegExp(`: ${n} pas`));
  const camera = creerCamera({ largeur: v.W, hauteur: v.H }); redimensionner(camera, 1400, 966); poserBoite(camera, { cx: 52, cy: 52, rayon: 50 }); assert.match(net(scene(v, { lentille: 0 }, camera).fleche.texte), new RegExp(`: ${n} pas`));
  const d = vue({ x: 50 }); assert.equal(creerSortie(ZONE).lire(d).pas, 31, 'tout droit : de (50, 52) à (81, 52)'); assert.equal(ordreDuCoeur(d, 0), 31, 'les neuf cellules d\'après ne se feront pas : la partie est gagnée');
  // la cible est encore dedans : son trajet, puis le plus court chemin de là
  const c = vue({ x: 50, cible: 74, detour: 6 }); q = S.lire(c); assert.equal(ordreDuCoeur(c, 0), 24, 'là où tu l\'envoies'); assert.equal(q.pas, 24 + 6, 'puis de (74, 52) à la sortie, au plus court');
  const nu = vue({ x: 50 }); nu.trajets.fill(0); q = S.lire(nu); assert.equal(q.pas, 23, 'en biais : l\'ancien compte'); assert.equal(q.allure, L.rien); assert.equal(ordreDuCoeur(nu, 0), 0); assert.equal(q.dans, -1);
  const a = creerSortie(ZONE).lire(nu), b = creerSortie(ZONE).lire(c); assert.deepEqual([b.x, b.y, b.ux, b.uy], [a.x, a.y, a.ux, a.uy], 'sa flèche reste à la brèche : seul le compte change');
  // le compte n'est qu'à cette trame, et qu'à ton premier cœur : ailleurs, le trajet entier
  S.lire(d); d.trajets[F.TJ_LARGEUR + F.TJ_ETAT] = VA; d.trajets[F.TJ_LARGEUR + F.TJ_PAS] = 50; d.trajets[F.TJ_LARGEUR + F.TJ_AU_DELA] = 10; assert.deepEqual([ordreDuCoeur(d, 0), ordreDuCoeur(d, 1)], [31, 60]);
  d.tic++; assert.equal(ordreDuCoeur(d, 0), 40); assert.equal(ordreDuCoeur(vue({ x: 60, cible: 70 }), 0), 10);
});

test('242 (a) 4 : le compte ne remonte pas d\'un pas ou deux quand ton corps change sous son chemin ; un vrai détour se dit, et une autre cible aussi', () => {
  const S = creerSortie(ZONE), lu = o => S.lire(vue(o)).pas; assert.deepEqual([lu({}), lu({ boucle: 1 }), lu({ boucle: 10 }), lu({}), lu({ x: 51 }), lu({ x: 51, boucle: 1 })], [31, 31, 51, 31, 30, 30]);
  assert.equal(lu({ x: 51, boucle: 1, cible: 91 }), 32, 'une autre cible : deux pas de plus se disent');
});

test('242 (a) 4 : l\'aperçu compte de même : ses pas s\'arrêtent à la sortie', () => {
  const S = creerSortie(ZONE), v = vue({ x: 50 }), l = Array.from(v.trajets.subarray(0, F.TJ_LARGEUR)); v.trajets.fill(0, 0, F.TJ_LARGEUR); v.trajets.set(l, F.TJ_APERCU * F.TJ_LARGEUR);
  v.apercuActe[F.AA_CODE] = F.COMMANDES.deplacerCoeur; v.apercuActe[F.AA_K1] = 10; const q = S.lire(v), f = feuilleDe(v, { genre: 'coeur', rang: 0 }, { notions: ['deplacerCoeur'], coeurCourt: true });
  assert.equal(q.pas, 23, 'sans ordre'); assert.match(net(f.pourquoi.flat().at(-1)), /^Déplacement.* : 10 pas · .*encore 21 pas$/);
});

test('243 (1) : dès l\'ordre, l\'Objectif dit « Cœur lent » et sa cause ; il court quand il a fait quatre pas en six secondes, et le redit lent à deux', () => {
  const S = creerSortie(ZONE), sans = vue({ tic: 599, x: 36 }); sans.trajets.fill(0); S.lire(sans); let r = marche(S, 600, 900, t => Math.floor(t / 60), { x0: 36 });
  assert.deepEqual(r.dits, [[600, L.bras]], 'un pas toutes les six secondes, ton bras pousse');
  r = marche(S, 901, 1080, t => 6 + Math.floor(t / 10), { bout: 80, x0: 36 }); assert.deepEqual(r.dits.map(d => d[1]), [L.bras, L.court, L.vite]); assert.ok(r.dits[1][0] <= 901 + 60, `il court : dit en six secondes (${r.dits[1][0]})`);
  // trois pas en six secondes : il court encore, « 1 pas toutes les 2 secondes » ; à deux, il est lent
  r = marche(S, 1081, 1320, t => 24 + Math.floor(t / 20), { bout: 96, cible: 96, x0: 36 }); assert.deepEqual(r.dits.map(d => d[1]), [L.vite, L.court]);
  r = marche(S, 1321, 1500, t => 37 + Math.floor(t / 30), { bout: 96, cible: 96, x0: 36 }); assert.deepEqual(r.dits.map(d => d[1]), [L.court, L.bras]);
  // de lent à court, il en faut quatre : trois, et il reste lent
  const T = creerSortie(ZONE); T.lire(sans); assert.deepEqual(marche(T, 600, 900, t => Math.floor(t / 20), { bout: 80, x0: 36 }).dits, [[600, L.bras]]);
});

test('243 (1) : ton bras arrivé, ton cœur va courir ; sans bras qui pousse, c\'est son Trésor ; un ordre donné avec un Trésor plein dit aussitôt qu\'il court', () => {
  const S = creerSortie(ZONE); marche(S, 600, 780, t => Math.floor(t / 60));
  let r = marche(S, 781, 840, t => 3, { route: null, bout: 90 }); assert.equal(r.q.allure, L.revient, 'la Route finie, ton corps tient la cible');
  r = marche(S, 841, 1500, t => 3 + Math.floor(t / 60), { route: null, bout: 90 }); assert.equal(r.q.allure, L.vide, 'dix pouls plus tard, il ne court toujours pas : ce n\'est plus ton bras');
  const V = creerSortie(ZONE); marche(V, 600, 780, t => Math.floor(t / 60)); marche(V, 781, 900, t => 3 + Math.floor(t / 10), { route: null, bout: 90 }); r = marche(V, 901, 1080, t => 15 + Math.floor(t / 60), { route: null, bout: 90 }); assert.deepEqual(r.dits.map(d => d[1]), [L.vite, L.court, L.vide], 'il a déjà couru : son bras n\'y est plus pour rien');
  const T = creerSortie(ZONE); marche(T, 600, 780, t => Math.floor(t / 60)); assert.equal(marche(T, 781, 840, () => 3, { route: null }).q.allure, L.vide, 'la Route ôtée, ton corps n\'y est pas');
  assert.equal(marche(creerSortie(ZONE), 600, 780, t => Math.floor(t / 60), { route: 0 }).q.allure, L.vide, 'une Route qui n\'a poussé aucune pointe ne prend rien');
  assert.deepEqual([700, 759, 790].map(tic => marche(creerSortie(ZONE), 600, tic, () => 0, { route: 0, t0: 700 }).q.allure), [L.bras, L.bras, L.vide], 'à peine posée, elle va pousser : il lui faut un pouls');
  const U = creerSortie(ZONE), sans = vue({ tic: 599, tresor: 40 }); sans.trajets.fill(0); U.lire(sans); assert.equal(U.lire(vue({ tic: 600, tresor: 40 })).allure, L.vite); assert.equal(marche(U, 601, 660, () => 0, { tresor: 0 }).q.allure, L.bras, 'le compte prend le relais');
});

test('243 (1) : une partie reprise en route attend six secondes de le savoir ; il attend ton corps, ou il en est coupé : dit aussitôt', () => {
  const S = creerSortie(ZONE), r = marche(S, 600, 700, t => Math.floor(t / 10)); assert.equal(r.dits[0][1], L.rien); assert.equal(r.dits[1][1], L.vite); assert.ok(r.dits[1][0] >= 660 && r.dits[1][0] <= 690, String(r.dits[1][0]));
  assert.equal(S.lire(vue({ x: 60, bout: 60, tic: 701 })).allure, L.attend); assert.equal(S.lire(vue({ x: 60, bout: 60, tic: 702, trou: true })).allure, L.coupe);
  // son ordre fini, plus d'allure à dire
  const E = creerSortie(ZONE); assert.equal(marche(E, 600, 700, t => Math.floor(t / 10), { bout: 80 }).q.allure, L.vite); const fini = vue({ x: 60, tic: 701 }); fini.trajets.fill(0); assert.equal(E.lire(fini).allure, L.rien);
  // (vu à 823 × 707, derrière la carte de fin) sorti, il n'est plus ni lent ni pressé, et n'a plus à sortir
  const D = creerSortie(ZONE); const q = marche(D, 600, 1100, t => 24 + Math.floor(t / 60), { bout: 90 }).q, v = vue({ x: 82, tic: 1101, bout: 90 }); assert.deepEqual([q.pas, q.allure, q.dans], [0, L.rien, -1]); assert.equal(ecran(v, q).bandeau.panneau.condition, '');
  // un tic d'avant (une partie rejouée) : on ne garde rien
  assert.equal(S.lire(vue({ tic: 300 })).allure, L.rien);
});

test('243 (2) : « Sorti dans » : ton corps tient tout son chemin jusqu\'à la sortie depuis cinq pouls, au rythme des trois derniers', () => {
  const S = creerSortie(ZONE); let r = marche(S, 600, 899, t => Math.floor(t / 60), { bout: 90, route: null }); assert.equal(r.q.dans, -1, 'pas encore cinq pouls');
  r = marche(S, 900, 1020, t => 5 + Math.floor(t / 60), { bout: 90, route: null }); assert.ok(r.q.dans >= 24 * 6 - 6 && r.q.dans <= 24 * 6 + 6, `24 pas, un par pouls : ${r.q.dans} s`);
  r = marche(S, 1021, 1260, t => 7 + Math.floor(t / 20), { bout: 90, route: null }); assert.ok(r.q.dans >= 18 && r.q.dans <= 30, `douze pas, un toutes les deux secondes : ${r.q.dans} s`);
  assert.equal(S.lire(vue({ x: 70, bout: 78, tic: 1261 })).dans, -1, 'un trou devant : l\'heure se tait'); assert.equal(marche(S, 1262, 1500, () => 20, { bout: 90 }).q.dans, -1);
  // trois pouls, pas un : trois pas, puis un, puis un, cinq en dix-huit secondes ; et tant qu'un bras prend le sucre, l'allure va changer : pas d'heure
  const R = creerSortie(ZONE), o = { bout: 90, route: null }; marche(R, 600, 899, t => Math.floor(t / 60), o); marche(R, 900, 959, t => 5 + Math.floor(t / 20), o); r = marche(R, 960, 1080, t => 8 + Math.floor(t / 60), o); assert.ok(r.q.dans >= 65 && r.q.dans <= 95, `21 pas, cinq en dix-huit secondes : ${r.q.dans} s`);
  assert.deepEqual((({ allure, dans }) => [allure, dans])(marche(creerSortie(ZONE), 600, 1100, t => Math.floor(t / 60), { bout: 90 }).q), [L.bras, -1]);
  const D = creerSortie(ZONE); assert.equal(marche(D, 600, 1100, t => Math.floor(t / 60), { cible: 74, bout: 74, route: null }).q.dans, -1, 'sa cible est encore dedans');
});

test('243 : ce que dit l\'Objectif, ouvert et plié ; ses mots', () => {
  const v = vue(), dire = (allure, dans = -1, o = {}) => ecran(v, { pas: 31, x: 81, y: 52, ux: 1, uy: 0, allure, dans }, o), p = (...a) => dire(...a).bandeau.panneau;
  const PHRASES = { rien: 'Mène-le hors du dernier cercle de murs.', bras: 'Cœur lent : ton bras prend le sucre. Il courra quand ton bras sera arrivé.', vide: 'Cœur lent : ton Trésor est presque vide, et chaque pas coûte 2 S.',
    revient: 'Ton bras est arrivé : ton cœur va courir.', court: 'Ton cœur court : 1 pas toutes les 2 secondes.', vite: 'Ton cœur court : 1 pas par seconde.', attend: 'Ton cœur attend que ton corps avance.',
    coupe: 'Ton cœur est coupé de ton corps. [Relier] : touche les deux bords du trou.', loin: 'Ton cœur est coupé de ton corps. Touche l\'autre part pour la recoudre.' };
  const COURTS = { rien: '', bras: 'Cœur lent : ton bras prend le sucre', vide: 'Cœur lent : ton Trésor est presque vide', revient: 'Ton bras est arrivé : ton cœur va courir', court: 'Ton cœur court : 1 pas toutes les 2 s',
    vite: 'Ton cœur court : 1 pas par seconde', attend: 'Ton cœur attend que ton corps avance', coupe: 'Ton cœur est coupé de ton corps', loin: 'Ton cœur est coupé de ton corps' };
  assert.deepEqual(Object.keys(L), Object.keys(PHRASES));
  // (refondu, lot T3-3, décision 245 b : le remède du cœur lent suit sa cause, à l'Objectif aussi, tant que la Garde n'est pas Forte. Forme d'avant : la phrase seule, à toute Garde)
  const forte = vue({ garde: REGLAGES.garde[0] }), CHOIX = '[Garde Forte] : il va plus vite tout de suite, ton bras pousse moins.', BOUT = '[Garde Forte] : ton bras est à la sortie, ton cœur ira plus vite.';
  const condition = (allure, tenu, w = v) => net(ecran(w, { pas: 31, x: 81, y: 52, ux: 1, uy: 0, allure, dans: -1, tenu }).bandeau.panneau.condition).split('\n');
  for (const [k, t] of Object.entries(PHRASES)) {
    assert.deepEqual(condition(L[k], false), k === 'bras' ? [t, CHOIX] : [t], k); assert.deepEqual(condition(L[k], true), k === 'bras' ? [t, CHOIX] : ['vide', 'revient', 'court'].includes(k) ? [t, BOUT] : [t], `${k}, ton bras à la sortie`);
    for (const tenu of [true, false]) assert.deepEqual(condition(L[k], tenu, forte), [t], `${k}, déjà Forte`);
  }
  conforme(CHOIX); conforme(BOUT); assert.equal(ecran(v, { pas: 0, x: 81, y: 52, ux: 1, uy: 0, allure: L.bras, dans: -1, tenu: true }).bandeau.panneau.condition, '', 'sorti, plus rien à faire');
  for (const [k, t] of Object.entries(PHRASES)) { conforme(t);
    const court = net(dire(L[k], -1, { taille: [390, 844], plie: true }).objectifCourt); assert.equal(court, `Encore 31 pas · 11:00${COURTS[k] ? `\n${COURTS[k]}` : ''}`); for (const x of court.split('\n')) conforme(x); }
  assert.equal(net(p(L.vite, 78).issue), 'Sorti dans 1 min 20'); assert.equal(net(p(L.vite, 34).issue), 'Sorti dans 30 s'); assert.equal(net(p(L.vite, 2).issue), 'Sorti dans 10 s'); assert.equal(net(p(L.vite, 118).issue), 'Sorti dans 2 min'); assert.equal(p(L.vite).issue, '');
  conforme('Sorti dans 1 min 20');
});

test('243 (1) : la feuille du cœur dit la même chose, et le choix avec son prix tant que ton bras prend le sucre et que la Garde n\'est pas Forte ; un autre cœur, et un autre lieu, ne le disent pas', () => {
  const v = vue(), CHOIX = '[Garde Forte] : il va plus vite tout de suite, ton bras pousse moins.', de = (allure, w = v, o = {}) => ecran(w, { pas: 31, x: 81, y: 52, ux: 1, uy: 0, allure, dans: -1 }, { feuille: { genre: 'coeur', rang: 0 }, ...o }).feuille.pourquoi.flat().map(net);
  const l = de(L.bras); assert.deepEqual(l.slice(0, 3), ['Ton cœur va où tu l\'envoies : 40 pas.', 'Cœur lent : ton bras prend le sucre. Il courra quand ton bras sera arrivé.', CHOIX]); conforme(CHOIX);
  assert.ok(!de(L.bras, vue({ garde: REGLAGES.garde[0] })).includes(CHOIX), 'elle l\'est déjà'); assert.ok(de(L.bras, vue({ garde: REGLAGES.garde[2] })).includes(CHOIX));
  for (const k of ['vide', 'revient', 'court', 'vite']) { const t = de(L[k]); assert.match(t[1], /^(Cœur lent|Ton cœur court|Ton bras est arrivé)/); assert.ok(!t.includes(CHOIX), k); }
  for (const k of ['attend', 'coupe', 'rien']) assert.ok(!de(L[k]).slice(1).some(t => /^(Cœur lent|Ton cœur|Ton bras)/.test(t)), `${k} : sa première ligne le dit déjà`);
  assert.ok(!ecran(v, null, { feuille: { genre: 'coeur', rang: 0 } }).feuille.pourquoi.flat().some(t => /lent|court|Garde/.test(t)));
});

test('243 (3) : au menu Pouls, chaque Garde dit ce qu\'elle fait, en trois mots ; celle qui est tenue dit d\'abord son verrou', () => {
  const v = vue(), g = o => panneauPouls(v, ['garde'], o, null).rangees[0].crans.map(c => net(c.effet)); assert.deepEqual(g(null), ['ton cœur d\'abord', 'partage', 'ton corps d\'abord']);
  for (const t of g(null)) { conforme(t); assert.ok([...t].length <= 24, t); }
  v.tableauBord[F.TB_VERROU] = v.tic + 120; assert.notEqual(g(null)[1], 'partage'); assert.equal(g(null)[0], 'ton cœur d\'abord');
});

test('243, vu à 390 × 844 : pendant qu\'il marche où tu l\'envoies, la ligne du carnet ne dit pas qu\'« il ne bouge que si tu le mènes » ; sans ordre, elle le dit', () => {
  const lire = ordonne => { const v = vue(), c = creerCarnetActe2({ lieu: 'dedale' }); if (!ordonne) v.trajets.fill(0); v.evenements.set([F.EVENEMENTS.coeurAffame, 0, -1, F.JOUEUR]); c.trame(v, 1, { notions: [] }); for (let t = 2; t < 200; t++) c.avancer(t); return c.historique.map(h => h.id).includes('dedale.faim'); };
  assert.deepEqual([lire(false), lire(true)], [true, false]);
});
