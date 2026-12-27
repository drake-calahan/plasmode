// Sprint S1, lot S1-1a (docs/v2/s1/SPEC.md § 0.4) : les données d'un lieu d'avant S1. Les journaux gelés du J1 et du J2
// (tests/donnees/), leurs empreintes et leurs sauvegardes ont été joués sans les données `service`, `usure`, `jetonsJoueur`
// ni la notion `priorite` (lot S1-1a), ni `siege` à l'objectif, ni `riposte10`, ni la notion `tenir` (lot S1-1b), ni
// `tresorMinJoueur` (lot S1-1c), ni `pousseChoisie` ni
// `usureMorsure` (lot S1-1f, décisions 154 a et e), ni `coeurFixe` (décision 155 c), ni `coeurCourt` (décision 230 c), ni `conduite` (décision 162), ni `ordres` ni les notions `route` (tâche S1-2a1) et `relier` (tâche S1-2a2), ni, à l'acte I, `deplacerCoeur` (tâche S1-2a2), ni `suite` à l'objectif du Détour (lot T2b-12, décision 226 a) ; ils se rejouent au bit près sur sansS1(lieu), partout où un essai ou un harnais (Node, Chromium,
// WebKit) relit un lieu livré pour les rejouer. Sans import : ce module se charge aussi dans une page.
// La copie passe par JSON (un lieu est fait d'entiers, de textes, de tableaux et d'objets) : une copie par structuredClone
// change la forme cachée des objets du lieu, et le redessin de l'écran passait de 52 à 212 octets sur la même partie
// (tests/ecran-allocations.test.mjs).
/** Une copie de `lieu` sans les données ni la notion du sprint S1 (paire A) : la règle « max » du J1. */
export function sansS1(lieu) {
  const { service, usure, jetonsJoueur, riposte10, tresorMinJoueur, pousseChoisie, usureMorsure, coeurFixe, coeurCourt, appelDroit, conduite, ordres, ...reste } = lieu, d = JSON.parse(JSON.stringify(reste));
  for (const c of ['notions', 'aides']) if (Array.isArray(d[c])) d[c] = d[c].filter(n => n !== 'priorite' && n !== 'tenir' && n !== 'route' && n !== 'relier' && !(n === 'deplacerCoeur' && lieu.acte !== 2));
  if (d.objectif && d.objectif.siege !== undefined) delete d.objectif.siege;
  if (d.objectif && d.objectif.suite !== undefined) delete d.objectif.suite;   // (lot T2b-12, décision 226 a) la fin des vingt secondes au Détour
  if (lieu.nom === 'dedale') d.curiositeDepart = 1;   // (lot T3-1, décision 230 f) rien n'y part seul
  return d;
}
