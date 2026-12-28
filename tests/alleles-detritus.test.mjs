// Décision 62 du directeur (cahier du jalon 2, § 0.10) : « avant tout recalage du Charognard, vérifier que la place de
// référence produit des détritus de proie ». Le relevé releveDetritus(monde, o) de tools/alleles.mjs (mode detritus) :
// organismes vivants dans le monde, S laissé au sol par les cellules des autres organismes (détritus de proie : leurs
// morts au sol et leurs coupes, cumul.detritus), S laissé par o lui-même, et S que o reprend hors des gisements
// (cumul.extrait − cumul.extraitGisement : le sol des détritus, que la règle du Charognard lit à richesseDetritus).
import test from 'node:test';
import assert from 'node:assert/strict';
import { creerMonde } from '../src/logique/monde.js';
import { installerRegles } from '../src/logique/regles.js';
import { creerCorps, naitre, mourirAuSol } from '../src/logique/corps.js';
import { creerPartie, avancerPartie, mondeDe } from '../src/jeu/partie.js';
import { releveDetritus } from '../tools/alleles.mjs';

test('alleles : releveDetritus compte le S laissé au sol par une proie (un autre organisme), à part de celui de o', () => {
  const m = creerMonde({ largeur: 30, hauteur: 20, graine: 1 });
  installerRegles(m, { structures: false });
  const a = creerCorps(m, { nom: 'joueur', joueur: true }), b = creerCorps(m, { nom: 'proie' });
  b.etatJ2.souche = 2;
  naitre(m, a, 5 * m.L + 5, 1); naitre(m, b, 10 * m.L + 20, 1);
  const r0 = releveDetritus(m, 1);
  assert.equal(r0.organismes, 2);
  assert.equal(r0.proie, 0); assert.equal(r0.propre, 0); assert.equal(r0.repris, 0);
  const i = 10 * m.L + 20, s0 = m.reserve[0][i];
  mourirAuSol(m, b, i);
  const laisse = m.reserve[0][i] - s0;
  assert.ok(laisse > 0, 'la cellule de la proie laisse du S au sol');
  const r = releveDetritus(m, 1);
  assert.ok(Math.abs(r.proie - laisse) <= 1e-12 * laisse, `détritus de proie : ${r.proie} au lieu de ${laisse}`);
  assert.equal(r.propre, 0, 'rien de o');
  const rb = releveDetritus(m, 2);
  assert.ok(Math.abs(rb.propre - laisse) <= 1e-12 * laisse, 'pour la proie, ce sont ses propres détritus');
  assert.equal(rb.proie, 0);
});

test('alleles : la place de référence n\'a qu\'un organisme, donc aucun détritus de proie (graine 1, 600 tics)', () => {
  const P = creerPartie({ scene: 'reference', objectif: 'ouvrage', joueur: true }, { graine: 1 });
  const m = mondeDe(P);
  assert.equal(releveDetritus(m, 1).organismes, 1);
  avancerPartie(P, 600, { auDela: true });
  const r = releveDetritus(m, 1);
  assert.equal(r.organismes, 1);
  assert.equal(r.proie, 0);
  assert.ok(Number.isFinite(r.propre) && r.propre >= 0 && Number.isFinite(r.repris) && r.repris >= 0);
});
