// Aides des essais du sprint S1 (docs/v2/s1/SPEC.md) : les données S1 d'un lieu posées ou ôtées, la distance du corps à une
// cellule, une petite scène dont l'essai pose et ôte lui-même les cellules, et la seconde des intentions jouée à la main.
import { readFileSync } from 'node:fs';
import { creerMonde } from '../../src/logique/monde.js';
import { installerRegles } from '../../src/logique/regles.js';
import { creerCorps, naitre, mourir } from '../../src/logique/corps.js';
import { placerCoeur } from '../../src/logique/coeur.js';
import { creerDistances, PAS, LOIN } from '../../src/logique/distances.js';

export const lireLieu = nom => JSON.parse(readFileSync(new URL(`../../src/logique/lieux/${nom}.json`, import.meta.url), 'utf8'));

/** Le lieu `d` sous les données S1 : service relatif, usure (300 tics ; null : sans), notion priorite ouverte. */
export function avecS1(d, { usure = 300, jetonsJoueur } = {}) {
  const l = structuredClone(d); l.service = 'relatif';
  if (usure === null) delete l.usure; else l.usure = usure;
  if (jetonsJoueur !== undefined) l.jetonsJoueur = jetonsJoueur;
  if (!l.notions.includes('priorite')) l.notions.push('priorite');
  return l;
}

// un calculateur à part (celui du monde est du travail de la logique : l'essai ne l'emprunte pas)
const calculs = new Map();
function calcul(monde) {
  const cle = `${monde.L}x${monde.H}`;
  if (!calculs.has(cle)) calculs.set(cle, creerDistances(monde.L, monde.H));
  return calculs.get(cle);
}
/** Le champ de distance (chanfrein 5-7, murs compris) à la cellule (x, y), borné à `max`. */
export function champDistance(monde, x, y, max = 400 * PAS) {
  const c = calcul(monde);
  c.calculer(monde.mur, [y * monde.L + x], 1, max, monde.bruitLongueur > 0 ? monde.facteurLongueur : null);
  return Float64Array.from(c.dist);
}
/** La plus petite distance d'une cellule de `org` à (x, y), en unités de chanfrein (LOIN : aucun chemin). */
export function distanceCorps(monde, org, x, y) {
  const d = champDistance(monde, x, y); let m = LOIN;
  for (let a = 0; a < org.n; a++) if (d[org.liste[a]] < m) m = d[org.liste[a]];
  return m;
}

/** Une petite scène sans structures : une maille L × H, un corps vide ; `murs` : liste de cellules [x, y]. */
export function petiteScene({ L = 60, H = 30, murs = [], graine = 5 } = {}) {
  const monde = creerMonde({ largeur: L, hauteur: H, graine });
  installerRegles(monde, { structures: false });
  for (const [x, y] of murs) monde.mur[y * L + x] = 1;
  const org = creerCorps(monde, { nom: 'joueur', joueur: true });
  return { monde, org };
}
export function poser(monde, org, cellules) { for (const [x, y] of cellules) if (!naitre(monde, org, y * monde.L + x, 1)) throw new Error(`(${x}, ${y}) non libre`); }
export function oter(monde, org, cellules) { for (const [x, y] of cellules) mourir(monde, org, y * monde.L + x); }
export function coeurEn(monde, org, x, y) { placerCoeur(monde, org, y * monde.L + x); }
