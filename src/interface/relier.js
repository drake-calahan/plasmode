// PLASMODE v2 — l'aperçu d'un Relier avant le geste (décision 158 d du cahier du J3 ; sprint S1, tâche S1-2a2) : le passage entier entre
// deux bras, ses cellules, ou pourquoi il est refusé ; et le passage d'un Relier posé, relu du champ 50. Des fonctions pures de la
// dernière trame (la vue du lecteur) : ni dessin, ni geste (tâche S1-2c2), ni lecture du monde.
//
// apercuRelier refait la règle de la logique (src/logique/relier.js, dont l'en-tête dit les bouts, le passage et les refus) sur ce que la
// trame porte ; un essai les compare sur 300 paires (tests/relier-s1.test.mjs). Deux différences avec la commande. La pénombre : une
// cellule d'une rivale que le joueur ne voit pas est libre pour l'aperçu, et prise pour la commande. Et la logique met à jour les
// morceaux déliés une fois par seconde : dans la seconde qui suit une rupture, l'aperçu les voit avant elle.
import { JOUEUR, PROPRIO_MUR, RAISONS, TYPES_EPINGLE, CAUSES_RELIER, PAS_X, PAS_Y, PAS_PAR_ENTIER, OR_ORDRE, OR_NB_JALONS, OR_X1, OR_LARGEUR, OR_LIGNES } from './lecteur-trame.js';
import { corpsRelie } from './route.js';

/** Le plus long passage, en cellules libres ; le détour par le corps, en part du passage (164 f : 1 fois) ; le rayon d'un bout (src/logique/relier.js). */
export const RELIER_MAX = 20, DETOUR_MIN = 1, RAYON_BOUT = 3;
const PAS = 5, DIAGONALE = 7, LOIN = 0x3fffffff;

// la cellule c ferme-t-elle le coin d'un pas du corps ? (un mur, ou un autre organisme)
const ferme = (proprio, c) => proprio[c] !== 0 && proprio[c] !== JOUEUR;
// la voisine de la cellule i par le pas d, ou −1 (hors de la maille, ou un coin fermé)
function voisine(vue, i, d) {
  const { W, H, proprio } = vue, x = i % W, nx = x + PAS_X[d], ny = (i - x) / W + PAS_Y[d];
  if (nx < 0 || ny < 0 || nx >= W || ny >= H) return -1;
  return d >= 4 && (ferme(proprio, i + PAS_X[d]) || ferme(proprio, i + W * PAS_Y[d])) ? -1 : ny * W + nx;
}
/** Les distances aux cellules `sources`, en cinquièmes de cellule, par les cellules où `passe` vaut 1 (Dial, huit seaux) ; LOIN sans chemin. */
function champ(vue, passe, sources) {
  const de = new Int32Array(vue.N).fill(LOIN), seaux = [[], [], [], [], [], [], [], []];
  let attente = 0;
  for (const i of sources) if (passe[i] === 1 && de[i] !== 0) { de[i] = 0; seaux[0].push(i); attente++; }
  for (let t = 0; attente > 0; t++) {
    const seau = seaux[t & 7]; seaux[t & 7] = []; attente -= seau.length;
    for (const i of seau) {
      if (de[i] !== t) continue;   // entrée périmée
      for (let d = 0; d < 8; d++) {
        const j = voisine(vue, i, d), nd = t + (d < 4 ? PAS : DIAGONALE);
        if (j < 0 || passe[j] !== 1 || nd >= de[j]) continue;
        de[j] = nd; seaux[nd & 7].push(j); attente++;
      }
    }
  }
  return de;
}
/** Le bout de la cellule c du corps : ses cellules, la distance de chacune à c, son rayon. */
function boutDe(vue, corps, c) {
  const de = champ(vue, corps, [c]), { N, proprio } = vue, rangs = new Map();
  let bord = LOIN;
  for (let i = 0; i < N; i++) if (de[i] < bord) for (let d = 0; d < 8; d++) { const j = voisine(vue, i, d); if (j >= 0 && proprio[j] === 0) { bord = de[i]; break; } }
  const rayon = Math.max(RAYON_BOUT * PAS, bord < LOIN ? bord + PAS : 0);
  for (let i = 0; i < N; i++) if (de[i] <= rayon) rangs.set(i, de[i]);
  return { rangs, rayon, de };
}
// la cellule du bout la plus proche selon `de` ; à égalité, la plus proche de la cellule choisie, puis le plus petit indice ; −1 sans chemin
function meilleure(de, bout) {
  let m = -1;
  for (const [i, r] of bout.rangs) if (de[i] < LOIN && (m < 0 || de[i] < de[m] || (de[i] === de[m] && (r < bout.rangs.get(m) || (r === bout.rangs.get(m) && i < m))))) m = i;
  return m;
}

/**
 * L'aperçu d'un Relier entre les cellules `a` et `b` ([x, y]), sur la vue `vue` du lecteur de trame :
 * - `refus` : null, ou { code (RAISONS : 34, ou 33 s'il est trop long), cause (CAUSES_RELIER) } ;
 * - `cellules` : les cellules libres du passage (0 sans passage) ;
 * - `chemin` : leurs indices, les deux bouts compris, du bras de `a` à celui de `b` ; null sans passage. Donné aussi à un passage trop
 *   long, ou entre deux bras déjà reliés de près : l'écran peut le montrer avec son refus.
 * Tout ce qui est rendu est neuf, la vue n'est pas touchée. Cinq calculs de distance sur la maille au plus.
 */
export function apercuRelier(vue, a, b) {
  const { W, H, N, proprio } = vue, C = CAUSES_RELIER;
  const au = c => (Array.isArray(c) && Number.isInteger(c[0]) && Number.isInteger(c[1]) && c[0] >= 0 && c[1] >= 0 && c[0] < W && c[1] < H && proprio[c[1] * W + c[0]] === JOUEUR ? c[1] * W + c[0] : -1);
  const dire = (cause, cellules = 0, chemin = null) => ({ refus: cause === 0 ? null : { code: cause === C.loin ? RAISONS.jalonHorsDePortee : RAISONS.ordreInvalide, cause }, cellules, chemin });
  const ca = au(a), cb = au(b);
  if (ca < 0 || cb < 0) return dire(C.bras);
  const corps = new Uint8Array(N); for (let i = 0; i < N; i++) corps[i] = proprio[i] === JOUEUR ? 1 : 0;
  const A = boutDe(vue, corps, ca), B = boutDe(vue, corps, cb);
  if (A.de[cb] <= A.rayon + B.rayon) return dire(C.bras);
  const relie = new Set(corpsRelie(vue));
  if (!relie.has(ca) && !relie.has(cb)) return dire(C.detache);
  const passe = new Uint8Array(N); for (let i = 0; i < N; i++) passe[i] = proprio[i] === 0 ? 1 : 0;
  for (const i of A.rangs.keys()) passe[i] = 1;
  for (const i of B.rangs.keys()) passe[i] = 1;
  const depart = meilleure(champ(vue, passe, [...B.rangs.keys()]), A);
  if (depart < 0) return dire(C.mur);
  const de = champ(vue, passe, [depart]), fin = meilleure(de, B), chemin = [fin];
  for (let i = fin; de[i] > 0;) {
    let s = -1;
    for (let d = 0; d < 8; d++) { const j = voisine(vue, i, d); if (j >= 0 && passe[j] === 1 && de[j] + (d < 4 ? PAS : DIAGONALE) === de[i] && (s < 0 || j < s)) s = j; }
    chemin.push(s); i = s;
  }
  chemin.reverse();
  const n = chemin.length - 2;
  return dire(champ(vue, corps, [depart])[fin] <= DETOUR_MIN * de[fin] ? C.pres : n > RELIER_MAX ? C.loin : 0, n, chemin);
}

/** Un passage (apercuRelier, `chemin`) se prend-il encore sur `vue` : ses bouts à ton corps, le reste libre ? */
export function passageLibre(vue, chemin) {
  const n = chemin.length - 1;
  for (let k = 0; k <= n; k++) if (vue.proprio[chemin[k]] !== (k === 0 || k === n ? JOUEUR : 0)) return false;
  return n > 0;
}

/** Les cellules du passage du Relier de la ligne r du champ 50, les deux bouts compris ; null si la ligne n'en porte pas un. */
export function cheminRelier(vue, r) {
  const o = vue.ordres, b = r * OR_LARGEUR;
  if (!(r >= 0 && r < OR_LIGNES) || o[b + OR_ORDRE] !== TYPES_EPINGLE.relier) return null;
  const chemin = [o[b + OR_X1 + 1] * vue.W + o[b + OR_X1]];
  for (let k = 0; k <= o[b + OR_NB_JALONS]; k++) {
    const d = (o[b + OR_X1 + 4 + Math.floor(k / PAS_PAR_ENTIER)] >> (3 * (k % PAS_PAR_ENTIER))) & 7;
    chemin.push(chemin[k] + PAS_X[d] + PAS_Y[d] * vue.W);
  }
  return chemin;
}
