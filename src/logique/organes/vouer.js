// PLASMODE v2 — les commandes des sites d'organe (cahier du jalon 3, partie 3 § 2.8 ; lot E4), appelées par leurs
// exécuteurs de commandes.js après la notion et l'organisme : chacune rend null quand elle s'applique, ou la raison du
// refus (RAISONS de commandes.js), sans rien changer.
// - vouer {org, site, carte} : la vocation `carte` (son nom) au site mûr `site` ; les cellules vivantes de son empreinte
//   demandent le tissu organe (typeCible, payé au chantier ; une telle demande n'est jamais retirée, décision 73 c) ; le
//   site est verrouillé 5 pouls (VERROU_SITE). Événement voeu {org, site, vocation}.
// - fermer, ouvrir {org, site} : le Sphincter actif `site` ; BASCULE_MIN tics au moins entre deux bascules. Événement
//   sphincter {org, site, ferme}.
// L'Appel de soin (Nourrir d'abord) est un appeler {typeAppel: 'soin'} : commandes.js, intention.js (poserSoin).

import { publier } from '../monde.js';
import { SANS_DEMANDE } from '../tissu.js';
import { COMPOSITIONS, entretienType } from '../parametres.js';
import { BP_STOCK_P, BP_POURRI_P } from '../trame-format.js';
import { FACTEUR_C_CITERNE, FU_CITERNE, PERTE_CITERNE } from './organes.js';
import {
  SITES_MAX, SO_LARGEUR, CELLULES_SITE, S_OCCUPE, S_VOCATION, S_ETAT, S_VERROU, S_CARTE, S_CONSTRUIT, S_SOUS03, S_N, S_DRAPEAUX,
  S_BASCULE, DR_FERME, VOCATIONS, ETATS_SITE, VERROU_SITE, BASCULE_MIN, refaireOrganes,
} from './sites-organe.js';

const ORGANE = 1;

// la ligne du site `s` de `org` (multiple de SO_LARGEUR), −1 si `s` n'est pas un site occupé
function ligne(org, s) {
  if (!(Number.isInteger(s) && s >= 0 && s < SITES_MAX) || org.sitesOrgane === undefined) return -1;
  const b = s * SO_LARGEUR;
  return org.sitesOrgane[b + S_OCCUPE] !== 0 ? b : -1;
}

/** Voue le site `s` de `org` à la vocation `carte` (nom). Refus : 'invalide', 'verrou', 'site pas mûr', 'notion fermée' (lot E3). */
export function vouerSite(monde, org, s, carte, ouverte = null) {
  const b = ligne(org, s);
  if (b < 0) return 'invalide';
  const v = typeof carte === 'string' && Object.hasOwn(VOCATIONS, carte) ? VOCATIONS[carte] : 0;
  if (v === 0) return 'invalide';
  const S = org.sitesOrgane;
  if (S[b + S_VERROU] > monde.tic) return 'verrou';
  if (S[b + S_ETAT] !== ETATS_SITE.mur) return 'site pas mûr';
  if (S[b + S_CARTE] !== v && S[b + S_CARTE + 1] !== v && S[b + S_CARTE + 2] !== v) return 'invalide';
  // (lot E3, décision 120 f : la notion d'une carte présente au site, fermée ; `ouverte` est notionOuverte de
  // commandes.js, passée par l'exécuteur pour ne pas importer commandes.js ici. Après « site pas mûr » et après
  // « invalide » (carte absente du site) : les essais J3-95 (31), 106 (d) de refus-acte2 et J3-96 (a) de fantome-acte2
  // gardent leur refus d'avant E3 ; Choix de l'ordre, au directeur)
  if (ouverte !== null && !ouverte(monde, carte)) return 'notion fermée';
  S[b + S_VOCATION] = v; S[b + S_ETAT] = ETATS_SITE.construction; S[b + S_VERROU] = monde.tic + VERROU_SITE;
  S[b + S_CONSTRUIT] = 0; S[b + S_SOUS03] = 0;
  const SC = org.sitesOrganeCellules, o = s * CELLULES_SITE, n = S[b + S_N], proprio = monde.proprio, tc = monde.typeCible, tt = monde.typeTissu;
  for (let c = 0; c < n; c++) {
    const i = SC[o + c];
    if (proprio[i] === org.id) tc[i] = tt[i] === ORGANE ? SANS_DEMANDE : ORGANE;
  }
  publier(monde, 'voeu', { org: org.id, site: s, vocation: v });
  refaireOrganes(monde);
  return null;
}

/** Ferme (ferme vrai) ou ouvre le Sphincter actif `s` de `org`. Refus : 'invalide', 'verrou'. Sans changement : rien. */
export function basculerSphincter(monde, org, s, ferme) {
  const b = ligne(org, s);
  if (b < 0) return 'invalide';
  const S = org.sitesOrgane;
  if (S[b + S_VOCATION] !== VOCATIONS.sphincter || S[b + S_ETAT] !== ETATS_SITE.actif) return 'invalide';
  const tb = S[b + S_BASCULE];
  if (tb >= 0 && monde.tic - tb < BASCULE_MIN) return 'verrou';
  const est = (S[b + S_DRAPEAUX] & DR_FERME) !== 0;
  if (est === ferme) return null;
  S[b + S_DRAPEAUX] = ferme ? S[b + S_DRAPEAUX] | DR_FERME : S[b + S_DRAPEAUX] & ~DR_FERME;
  S[b + S_BASCULE] = monde.tic;
  publier(monde, 'sphincter', { org: org.id, site: s, ferme: ferme ? 1 : 0 });
  refaireOrganes(monde);
  return null;
}

const P_ = 1, SECONDES = 6;
/** La part de ce qu'une Citerne pourrait garder, à saturation égale avec le reste du corps, qu'elle garde vraiment une fois active : médiane de 90 Citernes, du 3e au 10e pouls (docs/v2/s1/releves/t36-citerne.jsonl). */
export const PART_GARDEE = 0.57;
/**
 * (Lot T3-6, décision 276 b) Ce qu'une Citerne vouée au site `s` ferait au stock de P du joueur, lu sans rien changer : `sortie` = [le P que sa chair prendra au stock, ce que le stock perd par pouls aujourd'hui, ce qu'il
 * perdra par pouls une fois la Citerne active, au même stock]. Perdre : le P qui pourrit (celui du dernier pouls, champ 49) et celui que mange la chair des organes. Rend vrai, ou faux sans site ni P.
 */
export function apercuCiterne(monde, org, s, sortie) {
  const b = ligne(org, s); if (b < 0 || monde.K <= P_) return false;
  const { m, vol, facteurC: fC, typeTissu: tt, proprio } = monde, phi = monde.phi[P_], ecart = monde.mtEcart[P_], fu = monde.travail.organes.fu, P = org.P, cap = P.capacite[P_], capV = P.capaciteVeine[P_], demi = P.demiSaturation[P_];
  const surcout = COMPOSITIONS[ORGANE][P_] - COMPOSITIONS[0][P_], propre = SECONDES * entretienType(ORGANE, P_), B = org.etatJ2.budget; let prix = 0, place = 0, chair = 0, tout = 0, mange = 0;
  for (let a = 0; a < org.n; a++) { const i = org.liste[a]; tout += (cap * m[i] + capV * vol[i]) * fC[i]; if (tt[i] === ORGANE && phi[i] > 0) mange += propre * fu[i] * m[i] * phi[i] / (demi + phi[i]); }
  const SC = org.sitesOrganeCellules, o = s * CELLULES_SITE, n = org.sitesOrgane[b + S_N];
  for (let c = 0; c < n; c++) {
    const i = SC[o + c]; if (proprio[i] !== org.id) continue;
    place += (cap * m[i] + capV * vol[i]) * fC[i]; chair += m[i]; if (tt[i] !== ORGANE) prix += Math.max(0, surcout * m[i] - ecart[i]);
  }
  const plus = (FACTEUR_C_CITERNE - 1) * place, garde = tout > 0 ? PART_GARDEE * (place + plus) / (tout + plus) * B[BP_STOCK_P] : 0, f = place > 0 ? garde / (place + plus) : 0;
  sortie[0] = prix; sortie[1] = B[BP_POURRI_P] + mange;
  sortie[2] = sortie[1] - garde * (P.perte[P_] - PERTE_CITERNE) * SECONDES + propre * FU_CITERNE * chair * f / (demi + f);
  return true;
}
