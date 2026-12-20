// PLASMODE v2 — les textes de l'écran de l'acte III (cahier du J4, § 5.2 « Le noir » ; lot L11, tâche 5). Ce sont des
// gabarits de ce lot : l'étape 6 (les textes) et le directeur les arrêtent (au rapport, docs/v2/j4/lot-l11-5.md). Aucun
// nombre de quatre chiffres ou plus (§ 5.1).
const gele = Object.freeze;

/** La ligne d'objectif chiffrée du Noir (bandeau) : « Gisements révélés 3 sur 8 · calcites reliées 0 sur 2 ». */
export const ligneObjectifNoir = (vus, liste, reliees, nc) => `Gisements révélés ${vus} sur ${liste} · calcites reliées ${reliees} sur ${nc}`;
/** Le panneau Objectif d'U1 du Noir : titre, but (n gisements à révéler), la ligne chiffrée en condition, pas d'étape. */
export const PANNEAU_NOIR = gele({
  titre: 'Le noir',
  but: n => `Révéler ${n} gisements`,
  condition: (vus, liste, reliees, nc) => ligneObjectifNoir(vus, liste, reliees, nc),
  etape: () => '',
});
/** La Menace du Noir : Azur dans le noir ; son repère est au bord de l'écran quand sa source est hors champ (§ 5.2). */
export const MENACE_AZUR_NOIR = gele({
  texte: 'Azur dans le noir',
  titre: 'Azur dans le noir',
  ligne: 'Son repère au bord de l\'écran : elle vient de là',
});
/** L'Œil (§ 3.12) : son nom, ses états à l'écran, sa portée en cellules. */
export const NOM_OEIL = 'Œil';
export const ETATS_OEIL = gele({ 3: 'actif', 4: 'étiolé' });
export const puceOeilTexte = (etat, portee) => `${NOM_OEIL} · ${ETATS_OEIL[etat] ?? 'en construction'} · ${portee} cases`;
/** La feuille de l'organe Œil : ce qu'on voit, pourquoi, et le bouton [Tourner]. */
export const feuilleOeilTexte = ({ etat, portee, reveles }) => ({
  vu: [`${NOM_OEIL} · ${ETATS_OEIL[etat] ?? 'en construction'}`, `rayon ${portee} cases`],
  pourquoi: [`Gisements révélés autour de cet Œil : ${reveles}`, 'Il révèle ce qui est devant lui, à travers le noir.'],
});
export const BOUTON_TOURNER = 'Tourner';
/** La bulle de première rencontre de l'Œil (premier événement oeilRevele). */
export const BULLE_OEIL = gele({ titre: 'Première rencontre', texte: () => 'L\'Œil révèle ce qui est devant lui. Tournez-le vers les odeurs.' });
