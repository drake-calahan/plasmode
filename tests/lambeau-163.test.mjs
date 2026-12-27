// Décision 163 (i) du J3 (cahier, § 0.45) : un lambeau d'Azur, qu'aucun de ses cœurs ne tient plus, se dessine éteint. Au rejeu de la
// graine 13, un morceau de 18 à 58 cellules reste bleu vif pendant deux minutes : le joueur neuf le mord et le coupe, croyant couper Azur.
// La logique le sait (composerCorps : un corps sans cœur, tDelie) ; la trame le porte sans champ neuf : la satisfaction (champ 2) d'une telle
// cellule vaut −1, et la peau, qui grise déjà une cellule affamée, l'éteint. Seules les cellules montrées le disent, sous la donnée
// `conduite: 1` seulement : ailleurs, un lambeau posé sur un flocon nourrit encore Azur (le siège y compte toutes ses cellules).
// Mutations qui doivent faire échouer un essai (tools/sondes/mutations-163b.mjs) : le lambeau éteint dans tous les lieux ; une cellule cachée
// marquée ; le corps relié éteint aussi ; les cellules du joueur éteintes ; le bord du lambeau resté vif ; l'anneau sur le lambeau.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as F from '../src/logique/trame-format.js';
import { creerMonde } from '../src/logique/monde.js';
import { installerRegles } from '../src/logique/regles.js';
import { creerCorps, naitre } from '../src/logique/corps.js';
import { placerCoeur, composerCorps } from '../src/logique/coeur.js';
import { installerLieu } from '../src/logique/lieux/regle.js';
import { creerEcrivain, ecrireTrame } from '../src/logique/trame.js';
import { creerLecteur } from '../src/interface/lecteur-trame.js';
import { celluleAzur } from '../src/interface/vue-ecran.js';
import { creerAdaptateur } from '../src/peau/adaptateur.js';
import { Peau } from '../src/v2/peau.js';
import { rejouerNeuf, lecteurDuMonde } from './aides/rejeu-neuf.mjs';
import { mondeDe } from '../src/jeu/partie.js';

const LAMBEAU = -1;
/** Azur (son cœur en (30, 20), et un lambeau de 3 × 3 en (40, 20)) et le joueur (son cœur en (6, 20), et un corps délié en (12, 20)) ; tout est vu. */
function scene({ conduite = 1, voisin = null, bras = false } = {}) {
  const monde = creerMonde({ largeur: 60, hauteur: 40, graine: 1, notions: ['appel', 'coupe', 'morsure'] });
  installerRegles(monde, { structures: false });
  monde.etat.acte = 1;
  const joueur = creerCorps(monde, { nom: 'joueur', joueur: true }), azur = creerCorps(monde, { nom: 'azur' }), L = monde.L;
  azur.etatJ2.souche = 2; azur.etatJ2.rivale = true;
  const bloc = (o, x0, y0, n) => { const l = []; for (let y = y0; y < y0 + n; y++) for (let x = x0; x < x0 + n; x++) { naitre(monde, o, y * L + x, 1); l.push(y * L + x); } return l; };
  const s = { monde, azurRelie: bloc(azur, 28, 18, 5), lambeau: bloc(azur, 40, 19, 3), relie: bloc(joueur, 4, 18, 5), delie: bloc(joueur, 12, 19, 3) };
  if (voisin !== null) bloc(joueur, 40, voisin, 3);   // un corps du joueur, collé au lambeau (une ligne de sol entre eux)
  if (bras) for (let x = 33; x < 39; x++) s.azurRelie.push(...bloc(azur, x, 20, 1));   // un bras d'Azur que son cœur tient, une cellule de sol à gauche du lambeau
  placerCoeur(monde, azur, 20 * L + 30); placerCoeur(monde, joueur, 20 * L + 6);
  installerLieu(monde, { nom: 'contact', fin: 7200, objectif: { type: 'rivale', souche: 2, siege: 'sansBreche', breche: { x0: 28, y0: 1, x1: 28, y1: 2 } } });
  if (conduite !== null) monde.etatJ2.lieu.conduite = conduite;
  monde.tic = 9; composerCorps(monde);
  for (const i of [...s.azurRelie, ...s.lambeau]) joueur.revele[i] = 1;
  monde.sat.fill(0.75);
  return s;
}
const lire = m => { const t = new ArrayBuffer(F.tailleTrame(m.L, m.H)), E = creerEcrivain(m, [t]); ecrireTrame(E, 0); return creerLecteur().lire(t); };
const sat = (v, l) => [...new Set(l.map(i => v.cellules[F.CE_LARGEUR * i + F.CE_SAT]))];

test('163 (i), trame : la satisfaction d\'une cellule montrée d\'un lambeau d\'Azur vaut − 1 ; son corps relié et les corps du joueur gardent la leur', () => {
  const s = scene(), v = lire(s.monde);
  assert.deepEqual(sat(v, s.lambeau), [LAMBEAU]); assert.deepEqual(sat(v, s.azurRelie), [0.75]);
  assert.deepEqual(sat(v, s.relie), [0.75]); assert.deepEqual(sat(v, s.delie), [0.75], 'le corps délié du joueur : comme avant');
  assert.equal(F.SAT_LAMBEAU, LAMBEAU, 'nommée dans trame-format.js');
  assert.ok(readFileSync(new URL('../docs/v2/trame.md', import.meta.url), 'utf8').includes('−1 pour une cellule d\'un lambeau'), 'trame.md le dit');
});

// (décision 258 a : ce que l'écran dit d'Azur, il le dit de toute rivale, sans lire la conduite du lieu ; forme d'avant : « hors de la donnée `conduite: 1`, la satisfaction est écrite comme avant », 0,75)
test('163 (i), trame : une cellule cachée du lambeau ne dit rien ; dans tout lieu, que la conduite y soit ou non, un lambeau vaut − 1', () => {
  const s = scene(); s.monde.organismes[1].revele[s.lambeau[4]] = 0;
  const v = lire(s.monde);
  assert.deepEqual(sat(v, [s.lambeau[4]]), [0], 'dans l\'ombre'); assert.deepEqual(sat(v, s.lambeau.filter((_, k) => k !== 4)), [LAMBEAU]);
  for (const conduite of [null, 0]) { const t = scene({ conduite }), w = lire(t.monde); assert.deepEqual(sat(w, t.lambeau), [LAMBEAU], `conduite ${conduite}`); assert.deepEqual(sat(w, t.azurRelie), [0.75]); }
});

test('163 (i), trame : recousu, le lambeau se rallume au calcul suivant des corps', () => {
  const s = scene(), { monde: m } = s, L = m.L, azur = m.organismes[2];
  assert.deepEqual(sat(lire(m), s.lambeau), [LAMBEAU]);
  for (let x = 33; x <= 39; x++) naitre(m, azur, 20 * L + x, 1);
  m.sat.fill(0.75); composerCorps(m); assert.deepEqual(sat(lire(m), s.lambeau), [0.75], 'recousu');
});

test('163 (i), peau : l\'adaptateur et la texture `corps` éteignent le lambeau, et lui seul (le gris de la faim, satisfaction 0)', () => {
  const s = scene(), v = lire(s.monde), A = creerAdaptateur(v.W, v.H), c = A.remplir(v), peau = new Peau({ W: v.W, H: v.H, cell: 8, agents: 1024, finesse: 1 });
  peau.tic(c, true);
  const B = l => [...new Set(l.map(i => peau.corps[4 * i + 2]))];
  assert.deepEqual(B(s.lambeau), [0]); assert.deepEqual(B(s.azurRelie), [191]); assert.deepEqual(B(s.relie), [191]); assert.deepEqual(B(s.delie), [191]);
});

test('163 (i), peau : le lambeau s\'éteint jusqu\'à son bord — la matière déborde d\'une cellule et le rendu lit la texture entre quatre cellules ; autour du corps relié, le bord reste vif', () => {
  // (vu dans la vraie page, graine 13, à 2:50 : les 58 cellules éteintes à la trame, et seul le milieu des parties épaisses gris ; les cellules
  // mortes autour valaient 255, « hors du corps : neutre », et le mélange de quatre cellules rallumait tous les bords et les fils minces)
  const s = scene(), v = lire(s.monde), W = v.W, peau = new Peau({ W, H: v.H, cell: 8, agents: 1024, finesse: 1 });
  peau.tic(creerAdaptateur(W, v.H).remplir(v), true);
  // ce que lit le rendu au point (x, y), en cellules : le mélange linéaire des quatre centres voisins (texture LINEAR), 0 à 1 ; éteint : 0,12 au plus (render.js, `fed`)
  const lu = (x, y) => { const gx = x - 0.5, gy = y - 0.5, x0 = Math.floor(gx), y0 = Math.floor(gy), fx = gx - x0, fy = gy - y0, B = (a, b) => peau.corps[4 * (b * W + a) + 2] / 255; return (B(x0, y0) * (1 - fx) + B(x0 + 1, y0) * fx) * (1 - fy) + (B(x0, y0 + 1) * (1 - fx) + B(x0 + 1, y0 + 1) * fx) * fy; };
  const autour = (x0, y0, n) => { const l = []; for (let y = y0 - 1; y <= y0 + n + 1; y += 0.25) for (let x = x0 - 1; x <= x0 + n + 1; x += 0.25) l.push(lu(x, y)); return l; };
  assert.ok(Math.max(...autour(40, 19, 3)) <= 0.12, `le lambeau et une cellule autour : ${Math.max(...autour(40, 19, 3))}`);
  assert.ok(Math.min(...autour(28, 18, 5)) >= 0.74, `Azur reliée et son bord : ${Math.min(...autour(28, 18, 5))}`);
  assert.ok(Math.min(...autour(12, 19, 3), ...autour(4, 18, 5)) >= 0.74, 'les corps du joueur et leurs bords');
});

test('163 (i), peau : au contact, s\'éteint le sol peint de la souche du lambeau ; le bord d\'un corps vivant collé reste vif', () => {
  // Au front, le joueur et le lambeau ne laissent souvent qu'une cellule de sol entre eux, peinte de la souche du premier voisin trouvé (forme, R).
  // (décision 163 i ; forme d'abord écrite, aadc5049 : « un corps vivant collé au lambeau garde son bord vif », tout sol touchant une cellule
  // nourrie restait vif ; vu dans la vraie page, graine 13, à 2:50 : un liseré bleu vif au front, peint de la souche d'Azur et nourri par le joueur)
  const peindre = o => { const s = scene(o), v = lire(s.monde), W = v.W, p = new Peau({ W, H: v.H, cell: 8, agents: 1024, finesse: 1 }); p.tic(creerAdaptateur(W, v.H).remplir(v), true); return (x, y) => [p.forme[4 * (y * W + x)], p.corps[4 * (y * W + x) + 2]]; };
  const dessous = peindre({ voisin: 23 }), dessus = peindre({ voisin: 15 }), bras = peindre({ bras: true });
  for (let x = 40; x <= 42; x++) {
    assert.deepEqual(dessous(x, 22), [2, 0], `entre les deux, peint d'Azur, en ${x}, 22`); assert.deepEqual(dessous(x, 26), [1, 255], `l'autre bord du joueur, en ${x}, 26`);
    assert.deepEqual(dessus(x, 18), [1, 255], `entre les deux, peint du joueur, en ${x}, 18`); assert.deepEqual(dessus(x, 22), [2, 0], `l'autre bord du lambeau, en ${x}, 22`);
  }
  assert.deepEqual([bras(39, 20), bras(43, 20)], [[2, 255], [2, 0]], 'entre le bras vivant d\'Azur et son lambeau : le bord du bras');
});

test('163 (i) : l\'anneau « Azur » se pose sur le corps que son cœur tient, pas sur le lambeau éteint ; quand on ne voit d\'elle que le lambeau, sur lui, comme avant', () => {
  // (vu dans la vraie page, graine 13, à 2:50 : 58 cellules éteintes, une seule vive, et l'anneau « Azur · Humeur − 10 » au milieu des éteintes)
  const s = scene(), joueur = s.monde.organismes[1], vive = s.azurRelie[0];
  for (const i of s.azurRelie) joueur.revele[i] = i === vive ? 1 : 0;
  assert.equal(celluleAzur(lire(s.monde)), vive, 'neuf cellules éteintes, une vive');
  joueur.revele[vive] = 0; assert.equal(celluleAzur(lire(s.monde)), 20 * s.monde.L + 41, 'le lambeau seul : son milieu');
});

test('163 (i) : au rejeu de la graine 13, après la coupe de 2:18, les cellules montrées qu\'aucun chemin ne relie au cœur d\'Azur sont éteintes, et elles seules', () => {
  const m = mondeDe(rejouerNeuf(13, { fin: 1400 })), v = lecteurDuMonde(m)(), az = m.organismes[2], vus = new Set(), pile = az.etat.coeurs.filter(c => c.cellule >= 0).map(c => c.cellule);
  // les cellules d'Azur que son cœur tient, par les voisines de 8 (une diagonale fermée par un mur ou un autre corps ne passe pas)
  const ferme = j => m.mur[j] !== 0 || (m.proprio[j] !== 0 && m.proprio[j] !== 2);
  for (const c of pile) vus.add(c);
  while (pile.length > 0) { const i = pile.pop(); for (let d = 0; d < 8; d++) { const j = i + m.voisin[d]; if (m.proprio[j] === 2 && !vus.has(j) && !ferme(i + m.pasX[d]) && !ferme(i + m.pasY[d])) { vus.add(j); pile.push(j); } } }
  let eteintes = 0, vives = 0;
  for (let a = 0; a < az.n; a++) {
    const i = az.liste[a]; if (v.revele[i] !== 1) continue;
    const e = v.cellules[4 * i + F.CE_SAT] === LAMBEAU; assert.equal(e, !vus.has(i), `cellule ${i % m.L}, ${(i / m.L) | 0}`); if (e) eteintes++; else vives++;
  }
  assert.ok(eteintes >= 15 && vives >= 15, `${eteintes} éteintes, ${vives} vives`);
  for (let i = 0; i < v.N; i++) if (v.proprio[i] === F.JOUEUR) assert.ok(v.cellules[4 * i + F.CE_SAT] >= 0, 'le joueur');
});
