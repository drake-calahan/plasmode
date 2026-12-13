// PLASMODE v2 — structures du réseau : les scores des sites d'organe (cahier du jalon 3, partie 3 § 2.8 ; conception,
// révision 3, l. 394 à 406 ; lot E4). La passe de l'organisme 1 les écrit dans la ligne de chaque site occupé
// (org.sitesOrgane, colonnes S_SCORES : organes/sites-organe.js), en lisant le monde sans l'écrire.
// part : le plus fort débit (Σ_k |Qm_k|) d'une arête d'une cellule vivante de l'empreinte du site, rapporté au débit
// puisé de l'organisme (X.flux[0], extraction.js), borné à 1 ; 0 sans débit puisé.
// - ρ_src = part (la part du flux du réseau qui passe par le site ; Citerne, Bouche) ;
// - ρ_pont = part sur un Pont, une Charnière ou un Isthme (le revenu perdu si le site était coupé, borné par ce qui le
//   traverse), 0 ailleurs ;
// - ρ_moy = min(1 ; (degré − 1)/2)·min(1 ; part/0,25), degré 3 pour une Fourche, les branches d'un Plexus ou d'une Étoile ;
// - ρ_jar et ρ_enc : 0 (Jardin et Enclos viennent au lot E4b) ; les six autres scores : 0.
// Ces lectures sont un Choix du lot E4, porté au directeur (docs/v2/j3/lot-e4.md, § 6).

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
    S[b + S_SCORES + SCORES.src] = part;
    S[b + S_SCORES + SCORES.pont] = PONTS.includes(type) ? part : 0;
    S[b + S_SCORES + SCORES.moy] = Math.max(0, Math.min(1, (deg - 1) / 2)) * Math.min(1, part / 0.25);
  }
}
