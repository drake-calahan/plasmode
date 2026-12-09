// PLASMODE v2 — le naïf (cahier du jalon 2, § 0.8, décision 36, J2-80 : le gradient de compétence ; lot L, tâche 4 du
// § 7.7). Il joue l'organisme o : à chaque fin de pouls (monde.tic ≡ 0 mod 60, après le tic ≡ 59), s'il a un jeton libre
// et la notion d'Appel, il appelle le plus proche gisement visible ; jamais de Poussée, de Rendre, de réglage, de coupe ni
// de Morsure. Sans jeton libre : rien (il ne remplace pas).
//
// Gisements visibles : chaque gisement révélé à o, non vide (reste > 0, non épuisé), en son centre (typeAppel
// « gisement ») ; chaque gisement non révélé, non épuisé, avec tache, au centre de sa tache (typeAppel « etendue » ;
// dans la maille hors du bord). Flocons tenus compris (un gisement que le corps touche reste une cible) ; sont écartés
// (Choix) un gisement dont le centre est une cellule de o, et un gisement déjà épinglé (une épingle d'Appel en son
// centre, ou sur une cellule révélée de son sol ; une tache : une épingle en son centre).
// Proximité : la distance de chanfrein du § 0 (pas 5 et 7, creerDistances de distances.js) depuis les cellules de o, les
// murs et les cellules révélées d'un autre organisme bloquant ; une cible hors d'atteinte est écartée ; départage par
// numéro de gisement. Aucune cellule cachée à o n'est lue.
//
// État : aucun dans le monde ; l'automate garde sa dernière décision { tic, commande } pour l'arène et les essais.

import { soumettreAutomate, etatPartie } from '../partie.js';
import { notionOuverte } from '../../logique/commandes.js';
import { gisementRevele, tache } from '../../logique/sol.js';
import { jetonDans, LIBRE, TYPE_MORSURE } from '../../logique/intention.js';
import { creerDistances, LOIN } from '../../logique/distances.js';

const PERIODE = 60;

/** La commande du naïf pour l'organisme o dans l'état du monde : un Appel { type, org, x, y, typeAppel }, ou null. */
export function cibleNaif(monde, o) {
  const org = monde.organismes[o];
  if (!org || org.n === 0 || !notionOuverte(monde, 'appel') || jetonDans(org, LIBRE) < 0) return null;
  const Gs = monde.etat.gisements, L = monde.L, H = monde.H, N = L * H, mur = monde.mur, rev = org.revele;
  const st = monde.etatJ2 ? monde.etatJ2.sansTache : null, I = org.etat.intentions;
  // cellules épinglées et gisements épinglés
  const epingle = new Uint8Array(Gs.length), cellules = new Set();
  for (let a = 0; a < I.length; a++) {
    if (I[a].type === TYPE_MORSURE) continue;
    const i = I[a].y * L + I[a].x; cellules.add(i);
    if (rev[i] === 1) { const g = monde.gisement[i]; if (g > 0) epingle[g] = 1; }
  }
  const cibles = [], t = {};
  for (let g = 1; g < Gs.length; g++) {
    const f = Gs[g];
    if (f.epuise) continue;
    if (gisementRevele(monde, g, org)) {
      const i = f.y * L + f.x;
      if (!(f.reste > 0) || mur[i] !== 0 || epingle[g] === 1 || cellules.has(i)) continue;
      if (rev[i] === 1 && monde.proprio[i] === o) continue;
      cibles.push({ g, i, x: f.x, y: f.y, typeAppel: 'gisement' });
    } else {
      if (st !== null && st[g] === 1) continue;
      tache(monde, g, t);
      if (t.cx < 1 || t.cy < 1 || t.cx >= L - 1 || t.cy >= H - 1) continue;
      const i = t.cy * L + t.cx;
      if (mur[i] !== 0 || cellules.has(i)) continue;
      cibles.push({ g, i, x: t.cx, y: t.cy, typeAppel: 'etendue' });
    }
  }
  if (cibles.length === 0) return null;
  // distances depuis les cellules de o (révélées à o : les siennes le sont)
  const bloque = new Uint8Array(N), sources = new Int32Array(org.n);
  for (let i = 0; i < N; i++) bloque[i] = mur[i] !== 0 || (rev[i] === 1 && monde.proprio[i] !== 0 && monde.proprio[i] !== o) ? 1 : 0;
  for (let a = 0; a < org.n; a++) sources[a] = org.liste[a];
  const Dd = creerDistances(L, H);
  Dd.calculer(bloque, sources, org.n);
  let meilleure = null, dm = LOIN;
  for (const c of cibles) { const d = Dd.dist[c.i]; if (d < dm) { dm = d; meilleure = c; } }
  if (meilleure === null) return null;
  return { type: 'appeler', org: o, x: meilleure.x, y: meilleure.y, typeAppel: meilleure.typeAppel };
}

/**
 * Un naïf qui joue l'organisme o : `jouer(partie)`, appelé après chaque tic, décide à chaque fin de pouls (monde.tic ≡ 0
 * mod 60, tic > 0), soumet sa commande par soumettreAutomate et la rend (null sinon). `derniereDecision` : { tic, commande }.
 */
export function creerNaif(o) {
  const nv = {
    nom: 'naif', o, derniereDecision: null,
    jouer(partie) {
      const monde = partie.monde, tic = monde.tic;
      if (tic === 0 || tic % PERIODE !== 0) return null;
      if (nv.derniereDecision !== null && nv.derniereDecision.tic === tic) return null;
      const e = etatPartie(partie);
      if (e.etat !== 'enCours' || e.pioche) return null;
      const commande = cibleNaif(monde, o);
      nv.derniereDecision = { tic, commande };
      if (commande !== null) soumettreAutomate(partie, o, commande);
      return commande;
    },
    avant() {},
    apres(partie) { nv.jouer(partie); },
  };
  return nv;
}
