// PLASMODE v2 : deux choses se disputent le doigt (décision 260 e du cahier du J3, tâche T2b-20). Un joueur neuf visait le sol à côté d'Azur, ou à côté d'une de ses épingles : l'aimant du doigt lui ouvrait la feuille de
// la voisine, et l'ordre ne partait pas. Relevé d'avant (tools/sondes/sol-260.mjs, 390 × 844) : à 24 px au plus d'une épingle à lui, l'Appel voulu était perdu 62 fois sur 100. La loupe tranche, comme entre deux épingles.
import { ECHELLE_LOUPE, RAYON_EPINGLE } from './selection.js';
import { gisementDe } from './vue-ecran.js';
import { PORTEE_PEAU } from './visee.js';
import { PROPRIO_LIBRE } from './lecteur-trame.js';
import { formeEmporte, partTouchee } from './branche.js';

/** Le doigt est sur une épingle à tant de px du bord de sa goutte (selection.js, DESSUS). */
const DESSUS = 4;
/**
 * Au point `w` (pointVise), le sol libre et une chose voisine se disputent-ils le doigt ? Rend les candidats de la loupe, la voisine en tête, ou null. `sel` : la sélection ; `rivale` : celle que le doigt viserait
 * (rivaleVisee), ou null ; `cible` : ce qu'un Appel viserait là (cibleAppel), ou null. La chose est sous le doigt : une épingle à DESSUS px, une rivale à PORTEE_PEAU cellules ; plus loin, l'aimant seul la tient. Une épingle
 * et son propre flocon ne se disputent rien : il est déjà appelé. Rien non plus quand la carte est assez grande pour viser (ECHELLE_LOUPE).
 */
export function solDispute(vue, w, echelle, sel, rivale, cible) {
  const x = Math.floor(w.x), y = Math.floor(w.y);
  if (cible === null || !(echelle < ECHELLE_LOUPE) || x < 0 || y < 0 || x >= vue.W || y >= vue.H || vue.proprio[y * vue.W + x] !== PROPRIO_LIBRE) return null;
  if (rivale !== null) return rivale.distance > PORTEE_PEAU ? [rivale, ...sel.candidats.filter(c => c.genre !== 'rivale')] : null;
  const c = sel.candidats[0]; if (c === undefined) return null;
  if (c.genre === 'epingle') { const g = cible.typeAppel === 'gisement' ? gisementDe(vue, cible.y * vue.W + cible.x) : -1; return c.bord > DESSUS && (g < 0 || g !== gisementDe(vue, c.y * vue.W + c.x)) ? sel.candidats : null; }
  return c.genre === 'epingleRivale' && c.distance - RAYON_EPINGLE > DESSUS ? sel.candidats : null;
}

/**
 * (T2b-24) Le doigt au point `w` est sur la cellule `m` de ton corps relié, ou tout contre elle, et l'aimant tient les formes `C` de ton corps : lesquelles sont sous le doigt ? Rend `{ candidats, loupe }`.
 * Une forme est sous le doigt à DESSUS px, ou à une cellule ; plus loin, l'aimant seul la tient, et la cellule touchée passe avant : `candidats` vide, le bras de `m` répond. Une seule forme sous le doigt : la
 * sienne, si le doigt est dessus ou si elle emporte `m` avec elle ; sinon deux choses se disputent le doigt, et `loupe` est vrai. Carte assez grande pour viser, ou à la croix (`viser`), `m` répond.
 * Forme d'avant : la première forme à l'aimant, à 14 px au doigt : 608 fiches sur 2 351 n'étaient pas celle de la cellule touchée, et 140 aperçus de [Rétracter] sur 3 076 ne la retiraient pas (tools/sondes/bon-bras-254.mjs).
 */
export function formesSousLeDoigt(vue, w, echelle, C, m, viser = !(echelle < ECHELLE_LOUPE)) {
  const pres = C.filter(c => c.distance <= 1 || c.distance * echelle <= DESSUS), dessus = pres.filter(c => c.distance === 0);
  if (dessus.length > 0) return { candidats: viser ? [...dessus, ...pres.filter(c => c.distance > 0)] : pres, loupe: false };
  const siennes = pres.filter(c => formeEmporte(vue, c.rang, partTouchee(vue, c.rang, w.x, w.y), m));
  return viser ? { candidats: siennes, loupe: false } : { candidats: pres, loupe: pres.length > 0 && siennes.length === 0 };
}
