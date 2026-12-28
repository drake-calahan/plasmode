// PLASMODE v2 — [Hâter] (décisions 260 b et 266 du cahier du J3, lot T2b-22) : ce qui porte un compte à rebours au joueur se paie en S pour finir plus tôt, au prix par seconde du lieu (`hater`, en
// centièmes de S : 75 à Premier contact ; absent : la commande est fermée ; `haterPlaie`, celui d'une plaie, décision 270 a ; absent : le même). `{ type: 'hater', org, jeton, s }` : l'Appel de rang `jeton`, verrouillé ([Lever], [Remplacer], l'épingle qui se pose) ou
// bloqué par la Lame, la parade ou une Poussée. `{ type: 'hater', org, x, y, s }` : la plaie de la cellule (x, y), si une cellule du joueur la touche. Une rivale ne le peut pas.
// Le prix est en S entiers, comme le Trésor s'écrit ; un Trésor qui n'en paie qu'une part en ôte une part (trame-format.js, jugerHate : la même lecture pour la règle et l'écran). `s`, facultatif : ce
// que le bouton disait, jamais dépassé. La fin est avancée, rien d'autre : le verrou se finit au début du tic suivant (intention.js, finirVerrous), la plaie cesse de refuser une naissance à son tic.
// Refus, l'état intact : 1 (un lieu sans la donnée, une rivale), 5 (rien à hâter là), 10 (une plaie qu'aucune de ses cellules ne touche), 17 (moins d'un S au Trésor).
import { publier } from './monde.js';
import { refuser, organismeDe, celluleValide } from './commandes.js';
import { fluxOuvert } from './coeur.js';
import { enPlaie } from './coupe.js';
import { IMMOBILISE, VERROUILLE } from './intention.js';
import { jugerHate, HATE_VERROU, HATE_POSE, HATE_BLOCAGE, HATE_PLAIE } from './trame-format.js';

const JUGE = { s: 0, ote: 0, entier: false };

/** Le rang du premier cœur vivant de `org`, dont le Trésor est la ligne de l'écran (hud.js) ; −1 s'il n'en a pas. */
export function coeurPayeur(org) {
  const C = org.etat.coeurs;
  for (let h = 0; h < C.length; h++) if (C[h].cellule >= 0) return h;
  return -1;
}

/** Le prix du lieu, en centièmes de S par seconde : celui d'un Appel, ou celui d'une plaie. Lu seulement où [Hâter] est ouvert. */
export function tauxDeHate(monde, plaie) { const L = monde.etatJ2.lieu; return plaie && L.haterPlaie !== undefined ? L.haterPlaie : L.hater; }

/** Paie jusqu'à `reste` tics : rend les tics ôtés, 0 après un refus. `sorte` : ce que l'événement `hate` en dit. */
function payer(monde, c, org, reste, sorte) {
  const h = coeurPayeur(org), T = h < 0 ? 0 : org.etat.coeurs[h].tresor[0], j = jugerHate(JUGE, tauxDeHate(monde, sorte === HATE_PLAIE), c.s === undefined ? T : Math.min(T, c.s), reste);
  if (j.s === 0) { refuser(monde, c, org.id, 'trésor vide'); return 0; }
  const q = Math.min(T, j.s);   // (6,6 S s'écrivent 7 : le bouton en dit 7, il en prend 6,6, et l'écran dit 0)
  // (décision 198 c, comme la Poussée) ta dépense, pas une perte : le S brûle, et le bilan du pouls n'en dit rien. Par `depenser`, elle entrait aux Échanges, que l'écran nomme « Pris par Azur », et au
  // surplus, qui dit qu'un cœur sans Trésor a faim ; la matière du départ (bilan.js, `arrondi`) la compte donc comme jamais eue
  org.etat.coeurs[h].tresor[0] -= q; monde.brule[0] += q; org.etat.bilan.matiere0[0] -= q; org.etatJ2.accusFlux.depense += q * fluxOuvert(monde);
  publier(monde, 'hate', { org: org.id, sorte, tics: j.ote, prix: j.s });
  return j.ote;
}

/** La fin d'une plaie comme son champ la garde (coupe.js, cicatriser) : modulo 65 536, et 1 pour 0, qui veut dire « aucune ». */
const fin16de = fin => (fin & 0xffff) || 1;
/** La ligne (etatJ2.cicatrices) de la plaie de la cellule i : la première de même fin dont le cercle la couvre, ou null (seize coupes l'ont remplacée). */
function ligneDe(monde, i) {
  const lignes = monde.etatJ2.cicatrices, c = monde.cicatrice[i], x = i % monde.L, y = (i / monde.L) | 0;
  for (let a = 0; a < lignes.length; a++) { const l = lignes[a]; if (l.fin > monde.tic && fin16de(l.fin) === c && (x - l.x) * (x - l.x) + (y - l.y) * (y - l.y) <= (l.rayon + 1e-9) * (l.rayon + 1e-9)) return l; }
  return null;
}
/**
 * Une plaie est celle d'une coupe entière : les cellules de fin `c` dans le cercle de sa ligne, qui les couvre toutes (coupe.js, cicatriser) ; sans ligne, toutes celles de cette fin. `fin16` < 0 : rend la
 * première qu'une cellule de `org` touche, −1 sans ; sinon, leur fin devient `fin16`. Une seule boucle : ce qu'on juge est ce qu'on avance.
 */
function parcourirPlaie(monde, org, c, ligne, fin16) {
  const { L, H, cicatrice, voisin, proprio } = monde, cx = ligne === null ? 0 : ligne.x, cy = ligne === null ? 0 : ligne.y, r = ligne === null ? L + H : ligne.rayon + 1e-9;
  for (let y = Math.max(1, Math.floor(cy - r)); y <= Math.min(H - 2, Math.ceil(cy + r)); y++) for (let x = Math.max(1, Math.floor(cx - r)); x <= Math.min(L - 2, Math.ceil(cx + r)); x++) {
    const k = y * L + x; if (cicatrice[k] !== c || (x - cx) * (x - cx) + (y - cy) * (y - cy) > r * r) continue;
    if (fin16 >= 0) { cicatrice[k] = fin16; continue; }
    for (let d = 0; d < 8; d++) if (proprio[k + voisin[d]] === org.id) return k;
  }
  return -1;
}
/** La case d'une plaie ouverte (sa ligne) que touche une cellule de `org` : celle que [Hâter] prend ; −1 s'il ne la touche pas (trame.js, champ 63). N'écrit pas l'état. */
export function caseTouchee(monde, org, ligne) { return ligne.fin > monde.tic ? parcourirPlaie(monde, org, fin16de(ligne.fin), ligne, -1) : -1; }

export function hater(monde, c) {
  const tic = monde.tic;
  if (monde.etatJ2.lieu.hater === undefined || c.org !== 1) { refuser(monde, c, Number.isInteger(c.org) && monde.organismes[c.org] ? c.org : 0, 'notion fermée'); return; }
  const org = organismeDe(monde, c); if (!org) return;
  if (c.s !== undefined && !(Number.isInteger(c.s) && c.s > 0)) { refuser(monde, c, 1, 'invalide'); return; }
  if (c.jeton !== undefined) {
    const J = Number.isInteger(c.jeton) ? org.etat.jetons[c.jeton] : undefined, J2 = J === undefined ? null : org.etatJ2.jetons[c.jeton];
    if (J === undefined || (J.etat !== VERROUILLE && J.etat !== IMMOBILISE) || J.fin <= tic) { refuser(monde, c, 1, 'invalide'); return; }
    const ote = payer(monde, c, org, J.fin - tic, J.etat === IMMOBILISE ? HATE_BLOCAGE + J2.cause : J.x >= 0 ? HATE_POSE : HATE_VERROU); if (ote === 0) return;
    J.fin -= ote; if (J.etat === IMMOBILISE) J2.fin = J.fin;
    return;
  }
  if (!celluleValide(monde, c.x, c.y)) { refuser(monde, c, 1, 'coordonnées invalides'); return; }
  const i = c.y * monde.L + c.x, f = monde.cicatrice[i]; if (enPlaie(f, tic) === 0) { refuser(monde, c, 1, 'invalide'); return; }
  const reste = (f - tic) & 0xffff, ligne = ligneDe(monde, i);
  if (parcourirPlaie(monde, org, f, ligne, -1) < 0) { refuser(monde, c, 1, 'hors de portée'); return; }
  const ote = payer(monde, c, org, reste, HATE_PLAIE); if (ote === 0) return;
  parcourirPlaie(monde, org, f, ligne, ote === reste ? 0 : fin16de(tic + reste - ote)); if (ligne !== null) ligne.fin -= ote;
}
