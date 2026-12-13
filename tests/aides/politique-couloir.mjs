// La politique écran de l'objectif `sortie` sur le couloir des essais (lot I2b) : elle est dans tools/couloir-ecran.mjs,
// avec le couloir, données de `npm run verifier-ecran` (contre-épreuve d'I2b, m6 : l'outil ne dépend plus des aides des
// essais). Cette aide la réexporte, inchangée, pour les essais qui l'importent d'ici.
export { creerPolitiqueCouloir } from '../../tools/couloir-ecran.mjs';
