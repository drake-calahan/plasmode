// PLASMODE v2 — les mots des signes de la carte (lot T2b-4, décisions 204 et 206) : ce que dit la souris au repos, le doigt posé ou la feuille de ce qui est dessiné. Une phrase
// par état ; aucun ne s'écrit plus sur la carte. Tous les temps en secondes (206 b, 4).
import { combat } from './ressenti.js';
import { nomSouche, epingleDans } from './acte1.js';
import { GENRES_INTENTION as G } from '../lecteur-trame.js';

/** Un combat (ressenti.js, modele.combats) : qui perd, contre quoi, et en combien de temps au plus. */
export const phraseCombat = q => `${combat(q, false, true)}.`;
/** Deux corps se touchent, et personne n'y perd. */
export const frontCalme = souche => `Tu touches ${nomSouche(souche)} ici : personne n'y perd.`;

// ---------------------------------------------------------------- ce qu'Azur annonce
const COUPES = new Map();
/** La seule alerte écrite sur la carte : « Coupe d'Azur dans 6 s ». Une chaîne par seconde, gardée : un redessin n'en refait pas. */
export function motCoupe(souche, secondes) {
  const cle = 1000 * souche + secondes; let t = COUPES.get(cle);
  if (t === undefined) COUPES.set(cle, t = epingleDans(G.coupeEtrangere, souche, 10 * secondes));
  return t;
}
/** Sa coupe, dans `tics`, et la parade du moment (textes/parades.js en dit plus, dans la feuille) ; `libre` : un Appel libre pour trancher. */
export const phraseCoupe = (souche, tics, libre) => `${epingleDans(G.coupeEtrangere, souche, tics)}. ${libre ? 'Pour la parer, tranche son bras près d\'ici.' : 'Aucun Appel libre pour trancher son bras : ton corps se refermera seul.'}`;
/** Le sort de ton cœur, dans `tics`. */
export const phraseSort = (souche, tics) => `${epingleDans(G.sort, souche, tics)}. Écarte-la de lui avant la fin du compte.`;
