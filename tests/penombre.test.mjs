// Cahier du jalon 1, § 4.4 et § 7.4, tâche 3 : la pénombre et les taches floues. revele[o][i] devient vrai pour toujours
// quand une cellule de o naît à distance ≤ 60 de i (12 cellules ; distance du § 0 : pas de 5·f ou 7·f, seuls les murs
// arrêtent, un pas en diagonale est fermé par un mur de coin) ; un gisement est révélé dès qu'une de ses cellules l'est
// (gisementRevele {gisement, org}, une fois) ; un gisement se montre en tache, fonction pure ; la note des pointes ne
// compte la prime de gisement que pour un gisement révélé.
import test from 'node:test';
import assert from 'node:assert/strict';
import { creerMonde, avancer, instantane, restaurer } from '../src/logique/monde.js';
import { installerRegles } from '../src/logique/regles.js';
import { creerCorps, naitre } from '../src/logique/corps.js';
import { poserGisement, tache, gisementRevele } from '../src/logique/sol.js';
import { creerDistances, LOIN } from '../src/logique/distances.js';
import { semer, sceneReference } from '../src/logique/scenes.js';
import { couperSegment } from '../src/logique/coupe.js';
import { reference } from './aides.mjs';

const L = 60, H = 44;
/** Maille de 60 × 44 : un mur vertical plein en x = 40 (y 1 à 30), un escalier de murs qui se touchent par les coins
 * (x + y = 40, de x = 6 à 32), deux organismes. */
function maille(bruitLongueur) {
  const monde = creerMonde({ largeur: L, hauteur: H, graine: 3, bruitLongueur });
  installerRegles(monde, { structures: false });
  for (let y = 1; y <= 30; y++) monde.mur[y * L + 40] = 1;
  for (let x = 6; x <= 32; x++) monde.mur[(40 - x) * L + x] = 1;
  const a = creerCorps(monde, { nom: 'un', joueur: true }), b = creerCorps(monde, { nom: 'deux' });
  return { monde, a, b };
}
/** Distances du § 0 depuis `sources` (murs seuls), par le calculateur indépendant de distances.js. */
function distances(monde, sources) {
  const calc = creerDistances(monde.L, monde.H), dist = calc.dist;
  calc.calculer(monde.mur, sources, sources.length, 60, monde.bruitLongueur > 0 ? monde.facteurLongueur : null);
  return dist;
}
const revelees = org => { let s = 0; for (let i = 0; i < org.revele.length; i++) s += org.revele[i]; return s; };

test('pénombre : une naissance tamponne exactement les cellules à distance ≤ 60 (b = 0 et b = 0,15), une seconde fait l\'union', () => {
  for (const b of [0, 0.15]) {
    const { monde, a } = maille(b);
    assert.ok(a.revele instanceof Uint8Array && a.revele.length === monde.N, 'revele : un Uint8 par cellule et par organisme');
    assert.equal(revelees(a), 0, 'rien n\'est révélé avant la première naissance');
    const i1 = 20 * L + 30;
    assert.ok(naitre(monde, a, i1, 1));
    const d1 = distances(monde, [i1]);
    let n = 0;
    for (let j = 0; j < monde.N; j++) {
      const attendu = d1[j] <= 60 ? 1 : 0; n += attendu;
      if (a.revele[j] !== attendu) assert.fail(`b = ${b}, cellule (${j % L}, ${(j / L) | 0}) : revele ${a.revele[j]}, distance ${d1[j]}`);
    }
    assert.ok(n > 300, `${n} cellules révélées`);
    // le mur plein en x = 40 cache ce qui est derrière (à 7 cellules à vol d'oiseau) ; la cellule née est révélée
    assert.equal(a.revele[20 * L + 37], 1); assert.equal(a.revele[20 * L + 41], 0); assert.equal(a.revele[i1], 1);
    // une seconde naissance, près de l'escalier : l'union des deux boules, rien de plus
    const i2 = 22 * L + 15;
    assert.ok(naitre(monde, a, i2, 1));
    const d2 = distances(monde, [i2]);
    for (let j = 0; j < monde.N; j++) {
      const attendu = (d1[j] <= 60) | (d2[j] <= 60);
      if (a.revele[j] !== attendu) assert.fail(`b = ${b}, seconde naissance, cellule (${j % L}, ${(j / L) | 0})`);
    }
    // l'escalier (murs qui se touchent par les coins) ferme les pas en diagonale : de l'autre côté (x + y > 40), des
    // cellules à 5 cellules au plus de la seconde naissance restent cachées, faute d'un chemin de 60 au plus
    const cachees = [];
    for (let y = 17; y <= 27; y++) for (let x = 10; x <= 20; x++) {
      const j = y * L + x;
      if (x + y > 40 && !monde.mur[j] && d1[j] > 60 && d2[j] > 60) { cachees.push(j); assert.equal(a.revele[j], 0); }
    }
    assert.ok(cachees.length >= 3, `b = ${b} : ${cachees.length} cellules cachées par l'escalier`);
  }
});

test('pénombre : un mur cache ce qu\'il y a derrière lui, une cellule étrangère ne cache rien ; chaque organisme a la sienne', () => {
  const { monde, a, b } = maille(0);
  // une rangée de cellules de l'autre organisme entre la naissance et la cellule visée : elle ne cache rien
  for (let y = 8; y <= 14; y++) assert.ok(naitre(monde, b, y * L + 47, 1));
  const avantB = b.revele.slice();
  assert.ok(naitre(monde, a, 11 * L + 44, 1));
  assert.equal(a.revele[11 * L + 52], 1, 'derrière les cellules étrangères, à 8 cellules : révélée');
  assert.equal(a.revele[11 * L + 47], 1, 'une cellule étrangère est révélée elle-même');
  // le mur x = 40 (y 1 à 30) : à 6 cellules de l'autre côté, il faudrait le contourner par y = 31 (plus de 60)
  assert.equal(a.revele[11 * L + 38], 0, 'derrière le mur : cachée');
  assert.deepEqual(b.revele, avantB, 'la naissance d\'une cellule de « un » ne révèle rien à « deux »');
});

test('pénombre : revele ne redevient jamais faux (morts, coupe, reprise d\'un instantané)', () => {
  // la partie de référence et son joueur scripté (le corps s'étend vers le haut et la gauche du départ)
  const s0 = reference({ graine: 7, bruitLongueur: 0.15 }), { monde, org } = s0;
  let avant = org.revele.slice(), coupees = 0;
  for (let t = 0; t < 900; t++) {
    if (t === 600) { const n0 = org.n; couperSegment(monde, org, 48, 26, 48, 44); coupees = n0 - org.n; }
    s0.joueur.tic(); avancer(monde);
    if (t % 10 !== 9) continue;
    for (let i = 0; i < monde.N; i++) if (avant[i] > org.revele[i]) assert.fail(`tic ${monde.tic} : la cellule ${i} n'est plus révélée`);
    avant = org.revele.slice();
  }
  assert.ok(coupees > 0, 'la coupe a tué des cellules');
  assert.ok(revelees(org) > 900, `${revelees(org)} cellules révélées`);
  // reprise : la même pénombre, et elle continue de croître de même
  const s = JSON.parse(JSON.stringify(instantane(monde)));
  const r = sceneReference({ graine: 7, bruitLongueur: 0.15 }); restaurer(r.monde, s);
  assert.deepEqual(r.monde.organismes[1].revele, org.revele);
  for (let t = 0; t < 100; t++) { avancer(monde); avancer(r.monde); }
  assert.deepEqual(r.monde.organismes[1].revele, org.revele);
});

test('gisementRevele : publié une fois par gisement et par organisme, dès qu\'une cellule du gisement est révélée (dès la pose des cellules de départ)', () => {
  const monde = creerMonde({ largeur: 70, hauteur: 40, graine: 2 });
  installerRegles(monde, { structures: false });
  const g1 = poserGisement(monde, { k: 0, x: 18, y: 20, rayon: 2, quantite: 30 });   // touché par la boule de départ de « un »
  const g2 = poserGisement(monde, { k: 0, x: 35, y: 20, rayon: 2, quantite: 30 });   // à 21 cellules : caché au départ
  const g3 = poserGisement(monde, { k: 0, x: 60, y: 20, rayon: 3, quantite: 30 });   // près de « deux »
  const a = creerCorps(monde, { nom: 'un', joueur: true }), b = creerCorps(monde, { nom: 'deux' });
  semer(monde, a, 10, 20, 1); semer(monde, b, 52, 20, 1);
  const reveles = () => monde.evenements.filter(e => e.type === 'gisementRevele').map(({ tic, gisement, org }) => [tic, gisement, org]);
  assert.deepEqual(reveles(), [[0, g1, 1], [0, g3, 2]], 'au chargement, chaque organisme voit ce qui est à 12 cellules de ses cellules de départ');
  assert.equal(gisementRevele(monde, g1, a), true); assert.equal(gisementRevele(monde, g2, a), false);
  assert.equal(gisementRevele(monde, g1, b), false); assert.equal(gisementRevele(monde, g3, b), true);
  // une naissance près de g2 le révèle (une seule fois, même si d'autres cellules du gisement se révèlent ensuite)
  monde.tic = 5; assert.ok(naitre(monde, a, 20 * 70 + 24, 1)); assert.ok(naitre(monde, a, 20 * 70 + 26, 1));
  assert.deepEqual(reveles().slice(2), [[5, g2, 1]]);
  assert.equal(gisementRevele(monde, g2, a), true);
  // un gisement posé plus tard sur des cellules déjà révélées est révélé à sa pose
  const g4 = poserGisement(monde, { k: 0, x: 12, y: 24, rayon: 1, quantite: 10 });
  assert.deepEqual(reveles().slice(3), [[5, g4, 1]]);
  assert.equal(gisementRevele(monde, g4, b), false);
  // l'état est déclaré : il survit à un instantané
  const s = JSON.parse(JSON.stringify(instantane(monde)));
  const r = creerMonde({ largeur: 70, hauteur: 40, graine: 2 }); installerRegles(r, { structures: false });
  creerCorps(r, { nom: 'un', joueur: true }); creerCorps(r, { nom: 'deux' });
  restaurer(r, s);
  for (const g of [g1, g2, g3, g4]) for (const o of [1, 2]) assert.equal(gisementRevele(r, g, r.organismes[o]), gisementRevele(monde, g, monde.organismes[o]));
});

test('tache : un disque de rayon r + 6 qui contient le gisement, décalé d\'un des 113 vecteurs, de la classe de sa matière de départ ; la même après restauration', () => {
  // les 113 vecteurs (dx² + dy² ≤ 36) rangés par (dy, dx) : le rang tiré de la graine donne le décalage
  for (let graine = 1; graine <= 20; graine++) {
    const monde = creerMonde({ largeur: 80, hauteur: 60, graine });
    installerRegles(monde, { structures: false });
    const quantites = [4, 10, 40, 49.99, 50, 120];
    const gs = quantites.map((q, n) => poserGisement(monde, { k: 0, x: 8 + 12 * n, y: 5 + 9 * n, rayon: n % 4, quantite: q }));
    creerCorps(monde, { nom: 'un', joueur: true });
    for (const g of gs) {
      const f = monde.etat.gisements[g], t = tache(monde, g, {});
      assert.equal(t.rayon, f.rayon + 6);
      const dx = t.cx - f.x, dy = t.cy - f.y;
      assert.ok(Number.isInteger(dx) && Number.isInteger(dy) && dx * dx + dy * dy <= 36, `décalage (${dx}, ${dy})`);
      for (let i = 0; i < monde.N; i++) {
        if (monde.gisement[i] !== g) continue;
        const ex = i % 80 - t.cx, ey = ((i / 80) | 0) - t.cy;
        assert.ok(ex * ex + ey * ey <= t.rayon * t.rayon, `graine ${graine}, gisement ${g} : la cellule ${i} hors de sa tache`);
      }
      assert.equal(t.classe, f.initial < 200 ? 0 : f.initial < 1000 ? 1 : 2);
      // une fonction pure : deux appels, le même résultat ; la sortie donnée est remplie et rendue
      const o = {}; assert.equal(tache(monde, g, o), o); assert.deepEqual(o, t);
    }
    // la même tache après restauration (une fonction de l'état déclaré seul)
    const s = JSON.parse(JSON.stringify(instantane(monde)));
    const r = creerMonde({ largeur: 80, hauteur: 60, graine }); installerRegles(r, { structures: false }); creerCorps(r, { nom: 'un', joueur: true });
    restaurer(r, s);
    for (const g of gs) assert.deepEqual(tache(r, g, {}), tache(monde, g, {}), `graine ${graine}, gisement ${g}`);
  }
  // le décalage suit le rang hache(numéro dans le lieu, graine) mod 113 dans la liste rangée par (dy, dx)
  const vecteurs = [];
  for (let dy = -6; dy <= 6; dy++) for (let dx = -6; dx <= 6; dx++) if (dx * dx + dy * dy <= 36) vecteurs.push([dx, dy]);
  assert.equal(vecteurs.length, 113);
  const monde = creerMonde({ largeur: 80, hauteur: 60, graine: 11 }); installerRegles(monde, { structures: false });
  const g = poserGisement(monde, { k: 0, x: 40, y: 30, rayon: 3, quantite: 300 }), t = tache(monde, g, {});
  const rangs = vecteurs.map(([dx, dy], r) => (dx === t.cx - 40 && dy === t.cy - 30 ? r : -1)).filter(r => r >= 0);
  assert.equal(rangs.length, 1);
  // classes : 29 cellules × 300 = 8 700, riche ; un gisement de matière 199 est petit, 200 moyen, 1 000 riche
  assert.equal(t.classe, 2);
  for (const [q, classe] of [[199, 0], [200, 1], [999, 1], [1000, 2]]) {
    const n = poserGisement(monde, { k: 0, x: 10, y: 10, rayon: 0, quantite: q });
    assert.equal(tache(monde, n, {}).classe, classe, `matière ${q}`);
  }
  assert.throws(() => tache(monde, 0, {}), RangeError); assert.throws(() => tache(monde, 99, {}), RangeError);
});

test('note des pointes : la prime de gisement (3) ne vaut que pour une voisine dans un gisement révélé non vide', () => {
  const faire = (revele) => {
    const monde = creerMonde({ largeur: 30, hauteur: 20, graine: 4 });
    installerRegles(monde, { structures: false });
    // une cellule enfermée dans les murs, sauf une voisine (à l'est) posée sur un gisement
    for (let y = 8; y <= 12; y++) for (let x = 8; x <= 12; x++) monde.mur[y * 30 + x] = 1;
    monde.mur[10 * 30 + 10] = 0; monde.mur[10 * 30 + 11] = 0;
    const g = poserGisement(monde, { k: 0, x: 11, y: 10, rayon: 0, quantite: 20, odorat: 0 });
    const a = creerCorps(monde, { nom: 'un', joueur: true });
    assert.ok(naitre(monde, a, 10 * 30 + 10, 1));
    assert.equal(gisementRevele(monde, g, a), true);
    // (l'organisme ne peut pas voir ce gisement sans l'avoir révélé : on efface l'état révélé pour essayer la règle)
    if (!revele) monde.etat.gisementsReveles[g] = 0;
    for (let t = 0; t < 4; t++) avancer(monde);
    assert.equal(monde.front[10 * 30 + 10], 1, 'la cellule est une pointe');
    return monde.score[10 * 30 + 10];
  };
  const avec = faire(true), sans = faire(false);
  assert.ok(Math.abs(avec - sans - 3) < 1e-12, `prime ${avec - sans}`);
});
