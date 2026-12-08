// PLASMODE v2 — harnais des moteurs (cahier du jalon 1, § 3.2, J1-05a). Il ne touche à aucune API de Node ni du
// navigateur : le même fichier tourne sous Node (tools/moteurs/node.mjs) et dans Chromium, Firefox et WebKit
// (tools/moteurs/navigateurs.mjs). Il reçoit le lieu en objet (aucun module de src/logique/ ne lit de fichier), le joue
// avec le scripté d'Éveil et rend l'empreinte de la partie à la fin de chaque seconde (tics 9, 19, 29…). Le lieu est
// chargé deux fois (deux parties neuves, chacune sur sa copie du lieu) : les deux suites d'empreintes doivent être égales.
import { creerPartie, avancerPartie, evenements, empreintePartie } from '../../src/jeu/partie.js';
import { creerAutomate } from '../automates/automates.mjs';

const TICS_SECONDE = 10;

// une partie : graine, scripté d'Éveil, `tics` tics ; l'empreinte de chaque fin de seconde
function partie(lieu, graine, tics) {
  const P = creerPartie(JSON.parse(JSON.stringify(lieu)), { graine }), A = creerAutomate('eveil'), empreintes = [];
  A.avant(P);
  for (let t = 0; t < tics; t++) {
    avancerPartie(P, 1, { auDela: true });
    A.apres(P, evenements(P));
    if (t % TICS_SECONDE === TICS_SECONDE - 1) empreintes.push(empreintePartie(P));
  }
  return empreintes;
}

/**
 * Rejoue le lieu (objet, non modifié) pour une graine, deux fois.
 * @returns { graine, empreintes (de chaque seconde, premier chargement), chargementsIdentiques }
 */
export function rejouer(lieu, { graine, tics = 4800 }) {
  const a = partie(lieu, graine, tics), b = partie(lieu, graine, tics);
  let egales = a.length === b.length;
  for (let s = 0; egales && s < a.length; s++) egales = a[s] === b[s];
  return { graine, empreintes: a, chargementsIdentiques: egales };
}

/** Le harnais entier : chaque graine rejouée. @returns { tics, parties: [rejouer(...)] } */
export function harnais(lieu, { graines = [1, 2, 3], tics = 4800 } = {}) {
  const parties = [];
  for (const graine of graines) parties.push(rejouer(lieu, { graine, tics }));
  return { tics, parties };
}
