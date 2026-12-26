// PLASMODE v2 — les mots des signes de la carte (lot T2b-4, décisions 204 et 206) : ce que dit la souris au repos, le doigt posé ou la feuille de ce qui est dessiné. Une phrase
// par état ; aucun ne s'écrit plus sur la carte. Tous les temps en secondes (206 b, 4).
import { combat } from './ressenti.js';
import { nomSouche } from './acte1.js';

/** Un combat (ressenti.js, modele.combats) : qui perd, contre quoi, et en combien de temps au plus. */
export const phraseCombat = q => `${combat(q, false, true)}.`;
/** Deux corps se touchent, et personne n'y perd. */
export const frontCalme = souche => `Tu touches ${nomSouche(souche)} ici : personne n'y perd.`;
