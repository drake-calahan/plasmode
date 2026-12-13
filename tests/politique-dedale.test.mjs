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

// ---------------------------------------------------------------- (8) partie réelle

test('politique-dedale (8) : graine 1, 1 900 tics — décisions au tic 0 et aux fins de pouls ; ni Poussée ni regler ; le premier deplacerCoeur au plus tard à 1 799 ; sansDeplacer : aucun ; autoCoupe : une coupe à 1 799 ; le Scripté est connu de l\'outil', () => {
  assert.ok(SCRIPTES.includes('dedale'));
  const types = r => r.scripte.decisions.flatMap(d => d.commandes.map(c => c.type));
  const c = jouerScripte('dedale', { graine: 1, duree: 1900, source: lieuDedale() });
  for (const d of c.scripte.decisions) assert.ok(d.tic === 0 || d.tic % 60 === 59, `tic ${d.tic}`);
  assert.ok(!types(c).some(t => t === 'pousser' || t === 'regler'), JSON.stringify(types(c)));
  const premier = c.scripte.decisions.find(d => d.commandes.some(k => k.type === 'deplacerCoeur'));
  assert.ok(premier && premier.tic <= 1799, JSON.stringify(premier));
  const s = jouerScripte('dedale', { graine: 1, duree: 1900, source: lieuDedale(), options: { sansDeplacer: true } });
  assert.equal(s.scripte.memoire.sansDeplacer, true);
  assert.ok(!types(s).includes('deplacerCoeur'));
  const a = jouerScripte('dedale', { graine: 1, duree: 1900, source: lieuDedale(), options: { autoCoupe: true } });
  const coupes = a.scripte.decisions.filter(d => d.commandes.some(k => k.type === 'couper'));
  assert.deepEqual(coupes.map(d => d.tic), [1799]);
  assert.ok(!types(a).includes('deplacerCoeur'));
});
