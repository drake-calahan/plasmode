// PLASMODE v2 — structures du réseau : les replis en option des lignes Cadran et Veines (cahier du jalon 2, § 2.4 ; § 7.3,
// tâche 6). Éteints par défaut ; le lot L les allume dans les données d'une scène ou d'un lieu, sans code neuf, en passant
// appelsReplis(options) à installerRegles (option `appels`). Ils passent par les points d'appel departOnde (pouls.js) et
// bornesVeines (veines.js), posés par la tâche 1 du lot 0a (§ 3.11) ; ni pouls.js ni veines.js ne sont touchés (§ 0.7,
// décision 26 h). Une option éteinte ne met rien dans les appels : le tic est celui du J1, au bit près.
//   echangeTournant : aux pouls pairs l'onde du cœur de départ (coeurs[0]) part du cœur ; aux pouls impairs, du pôle relié
//     de rang (pouls/2) mod n, n le nombre de gisements reliés, dans l'ordre de leur numéro (Choix de forme du § 2.4).
//     Lecture de ce lot (Choix, au rapport) : le pouls est le rang du cœur au battement ; un gisement est relié s'il
//     n'est pas épuisé et que son centre est une cellule de l'organisme reliée à la cellule du cœur par des arêtes de
//     conductance positive entre cellules de l'organisme (la connexité de composerCorps) ; l'onde part de ce centre. Les
//     autres cœurs, et le cœur de départ hors de ses battements, gardent leur cellule.
//   veines : Dmax 1 200 et Qh 3 lus par l'étape des veines (au lieu de 3 600 et 9).
//   moyeu (ligne « Seuils de détection ; structures rares ») : τDown × 3 à une jonction d'au moins 3 arêtes de D ≥
//     0,25·Dmax. Lecture de ce lot (Choix, au rapport) : une cellule de l'organisme d'où partent au moins 3 arêtes de D ≥
//     0,25·Dmax est une jonction, et ces arêtes-là descendent 3 fois plus lentement. La règle est livrée (masqueMoyeu) ;
//     aucun point d'appel du § 3.11 ne la porte dans l'étape des veines (veines.js, lot 0a) : l'option allumée lève, en
//     attendant l'arrêt du directeur (rapport du lot 0b, § 12).
// `cadre` ({ N }) : la taille de la maille, que le chargeur connaît avant le monde ; les tableaux de l'échange tournant
// sont alors créés avec la fonction, au chargement, et jamais dans un tic.

/** Les fonctions des points d'appel des replis allumés dans `options` ({ echangeTournant, veines, moyeu }), pour
 * installerRegles ; `cadre.N` : la taille de la maille (tableaux de l'échange tournant créés au chargement). */
export function appelsReplis(options = {}, cadre = {}) {
  const appels = {};
  if (options.echangeTournant) appels.departOnde = creerEchangeTournant(Number.isInteger(cadre.N) && cadre.N > 0 ? cadre.N : 0);
  if (options.veines) appels.bornesVeines = bornesVeinesRepli;
  if (options.moyeu) throw new RangeError('replis : l\'option moyeu attend son point d\'appel dans veines.js (lot 0a), à l\'arrêt du directeur');
  return appels;
}

/**
 * Règle de moyeu : marque dans `masque` (Uint8Array(4N), une case par arête) les arêtes de l'organisme qui descendent
 * 3 fois plus lentement : celles de D ≥ 0,25·Dmax qui partent d'une cellule d'où en partent au moins 3. Les autres cases
 * de l'organisme sont remises à 0. Rend le nombre d'arêtes marquées. Sans allocation.
 */
export function masqueMoyeu(monde, org, masque) {
  const id = org.id, liste = org.liste, n = org.n, proprio = monde.proprio, voisin = monde.voisin, D = monde.D;
  const seuil = 0.25 * org.P.Dmax;
  for (let a = 0; a < n; a++) { const i = liste[a]; for (let d = 0; d < 8; d++) { const j = i + voisin[d]; if (proprio[j] === id) masque[(d & 1) !== 0 ? 4 * j + (d >> 1) : 4 * i + (d >> 1)] = 0; } }
  let marquees = 0;
  for (let a = 0; a < n; a++) {
    const i = liste[a]; let fortes = 0;
    for (let d = 0; d < 8; d++) { const j = i + voisin[d]; if (proprio[j] !== id) continue; if (D[(d & 1) !== 0 ? 4 * j + (d >> 1) : 4 * i + (d >> 1)] >= seuil) fortes++; }
    if (fortes < 3) continue;
    for (let d = 0; d < 8; d++) {
      const j = i + voisin[d]; if (proprio[j] !== id) continue;
      const e = (d & 1) !== 0 ? 4 * j + (d >> 1) : 4 * i + (d >> 1);
      if (D[e] >= seuil && masque[e] === 0) { masque[e] = 1; marquees++; }
    }
  }
  return marquees;
}

/** Repli Veines (et second pas du repli Cadran) : Dmax 1 200, Qh 3. */
function bornesVeinesRepli(monde, sortie) { void monde; sortie[0] = 1200; sortie[1] = 3; }

// La fonction departOnde de l'échange tournant, avec ses tableaux de parcours : créés avec elle quand la taille de la
// maille est donnée (au chargement), sinon au premier battement impair d'un monde ; refaits seulement si la maille change
// de taille. tailleTampons() et creations() servent aux essais.
function creerEchangeTournant(N0) {
  let vus = new Int32Array(N0), pile = new Int32Array(N0), marque = 0, creations = N0 > 0 ? 1 : 0;
  departOnde.tailleTampons = () => vus.length;
  departOnde.creations = () => creations;
  return departOnde;
  function departOnde(monde, org, h, H) {
    const c = H.cellule;
    if (h !== 0 || monde.tic < H.prochain || (H.rang & 1) === 0) return c;
    const N = monde.N, proprio = monde.proprio, id = org.id;
    if (!(Number.isInteger(c) && c >= 0 && c < N) || proprio[c] !== id) return c;
    if (vus.length !== N) { vus = new Int32Array(N); pile = new Int32Array(N); marque = 0; creations++; }
    if (++marque >= 0x3fffffff) { vus.fill(0); marque = 1; }
    // les cellules de l'organisme reliées au cœur par des arêtes de conductance positive
    const D = monde.D, voisin = monde.voisin; let sp = 0;
    vus[c] = marque; pile[sp++] = c;
    while (sp > 0) {
      const i = pile[--sp];
      for (let d = 0; d < 8; d++) {
        const j = i + voisin[d]; if (proprio[j] !== id || vus[j] === marque) continue;
        const e = (d & 1) !== 0 ? 4 * j + (d >> 1) : 4 * i + (d >> 1);   // l'arête de la direction d (monde.js, arete)
        if (!(D[e] > 0)) continue;
        vus[j] = marque; pile[sp++] = j;
      }
    }
    const gis = monde.etat.gisements, L = monde.L; let n = 0;
    for (let g = 1; g < gis.length; g++) { const f = gis[g], q = f.y * L + f.x; if (!f.epuise && proprio[q] === id && vus[q] === marque) n++; }
    if (n === 0) return c;
    let rang = Math.floor(H.rang / 2) % n;
    for (let g = 1; g < gis.length; g++) {
      const f = gis[g], q = f.y * L + f.x; if (f.epuise || proprio[q] !== id || vus[q] !== marque) continue;
      if (rang === 0) return q;
      rang--;
    }
    return c;
  }
}
