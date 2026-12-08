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

/** Les fonctions des points d'appel des replis allumés dans `options` ({ echangeTournant, veines }), pour installerRegles. */
export function appelsReplis(options = {}) {
  const appels = {};
  if (options.echangeTournant) appels.departOnde = creerEchangeTournant();
  if (options.veines) appels.bornesVeines = bornesVeinesRepli;
  return appels;
}

/** Repli Veines (et second pas du repli Cadran) : Dmax 1 200, Qh 3. */
function bornesVeinesRepli(monde, sortie) { void monde; sortie[0] = 1200; sortie[1] = 3; }

// La fonction departOnde de l'échange tournant, avec ses tableaux de parcours (créés au premier battement impair d'un
// monde, refaits seulement si la maille change de taille : aucune allocation ensuite).
function creerEchangeTournant() {
  let vus = new Int32Array(0), pile = new Int32Array(0), marque = 0;
  return function departOnde(monde, org, h, H) {
    const c = H.cellule;
    if (h !== 0 || monde.tic < H.prochain || (H.rang & 1) === 0) return c;
    const N = monde.N, proprio = monde.proprio, id = org.id;
    if (!(Number.isInteger(c) && c >= 0 && c < N) || proprio[c] !== id) return c;
    if (vus.length !== N) { vus = new Int32Array(N); pile = new Int32Array(N); marque = 0; }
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
  };
}
