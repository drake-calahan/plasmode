// Les deux parties de Premier contact du quatrième joueur neuf (docs/v2/s1/neuf-s1-1-d.md), rejouées hors écran : ses ordres aux mêmes
// tics (tests/donnees/neuf-d-contact-13.json et -14.json), sur le lieu livré. Décision 163 du cahier du J3 (§ 0.45, critère 163-5).
// Sous la règle d'avant (793778c), chaque cellule du rejeu est celle de son écran ; une règle qui change la partie la fait diverger après.
// (S1-2c3) Il a joué avant la décision 161 (k) : l'étape « odeurs » se tait ici, sans quoi ses Appels posés sur une odeur suivraient le flocon
// et la suite ne serait plus sa partie.
import { readFileSync } from 'node:fs';
import { creerPartie, avancerPartie, soumettreJoueur, mondeDe } from '../../src/jeu/partie.js';
import { creerEcrivain, ecrireTrame } from '../../src/logique/trame.js';
import { tailleTrame } from '../../src/logique/trame-format.js';
import { creerLecteur } from '../../src/interface/lecteur-trame.js';
import { lireLieu } from './s1.mjs';

/** Sa partie : { graine, fin, ordres: [[tic, commande], …] }. */
export const partieNeuve = graine => JSON.parse(readFileSync(new URL(`../donnees/neuf-d-contact-${graine}.json`, import.meta.url), 'utf8'));

/**
 * Rejoue sa partie `graine` jusqu'au tic `fin` (le dernier de son relevé par défaut) ; `garder(ordre)` : ne garder que certains ordres ;
 * `suivre(monde, P)`, après chaque tic ; rendre false arrête. Rend la partie.
 */
export function rejouerNeuf(graine, { fin = null, garder = () => true, suivre = () => true } = {}) {
  const d = partieNeuve(graine), ordres = d.ordres.filter(garder), P = creerPartie(lireLieu(d.lieu), { graine: d.graine }), m = mondeDe(P);
  m.etapes.find(e => e.nom === 'odeurs').periode = 1 << 30;
  let k = 0;
  while (m.tic < (fin ?? d.fin)) {
    while (k < ordres.length && ordres[k][0] <= m.tic) soumettreJoueur(P, ordres[k++][1]);
    if (avancerPartie(P, 1) === 0 || suivre(m, P) === false) break;
  }
  return P;
}

/** Un lecteur de la trame du monde `m`, écrite à la demande (hors de la partie : rien n'y change). */
export function lecteurDuMonde(m) {
  const tampon = new ArrayBuffer(tailleTrame(m.L, m.H)), E = creerEcrivain(m, [tampon]), l = creerLecteur();
  return () => { ecrireTrame(E, 0); return l.lire(tampon); };
}
