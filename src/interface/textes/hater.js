// PLASMODE v2 : les mots de [Hâter] (décision 266 d, lot T2b-22). Avant d'être pressé, le bouton dit ce qu'il ôte et ce qu'il prend ; les mots du compte sont ceux que l'écran avait (textes/eveil.js).
import { insecable as I } from './typographie.js';
import { decomptePose, decompteVerrou } from './eveil.js';

const majuscule = t => t.charAt(0).toUpperCase() + t.slice(1);
/** Le nom du bouton. */
export const HATER = 'Hâter';
/** Ce qu'il prend : « − 14 S » ; `entier` faux, le Trésor n'en paie qu'une part, tout ce qu'il a ; 0 : rien, et pourquoi. */
export const prixHater = (s, entier) => I(s === 0 ? 'Trésor vide' : `−\u00a0${s}\u00a0S${entier ? '' : ', tout ton Trésor'}`);
/** Ce qu'il ôte : « Appel libre dans 18 s → 0 s » ; `apres` égal à `avant` : rien. Au téléphone la ligne se coupe avant « 18 s → 0 s », pas dedans. `pose` : l'Appel est déjà demandé, il se pose. */
export const compteHater = (avant, apres, pose) => I(`${majuscule((pose ? decomptePose : decompteVerrou)(10 * avant)).replace(/ s$/, '\u00a0s')}${apres === avant ? '' : `\u00a0→\u00a0${apres}\u00a0s`}`);
/** Le bouton entier, pour un lecteur d'écran. */
export const etiquetteHater = (avant, apres, pose, s) => I(s === 0 ? `${HATER} : ${prixHater(0, true).toLowerCase()}. ${compteHater(avant, avant, pose)}.`
  : `${HATER} : ${pose ? 'ton Appel se pose' : 'Appel libre'} dans ${apres} s au lieu de ${avant} s, pour ${s} S.`);
/** Sur la fiche d'une plaie : son bouton, qui dit ce qu'il prend, « Hâter − 14 S » (vide, la fiche dit pourquoi), et la ligne qui dit ce qu'il ôte, « Hâter : plaie fermée dans 18 s → 0 s. » ; `mot`, celui de la carte (textes/signes.js, motPlaie) */
export const boutonPlaie = (s, entier) => (s === 0 ? HATER : `${HATER}\u00a0${prixHater(s, entier)}`);
export const lignePlaie = (mot, apres) => I(`${HATER} : ${mot.charAt(0).toLowerCase()}${mot.slice(1)}\u00a0→\u00a0${apres}\u00a0s.`);
/** Dans le détail du gain : ta dépense, pas une perte (comme celle d'une Poussée, 198 c). */
export const TRESOR_HATE = I('Ton Trésor a payé pour hâter.');
