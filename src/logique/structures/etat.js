// PLASMODE v2 — structures du réseau : l'état déclaré de chaque organisme. Tout ce qui passe d'une passe à la suivante
// est ici, dans trois tableaux typés de taille fixe déclarés par champOrganisme (donc résumés par empreinteMonde,
// copiés par instantane, remis par restaurer) :
//   org.structEtat     Float64 : compteurs, records, débordements, tableau de bord et son cache (rangs E_* ci-dessous)
//   org.structPistes   Float64 : la table des pistes, NF champs par piste (rangs P_* ci-dessous), dans l'ordre de création
//   org.structCellules Int32   : les empreintes des pistes (piste p : cellules [P_DEB, P_DEB + P_N[ ), compactées à chaque passe
// et, pour l'hystérésis du masque des veines, le champ de cellule monde.masqueVeine (1 : dans le masque brut à la
// dernière passe de son organisme ; remis à 0 quand la cellule meurt).
// Une valeur absente (mesure indéfinie) vaut −1 : les mesures du tableau de bord sont toutes positives ou nulles, et
// −1 survit à une sauvegarde JSON (NaN et l'infini n'y survivent pas).

import { NT, NA } from './types.js';

// Les types du J1 (rangs 0 à 11) ont leurs compteurs dans structEtat ; ceux du J2 (la Veine en déclin, rang 12) dans le
// champ org.structJ2, déclaré j2 (installation.js) : 2 valeurs par type, le dernier numéro donné et le tic de la première
// confirmation plus un (0 : jamais). La disposition de structEtat (NE) reste celle du J1 : un état sauvé au J1 se relit,
// et l'empreinte d'un monde où aucun type neuf n'a jamais été confirmé ne change pas par eux.
export const NT_J1 = 12, NJ2 = 2 * (NT - NT_J1);

let r = 0;
const rang = (n = 1) => { const a = r; r += n; return a; };
export const E_INIT = rang(), E_PASSE = rang(), E_PREMIERE = rang(), E_NPISTES = rang(), E_NCELLULES = rang();   // E_INIT : 1 après la première passe
export const E_COMPTEUR = rang(NT_J1);        // dernier numéro donné, par type
export const E_PREMIER = rang(NT_J1);       // tic de la première confirmation, par type (−1 : jamais)
// records du réseau (événements « reseau ») : valeur annoncée, attente (passes consécutives), valeur en attente
export const E_R_RELIES = rang(), E_R_ATTENTE = rang(), E_R_ATTENTE_N = rang(), E_R_COEUR = rang(), E_R_COEUR_N = rang(), E_R_COEUR_VU = rang(),
  E_R_MAILLAGE = rang(), E_R_MAIL_N = rang(), E_R_MAIL_VU = rang();
// débordements des capacités : cumul depuis le début de la partie, et nombre à la dernière passe
export const DEBORDEMENTS = ['gisements', 'noeuds', 'segments', 'faces', 'candidats', 'cellulesCandidats', 'pistes', 'cellulesPistes', 'paires', 'noyaux', 'terminaux'];
export const E_DEBORDE = rang(DEBORDEMENTS.length), E_DEBORDE_PASSE = rang(DEBORDEMENTS.length);
export const D_GISEMENTS = 0, D_NOEUDS = 1, D_SEGMENTS = 2, D_FACES = 3, D_CANDIDATS = 4, D_CELLULES_CAND = 5, D_PISTES = 6, D_CELLULES_PISTES = 7,
  D_PAIRES = 8, D_NOYAUX = 9, D_TERMINAUX = 10;
// tableau de bord de la dernière passe (rangs dans l'ordre de MESURES)
export const MESURES = ['cellules', 'fluxTotal', 'noeuds', 'segments', 'bouts', 'jonctions', 'composantes', 'cycles', 'longueurVeines', 'volumeVeines',
  'gisementsVivants', 'gisementsTouches', 'gisementsRelies', 'fragments', 'coeurSurReseau', 'noeudsPrincipale', 'liaisons', 'terminaux',
  'cout', 'longueur', 'detour', 'detourHydraulique', 'fragilite', 'fragiliteLiaisons', 'maillage', 'maillageOssature', 'dependanceCoeur',
  'acm', 'resistanceMoyenne', 'calculChemins'];
export const E_TB = rang(MESURES.length);
export const M = Object.fromEntries(MESURES.map((n, k) => [n, k]));
// cache du tableau de bord : les chemins entre gisements (Dijkstra depuis chaque terminal, arbre couvrant minimal) ne
// sont refaits que si l'ossature de la composante principale a changé (signature de sa forme, des terminaux et du nœud
// du cœur ; dérive de sa résistance totale) et au plus une passe sur tableauPeriode ; on garde leurs sommes
export const E_C_SIG = rang(), E_C_RES = rang(), E_C_PASSE = rang(), E_C_TIC = rang(), E_C_ACM = rang(), E_C_ARB = rang(), E_C_SLEN = rang(),
  E_C_SRES = rang(), E_C_NP = rang(), E_C_DEP = rang();
export const NE = r;

// champs d'une piste ; P_ETEINTE : 1 pour une structure finie dont le nom reste réservé (memoireNom passes) à la même
// structure si elle revient — invisible, jamais appariée, oubliée la première quand la place manque ; P_VIVANTES : cellules
// de l'empreinte rangée qui étaient à l'organisme, nées au plus tard à P_TVU, quand elle a été rangée (fin immédiate, D5)
r = 0;
export const P_TYPE = rang(), P_NUM = rang(), P_T0 = rang(), P_TVU = rang(), P_VUES = rang(), P_FORTES = rang(), P_MANQUES = rang(),
  P_CONFIRME = rang(), P_LATENT = rang(), P_VU = rang(), P_ABSORBE = rang(), P_FINI = rang(), P_CLE = rang(), P_CLASSE = rang(),
  P_CLASSE_VUE = rang(), P_CLASSE_N = rang(), P_CLASSE_OBS = rang(), P_PART = rang(), P_FLUX = rang(), P_FLUX_REF = rang(), P_TABSENT = rang(),
  P_DEB = rang(), P_N = rang(), P_FORT = rang(), P_CAND = rang(), P_ETEINTE = rang(), P_VIVANTES = rang(), P_A = rang(NA);
export const NF = r;

/** Tic de la première confirmation d'une structure de type t chez org (−1 : jamais). */
export function premierTic(org, t) { return t < NT_J1 ? org.structEtat[E_PREMIER + t] : org.structJ2[2 * (t - NT_J1) + 1] - 1; }

/** Valeurs d'un organisme neuf, posées à sa première passe (un champ d'organisme naît rempli de zéros). */
export function initialiserEtat(S) {
  S.fill(0); S[E_INIT] = 1; S[E_PREMIERE] = -1;
  for (let t = 0; t < NT_J1; t++) S[E_PREMIER + t] = -1;
  for (let k = 0; k < MESURES.length; k++) S[E_TB + k] = -1;
  S[E_C_SIG] = -1; S[E_C_PASSE] = -1; S[E_C_TIC] = -1; S[E_C_DEP] = -1;
}
