// Lot T3-6, décision 258 du J3 (cahier, § 0.140 ; docs/v2/s1/lot-t3-6.md) : ce que l'écran dit d'Azur, il le dit de toute rivale qui a un corps. Sur 20 défaites à Carmin, 10 avaient la même cause, « elle prend
// un flocon sans un mot » : la trame ne parlait d'une rivale que sous la donnée `conduite: 1`, celle de Premier contact.
// Mutations qui doivent faire échouer un essai : tools/sondes/mutations-t36.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as F from '../src/logique/trame-format.js';
import { creerMonde } from '../src/logique/monde.js';
import { installerRegles } from '../src/logique/regles.js';
import { creerCorps, naitre } from '../src/logique/corps.js';
import { placerCoeur, composerCorps } from '../src/logique/coeur.js';
import { poserGisement } from '../src/logique/sol.js';
import { installerLieu } from '../src/logique/lieux/regle.js';
import { creerEcrivain, ecrireTrame } from '../src/logique/trame.js';
import { creerLecteur } from '../src/interface/lecteur-trame.js';

const AZUR = { type: 'rivale', souche: 2, siege: 'sansBreche', breche: { x0: 28, y0: 1, x1: 28, y1: 2 } }, STOCK = { type: 'stock', k: 1, quantite: 100, colonies: 60, a: 7200 }, CARMIN = 3;
const src = f => readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8');
// (le code seul : ni commentaire de ligne, ni bloc)
const code = f => src(f).replace(/\/\*[\s\S]*?\*\//g, '').split('\n').map(l => l.replace(/(^|[^:'"`])\/\/.*$/, '$1')).join('\n');

/** Une rivale (son bloc, x 28 à 32, cœur en (30, 20), un bras d'une case jusqu'à x = 40) et le joueur ; `vue` : le joueur voit tout. */
function scene({ souche = CARMIN, objectif = STOCK, conduite = null, flocons = [[40, 20, 1, 50]], vu = true, sans = false } = {}) {
  const monde = creerMonde({ largeur: 120, hauteur: 60, graine: 1, notions: ['appel', 'coupe', 'morsure'], ...(objectif?.type === 'stock' ? { nutriments: 2 } : {}) });
  installerRegles(monde, { structures: false }); monde.etat.acte = objectif?.type === 'stock' ? 2 : 1;
  const joueur = creerCorps(monde, { nom: 'joueur', joueur: true }), L = monde.L, elle = sans ? null : creerCorps(monde, { nom: 'elle' });
  for (const [x, y, rayon, quantite] of flocons) poserGisement(monde, { k: 0, x, y, rayon, quantite, richesse: 1.5 });
  if (elle) { elle.etatJ2.souche = souche; elle.etatJ2.rivale = true; for (let y = 18; y <= 22; y++) for (let x = 28; x <= 32; x++) naitre(monde, elle, y * L + x, 1); for (let x = 33; x <= 40; x++) naitre(monde, elle, 20 * L + x, 1); }
  for (let y = 18; y <= 22; y++) for (let x = 4; x <= 8; x++) naitre(monde, joueur, y * L + x, 1);
  if (elle) placerCoeur(monde, elle, 20 * L + 30); placerCoeur(monde, joueur, 20 * L + 6);
  if (objectif !== null) installerLieu(monde, { nom: 'essai', fin: 7210, objectif });
  if (conduite !== null) monde.etatJ2.lieu.conduite = conduite;
  monde.tic = 9; composerCorps(monde); if (vu) joueur.revele.fill(1);
  return { monde, joueur, elle, L, ix: (x, y) => y * L + x };
}
const vue = s => { const tampon = new ArrayBuffer(F.tailleTrame(s.monde.L, s.monde.H)), E = creerEcrivain(s.monde, [tampon]); ecrireTrame(E, 0); return creerLecteur().lire(tampon); };

test('258 (a) : aucune condition de la trame, ni de l\'aperçu de la Lame, ne nomme Azur ni une conduite', () => {
  for (const f of ['logique/trame.js', 'jeu/fantome.js']) assert.doesNotMatch(code(f), /conduite|azur/i, f);
});

test('258 (a) : la trame dit de Carmin ce qu\'elle dit d\'Azur : son cœur, ce qu\'il mange et par quel chemin, sa presse', () => {
  const s = scene(), v = vue(s), a = vue(scene({ souche: 2, objectif: AZUR, conduite: 1 }));
  assert.deepEqual(Array.from(v.vivres).slice(0, 2), [30, 20]); assert.ok(v.vivres[F.VI_RESTE] > 0); assert.equal(v.vivres[F.VI_FLOCONS], 1); assert.equal(v.vivres[F.VI_COEUR], 0);
  assert.deepEqual([v.repasFlocons[F.RF_NUMERO], v.repasFlocons[F.RF_CELLULE]], [1, s.ix(39, 20)]); assert.equal(v.repas[s.ix(30, 20)] & F.RP_MASQUE, F.RP_COEUR);
  assert.deepEqual(Array.from(v.vivres), Array.from(a.vivres)); assert.deepEqual(Array.from(v.repasFlocons), Array.from(a.repasFlocons)); assert.deepEqual(Array.from(v.presse), Array.from(a.presse));
  assert.deepEqual([v.voies[F.VO_PRESSION], v.voies[F.VO_RESTE]], [0, s.elle.n]);
  // hors de sa vue, son cœur n'a pas de place, comme celui d'Azur
  const c = vue(scene({ vu: false })); assert.deepEqual([c.vivres[F.VI_X], c.vivres[F.VI_Y], c.vivres[F.VI_COEUR], c.repasFlocons[F.RF_NUMERO]], [-1, -1, 0, -1]);
  // sans rivale, ou sans corps, rien
  for (const o of [{ sans: true }]) { const q = vue(scene(o)); assert.ok(q.vivres.every(x => x === -1) && q.repasFlocons.every(x => x === -1) && q.voies.every(x => x === -1)); }
});
