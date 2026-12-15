// La décision du robot du banc du J2 (tools/banc/jalon2.mjs ; cahier du jalon 2, § 7.10, J2-60 ; décision 90 c) : le
// robot joue l'automate à l'écran. Il lit ce que l'écran montre, window.__v2.observer() relu en JSON (EXPR_OBSERVER : les
// tableaux typés de la carte deviennent des tableaux simples), et décide par la politique à l'écran du lieu
// (creerPolitiqueEcran de src/interface/automates/politiques-ecran.js ; deciderEcran à Éveil), aux mêmes instants que
// l'automate à l'écran : le tic 0, les fins de pouls, la pioche ouverte. Une politique neuve par lieu et par essai (sa
// mémoire est celle d'une partie) ; un instant n'est décidé qu'une fois.
import { creerPolitiqueEcran, LIEUX_ECRAN_J2 } from '../../src/interface/automates/politiques-ecran.js';
import { deciderEcran } from '../../src/interface/automates/ecran.js';
import { decide } from '../../src/interface/automates/scripte.js';

/** Le remplaçant de JSON.stringify : un tableau typé devient un tableau simple. */
export const remplacant = (k, v) => (ArrayBuffer.isView(v) ? Array.from(v) : v);
/** L'expression que le robot évalue dans la page : observer() en JSON (la page n'importe rien du robot). */
export const EXPR_OBSERVER = 'JSON.stringify(window.__v2.observer(), (k, v) => (ArrayBuffer.isView(v) ? Array.from(v) : v))';
/** La sortie d'observer() relue depuis son JSON (null si la page n'en a pas). */
export const relireObservation = json => (json ? JSON.parse(json) : null);

/**
 * Le décideur du robot. `decider(o, lieu, essai)` : `o` la sortie d'observer() relue ; rend les commandes de la politique
 * à l'écran à un instant de décision encore non décidé (tableau, vide s'il n'y a rien à jouer), null sinon.
 */
export function creerRobotEcran() {
  let cle = null, politique = null;
  const vus = new Set(), sortie = [];
  return {
    decider(o, lieu, essai) {
      if (!o) return null;
      const k = `${lieu}:${essai}`;
      if (k !== cle) {
        cle = k; vus.clear();
        politique = LIEUX_ECRAN_J2.includes(lieu) ? creerPolitiqueEcran(lieu) : lieu === 'eveil' ? { decider: deciderEcran } : null;
      }
      if (politique === null) return null;
      const pioche = !!(o.pioche && o.pioche.etat === 1), instant = `${o.tic}:${pioche ? 1 : 0}`;
      if ((!decide(o.tic) && !pioche) || vus.has(instant)) return null;
      vus.add(instant);
      const n = politique.decider(o, sortie);
      return sortie.slice(0, n).map(c => ({ ...c }));
    },
    /** La pioche restée ouverte (son geste a manqué) : son instant se décidera de nouveau. */
    oublierPioche() { for (const v of [...vus]) if (v.endsWith(':1')) vus.delete(v); },
  };
}
