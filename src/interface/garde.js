// PLASMODE v2 — les textes gardés de l'écran (second contrôle du lot C, arbitrage 1 du 08/12 : un redessin n'alloue
// rien). Un texte de l'écran se refait seulement quand ce qu'il affiche change : la clé d'un texte est faite des valeurs
// qu'il montre (déjà arrondies par l'appelant : les secondes d'un décompte, les entiers d'une addition), si bien qu'une
// trame nouvelle qui ne change pas l'affichage rend la même chaîne, sans en fabriquer une autre.

/**
 * Un texte gardé : `f(a, b, c, d)` n'est appelée que si l'un des quatre nombres (ou booléens) de la clé change depuis
 * l'appel précédent ; sinon rend le texte déjà fait.
 */
export function memoire(f) {
  let pret = false, a = 0, b = 0, c = 0, d = 0, r;
  return (x = 0, y = 0, z = 0, w = 0) => {
    if (pret && x === a && y === b && z === c && w === d) return r;
    pret = true; a = x; b = y; c = z; d = w; r = f(x, y, z, w);
    return r;
  };
}

/**
 * Des textes gardés par ligne (une ligne d'un champ de la trame) : `texte(r, v)` rend `f(v)`, refait seulement quand la
 * valeur `v` de la ligne `r` change.
 */
export function memoireLignes(n, f) {
  const cles = new Float64Array(n).fill(NaN), textes = new Array(n).fill('');
  return (r, v) => {
    if (cles[r] === v) return textes[r];
    cles[r] = v; textes[r] = f(v);
    return textes[r];
  };
}

/** Raccourcit la liste `l` à `n` éléments par pop, qui garde sa place (`length = n` la rend, puis la redemande). */
export function tronquer(l, n) {
  while (l.length > n) l.pop();
  return l;
}

/**
 * Les textes des entiers de 0 à `max` (`f(n)`), faits une fois à la création : une valeur qui paraît pour la première
 * fois en jeu (le reste d'un flocon qui baisse, une seconde du décompte) ne fabrique pas de chaîne. `texte(v)` arrondit v ;
 * hors de la table, le texte est gardé par la dernière valeur de la ligne (`r`).
 */
export function tableEntiers(f, max, lignes = 1) {
  const table = new Array(max + 1);
  for (let n = 0; n <= max; n++) table[n] = f(n);
  const hors = memoireLignes(lignes, f);
  return (v, r = 0) => {
    const n = Math.round(v);
    return n >= 0 && n <= max ? table[n] : hors(r, n);
  };
}
