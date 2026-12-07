// PLASMODE v2 — les pointes : une cellule du bord qui a une voisine libre note ses voisines libres et retient la
// meilleure. Note = attrait des intentions + odeur des gisements − mucus + bruit fixe (+ prime de gisement, pour une
// voisine posée sur un gisement révélé à l'organisme et non vide : pénombre, sol.js ; + inertie de la direction de
// naissance). Une cellule d'un autre organisme est un obstacle, comme un mur.
// Pointes servies par tic de naissance (cahier du jalon 1, § 7.4, tâche 6) : la cellule i note ses voisines aux tics où
// tic − ne0_i ≡ 0 (mod 4), ne0_i son tic de naissance (champ ne : une cellule née au tic t note pour la première fois au
// tic t + 4) ; les autres gardent leur note. À égalité exacte de la meilleure note, aucune voisine n'est choisie ce tic
// (la cellule n'est pas une pointe jusqu'à sa note suivante) : aucun ordre des directions ne départage.
// Le service des pointes (qui puise, et combien) se décide dans transport.js, la naissance dans croissance.js.

import { ordre } from './monde.js';
import { hache } from './alea.js';
import { essayerAttrait } from './intention.js';

// angle de chaque direction d (en huitièmes de tour, sens horaire, y vers le bas)
const ANGLE = [0, 4, 2, 6, 1, 5, 3, 7];

/** Graine du bruit fixe d'un organisme pendant l'époque du tic `tick` (le bruit est retiré à chaque époque). */
export function graineBruit(monde, org, tick) {
  return ((monde.graine + Math.imul(org.id - 1, 0x9E3779B9)) | 0) ^ Math.imul(((tick / org.P.epoqueBruit) | 0) + 1, 0x632BE5AB);
}

/** Bruit fixe de la cellule i pour la graine d'époque `g`, dans [0, 1) (16 bits). */
export function bruitPointe(i, g) { return (hache(i, g) & 65535) / 65536; }

/** Bloc d'inhibition latérale de la cellule i (une exploratrice au plus par bloc de `taille` × `taille` cellules). */
export function blocDe(monde, i, taille) {
  const L = monde.L, x = i % L, y = (i / L) | 0, nbx = ((L + taille - 1) / taille) | 0;
  return ((y / taille) | 0) * nbx + ((x / taille) | 0);
}

/** Étape du tic : évaluation des pointes de chaque organisme (et l'essai du calcul de leur attrait : intention.js). */
export function evaluerPointes(monde) {
  const orgs = ordre(monde);
  for (let o = 0; o < orgs.length; o++) pointesOrganisme(monde, orgs[o]);
  essayerAttrait(monde);
}

function pointesOrganisme(monde, org) {
  const n = org.n; if (n === 0) return;
  const P = org.P, tick = monde.tic, liste = org.liste, attrait = org.attrait, id = org.id;
  const { mur, proprio, voisin, pasX, pasY, odeur, mucus, gisement, front, score, bdir, dirige, dir, K, ne } = monde;
  const reserve = monde.reserve;
  const wF = P.wNourriture, wO = P.wOdeur, wS = P.wMucus, wB = P.wBruit, wI = P.wInertie, sBloc = P.mucusBloquant;
  const wI2 = 0.5 * wI, wIm = -wI;   // (calculés une fois : un bras de condition sans calcul ne désoptimise rien)
  const g = graineBruit(monde, org, tick);
  const reveles = monde.etat.gisementsReveles, bit = id - 1;   // gisements révélés : un bit par organisme (sol.js)
  for (let a = 0; a < n; a++) {
    const i = liste[a];
    if (((tick - ne[i]) & 3) !== 0) continue;
    let best = -1e9, bd = 0, egal = 0;
    const di = dir[i], ai = di < 8 ? ANGLE[di] : -1;
    for (let d = 0; d < 8; d++) {
      // (une diagonale dont une cellule de coin est un mur ou une cellule d'un autre organisme est fermée : monde.js,
      // ouverte)
      const j = i + voisin[d], ca = i + pasX[d], cb = i + pasY[d], pa = proprio[ca], pb = proprio[cb];
      if (((mur[j] | proprio[j] | mur[ca] | mur[cb]) !== 0) | ((pa !== 0) & (pa !== id)) | ((pb !== 0) & (pb !== id))) continue;
      let nourrit = false;
      // (conditions évaluées en entier, sans court-circuit : un cas rare, comme un gisement épuisé ou du mucus frais
      // sans odeur, ne désoptimise pas la fonction au bout de quelques minutes)
      for (let k = 0; k < K; k++) if ((gisement[j] !== 0) & (reserve[k][j] > 0)) nourrit = true;
      const at = attrait[j];
      if ((mucus[j] > sBloc) & (at <= 0) & !nourrit & (odeur[j] <= 0)) continue;
      // la prime de gisement ne vaut que pour un gisement révélé à l'organisme (le mucus s'efface devant tout gisement non
      // vide, révélé ou non)
      const revele = (reveles[gisement[j]] >> bit) & 1;
      let sc = at + wO * odeur[j] - wS * mucus[j] + wB * bruitPointe(j, g); sc += (nourrit & (revele === 1)) ? wF : 0;
      if (ai >= 0) { const da0 = Math.abs(ANGLE[d] - ai), dw = 8 - da0, da = da0 > 4 ? dw : da0; sc += da === 0 ? wI : da === 1 ? wI2 : da >= 3 ? wIm : 0; }
      // meilleure note et égalité exacte avec elle, sans branche (une égalité est rare en partie, avec le bruit fixe : un
      // chemin jamais pris par la fonction optimisée la désoptimiserait le jour où il l'est)
      const plus = sc > best, pareil = sc === best;
      egal = plus ? 0 : pareil ? 1 : egal; bd = plus ? d : bd; best = plus ? sc : best;
    }
    // aucune voisine admise, ou deux à égalité exacte de la meilleure note : aucune n'est choisie ce tic
    if ((best < -1e8) | (egal === 1)) { front[i] = 0; continue; }
    front[i] = 1; score[i] = best; bdir[i] = bd; dirige[i] = attrait[i + voisin[bd]] > 0 ? 1 : 0;
  }
}
