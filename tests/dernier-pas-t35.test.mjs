// J3, lot T3-5, décision 261 (a) : le dernier pas. Un cœur envoyé dehors s'arrêtait à un pas de la sortie du dédale et y attendait son corps jusqu'à la fin, une cellule de ce corps déjà dehors à côté de lui : elle n'était
// pas plus près de l'endroit demandé que la sienne. 17 des 18 parties perdues par les automates finissaient ainsi (docs/v2/s1/lot-t3-5.md, § 7). Une cellule de son corps dehors est maintenant à prendre avant tout.
// Partout ailleurs, la règle de T3-1 est inchangée, et un essai la vérifie : il va à la cellule de son corps la plus proche de l'endroit demandé, et n'attend que s'il y est.
// Mutations qui doivent faire échouer ces essais : tools/sondes/mutations-t35.mjs (série D).
import test from 'node:test';
import assert from 'node:assert/strict';
import { creerMonde } from '../src/logique/monde.js';
import { installerRegles } from '../src/logique/regles.js';
import { creerCorps, naitre } from '../src/logique/corps.js';
import * as COEUR from '../src/logique/coeur.js';
import { mondeDe } from '../src/jeu/partie.js';
import { jouerScripte, lireLieu } from '../tools/automates/scriptes.mjs';
import { avant263 } from '../tools/moteurs/lieux-s1.js';

/** Un monde dessiné par ses lignes : « # » un mur, « . » le sol, « o » le corps, « C » son premier cœur, « D » une cellule de plus à lire, « r » une rivale que tu vois. Dehors : x > `bord`, si l'objectif est d'en sortir ; `bord` null, un lieu sans sortie ; `type`, un autre objectif sur la même zone. */
function dessiner(lignes, bord, type = 'sortie') {
  const W = lignes[0].length, H = lignes.length, monde = creerMonde({ largeur: W, hauteur: H, graine: 1, nutriments: 2, notions: ['appel', 'deplacerCoeur'] });
  installerRegles(monde, { structures: false }); monde.etat.acte = 2; const L = monde.L, org = creerCorps(monde, { nom: 'joueur', joueur: true, surcharges: { gExploratrice: 0 } }); let c = -1, d = -1;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (lignes[y][x] === '#') monde.mur[y * L + x] = 1;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if ('oCD'.includes(lignes[y][x])) { const i = y * L + x; naitre(monde, org, i, 1); if (lignes[y][x] === 'C') c = i; if (lignes[y][x] === 'D') d = i; }
  if (lignes.some(l => l.includes('r'))) { const rivale = creerCorps(monde, { nom: 'rivale', surcharges: { gExploratrice: 0 } }); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (lignes[y][x] === 'r') naitre(monde, rivale, y * L + x, 1); }
  COEUR.placerCoeur(monde, org, c); org.revele.fill(1); if (bord !== null) monde.etat.lieu = { objectif: { type, zone: { cx: bord - 1000, cy: 2, rayon: 1000.4 } } };
  return { monde, org, L, c, d, H: org.etat.coeurs[0], ou: i => [i % L, (i - i % L) / L], de: (x, y) => y * L + x };
}
/** La cellule où va son cœur envoyé en (x, y), depuis la cellule `c`. */
const but = (m, x, y, c = m.c) => { const b = COEUR.butDuCoeur(m.monde, m.org, c, m.de(x, y)); return b < 0 ? null : m.ou(b); };
/** Les pas de la règle seule : ni faim ni mort ne s'en mêlent. */
function pas(m, x, y, n) { const D = m.H.deplacement, v = []; D.actif = 1; D.x = x; D.y = y; m.org.P.faimCoeur = -1e9; for (let k = 0; k < n; k++) { m.H.tresor[0] = 100; m.monde.tic = 9 + 10 * k; COEUR.composerCorps(m.monde); COEUR.avancerDeplacements(m.monde); v.push(m.ou(m.H.cellule)); } return v; }

// le premier dessin est ce que la partie 4682 montrait : le cœur à un cheveu de la ligne, une cellule dehors en bas à côté, et l'endroit demandé aussi loin de l'une que de l'autre
test('261 (a) : à un pas de la sortie, une cellule de son corps dehors, aussi loin que lui de l\'endroit demandé, ou plus loin : il y va, d\'un pas ; avant, il attendait', () => {
  const m = dessiner(['############', '#.#........#', '#ooC.......#', '#...o......#', '#..........#', '############'], 3); assert.deepEqual(but(m, 7, 1), [4, 3]); assert.deepEqual(pas(m, 7, 1, 1), [[4, 3]]);
  const n = dessiner(['#########', '#.......#', '#.......#', '#ooC....#', '#...o...#', '#########'], 3); assert.deepEqual(but(n, 5, 1), [4, 4], 'plus loin d\'un pas'); assert.deepEqual(pas(n, 5, 1, 1), [[4, 4]]);
});
test('261 (a) : de plusieurs cellules dehors, la plus proche de lui par son corps ; à égalité, la première ; une part coupée de lui ne compte pas', () => {
  const m = dessiner(['##########', '#oooooo..#', '#o.......#', '#Cooo....#', '#........#', '##########'], 3); assert.deepEqual(but(m, 8, 1), [4, 3]);
  const n = dessiner(['##########', '#...oo...#', '#ooC.....#', '#...oo...#', '##########'], 3); assert.deepEqual(but(n, 8, 3), [4, 1]);
  const p = dessiner(['##########', '#ooC.oo..#', '#........#', '##########'], 3); assert.deepEqual(but(p, 8, 1), [3, 1]);
});
test('261 (a) : l\'endroit demandé dedans, un lieu sans sortie, ou un autre cœur que le premier : comme avant, la cellule la plus proche, et il attend s\'il y est', () => {
  const E = ['##########', '#........#', '#ooC.....#', '#...o....#', '##########']; assert.deepEqual(but(dessiner(E, null), 7, 1), [4, 3], 'plus proche d\'un pas'); assert.deepEqual(but(dessiner(E, null), 5, 1), [3, 2], 'aussi loin : il attend'); assert.deepEqual(but(dessiner(E, 3), 5, 1), [4, 3]);
  assert.deepEqual(but(dessiner(E, 3), 3, 1), [3, 2], 'dedans'); assert.deepEqual(but(dessiner(E, 3, 'tenir'), 5, 1), [3, 2], 'un autre objectif, sur une zone');
  const m = dessiner(['##########', '#Co......#', '#..D.....#', '#...o....#', '##########'], 3); assert.deepEqual(but(m, 5, 1, m.d), [3, 2]);
});
test('261 (a) : déjà dehors, il ne s\'arrête pas là : il va au bout de son corps, comme avant', () => {
  const m = dessiner(['##########', '#ooooCoo.#', '##########'], 3); assert.deepEqual(but(m, 8, 1), [7, 1]); assert.deepEqual(pas(m, 8, 1, 2), [[6, 1], [7, 1]]);
});
test('261 (a) : l\'endroit demandé est dans son corps : il y va, par son chemin ; fermée par une rivale, la cellule dehors ne casse pas l\'ordre ; sans passage, l\'ordre est refusé, comme avant', () => {
  const m = dessiner(['##########', '#ooCooo..#', '#...o....#', '##########'], 3); assert.deepEqual(but(m, 6, 1), [6, 1]);
  // une rivale ferme le coin entre lui et sa cellule dehors : elle n'est plus de son corps, et l'ordre tient
  assert.deepEqual(but(dessiner(['##########', '#........#', '#ooCr....#', '#..rorr..#', '#..rrrr..#', '##########'], 3), 7, 1), [3, 2]);
  assert.equal(but(dessiner(['##########', '#ooCo#...#', '#....#...#', '##########'], 3), 7, 1), null);
});
test('261 (a) : le trajet que l\'écran dessine passe par cette cellule, puis va jusqu\'à l\'endroit demandé, sans un trou', () => {
  const P = new Uint8Array(64), n = dessiner(['#########', '#.......#', '#.......#', '#ooC....#', '#...o...#', '#########'], 3), U = { ...COEUR.tracerTrajet(n.monde, n.org, n.c, n.de(5, 1), P) }; assert.deepEqual([U.pas, U.auDela, U.n], [1, 3, 4]);
  let i = n.c; const vus = [n.ou(i)]; for (let k = 0; k < U.n; k++) { i += n.monde.voisin[P[k]]; vus.push(n.ou(i)); } assert.deepEqual([vus[1], vus.at(-1)], [[4, 4], [5, 1]]);
});

test('261 (a), partout : sur cinq lieux et des endroits au hasard, il va à la cellule de son corps la plus proche par le sol, et n\'attend que s\'il y est', () => {
  let vus = 0, attend = 0, s = 4601; const hasard = n => { s = (s * 1103515245 + 12345) % 2147483648; return Math.floor(s / 2147483648 * n); };
  // (refondu, lot T3-6, décision 256 : au nouveau Carmin, le corps du Scripté entoure toujours son cœur, qui n'a plus à attendre ; le Carmin d'avant garde cette moitié de l'essai. Forme d'avant : les cinq lieux seuls)
  const AVANT = 'carmin d\'avant', C_AVANT = avant263(lireLieu('carmin'));
  for (const lieu of ['detour', 'contact', 'lampe', 'dedale', 'carmin', AVANT]) jouerScripte(lieu === AVANT ? 'carmin' : lieu, { graine: 4601, duree: 1210, source: lieu === AVANT ? C_AVANT : null, suivre: P => {
    const m = mondeDe(P), org = m.organismes[1]; if (m.tic % 200 !== 0 || org.etat.coeurs.length === 0) return; const c = org.etat.coeurs[0].cellule, N = m.N, L = m.L, f = new Int32Array(N), z = lieu === 'dedale' ? m.etat.lieu.objectif.zone : null;
    const mur = i => m.mur[i] !== 0, clos = i => mur(i) || (m.proprio[i] > 1 && org.revele[i] !== 0), dehors = i => z !== null && (i % L - z.cx) ** 2 + ((i - i % L) / L - z.cy) ** 2 > z.rayon ** 2;
    // un pas en diagonale demande ses deux coins ouverts
    const parcourir = (de, passe, ferme) => { const d = new Int32Array(N).fill(-1); let a = 0, b = 0; d[de] = 0; f[b++] = de; while (a < b) { const i = f[a++], x = i % L, y = (i - x) / L; for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) { const X = x + u, Y = y + v, j = Y * L + X; if (X < 0 || Y < 0 || X >= L || j >= N || d[j] >= 0 || !passe(j) || (u !== 0 && v !== 0 && (ferme(y * L + X) || ferme(Y * L + x)))) continue; d[j] = d[i] + 1; f[b++] = j; } } return d; };
    // (la réunion avec T2b-2 : au nouveau lieu, un bras d'Azur en croise un du joueur) dans son corps aussi, une cellule rivale ferme un coin (monde.js, ouverte) ; avant, l'essai n'y comptait que les murs
    const corps = parcourir(c, j => m.proprio[j] === 1, i => mur(i) || m.proprio[i] > 1);
    for (let k = 0; k < 40; k++) {
      // les trois quarts près de lui, où son corps s'arrête
      const t = k % 4 === 0 ? hasard(N) : c + hasard(17) - 8 + L * (hasard(17) - 8); if (t < 0 || t >= N || clos(t)) continue; const sol = parcourir(t, j => !clos(j), clos), b = COEUR.butDuCoeur(m, org, c, t); let mieux = Infinity;
      for (let i = 0; i < N; i++) if (corps[i] >= 0 && sol[i] >= 0 && sol[i] < mieux) mieux = sol[i];
      if (mieux === Infinity) { assert.equal(b, -1); continue; } if (dehors(t) && dehors(b)) continue;
      vus++; assert.equal(sol[b], mieux, `${lieu}, tic ${m.tic}, vers ${t}`); if (b === c && t !== c) { attend++; assert.equal(sol[c], mieux); }
    }
  } });
  assert.ok(vus >= 400 && attend >= 5, `${vus} ${attend}`);
});
