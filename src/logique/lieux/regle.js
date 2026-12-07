// PLASMODE v2 — la règle du lieu (cahier du jalon 1, § 4.6). Tâche 2 du lot A.

/** Garde dans l'état déclaré du monde ce que la règle du lieu lit : nom, fin datée, objectif. */
export function installerLieu(monde, d) {
  monde.etat.lieu = { nom: d.nom, fin: d.fin ?? -1, objectif: { type: d.objectif.type, n: d.objectif.n, exclus: d.objectif.exclus.slice() } };
}
