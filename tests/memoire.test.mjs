// Mémoire (cahier des charges, § 6, test 6) : le tas ne grandit pas sur 3 000 tics après échauffement.
// La partie de référence (graine 7, joueur scripté) est jouée dans un processus à part, lancé avec --expose-gc pour
// mesurer le tas après un ramassage complet, et avec --jitless : le compilateur à la volée garde, lui, le code qu'il
// compile et ce qu'il apprend des types (mesuré sur cette partie, avec lui : 60 à 90 Ko par 3 000 tics tant qu'il
// compile encore, en code, en données de code et en retours de types), ce qui n'est pas de la mémoire du programme.
// Ce que le programme garde légitimement : le journal des commandes (une entrée par commande appliquée) et les
// événements publiés, que l'interface consommera et que personne ne vide ici.
// Seuil : 16 Kio (ce que V8 garde après un ramassage varie de quelques kilooctets d'une mesure à l'autre : 1,4 à 3,1 Ko
// mesurés sur 3 000 tics, avec une ou six commandes et autant d'événements), plus 1 Kio par entrée de journal ou
// événement ajouté (un tel objet fait moins de 200 octets). Une fuite de 10 octets par tic le dépasserait.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { avancer } from '../src/logique/monde.js';
import { sceneReference, creerJoueurPrototype } from '../src/logique/scenes.js';

const CHAUFFE = 1000, TICS = 3000;

function enfant() {
  const { monde, org } = sceneReference({ graine: 7 }), joueur = creerJoueurPrototype(monde, org);
  const pas = () => { joueur.tic(); avancer(monde); };
  const tas = () => { globalThis.gc(); globalThis.gc(); return process.memoryUsage().heapUsed; };
  for (let t = 0; t < CHAUFFE; t++) pas();
  const h0 = tas(), journal = monde.journal.length, evenements = monde.evenements.length, n0 = org.n;
  for (let t = 0; t < TICS; t++) pas();
  const h1 = tas();
  process.stdout.write(JSON.stringify({ croissance: h1 - h0, journal: monde.journal.length - journal, evenements: monde.evenements.length - evenements, cellules: [n0, org.n] }));
}

if (process.argv.includes('--enfant')) enfant();
else test('mémoire : le tas ne grandit pas sur 3 000 tics après échauffement (partie de référence, sans compilateur à la volée)', () => {
  const r = spawnSync(process.execPath, ['--expose-gc', '--jitless', fileURLToPath(import.meta.url), '--enfant'], { encoding: 'utf8', timeout: 110000 });
  assert.equal(r.status, 0, r.stderr);
  const m = JSON.parse(r.stdout), seuil = 16 * 1024 + 1024 * (m.journal + m.evenements);
  assert.ok(m.cellules[1] > 2 * m.cellules[0], `le corps a poussé pendant la mesure : ${JSON.stringify(m)}`);
  assert.ok(m.croissance <= seuil, `croissance du tas ${m.croissance} octets, seuil ${seuil} : ${JSON.stringify(m)}`);
});
