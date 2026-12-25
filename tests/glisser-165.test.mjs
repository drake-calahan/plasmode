// Décision 165 (a) du J3 (cahier, § 0.47) : au glisser, l'épingle d'une rivale ne compte pas. Au toucher, elle a une feuille : elle passe la
// première, rien ne change. Au glisser, on vise ce qui est dessous : l'ordre se lit comme si elle n'était pas là. Avant, au portrait et au
// palier de départ, un glisser vers la peau d'Azur près d'une de ses épingles partait en Appel (30 sur 70 au fil mince, 29 sur 84 au front :
// docs/v2/s1/contre-164.md, D1). « Le glisser ne change pas » (164 a) est remplacé par ce point.
// Mutations qui doivent faire échouer un essai : tools/sondes/mutations-164.mjs (F).
import test from 'node:test';
import assert from 'node:assert/strict';
import { descriptionEveil, segment, goutte } from './aides/eveil-trame.mjs';
import { codeAzur } from './aides/gestes-s1.mjs';
import { doigt, effet, vueDe } from './aides/viser-163.mjs';
import { GENRES_INTENTION as G } from '../src/interface/lecteur-trame.js';

const CORPS = [...goutte(40, 52), ...segment(43, 52, 60, 52)], FIL = [...segment(68, 40, 90, 40), ...segment(90, 41, 90, 60)].map(([x, y]) => [x, y, 2]);
/** Un fil d'Azur, un flocon libre contre lui, un autre loin d'elle ; `siennes` : ses épingles, [x, y] (un Appel sans décompte). */
const PRES = { numero: 0, x: 78, y: 43, reste: 200, resteInitial: 200, rayon: 2 }, LOIN = { numero: 1, x: 72, y: 62, reste: 200, resteInitial: 200, rayon: 2 };
const monde = ({ siennes = [], ...o } = {}) => vueDe(descriptionEveil({ gisements: [PRES, LOIN], taches: [], epingles: [], coeurs: [{ x: 40, y: 52 }], jetons: { libres: 1 }, tic: 300, ...o, corps: CORPS, etrangers: FIL,
  j2: { ...codeAzur(CORPS.length, FIL.length), intentionsAutres: siennes.map(([x, y, tEffet = -1, genre = G.appelGisement]) => [2, genre, x, y, 0, tEffet]) } }));
const VUES = [['souris', 9.5, 0], ['souris', 14, 4], ['doigt', 14, 7], ['doigt', 6.5, 3], ['doigt', 3.48, 5]];   // la dernière : le portrait, au palier où une partie commence
const camera = echelle => ({ cx: 72, cy: 50, echelle, palier: 1 });
// ce qu'un glisser a donné : le mot du ruban, l'ordre, sa cible
const donne = r => { const m = r.lances.find(c => c.type === 'mordre') ?? r.etat.question, c = m ?? r.soumis[0] ?? {}; return [r.ruban, effet(r), c.type ?? null, c.x ?? null, c.y ?? null, c.typeAppel ?? null]; };

test('165 (a) : au glisser, l\'ordre et le mot du ruban se lisent comme si l\'épingle d\'Azur n\'était pas là, partout ; sur sa peau, une Morsure', () => {
  const siennes = [[74, 40], [82, 40], [78, 44], [72, 62], [66, 50]];   // deux sur sa peau, une sur le flocon qui la touche, une sur le flocon loin d'elle, une au sol nu
  for (const [genre, echelle, graine] of VUES) {
    const o = { graine, genre, camera: camera(echelle) }, avec = doigt(monde({ siennes }), o), sans = doigt(monde(), o), de = avec.ecran(55, 52);
    let peau = 0, flocon = 0, nu = 0;
    for (const [ex, ey] of siennes) for (let dy = -2.7; dy <= 2.7; dy += 0.6) for (let dx = -2.7; dx <= 2.7; dx += 0.6) {
      const p = avec.ecran(ex + dx, ey + dy), a = donne(avec.glisser(de, p)), s = donne(sans.glisser(de, p));
      assert.deepEqual(a, s, `${genre} × ${echelle}, graine ${graine}, épingle (${ex}, ${ey}), doigt (${(ex + dx).toFixed(1)}, ${(ey + dy).toFixed(1)}), Azur à ${avec.proche(p, 2).d.toFixed(2)}`);
      if (a[1] === 'morsure') peau++; else if (a[5] === 'gisement') flocon++; else nu++;
    }
    assert.ok(peau > 60 && flocon > 40 && nu > 20, `${genre} × ${echelle} : ${peau} Morsures, ${flocon} Appels au flocon, ${nu} au sol nu`);
  }
});

test('165 (a) : sur un flocon libre loin d\'elle, sous son épingle, un glisser reste un Appel à ce flocon ; sur sa peau, sous son épingle, une Morsure', () => {
  for (const [genre, echelle, graine] of VUES) {
    const b = doigt(monde({ siennes: [[72, 62], [74, 40]] }), { graine, genre, camera: camera(echelle) }), de = b.ecran(55, 52);
    const f = b.glisser(de, b.ecran(72, 62)); assert.deepEqual([f.ruban, f.soumis.map(c => [c.type, c.typeAppel])], ['appel', [['appeler', 'gisement']]], `${genre} × ${echelle}`);
    const p = b.ecran(74, 40.9), m = b.glisser(de, p); assert.equal(b.vue.proprio[Math.floor(b.vise(p).y) * b.vue.W + Math.floor(b.vise(p).x)], 0, 'le doigt est à côté de ses cellules');
    assert.deepEqual([m.ruban, effet(m), m.soumis], ['morsure', 'morsure', []], `${genre} × ${echelle}`);
    assert.deepEqual([m.lances[0].type, m.lances[0].cible, m.lances[0].y], ['mordre', 2, 40]);
  }
});

test('165 (a) : au toucher rien ne change, l\'épingle d\'Azur ouvre sa feuille ; une épingle à toi passe toujours devant, au glisser aussi', () => {
  for (const [genre, echelle] of [['souris', 14], ['doigt', 14]]) {
    const b = doigt(monde({ siennes: [[74, 40]] }), { genre, camera: camera(echelle) }), t = b.toucher(b.ecran(74, 40.4));
    assert.ok(t.etat.feuille?.genre === 'epingleRivale' || t.etat.loupe?.candidats[0]?.genre === 'epingleRivale', `${genre} : ${effet(t)}`); assert.deepEqual([t.soumis, t.lances], [[], []]);
    const c = doigt(monde({ siennes: [[74, 40]], epingles: [{ numero: 3, x: 74, y: 38, t0: 100 }] }), { genre, camera: camera(echelle) }), g = c.glisser(c.ecran(55, 52), c.ecran(74, 38.4));
    assert.deepEqual([g.ruban, effet(g)], ['appel', 'appel'], `${genre} : ton épingle d'abord`);
  }
});

// Décision 170 (a) (cahier, § 0.52 ; n3 de docs/v2/s1/contre-164-b.md) : seule une épingle à toi passe devant elle. Avant, ton cœur, un site et un
// organe passaient aussi : au portrait, quand Azur pressait le cœur, 50 glissers sur 231 posés sur sa peau partaient en Appel.
const PRESSE = segment(43, 42, 43, 62).map(([x, y]) => [x, y, 2]), COEUR = [...goutte(40, 52).filter(([x]) => x < 42), ...segment(22, 52, 37, 52)];   // elle a mangé le bord de ta goutte
const presse = (o = {}) => vueDe(descriptionEveil({ gisements: [], taches: [], epingles: [], coeurs: [{ x: 40, y: 52 }], jetons: { libres: 1 }, tic: 300, ...o, corps: COEUR, etrangers: PRESSE,
  j2: { ...codeAzur(COEUR.length, PRESSE.length), intentionsAutres: [] } }));
const PORTRAITS = [['doigt', 3.48, 5], ['doigt', 6.5, 3], ['doigt', 6.5, 0]];

test('170 (a) : Azur contre ton cœur, un glisser sur sa peau est une Morsure ; plus près de toi que d\'elle, un Appel ; au toucher, ton cœur ouvre sa feuille', () => {
  for (const [genre, echelle, graine] of PORTRAITS) {
    const b = doigt(presse(), { graine, genre, camera: { cx: 44, cy: 52, echelle, palier: 1 } }), de = b.ecran(24, 52); let peau = 0, sous = 0, toi = 0;
    for (let y = 46; y <= 58; y += 0.5) for (let x = 37; x <= 45.5; x += 0.5) {
      const p = b.ecran(x, y), elle = b.proche(p, 2).d, corps = b.proche(p, 1).d; if (Math.abs(elle - corps) < 0.3) continue;
      const m = b.glisser(de, p), ou = `${genre} × ${echelle}, graine ${graine}, doigt (${x}, ${y}) : elle à ${elle.toFixed(2)}, toi à ${corps.toFixed(2)}`;
      if (elle < corps && elle < 2) { peau++; assert.deepEqual([m.ruban, effet(m)], ['morsure', 'morsure'], ou); const e = b.toucher(p).etat; if ((e.feuille ?? e.loupe?.candidats[0])?.genre === 'coeur') sous++; }
      else if (corps < elle) { toi++; assert.deepEqual([m.ruban, effet(m)], ['appel', 'appel'], ou); }
    }
    assert.ok(peau > 60 && toi > 60, `${genre} × ${echelle} : ${peau} sur elle, ${toi} sur toi`);
    if (echelle < 5) assert.ok(sous > 20, `au portrait, ton cœur répond au toucher à ${sous} de ces points : c'est là que le glisser partait en Appel`);
  }
});
