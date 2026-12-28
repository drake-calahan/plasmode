// PLASMODE v2 — le couloir des essais de sortie et sa politique écran : des données de `npm run verifier-ecran`
// (tools/verifier-ecran.mjs, J3-100), qui le joue à la place d'aucun lieu de l'acte II livré. Ils étaient sous
// tests/aides/ (couloir-sortie.mjs, politique-couloir.mjs), dont l'outil dépendait (contre-épreuve d'I2b, m6) : ils sont
// ici, et les deux aides les réexportent, inchangés, pour les essais qui les importent.
import { readFileSync } from 'node:fs';
import { deciderEcran } from '../src/interface/automates/ecran.js';
import { sansS1 } from './moteurs/lieux-s1.js';

// ------------------------------------------------------------------------------------------------------------ le couloir
// La scène de l'objectif `sortie` la plus proche du Dédale que le lot L1 fournit (tests/objectifs-acte2.test.mjs,
// couloirSortie, essai neuf de la contre-épreuve de L1, D1), reprise pour le lot A1 (cahier du J3, § 7.1, rang 7 bis) tant
// que Le dédale n'est pas chargeable (ses données viennent du lot L2) : la maille d'Éveil à l'acte II, une salle (x 46 à
// 58, y 46 à 58), un couloir d'une case (y = 52, x 59 à 95), le reste en roche ; le cœur de départ en (52, 52) ; le disque
// de la sortie centré sur lui, de rayon 20 (le premier pas dehors en (73, 52), L0 = 21). Écart à la scène de L1 : les
// gisements 0 (sous le corps) et 1 (en (68, 52), dans le couloir) d'Éveil sont gardés, pour que le corps pousse dans le
// couloir ; deplacerCoeur est ouvert. Rend des données de lieu neuves (pour chargerLieu ou creerPartie).

export function lieuCouloir({ notions = ['appel', 'cran', 'poussee', 'coupe', 'deplacerCoeur'], rayon = 20, fin = 3000, avant } = {}) {
  // (S1 : un lieu de l'acte II fabriqué, sans les données S1 d'Éveil)
  const d = sansS1(JSON.parse(readFileSync(new URL('../src/logique/lieux/eveil.json', import.meta.url), 'utf8')));
  d.nom = 'essaiCouloir'; d.rang = 8; d.acte = 2; d.nutriments = 2; d.refLieu = 300; d.succession = false; d.fin = fin;
  d.notions = notions.slice(); d.observateur = null;
  d.murs.rectangles = [{ x0: 0, y0: 0, x1: 103, y1: 45 }, { x0: 0, y0: 59, x1: 103, y1: 103 }, { x0: 0, y0: 46, x1: 45, y1: 58 },
    { x0: 59, y0: 46, x1: 103, y1: 51 }, { x0: 59, y0: 53, x1: 103, y1: 58 }, { x0: 96, y0: 52, x1: 103, y1: 52 }];
  d.gisements = [d.gisements[0], d.gisements[1]];
  d.objectif = { type: 'sortie', zone: { cx: 52, cy: 52, rayon } };
  if (avant !== undefined) d.objectif.avant = avant;
  return d;
}

// ---------------------------------------------------------------------------------------- la politique écran du couloir
// La politique écran de l'objectif `sortie` sur le couloir des essais (ci-dessus), pour la chaîne de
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
