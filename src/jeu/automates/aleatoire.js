// PLASMODE v2 — l'aléatoire (cahier du jalon 2, § 0.8, décision 36, J2-80 : le gradient de compétence ; lot L, tâche 4 du
// § 7.7). Il joue l'organisme o : un geste toutes les 10 s (GESTE_ALEATOIRE = 100 tics : aux tics 0, 100, 200…), un Appel
// sur une cible visible tirée au hasard à graine (hache d'alea.js : le tirage du geste k est hache(k, graine) modulo le
// nombre de cibles). Sans jeton libre, le même tirage remplace l'épingle d'Appel la plus ancienne (plus petit numéro) ;
// sans jeton libre ni épingle d'Appel, ou sans la notion d'Appel, ou sans cible, aucun geste.
//
// Cibles visibles (ciblesVisibles) : le centre de chaque gisement révélé à o et non vide (reste > 0, non épuisé), sans
// autre condition (sous le corps, épinglé : l'aléatoire ne trie pas), typeAppel « gisement » ; puis le centre de la tache
// de chaque gisement non révélé, non épuisé, avec tache (Choix : dans la maille hors du bord, hors d'un mur), typeAppel
// « etendue ». Ordre : par numéro de gisement, les gisements révélés d'abord. Aucune cellule cachée à o n'est lue.
//
// État : aucun dans le monde ; l'automate garde sa dernière décision { tic, commande, cibles } (cibles : celles du tirage,
// [] quand le geste est impossible) pour l'arène et les essais.

import { soumettreAutomate, etatPartie } from '../partie.js';
import { hache } from '../../logique/alea.js';
import { notionOuverte } from '../../logique/commandes.js';
import { gisementRevele, tache } from '../../logique/sol.js';
import { jetonDans, LIBRE, TYPE_MORSURE } from '../../logique/intention.js';

/** Tics entre deux gestes de l'aléatoire (10 s). */
export const GESTE_ALEATOIRE = 100;

/** Les cibles visibles de l'organisme o : une liste neuve de { x, y, typeAppel } (voir l'en-tête). */
export function ciblesVisibles(monde, o) {
  const org = monde.organismes[o], Gs = monde.etat.gisements, L = monde.L, mur = monde.mur;
  const st = monde.etatJ2 ? monde.etatJ2.sansTache : null, r = [], taches = [], t = {};
  if (!org) return r;
  for (let g = 1; g < Gs.length; g++) {
    const f = Gs[g];
    if (f.epuise) continue;
    if (gisementRevele(monde, g, org)) {
      if (!(f.reste > 0) || mur[f.y * L + f.x] !== 0) continue;
      r.push({ x: f.x, y: f.y, typeAppel: 'gisement' });
    } else {
      if (st !== null && st[g] === 1) continue;
      tache(monde, g, t);
      if (t.cx < 1 || t.cy < 1 || t.cx >= L - 1 || t.cy >= monde.H - 1 || mur[t.cy * L + t.cx] !== 0) continue;
      taches.push({ x: t.cx, y: t.cy, typeAppel: 'etendue' });
    }
  }
  for (const c of taches) r.push(c);
  return r;
}

// la décision du geste au tic du monde : { commande, cibles }
function geste(monde, o, graine) {
  const org = monde.organismes[o];
  if (!org || org.n === 0 || !notionOuverte(monde, 'appel')) return { commande: null, cibles: [] };
  let ancienne = null;
  const libre = jetonDans(org, LIBRE) >= 0;
  if (!libre) {
    const I = org.etat.intentions;
    for (let a = 0; a < I.length; a++) if (I[a].type !== TYPE_MORSURE && (ancienne === null || I[a].n < ancienne.n)) ancienne = I[a];
    if (ancienne === null) return { commande: null, cibles: [] };
  }
  const cibles = ciblesVisibles(monde, o);
  if (cibles.length === 0) return { commande: null, cibles };
  const c = cibles[hache(monde.tic / GESTE_ALEATOIRE, graine) % cibles.length];
  const commande = libre
    ? { type: 'appeler', org: o, x: c.x, y: c.y, typeAppel: c.typeAppel }
    : { type: 'remplacer', org: o, epingle: ancienne.n, x: c.x, y: c.y };
  return { commande, cibles };
}

/**
 * Un aléatoire qui joue l'organisme o, hasard à graine (`graine` entière ≥ 1). `avant(partie)` joue le geste du tic 0 ;
 * `jouer(partie)`, appelé après chaque tic, joue un geste quand monde.tic ≡ 0 mod 100 (soumettreAutomate, effet au tic
 * suivant) et rend sa commande (null sinon). `derniereDecision` : { tic, commande, cibles }.
 */
export function creerAleatoire(o, { graine = 1 } = {}) {
  if (!(Number.isInteger(graine) && graine >= 1)) throw new RangeError(`aléatoire : graine ${graine} (un entier ≥ 1)`);
  const al = {
    nom: 'aleatoire', o, graine, derniereDecision: null,
    jouer(partie) {
      const monde = partie.monde, tic = monde.tic;
      if (tic % GESTE_ALEATOIRE !== 0) return null;
      if (al.derniereDecision !== null && al.derniereDecision.tic === tic) return null;
      const e = etatPartie(partie);
      if (e.etat !== 'enCours' || e.pioche) return null;
      const { commande, cibles } = geste(monde, o, graine);
      al.derniereDecision = { tic, commande, cibles };
      if (commande !== null) soumettreAutomate(partie, o, commande);
      return commande;
    },
    avant(partie) { al.jouer(partie); },
    apres(partie) { al.jouer(partie); },
  };
  return al;
}
