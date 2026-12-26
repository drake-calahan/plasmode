// PLASMODE v2 — l'épingle Tenir (sprint S1, docs/v2/s1/SPEC.md § 2.6 et § 2.7 ; lot S1-1b, décision 151 a et c). Une épingle
// de type 6 (TYPE_TENIR, intention.js), posée par l'ordre « tenir » d'appeler ou de remplacer : un jeton pris tant qu'elle
// tient, jamais atteinte, jamais usée. Son effet dépend de sa cible, lue à chaque fois sur la carte (aucun état de plus) :
// - sur un gisement non épuisé : elle attire comme une épingle Prendre, avant comme après la tenue (attireTenir, intention.js) ;
// - sinon, sur le corps : dans Z, les cellules de l'organisme du disque euclidien de rayon RAYON_TENIR autour d'elle (murs
//   ignorés), les veines descendent FACTEUR_TENIR fois moins vite : τDown × 4 par le point d'appel masqueDescente (décision
//   58), à l'étape « veines ». Une arête est celle de sa cellule de tête i (4·i + k), comme dans la forme mesurée (E5 de la
//   proposition A). Rien d'autre : ni attrait, ni prix, ni règle de coupe (T2).
// Le passage d'un Relier tenu (décision 164 f du J3 ; relier.js) descend de même, sur ses seules cellules au corps : ni rayon, ni voisines.

import { attireTenir, TYPE_TENIR, TYPE_RELIER } from './intention.js';
import { gisementRevele } from './sol.js';

/** Le rayon de Z (cellules, à vol d'oiseau, borne comprise) et le facteur de τDown dans Z (Choix A4 : ceux d'E5). */
export const RAYON_TENIR = 6, FACTEUR_TENIR = 4;

/**
 * La cellule (x, y) convient-elle à Tenir pour `org` ? Une cellule de son corps, ou une cellule d'un gisement révélé et non
 * épuisé où il a au moins une cellule.
 */
export function cibleTenir(monde, org, x, y) {
  const i = y * monde.L + x;
  if (monde.proprio[i] === org.id) return true;
  const g = monde.gisement[i];
  if (g === 0 || !gisementRevele(monde, g, org) || monde.etat.gisements[g].epuise) return false;
  const liste = org.liste, gisement = monde.gisement;
  for (let a = 0; a < org.n; a++) if (gisement[liste[a]] === g) return true;
  return false;
}

/**
 * Le point d'appel masqueDescente (appels.js), posé dans un lieu qui ouvre Tenir ou Relier : facteur[4·i + k] ← FACTEUR_TENIR pour les
 * cellules i de Z de chaque épingle Tenir de l'organisme o posée sur son corps, et du passage de chacun de ses Relier tenus. Sans allocation.
 */
export function masquerTenir(monde, o, facteur) {
  const liste = monde.organismes[o].etat.intentions, { L, H, proprio } = monde, r2 = RAYON_TENIR * RAYON_TENIR;
  for (let a = 0; a < liste.length; a++) {
    const e = liste[a];
    if (e.type === TYPE_RELIER && e.tenu === 1) masquerPassage(proprio, o, e.chemin, facteur);
    if (e.type !== TYPE_TENIR || attireTenir(monde, e)) continue;
    const y0 = Math.max(0, e.y - RAYON_TENIR), y1 = Math.min(H - 1, e.y + RAYON_TENIR);
    const x0 = Math.max(0, e.x - RAYON_TENIR), x1 = Math.min(L - 1, e.x + RAYON_TENIR);
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const dx = x - e.x, dy = y - e.y, i = y * L + x;
      if (proprio[i] !== o || dx * dx + dy * dy > r2) continue;
      const b = 4 * i;
      facteur[b] = FACTEUR_TENIR; facteur[b + 1] = FACTEUR_TENIR; facteur[b + 2] = FACTEUR_TENIR; facteur[b + 3] = FACTEUR_TENIR;
    }
  }
}
// les cellules du passage `chemin` qui sont au corps de l'organisme o (164 f)
function masquerPassage(proprio, o, chemin, facteur) {
  for (let k = 0; k < chemin.length; k++) {
    if (proprio[chemin[k]] !== o) continue;
    const b = 4 * chemin[k];
    facteur[b] = FACTEUR_TENIR; facteur[b + 1] = FACTEUR_TENIR; facteur[b + 2] = FACTEUR_TENIR; facteur[b + 3] = FACTEUR_TENIR;
  }
}
