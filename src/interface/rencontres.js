// PLASMODE v2 — les bulles de première rencontre (lot U1c du J3, tâche U1-9 ; audit de la passe d'interface, § 3.5 ;
// décisions 125 c et 125 d). L'écran ne lit que la trame (frontière B0) : chaque bulle a son déclencheur, lu dans la
// vue ; une bulle à la fois, dans l'ordre de BULLES quand plusieurs tombent ensemble ; chacune une seule fois par
// campagne (le masque vues(), que la page garde avec la sauvegarde de la campagne : enregistrement.js, rencontres()).
// Une bulle montrée s'en va à la croix (fermer()), au premier geste sur ce qu'elle désigne (la feuille de la chose
// ouverte ; pour l'objectif, le premier Appel), ou après DUREE_BULLE secondes d'affichage, hors de la pause (décision 157 j,
// défaut N12 du second joueur neuf : elle s'effaçait pendant la pause, sous le doigt qui visait sa croix, et le toucher posait un
// Appel). Elle s'efface alors en DUREE_EFFACEMENT, à sa place, et prend encore les touchers pendant ce temps.
//
// Les déclencheurs (audit § 3.5) :
// - objectif : au premier tic d'un lieu qui a son texte (Le détour seul : les autres lieux n'en ont pas, au directeur),
//   le flocon visé connu (OB_GISEMENT) ; ancrée sur lui ;
// - epingle : la première épingle du joueur (champ 9) ; ancrée sur elle ; (S1-2c3, décision 173 a, 4) d'un Appel ou d'une Route ;
// - morsure, tenir, relier (173 a, 4) : la première épingle de cet ordre ; ancrée sur elle ; (décision 186 f) celle d'un Relier s'en va quand son passage
//   s'ouvre (champ 50), et ne vient pas pour un passage déjà ouvert : elle dit que ton corps le pousse ; (190 h) de même celle d'un Appel, qui
//   dit que ton corps pousse vers lui, quand le bras est arrivé, quand l'épingle n'est plus là, ou quand quelque chose l'arrête (son étiquette dit quoi) ;
// - menace : la première annonce d'un scalpel (champ 26, genre prélèvement, annoncée) ; ancrée sur sa cible ; le temps
//   qui reste lu par resteMenace, comme le panneau Menace ;
// - repu : le premier cœur repu en S (champ 11, bit 0), une fois la Poussée ouverte et permise vers une épingle (offre.js : le
//   texte dit de la faire ; décision 157 j, N5) ; ancrée sur cette épingle, qu'elle suit ; elle s'en va si la Poussée n'y est plus permise ;
// - delie : la première ligne Délié non nulle (champ 13 : au moins un corps délié qui coûte) ; sous l'Économie, sans trait ;
// - pont : la première puce Pont (champ 15) ; ancrée sur elle ;
// - azur : la première trame où une cellule d'Azur est révélée (champ 3, l'organisme de souche Azur au champ 23) ; ancrée
//   sur la cellule que désigne son anneau (celluleAzur de vue-ecran.js).
// (Lot T2b-14) Une bulle se ferme quand ce qu'elle décrit n'est plus vrai : `lire` relit à chaque trame ce que dit chacune (le masque `vrai`), montrée ou en attente. Une bulle neuve y met son
// bit, sinon elle ne se montre pas. Partie avant qu'on ait pu la lire (LUE, toutes ses venues ajoutées), elle n'est pas comptée vue, et revient à la prochaine fois, deux fois au plus (la règle des phrases de signe, 219 c). Avant, seules
// « Ton Appel », celle d'un Relier et « Cœur repu » se fermaient : « Délié : cette part n'est plus reliée au cœur » restait jusqu'à sept secondes après la couture, à × 2.
// Rien n'est alloué à une trame : la bulle rendue est un objet repris.
import { SOUCHE_AZUR,
  EP_NUMERO, EP_X, EP_Y, EP_LARGEUR, EP_LIGNES, CO_X, CO_REPU, CO_LARGEUR, CO_LIGNES, OB_GISEMENT,
  GI_NUMERO, GI_X, GI_Y, GI_LARGEUR, GI_LIGNES, TA_NUMERO, TA_CX, TA_CY, TA_LARGEUR, TA_LIGNES,
  ST_NUMERO, ST_TYPE, ST_X, ST_Y, ST_LARGEUR, ST_LIGNES,
  AN_GENRE, AN_T_EFFET, AN_C0, AN_ETAT, AN_LARGEUR, AN_LIGNES, GENRES_ANNONCE, TYPES_STRUCTURE, typeDeCode, VIDE,
} from './lecteur-trame.js';
import {
  RE_COLONIE, RE_LARGEUR, RE_LIGNES, EV_TYPE, EV_A1, EV_A2, EV_A3, EV_LARGEUR, EV_LIGNES, EVENEMENTS, SG_X, SG_Y, SG_ETAT, SG_LARGEUR,
  SG_LIGNES, ETATS_SITE, JOUEUR, VOCATIONS_SITE, EP_TYPE, TYPES_EPINGLE, TYPE_MORSURE,
} from './lecteur-trame.js';
import { BULLES_TEXTES as BULLES_ACTE_I, BULLES_OBJECTIF } from './textes/acte1.js';
import { BULLES_ACTE_II } from './textes/acte2.js';
import { refusPoussee } from './offre.js';
import { POUSSEE_VAINE } from './arret.js';
import { celluleAzur, soucheMontree, celluleSouche, coeurRepu, encoreDeliee, passageDe, RELIEES } from './vue-ecran.js';
import { nomLieu, rangLieu } from './textes/campagne.js';

/** Les bulles, dans l'ordre où elles passent quand plusieurs tombent au même tic ; le bit k du masque des vues est BULLES[k]. */
// (Lot I5-carmin, décision 144 c) Les bulles de l'acte II, à la suite (les bits d'avant ne bougent pas : un masque gardé se
// relit) : la colonie (la Retenue), le site mûr qui offre la Citerne, Carmin (souche 3), le raid annoncé. (S1-2c3) Puis les trois ordres.
export const BULLES = Object.freeze(['objectif', 'epingle', 'menace', 'repu', 'delie', 'pont', 'azur', 'colonie', 'citerne', 'carmin', 'raid',
  'morsure', 'tenir', 'relier']);
const BULLES_TEXTES = Object.freeze({ ...BULLES_ACTE_I, ...BULLES_ACTE_II });
/** (Lot I5-carmin) La souche de Carmin (partie 2 § 1). */
const SOUCHE_CARMIN = 3;
/**
 * (Sprint S1, lot S1-1d, § 3.5 : « bulle et carnet ne disent pas la même phrase au même moment ») Les lignes du carnet qui
 * répètent une bulle, par bulle. redite(bulle, ligne) : la ligne `ligne` ({ id }) se tait-elle à l'écran sous `bulle` ?
 */
const REDITES = Object.freeze({ citerne: ['dedale.siteMur', 'carmin.siteMur'], colonie: ['carmin.colonie.conseil'], raid: ['carmin.raid.conseil'], repu: ['detour.repu'], attend: ['coeur.attend'] });
export const redite = (bulle, ligne) => !!bulle && !!ligne && REDITES[bulle.id] !== undefined && REDITES[bulle.id].includes(ligne.id);

/** Le site mûr offre-t-il la Citerne ? a2 de siteMur : c1 + 8·c2 + 64·c3 (codes de VOCATIONS_SITE). */
const offreCiterne = a2 => [a2 & 7, (a2 >> 3) & 7, (a2 >> 6) & 7].includes(VOCATIONS_SITE.citerne);
/** Secondes d'affichage au bout desquelles une bulle s'en va d'elle-même (audit § 3.5). */
export const DUREE_BULLE = 10;
/** (219 c, T2b-14) Secondes au bout desquelles une bulle ou une phrase de signe a été lue. */
export const LUE = 4;
/** (T2b-14) Les venues d'une bulle, au plus : ce qu'elle décrit va et vient plus vite qu'on ne lit, elle se tait. */
const VENUES = 3;
/** (décision 157 j) Secondes pendant lesquelles une bulle qui s'en va d'elle-même s'efface, encore à sa place. */
export const DUREE_EFFACEMENT = 0.6;
/** Les titres et textes (textes/acte1.js, BULLES_TEXTES) : `{ titre, texte(valeur) }` par bulle. */
export const TEXTES_BULLES = BULLES_TEXTES;
/** Les lieux qui ont une bulle d'objectif (audit § 3.5 : Le détour) : ceux qui ont un texte dans BULLES_OBJECTIF. */
const OBJECTIF_DES_LIEUX = Object.freeze(Object.keys(BULLES_OBJECTIF));
/** La feuille dont l'ouverture ferme chaque bulle (le premier geste sur la chose) ; l'objectif se ferme au premier Appel. */
const FEUILLE_QUI_FERME = Object.freeze({ epingle: 'epingle', menace: 'observateur', repu: 'epingle', delie: 'bilan', pont: 'structure', azur: 'rivale', colonie: 'gisement', citerne: 'site', carmin: 'rivale', raid: 'rivale', morsure: 'epingle', tenir: 'epingle', relier: 'epingle' });
const TOUTES = (1 << BULLES.length) - 1;
const K = Object.freeze(Object.fromEntries(BULLES.map((n, k) => [n, k])));

/** Le rang de la première épingle du joueur (champ 9), ou −1. */
function premiereEpingle(vue) {
  const P = vue.epingles;
  for (let r = 0; r < EP_LIGNES; r++) if (P[r * EP_LARGEUR + EP_NUMERO] !== VIDE) return r;
  return -1;
}
/** (S1-2c3, décision 173 a, 4) La bulle de l'ordre que porte une épingle de ce type : la sienne, ou « Ton Appel » (« Ta Route »). */
const bulleDuType = type => (type === TYPE_MORSURE ? K.morsure : type === TYPES_EPINGLE.tenir ? K.tenir : type === TYPES_EPINGLE.relier ? K.relier : K.epingle);
const BULLES_EPINGLE = Object.freeze([K.epingle, K.morsure, K.tenir, K.relier]);
/** (T2b-14) Celles qui disent une chose qui ne change pas : le flocon à relier (jusqu'au premier Appel), Azur, Carmin. */
const TOUJOURS = (1 << K.objectif) | (1 << K.azur) | (1 << K.carmin);
const AUCUN = Object.freeze([]);
/** (Décision 190 d) L'épingle `numero` est-elle arrêtée par ce qu'une Poussée n'ouvre pas ? (arret.js, POUSSEE_VAINE) */
function fermee(arrets, numero) {
  for (let k = 0; k < arrets.length; k++) if (arrets[k].numero === numero && POUSSEE_VAINE.includes(arrets[k].cause)) return true;
  return false;
}
/** (190 h) « Ton corps pousse vers cette épingle » n'est plus vrai de celle du rang `r` : quelque chose l'arrête, ou, une Route à part, une cellule du joueur est dessus. */
function neVaPlus(vue, r, arrets) {
  const b = r * EP_LARGEUR, P = vue.epingles;
  for (let k = 0; k < arrets.length; k++) if (arrets[k].numero === P[b + EP_NUMERO]) return true;
  return P[b + EP_TYPE] !== TYPES_EPINGLE.route && vue.proprio[P[b + EP_Y] * vue.W + P[b + EP_X]] === JOUEUR;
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
export function creerRencontres({ vues = 0, lieu = null, notions = null, seuilPoussee = 5 } = {}) {
  let vu = (Number.isInteger(vues) ? vues : 0) & TOUTES, attente = 0, courante = -1, depuis = 0, version = 0, maintenant = 0, efface = -1;
  const poussee = Array.isArray(notions) && notions.includes('poussee');
  const citerne = Array.isArray(notions) && notions.includes('citerne');
  const objectifIci = OBJECTIF_DES_LIEUX.includes(lieu);
  // le titre de la bulle d'objectif : le nom du lieu (textes/campagne.js) ; son texte, celui du lieu
  const titreObjectif = objectifIci ? nomLieu(rangLieu(lieu)) : '';
  const texteDe = k => BULLES_TEXTES[BULLES[k]].texte(k === K.objectif ? lieu : ancres[k].valeur);
  // ce que la bulle désigne : la ligne de la chose (numéro), sa place en cellules, une valeur pour le texte
  const ancres = BULLES.map(() => ({ numero: -1, x: 0, y: 0, valeur: 0 }));
  const sortie = { id: '', titre: '', texte: '', partante: false, ancre: { genre: 'monde', x: 0, y: 0, place: null } };
  let texteVu = '', lu = false;   // lu : une trame a déjà été lue (l'objectif ne se déclenche qu'à la première)

  // (T2b-14) les bulles dont ce qu'elles décrivent est vrai à cette trame. Forme d'avant (186 f et 190 h) : `ouvert` pour un Relier, `pousse` pour un Appel, et rien pour les autres
  let vrai = 0;
  const tient = k => { vrai |= 1 << k; };
  // les secondes où chacune a été montrée sans être encore lue, ses venues ajoutées, et combien de fois : ce qu'elle décrit va et vient, elle ne revient pas sans fin (« Délié », à × 4 : dix-sept fois en une partie)
  const montrees = new Float64Array(BULLES.length), venues = new Uint8Array(BULLES.length);
  const libre = k => ((vu | attente) & (1 << k)) === 0 && courante !== k;
  // pas encore vue, ou montrée : sa place et sa valeur se lisent à chaque trame, même quand elle attend son tour (forme d'avant pour le scalpel, Azur et Carmin : celles du tic où elle s'est mise à attendre)
  const suivie = k => (vu & (1 << k)) === 0 || courante === k;
  function declencher(k) { attente |= 1 << k; }

  // les déclencheurs lus dans la trame, et la place de chaque chose (gardée tant qu'elle se lit)
  function lire(vue, arrets) {
    vrai = TOUJOURS;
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
    // l'épingle du joueur, une bulle par ordre
    const P = vue.epingles;
    for (let r = 0; r < EP_LIGNES; r++) {
      const c = r * EP_LARGEUR, n = P[c + EP_NUMERO];
      if (n === VIDE) continue;
      const k = bulleDuType(P[c + EP_TYPE]);
      if (k === K.epingle && (libre(k) || ancres[k].numero === n) && neVaPlus(vue, r, arrets)) continue;   // (190 h) ton corps ne pousse plus vers elle
      // (décision 186 f) le passage de celle qu'elle désigne est ouvert (le champ 50 le garde) : elle s'en va, ou n'est pas dite
      if (k === K.relier && passageDe(vue, r).ouvert) continue;
      if (libre(k)) { ancres[k].numero = n; declencher(k); }
      if (ancres[k].numero === n) tient(k);
      for (let q = 0; q < BULLES_EPINGLE.length; q++) { const a = ancres[BULLES_EPINGLE[q]]; if (a.numero === n) { a.x = P[c + EP_X]; a.y = P[c + EP_Y]; a.valeur = P[c + EP_TYPE] === TYPES_EPINGLE.route ? 1 : 0; } }
    }
    // le scalpel annoncé
    const ra = annonceScalpel(vue);
    if (ra >= 0) {
      const a = ancres[K.menace], A = vue.annonces, b = ra * AN_LARGEUR, i = A[b + AN_C0] | 0;
      if (suivie(K.menace)) { a.x = i % vue.W; a.y = (i - a.x) / vue.W; a.valeur = Math.max(0, A[b + AN_T_EFFET] - vue.tic); }
      if (libre(K.menace)) declencher(K.menace);
      tient(K.menace);
    }
    // le cœur repu (S), la Poussée ouverte
    const C = vue.coeurs;
    for (let h = 0; C && h < CO_LIGNES; h++) {
      const b = h * CO_LARGEUR;
      if (C[b + CO_X] === VIDE) continue;
      if (coeurRepu(vue, h)) {
        const a = ancres[K.repu];
        // (lot U1e, décision 138 c ; 157 j) sur la première épingle dont la feuille offre [Poussée] à cet instant ; sans elle, la
        // bulle attend (forme d'avant : sur la première épingle, ou sur le cœur, la Poussée permise ou non)
        // (S1-2c1, décision 158 c) elle suit son épingle, montrée ou en attente : une Route change de place à chaque jalon, et la
        // bulle dit « cette épingle » (forme d'avant : l'ancre se fixait à la naissance, sur un jalon passé)
        // (décision 190 d) jamais une épingle que quelque chose arrête : la Poussée n'y ferait rien
        if (poussee && suivie(K.repu)) {
          const E = vue.epingles;
          let p = -1;
          for (let r = 0; r < EP_LIGNES; r++) {
            const b = r * EP_LARGEUR, n = E[b + EP_NUMERO];
            if (n === VIDE || (p >= 0 && n !== a.numero) || refusPoussee(vue, n, seuilPoussee) !== 0 || fermee(arrets, n)) continue;
            p = b;
            if (n === a.numero) break;
          }
          if (p >= 0) { tient(K.repu); a.numero = E[p + EP_NUMERO]; a.x = E[p + EP_X]; a.y = E[p + EP_Y]; if (libre(K.repu)) declencher(K.repu); }
        }
        break;
      }
    }
    // le Délié qui coûte
    const cout = Math.round(Math.abs(vue.delieX || 0));
    if (vue.delieN >= 1 && cout > 0 && suivie(K.delie)) {
      // (lot U1e, décision 138 c) la part séparée : la bulle s'y pose (valeur négative : le coût, la part trouvée) ; sans veines, sous l'Économie
      // (T2b-14) recousue ou morte, la bulle va sur une autre ; toutes recousues, elle n'est plus vraie, même si le compte du pouls dit encore Délié
      const a = ancres[K.delie], neuve = libre(K.delie), i = encoreDeliee(vue, neuve ? -1 : a.numero);
      if (i !== RELIEES) {
        a.numero = i; a.valeur = i >= 0 ? -cout : cout; tient(K.delie);
        if (i >= 0) { a.x = i % vue.W; a.y = (i - a.x) / vue.W; }
        if (neuve) declencher(K.delie);
      }
    }
    // la puce Pont
    const S = vue.structures;
    if (S) {
      const a = ancres[K.pont];
      let p = -1;   // (T2b-14) le sien, sinon le premier : disparu, un autre pont reste vrai
      for (let r = 0; r < ST_LIGNES; r++) {
        const b = r * ST_LARGEUR;
        if (S[b + ST_NUMERO] === VIDE || typeDeCode(S[b + ST_TYPE]) !== TYPES_STRUCTURE.pont) continue;
        if (p < 0 || S[b + ST_NUMERO] === a.numero) p = b;
      }
      if (p >= 0) { if (libre(K.pont)) declencher(K.pont); a.numero = S[p + ST_NUMERO]; a.x = S[p + ST_X]; a.y = S[p + ST_Y]; tient(K.pont); }
    }
    // Azur : sa première cellule révélée ; la bulle désigne la même cellule que son anneau (celluleAzur, U1-10)
    if (suivie(K.azur)) {
      const a = ancres[K.azur], i = soucheMontree(vue) === SOUCHE_AZUR ? celluleAzur(vue) : -1;   // (258 a) sa phrase à elle : une autre rivale a la sienne, plus bas
      if (i >= 0) {
        a.numero = i; a.x = i % vue.W; a.y = (i - a.x) / vue.W;
        if (libre(K.azur)) declencher(K.azur);
      }
    }
    // (lot I5-carmin, 144 c) la première colonie vue (une ligne du champ 38 qui en porte une, alignée sur le champ 7) : sur
    // son gisement
    const Re = vue.retenue, G = vue.gisements;
    if (Re) {
      const a = ancres[K.colonie];
      for (let r = 0; r < RE_LIGNES && r < GI_LIGNES; r++) {
        const n = G[r * GI_LARGEUR + GI_NUMERO];
        if (!(Re[r * RE_LARGEUR + RE_COLONIE] >= 0) || n === VIDE) continue;
        if (libre(K.colonie)) { a.numero = n; a.x = G[r * GI_LARGEUR + GI_X]; a.y = G[r * GI_LARGEUR + GI_Y]; declencher(K.colonie); }
        if (n === a.numero) { tient(K.colonie); break; }
      }
    }
    // Carmin vue (une cellule de sa souche) : sur elle
    if (suivie(K.carmin)) {
      const a = ancres[K.carmin], i = celluleSouche(vue, SOUCHE_CARMIN);
      if (i >= 0) { a.x = i % vue.W; a.y = (i - a.x) / vue.W; if (libre(K.carmin)) declencher(K.carmin); }
    }
    // les événements du tic : le raid annoncé (raidAnnonce : a2 la cellule du pont, a3 tEffet), sur le pont ; le site mûr du
    // joueur qui offre la Citerne, sa notion ouverte (siteMur : a1 le site, a2 les cartes), sur le site (champ 41)
    const V = vue.evenements;
    for (let r = 0; V && r < EV_LIGNES; r++) {
      const b = r * EV_LARGEUR, ty = V[b + EV_TYPE];
      if (ty === EVENEMENTS.raidAnnonce && libre(K.raid)) {
        const a = ancres[K.raid], i = V[b + EV_A2] | 0;
        a.x = i % vue.W; a.y = (i - a.x) / vue.W; a.numero = V[b + EV_A3] | 0; declencher(K.raid);
      } else if (ty === EVENEMENTS.siteMur && citerne && libre(K.citerne) && V[b + EV_A3] === JOUEUR && offreCiterne(V[b + EV_A2] | 0)) {
        const a = ancres[K.citerne], S2 = vue.sitesOrgane, s = V[b + EV_A1] | 0;
        if (S2 && s >= 0 && s < SG_LIGNES) { a.numero = s; a.x = S2[s * SG_LARGEUR + SG_X]; a.y = S2[s * SG_LARGEUR + SG_Y]; }
        declencher(K.citerne);
      }
    }
    // (T2b-14) le raid est encore à venir ; le site attend encore sa carte
    { const a = ancres[K.raid]; a.valeur = Math.max(0, a.numero - vue.tic); if (a.valeur > 0) tient(K.raid); }
    { const a = ancres[K.citerne]; if (a.numero >= 0 && vue.sitesOrgane[a.numero * SG_LARGEUR + SG_ETAT] === ETATS_SITE.mur) tient(K.citerne); }
    attente &= vrai;
    lu = true;
  }

  // la bulle montrée s'en va ; la suivante en attente vient (la plus haute dans BULLES)
  function suivante() {
    courante = -1; efface = -1;
    if (attente !== 0) {
      for (let k = 0; k < BULLES.length; k++) {
        if ((attente & (1 << k)) === 0) continue;
        attente &= ~(1 << k); vu |= 1 << k; courante = k; depuis = maintenant;
        break;
      }
    }
    version++;
  }
  // la bulle échue s'efface à sa place, puis s'en va : rend vrai quand elle est partie
  function echue(temps) {
    if (courante < 0) return false;
    if (efface >= 0) return temps - efface >= DUREE_EFFACEMENT;
    if (temps - depuis >= DUREE_BULLE) { efface = temps; version++; }
    return false;
  }

  return {
    /** Une trame lue (vue), au temps d'affichage `temps` (s), l'état du contrôle `etat` (sa feuille ouverte) ; `arrets` : ce qui arrête chaque épingle (ressenti.js). */
    trame(vue, temps, etat, arrets = AUCUN) {
      if (!vue) return;
      maintenant = Number.isFinite(temps) ? temps : maintenant;
      const avant = courante;
      lire(vue, arrets);
      if (courante >= 0) {
        const id = BULLES[courante], f = etat && etat.feuille ? etat.feuille.genre : null;
        let fin = echue(maintenant) || (f !== null && FEUILLE_QUI_FERME[id] === f);
        if (id === 'objectif' && premiereEpingle(vue) >= 0) fin = true;   // le premier Appel
        // (T2b-14) ce qu'elle décrit n'est plus vrai ; pas encore lue, elle reviendra
        if (!fin && (vrai & (1 << courante)) === 0) { if (efface < 0 && (montrees[courante] += maintenant - depuis) < LUE && ++venues[courante] < VENUES) vu &= ~(1 << courante); fin = true; }
        if (fin) suivante();
      }
      if (courante < 0 && attente !== 0) suivante();
      if (courante !== avant) version++;
      else if (courante >= 0) {
        // le texte d'une bulle montrée suit la trame (le temps du scalpel) : l'image se refait quand il change
        if (texteDe(courante) !== texteVu) version++;
      }
    },
    /** Le temps passe, sans trame : la bulle échue s'en va, la suivante vient. En pause (`pause`), la bulle montrée reste. */
    avancer(temps, pause = false) {
      if (!Number.isFinite(temps)) return;
      if (pause && efface < 0) depuis += Math.max(0, temps - maintenant);
      maintenant = temps;
      if (echue(temps)) suivante();
      else if (courante < 0 && attente !== 0) suivante();
    },
    /** La bulle montrée (un objet repris), ou null. */
    bulle() {
      if (courante < 0) return null;
      const id = BULLES[courante], t = BULLES_TEXTES[id], a = ancres[courante], o = sortie;
      o.id = id; o.titre = id === 'objectif' ? titreObjectif : t.titre; o.texte = texteDe(courante); texteVu = o.texte; o.partante = efface >= 0;
      if (id === 'delie' && a.numero < 0) { o.ancre.genre = 'place'; o.ancre.place = 'economie'; o.ancre.x = 0; o.ancre.y = 0; }
      else { o.ancre.genre = 'monde'; o.ancre.place = null; o.ancre.x = a.x; o.ancre.y = a.y; }
      return o;
    },
    /** (S1-2c3) Une bulle est-elle montrée ? Lu à chaque image : rien d'alloué. */
    montree: () => courante >= 0,
    /** La croix : la bulle montrée s'en va (elle reste vue). */
    fermer() { if (courante >= 0) suivante(); },
    /** Le masque des bulles vues (bit k : BULLES[k]), montrées ou en train de l'être. */
    vues: () => vu,
    version: () => version,
  };
}
