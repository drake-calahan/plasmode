// Sprint S1, lot S1-1a (docs/v2/s1/SPEC.md § 0.4) : les données d'un lieu d'avant S1. Les journaux gelés du J1 et du J2
// (tests/donnees/), leurs empreintes et leurs sauvegardes ont été joués sans les données `service`, `usure`, `jetonsJoueur`
// ni la notion `priorite` (lot S1-1a), ni `siege` à l'objectif, ni `riposte10`, ni la notion `tenir` (lot S1-1b), ni
// `tresorMinJoueur` (lot S1-1c), ni `pousseChoisie` ni
// `usureMorsure` (lot S1-1f, décisions 154 a et e), ni `coeurFixe` (décision 155 c), ni `coeurCourt` (décision 230 c), ni `conduite` (décision 162), ni `ordres` ni les notions `route` (tâche S1-2a1) et `relier` (tâche S1-2a2), ni, à l'acte I, `deplacerCoeur` (tâche S1-2a2), ni `suite` à l'objectif du Détour (lot T2b-12, décision 226 a), ni les deux flocons de Premier contact que change la décision 253 (a) (lot T2b-2), ni `hater` ni `tresorDepart` (lot T2b-22, décision 266) ; ils se rejouent au bit près sur sansS1(lieu), partout où un essai ou un harnais (Node, Chromium,
// WebKit) relit un lieu livré pour les rejouer. Sans import : ce module se charge aussi dans une page.
// La copie passe par JSON (un lieu est fait d'entiers, de textes, de tableaux et d'objets) : une copie par structuredClone
// change la forme cachée des objets du lieu, et le redessin de l'écran passait de 52 à 212 octets sur la même partie
// (tests/ecran-allocations.test.mjs).
/** Une copie de `lieu` sans les données ni la notion du sprint S1 (paire A) : la règle « max » du J1. */
export function sansS1(lieu) {
  const { service, usure, jetonsJoueur, riposte10, tresorMinJoueur, pousseChoisie, usureMorsure, coeurFixe, coeurCourt, appelDroit, conduite, ordres, hater, haterPlaie, tresorDepart, ...reste } = lieu, d = JSON.parse(JSON.stringify(reste));
  for (const c of ['notions', 'aides']) if (Array.isArray(d[c])) d[c] = d[c].filter(n => n !== 'priorite' && n !== 'tenir' && n !== 'route' && n !== 'relier' && !(n === 'deplacerCoeur' && lieu.acte !== 2));
  if (d.objectif && d.objectif.siege !== undefined) delete d.objectif.siege;
  if (d.objectif && d.objectif.suite !== undefined) delete d.objectif.suite;   // (lot T2b-12, décision 226 a) la fin des vingt secondes au Détour
  if (lieu.nom === 'contact') return avant253(d);
  if (lieu.nom === 'dedale') d.curiositeDepart = 1;   // (lot T3-1, décision 230 f) rien n'y part seul
  return d;
}

/**
 * (Lot T2b-2, décision 253 a) Une copie de Premier contact tel qu'avant elle, deux nombres : le flocon du centre à 108 S par cellule, celui d'Azur à 40. Les parties jouées avant la décision,
 * celles des joueurs neufs, des journaux et des relevés, s'y rejouent telles qu'elles ont été vues ; un autre lieu est rendu tel quel. (sansS1 la fait aussi : ses journaux sont plus vieux encore.)
 */
export function avant253(lieu) {
  if (lieu.nom !== 'contact') return lieu;
  const d = avant266(lieu), parCellule = { 2: 108, 3: 40 };
  for (const g of d.gisements) if (parCellule[g.numero] !== undefined) g.parCellule = parCellule[g.numero];
  return d;
}

/** (Lot T2b-22, décision 266 a et b) Une copie de Premier contact tel qu'avant elle : [Hâter] n'y est pas, et le Trésor y part de 0. Même usage qu'avant253, pour les parties jouées entre les deux ; avant253 la fait aussi. */
export function avant266(lieu) {
  if (lieu.nom !== 'contact') return lieu;
  const { hater, haterPlaie, tresorDepart, ...reste } = lieu;
  return JSON.parse(JSON.stringify(reste));
}
