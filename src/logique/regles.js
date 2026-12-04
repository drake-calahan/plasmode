// PLASMODE v2 — installation des règles du corps sur un monde neuf : champs, comptes de matière, tableaux de travail
// et étapes du tic, dans l'ordre de docs/v2/architecture.md. Chaque étape traite les organismes dans l'ordre de
// ordre(monde), qui tourne d'un cran à chaque tic.
//
// Ordre du tic (après les commandes) :
//   pouls → pointes → transport (et bilans locaux, épaississement) → veines → tissu → croissance → morts
//   puis, une fois par seconde (tic de reste 9) : le mucus s'efface, les cœurs affamés se déplacent, et la reconnaissance
//   des structures du réseau fait sa passe (structures/, après les autres étapes de ce tic).

import { etape } from './monde.js';
import { installerSol, effacerMucus } from './sol.js';
import { installerCorps } from './corps.js';
import { installerPouls, battre } from './pouls.js';
import { evaluerPointes } from './pointes.js';
import { installerTransport, transporter } from './transport.js';
import { installerVeines, adapterVeines } from './veines.js';
import { ajusterTissu } from './tissu.js';
import { bourgeonner, mourirDeMaigreur } from './croissance.js';
import { deplacerCoeurs } from './coeur.js';
import { installerIntention } from './intention.js';
import { installerStructures } from './structures/index.js';

/** Options des règles (communes à tous les organismes, gardées dans monde.etat.regles). */
export const REGLES = {
  richesseDetritus: 1,       // richesse du sol que laisse une cellule morte seule ou coupée (gisement pauvre)
  effacementMucus: 0.995,    // facteur appliqué au mucus chaque seconde
};

/**
 * Installe les règles du corps. À appeler sur un monde neuf, avant de créer les organismes.
 * `options.structures` : paramètres de la reconnaissance des structures (structures/parametres.js), ou false pour ne pas
 * l'installer (mesures du corps seul).
 * @param {object} monde
 * @param {Partial<typeof REGLES> & { structures?: object | false }} [options]
 */
export function installerRegles(monde, options = {}) {
  const { structures = {}, ...regles } = options;
  for (const nom of Object.keys(regles)) if (!(nom in REGLES)) throw new RangeError(`installerRegles : option inconnue « ${nom} »`);
  monde.travail = {};
  installerSol(monde, { ...REGLES, ...regles });
  installerCorps(monde);
  installerPouls(monde);
  installerTransport(monde);
  installerVeines(monde);
  installerIntention(monde);
  etape(monde, 'pouls', battre);
  etape(monde, 'pointes', evaluerPointes);
  etape(monde, 'transport', transporter);
  etape(monde, 'veines', adapterVeines);
  etape(monde, 'tissu', ajusterTissu);
  etape(monde, 'croissance', bourgeonner);
  etape(monde, 'morts', mourirDeMaigreur);
  etape(monde, 'mucus', effacerMucus, { periode: 10, phase: 9 });
  etape(monde, 'coeurs', deplacerCoeurs, { periode: 10, phase: 9 });
  if (structures !== false) installerStructures(monde, structures);
  return monde;
}
