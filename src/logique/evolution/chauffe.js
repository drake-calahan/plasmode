// PLASMODE v2 — chauffe de l'évolution (cahier du jalon 2, § 7.5, tâche 7 ; Choix 77 : la chauffe des chemins rares
// neufs, sur une petite scène, comme le rodage des structures au J1). Une fois par processus, à la création de la première
// partie (partie.js, creerPartie) : sur un petit lieu fabriqué, jeté ensuite, l'expression se paie et son onde part, la
// pioche s'ouvre, l'aperçu de chaque carte se calcule, les marques s'évaluent (fin de pouls et règles) ; le moteur
// JavaScript a vu ces chemins avant la première partie. Rien n'en reste dans un autre monde (son monde, ses organismes et
// ses événements sont jetés) : la partie a la même empreinte avec ou sans elle (tests/chauffe-evolution.test.mjs).

import { avancer } from '../monde.js';
import { chargerLieu } from '../lieux/charger.js';
import { ouvrirPioche, piocher } from './pioche.js';
import { apercuCarte } from './apercus-cartes.js';
import { evaluerMarques } from './marques.js';

const LIEU = Object.freeze({
  nom: 'chauffe-evolution', refLieu: 9002, acte: 1, largeur: 32, hauteur: 32,
  murs: { boiteRonde: { cx: 16, cy: 16, rayon: 14 } }, depart: { x: 16, y: 16 }, goutte: 30,
  gisements: [{ numero: 0, x: 16, y: 16, rayon: 2, parCellule: 23, richesse10: 15, odorat: 6 }, { numero: 1, x: 22, y: 16, rayon: 2, parCellule: 40, richesse10: 15, odorat: 6 }],
  notions: ['appel'], fin: 9000, objectif: null, observateur: null, vigilanceDepart: 0, curiositeDepart: 1, zonesCachees: [],
});

const compte = { faite: false, expression: 0, pioche: 0, apercu: 0, marques: 0 };

/** Ce que la chauffe a joué : `{ faite, expression, pioche, apercu, marques }` (une copie). */
export function chauffeEvolution() { return { ...compte }; }

/** La chauffe de l'évolution, une fois par processus (les appels suivants ne font rien). */
export function chaufferEvolution() {
  if (compte.faite) return;
  compte.faite = true;
  const m = chargerLieu(LIEU, { graine: 1, bruitLongueur: 0.15 }), org = m.organismes[1];
  m.etatJ2.lieu.pioche = true;
  m.etatJ2.lieu.marquesOffertes = [1, 2, 3, 4, 5, 6, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17];
  // l'expression : le trésor au prix, une expression en attente, jusqu'à la fin de pouls et un pouls d'onde
  org.etatJ2.expressionEnAttente = { locus: 0, allele: 3 };
  for (let t = 0; t < 120; t++) {
    org.etat.coeurs[0].tresor[0] = Math.max(org.etat.coeurs[0].tresor[0], 100);
    avancer(m);
    for (let a = 0; a < m.evenements.length; a++) if (m.evenements[a].type === 'expression') compte.expression++;
    m.evenements.length = 0;
  }
  // les marques : une fin de pouls hors de la ronde 1, et un Épargner fabriqué (faits 5 et 17)
  m.tic = 1859; evaluerMarques(m);
  if (org.etatJ2.evolution.evalue === 1859) compte.marques++;
  m.tic = 1860; m.evenements.push({ tic: 1860, type: 'epargne', org: 1, par: 1 }); evaluerMarques(m);
  m.evenements.length = 0;
  // la pioche, ses aperçus, un choix
  ouvrirPioche(m);
  if (m.etatJ2.pioche.etat === 1) compte.pioche++;
  const bits = new Uint16Array(m.N);
  for (let c = 0; c < m.etatJ2.pioche.cartes.length; c++) { apercuCarte(m, c, bits); compte.apercu++; }
  piocher(m, { type: 'pioche', org: 1, carte: 0 });
}
