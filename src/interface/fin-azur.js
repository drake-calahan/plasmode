// PLASMODE v2 — où en était Azur quand le temps s'est écoulé (décision 194 e du J3, cahier § 0.76) : ce que la dernière trame montre et ce que le suivi a retenu
// (repas-azur.js), pour la phrase qui dit ce qui a manqué et le geste qui le changeait (textes/fins.js, manqueContact). Un relevé, sans un mot ; il se fait une fois.
import { GI_NUMERO, GI_X, GI_Y, GI_TENU_RAYON, GI_LARGEUR, GI_LIGNES, VI_COEUR, VI_FLOCONS, VO_PRESSION, OB_FIN, rayonDe } from './lecteur-trame.js';
import { coeurAzur } from './vue-ecran.js';
import { coeurMange, cheminDuRepas, corpsDansLOmbre } from './nourrice.js';

const DEMI = 2, PORTEE2 = 2.25, PRES = 4, NORMALES = [[1, 0], [0, 1], [Math.SQRT1_2, Math.SQRT1_2], [Math.SQRT1_2, -Math.SQRT1_2]];

/**
 * Un seul trait de la Lame (quatre cellules, où qu'il soit) laisserait-il le cœur posé sur `coeur` sans rien à manger ? Prudent : une voisine dans l'ombre compte pour un
 * flocon (nourrice.js), l'écran tait un trait dont il n'est pas sûr. Un tel trait coupe forcément le chemin le plus court entre son cœur et ce qu'il mange : on ne cherche que là.
 */
export function unTraitAffame(vue, coeur) {
  const W = vue.W, H = vue.H, P = vue.proprio, chemin = cheminDuRepas(vue, coeur), vues = new Uint8Array(vue.N);
  for (const i of chemin) {
    const cx = i % W, cy = (i - cx) / W;
    for (let y = Math.max(0, cy - PRES); y <= Math.min(H - 1, cy + PRES); y++) for (let x = Math.max(0, cx - PRES); x <= Math.min(W - 1, cx + PRES); x++) {
      const k = y * W + x; if (vues[k] === 1 || P[k] !== P[coeur]) continue; vues[k] = 1;
      for (const [nx, ny] of NORMALES) {
        const x0 = Math.round(x - DEMI * nx), y0 = Math.round(y - DEMI * ny), ux = Math.round(x + DEMI * nx) - x0, uy = Math.round(y + DEMI * ny) - y0, uu = ux * ux + uy * uy;
        const ote = j => { const a = j % W - x0, b = (j - j % W) / W - y0, t = Math.max(0, Math.min(1, (a * ux + b * uy) / uu)); return (a - t * ux) ** 2 + (b - t * uy) ** 2 < PORTEE2; };
        if (!ote(coeur) && !coeurMange(vue, coeur, ote, true)) return true;
      }
    }
  }
  return false;
}

/** La case de ce cœur est-elle sur un des flocons `bits` ? (Celui d'à côté ne compte pas, et un flocon vide sous lui ne la nourrit plus.) */
function sousLeCoeur(vue, coeur, bits) {
  const G = vue.gisements, x = coeur % vue.W, y = (coeur - x) / vue.W;
  for (let b = 0; b < GI_LIGNES * GI_LARGEUR; b += GI_LARGEUR) {
    const g = G[b + GI_NUMERO], R = rayonDe(G[b + GI_TENU_RAYON]); if (g >= 0 && (bits >> g & 1) === 1 && (x - G[b + GI_X]) ** 2 + (y - G[b + GI_Y]) ** 2 <= R * R) return true;
  }
  return false;
}

/**
 * Où en était Azur à la trame `vue`, d'après son suivi (creerSuiviAzur, vue-ecran.js ; `s`, ses repas : repas-azur.js) ; null hors de la donnée `conduite`, ou sans cœur vivant.
 *   fin      (T2b-4, 199 d) la fin datée du lieu, d'où se compte le temps restant ;
 *   n        combien de flocons la nourrissent ;  depuis   leurs dates, de la plus ancienne à la dernière, ou null si l'une n'est pas sûre
 *   dernier  la date du dernier gagné (−1 : pas sûre) ;  tenu   le dernier tic où tu le tenais, avant de le perdre (−1 : jamais) ;  encore   tu le tiens toujours
 *   compte   les pas de sa merci qui courent, `siege` s'ils sont tous de la faim, `melee` si quelques-uns seulement ;  vu   son cœur est montré ;  dessus   il est posé sur un des flocons qui la nourrissent
 *   trait    un seul trait l'affamerait ;  ombre   une cellule cachée touche son corps
 */
export function releverFin(vue, azur) {
  const M = vue.vivres, V = vue.voies, s = azur.repas;
  if (M === undefined || V === undefined || M[VI_COEUR] < 0) return null;
  const l = []; for (let g = 0; g < s.debut.length; g++) if ((M[VI_FLOCONS] >> g & 1) === 1) l.push(g);
  l.sort((a, b) => s.debut[a] - s.debut[b] || a - b);
  const sur = !s.plusieurs && l.every(g => s.debut[g] >= 0), g = l.at(-1), date = !s.plusieurs && l.length > 0 && s.debut[g] >= 0, coeur = coeurAzur(vue), vu = coeur >= 0;
  return {
    fin: vue.objectif[OB_FIN], n: l.length, depuis: sur ? l.map(k => s.debut[k]) : null, dernier: date ? s.debut[g] : -1, tenu: date ? s.tenu[g] : -1, encore: date && s.lache[g] < 0,
    compte: V[VO_PRESSION], siege: azur.faims > 0 && azur.faims === V[VO_PRESSION], melee: azur.faims > 0 && azur.faims < V[VO_PRESSION], vu, dessus: vu && sousLeCoeur(vue, coeur, M[VI_FLOCONS]),
    trait: vu && l.length > 0 && unTraitAffame(vue, coeur), ombre: vu && corpsDansLOmbre(vue, coeur),
  };
}
