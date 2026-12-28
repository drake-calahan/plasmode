// Aide des essais (lot T2b-2, décision 253 a) : dans l'essai qui l'importe, Premier contact est celui d'avant la décision, le flocon du centre à 108 S par cellule et celui d'Azur à 40.
//
// Un essai qui rejoue une partie donnée (celle d'un joueur neuf, d'un journal, la graine et le tic d'un relevé) garde une règle ou une phrase, pas les deux nombres du lieu : sur le lieu neuf, l'instant qu'il
// regarde n'arrive plus. Il le garde ici tel quel, sur le lieu où il a été vu. Ce qui juge le lieu livré (le Scripté et J2-38, les campagnes, la page, l'arène à l'écran, donnees-lieux) ne l'importe pas.
//
// À importer en premier : tout ce qui lit src/logique/lieux/contact.json ensuite, dans ce processus et dans ceux qu'il lance, lit le lieu d'avant. Rien d'autre ne change : ni une règle, ni un autre lieu.
// Une table de mutations (tools/sondes/mutations-*.mjs) lit le fichier tel qu'il est écrit, pour y trouver ses motifs.
import fs from 'node:fs';
import { syncBuiltinESMExports } from 'node:module';
import { avant253 } from '../../tools/moteurs/lieux-s1.js';

const lire = fs.readFileSync, CONTACT = /[\\/]src[\\/]logique[\\/]lieux[\\/]contact\.json$/, MUTATIONS = /[\\/]mutations-[^\\/]*$/.test(process.argv[1] ?? '');
fs.readFileSync = (chemin, ...options) => {
  if (MUTATIONS || !CONTACT.test(chemin instanceof URL ? chemin.pathname : String(chemin))) return lire(chemin, ...options);
  const texte = JSON.stringify(avant253(JSON.parse(lire(chemin, 'utf8'))));
  return options.length > 0 ? texte : Buffer.from(texte);
};
syncBuiltinESMExports();
if (!(process.env.NODE_OPTIONS ?? '').includes(import.meta.url)) process.env.NODE_OPTIONS = `${process.env.NODE_OPTIONS ?? ''} --import=${import.meta.url}`.trim();
