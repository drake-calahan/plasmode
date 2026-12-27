// Décision 233 (a, b) du J3 (cahier, § 0.115), lot T2b-13 : un bras qui s'use dit qu'il s'use.
//   Au contact, un bras servi fait naître une cellule sur la case libre ; Azur la tue ; il recommence. Tant qu'elle vit, tout pas suivant est à Azur : l'écran disait « Azur lui barre le passage »,
//   le plus souvent vrai des deux, d'un bras dont la voie s'ouvrait à chaque mort (L42 et L48 du cinquième test de lecture ; docs/v2/s1/lot-t2b-13.md).
//   (a) L'écran : un pas libre dans le dernier pouls, et une de ses cellules y est morte contre elle : « ce bras s'use contre Azur ». « Lui barre le passage » reste au bras qui n'a pas eu de pas libre.
//   (b) Le juge du test : une cellule née vers l'épingle et tuée par Azur dans les dix secondes : Azur le retient ; il n'attend pas.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as F from '../src/interface/lecteur-trame.js';
import { creerArrets, ARRET_TENUE } from '../src/interface/arret.js';
import { verites, reponses } from '../tools/sondes/verites-204.mjs';
import { trameEveil, goutte, segment } from './aides/eveil-trame.mjs';
import { codeAzur } from './aides/gestes-s1.mjs';

const AZUR = 2, W = 104, CORPS = [...goutte(52, 52), ...segment(55, 52, 66, 52)], NEE = [67, 52], APPEL = { numero: 3, x: 80, y: 52, t0: 100, type: F.TYPES_EPINGLE.etendue };
const elle = (...L) => L.map(([x, y]) => [x, y, AZUR]), BARRE = elle(...segment(67, 48, 67, 56)), PLUS_LOIN = elle(...segment(68, 48, 68, 56));   // devant sa tête ; une case plus loin : la case de devant est libre
/** Une trame : `nee`, la cellule du bout est là ; `azur`, les cellules d'Azur ; `servie`, les pointes que l'Appel sert ; `sans`, ses tics sans progrès. */
function trame(tic, { nee = false, azur = PLUS_LOIN, servie = 4, sans = 200, epingles = [APPEL] } = {}) {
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
test('233 (a) : le pas libre est celui de cet Appel : posé ailleurs, il ne le garde pas', () => {
  const A = creerArrets(); jouer(200, 240, naitEtMeurt(15, 20), A); const R = jouer(241, 250, () => ({ azur: [...PLUS_LOIN, ...BARRE], epingles: [{ ...APPEL, x: 84 }] }), A); assert.ok(R.every(r => r.vrai === 'rivale'), R.map(r => r.vrai).join());
});
test('233 (b) : le juge : ce qui naît vers l\'épingle et qu\'Azur tue dans les dix secondes la dit coupable ; sans mort, un bras immobile attend ; un bras qui gagne avance', () => {
  const V = { graine: 1, combats: [], coupe: null, morceaux: [], flocons: [{ x: 1, y: 1, reste: 200, vide: false }], coeurs: [], azur: [], bras: [] }, B = { n: 5, type: 2, x: 75, y: 59, tete: [70, 59], loin: 5, touche: false, relie: true, second: false, cause: 'libre', avant: 0, repos: 0, depuis: 60, gagne: 0, reste: null };
  const dit = o => reponses({ ...V, bras: [{ ...B, ...o }] }).find(q => q.q === 4); assert.equal(dit({ tuees: 1 }).dit, 'b'); assert.equal(dit({ tuees: 1 }).compte, true); assert.equal(dit({ tuees: 0 }).dit, 'c'); assert.equal(dit({ tuees: 3, gagne: 2, avant: 1 }).dit, 'd'); assert.equal(dit({ tuees: 2, cause: 'coupé' }).dit, 'a');
});
test('233 (b) : dans le monde : les deux bras que le cinquième test disait en attente, L42 et L48', () => {
  for (const [nom, plan, graine, n] of [['L42', 'trancher', 709, 5], ['L48', 'assaut', 717, 4]]) {
    const v = verites(plan, graine, 2600, 100), b = v.bras.find(q => q.n === n); assert.ok(b.tuees >= 1, `${nom} : ${b.tuees}`); assert.ok(b.gagne <= 0, nom); assert.deepEqual([b.cause, reponses(v).find(q => q.q === 4 && q.epingle === n)?.dit], ['libre', 'b'], `${nom} ; forme d'avant : c, il attend`);
  }
});
