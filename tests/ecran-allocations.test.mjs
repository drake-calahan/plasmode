// Second contrôle du lot C, arbitrage 1 du 08/12 (J1-21, allocation) : un redessin de l'écran n'alloue rien — scene,
// lentilles.dessiner, modeleHud et hud.image (avec actives() du suivi des premières apparitions, que ecran() de
// principal.js appelle aussi). Mesuré dans un processus à part (tests/aides/allocations-ecran.mjs) : 2 000 redessins d'une
// vue d'Éveil réelle qui change (100 trames de suite d'une partie jouée, la trame suivante à chaque redessin ; la moitié
// avec la lentille Flux), après chauffe, sous --expose-gc (le tas ramassé avant la mesure), --no-concurrent-recompilation
// (l'optimisation ne dépend pas de la charge) et --min-semi-space-size=64 (aucun ramassage pendant la mesure). Seuil : au
// plus 64 octets par redessin, pour l'imprécision de la mesure (les textes qui changent vraiment, l'addition d'un pouls
// neuf, se refont). Seuils relevés depuis par les arbitrages écrits plus bas (le dernier : 96 et 256 octets).
import test from 'node:test';
import assert from 'node:assert/strict';

// Troisième contrôle du lot C, arbitrage 2 du 08/12 à 3 h 30 : la même règle avec un panneau ouvert — la carte de lecture,
// la question « Remplacer quelle épingle ? » et une feuille (celle du cœur). Le modèle d'un panneau n'est refait que quand
// son contenu change, et la mesure est amortie : en moyenne sur les 2 000 redessins de la même vue qui change (la trame
// suivante à chaque redessin).
// Quatrième contrôle du lot C, arbitrage 2 du 08/12 à 4 h 15 : toutes les variantes connues d'un panneau (carte de lecture
// au centre et sur un flocon (F1), au doigt et à la souris ; question ; feuille), chacune sur les fenêtres de trames 400 à
// 499 et 1 000 à 1 099, 0 ramassage. Chaque variante tourne dans son processus ; quatre à la fois (la mesure ne dépend pas
// de la charge : --no-concurrent-recompilation).
// Cinquième contrôle du lot C, arbitrage 4 du 08/12 à 4 h 45 (limite finale) : au plus 256 octets par redessin avec un
// panneau et 96 sans panneau, 0 ramassage, sur toutes les fenêtres de 200 à 1 800 par pas de 100 (moins de 16 Kio/s à 60
// images par seconde ; le coût de J1-21 est l'attente de la carte). npm test garde les deux fenêtres 400 et 1 000 à ces
// seuils ; le balayage complet est la batterie tools/balayage-allocations.mjs, hors npm test, qui partage ces seuils et
// ces variantes.
// Contre-épreuve de S1-2c1 (docs/v2/s1/contre-s1-2c1.md, D3) : la variante « route », trois Routes à la fois (l'une qu'on trace, l'une qui
// attend le tic suivant, l'une posée), sans panneau : le même seuil de 96 octets, « aucun octet de plus avec une Route ».
// Tâche S1-2c3 : la variante « relier », un Relier posé, un autre parti, et le Cœur armé dont les cellules s'éclairent, au même seuil.
import { SEUIL_SANS_PANNEAU, SEUIL_AVEC_PANNEAU, VARIANTES, mesurer as mesurerFenetre } from '../tools/balayage-allocations.mjs';

async function mesurer(panneau, options, debut) {
  const m = await mesurerFenetre(panneau, options, debut);
  const texte = JSON.stringify(m);
  assert.equal(m.redessins, 2000);
  assert.equal(m.panneau, panneau || 'aucun');
  assert.equal(m.debut, debut);
  assert.equal(m.ramassages, 0, texte);
  const seuil = panneau ? SEUIL_AVEC_PANNEAU : SEUIL_SANS_PANNEAU;
  if (options.includes('--route')) assert.deepEqual(m.route, [3, 9], `les trois Routes sont à l'écran : leurs chemins, leurs jalons\n${texte}`);
  if (options.includes('--relier')) assert.ok(m.relier[0] === 1 && m.relier[1] === 1 && m.relier[2] > 20, `les deux Relier et les cellules du Cœur sont à l'écran\n${texte}`);
  assert.ok(m.parRedessin <= seuil, `${panneau || 'aucun panneau'} ${options.join(' ')}, trames ${debut} : ${m.parRedessin.toFixed(1)} octets par redessin (seuil ${seuil})\n${texte}`);
  return m;
}

test('écran : un redessin alloue au plus 96 octets sans panneau et au plus 256 avec un panneau ouvert, 0 ramassage (2 000 redessins d\'une vue d\'Éveil réelle qui change, toutes les variantes, fenêtres 400 et 1 000)', { concurrency: 4 }, async t => {
  assert.deepEqual([SEUIL_SANS_PANNEAU, SEUIL_AVEC_PANNEAU], [96, 256], 'les seuils de l\'arbitrage du 08/12 à 4 h 45');
  // formes d'avant : 7 variantes (S1-2c1), « sans panneau, quatre lectures, question, feuille » ; 8 (S1-2c3), la Route de plus
  assert.equal(VARIANTES.length, 9, 'sans panneau, quatre lectures, question, feuille, Route, Relier et le Cœur');
  const essais = [];
  for (const debut of [1000, 400]) {
    for (const [nom, panneau, options] of VARIANTES) {
      essais.push(t.test(`${nom}, trames ${debut} à ${debut + 99}`, () => mesurer(panneau, options, debut)));
    }
  }
  await Promise.all(essais);
});
