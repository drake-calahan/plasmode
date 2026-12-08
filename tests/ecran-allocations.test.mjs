// Second contrôle du lot C, arbitrage 1 du 08/12 (J1-21, allocation) : un redessin de l'écran n'alloue rien — scene,
// lentilles.dessiner, modeleHud et hud.image (avec actives() du suivi des premières apparitions, que ecran() de
// principal.js appelle aussi). Mesuré dans un processus à part (tests/aides/allocations-ecran.mjs) : 2 000 redessins d'une
// vue d'Éveil réelle qui change (100 trames de suite d'une partie jouée, la trame suivante à chaque redessin ; la moitié
// avec la lentille Flux), après chauffe, sous --expose-gc (le tas ramassé avant la mesure), --no-concurrent-recompilation
// (l'optimisation ne dépend pas de la charge) et --min-semi-space-size=64 (aucun ramassage pendant la mesure). Seuil : au
// plus 64 octets par redessin, pour l'imprécision de la mesure (les textes qui changent vraiment, l'addition d'un pouls
// neuf, se refont).
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

// Troisième contrôle du lot C, arbitrage 2 du 08/12 à 3 h 30 : la même règle avec un panneau ouvert — la carte de lecture,
// la question « Remplacer quelle épingle ? » et une feuille (celle du cœur). Le modèle d'un panneau n'est refait que quand
// son contenu change, et la mesure est amortie : au plus 64 octets par redessin en moyenne sur les 2 000 redessins de la
// même vue qui change (la trame suivante à chaque redessin), pour chacun des trois panneaux.
function mesurer(panneau) {
  const r = spawnSync(process.execPath, ['--expose-gc', '--no-concurrent-recompilation', '--min-semi-space-size=64',
    fileURLToPath(new URL('./aides/allocations-ecran.mjs', import.meta.url)), '2000', ...(panneau ? [panneau] : [])], { encoding: 'utf8', timeout: 110000 });
  assert.equal(r.status, 0, r.stderr);
  const m = JSON.parse(r.stdout.trim().split('\n')[0]);
  assert.equal(m.redessins, 2000);
  assert.equal(m.panneau, panneau || 'aucun');
  assert.equal(m.ramassages, 0, r.stdout);
  assert.ok(m.parRedessin <= 64, `${panneau || 'aucun panneau'} : ${m.parRedessin.toFixed(1)} octets par redessin\n${r.stdout}`);
}

test('écran : un redessin alloue au plus 64 octets (2 000 redessins d\'une vue d\'Éveil réelle qui change)', () => mesurer(''));
test('écran : avec la carte de lecture ouverte, au plus 64 octets par redessin en moyenne', () => mesurer('lecture'));
test('écran : avec la question « Remplacer quelle épingle ? » ouverte, au plus 64 octets par redessin en moyenne', () => mesurer('question'));
test('écran : avec une feuille ouverte (le cœur), au plus 64 octets par redessin en moyenne', () => mesurer('feuille'));
