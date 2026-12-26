// PLASMODE v2 — le joueur de la chronique d'Éveil (cahier du jalon 1, § 2.2 et § 4.7), pour J1-25. Il connaît les repères
// F0 à F4 (centres des flocons d'Éveil, numéros 0 à 4 du lieu) :
// - au tic 0, il appelle F1 ;
// - 200 tics après l'intentionAtteinte de F1, il repose le jeton rendu (décision « où reposer le jeton » de 0:30) : un
//   Appel « étendue » vers le centre de la tache de F2 ;
// - au gisementRevele de F2, il remplace cette épingle par F2 (gisement) et appelle le centre de la tache de F4 avec le
//   jeton libre ; si l'épingle de la tache de F2 n'est pas posée (F2 révélé avant elle), il appelle F2 et la tache de F4 ;
//   (décision 161 k du J3, tâche S1-2c3) si l'épingle a suivi l'odeur (odeurSuivie), elle vise déjà F2 : il appelle la tache de F4 ;
// - au gisementAtteint de F4, il remplace l'épingle de F4 par le centre de la tache de F3 ; si elle est déjà atteinte (son
//   jeton est libre), il appelle la tache de F3 ;
// - ensuite, il ne fait plus rien.
// Écart avec le § 2.2 du cahier (« au gisementRevele de F2, il appelle F2 et la tache de F4 ; 100 tics plus tard, il
// remplace F4 par F3 ») : arbitrage 3 du directeur sur le rapport du lot A, leviers (a) et (b) ; mesures et raison dans
// docs/v2/j1/lot-a.md, section « Correction ».
// Les centres des taches sont ceux que montre la trame (tableau(P), tiré de la dernière trame) ; les commandes sont celles
// de l'interface (§ 3.4). Une commande refusée (aucun jeton, par exemple) reste au journal, comme l'interface la jouerait.
import { soumettreJoueur, tableau, etatPartie } from '../../src/jeu/partie.js';

/** Les repères F0 à F4 : centres des flocons d'Éveil (§ 4.2 ; F4 en (30, 74) depuis le réglage de la tâche 7). */
export const REPERES = Object.freeze([
  { numero: 0, x: 52, y: 52 }, { numero: 1, x: 68, y: 52 }, { numero: 2, x: 72, y: 30 }, { numero: 3, x: 10, y: 52 },
  { numero: 4, x: 30, y: 74 },
]);
/** L'Appel vers la tache de F2 vient 200 tics après l'intentionAtteinte de F1 (réglé sur F2 révélé vers 700 : J1-25). */
export const ATTENTE_ETENDUE = 200;

const tacheDe = (P, numero) => tableau(P).taches.find(t => t.numero === numero) ?? null;
const centreTache = (P, numero) => { const t = tacheDe(P, numero); return t === null ? { x: REPERES[numero].x, y: REPERES[numero].y } : { x: t.cx, y: t.cy }; };
const epingleEn = (P, c) => (c === null ? null : tableau(P).epingles.find(e => e.x === c.x && e.y === c.y) ?? null);

export function creerChronique() {
  // étapes : 0 F1 appelé ; 1 F1 atteint, Appel vers la tache de F2 à ticEtendue ; 2 F2 révélé, F4 appelé ; 3 fini
  let etape = 0, ticEtendue = -1, c2 = null, c4 = null;
  const appeler = (P, c, typeAppel) => soumettreJoueur(P, { type: 'appeler', x: c.x, y: c.y, typeAppel });
  return {
    nom: 'chronique',
    avant(P) { appeler(P, REPERES[1], 'gisement'); },
    apres(P, evenements) {
      if (etape === 3) return;
      const tic = etatPartie(P).tic, f1 = REPERES[1];
      let atteinteF1 = false, reveleF2 = false, atteintF4 = false, suitF2 = false;
      for (const e of evenements) {
        if (e.type === 'intentionAtteinte' && e.x === f1.x && e.y === f1.y) atteinteF1 = true;
        else if (e.type === 'gisementRevele' && e.gisement === 2) reveleF2 = true;
        else if (e.type === 'gisementAtteint' && e.gisement === 4) atteintF4 = true;
        else if (e.type === 'odeurSuivie' && e.gisement === 2) suitF2 = true;
      }
      if (etape === 0 && atteinteF1) { etape = 1; ticEtendue = tic + ATTENTE_ETENDUE; }
      if (etape <= 1 && reveleF2) {
        const e2 = epingleEn(P, c2);
        c4 = centreTache(P, 4);
        if (suitF2) { /* rien : elle prend déjà F2 */ }
        else if (e2 !== null) soumettreJoueur(P, { type: 'remplacer', epingle: e2.numero, x: REPERES[2].x, y: REPERES[2].y });
        else appeler(P, REPERES[2], 'gisement');
        appeler(P, c4, 'etendue');
        etape = 2;
        return;
      }
      if (etape === 1 && tic === ticEtendue) { c2 = centreTache(P, 2); appeler(P, c2, 'etendue'); return; }
      if (etape === 2 && atteintF4) {
        const c3 = centreTache(P, 3), e4 = epingleEn(P, c4);
        if (e4 !== null) soumettreJoueur(P, { type: 'remplacer', epingle: e4.numero, x: c3.x, y: c3.y });
        else appeler(P, c3, 'etendue');
        etape = 3;
      }
    },
  };
}
