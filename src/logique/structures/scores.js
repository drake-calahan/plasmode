// PLASMODE v2 — structures du réseau : les scores des sites d'organe (cahier du jalon 3, partie 3 § 2.8 ; conception,
// révision 3, l. 394 à 406 ; lots E4 et E4b). La passe de l'organisme 1 les écrit dans la ligne de chaque site occupé
// (org.sitesOrgane, colonnes S_SCORES : organes/sites-organe.js), en lisant le monde sans l'écrire.
// - ρ_src (décision 98 a du J3 : la définition de la conception, l. 396, « Part du flux entrant du site qui vient des
//   gisements ») : rhoSource. Les receveuses sont les cellules vivantes de l'empreinte qui ne sont pas sur un gisement ;
//   le flux entrant est, sur chaque arête d'une receveuse vers une cellule du corps qui n'en est pas une, la part positive
//   du flux lissé Qm[k] qui entre dans la receveuse, sommée sur k ; il vient des gisements quand l'autre cellule est sur un
//   gisement (monde.gisement ≠ 0, dans l'empreinte ou non). ρ_src = entrant des gisements / entrant ; 0 sans entrant.
// part : le plus fort débit (Σ_k |Qm_k|) d'une arête d'une cellule vivante de l'empreinte du site, rapporté au débit
// puisé de l'organisme (X.flux[0], extraction.js), borné à 1 ; 0 sans débit puisé. ρ_pont et ρ_moy gardent cette forme
// (décision 98 a) :
// - ρ_pont = part sur un Pont, une Charnière ou un Isthme (le revenu perdu si le site était coupé, borné par ce qui le
//   traverse), 0 ailleurs ;
// - ρ_moy = min(1 ; (degré − 1)/2)·min(1 ; part/0,25), degré 3 pour une Fourche, les branches d'un Plexus ou d'une Étoile ;
// - ρ_jar et ρ_enc : 0 (Jardin et Enclos ne sont pas livrés) ; les six autres scores : 0.
// Lectures portées au directeur (docs/v2/j3/lot-e4.md § 6 ; lot-e4b.md).

import { arete } from '../monde.js';
import { debit } from './extraction.js';
import { SITES_MAX, SO_LARGEUR, CELLULES_SITE, S_OCCUPE, S_TYPE, S_N, S_SCORES, SCORES, degreSite } from '../organes/sites-organe.js';

const PONTS = [3, 4, 11];   // pont, charnière, isthme (indices de TYPES)

/** Écrit les scores des sites de `org` (organisme 1) d'après la passe en cours (X). */
export function scoresSites(monde, X, org) {
  const S = org.sitesOrgane;
  if (S === undefined) return;
  let occupe = false;
  for (let s = 0; s < SITES_MAX; s++) if (S[s * SO_LARGEUR + S_OCCUPE] !== 0) occupe = true;
  if (!occupe) return;
  const SC = org.sitesOrganeCellules, proprio = monde.proprio, voisin = monde.voisin, id = org.id, flux = X.flux[0];
  for (let s = 0; s < SITES_MAX; s++) {
    const b = s * SO_LARGEUR;
    if (S[b + S_OCCUPE] === 0) continue;
    const n = S[b + S_N], o = s * CELLULES_SITE;
    let best = 0;
    for (let c = 0; c < n; c++) {
      const i = SC[o + c];
      if (proprio[i] !== id) continue;
      for (let d = 0; d < 8; d++) {
        if (proprio[i + voisin[d]] !== id) continue;
        const q = debit(monde, arete(monde, i, d));
        if (q > best) best = q;
      }
    }
    const part = flux > 0 ? Math.min(1, best / flux) : 0, type = S[b + S_TYPE], deg = degreSite(org, s);
    for (let r = 0; r < 11; r++) S[b + S_SCORES + r] = 0;
    S[b + S_SCORES + SCORES.src] = rhoSource(monde, org, s);
    S[b + S_SCORES + SCORES.pont] = PONTS.includes(type) ? part : 0;
    S[b + S_SCORES + SCORES.moy] = Math.max(0, Math.min(1, (deg - 1) / 2)) * Math.min(1, part / 0.25);
  }
}

/** ρ_src du site s de `org` (voir l'en-tête), lu sur le flux lissé Qm ; sans allocation. */
export function rhoSource(monde, org, s) {
  const S = org.sitesOrgane, SC = org.sitesOrganeCellules, n = S[s * SO_LARGEUR + S_N], o = s * CELLULES_SITE;
  const proprio = monde.proprio, voisin = monde.voisin, gis = monde.gisement, id = org.id, Qm = monde.Qm, K = monde.K;
  const T = monde.travail.organes, marque = T.marque, tampon = ++T.tampon;
  // les receveuses du site, marquées du tampon de cet appel (une cellule hors du site garde un tampon plus ancien)
  for (let c = 0; c < n; c++) { const i = SC[o + c]; if (proprio[i] === id && gis[i] === 0) marque[i] = tampon; }
  let entrant = 0, deGisement = 0;
  for (let c = 0; c < n; c++) {
    const i = SC[o + c];
    if (marque[i] !== tampon) continue;
    for (let d = 0; d < 8; d++) {
      const j = i + voisin[d];
      if (proprio[j] !== id || marque[j] === tampon) continue;
      // l'arête : celle de i vers j (d pair, i la possède : Qm > 0 sort de i) ou celle de j vers i (d impair : Qm > 0
      // entre dans i)
      const e = arete(monde, i, d), signe = (d & 1) === 1 ? 1 : -1;
      let q = 0;
      for (let k = 0; k < K; k++) { const v = signe * Qm[k][e]; q += v > 0 ? v : 0; }
      entrant += q; deGisement += gis[j] !== 0 ? q : 0;
    }
  }
  return entrant > 0 ? deGisement / entrant : 0;
}
