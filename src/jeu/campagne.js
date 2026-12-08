// PLASMODE v2 — souche posée par le lot 0a à sa tâche 1 (cahier du jalon 2, § 3.11) : ses exports nommés, au corps
// neutre. Le fichier appartient au lot L, qui y écrit la règle (§ 3.3 : la campagne de l'acte I).

/** Les lieux de l'acte I, dans l'ordre de textes/campagne.js. */
export const LIEUX_ACTE_I = Object.freeze(['eveil', 'detour', 'contact', 'lampe']);

/** `{ rang, graine, porte, essais }`. */
export function creerCampagne({ graine = 1 } = {}) { return { rang: 0, graine, porte: null, essais: 0 }; }

/** La partie du lieu de rang. Neutre : null (le lot L la crée par creerPartie). */
export function partieDuLieu(campagne) { void campagne; return null; }

/** Fin d'un lieu. Neutre : rien. */
export function finirLieu(campagne, partie) { void campagne; void partie; }

/** Rejoue le lieu. Neutre : null. */
export function rejouer(campagne) { void campagne; return null; }
