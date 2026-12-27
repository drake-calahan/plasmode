// Décision 247 du J3 (cahier, § 0.129), lot T2b-18 : trois mots sur la carte, et l'ordre où ils sont servis. Réunis, les lots T2b-15 et T2b-16 rendaient des bras muets : « Ton second cœur » et « Peu de sucre » de ton cœur
// tenaient deux des trois places tant qu'ils duraient, devant les mots des bras (80 parties : 21 silences, puis 58).
//   1. ce qui a un compte à rebours et peut coûter ; 2. « Bras coupé » ; 3. le mot d'un bras arrêté ; 4. le compte d'un combat ; 5. les états durables ; 6. « vide » (suite-t2b18.test.mjs).
//   Un état durable se dit une première fois dix secondes au rang 3, derrière les bras, puis descend au rang 5 : son signe reste, son mot revient quand une place est libre, ou quand on touche le signe.
// Mutations : tools/sondes/mutations-t2b18.mjs, E1 à E43.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as F from '../src/interface/lecteur-trame.js';
import { creerSignes, TEXTES_MAX } from '../src/interface/signes.js';
import { segment } from './aides/eveil-trame.mjs';
import { codeAzur } from './aides/gestes-s1.mjs';
import { CORPS, AZUR, lire, pageDe } from './aides/signes-206.mjs';
import { retenu } from './aides/mots-bras.mjs';

const net = t => (t ?? '').replaceAll('\u00a0', ' '), G = F.GENRES_INTENTION, E = F.ETATS_SECOND, POULS = 60, DIX = 100, TAILLES = [[1400, 966], [823, 707]];
const MIENNE = segment(30, 30, 47, 30), COEUR = { x: 52, y: 52, tresor: [60, 0, 0], plafond: [60, 0, 0], repu: 1 }, SECOND = { x: 38, y: 30, tresor: [3, 0, 0], plafond: [40, 0, 0], provisoire: true }, COMBAT = [66, 52, 1];
/** Des mots que l'écran a déjà écrits : `n` des trois places sont prises. */
const pris = n => [[20, 20], [20, 40], [20, 60]].slice(0, n).map(([x, y]) => ({ genre: 'gain', texte: 'un mot', x, y, l: 10, h: 10 }));
const bras = (numero, x, y, etat, arret = 70, o = {}) => ({ numero, x, y, etat, arret, o });
const COUPE = bras(9, 85, 30, null, 0, { coupe: { bout: 0, ax: 80, ay: 30, x: 76, y: 30, masse: 9 }, rompu: true });
/** Une image : `combat`, un compte de combat ; `second`, ton second cœur est né ; `attend`, une part à toi l'attend ; `elle`, une part d'Azur ; `annonce`, elle te coupe ; `L`, tes bras ; `libres`, combien des trois places le sont. */
function image({ signes = creerSignes(), tic = 300, combat = true, second = false, attend = false, elle = false, annonce = false, L = [], libres = 3, l = 1400, h = 966, coeurs, feuille = null, faim = 0, depart = -1, perdu = false, finie = false, ...plus } = {}) {
  const corps = [...CORPS, ...MIENNE], seconds = [...(attend ? [[1, E.attend, 38, 30, tic + 170, 18, 1, 1]] : []), ...(elle ? [[2, E.attend, 82, 32, tic + 170, 36, 1, 1]] : [])], part = elle ? [[81, 31], [82, 31], [81, 32], [82, 32], [83, 32]].map(([x, y]) => [x, y, 2]) : [], etrangers = [...AZUR, ...part];
  const v = lire([], { corps, etrangers, tic, taches: [], gisements: [], epingles: L.map(b => ({ numero: b.numero, x: b.x, y: b.y, t0: 100 })), coeurs: coeurs ?? [COEUR, ...(second ? [SECOND] : [])],
    s1: { seconds, ...(faim > 0 ? { echeances: [[4, 240, depart, 52, 52, Math.min(faim, 3)]] } : {}) }, j2: { ...codeAzur(corps.length, etrangers.length), contact: (x, y) => (combat && x === COMBAT[0] && y === COMBAT[1] ? COMBAT[2] : 0), intentionsAutres: annonce ? [[2, G.coupeEtrangere, 70, 60, 1, tic + 50]] : [] }, ...plus });
  v.revele.fill(1);
  return pageDe(v, { signes, l, h, mots: pris(3 - libres), feuille, ...(perdu ? { coeurPerdu: 40 * v.W + 80, vuAu: 200 } : {}), modele: m => { if (finie) m.parts.push({ numero: 77, fin: 'perdue', mien: true, x: 38, y: 30, part: 0, org: 1, secondes: 0 }); for (const b of L) { m.services.push({ numero: b.numero, rang: b.numero, x0: b.x - 3, y0: b.y, x1: b.x, y1: b.y, route: false, type: F.TYPES_EPINGLE.etendue, dans: null, coupe: null, rompu: false, ...b.o }); if (b.etat !== null) m.causes.push(retenu(b.numero, b.etat, { depuis: tic - b.arret })); } } });
}
const dits = q => q.signes.pose.filter(o => o.texte !== null).map(o => net(o.texte).replace(/\d+/, 'N')), signe = (q, genre) => q.signes.pose.find(o => o.genre === genre), fleches = q => q.signes.pose.filter(o => o.genre === 'combat').length;
/** Ce qui se lit quand `n` places sont libres, à l'image où tout est là depuis deux : l'ordre où les mots sont servis. */
const servis = o => [1, 2, 3].map(libres => { const signes = creerSignes(); let q = null; for (const t of [290, 295, 300]) q = image({ signes, tic: t, libres, ...o }); assert.ok(dits(q).length <= libres, dits(q).join(' | ')); return dits(q).sort(); });
// (refondu, décision 251 c, 2 : une phrase, comme les autres comptes à rebours ; forme d'avant, gardée à l'étroit : « Tu perds ici : N s »)
const BLOQUE = bras(3, 60, 20, 'rivale'), AUTRE = bras(4, 45, 85, 'sucre'), PERD = 'Tu perds ici dans N s', BRAS = 'Bras bloqué', SUCRE = 'Peu de sucre', AFFAME = 'Bras affamé' /* (249 a, 1) le mot du bras ; ton cœur garde le sien ; forme d'avant : le même mot aux deux */, COUPEE = 'Bras coupé';

// ---------------------------------------------------------------- l'ordre
test('247 : ce qui coûte et presse, puis « Bras coupé », puis le mot d\'un bras arrêté, puis le compte d\'un combat ; aux deux tailles de bureau', () => {
  for (const [l, h] of TAILLES) {
    const coupe = servis({ annonce: true, L: [COUPE, BLOQUE], l, h }); for (const s of coupe) assert.ok(s.some(t => /^(Azur te coupe|Te coupe) dans N s$/.test(t)), `${l} : ${JSON.stringify(coupe)}`); assert.deepEqual(coupe[1].filter(t => !/coupe dans/.test(t)), [COUPEE]); assert.deepEqual(coupe[2].filter(t => !/coupe dans/.test(t)), [BRAS, COUPEE].sort());
    assert.deepEqual(servis({ L: [COUPE, BLOQUE], l, h }), [[COUPEE], [BRAS, COUPEE].sort(), [BRAS, COUPEE, PERD].sort()], `${l} ; forme d'avant : le compte du combat devant le bras`);
    assert.deepEqual(servis({ L: [BLOQUE, AUTRE], l, h }), [[BRAS], [BRAS, AFFAME].sort(), [BRAS, AFFAME, PERD].sort()], `${l}`);
    const q = image({ L: [BLOQUE], libres: 1, l, h }); assert.equal(fleches(q), 1, 'sa flèche, elle, reste'); assert.equal(signe(q, 'perte'), undefined);
  }
});
test('247 : tant que toutes les places ne sont pas prises, le compte du combat garde la sienne, à la même place qu\'avant : les mots des bras s\'écartent pour lui', () => {
  const muet = b => ({ ...b, etat: null }), seul = signe(image({ L: [muet(BLOQUE)] }), 'perte'), avec = signe(image({ L: [BLOQUE] }), 'perte'); assert.deepEqual([avec.x, avec.y], [seul.x, seul.y]);
  // un bras dont le mot irait juste là
  let vus = 0; for (let x = 60; x <= 82; x += 2) for (const y of [48, 50, 53, 56]) { const ici = bras(3, x, y, 'rivale'), m = signe(image({ L: [muet(ici)] }), 'perte'), q = image({ L: [ici] }), a = signe(q, 'perte'), b = signe(q, 'bras'); if (m === undefined || b === undefined) continue; vus++; assert.deepEqual([a.x, a.y], [m.x, m.y], `${x}, ${y}`); assert.ok(Math.abs(a.x - b.x) >= (a.l + b.l) / 2 || Math.abs(a.y - b.y) >= (a.h + b.h) / 2, `${x}, ${y}`); }
  assert.ok(vus > 20, `${vus}`);
});
test('247 : une part qui a fini n\'écrit plus rien : elle ne prend pas la place du compte, qui reste la première servie', () => {
  let n = 0; for (let x = 60; x <= 82; x += 2) for (const y of [48, 50, 53, 56]) { const L = [bras(3, x, y, 'rivale')], sans = signe(image({ L, libres: 2 }), 'perte'), avec = signe(image({ L, libres: 2, finie: true }), 'perte'); if (sans === undefined) continue; n++; assert.deepEqual([avec.x, avec.y], [sans.x, sans.y], `${x}, ${y}`); } assert.ok(n > 20, `${n}`);
});
test('247 : la dernière place : un bras s\'arrête, le compte du combat la lui laisse à la même image ; il repart, le compte revient', () => {
  const signes = creerSignes(), a = [...Array(3)].map((_, k) => image({ signes, tic: 290 + 5 * k, libres: 1 })).at(-1); assert.deepEqual(dits(a), [PERD]);
  for (const tic of [305, 310]) assert.deepEqual(dits(image({ signes, tic, libres: 1, L: [BLOQUE] })), [BRAS], `${tic}`); assert.deepEqual(dits(image({ signes, tic: 315, libres: 1 })), [PERD]);
});
test('247 : un bras qui a cédé sa place ne la reprend pas au compte du combat ; un mot de bras sans place non plus', () => {
  // un bras hors de l'écran : son mot ne peut se poser, la place est au combat
  const q = image({ L: [bras(3, 500, 500, 'rivale')], libres: 1 }); assert.deepEqual(dits(q), [PERD]);
  // (241 a) trois bras, une place : le premier lu cède au suivant ; tous lus, le dernier garde la sienne, et le compte n'a rien
  const signes = creerSignes(), L = [BLOQUE, AUTRE]; let vus = []; for (let tic = 300; tic <= 300 + 4 * POULS; tic += 5) vus.push(dits(image({ signes, tic, libres: 1, L })).join('+')); vus = vus.filter((t, k) => t !== vus[k - 1]); assert.deepEqual(vus, [BRAS, AFFAME]);
});

test('T2b-18 : la croix qui porte « Bras coupé » se dit à la page, même quand d\'autres signes sont posés avant elle', () => {
  const q = image({ annonce: true, L: [COUPE, BLOQUE] }); assert.ok(q.signes.pose.findIndex(o => o.genre === 'brasCoupe') > 0); assert.deepEqual(q.signes.croixDite(), { x: 76, y: 30 }); assert.equal(image({ annonce: true, L: [BLOQUE] }).signes.croixDite(), null);
});
test('247 : un mot lu qui a cédé ne reprend la place de personne : ni celle du compte d\'un combat, ni celle d\'un état durable', () => {
  for (const [o, dit] of [[{}, PERD], [{ combat: false, second: true }, 'Ton second cœur']]) {
    const signes = creerSignes(); for (let tic = 300; tic <= 365; tic += 5) image({ signes, tic, libres: 1, L: [BLOQUE, AUTRE] }); assert.ok(signes.aCede(BLOQUE.numero));
    for (let tic = 370; tic <= 700; tic += 5) assert.deepEqual(dits(image({ signes, tic, libres: 1, L: [BLOQUE], ...o })), [dit], `${tic}`);
    assert.deepEqual(dits(image({ signes, tic: 705, libres: 2, L: [BLOQUE], ...o })).sort(), [BRAS, dit].sort(), 'une place de plus : il revient');
  }
});
test('247 : une place reste après les bras : le compte du combat la prend, et non un état durable déjà dit', () => {
  const signes = creerSignes(), LOIN = bras(7, 500, 500, 'rivale'); for (let tic = 300; tic <= 300 + DIX; tic += 5) image({ signes, tic, second: true, combat: false }); const q = image({ signes, tic: 405, second: true, libres: 2, L: [BLOQUE, LOIN] }); assert.deepEqual(dits(q).sort(), [BRAS, PERD].sort());
});

// ---------------------------------------------------------------- « S'use contre Azur », à côté de ce combat (241 a)
test('247 : le bras qui s\'use à côté du combat ne prend pas la place du compte, qui parle pour lui ; arrêté depuis dix secondes, il passe devant ; loin du combat aussi', () => {
  const USE = 'S\'use contre Azur', pres = arret => bras(6, 63, 50, 'usure', arret); for (const libres of [1, 2]) { const signes = creerSignes(); for (let tic = 300; tic < 330; tic += 5) assert.deepEqual(dits(image({ signes, tic, libres, L: [pres(70)] })), [PERD], `${libres}, ${tic}`); }
  assert.deepEqual(dits(image({ libres: 1, L: [pres(DIX)] })), [USE]); assert.deepEqual(dits(image({ libres: 1, L: [bras(3, 30, 70, 'usure')] })), [USE]);
  // son épingle est loin, son bout est à côté du combat
  assert.deepEqual(dits(image({ libres: 1, L: [bras(6, 30, 70, 'usure', 70, { x0: 63, y0: 50 })] })), [PERD]);
  // un autre bras a pris la dernière place : le compte s'est tu, et celui qui s'use attend un pouls, puis son tour
  const signes = creerSignes(); image({ signes, tic: 300, libres: 1, L: [pres(70)] }); assert.deepEqual(dits(image({ signes, tic: 305, libres: 1, L: [pres(70), BLOQUE] })), [BRAS]);
  // le combat fini, rien de lui ne fait plus taire personne : le mot du bras vient un pouls après, et il reste
  const fin = creerSignes(); image({ signes: fin, tic: 300, L: [pres(10)] }); for (let tic = 305; tic <= 390; tic += 5) assert.deepEqual(dits(image({ signes: fin, tic, combat: false, L: [pres(tic - 290)] })), tic < 300 + POULS ? [] : [USE], `${tic}`);
});
test('247 : le compte du combat, servi après les bras, prend la place qui reste sans rien couvrir, à la même image ; et les mots des bras ne s\'écartent plus pour lui', () => {
  const p = image({}), m = signe(p, 'perte'), X = Math.round(m.wx + (m.x - m.ax) / p.camera.echelle), Y = Math.round(m.wy + (m.y - m.ay) / p.camera.echelle), LOIN = bras(7, 500, 500, 'rivale'), sur = (a, b) => Math.abs(a.x - b.x) < (a.l + b.l) / 2 && Math.abs(a.y - b.y) < (a.h + b.h) / 2; let couverts = 0, vus = 0;
  for (let x = X - 8; x <= X + 4; x += 2) for (let y = Y; y <= Y + 6; y++) {
    const ici = bras(3, x, y, 'rivale'), signes = creerSignes(), avant = signe(image({ signes, tic: 295, libres: 2 }), 'perte'), ou = { x: avant.x, y: avant.y, l: avant.l, h: avant.h }, q = image({ signes, tic: 300, libres: 2, L: [ici, LOIN] }), a = signe(q, 'perte'), b = signe(q, 'bras'), seul = signe(image({ libres: 2, L: [ici, LOIN] }), 'bras');
    if (b === undefined || a === undefined) continue; vus++; assert.ok(!sur(a, b), `${x}, ${y}`); if (seul !== undefined && sur(ou, seul)) { couverts++; assert.deepEqual([b.x, b.y], [seul.x, seul.y], `${x}, ${y} : le bras a la place qu'il aurait si le compte ne s'était jamais écrit`); }
  }
  assert.ok(vus > 20 && couverts > 5, `${vus}, ${couverts}`);
});

// ---------------------------------------------------------------- les états durables
const joue = (signes, de, a, o) => { const vus = []; for (let tic = de; tic <= a; tic += 5) vus.push(image({ signes, tic, ...o })); return vus; };
const SECONDS = 'Ton second cœur';
test('247 : « Ton second cœur » se dit une première fois dix secondes devant le compte d\'un combat, puis lui laisse la place ; son signe reste, sans un mot', () => {
  const signes = creerSignes(), o = { second: true, libres: 1 }; for (const q of joue(signes, 300, 295 + DIX, o)) { assert.deepEqual(dits(q), [SECONDS], `${q.vue.tic}`); assert.equal(signe(q, 'perte'), undefined); }
  for (const q of joue(signes, 300 + DIX, 500, o)) { assert.deepEqual(dits(q), [PERD], `${q.vue.tic}`); const s = signe(q, 'secondCoeur'); assert.ok(s, 'son signe reste ; forme d\'avant : sans place pour le mot, pas de signe'); assert.deepEqual([s.texte, s.nom], [null, 'creux']); }
  // une place se libère : son mot revient, à la même image, et le signe n'a pas bougé
  const a = signe(image({ signes, tic: 505, ...o }), 'secondCoeur'), b = signe(image({ signes, tic: 510, second: true, libres: 2 }), 'secondCoeur'); assert.equal(net(b.texte), SECONDS); const milieu = s => (s.texte === null ? s.x : s.x + (s.dx >= 0 ? -1 : 1) * (s.l / 2 - s.large)); assert.ok(Math.abs(milieu(a) - milieu(b)) < 0.6); assert.deepEqual(dits(image({ signes, tic: 515, second: true, libres: 2 })).sort(), [PERD, SECONDS].sort());
});
test('247 : même la première fois, un bras arrêté passe devant lui, et ses dix secondes se comptent à l\'écran, non à l\'horloge', () => {
  const signes = creerSignes(), o = { second: true, libres: 1 }; for (const q of joue(signes, 300, 450, { ...o, L: [BLOQUE] })) { assert.deepEqual(dits(q), [BRAS]); assert.ok(signe(q, 'secondCoeur'), 'son signe, sans un mot'); }
  assert.deepEqual(dits(image({ signes, tic: 455, ...o })), [SECONDS]); assert.deepEqual(dits(joue(signes, 460, 450 + DIX, o).at(-1)), [SECONDS]); assert.deepEqual(dits(image({ signes, tic: 455 + DIX, ...o })), [PERD]);
});
test('247 : disparu un instant, il n\'est pas neuf ; dix secondes sans lui, il l\'est ; une partie reprise plus tôt recommence', () => {
  const signes = creerSignes(), o = { second: true, libres: 1 }; joue(signes, 300, 310 + DIX, o); image({ signes, tic: 415, libres: 1 }); assert.deepEqual(dits(image({ signes, tic: 420, ...o })), [PERD]);
  joue(signes, 425, 420 + DIX, { libres: 1 }); assert.deepEqual(dits(image({ signes, tic: 420 + DIX, ...o })), [SECONDS], 'dix secondes plus tard'); joue(signes, 525, 540 + DIX, o); assert.deepEqual(dits(image({ signes, tic: 300, ...o })), [SECONDS], 'reprise');
});
test('247 : on touche son signe : tant que la feuille de ce cœur est ouverte, son mot est là, devant le compte du combat ; celle d\'un autre cœur n\'y fait rien', () => {
  const signes = creerSignes(), o = { second: true, libres: 1 }; joue(signes, 300, 320 + DIX, o); assert.deepEqual(dits(image({ signes, tic: 425, ...o, feuille: { genre: 'coeur', rang: 1 } })), [SECONDS]);
  for (const feuille of [{ genre: 'coeur', rang: 0 }, { genre: 'epingle', numero: 1 }, null]) assert.deepEqual(dits(image({ signes, tic: 430, ...o, feuille })), [PERD]);
  const src = readFileSync(new URL('../src/jeu/principal.js', import.meta.url), 'utf8'); assert.match(src, /entreeSignes\.feuille = etat\.feuille/, 'la page dit aux signes quelle feuille est ouverte');
});
const FAIM = { x: 52, y: 52, tresor: [10, 0, 0], plafond: [60, 0, 0], faim: 5 };
test('247 : « Peu de sucre » de ton cœur est un état durable : dix secondes devant le compte du combat, puis derrière ; le panneau le dit toujours', () => {
  const signes = creerSignes(), o = { coeurs: [FAIM], faim: 5, libres: 1 }; assert.deepEqual(dits(joue(signes, 300, 355, o).at(-1)), [PERD], '(241 b) au second pouls'); for (const q of joue(signes, 360, 355 + DIX, o)) assert.deepEqual(dits(q), [SUCRE], `${q.vue.tic}`);
  assert.deepEqual(dits(joue(signes, 360 + DIX, 520, o).at(-1)), [PERD]); assert.deepEqual(dits(image({ signes, tic: 525, ...o, libres: 2 })).sort(), [PERD, SUCRE].sort()); assert.deepEqual(dits(image({ signes, tic: 530, ...o, feuille: { genre: 'coeur', rang: 0 } })), [SUCRE]);
  assert.deepEqual(dits(joue(creerSignes(), 300, 400, { ...o, L: [BLOQUE] }).at(-1)), [BRAS]);
});
test('247 : son signe ne bouge pas quand son mot s\'en va, même s\'il n\'était pas à sa première place', () => {
  const signes = creerSignes(), ici = { ...bras(7, 38, 30, null), o: {} }, o = { second: true, libres: 1 }, milieu = s => (s.texte === null ? s.x : s.x + (s.dx >= 0 ? -1 : 1) * (s.l / 2 - s.large)), a = signe(joue(signes, 300, 295 + DIX, { ...o, L: [ici] }).at(-1), 'secondCoeur'), b = signe(image({ signes, tic: 300 + DIX, ...o }), 'secondCoeur');
  assert.equal(b.texte, null); assert.ok(Math.hypot(a.dx, a.dy) > 5 && Math.abs(milieu(a) - milieu(b)) < 0.6 && Math.abs(a.y - b.y) < 0.6, `${milieu(a)}, ${a.y} ; ${milieu(b)}, ${b.y}`);
});
test('247 : ton cœur qui part dans dix secondes au plus passe devant « Bras coupé » et les bras : c\'est un compte, et il peut coûter', () => {
  assert.deepEqual(servis({ coeurs: [{ ...FAIM, faim: 2 }], faim: 2, depart: 389, L: [COUPE, BLOQUE] }).map(s => s.includes('Ton cœur part dans N s')), [true, true, true]);
});
test('247 : le cœur d\'Azur vu plus tôt : son âge, dès qu\'il y a la place (249 a, 4 ; forme d\'avant : dès qu\'un ordre à toi est là), dix secondes devant le compte du combat, puis derrière ; son losange évidé reste, un seul', () => {
  const signes = creerSignes(), AGE = 'Vu il y a N s', o = { perdu: true, libres: 1, L: [bras(5, 78, 42, null)] }; for (const q of joue(signes, 300, 295 + DIX, o)) { assert.deepEqual(dits(q), [AGE], `${q.vue.tic}`); assert.equal(q.signes.pose.filter(s => s.genre === 'coeurPerdu').length, 1); }
  for (const q of joue(signes, 300 + DIX, 450, o)) { assert.deepEqual(dits(q), [PERD], `${q.vue.tic}`); assert.equal(q.signes.pose.filter(s => s.genre === 'coeurPerdu').length, 1); }
  assert.deepEqual(dits(image({ signes, tic: 455, ...o, feuille: { genre: 'rivale', org: 2 } })), [AGE]); assert.deepEqual(dits(image({ signes, tic: 460, ...o, feuille: { genre: 'coeur', rang: 0 } })), [PERD]); assert.deepEqual(dits(image({ ...o, L: [bras(5, 78, 42, 'rivale')] })), [BRAS]);
});
test('247 : ta part qui attend son second cœur parle après les bras et devant le combat ; celle d\'Azur, un compte à rebours, après « Bras coupé » et ton Appel qui s\'éteint, et devant les bras arrêtés', () => {
  const ATTEND = 'Ton second cœur dans N s', SIEN = 'Second cœur d\'Azur dans N s', ETEINT = 'Appel s\'éteint : N s'; assert.deepEqual(servis({ attend: true, L: [BLOQUE] }), [[BRAS], [BRAS, ATTEND].sort(), [BRAS, ATTEND, PERD].sort()]);
  assert.deepEqual(servis({ elle: true, L: [COUPE, BLOQUE] }), [[COUPEE], [COUPEE, SIEN].sort(), [COUPEE, SIEN, BRAS].sort()]); assert.deepEqual(servis({ elle: true, L: [{ ...BLOQUE, o: { mot: 'eteint', dans: 60 } }, AUTRE] }), [[ETEINT], [ETEINT, SIEN].sort(), [ETEINT, SIEN, AFFAME].sort()]);
});
test('247 : trois mots au plus, à toute heure, tout ensemble ; et chaque état durable garde son signe', () => {
  const signes = creerSignes(); for (const q of joue(signes, 300, 520, { annonce: true, second: true, L: [COUPE, BLOQUE, AUTRE] })) { assert.ok(dits(q).length <= TEXTES_MAX, dits(q).join(' | ')); assert.ok(signe(q, 'secondCoeur')); }
});
