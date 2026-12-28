// PLASMODE v2 — les chiffres de la carte (lot T2b-4 ; décisions 199 d et 204 e du J3, cahier § 0.81 et 0.86) : une seule numérotation par image. Le septième joueur neuf lisait « 2 » sur
// une épingle et « 2 » sur un jalon de sa Route. Dès deux épingles, chacune porte sur sa tête le numéro que disent les feuilles (son rang dans la trame) ; une Route posée le porte au jalon
// où elle va, et ses autres jalons se taisent. Une Route qu'on pose garde ses rangs, seule à en avoir. Des lectures de la trame et de l'état du contrôle, sans allocation.
import { EP_LARGEUR, EP_LIGNES, EP_NUMERO, VIDE } from './lecteur-trame.js';
import { pointsDe } from './ordres.js';

/** Ce que les chiffres de l'image comptent : rien, tes épingles, la réponse à « Remplacer quelle épingle ? » (leurs étiquettes, lentilles.js), les jalons de l'esquisse, ou ceux d'une Route seule. */
export const NUMEROS = Object.freeze({ aucun: 0, epingles: 1, question: 2, esquisse: 3, jalons: 4 });
/** « 1 » à « 6 », écrits d'avance : le numéro de l'épingle de la ligne r, ou le rang d'un jalon ; '' : aucun. */
export const CHIFFRES = Object.freeze(['', '1', '2', '3', '4', '5', '6']);

/** Combien d'épingles porte la trame. */
export function nombreEpingles(vue) { let n = 0; for (let r = 0; r < EP_LIGNES; r++) if (vue.epingles[r * EP_LARGEUR + EP_NUMERO] !== VIDE) n++; return n; }

export function numerosDe(vue, etat) {
  if ((etat.question ?? null) !== null) return NUMEROS.question;
  if ((etat.visee?.prise?.rang ?? 0) > 0) return NUMEROS.epingles;   // (249 b) la bulle cite « l'Appel 1 » : son numéro se lit sur la carte
  if (pointsDe(etat.arme ?? null) !== null || (etat.visee?.depart ?? null) !== null) return NUMEROS.esquisse;
  const n = nombreEpingles(vue); return n > 1 ? NUMEROS.epingles : n === 1 ? NUMEROS.jalons : NUMEROS.aucun;
}
