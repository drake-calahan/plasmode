// PLASMODE v2 — les données des rivales (cahier du jalon 2, § 3.10.8 ; lot R). Les constantes des estimateurs sont des
// données : le lot L peut les régler avant les batteries en publiant chaque changement (§ 2.2), jamais pendant une
// batterie. Les souches portent leurs poids et leur battement.

/** Les constantes des estimateurs et des rivales (données, § 3.10.8). */
export const DONNEES_RIVALES = Object.freeze({
  azur: Object.freeze({
    souche: 2,
    // poids des pulsions (révision 3, table des souches)
    poids: Object.freeze({ voracite: 1.0, expansion: 1.2, prudence: 0.6, rancune: 0.8, flair: 0.8 }),
    // battement de 6 s (tics)
    periode: 60,
  }),
});
