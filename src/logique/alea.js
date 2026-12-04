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

// Bruit fixe : une valeur dans [0, 1) attachée à un entier (une cellule, une arête) et à une graine. Ne consomme pas le générateur.
export function bruit(i, graine) {
  let h = Math.imul((i | 0) ^ (graine | 0), 0x9E3779B1);
  h ^= h >>> 15; h = Math.imul(h, 0x85EBCA77); h ^= h >>> 13; h = Math.imul(h, 0xC2B2AE3D); h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

// Mélange en place (Fisher-Yates) avec le générateur donné.
export function melanger(tableau, alea) {
  for (let i = tableau.length - 1; i > 0; i--) { const j = alea.entier(i + 1); const t = tableau[i]; tableau[i] = tableau[j]; tableau[j] = t; }
  return tableau;
}

// Empreinte (FNV-1a, 32 bits) d'une suite de tableaux typés ou de nombres : sert à prouver que deux parties sont identiques.
export function empreinte(...parties) {
  let h = 0x811C9DC5;
  const octets = u8 => { for (let i = 0; i < u8.length; i++) { h ^= u8[i]; h = Math.imul(h, 0x01000193); } };
  const nombre = new Float64Array(1), vueNombre = new Uint8Array(nombre.buffer);
  for (const p of parties) {
    if (typeof p === 'number') { nombre[0] = p; octets(vueNombre); }
    else if (ArrayBuffer.isView(p)) octets(new Uint8Array(p.buffer, p.byteOffset, p.byteLength));
    else throw new TypeError('empreinte : tableau typé ou nombre attendu');
  }
  return h >>> 0;
}

// Puissances permises : seulement les exposants qui s'écrivent avec des produits et des racines carrées.
export const PUISSANCES = {
  0.5: u => Math.sqrt(u),
  0.75: u => { const r = Math.sqrt(u); return r * Math.sqrt(r); },
  1: u => u,
  1.25: u => u * Math.sqrt(Math.sqrt(u)),
  1.5: u => u * Math.sqrt(u),
  2: u => u * u,
};
export function puissance(exposant) {
  const f = PUISSANCES[exposant];
  if (!f) throw new RangeError(`exposant ${exposant} non permis (permis : ${Object.keys(PUISSANCES).join(', ')})`);
  return f;
}
