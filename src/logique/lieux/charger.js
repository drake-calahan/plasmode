// PLASMODE v2 — chargement d'un lieu (cahier du jalon 1, § 4 et § 7.5, tâche 1). Un lieu est une donnée entière en JSON
// (src/logique/lieux/eveil.json) : la maille, les murs, le départ et la goutte, les gisements, les notions, l'acte, la fin
// datée et l'objectif. Aucun module de src/logique/ ne lit de fichier : la page le lit par fetch, les outils par lecture de
// fichier, le harnais des moteurs le reçoit en objet ; chargerLieu reçoit l'objet et rend le monde, rastérisé par un code
// entier.
//
// Numéros des gisements (§ 4.2) : le numéro dans le lieu (F0 = 0) est celui du JSON, de la trame et des événements ;
// poserGisement numérote à partir de 1 dans l'ordre de pose, et les gisements sont posés dans l'ordre de `numero` (0, 1,
// 2…, sinon le lieu est refusé) : numéro du monde = numéro du lieu + 1.

import { creerMonde } from '../monde.js';
import { installerRegles } from '../regles.js';
import { creerCorps, naitre } from '../corps.js';
import { poserGisement } from '../sol.js';
import { placerCoeur } from '../coeur.js';
import { trier } from '../alea.js';
import { appliquerReglage, REGLAGES } from '../parametres.js';
import { installerLieu } from './regle.js';

/** La plus grande boîte d'un lieu, en cellules (§ 4.1 : au palier × 1, la boîte remplit le disque de l'écran). */
export const BOITE_MAX = 132;

/**
 * Stabilité du pas explicite (révision 3, contrôlée au chargement) : dt·(1/tauRestitution + aspiration) ≤ 1 et
 * pompe·dt ≤ 1, |w| et fm pris à 1. Rend les deux valeurs [a, b] ; lève une erreur nommée (« stabilité ») si l'une dépasse 1.
 * @param {object} P paramètres d'un organisme (parametres.js)
 * @param {number} dt pas de temps (s)
 */
export function controlerStabilite(P, dt) {
  const a = dt * (1 / P.tauRestitution + P.aspiration), b = P.pompe * dt;
  if (!(a <= 1) || !(b <= 1)) {
    const e = new RangeError(`lieu : stabilité refusée, dt·(1/tauRestitution + aspiration) = ${a}, pompe·dt = ${b} (au plus 1 chacun)`);
    e.name = 'ErreurStabilite';
    throw e;
  }
  return [a, b];
}

const entier = v => typeof v === 'number' && Number.isInteger(v);

/** Vérifie la forme du lieu (entiers, maille paire, boîte, numéros) ; lève une erreur claire sinon. */
function verifierLieu(d) {
  if (!d || typeof d !== 'object') throw new TypeError('lieu : pas un objet');
  const tousEntiers = v => typeof v === 'number' ? Number.isInteger(v) : Array.isArray(v) ? v.every(tousEntiers) : v && typeof v === 'object' ? Object.values(v).every(tousEntiers) : true;
  if (!tousEntiers(d)) throw new RangeError('lieu : un nombre du lieu n\'est pas entier (les lieux sont des données entières)');
  if (typeof d.nom !== 'string' || d.nom === '') throw new TypeError('lieu : nom manquant');
  if (!(entier(d.largeur) && entier(d.hauteur) && d.largeur >= 4 && d.hauteur >= 4 && d.largeur % 2 === 0 && d.hauteur % 2 === 0))
    throw new RangeError(`lieu : la maille ${d.largeur} × ${d.hauteur} doit avoir une largeur et une hauteur paires`);
  const b = d.murs && d.murs.boiteRonde;
  if (!b || !entier(b.cx) || !entier(b.cy) || !entier(b.rayon) || b.rayon < 1) throw new RangeError('lieu : murs.boiteRonde { cx, cy, rayon } attendu');
  if (2 * b.rayon > BOITE_MAX) throw new RangeError(`lieu : boîte de ${2 * b.rayon} cellules, plus de ${BOITE_MAX}`);
  if (!Array.isArray(d.gisements)) throw new TypeError('lieu : gisements attendus');
  d.gisements.forEach((g, a) => { if (!g || g.numero !== a) throw new RangeError(`lieu : le gisement de rang ${a} porte le numéro ${g && g.numero} (les numéros suivent 0, 1, 2…)`); });
  if (!(entier(d.acte) && d.acte >= 1)) throw new RangeError(`lieu : acte ${d.acte}`);
  if (!(entier(d.goutte) && d.goutte >= 1)) throw new RangeError(`lieu : goutte ${d.goutte}`);
  if (!Array.isArray(d.notions) || !d.notions.every(n => typeof n === 'string')) throw new TypeError('lieu : notions, une liste de noms');
}

/**
 * Charge le lieu `donnees` (l'objet JSON du § 4.2) et rend le monde, prêt pour son premier tic : murs rastérisés, gisements
 * posés dans l'ordre de leur numéro, goutte de `donnees.goutte` cellules sur le départ (les cellules libres les plus proches
 * du départ, rangées par (dx² + dy², indice) : m 0,6 ; φ 0,5 ; réserve 0,5·capR·m ; ne0 = −(i mod 4)), cœur sur le départ,
 * trésor 0 ; notions, acte (plafonds du trésor, jetons), curiosité de départ ; la règle du lieu (regle.js). La révélation
 * part des cellules de départ (gisementRevele au tic 0). La stabilité est contrôlée au cran le plus fort que le lieu
 * permet (Fort si la notion cran est ouverte, Calme sinon) : un lieu qui échoue est refusé.
 * @param {object} donnees le lieu
 * @param {{ graine?: number, bruitLongueur?: number }} [options]
 */
export function chargerLieu(donnees, { graine = 1, bruitLongueur = 0.15 } = {}) {
  verifierLieu(donnees);
  const d = donnees, W = d.largeur, H = d.hauteur;
  const monde = creerMonde({ largeur: W, hauteur: H, graine, nutriments: 1, bruitLongueur, notions: d.notions });
  installerRegles(monde);
  monde.etat.acte = d.acte;
  // murs : hors du disque de la boîte (le bord de la maille est déjà en murs)
  const { cx, cy, rayon } = d.murs.boiteRonde, R2 = rayon * rayon, mur = monde.mur;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if ((x - cx) * (x - cx) + (y - cy) * (y - cy) > R2) mur[y * W + x] = 1;
  for (const g of d.gisements) poserGisement(monde, { k: 0, x: g.x, y: g.y, rayon: g.rayon, quantite: g.parCellule, richesse: g.richesse10 / 10, odorat: g.odorat });
  const org = creerCorps(monde, { nom: 'joueur', joueur: true });
  // la curiosité de départ, et le contrôle de stabilité au cran le plus fort que le lieu permet
  const curiosite = d.curiositeDepart ?? 1;
  if (!REGLAGES.curiosite.includes(curiosite)) throw new RangeError(`lieu : curiositeDepart ${curiosite}`);
  appliquerReglage(org.P, 'curiosite', curiosite, org.etat.entretien1); org.etat.curiosite = curiosite;
  const essai = { ...org.P };
  if (d.notions.includes('cran')) appliquerReglage(essai, 'cran', REGLAGES.cran[REGLAGES.cran.length - 1], org.etat.entretien1);
  controlerStabilite(essai, monde.dt);
  // la goutte
  const { x: x0, y: y0 } = d.depart, depart = y0 * W + x0;
  if (!(entier(x0) && entier(y0) && x0 > 0 && y0 > 0 && x0 < W - 1 && y0 < H - 1) || mur[depart]) throw new RangeError(`lieu : départ (${x0}, ${y0}) hors de la boîte`);
  const libres = [];
  for (let i = 0; i < monde.N; i++) if (!mur[i]) libres.push(i);
  if (libres.length < d.goutte) throw new RangeError('lieu : la boîte est plus petite que la goutte');
  const goutte = trier(libres, i => { const dx = i % W - x0, dy = ((i / W) | 0) - y0; return dx * dx + dy * dy; }).slice(0, d.goutte);
  const P = org.P;
  for (const i of goutte) {
    naitre(monde, org, i, 0.6);
    monde.ne[i] = 0 - (i % 4);
    for (let k = 0; k < monde.K; k++) { monde.phi[k][i] = 0.5; monde.provision[k][i] = 0.5 * P.capaciteReserve[k] * 0.6; }
  }
  placerCoeur(monde, org, depart);
  monde.etat.cadre = [cx - rayon - 1, cy - rayon - 1, cx + rayon + 2, cy + rayon + 2];
  installerLieu(monde, d);
  return monde;
}
