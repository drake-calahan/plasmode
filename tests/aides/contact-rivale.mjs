// Une scène de l'acte II à une rivale qui se sert de la notion fermée (contre-épreuve du lot A1, D2 ; docs/v2/j3/contre-a1.md,
// sonde ca1/rivale.mjs) : Premier contact (src/logique/lieux/contact.json) passé à l'acte II, la rivale Azur gardée, la
// notion `notion` ouverte au lieu, au joueur et à la rivale, l'objectif `sortie` de rayon 12 autour du départ du joueur
// (22, 57). Le dédale, Carmin, Mer de sel et L'étau ne sont pas chargeables avant leurs lots (L2, L3, L5, L7) : c'est la
// scène la plus proche où une rivale emploie une notion que l'arène ferme. Rend des données de lieu neuves.
import { readFileSync } from 'node:fs';
import { JETONS_ACTE_II } from '../../src/logique/intention.js';
import { sansS1 } from '../../tools/moteurs/lieux-s1.js';

export function lieuRivale({ notion = 'deplacerCoeur', fin = 1800 } = {}) {
  const d = sansS1(JSON.parse(readFileSync(new URL('../../src/logique/lieux/contact.json', import.meta.url), 'utf8')));  // (S1 : sans les données S1 du lieu)
  d.nom = 'essaiRivale'; d.acte = 2; d.nutriments = 2; d.succession = false; d.pioche = false; d.fin = fin;
  if (!d.notions.includes(notion)) d.notions = [...d.notions, notion];
  for (const r of d.rivales) { r.jetons = JETONS_ACTE_II; if (!r.notions.includes(notion)) r.notions = [...r.notions, notion]; }
  d.objectif = { type: 'sortie', zone: { cx: 22, cy: 57, rayon: 12 } };
  return d;
}
