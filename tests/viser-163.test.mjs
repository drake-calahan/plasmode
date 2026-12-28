// Décision 163 (a, b) du J3 (sprint S1, lot A « Viser juste »), plainte du joueur : « des bras qui partent sans contrôle de ma part ».
// Le fil d'Azur fait une cellule dans les règles et environ quatre à l'écran : le glisser relâché sur le bleu, à côté de la
// cellule, posait un Appel. Une rivale se vise là où on la voit ; le glisser, le ruban et le toucher lisent la même fonction.
// Les sept premières trames sont celles des ordres ratés du quatrième joueur neuf. Mesure de la peau : docs/v2/s1/lot-163a.md.
import test from 'node:test';
import assert from 'node:assert/strict';
import { RATES, vueRatee, vueDe, pageDe, doigt, effet, NOTIONS } from './aides/viser-163.mjs';
import { descriptionEveil, segment, goutte } from './aides/eveil-trame.mjs';
import { codeAzur } from './aides/gestes-s1.mjs';
import { relever } from './aides/lexique.mjs';
import { creerControle } from '../src/interface/controle.js';
import { creerCamera, redimensionner, poserBoite } from '../src/interface/camera.js';
import { creerAutomateEcran } from '../src/interface/automates/ecran.js';

const CORPS = [...goutte(40, 52), ...segment(43, 52, 60, 52)];
const fil = [...segment(68, 40, 90, 40), ...segment(90, 41, 90, 60)].map(([x, y]) => [x, y, 2]);
const masse = [...goutte(84, 66, 30)].map(([x, y]) => [x, y, 2]);
const monde = (o = {}) => { const corps = o.corps ?? CORPS, etrangers = o.etrangers ?? [...fil, ...masse]; return vueDe(descriptionEveil({ gisements: [], taches: [], epingles: [], coeurs: [{ x: 40, y: 52 }], jetons: { libres: 1 }, tic: 300, j2: codeAzur(corps.length, etrangers.length), ...o, corps, etrangers, revele: undefined })); };
const morsure = r => r.lances.find(c => c.type === 'mordre') ?? r.etat.question;

test('163 (163-2) : les six glissers ratés du joueur neuf sont des Morsures, son toucher raté ouvre la feuille d\'Azur ; le ruban le dit avant', () => {
  assert.equal(RATES.length, 7);
  for (const libres of [1, 0]) for (const e of RATES) {
    const b = doigt(vueRatee(e, { libres }), { graine: e.graine, camera: e.camera });
    const r = e.de === null ? b.toucher(e.a) : b.glisser(e.de, e.a), az = b.proche(e.a, 2), ou = `${e.nom}, ${libres} jeton : Azur à ${az.d.toFixed(2)} cellule`;
    if (e.de === null) { assert.equal(effet(r), 'azur', ou); assert.deepEqual([r.etat.feuille.x, r.etat.feuille.y], [az.x, az.y], ou); continue; }
    assert.deepEqual([r.ruban, effet(r)], ['morsure', 'morsure'], ou);
    const m = morsure(r); assert.deepEqual([m.cible, m.x, m.y], [2, az.x, az.y], `${ou} : la cellule la plus proche`);
    assert.deepEqual(r.soumis, [], ou);
  }
});

// un balayage de points autour d'Azur, de ton corps, d'une épingle, d'un flocon et de ton cœur, à plusieurs grossissements et à la
// peau de plusieurs graines : ce que le ruban annonce, ce que le glisser donne et ce que le toucher ouvre
const SCENES = [
  ['un fil et une masse, une épingle et un flocon dessus', { epingles: [{ numero: 3, x: 76, y: 41, t0: 100 }], gisements: [{ numero: 0, x: 88, y: 50, reste: 200, resteInitial: 200, rayon: 3 }] }, [62, 34, 94, 72]],
  ['le front au contact', { corps: [...CORPS, ...segment(61, 52, 68, 52), ...segment(68, 41, 68, 51)] }, [60, 34, 84, 58]],
];
const VUES = [['souris', 9.5, 0], ['souris', 14, 4], ['doigt', 14, 7], ['doigt', 6.5, 3]];   // la dernière : l'aimant du doigt passe la peau
test('163 (a) : le ruban, le glisser et le toucher visent la même chose partout ; Azur à une portée de peau est visée, sauf derrière une épingle, un cœur, une cellule à toi plus proche ou un flocon libre', async () => {
  const { PORTEE_PEAU } = await import('../src/interface/visee.js');
  assert.equal(PORTEE_PEAU, 2.25);
  for (const [nom, o, [x0, y0, x1, y1]] of SCENES) for (const [genre, echelle, graine] of VUES) {
    const vue = monde(o), b = doigt(vue, { graine, genre, camera: { cx: (x0 + x1) / 2 - 6, cy: (y0 + y1) / 2, echelle, palier: 1 } });
    const aimant = (genre === 'souris' ? 3 : 14) / echelle + 0.5, portee = Math.max(PORTEE_PEAU, aimant), de = b.ecran(55, 52);
    let visees = 0, autres = 0, douteux = 0, disputes = 0;
    for (let y = y0; y <= y1; y += 0.83) for (let x = x0; x <= x1; x += 0.83) {
      const p = b.ecran(x, y); if (p[0] < 70 || p[1] < 70 || p[0] > 1330 || p[1] > 896) continue;
      const g = b.glisser(de, p), t = b.toucher(p), az = b.proche(p, 2), moi = b.proche(p, 1), w = b.vise(p), sous = vue.proprio[Math.floor(w.y) * vue.W + Math.floor(w.x)];
      const ou = `${nom}, ${genre} × ${echelle}, graine ${graine}, (${x.toFixed(1)}, ${y.toFixed(1)}) : Azur à ${az.d.toFixed(2)}, toi à ${moi.d.toFixed(2)}, dessous ${sous} ; ruban ${g.ruban}, glisser ${effet(g)}, toucher ${effet(t)}`;
      assert.equal(g.ruban === 'morsure', effet(g) === 'morsure', ou);
      // (refondu à la tâche T2b-20, décision 260 e) forme d'avant : toute loupe se jugeait comme une épingle (« assert.equal(effet(g), 'appel') »). Azur en tête de la loupe : le doigt est sur le sol libre,
      // plus loin d'elle que sa peau, à l'aimant seul ; le ruban, que le joueur lit avant de lâcher, et le glisser visent toujours Azur, le toucher sans ruban demande lequel des deux
      if (t.etat.loupe?.candidats[0].genre === 'rivale') { disputes++; assert.ok(genre === 'doigt' && echelle < 8 && sous === 0 && az.d > PORTEE_PEAU && az.d <= portee && moi.d >= az.d, ou); assert.equal(effet(g), 'morsure', ou); continue; }
      const epingle = t.etat.feuille?.genre === 'epingle' || t.etat.loupe !== null || t.etat.feuille?.genre === 'coeur';
      if (epingle) { if (sous !== 2) assert.equal(effet(g), 'appel', ou); continue; }   // (une cellule d'Azur sous le doigt même reste une Morsure : la forme d'avant)
      // (refondu, décision 164 a) forme d'avant : « assert.equal(effet(g) === 'morsure', effet(t) === 'azur', ou); » partout. Là où un flocon
      // libre et sa peau sont tous deux sous le doigt, le ruban et le glisser disent toujours Appel ; le toucher demande, [Appel au flocon] d'abord
      const doute = effet(g) === 'appel' && effet(t) === 'azur' && t.hud().feuille.decisions[0]?.nom === 'appelFlocon';
      if (doute) { douteux++; assert.ok(o.gisements && Math.hypot(w.x - 88.5, w.y - 50.5) < 4.5 && az.d <= portee && moi.d >= az.d && sous === 0, `${ou} : le doute sans flocon ni peau`); }
      else assert.equal(effet(g) === 'morsure', effet(t) === 'azur', ou);
      if (effet(g) === 'morsure') { visees++; const m = morsure(g); if (sous !== 2) assert.deepEqual([m.x, m.y, t.etat.feuille.x, t.etat.feuille.y], [az.x, az.y, az.x, az.y], ou); } else autres++;
      if (sous === 2) assert.equal(effet(g), 'morsure', ou);
      else if (az.d > portee || moi.d < az.d) assert.notEqual(effet(g), 'morsure', ou);
      else if (!(o.gisements && Math.hypot(b.vise(p).x - 88.5, b.vise(p).y - 50.5) < 4.5)) assert.equal(effet(g), 'morsure', ou);
    }
    assert.ok(visees > 60 && autres > 60, `${nom}, ${genre} : ${visees} visées, ${autres} autres`);
    assert.equal(douteux > 0, o.gisements !== undefined, `${nom}, ${genre} : ${douteux} touchers douteux`);
    assert.equal(disputes > 0, genre === 'doigt' && echelle < 8, `${nom}, ${genre} × ${echelle} : ${disputes} touchers disputés`);
  }
});

test('163 (a) : poser un Appel à côté d\'Azur reste possible : un flocon libre à 2 cellules de son fil, le sol nu à plus de 3 cellules', () => {
  // le flocon (rayon 2) est centré à 4 cellules du fil : son bord est à 2 cellules de lui
  const o = { gisements: [{ numero: 0, x: 78, y: 36, reste: 200, resteInitial: 200, rayon: 2 }] };
  for (const [genre, echelle, graine] of [...VUES, ['souris', 8.62, 9]]) {
    const b = doigt(monde(o), { graine, genre, camera: { cx: 72, cy: 42, echelle, palier: 1 } }), de = b.ecran(55, 52);
    for (const [x, y] of [[78, 36], [78, 38], [77, 37], [79, 37]]) {
      // (refondu, décision 164 a) forme d'avant : « assert.deepEqual([g.ruban, effet(g), effet(t)], ['appel', 'appel', 'appel'], …) ». Où sa
      // peau est aussi sous le doigt (portée 2,25 cellules, ou l'aimant), le toucher ouvre sa feuille ; [Appel au flocon] donne le même ordre
      const p = b.ecran(x, y), g = b.glisser(de, p), t = b.toucher(p), douteux = b.proche(p, 2).d <= Math.max(2.25, (genre === 'souris' ? 3 : 14) / echelle + 0.5), ou = `${genre} × ${echelle}, flocon (${x}, ${y})`;
      assert.deepEqual([g.ruban, effet(g), effet(t)], ['appel', 'appel', douteux ? 'azur' : 'appel'], ou);
      if (douteux) { assert.deepEqual(t.soumis, [], ou); assert.equal(t.ctl.bouton('appelFlocon'), true, ou); }
      assert.equal(g.soumis[0].typeAppel, 'gisement'); assert.deepEqual(t.soumis, g.soumis, ou);
    }
    for (let y = 26; y <= 70; y += 1.7) for (let x = 62; x <= 88; x += 1.7) {
      const p = b.ecran(x, y); if (p[0] < 70 || p[1] < 70 || p[0] > 1330 || p[1] > 896 || b.proche(p, 2).d <= 3.05 || b.proche(p, 1).d <= 3) continue;
      const g = b.glisser(de, p), t = b.toucher(p);
      assert.deepEqual([effet(g), effet(t)], ['appel', 'appel'], `${genre} × ${echelle}, sol nu (${x.toFixed(1)}, ${y.toFixed(1)}), Azur à ${b.proche(p, 2).d.toFixed(2)}`);
    }
  }
});

test('163 (a) : le mot écrit au bout du ruban est celui de l\'ordre : « Morsure » sur la peau d\'Azur, « Appel » sur le sol nu', () => {
  // vu sur la vraie page (VISER=captures, 01-ruban) : l'état disait « morsure », la toile écrivait « Appel » (§ 6.1 du J2 : « le ruban écrit Morsure »)
  const b = doigt(monde()), de = b.ecran(55, 52);
  for (const [x, y, mot, autre] of [[76, 41.6, 'Morsure', 'Appel'], [76, 46, 'Appel', 'Morsure']]) {
    const g = b.glisser(de, b.ecran(x, y)), { scene, ecrits } = pageDe(b.vue, b.camera, { etat: { ruban: g.trace } });
    assert.equal(effet(g), mot.toLowerCase()); assert.equal(scene.ruban.texte, mot);
    const bout = ecrits.filter(e => Math.hypot(e.x - g.trace.x, e.y - g.trace.y) < 40).map(e => e.texte);
    assert.ok(bout.includes(mot) && !bout.includes(autre), `au bout du ruban : ${bout.join(', ')}`);
  }
});

test('163 (a) : au bord d\'un flocon qu\'Azur borde, la cellule sous le doigt est celle qu\'on voit : dessinée à elle, c\'est elle ; dessinée libre, c\'est le flocon', () => {
  const o = SCENES[0][1], G = o.gisements[0];
  for (const [genre, echelle, graine] of VUES) {
    const vue = monde(o), b = doigt(vue, { graine, genre, camera: { cx: 80, cy: 52, echelle, palier: 1 } }), de = b.ecran(55, 52), c = b.ecran(G.x, G.y); let elle = 0, flocon = 0;   // c : le centre du cercle dessiné
    for (let y = 46; y <= 54; y += 0.31) for (let x = 85; x <= 93; x += 0.31) {
      const p = b.ecran(x, y), az = b.proche(p, 2), nu = b.proche(p, 0), g = b.glisser(de, p), t = b.toucher(p), w = b.vise(p), sous = vue.proprio[Math.floor(w.y) * vue.W + Math.floor(w.x)];
      const ou = `${genre} × ${echelle}, graine ${graine}, (${x.toFixed(2)}, ${y.toFixed(2)}) : Azur à ${az.d.toFixed(2)}, libre (${nu.x}, ${nu.y}) à ${nu.d.toFixed(2)} ; ruban ${g.ruban}, glisser ${effet(g)}, toucher ${effet(t)}`;
      if (Math.abs(az.d - nu.d) < 0.02) continue;
      if (az.d < nu.d) { elle++; assert.deepEqual([g.ruban, effet(g), effet(t)], ['morsure', 'morsure', 'azur'], ou); }
      else if (sous === 0 && Math.hypot(p[0] - c[0], p[1] - c[1]) <= G.rayon * echelle) {
        // (refondu, décision 164 a) forme d'avant : « assert.deepEqual([g.ruban, effet(g), effet(t)], ['appel', 'appel', 'appel'], ou); » : le
        // toucher demande quand sa peau est aussi sous le doigt
        const portee = Math.max(2.25, (genre === 'souris' ? 3 : 14) / echelle + 0.5);
        flocon++; assert.deepEqual([g.ruban, effet(g), effet(t)], ['appel', 'appel', az.d <= portee ? 'azur' : 'appel'], ou);
      }
    }
    assert.ok(elle > 40 && flocon > 100, `${genre} × ${echelle} : ${elle} à elle, ${flocon} au flocon`);
  }
});

// (refondu à S1-2c3, décision 172 b, 1) une cellule à toi au milieu d'Azur : le ruban dit toujours Appel, et l'écran demande (sa feuille, l'Appel d'abord) ;
// forme d'avant : `assert.deepEqual([r.g.ruban, effet(r.g)], ['appel', 'appel'])` là, et `effet(r.g) === 'appel'` sur ton cœur
test('163 (a) : une épingle, ton cœur et une cellule à toi plus proche passent avant elle ; sans la Morsure ouverte, le glisser reste un Appel ; aucune rivale, rien ne change', () => {
  const voir = (o, [x, y], extra = {}) => { const b = doigt(monde(o), extra), p = b.ecran(x, y); return { g: b.glisser(b.ecran(55, 52), p), t: b.toucher(p) }; };
  let r = voir({ epingles: [{ numero: 3, x: 76, y: 38, t0: 100 }] }, [76, 38]);
  assert.deepEqual([r.g.ruban, effet(r.g), effet(r.t)], ['appel', 'appel', 'epingle']);
  const demande = g => { assert.deepEqual([g.ruban, effet(g), g.soumis], ['appel', 'azur', []]); assert.ok(/^appel/.test(g.hud().feuille.decisions[0].nom)); };
  r = voir({ corps: [...CORPS, [76, 38]] }, [76, 38]);
  demande(r.g); assert.notEqual(effet(r.t), 'azur');
  r = voir({ corps: [...CORPS, [76, 38]], coeurs: [{ x: 76, y: 38 }] }, [76, 38.4]);
  assert.equal(effet(r.t), 'coeur'); demande(r.g);
  // la cellule d'Azur plus proche que la tienne : elle
  r = voir({ corps: [...CORPS, [76, 36]] }, [76, 38.6]);
  assert.deepEqual([r.g.ruban, effet(r.g), effet(r.t)], ['morsure', 'morsure', 'azur']);
  r = voir({}, [76, 41.6], { notions: NOTIONS.filter(n => n !== 'morsure') });
  assert.deepEqual([r.g.ruban, effet(r.g)], ['appel', 'appel']);
  r = voir({ etrangers: [] }, [76, 41.6]);
  assert.deepEqual([r.g.ruban, effet(r.g), effet(r.t)], ['appel', 'appel', 'appel']);
});

test('163 (a) : au front, ton corps est plus près du doigt et l\'une de tes structures est à l\'aimant : sa feuille s\'ouvre et garde la puce d\'Azur, un toucher de plus la vise', () => {
  // vu par J2-55 (parties du Scripté, graine 2, tic 1582, portrait) : la puce avait disparu avec la cible, Azur à 1,8 cellule du doigt
  const structures = [{ numero: 7, t: 'tronc', cellules: segment(57, 52, 62, 52) }], etrangers = segment(50, 50, 74, 50).map(([x, y]) => [x, y, 2]);
  for (const [genre, echelle] of [['doigt', 6.5], ['doigt', 9.5]]) {
    const b = doigt(monde({ structures, etrangers }), { genre, camera: { cx: 60, cy: 52, echelle, palier: 1 } }), p = b.ecran(59, 51.4), t = b.toucher(p), f = t.etat.feuille;
    assert.ok(b.proche(p, 1).d < b.proche(p, 2).d && b.proche(p, 2).d < 14 / echelle + 0.5, 'le doigt : plus près de toi, elle à l\'aimant');
    assert.equal(f?.genre, 'structure', `${genre} × ${echelle} : ${effet(t)}`);
    const k = f.puces.findIndex(q => q.genre === 'rivale'); assert.ok(k > 0, `${genre} × ${echelle}, les puces : ${f.puces.map(q => q.genre).join(', ')}`);
    assert.equal(t.ctl.bouton('puce', k), true); assert.deepEqual([t.ctl.etat().feuille.genre, t.ctl.etat().feuille.org], ['rivale', 2]);
  }
});

test('163 (a) : la feuille d\'Azur ouverte à côté d\'elle garde [Appel ici] vers le point touché ; un toucher sur sa peau par-dessus une feuille ouverte ne pose pas d\'Appel', () => {
  const b = doigt(monde()), p = b.ecran(76, 42), t = b.toucher(p);
  assert.equal(effet(t), 'azur');
  assert.ok(t.hud().feuille.decisions.some(d => d.nom === 'morsure')); assert.ok(t.hud().feuille.decisions.some(d => d.nom === 'appel' && !d.inactif));
  assert.equal(t.ctl.bouton('appel'), true); assert.deepEqual(t.soumis.map(c => [c.type, c.x, c.y]), [['appeler', 76, 42]]);
  // la feuille du cœur ouverte, puis un toucher sur la peau d'Azur, au bord d'un flocon qu'elle borde : aucun Appel
  const f = doigt(monde({ gisements: [{ numero: 0, x: 76, y: 44, reste: 200, resteInitial: 200, rayon: 2 }] }));
  const u = f.toucher(f.ecran(76, 41.4), (ctl, q) => { q('bas', f.ecran(40, 52)); q('haut', f.ecran(40, 52)); assert.equal(ctl.etat().feuille?.genre, 'coeur'); });
  assert.deepEqual(u.soumis, []);
});

test('163 (a) : l\'automate à l\'écran pose un Appel à côté d\'Azur comme un joueur, par sa feuille : jamais une Morsure à la place, sa cellule à un doigt près', () => {
  const vue = monde({ tic: 0 });   // au tic 0, l'automate décide
  const jouer = (graine, notions) => {
    const camera = creerCamera({ largeur: vue.W, hauteur: vue.H }), soumis = [], lances = [];
    redimensionner(camera, 823, 707); poserBoite(camera, { cx: 60, cy: 52, rayon: 50 });
    const controle = creerControle({ camera, notions, soumettre: c => soumis.push(c), lancerFantome: c => lances.push(c) });
    let loupe = false;   // (260 e) la loupe s'est ouverte en route
    const vu = new Proxy(controle, { get: (c, nom) => typeof c[nom] !== 'function' ? c[nom] : (...l) => { const r = c[nom](...l); loupe ||= c.etat().loupe !== null; return r; } });
    const automate = creerAutomateEcran({ controle: vu, camera, graine, notions, parGestes: true, decider: (o, l) => { l.push({ type: 'appeler', x: 76, y: 42, typeAppel: 'etendue' }); } });
    controle.trame(vue); automate.trame(vue);
    return { soumis, manques: automate.bilan().manques.length, echelle: camera.echelle, loupe };
  };
  let memes = 0, loupes = 0;
  for (let graine = 1; graine <= 20; graine++) {
    const { soumis, manques, echelle, loupe } = jouer(graine, NOTIONS);
    assert.deepEqual([soumis.map(c => c.type), manques], [['appeler'], 0], `graine ${graine} : ${JSON.stringify(soumis)}`);
    assert.ok(Math.hypot(soumis[0].x - 76, soumis[0].y - 42) <= 12 * Math.SQRT2 / echelle + 1, `graine ${graine} : ${JSON.stringify(soumis)} à ${echelle}`);
    // la feuille ouverte là où le doigt s'est relevé : l'Appel que donnait ce même glisser avant la décision 163 (celui d'un lieu sans
    // Morsure), à la même cellule ; seul un doigt relevé sur une cellule d'Azur même recommence, comme avant
    const avant = jouer(graine, NOTIONS.filter(n => n !== 'morsure')).soumis;
    if (vue.proprio[avant[0].y * vue.W + avant[0].x] !== 0) continue;
    memes++;
    // (refondu à la tâche T2b-20, décision 260 e) forme d'avant : « assert.deepEqual(soumis, avant) » pour toutes. Quand le sol et Azur se disputent le doigt, la loupe s'ouvre et le second toucher vise pour de bon :
    // l'Appel tombe à une cellule de celui d'avant au plus, et pas plus loin de la cellule voulue ; sans loupe, la même cellule qu'avant
    if (!loupe) { assert.deepEqual(soumis, avant, `graine ${graine}`); continue; }
    loupes++;
    const ecart = c => Math.max(Math.abs(c.x - 76), Math.abs(c.y - 42));
    assert.ok(Math.max(Math.abs(soumis[0].x - avant[0].x), Math.abs(soumis[0].y - avant[0].y)) <= 1 && ecart(soumis[0]) <= Math.max(1, ecart(avant[0])), `graine ${graine}, par la loupe : ${JSON.stringify([soumis, avant])}`);
  }
  assert.ok(memes >= 15 && loupes >= 1 && loupes < memes, `${memes} graines sur 20 au même endroit, dont ${loupes} par la loupe`);
});

// ---------------------------------------------------------------- (b) un flocon couvert

const FLOCON = { numero: 0, x: 84, y: 66, reste: 200, resteInitial: 200, rayon: 3 };
const bouton = (r, nom) => r.hud().feuille.decisions.find(d => d.nom === nom);
test('163 (b) : sur un flocon couvert par Azur, sa feuille offre [Appel au flocon], vers la cellule libre du flocon la plus proche de son centre', () => {
  // une cellule libre à (82, 67), une autre plus loin du centre à (84, 63)
  const etrangers = masse.filter(([x, y]) => !(x === 82 && y === 67) && !(x === 84 && y === 63));
  const b = doigt(monde({ etrangers, gisements: [FLOCON] })), t = b.toucher(b.ecran(84, 66));
  assert.equal(effet(t), 'azur');
  const d = bouton(t, 'appelFlocon'); assert.ok(d, 'le bouton est là'); assert.equal(d.texte, 'Appel au flocon'); assert.notEqual(d.inactif, true);
  assert.equal(bouton(t, 'appel'), undefined, 'un seul bouton d\'Appel');
  assert.equal(t.ctl.bouton('appelFlocon'), true);
  assert.deepEqual(t.soumis, [{ type: 'appeler', x: 82, y: 67, typeAppel: 'gisement' }]); assert.equal(t.ctl.etat().feuille, null);
});

// (refondu, relecture du 27/12 (249 c) : forme d'avant : « mords-la d'abord »)
test('163 (b) : plus une cellule libre : le bouton est gris, la feuille dit « Flocon couvert par Azur : [Morsure] d\'abord », et presser le bouton le redit sans rien soumettre', () => {
  const b = doigt(monde({ etrangers: [...fil, ...goutte(84, 66, 60).map(([x, y]) => [x, y, 2])].filter(([x, y], k, l) => l.findIndex(c => c[0] === x && c[1] === y) === k), gisements: [FLOCON] })), t = b.toucher(b.ecran(83, 66)), MOT = 'Flocon couvert par Azur : [Morsure] d\'abord.';
  const d = bouton(t, 'appelFlocon'); assert.ok(d); assert.equal(d.inactif, true);
  assert.ok(t.hud().feuille.pourquoi.includes(MOT), t.hud().feuille.pourquoi.join(' | ')); assert.deepEqual(relever(MOT), []);
  assert.equal(t.ctl.bouton('appelFlocon'), false); assert.deepEqual(t.soumis, []);
  assert.equal(t.hud().refus?.texte, MOT); assert.equal(t.ctl.etat().feuille?.genre, 'rivale', 'la feuille reste : [Morsure] y est');
  // hors de tout flocon, une cellule d'Azur n'offre toujours pas d'Appel
  const s = b.toucher(b.ecran(76, 40)); assert.equal(effet(s), 'azur'); assert.equal(bouton(s, 'appelFlocon'), undefined); assert.equal(bouton(s, 'appel'), undefined);
});

test('163 (b) : une épingle à toi déjà sur ce flocon : [Appel au flocon] ouvre sa feuille au lieu d\'un second Appel', () => {
  const b = doigt(monde({ etrangers: masse.filter(([x, y]) => !(x === 82 && y === 67)), gisements: [FLOCON], epingles: [{ numero: 5, x: 82, y: 67, t0: 100, type: 'gisement' }] })), t = b.toucher(b.ecran(86, 65));
  assert.equal(effet(t), 'azur'); assert.equal(t.ctl.bouton('appelFlocon'), true);
  assert.deepEqual(t.soumis, []); assert.deepEqual([t.ctl.etat().feuille?.genre, t.ctl.etat().feuille?.numero], ['epingle', 5]);
});
