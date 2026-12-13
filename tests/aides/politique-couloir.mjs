// La politique écran de l'objectif `sortie` sur le couloir des essais (tests/aides/couloir-sortie.mjs), pour la chaîne de
// l'automate à l'écran de l'acte II (J3-100, lot I2b) tant qu'aucun lieu de l'acte II n'est livré : les politiques des
// lieux (politique-<lieu>.js sur observer()) viennent des lots L, tâche 4. Elle ne lit que la sortie d'observer() :
// - les Appels du scripté d'Éveil (deciderEcran : flocons, taches, épingles, jetons) ;
// - l'objectif de l'acte II (acte2.objectif, champ 44 : type 11 sortie, progrès en millièmes) et la carte que l'écran
//   dessine (carte : propriétaire, cœurs) : le centre de la zone est la place du cœur de départ au premier regard (le
//   disque de la sortie est centré sur lui) ; à chaque fin de pouls, tant que la sortie n'est pas atteinte, le cœur de
//   départ (rang 0) va vers la cellule de son corps la plus éloignée de ce centre (à égalité, le plus petit indice), si
//   elle est plus loin que lui d'au moins 2 cellules et qu'elle a changé, ou que le cœur n'a pas bougé depuis le pouls
//   d'avant sans y être.
// Ce n'est pas une politique de lieu : elle sert à éprouver la chaîne (gestes, contrôle, refus), et la victoire qu'elle
// donne est mesurée, non promise.
import { deciderEcran } from '../../src/interface/automates/ecran.js';

const JOUEUR = 1, ECART = 2, SORTIE = 11;

export function creerPolitiqueCouloir() {
  let centre = null, cible = -1, avant = null;
  const appels = [];
  return function decider(o, sortie) {
    deciderEcran(o, appels);
    sortie.length = 0;
    for (const c of appels) sortie.push(c);
    const C = o.carte, ob = o.acte2?.objectif ?? null, coeur = C?.coeurs?.[0] ?? null;
    if (C === undefined || C === null || coeur === null) return sortie.length;
    if (centre === null) centre = { x: coeur.x, y: coeur.y };
    if (ob === null || ob.type !== SORTIE || ob.progres >= 1000 || o.tic % 60 !== 59) return sortie.length;
    const d2 = (x, y) => (x - centre.x) * (x - centre.x) + (y - centre.y) * (y - centre.y);
    let m = -1, dm = -1;
    for (let i = 0; i < C.W * C.H; i++) {
      if (C.proprio[i] !== JOUEUR) continue;
      const x = i % C.W, y = (i - x) / C.W, d = d2(x, y);
      if (d > dm) { dm = d; m = i; }
    }
    const immobile = avant !== null && avant.x === coeur.x && avant.y === coeur.y;
    avant = { x: coeur.x, y: coeur.y };
    if (m < 0 || m === coeur.y * C.W + coeur.x) return sortie.length;
    if (Math.sqrt(dm) - Math.sqrt(d2(coeur.x, coeur.y)) < ECART) return sortie.length;
    if (m === cible && !immobile) return sortie.length;
    cible = m;
    sortie.push({ type: 'deplacerCoeur', coeur: 0, x: m % C.W, y: (m - (m % C.W)) / C.W });
    return sortie.length;
  };
}
