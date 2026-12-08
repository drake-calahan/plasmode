// PLASMODE v2 — souche posée par le lot 0a à sa tâche 1 (cahier du jalon 2, § 3.11) : ses exports nommés, au corps
// neutre. Le fichier appartient au lot F, qui y écrit la règle (§ 6.3 : fantômes complet et local).

/** Lance un fantôme de `commande` sur la partie (mode 'local' ou 'complet') ; rend une poignée. Neutre : une poignée finie. */
export function lancerFantome(partie, commande, { mode = 'local' } = {}) { void partie; return { commande, mode, fini: true }; }

/** Avance le fantôme d'au plus budgetMs de calcul : `{ fini, progression }`. Neutre : fini. */
export function avancerFantome(poignee, budgetMs) { void poignee; void budgetMs; return { fini: true, progression: 1 }; }

/** Le résultat : `{ morts, chutes, addition, humeur }`. Neutre : rien. */
export function resultatFantome(poignee) {
  void poignee;
  return { morts: [], chutes: [], addition: { revenu: 0, entretien: 0, pertes: 0, echanges: 0, surplus: 0 }, humeur: 0 };
}

/** Écrit le fantôme dans la trame (republierTrame). Neutre : rien. */
export function ecrireFantome(partie, poignee) { void partie; void poignee; }

/** Annule le fantôme. Neutre : rien. */
export function annulerFantome(poignee) { void poignee; }
