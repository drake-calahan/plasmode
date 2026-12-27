// La ligne du bas (décisions 206 d et 208 b 4 du J3, lot T2b-4) : une seule place, pour la ligne du carnet, pour une bulle de première rencontre et pour une proposition. La
// bulle passe devant ; la ligne qu'elle remplace attend, et a ensuite toutes les secondes qui lui restaient. Forme d'avant : la bulle se posait sur la carte, près de ce qu'elle
// désigne, et cachait le contact ou le compte d'une coupe ; la ligne du carnet passait dessous sans attendre.
import { redite } from './rencontres.js';

/**
 * Le carnet `c` (celui d'avecAnnonces), qui sait attendre : `attendre(oui, t)` arrête son temps à l'instant `t`, ou le reprend. Ce qu'il reçoit pendant l'attente lui
 * arrive au temps où il s'est arrêté : rien n'y naît, rien n'y finit.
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
      if (oui) depuis = t; else { perdu += Math.max(0, t - depuis); depuis = null; }
    },
  });
}

/**
 * Ce que dit la ligne du bas à l'instant `t` : null sous une bulle (`bulle`, première rencontre ou proposition, ou null), sinon la ligne du carnet. Une ligne qui répète la bulle
 * (redite, rencontres.js) n'attend pas : elle est déjà dite. À appeler à chaque image, après carnet.avancer(t).
 */
export function ligneDuBas(carnet, bulle, t) {
  if (carnet === null) return null;
  const dite = carnet.ligne();
  carnet.attendre(bulle !== null && !redite(bulle, dite), t);
  return bulle !== null ? null : dite;
}
