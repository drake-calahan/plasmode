// PLASMODE v2 — les pointes : une cellule du bord qui a une voisine libre note ses voisines libres et retient la
// meilleure. Note = attrait des intentions + odeur des gisements − mucus + bruit fixe (+ prime de gisement, pour une
// voisine posée sur un gisement révélé à l'organisme et non vide : pénombre, sol.js ; + inertie de la direction de
// naissance). Une cellule d'un autre organisme est un obstacle, comme un mur.
// Pointes servies par tic de naissance (cahier du jalon 1, § 7.4, tâche 6) : la cellule i note ses voisines aux tics où
// tic − ne0_i ≡ 0 (mod 4), ne0_i son tic de naissance (champ ne : une cellule née au tic t note pour la première fois au
// tic t + 4) ; les autres gardent leur note. À égalité exacte de la meilleure note, aucune voisine n'est choisie ce tic
// (la cellule n'est pas une pointe jusqu'à sa note suivante) : aucun ordre des directions ne départage.
// Cap continu (interrupteur capContinu, cahier du jalon 1, § 7.4, tâche 7) : chaque cellule porte un cap (cx, cy),
// entiers de norme 256 ou nuls, et un écart entier e (champs capX, capY, ecart). À chaque note, g = Σ_v (sc_v − sc_min)·u_v
// sur les voisines admises, les notes sc sans inertie, u_v = (dx, dy) le pas vers v. Si g ≠ 0, le cap tourne d'un quart
// vers 256·g/|g| (cap ← rnd(cap + (256·g/|g| − cap)/4)) puis revient à la norme 256 (cap ← rnd(256·cap/|cap|)) ; un cap
// nul prend rnd(256·g/|g|) ; rnd(x) = signe(x)·floor(|x| + 0,5). La voisine retenue est, parmi celles où cap·u_v > 0,
// celle qui minimise |e + cap × u_v| (cap × u = cx·uy − cy·ux) : la pointe suit le trait de son cap comme une droite
// discrète, sans direction préférée de la maille ; à égalité, la plus forte note ; à égalité encore, aucune. La cellule
// née prend le cap de sa mère et l'écart e + cap × u_v (croissance.js). L'inertie ne joue plus.
// Le service des pointes (qui puise, et combien) se décide dans transport.js, la naissance dans croissance.js.
// Pousser seul (docs/v2/modele.md, § 3.2) : dans un lieu, une pointe non dirigée du joueur n'est une pointe que là où sa
// Curiosité la laisse aller (porteeSeule) : sur un flocon qu'elle touche, dans l'odeur d'un flocon, ou partout.
// Arborescence (greffe 1, lot E1b du J3, partie 3 § 2.4 ; drapeau `greffeArbo` du jeu de la cellule) : une pointe
// n'admet pas une voisine qui touche une cellule de son corps (champ corps) à plus de 20 pas d'elle dans le corps (pas
// ouverts par les cellules de l'organisme, cherchés jusqu'à 20 : arboExclue) ; dans les deux règles (meilleure note, cap
// continu).

import { ordre, ouverte, VX, VY } from './monde.js';
import { estNeutre, modeJeu } from './appels.js';
import { PC, PC_TAILLE } from './evolution/alleles.js';
import { hache } from './alea.js';
import { essayerAttrait } from './intention.js';

// angle de chaque direction d (en huitièmes de tour, sens horaire, y vers le bas)
const PLAIE = Number(process.env.PLAIE ?? 0);
const ANGLE = [0, 4, 2, 6, 1, 5, 3, 7];
// pas (dx, dy) de chaque direction, et notes des voisines admises d'une cellule (cap continu ; tableaux de travail)
const UX = Int32Array.from(VX), UY = Int32Array.from(VY), NOTE = new Float64Array(8), ADMISE = new Uint8Array(8);
// le jeu de paramètres d'une cellule pendant une onde d'expression (décision 45 ; appels.js, modeJeu)
const JEU = new Float64Array(PC_TAILLE);
/** rnd(x) = signe(x)·floor(|x| + 0,5) : l'arrondi du cap continu, symétrique (rnd(−x) = −rnd(x)). */
function rnd(x) { return x < 0 ? -Math.floor(0.5 - x) : Math.floor(x + 0.5); }

/** La distance dans le corps au-delà de laquelle l'Arborescence exclut une voisine (partie 3 § 2.4). */
export const ARBO_PAS = 20;

// tableaux de travail de arboExclue (monde.travail.arbo : distances par cellule, −1 hors de la recherche ; file)
function travailArbo(monde) {
  let A = monde.travail.arbo;
  if (A === undefined || A.dist.length !== monde.N) {
    A = { dist: new Int32Array(monde.N).fill(-1), file: new Int32Array(monde.N), cibles: new Int32Array(8) };
    monde.travail.arbo = A;
  }
  return A;
}

/**
 * Arborescence : 1 si la voisine libre j de la pointe i (de l'organisme `id`) touche une cellule k de son corps (champ
 * corps ; une cellule dont le corps n'est pas encore calculé, 0, en est ; k ≠ i, par un pas ouvert) qui est à plus de ARBO_PAS pas de i dans le corps (recherche en largeur depuis i par
 * les pas ouverts entre cellules de l'organisme, arrêtée à ARBO_PAS ou quand toutes les k sont trouvées) ; 0 sinon.
 */
export function arboExclue(monde, id, i, j) {
  const { proprio, voisin, corps, mur, pasX, pasY } = monde, A = travailArbo(monde), dist = A.dist, file = A.file, cibles = A.cibles, ci = corps[i];
  let nc = 0;
  for (let d = 0; d < 8; d++) {
    const k = j + voisin[d];
    // (le champ corps date du dernier composerCorps, une fois par seconde : une cellule née depuis a encore 0 ; elle
    // compte, comme une cellule du même corps ; le pas de j vers k est ouvert comme si j était déjà de l'organisme :
    // monde.js, ouverte, avec id pour propriétaire de j)
    const ck = corps[k], meme = (ck === ci) | (ck === 0) | (ci === 0), pa = proprio[j + pasX[d]], pb = proprio[j + pasY[d]];
    const ouvert = ((mur[j + pasX[d]] | mur[j + pasY[d]]) === 0) & ((pa === 0) | (pa === id)) & ((pb === 0) | (pb === id));
    if (k !== i && proprio[k] === id && meme === 1 && ouvert === 1) cibles[nc++] = k;
  }
  if (nc === 0) return 0;
  let tete = 0, queue = 0, reste = nc;
  dist[i] = 0; file[queue++] = i;
  while (tete < queue && reste > 0) {
    const c = file[tete++], dc = dist[c];
    if (dc >= ARBO_PAS) break;
    for (let d = 0; d < 8; d++) {
      const v = c + voisin[d];
      if (proprio[v] !== id || dist[v] >= 0 || !ouverte(monde, c, d)) continue;
      dist[v] = dc + 1; file[queue++] = v;
      for (let a = 0; a < nc; a++) if (cibles[a] === v) reste--;
    }
  }
  for (let a = 0; a < queue; a++) dist[file[a]] = -1;
  return reste > 0 ? 1 : 0;
}

/** Graine du bruit fixe d'un organisme pendant l'époque du tic `tick` (le bruit est retiré à chaque époque). */
export function graineBruit(monde, org, tick) {
  return ((monde.graine + Math.imul(org.id - 1, 0x9E3779B9)) | 0) ^ Math.imul(((tick / org.P.epoqueBruit) | 0) + 1, 0x632BE5AB);
}

/** Bruit fixe de la cellule i pour la graine d'époque `g`, dans [0, 1) (16 bits). */
export function bruitPointe(i, g) { return (hache(i, g) & 65535) / 65536; }

/**
 * Bloc d'inhibition latérale de la cellule i (une exploratrice au plus par bloc d'au plus `taille` × `taille` cellules).
 * Pavage symétrique dans les deux axes (cahier du jalon 2, décision 44), **centré** : sur un axe de longueur L, les
 * nb = ceil(L/t) bandes de t cellules sont décalées de la moitié du reste (nb·t − L)/2, si bien que les deux bandes des
 * bords sont rognées d'autant et que l'image d'une bande par x ↔ L − 1 − x est une bande ; quand ce reste est impair, t
 * impair prend une bande de plus (reste + t, pair), et t pair (L impair) une bande centrale de t − 1 cellules sur la
 * colonne du milieu, les autres pavées de t depuis elle. Une maille multiple de t garde le pavage parti de 0. (Le pavage
 * parti de x = 0 n'avait pas d'image par le miroir : piste du biais de position, rapport du lot R, § 7.) Numéro dans
 * [0, nb_x·nb_y) (nombreBlocsAxe ; transport.js dimensionne ses tableaux par lui).
 */
export function blocDe(monde, i, taille) {
  const L = monde.L, x = i % L, y = (i / L) | 0;
  return blocAxe(y, monde.H, taille) * nombreBlocsAxe(L, taille) + blocAxe(x, L, taille);
}

/** Nombre de bandes du pavage centré sur un axe de longueur L (bandes de t). */
export function nombreBlocsAxe(L, t) {
  const nb = ((L + t - 1) / t) | 0, reste = nb * t - L;
  if ((reste & 1) === 0) return nb;
  if ((t & 1) === 1) return nb + 1;
  const xl = (L - t + 1) >> 1, kc = xl > 0 ? (((xl + t - 1) / t) | 0) : 0;
  return 2 * kc + 1;
}

/** Bande de la coordonnée x sur un axe de longueur L (pavage centré, bandes de t ; lue aussi par apercus.js). */
export function blocAxe(x, L, t) {
  const nb = ((L + t - 1) / t) | 0, reste = nb * t - L;
  if ((reste & 1) === 0) return ((x + (reste >> 1)) / t) | 0;
  if ((t & 1) === 1) return ((x + ((reste + t) >> 1)) / t) | 0;
  const xl = (L - t + 1) >> 1, xr = L - 1 - xl, kc = xl > 0 ? (((xl + t - 1) / t) | 0) : 0;
  return x < xl ? kc - 1 - (((xl - 1 - x) / t) | 0) : x > xr ? kc + 1 + (((x - xr - 1) / t) | 0) : kc;
}

/** `org` ne pousse-t-il seul que là où sa Curiosité le laisse aller (le joueur d'un lieu qui donne `pousseChoisie`) ? */
export function choisitSaPousse(monde, org) { return org.id === 1 && monde.etatJ2.lieu.pousseChoisie === 1; }

/**
 * Où une pointe non dirigée de `org` a le droit de pousser : 0, sur une cellule de gisement seulement ; 1, là ou dans une
 * odeur ; 2, partout. Seul le joueur (organisme 1) d'un lieu qui donne `pousseChoisie` choisit (lieux/charger.js ; l'état du
 * lieu, etatJ2.lieu) : sans la notion de Curiosité, 0 ; avec elle, son cran (au cran 0, gExploratrice est nul : aucune
 * n'est servie). Les autres : 2.
 */
export function porteeSeule(monde, org) {
  if (!choisitSaPousse(monde, org)) return 2;
  return monde.notions === null || monde.notions.includes('curiosite') ? org.etat.curiosite : 0;
}

/** Étape du tic : évaluation des pointes de chaque organisme (et l'essai du calcul de leur attrait : intention.js). */
export function evaluerPointes(monde) {
  const orgs = ordre(monde);
  for (let o = 0; o < orgs.length; o++) { const org = orgs[o]; if (org.P.capContinu === 1) pointesCap(monde, org); else pointesOrganisme(monde, org); }
  essayerAttrait(monde);
}

function pointesOrganisme(monde, org) {
  const n = org.n; if (n === 0) return;
  const P = org.P, tick = monde.tic, liste = org.liste, attrait = org.attrait, id = org.id;
  const { mur, proprio, voisin, pasX, pasY, odeur, mucus, gisement, front, score, bdir, dirige, dir, K, ne, rendue } = monde;
  const reserve = monde.reserve;
  const wF = P.wNourriture, wO = P.wOdeur, wS = P.wMucus, wB = P.wBruit, wI = P.wInertie, sBloc = P.mucusBloquant;
  const wI20 = 0.5 * wI, wIm0 = -wI;   // (calculés une fois : un bras de condition sans calcul ne désoptimise rien)
  // une onde d'expression en cours (décision 45 du cahier) : l'inertie du jeu de la cellule qui note
  const mode = modeJeu(monde, org, JEU), parCellule = mode === 2;
  // l'Arborescence (drapeau greffeArbo du jeu du corps ; pendant une onde, celui de la cellule qui note)
  const arbo0 = mode === 0 ? 0 : JEU[PC.greffeArbo];
  const g = graineBruit(monde, org, tick);
  const reveles = monde.etat.gisementsReveles, bit = id - 1;   // gisements révélés : un bit par organisme (sol.js)
  // (point d'appel pointsPointe du J2 : points ajoutés à la note d'une voisine ; appelé seulement s'il n'est pas neutre)
  const pp = monde.appels === null ? null : monde.appels.pointsPointe, actif = pp !== null && !estNeutre(monde, 'pointsPointe');
  // (pousser seul : une voisine sans attrait est permise si l'une de ces deux grandeurs n'est pas nulle, ou partout)
  // (sous cette règle, une pointe sans direction le dit, bdir 8 : l'aperçu d'un autre cran relit la direction, apercus.js)
  const choisie = choisitSaPousse(monde, org) ? 1 : 0;
  const seule = porteeSeule(monde, org), partout = seule === 2 ? 1 : 0, sentie = seule >= 1 ? 1 : 0;
  for (let a = 0; a < n; a++) {
    const i = liste[a];
    if (((tick - ne[i]) & 3) !== 0) continue;
    // (le facteur de gd, × 3 sous Poussée vers l'épingle la plus proche : point d'appel pointsPointe, cible −1)
    const fg = actif ? pp(monde, id, i, -1) : 1;
    let wIi = wI, wI2 = wI20, wIm = wIm0, arbo = arbo0;
    if (parCellule) { monde.appels.parametresCellule(monde, id, i, JEU); wIi = JEU[PC.inertie]; wI2 = 0.5 * wIi; wIm = -wIi; arbo = JEU[PC.greffeArbo]; }
    let best = -1e9, bd = 0, egal = 0;
    const di = dir[i], ai = di < 8 ? ANGLE[di] : -1;
    for (let d = 0; d < 8; d++) {
      // (une diagonale dont une cellule de coin est un mur ou une cellule d'un autre organisme est fermée : monde.js,
      // ouverte)
      const j = i + voisin[d], ca = i + pasX[d], cb = i + pasY[d], pa = proprio[ca], pb = proprio[cb];
      if (((mur[j] | proprio[j] | mur[ca] | mur[cb]) !== 0) | ((pa !== 0) & (pa !== id)) | ((pb !== 0) & (pb !== id))) continue;
      if (PLAIE !== 0 && (PLAIE === 2 || id === 1) && monde.cicatrice !== undefined && monde.cicatrice[j] !== 0 && !monde.appels.naissancePermise(monde, id, j)) continue;
      let nourrit = false;
      // (conditions évaluées en entier, sans court-circuit : un cas rare, comme un gisement épuisé ou du mucus frais
      // sans odeur, ne désoptimise pas la fonction au bout de quelques minutes)
      for (let k = 0; k < K; k++) if ((gisement[j] !== 0) & (reserve[k][j] > 0)) nourrit = true;
      const at = attrait[j] * fg;
      if ((mucus[j] > sBloc) & (at <= 0) & !nourrit & (odeur[j] <= 0)) continue;
      if (arbo === 1 && arboExclue(monde, id, i, j) === 1) continue;
      // la prime de gisement ne vaut que pour un gisement révélé à l'organisme (le mucus s'efface devant tout gisement non
      // vide, révélé ou non)
      const revele = (reveles[gisement[j]] >> bit) & 1;
      let sc = at + wO * odeur[j] - wS * mucus[j] + wB * bruitPointe(j, g); sc += (nourrit & (revele === 1)) ? wF : 0;
      if (actif) sc += pp(monde, id, j, d);
      if (ai >= 0) { const da0 = Math.abs(ANGLE[d] - ai), dw = 8 - da0, da = da0 > 4 ? dw : da0; sc += da === 0 ? wIi : da === 1 ? wI2 : da >= 3 ? wIm : 0; }
      // meilleure note et égalité exacte avec elle, sans branche (une égalité est rare en partie, avec le bruit fixe : un
      // chemin jamais pris par la fonction optimisée la désoptimiserait le jour où il l'est)
      const plus = sc > best, pareil = sc === best;
      egal = plus ? 0 : pareil ? 1 : egal; bd = plus ? d : bd; best = plus ? sc : best;
    }
    // aucune voisine admise, ou deux à égalité exacte de la meilleure note : aucune n'est choisie ce tic
    if ((best < -1e8) | (egal === 1)) { front[i] = 0; bdir[i] = choisie === 1 ? 8 : bdir[i]; continue; }
    // (une cellule d'une branche rendue n'est jamais une pointe : rendre.js, § 3.10.5)
    const jb = i + voisin[bd], menee = attrait[jb] > 0 ? 1 : 0;
    const permise = (menee | partout | (gisement[jb] !== 0 ? 1 : 0) | (sentie & (odeur[jb] > 0 ? 1 : 0)));
    front[i] = (rendue[i] === 0) & permise; score[i] = best; bdir[i] = bd; dirige[i] = menee;
  }
}

/** Les pointes de `org` avec le cap continu (voir l'en-tête) : mêmes voisines admises, mêmes notes, sans l'inertie. */
function pointesCap(monde, org) {
  const n = org.n; if (n === 0) return;
  const P = org.P, tick = monde.tic, liste = org.liste, attrait = org.attrait, id = org.id;
  const { mur, proprio, voisin, pasX, pasY, odeur, mucus, gisement, front, score, bdir, dirige, K, ne, capX, capY, ecart, rendue } = monde;
  const reserve = monde.reserve;
  const wF = P.wNourriture, wO = P.wOdeur, wS = P.wMucus, wB = P.wBruit, sBloc = P.mucusBloquant;
  const g = graineBruit(monde, org, tick);
  const reveles = monde.etat.gisementsReveles, bit = id - 1;
  const pp = monde.appels === null ? null : monde.appels.pointsPointe, actif = pp !== null && !estNeutre(monde, 'pointsPointe');
  // (pousser seul : une voisine sans attrait est permise si l'une de ces deux grandeurs n'est pas nulle, ou partout)
  // (sous cette règle, une pointe sans direction le dit, bdir 8 : l'aperçu d'un autre cran relit la direction, apercus.js)
  const choisie = choisitSaPousse(monde, org) ? 1 : 0;
  const seule = porteeSeule(monde, org), partout = seule === 2 ? 1 : 0, sentie = seule >= 1 ? 1 : 0;
  // l'Arborescence (drapeau greffeArbo du jeu du corps ; pendant une onde, celui de la cellule qui note)
  const mode = modeJeu(monde, org, JEU), arbo0 = mode === 0 ? 0 : JEU[PC.greffeArbo];
  for (let a = 0; a < n; a++) {
    const i = liste[a];
    if (((tick - ne[i]) & 3) !== 0) continue;
    // (le facteur de gd, × 3 sous Poussée vers l'épingle la plus proche : point d'appel pointsPointe, cible −1)
    const fg = actif ? pp(monde, id, i, -1) : 1;
    let arbo = arbo0;
    if (mode === 2) { monde.appels.parametresCellule(monde, id, i, JEU); arbo = JEU[PC.greffeArbo]; }
    // notes des voisines admises (les mêmes règles d'admission et de note que pointesOrganisme, l'inertie en moins)
    let min = Infinity, admises = 0;
    for (let d = 0; d < 8; d++) {
      ADMISE[d] = 0; NOTE[d] = 0;
      const j = i + voisin[d], ca = i + pasX[d], cb = i + pasY[d], pa = proprio[ca], pb = proprio[cb];
      if (((mur[j] | proprio[j] | mur[ca] | mur[cb]) !== 0) | ((pa !== 0) & (pa !== id)) | ((pb !== 0) & (pb !== id))) continue;
      let nourrit = false;
      for (let k = 0; k < K; k++) if ((gisement[j] !== 0) & (reserve[k][j] > 0)) nourrit = true;
      const at = attrait[j] * fg;
      if ((mucus[j] > sBloc) & (at <= 0) & !nourrit & (odeur[j] <= 0)) continue;
      if (arbo === 1 && arboExclue(monde, id, i, j) === 1) continue;
      const revele = (reveles[gisement[j]] >> bit) & 1;
      let sc = at + wO * odeur[j] - wS * mucus[j] + wB * bruitPointe(j, g); sc += (nourrit & (revele === 1)) ? wF : 0;
      if (actif) sc += pp(monde, id, j, d);
      ADMISE[d] = 1; NOTE[d] = sc; min = sc < min ? sc : min; admises++;
    }
    if (admises === 0) { front[i] = 0; bdir[i] = choisie === 1 ? 8 : bdir[i]; continue; }
    // g = Σ (sc_v − sc_min)·u_v, sommé par paires miroir (E et O, SE et SO, NE et NO : l'image x → −x d'une cellule a
    // exactement le g opposé en x et le même en y)
    const w0 = NOTE[0] - min, w1 = NOTE[1] - min, w2 = NOTE[2] - min, w3 = NOTE[3] - min;
    const w4 = NOTE[4] - min, w5 = NOTE[5] - min, w6 = NOTE[6] - min, w7 = NOTE[7] - min;
    const v0 = ADMISE[0] === 1 ? w0 : 0, v1 = ADMISE[1] === 1 ? w1 : 0, v2 = ADMISE[2] === 1 ? w2 : 0, v3 = ADMISE[3] === 1 ? w3 : 0;
    const v4 = ADMISE[4] === 1 ? w4 : 0, v5 = ADMISE[5] === 1 ? w5 : 0, v6 = ADMISE[6] === 1 ? w6 : 0, v7 = ADMISE[7] === 1 ? w7 : 0;
    const gx = (v0 - v1) + ((v4 - v6) + (v7 - v5)), gy = (v2 - v3) + ((v4 + v6) - (v5 + v7));
    let cx = capX[i], cy = capY[i];
    if ((gx !== 0) | (gy !== 0)) {
      const gn = Math.sqrt(gx * gx + gy * gy), tx = 256 * gx / gn, ty = 256 * gy / gn;
      if ((cx === 0) & (cy === 0)) { cx = rnd(tx); cy = rnd(ty); }
      else {
        cx = rnd(cx + (tx - cx) / 4); cy = rnd(cy + (ty - cy) / 4);
        const cn = Math.sqrt(cx * cx + cy * cy);
        if (cn > 0) { cx = rnd(256 * cx / cn); cy = rnd(256 * cy / cn); }
      }
      capX[i] = cx; capY[i] = cy;
    }
    // parmi les voisines devant le cap (cap·u > 0), la plus petite |e + cap × u| ; à égalité, la plus forte note ; à
    // égalité encore, aucune (sans branche : l'ordre des directions ne départage rien)
    const e = ecart[i];
    let bd = -1, bE = 0x7fffffff, bSc = -Infinity, egal = 0;
    for (let d = 0; d < 8; d++) {
      const ux = UX[d], uy = UY[d];
      if ((ADMISE[d] === 0) | (cx * ux + cy * uy <= 0)) continue;
      const x = e + cx * uy - cy * ux, v = x < 0 ? -x : x, sc = NOTE[d];
      const mieux = (v < bE) | ((v === bE) & (sc > bSc)), pareil = (v === bE) & (sc === bSc);
      egal = mieux ? 0 : pareil ? 1 : egal; bd = mieux ? d : bd; bSc = mieux ? sc : bSc; bE = mieux ? v : bE;
    }
    if ((bd < 0) | (egal === 1)) { front[i] = 0; bdir[i] = choisie === 1 ? 8 : bdir[i]; continue; }
    const jb = i + voisin[bd], menee = attrait[jb] > 0 ? 1 : 0;
    const permise = (menee | partout | (gisement[jb] !== 0 ? 1 : 0) | (sentie & (odeur[jb] > 0 ? 1 : 0)));
    front[i] = (rendue[i] === 0) & permise; score[i] = bSc; bdir[i] = bd; dirige[i] = menee;
  }
}
