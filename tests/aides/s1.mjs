// Aides des essais du sprint S1 (docs/v2/s1/SPEC.md) : les données S1 d'un lieu posées ou ôtées, la distance du corps à une
// cellule, une petite scène dont l'essai pose et ôte lui-même les cellules, et la seconde des intentions jouée à la main.
import { readFileSync } from 'node:fs';
import { creerMonde } from '../../src/logique/monde.js';
import { installerRegles } from '../../src/logique/regles.js';
import { creerCorps, naitre, mourir } from '../../src/logique/corps.js';
import { placerCoeur } from '../../src/logique/coeur.js';
import { creerDistances, PAS, LOIN } from '../../src/logique/distances.js';
import { recalculerAttrait } from '../../src/logique/intention.js';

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

/** Une petite scène sans structures : une maille L × H, un corps vide ; `murs` : liste de cellules [x, y] ; `bruitLongueur` : celui du monde. */
export function petiteScene({ L = 60, H = 30, murs = [], graine = 5, bruitLongueur = 0 } = {}) {
  const monde = creerMonde({ largeur: L, hauteur: H, graine, bruitLongueur });
  installerRegles(monde, { structures: false });
  for (const [x, y] of murs) monde.mur[y * L + x] = 1;
  const org = creerCorps(monde, { nom: 'joueur', joueur: true });
  return { monde, org };
}
export function poser(monde, org, cellules) { for (const [x, y] of cellules) if (!naitre(monde, org, y * monde.L + x, 1)) throw new Error(`(${x}, ${y}) non libre`); }
export function oter(monde, org, cellules) { for (const [x, y] of cellules) mourir(monde, org, y * monde.L + x); }
export function coeurEn(monde, org, x, y) { placerCoeur(monde, org, y * monde.L + x); }

/** La fenêtre de service de `org` en ce moment, en notes : largeur0 + largeur1·φ̄ (transport.js, le seuil du front). */
export const fenetreService = org => org.P.largeur0 + org.P.largeur1 * org.etat.phiMoy;

/**
 * Les notes de plus que « d'abord » donnerait en ce moment à une épingle de `org`, lues dans l'attrait que la logique pose
 * (la cellule du corps la plus proche de l'épingle vaut portée + B), puis l'état remis tel quel ; null si aucune épingle
 * n'attire une cellule du corps.
 * (refondu, décision 155 f du J3) Pour le joueur d'un lieu où il ne pousse que sur ordre, la cellule la plus proche se cherche sur le
 * corps relié : une part déliée, gelée, peut en être plus près et lire plus haut. Forme d'avant : toutes les cellules, partout.
 */
export function bonusLu(monde, org) {
  const relie = org.id === 1 && monde.etatJ2?.lieu?.pousseChoisie === 1;
  const garde = [org.epingleDabord[0], org.attrait.slice(), org.epingleDe.slice()];
  let lu = null;
  for (const p of org.etat.intentions) {
    if (p.type === 3 || p.type === 5) continue;
    org.epingleDabord[0] = p.n; recalculerAttrait(monde, org);
    let haut = 0; for (let a = 0; a < org.n; a++) { const c = org.liste[a]; if (!relie || monde.tDelie[c] < 0) haut = Math.max(haut, org.attrait[c]); }
    // (hors de sa borne, l'épingle n'attire rien : le plus haut attrait du corps est alors celui d'une autre, ou 0)
    let sien = false; for (let i = 0; i < monde.N && !sien; i++) sien = org.epingleDe[i] !== 0 && org.etat.intentions[org.epingleDe[i] - 1].n === p.n;
    if (sien) { lu = haut - org.P.porteeIntention; break; }
  }
  org.epingleDabord[0] = garde[0]; recalculerAttrait(monde, org);
  org.attrait.set(garde[1]); org.epingleDe.set(garde[2]);
  return lu;
}

/** Joue une partie à l'écran et relève, à chaque recalcul d'une seconde, la fenêtre et le bonus lu de chaque organisme qui a une épingle. */
export function releverBonus(jouer, lieu, options) {
  const r = { recalculs: 0, manques: [], ecart: 0, pireFenetre: 0, pireJoueur: 0 };
  jouer(lieu, { ...options, suivre: M => {
    if (M.tic % 10 !== 0) return;
    for (const org of M.organismes.slice(1)) {
      if (org.etat.intentions.length === 0) continue;
      const b = bonusLu(M, org), f = fenetreService(org);
      if (b === null) continue;
      r.recalculs++; r.pireFenetre = Math.max(r.pireFenetre, f); if (org.id === 1) r.pireJoueur = Math.max(r.pireJoueur, f);
      r.ecart = Math.max(r.ecart, Math.abs(b - (f + 1)));
      if (!(b > f)) r.manques.push([org.id, M.tic, f, b]);
    }
  } });
  return r;
}
