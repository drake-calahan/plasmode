// Aides des tests des règles du corps : parties à graine (deux organismes, deux nutriments, commandes tirées au sort).
import { creerMonde, executeur, soumettre, avancer } from '../src/logique/monde.js';
import { creerAlea } from '../src/logique/alea.js';
import { REGLABLES } from '../src/logique/parametres.js';
import { installerRegles } from '../src/logique/regles.js';
import { creerCorps } from '../src/logique/corps.js';
import { poserGisement } from '../src/logique/sol.js';
import { depenser } from '../src/logique/coeur.js';
import { semer, installerVisee, sceneReference, creerJoueurPrototype } from '../src/logique/scenes.js';

/** Commande d'essai (en attendant les actes du joueur, hors de ce lot) : dépenser le trésor, qui valide ses arguments. */
export function installerCommandesEssai(monde) {
  executeur(monde, 'essai.depenser', (m, c) => {
    const org = Number.isInteger(c.org) ? m.organismes[c.org] : null;
    depenser(m, org, c.k, c.quantite);
  });
}

/** La scène de référence, avec son joueur scripté et les commandes d'essai. */
export function reference(o = {}) {
  const s = sceneReference(o); installerCommandesEssai(s.monde);
  s.joueur = creerJoueurPrototype(s.monde, s.org);
  return s;
}

/**
 * Un monde tiré au sort : murs en taches, gisements des deux nutriments, deux organismes aux paramètres différents
 * (le second entretient son tissu avec les deux nutriments, a une pompe, un nutriment périssable, un petit trésor).
 */
export function mondeAleatoire(graine, { L = 64, H = 48, K = 2 } = {}) {
  const alea = creerAlea(graine * 7919 + 13);
  const monde = creerMonde({ largeur: L, hauteur: H, graine, nutriments: K });
  installerRegles(monde); installerVisee(monde); installerCommandesEssai(monde);
  for (let t = 0; t < 6; t++) {
    const cx = 2 + alea.entier(L - 4), cy = 2 + alea.entier(H - 4), r = 1 + alea.entier(3);
    for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) { const X = cx + x, Y = cy + y; if (X > 0 && Y > 0 && X < L - 1 && Y < H - 1 && x * x + y * y <= r * r) monde.mur[Y * L + X] = 1; }
  }
  const centres = [[Math.floor(L / 4), Math.floor(H / 2)], [Math.floor(3 * L / 4), Math.floor(H / 2)]];
  for (const [cx, cy] of centres) for (let y = -3; y <= 3; y++) for (let x = -3; x <= 3; x++) monde.mur[(cy + y) * L + cx + x] = 0;
  for (let g = 0; g < 8; g++) poserGisement(monde, { k: g % K, x: 3 + alea.entier(L - 6), y: 3 + alea.entier(H - 6), rayon: 1 + alea.entier(3), quantite: 20 + alea.entier(40), richesse: 1 + alea.suivant(), odorat: 4 + alea.entier(4) });
  const a = creerCorps(monde, { nom: 'un', joueur: true, surcharges: { composition: K === 2 ? [1.5, 0.5] : [1.5] } });
  const b = creerCorps(monde, { nom: 'deux', surcharges: K === 2
    ? { entretien: [0.01, 0.004], perte: [0, 0.002], pompe: 0.25, tresorMax: [40, 5], composition: [1.2, 0.8], mu: 1.5, bloc: 7 }
    : { pompe: 0.25, tresorMax: [40], mu: 1.5, bloc: 7 } });
  semer(monde, a, centres[0][0], centres[0][1], 2, { phi: 1.2, psi: 1 });
  semer(monde, b, centres[1][0], centres[1][1], 2, { phi: 1.0, psi: 0.8 });
  return { monde, alea, orgs: [a, b] };
}

const NOMS_REGLABLES = Object.keys(REGLABLES);

/**
 * Une commande tirée au sort, valide ou non (organisme inconnu, coordonnées hors maille ou non entières, numéro
 * d'intention inconnu, paramètre non réglable ou hors de ses bornes…) : viser, appeler, rappeler, couper, regler, et la
 * commande d'essai essai.depenser.
 */
export function commandeAuHasard(monde, alea) {
  const { L, H } = monde, org = alea.suivant() < 0.9 ? 1 + alea.entier(2) : [0, 7, -1, 1.5, '1'][alea.entier(5)];
  const x = () => alea.suivant() < 0.9 ? alea.entier(L) : [-3, L + 2, 2.5, NaN][alea.entier(4)];
  const y = () => alea.suivant() < 0.9 ? alea.entier(H) : [-3, H + 2, 0.5, Infinity][alea.entier(4)];
  const r = alea.suivant();
  if (r < 0.3) return { type: 'viser', org, x: alea.suivant() < 0.15 ? -1 : x(), y: y() };
  if (r < 0.45) return { type: 'appeler', org, x: x(), y: y() };
  if (r < 0.55) return alea.suivant() < 0.3 ? { type: 'rappeler', org, tout: true } : { type: 'rappeler', org, numero: alea.entier(8) };
  if (r < 0.75) return { type: 'couper', org, x0: x(), y0: y(), x1: x(), y1: y() };
  if (r < 0.9) {
    // un paramètre réglable (parfois un autre nom), une valeur dans ses bornes ou un peu au-delà, au pas du paramètre
    const nom = alea.suivant() < 0.9 ? NOMS_REGLABLES[alea.entier(NOMS_REGLABLES.length)] : ['tolerance', 'inconnu', '__proto__'][alea.entier(3)];
    const b = REGLABLES[nom] ?? { min: 0, max: 1, pas: 0 }, u = -0.1 + 1.2 * alea.suivant();
    let valeur = b.min + u * (b.max - b.min);
    if (b.pas > 0) valeur = Math.round(valeur / b.pas) * b.pas;
    return { type: 'regler', org, nom, valeur, ...(b.parNutriment ? { k: alea.entier(monde.K + 1) } : {}) };
  }
  return { type: 'essai.depenser', org, k: alea.suivant() < 0.9 ? alea.entier(monde.K) : [5, -1, 0.5][alea.entier(3)], quantite: alea.suivant() < 0.9 ? alea.suivant() * 20 : [-1, NaN, Infinity][alea.entier(3)] };
}

/** Joue `tics` tics en soumettant de temps en temps une commande tirée au sort ; `apres(t)` après chaque tic. */
export function jouerAuHasard(monde, alea, tics, apres) {
  for (let t = 0; t < tics; t++) {
    if (alea.suivant() < 0.04) soumettre(monde, commandeAuHasard(monde, alea));
    avancer(monde);
    if (apres) apres(t);
  }
}
