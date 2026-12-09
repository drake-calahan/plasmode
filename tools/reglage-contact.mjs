// PLASMODE v2 — préchargement de mesure (décision 55 du cahier du jalon 2) : pose REGLAGE_CONTACT (contact.js) depuis la
// variable d'environnement PLASMODE_CONTACT = « r0,kC[,force[,mordant]] » (mordant : décision 68) avant tout essai, pour rejouer les essais J2-01 a à f
// à un point de la grille de tools/percee.mjs (--grille). Outil de mesure seulement : le jeu et npm test ne le chargent
// jamais.
//
//   PLASMODE_CONTACT=1,0.667 node --import ./tools/reglage-contact.mjs --test tests/contact.test.mjs
//
// (l'essai J2-01 f compare le champ 21 à CONTACT.kC, la constante du cahier : à un autre kC, il échoue par construction ;
// percee.mjs --grille le dit à part)

import { REGLAGE_CONTACT } from '../src/logique/contact.js';

const texte = process.env.PLASMODE_CONTACT;
if (texte) {
  const [r0, kC, force, mordant = 1] = texte.split(',').map(Number);
  if (!(r0 >= 0 && kC > 0 && mordant > 0)) throw new RangeError(`reglage-contact.mjs : PLASMODE_CONTACT ${texte} (r0 ≥ 0, kC > 0, mordant > 0)`);
  REGLAGE_CONTACT.r0 = r0; REGLAGE_CONTACT.kC = kC; REGLAGE_CONTACT.force = force | 0; REGLAGE_CONTACT.mordant = mordant;
}
