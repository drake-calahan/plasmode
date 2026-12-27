// Le Scripté du Dédale, src/interface/automates/politique-dedale.js (cahier du jalon 3, partie 4 § 3.5 « Scripté » et
// « Parade écrite contre le défi », § 2.6 « Scripté de lieu » ; J3-68 ; lot L2, tâche 2). Points éprouvés :
//   (1) le chemin du tic 0, lu sur les murs de la trame du Dédale : la longueur de sortie de chaque cellule égale celle du
//       jeu (longueursSortie, § 2.4), 151 pas du départ ; le chemin descend pas à pas de (62, 62) au premier pas hors du
//       disque de rayon 42 ; un point de passage tous les 25 pas, plus le dernier ;
//   (2) l'étape 2 sur la trame du tic 0 du Dédale : des Appels d'étendue sur les points de passage dans l'ordre, chacun à
//       4 cellules au moins du corps et à portée, sans refus à l'exécution ;
//   (3) les options : parade, sansDeplacer, autoCoupe (booléens), zone ;
//   (4) étape 4 sur des trames fabriquées : rien avant le seuil, deplacerCoeur { coeur: 0 } à la décision du tic 1 799
//       au plus tard, vers la cellule du corps reliée au cœur la plus avancée sur le chemin (un fragment délié plus loin est
//       ignoré) ; aucune sous sansDeplacer, parade false ni autoCoupe ; autoCoupe : une coupe en travers du chemin, 40 pas
//       derrière le front, une fois ;
//   (4) bis : la cellule reliée au cœur se lit comme le corps du jeu (composerCorps : une diagonale ouverte entre deux
//       coins libres ou au joueur, fermée sur un coin de mur ou d'un autre organisme) ;
//   (5) étape 5 : le cœur arrivé et le corps avancé, nouvelle cible ; le cœur en route qui avance, rien ; la correction du
//       lot (écart au § 3.5) : le cœur arrêté avant sa cible (sa longueur de sortie n'a pas baissé), la commande refaite ;
//       la cible perdue (plus une cellule du corps), la commande refaite ;
//   (6) étape 3 : une structure à plus de 6 cellules du chemin, rendue une fois ; pas sur le chemin ; pas sur un gisement
//       tenu ; aucune sous parade false ;
//   (7) la pioche ouverte : la carte 0, même hors des fins de pouls ; rien hors du tic 0 et des fins de pouls ;
//   (8) partie réelle (graine 1, 1 900 tics) : décisions au tic 0 et aux fins de pouls ; ni Poussée ni regler ; le premier
//       deplacerCoeur au plus tard à la décision du tic 1 799 ; sansDeplacer : aucun ; autoCoupe : une coupe à 1 799 ; le
//       Scripté est connu de tools/automates/scriptes.mjs.
//   (2) bis : un point à moins de 4 cellules du corps n'est pas Appelé, le suivant l'est (trame fabriquée) ;
//   (14) (lot L2D, décision 112) l'option dehors : un point hors du disque, DELA_SORTIE (8) cellules au plus au-delà de la
//       dernière cellule du chemin, dans la direction du centre du disque vers elle, libre de mur ; Appelé comme un point de
//       passage (à 4 cellules au moins du corps, deux Appels de chemin au plus), jamais sans l'option.
// Mutations qui doivent faire échouer ces essais : la diagonale ouverte malgré un coin de mur (marche) ; les points tous
// les 24 pas ; l'Appel à moins de 4 cellules du corps ; le seuil de l'étape 4 lu « l0 − L > 100 » ou le tic 1 860 ; la
// cible prise hors du corps relié au cœur ; la diagonale du corps fermée faute d'un coin au joueur ; le cœur arrêté non relancé (la correction ôtée) ; l'écart de l'étape 3 lu
// « ≥ 6 » ; la coupe à 30 pas du front ; la pioche ignorée hors des fins de pouls.
import test from 'node:test';
import assert from 'node:assert/strict';
import { fabriquerTrame } from './aides/fabrique-trame.mjs';
import { creerLecteur } from '../src/interface/lecteur-trame.js';
import { distancesCorps } from '../src/interface/vue-ecran.js';
import {
  politiqueDedale, creerMemoireDedale, longueursSortieVue, cheminVers, pointsDePassage, marche, plusAvanceeReliee, ZONE, PAS_POINTS,
  SEUIL_DEPLACER, TIC_DEPLACER, ECART_RENDRE, COUPE_FRONT,
} from '../src/interface/automates/politique-dedale.js';
import { SCRIPTES, creerScripteLieu, jouerScripte } from '../tools/automates/scriptes.mjs';
import { creerPartie, prendreTrame, rendreTrame, mondeDe, avancerPartie, evenements } from '../src/jeu/partie.js';
import { longueursSortie } from '../src/logique/lieux/objectifs-acte2.js';
import { lieuDedale } from '../tools/verif-dedale.mjs';
import * as PD from '../src/interface/automates/politique-dedale.js';
import { REGLAGES } from '../src/logique/parametres.js';

const lecteur = creerLecteur();

// ---------------------------------------------------------------- (1) et (2) : la trame du tic 0 du Dédale

function trameDedale() {
  const P = creerPartie(lieuDedale(), { graine: 1 });
  avancerPartie(P, 1);   // la trame du tic 0 est publiée après le premier tic (scriptes.mjs, jouerScripte)
  const t = prendreTrame(P);
  const vue = lecteur.lire(t.buffer), distances = distancesCorps(vue, new Int32Array(vue.N));
  return { P, t, vue, distances };
}

test('politique-dedale (1) : le chemin du tic 0 — les longueurs de sortie de la trame égalent celles du jeu (151 pas du départ) ; un pas à la fois jusqu\'au premier pas hors du disque ; un point tous les 25 pas, plus le dernier', () => {
  const { P, t, vue } = trameDedale(), m = mondeDe(P);
  const L = longueursSortieVue(vue), Lj = longueursSortie(m, lieuDedale().objectif.zone);
  for (let i = 0; i < vue.N; i++) if (vue.proprio[i] !== 255) assert.equal(L[i], Lj[i], `cellule ${i % vue.W}, ${(i / vue.W) | 0}`);
  const depart = 62 * vue.W + 62;
  assert.equal(L[depart], 151);
  const ch = cheminVers(vue, L, depart);
  assert.equal(ch.length, 152);
  assert.equal(ch[0], depart);
  for (let k = 1; k < ch.length; k++) {
    const a = ch[k - 1], b = ch[k];
    assert.ok(Math.abs(a % vue.W - b % vue.W) <= 1 && Math.abs(((a / vue.W) | 0) - ((b / vue.W) | 0)) <= 1, `pas ${k}`);
    assert.equal(L[b], L[a] - 1);
  }
  const fin = ch[ch.length - 1], dx = fin % vue.W - ZONE.cx, dy = ((fin / vue.W) | 0) - ZONE.cy;
  assert.ok(dx * dx + dy * dy > ZONE.rayon * ZONE.rayon, 'la dernière cellule est hors du disque');
  assert.deepEqual([fin % vue.W, (fin / vue.W) | 0], [103, 72], 'le premier pas hors du disque du § 3.5');
  assert.equal(PAS_POINTS, 25);
  const p = pointsDePassage(ch);
  assert.deepEqual(p, [ch[25], ch[50], ch[75], ch[100], ch[125], ch[150], ch[151]]);
  // la marche respecte la diagonale fermée par un coin de mur
  const petite = { W: 4, H: 4, N: 16, proprio: Uint8Array.from([0, 255, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]) };
  petite.proprio[4] = 255;   // (0,1) et (1,0) murs : la diagonale de (0,0) vers (1,1) est fermée
  assert.equal(marche(petite, [0])[5], -1, 'coin fermé');
  rendreTrame(P, t.buffer);
});

test('politique-dedale (2) : au tic 0 du Dédale, des Appels d\'étendue sur les points de passage dans l\'ordre, à 4 cellules au moins du corps et à portée ; exécutés sans refus', () => {
  const { P, t, vue, distances } = trameDedale(), m = creerMemoireDedale(), sortie = [];
  const n = politiqueDedale(vue, distances, sortie, m);
  assert.ok(n >= 1 && n <= 2, JSON.stringify(sortie));
  const pts = m.points.map(i => [i % vue.W, (i / vue.W) | 0]);
  sortie.forEach((c, k) => {
    assert.deepEqual(c, { type: 'appeler', x: pts[k][0], y: pts[k][1], typeAppel: 'etendue' }, `Appel ${k}`);
    assert.ok(distances[c.y * vue.W + c.x] >= 20, 'à 4 cellules au moins du corps');
  });
  rendreTrame(P, t.buffer);
  const P2 = creerPartie(lieuDedale(), { graine: 1 }), A = creerScripteLieu('dedale');
  avancerPartie(P2, 1);
  A.apres(P2);
  assert.deepEqual(A.decisions.map(d => d.tic), [0]);
  assert.deepEqual(A.decisions[0].commandes, sortie, 'le Scripté de l\'outil décide comme la politique seule');
  const refus = [];
  for (let k = 0; k < 3; k++) { avancerPartie(P2, 1); for (const e of evenements(P2)) if (e.type === 'refus') refus.push(e); }
  assert.deepEqual(refus, [], 'aucun refus à l\'exécution');
  assert.equal(mondeDe(P2).organismes[1].etat.intentions.length, sortie.length);
});

test('politique-dedale (3) : les options — parade (vrai), sansDeplacer et autoCoupe (faux), booléens ; zone (ZONE par défaut)', () => {
  const m = creerMemoireDedale();
  assert.deepEqual([m.parade, m.sansDeplacer, m.autoCoupe, m.zone], [true, false, false, ZONE]);
  assert.deepEqual(ZONE, { cx: 62, cy: 62, rayon: 42 });
  for (const o of [{ parade: 1 }, { sansDeplacer: 'oui' }, { autoCoupe: null }, { zone: { cx: 1, cy: 1, rayon: 0 } }]) assert.throws(() => creerMemoireDedale(o), RangeError, JSON.stringify(o));
  assert.equal(creerMemoireDedale({ sansDeplacer: true }).sansDeplacer, true);
});

// ---------------------------------------------------------------- trames fabriquées : un couloir

// Un couloir de 48 × 24 (bord en murs), le cœur en (5, 12), la sortie hors du disque (5, 12, 30) : x ≥ 36 sur la rangée 12,
// x ≥ 33 sur la rangée 1 ; la plus proche à pied, (33, 1), à 28 pas (diagonales comprises) : l0 = 28.
const W = 48, H = 24, N = W * H, ZC = { cx: 5, cy: 12, rayon: 30 };
function proprio(joueur, murs = []) {
  const p = new Uint8Array(N);
  for (let x = 0; x < W; x++) { p[x] = 255; p[(H - 1) * W + x] = 255; }
  for (let y = 0; y < H; y++) { p[y * W] = 255; p[y * W + W - 1] = 255; }
  for (const [x, y] of joueur) p[y * W + x] = 1;
  for (const [x, y] of murs) p[y * W + x] = 255;
  return p;
}
const rangee = (x0, x1, y = 12) => Array.from({ length: x1 - x0 + 1 }, (_, k) => [x0 + k, y]);
const BLOB = [[4, 11], [5, 11], [6, 11], [4, 13], [5, 13], [6, 13]];
function decider(m, { tic, corps, coeur = [5, 12], ...d }) {
  const t = fabriquerTrame({ W, H, tic, proprio: proprio(corps), coeurs: [{ x: coeur[0], y: coeur[1] }], jetons: { libres: 3 }, ...d });
  const vue = lecteur.lire(t), distances = distancesCorps(vue, new Int32Array(N)), sortie = [];
  const avant = new Uint8Array(t).slice();
  const n = politiqueDedale(vue, distances, sortie, m);
  assert.equal(n, sortie.length);
  assert.ok(new Uint8Array(t).every((v, i) => v === avant[i]), 'la politique ne change pas la trame qu\'elle lit');
  return sortie.map(c => ({ ...c }));
}
const deplacer = (x, y) => ({ type: 'deplacerCoeur', coeur: 0, x, y });
const seuls = (s, type) => s.filter(c => c.type === type);
function memoireCouloir(o = {}) {
  const m = creerMemoireDedale({ zone: ZC, ...o });
  decider(m, { tic: 0, corps: [...BLOB, ...rangee(3, 7)] });
  return m;
}

test('politique-dedale (2) bis : un point de passage à moins de 4 cellules du corps n\'est pas Appelé (décision 42 du § 0.8) ; le suivant l\'est', () => {
  // le chemin du couloir : la rangée 12 jusqu'en (22, 12), puis en diagonale jusqu'en (33, 1) ; points : le 25e pas (30, 4)
  // et le dernier (33, 1) ; une cellule du corps en (28, 4), à 2 cellules du premier (pas encore atteint : 5 pas de sortie)
  const m = creerMemoireDedale({ zone: ZC });
  const s = decider(m, { tic: 0, corps: [...BLOB, ...rangee(3, 7), [28, 4]] });
  assert.deepEqual(m.points.map(i => [i % W, (i / W) | 0]), [[30, 4], [33, 1]]);
  assert.deepEqual(seuls(s, 'appeler'), [{ type: 'appeler', x: 33, y: 1, typeAppel: 'etendue' }]);
});

test('politique-dedale (4) : étape 4 — rien avant le seuil ; au plus tard à la décision du tic 1 799, deplacerCoeur { coeur: 0 } vers la cellule reliée au cœur la plus avancée (le fragment délié plus loin ignoré) ; aucune sous sansDeplacer, parade false ni autoCoupe', () => {
  assert.equal(SEUIL_DEPLACER, 100);
  assert.equal(TIC_DEPLACER, 1800);
  const corps = [...BLOB, ...rangee(3, 16), [22, 12], [23, 12]];   // (22..23, 12) : un fragment délié
  const m = memoireCouloir();
  assert.equal(m.l0, 28);
  assert.deepEqual(seuls(decider(m, { tic: 1739, corps }), 'deplacerCoeur'), [], 'avant le tic 1 799, sous le seuil de 100 pas');
  assert.deepEqual(seuls(decider(m, { tic: 1799, corps }), 'deplacerCoeur'), [deplacer(16, 12)]);
  for (const o of [{ sansDeplacer: true }, { parade: false }, { autoCoupe: true }]) {
    const k = memoireCouloir(o);
    assert.deepEqual(seuls(decider(k, { tic: 1799, corps }), 'deplacerCoeur'), [], JSON.stringify(o));
  }
});

test('politique-dedale (4) bis : la cellule reliée au cœur se lit comme le corps du jeu (composerCorps) — une diagonale passe entre deux coins libres, se ferme sur un coin de mur ou d\'un autre organisme', () => {
  // (correction du lot L2, tâche 2 : la première écriture fermait une diagonale dont aucun coin n'était au joueur ; sur le
  // Dédale, le corps du cœur, relié pour le jeu jusqu'au pas 127 du chemin, se lisait arrêté au pas 45 : le cœur restait)
  const corps = [...BLOB, ...rangee(3, 16), [17, 13], [18, 13]];
  const m = memoireCouloir();
  assert.deepEqual(seuls(decider(m, { tic: 1799, corps }), 'deplacerCoeur'), [deplacer(18, 13)], 'deux coins libres : reliée');
  const t = fabriquerTrame({ W, H, tic: 1799, proprio: proprio(corps, [[17, 12]]), coeurs: [{ x: 5, y: 12 }], jetons: { libres: 3 } });
  const v = lecteur.lire(t);
  assert.equal(plusAvanceeReliee(v, m.longueur, 12 * W + 5), 12 * W + 16, 'un coin de mur : fermée');
  const p = proprio(corps); p[13 * W + 16] = 2;
  const v2 = lecteur.lire(fabriquerTrame({ W, H, tic: 1799, proprio: p, coeurs: [{ x: 5, y: 12 }], jetons: { libres: 3 } }));
  assert.equal(plusAvanceeReliee(v2, m.longueur, 12 * W + 5), 12 * W + 16, 'un coin d\'un autre organisme : fermée');
});

test('politique-dedale (4) : autoCoupe — à la décision du tic 1 799, une coupe en travers du chemin à 40 pas derrière le front, une fois ; jamais de deplacerCoeur', () => {
  assert.equal(COUPE_FRONT, 40);
  // un couloir étroit (rangées 11 à 13 ouvertes, le reste en murs), le cœur en (2, 12), le disque (2, 12, 43) : la sortie en
  // x ≥ 45 sur les rangées 11 et 13 ; le chemin suit la rangée 12 (l0 43) ; le corps jusqu'en x 44 (front : 1 pas) ; la coupe
  // en x 4 (41 pas), verticale
  const murs = [];
  for (let y = 1; y < H - 1; y++) if (y < 11 || y > 13) for (let x = 1; x < W - 1; x++) murs.push([x, y]);
  const etroit = (corps, tic) => fabriquerTrame({ W, H, tic, proprio: proprio(corps, murs), coeurs: [{ x: 2, y: 12 }], jetons: { libres: 3 } });
  const m = creerMemoireDedale({ zone: { cx: 2, cy: 12, rayon: 43 }, autoCoupe: true });
  const corps = rangee(1, 44);
    const jouer = tic => { const v = lecteur.lire(etroit(corps, tic)), s = []; politiqueDedale(v, distancesCorps(v, new Int32Array(N)), s, m); return s.map(c => ({ ...c })); };
  jouer(0);
  assert.equal(m.l0, 43);
  const s = jouer(1799), c = seuls(s, 'couper');
  assert.equal(c.length, 1, JSON.stringify(s));
  const L = m.longueur, front = Math.min(...corps.map(([x, y]) => L[y * W + x]));
  const milieu = [Math.round((c[0].x0 + c[0].x1) / 2), Math.round((c[0].y0 + c[0].y1) / 2)];
  assert.equal(L[milieu[1] * W + milieu[0]], front + COUPE_FRONT, 'le segment passe par le point du chemin à 40 pas du front');
  assert.equal(c[0].x0, c[0].x1, 'en travers d\'un chemin horizontal');
  assert.deepEqual(c[0], { type: 'couper', x0: 4, y0: 5, x1: 4, y1: 19 });
  assert.deepEqual(seuls(jouer(1859), 'couper'), [], 'une fois');
  assert.deepEqual(seuls(s, 'deplacerCoeur'), []);
});

test('politique-dedale (5) : étape 5 — cœur arrivé et corps avancé : nouvelle cible ; cœur en route qui avance : rien ; cœur arrêté avant sa cible, ou cible perdue : la commande refaite (correction du lot L2, tâche 2)', () => {
  const m = memoireCouloir();
  assert.deepEqual(seuls(decider(m, { tic: 1799, corps: [...BLOB, ...rangee(3, 16)] }), 'deplacerCoeur'), [deplacer(16, 12)]);
  // en route, le cœur avance (5 → 9) : rien
  assert.deepEqual(seuls(decider(m, { tic: 1859, corps: [...BLOB, ...rangee(3, 18)], coeur: [9, 12] }), 'deplacerCoeur'), []);
  // arrêté en (9, 12) avant sa cible (la migration de faim l'a repris, ou le pas attend le trésor) : refaite, vers le front
  assert.deepEqual(seuls(decider(m, { tic: 1919, corps: [...BLOB, ...rangee(3, 18)], coeur: [9, 12] }), 'deplacerCoeur'), [deplacer(18, 12)]);
  // arrivé en (18, 12) sans que le corps ait avancé : rien ; puis le corps avance : nouvelle cible
  assert.deepEqual(seuls(decider(m, { tic: 1979, corps: [...BLOB, ...rangee(3, 18)], coeur: [18, 12] }), 'deplacerCoeur'), []);
  assert.deepEqual(seuls(decider(m, { tic: 2039, corps: [...BLOB, ...rangee(3, 21)], coeur: [18, 12] }), 'deplacerCoeur'), [deplacer(21, 12)]);
  // la cible (21, 12) perdue (le front a reculé), le cœur en route : refaite vers la plus avancée
  assert.deepEqual(seuls(decider(m, { tic: 2099, corps: [...BLOB, ...rangee(3, 20)], coeur: [19, 12] }), 'deplacerCoeur'), [deplacer(20, 12)]);
});

test('politique-dedale (6) : étape 3 — une structure à plus de 6 cellules du chemin est rendue, une fois ; pas sur le chemin ; pas sur un gisement tenu ; aucune sous parade false', () => {
  assert.equal(ECART_RENDRE, 6);
  const corps = [...BLOB, ...rangee(3, 12), ...Array.from({ length: 9 }, (_, k) => [10, 13 + k])];
  const structures = [{ numero: 4, t: 'avancee', x: 10, y: 21 }, { numero: 5, t: 'avancee', x: 10, y: 18 }, { numero: 6, t: 'tronc', x: 9, y: 12 }];
  const m = memoireCouloir();
  assert.equal(m.ecart[21 * W + 10], 9);
  assert.equal(m.ecart[18 * W + 10], 6);
  assert.deepEqual(seuls(decider(m, { tic: 59, corps, structures }), 'rendre'), [{ type: 'rendre', structure: 4 }], 'à 9 cellules, rendue ; à 6, gardée');
  assert.deepEqual(seuls(decider(m, { tic: 119, corps, structures }), 'rendre'), [], 'une fois');
  const g = memoireCouloir();
  assert.deepEqual(seuls(decider(g, { tic: 59, corps, structures, gisements: [{ numero: 1, x: 10, y: 21, reste: 50, tenu: 1 }] }), 'rendre'), [], 'sur un gisement tenu');
  const p = memoireCouloir({ parade: false });
  assert.deepEqual(seuls(decider(p, { tic: 59, corps, structures }), 'rendre'), [], 'sans parade');
});

test('politique-dedale (7) : la pioche ouverte — la carte 0, même hors des fins de pouls ; sinon rien hors du tic 0 et des fins de pouls', () => {
  const m = memoireCouloir(), corps = [...BLOB, ...rangee(3, 16)];
  for (const tic of [1, 30, 60, 1798]) assert.deepEqual(decider(m, { tic, corps }), [], `tic ${tic}`);
  assert.deepEqual(decider(m, { tic: 431, corps, j2: { pioche: [[1]] } }), [{ type: 'pioche', carte: 0 }]);
});

// Décision 140 (c) (lot E3b) : les automates de l'acte II prennent une pioche passable (champ 30, état 3, PI_PASSABLE :
// une pioche de l'acte II, due à 6 marques) comme une pioche ouverte, la carte 0 ; la pause au milieu d'un lieu est jouée
// par politique-dedale. Le premier essai lit la politique seule (trame fabriquée), le second une partie réelle du Dédale
// dont l'état porté fait due la pioche à la première marque (le fait 9 de la graine 1, au tic 2 459).
test('politique-dedale (7 bis), décision 140 (c) : la pioche passable (état 3) — la carte 0, comme la pioche ouverte, même hors des fins de pouls', () => {
  const m = memoireCouloir(), corps = [...BLOB, ...rangee(3, 16)];
  assert.deepEqual(decider(m, { tic: 431, corps, j2: { pioche: [[3]] } }), [{ type: 'pioche', carte: 0 }]);
  assert.deepEqual(decider(m, { tic: 431, corps, j2: { pioche: [[2]] } }), [], 'choisie : rien');
});

test('politique-dedale (7 ter), décision 140 (c) : graine 1, état porté marquesDepuisPioche 5 — la pioche passable s\'ouvre au milieu du Dédale, le Scripté y prend la carte 0, la partie reprend', () => {
  // (T3-1, décision 230 f : rien n'y part seul, la première marque vient au tic 4 619, plus aux environs de 2 000 ; forme d'avant : 2 600 tics)
  const r = jouerScripte('dedale', { graine: 1, duree: 4700, porte: { marquesDepuisPioche: 5 } });
  const ev = evenements(r.P);
  void ev;
  const o = r.scripte.decisions.filter(d => d.commandes.some(c => c.type === 'pioche'));
  assert.equal(o.length, 1, JSON.stringify(o));
  assert.deepEqual(o[0].commandes, [{ type: 'pioche', carte: 0 }]);
  assert.ok(o[0].tic >= 1800 && o[0].tic < 4699, `la pioche au tic ${o[0].tic}`);
  assert.equal(r.monde.etatJ2.pioches.ouvertes, 1);
  assert.equal(r.monde.etatJ2.pioches.marquesDepuisPioche, 0);
  assert.equal(r.monde.tic, 4700, 'la partie a repris après la pause');
  assert.notEqual(r.monde.organismes[1].etatJ2.expressionEnAttente ?? r.monde.organismes[1].etatJ2.onde.depart, null);
  assert.equal(r.journal.filter(e => e.commande.type === 'pioche').length, 1);
});

// ---------------------------------------------------------------- (8) partie réelle

// Refondu au lot L2, tâche 4 (décision 115 a : garde par défaut). Forme d'avant : « ni Poussée ni regler », par
//   assert.ok(!types(c).some(t => t === 'pousser' || t === 'regler'), JSON.stringify(types(c)));
// Le seul regler est désormais celui de la garde, au déclencheur de l'étape 4 (le tic du premier deplacerCoeur) ; sous
// { garde: false }, la forme d'avant tient encore.
test('politique-dedale (8) : graine 1, 1 900 tics — décisions au tic 0 et aux fins de pouls ; ni Poussée, et pour seul regler celui de la garde au tic du premier deplacerCoeur (aucun sous garde false) ; le premier deplacerCoeur au plus tard à 1 799 ; sansDeplacer : aucun ; autoCoupe : une coupe à 1 799 ; le Scripté est connu de l\'outil', () => {
  assert.ok(SCRIPTES.includes('dedale'));
  const types = r => r.scripte.decisions.flatMap(d => d.commandes.map(c => c.type));
  const c = jouerScripte('dedale', { graine: 1, duree: 1900, source: lieuDedale() });
  for (const d of c.scripte.decisions) assert.ok(d.tic === 0 || d.tic % 60 === 59, `tic ${d.tic}`);
  assert.ok(!types(c).includes('pousser'), JSON.stringify(types(c)));
  const premier = c.scripte.decisions.find(d => d.commandes.some(k => k.type === 'deplacerCoeur'));
  assert.ok(premier && premier.tic <= 1799, JSON.stringify(premier));
  const reglers = c.scripte.decisions.flatMap(d => d.commandes.filter(k => k.type === 'regler').map(k => ({ tic: d.tic, parametre: k.parametre, valeur: k.valeur })));
  assert.deepEqual(reglers, [{ tic: premier.tic, parametre: 'garde', valeur: PD.GARDE_BASSE }], 'la garde, une fois, au départ du cœur');
  const g = jouerScripte('dedale', { graine: 1, duree: 1900, source: lieuDedale(), options: { garde: false } });
  assert.ok(!types(g).some(t => t === 'pousser' || t === 'regler'), JSON.stringify(types(g)));
  const s = jouerScripte('dedale', { graine: 1, duree: 1900, source: lieuDedale(), options: { sansDeplacer: true } });
  assert.equal(s.scripte.memoire.sansDeplacer, true);
  assert.ok(!types(s).includes('deplacerCoeur'));
  const a = jouerScripte('dedale', { graine: 1, duree: 1900, source: lieuDedale(), options: { autoCoupe: true } });
  const coupes = a.scripte.decisions.filter(d => d.commandes.some(k => k.type === 'couper'));
  assert.deepEqual(coupes.map(d => d.tic), [1799]);
  assert.ok(!types(a).includes('deplacerCoeur'));
});

// ---------------------------------------------------------------- lot L2R (décision 108 f : mineurs m1 et m3 de contre-l2-2.md)

// m1 : le déclencheur des 100 pas de l'étape 4, sur un couloir où l0 > 100 (mutations A4 « l0 − L > 100 » et A4b « le
// déclencheur ôté » de contre-l2-2.md, qui survivaient : le couloir des essais d'avant a l0 = 28). Un couloir de 120 × 10,
// le cœur en (2, 4), le disque (2, 4, 110) : la sortie la plus proche à 110 pas.
const LW = 120, LH = 10, LN = LW * LH, LZ = { cx: 2, cy: 4, rayon: 110 };
function longCouloir(tic, x1, o = {}) {
  const p = new Uint8Array(LN);
  for (let x = 0; x < LW; x++) { p[x] = 255; p[(LH - 1) * LW + x] = 255; }
  for (let y = 0; y < LH; y++) { p[y * LW] = 255; p[y * LW + LW - 1] = 255; }
  for (let x = 1; x <= x1; x++) p[4 * LW + x] = 1;
  for (const [x, y] of [[1, 3], [2, 3], [3, 3], [1, 5], [2, 5], [3, 5]]) p[y * LW + x] = 1;
  return fabriquerTrame({ W: LW, H: LH, tic, proprio: p, coeurs: [{ x: 2, y: 4 }], jetons: { libres: 3 }, ...o });
}
function deciderLong(m, tic, x1, o) {
  const v = lecteur.lire(longCouloir(tic, x1, o)), s = [];
  politiqueDedale(v, distancesCorps(v, new Int32Array(LN)), s, m);
  return s.map(c => ({ ...c }));
}

test('politique-dedale (4) ter : le déclencheur des 100 pas — une cellule du corps reliée au cœur à l0 − L = 100 déclenche le deplacerCoeur avant le tic 1 799 ; à 99, rien (m1 de contre-l2-2.md)', () => {
  const m = creerMemoireDedale({ zone: LZ });
  deciderLong(m, 0, 4);
  assert.ok(m.l0 > SEUIL_DEPLACER, `l0 ${m.l0}`);
  const L = m.longueur, x100 = Array.from({ length: LW }, (_, x) => x).find(x => L[4 * LW + x] === m.l0 - SEUIL_DEPLACER);
  assert.ok(x100 > 2, `la cellule à 100 pas : x ${x100}`);
  assert.deepEqual(seuls(deciderLong(m, 59, x100 - 1), 'deplacerCoeur'), [], 'à 99 pas, au tic 59 : rien');
  assert.deepEqual(seuls(deciderLong(m, 119, x100), 'deplacerCoeur'), [deplacer(x100, 4)], 'à 100 pas, au tic 119 : le cœur part');
});

// m3 : le remplacer de l'étape 2 (mutation O2 de contre-l2-2.md, l'épingle la plus récente relevée au lieu de la plus
// ancienne, qui survivait). Sans jeton libre, les deux points voulus du couloir ((30, 4) puis (33, 1), essai (2) bis) et
// trois épingles hors des points : la plus ancienne est relevée pour le premier point, la suivante pour le second (une
// épingle n'est relevée qu'une fois par décision) ; une épingle sur un point voulu est gardée.
test('politique-dedale (2) ter : sans jeton libre, remplacer relève l\'épingle la plus ancienne qui ne sert aucun point voulu, une épingle par point (m3 de contre-l2-2.md)', () => {
  const m = creerMemoireDedale({ zone: ZC });
  const epingles = [
    { numero: 4, x: 12, y: 20, type: 'etendue', t0: 300 },
    { numero: 5, x: 14, y: 20, type: 'etendue', t0: 100 },
    { numero: 6, x: 16, y: 20, type: 'etendue', t0: 200 },
  ];
  const s = decider(m, { tic: 0, corps: [...BLOB, ...rangee(3, 7)], epingles, jetons: { libres: 0 } });
  assert.deepEqual(seuls(s, 'remplacer'), [{ type: 'remplacer', epingle: 5, x: 30, y: 4 }, { type: 'remplacer', epingle: 6, x: 33, y: 1 }]);
  const g = creerMemoireDedale({ zone: ZC });
  const s2 = decider(g, { tic: 0, corps: [...BLOB, ...rangee(3, 7)], epingles: [{ numero: 5, x: 30, y: 4, type: 'etendue', t0: 10 }, ...epingles.slice(0, 1)], jetons: { libres: 0 } });
  assert.deepEqual(seuls(s2, 'remplacer'), [{ type: 'remplacer', epingle: 4, x: 33, y: 1 }], 'l\'épingle du premier point est gardée');
});

// ---------------------------------------------------------------- lot L2R (décision 108 a : la marche économe, options)

// Les quatre morceaux de la marche économe, options du Scripté (faux par défaut : le Scripté complet de L2-2 est inchangé
// tant qu'aucun échelon n'est adopté) ; la sonde du lot (tools/sondes/dedale-l2.mjs, --scripte) les joue seuls puis ensemble.
// Sur le couloir : le déclencheur de l'étape 4 au tic 1 799, le cœur en (5, 12), le corps jusqu'en (16, 12). Le tableau de
// bord (champ 29) porte la Curiosité (colonne 21) et φC (colonne 22).
const tableauBord = (curiosite = 1, phiC = 0.6) => { const t = new Array(24).fill(0); t[21] = curiosite; t[22] = phiC; return t; };
const avecTb = (curiosite = 1, phiC = 0.6) => ({ j2: { tableauBord: tableauBord(curiosite, phiC) } });
const CORPS16 = [...BLOB, ...rangee(3, 16)];

// (9) refondu au lot L2, tâche 4 (décision 115 a : garde vraie par défaut). Forme d'avant : « (faux par défaut, booléens) »,
//   assert.deepEqual([m.remplir, m.sansGrandir, m.traine, m.garde], [false, false, false, false]);
test('politique-dedale (9) : la marche économe — options remplir, sansGrandir, traine (faux par défaut), garde (vrai par défaut, décision 115 a), booléens ; PART_REMPLIR 0,9, DUREE_REMPLIR 600, GARDE_BASSE le φC le plus bas de REGLAGES.garde', () => {
  const m = creerMemoireDedale();
  assert.deepEqual([m.remplir, m.sansGrandir, m.traine, m.garde], [false, false, false, true]);
  assert.equal(creerMemoireDedale({ garde: false }).garde, false);
  for (const n of ['remplir', 'sansGrandir', 'traine', 'garde']) {
    assert.throws(() => creerMemoireDedale({ [n]: 1 }), RangeError, n);
    assert.equal(creerMemoireDedale({ [n]: true })[n], true, n);
  }
  assert.deepEqual([PD.PART_REMPLIR, PD.DUREE_REMPLIR], [0.9, 600]);
  assert.equal(PD.GARDE_BASSE, Math.min(...REGLAGES.garde));
});

test('politique-dedale (10) : garde — au déclencheur de l\'étape 4, regler { garde } vers le φC le plus bas, une fois, si le cran n\'y est pas ; le cœur part au même tic', () => {
  const m = memoireCouloir({ garde: true });
  assert.deepEqual(seuls(decider(m, { tic: 1739, corps: CORPS16, ...avecTb() }), 'regler'), [], 'avant le déclencheur');
  const s = decider(m, { tic: 1799, corps: CORPS16, ...avecTb() });
  assert.deepEqual(seuls(s, 'regler'), [{ type: 'regler', parametre: 'garde', valeur: PD.GARDE_BASSE }]);
  assert.deepEqual(seuls(s, 'deplacerCoeur'), [deplacer(16, 12)]);
  assert.deepEqual(seuls(decider(m, { tic: 1859, corps: [...BLOB, ...rangee(3, 18)], coeur: [16, 12], ...avecTb() }), 'regler'), [], 'une fois');
  const b = memoireCouloir({ garde: true });
  assert.deepEqual(seuls(decider(b, { tic: 1799, corps: CORPS16, ...avecTb(1, PD.GARDE_BASSE) }), 'regler'), [], 'le cran y est déjà');
  // refondu au lot L2, tâche 4 (décision 115 a) ; forme d'avant : « const sans = memoireCouloir(); » (garde fausse par défaut)
  const sans = memoireCouloir({ garde: false });
  assert.deepEqual(seuls(decider(sans, { tic: 1799, corps: CORPS16, ...avecTb() }), 'regler'), [], 'sans l\'option');
  const defaut = memoireCouloir();
  assert.deepEqual(seuls(decider(defaut, { tic: 1799, corps: CORPS16, ...avecTb() }), 'regler'), [{ type: 'regler', parametre: 'garde', valeur: PD.GARDE_BASSE }], 'par défaut (décision 115 a)');
});

test('politique-dedale (11) : remplir — au déclencheur, les épingles d\'étendue rappelées (pas celle d\'un gisement) et la Curiosité à 0, le cœur gardé ; puis, au trésor de 0,9 × plafond ou après 600 tics, la Curiosité d\'avant et le départ', () => {
  const epingles = [{ numero: 1, x: 20, y: 12, type: 'etendue', t0: 900 }, { numero: 2, x: 20, y: 14, type: 'gisement', t0: 950 }];
  const coeurT = t => ({ coeurs: [{ x: 5, y: 12, tresor: [t, 0, 0], plafond: [120, 60, 0] }] });
  // remplir seul : { garde: false } depuis le lot L2, tâche 4 (décision 115 a, la garde vraie par défaut ajouterait son
  // regler) ; formes d'avant : « memoireCouloir({ remplir: true }) » ici et pour d plus bas.
  const m = memoireCouloir({ remplir: true, garde: false });
  const s = decider(m, { tic: 1799, corps: CORPS16, epingles, ...coeurT(10), ...avecTb() });
  assert.deepEqual(seuls(s, 'rappeler'), [{ type: 'rappeler', epingle: 1 }], 'l\'épingle d\'étendue seule');
  assert.deepEqual(seuls(s, 'regler'), [{ type: 'regler', parametre: 'curiosite', valeur: 0 }]);
  assert.deepEqual(seuls(s, 'deplacerCoeur'), [], 'le trésor se remplit d\'abord');
  assert.deepEqual(s.filter(c => c.type === 'appeler' && c.typeAppel === 'etendue'), [], 'aucun Appel d\'étendue');
  const t1 = decider(m, { tic: 1859, corps: CORPS16, ...coeurT(107), ...avecTb(0) });
  assert.deepEqual([seuls(t1, 'deplacerCoeur'), seuls(t1, 'regler'), t1.filter(c => c.typeAppel === 'etendue')], [[], [], []], 'sous 0,9 × 120 S');
  const t2 = decider(m, { tic: 1919, corps: CORPS16, ...coeurT(108), ...avecTb(0) });
  assert.deepEqual(seuls(t2, 'regler'), [{ type: 'regler', parametre: 'curiosite', valeur: 1 }]);
  assert.deepEqual(seuls(t2, 'deplacerCoeur'), [deplacer(16, 12)]);
  // le trésor ne monte pas : le départ 600 tics après le déclencheur
  const d = memoireCouloir({ remplir: true, garde: false });
  decider(d, { tic: 1799, corps: CORPS16, ...coeurT(0), ...avecTb() });
  assert.deepEqual(seuls(decider(d, { tic: 2339, corps: CORPS16, ...coeurT(5), ...avecTb(0) }), 'deplacerCoeur'), [], 'à 540 tics');
  assert.deepEqual(seuls(decider(d, { tic: 2399, corps: CORPS16, ...coeurT(5), ...avecTb(0) }), 'deplacerCoeur'), [deplacer(16, 12)], 'à 600 tics');
});

test('politique-dedale (12) : traine — pendant la marche, rendre une structure derrière le cœur de plus que sa longueur + 2, une fois ; pas une plus proche ; pas une derrière laquelle un gisement tenu non vide est ; rien avant la marche', () => {
  const m = memoireCouloir({ traine: true });
  const structures = [{ numero: 7, t: 'tronc', x: 6, y: 12, longueur: 5 }, { numero: 8, t: 'tronc', x: 12, y: 12, longueur: 5 }];
  assert.deepEqual(seuls(decider(m, { tic: 1739, corps: CORPS16, structures }), 'rendre'), [], 'avant la marche');
  decider(m, { tic: 1799, corps: CORPS16, structures });
  const L = m.longueur, l = (x, y) => L[y * W + x];
  assert.ok(l(6, 12) - l(16, 12) > 5 + 2 && !(l(12, 12) - l(16, 12) > 5 + 2), 'la géométrie de l\'essai');
  const corps = [...BLOB, ...rangee(3, 20)];
  assert.deepEqual(seuls(decider(m, { tic: 1859, corps, coeur: [16, 12], structures }), 'rendre'), [{ type: 'rendre', structure: 7 }]);
  assert.deepEqual(seuls(decider(m, { tic: 1919, corps, coeur: [16, 12], structures }), 'rendre'), [], 'une fois');
  const g = memoireCouloir({ traine: true });
  decider(g, { tic: 1799, corps: CORPS16, structures });
  const gisements = [{ numero: 0, x: 4, y: 12, reste: 50, tenu: 1 }];
  assert.deepEqual(seuls(decider(g, { tic: 1859, corps, coeur: [16, 12], structures, gisements }), 'rendre'), [], 'un gisement tenu non vide derrière');
  const vide = memoireCouloir({ traine: true });
  decider(vide, { tic: 1799, corps: CORPS16, structures });
  assert.deepEqual(seuls(decider(vide, { tic: 1859, corps, coeur: [16, 12], structures, gisements: [{ ...gisements[0], reste: 0 }] }), 'rendre'), [{ type: 'rendre', structure: 7 }], 'un gisement vide ne retient pas');
  const sans = memoireCouloir();
  decider(sans, { tic: 1799, corps: CORPS16, structures });
  assert.deepEqual(seuls(decider(sans, { tic: 1859, corps, coeur: [16, 12], structures }), 'rendre'), [], 'sans l\'option');
});

test('politique-dedale (13) : sansGrandir — pendant la marche, le front au pas l0 (la sortie), les épingles d\'étendue rappelées ; sans l\'option, gardées', () => {
  const epingles = [{ numero: 3, x: 30, y: 4, type: 'etendue', t0: 1700 }];
  const corps = [...BLOB, ...rangee(3, 36)];
  for (const [o, attendu] of [[{ sansGrandir: true }, [{ type: 'rappeler', epingle: 3 }]], [{}, []]]) {
    const m = memoireCouloir(o);
    decider(m, { tic: 1799, corps: CORPS16 });
    const s = decider(m, { tic: 1859, corps, coeur: [16, 12], epingles });
    assert.ok(Math.min(...corps.map(([x, y]) => m.longueur[y * W + x])) === 0, 'le front à la sortie');
    assert.deepEqual(seuls(s, 'rappeler'), attendu, JSON.stringify(o));
  }
});

// Lot L2D (décision 112 ; Choix au directeur, lot-l2d.md) : l'option dehors. Sans elle, le corps qui atteint la sortie n'a
// plus de point où grandir (le dernier point de passage est atteint) : il se replie hors du disque et le cœur, qui suit la
// cellule la plus avancée, s'arrête au bord (mesuré au lot L2D, rayon 39,6 à 41). Le couloir étroit de (4) (rangées 11 à
// 13 ouvertes), le cœur en (2, 12), le disque (2, 12, 35) : le chemin finit en (37, 13), l0 35 ; le point dehors est à
// 8 cellules au-delà, en (45, 13), hors du disque, libre.
// (14) refondu au lot L2, tâche 4 (décision 115 a : dehors vrai par défaut). Forme d'avant : « faux par défaut, booléen »,
//   assert.equal(creerMemoireDedale().dehors, false);
test('politique-dedale (14) : dehors — un point hors du disque, 8 cellules au plus au-delà de la sortie du chemin, Appelé comme un point de passage (4 cellules au moins du corps, deux Appels au plus) ; vrai par défaut (décision 115 a), booléen', () => {
  assert.equal(PD.DELA_SORTIE, 8);
  assert.equal(creerMemoireDedale().dehors, true);
  assert.equal(creerMemoireDedale({ dehors: false }).dehors, false);
  assert.throws(() => creerMemoireDedale({ dehors: 1 }), RangeError);
  const murs = [];
  for (let y = 1; y < H - 1; y++) if (y < 11 || y > 13) for (let x = 1; x < W - 1; x++) murs.push([x, y]);
  const appels = (dehors, x1) => {
    const m = creerMemoireDedale({ zone: { cx: 2, cy: 12, rayon: 35 }, dehors });
    const v = lecteur.lire(fabriquerTrame({ W, H, tic: 0, proprio: proprio(rangee(1, x1), murs), coeurs: [{ x: 2, y: 12 }], jetons: { libres: 3 } })), s = [];
    politiqueDedale(v, distancesCorps(v, new Int32Array(N)), s, m);
    return { m, a: seuls(s.map(c => ({ ...c })), 'appeler').map(c => [c.x, c.y]) };
  };
  const { m } = appels(true, 10);
  assert.equal(m.l0, 35);
  assert.deepEqual(m.chemin.slice(-1).map(i => [i % W, (i / W) | 0]), [[37, 13]]);
  assert.deepEqual([m.pointDehors % W, (m.pointDehors / W) | 0], [45, 13]);
  assert.equal(appels(false, 10).m.pointDehors, -1, 'sans l\'option, aucun point dehors');
  // deux Appels de chemin au plus : les deux points de passage d'abord
  assert.deepEqual(appels(true, 10).a, [[27, 12], [37, 13]]);
  // le premier point atteint : le dernier point de passage, puis le point dehors
  assert.deepEqual(appels(true, 30).a, [[37, 13], [45, 13]]);
  assert.deepEqual(appels(false, 30).a, [[37, 13]], 'sans l\'option');
  // le dernier point à moins de 4 cellules du corps : le point dehors seul ; puis lui aussi trop près : rien
  assert.deepEqual(appels(true, 34).a, [[45, 13]]);
  assert.deepEqual(appels(false, 34).a, []);
  assert.deepEqual(appels(true, 42).a, [], 'le point dehors à moins de 4 cellules du corps');
});

// ---------------------------------------------------------------- lot L2, tâche 4 (décision 115 a ; J3-81 b)

// 115 (a) : l'option dehors est un morceau adopté ; la politique prend garde et dehors par défaut, et l'outil ne les porte
// plus à sa place (tools/verif-dedale.mjs : VARIANTES.complet sans options, essai verif-dedale (3)). Le Scripté de l'outil
// (creerScripteLieu, sans option) joue donc garde et dehors ; les autres morceaux de la marche économe restent faux.
// Mutations qui doivent le faire échouer : un défaut remis à faux (garde ou dehors).
test('politique-dedale (15) : décision 115 (a) — garde et dehors vrais par défaut, dans la mémoire comme dans le Scripté de l\'outil ; remplir, sansGrandir, traine, sansDeplacer, autoCoupe faux ; parade vraie', () => {
  const m = creerMemoireDedale();
  assert.deepEqual({ garde: m.garde, dehors: m.dehors, remplir: m.remplir, sansGrandir: m.sansGrandir, traine: m.traine, sansDeplacer: m.sansDeplacer, autoCoupe: m.autoCoupe, parade: m.parade },
    { garde: true, dehors: true, remplir: false, sansGrandir: false, traine: false, sansDeplacer: false, autoCoupe: false, parade: true });
  const A = creerScripteLieu('dedale');
  assert.deepEqual([A.memoire.garde, A.memoire.dehors], [true, true], 'le Scripté sans option');
  const B = creerScripteLieu('dedale', { garde: false, dehors: false });
  assert.deepEqual([B.memoire.garde, B.memoire.dehors], [false, false], 'les deux morceaux se retirent un à un');
});

// J3-81 (b) (partie 4 § 8.1, partie 5 § 5.2) : le Scripté déclare LU, les champs de la trame qu'il lit, avec leurs colonnes.
// Chaque entrée : champ (numéro de trame-format.js), nom (la clé de la vue du lecteur), colonnes (noms exportés par
// lecteur-trame.js, rangés). La table est figée. L'essai donnees-lus (tests/donnees-lus.test.mjs) confronte LU à la trame
// et aux grandeurs affichées. Mutations : une entrée ôtée (tableauBord), un champ faux.
test('politique-dedale (16) : J3-81 (b) — LU, les champs lus par le Scripté du Dédale (entête, proprio, gisements, épingles, jetons, cœurs, structures, tableau de bord, pioche), figé', () => {
  assert.ok(Array.isArray(PD.LU) && Object.isFrozen(PD.LU), 'LU exporté, figé');
  assert.deepEqual(PD.LU.map(l => [l.champ, l.nom]), [[1, 'entete'], [3, 'proprio'], [7, 'gisements'], [9, 'epingles'], [10, 'jetons'], [11, 'coeurs'], [15, 'structures'], [29, 'tableauBord'], [30, 'pioche']]);
  for (const l of PD.LU) { assert.ok(Object.isFrozen(l), l.nom); assert.ok(Array.isArray(l.colonnes), l.nom); }
  assert.deepEqual(PD.LU.find(l => l.nom === 'tableauBord').colonnes, ['TB_CURIOSITE', 'TB_PHI_COEUR']);
  assert.deepEqual(PD.LU.find(l => l.nom === 'coeurs').colonnes, ['CO_X', 'CO_Y', 'CO_TRESOR', 'CO_PLAFOND']);
});

// ---------------------------------------------------------------- lot L2-5, après contre-épreuve (D1 de contre-l2-5.md)

// 118 (b), D1 de contre-l2-5.md : l'impasse du Scripté. Pendant la marche, le corps du cœur peut se couper du front (graine 9
// par gestes, bruit 12 : au tic 4 119, un corps de 87 cellules se délie en avant ; le cœur reste dans un morceau arrière
// sans gisement). Le Scripté lisait l'avance de tout le corps (le morceau délié a passé tous les points de passage) : plus
// aucun Appel de chemin, et le cœur, poussé vers la tête de son morceau puis ramené d'un pas par la faim, oscillait 2 460
// tics (41 cycles) jusqu'à la fin datée. Le raccord : pendant la marche (un deplacerCoeur fait), quand la cellule la plus
// avancée du corps est en avant de la plus avancée reliée au cœur, un Appel d'étendue sur la cellule du chemin entre les deux
// la plus loin du corps (distance d'écran), à 4 cellules au moins du corps (décision 42) et à portée ; rien avant la marche,
// ni sous sansDeplacer ni sous autoCoupe (le corps y est coupé exprès), ni si l'écart est trop étroit.
// Le couloir de (4) : le chemin suit la rangée 12 jusqu'en (22, 12), puis la diagonale jusqu'en (33, 1). Le morceau du
// cœur : BLOB et la rangée 12 de x 3 à 10 ; le morceau délié : la diagonale de (26, 8) à (33, 1).
// Mutations qui doivent le faire échouer : le raccord ôté ; le raccord avant la marche ; le raccord à moins de 4 cellules du
// corps. (Sous sansDeplacer et autoCoupe, la marche ne commence jamais : la garde de la marche les couvre.)
const DELIE = Array.from({ length: 8 }, (_, k) => [26 + k, 8 - k]);
function raccords(m, d) {
  const s = decider(m, d), L = m.longueur, a = L[12 * W + d.corpsCoeurTete];
  const front = Math.min(...d.corps.map(([x, y]) => L[y * W + x]));
  return seuls(s, 'appeler').filter(c => { const l = L[c.y * W + c.x]; return l > front && l < a && m.chemin.includes(c.y * W + c.x); });
}
test('politique-dedale (17) : D1 de contre-l2-5.md — pendant la marche, le corps du cœur coupé du front : un Appel d\'étendue sur la cellule du chemin entre les deux la plus loin du corps, à 4 cellules au moins ; rien avant la marche, sous sansDeplacer ni autoCoupe, ni dans un écart étroit', () => {
  const coupe = [...BLOB, ...rangee(3, 10), ...DELIE];
  const m = memoireCouloir();
  assert.deepEqual(seuls(decider(m, { tic: 1799, corps: CORPS16 }), 'deplacerCoeur'), [deplacer(16, 12)], 'la marche commence');
  const r = raccords(m, { tic: 1859, corps: coupe, corpsCoeurTete: 10 });
  assert.equal(r.length, 1, 'un Appel de raccord');
  assert.equal(r[0].typeAppel, 'etendue');
  // la cellule du chemin entre les deux morceaux la plus loin du corps, à 4 cellules au moins (20 cinquièmes)
  const v = lecteur.lire(fabriquerTrame({ W, H, tic: 1859, proprio: proprio(coupe), coeurs: [{ x: 5, y: 12 }], jetons: { libres: 3 } }));
  const dist = distancesCorps(v, new Int32Array(N)), L = m.longueur, i = r[0].y * W + r[0].x;
  assert.ok(dist[i] >= 20, `à 4 cellules au moins du corps (${dist[i]})`);
  const entre = m.chemin.filter(j => L[j] > 0 && L[j] < L[12 * W + 10]);
  assert.ok(entre.every(j => dist[j] <= dist[i]), 'la plus loin du corps');
  // avant la marche : rien
  assert.deepEqual(raccords(memoireCouloir(), { tic: 1739, corps: coupe, corpsCoeurTete: 10 }), [], 'avant la marche');
  // sansDeplacer, autoCoupe : rien
  for (const o of [{ sansDeplacer: true }, { autoCoupe: true }]) {
    const k = memoireCouloir(o);
    decider(k, { tic: 1799, corps: CORPS16 });
    assert.deepEqual(raccords(k, { tic: 1859, corps: coupe, corpsCoeurTete: 10 }), [], JSON.stringify(o));
  }
  // un écart étroit (le morceau du cœur jusqu'en x 20, le morceau délié dès (23, 11)) : aucune cellule entre les deux à
  // 4 cellules du corps, rien (décision 42)
  const etroit = memoireCouloir();
  decider(etroit, { tic: 1799, corps: CORPS16 });
  assert.deepEqual(raccords(etroit, { tic: 1859, corps: [...BLOB, ...rangee(3, 20), ...Array.from({ length: 11 }, (_, k) => [23 + k, 11 - k])], corpsCoeurTete: 20 }), [], 'écart étroit');
  // le corps d'un seul tenant (la rangée 12 jusqu'en x 22, puis toute la diagonale) : aucun raccord
  const entier = memoireCouloir();
  decider(entier, { tic: 1799, corps: CORPS16 });
  assert.deepEqual(raccords(entier, { tic: 1859, corps: [...BLOB, ...rangee(3, 22), ...Array.from({ length: 11 }, (_, k) => [23 + k, 11 - k])], corpsCoeurTete: 22 }), [], 'un seul tenant');
});

// (Lot P1 du J3, décision 123 a ; n1 de la seconde contre-épreuve du lot L2-5, contre-l2-5-b.md § 4) Le raccord est Appelé
// en tête des Appels d'étendue (`voulus.unshift`). L'ordre compte quand un point de passage reste en avant du front
// coupé : le morceau délié court, de (26, 8) à (28, 6), laisse le dernier point (33, 1) à 5 pas du front (35 cinquièmes,
// Appelé ; (30, 4), à 14, ne l'est pas). Avec un seul jeton libre, c'est le raccord qui part, pas (33, 1) ; avec trois,
// le raccord part le premier. Mutation qui doit le faire échouer : Y3 (`push` au lieu de `unshift`, mutations-p1.mjs).
const DELIE_COURT = [[26, 8], [27, 7], [28, 6]];
test('politique-dedale (18) : n1 de contre-l2-5-b.md — le raccord en tête : avec un jeton libre, il part avant le point de passage resté en avant du front ; avec trois, il part le premier', () => {
  const coupe = [...BLOB, ...rangee(3, 10), ...DELIE_COURT];
  for (const [libres, attendu] of [[1, 1], [3, 2]]) {
    const m = memoireCouloir();
    assert.deepEqual(seuls(decider(m, { tic: 1799, corps: CORPS16 }), 'deplacerCoeur'), [deplacer(16, 12)], 'la marche commence');
    const s = seuls(decider(m, { tic: 1859, corps: coupe, jetons: { libres } }), 'appeler'), L = m.longueur;
    const front = Math.min(...coupe.map(([x, y]) => L[y * W + x])), a = L[12 * W + 10];
    const estRaccord = c => { const l = L[c.y * W + c.x]; return l > front && l < a && m.chemin.includes(c.y * W + c.x); };
    assert.equal(s.length, attendu, `${libres} jeton(s) libre(s) : ${JSON.stringify(s)}`);
    assert.ok(estRaccord(s[0]), `${libres} jeton(s) : le premier Appel est le raccord (${JSON.stringify(s[0])})`);
    if (libres === 3) assert.deepEqual([s[1].x, s[1].y], [33, 1], 'puis le point de passage (33, 1)');
    else assert.ok(!s.some(c => c.x === 33 && c.y === 1), 'un jeton : le point (33, 1) attend');
  }
});

// (Lot P1, 123 a ; n2 de contre-l2-5-b.md) La garde de portée du raccord (`distances[i] < PORTEE_APPEL`). Le couloir ne
// met aucune cellule à 55 cellules du corps : les distances sont celles du jeu (distancesCorps), sauf les cellules du
// chemin dans l'écart, posées à PORTEE_APPEL (hors de portée) : aucun raccord ; une seule à PORTEE_APPEL − 5 : le raccord
// est celle-là. Mutation qui doit le faire échouer : Y4 (la garde ôtée, mutations-p1.mjs).
test('politique-dedale (19) : n2 de contre-l2-5-b.md — une cellule de l\'écart hors de portée (PORTEE_APPEL) n\'est pas le raccord ; à portée, elle l\'est', () => {
  const coupe = [...BLOB, ...rangee(3, 10), ...DELIE];
  const deciderAvec = (m, poser) => {
    const vue = lecteur.lire(fabriquerTrame({ W, H, tic: 1859, proprio: proprio(coupe), coeurs: [{ x: 5, y: 12 }], jetons: { libres: 3 } }));
    const distances = distancesCorps(vue, new Int32Array(N)), sortie = [];
    poser(distances);
    PD.politiqueDedale(vue, distances, sortie, m);
    return seuls(sortie.map(c => ({ ...c })), 'appeler');
  };
  const preparer = () => { const m = memoireCouloir(); decider(m, { tic: 1799, corps: CORPS16 }); return m; };
  const m0 = preparer(), L = m0.longueur, front = Math.min(...coupe.map(([x, y]) => L[y * W + x])), a = L[12 * W + 10];
  const ecart = m0.chemin.filter(j => L[j] > front && L[j] < a);
  assert.ok(ecart.length >= 3, `des cellules du chemin dans l'écart (${ecart.length})`);
  const dansEcart = c => ecart.includes(c.y * W + c.x);
  // toutes hors de portée : aucun raccord
  const hors = deciderAvec(preparer(), d => { for (const j of ecart) d[j] = PD.PORTEE_APPEL; });
  assert.deepEqual(hors.filter(dansEcart), [], `hors de portée : aucun raccord (${JSON.stringify(hors)})`);
  // une seule à portée (PORTEE_APPEL − 5), la plus loin du corps parmi celles à portée : le raccord
  const k = ecart[ecart.length >> 1];
  const une = deciderAvec(preparer(), d => { for (const j of ecart) d[j] = j === k ? PD.PORTEE_APPEL - 5 : PD.PORTEE_APPEL; });
  assert.deepEqual(une.filter(dansEcart).map(c => c.y * W + c.x), [k], `à portée : le raccord est la cellule ${k}`);
});

// (Tâche S1-2a1, D1 de contre-s1-2a1.md ; S1-17) Au Dédale, sous le service « max », l'Appel vers G3 s'éteint dès qu'une cellule du corps
// en tient le centre ; un nouvel Appel y serait refusé « déjà là » (décision 154 f, commandes.js), alors que « tenu » demande 8 cellules.
// Entre les deux, le Scripté reposait le même Appel à chaque pouls : onze fois de suite à la graine 8 sous l'option route. Il ne le pose
// plus ; il le pose toujours quand la cellule du centre est à un morceau délié, que la commande ne compte pas pour le corps (155 f).
test('politique-dedale (20) : D1 de contre-s1-2a1.md — G3 révélé, non tenu : Appelé quand son centre est libre ou à un morceau délié, jamais quand le corps du cœur y est déjà', () => {
  const g3 = (tenu = 0) => ({ gisements: [{ numero: PD.G3, x: 12, y: 12, reste: 500, initial: 500, tenu, rayon: 2 }] }), versG3 = s => seuls(s, 'appeler').filter(c => c.typeAppel === 'gisement');
  const appel = [{ type: 'appeler', x: 12, y: 12, typeAppel: 'gisement' }];
  assert.deepEqual(versG3(decider(memoireCouloir(), { tic: 59, corps: [...BLOB, ...rangee(3, 7)], ...g3() })), appel, 'centre libre');
  assert.deepEqual(versG3(decider(memoireCouloir(), { tic: 59, corps: [...BLOB, ...rangee(3, 11)], ...g3() })), appel, 'le corps au bord du flocon, le centre libre');
  assert.deepEqual(versG3(decider(memoireCouloir(), { tic: 59, corps: [...BLOB, ...rangee(3, 12)], ...g3() })), [], 'le corps sur le centre, 3 cellules sur 8 : l\'Appel serait refusé');
  assert.deepEqual(versG3(decider(memoireCouloir(), { tic: 59, corps: [...BLOB, ...rangee(3, 7), ...rangee(11, 13)], ...g3() })), appel, 'le centre à un morceau délié');
  assert.deepEqual(versG3(decider(memoireCouloir(), { tic: 59, corps: [...BLOB, ...rangee(3, 7)], ...g3(1) })), [], 'tenu');
});
