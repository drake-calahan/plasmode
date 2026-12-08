// PLASMODE v2 — souche posée par le lot 0a à sa tâche 1 (cahier du jalon 2, § 3.11) : ses exports nommés, au corps
// neutre. Le fichier appartient au lot L, qui y écrit la règle (§ 2.2 : l'expert, le novice, les joueurs à charges fixes, Symbiote et Prédateur).

/** Un expert qui joue l'organisme o ; `jouer(partie)` soumet sa commande par soumettreAutomate. Neutre : ne soumet rien. */
export function creerExpert(o, options = {}) { return { o, options, jouer(partie) { void partie; } }; }
