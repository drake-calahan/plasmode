// PLASMODE v2 — le lieu Éveil et son chargement (cahier du jalon 1, § 4.1 à § 4.3 et § 7.5, tâche 1) : la grille, la
// goutte, les numéros des gisements, la stabilité contrôlée au chargement.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { chargerLieu, controlerStabilite } from '../src/logique/lieux/charger.js';
import { parametres, appliquerReglage } from '../src/logique/parametres.js';
import { empreinte } from '../src/logique/alea.js';
import { empreinteMonde } from '../src/logique/monde.js';

const CHEMIN = new URL('../src/logique/lieux/eveil.json', import.meta.url);
const eveil = () => JSON.parse(readFileSync(CHEMIN, 'utf8'));

test('lieu : eveil.json est fait d\'entiers, W et H pairs, boîte d\'au plus 132 cellules, notions et objectif du § 4.2', () => {
  const d = eveil();
  const entiers = v => typeof v === 'number' ? Number.isInteger(v) : Array.isArray(v) ? v.every(entiers) : v && typeof v === 'object' ? Object.values(v).every(entiers) : true;
  assert.ok(entiers(d), 'aucun nombre à virgule dans le lieu');
  assert.equal(d.largeur % 2, 0); assert.equal(d.hauteur % 2, 0);
  assert.ok(2 * d.murs.boiteRonde.rayon <= 132, 'boîte de plus de 132 cellules');
  // (refondu au lot S1-1a du sprint S1, docs/v2/s1/SPEC.md § 2.2 : la notion priorite s'ouvre à Éveil ; forme d'avant : ['appel'])
  assert.deepEqual(d.notions, ['appel', 'priorite']);
  assert.deepEqual(d.objectif, { type: 'flocons', n: 3, exclus: [0] });
  assert.equal(d.fin, 4800); assert.equal(d.goutte, 40); assert.equal(d.acte, 1); assert.equal(d.nom, 'eveil');
  assert.deepEqual(d.gisements.map(g => g.numero), [0, 1, 2, 3, 4]);
});

test('lieu : l\'empreinte de la grille d\'Éveil (murs et gisements) est celle écrite ici ; le bord est en murs', () => {
  const monde = chargerLieu(eveil(), { graine: 1 });
  assert.equal(monde.L, 104); assert.equal(monde.H, 104);
  // valeur calculée à part, d'après le § 4.1 et le § 4.2 (murs hors du disque de rayon 50, gisements de rayon 2 numérotés
  // à partir de 1 dans le monde), avant l'écriture de charger.js : 1 980 263 045 avec F4 en (27, 77) ; refaite de même
  // (le même calcul redonne l'ancienne valeur) après le réglage de la tâche 7, F4 en (30, 74)
  assert.equal(empreinte(monde.mur, monde.gisement), 1334378773);
  for (let x = 0; x < monde.L; x++) { assert.equal(monde.mur[x], 1); assert.equal(monde.mur[(monde.H - 1) * monde.L + x], 1); }
  for (let y = 0; y < monde.H; y++) { assert.equal(monde.mur[y * monde.L], 1); assert.equal(monde.mur[y * monde.L + monde.L - 1], 1); }
  let libres = 0; for (let i = 0; i < monde.N; i++) libres += monde.mur[i] === 0 ? 1 : 0;
  assert.equal(libres, 7845);
});

test('lieu : deux chargements donnent la même grille et la même empreinte d\'état ; bruitLongueur 0,15 par défaut', () => {
  const a = chargerLieu(eveil(), { graine: 3 }), b = chargerLieu(eveil(), { graine: 3 });
  assert.equal(empreinte(a.mur, a.gisement), empreinte(b.mur, b.gisement));
  assert.equal(empreinteMonde(a), empreinteMonde(b));
  assert.equal(a.bruitLongueur, 0.15);
  assert.equal(chargerLieu(eveil(), { graine: 3, bruitLongueur: 0 }).bruitLongueur, 0);
  assert.equal(a.etat.acte, 1);
  assert.deepEqual([...a.notions], ['appel', 'priorite']);   // (refondu, S1 § 2.2 ; forme d'avant : ['appel'])
});

/** La goutte d'un chargement, en indices de cellules rangés. */
const goutte = monde => Array.from(monde.organismes[1].liste.subarray(0, monde.organismes[1].n)).sort((x, y) => x - y);

test('lieu : la goutte compte exactement 40 cellules, les plus proches du départ par (dx² + dy², indice), les mêmes sous deux processus', () => {
  const monde = chargerLieu(eveil(), { graine: 1 }), org = monde.organismes[1];
  assert.equal(org.n, 40);
  const W = monde.L, d2 = i => (i % W - 52) ** 2 + (((i / W) | 0) - 52) ** 2;
  const libres = []; for (let i = 0; i < monde.N; i++) if (!monde.mur[i]) libres.push(i);
  libres.sort((a, b) => d2(a) - d2(b) || a - b);
  assert.deepEqual(goutte(monde), libres.slice(0, 40).sort((x, y) => x - y));
  // chaque cellule de départ : m 0,6 ; φ 0,5 ; res 0,5·capR·m ; ne0 = −(i mod 4) ; le cœur sur le départ, trésor 0
  for (const i of goutte(monde)) {
    assert.equal(monde.m[i], 0.6); assert.equal(monde.phi[0][i], 0.5);
    assert.equal(monde.provision[0][i], 0.5 * org.P.capaciteReserve[0] * 0.6);
    assert.equal(monde.ne[i], 0 - (i % 4));
  }
  assert.equal(org.etat.coeurs.length, 1);
  assert.equal(org.etat.coeurs[0].cellule, 52 * W + 52);
  assert.equal(org.etat.coeurs[0].tresor[0], 0);
  assert.equal(monde.apporte[0], 0, 'les gisements posés au chargement ne comptent pas dans apporté');
  const script = `import('${new URL('../src/logique/lieux/charger.js', import.meta.url).href}').then(m => { const fs = require('node:fs'); `
    + `const w = m.chargerLieu(JSON.parse(fs.readFileSync('${CHEMIN.pathname}', 'utf8')), { graine: 1 }), o = w.organismes[1]; `
    + `console.log(JSON.stringify(Array.from(o.liste.subarray(0, o.n)).sort((a, b) => a - b))); });`;
  const autre = JSON.parse(execFileSync(process.execPath, ['-e', script], { encoding: 'utf8' }));
  assert.deepEqual(autre, goutte(monde));
});

test('lieu : F0 et F1 sont révélés au chargement (gisementRevele au tic 0) ; F0 porte le numéro 1 dans le champ du monde', () => {
  const monde = chargerLieu(eveil(), { graine: 1 }), W = monde.L;
  assert.equal(monde.gisement[52 * W + 52], 1, 'F0 : numéro 1 dans le monde (numéro du lieu + 1)');
  assert.equal(monde.gisement[52 * W + 68], 2);
  assert.equal(monde.gisement[74 * W + 30], 5, 'F4 en (30, 74) : réglage de la tâche 7 (§ 2.4, repli 1 ; § 4.2 : (27, 77))');
  const reveles = monde.evenements.filter(e => e.type === 'gisementRevele');
  assert.deepEqual(reveles.map(e => [e.tic, e.gisement]), [[0, 1], [0, 2]]);
  assert.equal(monde.organismes[1].revele[30 * W + 72], 0, 'F2 est caché au départ');
});

test('lieu : des numéros qui ne suivent pas 0, 1, 2… font refuser le lieu ; un lieu mal formé est refusé', () => {
  const d = eveil(); d.gisements[2].numero = 7;
  assert.throws(() => chargerLieu(d), /numéro/);
  const e = eveil(); [e.gisements[0], e.gisements[1]] = [e.gisements[1], e.gisements[0]];
  assert.throws(() => chargerLieu(e), /numéro/);
  const f = eveil(); f.largeur = 105;
  assert.throws(() => chargerLieu(f), /pair/);
  const g = eveil(); g.murs.boiteRonde.rayon = 70;
  assert.throws(() => chargerLieu(g), /132/);
  const h = eveil(); h.gisements[1].richesse10 = 1.5;
  assert.throws(() => chargerLieu(h), /entier/);
});

test('lieu : controlerStabilite rend 0,425 et 0,06 au cran Fort, 0,125 et 0,015 à Calme, et lève avec pompe = 11', () => {
  const P = parametres({}, 1);
  const calme = controlerStabilite(P, 0.1);
  assert.ok(Math.abs(calme[0] - 0.125) < 1e-12 && Math.abs(calme[1] - 0.015) < 1e-12, `${calme}`);
  const fort = parametres({}, 1); appliquerReglage(fort, 'cran', 4, fort.entretien.slice());
  const f = controlerStabilite(fort, 0.1);
  assert.ok(Math.abs(f[0] - 0.425) < 1e-12 && Math.abs(f[1] - 0.06) < 1e-12, `${f}`);
  assert.throws(() => controlerStabilite({ ...P, pompe: 11 }, 0.1), /stabilité/);
  // un lieu qui échoue est refusé : un lieu dont la notion cran est ouverte se contrôle au cran Fort (qui passe)
  const d = eveil(); d.notions = ['appel', 'cran'];
  assert.doesNotThrow(() => chargerLieu(d));
});
