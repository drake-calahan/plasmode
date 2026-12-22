// PLASMODE v2 — la vue observée des actes III et IV (lot L11, tâche 5) : appelée par vue-observee.js (lire) par un renvoi
// d'une ligne, elle refait, depuis la seule sortie d'observer(vue, { j2: true }) (sa part `actes34`, ecran-j4.js), les
// champs que lit le Scripté du Noir (politique-noir.js, LU) en plus de ceux d'avant : 61 (marquesJ4 : l'odeur aux bits 4
// à 7, le reste à 0), 64 (gisementsJ4 : la nature des gisements vus seulement, −1 ailleurs : un gisement non révélé ne dit
// pas la sienne), 41 (sitesOrgane) et 24 (intentionsAutres). Sans `actes34` : vides (0, et −1 aux natures).
import { MJ_ODEUR, GJ_NATURE, GJ_LARGEUR, GJ_LIGNES, SG_LARGEUR, SG_LIGNES, IA_LARGEUR, IA_LIGNES } from '../lecteur-trame.js';

/** Refait dans `v` (la vue observée) les champs 61, 64, 41 et 24 depuis `o.actes34` ; alloue à la première maille. */
export function refaireActes34(v, o) {
  if (!v.marquesJ4 || v.marquesJ4.length !== v.N) v.marquesJ4 = new Uint8Array(v.N);
  if (!v.gisementsJ4) v.gisementsJ4 = new Int32Array(GJ_LIGNES * GJ_LARGEUR);
  if (!v.sitesOrgane) v.sitesOrgane = new Int32Array(SG_LIGNES * SG_LARGEUR);
  if (!v.intentionsAutres) v.intentionsAutres = new Int32Array(IA_LIGNES * IA_LARGEUR);
  const a = o.actes34 ?? null, M = v.marquesJ4, G = v.gisementsJ4;
  M.fill(0); G.fill(0); v.sitesOrgane.fill(0); v.intentionsAutres.fill(0);
  for (let g = 0; g < GJ_LIGNES; g++) G[g * GJ_LARGEUR + GJ_NATURE] = -1;
  if (a === null) return v;
  for (let i = 0; i < v.N && i < a.odeurs.length; i++) M[i] = a.odeurs[i] << MJ_ODEUR;
  for (const n of a.natures) if (n.numero >= 0 && n.numero < GJ_LIGNES) G[n.numero * GJ_LARGEUR + GJ_NATURE] = n.nature;
  for (let k = 0; k < v.sitesOrgane.length && k < a.sites.length; k++) v.sitesOrgane[k] = a.sites[k];
  for (let k = 0; k < v.intentionsAutres.length && k < a.intentionsAutres.length; k++) v.intentionsAutres[k] = a.intentionsAutres[k];
  return v;
}
