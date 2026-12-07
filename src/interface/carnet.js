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
//   tenu        une épingle reste plus de 20 s (EPINGLE_TENUE)      effacé quand elle n'y est plus (levée, remplacée ou
//               sur un flocon tenu                                 atteinte)
// Un conseil effacé avant de sortir quitte la file. Un conseil sorti ou effacé ne revient pas dans les parties suivantes :
// c'est une préférence locale (`memoire`, localStorage par défaut), lue et écrite sous try/catch.
//
// Le temps est en secondes, celui de l'écran : la page passe le sien, un rejeu passe tic / 10. À appeler une fois par
// trame prise : `trame(vue, temps, ecran)`, puis `avancer(temps)` à chaque image.
import {
  JOUEUR, EVENEMENTS, CAUSES_PERTE, EV_TYPE, EV_A1, EV_A2, EV_A3, EV_LARGEUR, EV_LIGNES, VIDE, GI_NUMERO, GI_RESTE,
  GI_TENU_RAYON, GI_LARGEUR, GI_LIGNES, TA_NUMERO, TA_LARGEUR, TA_LIGNES, EP_NUMERO, EP_X, EP_Y, EP_LARGEUR, EP_LIGNES,
  JE_PREMIER, JE_X, JE_Y, JE_LARGEUR, JE_LIGNES, tenuDe,
} from './lecteur-trame.js';
import { jetonsVus, gisementDe, tacheDe } from './vue-ecran.js';
import { APARTES, CONSEILS } from './textes/eveil.js';

/** La durée d'une ligne à l'écran, en secondes : celle d'un aparté, et le temps minimal d'un conseil avant qu'il cède. */
export const DUREE_LIGNE = 6;
/** Les conseils dont la colonne « Effacé » du § 5.3 est une durée (« Après 6 s ») : les autres restent jusqu'à leur événement. */
export const CONSEILS_DATES = Object.freeze(['atteint']);
/** Le conseil de lecture sort après 60 s de jeu sans lecture : 600 tics. */
export const LECTURE_ATTENDUE = 600;
/** Les conseils dits dans la voix du carnet (leur ligne porte `carnet: true`) : les deux gestes du second contrôle. */
export const CONSEILS_CARNET = Object.freeze(['tache', 'tenu']);
/** Le conseil « tenu » sort quand une épingle reste plus de 20 s de jeu sur un flocon tenu : plus de 200 tics. */
export const EPINGLE_TENUE = 200;
/** La clé de la préférence locale : la liste des conseils déjà donnés. */
export const CLE_CONSEILS = 'plasmode.v2.conseils';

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
  // le geste « tenu » : depuis quel tic chaque épingle (par numéro) est sur un flocon tenu, et celle qui l'a fait sortir
  const surTenu = new Map();
  let epingleTenue = VIDE;
  const connus = new Set();
  try { const v = JSON.parse(memoire.lire(CLE_CONSEILS) ?? '[]'); if (Array.isArray(v)) for (const c of v) if (typeof c === 'string') connus.add(c); } catch { /* illisible : aucun */ }
  const retenir = cle => {
    if (connus.has(cle)) return;
    connus.add(cle);
    try { memoire.ecrire(CLE_CONSEILS, JSON.stringify([...connus])); } catch { /* rien */ }
  };

  // Une ligne entre dans la file : une fois par clé et par partie ; un conseil déjà connu n'y entre pas.
  function mettre(cle, voix, temps, puce) {
    if (sortis.has(cle) || (voix === 'conseil' && connus.has(cle))) return;
    sortis.add(cle);
    // un conseil nouveau remplace celui qui attendait sa reprise
    if (voix === 'conseil') for (let k = file.length - 1; k >= 0; k--) if (file[k].reprise) file.splice(k, 1);
    file.push({ cle, voix, texte: voix === 'aparte' ? APARTES[cle] : CONSEILS[cle], arrivee: temps, ...(puce ? { puce } : {}),
      ...(CONSEILS_CARNET.includes(cle) ? { carnet: true } : {}) });
  }
  // Un conseil s'efface (§ 5.3, colonne « Effacé ») : il quitte la file s'il n'est pas sorti ou attend sa reprise ; s'il est
  // affiché, sa ligne s'arrête à cet instant (fin = temps, marquée `efface`) et la suivante de la file peut sortir. Il ne
  // reviendra plus.
  function effacer(cle, temps) {
    for (let k = file.length - 1; k >= 0; k--) if (file[k].cle === cle) file.splice(k, 1);   // sa sortie ou sa reprise
    if (courante && courante.cle === cle && temps < courante.fin) { courante.fin = Math.max(courante.debut, temps); courante.efface = true; }
    sortis.add(cle);
    retenir(cle);
  }

  function avancer(temps) {
    for (;;) {
      if (courante && temps < courante.fin) {
        // un conseil sans fin cède à la ligne suivante de la file, après ses 6 s : un conseil le remplace ; un aparté le
        // suspend, et il reprend après lui (en fin de file), sauf si un conseil y attend déjà
        if (courante.fin !== Infinity || file.length === 0) break;
        const d = Math.max(courante.debut + DUREE_LIGNE, file[0].arrivee);
        if (d > temps) break;
        courante.fin = d;
        if (file[0].voix === 'conseil') courante.remplace = true;
        else if (!file.some(l => l.voix === 'conseil')) file.push({ cle: courante.cle, voix: 'conseil', texte: courante.texte, arrivee: d, reprise: true, ...(courante.carnet ? { carnet: true } : {}) });
      }
      const debut = courante ? courante.fin : -Infinity;
      courante = null;
      if (file.length === 0) break;
      const l = file.shift(), d = Math.max(debut, l.arrivee);
      if (d > temps) { file.unshift(l); break; }
      const fin = l.voix === 'conseil' && !CONSEILS_DATES.includes(l.cle) ? Infinity : d + DUREE_LIGNE;
      courante = { cle: l.cle, voix: l.voix, texte: l.texte, debut: d, fin, ...(l.puce ? { puce: l.puce } : {}), ...(l.reprise ? { reprise: true } : {}), ...(l.carnet ? { carnet: true } : {}) };
      historique.push(courante);
      if (courante.voix === 'conseil') retenir(courante.cle);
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
    if (versTache) effacer('tache', temps);
    else {
      let libre = false, tache = false;
      for (let r = 0; r < GI_LIGNES && !libre; r++) {
        const b = r * GI_LARGEUR;
        if (G[b + GI_NUMERO] < 0) continue;
        libre = G[b + GI_RESTE] > 0 && tenuDe(G[b + GI_TENU_RAYON]) === 0;
      }
      for (let r = 0; r < TA_LIGNES && !tache; r++) tache = A[r * TA_LARGEUR + TA_NUMERO] >= 0;
      if (!libre && tache) mettre('tache', 'conseil', temps);
    }
    // les épingles sur un flocon tenu, et depuis quand (la première trame où elles y sont vues)
    let encore = false;
    for (const n of surTenu.keys()) surTenu.set(n, -1 - surTenu.get(n));   // marquées « pas revues »
    for (let r = 0; r < EP_LIGNES; r++) {
      const b = r * EP_LARGEUR, n = E[b + EP_NUMERO];
      if (n === VIDE) continue;
      const g = gisementDe(vue, E[b + EP_Y] * W + E[b + EP_X]);
      if (g < 0 || tenuDe(G[g * GI_LARGEUR + GI_TENU_RAYON]) !== 1) continue;
      const depuis = surTenu.has(n) ? -1 - surTenu.get(n) : vue.tic;
      surTenu.set(n, depuis);
      if (n === epingleTenue) encore = true;
      if (vue.tic - depuis > EPINGLE_TENUE && epingleTenue === VIDE && !sortis.has('tenu')) { epingleTenue = n; encore = true; mettre('tenu', 'conseil', temps); }
    }
    for (const [n, v] of surTenu) if (v < 0) surTenu.delete(n);
    if (epingleTenue !== VIDE && !encore) { effacer('tenu', temps); epingleTenue = VIDE; }
  }

  return {
    /** [Commencer] : le premier conseil, tant qu'aucun Appel n'est posé. */
    commencer(temps) { if (!appelPose) mettre('appel', 'conseil', temps); avancer(temps); },

    /** Une trame prise : ses événements, puis les conseils qu'elle déclenche ou efface. */
    trame(vue, temps, ecran = {}) {
      const E = vue.evenements;
      for (let r = 0; r < EV_LIGNES; r++) {
        const b = r * EV_LARGEUR, type = E[b + EV_TYPE], a1 = E[b + EV_A1], a2 = E[b + EV_A2], a3 = E[b + EV_A3];
        if (type === 0) continue;
        if (type === EVENEMENTS.gisementRevele && a2 === JOUEUR && vue.tic > 0) mettre('gisementRevele', 'aparte', temps);
        else if (type === EVENEMENTS.coeurRepu && a3 === JOUEUR) mettre('coeurRepu', 'aparte', temps);
        else if (type === EVENEMENTS.coeurAffame && a3 === JOUEUR) mettre('coeurAffame', 'aparte', temps);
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
     * La ligne affichée : `{ cle, voix: 'aparte' | 'conseil', texte, debut, fin, puce?, reprise?, carnet? }` (puce : celle
     * du premier Tronc ; fin vaut Infinity pour un conseil qui attend son événement ; reprise : un conseil revenu après un
     * aparté ; carnet : un conseil dit dans la voix du carnet, CONSEILS_CARNET). Dans l'historique, une ligne finie peut porter `efface` (son événement) ou `remplace` (le conseil suivant).
     */
    ligne: () => courante,
    /** Les lignes sorties, dans l'ordre, avec leur début et leur fin. */
    historique: () => historique.slice(),
    /** L'aparté de l'issue, quand la partie est finie (la carte de fin suit) : `{ cle, texte }`, ou null. */
    fin: () => (finale ? { cle: finale, texte: APARTES[finale] } : null),
  };
}
