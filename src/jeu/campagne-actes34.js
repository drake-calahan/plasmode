// PLASMODE v2 — la campagne des actes III et IV (cahier du J4, § 4.10 ; § 3.13 et § 3.18) ; lot L11, tâche 2 : les listes,
// le lieu de rang ≥ 10, le porté type forcé et le lieu lancé seul (J4-17). Le choix des héritages (choisirHeritages) et le
// bloc de campagne version 3 sont du lot H4 ; finirLieu au-delà du rang 10 aussi (la fin d'un lieu des actes III et IV
// n'a pas encore son porté, § 3.13.3).
//
// campagne.js ne reçoit qu'un renvoi vers ce fichier quand le rang dépasse 9 (partieDuLieu) ; graineDuLieu sert telle
// quelle (rangs 10 à 16).
//
// Lancement seul (lecture de ce lot, au directeur ; docs/v2/j4/lot-l11-2.md) : le lieu lancé seul de graine g (page
// `?lieu=<nom>&graine=g`, arène `--lieu <nom> --graines g-g`) est la partie que partieDuLieu rend au rang du lieu pour une
// campagne de graine g dont le porté est forcé à l'état type, soit creerPartie(lieu, { graine: graineDuLieu(g, rang),
// porte: etatPorteType(acte) }) : les trois chemins de J4-17 rendent ainsi la même empreinte. (Aux actes I et II, un lieu
// joué seul prend la graine g telle quelle et aucun porté : page.js, creerSeance.)
//
// page.js (fichier chaud de l'acte II, règle 8 du § 8) ne connaît les actes III et IV que par des renvois d'une ligne
// vers ce fichier (corrections après la contre-épreuve de L11-2, D1) : adresseActes34 dans lireAdresse, le rang du lieu
// joué seul (LIEUX_SEULS_ACTES_34, rangActes34) dans creerSeance, nomDuRang et partieDeSeance dans nouvellePartie.
import { creerPartie } from './partie.js';
import { graineDuLieu, LIEUX_CAMPAGNE } from './campagne.js';
import { etatPorteType } from './porte-type.js';

/** Les lieux de l'acte III (rangs 10 à 13) et de l'acte IV (rangs 14 à 16), § 4.10.1. */
export const LIEUX_ACTE_III = Object.freeze(['noir', 'leviathan', 'grandbac', 'couvercle']);
export const LIEUX_ACTE_IV = Object.freeze(['siphon', 'reserve', 'murs']);
export const LIEUX_ACTES_34 = Object.freeze([...LIEUX_ACTE_III, ...LIEUX_ACTE_IV]);
/** Le rang du premier lieu de l'acte III (l'acte II fini : LIEUX_CAMPAGNE.length) et de l'acte IV. */
export const RANG_ACTE_III = 10;
export const RANG_ACTE_IV = RANG_ACTE_III + LIEUX_ACTE_III.length;
/** Les lieux des actes III et IV que la page et l'arène lancent seuls (ceux dont les données sont posées). */
export const LIEUX_SEULS_ACTES_34 = Object.freeze(['noir']);

/** Le rang d'un lieu des actes III et IV (10 à 16), −1 sinon. */
export const rangActes34 = nom => { const r = LIEUX_ACTES_34.indexOf(nom); return r < 0 ? -1 : RANG_ACTE_III + r; };
/** Le nom du lieu de rang r (10 à 16), undefined sinon. */
export const lieuDuRangActes34 = r => LIEUX_ACTES_34[r - RANG_ACTE_III];
/** L'acte du rang r (3 ou 4 ; 0 avant le rang 10). */
export const acteDuRang = r => (r >= RANG_ACTE_IV ? 4 : r >= RANG_ACTE_III ? 3 : 0);

/**
 * Force le porté de la campagne à l'état type de l'acte (3 ou 4 ; § 3.18, J4-17) : la campagne des actes III et IV ne
 * s'ouvre qu'une fois l'acte II fini (rang ≥ 10 pour l'acte III, ≥ 14 pour l'acte IV) ; avant, RangeError et rien de posé
 * (J4-17, volet 1 c). Rend la campagne.
 */
export function forcerPorteType(campagne, acte) {
  const r = campagne.rang, min = acte === 4 ? RANG_ACTE_IV : RANG_ACTE_III;
  if (!(Number.isInteger(r) && r >= min)) throw new RangeError(`campagne : l'état porté type de l'acte ${acte} se force au rang ${min} au moins (rang ${r} : ${acte === 4 ? 'l\'acte III' : 'l\'acte II'} n'est pas fini)`);
  campagne.porte = etatPorteType(acte);
  return campagne;
}

/**
 * La partie du lieu de rang ≥ 10 (renvoi de partieDuLieu, campagne.js) : creerPartie(le lieu, { graine :
 * graineDuLieu(graine, rang), porte, contres }) ; null quand la campagne n'a pas les données du lieu (la campagne finit
 * alors au rang 10, comme avant ce lot) ou au-delà du rang 16.
 */
export function partieDuLieuActes34(campagne) {
  const { rang } = campagne, lieux = campagne.lieux, nom = lieuDuRangActes34(rang);
  if (!(rang >= RANG_ACTE_III)) throw new RangeError(`campagne : rang ${rang} avant les actes III et IV`);
  if (nom === undefined || !lieux || !lieux[nom]) return null;
  const d = lieux[nom];
  if (d.nom !== nom) throw new TypeError(`campagne : les données du rang ${rang} sont celles de « ${d.nom} », non de « ${nom} »`);
  return creerPartie(d, { graine: graineDuLieu(campagne.graine, rang), porte: campagne.porte, contres: campagne.contres ?? null });
}

/**
 * Le lieu des actes III et IV `d` lancé seul (page et arène ; J4-17) : graine `graine` de campagne, porté type de son
 * acte, `journal` à rejouer (voir l'en-tête).
 */
export function partieSeuleActes34(d, { graine = 1, journal = [], contres = null } = {}) {
  const rang = rangActes34(d.nom);
  if (rang < 0) throw new RangeError(`lieu seul : « ${d.nom} » n'est pas un lieu des actes III et IV`);
  return creerPartie(d, { graine: graineDuLieu(graine, rang), porte: etatPorteType(acteDuRang(rang)), journal, contres });
}

/**
 * (Renvoi de lireAdresse, page.js) L'adresse `?lieu=<nom>` d'un lieu des actes III et IV lancé seul : `lire` (lireAdresse)
 * lit l'adresse sans le lieu, avec ses refus (automate, fantôme, graine), puis le lieu est remis ; null quand le lieu
 * n'est pas un de LIEUX_SEULS_ACTES_34 (la page lit alors l'adresse comme avant).
 */
export function adresseActes34(q, lire) {
  const lieu = q.get('lieu');
  if (!LIEUX_SEULS_ACTES_34.includes(lieu)) return null;
  const r = new URLSearchParams(q); r.delete('lieu');
  return { ...lire(r), lieu };
}

/** (Renvoi de nouvellePartie, page.js) Le nom du lieu de rang r : LIEUX_CAMPAGNE jusqu'au rang 9, puis les actes III et IV. */
export const nomDuRang = r => (r < RANG_ACTE_III ? LIEUX_CAMPAGNE[r] : lieuDuRangActes34(r));

/**
 * (Renvoi de nouvellePartie, page.js) La partie d'une séance : un lieu des actes III et IV joué seul (`seul`) part de
 * l'état porté type (partieSeuleActes34, avec `options.graine`, `options.journal` et les contre-allèles `contres`) ; tout
 * autre lieu, creerPartie(d, options), comme avant ce lot.
 */
export function partieDeSeance(d, options, seul, contres = null) {
  return seul && rangActes34(d.nom) >= 0 ? partieSeuleActes34(d, { ...options, contres }) : creerPartie(d, options);
}
