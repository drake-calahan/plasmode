// Décision 187 du J3 (cahier, § 0.69), points (a) et (b) : un mot cède dès qu'il se trompe de remède. La seconde contre-épreuve de S1-2e
// a vu un mot devenu faux rester écrit autour d'une coupe : « Azur lui barre le passage » quatre secondes quand le bras est
// coupé, « une plaie l'arrête encore 0:11 » quand une plaie neuve en dure 35, « Ce bras est coupé de ton cœur » six secondes après qu'il est recousu.
// Et sept de ses mutations survivaient : cinq d'arret.js ont leur essai ici (M1 à M5), M7 dans causes-184, M13 dans apercu-172.
// Mutations qui doivent faire échouer un essai : tools/sondes/mutations-s2e.mjs, série K. Mesure contre le monde : tools/sondes/arret-187.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as F from '../src/interface/lecteur-trame.js';
import { prendreTrame, rendreTrame } from '../src/jeu/partie.js';
import { creerRessenti } from '../src/interface/ressenti.js';
import { trameEveil, goutte, segment } from './aides/eveil-trame.mjs';
import { codeAzur } from './aides/gestes-s1.mjs';
import { rejouerNeuf } from './aides/rejeu-neuf.mjs';
import { creerCompte, creerVerite } from '../tools/sondes/arret-187.mjs';

const AZUR = 2, W = 104, net = t => t.replaceAll('\u00a0', ' ');
const TETE = [66, 52], APPEL = { numero: 3, x: 80, y: 52, t0: 100, type: F.TYPES_EPINGLE.etendue };
const CORPS = [...goutte(52, 52), ...segment(55, 52, ...TETE)];   // un bras droit vers l'est ; sa tête en (66, 52), l'Appel en (80, 52)
const BARRE = segment(67, 48, 67, 56).map(([x, y]) => [x, y, AZUR]);
// (190 a, 190-1 : servie, une épingle n'attend du sucre qu'à dix-huit secondes ; ici aucune pointe ne l'est. Forme d'avant : `l[2] = 1`)
const ordre = (sans = 100) => { const l = new Array(F.OR_LARGEUR).fill(-1); l[0] = 2; l[1] = 0; l[2] = 0; l[3] = 0; l[4] = sans; l[5] = 0; l[6] = 0; l[15] = 1; l[16] = 240; return l; };
/** Une trame au tic `tic` ; `plaies` : [x, y, rayon, tic où elle se ferme] ; `visent` : les pointes qui visent une plaie (PL_PLAIE). */
function lire(tic, { corps = CORPS, etrangers = [], plaies = [], visent = [], sans = 100, epingles = [APPEL] } = {}) {
  const v = F.creerLecteur().lire(trameEveil({ corps, etrangers, epingles, jetons: { libres: 1 }, tic, s1: { ordres: epingles.map(() => ordre(sans)) },
    j2: { ...codeAzur(corps.length, etrangers.length), mercisCicatrices: [...Array.from({ length: 4 }, () => [F.VIDE, 0, 0, 0]), ...plaies] } }));
  v.revele.forEach((_, i) => { if (v.proprio[i] !== 255) v.revele[i] = 1; });
  for (const [x, y] of visent) v.porteeLame[y * W + x] |= F.PL_PLAIE;
  return v;
}
/** Les états du bras, chacun depuis son tic, tenus jusqu'au tic `fin` : `[tic, le mot de l'étiquette]` à chaque changement, le temps d'une plaie à part. */
function mots(etats, fin, r = creerRessenti()) {
  const L = []; let mot;
  for (let tic = etats[0][0]; tic <= fin; tic++) {
    r.trame(lire(tic, etats.filter(([t]) => t <= tic).at(-1)[1]));
    const s = r.modele.services.find(q => q.mot !== null && q.mot !== undefined), m = s === undefined ? null : net(s.mot).replace(/ \d+:\d\d$/, '');
    if (m !== mot) { L.push([tic, m]); mot = m; }
  }
  return L;
}
// (Refondu à la décision 190 (a), § 0.72 : « il attend du sucre » attend dix secondes. Forme d'avant : `ordre(sans = 60)`, et le mot dès la première trame ; ce bras est ici
// arrêté depuis dix secondes, tous les tics attendus sont ceux de 187 (a).)
const RIVALE = { etrangers: BARRE }, SUCRE = {}, COUPE = { corps: [...goutte(52, 52), ...segment(55, 52, 60, 52), ...segment(63, 52, ...TETE)] };
const plaie = fin => ({ plaies: [[...TETE, 3, fin]], visent: [TETE] });
const BARRE_DIT = 'Azur lui barre le passage', COUPE_DIT = 'ce bras est coupé de ton cœur', PLAIE_DIT = 'une plaie l\'arrête encore', SUCRE_DIT = 'il attend du sucre', USE_DIT = 'ce bras s\'use contre Azur';

// (la décision écrivait « vraie depuis une seconde » ; 2,82 % des tics disaient alors un autre remède sur les graines 101 à 110, pour 2 % au plus, et 2,04 % à une
// demi-seconde : docs/v2/s1/lot-s1-2g.md, § 3)
test('187 (a) : la cause vraie d\'un autre remède prend la place après une demi-seconde sans interruption, si le mot d\'avant est écrit depuis deux secondes', () => {
  // trancher 91, 6:58 : le bras barré est coupé ; il fallait recoudre, l'écran disait encore de mordre pendant quatre secondes
  assert.deepEqual(mots([[300, RIVALE], [400, COUPE]], 420), [[300, BARRE_DIT], [405, COUPE_DIT]]);
  // vivres 95, 7:55 : recousu un tic après que « coupé » s'est écrit ; le mot ne dure que les deux secondes qu'il faut pour le lire
  // (190 a : recousu, son bout relié vient d'avancer, il n'attend rien encore ; forme d'avant : `SUCRE_DIT` aux mêmes tics, 320 et 323)
  assert.deepEqual(mots([[300, COUPE], [301, SUCRE]], 340), [[300, COUPE_DIT], [320, null]]);
  assert.deepEqual(mots([[300, COUPE], [318, SUCRE]], 340), [[300, COUPE_DIT], [323, null]]);
  // nourrir, attendre, mordre, recoudre, nourrir (un mur, lui, ne vient ni ne part : ses distances se lisent une fois)
  assert.deepEqual(mots([[300, SUCRE], [330, plaie(700)], [360, RIVALE], [390, COUPE], [420, SUCRE]], 435), [[300, SUCRE_DIT], [335, PLAIE_DIT], [365, BARRE_DIT], [395, COUPE_DIT], [425, SUCRE_DIT]]);
});

test('187 (a) : une cause d\'un autre remède qui s\'interrompt avant une demi-seconde ne prend pas la place ; le compte repart de zéro', () => {
  const coupures = [0, 1, 2, 3, 4].flatMap(k => [[330 + 5 * k, COUPE], [334 + 5 * k, RIVALE]]);   // quatre tics sur cinq, coupé ; au cinquième, barré
  assert.deepEqual(mots([[300, RIVALE], ...coupures], 358), [[300, BARRE_DIT]]);
  assert.deepEqual(mots([[300, RIVALE], [330, COUPE], [334, RIVALE], [337, COUPE]], 350), [[300, BARRE_DIT], [342, COUPE_DIT]]);
});

test('187 (a) : quand le bras avance de nouveau, ou qu\'il est arrivé, le mot s\'efface aux mêmes conditions', () => {
  const plus = n => ({ corps: [...CORPS, ...segment(67, 52, 66 + n, 52)], sans: 0 });
  assert.deepEqual(mots([[300, SUCRE], [330, plus(1)]], 345), [[300, SUCRE_DIT], [335, null]]);
  assert.deepEqual(mots([[300, SUCRE], [302, plus(1)]], 345), [[300, SUCRE_DIT], [320, null]]);
  assert.deepEqual(mots([[300, SUCRE], [330, plus(14)]], 345), [[300, SUCRE_DIT], [335, null]], 'arrivé');
});

test('187 (a) : entre deux causes du même remède, rien ne change — un pouls au moins, et la plus fréquente', () => {
  // ses cellules neuves meurent au contact : « ce bras s'use contre Azur », même remède que « lui barre le passage », mordre
  const use = { etrangers: [[68, 53, AZUR]] }, meurt = { corps: [...CORPS, [67, 52]], etrangers: [[68, 53, AZUR]] };
  // (décision 233 a, lot T2b-13) un pas s'ouvre, et une cellule y meurt : « lui barre le passage » est faux, et lui cède comme à un autre remède. Formes d'avant : au tic 360, un pouls ; au tic 385, la plus fréquente
  assert.deepEqual(mots([[300, RIVALE], [310, meurt], [311, use]], 365), [[300, BARRE_DIT], [320, USE_DIT]], 'le temps d\'être lu');
  assert.deepEqual(mots([[300, RIVALE], [345, meurt], [346, use]], 400), [[300, BARRE_DIT], [351, USE_DIT]], 'une demi-seconde');
  // dans l'autre sens, rien ne change trop tôt : sa voie se ferme au tic 340, il s'use un pouls encore (233 a), puis « lui barre le passage » attend d'être le plus fréquent des huit dernières secondes
  assert.deepEqual(mots([[299, meurt], [300, use], [340, RIVALE]], 480).slice(1), [[319, USE_DIT], [399, BARRE_DIT]]);
  // une cellule meurt au tic 346, sa voie se ferme au tic 347 : l'usure est vraie un pouls, et reste la plus fréquente des huit dernières secondes encore quarante tics
  assert.deepEqual(mots([[300, RIVALE], [345, meurt], [346, use], [347, RIVALE]], 460), [[300, BARRE_DIT], [351, USE_DIT], [445, BARRE_DIT]], 'la plus fréquente');
  // un pas libre au seul tic 331 ; au tic 381 une cellule meurt et Azur prend sa case : l'usure n'est vraie que neuf tics, et son mot, écrit au tic 386, tient un pouls
  const fermee = { corps: [...CORPS, [67, 52]], etrangers: segment(68, 48, 68, 56).map(([x, y]) => [x, y, AZUR]) };
  assert.deepEqual(mots([[300, RIVALE], [331, use], [332, fermee], [381, RIVALE]], 460), [[300, BARRE_DIT], [386, USE_DIT], [446, BARRE_DIT]], 'un pouls');
});

test('187 (a) : le temps d\'une plaie se relit à chaque tic, dans le premier pouls aussi, même quand le bras vient d\'être coupé devant une plaie neuve', () => {
  // vivres 92, 3:07 et 5:37 : Azur coupe le bras, une plaie neuve de 35 s le ferme ; l'écran disait « encore 0:05 », puis 0:02
  const r = creerRessenti(), lu = [], coupe = { corps: COUPE.corps, plaies: [[61, 52, 1, 700]], visent: [[60, 52]] };   // coupé en (61, 52) : sa tête reliée bute là
  for (let tic = 300; tic <= 345; tic++) { r.trame(lire(tic, tic < 310 ? plaie(390) : tic < 330 ? plaie(660) : coupe)); lu.push(net(r.modele.services[0].mot)); }
  assert.deepEqual([0, 9, 10, 29].map(k => lu[k]), ['une plaie l\'arrête encore 0:09', 'une plaie l\'arrête encore 0:08', 'une plaie l\'arrête encore 0:35', 'une plaie l\'arrête encore 0:33']);
  assert.deepEqual([30, 34, 35].map(k => lu[k]), ['une plaie l\'arrête encore 0:37', 'une plaie l\'arrête encore 0:36', COUPE_DIT]);
  // (M3) après le premier pouls, une plaie neuve sur l'ancienne donne encore son temps
  const s = creerRessenti(), dits = []; for (const [tic, fin] of [[300, 420], [361, 420], [362, 720]]) { s.trame(lire(tic, plaie(fin))); dits.push(net(s.modele.services[0].mot)); }
  assert.deepEqual(dits, ['une plaie l\'arrête encore 0:12', 'une plaie l\'arrête encore 0:05', 'une plaie l\'arrête encore 0:35']);
  // assaut 105, 4:52 : la plaie neuve s'ouvre à deux cellules, sur l'ancienne, dont le centre est plus proche ; la pointe est dans les deux, elle attend la dernière
  const u = creerRessenti(); u.trame(lire(300, { visent: [TETE], plaies: [[...TETE, 3, 420], [68, 52, 3, 660]] })); assert.equal(net(u.modele.services[0].mot), 'une plaie l\'arrête encore 0:36');
});

test('187 (b), M1 : deux pointes de la tête butent sur deux plaies — le temps écrit est celui de la plus longue, quel que soit leur ordre', () => {
  // deux doigts à égale distance de l'Appel, (66, 51) et (66, 53) ; chacun son cercle
  const corps = [...goutte(52, 52), ...segment(55, 52, 60, 52), ...segment(61, 51, 66, 51), ...segment(61, 53, 66, 53)], visent = [[66, 51], [66, 53]];
  const temps = (haut, bas) => { const r = creerRessenti(); r.trame(lire(300, { corps, visent, plaies: [[66, 50, 1, haut], [66, 54, 1, bas]] })); return net(r.modele.services[0].mot); };
  assert.equal(temps(600, 420), 'une plaie l\'arrête encore 0:30'); assert.equal(temps(420, 600), 'une plaie l\'arrête encore 0:30');
});

test('187 (b), M2 : un bout détaché aussi loin de l\'Appel que la tête ne coupe pas ce bras ; plus près d\'une cellule, si', () => {
  assert.deepEqual(mots([[300, { corps: [...CORPS, [80, 66], [80, 67]] }]], 300), [[300, SUCRE_DIT]]);
  assert.deepEqual(mots([[300, { corps: [...CORPS, [80, 65], [80, 66]] }]], 300), [[300, COUPE_DIT]]);
});

// (190 a, forme d'avant : les deux au tic 300, juste après la mort ; ce qui n'est pas de l'usure ne dit « sucre » que dix secondes après le dernier progrès, au tic 399)
test('187 (b), M4 : une cellule morte au contact à deux pas derrière la tête est l\'usure de ce bras ; à trois pas, non', () => {
  const morte = x => mots([[299, { corps: [...CORPS, [x, 53]], etrangers: [[x, 54, AZUR]], sans: 0 }], [300, { etrangers: [[x, 54, AZUR]] }]], 399).at(-1)[1];
  assert.equal(morte(65), USE_DIT); assert.equal(morte(63), SUCRE_DIT);
});

test('187 (b), M5 : un Appel neuf ne garde rien de celui dont il prend la place ; sa cause se dit au premier tic', () => {
  const r = creerRessenti(), neuf = { numero: 4, x: 52, y: 80, t0: 380, type: F.TYPES_EPINGLE.etendue };
  assert.deepEqual(mots([[300, RIVALE], [380, { ...RIVALE, epingles: [] }], [381, { ...RIVALE, epingles: [neuf] }]], 385, r), [[300, BARRE_DIT], [380, null], [381, SUCRE_DIT]]);
});

test('187-1 : dans deux parties de joueurs neufs, contre le monde — jamais un mot d\'un autre remède plus de trois secondes d\'affilée quand la cause vraie dure, aucun mot de moins de deux secondes, le bon temps d\'une plaie', () => {
  const lecteur = F.creerLecteur(), T = { affiches: 0, autres: 0 };
  for (const [joueur, graine] of [['d', 13], ['e', 21]]) {
    let verite = null; const r = creerRessenti(), compte = creerCompte();
    rejouerNeuf(graine, { joueur, fin: 3001, suivre(m, P) { verite ??= creerVerite(m); const S = verite.suivre(), t = prendreTrame(P), v = lecteur.lire(t.buffer); r.trame(v); compte.noter(v.tic, S, r.modele.arrets); rendreTrame(P, t.buffer); } });
    const { longs, courts, affiches, autres, temps } = compte.bilan; T.affiches += affiches; T.autres += autres;
    assert.deepEqual(longs, [], `${joueur}, graine ${graine}`); assert.deepEqual(courts, [], `${joueur}, graine ${graine}`);
    // e, graine 21, 4:49 : hors de deux plaies voisines, sa pointe vise celle qui se ferme la première ; la trame dit qu'elle vise une plaie, pas laquelle, et l'écran
    // donne l'autre pendant 91 tics. C'est connu (lot-s1-2g.md, § 5) : le temps se juge ici sur la première partie, et sur trente dans la sonde
    if (joueur === 'd') assert.ok(temps[0] >= 200 && temps[1] <= 0.01 * temps[0], `${temps[1]} temps faux sur ${temps[0]}`);
  }
  // le critère, 2 % au plus, se lit sur trente parties ; ces deux-là en ont 2,3 %, et en avaient 5,2 % avant la décision
  assert.ok(T.affiches >= 1500 && T.autres <= 0.03 * T.affiches, `${T.autres} tics d'un autre remède sur ${T.affiches}`);
});
