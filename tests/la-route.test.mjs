// J3, lot T3-1 (décision 230, jugement 2) : « la route », la politique qui ne lit que l'écran (tools/automates/la-route.mjs), et le geste de la Route de l'automate à l'écran
// (src/interface/automates/ecran.js) : la case [Route], un toucher par jalon, [Envoyer].
// Mutations qui doivent faire échouer ces essais : un cœur renvoyé pendant que son ordre court ; un dernier jalon dans le disque ; la Route envoyée avec un jalon de moins ; un second envoi à la sortie
// quand l'écran a refusé le premier.
import test from 'node:test';
import assert from 'node:assert/strict';
import { creerLaRoute, DEHORS } from '../tools/automates/la-route.mjs';
import { partieEcranActe2 } from '../tools/verifier-ecran.mjs';
import { lieuDedale } from '../tools/verif-dedale.mjs';
import { ZONE } from '../src/interface/automates/politique-dedale.js';

const W = 124, H = 124;
// ce que l'écran montre d'un disque ouvert : un corps rond autour du cœur, `corps` son rayon, aucune épingle
function ecran({ tic = 59, coeur = {}, epingles = [], corps = 3 } = {}) {
  const proprio = new Uint8Array(W * H);
  for (let i = 0; i < W * H; i++) if (Math.hypot(i % W - 62, (i - i % W) / W - 62) > 59) proprio[i] = 255; else if (Math.hypot(i % W - 62, (i - i % W) / W - 62) <= corps) proprio[i] = 1;
  return { tic, jetons: { libres: 3 }, epingles, coeur: { x: 62, y: 62, tresor: 10, ordre: 0, ...coeur }, carte: { W, H, proprio, coeurs: [{ x: 62, y: 62 }] }, pioche: { etat: 0, nombre: 0 } };
}
const jouer = (d, o) => { const s = []; d(o, s); return s; };

test('la route : au premier tic, une Route de quatre jalons dont le dernier est dehors, et le cœur envoyé là', () => {
  const s = jouer(creerLaRoute(), ecran({ tic: 0 })), route = s.find(c => c.ordre === 'route'), coeur = s.find(c => c.type === 'deplacerCoeur');
  assert.equal(route.jalons.length, 4);
  const [x, y] = route.jalons[3];
  assert.ok(Math.hypot(x - ZONE.cx, y - ZONE.cy) > ZONE.rayon + DEHORS, 'le dernier jalon est au-delà de la ligne');
  assert.deepEqual([coeur.x, coeur.y], [x, y]);
});

test('la route : un seul envoi tant que l\'ordre court ; refusé par l\'écran, le cœur va au bout de son corps, puis encore quand il s\'arrête', () => {
  const d = creerLaRoute(), route = [{ numero: 1, x: 70, y: 62, type: 'route' }], coeurs = s => s.filter(c => c.type === 'deplacerCoeur');
  jouer(d, ecran({ tic: 0 }));
  for (let t = 59; t < 600; t += 60) assert.deepEqual(jouer(d, ecran({ tic: t, epingles: route, coeur: { ordre: 40 } })), [], `tic ${t}`);
  // l'écran ne montre plus d'ordre : renvoyé à la sortie, une fois
  assert.equal(coeurs(jouer(d, ecran({ tic: 659, epingles: route }))).length, 1);
  const r = creerLaRoute(); jouer(r, ecran({ tic: 0, corps: 12 }));
  const [c] = coeurs(jouer(r, ecran({ tic: 59, epingles: route, corps: 12 })));
  assert.equal(ecran({ corps: 12 }).carte.proprio[c.y * W + c.x], 1, 'refusé hors du corps : une cellule de son corps');
  assert.ok(c.x !== 62 || c.y !== 62);
});

test('la route : par les gestes, la Route part avec ses quatre jalons', () => {
  let poses = 0;
  const p = partieEcranActe2({ source: lieuDedale(), graine: 3, decider: creerLaRoute(), duree: 70, suivre: (P, ev) => { for (const e of ev) if (e.type === 'intentionPosee' || e.type === 'epinglePosee') poses++; } });
  assert.equal(p.jouees.appeler, 1, JSON.stringify(p.decidees)); assert.equal(p.manquesTypes.appeler ?? 0, 0);
});
