// PLASMODE v2 — les politiques de l'automate à l'écran au J2 (cahier du jalon 2, § 2.2, J2-36 ; décision 90 d). Chaque
// lieu du J2 joue la politique de son Scripté (politique-detour.js, politique-contact.js, politique-lampe.js, avec la parade
// de chacun : décisions 87, 86 et 89, et la pioche de La lampe), réécrite sur ce qu'observer() rend : la politique lit la
// vue observée (vue-observee.js), refaite de la seule sortie d'observer(vue, { j2: true }), et la distance d'écran de ses
// cellules (distancesCorps sur cette vue). Éveil garde la politique de l'automate à l'écran du J1 (deciderEcran).
// Les décisions se prennent au tic 0, aux fins de pouls et sur la première trame où la pioche est ouverte (scripte.js).
// Acte II (cahier du jalon 3, partie 4 § 8.1, tâche 4 de chaque lot de lieu ; partie 5 § 5.3 ; J3-100) : Le dédale (lot L2,
// tâche 4) joue de même la politique de son Scripté (politique-dedale.js, ses options par défaut : garde et dehors,
// décision 115 a) sur la vue observée ; LIEUX_ECRAN_ACTE2 nomme les lieux de l'acte II qui ont la leur (tools/
// verifier-ecran.mjs les joue, POLITIQUES_ECRAN_ACTE2).
// Carmin (lot L3, tâche 4) joue de même la politique de son Scripté (politique-carmin.js, ses options : parade, jardinier,
// sansCiterne, cran) sur la vue observée ; chaque Retenue qu'il décide est notée par la vue observée (noterRetenue), le cran
// que la feuille du gisement montre après le geste (Choix du lot, vue-observee.js).
import { distancesCorps } from '../vue-ecran.js';
import { creerVueObservee } from './vue-observee.js';
import { decide } from './scripte.js';
import { politiqueDetour, creerMemoireDetour } from './politique-detour.js';
import { politiqueContact, creerMemoireContact } from './politique-contact.js';
import { politiqueLampe, creerMemoireLampe } from './politique-lampe.js';
import { politiqueDedale, creerMemoireDedale, COMMANDES_DEDALE } from './politique-dedale.js';
import { politiqueCarmin, creerMemoireCarmin, COMMANDES_CARMIN } from './politique-carmin.js';

/** Les lieux du J2 dont l'automate à l'écran a une politique. */
export const LIEUX_ECRAN_J2 = Object.freeze(['detour', 'contact', 'lampe']);
/** Les lieux de l'acte II dont l'automate à l'écran a une politique (lots L, tâche 4). */
export const LIEUX_ECRAN_ACTE2 = Object.freeze(['dedale', 'carmin']);
/**
 * (Lot L2-5, décision 118 a) Les types des commandes qu'émet le Scripté de chaque lieu de l'acte II qui a sa politique
 * (COMMANDES_DEDALE…) : ce que le Scripté du lieu « porte » pour le seuil « chaque commande paraît » de verifier-ecran.
 */
export const COMMANDES_SCRIPTE_ACTE2 = Object.freeze({ dedale: COMMANDES_DEDALE, carmin: COMMANDES_CARMIN });

/**
 * La politique à l'écran du lieu `lieu` ('detour', 'contact', 'lampe' ou, à l'acte II, 'dedale' et, lot L3 tâche 4, 'carmin') ; `options` : celles du
 * Scripté (contact : sort ; lampe : curiosite, avance, parade ; dedale : celles de creerMemoireDedale). Rend `{ decider(o, sortie), memoire, vue() }` : decider remplit `sortie` (vidée
 * d'abord) des commandes de la politique pour la sortie d'observer `o`, et rend leur nombre ; vue() rend la dernière vue
 * observée (pour le relevé de J2-52).
 */
export function creerPolitiqueEcran(lieu, options = {}) {
  let politique, memoire;
  switch (lieu) {
    case 'detour': politique = politiqueDetour; memoire = creerMemoireDetour(); break;
    case 'contact': politique = politiqueContact; memoire = creerMemoireContact(options); break;
    case 'lampe': politique = politiqueLampe; memoire = creerMemoireLampe(options); break;
    case 'dedale': politique = politiqueDedale; memoire = creerMemoireDedale(options); break;
    case 'carmin': politique = politiqueCarmin; memoire = creerMemoireCarmin(options); break;
    default: throw new RangeError(`creerPolitiqueEcran : lieu « ${lieu} » (${[...LIEUX_ECRAN_J2, ...LIEUX_ECRAN_ACTE2].join(', ')})`);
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
      const n = politique(v, distances, sortie, memoire);
      // (lot L3, tâche 4) le cran de chaque Retenue décidée, que la feuille montrera
      for (let k = 0; k < n; k++) if (sortie[k].type === 'retenue') vo.noterRetenue(sortie[k].gisement, sortie[k].cran);
      return n;
    },
  };
}
