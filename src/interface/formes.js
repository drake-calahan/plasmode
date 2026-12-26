// PLASMODE v2 — les formes que l'écran nomme sans décision à y prendre (lot T2b-4 ; décision 193 c du J3) : leur ligne au champ 15, pour la feuille que leur puce ouvre (controle.js, hud.js).
import { ST_NUMERO, ST_TYPE, ST_LARGEUR, ST_LIGNES, VIDE } from './lecteur-trame.js';
import { phraseForme } from './textes/formes.js';

/** La ligne (champ 15) de la forme de numéro `numero` et de type `t`, si elle a sa phrase (textes/formes.js) ; −1 sinon, ou partie. */
export function ligneForme(vue, numero, t) {
  const S = vue.structures;
  if (phraseForme(t) !== null) for (let r = 0; r < ST_LIGNES; r++) { const b = r * ST_LARGEUR; if (S[b + ST_NUMERO] !== VIDE && S[b + ST_NUMERO] === numero && (S[b + ST_TYPE] & 15) === t) return r; }
  return -1;
}
