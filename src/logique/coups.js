// PLASMODE v2 — ce que les coups du joueur prennent à la rivale visée (décision 194 d du J3, cahier § 0.76 ; décision 167 entière, § 0.49).
//
// La carte de fin dit ce qui a compté. Avant, l'écran le devinait : toute baisse des vivres de son cœur dans les 10 tics d'une coupe était à elle, et 10 coupes
// sans effet sur 93 étaient créditées (docs/v2/s1/contre-163b-b.md, m1). Ici, la règle le mesure au tic où le coup tombe, et la trame le porte (champ 54).
//
// Ce qu'un cœur atteint : le S (toutes réserves, arrondi au-dessus, comme le champ 51) sous les cellules de son organisme reliées à lui de proche en proche, par
// les pas ouverts de composerCorps (coeur.js). Lu sur l'état du tic, pas sur les étiquettes des corps : elles ne se refont qu'une fois par seconde.
// - Une coupe du joueur prend, à chaque cœur qui compte (coeurCompte, traiter.js), ce qu'il atteignait juste avant moins ce qu'il atteint juste après.
// - Une mort sous sa Morsure (une cellule morte au contact qu'une cellule du joueur touche dans son couloir vers elle) : ce qu'il atteindrait encore si les
//   seules cellules mordues avaient vécu, moins ce qu'il atteint. Les autres morts du même pas ne sont pas à elle, ni le S que les blessures de ce pas viennent de
//   faire tomber au sol : elle ne l'avait pas à manger (garderSol).
// - Le coup se juge au cœur qu'il laisse le moins nourri, parmi ceux qui perdent quelque chose : c'est lui que la faim presse.
// Le relevé (org.etatJ2.coups de la rivale) garde le nombre de coupes et de cellules tuées, le coup le plus fort, et celui qui a pris ses derniers S : il ne le
// reste que tant qu'elle n'a rien retrouvé (suivreDernier) ; à la merci du joueur, la faim a fait son effet, et il ne bouge plus.
// Il garde aussi, par ligne de merci du joueur sur elle (monde.etatJ2.mercis), combien des pas comptés sont de la faim (noterFaims) : la carte de fin dit « 6 s sans
// flocon » ou « le cœur pressé » d'après la règle. Ni la trame d'avant le pas ni celle d'après ne le disent toujours : une coupe tombe entre les deux, son dernier
// flocon se vide au tic même, sa dernière cellule meurt à ce pas.
// Aucune règle ne le lit, il est hors de l'empreinte (monde.js, partiesJ2) : les parties et les journaux d'avant se rejouent à l'identique. Sous la donnée
// `conduite: 1` et l'objectif rivale seulement, là où la carte le dit.
import { coeurCompte, soucheVisee, assiegee, MERCI } from './traiter.js';
import { GENRES_COUP } from './trame-format.js';

/** Le relevé d'un organisme à qui le joueur n'a rien pris. `coupes` à −1 : inconnu, une partie reprise d'une sauvegarde d'avant ce relevé. `faims`, par ligne de merci. */
export const coupsNeufs = () => ({ coupes: 0, tuees: 0, utiles: 0, dernierGenre: 0, dernierTic: -1, dernierS: 0, fortGenre: 0, fortTic: -1, fortS: 0, faims: [0, 0, 0, 0] });
/** Une partie reprise d'une sauvegarde d'avant ce relevé (corps.js) : ses coupes d'avant, et la faim du compte de merci qui court, ne sont pas connues. */
export function coupsInconnus(C) { C.coupes = -1; C.faims.fill(-1 - MERCI.pas); }

/** Les cœurs lus au plus ; une rivale en a deux ou trois. */
const COEURS = 16;
/** Tableaux de travail (appelée par installerCoupes, avant la chauffe). */
export function installerCoups(monde) {
  const T = monde.travail;
  T.vue = new Int32Array(monde.N); T.vueMarque = new Int32Array(1); T.vuePile = new Int32Array(monde.N);
  T.mordue = new Uint8Array(monde.N); T.atteintAvant = new Int32Array(COEURS);
  T.solAvant = monde.reserve.map(() => new Float64Array(monde.N)); T.solTic = new Int32Array(monde.N).fill(-1);
}
/** Une cellule posée sur un flocon va perdre de sa matière au contact (contact.js) : garde le sol de sa case, avant que la moitié n'y tombe. */
export function garderSol(monde, j) {
  const T = monde.travail, R = monde.reserve;
  for (let k = 0; k < R.length; k++) T.solAvant[k][j] = R[k][j];
  T.solTic[j] = monde.tic;
}

/** La rivale que vise l'objectif du lieu, là où ses coups se relèvent. */
export const releveCoups = (monde, org) => monde.etatJ2.lieu.conduite === 1 && monde.etat.lieu !== null && monde.etat.lieu !== undefined && monde.etat.lieu.objectif?.type === 'rivale'
  && !org.joueur && org.etatJ2.souche === soucheVisee(monde);

/**
 * Le S qu'atteint le cœur posé sur `depart`. Une cellule qui meurt à ce pas (T.mourante) n'est plus là ; `mordues` à 1 : celles que ta Morsure tue le sont
 * encore (ce qui se serait passé sans elle). `avant` : le sol tel qu'il était avant ce pas de contact (garderSol).
 */
function atteint(monde, id, depart, mordues, avant) {
  const { proprio, mur, voisin, pasX, pasY, gisement, reserve } = monde, T = monde.travail, vue = T.vue, pile = T.vuePile, mourante = T.mourante, mordue = T.mordue;
  const marque = ++T.vueMarque[0]; let n = 1, s = 0;
  pile[0] = depart; vue[depart] = marque;
  while (n > 0) {
    const i = pile[--n];
    if (gisement[i] !== 0) { const sol = avant && T.solTic[i] === monde.tic ? T.solAvant : reserve; for (let k = 0; k < reserve.length; k++) s += sol[k][i]; }
    for (let d = 0; d < 8; d++) {
      const j = i + voisin[d];
      if (proprio[j] !== id || vue[j] === marque || (mourante[j] === 1 && (mordues & mordue[j]) === 0)) continue;
      const a = i + pasX[d], b = i + pasY[d], pa = proprio[a], pb = proprio[b];
      if (mur[a] || mur[b] || (pa !== 0 && pa !== id && mourante[a] === 0) || (pb !== 0 && pb !== id && mourante[b] === 0)) continue;
      vue[j] = marque; pile[n++] = j;
    }
  }
  return Math.ceil(s);
}

/** Range dans T.atteintAvant ce que chaque cœur de `org` atteint avant le coup ; −1 pour un cœur qui ne compte pas ou meurt à ce pas. */
function lireAvant(monde, org, morsure) {
  const cs = org.etat.coeurs, T = monde.travail, V = T.atteintAvant;
  for (let h = 0; h < COEURS; h++) V[h] = h < cs.length && coeurCompte(cs, h) && T.mourante[cs[h].cellule] === 0 ? atteint(monde, org.id, cs[h].cellule, morsure ? 1 : 0, morsure) : -1;
}

/** Relit chaque cœur après le coup et note ce qu'il a pris ; rend le S pris (0 : rien). */
function noter(monde, org, genre) {
  const cs = org.etat.coeurs, V = monde.travail.atteintAvant, C = org.etatJ2.coups; let pris = 0, reste = 0;
  for (let h = 0; h < COEURS && h < cs.length; h++) {
    if (V[h] <= 0) continue;
    const r = atteint(monde, org.id, cs[h].cellule, 0, genre === GENRES_COUP.morsure), p = V[h] - r;
    if (p > 0 && (pris === 0 || r < reste || (r === reste && p > pris))) { pris = p; reste = r; }
  }
  if (pris === 0) return 0;
  if (pris > C.fortS) { C.fortGenre = genre; C.fortTic = monde.tic; C.fortS = pris; }
  if (reste === 0) { C.dernierGenre = genre; C.dernierTic = monde.tic; C.dernierS = pris; }
  return pris;
}

/** Une coupe du joueur va tomber sur `cible` (coupe.js, acceptée) : lit ce que ses cœurs atteignent. @returns vrai si elle se relève. */
export function avantCoupe(monde, cible) {
  if (!releveCoups(monde, cible)) return false;
  lireAvant(monde, cible, false);
  return true;
}
/** La coupe est tombée : elle a tué `cellules` cellules (0 : une entaille, ou le vide). */
export function apresCoupe(monde, cible, cellules) {
  const C = cible.etatJ2.coups;
  if (C.coupes >= 0) { C.coupes++; C.tuees += cellules; }
  if (cellules > 0 && noter(monde, cible, GENRES_COUP.coupe) > 0) C.utiles++;
}

/** Les `n` cellules `morts` meurent à ce pas de contact (contact.js, marquées dans T.mourante, avant leur mort) : relève ce que prennent celles que mord le joueur. */
export function releverMorsures(monde, morts, n) {
  const { proprio, voisin, organismes } = monde, T = monde.travail, mordue = T.mordue, cou = organismes[1].couloir;
  for (let q = 2; q < organismes.length; q++) {
    const org = organismes[q]; let nb = 0;
    if (!releveCoups(monde, org)) continue;
    for (let a = 0; a < n; a++) {
      const j = morts[a]; let vise = 0;
      if (proprio[j] !== q) continue;
      for (let d = 0; d < 8; d++) { const i = j + voisin[d]; if (proprio[i] === 1) vise |= (cou[i] >> q) & 1; }
      mordue[j] = vise; nb += vise;
    }
    if (nb === 0) continue;
    lireAvant(monde, org, true); noter(monde, org, GENRES_COUP.morsure);
    for (let a = 0; a < n; a++) mordue[morts[a]] = 0;
  }
}

/** À chaque pas de contact (tic ≡ 1), le coup qui avait pris ses derniers S n'est plus le dernier dès que chacun de ses cœurs a retrouvé de quoi manger ; à la merci du joueur, il reste. */
export function suivreDernier(monde, org) {
  const C = org.etatJ2.coups;
  if (C.dernierTic < 0 || C.dernierTic === monde.tic || monde.tic % 10 !== 1) return;
  const M = monde.etatJ2.mercis, cs = org.etat.coeurs; let vus = 0;
  for (let a = 0; a < M.length; a++) if (M[a].org === org.id && M[a].attaquant === 1 && M[a].fin >= 0) return;
  for (let h = 0; h < cs.length; h++) {
    if (!coeurCompte(cs, h)) continue;
    if (atteint(monde, org.id, cs[h].cellule, 0, false) === 0) return;
    vus++;
  }
  if (vus > 0) { C.dernierGenre = 0; C.dernierTic = -1; C.dernierS = 0; }
}

/** (Décision 210-1) Le compte de rang a a perdu `n` pas (redescendre, traiter.js) : ses pas de faim en perdent autant, d'abord eux ; il n'est tout entier de faim que si tous ses pas l'ont été. */
export function retirerFaims(monde, a, n) {
  const l = monde.etatJ2.mercis[a], org = monde.organismes[l.org];
  if (l.attaquant !== 1 || !releveCoups(monde, org)) return;
  const F = org.etatJ2.coups.faims; F[a] = F[a] > n ? F[a] - n : F[a] < 0 ? F[a] : 0;
}
/** Au pas de contact, juste après que la règle a compté la merci (evaluerMercis, traiter.js), sur le même état : les pas de chaque compte du joueur où ce cœur n'avait rien à manger, pressé ou non. */
export function noterFaims(monde) {
  const M = monde.etatJ2.mercis, O = monde.organismes;
  for (let a = 0; a < M.length; a++) {
    const l = M[a];
    // (une ligne libre, celle d'une rivale, un compte qui redescend, ou une merci déjà gagnée : ce pas n'y a rien compté)
    if (l.org === 0 || l.attaquant !== 1 || l.redescend === 1 || (l.fin >= 0 && l.fin !== monde.tic + MERCI.duree) || !releveCoups(monde, O[l.org])) continue;
    const org = O[l.org], F = org.etatJ2.coups.faims;
    if (l.compte === 1) F[a] = 0;
    // (inconnu, coupsInconnus : jusqu'au compte suivant ; rang −1 : son cœur est mort à ce tic même, avant ce pas, et sa ligne part à l'étape du lieu, traiter.js. Forme d'avant : la partie s'arrêtait là)
    if (F[a] >= 0 && l.coeur >= 0 && assiegee(monde, org, null, org.etat.coeurs[l.coeur].cellule)) F[a]++;
  }
}
