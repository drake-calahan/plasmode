// PLASMODE v2 : deux choses se disputent le doigt (décision 260 e du cahier du J3, tâche T2b-20). Un joueur neuf visait le sol à côté d'Azur, ou à côté d'une de ses épingles : l'aimant du doigt lui ouvrait la feuille de
// la voisine, et l'ordre ne partait pas. Relevé d'avant (tools/sondes/sol-260.mjs, 390 × 844) : à 24 px au plus d'une épingle à lui, l'Appel voulu était perdu 62 fois sur 100. La loupe tranche, comme entre deux épingles.
import { ECHELLE_LOUPE, RAYON_EPINGLE } from './selection.js';
import { gisementDe } from './vue-ecran.js';
import { PORTEE_PEAU } from './visee.js';
import { PROPRIO_LIBRE } from './lecteur-trame.js';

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
