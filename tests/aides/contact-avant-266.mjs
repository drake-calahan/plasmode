// Aide des essais (lot T2b-22, décision 266 a et b) : dans l'essai qui l'importe, Premier contact est celui d'avant la décision : [Hâter] n'y est pas, et le Trésor y part de 0. Même usage, mêmes raisons et mêmes
// limites que contact-avant-253.mjs, pour les essais qui rejouent une partie vue entre les deux décisions (253 a, puis 266) ; celle d'avant 253 rend aussi le lieu d'avant 266. À importer en premier.
import fs from 'node:fs';
import { syncBuiltinESMExports } from 'node:module';
import { avant266 } from '../../tools/moteurs/lieux-s1.js';

const lire = fs.readFileSync, CONTACT = /[\\/]src[\\/]logique[\\/]lieux[\\/]contact\.json$/, MUTATIONS = /[\\/]mutations-[^\\/]*$/.test(process.argv[1] ?? '');
fs.readFileSync = (chemin, ...options) => {
  if (MUTATIONS || !CONTACT.test(chemin instanceof URL ? chemin.pathname : String(chemin))) return lire(chemin, ...options);
  const texte = JSON.stringify(avant266(JSON.parse(lire(chemin, 'utf8'))));
  return options.length > 0 ? texte : Buffer.from(texte);
};
syncBuiltinESMExports();
if (!(process.env.NODE_OPTIONS ?? '').includes(import.meta.url)) process.env.NODE_OPTIONS = `${process.env.NODE_OPTIONS ?? ''} --import=${import.meta.url}`.trim();
