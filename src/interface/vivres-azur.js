// PLASMODE v2 — ce que la page retient des vivres du cœur d'Azur (décision 163 h du J3, cahier § 0.45 ; champ 51), et ce que le panneau
// Objectif de Premier contact en montre : le flocon de plus, dit 6 s, et la barre.
//
// Le quatrième joueur neuf (docs/v2/s1/neuf-s1-1-d.md) a vu « encore 235 S » devenir « encore 835 S » sans un mot, sous une barre vide :
// rien ne disait qu'attendre venait d'échouer. La page retient, d'une trame à l'autre, le plus haut des vivres de son cœur et ses
// flocons ; le panneau se calcule de ce suivi et de la trame, à chaque image, et ne retient rien lui-même.
import { VI_RESTE, VI_FLOCONS, VI_COEUR, VI_FAIM, VO_PRESSION, VO_PAS, VO_SIEGE, VO_ASSIEGEE, VO_REDESCEND, faimsDe } from './lecteur-trame.js';
import { coeurCache } from './vue-ecran.js';
import { FLOCON_DE_PLUS, MANGE_DE_NOUVEAU, SUCRE_DE_PLUS, conditionBreve } from './textes/acte1.js';
import { memoire } from './garde.js';

/** Combien de tics un flocon de plus reste dit (6 s, la durée d'une ligne du carnet). */
export const DUREE_DE_PLUS = 60;
/** (Décision 203 d, 203-4) En S : une hausse d'une trame à l'autre qui n'est pas un arrondi (une cellule de plus sur un flocon : 55 S à Premier contact, tant qu'il est plein). */
export const HAUSSE = 10;
/** La part de la barre que les vivres remplissent, en millièmes ; le reste compte les 6 s. */
const PART_VIVRES = 800;

/**
 * Un suivi neuf : `haut`, le plus haut des vivres de son cœur ; `flocons` et `coeur`, ceux de la dernière trame (−1 : rien vu encore) ;
 * `vus`, tous les flocons qui l'ont nourri ; `deplus` et `depuis`, les derniers flocons gagnés et leur tic ; `autre`, vrai dès que l'un
 * d'eux ne l'avait jamais nourri (la ligne du carnet) ; `retrouve` : juste avant, son cœur ne mangeait plus rien (décision 244 ; avant : aucun des derniers gagnés n'était neuf). (203-4) `reste`, celui de la dernière trame ; `hausse` et `base`, le tic de la
 * dernière hausse sur les mêmes flocons et ce qu'il y avait juste avant.
 */
export const creerSuiviVivres = () => ({ tic: -1, haut: 0, coeur: -1, flocons: 0, vus: 0, deplus: 0, depuis: -1, autre: false, retrouve: false, reste: -1, hausse: -1, base: 0 });

/** Lit une trame dans le suivi `s`. Hors de la donnée `conduite` (VI_COEUR à −1), rien. Une partie recommencée repart de zéro. Sans allocation. */
export function suivreVivres(vue, s) {
  const M = vue.vivres;
  if (vue.tic < s.tic) { s.haut = 0; s.coeur = -1; s.flocons = 0; s.vus = 0; s.deplus = 0; s.depuis = -1; s.autre = false; s.retrouve = false; s.reste = -1; s.hausse = -1; s.base = 0; }
  s.tic = vue.tic;
  if (M === undefined || M[VI_COEUR] < 0) return;
  const f = M[VI_FLOCONS] | 0, reste = M[VI_RESTE], neufs = f & ~s.flocons;
  // (son premier repas n'est pas un flocon de plus ; un autre cœur, moins nourri, a ses propres flocons)
  if (neufs !== 0 && s.vus !== 0 && M[VI_COEUR] === s.coeur) {
    s.deplus = neufs; s.depuis = vue.tic; s.retrouve = s.flocons === 0;
    if ((neufs & ~s.vus) !== 0) s.autre = true;
  } else if (s.vus !== 0 && M[VI_COEUR] === s.coeur && reste - s.reste >= HAUSSE) { s.hausse = vue.tic; s.base = s.reste; }
  if (reste > s.haut) s.haut = reste;
  s.reste = reste; s.coeur = M[VI_COEUR] | 0; s.flocons = f; s.vus |= f;
}

/** Un flocon de plus nourrit son cœur depuis moins de 6 s, et le nourrit encore. */
export const vientDeTrouver = (s, tic) => s.depuis >= 0 && tic - s.depuis < DUREE_DE_PLUS && (s.flocons & s.deplus) !== 0;

/**
 * La barre, en millièmes, sans état : vide quand ses vivres `reste` sont au plus haut vu (`haut`), à 80 % quand il n'en reste rien ; le
 * dernier cinquième compte les pas de sa merci (`compte` sur `pas`), par le siège ou en pressant son cœur, comme la ligne au-dessus (160 g).
 */
export function barreVivres(haut, reste, compte, pas) {
  if (compte > 0 && pas > 0) return PART_VIVRES + Math.round((1000 - PART_VIVRES) * Math.min(1, compte / pas)) | 0;
  return haut > 0 ? Math.round(PART_VIVRES * Math.max(0, Math.min(1, 1 - reste / haut))) | 0 : 0;
}

/** Écrit dans le panneau `p` de Premier contact la barre et, 6 s, le flocon de plus (`alerte`) ou le sucre de plus (`hausse`) ; le cœur pressé se dit d'abord (un cœur assiégé n'a plus de flocon). */
export function vivresAuPanneau(vue, s, p) {
  const M = vue.vivres, V = vue.voies;
  p.alerte = false;
  if (M === undefined || V === undefined || M[VI_COEUR] < 0 || !(V[VO_PAS] > 0)) return;
  const compte = V[VO_PRESSION] | 0;
  p.progres = barreVivres(s.haut, M[VI_RESTE], compte, V[VO_PAS] | 0);
  p.hausse = false;
  if (compte > 0) return;
  if (vientDeTrouver(s, vue.tic)) { p.condition = (s.retrouve ? MANGE_DE_NOUVEAU : FLOCON_DE_PLUS)(M[VI_RESTE] | 0); p.alerte = true; return; }
  // (décision 203 d) sur les mêmes flocons, tant qu'il lui reste plus qu'avant la hausse : sans couleur d'alerte, elle s'étale d'ordinaire ainsi au début
  if (s.hausse >= 0 && vue.tic - s.hausse < DUREE_DE_PLUS && M[VI_RESTE] > s.base) { p.condition = SUCRE_DE_PLUS(M[VI_RESTE] | 0); p.hausse = true; }
}

/** Où en est un compte (décision 210-1) : 0, son cœur est pressé ; 1, le compte redescend ; 2, tous ses pas sont de la faim (s'il mange de nouveau, le compte attend le pas suivant : rien ne le presse). */
export const sensDuCompte = V => ((V[VO_SIEGE] & VO_REDESCEND) !== 0 ? 1 : V[VO_PRESSION] > 0 && faimsDe(V[VO_SIEGE]) >= V[VO_PRESSION] ? 2 : 0);
const BREVE = memoire((compte, pas, etat, mange) => conditionBreve(compte, pas, (etat & 1) !== 0, mange, (etat & 2) !== 0, (etat >> 2) & 3, (etat & 16) !== 0));
/**
 * (S1-2c2, décision 164 h) La barre du portrait n'a pas la place du panneau : elle en porte la condition vivante, en bref, et la jauge.
 * `p` : le panneau après vivresAuPanneau ; écrit et rend `o` ({ texte, progres, alerte }), ou null sans les vivres (le texte fixe reste).
 * (Décision 203 d) `pression` : l'état de pression.js, ou null. Le téléphone n'a pas l'étiquette du cœur d'Azur : ta force contre sa tenue, et pourquoi le compte vient de retomber
 * (en alerte), prennent ici la place de la condition ; un compte qui court a déjà sa phrase.
 */
export function vifAuPortrait(vue, p, o, pression = null) {
  const M = vue.vivres, V = vue.voies;
  if (M === undefined || V === undefined || M[VI_COEUR] < 0 || !(V[VO_PAS] > 0)) return null;
  o.alerte = p.alerte === true; o.progres = p.progres;
  o.texte = o.alerte || p.hausse === true ? p.condition : BREVE(V[VO_PRESSION] | 0, V[VO_PAS] | 0, ((V[VO_SIEGE] & VO_ASSIEGEE) !== 0 ? 1 : 0) | (M[VI_FAIM] === 1 ? 2 : 0) | (sensDuCompte(V) << 2) | (coeurCache(vue) ? 16 : 0), M[VI_RESTE] | 0);
  if (pression !== null && pression.texte !== '' && (pression.chute || pression.compte === 0)) { o.texte = pression.texte; o.alerte = pression.chute; }
  return o;
}
