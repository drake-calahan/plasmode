// Une Route posée, vue et touchée sur la carte (tâche S1-2c1 ; décisions 157 a, 158 c et 161 c du cahier du J3) : corrections nées de la
// vraie page, où la petite épingle blanche couvrait le rang du jalon courant, un trait droit traversait les murs à côté du chemin, et un
// toucher sur le rang d'un jalon posait un Appel à côté. Trames fabriquées (tests/aides/ordres-s2c1.mjs), trois tailles.
// Mutations qui doivent faire échouer ces essais : tools/sondes/mutations-s2c1.mjs, E1 à E10.
import test from 'node:test';
import assert from 'node:assert/strict';
import { creerDocument } from './aides/dom.mjs';
import { scene, creerLentilles } from '../src/interface/lentilles.js';
import { creerRessenti, placerRessenti } from '../src/interface/ressenti.js';
import { disposition, modeleHud, placeBulle, placeLigneLibre } from '../src/interface/hud.js';
import { versEcran } from '../src/interface/camera.js';
import { echelleEcran } from '../src/interface/echelle.js';
import { casesBarre } from '../src/interface/ordres.js';
import { tousLesTextesDOrdre } from '../src/interface/textes/ordres.js';
import { relever, decrireManques } from './aides/lexique.mjs';
import { banc, resume, JALONS, NU, TOUT } from './aides/ordres-s2c1.mjs';

const TAILLES = [[823, 707], [1400, 966], [369, 905]];
// une Route de trois jalons, numéro 5 : le premier passé, le deuxième courant ; servie, ou en attente
const POSEE = ({ courant = 2, servie = 2 } = {}) => ({ epingles: [{ numero: 5, x: JALONS[courant - 1][0], y: JALONS[courant - 1][1], t0: 100, type: 4 }],
  s1: { ordres: [[4, 0, servie, 0, 0, courant, 3, ...JALONS[0], ...JALONS[1], ...JALONS[2], -1, -1, 1, 600]] } });
// la hauteur du centre du rang d'un jalon au-dessus de sa cellule, et son rayon (trace-ordres.js), à l'échelle de l'écran
const TETE = 21, RAYON = 11;
const surRang = (b, c, e, dy = 0) => { const q = b.ecran(c); return { x: q.x, y: q.y - TETE * e + dy }; };

test('158 (c), 161 (c) : une Route posée se montre par son chemin et ses jalons, sans l\'épingle d\'un Appel ni un trait droit à travers les murs ; une Route qui attend a son chemin en tirets', () => {
  const b = banc(); b.trame(POSEE());
  const S = scene(b.vue, b.etat(), b.camera, { u1: true });
  assert.deepEqual(S.epingles.map(p => p.type), [], 'la petite épingle couvrait le rang du jalon courant');
  assert.deepEqual(S.ordres.jalons.map(j => j.genre), ['passe', 'courant', 'suite']);
  const r = creerRessenti(); r.trame(b.vue);
  const pose = placerRessenti(r.modele, b.camera, (x, y) => b.ecran([x, y]), { mesurer: t => 7 * t.length });
  assert.deepEqual(pose.traits, [], 'le chemin de la Route est son trait');
  b.trame(POSEE({ servie: 0 }));
  assert.equal(scene(b.vue, b.etat(), b.camera, { u1: true }).ordres.chemins[0].genre, 'attente');
  // un Appel, lui, garde son épingle et son trait (S1-2c1b : l'épingle 3 dite ici. Forme d'avant : la trame du banc, qui n'avait qu'elle ;
  // il en a deux depuis que 163 e refuse « d'abord » à un Appel seul)
  b.trame({ epingles: [{ numero: 3, x: 60, y: 40, t0: 100 }], s1: { ordres: [[2, 0, 1, 0, 0, 0, 0, -1, -1, -1, -1, -1, -1, -1, -1, 1, 600]] } });
  assert.equal(scene(b.vue, b.etat(), b.camera, { u1: true }).epingles.length, 1);
  const q = creerRessenti(); q.trame(b.vue); assert.equal(placerRessenti(q.modele, b.camera, (x, y) => b.ecran([x, y]), { mesurer: t => 7 * t.length }).traits.length, 1);
});

test('157 (a) : on touche ce qui est dessiné — le rang d\'un jalon d\'une Route posée, courant ou à venir, ouvre sa feuille aux trois tailles ; juste à côté, un Appel ; un jalon passé ne se touche plus', () => {
  for (const [l, h] of TAILLES) {
    const e = echelleEcran(l, h), b = banc({ largeur: l, hauteur: h });
    b.trame(POSEE());
    for (const c of [JALONS[1], JALONS[2]]) for (const dy of [0, -RAYON * e + 2, RAYON * e - 2]) {
      b.clicEn(surRang(b, c, e, dy)); assert.equal(resume(b), 'feuille epingle', `${l} × ${h}, jalon ${c}, à ${dy} px`); assert.deepEqual(b.soumis, []);
      b.touche('Escape');
    }
    const loin = surRang(b, JALONS[2], e); b.clicEn({ x: loin.x + RAYON * e + 20, y: loin.y }); assert.equal(b.soumis.length, 1, 'à côté, un Appel');
  }
  const b = banc(); b.trame(POSEE()); b.clicEn(surRang(b, JALONS[0], 1)); assert.equal(b.soumis.length, 1, 'le jalon passé n\'a plus qu\'une pastille');
});

test('161 (i) : les mots d\'une Route et la bulle de première rencontre laissent lire les rangs de ses jalons', () => {
  const b = banc(); b.trame(POSEE({ servie: 0 }));
  const r = creerRessenti(); r.trame(b.vue);
  const mesurer = t => 7 * t.length, pose = placerRessenti(r.modele, b.camera, (x, y) => b.ecran([x, y]), { mesurer });
  const q = surRang(b, JALONS[1], 1), dit = pose.etiquettes.filter(o => o.genre === 'service');
  assert.equal(dit.length, 1, 'elle dit qu\'elle attend');
  const sur = (o, p, m) => Math.abs(o.x - p.x) < o.l / 2 + m && Math.abs(o.y - p.y) < o.h / 2 + m;
  assert.ok(!sur(dit[0], q, RAYON - 1), JSON.stringify([dit[0], q]));
  // la bulle, son ancre au milieu du chemin : elle évite les deux rangs
  const d = disposition(823, 707, { j2: true, u1: true, barre: casesBarre(TOUT) });
  for (const ancre of [[76, 34], [70, 20], [66, 17]]) {
    // (T2b-16, décision 244) Formes d'avant : « Coupé, ce qui est derrière se délie. »
    const B = placeBulle(d, b.camera, { id: 'pont', titre: 'Première fois', texte: 'Pont : un chemin seul entre deux parts de ton corps. Coupé, ce qui est derrière n\'est plus relié à ton cœur.', ancre: { genre: 'monde', x: ancre[0], y: ancre[1] } }, undefined, b.vue);
    for (const c of [JALONS[1], JALONS[2]]) { const p = surRang(b, c, 1); assert.ok(p.x + RAYON < B.x || p.x - RAYON > B.x + B.l || p.y + RAYON < B.y || p.y - RAYON > B.y + B.h, `ancre ${ancre}, jalon ${c} : ${JSON.stringify([B.x, B.y, B.l, B.h, p])}`); }
  }
});

test('161 (i), 208 b, 4 : à la ligne du bas, la bulle monte au-dessus de la goutte d\'un jalon, même si elle laisse sa cellule libre', () => {
  // (décision 208 b, 4 : la bulle est en bas ; l'essai qui suit, d'avant, la cherchait près de son ancre, et n'y trouve plus de jalon)
  const [l, h] = TAILLES[0], d = disposition(l, h, { j2: true, u1: true, barre: casesBarre(TOUT) }), C = d.places.carnet; let gouttes = 0;
  for (let y = 76; y <= 100; y++) for (const x of [40, 52, 60]) {
    const b = banc({ largeur: l, hauteur: h }); b.trame({ epingles: [{ numero: 5, x, y, t0: 100, type: 4 }], s1: { ordres: [[4, 0, 2, 0, 0, 3, 3, 60, 14, 60, 30, x, y, -1, -1, 1, 600]] } });
    const p = surRang(b, [x, y], 1), pied = b.ecran([x, y]), B = placeBulle(d, b.camera, { id: 'pont', titre: 'Première fois', texte: 'Pont : un chemin seul entre deux parts de ton corps.', ancre: { genre: 'monde', x: 20, y: 40 } }, undefined, b.vue);
    assert.ok(p.x + RAYON <= B.x || p.x - RAYON >= B.x + B.l || p.y + RAYON <= B.y || p.y - RAYON >= B.y + B.h, `jalon ${[x, y]} : ${JSON.stringify([B.x, B.y, B.l, B.h, p])}`);
    if (p.x > C.x && p.x < C.x + C.l && pied.y > C.y + C.h && p.y + RAYON > C.y + C.h - B.h && p.y - RAYON < C.y + C.h) gouttes++;
  }
  assert.ok(gouttes > 0, 'une goutte seule, sa cellule sous la ligne');
});

test('161 (i) : la bulle de première rencontre ne couvre pas la goutte du jalon qui reste, même si elle laisse sa cellule libre', () => {
  // (relevé : sans la hauteur de la goutte, 711 places sur les 5 000 essayées couvraient un rang, à 823 × 707 surtout)
  const [l, h] = TAILLES[0], d = disposition(l, h, { j2: true, u1: true, barre: casesBarre(TOUT) });
  for (const [J, ancres] of [[[76, 40], [[82, 30], [86, 30], [78, 40], [80, 42]]], [[80, 60], [[66, 60], [74, 60], [82, 60], [72, 62]]]]) {
    const b = banc({ largeur: l, hauteur: h }); b.trame({ epingles: [{ numero: 5, x: J[0], y: J[1], t0: 100, type: 4 }], s1: { ordres: [[4, 0, 2, 0, 0, 3, 3, 60, 14, 60, 30, ...J, -1, -1, 1, 600]] } });
    const p = surRang(b, J, 1);
    for (const [x, y] of ancres) {
      const B = placeBulle(d, b.camera, { id: 'pont', titre: 'Première fois', texte: 'Pont : un chemin seul entre deux parts de ton corps. Coupé, ce qui est derrière n\'est plus relié à ton cœur.', ancre: { genre: 'monde', x, y } }, undefined, b.vue);
      assert.ok(p.x + RAYON <= B.x || p.x - RAYON >= B.x + B.l || p.y + RAYON <= B.y || p.y - RAYON >= B.y + B.h, `jalon ${J}, ancre ${[x, y]} : ${JSON.stringify([B.x, B.y, B.l, B.h, p])}`);
    }
  }
});

test('§ 3.5, 161 (i) : la ligne du carnet laisse lire le rang d\'un jalon : elle monte au-dessus de sa goutte, comme pour une épingle', () => {
  const b = banc(); b.trame(POSEE());
  const d = disposition(823, 707, { j2: true, u1: true, barre: casesBarre(TOUT) }), c = d.places.carnet, q = { x: 0, y: 0, l: 0, h: 0, ligne: null, d: null };
  // la caméra glisse : le rang du jalon courant au milieu de la ligne, sa cellule au-dessous d'elle
  const p = surRang(b, JALONS[1], 1), camera = { ...b.camera };
  camera.cy += (p.y - (c.y + c.h - 4)) / camera.echelle; camera.cx += (p.x - (c.x + c.l / 2)) / camera.echelle;
  const v = versEcran(camera, JALONS[1][0] + 0.5, JALONS[1][1] + 0.5); assert.ok(v.y > c.y + c.h + 12 && v.y - TETE < c.y + c.h, JSON.stringify([v, c]));
  placeLigneLibre(d, b.vue, camera, [], null, {}, q);
  assert.ok(q.y + q.h <= v.y - TETE - RAYON || q.y >= v.y - TETE + RAYON, JSON.stringify([q.y, q.h, v.y - TETE]));
  // le dernier jalon seul (les autres sont passés) : sa cellule sous la ligne, sa goutte dedans
  b.trame(POSEE({ courant: 3 }));
  const p2 = surRang(b, JALONS[2], 1), k2 = { ...b.camera }, q2 = { x: 0, y: 0, l: 0, h: 0, ligne: null, d: null };
  k2.cy += (p2.y - (c.y + c.h - 4)) / k2.echelle; k2.cx += (p2.x - (c.x + c.l / 2)) / k2.echelle;
  const v2 = versEcran(k2, JALONS[2][0] + 0.5, JALONS[2][1] + 0.5); assert.ok(v2.y > c.y + c.h + 12 && v2.y - TETE < c.y + c.h, JSON.stringify([v2, c]));
  placeLigneLibre(d, b.vue, k2, [], null, {}, q2);
  assert.ok(q2.y + q2.h <= v2.y - TETE - RAYON || q2.y >= v2.y - TETE + RAYON, JSON.stringify([q2.y, q2.h, v2.y - TETE]));
});

test('161 (c) : la question « Remplacer quelle épingle ? » pose le rang d\'une Route au-dessus de sa tête, pas dessus', () => {
  const b = banc(); b.trame({ ...POSEE(), jetons: { libres: 0, pris: 3 } }); b.clic(NU);
  assert.equal(resume(b), 'question');
  const S = scene(b.vue, b.etat(), b.camera, { u1: true }), p = surRang(b, JALONS[1], 1);
  assert.equal(S.marques.length, 1); assert.ok(S.marques[0].y + S.marques[0].h / 2 <= p.y - RAYON, JSON.stringify([S.marques[0], p]));
});

test('158 (c) : la feuille d\'une Route dit son jalon — « Route : jalon 2 sur 3 » ; le tracé d\'une image à l\'autre ne change que si la Route change', () => {
  const b = banc(); b.trame(POSEE()); b.clic(JALONS[1]); assert.equal(resume(b), 'feuille epingle');
  const m = modeleHud({ vue: b.vue, etat: b.etat(), camera: b.camera, disposition: disposition(823, 707, { j2: true, u1: true, barre: casesBarre(TOUT) }), notions: TOUT });
  assert.match(JSON.stringify(m.feuille).replaceAll('\u00a0', ' '), /Route.{0,12}jalon 2 sur 3/i, JSON.stringify(m.feuille).slice(0, 400));
  const document = creerDocument(), toile = document.createElement('canvas'), L = creerLentilles({ toile }), sorties = [0, 1].map(() => L.dessiner(b.vue, b.etat(), b.camera, { largeur: 823, hauteur: 707, u1: true, echelle: 1, eviter: [], eviterRessenti: [] }).ordres);
  assert.equal(sorties[0].jalons[0], sorties[1].jalons[0], 'les objets sont repris');
});

test('161 (i) : la bulle de visée ne couvre pas l\'étiquette de l\'objectif — elle passe de l\'autre côté du point visé ; ailleurs, elle reste au-dessus', () => {
  // vu sur la vraie page (Le détour, 1400 × 966 et 823 × 707) : « Jalon 4 · 23 cellules » écrite sur « Objectif · flocon riche »
  const coupent = (a, b) => Math.abs(a.x - b.x) < (a.l + b.l) / 2 && Math.abs(a.y - b.y) < (a.h + b.h) / 2;
  for (const u1 of [true, false]) for (const [l, h] of TAILLES) {
    const e = echelleEcran(l, h), b = banc({ largeur: l, hauteur: h, monde: { objectif: { gisement: 0 }, gisements: [{ numero: 0, x: 76, y: 24, reste: 300, resteInitial: 300 }] } });
    b.ordre('route'); b.clic([84, 52]);
    let dessous = 0, dessus = 0;
    for (let y = 18; y <= 60; y++) for (const x of [70, 76, 80]) {
      b.survol([x, y]);
      const S = scene(b.vue, b.etat(), b.camera, { u1, echelle: e }), B = S.ordres.bulle, E = S.objectif.etiquette, v = b.etat().visee;
      if (B === null || v.envoi) continue;
      const p = b.ecran([v.x, v.y]);   // le point visé : la souris, ou le flocon qui l'aimante
      assert.ok(E.cachee || !coupent(B, E), `${l} × ${h}, u1 ${u1}, point ${x},${y} : ${JSON.stringify([B, E])}`);
      if (B.y > p.y) dessous++; else { dessus++; assert.ok(Math.abs(p.y - 52 * e - B.y) <= 1, 'à sa place d\'avant'); }
    }
    assert.ok(dessous > 0, `${l} × ${h}, u1 ${u1} : elle cède la place`); assert.ok(dessus > dessous, `${dessus} au-dessus, ${dessous} au-dessous`);
  }
});

test('S1-09, 158 : les textes d\'ordre passent au relevé du lexique, sans espace avant une ponctuation double qui se coupe', () => {
  const T = tousLesTextesDOrdre();
  assert.ok(T.length >= 20, `${T.length} textes`);
  for (const t of T) { assert.doesNotMatch(t, / [:;?!»]/, `« ${t} » : une espace insécable`); const m = relever(t); assert.equal(m.length, 0, decrireManques(t, m)); }
});
