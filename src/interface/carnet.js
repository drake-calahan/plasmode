// PLASMODE v2 — le carnet d'Éveil (cahier du J1, § 5.2 et § 5.3) : la file des lignes affichées au bas du disque, apartés
// (voix du carnet) et conseils (voix de l'instinct), une à la fois. Chaque ligne sort une fois, au premier de ses
// événements ; deux lignes qui tombent ensemble passent l'une après l'autre. Un aparté reste 6 s. Un conseil ne s'efface
// jamais par minuterie (arbitrage du directeur sur le contrôle final du lot C, point 4) : il reste jusqu'à son événement
// (colonne « Effacé » du § 5.3) ou jusqu'au conseil suivant, qui le remplace après ses 6 s ; un aparté qui tombe pendant
// lui passe à son tour, 6 s, puis le conseil reprend (une ligne `reprise` de l'historique). Seul le conseil de l'Appel
// atteint garde sa colonne du § 5.3 : « Après 6 s ». Le carnet ne lit que la trame (ses événements, champ 17, et ses
// épingles) et les compteurs de l'écran (controle.etat() : lectures, ouverturesFlux, levees, remplacements).
//
// Les déclencheurs et les effacements des conseils (§ 5.3) :
//   appel       à [Commencer], tant qu'aucun Appel n'est posé    effacé au premier appeler accepté (une épingle paraît)
//   deuxJetons  la première fois que les deux jetons sont pris     effacé au premier [Lever] ou remplacement
//   atteint     au premier intentionAtteinte                       effacé après ses 6 s
//   lire        après 60 s de jeu (600 tics) sans lecture          effacé à la première lecture
//   lentille    au premier Tronc, après son aparté                 effacé à la première ouverture de Flux
// et les deux gestes des arbitrages du second contrôle du lot C (point 3), dans la voix du carnet (CONSEILS_CARNET) :
//   tache       aucun flocon net (révélé, non vide) n'est libre     effacé au premier Appel vers une tache (une épingle,
//               (non tenu) et une tache existe, sans Appel vers     ou la cible en attente d'un jeton, dans son disque)
//               une tache
//   tenu        au deuxième Appel (épingle ou jeton) posé en       effacé quand un Appel vise une cible non tenue, ou
//               moins de 60 s (FENETRE_TENU) sur un flocon déjà    après 20 s (SILENCE_TENU) sans nouvel Appel sur un
//               tenu par le corps                                  flocon tenu ; il peut revenir
// (« tenu » : déclencheur des arbitrages du troisième contrôle du lot C, point 1, qui remplace celui du second contrôle,
// une épingle plus de 20 s sur un flocon tenu, qui ne pouvait pas se produire : une épingle posée sur le corps est atteinte
// à la pose. Un Appel atteint à la pose ne laisse aucune épingle : il se lit dans l'événement intentionAtteinte, dont a3
// porte la cible ; une cible en attente d'un jeton est un Appel, et l'épingle qui la pose à la fin du verrou n'en est pas
// un second. L'Appel non tenu posé dans la trame même où le conseil entre ne l'efface pas.)
// « tache » n'entre pas dans la file : c'est le conseil par défaut de la ligne (arbitrages du quatrième contrôle du lot C,
// point 1, règle simple qui remplace la file du troisième contrôle). Tant que sa condition tient (aucun flocon net libre,
// une tache existe) et qu'aucun Appel n'a visé une tache, il prend la ligne dès qu'elle est libre. Une autre ligne peut la
// prendre pendant sa durée propre, celle d'une ligne : un aparté ses 6 s, le conseil de l'Appel atteint ses 6 s ; un
// conseil sans fin (« tenu », deuxJetons, lentille, appel) la prend ses 6 s, puis cède à « tache » comme à tout conseil
// suivant (règle du contrôle final : un conseil sans fin cède au suivant après ses 6 s). Sans cela, un joueur qui
// rappelle sans cesse un flocon tenu (« tenu » n'est alors jamais effacé) ou qui ne lève jamais d'épingle ne reverrait
// jamais « tache ». « tenu » remplacé reste en cours (il ne reprend pas la ligne avant d'avoir été effacé, puis de
// ressortir). Ensuite « tache » revient, quel que soit l'enchaînement. « lire » n'est jamais montré avant que ce geste soit
// fait, dès qu'une tache existe sur la carte (arbitrages du cinquième contrôle du lot C, point 2), que « tache » est sorti
// ou que sa condition tient : il attend dans la file. « tache » n'est retenu d'une partie à l'autre qu'une fois son geste
// fait (cinquième contrôle, point 1 : l'entrée GESTE_TACHE de la préférence locale) ; tant que le joueur n'a jamais
// appelé de tache, il reste le défaut dans les parties suivantes, et « lire » l'attend.
// Un conseil effacé avant de sortir quitte la file. Un conseil sorti ou effacé ne revient pas dans les parties suivantes :
// c'est une préférence locale (`memoire`, localStorage par défaut), lue et écrite sous try/catch. « tenu » échappe à
// cette règle : il peut revenir, dans la partie comme dans les suivantes (point 1 du troisième contrôle) ; « tache »
// aussi, jusqu'à son geste.
//
// Le temps est en secondes, celui de l'écran : la page passe le sien, un rejeu passe tic / 10. À appeler une fois par
// trame prise : `trame(vue, temps, ecran)`, puis `avancer(temps)` à chaque image.
import {
  JOUEUR, EVENEMENTS, CAUSES_PERTE, EV_TYPE, EV_A1, EV_A2, EV_A3, EV_LARGEUR, EV_LIGNES, VIDE, GI_NUMERO, GI_RESTE,
  GI_TENU_RAYON, GI_LARGEUR, GI_LIGNES, TA_NUMERO, TA_LARGEUR, TA_LIGNES, EP_NUMERO, EP_X, EP_Y, EP_LARGEUR, EP_LIGNES,
  JE_PREMIER, JE_X, JE_Y, JE_LARGEUR, JE_LIGNES, CO_REPU, REPU_PROVISOIRE, CO_LARGEUR, tenuDe,
} from './lecteur-trame.js';
import { jetonsVus, gisementDe, tacheDe, ordreDuCoeur } from './vue-ecran.js';
import { APARTES, CONSEILS, LIGNES_PAGE, aFaim } from './textes/eveil.js';
import {
  IA_GENRE, IA_T_EFFET, IA_LARGEUR, IA_LIGNES,
  GENRES, GENRES_ANNONCE, GENRES_INTENTION, TYPES_STRUCTURE, ST_NUMERO, ST_TYPE, ST_ETAT, ST_LARGEUR, ST_LIGNES, TB_APERCU_CRAN, sursisDe,
} from './lecteur-trame.js';
import { structuresAutres, observateurDe, resteMenace } from './vue-ecran.js';
import { LIGNES_ACTE_I, texteLigne } from './textes/acte1.js';
import { creerSuiviVivres, suivreVivres } from './vivres-azur.js';
import { suivreFlocon } from './compte-detour.js';
import { LIGNES_ACTE_II } from './textes/acte2.js';
import { CAMPAGNE } from './textes/campagne.js';
import {
  CAUSES_DEPLACEMENT, OB_ETAPE, VOCATIONS_SITE, VI_FAIM, CO_X, CO_TRESOR, BI_SURPLUS, SG_ETAT, SG_CARTES, SG_LARGEUR, SG_LIGNES, ETATS_SITE, GI_X, GI_Y, rayonDe, TB_CURIOSITE, TB_PHI_COEUR,
} from './lecteur-trame.js';
import { RANGEES } from './rangees.js';

/** La durée d'une ligne à l'écran, en secondes : celle d'un aparté, et le temps minimal d'un conseil avant qu'il cède. */
export const DUREE_LIGNE = 6;
/**
 * (lot T3-6, vu sur la vraie page) L'ouverture d'un lieu reste le temps de la lire : trois mots par seconde, 6 s au moins, 12 s au plus. Elle dit comment on gagne ; les 35 mots de celle de La moisson partaient au bout de 6 s.
 * Les autres lignes gardent leurs 6 s : une phrase qui dit un événement n'attend son tour que PERIME, et une ligne plus longue la ferait taire.
 */
export const DUREE_OUVERTURE = 12;
const MOT = /[\p{L}\p{N}]/u;
export const dureeOuverture = texte => Math.min(DUREE_OUVERTURE, Math.max(DUREE_LIGNE, Math.ceil(texte.split(/\s+/).filter(m => MOT.test(m)).length / 3)));
/**
 * (T2b-2, décision 260 a, 6) Combien de tics de jeu une phrase qui dit un événement peut attendre son tour, sous une bulle, une feuille ou une autre phrase : passé cela elle ne sort plus, et ne revient pas.
 * Vu par deux joueurs neufs : « Tu as paré Azur » douze secondes après, « Ton Appel s'est éteint » vingt-trois. Une phrase qui a une vérité (`tient`) n'a pas d'âge : elle se relit.
 */
export const PERIME = 60;
/** Les conseils dont la colonne « Effacé » du § 5.3 est une durée (« Après 6 s ») : les autres restent jusqu'à leur événement. */
export const CONSEILS_DATES = Object.freeze(['atteint']);
/** Le conseil de lecture sort après 60 s de jeu sans lecture : 600 tics. */
export const LECTURE_ATTENDUE = 600;
/** Les conseils dits dans la voix du carnet (leur ligne porte `carnet: true`) : les deux gestes du second contrôle. */
export const CONSEILS_CARNET = Object.freeze(['tache', 'tenu']);
/** Le conseil « tenu » sort au deuxième Appel posé sur un flocon tenu moins de 60 s après le précédent : 600 tics. */
export const FENETRE_TENU = 600;
/** Le conseil « tenu » s'efface après 20 s sans nouvel Appel sur un flocon tenu : 200 tics. */
export const SILENCE_TENU = 200;
/** La clé de la préférence locale : la liste des conseils déjà donnés. */
export const CLE_CONSEILS = 'plasmode.v2.conseils';
/** L'entrée de cette liste qui dit que le geste de « tache » a été fait (un Appel a visé une tache) dans une partie. */
export const GESTE_TACHE = 'gesteTache';

/** (Décision 157 m du J3) « repu » ou « affamé », de rang a1, d'un cœur provisoire : le carnet parle du premier ; ressenti.js dit le second. */
const duSecondCoeur = (vue, type, a1) => (type === EVENEMENTS.coeurRepu || type === EVENEMENTS.coeurAffame) && !!vue.coeurs && (vue.coeurs[a1 * CO_LARGEUR + CO_REPU] & REPU_PROVISOIRE) !== 0;

/** La mémoire locale du navigateur (localStorage), sous try/catch ; sans elle (Node, stockage refusé), elle se tait. */
export function memoireLocale() {
  const stockage = () => { try { return globalThis.localStorage ?? null; } catch { return null; } };
  return {
    lire(cle) { try { return stockage()?.getItem(cle) ?? null; } catch { return null; } },
    ecrire(cle, valeur) { try { stockage()?.setItem(cle, valeur); } catch { /* stockage plein ou refusé : rien */ } },
  };
}

/**
 * Crée le carnet d'une partie. `memoire` : `{ lire(cle), ecrire(cle, valeur) }` (memoireLocale() par défaut).
 * @returns {{ commencer: Function, trame: Function, avancer: Function, ligne: Function, historique: Function, fin: Function }}
 */
export function creerCarnet({ memoire = memoireLocale() } = {}) {
  const file = [], historique = [], sortis = new Set();
  let courante = null, finale = null, appelPose = false;
  // le geste « tenu » : le plus grand numéro d'épingle déjà compté comme Appel, les cibles en attente des jetons à la trame
  // précédente (indices de cellule, -1 : aucune), le tic du dernier Appel sur un flocon tenu, le tic où le conseil est
  // entré (-1 : il n'est pas en cours)
  let numeroVu = 0, dernierTenu = -Infinity, tenuDepuis = -1;
  const attentesAvant = new Int32Array(JE_LIGNES).fill(-1);
  const connus = new Set();
  try { const v = JSON.parse(memoire.lire(CLE_CONSEILS) ?? '[]'); if (Array.isArray(v)) for (const c of v) if (typeof c === 'string') connus.add(c); } catch { /* illisible : aucun */ }
  // le conseil par défaut « tache » (point 1 du quatrième contrôle) : il peut servir dans cette partie (pas connu d'une
  // précédente), son geste est fait (un Appel a visé une tache), sa condition tient à la dernière trame, depuis quand
  // (secondes), il est déjà sorti dans cette partie
  // (cinquième contrôle du lot C, point 1 : « tache » n'est retenu qu'au geste, sous la clé GESTE_TACHE ; l'entrée
  // « tache » qu'une version précédente écrivait dès l'affichage ne vaut pas geste et n'est plus lue)
  const tachePossible = !connus.has(GESTE_TACHE);
  let tacheFaite = false, tacheCondition = false, tacheDepuis = 0, tacheSortie = false, tacheGeste = null, tacheExiste = false;
  const tacheDefaut = () => tachePossible && !tacheFaite && tacheCondition;
  const retenir = cle => {
    if (connus.has(cle)) return;
    connus.add(cle);
    try { memoire.ecrire(CLE_CONSEILS, JSON.stringify([...connus])); } catch { /* rien */ }
  };

  // Une ligne entre dans la file : une fois par clé et par partie ; un conseil déjà connu n'y entre pas.
  function mettre(cle, voix, temps, puce) {
    if (sortis.has(cle) || (voix === 'conseil' && cle !== 'tenu' && connus.has(cle))) return;
    sortis.add(cle);
    // un conseil nouveau remplace celui qui attendait sa reprise
    if (voix === 'conseil') for (let k = file.length - 1; k >= 0; k--) if (file[k].reprise) file.splice(k, 1);
    file.push({ cle, voix, texte: voix === 'aparte' ? APARTES[cle] ?? LIGNES_PAGE[cle] : CONSEILS[cle], arrivee: temps, ...(puce ? { puce } : {}),
      ...(CONSEILS_CARNET.includes(cle) ? { carnet: true } : {}) });
  }
  // Un conseil s'efface (§ 5.3, colonne « Effacé ») : il quitte la file s'il n'est pas sorti ou attend sa reprise ; s'il est
  // affiché, sa ligne s'arrête à cet instant (fin = temps, marquée `efface`) et la suivante de la file peut sortir. Il ne
  // reviendra plus.
  function effacer(cle, temps) {
    if (cle === 'tache') {
      // le geste de « tache » : seul lui est retenu d'une partie à l'autre (point 1 du cinquième contrôle)
      if (!tacheFaite) { tacheFaite = true; tacheGeste = temps; }
      retenir(GESTE_TACHE);
      for (let k = file.length - 1; k >= 0; k--) if (file[k].cle === cle) file.splice(k, 1);
      if (courante && courante.cle === cle && temps < courante.fin) { courante.fin = Math.max(courante.debut, temps); courante.efface = true; }
      sortis.add(cle);
      return;
    }
    for (let k = file.length - 1; k >= 0; k--) if (file[k].cle === cle) file.splice(k, 1);   // sa sortie ou sa reprise
    if (courante && courante.cle === cle && temps < courante.fin) { courante.fin = Math.max(courante.debut, temps); courante.efface = true; }
    // « tenu » peut revenir : il ne reste ni dans les lignes sorties de la partie ni dans la préférence locale
    if (cle === 'tenu') sortis.delete(cle);
    else { sortis.add(cle); retenir(cle); }
  }

  // « lire » attend tant que le geste de « tache » n'est pas fait, dès qu'une tache existe sur la carte (point 2 du
  // cinquième contrôle), que « tache » est sorti ou que sa condition tient
  const retenue = l => l.cle === 'lire' && tachePossible && !tacheFaite && (tacheExiste || tacheSortie || tacheCondition);
  // un conseil sans fin cède au défaut « tache » après ses 6 s (« tache » lui-même garde la ligne) ; les datés (l'Appel
  // atteint) et les apartés ont une fin, ils la gardent jusqu'à elle
  const garde = cle => cle === 'tache';
  const ligneTache = arrivee => ({ cle: 'tache', voix: 'conseil', texte: CONSEILS.tache, arrivee, carnet: true });
  // une ligne retenue ne peut pas sortir avant d'être libérée : son arrivée suit le temps tant qu'elle est retenue (appelé
  // aussi au début de chaque trame, avant que la trame ne la libère)
  function retarder(temps) { for (const l of file) if (retenue(l) && l.arrivee < temps) l.arrivee = temps; }
  function avancer(temps) {
    retarder(temps);
    for (;;) {
      if (courante && temps < courante.fin) {
        // un conseil sans fin cède à la ligne suivante de la file, après ses 6 s (ou au défaut « tache », s'il ne garde pas
        // la ligne) : un conseil le remplace ; un aparté le suspend, et il reprend après lui (en fin de file), sauf si un
        // conseil y attend déjà ; « tache » suspendu n'a pas besoin de reprise : il revient par défaut
        if (courante.fin !== Infinity) break;
        let j = 0;
        while (j < file.length && retenue(file[j])) j++;
        let suivante = j < file.length ? file[j] : null;
        if (!suivante && tacheDefaut() && !garde(courante.cle)) suivante = ligneTache(tacheDepuis);
        if (!suivante) break;
        const d = Math.max(courante.debut + DUREE_LIGNE, suivante.arrivee);
        if (d > temps) break;
        if (j < file.length) { if (j > 0) file.unshift(file.splice(j, 1)[0]); }   // la ligne qui passe devant « lire », retenu
        else file.unshift(suivante);
        courante.fin = d;
        if (file[0].voix === 'conseil') courante.remplace = true;
        else if (courante.cle !== 'tache' && !file.some(l => l.voix === 'conseil')) file.push({ cle: courante.cle, voix: 'conseil', texte: courante.texte, arrivee: d, reprise: true, ...(courante.carnet ? { carnet: true } : {}) });
      }
      const debut = courante ? courante.fin : -Infinity;
      courante = null;
      // la ligne libre et rien de montrable dans la file : le défaut « tache »
      let j = 0;
      while (j < file.length && retenue(file[j])) j++;
      if (j === file.length && tacheDefaut()) file.unshift(ligneTache(Math.max(debut, tacheDepuis)));
      else if (j > 0 && j < file.length) file.unshift(file.splice(j, 1)[0]);
      if (file.length === 0 || retenue(file[0])) break;
      const l = file.shift(), d = Math.max(debut, l.arrivee);
      if (d > temps) { file.unshift(l); break; }
      const fin = l.voix === 'conseil' && !CONSEILS_DATES.includes(l.cle) ? Infinity : d + DUREE_LIGNE;
      const reprise = l.reprise || (l.cle === 'tache' && tacheSortie);
      courante = { cle: l.cle, voix: l.voix, texte: l.texte, debut: d, fin, ...(l.puce ? { puce: l.puce } : {}), ...(reprise ? { reprise: true } : {}), ...(l.carnet ? { carnet: true } : {}) };
      if (l.cle === 'tache') tacheSortie = true;
      historique.push(courante);
      // un conseil sorti est retenu, sauf « tenu » (il peut revenir) et « tache » (retenu à son geste seulement)
      if (courante.voix === 'conseil' && courante.cle !== 'tenu' && courante.cle !== 'tache') retenir(courante.cle);
    }
    return courante;
  }

  // Les deux gestes (point 3 du second contrôle), lus sur la trame : gisements révélés (champ 7), taches (champ 8),
  // épingles (champ 9) et cibles en attente des jetons (champ 10).
  function gestes(vue, temps) {
    const G = vue.gisements, A = vue.taches, E = vue.epingles, J = vue.jetons, W = vue.W;
    // une épingle ou une attente vers une tache (dans son disque, hors d'un flocon révélé) : le geste est fait
    let versTache = false;
    for (let r = 0; r < EP_LIGNES && !versTache; r++) {
      const b = r * EP_LARGEUR;
      if (E[b + EP_NUMERO] === VIDE) continue;
      const i = E[b + EP_Y] * W + E[b + EP_X];
      versTache = tacheDe(vue, i) >= 0 && gisementDe(vue, i) < 0;
    }
    for (let j = 0; j < JE_LIGNES && !versTache; j++) {
      const b = JE_PREMIER + j * JE_LARGEUR, x = J[b + JE_X], y = J[b + JE_Y];
      if (x < 0) continue;
      const i = y * W + x;
      versTache = tacheDe(vue, i) >= 0 && gisementDe(vue, i) < 0;
    }
    let tache = false;
    for (let r = 0; r < TA_LIGNES && !tache; r++) tache = A[r * TA_LARGEUR + TA_NUMERO] >= 0;
    tacheExiste = tache;
    if (versTache) effacer('tache', temps);
    else {
      let libre = false;
      for (let r = 0; r < GI_LIGNES && !libre; r++) {
        const b = r * GI_LARGEUR;
        if (G[b + GI_NUMERO] < 0) continue;
        libre = G[b + GI_RESTE] > 0 && tenuDe(G[b + GI_TENU_RAYON]) === 0;
      }
      const avant = tacheCondition;
      tacheCondition = !libre && tache;
      if (tacheCondition && !avant) tacheDepuis = temps;
    }
    // les Appels de cette trame (point 1 du troisième contrôle) : les cibles en attente nouvelles, les épingles nouvelles
    // (un numéro plus grand que tous ceux déjà comptés), vues sur la trame ou atteintes dès la pose (intentionAtteinte,
    // a3 : la cible) ; une épingle posée sur une cible qui attendait à la trame précédente est cet Appel-là, déjà compté
    const seuil = numeroVu;
    let tenus = 0, ailleurs = 0;
    const compter = i => { const g = gisementDe(vue, i); if (g >= 0 && tenuDe(G[g * GI_LARGEUR + GI_TENU_RAYON]) === 1) tenus++; else ailleurs++; };
    const attendait = i => { for (let j = 0; j < JE_LIGNES; j++) if (attentesAvant[j] === i) return true; return false; };
    const V = vue.evenements;
    for (let r = 0; r < EV_LIGNES; r++) {
      const b = r * EV_LARGEUR;
      if (V[b + EV_TYPE] !== EVENEMENTS.intentionAtteinte || V[b + EV_A2] !== JOUEUR || V[b + EV_A1] <= seuil) continue;
      numeroVu = Math.max(numeroVu, V[b + EV_A1]);
      if (!attendait(V[b + EV_A3])) compter(V[b + EV_A3]);
    }
    for (let r = 0; r < EP_LIGNES; r++) {
      const b = r * EP_LARGEUR, n = E[b + EP_NUMERO];
      if (n === VIDE || n <= seuil) continue;
      numeroVu = Math.max(numeroVu, n);
      const i = E[b + EP_Y] * W + E[b + EP_X];
      if (!attendait(i)) compter(i);
    }
    for (let j = 0; j < JE_LIGNES; j++) {
      const b = JE_PREMIER + j * JE_LARGEUR, x = J[b + JE_X], i = x < 0 ? -1 : J[b + JE_Y] * W + x;
      if (i >= 0 && i !== attentesAvant[j]) compter(i);
      attentesAvant[j] = i;
    }
    // le conseil entre au deuxième Appel sur un flocon tenu en moins de 60 s ; il s'efface au premier Appel ailleurs posé
    // après la trame où il est entré, ou après 20 s sans nouvel Appel sur un flocon tenu
    for (let k = 0; k < tenus; k++) {
      if (vue.tic - dernierTenu < FENETRE_TENU && tenuDepuis < 0) { tenuDepuis = vue.tic; mettre('tenu', 'conseil', temps); }
      dernierTenu = vue.tic;
    }
    if (tenuDepuis >= 0 && ((ailleurs > 0 && vue.tic > tenuDepuis) || vue.tic - dernierTenu >= SILENCE_TENU)) { effacer('tenu', temps); tenuDepuis = -1; }
  }

  return {
    /** [Commencer] : le premier conseil, tant qu'aucun Appel n'est posé. */
    commencer(temps) { if (!appelPose) mettre('appel', 'conseil', temps); avancer(temps); },

    /** Une trame prise : ses événements, puis les conseils qu'elle déclenche ou efface. */
    trame(vue, temps, ecran = {}) {
      retarder(temps);
      const E = vue.evenements;
      for (let r = 0; r < EV_LIGNES; r++) {
        const b = r * EV_LARGEUR, type = E[b + EV_TYPE], a1 = E[b + EV_A1], a2 = E[b + EV_A2], a3 = E[b + EV_A3];
        if (type === 0 || duSecondCoeur(vue, type, a1)) continue;
        if (type === EVENEMENTS.gisementRevele && a2 === JOUEUR && vue.tic > 0) mettre('gisementRevele', 'aparte', temps);
        else if (type === EVENEMENTS.coeurRepu && a3 === JOUEUR) mettre('coeurRepu', 'aparte', temps);
        // (décision 155 c) la cible −1 : ce cœur ne marche pas seul, « Le centre se met en marche » serait faux (ressenti.js dit la cause)
        else if (type === EVENEMENTS.coeurAffame && a3 === JOUEUR && a2 >= 0) mettre('coeurAffame', 'aparte', temps);
        else if (type === EVENEMENTS.premierTronc) {
          mettre('premierTronc', 'aparte', temps, { identite: a1, cellule: a2 });
          if (!(ecran.ouverturesFlux > 0)) mettre('lentille', 'conseil', temps);
        } else if (type === EVENEMENTS.intentionAtteinte && a2 === JOUEUR) mettre('atteint', 'conseil', temps);
        else if (type === EVENEMENTS.lieuGagne) { mettre('lieuGagne', 'aparte', temps); finale ??= 'lieuGagne'; }
        else if (type === EVENEMENTS.lieuPerdu) { const cle = a1 === CAUSES_PERTE.finDatee ? 'finDatee' : 'inerte'; mettre(cle, 'aparte', temps); finale ??= cle; }
      }
      const jetons = jetonsVus(vue);
      if (jetons.pris > 0 && !appelPose) { appelPose = true; effacer('appel', temps); }
      if (jetons.pris >= 2) mettre('deuxJetons', 'conseil', temps);
      if (ecran.levees > 0 || ecran.remplacements > 0) effacer('deuxJetons', temps);
      if (ecran.lectures > 0) effacer('lire', temps);
      else if (vue.tic >= LECTURE_ATTENDUE) mettre('lire', 'conseil', temps);
      if (ecran.ouverturesFlux > 0) effacer('lentille', temps);
      gestes(vue, temps);
      avancer(temps);
    },

    /** La ligne affichée à l'instant donné (null : aucune). */
    avancer,
    /**
     * (Décision 94 f du J3, lot I2b) Un événement d'interface, qui ne vient pas de la trame (`{ type, raison }`, publié par
     * le portail du fil, portail.js) : `filIndisponible` entre dans la file une fois par partie, en ligne à durée fixe
     * (voix « aparté », texte de LIGNES_PAGE). Rend vrai si l'événement est connu du carnet.
     */
    evenement(e, temps) {
      if (!e || e.type !== 'filIndisponible') return false;
      mettre('filIndisponible', 'aparte', temps);
      return true;
    },
    /**
     * La ligne affichée : `{ cle, voix: 'aparte' | 'conseil', texte, debut, fin, puce?, reprise?, carnet? }` (puce : celle
     * du premier Tronc ; fin vaut Infinity pour un conseil qui attend son événement ; reprise : un conseil revenu après un
     * aparté ; carnet : un conseil dit dans la voix du carnet, CONSEILS_CARNET). Dans l'historique, une ligne finie peut porter `efface` (son événement) ou `remplace` (le conseil suivant).
     */
    ligne: () => courante,
    /** Les lignes sorties, dans l'ordre, avec leur début et leur fin. */
    historique: () => historique.slice(),
    /** L'instant (secondes) où le geste de « tache » a été fait (un Appel a visé une tache), ou null. */
    gesteTache: () => tacheGeste,
    /** L'aparté de l'issue, quand la partie est finie (la carte de fin suit) : `{ cle, texte }`, ou null. */
    fin: () => (finale ? { cle: finale, texte: APARTES[finale] } : null),
  };
}

// ---------------------------------------------------------------- le carnet de l'acte I (cahier du jalon 2, § 4.7)

const E = EVENEMENTS;
// `sauf(vue)` : l'événement ne la déclenche pas quand la trame dit cela
const evenement = (type, si = () => true, sauf = () => false) => Object.freeze({ evenement: type, si, sauf });
const etatVu = si => Object.freeze({ etat: si });
/**
 * Les ancrages des lignes de l'acte I (LIGNES_ACTE_I d'acte1.js), par identifiant : `{ evenement, si(a1, a2, a3, ctx) }`
 * (un événement du champ 17 de cette trame), `{ etat(vue, ctx) }` (une condition lue dans la trame), ou `{ debut: true }`
 * (la première trame du lieu). ctx : `{ notions }` (les notions ouvertes, controle.etat()). Les ancrages marqués **Choix**
 * ne sont pas écrits par le cahier : « sur toi » (le télégraphe d'une Morsure), la Veine en déclin (un Tronc en sursis
 * au champ 15), la fin de la première lampe (son annonce finie au champ 26).
 */
export const ANCRAGES_ACTE_I = Object.freeze({
  // (lot U1b, U1-6 ; décision 125 c) le conseil du tic 0 du Détour, à la première trame du lieu
  'detour.debut': Object.freeze({ debut: true }),
  'detour.annonce.aparte': evenement(E.annonce, a1 => a1 === GENRES_ANNONCE.prelevement),
  'detour.annonce.conseil': evenement(E.annonce, a1 => a1 === GENRES_ANNONCE.prelevement),
  'detour.affame': evenement(E.coeurAffame),
  'detour.repu': evenement(E.coeurRepu, (a1, a2, a3, ctx) => ctx.notions.includes('poussee')),
  'detour.anneau.aparte': evenement(E.structure, (a1, a2, a3) => a1 === GENRES.premier && (a3 & 15) === TYPES_STRUCTURE.boucle && a3 >> 4 === 1),
  'detour.boucle.conseil': evenement(E.structure, (a1, a2, a3) => a1 === GENRES.premier && (a3 & 15) === TYPES_STRUCTURE.boucle),
  'detour.fourche': evenement(E.structure, (a1, a2, a3) => a1 === GENRES.premier && (a3 & 15) === TYPES_STRUCTURE.fourche),
  'detour.intervention': evenement(E.intervention, a1 => a1 === GENRES_ANNONCE.prelevement),
  // **Choix** : la Veine en déclin, un Tronc du joueur en sursis (champ 15, bit 0 de l'état ; la puce de J2-58 la nomme)
  'detour.declin': etatVu(vue => {
    const S = vue.structures;
    for (let r = 0; r < ST_LIGNES; r++) {
      const b = r * ST_LARGEUR;
      if (S[b + ST_NUMERO] !== VIDE && (S[b + ST_TYPE] & 15) === TYPES_STRUCTURE.tronc && sursisDe(S[b + ST_ETAT]) === 1) return true;
    }
    return false;
  }),
  // (226 c) le flocon riche depuis la première coupe (suivreFlocon) : resté relié, relié à temps, ou plus relié à la fin
  'detour.gagne': evenement(E.lieuGagne, (a1, a2, a3, ctx) => !ctx.flocon.lache),
  'detour.gagne.relie': evenement(E.lieuGagne, (a1, a2, a3, ctx) => ctx.flocon.lache && !ctx.flocon.perdu),
  'detour.gagne.perdu': evenement(E.lieuGagne, (a1, a2, a3, ctx) => ctx.flocon.perdu),
  'detour.perdu': evenement(E.lieuPerdu),
  'contact.debut': Object.freeze({ debut: true }),
  'contact.noue.aparte': evenement(E.contactNoue),
  'contact.noue.conseil': evenement(E.contactNoue),
  // **Choix** : « sur toi », le télégraphe d'une Morsure d'une rivale
  'contact.telegraphe': evenement(E.telegraphe, (a1, a2) => a1 !== JOUEUR && a2 === GENRES_INTENTION.morsure),
  'contact.pont': etatVu((vue, ctx) => {
    const A = structuresAutres(vue, ctx.autres);
    for (let k = 0; k < A.n; k++) {
      const l = A.lignes[k];
      if (l.t === TYPES_STRUCTURE.pont && l.x >= 0 && l.y >= 0 && l.x < vue.W && l.y < vue.H && vue.territoire[l.y * vue.W + l.x] === JOUEUR) return true;
    }
    return false;
  }),
  'contact.entaille': evenement(E.entaille, a1 => a1 !== JOUEUR),
  // (décision 162 g) la première faim d'Azur (champ 51)
  'contact.faim': etatVu(vue => vue.vivres !== undefined && vue.vivres[VI_FAIM] === 1),
  // (décision 163 h) le premier flocon qui la nourrit après le sien (vivres-azur.js : une trame seule ne le dit pas)
  'contact.flocon': etatVu((vue, ctx) => { suivreVivres(vue, ctx.vivres); return ctx.vivres.autre; }),
  'contact.merci': evenement(E.coeurAMerci, (a1, a2, a3) => a3 === JOUEUR),
  'contact.devore': evenement(E.devore, (a1, a2) => a2 === JOUEUR),
  'contact.epargne': evenement(E.epargne, (a1, a2) => a2 === JOUEUR),
  'contact.perdu': evenement(E.lieuPerdu),
  'lampe.debut': Object.freeze({ debut: true }),
  'lampe.annonce.aparte': evenement(E.annonce, a1 => a1 === GENRES_ANNONCE.lampe),
  'lampe.annonce.conseil': evenement(E.annonce, a1 => a1 === GENRES_ANNONCE.lampe),
  'lampe.intervention': evenement(E.intervention, a1 => a1 === GENRES_ANNONCE.lampe),
  // **Choix** : la fin de la première lampe, son annonce finie (champ 26, état 2)
  'lampe.finLampe': etatVu((vue, ctx) => {
    const O = observateurDe(vue, ctx.observateur);
    for (let k = 0; k < O.n; k++) if (O.annonces[k].genre === GENRES_ANNONCE.lampe && O.annonces[k].etat === 2) return true;
    return false;
  }),
  'lampe.gagne': evenement(E.lieuGagne),
  'lampe.perdu': evenement(E.lieuPerdu),
});

/**
 * Les grandeurs des conseils lues dans la trame par défaut : scalpel, le temps qui reste au prélèvement annoncé (lot U1b) ; morsure, celui
 * qui reste à la Morsure annoncée d'une rivale (décision 168 a) ; coups, les
 * prélèvements passés (OB_ETAPE du champ 14 ; décision 155 g) ; e2, l'écart des veines du Franc au Calme (aperçus du champ
 * 29, celui que le panneau Pouls affiche au Calme ; **proposé au directeur**) ; r80 et r60 (le fantôme de rendre) ne sont
 * pas dans la trame : null, et le conseil qui les montre attend que la page les passe (`grandeurs`) ; la page les prend
 * de jeu/partie.js, grandeursRetracter (décision 57, proposition B).
 */
export function grandeursTrame(vue) {
  const T = vue.tableauBord, e2 = T[TB_APERCU_CRAN + 1] - T[TB_APERCU_CRAN];
  return { r80: null, r60: null, e2: Number.isFinite(e2) ? e2 : null, scalpel: resteScalpel(vue), morsure: resteMorsure(vue), coups: coupsPasses(vue), faim: coeurAFaim(vue) };
}
// (décision 164 d) `faim` : 1 si le cœur de départ a faim aux nombres que l'écran montre (aFaim, 163 k), 0 sinon ; null sans cœur
const coeurAFaim = vue => (vue.coeurs === undefined || vue.coeurs[CO_X] === VIDE ? null : aFaim(vue.coeurs[CO_TRESOR], vue.bilan[BI_SURPLUS]) ? 1 : 0);
function coupsPasses(vue) { const k = vue.objectif !== undefined ? vue.objectif[OB_ETAPE] | 0 : -1; return k >= 1 ? k : null; }
// (Lot U1b, U1-6) La grandeur `scalpel` : le temps (tics) qui reste au premier prélèvement annoncé et pas encore fini du
// champ 26, lu par resteMenace comme le panneau Menace et la toile (une seule heure à l'écran) ; null sans annonce. La
// ligne est écrite une fois, à l'instant où elle entre dans la file (Choix : le texte ne suit pas le décompte pendant
// ses 6 s ; rapport du lot u1b).
const travailScalpel = {};
// (Décision 168 a) La grandeur `morsure` : le temps (tics) qui reste à la première Morsure qu'une rivale annonce là où le joueur voit
// (champ 24, IA_T_EFFET), celui que dit l'étiquette de son épingle ; null sans annonce.
function resteMorsure(vue) {
  const I = vue.intentionsAutres;
  let reste = null;
  if (I !== undefined) for (let b = 0; b < IA_LIGNES * IA_LARGEUR; b += IA_LARGEUR) {
    if (I[b] === VIDE || I[b + IA_GENRE] !== GENRES_INTENTION.morsure || I[b + IA_T_EFFET] <= vue.tic) continue;
    const t = I[b + IA_T_EFFET] - vue.tic; if (reste === null || t < reste) reste = t;
  }
  return reste;
}
function resteScalpel(vue) {
  if (!vue.annonces || !vue.observateur) return null;
  const o = observateurDe(vue, travailScalpel);
  for (let k = 0; k < o.n; k++) {
    const a = o.annonces[k];
    if (a.genre === GENRES_ANNONCE.prelevement && a.etat !== 2) return resteMenace(a, vue.tic);
  }
  return null;
}

/**
 * Le carnet d'un lieu de l'acte I (§ 4.7) : chaque aparté et chaque conseil de LIGNES_ACTE_I de ce lieu sort une fois, au
 * premier de ses événements (ANCRAGES_ACTE_I) ; une ligne qui nomme une structure attend sa puce (l'événement structure,
 * genre premier, de ce type ; ou une puce du champ 32 pour la structure d'une rivale) ; une ligne qui montre une grandeur
 * attend qu'elle soit lue (`grandeurs(vue)` : grandeursTrame par défaut). Les lignes passent une à la fois, DUREE_LIGNE
 * secondes chacune, dans l'ordre où elles sont prêtes. `trame(vue, temps, { notions })` à chaque trame prise ;
 * `avancer(temps)` à chaque image ; `ligne()` : `{ id, voix, texte, debut }` ou null ; `historique` : les lignes sorties.
 */
export function creerCarnetActe1({ lieu, grandeurs = grandeursTrame } = {}) {
  return carnetDeLignes(LIGNES_ACTE_I.filter(l => l.lieu === lieu), ANCRAGES_ACTE_I, grandeurs);
}

// (Lot U1b, U1-6 ; décision 168 a ; décision 260 a, 6) Une ligne qui montre une grandeur la suit tant qu'elle est à l'écran : relue à chaque trame, récrite quand son texte change. Le banc montrait
// « Dans 3:00 » quand le panneau Menace disait 2:52. Forme d'avant : le temps du scalpel et celui de la Morsure seulement ; l'écart d'Entretien et les coups passés gardaient leur premier nombre.
// `morsure` : tombée, partie ou parée, elle n'a plus de délai, et la ligne montrée le dit (0). Une autre grandeur qui n'est plus lue : la phrase n'est plus vraie, elle s'en va.
const lue = (l, g) => l.grandeurs.every(n => g !== null && Number.isFinite(g[n]));
const SANS_DELAI = Object.freeze({ morsure: 0 });
const ecrite = (l, g) => texteLigne(l, g !== null && l.grandeurs.includes('morsure') && !Number.isFinite(g.morsure) ? { ...g, ...SANS_DELAI } : g);
const suivie = l => typeof l.texte === 'function';
/** Les lignes qui disent un instant, et non une règle : les apartés, et ces conseils. Passé PERIME, elles se taisent, et leur prochain événement pourra les redire. */
const INSTANTS = Object.freeze(['contact.entaille', 'contact.telegraphe']);
const instant = l => l.voix === 'aparte' || INSTANTS.includes(l.id);

// (Lot I5-dédale) Le corps du carnet d'un lieu, commun aux deux actes : les lignes du lieu, leurs ancrages, la lecture des
// grandeurs ; `pages` (facultatif) : les ancrages des pages du carnet par jour (ANCRAGES_PAGES_ACTE_II), dont le premier
// événement ouvre la page (`page()`).
function carnetDeLignes(lignes, ancrages, grandeurs, pages = {}, tantQue = TANT_QUE) {
  const declenchees = new Set(), attente = [], file = [], historique = [];
  let pageOuverte = null;
  const puces = new Set(), ctx = { notions: [], autres: { n: 0, lignes: [] }, observateur: {}, vivres: creerSuiviVivres(), flocon: { lache: false, perdu: false } };
  // décision 68 (a) du J3 : les successions du joueur lues dans la trame (coeurSuccede, code 59 : a1 cœur, a2 cellule, a3
  // organisme) ; leur ligne vient de ressenti.js, à chacune (S1-1d ; avant, `<lieu>.succession` à la première, décision 74 b)
  const successions = [];
  let premiere = true, courante = null;
  // (lot U1b, U1-6) la ligne affichée : sa définition, le tic de son événement ; son texte est relu à chaque trame, réécrit seulement quand il change
  let couranteDef = null, couranteNe = 0, derniereVue = null, duree = DUREE_LIGNE;
  // le texte d'une ligne vivante relu dans la dernière trame lue (à sa sortie, même entre deux trames, et à chaque trame)
  function relire() {
    if (courante === null || derniereVue === null || !suivie(couranteDef)) return;
    const g = grandeurs(derniereVue);
    if (!lue(couranteDef, g) && !couranteDef.grandeurs.includes('morsure')) { courante = null; return; }
    const texte = ecrite(couranteDef, g); if (texte !== courante.texte) courante.texte = texte;
  }
  const prete = (l, g) => l.structures.every(t => puces.has(t)) && lue(l, g);
  // (260 a, 6) celle qui attendait se relit avant de sortir : trop vieille, ou sa grandeur plus lue, elle ne sort pas, et son prochain événement pourra la redire
  const perimee = (l, ne) => derniereVue !== null && instant(l) && derniereVue.tic - ne > PERIME;
  const sort = l => !perimee(l.def, l.ne) && (derniereVue === null || l.def.grandeurs.length === 0 || lue(l.def, grandeurs(derniereVue)));
  function montrer(temps) {
    while (courante === null && file.length > 0) {
      const l = file.shift(); if (!sort(l)) { declenchees.delete(l.id); continue; }
      courante = { id: l.id, voix: l.voix, texte: l.texte, debut: temps };
      duree = ancrages[l.id]?.debut === true ? dureeOuverture(l.texte) : DUREE_LIGNE;
      couranteDef = l.def; couranteNe = l.ne;
      relire();
      if (courante !== null) historique.push(courante);
    }
  }
  // (260 a, 6) la ligne revient après une bulle, une feuille ou une annonce : la même règle
  function reprendre(temps) { if (courante !== null && perimee(couranteDef, couranteNe)) { declenchees.delete(courante.id); courante = null; montrer(temps); } }
  function avancer(temps) {
    while (courante !== null && temps >= courante.debut + duree) {
      const fin = courante.debut + duree;
      courante = null;
      montrer(fin);
    }
    montrer(temps);
    return courante;
  }
  // (décision 242 c) ce que la trame ne dit plus vrai se tait (TANT_QUE) : la ligne montrée s'en va, celle qui attend ne sort pas, et son prochain événement pourra la redire
  const muette = (l, vue) => tantQue[l.id] !== undefined && !tantQue[l.id](vue, ctx);
  function taire(vue, temps) {
    if (courante !== null && muette(couranteDef, vue)) courante = null;
    for (let k = attente.length - 1; k >= 0; k--) if (muette(attente[k], vue)) { declenchees.delete(attente[k].id); attente.splice(k, 1); }
    for (let k = file.length - 1; k >= 0; k--) if (muette(file[k].def, vue)) { declenchees.delete(file[k].id); file.splice(k, 1); }
    montrer(temps);
  }
  function trame(vue, temps, ecran = {}) {
    derniereVue = vue;
    avancer(temps);
    ctx.notions = Array.isArray(ecran?.notions) ? ecran.notions : [];
    taire(vue, temps);
    suivreFlocon(vue, premiere, ctx.flocon);
    const V = vue.evenements;
    // les puces : les premières apparitions du joueur (événement structure), les structures des rivales (champ 32)
    for (let r = 0; r < EV_LIGNES; r++) {
      const b = r * EV_LARGEUR;
      if (V[b + EV_TYPE] === E.structure && V[b + EV_A1] === GENRES.premier) puces.add(V[b + EV_A3] & 15);
      else if (V[b + EV_TYPE] === E.coeurSuccede && V[b + EV_A3] === JOUEUR) successions.push({ coeur: V[b + EV_A1], cellule: V[b + EV_A2], temps });
    }
    const A = structuresAutres(vue, ctx.autres);
    for (let k = 0; k < A.n; k++) puces.add(A.lignes[k].t);
    for (const l of lignes) {
      if (declenchees.has(l.id)) continue;
      const a = ancrages[l.id];
      let vu = false;
      if (a.debut) vu = premiere;
      else if (a.etat) vu = a.etat(vue, ctx);
      else for (let r = 0; r < EV_LIGNES && !vu; r++) {
        const b = r * EV_LARGEUR;
        vu = V[b + EV_TYPE] === a.evenement && !duSecondCoeur(vue, V[b + EV_TYPE], V[b + EV_A1]) && a.si(V[b + EV_A1], V[b + EV_A2], V[b + EV_A3], ctx) && a.sauf?.(vue) !== true;
      }
      if (vu) { declenchees.add(l.id); attente.push(l); }
    }
    if (pageOuverte === null) {
      for (const [jour, a] of Object.entries(pages)) {
        for (let r = 0; r < EV_LIGNES && pageOuverte === null; r++) {
          const b = r * EV_LARGEUR;
          if (V[b + EV_TYPE] === a.evenement && a.si(V[b + EV_A1], V[b + EV_A2], V[b + EV_A3], ctx)) pageOuverte = Object.freeze({ jour: Number(jour), temps });
        }
        if (pageOuverte !== null) break;
      }
    }
    premiere = false;
    const g = attente.length > 0 ? grandeurs(vue) : null;
    for (let k = 0; k < attente.length;) {
      const l = attente[k];
      if (!prete(l, g)) { k++; continue; }
      attente.splice(k, 1);
      file.push({ id: l.id, voix: l.voix, texte: texteLigne(l, g), def: l, ne: vue.tic });
    }
    montrer(temps);
    // (lot U1b, U1-6) la ligne qui montre le temps du scalpel le suit tant qu'elle est à l'écran (le panneau Menace et elle
    // disent la même heure) ; (260 a, 6) l'annonce finie, elle s'en va. Forme d'avant : elle gardait son dernier texte
    relire(); montrer(temps);
  }
  return {
    trame, avancer, reprendre,
    /** La ligne affichée : `{ id, voix: 'aparte' | 'conseil', texte, debut }`, ou null. */
    ligne: () => courante,
    /** Les lignes sorties, dans l'ordre, avec leur début. */
    get historique() { return historique.slice(); },
    /** Les lignes dont l'événement est venu et qui attendent une puce ou une grandeur. */
    attente: () => attente.map(l => l.id),
    /** Les successions d'un cœur provisoire du joueur lues (coeurSuccede, décision 68 a du J3) : [{ coeur, cellule, temps }]. */
    successions: () => successions.map(s => ({ ...s })),
    /** (Lot I5-dédale) La page du carnet ouverte par son événement : `{ jour, temps }`, ou null (aucune, ou pas encore). */
    page: () => (pageOuverte === null ? null : { ...pageOuverte }),
    /**
     * (Lot L2-5, après contre-épreuve : m3 de contre-l2-5.md) La même page, sans copie : l'objet figé lui-même, le même à
     * chaque appel, ou null. Pour l'appel de chaque image (principal.js → ecranJ2.carnet), qui n'alloue rien (J1-21).
     */
    pageVue: () => pageOuverte,
  };
}

// ---------------------------------------------------------------- le carnet de l'acte II (lot I5-dédale ; partie 5 § 4)

/**
 * Les gisements du Dédale qui se lisent comme des culs-de-sac (décision 115 c, § 0.22) : b1 et b2, numéros 1 et 2 de
 * dedale.json ; un événement gisementAtteint porte ce numéro en a1 (le joueur en a2).
 */
export const CULS_DE_SAC_DEDALE = Object.freeze([1, 2]);
const culDeSac = (a1, a2) => a2 === JOUEUR && CULS_DE_SAC_DEDALE.includes(a1);
/**
 * (Lot L2-5, décision 119 b) Les cartes d'un siteMur : a2 = c1 + 8·c2 + 64·c3 (0 : pas de carte), chaque code une
 * vocation de VOCATIONS_SITE ; rend leurs noms, qui sont ceux de leurs notions.
 */
const NOMS_VOCATIONS = Object.freeze(Object.fromEntries(Object.entries(VOCATIONS_SITE).map(([n, c]) => [c, n])));
export const cartesSiteMur = a2 => [a2 & 7, (a2 >> 3) & 7, (a2 >> 6) & 7].filter(c => c > 0).map(c => NOMS_VOCATIONS[c]).filter(Boolean);
/** Le site mûr compte pour le carnet s'il est du joueur et qu'au moins une de ses cartes a sa notion ouverte (119 b). */
const siteMurOuvert = (a1, a2, a3, ctx) => a3 === JOUEUR && cartesSiteMur(a2).some(n => (ctx?.notions ?? []).includes(n));
/**
 * (Lot I5-carmin) Les colonies de Carmin : C1 et C2, gisements 7 et 8 de carmin.json (partie 4 § 3.1) ; un événement
 * gisementAtteint porte ce numéro en a1, l'organisme en a2.
 */
export const COLONIES_CARMIN = Object.freeze([7, 8]);
const coloniePrise = (a1, a2) => a2 === JOUEUR && COLONIES_CARMIN.includes(a1);
/** Le site mûr du joueur offre la Citerne (une de ses cartes) et la notion citerne est ouverte. */
const citerneOfferte = (a1, a2, a3, ctx) => a3 === JOUEUR && cartesSiteMur(a2).includes('citerne') && (ctx?.notions ?? []).includes('citerne');
/**
 * Les ancrages des lignes de l'acte II (LIGNES_ACTE_II d'acte2.js), de la forme d'ANCRAGES_ACTE_I. Le dédale (§ 4.4 :
 * « premier déplacement du cœur » ; les autres sont des **Choix** d'I5-dédale, mesurés sur les parties du Scripté) :
 *   debut         la première trame du lieu
 *   faim          la troisième faim de suite d'un cœur du joueur (coeurAffame ; décision 191 a : avant, son premier pas de faim, coeurDeplace)
 *   marche        le premier déplacement commandé (coeurDeplace, cause commande)
 *   culDeSac      le premier gisement b1 ou b2 atteint par le joueur (115 c)
 *   rendu         la première rétractation du joueur (retracte, a1 l'organisme)
 *   siteMur       le premier site mûr du joueur (siteMur : a1 le site, a2 les cartes, a3 l'organisme ; § 4.4, reprise
 *                 après la contre-épreuve, D1) dont une carte au moins a sa notion ouverte (lot L2-5, 119 b)
 *   gagne, perdu  lieuGagne, lieuPerdu
 */
export const ANCRAGES_ACTE_II = Object.freeze({
  'dedale.debut': Object.freeze({ debut: true }),
  // (lot T3-1, vu à 390) pas quand il a un ordre : « Il ne bouge que si tu le mènes » se lisait pendant qu'il marchait
  'dedale.faim': evenement(E.coeurAffame, (a1, a2, a3) => a3 === JOUEUR, vue => ordreDuCoeur(vue, 0) > 0),
  'dedale.marche': evenement(E.coeurDeplace, (a1, a2, a3) => a3 === CAUSES_DEPLACEMENT.commande),
  'dedale.culDeSac.aparte': evenement(E.gisementAtteint, culDeSac),
  'dedale.culDeSac.conseil': evenement(E.gisementAtteint, culDeSac),
  'dedale.rendu.aparte': evenement(E.retracte, a1 => a1 === JOUEUR),
  'dedale.rendu.conseil': evenement(E.retracte, a1 => a1 === JOUEUR),
  // (Lot L2-5, 119 b) forme d'avant : `evenement(E.siteMur, (a1, a2, a3) => a3 === JOUEUR)` ; le conseil nomme les
  // cartes, il attend qu'une d'elles soit ouverte.
  'dedale.siteMur': evenement(E.siteMur, siteMurOuvert),
  'dedale.gagne': evenement(E.lieuGagne),
  'dedale.perdu': evenement(E.lieuPerdu),
  // (Lot I5-carmin ; Choix, au directeur) Carmin : le départ ; la première colonie (C1 ou C2) atteinte par le joueur ; le
  // premier site mûr du joueur qui offre la Citerne, sa notion ouverte ; la première Citerne active du joueur ; le
  // premier raid annoncé ; la première colonie vidée ; la fin.
  'carmin.debut': Object.freeze({ debut: true }),
  'carmin.colonie.aparte': evenement(E.gisementAtteint, coloniePrise),
  'carmin.colonie.conseil': evenement(E.gisementAtteint, coloniePrise),
  'carmin.siteMur': evenement(E.siteMur, citerneOfferte),
  'carmin.citerne': evenement(E.organeActif, (a1, a2, a3) => a3 === JOUEUR && a2 === VOCATIONS_SITE.citerne),
  'carmin.raid.aparte': evenement(E.raidAnnonce),
  'carmin.raid.conseil': evenement(E.raidAnnonce),
  'carmin.lysat': evenement(E.lysat),
  'carmin.gagne': evenement(E.lieuGagne),
  'carmin.perdu': evenement(E.lieuPerdu),
});
// un de tes sites est encore mûr, et une de ses cartes est ouverte (`carte` : celle-là, sinon n'importe laquelle)
function siteAVouer(vue, ctx, carte) {
  const G = vue.sitesOrgane; if (G === undefined) return false;
  for (let b = 0; b < SG_LIGNES * SG_LARGEUR; b += SG_LARGEUR) {
    if (G[b + SG_ETAT] !== ETATS_SITE.mur) continue;
    for (let k = 0; k < 3; k++) { const n = NOMS_VOCATIONS[G[b + SG_CARTES + k]]; if (n !== undefined && (carte === null || n === carte) && ctx.notions.includes(n)) return true; }
  }
  return false;
}
// ton corps est encore sur un des culs-de-sac
function brasAuCulDeSac(vue) {
  const G = vue.gisements;
  for (let q = 0; q < GI_LIGNES * GI_LARGEUR; q += GI_LARGEUR) {
    if (!CULS_DE_SAC_DEDALE.includes(G[q + GI_NUMERO])) continue;
    const r = Math.ceil(rayonDe(G[q + GI_TENU_RAYON]));
    for (let y = G[q + GI_Y] - r; y <= G[q + GI_Y] + r; y++) for (let x = G[q + GI_X] - r; x <= G[q + GI_X] + r; x++) if (x >= 0 && y >= 0 && x < vue.W && y < vue.H && vue.proprio[y * vue.W + x] === JOUEUR) return true;
  }
  return false;
}
const coeurSansOrdre = vue => !(ordreDuCoeur(vue, 0) > 0);
/**
 * (Décision 242 c, lot T3-3) Un conseil déjà suivi se tait, et celui que le monde a démenti : `(vue, ctx)` dit si la ligne est encore vraie ; relu à chaque trame après son événement, qu'elle soit à l'écran ou
 * dans la file. Une ligne absente d'ici reste jusqu'au bout. Vu par un joueur neuf au dédale : « [Déplacer le cœur] » pendant que son cœur marchait, et « Un site de ton corps est mûr » après la mort du site.
 */
export const TANT_QUE = Object.freeze({
  'dedale.debut': coeurSansOrdre,
  'dedale.faim': coeurSansOrdre,
  'dedale.culDeSac.conseil': brasAuCulDeSac,
  'dedale.siteMur': (vue, ctx) => siteAVouer(vue, ctx, null),
  'carmin.siteMur': (vue, ctx) => siteAVouer(vue, ctx, 'citerne'),
  // (260 a, 6) « Azur a trouvé un autre flocon : attendre ne l'affamera pas », tant qu'un flocon la nourrit ; elle se disait jusqu'à une minute et demie après
  'contact.flocon': (vue, ctx) => { suivreVivres(vue, ctx.vivres); return ctx.vivres.montres !== 0; },
  // La lampe : « Curiosité 1 : ton corps suit l'odeur. À 2, il explore partout. », tant qu'elle est à 1 ; « Garde Faible : … », tant que tu ne l'as pas choisie
  'lampe.debut': vue => Math.round(vue.tableauBord[TB_CURIOSITE]) === 1,
  'lampe.finLampe': vue => Math.abs(vue.tableauBord[TB_PHI_COEUR] - RANGEES.garde[2]) > 1e-3,
});
/** Les ancrages des pages du carnet de l'acte II, par jour (Choix d'I5-dédale) : jour 13, un cul-de-sac atteint. */
export const ANCRAGES_PAGES_ACTE_II = Object.freeze({
  13: evenement(E.gisementAtteint, culDeSac),
});

/**
 * Le carnet d'un lieu de l'acte II : comme creerCarnetActe1, sur LIGNES_ACTE_II et ANCRAGES_ACTE_II ; `page()` dit la page
 * du jour du lieu ouverte par son événement (ANCRAGES_PAGES_ACTE_II), `{ jour, temps }` ou null.
 */
export function creerCarnetActe2({ lieu, grandeurs = grandeursTrame } = {}) {
  const jour = CAMPAGNE.find(c => c.lieu === lieu)?.jour;
  const pages = ANCRAGES_PAGES_ACTE_II[jour] ? { [jour]: ANCRAGES_PAGES_ACTE_II[jour] } : {};
  return carnetDeLignes(LIGNES_ACTE_II.filter(l => l.lieu === lieu), ANCRAGES_ACTE_II, grandeurs, pages);
}

// ---------------------------------------------------------------- les annonces du ressenti (sprint S1, lot S1-1d, § 3.3 point 6)

/**
 * Le carnet `c` (creerCarnet, creerCarnetActe1 ou creerCarnetActe2) avec les lignes que ressenti.js fait naître au tic d'un
 * événement (une rupture, une épingle usée, le relais du cœur) : `annoncer({ cle, texte }, temps)` prend la ligne tout de
 * suite, DUREE_LIGNE secondes, puis l'annonce suivante, puis la ligne d'avant reprend. Le temps que voit le carnet d'en
 * dessous s'arrête pendant une annonce : aucune de ses lignes ne perd ses secondes. (Un aparté : aucun conseil n'en meurt.)
 * (Décision 215 d) Une annonce qui porte `presse` n'attend pas la file : elle prend la ligne à l'instant, et l'annonce qu'elle coupe revient après elle, entière ; une autre qui presse et n'est vraie qu'un moment (`tient`) ne revient pas.
 * (Décision 199 a, 3) Une annonce qui porte `tient()` ne se montre, et ne reste, que tant qu'il dit vrai : la file la gardait jusqu'à deux pouls, et elle parlait d'un gain d'avant.
 * (T2b-2, décision 260 a, 6) Sans `tient`, elle dit un événement : passé PERIME tics, elle ne sort plus et ne revient pas. `relire()` rend son texte de maintenant, à sa sortie et à chaque trame tant qu'elle est
 * à l'écran : un nombre écrit n'a jamais plus d'un tic de retard. `grave` : ce qui arrive à ton cœur passe devant les autres phrases qui attendent. Forme d'avant : chacune attendait son tour, sans limite, avec
 * le texte de sa naissance.
 */
export function avecAnnonces(c) {
  const file = [];
  let tic = null, neuve = false;   // le tic de la dernière trame lue ; une trame lue dont la ligne n'a pas encore été relue
  const perimee = a => a.tient === undefined && tic !== null && a.tic !== undefined && tic - a.tic > PERIME;
  function relire() { neuve = false; const lire = courante?.source.relire; if (lire !== undefined) { const texte = lire(); if (typeof texte === 'string' && texte !== courante.texte) courante.texte = texte; } }
  const TOUJOURS = () => true;
  let courante = null, avance = 0;   // avance : les secondes prises par les annonces, ôtées au temps du carnet
  // le temps du carnet d'en dessous à l'instant t (figé au début de l'annonce affichée)
  const dessous = t => (courante === null ? t : Math.min(t, courante.debut)) - avance;
  function passer(t) {
    while (courante !== null && (t >= courante.fin || !courante.tient())) finir(Math.min(t, courante.fin));
    c.avancer(dessous(t));
    return courante ?? c.ligne();
  }
  // la ligne montrée s'arrête à l'instant `fin` ; la suivante, ou la ligne d'avant, qui revient
  function finir(fin) { avance += fin - courante.debut; courante = null; montrer(fin); if (courante === null) c.reprendre?.(dessous(fin)); }
  function avancer(t) { passer(t); if (neuve) relire(); return courante ?? c.ligne(); }
  function montrer(t) {
    let a; do { a = file.shift(); if (a === undefined) return; } while (perimee(a) || a.tient?.() === false);
    courante = { source: a, cle: a.cle, id: a.cle, voix: 'aparte', texte: a.texte, debut: t, fin: t + DUREE_LIGNE, annonce: true, presse: a.presse === true, tient: a.tient ?? TOUJOURS };
    relire();
  }
  return Object.assign(Object.create(c), {
    commencer: t => (typeof c.commencer === 'function' ? c.commencer(dessous(t)) : undefined),
    trame(v, t, ...reste) { tic = v?.tic ?? null; passer(t); neuve = true; return c.trame(v, dessous(t), ...reste); },
    evenement: (e, t) => (typeof c.evenement === 'function' ? c.evenement(e, dessous(t)) : false),
    avancer,
    annoncer(a, t) {
      passer(t); if (courante !== null && courante.cle === a.cle && courante.texte === a.texte) return;
      if (tic !== null && a.tic === undefined) a.tic = tic;
      if (a.presse !== true) { const k = a.grave === true ? file.findIndex(o => o.grave !== true) : -1; if (k >= 0) file.splice(k, 0, a); else file.push(a); if (courante === null) montrer(t); return; }
      if (courante !== null) { avance += t - courante.debut; if (courante.source.presse !== true || courante.source.tient === undefined) file.unshift(courante.source); courante = null; }
      file.unshift(a); montrer(t);
    },
    /** (260 a, 6) La ligne revient après une bulle ou une feuille (ligne-bas.js) : ce qu'elle disait est-il encore de maintenant ? */
    reprendre(t) { if (courante === null) c.reprendre?.(dessous(t)); else if (perimee(courante.source)) finir(Math.min(t, courante.fin)); },
    ligne: () => courante ?? c.ligne(),
  });
}
