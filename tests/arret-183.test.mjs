// Décision 183 du J3 (cahier, § 0.65), points (a) à (c) : un Appel qui n'avance plus dit ce qui l'arrête. Le vrai joueur : « les appels ne marchent plus sans
// explication » ; l'écran répétait la plainte (« il n'avance plus ») sans la raison. Le quatrième joueur neuf (docs/v2/s1, partie 13 ;
// tests/donnees/neuf-d-contact-13.json) pose vers 3:12 un Appel qui, coupe faite, attend vingt-six secondes devant une plaie fraîche : rien à l'écran ne l'explique.
// Mutations qui doivent faire échouer un essai : tools/sondes/mutations-s2e.mjs, série F.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as F from '../src/interface/lecteur-trame.js';
import { prendreTrame, rendreTrame } from '../src/jeu/partie.js';
import { creerCamera, poserBoite, redimensionner, versEcran } from '../src/interface/camera.js';
import { creerRessenti, placerRessenti } from '../src/interface/ressenti.js';
import { disposition, feuilleDe, modeleHud } from '../src/interface/hud.js';
import { readFileSync } from 'node:fs';
import { trameEveil, goutte, segment } from './aides/eveil-trame.mjs';
import { codeAzur } from './aides/gestes-s1.mjs';
import { rejouerNeuf } from './aides/rejeu-neuf.mjs';
import { relever, decrireManques } from './aides/lexique.mjs';
import { creerJuge } from '../tools/sondes/arret-183.mjs';

const AZUR = 2, W = 104, net = t => t.replaceAll('\u00a0', ' '), conforme = t => { const m = relever(t); assert.deepEqual(m, [], decrireManques(t, m)); };
const TETE = [66, 52], APPEL = { numero: 3, x: 80, y: 52, t0: 100, type: F.TYPES_EPINGLE.etendue };
const CORPS = [...goutte(52, 52), ...segment(55, 52, ...TETE)];   // un bras droit vers l'est ; sa tête en (66, 52), l'Appel en (80, 52)
const BARRE = segment(67, 48, 67, 56).map(([x, y]) => [x, y, AZUR]);   // les trois cellules plus proches de l'Appel que la tête sont à Azur
const ordre = ({ o = 2, dabord = 0, servie = 1, tenues = 0, sans = 60, seuil = 1, reste = 240 } = {}) => { const l = new Array(F.OR_LARGEUR).fill(-1); l[0] = o; l[1] = dabord; l[2] = servie; l[3] = tenues; l[4] = sans; l[5] = 0; l[6] = 0; l[15] = seuil; l[16] = reste; return l; };
// (Refondu à la décision 190 (a), § 0.72 : « il attend du sucre » se dit après dix secondes, et non cinq. Forme d'avant : le mot s'écrivait dès `sans: 60`, comme les cinq
// autres causes. Les essais qui l'attendent donnent dix secondes au bras ; les autres causes gardent `sans: 60`. La septième, « l'épingle 2 passe d'abord » : neuf-190.
// (190-1) Une épingle servie, elle, n'attend du sucre qu'à dix-huit secondes : `servie: 0` là où il est attendu ; forme d'avant : `servie` à 1 partout. Sans pointe servie,
// l'étiquette dit « en attente » tant que rien ne l'arrête (S1-09), où elle ne disait rien.)
const DIX = { ordres: [ordre({ sans: 100, servie: 0 })] }, ATTENTE = 'en attente';
const PLAIE = (x, y, fin, rayon = 3) => [...Array.from({ length: 4 }, () => [F.VIDE, 0, 0, 0]), [x, y, rayon, fin]];
/**
 * Une trame : `murs`, `gris` et `visent` ([x, y]) écrits après coup. (Décision 185) `visent` : les pointes qui visent une cellule dans une plaie (PL_PLAIE, champ 53),
 * écrites par la règle ; `plaies` : les cercles du champ 28, qui ne donnent plus que le temps. Forme d'avant : les cercles seuls disaient la plaie.
 */
function lire({ corps = CORPS, etrangers = [], murs = [], gris = [], plaies = null, visent = [], ordres = [ordre()], epingles = [APPEL], j2 = {}, ...o } = {}) {
  const v = F.creerLecteur().lire(trameEveil({ corps, etrangers, epingles, jetons: { libres: 1 }, tic: 300, s1: { ordres }, j2: { ...codeAzur(corps.length, etrangers.length), ...(plaies ? { mercisCicatrices: plaies } : {}), ...j2 }, ...o }));
  v.revele.forEach((_, i) => { if (v.proprio[i] !== 255) v.revele[i] = 1; });
  for (const [x, y] of murs) v.proprio[y * W + x] = 255;
  for (const [x, y] of visent) v.porteeLame[y * W + x] |= F.PL_PLAIE;
  for (const [x, y] of gris) v.cellules[F.CE_LARGEUR * (y * W + x) + F.CE_SAT] = F.SAT_LAMBEAU;
  return v;
}
const cameraDe = (v, L = 1400, H = 966) => { const c = creerCamera({ largeur: v.W, hauteur: v.H, j2: true }); redimensionner(c, L, H); poserBoite(c, { cx: v.W / 2, cy: v.H / 2, rayon: v.W / 2 - 2 }); return c; };
const LARGE = [1400, 966], TELEPHONE = [390, 844];
/** Les mots que la toile pose aux épingles, `[texte, alerte]`. */
const mots = (r, v, taille = LARGE, o = {}) => { const c = cameraDe(v, ...taille); return placerRessenti(r.modele, c, (x, y) => versEcran(c, x + 0.5, y + 0.5), { mesurer: t => 7.5 * t.length + 8, ...o }).etiquettes.filter(e => e.genre === 'usure' || e.genre === 'service').map(e => [net(e.texte), e.alerte]); };
/** Le ressenti après ces trames, l'une après l'autre. */
const suite = (...L) => { const r = creerRessenti(); let v = null; for (const o of L) { v = lire(o); r.trame(v); } return { r, v }; };
const premier = (r, v, taille = LARGE) => mots(r, v, taille)[0]?.[0] ?? null;
const dit = (o, taille = LARGE) => { const { r, v } = suite(o); return mots(r, v, taille); };
const seul = o => dit(o)[0]?.[0] ?? null;
const OPTIONS = { notions: ['appel', 'poussee', 'priorite', 'tenir', 'coupe', 'morsure'], actes: [] };
const feuille = (r, v, numero = 3) => feuilleDe(v, { genre: 'epingle', numero }, { ...OPTIONS, arrets: r.modele.arrets ?? [] }).pourquoi.map(net);

// chaque cause : ses trames, son mot sur la carte, ce que sa feuille ajoute
const ENCLOS = [...segment(77, 49, 83, 49), ...segment(77, 55, 83, 55), ...segment(77, 50, 77, 54), ...segment(83, 50, 83, 54)];
const CAUSES = {
  coupe: [[{ corps: [...goutte(52, 52), ...segment(55, 52, 60, 52), ...segment(63, 52, ...TETE)] }], 'Ce bras est coupé de ton cœur', 'Seul, il ne pousse plus. Pose un Appel dessus : ton corps le recoud.'],
  plaie: [[{ plaies: PLAIE(...TETE, 420), visent: [TETE] }], 'Une plaie l\'arrête encore 0:12', 'Rien ne pousse sur une plaie fraîche. Attends, ou appelle d\'un autre côté.'],
  // (refondu, relecture du 27/12 (249 c) : le geste a le nom de son bouton, ici et plus bas ; forme d'avant : « Mords-la ou coupe-la ici. » « Mords-la, ou rappelle ton bras. » et, d'un bras coupé, « Mords-le »)
  rivale: [[{ etrangers: BARRE }], 'Azur lui barre le passage', 'Touche-la ici, puis [Morsure], ou coupe-la avec [Lame].'],
  mur: [[{ murs: ENCLOS }], 'Un mur l\'arrête', 'Appelle au coin du mur, puis derrière.'],
  usure: [[{ corps: [...CORPS, [67, 52]], etrangers: [[68, 53, AZUR]], tic: 299, ordres: [ordre({ sans: 0 })] }, { etrangers: [[68, 53, AZUR]] }], 'Ce bras s\'use contre Azur', 'Touche-la, puis [Morsure], ou rappelle ton bras.'],
  sucre: [[DIX], 'Il attend du sucre', 'Ce bras a faim : garde moins d\'Appels à la fois, ou prends un flocon plus près.'],   // (249 a, 1) forme d'avant : « Peu de sucre arrive au bout de ce bras. Garde… »
};

test('183 (a), 190 (a) : après cinq secondes sans avancer, dix pour le sucre, l\'Appel dit laquelle des six causes l\'arrête, à la pointe, aux deux tailles ; sa feuille dit quoi faire', () => {
  for (const [nom, [trames, mot, remede]] of Object.entries(CAUSES)) for (const taille of [LARGE, TELEPHONE]) {
    const { r, v } = suite(...trames);
    assert.deepEqual(mots(r, v, taille), [[mot, false]], `${nom}, ${taille.join(' × ')}`);
    assert.equal(feuille(r, v)[0], `${mot}. ${remede}`, nom); conforme(mot); conforme(`${mot}. ${remede}`);
  }
});

test('183 (a) : la page donne au panneau ce que le ressenti a lu ; sans rien qui arrête l\'Appel, la feuille ne change pas', () => {
  const { r, v } = suite({ etrangers: BARRE }), modele = arrets => modeleHud({ vue: v, etat: { feuille: { genre: 'epingle', numero: 3 } }, camera: cameraDe(v), disposition: disposition(...LARGE, { u1: true, j2: true }), notions: OPTIONS.notions, ...(arrets ? { arrets } : {}) }).feuille.pourquoi.map(net);
  assert.deepEqual(modele(r.modele.arrets), ['Azur lui barre le passage. Touche-la ici, puis [Morsure], ou coupe-la avec [Lame].', ...modele(null)]);
  // (la suite n'ouvre pas principal.js : sa ligne s'y lit)
  assert.match(readFileSync(new URL('../src/jeu/principal.js', import.meta.url), 'utf8'), /arrets: ressenti\.modele\.arrets/);
});

// (les essais de ce fichier refondus, décision 186 d et e du J3, § 0.68 : une épingle s'éteint, un bras s'use, et un côté se dit « la droite » ; formes d'avant :
// « Ton Appel s'éteint dans 0:12 : … », « S'use dans 0:12 : … », « vers l'est », « vers le bas »)
test('183 (a) : pas avant cinq secondes, ni une fois arrivé sur l\'Appel ; Tenir, Relier et la Morsure gardent leurs mots', () => {
  assert.deepEqual(dit({ etrangers: BARRE, ordres: [ordre({ sans: 49 })] }), []); assert.deepEqual(dit({ etrangers: BARRE, ordres: [ordre({ sans: 50 })] }), [['Azur lui barre le passage', false]]);
  assert.deepEqual(dit({ ordres: [ordre({ sans: 99, servie: 0 })] }), [[ATTENTE, false]]); assert.deepEqual(dit({ ordres: [ordre({ sans: 100 })] }), []); assert.deepEqual(dit(DIX), [['Il attend du sucre', false]]);
  assert.deepEqual(dit({ corps: [...CORPS, ...segment(67, 52, 80, 52)], ordres: [ordre({ sans: 100 })] }), [], 'arrivé');
  const seule = (type, o) => dit({ etrangers: BARRE, epingles: [{ ...APPEL, type }], ordres: [ordre({ o, sans: 200, reste: 120 })] });
  assert.deepEqual(seule(F.TYPE_MORSURE, 5), [['Ta Morsure s\'éteint dans 0:12 : elle ne prend rien', true]]);
  assert.deepEqual(seule(F.TYPES_EPINGLE.relier, 7), [['Ton Appel s\'éteint dans 0:12 : il n\'avance plus', true]]);
});

test('183 (a) : quand l\'Appel s\'éteint, la cause remplace « il n\'avance plus » ; à l\'étroit, la cause reste, le temps part ; une Route dit « elle »', () => {
  const tard = { ordres: [ordre({ sans: 200, reste: 120 })] };
  for (const [nom, [trames, mot]] of Object.entries(CAUSES)) {
    const bas = mot[0].toLowerCase() + mot.slice(1), cause = nom === 'rivale' ? mot : bas, L = [...trames.slice(0, -1), { ...trames.at(-1), ...tard }];
    { const { r, v } = suite(...L); assert.deepEqual(mots(r, v), [[`Ton Appel s'éteint dans 0:12 : ${cause}`, true]], nom); }
    { const { r, v } = suite(...L); assert.ok([`Ton Appel s'éteint dans 0:12 : ${cause}`, `S'éteint dans 0:12 : ${cause}`, mot].includes(premier(r, v, TELEPHONE)), `${nom} au téléphone : ${premier(r, v, TELEPHONE)}`); const t = premier(r, v, [260, 640]); assert.ok((nom === 'mur' ? [`S'éteint dans 0:12 : ${cause}`, mot] : [mot]).includes(t), `${nom} à l'étroit : ${t}`); }
  }
  const route = { epingles: [{ ...APPEL, type: F.TYPES_EPINGLE.route }], ordres: [ordre({ o: 4, sans: 200, reste: 120 })] };
  assert.deepEqual(dit(route), [['Ta Route s\'éteint dans 0:12 : elle attend du sucre', true]]); assert.deepEqual(dit({ ...route, etrangers: BARRE }), [['Ta Route s\'éteint dans 0:12 : Azur lui barre le passage', true]]);
  // le jalon suivant : une autre distance, donc une autre cause, tout de suite
  { const { r, v } = suite({ ...route, etrangers: BARRE }, { ...route, etrangers: BARRE, epingles: [{ ...route.epingles[0], x: 52, y: 80 }], tic: 301 }); assert.equal(premier(r, v), 'Ta Route s\'éteint dans 0:12 : elle attend du sucre'); }
});

test('183 (a) : une seule cause à la fois, la première vraie dans l\'ordre bras coupé, plaie, rivale, mur, usure, sucre', () => {
  const COUPE = CAUSES.coupe[0][0].corps, plaies = PLAIE(...TETE, 420), visent = [TETE];
  assert.equal(seul({ corps: COUPE, plaies, visent, etrangers: BARRE }), CAUSES.coupe[1]);
  // la plaie ferme la cellule d'en face, Azur les deux autres : quand la plaie finit, le bras passe
  const DEUX = [[67, 51, AZUR], [67, 53, AZUR]];
  assert.equal(seul({ plaies, visent, etrangers: DEUX }), CAUSES.plaie[1]); assert.equal(seul({ plaies, etrangers: BARRE }), CAUSES.rivale[1], 'la plaie sous son corps n\'arrête rien');
  // (décision 185) une pointe ne vise qu'une cellule : dans la plaie, rien ne pousse, même si ses voisines sont libres ; un cercle qui la couvre sans qu'elle bute ne dit rien
  assert.equal(seul({ plaies: PLAIE(67, 52, 420, 1), visent }), CAUSES.plaie[1]); assert.equal(seul({ plaies, ...DIX }), CAUSES.sucre[1]);
  // une pointe qui bute loin de la tête de ce bras n'est pas ce qui l'arrête
  assert.equal(seul({ plaies, visent: [[52, 49]], ...DIX }), CAUSES.sucre[1]);
  // une cellule libre et sans plaie : ni la plaie ni la rivale ne l'arrêtent ; un coin tenu par Azur, lui, ferme le pas en diagonale
  assert.equal(seul({ etrangers: DEUX, ...DIX }), CAUSES.sucre[1]); assert.equal(seul({ plaies: PLAIE(67, 56, 420), ...DIX }), CAUSES.sucre[1]);
  assert.equal(seul({ etrangers: [[67, 52, AZUR]] }), CAUSES.rivale[1]);
  const morte = { corps: [...CORPS, [67, 52]], etrangers: BARRE.filter(c => c[1] !== 52), tic: 299, ordres: [ordre({ sans: 0 })] };
  // (décision 233 a, lot T2b-13) elle avait un pas libre au tic d'avant, et elle est morte contre Azur : il s'use, un pouls durant ; ensuite elle barre. Forme d'avant : « elle barre » dès ce tic
  { const { r, v } = suite(morte, { etrangers: BARRE }); assert.equal(premier(r, v), CAUSES.usure[1], 'elle a pris la place : il s\'use'); }
  { const { r, v } = suite(morte, ...Array.from({ length: 101 }, (_, k) => ({ etrangers: BARRE, tic: 300 + k }))); assert.equal(premier(r, v), CAUSES.rivale[1], 'un pouls plus tard : elle barre'); }
  // deux rivales barrent : celle qui ferme le plus de pas est nommée
  const nommee = [[67, 51, AZUR], [67, 52, 3], [67, 53, 3]]; { const { r } = suite({ etrangers: nommee }); assert.deepEqual(r.modele.arrets.map(q => [q.cause, q.org]), [['rivale', 3]]); }
});

// (refondu, décision 251 c, 4 : ce que l'écran nommait « un reste » est « un bras coupé d'Azur » ; formes d'avant : « Ce bras s'use contre un reste d'Azur »)
test('183 (a), 184 (c) : « ce bras s\'use contre un bras coupé d\'Azur » quand le reste gris était le plus nombreux autour des cellules mortes', () => {
  const ELLE = [[68, 51, AZUR], [68, 52, AZUR], [68, 53, AZUR]], mourir = gris => { const { r, v } = suite({ corps: [...CORPS, [67, 52]], etrangers: ELLE, gris, tic: 299, ordres: [ordre({ sans: 0 })] }, { etrangers: ELLE, gris }); return [premier(r, v), feuille(r, v)[0]]; };
  assert.deepEqual(mourir([]), ['Ce bras s\'use contre Azur', 'Ce bras s\'use contre Azur. Touche-la, puis [Morsure], ou rappelle ton bras.']);
  assert.equal(mourir([[68, 51]])[0], 'Ce bras s\'use contre Azur');
  assert.deepEqual(mourir([[68, 51], [68, 53]]), ['Ce bras s\'use contre un bras coupé d\'Azur', 'Ce bras s\'use contre un bras coupé d\'Azur. Touche-le, puis [Morsure], ou rappelle ton bras.']);
  // une cellule morte loin de toute rivale ne s'est pas usée contre elle ; ni une morte il y a plus de dix secondes
  // (190 a : le sucre se lit dix secondes après son dernier progrès, au tic 399, où une cellule morte à 300 compte encore ; forme d'avant : dès 300)
  { const { r, v } = suite({ corps: [...CORPS, [67, 52]], tic: 299, ordres: [ordre({ sans: 0 })] }, {}, { tic: 399, ...DIX }); assert.equal(premier(r, v), CAUSES.sucre[1]); }
  // ni une cellule morte au contact, mais de l'autre côté du corps, loin de la tête de ce bras. (Sabotage F14) Avant sa mort, l'Appel avance encore (`sans` : 0) :
  // la forme d'avant le disait déjà arrêté, et « il attend du sucre », tenu un pouls, cachait le mot d'après
  { const OUEST = [[46, 52, AZUR]], { r, v } = suite({ corps: [...CORPS, [47, 52]], etrangers: OUEST, tic: 299, ordres: [ordre({ sans: 0 })] }, { etrangers: OUEST }, { etrangers: OUEST, tic: 399, ...DIX }); assert.equal(premier(r, v), CAUSES.sucre[1]); }
  { const { r, v } = suite({ corps: [...CORPS, [67, 52]], etrangers: ELLE, tic: 199, ordres: [ordre({ sans: 0 })] }, { etrangers: ELLE, tic: 200, ordres: [ordre({ sans: 0 })] }, { etrangers: ELLE, tic: 301, ...DIX }); assert.equal(premier(r, v), CAUSES.sucre[1]); }
});

// (Décision 203 d, 203-1) Sur 6 parties, 498 trames sur 1 215 le disaient sans une cellule grise contre les tiennes : la part avait repris vie, avec son second cœur ou recousue,
// et le mot gardait ce que les cellules mortes avaient touché dix secondes plus tôt. Azur vive use et mord ; un reste, non : le mot suit ce qui touche maintenant
test('203 (d) : la part qui usait ce bras reprend vie : il s\'use contre Azur, aussitôt ; encore grise, ou partie, le mot reste', () => {
  const ELLE = [[68, 51, AZUR], [68, 52, AZUR], [68, 53, AZUR]], GRIS = [[68, 51], [68, 53]], RESTE = 'Ce bras s\'use contre un bras coupé d\'Azur', avant = [{ corps: [...CORPS, [67, 52]], etrangers: ELLE, gris: GRIS, tic: 299, ordres: [ordre({ sans: 0 })] }, { etrangers: ELLE, gris: GRIS }];
  const puis = o => { const { r, v } = suite(...avant, { tic: 305, ...o }); return premier(r, v); };
  assert.equal(puis({ etrangers: ELLE }), 'Ce bras s\'use contre Azur'); assert.equal(puis({ etrangers: ELLE, gris: GRIS }), RESTE); assert.equal(puis({}), RESTE);
  // une partie d'elle seulement : ce qui est le plus nombreux
  assert.equal(puis({ etrangers: ELLE, gris: [[68, 51]] }), 'Ce bras s\'use contre Azur');
  // (T2b-13) une seule cellule grise sur trois au moment de la mort, puis tout s'en va : c'est Azur vivante qui l'usait
  { const UNE = [[68, 51]], { r, v } = suite({ corps: [...CORPS, [67, 52]], etrangers: ELLE, gris: UNE, tic: 299, ordres: [ordre({ sans: 0 })] }, { etrangers: ELLE, gris: UNE }, { tic: 305 }); assert.equal(premier(r, v), 'Ce bras s\'use contre Azur'); }
});

// (vu aux captures du lot, assaut, graine 11, 6:42, au téléphone : quatre mots sur trois cellules, dont deux pour le même reste)
test('203 (d) : l\'Appel dit « contre un bras coupé d\'Azur » : le reste ne se nomme pas une seconde fois ; son anneau reste', () => {
  const ELLE = [[68, 51, AZUR], [68, 52, AZUR], [68, 53, AZUR]], GRIS = ELLE.map(([x, y]) => [x, y]), { r, v } = suite({ corps: [...CORPS, [67, 52]], etrangers: ELLE, gris: GRIS, tic: 299, ordres: [ordre({ sans: 0 })] }, { etrangers: ELLE, gris: GRIS });
  assert.equal(r.modele.restes.length, 1);
  for (const taille of [LARGE, TELEPHONE]) { const c = cameraDe(v, ...taille), s = placerRessenti(r.modele, c, (x, y) => versEcran(c, x + 0.5, y + 0.5), { mesurer: t => 7.5 * t.length + 8 }); assert.deepEqual([s.etiquettes.map(e => e.genre), s.restes.length], [['usure'], 1]); }
  // il s'use contre Azur vive : le reste, à côté, garde son mot
  const w = suite({ corps: [...CORPS, [67, 52]], etrangers: ELLE, gris: [[68, 51]], tic: 299, ordres: [ordre({ sans: 0 })] }, { etrangers: ELLE, gris: [[68, 51]] }), c = cameraDe(w.v);
  assert.deepEqual(placerRessenti(w.r.modele, c, (x, y) => versEcran(c, x + 0.5, y + 0.5), { mesurer: t => 7.5 * t.length + 8 }).etiquettes.map(e => e.genre), ['usure', 'reste']);
});

// (Refondu à la décision 187 (a), cahier du J3, § 0.69 : d'un remède à un autre, le mot n'attend plus la fin de son pouls. Forme d'avant : « la cause tient un pouls
// au moins, puis suit » ; barré au tic 300, libre dès 301, le mot tenait jusqu'à 359 ; barré de nouveau dès 361, il revenait à 420 ; le bras qui avance à 430, il
// partait à 480. Le pouls reste entre deux causes du même remède : tests/arret-187.test.mjs.)
test('183 (a), 187 (a) : la cause tient deux secondes au moins, puis suit ; une plaie qui se ferme dans moins d\'un pouls ne s\'annonce plus', () => {
  const r = creerRessenti(), a = (tic, o) => { const v = lire({ tic, ...DIX, ...o }); r.trame(v); return premier(r, v); };   // (190 a : dix secondes sans avancer ; forme d'avant : six)
  assert.equal(a(300, { etrangers: BARRE }), 'Azur lui barre le passage');
  for (const tic of [301, 310, 319]) assert.equal(a(tic, {}), 'Azur lui barre le passage', `tic ${tic} : elle tient`);
  assert.equal(a(320, {}), 'Il attend du sucre'); assert.equal(a(330, { etrangers: BARRE }), 'Il attend du sucre'); assert.equal(a(339, { etrangers: BARRE }), 'Il attend du sucre');
  // (décision 233 a) sa voie était libre au tic 320 : « lui barre le passage » attend un pouls sans pas libre. Forme d'avant : dès le tic 340
  for (const tic of [340, 360, 379]) assert.equal(a(tic, { etrangers: BARRE }), 'Il attend du sucre', `tic ${tic}`); assert.equal(a(380, { etrangers: BARRE }), 'Azur lui barre le passage');
  // le bras avance de nouveau, d'une cellule puis d'une autre : le mot part une demi-seconde après
  const plus = n => ({ corps: [...CORPS, ...segment(67, 52, 66 + n, 52)], ordres: [ordre({ sans: 0 })] });
  assert.equal(a(430, plus(1)), 'Azur lui barre le passage'); assert.equal(a(434, plus(1)), 'Azur lui barre le passage'); assert.equal(a(435, plus(2)), null);
  const bute = (...l) => dit({ plaies: PLAIE(...l), visent: [TETE] });
  assert.deepEqual(bute(...TETE, 359), []); assert.deepEqual(bute(...TETE, 360), [['Une plaie l\'arrête encore 0:06', false]]);
  // (décision 185) le champ 28 est en entiers : un cercle qui passe à moins d'une cellule donne encore le temps ; de deux, le plus proche ; sans cercle, pas de temps
  assert.deepEqual(bute(70, 52, 420), [['Une plaie l\'arrête encore 0:12', false]]); assert.deepEqual(dit({ visent: [TETE] }), [['Une plaie l\'arrête encore', false]]);
  assert.deepEqual(dit({ plaies: [...PLAIE(74, 52, 600), [...TETE, 3, 420]], visent: [TETE] }), [['Une plaie l\'arrête encore 0:12', false]]);
  // l'Appel levé, le mot part avec lui ; un autre au même endroit repart de rien
  assert.equal(a(530, { etrangers: BARRE }), 'Azur lui barre le passage'); assert.equal(a(531, { epingles: [], ordres: [] }), null); assert.equal(a(532, { epingles: [{ ...APPEL, numero: 4 }] }), 'Il attend du sucre');
});

test('183 (a) : une plaie qui se ferme emporte son mot au tic même, jamais « encore 0:00 »', () => {
  const r = creerRessenti(), L = [];
  for (let tic = 300; tic <= 460; tic++) { const v = lire({ tic, plaies: PLAIE(...TETE, 420), visent: tic < 420 ? [TETE] : [], ...DIX }); r.trame(v); L.push([tic, premier(r, v)]); }
  assert.deepEqual(L.filter(([, t]) => /0:00|-/.test(t)), []);
  assert.deepEqual([300, 410, 411, 419, 420].map(t => L.find(l => l[0] === t)[1]), ['Une plaie l\'arrête encore 0:12', 'Une plaie l\'arrête encore 0:01', 'Une plaie l\'arrête encore', 'Une plaie l\'arrête encore', 'Il attend du sucre']);
});

test('183-1 : deux causes se relaient au contact — la plus fréquente des huit dernières secondes se dit, sans changer à chaque pouls ; et jamais au tic où elle est fausse', () => {
  const r = creerRessenti(), dits = [], barre = tic => tic % 4 !== 0;   // trois tics sur quatre, Azur ferme le passage ; au quatrième, une cellule s'ouvre
  for (let tic = 297; tic <= 600; tic++) { const v = lire({ tic, ...(barre(tic) ? { etrangers: BARRE } : {}) }); r.trame(v); for (const q of r.modele.arrets) if (q.neuf) dits.push([tic, q.cause]); }
  assert.deepEqual(dits, [[297, 'rivale']]);
  // le premier mot attend que ce qu'il dit soit à la fois le plus fréquent et vrai
  const s = creerRessenti(), premiers = [];
  // (décision 233 a) un pas libre dans le dernier pouls : la carte attend dix secondes, le plus long, puis dit la plus fréquente. Forme d'avant : au tic 289
  for (let tic = 240; tic <= 353; tic++) { s.trame(lire({ tic, ...(barre(tic) ? { etrangers: BARRE } : {}), ordres: [ordre({ sans: tic - 238 })] })); for (const q of s.modele.arrets) if (q.neuf) premiers.push([tic, q.cause]); }
  assert.deepEqual(premiers, [[341, 'rivale']]);
  // (T2b-13) à la vitesse la plus grande, l'écran ne lit qu'une trame sur cinq : ce qui l'arrêtait il y a plus de huit secondes ne compte plus. Sa voie libre jusqu'au tic 260, sa pointe servie ; Azur la barre ensuite. (Décision 278 e : son compte reste sous la moitié de ses trente secondes ; passé 150 tics, un bras muet dit sa cause aussitôt, tests/ecran-278)
  const z = creerRessenti(), lents = []; for (let tic = 100; tic <= 420; tic += 5) { z.trame(lire({ tic, ...(tic > 260 ? { etrangers: BARRE } : {}), ordres: [ordre({ sans: Math.min(149, tic - 98) })] })); for (const q of z.modele.arrets) if (q.neuf) lents.push([tic, q.cause]); }
  assert.deepEqual(lents, [[320, 'rivale']]);
});

test('183 (a) : sous une Poussée, ou quand une autre épingle passe d\'abord, le compteur de la règle attend (OR_SANS_PROGRES) ; le bras n\'avance pas pour autant, et sa cause se dit', () => {
  const r = creerRessenti(), a = (tic, o = {}) => { const v = lire({ tic, ordres: [ordre({ sans: 0, servie: 0 })], ...o }); r.trame(v); return premier(r, v); };
  // (190 a, forme d'avant : `[300, 320, 349, 350]`, le sucre à 350 ; il attend dix secondes, les autres causes cinq)
  assert.deepEqual([300, 320, 350, 399, 400].map(t => a(t)), [ATTENTE, ATTENTE, ATTENTE, ATTENTE, 'Il attend du sucre']);
  { const s = creerRessenti(), b = tic => { const v = lire({ tic, etrangers: BARRE, ordres: [ordre({ sans: 0 })] }); s.trame(v); return premier(s, v); }; assert.deepEqual([300, 320, 349, 350].map(b), [null, null, null, 'Azur lui barre le passage']); }
  // une cellule de plus, sur le chemin ou tenue sur le flocon, est un progrès
  // (187 a : le mot s'efface une demi-seconde après, et deux secondes après s'être écrit, au tic 420 ; formes d'avant : au tic même, son pouls passé ; à 415, écrit à 350)
  assert.equal(a(410, { corps: [...CORPS, [67, 52]] }), 'Il attend du sucre'); assert.equal(a(419, { corps: [...CORPS, [67, 52]] }), 'Il attend du sucre'); assert.equal(a(420, { corps: [...CORPS, [67, 52]] }), ATTENTE); assert.equal(a(459, { corps: [...CORPS, [67, 52]] }), ATTENTE);
  const une = { ordres: [ordre({ sans: 0, tenues: 1, servie: 0 })] };
  assert.equal(a(460, { corps: [...CORPS, [67, 52]], ...une }), ATTENTE); assert.equal(a(559, une), ATTENTE);
  assert.equal(a(560, une), 'Il attend du sucre', 'il a reculé : ce n\'est pas un progrès');
});

test('183-3 : jamais plus d\'une étiquette par épingle — le rang, « d\'abord » et les cellules tenues entrent dans celle de la cause ; pendant une question, sans le rang', () => {
  const deux = { epingles: [APPEL, { numero: 5, x: 52, y: 80, t0: 160, type: F.TYPES_EPINGLE.etendue }], etrangers: BARRE };
  for (const taille of [LARGE, TELEPHONE]) {
    const { r, v } = suite({ ...deux, ordres: [ordre({ dabord: 1 }), ordre({ servie: 0, sans: 10 })] }), M = mots(r, v, taille).map(m => m[0]);
    assert.equal(M.length, 2, M.join(' | ')); assert.ok(M.includes('2 · en attente') && M.some(t => /^1 · (d'abord · )?Azur lui barre le passage$/.test(t)), M.join(' | '));
  }
  { const { r, v } = suite({ ...deux, ordres: [ordre({ dabord: 1 }), ordre({ servie: 0, sans: 10 })] }); assert.deepEqual(mots(r, v, LARGE, { question: true }).map(m => m[0]).sort(), ['d\'abord · Azur lui barre le passage', 'en attente']); }
  // (décision 208, lot T2b-4 ; causes-208) rien ne sert la seconde, et la première l'est : elle passe d'abord ; forme d'avant : « il attend du sucre ». (Décision 278 a) tant qu'elle attend, son temps ne court pas ; forme d'avant : « Ton Appel s'éteint dans 0:12 : l'épingle 1 passe d'abord »
  { const { r, v } = suite({ ...deux, ordres: [ordre(), ordre({ servie: 0, sans: 200, reste: 120 })] }), M = mots(r, v).map(m => m[0]); assert.deepEqual(M.sort(), ['1 · Azur lui barre le passage', '2 · l\'épingle 1 passe d\'abord']); }
  // arrivé, il tient cinq cellules sur huit et s'éteint : une seule étiquette le dit
  const tenu = dit({ corps: [...CORPS, ...segment(67, 52, 80, 52)], epingles: [{ ...APPEL, type: F.TYPES_EPINGLE.gisement }], ordres: [ordre({ o: 1, tenues: 5, seuil: 8, sans: 200, reste: 120 })] });
  assert.deepEqual(tenu, [['5 cellules sur 8 · Ton Appel s\'éteint dans 0:12 : il n\'avance plus', true]]);
});

test('183 (a) : le carnet dit la cause une fois par Appel, avec son côté ; un autre Appel a la sienne', () => {
  const r = creerRessenti(), L = [];
  // (187 a : une seconde cause ne s'écrit qu'au bout d'une demi-seconde, d'où les tics 405 et 475 ; forme d'avant : 400 et 470 seuls)
  for (const [tic, o] of [[300, { etrangers: BARRE }], [301, { etrangers: BARRE }], [400, {}], [405, {}], [470, { etrangers: BARRE }], [475, { etrangers: BARRE }], [600, { epingles: [{ numero: 5, x: 52, y: 80, t0: 160, type: 2 }], ...DIX }]]) { r.trame(lire({ tic, ...o })); for (const a of r.annonces()) if (a.cle === 'arret') L.push([tic, net(a.texte)]); }
  assert.deepEqual(L, [[300, 'Ton Appel vers la droite n\'avance plus : Azur lui barre le passage.'], [600, 'Ton Appel vers le bas n\'avance plus : il attend du sucre.']]);
  for (const [, t] of L) conforme(t);
  const route = creerRessenti(); route.trame(lire({ epingles: [{ ...APPEL, type: F.TYPES_EPINGLE.route }], ordres: [ordre({ o: 4, sans: 100, servie: 0 })] })); assert.equal(net(route.annonces().find(a => a.cle === 'arret').texte), 'Ta Route vers la droite n\'avance plus : elle attend du sucre.');
});

// ---------------------------------------------------------------- de vraies parties, contre le monde

/** La partie d'un joueur neuf, de `de` à `fin` : `voir(v, services, verites)`, les vérités de creerJuge au même tic. */
function suivre(joueur, graine, de, fin, voir) {
  const lecteur = F.creerLecteur(), r = creerRessenti(); let juge = null;
  rejouerNeuf(graine, { joueur, fin: fin + 1, suivre(m, P) {
    juge ??= creerJuge(m); const T = juge.suivre(); if (m.tic - 1 < de) return;
    const t = prendreTrame(P), v = lecteur.lire(t.buffer); r.trame(v); voir(v, r.modele, T); rendreTrame(P, t.buffer);
  } });
}

test('183 (a) : quatrième joueur neuf, graine 13, son Appel de 3:12 — la plaie se dit tant qu\'elle l\'arrête, avec son temps', () => {
  let plaie = 0, tue = 0; const textes = new Set();
  suivre('d', 13, 2150, 2560, (v, m, T) => {
    for (const s of m.services) { const t = T.get(s.numero); if (!t || t.sans < 110) continue; const mot = net(s.mots?.at(-1) ?? ''); if (t.cause === 'plaie' && t.fin >= 60) { plaie++; if (!/plaie l'arrête encore/.test(mot)) tue++; else textes.add(mot.replace(/^\d · /, '')); } }
  });
  assert.ok(plaie >= 60, `${plaie} tics arrêtés par une plaie`); assert.ok(tue <= plaie / 10, `${tue} sur ${plaie} sans le mot`); assert.ok(textes.size >= 5, [...textes].join(' | '));
});

test('185 (a) : cinquième joueur neuf, graine 21, de 3:46 à 4:11 — sa pointe vise une plaie, la cellule d\'à côté est libre : l\'Appel dit la plaie, jamais « il attend du sucre », avec le bon temps', () => {
  let plaie = 0, sucre = 0, temps = 0, juste = 0;
  suivre('e', 21, 2200, 2510, (v, m, T) => {
    for (const a of m.arrets) { const t = T.get(a.numero); if (!t || t.cause !== 'plaie' || t.fin < 60) continue; plaie++; if (a.cause === 'sucre') sucre++; if (a.cause === 'plaie') { temps++; if (Math.abs(a.fin - v.tic - t.fin) <= 10) juste++; } }
  });
  // (187 a : 72 tics où un mot est écrit devant une plaie ; forme d'avant : 80 au moins, 94 comptés, le mot tenant encore son pouls quand le bras avance d'une cellule)
  assert.ok(plaie >= 65, `${plaie} tics`); assert.ok(sucre <= plaie / 10, `« sucre » ${sucre} fois sur ${plaie}`); assert.ok(temps >= plaie / 2 && juste >= 0.9 * temps, `${juste} temps justes sur ${temps}`);
});

test('183-2 : dans deux parties de joueurs neufs, « plaie », « barre », « coupé » et « mur » sont vrais au tic où ils s\'écrivent, par un second calcul sur le monde', () => {
  const faux = [], vus = {}, avant = new Map();
  for (const [j, g, de, fin] of [['d', 13, 1500, 3000], ['e', 21, 1500, 3000]]) suivre(j, g, de, fin, (v, m, T) => {
    for (const a of m.arrets ?? []) {
      const cle = `${j}${g}:${a.numero}`, neuf = avant.get(cle) !== `${a.cause}:${a.t0}`; avant.set(cle, `${a.cause}:${a.t0}`);
      if (!neuf || !['coupe', 'plaie', 'rivale', 'mur'].includes(a.cause)) continue;
      vus[a.cause] = (vus[a.cause] ?? 0) + 1; if (T.get(a.numero)?.vrai[a.cause] !== true) faux.push([cle, v.tic, a.cause, T.get(a.numero)?.cause]);
    }
  });
  assert.deepEqual(faux, []); assert.ok(vus.rivale >= 1 && vus.plaie >= 1 && vus.coupe >= 1, JSON.stringify(vus));
});
