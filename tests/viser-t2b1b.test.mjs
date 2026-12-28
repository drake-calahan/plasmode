// Tâche T2b-1b, point 1 (décisions 190 et 192 du cahier du J3) : viser près d'Azur. Le doigt sur un flocon, une odeur ou une tache pose un Appel,
// sauf s'il est sur une cellule vive d'elle. Les trois gestes du sixième joueur neuf qui voulaient un Appel et ont eu Azur (docs/v2/s1/neuf-s1-1-f.md,
// contact 31 n° 17, contact 32 n° 14 et n° 24) touchaient tous un reste gris : sa cellule vive la plus proche était à 7, 9 et 24 cellules.
// Le juge de la vérité est ici, à part de visee.js : les cellules vives et grises se comptent dans la trame, là où elles sont dessinées.
// Mutations qui doivent faire échouer un essai : tools/sondes/mutations-t2b1b.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { descriptionEveil, segment, goutte } from './aides/eveil-trame.mjs';
import { codeAzur } from './aides/gestes-s1.mjs';
import { doigt, effet, vueDe, vueGeste, griser, GESTES_F, RATES, vueRatee } from './aides/viser-163.mjs';
import { CE_LARGEUR, CE_SAT, SAT_LAMBEAU, GENRES_INTENTION as G, IA_LARGEUR } from '../src/logique/trame-format.js';

const TAILLES = [['souris', 9.5, [1400, 966]], ['doigt', 6.5, [823, 707]], ['doigt', 3.6, [390, 844]]];
const gris = (vue, i) => vue.cellules[CE_LARGEUR * i + CE_SAT] === SAT_LAMBEAU;
/** La distance, en cellules, du doigt `p` à la cellule d'une rivale la plus proche, là où elle est dessinée : { vive, reste }. */
function azurPres(b, vue, p) {
  const w = b.vise(p), d = { vive: Infinity, reste: Infinity };
  for (let i = 0; i < vue.N; i++) {
    if (vue.proprio[i] < 2 || vue.proprio[i] > 4) continue;
    const x = i % vue.W + 0.5, y = Math.floor(i / vue.W) + 0.5, q = w.versAffiche === null ? [x, y] : w.versAffiche(x, y), n = gris(vue, i) ? 'reste' : 'vive';
    d[n] = Math.min(d[n], Math.hypot(w.ax - q[0], w.ay - q[1]));
  }
  return d;
}

test('T2b-1b, 1 : les trois gestes du sixième joueur qui voulaient un Appel l\'ont ; ce qu\'ils touchaient d\'Azur était gris', () => {
  assert.equal(GESTES_F.length, 3);
  for (const e of GESTES_F) {
    const vue = vueGeste(e), b = doigt(vue, { graine: e.graine, camera: e.camera }), d = azurPres(b, vue, e.a), r = e.de === null ? b.toucher(e.a) : b.glisser(e.de, e.a);
    assert.ok(d.reste < 2.25 && d.vive > 6.5, `${e.nom} : un reste à ${d.reste.toFixed(2)}, une cellule vive à ${d.vive.toFixed(2)}`);
    assert.equal(effet(r), 'appel', `${e.nom} : ${effet(r)}`); assert.equal(r.soumis[0].typeAppel, e.voulu, e.nom);
    if (e.de !== null) assert.equal(r.ruban, 'appel', `${e.nom} : le ruban le disait`);
  }
});

const CORPS = [...goutte(40, 52), ...segment(43, 52, 60, 52)], FIL = segment(68, 40, 90, 40), FLOCON = { numero: 4, x: 78, y: 38, reste: 200, resteInitial: 200, rayon: 2 }, ODEUR = { numero: 5, cx: 78, cy: 38, rayon: 8, classe: 1 };
/** Un fil d'Azur, gris ou vif, le long d'un flocon, d'une odeur, ou de rien. */
function monde({ reste = true, flocon = true, odeur = false, fil = FIL, corps = CORPS, vives = [], ...o } = {}) {
  const etrangers = [...fil, ...vives].map(([x, y]) => [x, y, 2]);
  const vue = vueDe(descriptionEveil({ gisements: flocon ? [FLOCON] : [], taches: odeur ? [ODEUR] : [], epingles: [], coeurs: [{ x: 40, y: 52 }], jetons: { libres: 1 }, tic: 300, j2: codeAzur(corps.length, etrangers.length), ...o, corps, etrangers }));
  return reste ? griser(vue, fil) : vue;
}
const cam = echelle => ({ cx: 76, cy: 43, echelle, palier: 1 });

test('T2b-1b, 1 : sur un flocon ou une odeur, un reste gris ne prend pas le doigt, glissé ou posé, aux trois tailles ; vif, le même fil garde le sien', () => {
  for (const [genre, echelle, taille] of TAILLES) for (const [flocon, odeur, voulu] of [[true, false, 'gisement'], [false, true, 'etendue']]) {
    const mort = monde({ flocon, odeur }), vif = monde({ flocon, odeur, reste: false }), b = doigt(mort, { genre, camera: cam(echelle), taille }), v = doigt(vif, { genre, camera: cam(echelle), taille }), de = b.ecran(56, 52);
    let n = 0, elle = 0;
    for (let y = 36.2; y <= 39.8; y += 0.6) for (let x = 76.6; x <= 79.4; x += 0.7) {
      const p = b.ecran(x - 0.5, y - 0.5), ou = `${genre} × ${echelle}, ${flocon ? 'flocon' : 'odeur'}, (${x.toFixed(1)}, ${y.toFixed(1)})`;
      if (flocon && Math.hypot(x - 78.5, y - 38.5) > 2.4) continue;
      const g = b.glisser(de, p), t = b.toucher(p); n++;
      assert.deepEqual([g.ruban, effet(g), effet(t)], ['appel', 'appel', 'appel'], ou);
      assert.equal(g.soumis[0].typeAppel, voulu, ou); assert.deepEqual(t.soumis, g.soumis, ou);
      if (!flocon && azurPres(v, vif, p).vive <= 2.25) { elle++; assert.deepEqual([effet(v.glisser(de, p)), effet(v.toucher(p))], ['morsure', 'azur'], `${ou}, vif`); }
      if (flocon && azurPres(v, vif, p).vive <= 2.25) { elle++; assert.equal(effet(v.toucher(p)), 'azur', `${ou}, vif : le doute se demande (164 a)`); }
    }
    assert.ok(n >= 15 && elle >= 5, `${n} points, ${elle} près du fil vif`);
  }
});

test('T2b-1b, 1 : le doigt sur la cellule grise même, posée sur le flocon : l\'Appel va à une cellule libre de ce flocon, celle que l\'aperçu montre', () => {
  for (const [genre, echelle, taille] of TAILLES) {
    const vue = monde(), b = doigt(vue, { genre, camera: cam(echelle), taille }), p = b.ecran(78, 40);
    assert.equal(vue.proprio[40 * vue.W + 78], 2, 'le doigt est sur elle');
    for (const r of [b.toucher(p), b.glisser(b.ecran(56, 52), p)]) {
      assert.equal(effet(r), 'appel'); const { x, y, typeAppel } = r.soumis[0];
      assert.deepEqual([typeAppel, vue.proprio[y * vue.W + x], Math.hypot(x - FLOCON.x, y - FLOCON.y) <= FLOCON.rayon], ['gisement', 0, true], `(${x}, ${y})`);
      assert.ok(Math.hypot(x - 78, y - 40) <= 1.5, 'la plus proche du doigt');
    }
  }
});

test('T2b-1b, 1 : une cellule vive sous le doigt, ou plus près que sa portée, garde la Morsure, un reste gris à côté ou non', () => {
  for (const [genre, echelle, taille] of TAILLES) for (const odeur of [true, false]) {
    const vue = monde({ flocon: false, odeur, fil: segment(68, 40, 76, 40), vives: segment(78, 40, 90, 40) }), b = doigt(vue, { genre, camera: cam(echelle), taille }), de = b.ecran(56, 52);
    for (const [x, y] of [[80, 40], [79, 39], [78, 41]]) { const p = b.ecran(x, y); assert.deepEqual([effet(b.glisser(de, p)), effet(b.toucher(p))], ['morsure', 'azur'], `${genre}, (${x}, ${y}), odeur ${odeur}`); }
  }
});

test('T2b-1b, 1 : hors d\'un flocon et d\'une odeur, un reste gris se vise encore : la Morsure et sa feuille ; couvert en entier, le flocon aussi', () => {
  for (const [genre, echelle, taille] of TAILLES) {
    const nu = monde({ flocon: false }), b = doigt(nu, { genre, camera: cam(echelle), taille }), p = b.ecran(78, 39);
    assert.deepEqual([effet(b.glisser(b.ecran(56, 52), p)), effet(b.toucher(p))], ['morsure', 'azur'], genre);
    const masse = []; for (let y = 36; y <= 40; y++) for (let x = 76; x <= 80; x++) masse.push([x, y]);
    const plein = monde({ fil: masse }), c = doigt(plein, { genre, camera: cam(echelle), taille }), q = c.ecran(78, 38);
    assert.deepEqual([effet(c.glisser(c.ecran(56, 52), q)), effet(c.toucher(q))], ['morsure', 'azur'], `${genre} : plus une cellule libre, il n'y a rien à appeler`);
  }
});

test('T2b-1b, 1 : Azur à ta merci, tout ce qui est à elle ouvre sa feuille, un reste gris sur un flocon aussi ; la merci finie, ou celle d\'une autre, non', () => {
  // (relevé de la sonde J2-36 à l'écran, graines 10, 13, 58 et 71 : le doigt posé sur sa masse la plus épaisse, grise à 51 cellules sur 83, posait un Appel, et la merci passait)
  const cells = CORPS.length, j2 = (ligne) => ({ ...codeAzur(cells, FIL.length, { merci: true }), mercisCicatrices: [ligne] });
  for (const [genre, echelle, taille] of TAILLES) for (const [ligne, voulu] of [[[2, 0, 480, 1], 'azur'], [[2, 0, 300, 1], 'appel'], [[2, 0, 480, 3], 'appel'], [[3, 0, 480, 1], 'appel']]) {
    const b = doigt(monde({ j2: j2(ligne) }), { genre, camera: cam(echelle), taille }); let n = 0;
    for (let x = 76.8; x <= 79.2; x += 0.6) { n++; assert.equal(effet(b.toucher(b.ecran(x - 0.5, 39.5))), voulu, `${genre} × ${echelle}, ${ligne}, ${x.toFixed(1)}`); }
    assert.ok(n > 3);
  }
});

test('T2b-1b, 1 : ton corps et un reste gris sous le doigt, sur un flocon : l\'Appel part sans question ; vif, le doute se demande encore (172 b)', () => {
  const corps = [...CORPS, ...segment(60, 52, 75, 37)];
  for (const reste of [true, false]) {
    const vue = monde({ corps, reste, fil: segment(78, 40, 90, 40) }), b = doigt(vue, { camera: cam(9.5) }), p = b.ecran(76.6, 38.4), r = b.glisser(b.ecran(56, 52), p);
    assert.ok(b.proche(p, 1).d < 2.25 && b.proche(p, 2).d < 2.25, 'les deux corps sont sous le doigt');
    assert.equal(effet(r), reste ? 'appel' : 'azur'); assert.equal(r.soumis.length, reste ? 1 : 0);
  }
});

test('T2b-1b, 1 : l\'épingle d\'un Appel d\'Azur posée sur un flocon libre ne prend pas le toucher ; ailleurs, et pour une annonce datée, elle ouvre sa feuille', () => {
  const cas = [[true, [G.appelGisement, 78, 38, -1], 'appel'], [true, [G.appelEtendue, 78, 38, -1], 'appel'], [false, [G.appelGisement, 78, 38, -1], 'epingleRivale'], [true, [G.coupeEtrangere, 78, 38, 360], 'epingleRivale'], [true, [G.morsure, 78, 38, 360], 'epingleRivale'], [true, [G.poussee, 78, 38, 360], 'epingleRivale']];
  for (const [genre, echelle, taille] of TAILLES) for (const [flocon, [quoi, x, y, tEffet], attendu] of cas) {
    const vue = monde({ flocon, fil: [], j2: { ...codeAzur(CORPS.length, 0) } }); [2, quoi, x, y, 0, tEffet].forEach((q, k) => { vue.intentionsAutres[k] = q; }); assert.equal(IA_LARGEUR, 6);
    const b = doigt(vue, { genre, camera: cam(echelle), taille }); assert.equal(effet(b.toucher(b.ecran(78, 38))), attendu, `${genre}, ${flocon ? 'flocon' : 'sol nu'}, ${quoi}`);
    // l'épingle reste atteignable : au doigt, l'appui long ouvre sa feuille et n'envoie rien (J2-55 : chaque cible par la puce, la loupe ou l'appui long)
    if (genre === 'doigt') { const l = b.appuyer(b.ecran(78, 38)); assert.deepEqual([l.etat.feuille?.genre, l.soumis], ['epingleRivale', []], `appui long, ${quoi}`); }
  }
  // sa cellule vive à côté du flocon : le toucher douteux ouvre sa feuille, où l'épingle a sa puce
  for (const [genre, echelle, taille] of TAILLES) {
    const vue = monde({ reste: false, fil: segment(74, 41, 84, 41), j2: { ...codeAzur(CORPS.length, 11) } }); [2, G.appelGisement, 78, 39, 0, -1].forEach((q, k) => { vue.intentionsAutres[k] = q; });
    const b = doigt(vue, { genre, camera: cam(echelle), taille }), f = b.toucher(b.ecran(78, 39)).etat.feuille; assert.equal(f?.genre, 'rivale', genre); assert.ok(f.puces.some(q => q.genre === 'epingleRivale'), genre);
  }
});

test('T2b-1b, 1 : une Morsure voulue n\'est pas plus dure : les sept du quatrième joueur, au même point, et tout le long d\'un fil vif sur une odeur', () => {
  for (const e of RATES) { const b = doigt(vueRatee(e), { graine: e.graine, camera: e.camera }), r = e.de ? b.glisser(e.de, e.a) : b.toucher(e.a); assert.equal(effet(r), e.de ? 'morsure' : 'azur', e.nom); }
  for (const [genre, echelle, taille] of TAILLES) {
    const vue = monde({ flocon: false, odeur: true, reste: false }), b = doigt(vue, { genre, camera: cam(echelle), taille }), de = b.ecran(56, 52); let n = 0;
    for (let x = 73; x <= 84; x += 0.7) for (const y of [38.4, 39.3, 40, 40.8, 41.7]) { n++; assert.equal(effet(b.glisser(de, b.ecran(x, y))), 'morsure', `${genre}, (${x.toFixed(1)}, ${y})`); }
    assert.ok(n >= 60);
  }
});
