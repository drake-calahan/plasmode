// PLASMODE v2 — l'horloge de la boucle : combien de tics logiques jouer à chaque image, et où en est le rendu entre deux tics.
// Le temps de jeu s'accumule en tics : `alpha` est la part du tic suivant déjà écoulée (de 0 à 1, pour que le rendu
// interpole). Changer de vitesse ne touche pas à alpha : aucun tic n'est perdu ni joué deux fois.
// Limite : le cahier des charges veut au plus ticsMax tics par image, et vitesse × temps / dt tics à un tic près quelle
// que soit la cadence. Les deux ne tiennent ensemble qu'au-dessus de vitesse / (ticsMax · dt) images par seconde (avec
// les réglages par défaut : 8 à la vitesse 4, 4 à la vitesse 2, 2 à la vitesse 1). En deçà, aucune horloge ne peut
// jouer tous les tics sans dépasser le plafond : celle-ci joue le plafond à chaque image, et la partie va moins vite
// que le temps réel (350 tics en 10 s au lieu de 400, à la vitesse 4 et 7 images par seconde).
//
// Ajouts du J1 (cahier du J1, § 6.5) :
// - × 0,5 tant que Maj est tenue (ralentir) ; la relâcher rend la vitesse choisie au bouton, que regler change toujours ;
// - la règle du crédit : avancerHorloge reçoit le coût moyen d'un tic (plus le pilote), en ms ; à chaque image,
//   crédit ← min(8 ; crédit + 4), et tant qu'un tic est dû, que moins de ticsMax tics sont joués dans l'image et que
//   crédit > 0, un tic est joué et crédit −= coût. La moyenne tend vers 4 ms par image ; la page passe ticsMax = 2 ;
// - la vitesse effective : les tics joués sur la dernière seconde réelle, fois dt (divisés par 10 à dt = 0,1 s).
// L'objet horloge garde la forme du socle ({ dt, ticsMax, vitesse, alpha }) : l'état du J1 (crédit, Maj, mesure) est
// rangé à part, dans une table faible, et un tic dû que le crédit n'a pas permis attend l'image suivante (au plus
// ticsMax tics en retard : au-delà, comme pour une image trop longue, l'excédent est abandonné).

const VITESSES = [0, 1, 2, 4];
const LENT = 0.5;                  // la vitesse que donne Maj tenue

/** Le budget d'une image, en ms de tic (plus le pilote) : la moyenne que tient la règle du crédit. */
export const BUDGET_IMAGE = 4;
/** Le crédit ne dépasse jamais 8 ms : une image qui n'a rien joué ne permet pas d'en jouer davantage ensuite. */
export const CREDIT_MAX = 8;
/** La vitesse effective s'affiche quand elle s'écarte de la vitesse choisie de plus de 5 % de celle-ci. */
export const SEUIL_ECART = 0.05;

const FENETRE = 1;                 // s : la mesure de la vitesse effective porte sur la dernière seconde réelle
const BORD = 1e-9;                 // s : une image finie à la borne de la seconde, à l'arrondi près, n'en est plus
const IMAGES_MESUREES = 1024;      // au-delà de 1 024 images par seconde, les plus anciennes sortent de la mesure

// L'état du J1 de chaque horloge, hors de l'objet : crédit, tics dus en retard, Maj, et les images de la dernière seconde
// (instant de fin, compté depuis le début de la mesure, et tics joués), dans un anneau.
const regimes = new WeakMap();
function regime(horloge) {
  let r = regimes.get(horloge);
  if (!r) {
    r = { credit: 0, retard: 0, lent: false, temps: 0, debut: 0, fins: new Float64Array(IMAGES_MESUREES), tics: new Float64Array(IMAGES_MESUREES), durees: new Float64Array(IMAGES_MESUREES), alphas: new Float64Array(IMAGES_MESUREES), premier: 0, nombre: 0 };
    regimes.set(horloge, r);
  }
  return r;
}
// Une mesure neuve : la vitesse effective est inconnue jusqu'à ce qu'une seconde entière soit passée.
function repartir(r) { r.debut = r.temps; r.premier = 0; r.nombre = 0; }

/** Crée l'horloge : `dt` secondes de jeu par tic, au plus `ticsMax` tics joués par image. Vitesse 1 au départ. */
export function creerHorloge({ dt = 0.1, ticsMax = 5 } = {}) {
  if (!(typeof dt === 'number' && dt > 0 && dt < Infinity)) throw new RangeError('horloge : dt est une durée positive, en secondes');
  if (!(Number.isSafeInteger(ticsMax) && ticsMax >= 1)) throw new RangeError('horloge : ticsMax est un entier d\'au moins 1');
  const horloge = { dt, ticsMax, vitesse: 1, alpha: 0 };
  regime(horloge);
  return horloge;
}

/** La vitesse à laquelle le temps de jeu passe : 0 en pause, 0,5 pendant que Maj est tenue, sinon 1, 2 ou 4. */
export function vitesseChoisie(horloge) {
  if (horloge.vitesse === 0) return 0;
  return regime(horloge).lent ? LENT : horloge.vitesse;
}

// Change l'horloge par `changer` ; si la vitesse choisie en sort autre, la mesure de la vitesse effective repart.
function changerVitesse(horloge, changer) {
  const avant = vitesseChoisie(horloge);
  changer();
  if (vitesseChoisie(horloge) !== avant) repartir(regime(horloge));
  return horloge;
}

/** Règle la vitesse du jeu : 0 (pause), 1, 2 ou 4. Pendant que Maj est tenue, elle prendra effet au relâchement. */
export function regler(horloge, vitesse) {
  const i = VITESSES.indexOf(vitesse);   // égalité stricte : ni texte, ni booléen, et −0 devient 0
  if (i < 0) throw new RangeError(`horloge : vitesse ${String(vitesse)} inconnue (0, 1, 2 ou 4)`);
  return changerVitesse(horloge, () => { horloge.vitesse = VITESSES[i]; });
}

/**
 * Maj tenue (`oui` vrai) : le temps passe à × 0,5 ; relâchée (`oui` faux) : à la vitesse réglée. La pause l'emporte :
 * Maj ne relance pas une partie en pause. `oui` est un booléen (TypeError sinon). Rend l'horloge.
 */
export function ralentir(horloge, oui) {
  if (typeof oui !== 'boolean') throw new TypeError('horloge : ralentir attend un booléen (Maj tenue ou relâchée)');
  return changerVitesse(horloge, () => { regime(horloge).lent = oui; });
}

/**
 * Fait passer `secondesReelles` (la durée de l'image) et rend le nombre de tics à jouer maintenant, de 0 à ticsMax.
 * `coutTic` est le coût moyen d'un tic plus le pilote, en ms, mesuré sur la dernière seconde (absent, illisible ou
 * négatif : 0, et la règle du crédit ne retient alors aucun tic). Une durée nulle, négative ou illisible ne fait rien.
 * Une image trop longue (onglet caché, veille) ne se rattrape pas : au-delà de ticsMax tics dus, l'excédent est abandonné
 * et alpha repart de 0. Le plafond l'emporte sur le compte : sous vitesse / (ticsMax · dt) images par seconde, chaque
 * image joue ticsMax tics et la partie prend du retard (voir en tête) ; la règle du crédit en retient d'autres, qui
 * attendent l'image suivante.
 */
export function avancerHorloge(horloge, secondesReelles, coutTic = 0) {
  const vitesse = vitesseChoisie(horloge);
  if (typeof secondesReelles !== 'number' || !(secondesReelles > 0) || vitesse === 0) return 0;
  const r = regime(horloge), ticsMax = horloge.ticsMax;
  const cout = typeof coutTic === 'number' && coutTic > 0 && coutTic < Infinity ? coutTic : 0;
  let du = horloge.alpha + r.retard + vitesse * secondesReelles / horloge.dt;
  if (du >= ticsMax + 1) du = ticsMax;   // l'excédent est abandonné, et la part du tic suivant avec lui
  r.credit = Math.min(CREDIT_MAX, r.credit + BUDGET_IMAGE);
  let tics = 0;
  while (du - tics >= 1 && tics < ticsMax && r.credit > 0) { tics++; r.credit -= cout; }
  const reste = du - tics, alphaAvant = horloge.alpha;
  r.retard = Math.floor(reste);
  horloge.alpha = reste - r.retard;
  noterImage(r, Math.min(secondesReelles, FENETRE), tics, alphaAvant);
  return tics;
}

// Range l'image (sa durée, bornée à une seconde, et ses tics) dans l'anneau, et en sort celles qui ont fini avant la
// dernière seconde.
// L'image garde aussi la part de tic due avant elle (alpha) : la vitesse effective compte les tics joués plus la part
// due accumulée, sur la durée exacte des images retenues (voir vitesseEffective).
function noterImage(r, duree, tics, alphaAvant) {
  r.temps += duree;
  if (r.nombre === IMAGES_MESUREES) { r.premier = (r.premier + 1) % IMAGES_MESUREES; r.nombre--; }
  const i = (r.premier + r.nombre) % IMAGES_MESUREES;
  r.fins[i] = r.temps; r.tics[i] = tics; r.durees[i] = duree; r.alphas[i] = alphaAvant; r.nombre++;
  while (r.nombre > 0 && r.fins[r.premier] <= r.temps - FENETRE + BORD) { r.premier = (r.premier + 1) % IMAGES_MESUREES; r.nombre--; }
}

/**
 * La vitesse effective : les tics joués par les images finies dans la dernière seconde réelle, fois dt (à dt = 0,1 s,
 * divisés par 10). null tant qu'une seconde entière n'est pas passée depuis le début de la mesure, qui repart à chaque
 * changement de la vitesse choisie (regler, Maj) ; null en pause.
 */
export function vitesseEffective(horloge) {
  const r = regime(horloge);
  if (vitesseChoisie(horloge) === 0 || r.temps - r.debut < FENETRE - BORD || r.nombre === 0) return null;
  // Les tics joués par les images de la dernière seconde, plus la part de tic due gagnée sur elles (alpha à la fin moins
  // alpha avant la première), sur leur durée exacte : compter les seuls tics entiers ferait lire 10 ou 11 tics à × 1
  // selon où tombe la borne de la fenêtre (« × 1 → × 1,1 » sans écart réel, banc).
  let tics = 0, duree = 0;
  for (let k = 0; k < r.nombre; k++) { const i = (r.premier + k) % IMAGES_MESUREES; tics += r.tics[i]; duree += r.durees[i]; }
  if (!(duree > 0)) return null;
  tics += horloge.alpha - r.alphas[r.premier];
  return Math.max(0, tics) * horloge.dt / duree;
}

/**
 * Faut-il afficher la vitesse effective à côté de la vitesse choisie ? Oui quand elle s'en écarte de plus de 5 % de la
 * vitesse choisie (une tolérance d'un milliardième absorbe l'arrondi : 38 tics à dt = 0,1 s font 5 % de × 4, pas plus).
 */
export function ecartAffiche(choisie, effective) {
  if (!(typeof choisie === 'number' && choisie > 0) || typeof effective !== 'number' || !Number.isFinite(effective)) return false;
  return Math.abs(effective - choisie) > SEUIL_ECART * choisie * (1 + 1e-9);
}

/** Ce que montre le bouton Temps : { choisie, effective }, effective valant null sauf écart de plus de 5 %. */
export function vitesseAffichee(horloge) {
  const choisie = vitesseChoisie(horloge), effective = vitesseEffective(horloge);
  return { choisie, effective: ecartAffiche(choisie, effective) ? effective : null };
}
