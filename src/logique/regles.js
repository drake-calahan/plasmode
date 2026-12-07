// PLASMODE v2 — installation des règles du corps sur un monde neuf : champs, comptes de matière, tableaux de travail
// et étapes du tic, dans l'ordre du cahier du jalon 1 (§ 7.4, tâche 6). Les étapes qui servent les organismes un à un le
// font dans l'ordre de ordre(monde), qui tourne d'un cran à chaque tic ; aucun résultat n'en dépend : chaque étape lit
// l'état du début de l'étape, et toute somme sur les organismes se fait par numéro croissant.
//
// Ordre du tic : fins des verrous des jetons → commandes → pouls → pointes (notées par tic de naissance) → transport (et
//   bilans locaux, épaississement) → veines → tissu → croissance (deux phases, puis la révélation autour des cellules
//   nées) → morts (deux phases : relevé, puis enterrer) → cœurs (une fois par seconde, les corps, le cœur d'un corps
//   séparé sans coupe dans le plus grand morceau, et le statut délié ; à chaque tic, la migration de faim, qui fait ses pas aux tics ≡ 59 mod 60 ; une fois par seconde,
//   cœurs provisoires et fontes : coeur.js, etapeCoeurs) → (une fois par seconde : le mucus s'efface, les gisements sont
//   recomptés et annoncés, les Appels atteints sont retirés) → passe des structures de l'organisme o, d'un seul tenant,
//   aux tics ≡ 2o − 1 mod 10 (structures/) → objectifs (la règle du lieu : lieux/regle.js) → bilans (sommes faites à chaque tic, écrites une fois par seconde ; bilan du
//   pouls à sa fin).
// « Une fois par seconde » : au tic de reste 9. Une étape d'une fois par seconde reste interprétée pendant des milliers de
// tics, et l'interpréteur met en boîte chaque nombre à virgule qu'il calcule (une allocation) : celles qui calculent avec
// des nombres à virgule (cœurs, bilans) sont appelées à chaque tic et n'écrivent qu'une fois par seconde ; les autres
// (gisements, intentions) ne manipulent que des entiers et confient leurs nombres à virgule à des
// fonctions optimisées tôt (longues boucles, ou appelées à chaque tic).

import { etape } from './monde.js';
import { installerSol, effacerMucus, releverGisements } from './sol.js';
import { installerCorps } from './corps.js';
import { installerPouls, battre } from './pouls.js';
import { evaluerPointes } from './pointes.js';
import { installerTransport, transporter } from './transport.js';
import { installerVeines, adapterVeines } from './veines.js';
import { ajusterTissu } from './tissu.js';
import { installerCroissance, bourgeonner, releverMorts, enterrer } from './croissance.js';
import { installerCoeur, etapeCoeurs } from './coeur.js';
import { installerIntention, verifierIntentions, finirVerrous } from './intention.js';
import { installerCommandes } from './commandes.js';
import { installerBilans, faireBilans } from './bilan.js';
import { installerStructures } from './structures/index.js';
import { etapeObjectifs } from './lieux/regle.js';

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
  installerCroissance(monde);
  installerCoeur(monde);
  installerBilans(monde);
  // les verrous des jetons qui finissent à ce tic, avant les commandes du tic (un jeton libéré au tic fin sert à une
  // commande de ce tic ; intention.js) : la seule étape placée avant celle des commandes
  etape(monde, 'jetons', finirVerrous);
  monde.etapes.unshift(monde.etapes.pop());
  etape(monde, 'pouls', battre);
  etape(monde, 'pointes', evaluerPointes);
  etape(monde, 'transport', transporter);
  etape(monde, 'veines', adapterVeines);
  etape(monde, 'tissu', ajusterTissu);
  etape(monde, 'croissance', bourgeonner);
  etape(monde, 'morts', releverMorts);
  etape(monde, 'enterrer', enterrer);
  // la migration de faim ne fait un pas qu'aux tics ≡ 59 (mod 60), mais son choix est calculé à chaque tic (coeur.js)
  etape(monde, 'coeurs', etapeCoeurs);
  etape(monde, 'mucus', effacerMucus, { periode: 10, phase: 9 });
  etape(monde, 'gisements', releverGisements, { periode: 10, phase: 9 });
  etape(monde, 'intentions', verifierIntentions, { periode: 10, phase: 9 });
  if (structures !== false) installerStructures(monde, structures);
  // la règle du lieu (lieux/regle.js ; cahier du jalon 1, § 4.6) : défaites à chaque tic, objectif aux tics ≡ 0 (mod 10),
  // fin datée au tic fin − 1 ; rien sur un monde sans lieu
  etape(monde, 'objectifs', etapeObjectifs);
  // les bilans ne sont écrits qu'une fois par seconde (tic de reste 9), mais leurs sommes sont faites à chaque tic (bilan.js)
  etape(monde, 'bilans', m => faireBilans(m, m.tic % 10 === 9));
  installerCommandes(monde);
  return monde;
}
