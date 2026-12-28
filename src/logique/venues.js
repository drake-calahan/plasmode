// PLASMODE v2 — où vient la rivale montrée, et quelles colonies l'objectif compte (décision 258 b et c du J3, cahier § 0.140 ; champ 62 de la trame). À Carmin, elle prenait un flocon ou coupait une colonie
// sans un mot : ses cellules y arrivaient dans le noir, et le stock baissait sans dire laquelle était partie. Ce module lit le monde, il n'en change rien.
//
// Elle vient à un flocon non vide quand la case d'elle la plus proche de lui (reliée à son cœur) en est à `loin` cases ou moins et que, parmi ses cases nées il y a 20 s ou plus, la plus proche en était à
// `gagne` cases de plus : elle a avancé d'autant. Une colonie est à 14 cases d'un flocon : elle en frôle une en allant à l'autre, d'où des seuils plus courts. Mesuré sur 160 parties (graines 4801 à 4840,
// quatre places ; docs/v2/s1/lot-t3-6.md, § 4) : elle atteint le bord 9 fois sur 10 dans la minute, et 97 prises sur 100 sont dites 8 s d'avance ou plus. La durée qui reste, elle, n'est juste à
// 5 s près que 6 fois sur 10 : elle n'est pas dans la trame.
import { estColonie } from './retenue.js';
import { casesComptees } from './lieux/objectifs-acte2.js';
import { RI_ORG, RI_SOUCHE, VN_NUMERO, VN_ETAT, VN_TIENS, VN_COLONIE, VN_COTE, VN_LARGEUR, VN_LIGNES, CN_NUMERO, CN_ETAT, CN_CASES, CN_LARGEUR, CN_LIGNES, ETATS_VENUE, ETATS_COLONIE } from './trame-format.js';

/** Les seuils de « elle vient », en cases et en tics. */
export const VENUE = Object.freeze({ loin: 16, gagne: 6, loinColonie: 8, gagneColonie: 3, bord: 5, fenetre: 200 });
const MAX = 64, D2 = new Int32Array(MAX), AVANT2 = new Int32Array(MAX), DESSUS = new Int32Array(MAX), TIENS = new Int32Array(MAX), LOIN = 0x3fffffff;

/** Écrit le champ 62 : la rivale montrée `az` (rivaleMontree, trame.js ; null, aucune), ses venues, et les colonies du joueur `org`. Sans tableau neuf. */
export function ecrireVenues(monde, az, org, v) {
  v.rivale[RI_ORG] = az === null ? -1 : az.id; v.rivale[RI_SOUCHE] = az === null ? -1 : az.etatJ2.souche | 0;
  v.venues.fill(-1); v.colonies.fill(-1);
  const G = monde.etat.gisements, n = Math.min(G.length, MAX);
  tenir(monde, org, n);
  if (az !== null && az.n > 0) venir(monde, az, org, n, v.venues);
  if (org !== null && monde.etat.lieu && monde.etat.lieu.objectif && monde.etat.lieu.objectif.type === 'stock') compter(monde, org, n, v.colonies);
}

// combien de cases du joueur sont sur chaque flocon, reliées ou non
function tenir(monde, org, n) {
  TIENS.fill(0); if (org === null) return;
  const Q = org.liste, gis = monde.gisement;
  for (let a = 0; a < org.n; a++) { const g = gis[Q[a]]; if (g < n) TIENS[g]++; }
}

function venir(monde, az, org, n, t) {
  const G = monde.etat.gisements, L = monde.L, Q = az.liste, { tDelie, ne, gisement } = monde, vieux = monde.tic - VENUE.fenetre;
  for (let g = 1; g < n; g++) { D2[g] = LOIN; AVANT2[g] = LOIN; DESSUS[g] = 0; }
  for (let a = 0; a < az.n; a++) {
    const i = Q[a]; if (tDelie[i] >= 0) continue;
    const x = i % L, y = (i - x) / L, ancienne = ne[i] <= vieux; DESSUS[gisement[i]]++;
    for (let g = 1; g < n; g++) { const u = x - G[g].x, w = y - G[g].y, d = u * u + w * w; if (d < D2[g]) D2[g] = d; if (ancienne && d < AVANT2[g]) AVANT2[g] = d; }
  }
  let r = 0;
  for (let g = 1; g < n && r < VN_LIGNES; g++) {
    if (!(G[g].reste > 0)) continue;
    const colonie = estColonie(monde, g), etat = etatDe(g, colonie); if (etat === 0) continue;
    const b = VN_LARGEUR * r++; t[b + VN_NUMERO] = g - 1; t[b + VN_ETAT] = etat; t[b + VN_TIENS] = TIENS[g]; t[b + VN_COLONIE] = colonie ? 1 : 0;
    t[b + VN_COTE] = org !== null && auPlusPres(org, G[g], L) <= auPlusPres(az, G[g], L) ? 1 : 0;
  }
}
// le carré de la distance d'un flocon au cœur de `org` le plus proche
function auPlusPres(org, f, L) {
  const C = org.etat.coeurs; let mieux = LOIN;
  for (let h = 0; h < C.length; h++) { const c = C[h].cellule; if (c < 0) continue; const u = c % L - f.x, w = (c - c % L) / L - f.y, d = u * u + w * w; if (d < mieux) mieux = d; }
  return mieux;
}
function etatDe(g, colonie) {
  if (DESSUS[g] > 0) return ETATS_VENUE.dessus;
  const d = D2[g]; if (d <= VENUE.bord * VENUE.bord) return ETATS_VENUE.bord;
  const loin = colonie ? VENUE.loinColonie : VENUE.loin; if (d > loin * loin || AVANT2[g] === LOIN) return 0;
  return Math.sqrt(AVANT2[g]) - Math.sqrt(d) >= (colonie ? VENUE.gagneColonie : VENUE.gagne) ? ETATS_VENUE.vient : 0;
}

// une colonie compte tant qu'une de tes cases qui y sont tient à un cœur que l'objectif compte (marquerCorps, la marche même de son stock) ; relevé sur 160 parties, 348 sorties sur 351 les ôtent toutes d'un coup
function compter(monde, org, n, t) {
  const compte = casesComptees(monde, org); let r = 0;
  for (let g = 1; g < n && r < CN_LIGNES; g++) {
    if (!estColonie(monde, g)) continue;
    const b = CN_LARGEUR * r++; t[b + CN_NUMERO] = g - 1; t[b + CN_CASES] = TIENS[g];
    t[b + CN_ETAT] = TIENS[g] === 0 ? ETATS_COLONIE.sans : compte[g] > 0 ? ETATS_COLONIE.reliee : ETATS_COLONIE.coupee;
  }
}
