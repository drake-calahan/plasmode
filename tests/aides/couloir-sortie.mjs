// Le couloir des essais de sortie (lots L1, A1, I2b) : ses données sont dans tools/couloir-ecran.mjs, avec sa politique
// écran, données de `npm run verifier-ecran` (contre-épreuve d'I2b, m6 : l'outil ne dépend plus des aides des essais).
// Cette aide le réexporte, inchangé, pour les essais qui l'importent d'ici.
export { lieuCouloir } from '../../tools/couloir-ecran.mjs';
