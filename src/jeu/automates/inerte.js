// PLASMODE v2 — l'automate inerte (cahier du jalon 2, § 2.2 ; lot L, tâche 4 du § 7.7) : aucune commande. Il perd chaque
// lieu (tests/expert.test.mjs). Forme des automates de l'arène : jouer(partie) (rend la commande soumise : toujours null),
// avant(P), apres(P).

/** L'automate inerte : aucune commande. */
export function creerInerte() {
  return { nom: 'inerte', derniereDecision: null, jouer(partie) { void partie; return null; }, avant() {}, apres() {} };
}
