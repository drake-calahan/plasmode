// PLASMODE v2 — les politiques de l'automate à l'écran au J2 (cahier du jalon 2, § 2.2, J2-36 ; décision 90 d). Chaque
// lieu du J2 joue la politique de son Scripté (politique-detour.js, politique-contact.js, politique-lampe.js, avec la parade
// de chacun : décisions 87, 86 et 89, et la pioche de La lampe), réécrite sur ce qu'observer() rend : la politique lit la
// vue observée (vue-observee.js), refaite de la seule sortie d'observer(vue, { j2: true }), et la distance d'écran de ses
// cellules (distancesCorps sur cette vue). Éveil garde la politique de l'automate à l'écran du J1 (deciderEcran).
// Les décisions se prennent au tic 0, aux fins de pouls et sur la première trame où la pioche est ouverte (scripte.js).
import { distancesCorps } from '../vue-ecran.js';
import { creerVueObservee } from './vue-observee.js';
import { decide } from './scripte.js';
import { politiqueDetour, creerMemoireDetour } from './politique-detour.js';
import { politiqueContact, creerMemoireContact } from './politique-contact.js';
import { politiqueLampe, creerMemoireLampe } from './politique-lampe.js';

/** Les lieux du J2 dont l'automate à l'écran a une politique. */
export const LIEUX_ECRAN_J2 = Object.freeze(['detour', 'contact', 'lampe']);

/**
 * La politique à l'écran du lieu `lieu` ('detour', 'contact' ou 'lampe') ; `options` : celles du Scripté (contact : sort ;
 * lampe : curiosite, avance, parade). Rend `{ decider(o, sortie), memoire, vue() }` : decider remplit `sortie` (vidée
 * d'abord) des commandes de la politique pour la sortie d'observer `o`, et rend leur nombre ; vue() rend la dernière vue
 * observée (pour le relevé de J2-52).
 */
export function creerPolitiqueEcran(lieu, options = {}) {
  let politique, memoire;
  switch (lieu) {
    case 'detour': politique = politiqueDetour; memoire = creerMemoireDetour(); break;
    case 'contact': politique = politiqueContact; memoire = creerMemoireContact(options); break;
    case 'lampe': politique = politiqueLampe; memoire = creerMemoireLampe(options); break;
    default: throw new RangeError(`creerPolitiqueEcran : lieu « ${lieu} » (${LIEUX_ECRAN_J2.join(', ')})`);
  }
  const vo = creerVueObservee();
  let distances = new Int32Array(0), derniere = null;
  return {
    memoire,
    vue: () => derniere,
    decider(o, sortie) {
      sortie.length = 0;
      if (!decide(o.tic) && !(o.pioche && o.pioche.etat === 1)) return 0;
      const v = vo.lire(o);
      if (distances.length < v.N) distances = new Int32Array(v.N);
      distancesCorps(v, distances);
      derniere = v;
      return politique(v, distances, sortie, memoire);
    },
  };
}
