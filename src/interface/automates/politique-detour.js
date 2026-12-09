// PLASMODE v2 — souche posée par le lot 0a à sa tâche 1 (cahier du jalon 2, § 3.11) : ses exports nommés, au corps
// neutre. Le fichier appartient au lot L, qui y écrit la règle (§ 4 : la politique du Scripté de Le détour, sur la trame seule).
// Lot L, tâche 5, essais d'abord : signature de politiqueEveil (vue, distances, sortie, mémoire) ; corps neutre.

/** La mémoire neuve du Scripté de Le détour. Neutre : un objet vide (les options sont ignorées). */
export function creerMemoireDetour(options) { void options; return {}; }

/** La décision du Scripté de Le détour sur la vue de la trame : remplit `sortie`, rend son nombre. Neutre : aucune. */
export function politiqueDetour(vue, distances, sortie, memoire) { void vue; void distances; void memoire; sortie.length = 0; return 0; }
