// PLASMODE v2 — ce que la page retient des vivres du cœur d'Azur (décision 163 h du J3, cahier § 0.45 ; champ 51), et ce que le panneau
// Objectif de Premier contact en montre : le flocon de plus, dit 6 s, et la barre.
//
// Le quatrième joueur neuf (docs/v2/s1/neuf-s1-1-d.md) a vu « encore 235 S » devenir « encore 835 S » sans un mot, sous une barre vide :
// rien ne disait qu'attendre venait d'échouer. La page retient, d'une trame à l'autre, le plus haut des vivres de son cœur et ses
// flocons ; le panneau se calcule de ce suivi et de la trame, à chaque image, et ne retient rien lui-même.
import { VI_RESTE, VI_FLOCONS, VI_COEUR, VI_FAIM, VO_PRESSION, VO_PAS, VO_SIEGE, VO_ASSIEGEE, VO_REDESCEND, OB_FIN, faimsDe } from './lecteur-trame.js';
import { FLOCON_DE_PLUS, FLOCON_RETROUVE, SUCRE_DE_PLUS, aManger, conditionBreve } from './textes/acte1.js';
import { memoire } from './garde.js';

/** Combien de tics un flocon de plus reste dit (6 s, la durée d'une ligne du carnet). */
export const DUREE_DE_PLUS = 60;
/** (Décision 203 d, 203-4) En S : une hausse d'une trame à l'autre qui n'est pas un arrondi (une cellule de plus sur un flocon : 55 S à Premier contact, tant qu'il est plein). */
export const HAUSSE = 10;
/** La part de la barre que les vivres remplissent, en millièmes ; le reste compte les 6 s. */
const PART_VIVRES = 800;

// (Décision 207-2 ; docs/v2/s1/lot-t2b-2.md) Combien de temps son cœur a encore à manger : ce qui reste, sur ce qu'il mange par seconde, plus RELIQUAT. Ce qu'il mange va de 1 à 3 S par seconde
// selon les cellules qu'elle a sur le sucre : la page le mesure sur les vingt dernières secondes. Réglé sur 600 parties (graines 501 à 600).
/** Tant que rien n'est mesuré, en S par seconde : celui d'un cœur qui a autant à manger (sur deux flocons, il a plus de cellules à table). */
export const debitSuppose = reste => 1.3 + reste / 600;
/** Les secondes que prennent les dernières cellules, presque vides. */
export const RELIQUAT = 20;
/** Un relevé toutes les PAS_RELEVE tics, FENETRE pas au plus, deux au moins ; d'un relevé à l'autre, une hausse de plus de MONTE S ou une chute de plus de CHUTE S est un saut, pas un repas. */
const PAS_RELEVE = 50, FENETRE = 4, MONTE = 5, CHUTE = 20, DEBIT_MIN = 0.2;
export const dureeVivres = (reste, debit = 0) => RELIQUAT + reste / (debit > 0 ? debit : debitSuppose(reste));
/** 0 : attendre peut suffire ; 1 : elle passe le temps restant (en secondes ; −1 : pas de fin datée). Forme d'avant, un troisième état, « trop tard pour l'affamer », au-delà de 2,25 fois le temps
 * restant : chez un joueur qui tranche ou prend un flocon, démenti une fois sur dix (8 sur 79, graines 1701 à 1760). */
export const etatVivres = (duree, restant) => (restant < 0 || duree <= restant ? 0 : 1);
/** Telle qu'elle se dit : 10 à 50 s de dix en dix, puis 60 s, 90 s, et à la minute : elle se trompe de 15 à 20 % au médian, « 110 s » en promettait plus. `dite`, celle que l'écran dit déjà : elle
 * reste tant que l'estimation en est à moins de RETENUE du cran voisin (vu sur la vraie page : 8 min, 9 min, 8 min, 9 min, toutes les deux secondes). */
export const RETENUE = 0.8;
export function arrondirDuree(duree, dite = -1) {
  // (le cran d'à côté, du côté où l'estimation s'en va)
  const cran = dite < 60 || (dite === 60 && duree < 60) ? 10 : dite < 120 || (dite === 120 && duree < 120) ? 30 : 60;
  if (dite > 0 && Math.abs(duree - dite) < RETENUE * cran) return dite;
  return (duree >= 105 ? 60 * Math.max(2, Math.round(duree / 60)) : duree >= 55 ? 30 * Math.round(duree / 30) : Math.max(10, 10 * Math.round(duree / 10))) | 0;
}
/** Les secondes qui restent au lieu, −1 sans fin datée. */
export const tempsRestantDe = vue => (vue.objectif[OB_FIN] >= 0 ? Math.max(0, vue.objectif[OB_FIN] - vue.tic) / 10 : -1);
/** Relève ce qui reste à son cœur, et écrit `s.debit`, 0 tant que rien n'est mesuré. Un saut, un autre cœur ou une partie recommencée : la mesure repart. Sans allocation. */
function mesurerDebit(s, tic, reste, coeur) {
  const m = s.mesure;
  // (un saut d'une trame à l'autre se voit tout de suite ; entre deux relevés, ce qui monte peu à peu : elle couvre plus de sucre)
  if (tic < m.tic || coeur !== m.coeur || reste - m.vu > MONTE || reste - m.vu < -CHUTE) m.n = 0;
  m.vu = reste;
  if (m.n > 0 && tic - m.tic < PAS_RELEVE) return;
  const d = m.n > 0 ? reste - m.restes[m.n - 1] : 0, pas = m.n > 0 ? (tic - m.tic) / PAS_RELEVE : 1;
  if (d > MONTE * pas || d < -CHUTE * pas) m.n = 0;
  if (m.n > FENETRE) { m.restes.copyWithin(0, 1); m.tics.copyWithin(0, 1); m.n = FENETRE; }
  m.restes[m.n] = reste; m.tics[m.n] = tic; m.n++; m.tic = tic; m.coeur = coeur;
  const v = m.n > 2 ? 10 * (m.restes[0] - reste) / (tic - m.tics[0]) : 0;
  s.debit = v > DEBIT_MIN ? v : 0;
}

/**
 * Un suivi neuf : `haut`, le plus haut des vivres de son cœur ; `flocons` et `coeur`, ceux de la dernière trame (−1 : rien vu encore) ;
 * `vus`, tous les flocons qui l'ont nourri ; `deplus` et `depuis`, les derniers flocons gagnés et leur tic ; `autre`, vrai dès que l'un
 * d'eux ne l'avait jamais nourri (la ligne du carnet) ; `retrouve` : aucun des derniers gagnés n'était neuf. (203-4) `reste`, celui de la dernière trame ; `hausse` et `base`, le tic de la
 * dernière hausse sur les mêmes flocons qui a changé la durée dite, et ce qu'il y avait juste avant. (207-2) `debit` : ce que son cœur mange par seconde, et ses relevés (mesurerDebit) ; `dite` : la durée dite, en secondes.
 */
export const creerSuiviVivres = () => ({ tic: -1, haut: 0, coeur: -1, flocons: 0, vus: 0, deplus: 0, depuis: -1, autre: false, retrouve: false, reste: -1, hausse: -1, base: 0,
  debit: 0, dite: -1, mesure: { n: 0, tic: -1, coeur: -1, vu: 0, restes: new Float64Array(FENETRE + 1), tics: new Float64Array(FENETRE + 1) } });

/** Lit une trame dans le suivi `s`. Hors de la donnée `conduite` (VI_COEUR à −1), rien. Une partie recommencée repart de zéro. Sans allocation. */
export function suivreVivres(vue, s) {
  const M = vue.vivres;
  if (vue.tic < s.tic) { s.haut = 0; s.coeur = -1; s.flocons = 0; s.vus = 0; s.deplus = 0; s.depuis = -1; s.autre = false; s.retrouve = false; s.reste = -1; s.hausse = -1; s.base = 0; }
  s.tic = vue.tic;
  if (M === undefined || M[VI_COEUR] < 0) return;
  const f = M[VI_FLOCONS] | 0, reste = M[VI_RESTE], neufs = f & ~s.flocons;
  mesurerDebit(s, vue.tic, reste, M[VI_COEUR] | 0);
  const dite = s.dite; s.dite = arrondirDuree(dureeVivres(reste, s.debit), dite);
  // (son premier repas n'est pas un flocon de plus ; un autre cœur, moins nourri, a ses propres flocons)
  if (neufs !== 0 && s.vus !== 0 && M[VI_COEUR] === s.coeur) {
    s.deplus = neufs; s.depuis = vue.tic; s.retrouve = (neufs & ~s.vus) === 0;
    if (!s.retrouve) s.autre = true;
  } else if (s.vus !== 0 && M[VI_COEUR] === s.coeur && reste - s.reste >= HAUSSE && s.dite > dite) { s.hausse = vue.tic; s.base = s.reste; }   // (207-2) la durée dite a monté : sans cela, il n'y a rien à expliquer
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

const A_MANGER = memoire((pas, sec, etat, faim) => aManger(pas, sec, etat, faim === 1));
/** Écrit dans le panneau `p` de Premier contact la barre, la durée mesurée (207-2 : `sec`, `etat`) et, 6 s, le flocon de plus (`alerte`) ou le sucre de plus (`hausse`) ; le cœur pressé se dit d'abord (un cœur assiégé n'a plus de flocon). */
export function vivresAuPanneau(vue, s, p) {
  const M = vue.vivres, V = vue.voies;
  p.alerte = false;
  if (M === undefined || V === undefined || M[VI_COEUR] < 0 || !(V[VO_PAS] > 0)) return;
  const compte = V[VO_PRESSION] | 0;
  p.progres = barreVivres(s.haut, M[VI_RESTE], compte, V[VO_PAS] | 0);
  p.sec = s.dite; p.etat = etatVivres(dureeVivres(M[VI_RESTE], s.debit), tempsRestantDe(vue));
  p.hausse = false;
  if (compte > 0) return;
  if (vientDeTrouver(s, vue.tic)) { p.condition = (s.retrouve ? FLOCON_RETROUVE : FLOCON_DE_PLUS)(p.sec); p.alerte = true; return; }
  // (décision 203 d) sur les mêmes flocons, tant qu'il lui reste plus qu'avant la hausse : sans couleur d'alerte, elle s'étale d'ordinaire ainsi au début
  if (s.hausse >= 0 && vue.tic - s.hausse < DUREE_DE_PLUS && M[VI_RESTE] > s.base) { p.condition = SUCRE_DE_PLUS(p.sec); p.hausse = true; return; }
  if ((V[VO_SIEGE] & VO_ASSIEGEE) === 0) p.condition = A_MANGER(V[VO_PAS] | 0, p.sec, p.etat, M[VI_FAIM] === 1 ? 1 : 0);
}

/** Où en est un compte (décision 210-1) : 0, son cœur est pressé ; 1, le compte redescend ; 2, tous ses pas sont de la faim (s'il mange de nouveau, le compte attend le pas suivant : rien ne le presse). */
export const sensDuCompte = V => ((V[VO_SIEGE] & VO_REDESCEND) !== 0 ? 1 : V[VO_PRESSION] > 0 && faimsDe(V[VO_SIEGE]) >= V[VO_PRESSION] ? 2 : 0);
// (`etat` : bit 0, assiégée ; bit 1, elle a faim ; bit 2, etatVivres ; au-dessus, sensDuCompte)
const BREVE = memoire((compte, pas, etat, sec) => conditionBreve(compte, pas, (etat & 1) !== 0, sec, (etat & 2) !== 0, etat >> 2 & 1, etat >> 3));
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
  o.texte = o.alerte || p.hausse === true ? p.condition : BREVE(V[VO_PRESSION] | 0, V[VO_PAS] | 0, ((V[VO_SIEGE] & VO_ASSIEGEE) !== 0 ? 1 : 0) | (M[VI_FAIM] === 1 ? 2 : 0) | p.etat << 2 | (sensDuCompte(V) << 3), p.sec);
  if (pression !== null && pression.texte !== '' && (pression.chute || pression.compte === 0)) { o.texte = pression.texte; o.alerte = pression.chute; }
  return o;
}
