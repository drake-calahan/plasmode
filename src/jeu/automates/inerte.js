// PLASMODE v2 — souche posée par le lot 0a à sa tâche 1 (cahier du jalon 2, § 3.11) : ses exports nommés, au corps
// neutre. Le fichier appartient au lot L, qui y écrit la règle (§ 2.2 : l'automate inerte).

/** L'automate inerte : aucune commande. */
export function creerInerte() { return { jouer(partie) { void partie; } }; }
