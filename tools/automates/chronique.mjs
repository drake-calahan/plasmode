// PLASMODE v2 — le joueur de la chronique d'Éveil (cahier du jalon 1, § 2.2 et § 4.7), pour J1-25. Il connaît les repères
// F0 à F4 (centres des flocons d'Éveil, numéros 0 à 4 du lieu) :
// - au tic 0, il appelle F1 ;
// - au gisementRevele de F2, il appelle F2 et le centre de la tache de F4 ;
// - 100 tics plus tard, il remplace l'épingle de F4 par le centre de la tache de F3 ;
// - ensuite, il ne fait plus rien.
// Les centres des taches sont ceux que montre la trame (tableau(P), tiré de la dernière trame) ; les commandes sont celles
// de l'interface (§ 3.4). Une commande refusée (aucun jeton, par exemple) reste au journal, comme l'interface la jouerait.
import { soumettreJoueur, tableau, etatPartie } from '../../src/jeu/partie.js';

/** Les repères F0 à F4 : centres des flocons d'Éveil (§ 4.2 ; F4 en (30, 74) depuis le réglage de la tâche 7). */
export const REPERES = Object.freeze([
  { numero: 0, x: 52, y: 52 }, { numero: 1, x: 68, y: 52 }, { numero: 2, x: 72, y: 30 }, { numero: 3, x: 10, y: 52 },
  { numero: 4, x: 30, y: 74 },
]);
/** Le remplacement de F4 par F3 vient 100 tics après le gisementRevele de F2 (valeur posée sans mesure, § 2.4). */
export const DELAI_REMPLACEMENT = 100;

const tacheDe = (P, numero) => tableau(P).taches.find(t => t.numero === numero) ?? null;

export function creerChronique() {
  let ticRemplacement = -1, f4 = null, fait = false;
  return {
    nom: 'chronique',
    avant(P) { const f1 = REPERES[1]; soumettreJoueur(P, { type: 'appeler', x: f1.x, y: f1.y, typeAppel: 'gisement' }); },
    apres(P, evenements) {
      if (fait) return;
      const tic = etatPartie(P).tic;
      if (ticRemplacement < 0) {
        if (!evenements.some(e => e.type === 'gisementRevele' && e.gisement === 2)) return;
        const f2 = REPERES[2], t4 = tacheDe(P, 4);
        f4 = t4 === null ? { x: REPERES[4].x, y: REPERES[4].y } : { x: t4.cx, y: t4.cy };
        soumettreJoueur(P, { type: 'appeler', x: f2.x, y: f2.y, typeAppel: 'gisement' });
        soumettreJoueur(P, { type: 'appeler', x: f4.x, y: f4.y, typeAppel: 'etendue' });
        ticRemplacement = tic + DELAI_REMPLACEMENT;
        return;
      }
      if (tic !== ticRemplacement) return;
      fait = true;
      const t3 = tacheDe(P, 3), cible = t3 === null ? REPERES[3] : { x: t3.cx, y: t3.cy };
      const e4 = tableau(P).epingles.find(e => e.x === f4.x && e.y === f4.y);
      soumettreJoueur(P, { type: 'remplacer', epingle: e4 ? e4.numero : -1, x: cible.x, y: cible.y });
    },
  };
}
