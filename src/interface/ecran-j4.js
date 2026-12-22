// PLASMODE v2 — l'écran des actes III et IV : lecteurs des champs neufs et modèles d'U1 (cahier du J4, § 5.1, § 5.2 « Le
// noir », § 3.12 ; lot L11, tâche 5). L'écran ne lit que la trame (frontière B0) : rien ici n'importe la logique, hors
// trame-format.js (par lecteur-trame.js). Appelé par hud.js, observer.js et la page par des renvois d'une ligne (règle 8).
//
// Ce qui est lu :
// - champ 61 (marquesJ4) : l'odeur d'une cellule, min(15, round(15·odeur)), aux bits 4 à 7 (MJ_ODEUR) ;
// - champ 64 (gisementsJ4) : la nature d'un gisement du lieu (0 ordinaire, 1 calcite), par son numéro ;
// - champ 44 (objectifActe), type 20 (revele) : n, gisements de la liste révélés, calcites reliées, taille de la liste et
//   nombre de calcites (OA_LISTE = 100 × liste + calcites), millièmes, tenus, tic de fin (Choix de ce lot, au directeur) ;
// - champ 41 (sitesOrgane) : les Œils, vocation VOCATION_OEIL (7, § 3.12.1). La trame ne porte pas encore ce code
//   (VOCATIONS_SITE s'arrête à 6) ni la direction d'un Œil (champ 71, organesGuerre, pas écrit) : la puce et la feuille
//   sont éprouvées sur des trames fabriquées ; le cône (dansCone) est la géométrie du § 3.12.2, sans murs.
// - (corrections après la contre-épreuve, D1 : J4-61 a) champ 60 (cellulesM) : mt[M], satisfaction en M, stock de M d'une
//   cellule ; champ 64, colonnes 1 à 3 : odorat, extractible, plafond par tic d'un gisement (gisementJ4De) ;
// - (m3) champ 23 (souches) : la Menace d'Azur suit Azur (etatAzur, suivreAzur et repereAzur de vue-ecran.js, décision
//   138 b du J3, la règle du repère d'Azur).
import {
  OA_TYPE, OA_PROGRES, OA_TENUS, OA_SEUIL, OA_FIN, OA_VUS, OA_RELIEES, OA_LISTE, GJ_NATURE, GJ_LARGEUR, GJ_LIGNES, MJ_ODEUR,
  SG_PISTE, SG_X, SG_Y, SG_VOCATION, SG_ETAT, SG_LARGEUR, SG_LIGNES, GI_NUMERO, GI_X, GI_Y, GI_LARGEUR, GI_LIGNES, VIDE,
  CM_MT, CM_SAT, CM_STOCK, CM_LARGEUR, GJ_ODORAT, GJ_EXTRACTIBLE, GJ_PLAFOND, SO_VIVANT,
} from './lecteur-trame.js';
import { creerSuiviAzur, suivreAzur, repereAzur, etatAzur } from './vue-ecran.js';
import { duree } from './textes/eveil.js';
import { tempsRestant, MOT_MENACE } from './textes/acte1.js';
import {
  ligneObjectifNoir, PANNEAU_NOIR, MENACE_AZUR_NOIR, puceOeilTexte, feuilleOeilTexte, BOUTON_TOURNER,
} from './textes/acte3.js';

/** Le code de l'objectif `revele` au champ 44 (OBJECTIFS.revele). */
export const TYPE_REVELE = 20;
/** L'Œil (§ 3.12.1, § 3.12.2) : vocation 7, rayon 125 unités = 25 cellules, demi-angle arccos 0,7. */
export const VOCATION_OEIL = 7, RAYON_OEIL = 25, COS_OEIL = 0.7;

/** L'odeur de la cellule i (champ 61) : 0 à 15. */
export const odeurDe = (vue, i) => (vue.marquesJ4[i] >> MJ_ODEUR) & 15;
/** La nature du gisement de numéro g (champ 64) : 0 ordinaire, 1 calcite ; −1 hors des lignes. */
export function natureGisement(vue, g) {
  if (!((g | 0) === g && g >= 0 && g < GJ_LIGNES)) return -1;
  return vue.gisementsJ4[g * GJ_LARGEUR + GJ_NATURE];
}

/**
 * (Corrections après la contre-épreuve, D1 ; J4-61 a) Le M de la cellule i (champ 60) : `{ mt, satisfaction, stock }`
 * (0 hors des cellules vivantes du joueur, et partout à K < 3), ou null hors de la maille.
 */
export function cellulesMDe(vue, i) {
  if (!((i | 0) === i && i >= 0 && i < vue.N)) return null;
  const C = vue.cellulesM, b = i * CM_LARGEUR;
  return { mt: C[b + CM_MT], satisfaction: C[b + CM_SAT], stock: C[b + CM_STOCK] };
}
/** (Idem) La fiche J4 du gisement g (champ 64) : `{ nature, odorat, extractible, plafond }` (odorat lu ÷ 10, plafond par tic
 * lu ÷ 6 000, extractible par le joueur en booléen), ou null pour une ligne vide (nature −1) ou hors des lignes. */
export function gisementJ4De(vue, g) {
  if (!((g | 0) === g && g >= 0 && g < GJ_LIGNES)) return null;
  const J = vue.gisementsJ4, b = g * GJ_LARGEUR;
  if (J[b + GJ_NATURE] < 0) return null;
  return { nature: J[b + GJ_NATURE], odorat: J[b + GJ_ODORAT] / 10, extractible: J[b + GJ_EXTRACTIBLE] !== 0, plafond: J[b + GJ_PLAFOND] / 6000 };
}

/**
 * L'objectif des actes III et IV lu au champ 44 : `{ type, progres, tenus, n, vus, reliees, liste, nc, fin }`, ou null
 * (pas un type 20 : l'acte II garde ses lecteurs).
 */
export function objectifActes34De(vue) {
  const OA = vue.objectifActe;
  if (OA === undefined || (OA[OA_TYPE] | 0) !== TYPE_REVELE) return null;
  const l = OA[OA_LISTE] | 0;
  return { type: TYPE_REVELE, progres: OA[OA_PROGRES], tenus: OA[OA_TENUS], n: OA[OA_SEUIL], vus: OA[OA_VUS], reliees: OA[OA_RELIEES],
    liste: Math.floor(l / 100), nc: l % 100, fin: OA[OA_FIN] };
}
/** La ligne d'objectif chiffrée : « Gisements révélés 3 sur 8 · calcites reliées 0 sur 2 ». */
export const ligneObjectifActes34 = o => ligneObjectifNoir(o.vus, o.liste, o.reliees, o.nc);

/**
 * (Renvoi de bandeauDans, hud.js) Au type 20 : la paire du bandeau (ligne chiffrée, temps restant) et le panneau Objectif
 * d'U1 (titre, but, condition, étape, temps, pastilles : gisements révélés sur la liste, barre en millièmes), écrits dans
 * `t.paire` et `t.panneau` repris ; rend vrai (le bandeau est fait), faux pour tout autre objectif.
 */
export function objectifActes34Dans(vue, t, b) {
  const o = objectifActes34De(vue);
  if (o === null) return false;
  const reste = o.fin >= 0 ? Math.max(0, o.fin - vue.tic) : -1, sec = reste < 0 ? -1 : Math.min(1199, Math.floor(reste / 10));
  const paire = t.paire;
  paire[0] = ligneObjectifActes34(o);
  paire[1] = sec < 0 ? '' : duree(10 * sec);
  b.objectif = paire;
  const p = t.panneau;
  p.titre = PANNEAU_NOIR.titre; p.but = PANNEAU_NOIR.but(o.n); p.condition = PANNEAU_NOIR.condition(o.vus, o.liste, o.reliees, o.nc);
  p.etape = PANNEAU_NOIR.etape(); p.temps = sec < 0 ? '' : tempsRestant(10 * sec); p.issue = '';
  p.pastilles.faites = Math.max(0, Math.min(o.liste, o.vus)); p.pastilles.total = o.liste;
  p.progres = Math.max(0, Math.min(1000, Math.round(o.progres))) | 0;
  b.panneau = p;
  return true;
}

/**
 * (Renvoi de marqueurMenace, hud.js) La menace d'Azur dans le noir, datée du départ (ecranDuLieu de la page : genre
 * 'azur', au Noir seulement), après les annonces de la trame, les scalpels datés et le raid, avant la Vigilance :
 * `{ genre: 'azur', texte, mot, titre, ligne, reste: 0 }`, ou null.
 * (Corrections après la contre-épreuve, m3) Elle suit Azur comme son repère (décision 138 b du J3 ; repereAzur,
 * vue-ecran.js) : posée tant qu'Azur n'a pas été vue ou qu'elle est vue vivante au champ 23 ; éteinte quand sa ligne dit
 * Azur morte (sans SO_VIVANT), dévorée ou morte (suivreAzur : événements devore et organismeMort), ou quand sa ligne,
 * vue, redevient vide (dévorer retire toutes ses cellules). Le suivi de chaque menace datée est gardé à côté d'elle
 * (SUIVIS), lu de la seule trame. Forme d'avant : posée tant que la page la date, sans lire la trame.
 */
const SUIVIS = new WeakMap();
export function menaceActes34(vue, datees) {
  for (let k = 0; k < datees.length; k++) {
    const d = datees[k];
    if (d.genre !== 'azur') continue;
    let s = SUIVIS.get(d);
    if (s === undefined) { s = creerSuiviAzur(); SUIVIS.set(d, s); }
    suivreAzur(vue, s);
    const e = etatAzur(vue);
    if ((e >= 0 && (e & SO_VIVANT) === 0) || repereAzur(vue, s, d) === null) return null;
    return { genre: 'azur', texte: MENACE_AZUR_NOIR.texte, mot: MOT_MENACE, titre: MENACE_AZUR_NOIR.titre, ligne: MENACE_AZUR_NOIR.ligne, reste: 0 };
  }
  return null;
}

/** Les Œils du joueur (champ 41, vocation 7) : `[{ rang, x, y, etat }]`. */
export function oeilsDe(vue) {
  const G = vue.sitesOrgane, L = [];
  if (!G) return L;
  for (let r = 0; r < SG_LIGNES; r++) {
    const b = r * SG_LARGEUR;
    if (G[b + SG_PISTE] === 0 || G[b + SG_VOCATION] !== VOCATION_OEIL) continue;
    L.push({ rang: r, x: G[b + SG_X], y: G[b + SG_Y], etat: G[b + SG_ETAT] });
  }
  return L;
}
/** La puce de l'Œil (J4-64) : portée et état ; `{ texte, x, y, etat, portee }`. */
export const puceOeil = s => ({ texte: puceOeilTexte(s.etat, RAYON_OEIL), x: s.x, y: s.y, etat: s.etat, portee: RAYON_OEIL });

/**
 * Le cône de l'Œil (§ 3.12.2) : la cellule (vx, vy) est dedans si sa distance à l'origine (ox, oy) est d'au plus
 * RAYON_OEIL cellules et si (v − o)·d ≥ COS_OEIL·|v − o|·|d|. Les murs, qui arrêtent l'Œil, ne sont pas lus ici.
 */
export function dansCone(ox, oy, dx, dy, vx, vy) {
  const ax = vx - ox, ay = vy - oy, l2 = ax * ax + ay * ay;
  if (l2 > RAYON_OEIL * RAYON_OEIL) return false;
  if (l2 === 0) return true;
  return ax * dx + ay * dy >= COS_OEIL * Math.sqrt(l2) * Math.sqrt(dx * dx + dy * dy);
}

/**
 * La feuille de l'organe Œil (J4-64) : rayon, gisements révélés autour de lui (le champ 7 : les gisements vus à
 * RAYON_OEIL cellules au plus ; la direction de l'Œil n'est pas dans la trame, au directeur), [Tourner] grisé (aucune
 * commande `tourner` à ce lot, au directeur). `{ texte: { vu, pourquoi }, decisions }`, ou null pour un autre site.
 */
export function feuilleOeil(vue, s) {
  if (s === null || s === undefined) return null;
  const G = vue.sitesOrgane;
  if (G && G[s.rang * SG_LARGEUR + SG_VOCATION] !== VOCATION_OEIL) return null;
  let reveles = 0;
  const I = vue.gisements;
  for (let r = 0; r < GI_LIGNES; r++) {
    const b = r * GI_LARGEUR;
    if (I[b + GI_NUMERO] === VIDE || I[b + GI_NUMERO] < 0) continue;
    const dx = I[b + GI_X] - s.x, dy = I[b + GI_Y] - s.y;
    if (dx * dx + dy * dy <= RAYON_OEIL * RAYON_OEIL) reveles++;
  }
  return { texte: feuilleOeilTexte({ etat: s.etat, portee: RAYON_OEIL, reveles }), decisions: [{ nom: 'tourner', texte: BOUTON_TOURNER, inactif: true }] };
}

/**
 * (Renvoi d'observer, J2) Ce que l'écran des actes III et IV montre en plus : les odeurs (0 à 15 par cellule), la nature
 * des gisements vus (ceux du champ 7 : un gisement non révélé ne dit pas sa nature), les sites (champ 41, copie), les
 * intentions des autres souches (champ 24, copie : leurs épingles), l'objectif du champ 44 (type 20) ; null hors d'un lieu
 * des actes III et IV (objectif de type 20 ou plus au champ 44 : la sortie d'observer des actes I et II ne change pas).
 */
export function champsActes34(vue) {
  if (!vue.marquesJ4 || vue.objectifActe === undefined || (vue.objectifActe[OA_TYPE] | 0) < TYPE_REVELE) return null;
  const N = vue.N, odeurs = new Uint8Array(N);
  for (let i = 0; i < N; i++) odeurs[i] = odeurDe(vue, i);
  const natures = [], I = vue.gisements;
  for (let r = 0; r < GI_LIGNES; r++) {
    const g = I[r * GI_LARGEUR + GI_NUMERO];
    if (g === VIDE || g < 0) continue;
    natures.push({ numero: g, nature: natureGisement(vue, g) });
  }
  return { odeurs, natures, sites: Int32Array.from(vue.sitesOrgane), intentionsAutres: Int32Array.from(vue.intentionsAutres),
    objectif: objectifActes34De(vue), oeils: oeilsDe(vue) };
}
