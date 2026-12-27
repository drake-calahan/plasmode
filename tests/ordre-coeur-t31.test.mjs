// J3, lot T3-1 (décisions 230 a et b, 231 1) : l'ordre [Cœur] du joueur dans les règles (coeur.js, commandes.js).
//   (b) un ordre ne tombe jamais sans un mot : sa cible sortie du corps ou coupée, il reste, et vise la cellule de son corps la plus proche d'elle, par le sol. Il ne finit que par l'arrivée
//       (coeurArrive), par le joueur, par la mort du cœur, ou si plus aucun passage n'existe (coeurArrete). Un essai compte les ordres et leurs fins : égalité.
//   (a) la cible est tout sol sans mur qu'un passage relie au corps, d'après ce que l'organisme a vu ; une rivale cachée ne se trahit pas.
// Mutations qui doivent faire échouer ces essais : l'ordre éteint quand la cible quitte le corps ; la cellule la plus proche à vol d'oiseau ; un cœur qui attend compté comme arrivé ; une fin sans
// événement ; une rivale cachée qui ferme le passage ; une rivale vue qui ne le ferme pas ; la règle étendue aux rivales. (tools/sondes/mutations-t31.mjs)
import test from 'node:test';
import assert from 'node:assert/strict';
import { creerMonde, avancer, soumettre, retirer } from '../src/logique/monde.js';
import { installerRegles } from '../src/logique/regles.js';
import { creerCorps, naitre } from '../src/logique/corps.js';
import * as COEUR from '../src/logique/coeur.js';
import * as SCENES from '../src/logique/scenes.js';
import { avancerPartie, creerPartie, etatPartie, evenements, mondeDe, soumettreJoueur } from '../src/jeu/partie.js';
import { creerAlea } from '../src/logique/alea.js';
import { lieuDedale, scripteDedale } from '../tools/verif-dedale.mjs';
import { lireLieu } from './aides/s1.mjs';

const ordre = (monde, x, y, org = 1) => { const e0 = monde.evenements.length; soumettre(monde, { type: 'deplacerCoeur', org, coeur: 0, x, y }); avancer(monde); return monde.evenements.slice(e0); };
const de = (ev, type) => ev.filter(e => e.type === type);
/** Des tics joués, et ce qu'ils publient. */
function tics(monde, n) { const e0 = monde.evenements.length; for (let t = 0; t < n; t++) avancer(monde); return monde.evenements.slice(e0); }

/** Un monde sans flocon dessiné par ses lignes : « # » un mur, « . » le sol, « o » le corps, « C » son cœur, « r » une rivale. Tout est vu, sauf `cache`. */
function dessiner(lignes, { cache = null } = {}) {
  const W = lignes[0].length, H = lignes.length, monde = creerMonde({ largeur: W, hauteur: H, graine: 1, nutriments: 2, notions: ['appel', 'deplacerCoeur'] });
  installerRegles(monde, { structures: false }); monde.etat.acte = 2;
  const L = monde.L, org = creerCorps(monde, { nom: 'joueur', joueur: true, surcharges: { gExploratrice: 0 } }), rivale = lignes.some(l => l.includes('r')) ? creerCorps(monde, { nom: 'rivale', surcharges: { gExploratrice: 0 } }) : null;
  let c = -1, cr = -1;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (lignes[y][x] === '#') monde.mur[y * L + x] = 1;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * L + x, s = lignes[y][x];
    if (s === 'o' || s === 'C') { naitre(monde, org, i, 1); if (s === 'C') c = i; }
    if (s === 'r') { naitre(monde, rivale, i, 1); cr = i; }
  }
  COEUR.placerCoeur(monde, org, c); if (rivale !== null) COEUR.placerCoeur(monde, rivale, cr);
  org.revele.fill(1); if (cache !== null) for (const [x, y] of cache) org.revele[y * L + x] = 0;
  return { monde, org, rivale, L, H: org.etat.coeurs[0] };
}
// (la règle seule, sans le reste du tic : ni faim ni mort ne s'en mêlent)
function pas(m, n, tresor = 100) { const e0 = m.monde.evenements.length; m.org.P.faimCoeur = -1e9; for (let k = 0; k < n; k++) { m.H.tresor[0] = tresor; m.monde.tic = 9 + 10 * k; COEUR.composerCorps(m.monde); COEUR.avancerDeplacements(m.monde); } return m.monde.evenements.slice(e0); }
const ou = m => [m.H.cellule % m.L, (m.H.cellule - m.H.cellule % m.L) / m.L];
const viser = (m, x, y) => { m.H.deplacement.actif = 1; m.H.deplacement.x = x; m.H.deplacement.y = y; };

test('230 (b) : la cible coupée du corps, l\'ordre reste ; le cœur va au plus près et attend ; le bras refait, il repart et arrive', () => {
  const { monde, org } = SCENES.sceneColonie({ graine: 1 }), H = org.etat.coeurs[0], L = monde.L;
  org.P.faimCoeur = -1e9; H.tresor[0] = 100;
  ordre(monde, 19, 8);
  retirer(monde, 8 * L + 15);
  const E = tics(monde, 60);
  assert.notEqual(H.deplacement.actif, 0, 'l\'ordre n\'est pas tombé');
  assert.deepEqual([de(E, 'coeurArrive').length, de(E, 'coeurArrete').length], [0, 0]);
  assert.equal(H.cellule, 8 * L + 14, 'au bout du morceau du cœur, au plus près de la cible');
  naitre(monde, org, 8 * L + 15, 1); H.tresor[0] = 100;
  const F = tics(monde, 80);
  assert.equal(H.cellule, 8 * L + 19); assert.equal(H.deplacement.actif, 0);
  assert.deepEqual(de(F, 'coeurArrive').map(e => [e.org, e.coeur, e.cellule]), [[1, 0, 8 * L + 19]], 'une fin, et elle se dit');
});

test('230 (b) : la plus proche par le sol, pas à vol d\'oiseau', () => {
  // la cible (9, 1) touche le bras du haut à travers le mur ; par le sol, le bras du bas en est à trois pas
  const m = dessiner(['############', '#Coooooo#..#', '#o.....#...#', '#oooooooo..#', '############']);
  viser(m, 9, 1); m.org.revele.fill(1);
  pas(m, 30);
  assert.deepEqual(ou(m), [8, 3]); assert.equal(m.H.deplacement.actif, 1, 'il attend');
  naitre(m.monde, m.org, 2 * m.L + 9, 1); naitre(m.monde, m.org, m.L + 9, 1);
  const E = pas(m, 6);
  assert.deepEqual(ou(m), [9, 1]); assert.equal(de(E, 'coeurArrive').length, 1); assert.equal(m.H.deplacement.actif, 0);
});

test('230 (b) : deux cellules de son corps aussi près de la cible : il va à celle qui lui demande le moins de pas', () => {
  // (5, 3) est à deux pas des cellules 3 à 7 de la rangée du haut ; le cœur est à gauche, puis à droite
  const m = dessiner(['###########', '#Coooooooo#', '#.........#', '#.........#', '###########']);
  viser(m, 5, 3); pas(m, 12); assert.deepEqual(ou(m), [3, 1]);
  const d = dessiner(['###########', '#ooooooooC#', '#.........#', '#.........#', '###########']);
  viser(d, 5, 3); pas(d, 12); assert.deepEqual(ou(d), [7, 1]);
});

test('230 (b) : l\'arrivée d\'un pas gratuit se dit aussi, au passage suivant, une fois', () => {
  const m = dessiner(['##########', '#Coooo...#', '##########']);
  viser(m, 5, 1); m.H.deplacement.actif = COEUR.ORDRE_GRATUIT;
  assert.deepEqual(de(pas(m, 4, 0), 'coeurArrive'), []); assert.deepEqual(ou(m), [5, 1]);
  assert.deepEqual(de(pas(m, 3, 0), 'coeurArrive').map(e => [e.org, e.coeur, e.cellule]), [[1, 0, m.L + 5]]); assert.equal(m.H.deplacement.actif, 0);
});

test('230 (b) : la fin d\'un ordre d\'une rivale ne se dit pas : le joueur ne l\'a pas donné', () => {
  const m = dessiner(['##########', '#Co..rrrr#', '##########']), H = m.rivale.etat.coeurs[0], D = H.deplacement;
  m.rivale.P.faimCoeur = -1e9; H.tresor[0] = 100; D.actif = 1; D.x = 5; D.y = 1;
  const E = pas(m, 6);
  assert.deepEqual([H.cellule, D.actif], [m.L + 5, 0]); assert.equal(de(E, 'coeurDeplace').length, 3); assert.deepEqual([de(E, 'coeurArrive'), de(E, 'coeurArrete')], [[], []]);
});

test('230 (b) : plus aucun passage : l\'ordre s\'arrête, et le dit une fois', () => {
  const m = dessiner(['##########', '#Coo..r..#', '##########']);
  viser(m, 8, 1);
  const E = pas(m, 5);
  assert.deepEqual(de(E, 'coeurArrete').map(e => [e.org, e.coeur]), [[1, 0]]); assert.equal(m.H.deplacement.actif, 0);
  assert.equal(de(E, 'coeurDeplace').length, 0);
});

test('231 (1) : une rivale cachée ne ferme rien et ne se trahit pas : le cœur part ; découverte, elle ferme', () => {
  const m = dessiner(['##########', '#Coo..r..#', '##########'], { cache: [[6, 1]] });
  assert.deepEqual(de(ordre(m.monde, 8, 1), 'refus'), [], 'l\'ordre est pris, comme sur un sol libre');
  viser(m, 8, 1);
  assert.deepEqual(de(pas(m, 4), 'coeurArrete'), []); assert.deepEqual(ou(m), [3, 1]);
  m.org.revele[m.L + 6] = 1;
  assert.equal(de(pas(m, 2), 'coeurArrete').length, 1);
});

test('230 (a) : tout sol relié au corps se vise ; un mur, un sol sans passage, une rivale vue et le dehors se refusent ; une rivale garde la règle d\'avant', () => {
  const plan = ['############', '#Coo....#..#', '#.......#..#', '#.r.....#..#', '############'];
  for (const [x, y, oui] of [[6, 1, true], [3, 1, true], [7, 3, true], [8, 1, false], [9, 1, false], [2, 3, false], [0, 0, false]]) {
    const m = dessiner(plan), E = ordre(m.monde, x, y);
    assert.equal(de(E, 'refus').length, oui ? 0 : 1, `(${x}, ${y})`); assert.equal(m.H.deplacement.actif !== 0, oui);
    if (oui) assert.deepEqual([m.H.deplacement.x, m.H.deplacement.y], [x, y], 'la cible est celle du joueur, pas la cellule où il attend');
  }
  const m = dessiner(plan); m.monde.etat.acte = 2;
  assert.equal(de(ordre(m.monde, 6, 1, 2), 'refus').length, 1, 'la rivale ne vise que son corps');
});

test('230 (a) : un seul ordre suit un bras qui avance', () => {
  const m = dessiner(['############', '#Coo.......#', '############']);
  viser(m, 10, 1);
  let E = pas(m, 5); assert.deepEqual(ou(m), [3, 1]);
  for (let x = 4; x <= 10; x++) { naitre(m.monde, m.org, m.L + x, 1); E = [...E, ...pas(m, 2)]; assert.deepEqual(ou(m), [x, 1]); }
  assert.equal(de(E, 'coeurArrive').length, 1); assert.equal(de(E, 'coeurDeplace').length, 9);
});

test('230 (b) : donné sur la cellule où il est, l\'ordre en cours finit : c\'est le joueur qui l\'arrête', () => {
  const m = dessiner(['############', '#Coo.......#', '############']);
  viser(m, 10, 1); pas(m, 1); const [x, y] = ou(m); m.monde.tic = 1;
  const E = ordre(m.monde, x, y);
  assert.deepEqual([de(E, 'refus').length, de(E, 'coeurArrive').length, m.H.deplacement.actif], [0, 0, 0]);
});

test('230 (b) : dans une partie, autant de fins que d\'ordres : au Dédale, à Premier contact et à La lampe', () => {
  const lieux = { dedale: [lieuDedale(), 1500], contact: [lireLieu('contact'), 1500], lampe: [lireLieu('lampe'), 1200] };
  for (const [nom, [lieu, duree]] of Object.entries(lieux)) for (const graine of [21, 22]) {
    const P = creerPartie(lieu, { graine }), m = mondeDe(P), alea = creerAlea(graine), A = nom === 'dedale' ? scripteDedale({ sansDeplacer: true }) : null;
    let donnes = 0, arrives = 0, arretes = 0, changes = 0, cours = false, meurt = 0;
    evenements(P); if (A?.avant) A.avant(P);
    for (let t = 0; t < duree && etatPartie(P).etat === 'enCours'; t++) {
      const org = m.organismes[1]; let envoi = false;
      if (t % 97 === 50) { const i = alea.entier(m.N); soumettreJoueur(P, { type: 'deplacerCoeur', coeur: 0, x: i % m.L, y: (i - i % m.L) / m.L }); envoi = true; }
      avancerPartie(P, 1);
      const ev = evenements(P); if (A?.apres) A.apres(P, ev);
      if (envoi && !ev.some(e => e.type === 'refus' && e.commande === 'deplacerCoeur')) { donnes++; if (cours) changes++; cours = true; }
      const a = ev.filter(e => e.org === 1 && e.coeur === 0 && e.type === 'coeurArrive').length, b = ev.filter(e => e.org === 1 && e.coeur === 0 && e.type === 'coeurArrete').length;
      arrives += a; arretes += b; if (a + b > 0) cours = false;
      const H = org.etat.coeurs[0]; if (H === undefined) { if (cours) meurt++; cours = false; break; }
      assert.equal(H.deplacement.actif !== 0, cours, `${nom} ${graine}, tic ${m.tic} : l'état et les mots disent la même chose`);
    }
    assert.ok(donnes >= 4, `${nom} ${graine} : ${donnes} ordres`);
    assert.equal(donnes, arrives + arretes + changes + meurt + (cours ? 1 : 0), `${nom} ${graine} : ${JSON.stringify({ donnes, arrives, arretes, changes, meurt, cours })}`);
  }
});
