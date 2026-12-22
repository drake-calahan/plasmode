// Sprint S1, lot S1-1a (docs/v2/s1/SPEC.md § 0.4) : les données d'un lieu d'avant S1. Les journaux gelés du J1 et du J2
// (tests/donnees/), leurs empreintes et leurs sauvegardes ont été joués sans les données `service`, `usure`, `jetonsJoueur`
// ni la notion `priorite` ; ils se rejouent au bit près sur sansS1(lieu), partout où un essai ou un harnais (Node, Chromium,
// WebKit) relit un lieu livré pour les rejouer. Sans import : ce module se charge aussi dans une page.
/** Une copie de `lieu` sans les données ni la notion du sprint S1 (paire A) : la règle « max » du J1. */
export function sansS1(lieu) {
  const d = structuredClone(lieu);
  delete d.service; delete d.usure; delete d.jetonsJoueur;
  if (Array.isArray(d.notions)) d.notions = d.notions.filter(n => n !== 'priorite');
  return d;
}
