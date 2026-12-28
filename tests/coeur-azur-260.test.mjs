// Décision 260 (a, 4) du cahier du J3, la passe des deux joueurs neufs sur T2b-2 (docs/v2/s1/lot-t2b-2.md, § 9). Le losange du cœur d'Azur se promenait : une épingle à toi, un petit flocon ou un
// contact l'envoyait à 60 px de son cœur, au bout d'un fil. Les deux joueurs l'ont visé, et l'un a coupé neuf fois du mauvais côté. Il est maintenant sur son cœur à chaque image ; les épingles, les
// flèches et les mots s'en écartent, le doigt les trouve là où ils sont dessinés, et le toucher sur le losange ouvre la feuille du cœur.
// Mutations : tools/sondes/mutations-260.mjs, H1 à H18. La même mesure sur des parties entières : tools/sondes/coeur-azur-260.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { creerSignes } from '../src/interface/signes.js';
import { demiPastille } from '../src/interface/dessins-signes.js';
import { versEcran } from '../src/interface/camera.js';
import { TETE_EPINGLE, RAYON_TETE, SOMMET_EPINGLE, TETE_JALON, RAYON_JALON } from '../src/interface/selection.js';
import { doigt, effet, vueDe } from './aides/viser-163.mjs';
import { pageDe } from './aides/signes-206.mjs';
import { descriptionEveil, segment, goutte } from './aides/eveil-trame.mjs';
import { codeAzur } from './aides/gestes-s1.mjs';
import { readFileSync } from 'node:fs';
import * as F from '../src/logique/trame-format.js';

const TAILLES = [[1400, 966], [823, 707], [390, 844]], COEUR = [76, 60], AZUR = 2, G = F.GENRES_INTENTION, CORPS = [...goutte(40, 52), ...segment(43, 52, 60, 52)], ELLE = goutte(76, 60, 20).map(([x, y]) => [x, y, 2]);
const ep = (numero, [x, y] = COEUR, type = 2) => ({ numero, x, y, t0: 100, type }), pres = (dx, dy) => [COEUR[0] + dx, COEUR[1] + dy];
const VOISINES = [[-1, 0], [1, 0], [0, -1], [0, 1], [2, 1], [-2, -1]];
function vue({ epingles = [], flocons = [], ordres = [], attentes = [], voile = false, corps = CORPS, contacts = [] } = {}) {
  const v = vueDe(descriptionEveil({ corps, etrangers: ELLE, gisements: flocons, taches: [], epingles, coeurs: [{ x: 40, y: 52 }], jetons: { libres: 1, verrous: attentes }, tic: 300,
    j2: { ...codeAzur(corps.length, ELLE.length), voies: [0, 6, ELLE.length, 0], ...(ordres.length > 0 ? { intentionsAutres: ordres } : {}), contact: (x, y) => contacts.find(c => c[0] === x && c[1] === y)?.[2] ?? 0 },
    s1: { vivres: voile ? [-1, -1, 200, 1, 0, 0] : [...COEUR, 200, 1, 0, 0] } }));
  v.revele.fill(1); return v;
}
const presse = n => m => { Object.assign(m.pression, { compte: n, pas: 6, texte: `À ta merci dans ${6 - n} s`, sens: 1, dans: 6 - n }); };
const la = (q, x, y) => versEcran(q.camera, x + 0.5, y + 0.5), signe = (q, genre) => q.signes.pose.find(o => o.genre === genre) ?? null, lui = q => signe(q, 'coeurAzur') ?? signe(q, 'coeurPerdu');
/** Le losange tel qu'il doit être : son milieu sur la cellule du cœur, sa taille celle du signe. */
const place = q => { const p = la(q, ...COEUR), o = lui(q); assert.ok(o); return { x: p.x, y: p.y, demi: o.demi }; };
/** Le contour d'une goutte dont la pointe est en (x, y) : sa pointe, ses flancs, sa tête. */
const contour = (x, y, tete = TETE_EPINGLE, rayon = RAYON_TETE) => { const P = [[x, y]]; for (let k = 0; k < 48; k++) { const a = k * Math.PI / 24, u = x + rayon * Math.cos(a), v = y - tete + rayon * Math.sin(a); for (const t of [0.35, 0.7, 1]) P.push([x + (u - x) * t, y + (v - y) * t]); } return P; };
const surLeLosange = (o, P, demi) => P.some(([x, y]) => Math.abs(x - o.x) + Math.abs(y - o.y) < demi);
const CAS = { seul: {}, 'une épingle sur lui': { epingles: [ep(1)] }, 'trois sur lui et tout contre': { epingles: [ep(1), ep(2, pres(1, 0)), ep(3, pres(0, 1))] }, 'six autour': { epingles: VOISINES.map((d, k) => ep(k + 1, pres(...d))) },
  'un petit flocon': { flocons: [{ numero: 0, x: COEUR[0], y: COEUR[1], reste: 20, resteInitial: 299 }] }, 'une coupe annoncée sur sa cellule': { ordres: [[AZUR, G.coupeEtrangere, ...COEUR, 1, 330]] },
  'un contact contre lui': { corps: [...CORPS, [77, 60], [77, 61]], contacts: [[76, 60, 2], [77, 60, 1], [77, 61, 1]] }, 'un ordre en attente sur lui': { attentes: [{ x: COEUR[0], y: COEUR[1], type: 2 }] } };

test('260 (a, 4) : son losange est sur son cœur, à 0 px, quoi qu\'il y ait autour, aux trois tailles, pressé ou non, vu ou vu plus tôt', () => {
  for (const [l, h] of TAILLES) for (const [nom, cas] of Object.entries(CAS)) for (const modele of [null, presse(4)]) {
    const q = pageDe(vue(cas), { l, h, modele }), o = lui(q), p = la(q, ...COEUR), ou = `${l}, ${nom}, ${modele ? 'pressé' : 'libre'}`; assert.ok(o, ou);
    assert.ok(Math.hypot(o.x - p.x, o.y - p.y) < 1e-6 && Math.hypot(o.ax - p.x, o.ay - p.y) < 1e-6, `${ou} : à ${Math.hypot(o.x - p.x, o.y - p.y).toFixed(1)} px`); assert.equal(o.l, 2 * o.demi, `${ou} : rien que lui dans sa boîte`);
    const s = pageDe(vue({ ...cas, voile: true }), { l, h, coeurPerdu: COEUR[1] * 104 + COEUR[0], vuAu: 180 }), r = lui(s); assert.equal(r?.genre, 'coeurPerdu', ou); assert.ok(Math.hypot(r.x - p.x, r.y - p.y) < 1e-6, `${ou}, vu plus tôt`);
  }
});
test('260 (a, 4) : au bord de l\'écran il y est encore, tant que son cœur y est ; sous un panneau, non', () => {
  for (const [l, h] of TAILLES) {
    const large = pageDe(vue(), { l, h }), c = large.camera, bord = { cx: COEUR[0] + 0.5 - (l / 2 - 5) / c.echelle, cy: c.cy, echelle: c.echelle }, q = pageDe(vue(), { l, h, cadre: { cx: bord.cx, cy: bord.cy, rayon: 50 } }), p = la(q, ...COEUR), o = lui(q);
    if (p.x > 2 && p.x < l - 2 && p.y > 2 && p.y < h - 2) assert.ok(o !== null && Math.abs(o.x - p.x) < 1e-6, `${l} : ${p.x}`);
    const pp = la(large, ...COEUR), cache = pageDe(vue(), { l, h, boites: [{ x: pp.x - 40, y: pp.y - 40, l: 80, h: 80 }] }); assert.equal(lui(cache), null, `${l}, sous un panneau`);
  }
});
test('260 (a, 4) : aucune goutte à toi ne le couvre, ni n\'en couvre une autre en s\'écartant ; celles qui ne le touchent pas ne bougent pas ; un fil tient les écartées à leur cellule', () => {
  let ecartees = 0;
  for (const [l, h] of TAILLES) for (const [nom, cas] of Object.entries(CAS)) for (const modele of [null, presse(4)]) {
    const q = pageDe(vue(cas), { l, h, modele }), o = place(q), E = q.s.epingles, ou = `${l}, ${nom}, ${modele ? 'pressé' : 'libre'}`, vraies = [...(cas.epingles ?? []).map(e => [e.x, e.y]), ...(cas.attentes ?? []).map(e => [e.x, e.y])];
    assert.equal(E.length, vraies.length, ou);
    E.forEach((e, k) => {
      const p = la(q, ...vraies[k]), d = Math.hypot(e.x - p.x, e.y - p.y), touchait = surLeLosange(o, contour(p.x, p.y), o.demi);
      assert.ok(!surLeLosange(o, contour(e.x, e.y), o.demi), `${ou}, ${k} : sur le losange`); if (!surLeLosange(o, contour(p.x, p.y), o.demi + 5)) assert.equal(d, 0, `${ou}, ${k} : écartée pour rien`); if (touchait) assert.ok(d > 0, `${ou}, ${k}`); assert.ok(d < 72, `${ou}, ${k} : à ${d}`);
      if (d > 0) {
        ecartees++; E.forEach((f, j) => { if (j !== k && Math.hypot(f.x - e.x, f.y - e.y) > 0) assert.ok(Math.abs(f.x - e.x) >= 2 * RAYON_TETE || Math.abs(f.y - e.y) >= SOMMET_EPINGLE, `${ou}, ${k} sur ${j}`); });
        const fil = q.s.fils.find(f => Math.hypot(f.x0 - p.x, f.y0 - p.y) < 1e-6 && Math.hypot(f.x1 - e.x, f.y1 - e.y) < 1e-6); assert.ok(fil, `${ou}, ${k} : pas de fil`); assert.equal(fil.trace, vraies[k][0] !== COEUR[0] || vraies[k][1] !== COEUR[1], `${ou}, ${k}`);
      }
    });
    if (nom === 'une épingle sur lui') { assert.ok(Math.abs(E[0].x - o.x) < 1e-6 && E[0].y < o.y - o.demi, `${ou} : debout sur le haut du losange`); }
  }
  assert.ok(ecartees > 30, `${ecartees}`);
});
test('260 (a, 4) : la zone d\'une épingle Tenir écartée reste autour de sa cellule : c\'est là que tes bras tiennent, non là où sa goutte est dessinée', () => {
  for (const [l, h] of TAILLES) { const [x, y] = pres(1, 0), q = pageDe(vue({ epingles: [ep(1, [x, y], F.TYPES_EPINGLE.tenir)] }), { l, h }), p = la(q, x, y), [e] = q.s.epingles, [z] = q.s.zones; assert.ok(Math.hypot(e.x - p.x, e.y - p.y) > 5, `${l} : écartée`); assert.ok(z && Math.hypot(z.x - p.x, z.y - p.y) < 1e-6, `${l} : sa zone`); }
});
test('260 (a, 4) : les jalons d\'une Route et un ordre qui part s\'en écartent aussi', () => {
  for (const [l, h] of TAILLES) {
    const jalons = [pres(0, 0), pres(3, 2)], q = pageDe(vue(), { l, h, etat: { attendus: [{ genre: 'appel', ordre: 'route', x: jalons[0][0], y: jalons[0][1], jalons }, { genre: 'appel', x: COEUR[0] + 1, y: COEUR[1] }] } }), o = place(q), e = Math.max(1, q.d.e);
    assert.equal(q.s.ordres.jalons.length, 2); for (const j of q.s.ordres.jalons) assert.ok(!surLeLosange(o, contour(j.x, j.y, TETE_JALON * e, RAYON_JALON * e), o.demi), `${l}, jalon ${j.rang}`);
    assert.equal(q.s.attendus.length, 1); assert.ok(!surLeLosange(o, contour(q.s.attendus[0].x, q.s.attendus[0].y), o.demi), `${l}, l'ordre qui part`);
  }
});
test('260 (a, 4) : son mot se pose à côté de lui, hors de lui et des épingles ; sans place, il se tait, et lui reste', () => {
  for (const [l, h] of TAILLES) for (const [nom, cas] of Object.entries(CAS)) {
    const q = pageDe(vue(cas), { l, h, modele: presse(4) }), o = lui(q), m = signe(q, 'motCoeur'), ou = `${l}, ${nom}`; assert.ok(m, ou); assert.equal(m.texte.replace(/\u00a0/g, ' '), 'À ta merci dans 2 s', ou); assert.equal(o.compte, 4, ou); assert.equal(o.texte, null, ou);
    assert.ok(Math.abs(m.x - o.x) >= (m.l + o.l) / 2 || Math.abs(m.y - o.y) >= (m.h + o.h) / 2, `${ou} : sur lui`);
    // pressé, une part dorée par seconde l'entoure : elle est à lui, et les gouttes s'en écartent aussi
    assert.ok(Math.abs(o.demi - lui(pageDe(vue(cas), { l, h })).demi - 7 * Math.max(1, q.d.e)) < 1e-6, ou);
    for (const e of q.s.epingles) assert.ok(Math.abs(m.x - e.x) >= m.l / 2 + RAYON_TETE || Math.abs(m.y - (e.y - SOMMET_EPINGLE / 2)) >= (m.h + SOMMET_EPINGLE) / 2, `${ou} : sur une épingle`);
  }
  const PLEINE = [20, 40, 60].map(y => ({ texte: 'a', x: 20, y, l: 10, h: 10 })), q = pageDe(vue({ epingles: [ep(1)] }), { modele: presse(4), mots: PLEINE }); assert.equal(signe(q, 'motCoeur'), null); assert.ok(lui(q)); assert.equal(lui(q).compte, 0);
});
test('260 (a, 4) : il est tracé le dernier des signes, par-dessus tout ce qui serait encore là', () => {
  for (const [l, h] of TAILLES) { const q = pageDe(vue({ epingles: [ep(1)], ordres: [[AZUR, G.coupeEtrangere, 60, 52, 1, 330]] }), { l, h }), o = place(q), P = q.N.poses.at(-1); assert.ok(Math.hypot(P.x - o.x, P.y - o.y) < 1e-6, `${l}`); }
});
test('260 (a, 4) : le toucher sur n\'importe quel point du losange ouvre la feuille de son cœur, avec [Appel au cœur], quoi qu\'il y ait autour ; sur la tête d\'une épingle, là où elle est dessinée, la sienne', () => {
  let loupes = 0, feuilles = 0;
  for (const taille of TAILLES) for (const genre of ['souris', 'doigt']) for (const graine of [0, 4]) for (const nom of ['seul', 'une épingle sur lui', 'trois sur lui et tout contre', 'six autour', 'une coupe annoncée sur sa cellule']) {
    const cas = CAS[nom], v = vue(cas), d = doigt(v, { camera: { cx: 68, cy: 56, echelle: taille[0] > 500 ? 6.5 : 5, palier: 1 }, taille, genre, graine, page: { signes: creerSignes() } }), [cx, cy] = d.ecran(...COEUR), D = demiPastille(8.5, true, -1, 1);
    for (const [u, w] of [[0, 0], [0, -0.9], [0.9, 0], [0, 0.9], [-0.9, 0], [0.45, -0.45], [-0.45, 0.45], [0.2, -0.7]]) {
      const t = d.toucher([cx + u * D, cy + w * D]), ou = `${taille[0]}, ${genre}, onde ${graine}, ${nom}, ${u} ${w}`; assert.equal(t.etat.loupe, null, ou); assert.equal(effet(t), 'azur', ou); assert.deepEqual([t.etat.feuille.x, t.etat.feuille.y], COEUR, ou);
      assert.ok(t.hud().feuille.decisions.some(b => b.nom === 'appelCoeur'), ou);
    }
    d.scene.epingles.forEach((e, k) => { const t = d.toucher([e.x, e.y - TETE_EPINGLE]), ou = `${taille[0]}, ${genre}, onde ${graine}, ${nom}, la tête de ${k + 1}`, L = t.etat.loupe;
      // (163) deux têtes voisines sous un doigt : la loupe les propose, elle comprise ; les six autour, la souris aussi
      if (L !== null) { assert.ok(L.candidats.some(c => c.genre === 'epingle' && c.numero === k + 1) && cas.epingles.length > 1, ou); loupes++; } else { assert.deepEqual([t.etat.feuille?.genre, t.etat.feuille?.numero], ['epingle', k + 1], ou); feuilles++; }
    });
  }
  assert.ok(feuilles > loupes, `${feuilles} feuilles, ${loupes} loupes`);
});
test('260 (a, 4) : il paraît là où un mot était déjà : le mot s\'en va à la même image, sans attendre sa seconde', () => {
  for (const [l, h] of TAILLES) {
    // un compte de combat, posé avant que son cœur ne se voie ; puis son cœur, dans la vue au même endroit
    const signes = creerSignes(), combat = m => { m.combats.push({ x0: 59, y0: 52, x1: 60, y1: 52, soi: false, souche: 2, secondes: 3 }); }, scene = (tic, coeur) => { const v = vueDe(descriptionEveil({ corps: CORPS, etrangers: [...segment(61, 52, 74, 52), ...segment(74, 53, 74, 62)].map(([x, y]) => [x, y, 2]), gisements: [], taches: [], epingles: [], coeurs: [{ x: 40, y: 52 }], jetons: { libres: 1 }, tic,
      j2: { ...codeAzur(CORPS.length, 24), voies: [0, 6, 24, 0], contact: (x, y) => (x === 60 && y === 52 ? 1 : x === 61 && y === 52 ? 2 : 0) }, s1: { vivres: [...coeur, 200, 1, 0, 0] } })); v.revele.fill(1); return v; };
    const un = pageDe(scene(300, [-1, -1]), { l, h, signes, modele: combat }), mots = un.signes.pose.filter(o => o.genre !== 'combat').map(o => ({ ...o })); assert.ok(mots.length > 0, `${l}`); const m = mots[0], pas = 1 / un.camera.echelle;
    const c = [Math.round((m.x - la(un, 0, 0).x) * pas), Math.round((m.y - la(un, 0, 0).y) * pas)], deux = pageDe(scene(301, c), { l, h, signes, modele: combat }), o = lui(deux); assert.ok(o, `${l}`); assert.ok(Math.hypot(o.x - m.x, o.y - m.y) < 8, `${l} : il est sous le mot`);
    for (const k of deux.signes.pose) if (k !== o) assert.ok(Math.abs(k.x - o.x) >= (k.l + o.l) / 2 || Math.abs(k.y - o.y) >= (k.h + o.h) / 2 || (k.genre === 'combat' && Math.max(0, Math.abs(k.x - o.x) - k.l / 2) + Math.max(0, Math.abs(k.y - o.y) - k.h / 2) >= o.demi), `${l} : ${k.genre} est encore sur lui`);
  }
});
test('260 (a, 4) : la page écarte les gouttes avant de poser quoi que ce soit : la ligne du bas, la carte, les signes', () => {
  const s = readFileSync(new URL('../src/jeu/principal.js', import.meta.url), 'utf8'), i = s.indexOf('ecarterDuCoeur(camera'); assert.ok(i > 0); for (const apres of ['placeLigneLibre(', 'lentilles.dessiner(', 'signes.image(']) { const k = s.indexOf(apres, s.indexOf('entreeLentilles.eviterRessenti.length = 0')); assert.ok(k > i, apres); }
});
