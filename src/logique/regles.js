// PLASMODE v2 — installation des règles du corps sur un monde neuf : champs, comptes de matière, tableaux de travail
// et étapes du tic, dans l'ordre de docs/v2/architecture.md. Chaque étape traite les organismes dans l'ordre de
// ordre(monde), qui tourne d'un cran à chaque tic.
//
// Ordre du tic (après les commandes) :
//   pouls → pointes → transport (et bilans locaux, épaississement) → veines → tissu → croissance → morts (relevé, puis
//   enterrer)
//   puis, une fois par seconde (tic de reste 9) : le mucus s'efface, les cœurs se déplacent, les gisements sont
//   recomptés (et annoncés), les intentions atteintes sont retirées, les bilans sont faits.

import { etape } from './monde.js';
import { installerSol, effacerMucus, releverGisements } from './sol.js';
import { installerCorps } from './corps.js';
import { installerPouls, battre } from './pouls.js';
import { evaluerPointes } from './pointes.js';
import { installerTransport, transporter } from './transport.js';
import { installerVeines, adapterVeines } from './veines.js';
import { ajusterTissu } from './tissu.js';
import { installerCroissance, bourgeonner, releverMorts, enterrer } from './croissance.js';
import { installerCoeur, deplacerCoeurs } from './coeur.js';
import { installerIntention, verifierIntentions } from './intention.js';
import { installerCommandes } from './commandes.js';
import { installerBilans, faireBilans } from './bilan.js';

/** Options des règles (communes à tous les organismes, gardées dans monde.etat.regles). */
export const REGLES = {
  richesseDetritus: 1,       // richesse du sol que laisse une cellule morte seule ou coupée (gisement pauvre)
  effacementMucus: 0.995,    // facteur appliqué au mucus chaque seconde
};

/**
 * Installe les règles du corps. À appeler sur un monde neuf, avant de créer les organismes.
 * @param {object} monde
 * @param {Partial<typeof REGLES>} [options]
 */
export function installerRegles(monde, options = {}) {
  for (const nom of Object.keys(options)) if (!(nom in REGLES)) throw new RangeError(`installerRegles : option inconnue « ${nom} »`);
  monde.travail = {};
  installerSol(monde, { ...REGLES, ...options });
  installerCorps(monde);
  installerPouls(monde);
  installerTransport(monde);
  installerVeines(monde);
  installerIntention(monde);
  installerCroissance(monde);
  installerCoeur(monde);
  installerBilans(monde);
  etape(monde, 'pouls', battre);
  etape(monde, 'pointes', evaluerPointes);
  etape(monde, 'transport', transporter);
  etape(monde, 'veines', adapterVeines);
  etape(monde, 'tissu', ajusterTissu);
  etape(monde, 'croissance', bourgeonner);
  etape(monde, 'morts', releverMorts);
  etape(monde, 'enterrer', enterrer);
  etape(monde, 'mucus', effacerMucus, { periode: 10, phase: 9 });
  etape(monde, 'coeurs', deplacerCoeurs, { periode: 10, phase: 9 });
  etape(monde, 'gisements', releverGisements, { periode: 10, phase: 9 });
  etape(monde, 'intentions', verifierIntentions, { periode: 10, phase: 9 });
  etape(monde, 'bilans', faireBilans, { periode: 10, phase: 9 });
  installerCommandes(monde);
  return monde;
}
