// PLASMODE v2 — l'horloge de la boucle : combien de tics logiques jouer à chaque image, et où en est le rendu entre deux tics.
// Le temps de jeu s'accumule en tics : `alpha` est la part du tic suivant déjà écoulée (de 0 à 1, pour que le rendu
// interpole). Changer de vitesse ne touche pas à alpha : aucun tic n'est perdu ni joué deux fois.
// Limite : le cahier des charges veut au plus ticsMax tics par image, et vitesse × temps / dt tics à un tic près quelle
// que soit la cadence. Les deux ne tiennent ensemble qu'au-dessus de vitesse / (ticsMax · dt) images par seconde (avec
// les réglages par défaut : 8 à la vitesse 4, 4 à la vitesse 2, 2 à la vitesse 1). En deçà, aucune horloge ne peut
// jouer tous les tics sans dépasser le plafond : celle-ci joue le plafond à chaque image, et la partie va moins vite
// que le temps réel (350 tics en 10 s au lieu de 400, à la vitesse 4 et 7 images par seconde).

const VITESSES = [0, 1, 2, 4];

/** Crée l'horloge : `dt` secondes de jeu par tic, au plus `ticsMax` tics joués par image. Vitesse 1 au départ. */
export function creerHorloge({ dt = 0.1, ticsMax = 5 } = {}) {
  if (!(typeof dt === 'number' && dt > 0 && dt < Infinity)) throw new RangeError('horloge : dt est une durée positive, en secondes');
  if (!(Number.isSafeInteger(ticsMax) && ticsMax >= 1)) throw new RangeError('horloge : ticsMax est un entier d\'au moins 1');
  return { dt, ticsMax, vitesse: 1, alpha: 0 };
}

/** Règle la vitesse du jeu : 0 (pause), 1, 2 ou 4. */
export function regler(horloge, vitesse) {
  const i = VITESSES.indexOf(vitesse);   // égalité stricte : ni texte, ni booléen, et −0 devient 0
  if (i < 0) throw new RangeError(`horloge : vitesse ${String(vitesse)} inconnue (0, 1, 2 ou 4)`);
  horloge.vitesse = VITESSES[i];
  return horloge;
}

/**
 * Fait passer `secondesReelles` (la durée de l'image) et rend le nombre de tics à jouer maintenant, de 0 à ticsMax.
 * Une durée nulle, négative ou illisible ne fait rien. Une image trop longue (onglet caché, veille) ne se rattrape pas :
 * au-delà de ticsMax tics, l'excédent est abandonné et alpha repart de 0. Le plafond l'emporte sur le compte : sous
 * vitesse / (ticsMax · dt) images par seconde, chaque image joue ticsMax tics et la partie prend du retard (voir en tête).
 */
export function avancerHorloge(horloge, secondesReelles) {
  if (typeof secondesReelles !== 'number' || !(secondesReelles > 0) || horloge.vitesse === 0) return 0;
  const total = horloge.alpha + horloge.vitesse * secondesReelles / horloge.dt;
  if (total >= horloge.ticsMax + 1) { horloge.alpha = 0; return horloge.ticsMax; }
  const tics = Math.floor(total);
  horloge.alpha = total - tics;
  return tics;
}
