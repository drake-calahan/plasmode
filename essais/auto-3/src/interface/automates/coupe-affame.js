// PLASMODE v2 — où trancher le bras qui nourrit le cœur d'une rivale (décision 162 du J3, § 0.44) : la recherche d'un joueur qui regarde
// l'écran, pour les automates et les sondes. Le jeu ne la propose pas : il dit où est le cœur, ce qu'il mange, et si le trait essayé
// l'affame (nourrice.js) ; trouver le trait reste au joueur.
//
// Elle ne lit que la vue : le corps au champ 3, les flocons révélés au champ 7, la pénombre, le cœur au champ 51. Un trait est de quatre
// cellules, droit ou en diagonale, au milieu d'une cellule du bras ; il retire ce que la Lame retire (à moins d'une cellule et demie).
import { PROPRIO_LIBRE, RAISONS } from '../lecteur-trame.js';
import { coeurMange, floconsMange } from '../nourrice.js';
import { refusCoupe, traitALaPortee } from '../offre.js';

const RIEN = () => false, NORMALES = [[1, 0], [0, 1], [Math.SQRT1_2, Math.SQRT1_2], [Math.SQRT1_2, -Math.SQRT1_2]];
/** Le demi-trait, en cellules ; la portée de la Lame autour du trait, au carré ; où chercher une cellule libre au bord du bras. */
const DEMIS = [2, 6], PORTEE2 = 2.25, BORD = 2;

// les cellules à moins d'une cellule et demie du trait c ; un trait que la portée arrête (décision 224 a) ne garde parfois qu'une case
function retirees(c, W) {
  const ux = c.x1 - c.x0, uy = c.y1 - c.y0, uu = Math.max(1e-9, ux * ux + uy * uy);
  return i => {
    const x = i % W, y = (i - x) / W, t = Math.max(0, Math.min(1, ((x - c.x0) * ux + (y - c.y0) * uy) / uu)), a = x - c.x0 - t * ux, b = y - c.y0 - t * uy;
    return a * a + b * b < PORTEE2;
  };
}

/**
 * Le trait qui laisse le cœur posé sur la cellule `coeur` sans rien à manger (coeurAzur, vue-ecran.js ; −1 : caché).
 * `{ etat, coupe, lieu }`. etat : 'cache' (le cœur n'est pas vu), 'dessus' (il est posé sur son flocon : aucun trait ne l'en prive),
 * 'affame' (il ne mange plus), 'nourri'. coupe : la commande `couper` qui l'affame et que le jeu acceptera ici, ou null. lieu : sans
 * coupe à portée, la cellule libre au bord du bras la plus proche du joueur (`distances`, distancesCorps), où poser un Appel, ou −1.
 */
export function coupeQuiAffame(vue, coeur, distances, vaine = RIEN) {
  const rien = etat => ({ etat, coupe: null, lieu: -1 });
  if (coeur < 0) return rien('cache');
  const W = vue.W, H = vue.H, P = vue.proprio, org = P[coeur];
  // le cœur seul, son corps ôté : mange-t-il encore ?
  if (coeurMange(vue, coeur, i => i !== coeur, false)) return rien('dessus');
  // ce que l'écran montre d'abord ; s'il ne montre pas ce qui nourrit ce cœur, c'est dans l'ombre, au bout de ce qu'on voit
  const ombre = !coeurMange(vue, coeur, RIEN, false);
  if (ombre && !coeurMange(vue, coeur, RIEN, true)) return rien('affame');
  let coupe = null, sure = false, lieu = -1, dLieu = Infinity;
  for (let i = 0; i < vue.N; i++) {
    if (P[i] !== org) continue;
    const x = i % W, y = (i - x) / W;
    for (const DEMI of DEMIS) for (const [nx, ny] of NORMALES) {
      const c = { type: 'couper', x0: Math.round(x - DEMI * nx), y0: Math.round(y - DEMI * ny), x1: Math.round(x + DEMI * nx), y1: Math.round(y + DEMI * ny), cible: org };
      if (refusCoupe(vue, c) !== RAISONS.horsTerritoire) {
        const ote = retirees(traitALaPortee(vue, c) ?? c, W);
        if (!ote(coeur) && !coeurMange(vue, coeur, ote, ombre)) {
          // un trait sûr, qui l'affame même si une voisine cachée la nourrissait, passe avant un trait qui l'affame dans ce qu'on voit
          const s = ombre || !coeurMange(vue, coeur, ote, true);
          if (coupe === null || (s && !sure)) { coupe = c; sure = s; }
          if (sure) return { etat: 'nourri', coupe, lieu: -1 };
        }
      }
      // (décision 224 a) la portée arrête le trait avant le bras : d'un peu plus près, le même trait entier l'affamerait
      const entier = retirees(c, W);
      if (DEMI > 2 || coupe !== null || entier(coeur) || coeurMange(vue, coeur, entier, ombre)) continue;
      for (let v = -BORD; v <= BORD; v++) for (let u = -BORD; u <= BORD; u++) {
        const a = x + u, b = y + v, j = b * W + a;
        if (a >= 0 && b >= 0 && a < W && b < H && P[j] === PROPRIO_LIBRE && distances[j] < dLieu && !vaine(j)) { dLieu = distances[j]; lieu = j; }
      }
    }
  }
  return { etat: 'nourri', coupe, lieu: coupe === null ? lieu : -1 };
}

/**
 * (Décision 171) Quand aucun trait seul n'affame ce cœur, posé à un carrefour de plusieurs bras : le trait qui lui ôte le plus de flocons.
 * `{ coupe, lieu }`, comme coupeQuiAffame. Le bras tranché ne repousse pas avant la fin de la cicatrice ; un second trait finit le travail.
 */
export function coupeQuiPrive(vue, coeur, distances, vaine = RIEN) {
  const W = vue.W, H = vue.H, P = vue.proprio, org = P[coeur], tous = floconsMange(vue, coeur, RIEN);
  let coupe = null, restent = tous, lieu = -1, dLieu = Infinity, restentLieu = tous;
  if (tous < 2) return { coupe, lieu };
  for (let i = 0; i < vue.N; i++) {
    if (P[i] !== org) continue;
    const x = i % W, y = (i - x) / W;
    for (const DEMI of DEMIS) for (const [nx, ny] of NORMALES) {
      const c = { type: 'couper', x0: Math.round(x - DEMI * nx), y0: Math.round(y - DEMI * ny), x1: Math.round(x + DEMI * nx), y1: Math.round(y + DEMI * ny), cible: org };
      if (refusCoupe(vue, c) !== RAISONS.horsTerritoire) {
        const ote = retirees(traitALaPortee(vue, c) ?? c, W), m = ote(coeur) ? tous : floconsMange(vue, coeur, ote);
        if (m < restent) { coupe = c; restent = m; }
      }
      const entier = retirees(c, W);
      if (DEMI > 2 || coupe !== null || entier(coeur)) continue;
      const n = floconsMange(vue, coeur, entier);
      if (n >= tous || n > restentLieu) continue;
      for (let v = -BORD; v <= BORD; v++) for (let u = -BORD; u <= BORD; u++) {
        const a = x + u, b = y + v, j = b * W + a;
        if (a >= 0 && b >= 0 && a < W && b < H && P[j] === PROPRIO_LIBRE && (n < restentLieu || distances[j] < dLieu) && !vaine(j)) { dLieu = distances[j]; lieu = j; restentLieu = n; }
      }
    }
  }
  return { coupe, lieu: coupe === null ? lieu : -1 };
}
