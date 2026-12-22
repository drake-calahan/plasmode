// PLASMODE v2 — les champs du J4 de la trame (cahier du J4, § 3.3 ; docs/v2/trame.md), écrits depuis l'état déclaré, à la
// suite des champs de l'acte II (trame.js, ecrireTrame : un appel). Chaque lot de L11 à L17 y pose son champ.

import { CM_LARGEUR, MJ_ODEUR, GJ_NATURE, GJ_ODORAT, GJ_EXTRACTIBLE, GJ_PLAFOND, GJ_LARGEUR, GJ_LIGNES } from './trame-format.js';
import { PLAFOND_CALCITE } from './mineraux.js';

const CALCITE = 1;

/**
 * Écrit les champs du J4 de la trame dans les vues `v` du tampon (trame.js). Champ 60 (lot L11, tâche 1a ; le modèle est
 * le champ 36) : sur les cellules vivantes du joueur, mt[M] (composition[2]·m + mtEcart[2]), la satisfaction en M du
 * dernier transport (travail sK[2]), le stock de M (stock mobile (capacite·m + capaciteVeine·vol)·φ plus la réserve) ; 0
 * ailleurs, et à 0 partout à K < 3 ou sans joueur (écrit une fois par tampon). Aucune allocation.
 */
export function ecrireJ4(v, monde, org) {
  const cm = v.cellulesM, N = monde.N;
  if (cm === undefined) return;
  ecrireOdeursEtGisements(v, monde);
  if (monde.K < 3 || org === null) {
    if (v.j4Vide !== true) { cm.fill(0); v.j4Vide = true; }
    return;
  }
  v.j4Vide = false;
  const proprio = monde.proprio, m = monde.m, vol = monde.vol, ecart = monde.mtEcart[2], phi = monde.phi[2], prov = monde.provision[2];
  const T = monde.travail, sK = T !== undefined && T.sK !== undefined ? T.sK[2] : null, P = org.P;
  const comp = P.composition[2], cap = P.capacite[2], capV = P.capaciteVeine[2];
  for (let i = 0; i < N; i++) {
    const j = CM_LARGEUR * i;
    if (proprio[i] !== 1) { cm[j] = 0; cm[j + 1] = 0; cm[j + 2] = 0; continue; }
    const mi = m[i];
    cm[j] = comp * mi + ecart[i]; cm[j + 1] = sK !== null ? sK[i] : 0; cm[j + 2] = (cap * mi + capV * vol[i]) * phi[i] + prov[i];
  }
}

/**
 * Champs 61 à 64 (lot L11, tâche 1b ; décision 52 (e) du directeur, cahier du J4, § 0.6). Champ 61 : à chaque cellule,
 * révélée ou non (§ 3.8.2, « odeurs au-delà de la vue »), min(15, round(15·odeur)) aux bits 4 à 7 ; les bits 0 à 3
 * (portée d'une Glande, φ_S > 3, exutoire, chasse) sont réservés à 0 jusqu'à leurs lots. Champs 62 et 63 : zéros réservés
 * (le tampon est à 0 et rien ne les écrit). Champ 64 : une ligne par gisement du lieu (numéro du monde − 1) : nature
 * (monde.etatJ2.natures, 0 sans entrée), odorat × 10 arrondi, extractible par le joueur (1 tant que le gisement n'est pas
 * épuisé : la portée de la Glande, qui la restreint pour la carcasse, vient au lot L13), plafond par tic × 6 000
 * (PLAFOND_CALCITE pour une calcite, 0 sans plafond) ; les lignes vides : −1, 0, 0, 0. Aucune allocation.
 */
function ecrireOdeursEtGisements(v, monde) {
  const mj = v.marquesJ4, gj = v.gisementsJ4;
  if (mj === undefined || gj === undefined) return;
  const odeur = monde.odeur, N = monde.N;
  for (let i = 0; i < N; i++) { const o = Math.round(15 * odeur[i]); mj[i] = (o < 15 ? o : 15) << MJ_ODEUR; }
  const G = monde.etat.gisements, nG = G !== undefined ? G.length - 1 : 0, NA = monde.etatJ2 !== undefined ? monde.etatJ2.natures : undefined;
  for (let r = 0; r < GJ_LIGNES; r++) {
    const o = GJ_LARGEUR * r;
    if (r >= nG) { gj[o + GJ_NATURE] = -1; gj[o + GJ_ODORAT] = 0; gj[o + GJ_EXTRACTIBLE] = 0; gj[o + GJ_PLAFOND] = 0; continue; }
    const g = r + 1, f = G[g], nature = NA !== undefined && g < NA.length ? NA[g] : 0;
    gj[o + GJ_NATURE] = nature; gj[o + GJ_ODORAT] = Math.round(10 * f.odorat); gj[o + GJ_EXTRACTIBLE] = f.epuise ? 0 : 1;
    gj[o + GJ_PLAFOND] = nature === CALCITE ? Math.round(6000 * PLAFOND_CALCITE) : 0;
  }
}
