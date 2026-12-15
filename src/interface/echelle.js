// PLASMODE v2 — l'échelle de l'écran (lot U1a du J3, décision 125 e ; audit-design.md § 3.3, D10). Toutes les tailles de
// l'interface (la mise en page de hud.js, la feuille de style par ses variables, les étiquettes de la toile) suivent une
// seule échelle e, tirée de la hauteur de l'écran en paysage : e = clamp(1, H / 707, 1,4), arrondie au vingtième. À
// 823 × 707, e = 1 et rien ne change ; à 1400 × 966 (un PC), e = 1,35 : texte 19 px, boutons 72 px.
// (Choix au directeur, rapport lot-u1a.md) Le portrait garde e = 1 : sa largeur de 369 px ne tient pas des boutons de 72 px.

/** La hauteur de référence (px) et les bornes de l'échelle. */
export const HAUTEUR_REFERENCE = 707, ECHELLE_MIN = 1, ECHELLE_MAX = 1.4;
/** Les tailles de base (px, à e = 1) : le plus petit texte, la ligne de titre, le gros chiffre, le bouton de coin. */
export const TAILLES_BASE = Object.freeze({ texte: 14, titre: 16, gros: 18, bouton: 56 });

/** L'échelle de l'écran de `largeur × hauteur` px CSS : 1 en portrait ou sans taille ; sinon clamp(1, H/707, 1,4) au vingtième. */
export function echelleEcran(largeur, hauteur) {
  const L = Number.isFinite(largeur) && largeur > 0 ? largeur : 0, H = Number.isFinite(hauteur) && hauteur > 0 ? hauteur : 0;
  if (L === 0 || H === 0 || H > L) return 1;
  const e = Math.min(ECHELLE_MAX, Math.max(ECHELLE_MIN, H / HAUTEUR_REFERENCE));
  return Math.round(e * 20) / 20;
}

/** Une longueur de base mise à l'échelle e, au pixel entier. */
export const aEchelle = (v, e) => Math.round(v * e);
/** Le côté d'un bouton de coin à l'échelle e : 56 px à e = 1, sinon le multiple de 8 le plus proche de 56·e (72 à 1,35). */
export const boutonA = e => (e === 1 ? TAILLES_BASE.bouton : Math.round(TAILLES_BASE.bouton * e / 8) * 8);

/** Les tailles à l'échelle e : `{ e, texte, titre, gros, bouton }` (px). */
export function taillesEcran(e) {
  return { e, texte: aEchelle(TAILLES_BASE.texte, e), titre: aEchelle(TAILLES_BASE.titre, e), gros: aEchelle(TAILLES_BASE.gros, e), bouton: boutonA(e) };
}
