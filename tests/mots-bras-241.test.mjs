// Décision 241 (a) du J3 (cahier, § 0.123), lot T2b-15 : après un pouls, un mot ; avant, rien. La moitié des pastilles jaunes vivaient moins d'un pouls, et personne ne les lisait ; et une pastille sans mot ne dit
// pas quoi. Un seul mot par épingle, le premier vrai dans cet ordre : « Bras coupé », « Appel s'éteint : 9 s », « S'use contre Azur » (rien si le mot d'un combat est à moins de six cases), « Bras bloqué » (aucun pas
// libre depuis un pouls), « L'Appel 2 d'abord », « Bras affamé » (249 a, 1 ; forme d'avant : « Peu de sucre », que ton cœur garde). Sans place pour le mot, pas de signe. Aucun de ces mots ne reste plus d'un pouls après que sa cause a cessé. La phrase longue et le geste restent à la feuille.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as F from '../src/interface/lecteur-trame.js';
import { creerRessenti } from '../src/interface/ressenti.js';
import { creerSignes, COULEURS_SIGNES } from '../src/interface/signes.js';
import { DESSINS } from '../src/interface/dessins-signes.js';
import { creerPremieres, SIGNES_DITS } from '../src/interface/premieres.js';
import { LEGENDE_SIGNES } from '../src/interface/textes/signes.js';
import { feuilleDe } from '../src/interface/hud.js';
import { versEcran } from '../src/interface/camera.js';
import { trameEveil, goutte, segment } from './aides/eveil-trame.mjs';
import { codeAzur } from './aides/gestes-s1.mjs';
import { CORPS, AZUR, lire as lireContacts, pageDe } from './aides/signes-206.mjs';
import { relever, decrireManques } from './aides/lexique.mjs';

const W = 104, POULS = 60, LU = 20, { or: OR, orange: ORANGE } = COULEURS_SIGNES, TAILLES = [[1400, 966], [823, 707], [390, 844]];
const net = t => (t ?? '').replaceAll('\u00a0', ' '), conforme = t => { const m = relever(t); assert.deepEqual(m, [], decrireManques(t, m)); };
const APPEL = { numero: 3, x: 80, y: 52, t0: 100, type: F.TYPES_EPINGLE.etendue }, AUTRE = { ...APPEL, numero: 5, x: 52, y: 80 }, GOUTTE = goutte(52, 52), bras = n => [...GOUTTE, ...segment(55, 52, 60 + n, 52)];
const barre = x => segment(x, 48, x, 56).map(([a, b]) => [a, b, 2]), ENCLOS = [...segment(77, 49, 83, 49), ...segment(77, 55, 83, 55), ...segment(77, 50, 77, 54), ...segment(83, 50, 83, 54)];
const ordre = ({ o = 2, dabord = 0, servie = 3, tenues = 0, sans = 0, seuil = 1, reste = 300 - sans } = {}) => { const l = new Array(F.OR_LARGEUR).fill(-1); l[F.OR_ORDRE] = o; l[F.OR_DABORD] = dabord; l[F.OR_SERVIE] = servie; l[F.OR_TENUES] = tenues; l[F.OR_SANS_PROGRES] = sans; l[F.OR_JALON] = 0; l[F.OR_NB_JALONS] = 0; l[F.OR_SEUIL] = seuil; l[F.OR_RESTE] = reste; return l; };
function trameNeuve({ corps = bras(0), etrangers = [], murs = [], ordres = [ordre()], epingles = [APPEL], tic = 300, ...o } = {}) {
  const v = F.creerLecteur().lire(trameEveil({ corps, etrangers, epingles, jetons: { libres: 1 }, tic, s1: { ordres, porteeLame: 0 }, j2: codeAzur(corps.length, etrangers.length), ...o }));
  v.revele.forEach((_, i) => { if (v.proprio[i] !== 255) v.revele[i] = 1; }); for (const [x, y] of murs) v.proprio[y * W + x] = 255; return v;
}
// une même trame se relit aux trois tailles et d'un essai à l'autre : les trois cents dernières lues se gardent, la fabrique coûte plus cher que l'écran
const gardees = new Map();
function lire(o = {}) { const cle = JSON.stringify(o); const v = gardees.get(cle) ?? trameNeuve(o); gardees.delete(cle); gardees.set(cle, v); if (gardees.size > 300) gardees.delete(gardees.keys().next().value); return v; }
/** La page au tic `tic`, les tics d'avant joués un par un depuis 300 ; `pas(t)` : ce qui change. */
const page = (pas, tic, o = {}) => { const avant = []; for (let t = 300; t < tic; t++) avant.push(lire({ tic: t, ...pas(t) })); return pageDe(lire({ tic, ...pas(tic) }), { avant, ...o }); };
const marques = q => q.signes.pose.filter(s => s.genre === 'bras'), mots = q => marques(q).map(s => [net(s.texte), s.numero]);
/** L'état dit du bras 3 à chaque tic de 300 à `fin`, celui que la carte écrit. */
function etats(pas, fin, lireDe = c => c?.mot ?? null) { const r = creerRessenti(), L = []; for (let tic = 300; tic <= fin; tic++) { r.trame(lire({ tic, ...pas(tic) })); L[tic] = lireDe(r.modele.causes.find(c => c.numero === 3)); } return L; }
const suites = (L, de = 300) => { const R = []; for (let t = de; t < L.length; t++) if (R.length === 0 || R.at(-1)[0] !== L[t]) R.push([L[t], t]); return R; };
const NOTIONS = ['appel', 'poussee', 'priorite', 'tenir', 'coupe', 'morsure'], feuille = (q, notions = NOTIONS, numero = 3) => feuilleDe(q.vue, { genre: 'epingle', numero }, { notions, actes: [], arrets: q.modele.arrets, causes: q.modele.causes }).pourquoi.map(net);

// chaque état, tenu tout du long : une cellule naît sur la case libre et meurt contre Azur toutes les 1,2 s ; Azur, un mur, ferment tout pas ; l'autre épingle prend le sucre ; le sucre manque
const USE = t => ({ corps: bras(Math.floor((t - 300) / 6) % 2 === 0 ? 1 : 0), etrangers: barre(62) }), FERME = () => ({ etrangers: barre(61) }), MUR = () => ({ murs: ENCLOS }), RIEN = () => ({});
const DEUX = t => ({ epingles: [APPEL, AUTRE], ordres: [ordre({ servie: 3 }), ordre({ servie: 40, tenues: Math.floor((t - 300) / 5) })] });
const TABLE = [[USE, 'S\'use contre Azur', 'usure'], [FERME, 'Bras bloqué', 'bloque'], [MUR, 'Bras bloqué', 'bloque'], [DEUX, 'L\'Appel 2 d\'abord', 'dabord'], [RIEN, 'Bras affamé', 'sucre']];

test('241 a : moins d\'un pouls sans avancer, rien ; au-delà, un mot à côté de la tête de l\'épingle, en or, et jamais une image', () => {
  for (const [pas, mot] of TABLE) for (const [l, h] of TAILLES) {
    assert.deepEqual(marques(page(pas, 300 + POULS - 1, { l, h })), [], `${mot}, ${l} : avant`); const q = page(pas, 300 + POULS, { l, h }), [m, ...plus] = marques(q); assert.ok(m, `${mot}, ${l}`); assert.equal(plus.length, 0);
    assert.deepEqual([net(m.texte), m.nom, m.couleur, m.numero], [mot, 'mot', OR, 3], `${l}`); assert.ok(q.N.mots.map(net).includes(mot)); assert.equal(q.N.traits.filter(t => t.tirets.length === 2 && t.tirets[1] > 40).length, 0, 'aucun anneau');
    const p = versEcran(q.camera, 80.5, 52.5); assert.ok(Math.abs(m.x - p.x) - m.l / 2 < 60 * Math.max(1, q.d.e) && Math.abs(m.y - p.y) < 90 * Math.max(1, q.d.e), `${mot}, ${l} : à son épingle`);
  }
  for (const mot of new Set(TABLE.map(t => t[1]))) conforme(mot);
});
test('241 a : les deux barres, la flèche contre un trait et la goutte ont quitté les bras : plus de dessin, plus de ligne aux « Signes » ; ton cœur a son mot lui aussi', () => {
  for (const nom of ['pause', 'barre', 'croix', 'goutte']) assert.equal(DESSINS[nom], undefined, `${nom} (réunion avec T2b-16 ; forme d'avant : la goutte restait à ton cœur)`);
  assert.deepEqual(LEGENDE_SIGNES.filter(s => ['passe', 'bloque', 'attend'].includes(s.cle)), []); assert.doesNotMatch(LEGENDE_SIGNES.map(s => s.dit).join(' '), /ce bras (attend|est bloqué)|manque au bras/);
});
test('241 a : un seul mot par épingle, le premier vrai de la table : coupé, puis il s\'éteint, puis il s\'use, puis bloqué, puis une autre d\'abord, puis le sucre', () => {
  const COUPE = { corps: [...bras(0), ...segment(63, 52, 70, 52)] }, FIN = { ordres: [ordre({ sans: 215 })] };
  // coupé : à la croix, et rien à l'épingle, même dans ses dix dernières secondes
  const q = page(t => ({ ...COUPE, ordres: [ordre({ sans: 215 + t - 300 })] }), 340); assert.deepEqual(marques(q), []); assert.deepEqual(q.signes.pose.filter(s => s.genre === 'brasCoupe').map(s => net(s.texte)), ['Bras coupé']);
  // il s'éteint : avant tout autre mot, en orange, sans anneau. (Décision 278 a) derrière une autre épingle, son temps ne court pas : le mot reste « L'Appel 2 d'abord » ; forme d'avant : « Appel s'éteint : 8 s » là aussi
  for (const [pas] of TABLE) { const [m, ...plus] = marques(page(t => ({ ...pas(t), ...(pas === DEUX ? { ordres: [ordre({ sans: 215 }), DEUX(t).ordres[1]] } : FIN) }), 300 + POULS)); assert.equal(plus.length, 0); assert.deepEqual([net(m.texte), m.nom, m.couleur], pas === DEUX ? ['L\'Appel 2 d\'abord', 'mot', OR] : ['Appel s\'éteint : 8 s', 'mot', ORANGE]); }
  // il s'use, sa voie fermée ou non, et une autre épingle prend le sucre : il s'use
  const deux = o => t => ({ ...DEUX(t), ...o(t) }); assert.deepEqual(mots(page(deux(USE), 400)), [['S\'use contre Azur', 3]]);
  assert.deepEqual(mots(page(deux(FERME), 400)), [['Bras bloqué', 3]]); assert.deepEqual(mots(page(DEUX, 400)), [['L\'Appel 2 d\'abord', 3]]);
});
test('241 a : « S\'use contre Azur », pas libre ou non : Azur prend chaque case où il meurt, aucun pas ne s\'ouvre, et ce n\'est pas « Bras bloqué »', () => {
  const recule = t => { const n = 8 - Math.floor((t - 300) / 25); return { corps: bras(n), etrangers: [...barre(61 + n), ...segment(61 + n, 52, 69, 52).map(([x, y]) => [x, y, 2])] }; };
  const L = etats(recule, 470); assert.deepEqual([...new Set(L.slice(360, 471))], ['usure']);
});
test('241 a et 233 a : « Bras bloqué » demande un pouls entier sans pas libre ; un pas qui s\'ouvre l\'ôte dans les deux secondes, et un bras qui avance et meurt ne le dit jamais', () => {
  // sa voie se ferme au tic 330 : jusque-là le sucre lui manque ; le mot attend un pouls
  const ferme = etats(t => (t < 330 ? {} : FERME()), 420); assert.notEqual(ferme[388], 'bloque'); assert.equal(ferme[389], 'bloque', 'son dernier pas libre est au tic 329');
  // elle s'ouvre au tic 400
  const ouvre = etats(t => (t < 400 ? FERME() : {}), 440); assert.equal(ouvre[399], 'bloque'); assert.notEqual(ouvre[400 + LU], 'bloque');
  for (const [vie, pas] of [[15, 20], [30, 40], [48, 55]]) { const L = etats(t => ({ corps: bras((t - 300) % pas < vie ? 1 : 0), etrangers: barre(62) }), 520); assert.ok(!L.includes('bloque'), `${vie} sur ${pas}`); assert.ok(L.slice(300 + pas + POULS + LU).every(e => e === 'usure'), `${vie} sur ${pas}`); }
});
test('241 a : « Bras bloqué » dit de tout ce qui ferme sa voie : Azur, un mur ou une plaie, et la phrase dit lequel', () => {
  const PLAIE = { j2: { ...codeAzur(bras(0).length, 0), mercisCicatrices: [...Array.from({ length: 4 }, () => [F.VIDE, 0, 0, 0]), [60, 52, 3, 900]] } }, motif = c => (c?.mot === 'bloque' ? c.motif.cause : null);
  assert.equal(etats(FERME, 380, motif)[380], 'rivale'); assert.equal(etats(MUR, 380, motif)[380], 'mur');
  // sa tête sur une plaie : une case voisine est libre, et rien n'y pousse
  const r = creerRessenti(), L = []; for (let tic = 300; tic <= 380; tic++) { const v = lire({ tic, ...PLAIE }); v.porteeLame[52 * W + 60] |= F.PL_PLAIE; r.trame(v); L.push(motif(r.modele.causes[0])); } assert.equal(L[80], 'plaie');
});
test('241 a : un mot écrit reste deux secondes ; un état plus fort prend sa place après deux secondes de suite, et pas avant', () => {
  // bloqué au tic 389, sa voie s'ouvre au tic 391 : le mot se lit jusqu'au tic 408
  const lu = etats(t => (t < 330 || t >= 391 ? {} : FERME()), 420); assert.deepEqual([388, 389, 389 + LU - 1, 389 + LU].map(t => lu[t] === 'bloque'), [false, true, true, false]);
  // Azur est à côté de son bout, un pas est libre, et le sucre lui manque ; au tic 400 elle tue une cellule à son bout, et un pouls durant « il s'use » est vrai
  const fort = etats(t => ({ corps: bras(t < 400 ? 1 : 0), etrangers: segment(62, 47, 62, 51).map(([a, b]) => [a, b, 2]) }), 430); assert.equal(fort[399], 'sucre'); assert.deepEqual([400, 400 + LU - 1, 400 + LU].map(t => fort[t]), ['sucre', 'sucre', 'usure']);
});
test('241 a : coupé, ou sa voie à peine ouverte, il ne dit rien à son épingle ; ce que dit la souris non plus n\'est pas « peu de sucre »', () => {
  const coupe = etats(() => ({ corps: [...bras(0), ...segment(63, 52, 70, 52)] }), 420); assert.deepEqual([...new Set(coupe.slice(300))], [null]);
  // une demi-seconde ouverte toutes les quatre et demie : deux secondes de pas libre en tout avant de parler du sucre
  const voie = etats(t => ((t - 300) % 45 < 5 ? {} : FERME()), 420); assert.notEqual(voie[392], 'sucre');
});
test('241 a : aucun mot ne reste plus d\'un pouls après que sa cause a cessé : les quatre états, vers chacun des autres et vers un bras qui avance', () => {
  const FIN = 380, AVANCE = t => ({ corps: bras(1 + Math.floor((t - FIN) / 8)) });
  const SANS_MUR = TABLE.filter(l => l[0] !== MUR);   // un mur ne naît pas en cours de partie
  for (const [pas, , etat] of SANS_MUR) for (const [apres, , suivant] of [...SANS_MUR, [AVANCE, null, 'rien']]) {
    if (etat === suivant) continue; const L = etats(t => (t < FIN ? pas(t) : apres(t)), FIN + 130); assert.equal(L[FIN - 1], etat, `${etat} d'abord`);
    // la dernière cellule morte au contact est encore de sa cause : elle compte de là
    const dernier = L.lastIndexOf(etat); assert.ok(dernier <= FIN + POULS, `${etat}, puis ${suivant} : jusqu'à ${dernier - FIN}`); if (suivant !== 'rien') assert.equal(L[FIN + 130], suivant, `${etat}, puis ${suivant}`);
  }
});
test('241 a : « S\'use contre Azur » écrit tard s\'en va à l\'heure : une seule cellule morte, il a un pouls, et n\'attend pas ses deux secondes', () => {
  // elle meurt au tic 312, il n'avance plus depuis 300 : son mot vient à 360, et sa cause cesse à 372
  const L = etats(t => ({ corps: bras(t < 312 ? 1 : 0), etrangers: barre(62) }), 400), R = suites(L).filter(q => q[0] !== null); assert.deepEqual(R[0], ['usure', 360]); assert.deepEqual(R[1], ['sucre', 312 + POULS]);
});
test('241 a : le mot ne clignote pas : le sucre et le tour d\'une autre se relaient d\'un tic à l\'autre, ou une voie s\'ouvre et se ferme, et le mot tient', () => {
  // (décision 278 b) la marque de la logique vaut une seconde entière ; forme d'avant : le mot tenait aussi quand l'autre ne passait plus d'abord un tic sur trois
  const relais = etats(t => ({ epingles: [APPEL, AUTRE], ordres: [ordre({ dabord: -5, servie: t % 3 === 0 ? 0 : 3 }), ordre({ servie: 20, tenues: Math.floor((t - 300) / 5) })] }), 480); assert.equal(suites(relais, 360).length, 1, JSON.stringify(suites(relais, 360))); assert.ok(['sucre', 'dabord'].includes(relais[360]), `${relais[360]}`);
  const voie = etats(t => ((t - 300) % 45 < 5 ? {} : FERME()), 520); assert.ok(suites(voie, 360).length <= 2, JSON.stringify(suites(voie, 360))); assert.equal(voie[520], 'sucre');
});
test('241 a : « L\'Appel 2 d\'abord » nomme l\'épingle, et non son rang : une autre levée, il suit son numéro ; elle levée, il se tait ou dit autre chose', () => {
  const UNE = { ...APPEL, numero: 1, x: 30, y: 30 }, trois = t => ({ epingles: t < 380 ? [UNE, APPEL, AUTRE] : t < 440 ? [APPEL, AUTRE] : [APPEL], ordres: t < 380 ? [ordre({ servie: 9, tenues: t }), ordre(), ordre({ servie: 40, tenues: t })] : t < 440 ? [ordre(), ordre({ servie: 40, tenues: t })] : [ordre()] });
  assert.deepEqual(mots(page(trois, 379)).filter(m => m[1] === 3), [['L\'Appel 3 d\'abord', 3]]); assert.deepEqual(mots(page(trois, 380)).filter(m => m[1] === 3), [['L\'Appel 2 d\'abord', 3]]);
  assert.doesNotMatch(JSON.stringify(mots(page(trois, 440))), /d'abord/); assert.deepEqual(mots(page(trois, 440 + POULS)), [['Bras affamé', 3]]);
});

// ---------------------------------------------------------------- la place : trois textes sur la carte, un seul près d'un contact
const service = (numero, x, y, o = {}) => ({ numero, rang: numero, x0: x - 3, y0: y, x1: x, y1: y, etat: 'plein', dabord: false, texte: null, nu: null, use: null, dans: null, type: F.TYPES_EPINGLE.etendue, garde: null, mot: null, mots: null, motsNus: null, route: false, coupe: null, rompu: false, ...o });
const cause = (numero, mot, o = {}) => ({ numero, cause: { usure: 'usure', bloque: 'rivale', dabord: 'dabord', sucre: 'sucre' }[mot], fin: 0, org: 2, rang: 2, reste: false, place: true, route: false, lent: mot === 'sucre' || mot === 'dabord', mot, motif: { cause: { usure: 'usure', bloque: 'rivale', dabord: 'dabord', sucre: 'sucre' }[mot], fin: 0, org: 2, rang: 2, reste: false, place: true, route: false, appel: true }, ...o });
/** La page où chaque épingle `[numero, x, y, état, service]` a cet état, et n'avance plus depuis `service.arret` tics (70) ; `K` : les contacts. */
const poser = (L, o = {}, K = [], tic = 300) => pageDe(lireContacts(K, { tic, gisements: [], taches: [], epingles: L.map(([numero, x, y]) => ({ numero, x, y, t0: 100 })) }), { ...o, modele: m => { for (const [n, x, y, mot, s] of L) { m.services.push(service(n, x, y, s)); if (mot) m.causes.push(cause(n, mot, { depuis: 300 - (s?.arret ?? 70) })); } } });
test('241 a : sans place pour le mot, pas de signe : trois textes au plus sur la carte, dans l\'ordre de la table ; ta Morsure aussi se tait plutôt que de n\'être qu\'une image', () => {
  const L = [[1, 30, 30, 'sucre'], [2, 30, 70, 'dabord'], [3, 60, 20, 'bloque'], [4, 45, 85, 'usure'], [5, 85, 85, null, { dans: 60 }]], q = poser(L); assert.deepEqual(marques(q).map(s => s.numero).sort(), [3, 4, 5]); assert.ok(marques(q).every(s => s.texte !== null));
  const ecrit = (x, y) => ({ genre: 'gain', texte: 'un mot', x, y, l: 80, h: 20 }), plein = { mots: [ecrit(900, 700), ecrit(950, 800), ecrit(300, 700)] }; assert.deepEqual(marques(poser(L, plein)), []); assert.match(net(poser(L, plein).au(30, 30)), /Ce bras a faim/, 'il reste à la souris');
  assert.deepEqual(marques(poser([[1, 60, 40, null, { type: F.TYPE_MORSURE, rang: undefined, dans: 80 }]], plein)), []); assert.equal(marques(poser([[1, 60, 40, null, { type: F.TYPE_MORSURE, rang: undefined, dans: 80 }]])).length, 1);
});
test('241 a : trois places, plus de bras : un mot lu un pouls laisse la sienne à celui qui n\'a pas encore parlé, et rien ne tourne ensuite ; un état neuf se lit à son tour', () => {
  const signes = creerSignes(), E = [[1, 30, 30], [2, 30, 70], [3, 60, 20], [4, 45, 85]], vus = [], joue = (de, a, etat = () => 'sucre') => { for (let tic = de; tic <= a; tic += 5) vus.push([tic, marques(poser(E.map(([n, x, y]) => [n, x, y, etat(n)]), { signes }, [], tic)).map(s => s.numero).sort().join('')]); return vus.at(-1)[1]; };
  assert.equal(joue(300, 300 + POULS - 5), '123'); assert.equal(joue(300 + POULS, 300 + POULS + 5), '124', 'le quatrième a sa place'); assert.equal(joue(370, 520), '124', 'tous lus : plus rien ne bouge');
  assert.deepEqual([...new Set(vus.map(v => v[1]))], ['123', '124']);
  // le troisième change d'état : un mot neuf, à lire
  assert.match(joue(525, 530, n => (n === 3 ? 'bloque' : 'sucre')), /3/); assert.equal(marques(poser(E.map(([n, x, y]) => [n, x, y, n === 3 ? 'bloque' : 'sucre']), { signes }, [], 535)).find(s => s.numero === 3).etat, 'bloque');
  // à états neufs, l'ordre de la table ; un bras reparti puis arrêté de nouveau recommence
  assert.equal(marques(poser(E.map(([n, x, y]) => [n, x, y, n === 4 ? 'usure' : 'sucre']))).some(s => s.numero === 4), true);
});
test('241 a, le tour : un mot qui a cédé ne revient pas de dix secondes pour la même cause, même quand une place se libère ; sa cause changée, il se dit', () => {
  // (décision 247, ajout du directeur) forme d'avant : pour la même cause, il ne revenait jamais
  const signes = creerSignes(), E = [[1, 30, 30], [2, 30, 70], [3, 60, 20], [4, 45, 85]]; let tic = 300; const la = (n, qui = [1, 2, 3, 4], etat = () => 'sucre') => { let q = null; for (const fin = tic + n; tic < fin; tic += 5) q = marques(poser(E.filter(([k]) => qui.includes(k)).map(([k, x, y]) => [k, x, y, etat(k)]), { signes }, [], tic)).map(s => s.numero).sort().join(''); return q; };
  assert.equal(la(POULS), '123'); assert.equal(la(10), '124'); assert.equal(la(30, [1, 3, 4]), '14', 'une place libre, et le troisième a cédé la sienne'); assert.equal(la(55, [3, 4]), '4');
  assert.equal(la(5, [3, 4], k => (k === 3 ? 'bloque' : 'sucre')), '34', 'une autre cause'); assert.equal(la(100, [3, 4], k => (k === 3 ? 'bloque' : 'sucre')), '34', 'lu, il reste : personne n\'attend'); assert.equal(la(5, [4]), '4'); assert.equal(la(5, [3, 4]), '34', 'son bras est reparti, puis arrêté de nouveau');
  // sa cause change juste après qu'il a cédé : le mot neuf se lit, puis il reste, sans payer les dix secondes du mot d'avant (247)
  const tot = creerSignes(), G = [[1, 30, 30], [2, 30, 70], [3, 60, 20], [4, 45, 85]], voit = (t, qui, etat) => marques(poser(G.filter(([k]) => qui.includes(k)).map(([k, x, y]) => [k, x, y, k === 3 ? etat : 'sucre']), { signes: tot }, [], t)).map(s => s.numero).sort().join('');
  for (let t = 300; t < 360; t += 5) assert.equal(voit(t, [1, 2, 3, 4], 'sucre'), '123'); assert.equal(voit(360, [1, 2, 3, 4], 'sucre'), '124'); for (let t = 365; t < 480; t += 5) assert.equal(voit(t, [1, 3, 4], 'bloque'), '134', `${t}`);
  // sa cause a changé, puis un autre arrive : son mot neuf n'a pas été lu, c'est un mot lu qui part
  const neuve = creerSignes(), F = [[1, 30, 30], [2, 30, 70], [3, 60, 20], [4, 45, 85]], ici = (t, n, etat) => marques(poser(F.slice(0, n).map(([k, x, y]) => [k, x, y, k === 1 ? etat : 'bloque']), { signes: neuve }, [], t)).map(s => s.numero).sort().join('');
  for (let t = 300; t < 400; t += 5) assert.equal(ici(t, 3, 'bloque'), '123'); assert.equal(ici(400, 3, 'sucre'), '123'); assert.equal(ici(405, 4, 'sucre'), '124');
  // poussé par un texte plus pressé, il n'a pas cédé son tour : il revient avec sa place
  const autre = creerSignes(), plein = { mots: [{ genre: 'gain', texte: 'un mot', x: 900, y: 700, l: 80, h: 20 }] }, page = (t, o = {}) => marques(poser([[1, 30, 30, 'sucre'], [2, 30, 70, 'sucre'], [3, 60, 20, 'sucre']], { signes: autre, ...o }, [], t)).map(s => s.numero).sort().join('');
  for (let t = 300; t < 400; t += 5) assert.equal(page(t), '123'); assert.equal(page(400, plein), '12'); assert.equal(page(405, plein), '12'); assert.equal(page(410), '123');
});
test('247 : un mot lu qui a cédé revient pour la même cause après dix secondes, quand une place est libre ; une place perdue, il attend dix secondes encore ; une partie reprise plus tôt n\'attend pas', () => {
  const signes = creerSignes(), E = [[1, 30, 30], [2, 30, 70], [3, 60, 20], [4, 45, 85]], plein = [{ genre: 'gain', texte: 'un mot', x: 900, y: 700, l: 80, h: 20 }], la = (de, a, qui = [1, 3, 4], mots = []) => { const vus = new Set(); for (let t = de; t <= a; t += 5) vus.add(marques(poser(E.filter(([k]) => qui.includes(k)).map(([k, x, y]) => [k, x, y, 'sucre']), { signes, mots }, [], t)).map(s => s.numero).sort().join('')); return [...vus]; };
  la(300, 355, [1, 2, 3, 4]); assert.deepEqual(la(360, 365, [1, 2, 3, 4]), ['124'], 'le troisième cède au tic 360'); assert.deepEqual(la(370, 455), ['14'], 'une place est libre, dix secondes ne sont pas passées'); assert.deepEqual(la(460, 600), ['134'], 'il revient, et il reste');
  // un texte plus pressé prend sa place : c'est lui qui part ; elle se libère aussitôt, il ne revient pas d'une image à l'autre
  assert.deepEqual(la(605, 605, [1, 3, 4], plein), ['14']); assert.deepEqual(la(610, 700), ['14']); assert.deepEqual(la(705, 720), ['134']);
  assert.deepEqual(la(725, 725, [1, 3, 4], plein), ['14']); assert.deepEqual(la(300, 300), ['134'], 'reprise');
});
test('241 a, le tour : « Bras coupé » ne cède jamais : c\'est le seul qui attend un geste, et sa disparition se lirait « c\'est réparé »', () => {
  const signes = creerSignes(), L = [[9, 85, 30, null, { coupe: { bout: 0, ax: 80, ay: 30, x: 76, y: 30, masse: 9 }, rompu: true }], [1, 30, 30, 'sucre'], [2, 30, 70, 'sucre'], [3, 60, 20, 'usure'], [4, 45, 85, 'bloque'], [5, 85, 85, 'dabord']], dits = new Set();
  for (let tic = 300; tic < 300 + 6 * POULS; tic += 5) { const q = poser(L, { signes }, [], tic); assert.equal(q.signes.pose.filter(s => s.genre === 'brasCoupe' && net(s.texte) === 'Bras coupé').length, 1, `${tic}`); for (const s of marques(q)) dits.add(s.numero); assert.ok(q.signes.pose.filter(s => s.texte !== null).length <= 3); }
  assert.deepEqual([...dits].sort(), [1, 2, 3, 4, 5], 'les autres ont tous parlé');
});
test('241 a : « S\'use contre Azur » était dit, un combat s\'ouvre à côté : le mot s\'en va à la même image, et rien n\'en reste', () => {
  const signes = creerSignes(); assert.equal(marques(poser([[1, 63, 50, 'usure']], { signes })).length, 1); assert.deepEqual(marques(poser([[1, 63, 50, 'usure']], { signes }, [[66, 52, 1]], 305)), []);
});
test('241 a : « S\'use contre Azur » se tait quand le mot d\'un combat est à moins de six cases de son épingle ou de son bout ; plus loin, il se dit', () => {
  const K = [[66, 52, 1]], pres = poser([[1, 63, 50, 'usure']], {}, K), loin = poser([[1, 30, 30, 'usure']], {}, K), bout = poser([[1, 30, 30, 'usure', { x0: 65, y0: 52 }]], {}, K);
  for (const q of [pres, loin, bout]) assert.equal(q.signes.pose.filter(s => s.genre === 'perte').length, 1, 'le mot du combat est là'); assert.deepEqual([pres, loin, bout].map(q => mots(q).map(m => m[0])), [[], ['S\'use contre Azur'], []]);
  assert.deepEqual(mots(poser([[1, 63, 50, 'bloque']], {}, K)).map(m => m[0]).filter(m => /use/.test(m)), []); assert.equal(marques(poser([[1, 63, 50, 'usure']])).length, 1, 'sans combat, il se dit');
});
test('241 a, la suite : ce silence dure dix secondes d\'arrêt, pas plus : le combat vient de s\'ouvrir et parle pour le bras ; après, le joueur regarde son épingle, et son mot s\'y pose', () => {
  const K = [[66, 52, 1]], de = arret => poser([[1, 63, 50, 'usure', { arret }]], {}, K), tot = de(99), tard = de(100); assert.deepEqual([tot, tard].map(q => mots(q).map(m => m[0])), [[], ['S\'use contre Azur']]);
  // le mot du combat garde sa place, et celui du bras se pose à plus de six cases du contact : un seul texte y est (204-1)
  const [a, b] = [tot, tard].map(q => q.signes.pose.find(s => s.genre === 'perte')); assert.deepEqual([b.x, b.y], [a.x, a.y]); assert.equal(marques(tard)[0].proche, false); assert.equal(tard.signes.pose.filter(s => s.texte !== null && s.proche).length <= 1, true);
  assert.deepEqual(mots(poser([[1, 30, 30, 'usure', { x0: 65, y0: 52, arret: 100 }]], {}, K)).map(m => m[0]), ['S\'use contre Azur'], 'par son bout aussi');
  // l'arrêt se compte de sa dernière avance, et non de la dernière cellule morte
  const r = creerRessenti(), avance = t => ({ corps: bras(t < 340 ? 0 : Math.floor((t - 340) / 6) % 2 === 0 ? 2 : 1), etrangers: barre(63) }); for (let tic = 300; tic <= 420; tic++) r.trame(lire({ tic, ...avance(tic) })); const c = r.modele.causes.find(q => q.numero === 3); assert.equal(c.mot, 'usure'); assert.equal(c.depuis, 340);
});
/** Le mot du combat, l'épingle là mais son bras sans mot. */
const seulAvec = (K, L, o) => poser(L.map(([n, x, y]) => [n, x, y, null]), o, K).signes.pose.find(s => s.genre === 'perte');
test('241 a et 225 : le mot d\'un bras ne déplace ni « Tu perds ici » ni « Bras coupé » : il leur laisse la place à la même image', () => {
  for (const [l, h] of TAILLES) {
    const K = [[66, 52, 1]], seul = pageDe(lireContacts(K, { gisements: [], taches: [] }), { l, h }), m = seul.signes.pose.find(s => s.genre === 'perte'); assert.ok(m, `${l}`);
    // une épingle dont le mot, seul, se poserait sur la place de celui du combat
    let essais = 0, dits = 0; for (const dx of [-4, 0, 4]) for (const dy of [-1, 0, 1]) {
      const c = seul.camera.echelle, x = Math.round(52 + (m.x - versEcran(seul.camera, 52.5, 52.5).x) / c) + dx, y = Math.round(52 + (m.y + 27 - versEcran(seul.camera, 52.5, 52.5).y) / c) + dy; if (x < 2 || y < 2 || x > 101 || y > 101) continue; const signes = creerSignes(), L = [[1, x, y, 'sucre']];
      poser(L, { l, h, signes }); const q = poser(L, { l, h, signes }, K), n = q.signes.pose.find(s => s.genre === 'perte'), b = marques(q)[0]; assert.ok(n, `${l}, ${dx}, ${dy}`); essais++;
      if (b !== undefined) dits++; if (b !== undefined) assert.ok(Math.abs(b.x - n.x) >= (b.l + n.l) / 2 - 1 || Math.abs(b.y - n.y) >= (b.h + n.h) / 2 - 1, `${l}, ${dx}, ${dy} : l'un sur l'autre`);
    }
    assert.ok(essais > 0 && dits > 0, `${l} : ${dits} mots sur ${essais}`);
    // le mot du bras, seul, couvre la place de celui du combat : au combat la même place que sans lui, et le mot du bras s'en va à la même image
    let couverts = 0; const c = seul.camera.echelle; for (let dx = -8; dx <= 8 && couverts < 3; dx += 2) for (let dy = -4; dy <= 4 && couverts < 3; dy++) {
      const x = Math.round(52 + (m.x - versEcran(seul.camera, 52.5, 52.5).x) / c) + dx, y = Math.round(52 + (m.y - versEcran(seul.camera, 52.5, 52.5).y) / c) + dy; if (x < 2 || y < 2 || x > 101 || y > 101) continue; const signes = creerSignes(), L = [[1, x, y, 'sucre']];
      const [a] = marques(poser(L, { l, h, signes })); if (a === undefined || Math.abs(a.x - m.x) >= (a.l + m.l) / 2 || Math.abs(a.y - m.y) >= (a.h + m.h) / 2) continue; const q = poser(L, { l, h, signes }, K), n = q.signes.pose.find(s => s.genre === 'perte'), b = marques(q)[0]; if (n === undefined) continue; couverts++;
      const ici = seulAvec(K, L, { l, h }); assert.deepEqual([n.x, n.y], [ici.x, ici.y], `${l}, ${dx}, ${dy} : le mot du combat a bougé`); if (b !== undefined) assert.ok(Math.abs(b.x - n.x) >= (b.l + n.l) / 2 || Math.abs(b.y - n.y) >= (b.h + n.h) / 2, `${l}, ${dx}, ${dy} : l'un sur l'autre`);
    }
    assert.ok(couverts > 0, `${l} : aucun mot de bras ne couvre la place`);
  }
});

// ---------------------------------------------------------------- la même chose à la souris, en bas et dans la feuille
test('241 a : la souris, la ligne du bas et la feuille disent la phrase longue du mot de la carte, et la feuille le geste', () => {
  const sucre = page(RIEN, 360), LENT = 'Ce bras a faim : il pousse lentement.'; assert.equal(net(sucre.au(80, 52)), LENT); assert.equal(feuille(sucre)[0], `${LENT} Prends d'abord un flocon plus près.`);
  const deux = page(DEUX, 360), APRES = 'L\'épingle 2 passe d\'abord : ce bras pousse lentement.'; assert.equal(net(deux.au(80, 52)), `Épingle 1. ${APRES}`); assert.equal(feuille(deux)[0], `${APRES} Lève l'autre, ou donne [D'abord] à celle-ci.`); assert.equal(feuille(deux, NOTIONS.filter(n => n !== 'priorite'))[0], `${APRES} Lève-la, ou attends qu'elle arrive.`);
  assert.equal(feuille(deux).filter(t => /passe d'abord/.test(t)).length, 1);
  // (refondu, relecture du 27/12 (249 c) : formes d'avant : « Mords-la ou coupe-la ici. » et « Mords-la, ou rappelle ton bras. »)
  assert.match(net(page(FERME, 360).au(80, 52)), /^Azur lui barre le passage\. Touche-la ici, puis \[Morsure\]/); assert.match(net(page(MUR, 360).au(80, 52)), /^Un mur l'arrête\./); assert.match(net(page(USE, 400).au(80, 52)), /^Ce bras s'use contre Azur\. Touche-la, puis \[Morsure\]/); assert.match(feuille(page(USE, 400))[0], /^Ce bras s'use contre Azur\. Touche-la, puis \[Morsure\]/);
  // deux épingles au même sucre : aucune ne passe d'abord
  const egales = feuille(page(() => ({ epingles: [APPEL, AUTRE], ordres: [ordre(), ordre()] }), 360))[0]; assert.equal(egales, `${LENT} Garde moins d'Appels à la fois.`);
  for (const t of [LENT, APRES, egales, feuille(sucre)[0], feuille(deux)[0], feuille(deux, NOTIONS.filter(n => n !== 'priorite'))[0]]) conforme(t);
});
test('241 a : le mot de la carte et la phrase forte ne se contredisent jamais : quel que soit le tic, la souris parle du mot', () => {
  const DE = { 'S\'use contre Azur': /s'use contre/, 'Bras bloqué': /lui barre|l'arrête/, 'L\'Appel 2 d\'abord': /passe d'abord/, 'Bras affamé': /[Ss]ucre|a faim/ };
  const pas = t => (t < 480 ? DEUX(t) : t < 560 ? { ...DEUX(t), ...FERME() } : t < 640 ? { ...DEUX(t), ...USE(t) } : DEUX(t)); const vus = new Set(), ressenti = creerRessenti();
  for (let t = 300; t <= 760; t++) { const v = lire({ tic: t, ...pas(t) }); if (t < 360 || t % 8 !== 0) { ressenti.trame(v); continue; } const q = pageDe(v, { ressenti }), [m] = marques(q); if (m === undefined) continue; const mot = net(m.texte); vus.add(mot); assert.match(net(q.au(80, 52)), DE[mot], `${t} : ${mot}`); assert.match(net(q.signes.phraseSous(m.x, m.y)), DE[mot]); assert.match(feuille(q)[0], DE[mot], `${t} : feuille`); }
  assert.ok(vus.size >= 3, [...vus].join());
});
test('241 a : la première fois d\'un mot a ce mot pour titre, et pour phrase celle de la souris', () => {
  for (const [pas, mot, cle] of [[RIEN, 'Bras affamé', 'attend'], [DEUX, 'L\'Appel 2 d\'abord', 'passe'], [FERME, 'Bras bloqué', 'bloque'], [USE, 'S\'use contre Azur', 'bloque']]) {
    const q = page(pas, 400), rang = SIGNES_DITS.indexOf(cle), o = q.signes.premiers[rang]; assert.ok(o !== null, mot); const P = creerPremieres({ vus: (1 << SIGNES_DITS.length) - 1 & ~(1 << rang) }); for (let t = 0; t <= 20; t++) P.trame(400 + t, 40 + t / 10, q.signes);
    assert.equal(net(P.bulle()?.titre), mot); assert.equal(net(P.bulle()?.texte), net(q.signes.phraseSous(o.x, o.y)));
  }
  // « Bras bloqué » et « S'use contre Azur » ont la même première fois : le mot change sous la phrase, et son titre avec lui
  const P = creerPremieres(), la = (texte, dit) => ({ premiers: SIGNES_DITS.map(c => (c === 'bloque' ? { genre: 'bras', nom: 'mot', texte, wx: 60, wy: 40 } : null)), phraseDuSigne: () => dit }); for (let t = 0; t <= 20; t++) P.trame(t, t / 10, la('Bras bloqué', 'Un mur l\'arrête.'));
  assert.equal(P.bulle().titre, 'Bras bloqué'); P.trame(21, 2.1, la('S\'use contre Azur', 'Il s\'use contre Azur.')); assert.deepEqual([P.bulle().titre, P.bulle().texte], ['S\'use contre Azur', 'Il s\'use contre Azur.']);
});
