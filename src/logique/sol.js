// PLASMODE v2 — le sol : ce qui n'est pas vivant et reste quand le corps passe. Gisements (et détritus) de chaque
// nutriment, odeur des gisements, mucus laissé par les cellules mortes. Le sol appartient à la maille, pas à un
// organisme : tout corps peut puiser dans un gisement, toute pointe évite le mucus frais.

import { champ, compte } from './monde.js';

/** Déclare les champs du sol et son compte de matière. `regles` : options des règles (richesse des détritus, mucus). */
export function installerSol(monde, regles) {
  champ(monde, 'reserve', { nutriment: true, vivant: false });    // matière restante dans le sol de la cellule
  champ(monde, 'richesse', { nutriment: true, vivant: false });   // concentration de réserve jusqu'à laquelle une cellule y puise
  champ(monde, 'odeur', { vivant: false });                       // odeur des gisements, de 0 à 1
  champ(monde, 'mucus', { vivant: false });                       // mucus des cellules mortes, de 0 à 1
  champ(monde, 'gisement', { type: Int32Array, vivant: false });  // numéro du gisement posé sur la cellule (0 : aucun)
  monde.etat.gisements = [null];                                  // monde.etat.gisements[numero], le premier numéro est 1
  monde.etat.regles = { ...monde.etat.regles, ...regles };
  compte(monde, 'sol', (m, k) => { const r = m.reserve[k]; let s = 0; for (let i = 0; i < m.N; i++) s += r[i]; return s; });
}

/**
 * Pose un gisement du nutriment k : un disque de rayon `rayon` autour de (x, y) dont chaque cellule libre reçoit
 * `quantite` (matière par cellule) et la richesse `richesse` ; son odeur porte à `odorat` cellules du bord (elle décroît
 * de 1 à 0). Avant le premier tic, la matière fait partie du total initial ; ensuite elle est comptée comme apportée.
 * @returns le numéro du gisement (monde.etat.gisements[numero]).
 */
export function poserGisement(monde, { k = 0, x, y, rayon, quantite, richesse = 1.5, odorat = 6 }) {
  const { L, H, mur, odeur, gisement } = monde, reserve = monde.reserve[k], rich = monde.richesse[k];
  const numero = monde.etat.gisements.length, R = rayon + odorat;
  let total = 0;
  for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
    const X = x + dx, Y = y + dy; if (X < 1 || Y < 1 || X >= L - 1 || Y >= H - 1) continue;
    const i = Y * L + X, d2 = dx * dx + dy * dy;
    if (d2 <= rayon * rayon && !mur[i]) { reserve[i] += quantite; if (richesse > rich[i]) rich[i] = richesse; gisement[i] = numero; total += quantite; }
    if (odorat > 0) { const o = 1 - (Math.sqrt(d2) - rayon) / odorat; if (o > odeur[i]) odeur[i] = o < 1 ? o : 1; }
  }
  if (monde.tic > 0) monde.apporte[k] += total;
  monde.etat.gisements.push({ numero, k, x, y, rayon, initial: total, reste: total, atteint: false, epuise: false });
  return numero;
}

/** Laisse `quantite` du nutriment k dans le sol de la cellule i, comme détritus : un gisement pauvre que tout corps peut reprendre. */
export function deposerDetritus(monde, i, k, quantite) {
  monde.reserve[k][i] += quantite;
  const r = monde.etat.regles.richesseDetritus;
  if (monde.richesse[k][i] < r) monde.richesse[k][i] = r;
}

/** Le sol de la cellule i nourrit-il le tissu posé dessus ? (un gisement posé, qui n'est pas vide) */
export function solNourricier(monde, i) {
  if (!monde.gisement[i]) return false;
  for (let k = 0; k < monde.K; k++) if (monde.reserve[k][i] > 0) return true;
  return false;
}

/** Étape d'une fois par seconde : le mucus s'efface lentement. */
export function effacerMucus(monde) {
  const mucus = monde.mucus, f = monde.etat.regles.effacementMucus, N = monde.N;
  for (let i = 0; i < N; i++) mucus[i] *= f;   // sans condition (0·f = 0) : le premier mucus ne désoptimise pas l'étape
}
