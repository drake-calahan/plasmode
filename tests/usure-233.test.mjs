// Décision 233 (a, b) du J3 (cahier, § 0.115), lot T2b-13 : un bras qui s'use dit qu'il s'use.
//   Au contact, un bras servi fait naître une cellule sur la case libre ; Azur la tue ; il recommence. Tant qu'elle vit, tout pas suivant est à Azur : l'écran disait « Azur lui barre le passage »,
//   le plus souvent vrai des deux, d'un bras dont la voie s'ouvrait à chaque mort (L42 et L48 du cinquième test de lecture ; docs/v2/s1/lot-t2b-13.md).
//   (a) L'écran : un pas libre dans le dernier pouls, et une de ses cellules y est morte contre elle : « ce bras s'use contre Azur ». « Lui barre le passage » reste au bras qui n'a pas eu de pas libre.
//   (b) Le juge du test : une cellule née vers l'épingle et tuée par Azur dans les dix secondes : Azur le retient ; il n'attend pas.
import './aides/contact-avant-253.mjs';   // (décision 253 a) ses parties se rejouent sur le lieu où elles ont été vues ; à importer en premier
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as F from '../src/interface/lecteur-trame.js';
import { creerArrets, ARRET_LU, ARRET_SURE, ARRET_TENUE, ARRET_SUCRE } from '../src/interface/arret.js';
import { brasVers, verites, reponses, tueesEntre } from '../tools/sondes/verites-204.mjs';
import { trameEveil, goutte, segment } from './aides/eveil-trame.mjs';
import { codeAzur } from './aides/gestes-s1.mjs';

const AZUR = 2, W = 104, CORPS = [...goutte(52, 52), ...segment(55, 52, 66, 52)], NEE = [67, 52], APPEL = { numero: 3, x: 80, y: 52, t0: 100, type: F.TYPES_EPINGLE.etendue };
const elle = (...L) => L.map(([x, y]) => [x, y, AZUR]), BARRE = elle(...segment(67, 48, 67, 56)), PLUS_LOIN = elle(...segment(68, 48, 68, 56));   // devant sa tête ; une case plus loin : la case de devant est libre
/** Une trame : `nee`, la cellule du bout est là ; `azur`, les cellules d'Azur ; `servie`, les pointes que l'Appel sert ; `sans`, ses tics sans progrès. */
function trame(tic, { nee = false, azur = PLUS_LOIN, servie = 4, sans = 100, epingles = [APPEL] } = {}) {
  const corps = nee ? [...CORPS, NEE] : CORPS, l = new Array(F.OR_LARGEUR).fill(-1); Object.assign(l, { 0: 2, 1: 0, 2: servie, 3: 0, 4: sans, 5: 0, 6: 0, 15: 1, 16: 240 });
  const v = F.creerLecteur().lire(trameEveil({ corps, etrangers: azur, epingles, jetons: { libres: 1 }, tic, s1: { ordres: [l] }, j2: codeAzur(corps.length, azur.length) })); v.revele.fill(1); return v;
}
/** De `t0` à `t1`, ce qui se dit et ce qui est vrai à chaque tic : `f(t)` décrit la trame. */
function jouer(t0, t1, f, A = creerArrets()) { const R = []; for (let t = t0; t <= t1; t++) { A.suivre(trame(t, f(t))); R.push({ t, dit: A.dits[0]?.cause ?? null, org: A.dits[0]?.org ?? null, vrai: A.causes[0]?.cause ?? null }); } return R; }
const dits = (R, de = 0) => [...new Set(R.filter(r => r.t >= de).map(r => r.dit))], changes = R => R.filter((r, k) => k > 0 && r.dit !== R[k - 1].dit).length;
/** Une cellule naît, vit `vie` tics, meurt ; la suivante naît `pas` tics après elle. */
const naitEtMeurt = (vie, pas) => t => ({ nee: (t - 200) % pas < vie });

test('233 (a) : une cellule naît sur la case libre, Azur la tue, il recommence : « ce bras s\'use contre Azur », même quand sa voie est fermée les trois quarts du temps', () => {
  for (const [vie, pas] of [[15, 20], [30, 40], [48, 55]]) {
    const R = jouer(200, 420, naitEtMeurt(vie, pas)), sur = R.filter(r => r.t >= 200 + vie + 2 * ARRET_TENUE);
    assert.deepEqual(dits(sur), ['usure'], `${vie} tics sur ${pas} ; forme d'avant : « rivale »`); assert.ok(sur.every(r => r.org === AZUR && r.vrai === 'usure')); assert.ok(changes(R) <= 2, `${changes(R)} changements`);
  }
});
test('233 (a) : sans aucun pas libre dans le dernier pouls, « lui barre le passage » reste ; et il revient un pouls après la dernière mort', () => {
  assert.deepEqual(dits(jouer(200, 330, () => ({ azur: BARRE })), 262), ['rivale']);
  // sa dernière cellule tombe au tic 215, puis Azur prend la case : un pouls durant il s'use, ensuite elle lui barre le passage
  const R = jouer(200, 420, t => (t < 215 ? { nee: true } : t < 221 ? {} : { azur: [...PLUS_LOIN, ...BARRE] })), vrai = t => R.find(r => r.t === t).vrai; assert.equal(vrai(260), 'usure'); assert.equal(vrai(350), 'rivale'); assert.equal(R.at(-1).dit, 'rivale');
});
test('233 (a) : une cellule morte ailleurs, ou sans pas libre, ne change rien au passage barré', () => {
  // la case du bout était à lui ; elle meurt et Azur y est au même tic : aucun pas ne s'ouvre
  const R = jouer(200, 330, t => (t < 215 ? { nee: true } : { azur: [...PLUS_LOIN, ...BARRE] })); assert.deepEqual([...new Set(R.filter(r => r.t > 200 && r.t < 215).map(r => r.vrai))], ['rivale']); assert.equal(R.find(r => r.t === 230).vrai, 'rivale'); assert.deepEqual(dits(R, 262), ['rivale']);
});
test('233 (a) : sa voie vient de se fermer, sans une mort : la souris le dit tout de suite ; la carte n\'écrit « lui barre le passage » qu\'après un pouls sans pas libre, et garde jusque-là le mot qu\'elle avait', () => {
  // la voie est libre jusqu'au tic 230, puis Azur la ferme
  const f = o => t => ({ ...o, ...(t < 230 ? {} : { azur: [...PLUS_LOIN, ...BARRE] }) }), quand = (R, c) => R.find(r => r.dit === c)?.t, neuf = jouer(200, 330, f({ sans: 60 })); assert.equal(neuf.find(r => r.t === 270).vrai, 'rivale'); assert.deepEqual(dits(neuf.filter(r => r.t < 289)), [null]); assert.ok(quand(neuf, 'rivale') >= 289 && quand(neuf, 'rivale') <= 300, `${quand(neuf, 'rivale')}`);
  const sucre = jouer(200, 330, f({ sans: 100, servie: 0 })); assert.equal(sucre.find(r => r.t === 229).dit, 'sucre'); assert.deepEqual(dits(sucre.filter(r => r.t >= 229 && r.t < 289)), ['sucre']); assert.equal(sucre.at(-1).dit, 'rivale'); assert.equal(changes(sucre.filter(r => r.t >= 229)), 1);
});
test('233 (a) : voie fermée, une mort ne compte qu\'un pouls ; et une voie qui s\'ouvre et se ferme sans qu\'il avance ne fait attendre la carte que dix secondes', () => {
  // sa dernière cellule tombe au tic 215 ; la voie reste libre jusqu'au tic 250, puis se ferme : au tic 275 la mort a un pouls, et c'est Azur qui barre
  const R = jouer(200, 340, t => (t < 215 ? { nee: true } : t < 250 ? {} : { azur: [...PLUS_LOIN, ...BARRE] })); assert.equal(R.find(r => r.t === 270).vrai, 'usure'); assert.equal(R.find(r => r.t === 330).vrai, 'rivale');
  // sa voie se ferme cinq secondes au tic 205 ; il avance d'une cellule au tic 260, et n'a plus de pas libre : l'attente repart de là, un pouls entier (sans cela, dix secondes après le tic 205)
  const F2 = jouer(200, 380, t => (t < 260 ? { azur: t >= 205 && t < 255 ? [...PLUS_LOIN, ...BARRE] : PLUS_LOIN } : { nee: true, sans: t - 260 })), neuf = F2.find(r => r.dit === 'rivale')?.t; assert.equal(neuf, 319);
  // libre une demi-seconde toutes les quatre secondes et demie, sans une mort
  const Q = jouer(200, 420, t => ((t - 200) % 45 < 5 ? {} : { azur: [...PLUS_LOIN, ...BARRE] })), dit = Q.find(r => r.dit === 'rivale')?.t; assert.ok(dit >= 205 + ARRET_SUCRE && dit <= 205 + ARRET_SUCRE + 40, `${dit}`); assert.equal(Q.at(-1).dit, 'rivale');
});
test('233 (a) : écrit, « lui barre le passage » cède à « s\'use » dès qu\'un pas s\'ouvre et qu\'une cellule y est morte, le temps d\'être lu (187 a) ; forme d\'avant : le même remède, un pouls entier', () => {
  // une cellule tombe au tic 245, puis Azur ferme sa voie jusqu'au tic 330 ; elle s'ouvre, une cellule y naît et y meurt, comme avant
  const R = jouer(200, 420, t => (t < 245 ? { nee: true, azur: [...PLUS_LOIN] } : t < 330 ? { azur: [...PLUS_LOIN, ...BARRE] } : { nee: t >= 335 && (t - 335) % 20 < 15 })), ecrit = R.find(r => r.dit === 'rivale').t, cede = R.find(r => r.t > ecrit && r.dit !== 'rivale'), morte = 350; assert.ok(ecrit + ARRET_LU <= morte);
  assert.equal(cede.dit, 'usure'); assert.ok(cede.t >= morte && cede.t <= morte + ARRET_SURE + 1, `écrit à ${ecrit}, cédé à ${cede.t}`); assert.ok(changes(R.filter(r => r.t >= ecrit)) <= 1);
});
test('233 (a) : dix secondes au plus se comptent d\'une suite de fermetures : une voie restée ouverte un pouls entier en commence une autre', () => {
  // fermée une demi-seconde au tic 205, puis ouverte plus de dix secondes sans un progrès ; elle se ferme au tic 330 : la carte attend un pouls, comme la première fois
  const R = jouer(200, 420, t => ((t >= 205 && t < 210) || t >= 330 ? { azur: [...PLUS_LOIN, ...BARRE] } : {})), dit = R.find(r => r.dit === 'rivale')?.t; assert.ok(dit >= 389 && dit <= 400, `${dit}`);
});
test('233 (a) : le pas libre est celui de cet Appel : posé ailleurs, il ne le garde pas', () => {
  const A = creerArrets(); jouer(200, 240, naitEtMeurt(15, 20), A); const R = jouer(241, 250, () => ({ azur: [...PLUS_LOIN, ...BARRE], epingles: [{ ...APPEL, x: 84 }] }), A); assert.ok(R.every(r => r.vrai === 'rivale'), R.map(r => r.vrai).join());
});
test('233 (b) : le juge : ce qui naît vers l\'épingle et qu\'Azur tue dans les dix secondes la dit coupable ; sans mort, un bras immobile attend ; un bras qui gagne avance', () => {
  const V = { graine: 1, combats: [], coupe: null, morceaux: [], flocons: [{ x: 1, y: 1, reste: 200, vide: false }], coeurs: [], azur: [], bras: [] }, B = { n: 5, type: 2, x: 75, y: 59, tete: [70, 59], loin: 5, touche: false, relie: true, second: false, cause: 'libre', avant: 0, repos: 0, depuis: 60, gagne: 0, reste: null };
  const dit = o => reponses({ ...V, bras: [{ ...B, ...o }] }).find(q => q.q === 4); assert.equal(dit({ tuees: 1 }).dit, 'b'); assert.equal(dit({ tuees: 1 }).compte, true); assert.equal(dit({ tuees: 0 }).dit, 'c'); assert.equal(dit({ tuees: 3, gagne: 2, avant: 1 }).dit, 'd'); assert.equal(dit({ tuees: 2, cause: 'coupé' }).dit, 'a');
});
test('233 (b) : le juge : un pas en diagonale dont Azur tient un coin est fermé, comme dans la règle (croissance.js) ; et un bras a toutes ses pointes, non une seule', () => {
  // un monde de huit sur huit, l'épingle en (6, 6)
  const L = 8, vide = () => ({ L, N: L * L, tic: 100, mur: new Uint8Array(L * L), proprio: new Uint8Array(L * L), cicatrice: new Uint32Array(L * L) }), bras = (toi, elle, mur = []) => { const m = vide(); for (const [x, y] of toi) m.proprio[y * L + x] = 1; for (const [x, y] of elle) m.proprio[y * L + x] = AZUR; for (const [x, y] of mur) m.mur[y * L + x] = 1; return brasVers(m, [{ n: toi.length, coeur: true, second: false, cases: toi.map(([x, y]) => y * L + x) }], { n: 1, type: 2, x: 6, y: 6 }); };
  const seul = bras([[3, 3]], []); assert.deepEqual([seul.devant, seul.cause], [{ libre: 1, azur: 0, plaie: 0 }, 'libre']);
  for (const coins of [[[4, 3], [3, 4]], [[4, 3]], [[3, 4]]]) { const b = bras([[3, 3]], coins); assert.deepEqual([b.devant, b.cause], [{ libre: 0, azur: 1, plaie: 0 }, 'barré'], `${coins.length} coin(s) ; forme d'avant : libre`); }
  assert.equal(bras([[3, 3], [4, 3], [3, 4]].slice(0, 1).concat([[2, 3]]), []).cause, 'libre');
  // deux pointes à trois pas de l'épingle : Azur ferme la première, la seconde a sa case
  const deux = bras([[3, 3], [6, 3], [5, 2], [4, 2]], [[4, 4], [4, 3], [3, 4]]); assert.equal(deux.loin, 3); assert.equal(deux.cause, 'libre', 'forme d\'avant : barré, la première pointe seule');
});
test('233 (b) : ne comptent que les cellules nées vers l\'épingle, et qu\'Azur touchait', () => {
  // une rangée de huit cases, l'épingle à droite, la tête à quatre pas d'elle (case 3) ; ta cellule est 1, Azur 2
  const D = [7, 6, 5, 4, 3, 2, 1, 0], n = (a, b) => tueesEntre(Uint8Array.from(a), Uint8Array.from(b), Int32Array.from(D), 4, 8), NEE = [1, 1, 1, 1, 1, 2, 0, 0], MORTE = [1, 1, 1, 1, 0, 2, 0, 0];
  assert.equal(n(NEE, MORTE), 1); assert.equal(n(NEE, [1, 1, 1, 1, 2, 2, 0, 0]), 1, 'Azur a pris sa case'); assert.equal(n(NEE, NEE), 0); assert.equal(n([1, 1, 1, 1, 1, 0, 0, 0], MORTE), 0, 'morte de faim : Azur ne la touchait pas'); assert.equal(n([2, 1, 1, 1, 0, 0, 0, 0], [2, 0, 1, 1, 0, 0, 0, 0]), 0, 'derrière sa tête');
});
test('233 (a) : pendant qu\'elle attend, la carte ne garde pas un mot devenu faux : « Bras coupé » s\'en va dès que le bras est recousu', () => {
  // coupé jusqu'au tic 260 ; recousu, un pas libre deux tics durant, puis Azur ferme sa voie
  const A = creerArrets(), i = 52 * W + 60, R = []; for (let t = 200; t <= 420; t++) { const v = trame(t, t < 262 ? {} : { azur: [...PLUS_LOIN, ...BARRE] }); if (t < 260) v.proprio[i] = 0; A.suivre(v); R.push({ t, dit: A.dits[0]?.cause ?? null }); }
  assert.equal(R.find(r => r.t === 259).dit, 'coupe'); assert.ok(R.filter(r => r.t >= 275).every(r => r.dit !== 'coupe'), JSON.stringify(R.filter((r, k) => k === 0 || r.dit !== R[k - 1].dit))); assert.equal(R.at(-1).dit, 'rivale');
});
test('233 (b) : dans le monde : les deux bras que le cinquième test disait en attente, L42 et L48', () => {
  for (const [nom, plan, graine, n] of [['L42', 'trancher', 709, 5], ['L48', 'assaut', 717, 4]]) {
    const v = verites(plan, graine, 2600, 100), b = v.bras.find(q => q.n === n); assert.equal(b.tuees, n === 5 ? 3 : 2, `${nom} : celles nées devant sa tête, non tout ce qui meurt de lui`); assert.ok(b.gagne <= 0, nom); assert.deepEqual([b.cause, reponses(v).find(q => q.q === 4 && q.epingle === n)?.dit], ['libre', 'b'], `${nom} ; forme d'avant : c, il attend`);
  }
});
