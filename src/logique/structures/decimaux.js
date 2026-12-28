// PLASMODE v2 — structures du réseau : primitives décimales des fonctions d'une fois par passe (décision 66 du cahier du
// jalon 2, remède de la décision 60). Un nombre décimal lu (élément d'un Float64Array, champ décimal d'un objet) ou
// calculé hors du code compilé est mis en boîte sur le tas (16 octets). tableau, evenementsReseau et rangerTroncons ne sont
// appelées qu'une fois par passe, ou une fois par tronçon : leur compilation vient tard, et le moteur peut la refuser ou la
// défaire. Elles ne lisent donc que des entiers, et confient chaque lecture, comparaison ou division décimale à ces
// primitives : de toutes petites fonctions appelées de partout, des dizaines de fois par passe (et des milliers de fois
// pendant la chauffe des structures), qui sont compilées dès les premières passes et le restent. Leurs arguments sont des
// tableaux et des entiers (un argument décimal passé par du code non compilé serait mis en boîte), ou des constantes
// (gardées une fois pour toutes par le moteur) ; elles rendent un entier ou écrivent leur résultat dans un tableau.
// (Un choix entre un décimal calculé et un argument écrit comme une seule valeur, a ? x / y : defaut, mettrait le
// décimal en boîte même dans le code compilé : chaque branche écrit donc la sienne.)
// Les opérations et leur ordre sont ceux des expressions qu'elles remplacent : les valeurs sont identiques au bit près.

/** D[i] = A[j] (A : Float64Array). */
export function copierF(D, i, A, j) { D[i] = A[j]; }
/** D[i] = A[j] (A : Int32Array, dont les valeurs peuvent sortir des petits entiers du moteur). */
export function copierI(D, i, A, j) { D[i] = A[j]; }
/** D[i] = a / b (deux entiers). */
export function quotientEntiers(D, i, a, b) { D[i] = a / b; }
/** D[i] = B[k] > 0 ? A[j] / B[k] : defaut. */
export function quotientF(D, i, A, j, B, k, defaut) { const b = B[k]; if (b > 0) D[i] = A[j] / b; else D[i] = defaut; }
/** D[i] = n > 0 ? A[j] / n : defaut (n entier). */
export function quotientParEntier(D, i, A, j, n, defaut) { if (n > 0) D[i] = A[j] / n; else D[i] = defaut; }
/** 1 si A[j] >= s, 0 sinon. */
export function auDessus(A, j, s) { return A[j] >= s ? 1 : 0; }
/** 1 si A[j] < s, 0 sinon. */
export function auDessous(A, j, s) { return A[j] < s ? 1 : 0; }
/** 1 si A[j] > 0, 0 sinon. */
export function positif(A, j) { return A[j] > 0 ? 1 : 0; }
/** D[i] = A[j] / B[k]. */
export function quotient(D, i, A, j, B, k) { D[i] = A[j] / B[k]; }
/** D[i] = A[j] / (B[k] * C[l]). */
export function quotientProduit(D, i, A, j, B, k, C, l) { D[i] = A[j] / (B[k] * C[l]); }
/** D[i] = A[j] * C[l] / B[k]. */
export function produitQuotient(D, i, A, j, C, l, B, k) { D[i] = A[j] * C[l] / B[k]; }
