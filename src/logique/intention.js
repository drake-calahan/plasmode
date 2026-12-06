// PLASMODE v2 — les intentions. Chaque organisme a un champ `attrait` (champOrganisme) que ses pointes lisent :
// l'attrait d'une cellule est porteeIntention − (distance géodésique à la cible la plus proche), nul au-delà de la
// portée ; les murs se contournent (distances.js, métrique de chanfrein 5-7, chaque pas allongé par le facteur de
// longueur de son arête quand le monde a un bruitLongueur).
// Les cibles sont les intentions de l'organisme (`org.etat.intentions`, posées par la commande appeler, au plus
// P.intentionsMax, chacune avec son numéro), plus la cible de scène `org.etat.visee` (commande viser du joueur scripté
// des scènes de référence, -1 : aucune). L'attrait est recalculé quand elles changent, jamais à chaque tic. Une
// intention est atteinte quand une cellule de l'organisme occupe sa cible : vérifié à l'appel, puis une fois par
// seconde ; elle est alors retirée et l'événement `intentionAtteinte` est publié.

import { publier } from './monde.js';
import { creerDistances, PAS, LOIN } from './distances.js';

/** Déclare les tableaux de travail : le calculateur de distances, la liste des cibles et la case de l'essai d'attrait. */
export function installerIntention(monde) {
  monde.travail.distances = creerDistances(monde.L, monde.H);
  monde.travail.cibles = new Int32Array(64);
  monde.travail.essaiAttrait = new Float64Array(1);
}

/**
 * Recalcule `org.attrait` pour les cellules cibles `cibles[0..n-1]` (sans cible : attrait nul partout, par le même
 * chemin : aucune distance n'est alors calculée, et un cas jamais vu ne désoptimise pas la fonction).
 * N'alloue rien ; à appeler quand les intentions changent, pas à chaque tic. Le calcul est rare et reste longtemps
 * interprété : la boucle sur les cellules est faite par blocs courts (attraitBloc), une fonction appelée des centaines
 * de fois par calcul, optimisée dès le premier ; sinon l'interpréteur mettrait en boîte chaque nombre à virgule.
 */
export function calculerAttrait(monde, org, cibles, n = cibles.length) {
  const att = org.attrait;
  const portee = org.P.porteeIntention, calc = monde.travail.distances;
  calc.calculer(monde.mur, cibles, n, Math.ceil(portee * PAS), monde.bruitLongueur > 0 ? monde.facteurLongueur : null);
  const dist = calc.dist, N = monde.N;
  for (let a = 0; a < N; a += BLOC_ATTRAIT) attraitBloc(att, dist, portee, a, a + BLOC_ATTRAIT < N ? a + BLOC_ATTRAIT : N);
}

const BLOC_ATTRAIT = 64;
/** L'attrait des cellules a à b − 1, d'après leur distance aux cibles (sans branche : voir essayerAttrait). */
function attraitBloc(att, dist, portee, a, b) {
  for (let i = a; i < b; i++) { const d = dist[i], v = portee - d / PAS; att[i] = (d < LOIN) & (v > 0) ? v : 0; }
}

/**
 * L'essai du tic (evaluerPointes l'appelle) : attraitBloc sur une seule cellule, écrite dans une case de travail. La
 * fonction est ainsi optimisée bien avant le premier calcul d'attrait d'une partie, souvent tardif (la première commande
 * appeler) : interprété, ce calcul mettrait en boîte chaque nombre à virgule (environ 0,3 Mo sur une maille de 10 800
 * cellules).
 */
export function essayerAttrait(monde) { attraitBloc(monde.travail.essaiAttrait, monde.travail.distances.dist, 1, 0, 1); }

/** Recalcule l'attrait de `org` pour toutes ses cibles : ses intentions et sa cible de scène. */
export function recalculerAttrait(monde, org) {
  const c = monde.travail.cibles, L = monde.L, E = org.etat, liste = E.intentions;
  let n = 0;
  for (let a = 0; a < liste.length; a++) c[n++] = liste[a].y * L + liste[a].x;
  if (E.visee >= 0) c[n++] = E.visee;
  calculerAttrait(monde, org, c, n);
}

/**
 * Pose une intention de `org` à la cellule (x, y), déjà validée (dans la maille, pas un mur). Elle prend le numéro
 * suivant ; au-delà de P.intentionsMax, la plus ancienne est retirée. Si une cellule de l'organisme occupe déjà la
 * cible, l'intention est atteinte tout de suite (événement intentionAtteinte, rien n'est ajouté).
 * @returns le numéro de l'intention.
 */
export function poserIntention(monde, org, x, y) {
  const E = org.etat, numero = ++E.numeroIntention;
  if (monde.proprio[y * monde.L + x] === org.id) { publier(monde, 'intentionAtteinte', { org: org.id, numero, x, y }); return numero; }
  E.intentions.push({ numero, x, y });
  limiterIntentions(monde, org);
  return numero;
}

/** Retire les plus anciennes intentions au-delà de P.intentionsMax, puis recalcule l'attrait. */
export function limiterIntentions(monde, org) {
  const liste = org.etat.intentions;
  while (liste.length > org.P.intentionsMax) liste.shift();
  recalculerAttrait(monde, org);
}

/** Retire l'intention de numéro `numero`. @returns false si elle n'existe pas. */
export function rappelerIntention(monde, org, numero) {
  const liste = org.etat.intentions, a = liste.findIndex(t => t.numero === numero);
  if (a < 0) return false;
  liste.splice(a, 1);
  recalculerAttrait(monde, org);
  return true;
}

/** Retire toutes les intentions de `org`. */
export function rappelerIntentions(monde, org) {
  org.etat.intentions.length = 0;
  recalculerAttrait(monde, org);
}

/**
 * Étape d'une fois par seconde : les intentions dont une cellule de l'organisme occupe la cible sont retirées
 * (événement intentionAtteinte, dans l'ordre des organismes puis des numéros) et l'attrait est recalculé.
 */
export function verifierIntentions(monde) {
  const { proprio, L } = monde;
  for (let id = 1; id < monde.organismes.length; id++) {
    const org = monde.organismes[id], liste = org.etat.intentions;
    let retirees = 0;
    for (let a = 0; a < liste.length;) {
      const t = liste[a];
      if (proprio[t.y * L + t.x] !== id) { a++; continue; }
      for (let b = a + 1; b < liste.length; b++) liste[b - 1] = liste[b];   // (retirée sur place : splice rendrait un tableau)
      liste.length--; retirees++;
      publier(monde, 'intentionAtteinte', { org: id, numero: t.numero, x: t.x, y: t.y });
    }
    if (retirees > 0) recalculerAttrait(monde, org);
  }
}
