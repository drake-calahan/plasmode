// PLASMODE v2 — scènes de référence : des mondes tout prêts pour les tests, les mesures et les images.
// La scène de référence est celle du prototype « morphologie » : une boîte ronde, 9 grains de sucre, un corps de
// départ de 13 cellules au centre, et un joueur scripté qui vise le grain non touché le plus proche du corps.

import { creerMonde, executeur, soumettre } from './monde.js';
import { installerRegles } from './regles.js';
import { creerCorps, naitre } from './corps.js';
import { poserGisement } from './sol.js';
import { placerCoeur } from './coeur.js';
import { recalculerAttrait } from './intention.js';
import { organismeDe, celluleValide, refuser } from './commandes.js';

/** Les 9 grains de la partie de référence : [x, y, rayon, quantité par cellule]. */
export const GRAINS9 = [[60, 45, 2, 60], [38, 30, 3, 60], [84, 28, 3, 60], [88, 62, 3, 60], [40, 66, 3, 60], [60, 14, 2, 50], [26, 48, 2, 50], [62, 78, 2, 50], [96, 44, 2, 50]];

/** Murs hors du disque de centre (cx, cy) et de rayon R. */
export function boiteRonde(monde, cx, cy, R) {
  const { L, H, mur } = monde;
  for (let y = 0; y < H; y++) for (let x = 0; x < L; x++) if ((x - cx) * (x - cx) + (y - cy) * (y - cy) > R * R) mur[y * L + x] = 1;
}

/**
 * Corps de départ : un disque de rayon r autour de (cx, cy), de biomasse m, nourri (concentration phi, réserve remplie
 * au niveau psi pour chaque nutriment) ; le cœur est au centre. À faire avant le premier tic (matière initiale).
 */
export function semer(monde, org, cx, cy, r, { phi = 1.2, m = 1, psi = 1 } = {}) {
  const P = org.P;
  for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) {
    if (x * x + y * y > r * r) continue;
    const i = (cy + y) * monde.L + cx + x;
    if (!naitre(monde, org, i, m)) continue;
    for (let k = 0; k < monde.K; k++) { monde.phi[k][i] = phi; monde.provision[k][i] = P.capaciteReserve[k] * m * psi; }
  }
  placerCoeur(monde, org, cy * monde.L + cx);
}

/**
 * Commande de scène `{ type: 'viser', org, x, y }` : la cible unique du joueur scripté du prototype (x < 0 : plus de
 * cible). Elle remplace la cible précédente et s'ajoute aux intentions de l'organisme dans son attrait ; à la
 * différence d'une intention, elle n'est pas retirée quand le corps l'atteint (le joueur scripté choisit lui-même
 * quand changer de cible, comme dans le prototype). Refus : ceux de la commande appeler, sauf le mur.
 */
export function installerVisee(monde) {
  executeur(monde, 'viser', (m, c) => {
    const org = organismeDe(m, c); if (!org) return;
    if (typeof c.x === 'number' && c.x < 0) org.etat.visee = -1;
    else if (celluleValide(m, c.x, c.y)) org.etat.visee = c.y * m.L + c.x;
    else { refuser(m, c, org.id, 'coordonnées invalides'); return; }
    recalculerAttrait(m, org);
  });
}

/**
 * La scène de référence du prototype : boîte ronde 120 × 90 (rayon 42), 9 grains, corps de 13 cellules, graine 7.
 * `bruitLongueur` : bruit des longueurs d'arêtes du monde (0 : la maille exacte du prototype).
 * @returns {{ monde, org }} le monde (règles installées, commande `viser` comprise) et l'organisme du joueur.
 */
export function sceneReference({ graine = 7, surcharges = {}, quota = 1, regles = {}, bruitLongueur = 0 } = {}) {
  const monde = creerMonde({ largeur: 120, hauteur: 90, graine, nutriments: 1, bruitLongueur });
  installerRegles(monde, regles);
  installerVisee(monde);
  boiteRonde(monde, 60, 45, 42);
  for (const [x, y, rayon, q] of GRAINS9) poserGisement(monde, { k: 0, x, y, rayon, quantite: q * quota, richesse: 1.5, odorat: 6 });
  const org = creerCorps(monde, { nom: 'joueur', joueur: true, surcharges });
  semer(monde, org, 60, 45, 2);
  monde.etat.cadre = [16, 1, 105, 90];   // la partie utile de la maille, pour les images
  return { monde, org };
}

/**
 * Joueur scripté du prototype : toutes les 2 s (tic de reste 1), si sa cible est atteinte (une cellule de l'organisme
 * sur le centre du grain), épuisée ou absente, il vise le grain non touché le plus proche d'une cellule du corps.
 * Il ne garde rien : sa cible est org.etat.visee, posée par la commande `viser`. Appeler tic() avant chaque avancer().
 */
export function creerJoueurPrototype(monde, org) {
  const gisements = () => monde.etat.gisements;
  const touche = g => monde.proprio[g.y * monde.L + g.x] === org.id;
  const reste = g => {
    const r = monde.reserve[g.k]; let s = 0;
    for (let y = -g.rayon; y <= g.rayon; y++) for (let x = -g.rayon; x <= g.rayon; x++) s += r[(g.y + y) * monde.L + g.x + x];
    return s;
  };
  return {
    tic() {
      if (monde.tic % 20 !== 1) return;
      const v = org.etat.visee, liste = gisements();
      if (v >= 0) { const g = liste.find(g => g && g.y * monde.L + g.x === v); if (g && !touche(g) && reste(g) > 0) return; }
      let best = null, bd = 1e9;
      for (const g of liste) {
        if (!g || touche(g) || reste(g) <= 0) continue;
        let d = 1e9;
        for (let a = 0; a < org.n; a++) { const i = org.liste[a], dx = i % monde.L - g.x, dy = ((i / monde.L) | 0) - g.y, dd = dx * dx + dy * dy; if (dd < d) d = dd; }
        if (d < bd) { bd = d; best = g; }
      }
      if (best) soumettre(monde, { type: 'viser', org: org.id, x: best.x, y: best.y });
      else if (v >= 0) soumettre(monde, { type: 'viser', org: org.id, x: -1, y: -1 });
    },
  };
}
