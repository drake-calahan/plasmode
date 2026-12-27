// Lot T2b-7 (décision 212 a du cahier du J3), le geste. « Un Appel ou une Morsure posé sur le cœur d'une rivale suit ce cœur » : il faut encore pouvoir l'y poser. Le doigt dans l'anneau
// de son cœur vise son cœur, pas la cellule d'à côté : la Morsure du glisser, la feuille du toucher, l'[Appel] de l'une et de l'autre. Un ordre qui attend (un jeton, une réponse)
// part là où est son cœur, tant que le joueur le voit.
// Formes d'avant : une Morsure à la cellule la plus proche du doigt, un cœur sous un doigt manqué trois fois sur quatre ; [Appel ici] à la cellule libre d'à côté, qui ne suit rien ;
// et sur la feuille d'Azur touchée à son cœur, aucun Appel. Un ordre déjà posé sur son cœur ne cache plus son cœur au glisser : le second ordre devenait un Appel.
// Mutations qui doivent faire échouer un essai : tools/sondes/mutations-t2b7.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { doigt, effet, vueDe, NOTIONS } from './aides/viser-163.mjs';
import { creerControle } from '../src/interface/controle.js';
import { descriptionEveil, segment, goutte } from './aides/eveil-trame.mjs';
import { codeAzur } from './aides/gestes-s1.mjs';
import { relever, decrireManques } from './aides/lexique.mjs';

const CORPS = [...goutte(40, 52), ...segment(43, 52, 60, 52)], COEUR = [76, 60];
// un corps large : son cœur au milieu, des cellules d'elle tout autour
const ELLE = goutte(76, 60, 20).map(([x, y]) => [x, y, 2]);
function vue({ coeur = COEUR, epingles = [], libres = 1, gisements = [], merci = false, voile = false, compte = 0, tic = 300 } = {}) {
  const v = vueDe(descriptionEveil({ corps: CORPS, etrangers: ELLE, gisements, taches: [], epingles, coeurs: [{ x: 40, y: 52 }], jetons: { libres }, tic, j2: { ...codeAzur(CORPS.length, ELLE.length, { merci }), voies: [compte, 6, ELLE.length, 0] },
    s1: { vivres: voile ? [-1, -1, 200, 1, 0, 0] : [...coeur, 200, 1, 0, 0] } }));
  v.revele.fill(1); return v;
}
const banc = (o, b = {}) => { const v = vue(o), d = doigt(v, { camera: { cx: 68, cy: 56, echelle: 9.5, palier: 1 }, ...b }), c = d.ecran(...(o?.coeur ?? COEUR)); return { ...d, v, c, de: d.ecran(55, 52), pres: (dx, dy) => [c[0] + dx, c[1] + dy] }; };
const morsure = r => r.lances.find(c => c.type === 'mordre') ?? r.etat.question, ici = m => [m.x, m.y];
const boutons = r => r.hud().feuille.decisions.map(d => d.nom);
/** Autour du centre de son cœur : dedans l'anneau de 15 px, et dehors. */
const DEDANS = [[0, 0], [9, 0], [0, -13], [-10, 10], [12, 6]], DEHORS = [[24, 0], [0, 27], [-20, -20]];

test('212 (a), le geste : dans l\'anneau de son cœur, le glisser et le toucher visent son cœur ; dehors, la cellule la plus proche ; la croix, sa cellule', () => {
  for (const genre of ['souris', 'doigt']) for (const graine of [0, 4]) {
    const b = banc({}, { genre, graine });
    for (const [dx, dy] of DEDANS) {
      const g = b.glisser(b.de, b.pres(dx, dy)), t = b.toucher(b.pres(dx, dy)), ou = `${genre}, graine ${graine}, ${dx} ${dy}`;
      assert.deepEqual([g.ruban, effet(g), effet(t)], ['morsure', 'morsure', 'azur'], ou); assert.deepEqual(ici(morsure(g)), COEUR, ou); assert.deepEqual(ici(t.etat.feuille), COEUR, ou);
    }
    for (const [dx, dy] of DEHORS) { const p = b.pres(dx, dy), az = b.proche(p, 2); assert.notDeepEqual([az.x, az.y], COEUR); assert.deepEqual(ici(morsure(b.glisser(b.de, p))), [az.x, az.y], `${genre}, ${dx} ${dy}`); }
  }
  // un cœur que le joueur ne voit pas : rien de plus que la cellule sous le doigt, et rien ne le trahit
  const n = banc({ voile: true }), p = n.pres(9, 0), az = n.proche(p, 2); assert.deepEqual(ici(morsure(n.glisser(n.de, p))), [az.x, az.y]); assert.notDeepEqual([az.x, az.y], COEUR); assert.deepEqual(boutons(n.toucher(p)), ['morsure']);
});

test('212 (a), [Appel au cœur] : sur la feuille de son cœur, et à côté de la Morsure en attente ; il part sur son cœur même', () => {
  const b = banc({}), t = b.toucher(b.pres(8, 2)); assert.deepEqual(boutons(t), ['morsure', 'appelCoeur']);
  const texte = t.hud().feuille.decisions[1].texte; assert.equal(texte, 'Appel au cœur'); assert.deepEqual(relever(texte), [], decrireManques(texte, relever(texte)));
  assert.ok(t.ctl.bouton('appelCoeur')); assert.deepEqual(t.soumis, [{ type: 'appeler', x: 76, y: 60, typeAppel: 'etendue' }]); assert.equal(t.ctl.etat().feuille, null);
  // le glisser : l'aperçu de la Morsure, et son [Appel]
  const g = b.glisser(b.de, b.c); assert.equal(g.etat.appelIci, 'appelCoeur'); assert.ok(g.ctl.bouton('appelIci')); assert.deepEqual(g.soumis, [{ type: 'appeler', x: 76, y: 60, typeAppel: 'etendue' }]);
  // ailleurs sur elle : la forme d'avant, la cellule libre la plus proche, et [Appel ici] sur sa feuille
  const h = b.glisser(b.de, b.pres(0, 27)); assert.equal(h.etat.appelIci, 'appel'); h.ctl.bouton('appelIci'); assert.equal(h.soumis.length, 1); assert.notDeepEqual(ici(h.soumis[0]), COEUR); assert.equal(b.v.proprio[h.soumis[0].y * b.v.W + h.soumis[0].x], 0);
  assert.deepEqual(boutons(b.toucher(b.pres(0, 27))), ['morsure', 'appel'], 'l\'endroit touché est libre');
  // sur un flocon, son cœur dessus : toujours l'Appel au cœur ; à ta merci, le choix d'abord, sans lui
  const f = banc({ gisements: [{ numero: 0, x: 76, y: 60, reste: 200, resteInitial: 200, rayon: 3 }] }), u = f.toucher(f.c); assert.deepEqual(boutons(u), ['morsure', 'appelCoeur']); u.ctl.bouton('appelCoeur'); assert.deepEqual(u.soumis, [{ type: 'appeler', x: 76, y: 60, typeAppel: 'etendue' }]);
  const m = banc({ merci: true, compte: 6 }); assert.ok(!boutons(m.toucher(m.c)).includes('appelCoeur'));
});

test('212 (a) : pendant que sa feuille est ouverte, son cœur marche : [Morsure] et [Appel au cœur] partent où il est ; hors de vue, l\'Appel n\'est plus offert', () => {
  const marche = [78, 59], ouvrir = () => { const b = banc({}), t = b.toucher(b.c); return t; };
  const t = ouvrir(); t.ctl.trame(vue({ coeur: marche, tic: 301 })); assert.ok(t.ctl.bouton('appelCoeur')); assert.deepEqual(ici(t.soumis[0]), marche);
  const u = ouvrir(); u.ctl.trame(vue({ coeur: marche, tic: 301 })); assert.ok(u.ctl.bouton('morsure')); assert.deepEqual(u.lances.map(ici), [marche]);
  const w = ouvrir(); w.ctl.trame(vue({ voile: true, tic: 301 })); assert.equal(w.ctl.bouton('appelCoeur'), false); assert.deepEqual(w.soumis, []); assert.ok(w.ctl.bouton('morsure')); assert.deepEqual(w.lances.map(ici), [COEUR], 'la dernière case vue');
});

test('212 (a) : ton Appel déjà sur son cœur ne le cache pas : le glisser y pose la Morsure ; et l\'inverse ; le toucher sur la tête de ton épingle ouvre sa feuille (220 b ; forme d\'avant : partout sur son cœur)', () => {
  for (const type of [2, 5]) {   // un Appel, une Morsure
    const b = banc({ epingles: [{ numero: 3, x: 76, y: 60, t0: 100, type }] });
    for (const [dx, dy] of [[0, 0], [9, 0], [-10, 8]]) { const g = b.glisser(b.de, b.pres(dx, dy)); assert.deepEqual([g.ruban, effet(g)], ['morsure', 'morsure'], `${type}, ${dx} ${dy}`); assert.deepEqual(ici(morsure(g)), COEUR); assert.equal(g.etat.appelIci, 'appelCoeur'); }
    assert.equal(b.toucher(b.pres(0, -13)).etat.feuille?.genre, 'epingle'); assert.equal(b.toucher(b.c).etat.feuille?.genre, 'rivale');
  }
  // son cœur au bord d'elle, le doigt au large, dans l'anneau : ton épingle, plus près que sa peau, ne le cache pas non plus
  const bord = Math.max(...ELLE.filter(([, y]) => y === 60).map(([x]) => x));
  for (const type of [2, 5]) { const b = banc({ coeur: [bord, 60], epingles: [{ numero: 3, x: bord, y: 60, t0: 100, type }] }), p = b.pres(9, 0), w = b.vise(p); assert.equal(b.v.proprio[Math.floor(w.y) * b.v.W + Math.floor(w.x)], 0, 'le doigt est au large');
    const g = b.glisser(b.de, p); assert.equal(effet(g), 'morsure', `au bord, ${type}`); assert.deepEqual(ici(morsure(g)), [bord, 60]); }
  // une épingle à toi ailleurs, à la portée du doigt, passe toujours devant (165 a)
  const b = banc({ coeur: [60, 40], epingles: [{ numero: 3, x: 62, y: 52, t0: 100 }] }); assert.equal(effet(b.glisser(b.de, b.ecran(62, 52))), 'appel');
});

test('212 (a) : sans Appel libre, l\'ordre qui attend part où est son cœur quand son jeton arrive', () => {
  const EP = [{ numero: 3, x: 60, y: 40, t0: 100 }, { numero: 4, x: 50, y: 40, t0: 100 }], marche = [78, 59];
  // la Morsure : « Remplacer quelle épingle ? », puis l'aperçu quand le jeton est là
  const b = banc({ libres: 0, epingles: EP }), g = b.glisser(b.de, b.pres(6, 0)); assert.equal(g.etat.question?.type, 'mordre'); assert.deepEqual(ici(g.etat.question), COEUR);
  g.ctl.trame(vue({ coeur: marche, libres: 1, epingles: EP, tic: 301 })); g.ctl.trame(vue({ coeur: marche, libres: 1, epingles: EP, tic: 302 }));
  assert.deepEqual(g.lances.filter(c => c.type === 'mordre').map(ici), [marche]);
  // l'Appel de sa feuille : la même question, la même réponse
  const t = b.toucher(b.c); assert.ok(t.ctl.bouton('appelCoeur')); assert.equal(t.ctl.etat().question !== null, true); t.ctl.trame(vue({ coeur: marche, libres: 1, epingles: EP, tic: 301 })); t.ctl.trame(vue({ coeur: marche, libres: 1, epingles: EP, tic: 302 }));
  assert.deepEqual(t.soumis.filter(c => c.type === 'appeler').map(ici), [marche]); assert.ok(t.soumis.every(c => !('coeur' in c)), 'la commande ne porte rien de plus');
  // la question répondue : [Remplacer] part où est son cœur à cet instant, pas où il était quand elle s'est posée
  const u = b.toucher(b.c); assert.ok(u.ctl.bouton('appelCoeur')); u.ctl.trame(vue({ coeur: marche, libres: 0, epingles: EP, tic: 301 })); assert.ok(u.ctl.bouton('remplacer', 4)); assert.deepEqual(u.soumis, [{ type: 'remplacer', epingle: 4, x: 78, y: 59 }]);
});

test('212 (a) : trop loin pour mordre, l\'aperçu offre l\'Appel au cœur, à la place d\'[Appel jusqu\'ici] ; il part sur son cœur, et la Morsure voulue marche avec lui', () => {
  const b = banc({}), g = b.glisser(b.de, b.pres(5, 5)), m = g.hud().fantome; assert.equal(m.appelJusquici, 'Appel au cœur');
  assert.ok(g.ctl.bouton('appelJusquici')); assert.deepEqual(g.soumis, [{ type: 'appeler', x: 76, y: 60, typeAppel: 'etendue' }]); const du = g.ctl.etat().jusquici; assert.deepEqual(ici(du), COEUR);
  g.ctl.trame(vue({ coeur: [78, 59], tic: 301 })); assert.deepEqual(ici(g.ctl.etat().jusquici), [78, 59]); assert.equal(g.ctl.etat().jusquici, du, 'la même demande : ses propositions ne repartent pas de zéro');
  g.ctl.trame(vue({ voile: true, tic: 302 })); assert.deepEqual(ici(g.ctl.etat().jusquici), [78, 59], 'la dernière case vue');
  // ailleurs sur elle, la forme d'avant : la cellule libre la plus proche
  const h = b.glisser(b.de, b.pres(0, 27)); assert.equal(h.hud().fantome.appelJusquici, 'Appel jusqu\'ici'); assert.ok(h.ctl.bouton('appelJusquici')); assert.equal(b.v.proprio[h.soumis[0].y * b.v.W + h.soumis[0].x], 0);
});

test('212 (a) : le mot « Azur » touché ouvre la feuille de son cœur, avec [Appel au cœur] ; ton Appel déjà sur lui, sa feuille à la place d\'un second', () => {
  const b = banc({}, { page: {} }), a = b.scene.azur.etiquette, t = b.toucher([a.x, a.y]); assert.deepEqual([effet(t), ici(t.etat.feuille)], ['azur', COEUR]); assert.deepEqual(boutons(t), ['morsure', 'appelCoeur']);
  const p = banc({ epingles: [{ numero: 3, x: 76, y: 60, t0: 100, type: 2 }] }, { page: {} }), e = p.scene.azur.etiquette, u = p.toucher([e.x, e.y]); assert.ok(u.ctl.bouton('appelCoeur')); assert.deepEqual(u.soumis, []); assert.deepEqual([u.ctl.etat().feuille?.genre, u.ctl.etat().feuille?.numero], ['epingle', 3]);
});

test('212 (a) : la croix du clavier, posée à côté de son cœur, vise sa cellule ; sur lui, son cœur', () => {
  for (const [but, puces] of [[[77, 60], ['morsure', 'appel']], [COEUR, ['morsure', 'appelCoeur']]]) {
    const b = banc({}), ctl = creerControle({ camera: b.camera, notions: NOTIONS, priorite: true, soumettre: () => {}, lancerFantome: () => {} }); ctl.trame(b.v); const touche = code => { for (const phase of ['bas', 'haut']) ctl.gestes.touche({ phase, code, maj: false }); }; touche('KeyC');
    for (let k = 0; k < 200 && (ctl.etat().croix.x !== but[0] || ctl.etat().croix.y !== but[1]); k++) { const { x, y } = ctl.etat().croix; touche(x !== but[0] ? (x < but[0] ? 'ArrowRight' : 'ArrowLeft') : y < but[1] ? 'ArrowDown' : 'ArrowUp'); }
    assert.deepEqual(ctl.etat().croix, { x: but[0], y: but[1] }); touche('Enter'); const f = ctl.etat().feuille; assert.equal(f?.genre, 'rivale'); assert.deepEqual(ici(f), but, 'la cellule où elle est');
    assert.equal(puces.includes('appelCoeur'), f.sol?.coeur !== undefined);
  }
});
