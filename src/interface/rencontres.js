// PLASMODE v2 — les bulles de première rencontre (lot U1c du J3, tâche U1-9 ; audit de la passe d'interface, § 3.5 ;
// décisions 125 c et 125 d). L'écran ne lit que la trame (frontière B0) : chaque bulle a son déclencheur, lu dans la
// vue ; une bulle à la fois, dans l'ordre de BULLES quand plusieurs tombent ensemble ; chacune une seule fois par
// campagne (le masque vues(), que la page garde avec la sauvegarde de la campagne : enregistrement.js, rencontres()).
// Une bulle montrée s'en va à la croix (fermer()), au premier geste sur ce qu'elle désigne (la feuille de la chose
// ouverte ; pour l'objectif, le premier Appel), ou après DUREE_BULLE secondes d'affichage.
//
// Les déclencheurs (audit § 3.5) :
// - objectif : au premier tic d'un lieu qui a son texte (Le détour seul : les autres lieux n'en ont pas, au directeur),
//   le flocon visé connu (OB_GISEMENT) ; ancrée sur lui ;
// - epingle : la première épingle du joueur (champ 9) ; ancrée sur elle ;
// - menace : la première annonce d'un scalpel (champ 26, genre prélèvement, annoncée) ; ancrée sur sa cible ; le temps
//   qui reste lu par resteMenace, comme le panneau Menace ;
// - repu : le premier cœur repu en S (champ 11, bit 0), une fois la Poussée ouverte (le texte dit de la faire) ;
// - delie : la première ligne Délié non nulle (champ 13 : au moins un corps délié qui coûte) ; sous l'Économie, sans trait ;
// - pont : la première puce Pont (champ 15) ; ancrée sur elle ;
// - azur : la première cellule révélée d'Azur (champ 3, l'organisme de souche Azur au champ 23) ; ancrée sur elle.
// Rien n'est alloué à une trame : la bulle rendue est un objet repris.
import {
  EP_NUMERO, EP_X, EP_Y, EP_LARGEUR, EP_LIGNES, CO_X, CO_Y, CO_REPU, CO_LARGEUR, CO_LIGNES, OB_GISEMENT,
  GI_NUMERO, GI_X, GI_Y, GI_LARGEUR, GI_LIGNES, TA_NUMERO, TA_CX, TA_CY, TA_LARGEUR, TA_LIGNES,
  ST_NUMERO, ST_TYPE, ST_X, ST_Y, ST_LARGEUR, ST_LIGNES, SO_NUMERO, SO_SOUCHE, SO_LARGEUR, SO_LIGNES, SOUCHE_AZUR,
  AN_GENRE, AN_T_EFFET, AN_C0, AN_ETAT, AN_LARGEUR, AN_LIGNES, GENRES_ANNONCE, TYPES_STRUCTURE, typeDeCode, VIDE,
} from './lecteur-trame.js';
import { BULLES_TEXTES, BULLES_OBJECTIF } from './textes/acte1.js';
import { nomLieu, rangLieu } from './textes/campagne.js';

/** Les bulles, dans l'ordre où elles passent quand plusieurs tombent au même tic ; le bit k du masque des vues est BULLES[k]. */
export const BULLES = Object.freeze(['objectif', 'epingle', 'menace', 'repu', 'delie', 'pont', 'azur']);
/** Secondes d'affichage au bout desquelles une bulle s'en va d'elle-même (audit § 3.5). */
export const DUREE_BULLE = 10;
/** Les titres et textes (textes/acte1.js, BULLES_TEXTES) : `{ titre, texte(valeur) }` par bulle. */
export const TEXTES_BULLES = BULLES_TEXTES;
/** Les lieux qui ont une bulle d'objectif (audit § 3.5 : Le détour) : ceux qui ont un texte dans BULLES_OBJECTIF. */
const OBJECTIF_DES_LIEUX = Object.freeze(Object.keys(BULLES_OBJECTIF));
/** La feuille dont l'ouverture ferme chaque bulle (le premier geste sur la chose) ; l'objectif se ferme au premier Appel. */
const FEUILLE_QUI_FERME = Object.freeze({ epingle: 'epingle', menace: 'observateur', repu: 'epingle', delie: 'bilan', pont: 'structure', azur: 'rivale' });
const TOUTES = (1 << BULLES.length) - 1;
const K = Object.freeze(Object.fromEntries(BULLES.map((n, k) => [n, k])));

/** Le rang de la première épingle du joueur (champ 9), ou −1. */
function premiereEpingle(vue) {
  const P = vue.epingles;
  for (let r = 0; r < EP_LIGNES; r++) if (P[r * EP_LARGEUR + EP_NUMERO] !== VIDE) return r;
  return -1;
}
/** L'organisme de souche Azur (champ 23), ou 0. */
function orgAzur(vue) {
  const S = vue.souches;
  if (!S) return 0;
  for (let r = 0; r < SO_LIGNES; r++) {
    const b = r * SO_LARGEUR;
    if (S[b + SO_NUMERO] !== VIDE && S[b + SO_SOUCHE] === SOUCHE_AZUR) return S[b + SO_NUMERO] | 0;
  }
  return 0;
}
/** La première annonce d'un scalpel encore annoncée (champ 26), son rang, ou −1. */
function annonceScalpel(vue) {
  const A = vue.annonces;
  if (!A) return -1;
  for (let r = 0; r < AN_LIGNES; r++) {
    const b = r * AN_LARGEUR;
    if (A[b + AN_GENRE] === GENRES_ANNONCE.prelevement && A[b + AN_ETAT] === 0 && A[b + AN_C0] >= 0) return r;
  }
  return -1;
}

/**
 * Les bulles d'une campagne. `vues` : le masque des bulles déjà vues (relu de la sauvegarde de la campagne) ; `lieu` : le
 * nom du lieu joué ; `notions` : celles du lieu (la bulle Cœur repu attend la Poussée). Rend `{ trame(vue, temps, etat),
 * avancer(temps), bulle(), fermer(), vues(), version() }` : bulle() rend la bulle montrée, `{ id, titre, texte, ancre:
 * { genre: 'monde', x, y } | { genre: 'place', place } }` (x, y en cellules), ou null ; version() change à chaque bulle qui
 * vient ou s'en va, et quand son texte change (la page refait l'image).
 */
export function creerRencontres({ vues = 0, lieu = null, notions = null } = {}) {
  let vu = (Number.isInteger(vues) ? vues : 0) & TOUTES, attente = 0, courante = -1, depuis = 0, version = 0, maintenant = 0;
  const poussee = Array.isArray(notions) && notions.includes('poussee');
  const objectifIci = OBJECTIF_DES_LIEUX.includes(lieu);
  // le titre de la bulle d'objectif : le nom du lieu (textes/campagne.js) ; son texte, celui du lieu
  const titreObjectif = objectifIci ? nomLieu(rangLieu(lieu)) : '';
  const texteDe = k => BULLES_TEXTES[BULLES[k]].texte(k === K.objectif ? lieu : ancres[k].valeur);
  // ce que la bulle désigne : la ligne de la chose (numéro), sa place en cellules, une valeur pour le texte
  const ancres = BULLES.map(() => ({ numero: -1, x: 0, y: 0, valeur: 0 }));
  const sortie = { id: '', titre: '', texte: '', ancre: { genre: 'monde', x: 0, y: 0, place: null } };
  let texteVu = '', lu = false;   // lu : une trame a déjà été lue (l'objectif ne se déclenche qu'à la première)

  const libre = k => ((vu | attente) & (1 << k)) === 0 && courante !== k;
  function declencher(k) { attente |= 1 << k; }

  // les déclencheurs lus dans la trame, et la place de chaque chose (gardée tant qu'elle se lit)
  function lire(vue) {
    // l'objectif : au premier tic lu, le flocon visé connu
    const g = vue.objectif ? vue.objectif[OB_GISEMENT] | 0 : -1;
    if (objectifIci && g >= 0 && (libre(K.objectif) || courante === K.objectif)) {
      const a = ancres[K.objectif];
      let trouve = false;
      const G = vue.gisements, T = vue.taches;
      for (let r = 0; r < GI_LIGNES && !trouve; r++) { const b = r * GI_LARGEUR; if (G[b + GI_NUMERO] === g) { a.x = G[b + GI_X]; a.y = G[b + GI_Y]; trouve = true; } }
      for (let r = 0; T && r < TA_LIGNES && !trouve; r++) { const b = r * TA_LARGEUR; if (T[b + TA_NUMERO] === g) { a.x = T[b + TA_CX]; a.y = T[b + TA_CY]; trouve = true; } }
      if (trouve && libre(K.objectif) && !lu) declencher(K.objectif);
    }
    // l'épingle du joueur
    const re = premiereEpingle(vue);
    if (re >= 0) {
      const a = ancres[K.epingle], P = vue.epingles, b = re * EP_LARGEUR;
      if (libre(K.epingle)) { a.numero = P[b + EP_NUMERO]; declencher(K.epingle); }
      for (let r = 0; r < EP_LIGNES; r++) { const c = r * EP_LARGEUR; if (P[c + EP_NUMERO] === a.numero) { a.x = P[c + EP_X]; a.y = P[c + EP_Y]; } }
    }
    // le scalpel annoncé
    const ra = annonceScalpel(vue);
    if (ra >= 0) {
      const a = ancres[K.menace], A = vue.annonces, b = ra * AN_LARGEUR, i = A[b + AN_C0] | 0;
      if (libre(K.menace) || courante === K.menace) { a.x = i % vue.W; a.y = (i - a.x) / vue.W; a.valeur = Math.max(0, A[b + AN_T_EFFET] - vue.tic); }
      if (libre(K.menace)) declencher(K.menace);
    }
    // le cœur repu (S), la Poussée ouverte
    const C = vue.coeurs;
    for (let h = 0; C && h < CO_LIGNES; h++) {
      const b = h * CO_LARGEUR;
      if (C[b + CO_X] === VIDE) continue;
      if ((C[b + CO_REPU] & 1) === 1) {
        const a = ancres[K.repu];
        if (poussee && libre(K.repu)) { a.x = C[b + CO_X]; a.y = C[b + CO_Y]; declencher(K.repu); }
        break;
      }
    }
    // le Délié qui coûte
    const cout = Math.round(Math.abs(vue.delieX || 0));
    if (vue.delieN >= 1 && cout > 0 && (libre(K.delie) || courante === K.delie)) {
      ancres[K.delie].valeur = cout;
      if (libre(K.delie)) declencher(K.delie);
    }
    // la puce Pont
    const S = vue.structures;
    if (S) {
      const a = ancres[K.pont];
      for (let r = 0; r < ST_LIGNES; r++) {
        const b = r * ST_LARGEUR;
        if (S[b + ST_NUMERO] === VIDE) continue;
        if (libre(K.pont) && typeDeCode(S[b + ST_TYPE]) === TYPES_STRUCTURE.pont) { a.numero = S[b + ST_NUMERO]; declencher(K.pont); }
        if (S[b + ST_NUMERO] === a.numero) { a.x = S[b + ST_X]; a.y = S[b + ST_Y]; }
      }
    }
    // Azur : sa première cellule révélée (gardée tant qu'elle est à elle)
    if (libre(K.azur) || courante === K.azur) {
      const org = orgAzur(vue), a = ancres[K.azur], Q = vue.proprio;
      if (org > 0 && Q) {
        const i = a.numero;
        if (!(i >= 0 && Q[i] === org)) {
          a.numero = -1;
          for (let k = 0; k < vue.N; k++) if (Q[k] === org) { a.numero = k; break; }
        }
        if (a.numero >= 0) {
          a.x = a.numero % vue.W; a.y = (a.numero - a.x) / vue.W;
          if (libre(K.azur)) declencher(K.azur);
        }
      }
    }
    lu = true;
  }

  // la bulle montrée s'en va ; la suivante en attente vient (la plus haute dans BULLES)
  function suivante() {
    courante = -1;
    if (attente !== 0) {
      for (let k = 0; k < BULLES.length; k++) {
        if ((attente & (1 << k)) === 0) continue;
        attente &= ~(1 << k); vu |= 1 << k; courante = k; depuis = maintenant;
        break;
      }
    }
    version++;
  }
  function echue(temps) { return courante >= 0 && temps - depuis >= DUREE_BULLE; }

  return {
    /** Une trame lue (vue), au temps d'affichage `temps` (s), l'état du contrôle `etat` (sa feuille ouverte). */
    trame(vue, temps, etat) {
      if (!vue) return;
      maintenant = Number.isFinite(temps) ? temps : maintenant;
      const avant = courante;
      lire(vue);
      if (courante >= 0) {
        const id = BULLES[courante], f = etat && etat.feuille ? etat.feuille.genre : null;
        let fin = echue(maintenant) || (f !== null && FEUILLE_QUI_FERME[id] === f);
        if (id === 'objectif' && premiereEpingle(vue) >= 0) fin = true;   // le premier Appel
        if (fin) suivante();
      }
      if (courante < 0 && attente !== 0) suivante();
      if (courante !== avant) version++;
      else if (courante >= 0) {
        // le texte d'une bulle montrée suit la trame (le temps du scalpel) : l'image se refait quand il change
        if (texteDe(courante) !== texteVu) version++;
      }
    },
    /** Le temps passe sans trame (pause) : la bulle échue s'en va, la suivante vient. */
    avancer(temps) {
      if (!Number.isFinite(temps)) return;
      maintenant = temps;
      if (echue(temps)) suivante();
      else if (courante < 0 && attente !== 0) suivante();
    },
    /** La bulle montrée (un objet repris), ou null. */
    bulle() {
      if (courante < 0) return null;
      const id = BULLES[courante], t = BULLES_TEXTES[id], a = ancres[courante], o = sortie;
      o.id = id; o.titre = id === 'objectif' ? titreObjectif : t.titre; o.texte = texteDe(courante); texteVu = o.texte;
      if (id === 'delie') { o.ancre.genre = 'place'; o.ancre.place = 'economie'; o.ancre.x = 0; o.ancre.y = 0; }
      else { o.ancre.genre = 'monde'; o.ancre.place = null; o.ancre.x = a.x; o.ancre.y = a.y; }
      return o;
    },
    /** La croix : la bulle montrée s'en va (elle reste vue). */
    fermer() { if (courante >= 0) suivante(); },
    /** Le masque des bulles vues (bit k : BULLES[k]), montrées ou en train de l'être. */
    vues: () => vu,
    version: () => version,
  };
}
