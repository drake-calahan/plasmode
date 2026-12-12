// La scène de l'objectif `sortie` la plus proche du Dédale que le lot L1 fournit (tests/objectifs-acte2.test.mjs,
// couloirSortie, essai neuf de la contre-épreuve de L1, D1), reprise pour le lot A1 (cahier du J3, § 7.1, rang 7 bis) tant
// que Le dédale n'est pas chargeable (ses données viennent du lot L2) : la maille d'Éveil à l'acte II, une salle (x 46 à
// 58, y 46 à 58), un couloir d'une case (y = 52, x 59 à 95), le reste en roche ; le cœur de départ en (52, 52) ; le disque
// de la sortie centré sur lui, de rayon 20 (le premier pas dehors en (73, 52), L0 = 21). Écart à la scène de L1 : les
// gisements 0 (sous le corps) et 1 (en (68, 52), dans le couloir) d'Éveil sont gardés, pour que le corps pousse dans le
// couloir ; deplacerCoeur est ouvert. Rend des données de lieu neuves (pour chargerLieu ou creerPartie).
import { readFileSync } from 'node:fs';

export function lieuCouloir({ notions = ['appel', 'cran', 'poussee', 'coupe', 'deplacerCoeur'], rayon = 20, fin = 3000, avant } = {}) {
  const d = JSON.parse(readFileSync(new URL('../../src/logique/lieux/eveil.json', import.meta.url), 'utf8'));
  d.nom = 'essaiCouloir'; d.rang = 8; d.acte = 2; d.nutriments = 2; d.refLieu = 300; d.succession = false; d.fin = fin;
  d.notions = notions.slice(); d.observateur = null;
  d.murs.rectangles = [{ x0: 0, y0: 0, x1: 103, y1: 45 }, { x0: 0, y0: 59, x1: 103, y1: 103 }, { x0: 0, y0: 46, x1: 45, y1: 58 },
    { x0: 59, y0: 46, x1: 103, y1: 51 }, { x0: 59, y0: 53, x1: 103, y1: 58 }, { x0: 96, y0: 52, x1: 103, y1: 52 }];
  d.gisements = [d.gisements[0], d.gisements[1]];
  d.objectif = { type: 'sortie', zone: { cx: 52, cy: 52, rayon } };
  if (avant !== undefined) d.objectif.avant = avant;
  return d;
}
