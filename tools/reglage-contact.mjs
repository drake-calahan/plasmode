// PLASMODE v2 — préchargement de mesure (décision 55 du cahier du jalon 2) : pose REGLAGE_CONTACT (contact.js) depuis la
// variable d'environnement PLASMODE_CONTACT = « r0,kC[,force[,mordant[,paroiPerte]]] » (mordant : décision 68 ; paroiPerte,
// l'exposant de la paroi qui divise la perte : décision 71, celui du jeu par défaut) avant tout essai, pour rejouer les essais J2-01 a à f
// à un point de la grille de tools/percee.mjs (--grille). Outil de mesure seulement : le jeu et npm test ne le chargent
// jamais.
//
//   PLASMODE_CONTACT=1,0.667 node --import ./tools/reglage-contact.mjs --test tests/contact.test.mjs
//
// (depuis la décision 71, l'essai J2-01 f compare le champ 21 au kC et à l'exposant en jeu : il ne tombe plus par
// construction à un autre kC)

import { REGLAGE_CONTACT } from '../src/logique/contact.js';

const texte = process.env.PLASMODE_CONTACT;
if (texte) {
  const [r0, kC, force, mordant = 1, paroiPerte = REGLAGE_CONTACT.paroiPerte] = texte.split(',').map(Number);
  if (!(r0 >= 0 && kC > 0 && mordant > 0 && [0, 1, 2].includes(paroiPerte))) throw new RangeError(`reglage-contact.mjs : PLASMODE_CONTACT ${texte} (r0 ≥ 0, kC > 0, mordant > 0, paroiPerte 0, 1 ou 2)`);
  REGLAGE_CONTACT.r0 = r0; REGLAGE_CONTACT.kC = kC; REGLAGE_CONTACT.force = force | 0; REGLAGE_CONTACT.mordant = mordant; REGLAGE_CONTACT.paroiPerte = paroiPerte;
}
