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
import { execFile } from 'node:child_process';
import { fileURLToPath } from 'node:url';

// Troisième contrôle du lot C, arbitrage 2 du 08/12 à 3 h 30 : la même règle avec un panneau ouvert — la carte de lecture,
// la question « Remplacer quelle épingle ? » et une feuille (celle du cœur). Le modèle d'un panneau n'est refait que quand
// son contenu change, et la mesure est amortie : en moyenne sur les 2 000 redessins de la même vue qui change (la trame
// suivante à chaque redessin).
// Quatrième contrôle du lot C, arbitrage 2 du 08/12 à 4 h 15 (limite écrite) : au plus 128 octets par redessin en moyenne
// sur 2 000 redessins, 0 ramassage, pour toutes les variantes connues d'un panneau : carte de lecture au centre et sur un
// flocon (F1), au doigt et à la souris ; question ; feuille ; chacune sur les fenêtres de trames 400 à 499 et 1 000 à
// 1 099. Le seuil de 64 octets reste celui du cas sans panneau, sur les deux fenêtres. (À 60 images par seconde, 128 octets
// font moins de 8 Kio/s ; le coût de J1-21 est l'attente de la carte, pas le ramasse-miettes.) Chaque variante tourne dans
// son processus ; quatre à la fois (la mesure ne dépend pas de la charge : --no-concurrent-recompilation).
const SANS_PANNEAU = 64, AVEC_PANNEAU = 128;
function mesurer(panneau, options) {
  return new Promise((resoudre, rejeter) => {
    execFile(process.execPath, ['--expose-gc', '--no-concurrent-recompilation', '--min-semi-space-size=64',
      fileURLToPath(new URL('./aides/allocations-ecran.mjs', import.meta.url)), '2000', ...(panneau ? [panneau] : []), ...options, '--court'],
    { encoding: 'utf8', timeout: 110000 }, (erreur, sortie, erreurs) => (erreur ? rejeter(new Error(`${erreur.message}\n${erreurs}`)) : resoudre(sortie)));
  }).then(sortie => {
    const m = JSON.parse(sortie.trim().split('\n')[0]);
    assert.equal(m.redessins, 2000);
    assert.equal(m.panneau, panneau || 'aucun');
    assert.equal(m.ramassages, 0, sortie);
    const seuil = panneau ? AVEC_PANNEAU : SANS_PANNEAU;
    assert.ok(m.parRedessin <= seuil, `${panneau || 'aucun panneau'} ${options.join(' ')} : ${m.parRedessin.toFixed(1)} octets par redessin (seuil ${seuil})\n${sortie}`);
    return m;
  });
}

const VARIANTES = [
  ['aucun panneau', '', []],
  ['carte de lecture au centre, au doigt', 'lecture', []],
  ['carte de lecture au centre, à la souris', 'lecture', ['--souris']],
  ['carte de lecture sur un flocon (F1), au doigt', 'lecture', ['--sur', 'flocon']],
  ['carte de lecture sur un flocon (F1), à la souris', 'lecture', ['--sur', 'flocon', '--souris']],
  ['question « Remplacer quelle épingle ? »', 'question', []],
  ['feuille du cœur', 'feuille', []],
];
test('écran : un redessin alloue au plus 64 octets sans panneau et au plus 128 avec un panneau ouvert, 0 ramassage (2 000 redessins d\'une vue d\'Éveil réelle qui change, toutes les variantes)', { concurrency: 4 }, async t => {
  const essais = [];
  for (const debut of [1000, 400]) {
    for (const [nom, panneau, options] of VARIANTES) {
      essais.push(t.test(`${nom}, trames ${debut} à ${debut + 99}`, () => mesurer(panneau, [...options, '--debut', String(debut)])));
    }
  }
  await Promise.all(essais);
});
