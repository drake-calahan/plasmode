// PLASMODE v2 — le Scripté du Détour (cahier du jalon 2, § 4.3, Choix ; lot L, tâche 5). Il lit la trame à chaque fin
// de pouls (et celle du tic 0 ; scripte.js) et répond, dans cet ordre :
// 1. tic 0 : Appel d'étendue au centre de la tache moyenne la plus proche (F1), puis au centre de la tache riche (F3) ;
// 2. intentionAtteinte : chaque jeton revenu va au gisement révélé non tenu le plus riche (classe de quantité, puis
//    quantité, puis numéro ; Appel de gisement), sinon à la tache la plus riche non atteinte (Appel d'étendue) ;
// 3. coeurRepu (Poussée ouverte dans le lieu) et jeton libre : pousser sur l'épingle la plus proche de la tache riche
//    (F3, son centre vu au tic 0) ; le cœur resté repu sans jeton libre pousse dès qu'un jeton se libère ;
// 4. première Boucle ou premier Anneau (champ 15, type boucle) : regler cran 2 (Franc) ;
// 5. intervention avec Délié (n ≥ 1, champ 13, à son passage de 0 à au moins 1) : appeler gisement F1 si F1 n'est plus
//    tenu (et a un jeton libre) ;
// 6. Veine en déclin (champ 15, type declin) d'au moins 8 cellules : rendre cette structure (une fois par identité).
import { ST_NUMERO, ST_TYPE, ST_ETAT, ST_LARGEUR, ST_LIGNES, GI_RESTE, GI_LARGEUR, EP_NUMERO, EP_LARGEUR, VIDE, TYPES_STRUCTURE, typeDeCode, longueurDe } from '../lecteur-trame.js';
import {
  decide, jetonsLibres, tacheProche, tacheLaPlusRiche, gisementLePlusRiche, creerSuivi, suivreAtteintes, finDecision, epingleLaPlusProche,
  repu, centreTache, centreGisement, ligneGisement, tenu, MOYENNE, RICHE,
} from './scripte.js';

/** Le cran du Franc (regler cran à l'étape 4) ; la longueur minimale d'une Veine en déclin rendue (étape 6). */
export const CRAN_FRANC = 2, DECLIN_MIN = 8;
/** Le numéro de F1 dans le lieu (étape 5). */
export const F1 = 1;

/** La mémoire neuve du Scripté du Détour. */
export function creerMemoireDetour() {
  return { debut: false, suivi: creerSuivi(), riche: null, repuAvant: false, pousserEnAttente: false, boucle: false, delieAvant: 0, rendues: [] };
}

/**
 * Remplit `sortie` (vidée d'abord) des commandes du Scripté du Détour pour la trame lue dans `vue`, avec `distances` la
 * distance d'écran de ses cellules (distancesCorps) et `memoire` (creerMemoireDetour) ; rend leur nombre (0 hors du tic 0
 * et des fins de pouls).
 */
export function politiqueDetour(vue, distances, sortie, memoire) {
  sortie.length = 0;
  if (!decide(vue.tic)) return 0;
  let libres = jetonsLibres(vue);
  const atteintes = suivreAtteintes(vue, memoire.suivi);
  // 1. tic 0
  if (!memoire.debut) {
    memoire.debut = true;
    const t1 = tacheProche(vue, distances, MOYENNE, sortie, true);
    if (t1 >= 0 && libres > 0) { const c = centreTache(vue, t1); sortie.push({ type: 'appeler', x: c.x, y: c.y, typeAppel: 'etendue' }); libres--; }
    const t3 = tacheProche(vue, distances, RICHE, sortie, true);
    if (t3 >= 0) {
      memoire.riche = centreTache(vue, t3);
      if (libres > 0) { sortie.push({ type: 'appeler', x: memoire.riche.x, y: memoire.riche.y, typeAppel: 'etendue' }); libres--; }
    }
    memoire.repuAvant = repu(vue);
    return finDecision(memoire.suivi, sortie);
  }
  // 2. intentionAtteinte : le jeton revenu
  for (let k = 0; k < atteintes && libres > 0; k++) {
    const g = gisementLePlusRiche(vue, sortie);
    if (g >= 0) { const c = centreGisement(vue, g); sortie.push({ type: 'appeler', x: c.x, y: c.y, typeAppel: 'gisement' }); libres--; continue; }
    const t = tacheLaPlusRiche(vue, distances, sortie);
    if (t < 0) break;
    const c = centreTache(vue, t); sortie.push({ type: 'appeler', x: c.x, y: c.y, typeAppel: 'etendue' }); libres--;
  }
  // 3. coeurRepu : pousser sur l'épingle la plus proche de la tache riche
  const r = repu(vue);
  if (r && !memoire.repuAvant) memoire.pousserEnAttente = true;
  if (!r) memoire.pousserEnAttente = false;
  memoire.repuAvant = r;
  if (memoire.pousserEnAttente && libres > 0 && memoire.riche !== null) {
    const p = epingleLaPlusProche(vue, memoire.riche.x, memoire.riche.y);
    if (p >= 0) { sortie.push({ type: 'pousser', epingle: vue.epingles[p * EP_LARGEUR + EP_NUMERO] }); libres--; memoire.pousserEnAttente = false; }
  }
  // 4. première Boucle ou premier Anneau : le Franc
  const S = vue.structures;
  if (!memoire.boucle) {
    for (let s = 0; s < ST_LIGNES; s++) {
      const b = s * ST_LARGEUR;
      if (S[b + ST_NUMERO] !== VIDE && typeDeCode(S[b + ST_TYPE]) === TYPES_STRUCTURE.boucle) { memoire.boucle = true; sortie.push({ type: 'regler', parametre: 'cran', valeur: CRAN_FRANC }); break; }
    }
  }
  // 5. intervention avec Délié : F1 rappelé s'il n'est plus tenu
  const n = vue.delieN;
  if (n >= 1 && memoire.delieAvant < 1) {
    const g = ligneGisement(vue, F1);
    if (g >= 0 && vue.gisements[g * GI_LARGEUR + GI_RESTE] > 0 && !tenu(vue, g) && libres > 0) {
      const c = centreGisement(vue, g); sortie.push({ type: 'appeler', x: c.x, y: c.y, typeAppel: 'gisement' }); libres--;
    }
  }
  memoire.delieAvant = n;
  // 6. Veine en déclin d'au moins 8 cellules : rendre
  for (let s = 0; s < ST_LIGNES; s++) {
    const b = s * ST_LARGEUR, id = S[b + ST_NUMERO];
    if (id === VIDE || typeDeCode(S[b + ST_TYPE]) !== TYPES_STRUCTURE.declin || longueurDe(S[b + ST_ETAT]) < DECLIN_MIN) continue;
    if (memoire.rendues.includes(id)) continue;
    memoire.rendues.push(id);
    sortie.push({ type: 'rendre', structure: id });
  }
  return finDecision(memoire.suivi, sortie);
}
