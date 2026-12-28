// La ligne du bas (décisions 206 d et 208 b 4 du J3, lot T2b-4) : une seule place, pour la ligne du carnet, pour une bulle de première rencontre et pour une proposition. La
// bulle passe devant, sauf devant une ligne qui presse (bulleQuiReste) ; la ligne qu'elle remplace attend, et a ensuite toutes les secondes qui lui restaient. Forme d'avant : la bulle se posait sur la carte, près de ce qu'elle
// désigne, et cachait le contact ou le compte d'une coupe ; la ligne du carnet passait dessous sans attendre.
import { redite } from './rencontres.js';

/**
 * Le carnet `c` (celui d'avecAnnonces), qui sait attendre : `attendre(oui, t)` arrête son temps à l'instant `t`, ou le reprend. Ce qu'il reçoit pendant l'attente lui
 * arrive au temps où il s'est arrêté : rien n'y naît, rien n'y finit. (T2b-2, décision 260 a, 6) À la reprise, ce qui attendait se relit (carnet.js, `reprendre`) : trop vieux, il ne sort pas.
 */
export function avecAttente(c) {
  let depuis = null, perdu = 0;   // l'instant de l'arrêt (null : il court) ; les secondes d'attente déjà passées
  const dessous = t => (depuis === null ? t : Math.min(t, depuis)) - perdu;
  return Object.assign(Object.create(c), {
    commencer: t => (typeof c.commencer === 'function' ? c.commencer(dessous(t)) : undefined),
    trame: (v, t, ...reste) => c.trame(v, dessous(t), ...reste),
    evenement: (e, t) => (typeof c.evenement === 'function' ? c.evenement(e, dessous(t)) : false),
    avancer: t => c.avancer(dessous(t)),
    annoncer: (a, t) => c.annoncer(a, dessous(t)),
    ligne: () => c.ligne(),
    attendre(oui, t) {
      if (oui === (depuis !== null)) return;
      if (oui) depuis = t; else { perdu += Math.max(0, t - depuis); depuis = null; c.reprendre?.(dessous(t)); }
    },
  });
}

/**
 * Ce que dit la ligne du bas à l'instant `t` : null sous une bulle (`bulle`, première rencontre ou proposition, ou null), sinon la ligne du carnet. Une ligne qui répète la bulle
 * (redite, rencontres.js) n'attend pas : elle est déjà dite. À appeler à chaque image, après carnet.avancer(t).
 * (Décision 230 h) `feuille` : une feuille ou une question ouverte prend sa place. Montée au-dessus d'elle, la ligne s'écrivait sur la carte, sur le trajet qu'on lit : elle attend, comme sous une bulle ;
 * celle d'une coupe annoncée (`presse`) n'est vraie qu'un moment, son temps court.
 * (Décision 250 d) `arret` : le jeu est arrêté (la pause, un aperçu, la pioche). La ligne reste, et son temps s'arrête avec lui, comme celui des bulles. Forme d'avant : elle passait pendant qu'on réfléchissait.
 */
export function ligneDuBas(carnet, bulle, t, feuille = false, arret = false) {
  if (carnet === null) return null;
  const dite = carnet.ligne(), tue = bulle !== null ? !redite(bulle, dite) : feuille && dite?.presse !== true;
  carnet.attendre(tue || arret, t);
  return bulle !== null || feuille ? null : carnet.ligne();   // relue : la reprise a pu la taire
}

/** La bulle de la première fois des ciseaux (premieres.js) : elle dit la coupe et le geste, comme la ligne qui presse. */
const CISEAUX = 'signe-ciseaux';
/**
 * (Décision 215 d) `bulle`, la première rencontre ou la première fois d'un signe que l'écran montrerait, ou null si elle cède : une coupe annoncée n'a que six secondes, la ligne qui la dit
 * et celle qui dit sa fin (`presse`, carnet.js) passent devant elle. Elle revient ensuite : son temps attend (principal.js). Celle des ciseaux reste. Forme d'avant : la bulle passait
 * toujours devant, et la première coupe d'une partie tombait sous « Cœur repu », son geste jamais dit.
 */
export const bulleQuiReste = (carnet, bulle) => (bulle !== null && bulle.id !== CISEAUX && carnet !== null && carnet.ligne()?.presse === true ? null : bulle);
