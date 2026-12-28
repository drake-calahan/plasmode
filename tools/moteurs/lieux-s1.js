// Sprint S1, lot S1-1a (docs/v2/s1/SPEC.md § 0.4) : les données d'un lieu d'avant S1. Les journaux gelés du J1 et du J2
// (tests/donnees/), leurs empreintes et leurs sauvegardes ont été joués sans les données `service`, `usure`, `jetonsJoueur`
// ni la notion `priorite` (lot S1-1a), ni `siege` à l'objectif, ni `riposte10`, ni la notion `tenir` (lot S1-1b), ni
// `tresorMinJoueur` (lot S1-1c), ni `pousseChoisie` ni
// `usureMorsure` (lot S1-1f, décisions 154 a et e), ni `coeurFixe` (décision 155 c), ni `coeurCourt` (décision 230 c), ni `conduite` (décision 162), ni `appelDeCoupe` (décision 264 d), ni `ordres` ni les notions `route` (tâche S1-2a1) et `relier` (tâche S1-2a2), ni, à l'acte I, `deplacerCoeur` (tâche S1-2a2), ni `suite` à l'objectif du Détour (lot T2b-12, décision 226 a), ni les deux flocons de Premier contact que change la décision 253 (a) (lot T2b-2) ; ils se rejouent au bit près sur sansS1(lieu), partout où un essai ou un harnais (Node, Chromium,
// WebKit) relit un lieu livré pour les rejouer. Sans import : ce module se charge aussi dans une page.
// La copie passe par JSON (un lieu est fait d'entiers, de textes, de tableaux et d'objets) : une copie par structuredClone
// change la forme cachée des objets du lieu, et le redessin de l'écran passait de 52 à 212 octets sur la même partie
// (tests/ecran-allocations.test.mjs).
/** Une copie de `lieu` sans les données ni la notion du sprint S1 (paire A) : la règle « max » du J1. */
export function sansS1(lieu) {
  const { service, usure, jetonsJoueur, riposte10, tresorMinJoueur, pousseChoisie, usureMorsure, coeurFixe, coeurCourt, appelDroit, conduite, appelDeCoupe, ordres, ...reste } = lieu, d = JSON.parse(JSON.stringify(reste));
  for (const c of ['notions', 'aides']) if (Array.isArray(d[c])) d[c] = d[c].filter(n => n !== 'priorite' && n !== 'tenir' && n !== 'route' && n !== 'relier' && !(n === 'deplacerCoeur' && lieu.acte !== 2));
  if (d.objectif && d.objectif.siege !== undefined) delete d.objectif.siege;
  if (d.objectif && d.objectif.suite !== undefined) delete d.objectif.suite;   // (lot T2b-12, décision 226 a) la fin des vingt secondes au Détour
  if (lieu.nom === 'contact') return avant253(d);
  if (lieu.nom === 'carmin') return avant263(d);   // (lot T3-6) ses journaux sont d'avant la décision 256
  if (lieu.nom === 'dedale') d.curiositeDepart = 1;   // (lot T3-1, décision 230 f) rien n'y part seul
  return d;
}

/**
 * (Lot T2b-2, décision 253 a) Une copie de Premier contact tel qu'avant elle, deux nombres : le flocon du centre à 108 S par cellule, celui d'Azur à 40. Les parties jouées avant la décision,
 * celles des joueurs neufs, des journaux et des relevés, s'y rejouent telles qu'elles ont été vues ; un autre lieu est rendu tel quel. (sansS1 la fait aussi : ses journaux sont plus vieux encore.)
 */
export function avant253(lieu) {
  if (lieu.nom !== 'contact') return lieu;
  const d = JSON.parse(JSON.stringify(lieu)), parCellule = { 2: 108, 3: 40 };
  for (const g of d.gisements) if (parCellule[g.numero] !== undefined) g.parCellule = parCellule[g.numero];
  return d;
}

/** (Lot T3-6, décision 279 a) Les règles de commande que La moisson a prises à Premier contact : les formes d'avant ne les ont pas. */
export const COMMANDE_279 = Object.freeze(['service', 'usure', 'usureMorsure', 'appelDroit', 'tresorMinJoueur']);

/**
 * (Lot T3-6, décision 267) Une copie de Carmin tel qu'il a été jugé en 264 : 90 P à 0:00, et à 0:00 seulement, un joueur qui part à [Piller]. La partie jugée 4901 et les relevés du jugement s'y rejouent ; un autre lieu
 * est rendu tel quel.
 */
export function avant267(lieu) {
  if (lieu.nom !== 'carmin') return lieu;
  const d = JSON.parse(JSON.stringify(lieu)); for (const c of ['retenueDepart', ...COMMANDE_279]) delete d[c]; d.objectif = { type: 'stock', k: 1, quantite: 90, colonies: 60, a: 5400 };
  return d;
}

/**
 * (Lot T3-6, décision 263) Une copie de Carmin tel qu'avant elle : 100 P à 12:00, ses trois flocons à 23, 55 et 55 S par cellule, celui d'en haut à Carmin en (80, 30), trois Appels contre quatre, aucun des ordres
 * [Tenir], [Relier] et [Cœur], un cœur qui part seul, et des coupes qui ne se parent pas. Les parties et les relevés d'avant s'y rejouent tels quels ; un autre lieu est rendu tel quel.
 */
export function avant263(lieu) {
  if (lieu.nom !== 'carmin') return lieu;
  const d = JSON.parse(JSON.stringify(lieu)), sucre = { 0: 23, 1: 55, 2: 55 };
  for (const g of d.gisements) { if (sucre[g.numero] !== undefined) g.parCellule = sucre[g.numero]; if (g.numero === 5) { g.x = 80; g.y = 30; } }
  for (const c of ['ordres', 'jetonsJoueur', 'coeurFixe', 'coeurCourt', 'coupeAnnoncee', 'appelDeCoupe', 'prixCoupe', 'retenueDepart', ...COMMANDE_279]) delete d[c];
  d.aides = d.aides.filter(n => !['tenir', 'relier', 'deplacerCoeur'].includes(n)); d.curiositeDepart = 1;
  for (const r of d.rivales) { r.jetons = 4; delete r.curiositeDepart; }
  d.fin = 7210; d.objectif = { type: 'stock', k: 1, quantite: 100, colonies: 60, a: 7200 }; d.objectifVariante = { type: 'stock', k: 1, quantite: 90, colonies: 60, a: 5400 };
  return d;
}
