// PLASMODE v2 — le départ pré-simulé d'un lieu (`departSimule`, cahier du jalon 3, partie 1, J3-11 ; modèle formel § 19 ;
// lot C3). Un lieu qui le donne se charge en jouant `tics` tics depuis la goutte, avec la graine du monde, le génome et
// les héritages de la partie (posés avant le premier tic), et les commandes de son journal, chacune au début de son tic,
// dans l'ordre du journal, pour le joueur (org 1). Le journal a le format de `journal(partie)` (src/jeu/partie.js) :
// une liste [{ tic, commande }] (partie 4 § 3.3, Choix). Le monde chargé est celui d'une partie jouée en direct avec le
// même journal, arrêtée au tic `tics` : rien n'est posé à la main, et le tic du monde vaut `tics` (le tic 0 de la partie,
// pour les rondes du lieu, est le premier tic après le départ : la règle du lieu le lit dans departSimule.tics, L4).
// Une restauration (restaurer, restaurerPartie) ne rejoue pas le départ : l'instantané le porte déjà.
import { avancer, soumettre } from './monde.js';
import { exprimerGenome } from './evolution/alleles.js';
import { trier } from './alea.js';

/** Le plus long départ pré-simulé, en tics (J3-11, Choix : 2 min de jeu). */
export const DEPART_TICS_MAX = 1200;

let joues = 0;
/** Le nombre de départs pré-simulés joués dans ce processus (un compteur d'essai : J3-18, la restauration n'en joue pas). */
export function departsJoues() { return joues; }

/**
 * Vérifie `departSimule` d'un lieu : { tics, journal }, tics entier de 1 à 1 200, journal une liste [{ tic, commande }]
 * (tic entier ≥ 0, commande un objet), aucune commande au tic `tics` ou au-delà (le tic `tics` est le premier de la
 * partie). Lève TypeError ou RangeError, en français ; rend true.
 */
export function verifierDepartSimule(s) {
  if (!s || typeof s !== 'object' || s.journal === undefined) throw new TypeError('lieu : departSimule { journal, tics } attendu');
  if (!(Number.isInteger(s.tics) && s.tics >= 1 && s.tics <= DEPART_TICS_MAX)) throw new RangeError(`lieu : departSimule.tics ${s.tics} (au plus 1 200)`);
  if (!Array.isArray(s.journal)) throw new TypeError('lieu : departSimule.journal est une liste [{ tic, commande }] (le format de journal(partie))');
  s.journal.forEach((e, a) => {
    if (!e || typeof e !== 'object') throw new TypeError(`lieu : departSimule.journal[${a}] : { tic, commande } attendu`);
    if (!(Number.isInteger(e.tic) && e.tic >= 0)) throw new TypeError(`lieu : departSimule.journal[${a}] : tic ${e.tic} (un entier ≥ 0)`);
    if (!e.commande || typeof e.commande !== 'object' || Array.isArray(e.commande)) throw new TypeError(`lieu : departSimule.journal[${a}] : commande { type, ... } attendue`);
  });
  for (const e of s.journal) if (e.tic >= s.tics) throw new RangeError(`lieu : departSimule : le journal commande au tic ${e.tic}, au-delà du départ (tics ${s.tics})`);
  return true;
}

/**
 * Joue le départ pré-simulé sur `monde` (chargé au tic 0, goutte posée) : le génome (`genome`, une liste de loci, posé
 * sur le joueur et exprimé), puis les héritages (`heritages`, une fonction (monde) qui pose l'état porté de la partie :
 * appliquerPorte de src/jeu/partie.js), puis `tics` tics avec les commandes du journal (rangées par tic, l'ordre du
 * journal gardé à tic égal ; chacune copiée avec org = 1, comme une commande du joueur). `graine`, si elle est donnée,
 * doit être celle du monde (la graine est posée par creerMonde). Rend le monde.
 * @param {object} monde
 * @param {{ tics: number, journal: { tic: number, commande: object }[] }} departSimule
 * @param {{ graine?: number, genome?: ArrayLike<number> | null, heritages?: ((monde: object) => void) | null }} [options]
 */
export function jouerDepartSimule(monde, departSimule, { graine, genome = null, heritages = null } = {}) {
  verifierDepartSimule(departSimule);
  // (lot L11 du J4 : comparée en entier de 32 bits, comme creerMonde la range, graine | 0 : une graine de lieu ≥ 2³¹,
  // que graineDuLieu rend, était refusée ; forme d'avant : « graine !== monde.graine »)
  if (graine !== undefined && (graine | 0) !== monde.graine) throw new RangeError(`départ pré-simulé : graine ${graine}, le monde a la graine ${monde.graine}`);
  if (monde.tic !== 0) throw new RangeError(`départ pré-simulé : le monde est au tic ${monde.tic} (il se joue depuis le tic 0)`);
  const joueur = monde.organismes[1];
  if (genome !== null && joueur) { joueur.genome.set(genome); exprimerGenome(joueur); }
  if (heritages !== null) heritages(monde);
  // (rangées par tic, l'ordre du journal gardé à tic égal : trier, le seul tri de src/logique/, alea.js)
  const l = trier(departSimule.journal, e => e.tic);
  let prochain = 0;
  for (let t = 0; t < departSimule.tics; t++) {
    while (prochain < l.length && l[prochain].tic === monde.tic) soumettre(monde, { ...l[prochain++].commande, org: 1 });
    avancer(monde);
  }
  joues++;
  return monde;
}
