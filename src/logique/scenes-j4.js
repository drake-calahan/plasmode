// PLASMODE v2 — scènes du jalon 4 (lot L11, tâche 1a) : des mondes à trois nutriments (S, P, M) pour les essais de M et
// de la calcite (cahier du J4, § 3.8.1 ; J4-01, J4-11). Les conductances D y sont tenues par une étape posée juste après
// celle des veines (comme la veine tenue de sceneContact, scenes.js) : une fonction de la scène, sans état neuf ; une
// partie reprise d'un instantané la rejoue dans une scène créée avec les mêmes options.

import { creerMonde } from './monde.js';
import { installerRegles } from './regles.js';
import { creerCorps, naitre } from './corps.js';
import { poserGisement } from './sol.js';
import { placerCoeur } from './coeur.js';

/** La ligne de sceneLigneM : y, première colonne, nombre de cellules, colonne de l'arête capillaire (vers l'est), colonne de l'arête d'aval. */
export const LIGNE_M = Object.freeze({ y: 3, x0: 3, n: 24, xCapillaire: 14, xAval: 20 });

// pose l'étape `nom` juste après celle des veines
function apresVeines(monde, nom, fonction) {
  const rangV = monde.etapes.findIndex(e => e.nom === 'veines');
  monde.etapes.splice(rangV + 1, 0, { nom, fonction, periode: 1, phase: 0 });
}

/**
 * Une ligne de 24 cellules (x de 3 à 26 sur y = 3) dans une maille de 32 × 8 toute en murs ailleurs ; le cœur à l'ouest
 * (x = 3) ; un gisement inépuisable de S (1e4 par cellule, richesse 0,8, sans odeur) sous x ≤ 22 ; une calcite de rayon 1
 * à l'est (centre x = 25 : ses trois cellules de la ligne, `parCalcite` M chacune, richesse `richesseCalcite`, sans odeur).
 * Les conductances vers l'est de la ligne sont tenues à `D` (200 par défaut), sauf l'arête capillaire (de x = 14 vers
 * x = 15), tenue à `Dcapillaire` (50 par défaut : sous le seuil de M). Cellules de biomasse 1, φ 0,8 et réserve à 0,8 en S
 * et en P, φ_M et réserve de M à `phiM` (0,3) ; pas d'exploratrice, pas de migration de faim (comme sceneCordon), une pompe
 * sans coût (coutPompe 0) ; acte 0.
 * @returns {{ monde, org, capillaire: { e, i, j }, aval: { e, i, j } }}
 */
export function sceneLigneM({ graine = 1, Dcapillaire = 50, D = 200, phiM = 0.3, parCalcite = 100, richesseCalcite = 3, surcharges = {}, regles = {}, bruitLongueur = 0 } = {}) {
  const Lg = 32, Hg = 8, { y, x0, n, xCapillaire, xAval } = LIGNE_M;
  const monde = creerMonde({ largeur: Lg, hauteur: Hg, graine, nutriments: 3, bruitLongueur });
  installerRegles(monde, regles);
  monde.etat.acte = 0;
  for (let i = 0; i < monde.N; i++) monde.mur[i] = 1;
  const ligne = [];
  for (let a = 0; a < n; a++) { const i = y * Lg + x0 + a; monde.mur[i] = 0; ligne.push(i); }
  poserGisement(monde, { k: 0, x: 12, y, rayon: 10, quantite: 1e4, richesse: 0.8, odorat: 0 });
  poserGisement(monde, { k: 2, x: x0 + n - 2, y, rayon: 1, quantite: parCalcite, richesse: richesseCalcite, odorat: 0, nature: 'calcite' });
  // (coutPompe 0 : la pompe de la réserve vers le stock brûle 3 % de ce qu'elle pompe, M compris ; sans elle, le M de
  // l'amont de l'arête capillaire ne change que par ce qui la passe, ce que J4-01 (a) mesure)
  const org = creerCorps(monde, { nom: 'ligne', joueur: true, surcharges: { gExploratrice: 0, faimCoeur: -1, coutPompe: 0, ...surcharges } });
  for (const i of ligne) {
    if (!naitre(monde, org, i, 1)) continue;
    for (let k = 0; k < 2; k++) { monde.phi[k][i] = 0.8; monde.provision[k][i] = org.P.capaciteReserve[k] * 0.8; }
    monde.phi[2][i] = phiM; monde.provision[2][i] = org.P.capaciteReserve[2] * phiM;
  }
  placerCoeur(monde, org, y * Lg + x0);
  const tenir = m => {
    const Dm = m.D;
    for (let x = x0; x < x0 + n - 1; x++) Dm[4 * (y * Lg + x)] = x === xCapillaire ? Dcapillaire : D;
  };
  tenir(monde);
  apresVeines(monde, 'tenirM', tenir);
  monde.etat.cadre = [0, 0, Lg, Hg];
  const arete = x => ({ e: 4 * (y * Lg + x), i: y * Lg + x, j: y * Lg + x + 1 });
  return { monde, org, capillaire: arete(xCapillaire), aval: arete(xAval) };
}

/**
 * Le disque de M : les `cellules` cellules les plus proches du centre d'une maille de 26 × 26 (rangées comme celles de
 * sceneDisqueNourri), tout le reste en murs ; trois nutriments ; un gisement inépuisable de S (1e4 par cellule, richesse
 * 0,8, sans odeur) sous le disque ; une calcite de rayon 2 en (c + 3, c), 12 M par cellule (13 cellules, 156 M, comme la
 * calcite des données du § 4.9.1), richesse `richesseCalcite`, sans odeur (`calcite: false` : pas de calcite). Cellules de
 * biomasse 1, φ 0,8 et réserve à 0,8 en S et en P, M à 0 ; cœur au centre ; acte `acte` (0 : trésor sans plafond).
 * Conductances : `D` un nombre, toutes les arêtes des cellules du disque tenues à D à chaque tic (étape après les veines) ;
 * `Dcalcite` (avec D), les arêtes qui touchent une cellule de la calcite tenues à cette valeur ; `D: null`, le réseau libre
 * (les veines le font), parti d'un motif où l'arête vers l'est de chaque cellule vaut 150 et les trois autres 50.
 * @returns {{ monde, org, calcite }} (calcite : le numéro du gisement, −1 sans calcite)
 */
export function sceneDisqueM({ graine = 1, cellules = 120, D = 200, Dcalcite = null, calcite = true, richesseCalcite = 3, acte = 0, surcharges = {}, regles = {}, bruitLongueur = 0.15 } = {}) {
  if (D !== null && !(typeof D === 'number' && D > 0)) throw new RangeError(`sceneDisqueM : D ${D} (un nombre > 0, ou null)`);
  if (Dcalcite !== null && (D === null || !(typeof Dcalcite === 'number' && Dcalcite > 0))) throw new RangeError(`sceneDisqueM : Dcalcite ${Dcalcite} (un nombre > 0, avec D)`);
  const cote = 26, c = cote >> 1, monde = creerMonde({ largeur: cote, hauteur: cote, graine, nutriments: 3, bruitLongueur });
  installerRegles(monde, regles);
  monde.etat.acte = acte;
  const d2 = i => { const x = i % cote - c, y = ((i / cote) | 0) - c; return x * x + y * y; }, dedans = i => i % cote > 0 && i % cote < cote - 1 && i >= cote && i < monde.N - cote;
  const parCarre = new Int32Array(2 * cote * cote);
  for (let i = 0; i < monde.N; i++) if (dedans(i)) parCarre[d2(i)]++;
  let seuil = 0, avant = 0;
  while (avant + parCarre[seuil] < cellules) avant += parCarre[seuil++];
  const pris = new Uint8Array(monde.N);
  for (let i = 0, auSeuil = 0; i < monde.N; i++) {
    if (!dedans(i)) continue;
    const d = d2(i);
    if (d < seuil || (d === seuil && auSeuil++ < cellules - avant)) pris[i] = 1;
  }
  for (let i = 0; i < monde.N; i++) if (!pris[i]) monde.mur[i] = 1;
  poserGisement(monde, { k: 0, x: c, y: c, rayon: cote, quantite: 1e4, richesse: 0.8, odorat: 0 });
  const g = calcite ? poserGisement(monde, { k: 2, x: c + 3, y: c, rayon: 2, quantite: 12, richesse: richesseCalcite, odorat: 0, nature: 'calcite' }) : -1;
  const org = creerCorps(monde, { nom: 'disqueM', joueur: true, surcharges });
  for (let i = 0; i < monde.N; i++) {
    if (!pris[i] || !naitre(monde, org, i, 1)) continue;
    for (let k = 0; k < 2; k++) { monde.phi[k][i] = 0.8; monde.provision[k][i] = org.P.capaciteReserve[k] * 0.8; }
  }
  placerCoeur(monde, org, c * cote + c);
  const voisin = monde.voisin, N = monde.N;
  if (D === null) {
    for (let i = 0; i < N; i++) if (pris[i]) for (let d = 0; d < 4; d++) monde.D[4 * i + d] = d === 0 ? 150 : 50;
  } else {
    const tenir = m => {
      const Dm = m.D, gis = m.gisement;
      for (let i = 0; i < N; i++) {
        if (!pris[i]) continue;
        for (let d = 0; d < 4; d++) {
          const j = i + voisin[2 * d];
          Dm[4 * i + d] = Dcalcite !== null && (gis[i] === g || (j >= 0 && j < N && gis[j] === g)) ? Dcalcite : D;
        }
      }
    };
    tenir(monde);
    apresVeines(monde, 'tenirM', tenir);
  }
  monde.etat.cadre = [0, 0, cote, cote];
  return { monde, org, calcite: g };
}
