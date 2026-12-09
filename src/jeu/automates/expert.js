// PLASMODE v2 — souche posée par le lot 0a à sa tâche 1 (cahier du jalon 2, § 3.11) : ses exports nommés, au corps
// neutre. Le fichier appartient au lot L, qui y écrit la règle (§ 2.2 : l'expert, le novice, les joueurs à charges fixes, Symbiote et Prédateur).

/** Un expert qui joue l'organisme o ; `jouer(partie)` soumet sa commande par soumettreAutomate. Neutre : ne soumet rien. */
export function creerExpert(o, options = {}) { return { o, options, jouer(partie) { void partie; } }; }
// (exports neutres posés avec les essais de la tâche 4 du lot L, avant le code : tests/expert.test.mjs)
export const CONSTANTES_EXPERT = Object.freeze({ candidatsMax: 0 });
export function candidatsExpert() { return []; }
export function evaluerExpert() { return []; }
export function deciderExpert() { return null; }
