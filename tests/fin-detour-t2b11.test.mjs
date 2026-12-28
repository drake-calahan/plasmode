// Lot T2b-11 (docs/v2/s1/lot-t2b-11.md), le huitième joueur neuf, nº 9 : « La carte de fin ne parle ni de mon détour, ni de ma Poussée, ni du chemin cassé. » À la fin du Détour, la carte dit ce que
// chaque coupe du scalpel a trouvé, et ce que le joueur a fait : son passage qui la contourne, le second chemin déjà rompu, la part recousue et par quoi. Chaque phrase a sa vérité lue dans le corps.
import './aides/attente-avant-278.mjs';   // (décision 278 a, lot T2b-28) ses parties se rejouent sous l'usure où elles ont été vues ; à importer en premier
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as F from '../src/interface/lecteur-trame.js';
import { creerRessenti } from '../src/interface/ressenti.js';
import { carteFinLieuModele } from '../src/interface/ecran-j2.js';
import { rangLieu } from '../src/interface/textes/campagne.js';
import { duree } from '../src/interface/textes/eveil.js';
import { rejouer } from './aides/detour-45.mjs';
import { trameEveil, goutte, segment } from './aides/eveil-trame.mjs';
import { codeAzur } from './aides/gestes-s1.mjs';
import { relever, decrireManques } from './aides/lexique.mjs';

const net = t => t.replaceAll('\u00a0', ' '), conforme = t => { const m = relever(t); assert.deepEqual(m, [], decrireManques(t, m)); };
/** Les lignes de la carte de fin du Détour, sans l'en-tête, après ce que le ressenti a lu. */
const carte = (R, o = {}) => carteFinLieuModele({ rang: rangLieu('detour'), cause: 'objectif', tic: 6290, pic: 239, detour: R.modele.detour, ...o }).lignes.slice(3).map(net);
const GAGNE = 'Le flocon riche est resté relié après les 2 prélèvements.', REPRIS = 'Détaché par le scalpel, le flocon riche a été relié de nouveau à temps.', D8 = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]];
/** Les cases de `corps` (Uint8Array, 1 : à lui) qu'on atteint depuis `de`, sans passer par `sans` ; avec leurs pas. */
function atteint(corps, L, de, sans = []) {
  const d = new Int32Array(corps.length).fill(-1), f = [de]; d[de] = 0; const non = new Set(sans);
  for (let q = 0; q < f.length; q++) for (const [u, v] of D8) { const x = f[q] % L + u, y = Math.floor(f[q] / L) + v, i = y * L + x; if (corps[i] === 1 && d[i] < 0 && !non.has(i)) { d[i] = d[f[q]] + 1; f.push(i); } }
  return d;
}

test('T2b-11 (nº 9) : sa partie rejouée — la carte dit son détour autour du scalpel, le second chemin rompu et la moitié recousue par sa Poussée ; chaque phrase est vraie dans le corps', () => {
  const R = creerRessenti(), garde = new Map(); let L = 0, coeur = -1, poussee = null;
  rejouer(6290, vue => {
    R.trame(vue); L = vue.W; coeur = vue.coeurs[F.CO_Y] * L + vue.coeurs[F.CO_X];
    if ([3598, 3599, 4705, 4706, 5398, 5399, 5554, 5555].includes(vue.tic)) garde.set(vue.tic, Uint8Array.from(vue.proprio, p => (p === F.JOUEUR ? 1 : 0)));
    if (vue.tic === 5555) poussee = Array.from(vue.cheminsPoussee.subarray(0, F.PP_PREMIER + F.PP_CELLULES));
  });
  assert.deepEqual(carte(R), [GAGNE,
    'À 6:00, le scalpel a coupé ton bras : ton passage de 4:03 l\'a contourné, et rien ne s\'est détaché.',
    'À 9:00, le scalpel a détaché 85 cellules : le second chemin qui les tenait s\'était rompu à 7:50. À 9:15, ta Poussée a recousu les 82 qui restaient.']);
  const n = c => c.reduce((s, v) => s + v, 0), relies = t => atteint(garde.get(t), L, coeur), manque = t => garde.get(t).reduce((s, v, i) => s + (v === 1 && relies(t)[i] < 0 ? 1 : 0), 0);
  // 6:00 : trois cellules partent, tout le reste tient au cœur ; du haut au bas de la coupe, le chemin court est celui de son Relier (29, 58) à (35, 42)
  const mortes = [...garde.get(3598).keys()].filter(i => garde.get(3598)[i] === 1 && garde.get(3599)[i] === 0), R1 = relies(3599);
  assert.ok(mortes.length >= 3, `${mortes.map(i => [i % L, Math.floor(i / L)])}`); assert.ok(!garde.get(3599).some((v, i) => v === 1 && R1[i] < 0));
  const bords = [...garde.get(3599).keys()].filter(i => garde.get(3599)[i] === 1 && mortes.some(m => Math.max(Math.abs(m % L - i % L), Math.abs(Math.floor(m / L) - Math.floor(i / L))) === 1));
  const passage = []; for (let y = 43; y <= 58; y++) for (let x = 28; x <= 34; x++) passage.push(y * L + x);
  const haut = bords.reduce((a, b) => (a < b ? a : b)), bas = bords.reduce((a, b) => (a > b ? a : b)), avec = atteint(garde.get(3599), L, haut)[bas], sans = atteint(garde.get(3599), L, haut, passage)[bas];
  assert.ok(avec > 0 && (sans < 0 || sans > avec + 10), `du haut au bas de la coupe : ${avec} pas avec son passage, ${sans} sans`);
  // 9:00 : 85 cellules ne tiennent plus au cœur. À 7:50 une cellule meurt au ras du cœur, à gauche, et le bras rompu maigrit : à 8:17 il perd encore trois cellules, c'est ce qu'il a vu. Avec le corps de
  // 7:50, la part tiendrait encore au cœur ; sans la cellule morte à 7:50, non
  assert.equal(manque(5398), 0); const c = garde.get(5399), loin = relies(5399), partie = [...c.keys()].filter(i => c[i] === 1 && loin[i] < 0); assert.equal(partie.length, 85);
  const avant = garde.get(4705), mort = [...avant.keys()].filter(i => avant[i] === 1 && garde.get(4706)[i] === 0), union = Uint8Array.from(c, (v, i) => (v === 1 || (avant[i] === 1 && !(garde.get(5398)[i] === 1 && v === 0)) ? 1 : 0));
  assert.deepEqual(mort.map(i => [i % L, Math.floor(i / L)]), [[56, 20]]); const la = atteint(union, L, coeur), sansElle = atteint(union, L, coeur, mort);
  assert.ok(partie.every(i => la[i] >= 0), 'le second chemin les tenait'); assert.ok(partie.every(i => sansElle[i] < 0), 'il s\'est rompu là');
  // 9:15 : tout tient de nouveau, par une cellule de sa Poussée
  assert.equal(manque(5554), 82, 'trois sont mortes en attendant'); assert.equal(manque(5555), 0); const nees = [...garde.get(5555).keys()].filter(i => garde.get(5555)[i] === 1 && garde.get(5554)[i] === 0);
  assert.ok(nees.some(i => poussee.slice(F.PP_PREMIER, F.PP_PREMIER + poussee[F.PP_N]).includes(i)), 'la cellule née est de la Poussée'); assert.ok(n(garde.get(5555)) > 200);
  for (const l of carte(R)) conforme(l);
});

// ---------------------------------------------------------------- des trames fabriquées : un cœur en (52, 52), un bras qui part de lui et fait un tour, une queue jusqu'au flocon riche
const W = 104, i = (x, y) => y * W + x, tour = [...segment(55, 44, 70, 44), ...segment(70, 45, 70, 52), ...segment(55, 52, 69, 52), ...segment(55, 45, 55, 51)], QUEUE = segment(71, 48, 88, 48), CORPS = [...goutte(52, 52), ...tour, ...QUEUE];
const RICHE = { numero: 3, x: 88, y: 48, reste: 200, resteInitial: 299, rayon: 2 }, PAS = (dx, dy) => { for (let q = 0; q < 8; q++) if (F.PAS_X[q] === dx && F.PAS_Y[q] === dy) return q; return -1; };
const sans = (corps, mortes) => corps.filter(([x, y]) => !mortes.some(([a, b]) => a === x && b === y));
/** Une ligne d'ordre Relier le long de `cellules` ([x, y], les deux bouts compris), ouverte. */
function ligneRelier(cellules) {
  const l = new Array(F.OR_LARGEUR).fill(0), n = cellules.length - 2; l[F.OR_ORDRE] = F.TYPES_EPINGLE.relier; l[F.OR_JALON] = n; l[F.OR_NB_JALONS] = n; l[F.OR_SEUIL] = n; l[F.OR_TENU] = 1; l[F.OR_RESTE] = -1;
  [l[F.OR_X1], l[F.OR_X1 + 1]] = cellules[0]; [l[F.OR_X1 + 2], l[F.OR_X1 + 3]] = cellules[n + 1];
  for (let k = 0; k <= n; k++) l[F.OR_X1 + 4 + Math.floor(k / F.PAS_PAR_ENTIER)] |= PAS(cellules[k + 1][0] - cellules[k][0], cellules[k + 1][1] - cellules[k][1]) << (3 * (k % F.PAS_PAR_ENTIER));
  return l;
}
/** Une trame : `coupe`, les trois cellules que le scalpel vise à ce tic ; `relier`, les cellules d'un passage ouvert, posé au tic `t0` ; `appel`, une épingle ; `chemin`, celui d'une Poussée. */
function lire(tic, corps, { coupe = null, relier = null, t0 = 100, appel = null, chemin = null, second = null, evenements = [], objectif = 2 } = {}) {
  const epingles = [...(relier ? [{ numero: 5, x: relier[1][0], y: relier[1][1], t0, type: 'relier' }] : []), ...(appel ? [{ numero: 9, x: appel[0], y: appel[1], t0: appel[2], type: 'etendue' }] : [])], n = coupe?.length ?? 0;
  const ligne = coupe ? [[1, tic - 1800, tic, tic, 7, coupe[n >> 1][0], coupe[n >> 1][1], n, ...[0, 1, 2].map(k => (k < n ? i(...coupe[k]) : -1)), 2]] : [];
  const E = [...evenements, ...(coupe ? [{ type: 'intervention', a1: 1, a2: n, a3: 0 }] : [])];
  return F.creerLecteur().lire(trameEveil({ corps, epingles, coeurs: [{ x: 52, y: 52 }, ...(second ? [{ x: second[0], y: second[1], provisoire: true }] : [])], jetons: { libres: 1 }, gisements: [RICHE], tic, evenements: E, objectif: { id: objectif, progres: 250, cible: 1000, fin: 6300, gisement: 3, etape: 0 },
    s1: { ordres: [...(relier ? [ligneRelier(relier)] : []), ...(appel ? [[F.TYPES_EPINGLE.etendue]] : [])], ...(chemin ? { cheminsPoussee: [[9, chemin.length, chemin.length, 0, 0, tic + 20, 0, 0, ...chemin.map(c => i(...c))]] } : {}) },
    j2: { ...codeAzur(corps.length, 0), ...(ligne.length > 0 ? { annonces: ligne } : {}) } }));
}
/** Le ressenti après ces trames `[tic, corps, options]`, puis les lignes de la carte sans la première : « resté relié », sauf si une coupe a détaché le flocon riche (sa ligne le dit), qui s'est relié depuis. */
function lignes(etats, o = {}) {
  const R = creerRessenti(); for (const [t, c, x] of etats) R.trame(lire(t, c, x)); const l = carte(R, o);
  assert.equal(l[0], l.some(s => s.includes('et le flocon riche avec')) ? REPRIS : GAGNE); return l.slice(1);
}
const HAUT = [[61, 44], [62, 44], [63, 44]], BOUT = [[78, 48], [79, 48], [80, 48]], A = t => `À ${duree(t + 1)}, le scalpel a`, SECOND = `${A(3599)} coupé un de tes deux chemins : l'autre a tenu.`;

test('T2b-11 : le tour coupé d\'un côté, l\'autre chemin a tenu ; le Relier qui contourne la coupe est nommé par l\'heure de son ordre ; un pore ou un petit bout ne disent rien', () => {
  assert.deepEqual(lignes([[3598, CORPS], [3599, sans(CORPS, HAUT), { coupe: HAUT }]]), [SECOND]);
  // son passage passe au-dessus de la coupe, de (57, 44) à (67, 44)
  const pont = [[57, 44], [58, 43], ...segment(59, 42, 65, 42), [66, 43], [67, 44]], avec = [...CORPS, ...pont.slice(1, -1)], ouvert = { type: 'relie', a1: 5, a2: 1, a3: i(62, 42) };
  const parRelier = `${A(3599)} coupé ton bras : ton passage de 0:10 l'a contourné, et rien ne s'est détaché.`;
  assert.deepEqual(lignes([[300, avec, { relier: pont, evenements: [ouvert] }], [3598, avec, { relier: pont }], [3599, sans(avec, HAUT), { relier: pont, coupe: HAUT }]]), [parRelier]);
  assert.deepEqual(lignes([[300, avec, { relier: pont, evenements: [ouvert] }], [3598, avec], [3599, sans(avec, HAUT), { coupe: HAUT }]]), [parRelier], 'l\'épingle levée, le passage tient encore');
  // le même Relier mort avant la coupe n'a rien contourné ; un Relier ailleurs non plus
  assert.deepEqual(lignes([[300, avec, { relier: pont, evenements: [ouvert] }], [3598, CORPS], [3599, sans(CORPS, HAUT), { coupe: HAUT }]]), [SECOND]);
  const ailleurs = [[74, 48], [75, 49], ...segment(76, 50, 82, 50), [83, 49], [84, 48]], la = [...CORPS, ...ailleurs.slice(1, -1)];
  assert.deepEqual(lignes([[300, la, { relier: ailleurs, evenements: [ouvert] }], [3598, la], [3599, sans(la, HAUT), { coupe: HAUT }]]), [SECOND]);
  // trois cellules d'un bras épais, puis quatre au bout de la queue
  const epais = [...CORPS, ...segment(55, 43, 70, 43), ...segment(55, 42, 70, 42)]; assert.deepEqual(lignes([[3598, epais], [3599, sans(epais, HAUT), { coupe: HAUT }]]), []);
  const branche = [...CORPS, ...segment(62, 36, 62, 43)], tige = [[62, 40], [62, 41], [62, 42]]; assert.deepEqual(lignes([[3598, branche], [3599, sans(branche, tige), { coupe: tige }]]), [], 'quatre cellules, sans le flocon');
  // le tour coupé en laissant une cellule seule entre deux : l'autre chemin a tenu, mais « rien ne s'est détaché » serait faux
  const deux = [HAUT[0], HAUT[2]]; assert.deepEqual(lignes([[300, avec, { relier: pont, evenements: [ouvert] }], [3598, avec], [3599, sans(avec, deux), { coupe: deux }]]), [parRelier.replace(', et rien ne s\'est détaché', '')]);
  // sans coupe, hors du Détour, ou sans le suivi : la carte d'avant
  assert.deepEqual(lignes([[3598, CORPS], [3599, sans(CORPS, HAUT)]]), []); assert.deepEqual(lignes([[3598, CORPS, { objectif: 4 }], [3599, sans(CORPS, HAUT), { coupe: HAUT, objectif: 4 }]]), []);
  assert.deepEqual(carte({ modele: {} }), [GAGNE]);
});

test('T2b-11 : une part détachée se compte, le flocon riche avec elle ; recousue, la carte dit quand et par quoi ; un second chemin rompu avant la coupe se dit s\'il l\'aurait tenue', () => {
  const coupee = sans(CORPS, BOUT), part = coupee.filter(([x]) => x > 80), avec = part.length, base = `${A(3599)} détaché ${avec} cellules, et le flocon riche avec`;
  assert.equal(avec, 8); const debut = [[3598, CORPS], [3599, coupee, { coupe: BOUT }]];
  assert.deepEqual(lignes(debut), [`${base}.`]);
  const fin = [[82, 48], [83, 48], [84, 48]], seul = [[85, 48], [86, 48], [87, 48]], court = CORPS.filter(([x]) => x < 89);
  assert.deepEqual(lignes([[3598, CORPS], [3599, sans(CORPS, fin), { coupe: fin }]]), [`${A(3599)} détaché 4 cellules, et le flocon riche avec.`], 'peu de cellules, mais le flocon');
  assert.deepEqual(lignes([[3598, court], [3599, sans(court, seul), { coupe: seul }], [3700, [...sans(court, seul), [85, 48], [86, 48]]], [3701, court, { appel: [86, 48, 3650] }]]), [`${A(3599)} détaché 1 cellule, et le flocon riche avec. À ${duree(3702)}, ton Appel l'a recousue.`]);
  const recousu = (o1, o2 = o1) => lignes([...debut, [3700, [...coupee, [78, 48], [79, 48]], o1], [3701, CORPS, o2]]);
  assert.deepEqual(recousu({ appel: [79, 48, 3650] }, {}), [`${base}. À ${duree(3702)}, ton Appel les a recousues.`]);
  assert.deepEqual(recousu({ appel: [79, 48, 3650], chemin: BOUT }), [`${base}. À ${duree(3702)}, ta Poussée les a recousues.`]);
  assert.deepEqual(recousu({}), [`${base}. À ${duree(3702)}, elles se sont recousues.`], 'aucun geste à toi près de là');
  assert.deepEqual(recousu({ appel: [79, 48, 3000] }), [`${base}. À ${duree(3702)}, elles se sont recousues.`], 'un Appel d\'avant la coupe');
  assert.deepEqual(recousu({ appel: [60, 30, 3650] }), [`${base}. À ${duree(3702)}, elles se sont recousues.`], 'un Appel ailleurs');
  assert.deepEqual(recousu({ appel: [60, 30, 3650], chemin: segment(60, 30, 62, 30) }), [`${base}. À ${duree(3702)}, elles se sont recousues.`], 'une Poussée ailleurs');
  assert.deepEqual(recousu({ relier: [[77, 48], ...BOUT, [81, 48]], t0: 3650 }), [`${base}. À ${duree(3702)}, ton passage les a recousues.`]);
  assert.deepEqual(lignes([...debut, [3700, coupee, { second: [85, 48] }]]), [`${base}.`], 'un second cœur y naît : elle vit seule, rien n\'est recousu');
  assert.deepEqual(lignes([[3598, coupee], [3599, sans(coupee, [[83, 48], [84, 48]]), { coupe: [[83, 48], [84, 48]] }]]), [], 'une coupe dans une part déjà détachée');
  // le tour, rompu en bas à 5:00, coupé en haut à 6:00 : le côté droit et la queue partent ; refait avant la coupe, il n'est pas en cause
  const BAS = [[62, 52]], sansBas = sans(CORPS, BAS), loin = sans(sansBas, HAUT), n = new Set(loin.map(([x, y]) => i(x, y))).size - atteintCoeur(loin), dit = `${A(3599)} détaché ${n} cellules, et le flocon riche avec`;
  assert.deepEqual(lignes([[2998, CORPS], [2999, sansBas], [3598, sansBas], [3599, loin, { coupe: HAUT }]]), [`${dit} : le second chemin qui les tenait s'était rompu à ${duree(3000)}.`]);
  assert.deepEqual(lignes([[2998, CORPS], [2999, sansBas], [3010, CORPS], [3598, CORPS], [3599, sans(CORPS, HAUT), { coupe: HAUT }]]), [SECOND], 'refait : les deux chemins étaient là');
  // rompu en bas, puis la queue coupée : le chemin rompu n'aurait rien tenu
  assert.deepEqual(lignes([[2998, CORPS], [2999, sansBas], [3598, sansBas], [3599, sans(sansBas, BOUT), { coupe: BOUT }]]), [`${base}.`]);
  // un grand tour rompu à 5:00, puis un petit tour de la queue (moins de dix pas, il ne se dit pas), puis la queue coupée là : le chemin rompu à 5:00 n'est pas celui qui l'aurait tenue
  const petit = [[75, 47], [76, 46], [77, 46], [78, 46], [79, 47]], T = [...CORPS, ...petit], U = sans(T, BAS), V = sans(U, [[77, 46]]), ici = [[76, 48], [77, 48], [78, 48]];
  assert.deepEqual(lignes([[2998, T], [2999, U], [3099, U], [3100, V], [3598, V], [3599, sans(V, ici), { coupe: ici }]]).map(l => l.includes('second chemin')), [false]);
  // la part se casse en deux, et une moitié seulement tient de nouveau : rien n'est recousu encore ; l'autre morte, la moitié qui vit l'est
  const casse = sans(coupee, [[84, 48]]), moitie = [...casse, ...BOUT];
  assert.deepEqual(lignes([...debut, [3699, casse], [3700, [...casse, ...BOUT.slice(1)]], [3701, moitie, {}], [3702, moitie, {}]]), [`${base}.`]);
  assert.deepEqual(lignes([...debut, [3699, casse], [3701, moitie, {}], [3801, moitie.filter(([x]) => x < 85), {}]]), [`${base}. À ${duree(3802)}, les ${coupee.filter(([x]) => x > 80 && x < 84).length} qui restaient se sont recousues.`]);
  // les deux prélèvements, dans l'ordre ; une partie recommencée oublie tout ; perdue, le but reste la dernière ligne
  const deux = [...debut, [3701, CORPS], [5399, sans(CORPS, HAUT), { coupe: HAUT }]], dites = [`${base}. À ${duree(3702)}, elles se sont recousues.`, SECOND.replace(duree(3600), duree(5400))];
  assert.deepEqual(lignes(deux), dites); assert.deepEqual(lignes([...deux, [10, CORPS]]), []);
  conforme(REPRIS); const R = creerRessenti(); for (const [t, c, x] of debut) R.trame(lire(t, c, x)); const perdu = carte(R, { cause: 'objectifManque' });
  assert.equal(perdu.length, 3); assert.equal(perdu[1], `${base}.`); assert.ok(perdu[2].startsWith('Pour gagner : ')); for (const l of [...dites, ...perdu]) conforme(l);
});
/** Les cellules de `corps` qui tiennent au cœur (52, 52). */
function atteintCoeur(corps) { const P = new Uint8Array(W * W); for (const [x, y] of corps) P[i(x, y)] = 1; return atteint(P, W, i(52, 52)).reduce((s, d) => s + (d >= 0 ? 1 : 0), 0); }

test('T2b-11 (nº 9) : la page donne à la carte de fin ce que le suivi des coupes a retenu', () => {
  assert.match(readFileSync(new URL('../src/jeu/principal.js', import.meta.url), 'utf8'), /ecranJ2\.fin\(\{[^\n]*detour: ressenti\.modele\.detour,/);
});
