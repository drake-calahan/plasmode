// PLASMODE v2 — les plages réservées du J4 (cahier du J4, § 3.2, Choix A-1 ; décision ouverte 1, adoptée au § 0.5 ; lot
// K4), écrites ici en littéral pour les essais : tests/j4-plages.test.mjs les compare à celles de tools/verif-j4.mjs, et
// les essais des codes du J1 au J3 (tests/trame-format.test.mjs, tests/trame-j2.test.mjs), refondus au lot K4, n'y lisent
// plus que les codes hors de la plage du J4 (`sansCodesJ4`) : chaque numéro du J4 se vérifie dans tests/j4-plages.test.mjs.
//
// Une plage est [premier, dernier], bornes comprises. `j4` : la réserve du J4 ; `j3` : celle laissée à la file j3.

export const PLAGES_J4 = Object.freeze({
  CHAMPS: Object.freeze({ j4: [[60, 89]], j3: [[47, 59]] }),
  EVENEMENTS: Object.freeze({ j4: [[80, 119]], j3: [[56, 57], [60, 79]] }),
  RAISONS: Object.freeze({ j4: [[60, 89]], j3: [[33, 59]] }),
  COMMANDES: Object.freeze({ j4: [[40, 59]], j3: [[19, 39]] }),
  GENRES_INTENTION: Object.freeze({ j4: [[20, 29]], j3: [[12, 19]] }),
  OBJECTIFS: Object.freeze({ j4: [[20, 29]], j3: [[13, 19]] }),
  GENRES_ANNONCE: Object.freeze({ j4: [[10, 19]], j3: [[5, 9]] }),
  CAUSES_HUMEUR: Object.freeze({ j4: [[20, 29]], j3: [[10, 19]] }),
  CAUSES_PERTE: Object.freeze({ j4: [[20, 29]], j3: [[10, 19]] }),
  VOCATIONS_SITE: Object.freeze({ j4: [[7, 13]], j3: [] }),
});

/** Le code est-il dans la plage du J4 de la table `nom` ? */
export function dansPlageJ4(nom, code) {
  const p = PLAGES_J4[nom];
  if (!p) throw new RangeError(`plages du J4 : table ${nom} inconnue`);
  return p.j4.some(([a, b]) => code >= a && code <= b);
}

/** La table de codes `table` ({ nom: code }) sans ses codes de la plage du J4 : ce que les essais du J1 au J3 relisent. */
export function sansCodesJ4(table, nom) {
  const sortie = {};
  for (const [n, c] of Object.entries(table)) if (!dansPlageJ4(nom, c)) sortie[n] = c;
  return sortie;
}
