// Hasard, bruit fixe et empreintes de la simulation logique.
// Règle de la logique : le même départ et les mêmes ordres donnent la même partie sur toutes les machines.
// Donc ici, et partout dans src/logique/ : pas de Math.random, pas de Date, et, parmi les fonctions de Math,
// seulement celles dont le résultat est exact partout (sqrt, abs, min, max, floor, ceil, round, trunc, imul, fround).

// Générateur à graine (mulberry32) : entiers 32 bits seulement, donc identique sur tous les moteurs.
export function creerAlea(graine) {
  let a = graine | 0;
  const alea = {
    // nombre dans [0, 1)
    suivant() { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; },
    // entier dans [0, n)
    entier(n) { return Math.floor(alea.suivant() * n); },
    // l'état se sauvegarde et se restaure (rejeu, reprise d'une partie)
    get etat() { return a; },
    set etat(v) { a = v | 0; },
  };
  return alea;
}

// Hachage entier : 32 bits non signés attachés à un entier (une cellule, une arête) et à une graine.
export function hache(i, graine) {
  let h = Math.imul((i | 0) ^ (graine | 0), 0x9E3779B1);
  h ^= h >>> 15; h = Math.imul(h, 0x85EBCA77); h ^= h >>> 13; h = Math.imul(h, 0xC2B2AE3D); h ^= h >>> 16;
  return h >>> 0;
}

// Bruit fixe : une valeur dans [0, 1) attachée à un entier et à une graine. Ne consomme pas le générateur.
export function bruit(i, graine) { return hache(i, graine) / 4294967296; }

// Mélange en place (Fisher-Yates) avec le générateur donné.
export function melanger(tableau, alea) {
  for (let i = tableau.length - 1; i > 0; i--) { const j = alea.entier(i + 1); const t = tableau[i]; tableau[i] = tableau[j]; tableau[j] = t; }
  return tableau;
}

/**
 * Tri déterministe (cahier du jalon 1, § 3.1 : aucune autre fonction de src/logique/ ne trie) : rend un nouveau tableau des
 * éléments de `t` rangés par `cle(élément)` croissante, deux clés égales gardant l'ordre de leurs indices. L'ordre est
 * total, donc le même quel que soit l'algorithme du moteur : une clé NaN vient après toutes les autres (entre elles,
 * dans l'ordre des indices) ; −0 et +0 sont égales. `t` ne change pas.
 */
export function trier(t, cle) {
  const n = t.length, c = new Array(n), ix = new Array(n);
  for (let i = 0; i < n; i++) { c[i] = cle(t[i]); ix[i] = i; }
  ix.sort((a, b) => {
    const x = c[a], y = c[b], nx = x !== x, ny = y !== y;
    if (nx !== ny) return nx ? 1 : -1;
    if (!nx && x < y) return -1;
    if (!nx && x > y) return 1;
    return a - b;
  });
  const r = new Array(n);
  for (let i = 0; i < n; i++) r[i] = t[ix[i]];
  return r;
}

// Empreinte (FNV-1a, 32 bits) d'une suite de données : sert à prouver que deux parties sont identiques.
// Accepte des nombres, des tableaux typés et des données simples (booléens, textes, listes, objets, null) ; les clés d'un
// objet sont parcourues dans l'ordre alphabétique, pour que l'empreinte ne dépende pas de l'ordre où elles ont été posées.
export function empreinte(...parties) {
  let h = 0x811C9DC5;
  const octets = u8 => { for (let i = 0; i < u8.length; i++) { h ^= u8[i]; h = Math.imul(h, 0x01000193); } };
  const nombre = new Float64Array(1), vueNombre = new Uint8Array(nombre.buffer);
  const marque = m => { h ^= m; h = Math.imul(h, 0x01000193); };
  const ajoute = p => {
    if (typeof p === 'number') { nombre[0] = p; octets(vueNombre); }
    else if (ArrayBuffer.isView(p)) octets(new Uint8Array(p.buffer, p.byteOffset, p.byteLength));
    else if (typeof p === 'boolean') marque(p ? 0xB1 : 0xB0);
    else if (p === null || p === undefined) marque(0xA0);
    else if (typeof p === 'string') { marque(0xC0); ajoute(p.length); for (let i = 0; i < p.length; i++) { const c = p.charCodeAt(i); marque(c & 255); marque(c >>> 8); } }
    else if (Array.isArray(p)) { marque(0xD0); ajoute(p.length); for (let i = 0; i < p.length; i++) ajoute(p[i]); }
    else if (typeof p === 'object') { marque(0xE0); const cles = Object.keys(p).sort(); ajoute(cles.length); for (const c of cles) { ajoute(c); ajoute(p[c]); } }
    else throw new TypeError('empreinte : donnée simple attendue (nombre, tableau typé, booléen, texte, liste, objet)');
  };
  for (const p of parties) ajoute(p);
  return h >>> 0;
}

// Puissances permises : les exposants multiples de 1/8 entre 0 et 3, qui s'écrivent avec des produits et des racines
// carrées : u^(a + b/2 + c/4 + e/8) = u^a · √u^b · ⁴√u^c · ⁸√u^e. `h8` = 8 × exposant, entier de 0 à 24.
export function puissanceHuitiemes(u, h8) {
  const entier = h8 >> 3;
  let p = entier === 0 ? 1 : entier === 1 ? u : entier === 2 ? u * u : u * u * u;
  if (h8 & 7) {
    const r1 = Math.sqrt(u);
    if (h8 & 4) p *= r1;
    if (h8 & 3) { const r2 = Math.sqrt(r1); if (h8 & 2) p *= r2; if (h8 & 1) p *= Math.sqrt(r2); }
  }
  return p;
}
/** 8 × exposant si l'exposant est un multiple de 1/8 entre 0 et 3, sinon -1. */
export function huitiemes(exposant) {
  const h = exposant * 8;
  return typeof exposant === 'number' && h === Math.round(h) && h >= 0 && h <= 24 ? h : -1;
}
// une fonction par exposant permis, créée une fois pour toutes (puissance() n'alloue rien)
const PUISSANCES = Array.from({ length: 25 }, (_, h) => u => puissanceHuitiemes(u, h));
export function puissance(exposant) {
  const h = huitiemes(exposant);
  if (h < 0) throw new RangeError(`exposant ${exposant} non permis (permis : les multiples de 1/8 entre 0 et 3)`);
  return PUISSANCES[h];
}
