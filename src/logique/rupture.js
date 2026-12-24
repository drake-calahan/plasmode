// PLASMODE v2 — l'événement `rupture` (sprint S1, docs/v2/s1/SPEC.md, § 2.16 ; lot S1-1c) : au tic où la mort d'une cellule
// de l'organisme 1 sépare une partie du corps de son cœur, la logique publie rupture { org, cellule, cause }. L'écran
// l'apparie au `delie` du même pouls, publié au tic ≡ 9 par composerCorps (coeur.js), qui ne connaît plus la cellule.
// Rien n'est lu par une règle : aucun champ, aucun état gardé, aucune empreinte ne change.
//
// Relevé : un crochet de décès (auDeces) range chaque cellule de l'organisme 1 qui meurt, avec la cause posée par la règle
// qui la tue (causeMort), 6 si un cœur y battait. Publication : publierRuptures, à la fin de l'étape des morts (coupes
// des commandes, lampe, maigreur, Phage) et à la fin du tic (contacts, coupes des rivales, prélèvement). Un parcours part des cœurs
// vivants par les cellules vivantes (les pas ouverts de composerCorps), puis se prolonge par les cellules mortes du lot :
// un morceau vivant qui n'est atteint qu'ainsi vient d'être séparé, et la rupture porte la cellule morte par où le parcours
// l'atteint. Une cellule morte publie une rupture au plus, même si elle détache deux morceaux. Un corps déjà délié qui se
// rompt encore ne publie rien. Relais : quand le cœur de rang 0 meurt et qu'un autre prend son rang, la rupture porte la
// cellule du cœur mort, cause 6, que le corps se sépare ou non.

import { auDeces, apresRestauration, apresCopie, publierSi } from './monde.js';
import { CAUSES_RUPTURE } from './trame-format.js';

const JOUEUR = 1;
/** Une mort que la spécification ne nomme pas (lampe, Phage, branche rendue, cellule ôtée hors des règles). */
const SANS_NOM = 0;
// marques d'une cellule pendant une publication : morte du lot, vue par le parcours, rupture publiée
const MORTE = 1, VUE = 2, DITE = 4;
// Une rupture est rare : la première, tard dans la partie, prendrait des branches jamais parcourues et désoptimiserait
// publierRuptures ce jour-là (tests/tic.test.mjs). Comme les annonces rares de coeur.js (ESSAIS_ANNONCE), ses premiers appels sans mort font donc
// un essai à blanc : le voisinage du premier cœur (un essai sur deux, le cœur aussi) est tenu pour mort, le parcours
// entier se fait, et ses ruptures ne sont pas publiées (publierSi les range à l'écart). Pour la même raison, les tableaux sont lus avant
// les conditions qui s'en servent : une lecture que son `&&` aurait sautée jusque-là désoptimiserait aussi. Seules les marques sont écrites, puis remises à 0.
const ESSAIS = 16;

/** Tableaux de travail et crochets. À appeler avant installerCoeur : le crochet lit coeurs[] avant que le cœur en sorte. */
export function installerRuptures(monde) {
  const N = monde.N;
  // etat : [nombre de morts relevées, cause en cours, cellule du cœur de rang 0 mort qui laisse un relais (−1 : aucune),
  // essais à blanc qui restent (publierRuptures)]
  const W = monde.travail.rupture = {
    etat: new Int32Array(4), morts: new Int32Array(N), causes: new Uint8Array(N), marque: new Uint8Array(N), file: new Int32Array(N),
  };
  W.etat[2] = -1; W.etat[3] = ESSAIS;
  auDeces(monde, releverMort);
  apresRestauration(monde, oublier); apresCopie(monde, oublier);
}

/** Les morts d'avant une restauration ou une copie ne sont pas celles du monde lu. */
function oublier(monde) { const e = monde.travail.rupture.etat; e[0] = 0; e[1] = SANS_NOM; e[2] = -1; }

/** La règle qui va tuer des cellules nomme sa cause (CAUSES_RUPTURE), et la remet à 0 quand elle a fini. */
export function causeMort(monde, cause) { monde.travail.rupture.etat[1] = cause; }

function releverMort(monde, org, i) {
  if (org.id !== JOUEUR) return;
  const W = monde.travail.rupture, e = W.etat, coeurs = org.etat.coeurs, n = e[0];
  if (n >= monde.N) return;
  let h = -1;
  for (let a = 0; a < coeurs.length; a++) h = coeurs[a].cellule === i ? a : h;
  e[2] = h === 0 && coeurs.length > 1 ? i : e[2];
  // une cellule rendue par le joueur meurt de maigreur, mais ce n'est pas l'entretien qui l'a tuée
  const r = monde.rendue[i], rendue = e[1] === CAUSES_RUPTURE.atrophie && r === 1;
  W.morts[n] = i; W.causes[i] = h >= 0 ? CAUSES_RUPTURE.coeur : rendue ? SANS_NOM : e[1];
  e[0] = n + 1;
}

/** Le tour de i, vivant, en tient-il plus d'un morceau, ou touche-t-il une autre morte du lot ? (0 : sa mort ne sépare rien) */
function suspecte(monde, marque, i, essai) {
  const { proprio, mur, L } = monde, T = TOUR;
  if (essai === 0 && proprio[i] !== 0) return 1;
  T[0] = 1; T[1] = 1 + L; T[2] = L; T[3] = L - 1; T[4] = -1; T[5] = -1 - L; T[6] = -L; T[7] = 1 - L;
  let morceaux = 0;
  for (let k = 0; k < 8; k++) {
    const j = i + T[k], p = i + T[(k + 7) & 7], pp = i + T[(k + 6) & 7], qj = proprio[j], qp = proprio[p], qpp = proprio[pp], mp = mur[p];
    if ((marque[j] & MORTE) !== 0) return 1;
    if (qj !== JOUEUR) continue;
    // relié à la voisine d'avant sur le tour, ou, par la diagonale, à celle d'encore avant si le coin est libre
    if (qp === JOUEUR || ((k & 1) === 0 && qpp === JOUEUR && qp === 0 && mp === 0)) continue;
    morceaux++;
  }
  return morceaux > 1 ? 1 : 0;
}
const TOUR = new Int32Array(8);

/** Le pas de i vers sa voisine d est-il ouvert au joueur ? (monde.js, ouverte, d'une cellule morte ou vivante du joueur) */
function pasOuvert(monde, marque, i, d) {
  const { proprio, mur } = monde, a = i + monde.pasX[d], b = i + monde.pasY[d], pa = proprio[a], pb = proprio[b];
  const ma = marque[a] & MORTE, mb = marque[b] & MORTE, wa = mur[a], wb = mur[b];
  return wa === 0 && wb === 0 && (pa === 0 || pa === JOUEUR || ma !== 0) && (pb === 0 || pb === JOUEUR || mb !== 0);
}

/** Ajoute à la file, depuis file[g..fin − 1], les cellules vivantes du joueur qu'elles atteignent ; rend la fin de la file. */
function repandre(monde, W, g, fin) {
  const proprio = monde.proprio, voisin = monde.voisin, { file, marque } = W;
  for (; g < fin; g++) {
    const i = file[g];
    for (let d = 0; d < 8; d++) {
      const j = i + voisin[d];
      if (proprio[j] === JOUEUR && (marque[j] & (VUE | MORTE)) === 0 && pasOuvert(monde, marque, i, d)) { marque[j] |= VUE; file[fin++] = j; }
    }
  }
  return fin;
}

/** Range à la place des morts le voisinage du premier cœur (et le cœur, aux essais impairs) ; rend leur nombre. */
function preparerEssai(monde, W, org) {
  const e = W.etat, { morts, causes } = W, { proprio, voisin } = monde, coeurs = org.etat.coeurs;
  const c = coeurs.length > 0 ? coeurs[0].cellule : -1;
  if (c < 0 || proprio[c] !== JOUEUR) return 0;
  let n = 0;
  if ((e[3] & 1) === 1) { morts[n++] = c; causes[c] = CAUSES_RUPTURE.coeur; e[2] = c; }
  for (let d = 0; d < 8; d++) { const j = c + voisin[d]; if (proprio[j] === JOUEUR) { suspecte(monde, W.marque, j, 1); morts[n++] = j; causes[j] = CAUSES_RUPTURE.atrophie; } }
  e[3]--;
  return n;
}

/** Publie les ruptures des morts relevées depuis le dernier appel, puis les oublie. */
export function publierRuptures(monde) {
  const W = monde.travail.rupture, e = W.etat, essai = e[0] === 0 && e[3] > 0 ? 1 : 0;
  if (e[0] === 0 && essai === 0) return;
  const org = monde.organismes[JOUEUR];
  if (org === undefined || org === null) { e[0] = 0; return; }
  const nM = essai === 1 ? preparerEssai(monde, W, org) : e[0];
  const { morts, causes, marque, file } = W, { proprio, voisin } = monde, coeurs = org.etat.coeurs, dire = essai === 0;
  let douteuse = e[2] >= 0 ? 1 : 0;
  for (let a = 0; a < nM; a++) { const i = morts[a], p = proprio[i]; if (p !== JOUEUR || essai === 1) marque[i] = MORTE; if (causes[i] === CAUSES_RUPTURE.coeur) douteuse = 1; }
  for (let a = 0; a < nM; a++) { const i = morts[a]; if (douteuse === 0 || essai === 1) douteuse |= suspecte(monde, marque, i, essai); }
  if (douteuse === 1) {
    let fin = 0;
    for (let h = 0; h < coeurs.length; h++) { const c = coeurs[h].cellule; if (c >= 0 && proprio[c] === JOUEUR && (marque[c] & (VUE | MORTE)) === 0) { marque[c] |= VUE; file[fin++] = c; } }
    fin = repandre(monde, W, 0, fin);
    // le même parcours, par les mortes du lot ; les cœurs morts en sont les dernières sources
    for (let g = 0, s = 0; ;) {
      if (g === fin) {
        while (s < nM && !((marque[morts[s]] & (MORTE | VUE)) === MORTE && causes[morts[s]] === CAUSES_RUPTURE.coeur)) s++;
        if (s === nM) break;
        marque[morts[s]] |= VUE; file[fin++] = morts[s];
      }
      const i = file[g++], morte = (marque[i] & MORTE) !== 0;
      for (let d = 0; d < 8; d++) {
        const j = i + voisin[d], vivante = proprio[j] === JOUEUR && (marque[j] & MORTE) === 0;
        if (!(vivante ? morte : (marque[j] & MORTE) !== 0) || (marque[j] & VUE) !== 0 || !pasOuvert(monde, marque, i, d)) continue;
        marque[j] |= VUE; file[fin] = j;
        if (!vivante) { fin++; continue; }
        if ((marque[i] & DITE) === 0) { marque[i] |= DITE; publierSi(monde, dire, { tic: monde.tic, type: 'rupture', org: JOUEUR, cellule: i, cause: causes[i] }); }
        fin = repandre(monde, W, fin, fin + 1);   // tout le morceau d'un coup : une rupture, pas une par cellule de son bord
      }
    }
    if (e[2] >= 0 && (marque[e[2]] & DITE) === 0) publierSi(monde, dire, { tic: monde.tic, type: 'rupture', org: JOUEUR, cellule: e[2], cause: CAUSES_RUPTURE.coeur });
    for (let a = 0; a < fin; a++) marque[file[a]] = 0;
  }
  for (let a = 0; a < nM; a++) marque[morts[a]] = 0;
  e[0] = 0; e[2] = -1;
}
