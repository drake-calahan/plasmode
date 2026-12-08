// PLASMODE v2 — souche posée par le lot 0a à sa tâche 1 (cahier du jalon 2, § 3.11) : ses exports nommés, au corps
// neutre. Le fichier appartient au lot L, qui y écrit la règle (§ 3.10.9 : objectifs et goal()).

/** L'objectif de l'organisme o : `{ id, avancement, progres, cible }` (id : OBJECTIFS de trame-format.js). Neutre : tout à 0. */
export function goal(monde, o) { void monde; void o; return { id: 0, avancement: 0, progres: 0, cible: 0 }; }

/** L'avancement de goal() estimé à H pouls après la commande (l'expert). Neutre : 0. */
export function estimerAvancement(lieu, etat, commande, H) { void lieu; void etat; void commande; void H; return 0; }
