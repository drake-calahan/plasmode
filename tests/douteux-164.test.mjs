// Décision 164 (a) du J3 (cahier, § 0.46) : un toucher douteux ne pose rien. Le doigt est à la fois sur un flocon révélé dont la cellule est
// libre et sur la peau d'Azur : le toucher posait un Appel (163 a, « le flocon l'emporte ») ; il ouvre la feuille d'Azur, [Appel au flocon]
// d'abord, puis ses gestes. Le glisser et son ruban ne changent pas : le ruban nomme l'ordre avant qu'on relâche.
// Mutations qui doivent faire échouer un essai : tools/sondes/mutations-164.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { descriptionEveil, segment, goutte } from './aides/eveil-trame.mjs';
import { codeAzur } from './aides/gestes-s1.mjs';
import { doigt, effet, vueDe, NOTIONS } from './aides/viser-163.mjs';
import { creerControle } from '../src/interface/controle.js';
import { creerCamera, redimensionner, poserBoite } from '../src/interface/camera.js';
import { creerAutomateEcran } from '../src/interface/automates/ecran.js';

const CORPS = [...goutte(40, 52), ...segment(43, 52, 60, 52)], FIL = segment(68, 40, 90, 40).map(([x, y]) => [x, y, 2]);
/** Un fil d'Azur et, contre lui, un flocon de rayon 2 dont les cellules sont libres. */
const FLOCON = { numero: 4, x: 78, y: 37, reste: 200, resteInitial: 200, rayon: 2 };
const monde = (o = {}) => { const corps = o.corps ?? CORPS, etrangers = o.etrangers ?? FIL; return vueDe(descriptionEveil({ gisements: [FLOCON], taches: [], epingles: [], coeurs: [{ x: 40, y: 52 }], jetons: { libres: 1 }, tic: 300, j2: codeAzur(corps.length, etrangers.length), ...o, corps, etrangers })); };
const VUES = [['souris', 9.5, 0], ['souris', 14, 4], ['doigt', 14, 7], ['doigt', 6.5, 3], ['souris', 8.62, 9]];
const noms = r => (r.hud().feuille?.decisions ?? []).map(d => d.nom);
const camera = (echelle, cx = 74, cy = 42) => ({ cx, cy, echelle, palier: 1 });
/** Le doigt est-il, pour l'œil, sur le flocon (son cercle dessiné, la cellule dessous libre) et sur la peau d'Azur (à `portee` cellules) ? */
function lieu(b, vue, p, portee, G = FLOCON) {
  const w = b.vise(p), sous = vue.proprio[Math.floor(w.y) * vue.W + Math.floor(w.x)], c = b.ecran(G.x, G.y), az = b.proche(p, 2), nu = b.proche(p, 0), moi = b.proche(p, 1);
  return { flocon: sous === 0 && Math.hypot(p[0] - c[0], p[1] - c[1]) < G.rayon * b.camera.echelle, azur: az.d < portee && moi.d > az.d, egal: Math.abs(az.d - nu.d) < 0.02, aElle: sous === 2 || az.d < nu.d, az, moi };
}

test('164 (a) : sur un flocon libre et la peau d\'Azur à la fois, le toucher ne pose rien ; sa feuille offre [Appel au flocon] d\'abord, puis [Morsure] ; le glisser reste un Appel', () => {
  let douteux = 0, seuls = 0;
  for (const [genre, echelle, graine] of VUES) for (const libres of [1, 0]) {
    const vue = monde({ jetons: { libres } }), b = doigt(vue, { graine, genre, camera: camera(echelle) }), de = b.ecran(55, 52), portee = Math.max(2.25, (genre === 'souris' ? 3 : 14) / echelle + 0.5);
    for (let y = 33.5; y <= 40; y += 0.45) for (let x = 74.5; x <= 81.5; x += 0.45) {
      const p = b.ecran(x, y), l = lieu(b, vue, p, portee); if (l.egal || l.aElle || !l.flocon) continue;
      const g = b.glisser(de, p), t = b.toucher(p), ou = `${genre} × ${echelle}, graine ${graine}, ${libres} jeton, (${x.toFixed(2)}, ${y.toFixed(2)}) : Azur à ${l.az.d.toFixed(2)} ; glisser ${effet(g)}, toucher ${effet(t)}`;
      assert.deepEqual([g.ruban, effet(g)], ['appel', 'appel'], ou);
      if (!l.azur) { if (l.az.d > portee) { seuls++; assert.equal(effet(t), 'appel', ou); } continue; }
      douteux++;
      assert.equal(effet(t), 'azur', ou); assert.deepEqual([t.soumis, t.lances, t.etat.question], [[], [], null], `${ou} : rien ne part`);
      assert.deepEqual(noms(t).slice(0, 2), ['appelFlocon', 'morsure'], ou); assert.equal(noms(t).includes('appel'), false, 'un seul bouton d\'Appel');
      assert.equal(t.hud().feuille.decisions[0].texte, 'Appel au flocon'); assert.notEqual(t.hud().feuille.decisions[0].inactif, true);
      assert.deepEqual([t.etat.feuille.org, t.etat.feuille.x, t.etat.feuille.y], [2, l.az.x, l.az.y], `${ou} : la cellule d'Azur la plus proche`);
      // le bouton donne l'ordre que donnait le toucher, celui du glisser
      assert.equal(t.ctl.bouton('appelFlocon'), true);
      if (libres === 1) { assert.deepEqual(t.soumis, g.soumis, ou); assert.equal(t.soumis[0].typeAppel, 'gisement'); assert.equal(t.ctl.etat().feuille, null); }
      else assert.deepEqual([t.soumis, t.ctl.etat().question], [[], g.etat.question], `${ou} : la question « Remplacer quelle épingle ? »`);
    }
  }
  assert.ok(douteux >= 200, `${douteux} points douteux`); assert.ok(seuls >= 20, `${seuls} points sur le flocon seul`);
});

test('164 (a) : [Morsure] de cette feuille mord sa cellule la plus proche ; la feuille se ferme sans rien poser', () => {
  const b = doigt(monde(), { camera: camera(9.5) }), p = b.ecran(78, 38.2), t = b.toucher(p);
  assert.equal(effet(t), 'azur'); assert.equal(t.ctl.bouton('morsure'), true);
  assert.deepEqual(t.lances.map(c => [c.type, c.cible, c.x, c.y]), [['mordre', 2, 78, 40]]); assert.deepEqual(t.soumis, []);
});

test('164 (a) : par-dessus une feuille ou une question ouverte, et sous la loupe, un toucher douteux n\'appelle pas non plus', () => {
  const b = doigt(monde({ jetons: { libres: 1 }, epingles: [{ numero: 3, x: 50, y: 60, t0: 100 }] }), { camera: camera(9.5, 66, 46) }), p = b.ecran(78, 38.2);
  // la feuille du cœur ouverte : avant, la fermer d'un toucher sur le flocon l'appelait (155 b)
  const f = b.toucher(p, (ctl, q) => { q('bas', b.ecran(40, 52)); q('haut', b.ecran(40, 52)); assert.equal(ctl.etat().feuille?.genre, 'coeur'); });
  assert.deepEqual([f.soumis, effet(f)], [[], 'azur']); assert.equal(noms(f)[0], 'appelFlocon');
  // la question « Remplacer quelle épingle ? » : le toucher y répondait par l'Appel au flocon
  const s = doigt(monde({ jetons: { libres: 0 }, epingles: [{ numero: 3, x: 50, y: 60, t0: 100 }] }), { camera: camera(9.5, 66, 46) });
  const u = s.toucher(s.ecran(78, 38.2), (ctl, q) => { const de = s.ecran(55, 52), a = s.ecran(60, 66); q('bas', de); q('bouge', [(de[0] + a[0]) / 2, (de[1] + a[1]) / 2]); q('bouge', a); q('haut', a); assert.ok(ctl.etat().question, 'la question est posée'); });
  assert.deepEqual([u.soumis, u.etat.question, effet(u)], [[], null, 'azur']);
  // la loupe, ouverte entre deux épingles voisines : dedans, le même point, grossi
  const l = doigt(monde({ jetons: { libres: 1 }, epingles: [{ numero: 3, x: 74, y: 38, t0: 100 }, { numero: 6, x: 75, y: 38, t0: 120 }] }), { camera: camera(7), genre: 'doigt' });
  let q0 = null; const point = l.ecran(74.5, 38);
  const v = l.toucher([700, 480], (ctl, q) => {
    q('bas', point); q('haut', point); const o = ctl.etat().loupe; assert.ok(o, 'la loupe est ouverte');
    const p = l.ecran(78, 38.2); q0 = [o.cx + (p[0] - point[0]) * o.facteur, o.cy + (p[1] - point[1]) * o.facteur]; assert.ok(Math.hypot(q0[0] - o.cx, q0[1] - o.cy) < o.rayon, `dans la loupe : ${JSON.stringify([q0, o.rayon, o.facteur])}`);
    q('bas', q0); q('haut', q0); assert.deepEqual([ctl.etat().feuille?.genre, ctl.etat().feuille?.sol?.dabord], ['rivale', true]); ctl.bouton('fermer');
  });
  assert.equal(v.soumis.length, 0, 'sous la loupe non plus');
});

test('164 (a) : la cellule touchée prise entre-temps, [Appel au flocon] vise la cellule libre du flocon la plus proche de son centre ; plus aucune, il est gris et dit pourquoi', () => {
  const vue = monde(), b = doigt(vue, { camera: camera(9.5) }), p = b.ecran(78, 38.2), t = b.toucher(p);
  const d = t.etat.feuille.sol.cible; assert.equal(vue.proprio[d.y * vue.W + d.x], 0);
  vue.proprio[d.y * vue.W + d.x] = 2;
  assert.equal(t.ctl.bouton('appelFlocon'), true); assert.deepEqual(t.soumis.map(c => [c.x, c.y, c.typeAppel]), [[78, 37, 'gisement']]);
  const w = monde(), c = doigt(w, { camera: camera(9.5) }), u = c.toucher(c.ecran(78, 38.2));
  for (let i = 0; i < w.N; i++) if (Math.hypot(i % w.W - 78, Math.floor(i / w.W) - 37) <= 3) w.proprio[i] = 2;
  assert.deepEqual([u.hud().feuille.decisions[0].nom, u.hud().feuille.decisions[0].inactif], ['appelFlocon', true]);
  // (refondu, relecture du 27/12 (249 c) : forme d'avant : « mords-la d'abord »)
  assert.ok(u.hud().feuille.pourquoi.includes('Flocon couvert par Azur : [Morsure] d\'abord.')); assert.equal(u.ctl.bouton('appelFlocon'), false); assert.deepEqual(u.soumis, []);
});

test('164 (a) : une épingle à toi posée ailleurs sur ce flocon : [Appel au flocon] ouvre sa feuille, sans second Appel (157 b)', () => {
  const b = doigt(monde({ epingles: [{ numero: 5, x: 78, y: 35, t0: 100, type: 'gisement' }] }), { camera: camera(14) }), t = b.toucher(b.ecran(78, 38.3));
  assert.equal(effet(t), 'azur'); assert.equal(t.ctl.bouton('appelFlocon'), true);
  assert.deepEqual(t.soumis, []); assert.deepEqual([t.ctl.etat().feuille?.genre, t.ctl.etat().feuille?.numero], ['epingle', 5]);
});

test('164 (a), 163-3 : sans rivale rien ne change ; Azur loin du flocon, ton corps plus près, ou sa cellule couverte : la règle d\'avant', () => {
  for (const [genre, echelle, graine] of VUES) {
    const o = { graine, genre, camera: camera(echelle) }, seul = doigt(monde({ etrangers: [] }), o);
    for (const [x, y] of [[78, 37], [78, 38.2], [76.5, 38], [79, 36]]) assert.equal(effet(seul.toucher(seul.ecran(x, y))), 'appel', `sans rivale, (${x}, ${y})`);
    // ta cellule sur ce flocon, plus près du doigt qu'elle : l'Appel, comme avant
    const toi = doigt(monde({ corps: [...CORPS, [78, 38], [77, 38], [79, 38]] }), o), p = toi.ecran(78, 37.2);
    if (toi.proche(p, 1).d < toi.proche(p, 2).d) assert.notEqual(effet(toi.toucher(p)), 'azur', `ton corps plus près, ${genre} × ${echelle}`);
  }
  // une cellule du flocon qu'elle couvre : [Morsure] d'abord, comme en 163 b
  const b = doigt(monde({ etrangers: [...FIL, [78, 38, 2], [78, 39, 2]] }), { camera: camera(9.5) }), t = b.toucher(b.ecran(78, 38));
  assert.deepEqual(noms(t).slice(0, 2), ['morsure', 'appelFlocon']);
});

test('164 (a) : l\'automate à l\'écran lit la feuille qui s\'ouvre : une Morsure sur Azur collée à un flocon n\'est jamais un Appel ; un Appel à ce flocon n\'est jamais une Morsure', () => {
  const vue = monde({ tic: 0 });
  const jouer = (graine, d, taille = [823, 707]) => {
    const camera = creerCamera({ largeur: vue.W, hauteur: vue.H }), soumis = [], lances = [];
    redimensionner(camera, ...taille); poserBoite(camera, { cx: 60, cy: 52, rayon: 50 });
    const controle = creerControle({ camera, notions: NOTIONS, soumettre: c => soumis.push(c), lancerFantome: c => lances.push(c) });
    const automate = creerAutomateEcran({ controle, camera, graine, notions: NOTIONS, parGestes: true, decider: (o, l) => { l.push(d); } });
    controle.trame(vue); automate.trame(vue);
    return { soumis, lances, manques: automate.bilan().manques.length };
  };
  for (let graine = 1; graine <= 20; graine++) for (const taille of [[823, 707], [1400, 966]]) {
    const ou = `graine ${graine}, ${taille.join(' × ')}`;
    const m = jouer(graine, { type: 'mordre', cible: 2, x: 78, y: 40 }, taille);
    assert.deepEqual([m.soumis.filter(c => c.type === 'appeler'), m.manques], [[], 0], `${ou} : ${JSON.stringify(m.soumis)}`);
    assert.ok([...m.soumis, ...m.lances].some(c => c.type === 'mordre' && c.cible === 2), `${ou} : la Morsure part`);
    const a = jouer(graine, { type: 'appeler', x: 78, y: 38, typeAppel: 'gisement' }, taille);
    assert.deepEqual([a.soumis.map(c => [c.type, c.typeAppel]), a.manques], [[['appeler', 'gisement']], 0], `${ou} : ${JSON.stringify(a.soumis)}`);
  }
});

test('164 a : l\'automate ouvre la feuille d\'une rivale là où elle est épaisse, loin de ton corps, comme un œil ; pas sur sa première cellule', async () => {
  // (Premier contact, graine 1, tic 2938 : la première cellule d'Azur est un éclat seul au bord d'un flocon ; le doigt bruité de l'automate y posait un
  // Appel, [Traiter] n'était jamais touché, et la partie gagnée finissait perdue. Essai I7 de tests/automate-ecran-lieux-j2.test.mjs)
  const { plusEpaisse } = await import('../src/interface/automates/ecran.js');
  const carte = ['....A.......', '............', '.....oo.....', '.AAAoo..AAA.', '.AAAoo..AAA.', '.AAAoo..AAA.', '............'], W = 12;
  const C = { W, H: carte.length, proprio: Uint8Array.from(carte.join(''), c => (c === 'A' ? 2 : c === 'o' ? 1 : 0)) };
  assert.deepEqual(plusEpaisse(C, 2), { x: 9, y: 4 }, 'le milieu de la masse que ton corps ne touche pas');
  assert.equal(plusEpaisse(C, 3), null, 'plus rien d\'elle');
});
