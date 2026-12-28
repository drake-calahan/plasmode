// PLASMODE v2 — les automates de l'arène (cahier du jalon 1, § 2.2) : inerte, scripté d'Éveil, scripté minimal et joueur
// de la chronique. Ils ne passent que par soumettreJoueur, avec les commandes de l'interface (§ 3.4), et ne jouent aucun
// fantôme. Les deux scriptés ne lisent que la trame, prise par prendreTrame au tic où ils décident et lue par le lecteur
// de l'interface ; leur distance est la distance d'écran (distancesCorps de vue-ecran.js).
//
// Un automate est { nom, avant(P), apres(P, evenements) } : l'arène appelle avant(P) une fois, avant le tic 0, puis
// apres(P, evenements) après chaque tic, avec les événements de ce tic (evenements(P), numéros du lieu). Une commande
// soumise après le tic t prend effet au tic t + 1.
import { soumettreJoueur, prendreTrame, rendreTrame, etatPartie } from '../../src/jeu/partie.js';
import { creerLecteur } from '../../src/interface/lecteur-trame.js';
import { distancesCorps } from '../../src/interface/vue-ecran.js';
import { politiqueEveil } from '../../src/interface/automates/politique-eveil.js';
import { politiqueMinimale } from '../../src/interface/automates/politique-minimale.js';
import { creerChronique } from './chronique.mjs';

/** Les noms des automates. */
export const AUTOMATES = Object.freeze(['inerte', 'eveil', 'minimal', 'chronique']);

// Un scripté : sa politique décide sur la trame des tics t tels que t ≡ reste (mod periode).
function creerScripte(nom, politique, periode, reste) {
  const lecteur = creerLecteur(), sortie = [];
  let distances = null;
  return {
    nom,
    avant() {},
    apres(P) {
      const tic = etatPartie(P).tic;
      if (tic % periode !== reste) return;
      const t = prendreTrame(P);
      if (t === null) return;
      const vue = lecteur.lire(t.buffer);
      if (distances === null || distances.length < vue.N) distances = new Int32Array(vue.N);
      distancesCorps(vue, distances);
      const n = politique(vue, distances, sortie);
      rendreTrame(P, t.buffer);
      for (let a = 0; a < n; a++) soumettreJoueur(P, sortie[a]);
    },
  };
}

/**
 * L'automate `nom` (AUTOMATES) : inerte (aucune commande), eveil (politiqueEveil, aux fins de pouls, tic ≡ 59 mod 60),
 * minimal (politiqueMinimale, aux tics ≡ 9 mod 10), chronique (tools/automates/chronique.mjs, Éveil seulement).
 */
export function creerAutomate(nom) {
  switch (nom) {
    case 'inerte': return { nom, avant() {}, apres() {} };
    case 'eveil': return creerScripte(nom, politiqueEveil, 60, 59);
    case 'minimal': return creerScripte(nom, politiqueMinimale, 10, 9);
    case 'chronique': return creerChronique();
    default: throw new RangeError(`automate inconnu « ${nom} » (${AUTOMATES.join(', ')})`);
  }
}
