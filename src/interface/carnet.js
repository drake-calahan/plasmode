// PLASMODE v2 — le carnet d'Éveil (cahier du J1, § 5.2 et § 5.3) : la file des lignes affichées au bas du disque, apartés
// (voix du carnet) et conseils (voix de l'instinct), une à la fois, 6 s chacune. Chaque ligne sort une fois, au premier
// de ses événements ; deux lignes qui tombent ensemble passent l'une après l'autre ; une ligne commencée n'est raccourcie
// que par l'effacement de son conseil (§ 5.3 : le tableau des conseils dit quand chacun s'efface ; la règle générale de
// 6 s du § 5.2 et de J1-16 vaut pour toutes les autres lignes). Le carnet ne lit que la trame (ses événements, champ 17, et ses épingles) et les compteurs de l'écran
// (controle.etat() : lectures, ouverturesFlux, levees, remplacements).
//
// Les déclencheurs et les effacements des conseils (§ 5.3) :
//   appel       à [Commencer], tant qu'aucun Appel n'est posé    effacé au premier appeler accepté (une épingle paraît)
//   deuxJetons  la première fois que les deux jetons sont pris     effacé au premier [Lever] ou remplacement
//   atteint     au premier intentionAtteinte                       effacé après ses 6 s
//   lire        après 60 s de jeu (600 tics) sans lecture          effacé à la première lecture
//   lentille    au premier Tronc, après son aparté                 effacé à la première ouverture de Flux
// Un conseil effacé avant de sortir quitte la file. Un conseil sorti ou effacé ne revient pas dans les parties suivantes :
// c'est une préférence locale (`memoire`, localStorage par défaut), lue et écrite sous try/catch.
//
// Le temps est en secondes, celui de l'écran : la page passe le sien, un rejeu passe tic / 10. À appeler une fois par
// trame prise : `trame(vue, temps, ecran)`, puis `avancer(temps)` à chaque image.
import { JOUEUR, EVENEMENTS, CAUSES_PERTE, EV_TYPE, EV_A1, EV_A2, EV_A3, EV_LARGEUR, EV_LIGNES } from './lecteur-trame.js';
import { jetonsVus } from './vue-ecran.js';
import { APARTES, CONSEILS } from './textes/eveil.js';

/** La durée d'une ligne à l'écran, en secondes. */
export const DUREE_LIGNE = 6;
/** Le conseil de lecture sort après 60 s de jeu sans lecture : 600 tics. */
export const LECTURE_ATTENDUE = 600;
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
    file.push({ cle, voix, texte: voix === 'aparte' ? APARTES[cle] : CONSEILS[cle], arrivee: temps, ...(puce ? { puce } : {}) });
  }
  // Un conseil s'efface (§ 5.3, colonne « Effacé ») : il quitte la file s'il n'est pas sorti ; s'il est affiché, sa ligne
  // s'arrête à cet instant (fin = temps, marquée `efface`) et la suivante de la file peut sortir. Il ne reviendra plus.
  function effacer(cle, temps) {
    const k = file.findIndex(l => l.cle === cle);
    if (k >= 0) file.splice(k, 1);
    if (courante && courante.cle === cle && temps < courante.fin) { courante.fin = Math.max(courante.debut, temps); courante.efface = true; }
    sortis.add(cle);
    retenir(cle);
  }

  function avancer(temps) {
    for (;;) {
      if (courante && temps < courante.fin) break;
      const debut = courante ? courante.fin : -Infinity;
      courante = null;
      if (file.length === 0) break;
      const l = file.shift(), d = Math.max(debut, l.arrivee);
      if (d > temps) { file.unshift(l); break; }
      courante = { cle: l.cle, voix: l.voix, texte: l.texte, debut: d, fin: d + DUREE_LIGNE, ...(l.puce ? { puce: l.puce } : {}) };
      historique.push(courante);
      if (courante.voix === 'conseil') retenir(courante.cle);
    }
    return courante;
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
      avancer(temps);
    },

    /** La ligne affichée à l'instant donné (null : aucune). */
    avancer,
    /** La ligne affichée : `{ cle, voix: 'aparte' | 'conseil', texte, debut, fin, puce? }` (puce : celle du premier Tronc). */
    ligne: () => courante,
    /** Les lignes sorties, dans l'ordre, avec leur début et leur fin. */
    historique: () => historique.slice(),
    /** L'aparté de l'issue, quand la partie est finie (la carte de fin suit) : `{ cle, texte }`, ou null. */
    fin: () => (finale ? { cle: finale, texte: APARTES[finale] } : null),
  };
}
