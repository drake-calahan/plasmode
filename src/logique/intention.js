// PLASMODE v2 — les intentions. Chaque organisme a un champ `attrait` (champOrganisme) que ses pointes lisent :
// l'attrait d'une cellule est porteeIntention − (distance géodésique à la cible la plus proche), nul au-delà de la
// portée ; les murs se contournent (distances.js, métrique de chanfrein 5-7, chaque pas allongé par le facteur de
// longueur de son arête quand le monde a un bruitLongueur).
// Les cibles sont les intentions de l'organisme (`org.etat.intentions`, posées par la commande appeler, au plus
// P.intentionsMax, chacune avec son numéro ; refusées si elles n'attireraient aucune cellule : aPortee), plus la cible
// de scène `org.etat.visee` (commande viser du joueur scripté des scènes de référence, -1 : aucune). L'attrait est
// recalculé quand elles changent, jamais à chaque tic. Une intention est atteinte quand une cellule de l'organisme
// occupe sa cible : vérifié à l'appel, puis une fois par seconde ; elle est alors retirée et l'événement
// `intentionAtteinte` est publié.

import { publier } from './monde.js';
import { creerDistances, PAS, LOIN } from './distances.js';

/**
 * Déclare les tableaux de travail : le calculateur de distances, la liste des cibles et une case de travail (l'essai
 * d'attrait du tic, la plus petite distance de aPortee).
 */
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
 * L'essai du tic (evaluerPointes l'appelle) : attraitBloc et plusProcheBloc sur une seule cellule, écrite dans une case
 * de travail. Les deux fonctions sont ainsi optimisées bien avant le premier calcul d'attrait d'une partie, souvent
 * tardif (la première commande appeler) : interprété, ce calcul mettrait en boîte chaque nombre à virgule (environ
 * 0,3 Mo sur une maille de 10 800 cellules ; aPortee, 16 octets par cellule du corps). La case vaut 0,5 avant
 * plusProcheBloc : sa comparaison voit un nombre à virgule dès l'essai, et sa version optimisée ne suppose pas des
 * distances entières (elles ne le sont plus avec un bruitLongueur).
 */
export function essayerAttrait(monde) {
  const T = monde.travail, dist = T.distances.dist, e = T.essaiAttrait;
  attraitBloc(e, dist, 1, 0, 1);
  e[0] = 0.5;
  plusProcheBloc(e, T.cibles, dist, 0, 1);
}

/**
 * La cible (x, y) attirerait-elle au moins une cellule de `org` ? Même calcul et même critère que l'attrait
 * (calculerAttrait, attraitBloc) pour cette seule cible : oui si une cellule de l'organisme est à moins de
 * P.porteeIntention de la cible, en contournant les murs. Comme l'attrait décroît avec la distance, il suffit de juger
 * la plus proche. Ne change que les tableaux de travail (ni l'attrait ni les intentions) ; n'alloue que les quelques
 * nombres qu'elle met en boîte tant qu'elle est interprétée (80 octets par appel sur la partie de référence).
 */
export function aPortee(monde, org, x, y) {
  const T = monde.travail, c = T.cibles, m = T.essaiAttrait, portee = org.P.porteeIntention, calc = T.distances;
  c[0] = y * monde.L + x;
  calc.calculer(monde.mur, c, 1, Math.ceil(portee * PAS), monde.bruitLongueur > 0 ? monde.facteurLongueur : null);
  const dist = calc.dist, liste = org.liste, n = org.n;
  m[0] = LOIN;
  for (let a = 0; a < n; a += BLOC_ATTRAIT) plusProcheBloc(m, liste, dist, a, a + BLOC_ATTRAIT < n ? a + BLOC_ATTRAIT : n);
  const d = m[0];
  return d < LOIN && portee - d / PAS > 0;
}

/**
 * m[0] ← la plus petite de m[0] et des distances dist[liste[a..b − 1]] (par blocs courts, comme attraitBloc, et le
 * résultat dans une case : rien n'est mis en boîte, même quand l'appelant est interprété).
 */
function plusProcheBloc(m, liste, dist, a, b) {
  let d = m[0];
  for (let i = a; i < b; i++) { const e = dist[liste[i]]; if (e < d) d = e; }
  m[0] = d;
}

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
