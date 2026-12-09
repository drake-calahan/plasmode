// PLASMODE v2 — chauffe de l'étape des objectifs (cahier du jalon 2, § 7.7, tâche 2 du lot L ; J2-43 b).
// L'étape des objectifs (regle.js) passe à chaque tic par debits, et une fois par seconde par l'évaluation : le moteur
// JavaScript ne les compilait que vers le tic 480 (debits) et le tic 650 (l'évaluation) d'une partie. Jusque-là, chaque
// nombre à virgule qu'elles lisent (reste d'un gisement, débit, tableau tenu) se lit en boîte : 288 octets par tic, 112 par
// évaluation, sur Premier contact (tests/objectifs.test.mjs, sonde d'allocation, tics 400 à 1 200).
// Choix de forme (comme la chauffe du corps, chauffe-corps.js, et celle des structures) : une fois par processus, au
// premier chargement d'un lieu (chargerLieu, donc après la chauffe du corps dans creerPartie), l'étape tourne CHAUFFE_TICS
// tics sur dix petits lieux chargés comme les vrais (et un monde fait à la main), un par type d'objectif et par gisement (sous le corps : tenu ; au
// loin : non tenu), joués tic par tic ensemble, issues comprises (victoire, défaite « objectif manqué », remises à « en
// cours » après chaque tic). Rien n'en reste ailleurs : ses mondes et leurs événements sont jetés ; une partie a la même
// empreinte avec ou sans elle.

import { creerMonde } from '../monde.js';
import { installerRegles } from '../regles.js';
import { creerCorps, naitre } from '../corps.js';
import { placerCoeur } from '../coeur.js';
import { chargerLieu } from './charger.js';
import { installerLieu, etapeObjectifs } from './regle.js';

/** Tics joués par scène (10 scènes). */
export const CHAUFFE_TICS = 600;

const compte = { faite: false, scenes: 0, tics: 0, victoires: 0, defaites: 0 };

/** Ce que la chauffe de ce processus a joué : `{ faite, scenes, tics, victoires, defaites }` (une copie). */
export function chauffeObjectifs() { return { ...compte }; }

/** La chauffe de l'étape des objectifs, une fois par processus (les appels suivants ne font rien). */
export function chaufferObjectifs() {
  if (compte.faite) return;
  compte.faite = true;
  const types = [
    g => ({ type: 'flocons', n: 2, exclus: [] }),
    g => ({ type: 'relie', gisement: g, prelevements: [100, 300], duree: 120 }),
    g => ({ type: 'rivale', souche: 2, breche: null }),
    g => ({ type: 'tenir', gisement: g }),
    g => ({ type: 'ouvrage', n: 2 }),
  ];
  const mondes = [];
  for (const objectif of types) for (const g of [0, 1]) mondes.push(chargerLieu(lieu(objectif(g)), { graine: 5 }));
  // (le premier tronc tenu pour déjà vu : chercherPremierTronc, qui lit les événements du tic, ne tourne pas ici ; joué
  // sans événement, il se compilait sans rien savoir d'eux et se désoptimisait vers le tic 1 000 de la scène contact,
  // J2-43 b ; la chauffe du corps le chauffe sur de vrais événements)
  // (et un monde fait à la main, sans lieu chargé, comme ceux des chauffes du corps et des essais : sans lui, le premier
  // de ces mondes qui passe ensuite par l'étape désoptimisait debits, recompilé vers le tic 500 de la partie suivante)
  mondes.push(sceneMain());
  for (const monde of mondes) monde.etat.lieu.premierTronc = 1;
  // (les scènes tic par tic, toutes ensemble : le code se compile après avoir vu chaque forme d'objectif)
  for (let t = 0; t < CHAUFFE_TICS; t++) for (const monde of mondes) jouer(monde, t);
  compte.scenes = mondes.length; compte.tics = CHAUFFE_TICS * mondes.length;
}

/**
 * Un petit lieu de l'acte I, chargé comme les vrais (chargerLieu : mêmes formes d'objets que dans une partie, sans quoi
 * le code chauffé se désoptimise au premier tic d'un vrai lieu) : boîte de rayon 18, le joueur posé sur le gisement 0,
 * le gisement 1 au loin, Azur (souche 2) sur le gisement 2 pour l'objectif rivale.
 */
function lieu(objectif) {
  const rivale = objectif.type === 'rivale';
  return {
    nom: 'chauffe', rang: 1, refLieu: 2000, acte: 1, plafondActeI: 15, largeur: 40, hauteur: 40,
    murs: { boiteRonde: { cx: 20, cy: 20, rayon: 18 } },
    depart: { x: 12, y: 20 }, goutte: 40,
    gisements: [
      { numero: 0, x: 12, y: 20, rayon: 2, parCellule: 23, richesse10: 15, odorat: 6 },
      { numero: 1, x: 30, y: 11, rayon: 2, parCellule: 55, richesse10: 15, odorat: 6 },
      { numero: 2, x: 28, y: 28, rayon: 2, parCellule: 23, richesse10: 15, odorat: 6 },
    ],
    notions: ['appel'], aides: [], actes: rivale ? ['devorer', 'epargner'] : [], lentilles: ['flux'],
    rivales: rivale ? [{ souche: 2, numero: 2, depart: { x: 28, y: 28 }, goutte: 30, gisementSous: 2, jetons: 2, humeur: 0,
      genome: 'sauvage', notions: ['appel'] }] : [],
    fin: 100000, objectif, observateur: null, vigilanceDepart: 0, curiositeDepart: 1, zonesCachees: [], longueurCible10: 35,
    marquesOffertes: [], pioche: false,
  };
}

/** Deux corps au contact (comme la scène des défaites de chauffe-corps.js), règles sans structures, aucun objectif. */
function sceneMain() {
  const W = 12, H = 10, monde = creerMonde({ largeur: W, hauteur: H, graine: 3 });
  installerRegles(monde, { structures: false });
  monde.etat.acte = 1;
  const a = creerCorps(monde, { nom: 'joueur', joueur: true });
  for (let y = 4; y <= 5; y++) for (let x = 4; x <= 6; x++) naitre(monde, a, y * W + x, 1.25);
  placerCoeur(monde, a, 4 * W + 5);
  installerLieu(monde, { nom: 'chauffe', fin: 100000, objectif: null });
  return monde;
}

function jouer(monde, t) {
  const I = monde.etat.lieu.issue;
  monde.tic = t;
  etapeObjectifs(monde);
  if (I.etat === 'gagne') compte.victoires++; else if (I.etat === 'perdu') compte.defaites++;
  I.etat = 'enCours'; I.tic = -1; I.cause = null;
  monde.evenements.length = 0;
}
