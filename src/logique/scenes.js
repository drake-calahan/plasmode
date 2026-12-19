// PLASMODE v2 — scènes de référence : des mondes tout prêts pour les tests, les mesures et les images.
// La scène de référence est celle du prototype « morphologie » : une boîte ronde, 9 grains de sucre, un corps de
// départ de 13 cellules au centre, et un joueur scripté qui vise le grain non touché le plus proche du corps.
// Deux autres scènes : deux organismes qui se disputent les 9 grains de la même boîte, et un organisme à deux nutriments
// dont les gisements de sucre sont loin de ceux du second nutriment ; leurs joueurs scriptés passent par la commande
// appeler (creerJoueurIntentions). Et le cordon large de l'expérience 1a du prototype, qui se résorbe en un tronc.

import { creerMonde, executeur, soumettre } from './monde.js';
import { marquerRivale, SOUCHE_CARMIN } from './rivales/carmin.js';
import { installerRegles } from './regles.js';
import { creerCorps, naitre } from './corps.js';
import { poserGisement, recalculerOdeur } from './sol.js';
import { placerCoeur } from './coeur.js';
import { recalculerAttrait, appelerEpingle, typeDeCible, nouveauJeton, VERROUILLE } from './intention.js';
import { SOUCHE_LICHEN } from './rivales/lichen.js';
import { organismeDe, celluleValide, refuser, notionOuverte } from './commandes.js';
import { trier } from './alea.js';
import { chargerLieu } from './lieux/charger.js';
import { poserColonie } from './retenue.js';
import { installerPhage } from './rivales/phage.js';
import { fabriquerSite, poserScore, ETATS_SITE } from './organes/sites-organe.js';
import { basculerSphincter } from './organes/vouer.js';
import { poserTypeTissu } from './tissu.js';
import { TYPES_STRUCTURE } from './trame-format.js';

/** Les 9 grains de la partie de référence : [x, y, rayon, quantité par cellule]. */
export const GRAINS9 = [[60, 45, 2, 60], [38, 30, 3, 60], [84, 28, 3, 60], [88, 62, 3, 60], [40, 66, 3, 60], [60, 14, 2, 50], [26, 48, 2, 50], [62, 78, 2, 50], [96, 44, 2, 50]];

/** Murs hors du disque de centre (cx, cy) et de rayon R. */
export function boiteRonde(monde, cx, cy, R) {
  const { L, H, mur } = monde;
  for (let y = 0; y < H; y++) for (let x = 0; x < L; x++) if ((x - cx) * (x - cx) + (y - cy) * (y - cy) > R * R) mur[y * L + x] = 1;
}

/**
 * Corps de départ : un disque de rayon r autour de (cx, cy), de biomasse m, nourri (concentration phi, réserve remplie
 * au niveau psi pour chaque nutriment) ; le cœur est au centre. À faire avant le premier tic (matière initiale). Le
 * disque est rogné à la maille (ni mur ni cellule déjà prise). Le centre doit être une cellule libre de la maille et r un
 * entier positif ou nul : sinon une erreur est levée et rien n'est semé.
 */
export function semer(monde, org, cx, cy, r, { phi = 1.2, m = 1, psi = 1 } = {}) {
  const P = org.P, L = monde.L, H = monde.H;
  if (!(Number.isInteger(r) && r >= 0)) throw new RangeError(`semer : rayon ${r} (un entier positif ou nul)`);
  if (!(typeof m === 'number' && Number.isFinite(m) && m >= 0)) throw new RangeError(`semer : biomasse ${String(m)} (un nombre fini positif ou nul)`);
  if (!celluleValide(monde, cx, cy)) throw new RangeError(`semer : centre (${cx}, ${cy}) hors de la maille`);
  const centre = cy * L + cx;
  if (monde.mur[centre] || monde.proprio[centre]) throw new Error(`semer : le centre (${cx}, ${cy}) est un mur ou une cellule déjà prise`);
  for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) {
    const X = cx + x, Y = cy + y;
    if (x * x + y * y > r * r || X < 0 || Y < 0 || X >= L || Y >= H) continue;
    const i = Y * L + X;
    if (!naitre(monde, org, i, m)) continue;
    for (let k = 0; k < monde.K; k++) { monde.phi[k][i] = phi; monde.provision[k][i] = P.capaciteReserve[k] * m * psi; }
  }
  placerCoeur(monde, org, centre);
}

/**
 * Commande de scène `{ type: 'viser', org, x, y }` : la cible unique du joueur scripté du prototype (x < 0 : plus de
 * cible). Elle remplace la cible précédente et s'ajoute aux intentions de l'organisme dans son attrait ; à la
 * différence d'une intention, elle n'est pas retirée quand le corps l'atteint (le joueur scripté choisit lui-même
 * quand changer de cible, comme dans le prototype). Refus : 'notion fermée' (notion d'outil visee, cahier du jalon 1,
 * § 3.4), puis ceux de la commande appeler, sauf le mur et la portée.
 */
export function installerVisee(monde) {
  executeur(monde, 'viser', (m, c) => {
    if (!notionOuverte(m, 'visee')) { refuser(m, c, 0, 'notion fermée'); return; }
    const org = organismeDe(m, c); if (!org) return;
    if (typeof c.x === 'number' && c.x < 0) org.etat.visee = -1;
    // | 0 : un petit entier, même quand x et y arrivent en décimaux entiers (7.0) ; un champ visee qui passerait d'un
    // petit entier à un décimal changerait la forme de org.etat et désoptimiserait tout ce qui le lit (tâche 12)
    else if (celluleValide(m, c.x, c.y)) org.etat.visee = (c.y * m.L + c.x) | 0;
    else { refuser(m, c, org.id, 'coordonnées invalides'); return; }
    recalculerAttrait(m, org);
  });
}

/**
 * La scène de référence du prototype : boîte ronde 120 × 90 (rayon 42), 9 grains, corps de 13 cellules, graine 7.
 * `bruitLongueur` : bruit des longueurs d'arêtes du monde (0 : la maille exacte du prototype). `notions` : les notions
 * ouvertes (null : toutes celles du J1 ; creerPartie, au lot A, ouvre celles de la table du § 2.2, appel et visee).
 * `grains` : la liste des grains [x, y, rayon, quantité] (GRAINS9 par défaut ; tools/anisotropie.mjs --tourner y passe
 * les grains tournés autour du départ, arbitrage 1 du directeur sur le lot 0b).
 * @returns {{ monde, org }} le monde (règles installées, commande `viser` comprise) et l'organisme du joueur.
 */
export function sceneReference({ graine = 7, surcharges = {}, quota = 1, regles = {}, bruitLongueur = 0, notions = null, grains = GRAINS9, souche = 1 } = {}) {
  if (souche !== 1 && souche !== 2) throw new RangeError(`sceneReference : souche ${souche} (1 ou 2)`);
  const monde = creerMonde({ largeur: 120, hauteur: 90, graine, nutriments: 1, bruitLongueur, notions });
  installerRegles(monde, regles);
  installerVisee(monde);
  boiteRonde(monde, 60, 45, 42);
  for (const [x, y, rayon, q] of grains) poserGisement(monde, { k: 0, x, y, rayon, quantite: q * quota, richesse: 1.5, odorat: 6 });
  const org = creerCorps(monde, { nom: 'joueur', joueur: true, surcharges });
  // option souche 2 (cahier du jalon 2, § 2.2 ; J2-12) : l'organisme suit la règle d'Azur (lue par les règles de la souche)
  org.etatJ2.souche = souche;
  semer(monde, org, 60, 45, 2);
  monde.etat.cadre = [16, 1, 105, 90];   // la partie utile de la maille, pour les images
  return { monde, org };
}

/**
 * Joueur scripté du prototype : toutes les 2 s (tic de reste 1), si sa cible est atteinte (une cellule de l'organisme
 * sur le centre du grain), épuisée ou absente, il vise le grain non touché le plus proche d'une cellule du corps.
 * Il ne garde rien : sa cible est org.etat.visee, posée par la commande `viser`. Appeler tic() avant chaque avancer().
 */
export function creerJoueurPrototype(monde, org) {
  const gisements = () => monde.etat.gisements;
  const touche = g => monde.proprio[g.y * monde.L + g.x] === org.id;
  const reste = g => {
    const r = monde.reserve[g.k]; let s = 0;
    for (let y = -g.rayon; y <= g.rayon; y++) for (let x = -g.rayon; x <= g.rayon; x++) s += r[(g.y + y) * monde.L + g.x + x];
    return s;
  };
  return {
    tic() {
      if (monde.tic % 20 !== 1) return;
      const v = org.etat.visee, liste = gisements();
      if (v >= 0) { const g = liste.find(g => g && g.y * monde.L + g.x === v); if (g && !touche(g) && reste(g) > 0) return; }
      let best = null, bd = 1e9;
      for (const g of liste) {
        if (!g || touche(g) || reste(g) <= 0) continue;
        let d = 1e9;
        for (let a = 0; a < org.n; a++) { const i = org.liste[a], dx = i % monde.L - g.x, dy = ((i / monde.L) | 0) - g.y, dd = dx * dx + dy * dy; if (dd < d) d = dd; }
        if (d < bd) { bd = d; best = g; }
      }
      if (best) soumettre(monde, { type: 'viser', org: org.id, x: best.x, y: best.y });
      else if (v >= 0) soumettre(monde, { type: 'viser', org: org.id, x: -1, y: -1 });
    },
  };
}

/**
 * Joueur scripté à intentions, pour les scènes à plusieurs organismes ou nutriments : toutes les 2 s (tic de reste
 * `phase`), si l'organisme n'a plus d'intention, il appelle le gisement non épuisé le plus proche d'une de ses cellules
 * dont le centre n'est occupé par aucun organisme. Avec plusieurs nutriments, il va d'abord chercher ceux qu'il n'a
 * encore jamais extraits, puis celui qui lui manque le plus (réserve et stock mobile du corps, recomptés à la décision,
 * rapportés à la composition du tissu). Son intention est rappelée si le gisement s'épuise ou si un autre organisme en occupe le
 * centre. Il ne garde rien : il lit le monde.
 */
export function creerJoueurIntentions(monde, org, { phase = 1 } = {}) {
  const L = monde.L, centre = g => g.y * L + g.x;
  const distance2 = g => {
    let d = 1e18;
    for (let a = 0; a < org.n; a++) { const i = org.liste[a], dx = i % L - g.x, dy = ((i / L) | 0) - g.y, dd = dx * dx + dy * dy; if (dd < d) d = dd; }
    return d;
  };
  const libre = g => g && !g.epuise && g.reste > 0 && monde.proprio[centre(g)] === 0;
  // réserve et stock mobile du nutriment k dans le corps, recomptés depuis le monde à la décision (mineur de la
  // contre-épreuve, arbitrage 5 du directeur sur la correction du lot A : le joueur ne garde aucun état caché, et un
  // joueur neuf posé sur un monde restauré décide comme celui qui a joué depuis le début)
  const stockLibre = k => {
    const P = org.P, m = monde.m, vol = monde.vol, phi = monde.phi[k], prov = monde.provision[k], cap = P.capacite[k], capV = P.capaciteVeine[k];
    let mobile = 0, provision = 0;
    for (let a = 0; a < org.n; a++) { const i = org.liste[a]; mobile += (cap * m[i] + capV * vol[i]) * monde.facteurC[i] * phi[i]; provision += prov[i]; }
    return provision + mobile;
  };
  return {
    tic() {
      if (monde.tic % 20 !== phase || org.n === 0) return;
      const E = org.etat, G = monde.etat.gisements;
      if (E.intentions.length > 0) {
        const t = E.intentions[0], g = G.find(g => g && g.x === t.x && g.y === t.y);
        const perdue = !g || g.epuise || (monde.proprio[t.y * L + t.x] !== 0 && monde.proprio[t.y * L + t.x] !== org.id);
        if (perdue) soumettre(monde, { type: 'rappeler', org: org.id, tout: true });
        return;
      }
      const P = org.P;
      const manque = k => E.cumul.extrait[k] === 0 ? -1e18 + k : P.composition[k] > 0 ? stockLibre(k) / P.composition[k] : 1e18;
      // (trier : par manque croissant, deux manques égaux dans l'ordre des nutriments, le même résultat sur tout moteur)
      const nutriments = trier([...Array(monde.K).keys()].filter(k => G.some(g => libre(g) && g.k === k)), manque);
      if (nutriments.length === 0) return;
      let best = null, bd = 1e18;
      for (const g of G) { if (!libre(g) || g.k !== nutriments[0]) continue; const d = distance2(g); if (d < bd) { bd = d; best = g; } }
      if (best) soumettre(monde, { type: 'appeler', org: org.id, x: best.x, y: best.y });
    },
  };
}

/**
 * Deux organismes dans la boîte ronde aux 9 grains de la partie de référence : l'un part de l'ouest, l'autre de l'est,
 * chacun avec son joueur scripté à intentions. Une cellule de l'autre organisme est un obstacle, comme un mur.
 * `surcharges2` : paramètres du second (les mêmes que le premier par défaut). `bruitLongueur` : celui du monde (monde.js).
 * @returns {{ monde, orgs, joueurs }}
 */
export function sceneDeuxOrganismes({ graine = 7, surcharges = {}, surcharges2 = surcharges, regles = {}, bruitLongueur = 0 } = {}) {
  const monde = creerMonde({ largeur: 120, hauteur: 90, graine, nutriments: 1, bruitLongueur });
  installerRegles(monde, regles);
  boiteRonde(monde, 60, 45, 42);
  for (const [x, y, rayon, q] of GRAINS9) poserGisement(monde, { k: 0, x, y, rayon, quantite: q, richesse: 1.5, odorat: 6 });
  const a = creerCorps(monde, { nom: 'ouest', joueur: true, surcharges }), b = creerCorps(monde, { nom: 'est', surcharges: surcharges2 });
  semer(monde, a, 32, 40, 2); semer(monde, b, 88, 50, 2);
  monde.etat.cadre = [16, 1, 105, 90];
  return { monde, orgs: [a, b], joueurs: [creerJoueurIntentions(monde, a, { phase: 1 }), creerJoueurIntentions(monde, b, { phase: 11 })] };
}

/** Gisements de la scène à deux nutriments : [nutriment, x, y, rayon, quantité par cellule]. Le sucre à l'ouest, le second nutriment à l'est. */
export const GISEMENTS2 = [
  [0, 35, 35, 2, 60], [0, 14, 18, 3, 60], [0, 16, 54, 3, 60], [0, 30, 10, 2, 50],
  [1, 64, 34, 3, 30], [1, 90, 48, 3, 30], [1, 106, 22, 3, 30], [1, 116, 52, 2, 30],
];

/**
 * Un organisme et deux nutriments : une boîte de 140 × 70, les gisements de sucre (nutriment 0) à l'ouest, ceux du
 * second nutriment (nutriment 1) à l'est (le plus proche à 29 cellules du corps de départ, les autres de 55 à 85).
 * Refondue au jalon 3 (lot C1, Divergence D-1 du cahier, partie 1 § 2.5) : le tissu ordinaire ne contient que du sucre
 * (composition [1,5 ; 0]) ; le second nutriment est P, qui périt (J3-01) et n'entre que dans les organes et la cuirasse
 * (J3-02). Au J2, le tissu contenait les deux (composition 1,5 et 0,5 : construire exigeait les deux parts) et le corps
 * de départ de 29 cellules (disque de rayon 3) portait ce qu'il lui fallait de second nutriment pour pousser jusqu'au
 * premier gisement de l'est : les essais qui reposent sur ce corps-là le posent par CORPS_J2 (tests/aides.mjs). Son joueur scripté appelle d'abord un gisement du nutriment qu'il n'a jamais extrait, puis celui
 * qui lui manque le plus.
 * @returns {{ monde, org, joueurs }}
 */
export function sceneDeuxNutriments({ graine = 7, surcharges = {}, regles = {} } = {}) {
  const monde = creerMonde({ largeur: 140, hauteur: 70, graine, nutriments: 2 });
  installerRegles(monde, regles);
  for (const [k, x, y, rayon, q] of GISEMENTS2) poserGisement(monde, { k, x, y, rayon, quantite: q, richesse: 1.5, odorat: 6 });
  const org = creerCorps(monde, { nom: 'joueur', joueur: true, surcharges });
  semer(monde, org, 35, 35, 3);
  monde.etat.cadre = [0, 0, 140, 70];
  return { monde, org, joueurs: [creerJoueurIntentions(monde, org)] };
}

/**
 * Le cordon large de l'expérience 1a du prototype : une bande de tissu de 11 × 52 cellules (x de 20 à 71, y de 15 à 25 ;
 * biomasse 0,5, φ 0,8, réserve à 80 % de sa capacité) entre un gisement inépuisable en (68, 20) et le cœur, fixe, en
 * (22, 20) ; pas d'exploratrice. `deuxGisements` : un second gisement inépuisable sous le cœur, si bien que la bande
 * relie deux gisements servis. Sans exploratrice, la partie ne tire rien au hasard : la graine n'y change rien, sauf
 * avec `bruitLongueur` > 0 (bruit des longueurs d'arêtes, tiré à la graine ; 0 : la maille exacte du prototype).
 * @returns {{ monde, org }}
 */
export function sceneCordon({ graine = 7, deuxGisements = false, surcharges = {}, regles = {}, bruitLongueur = 0 } = {}) {
  const monde = creerMonde({ largeur: 90, hauteur: 40, graine, nutriments: 1, bruitLongueur });
  installerRegles(monde, regles);
  poserGisement(monde, { k: 0, x: 68, y: 20, rayon: 3, quantite: 1e7, richesse: 1.5, odorat: 0 });
  if (deuxGisements) poserGisement(monde, { k: 0, x: 22, y: 20, rayon: 3, quantite: 1e7, richesse: 1.5, odorat: 0 });
  const org = creerCorps(monde, { nom: 'cordon', joueur: true, surcharges: { gExploratrice: 0, faimCoeur: -1, ...surcharges } });
  for (let y = 15; y <= 25; y++) for (let x = 20; x <= 71; x++) {
    const i = y * monde.L + x;
    if (naitre(monde, org, i, 0.5)) { monde.phi[0][i] = 0.8; monde.provision[0][i] = org.P.capaciteReserve[0] * 0.5 * 0.8; }
  }
  placerCoeur(monde, org, 20 * monde.L + 22);
  monde.etat.cadre = [14, 8, 78, 33];
  return { monde, org };
}

/**
 * Le disque nourri de J1-27 (cahier du jalon 1, § 2.2) : les `cellules` cellules libres les plus proches du centre
 * d'une maille de 26 × 26, rangées par (dx² + dy², indice), de biomasse 1, posées sur un gisement inépuisable de richesse
 * `phi` qui tient leur concentration et leurs réserves vers ce niveau (φ ≈ 0,8) ; tout le reste de la maille est mur,
 * si bien qu'aucune pointe ne trouve de voisine libre et que le disque garde ses cellules. Concentration de départ
 * `phi`, réserves au niveau `phi` de leur capacité ordinaire ; cœur au centre ; acte `acte` (1 : plafond du trésor
 * [60, 0, 0], monde.etat.acte, coeur.js). `bruitLongueur` : bruit des longueurs d'arêtes, tiré à la graine (0,15 par
 * défaut, la valeur du jeu : la graine change la partie, arbitrage 6 du directeur sur le lot 0a ; 0 : la maille exacte).
 * `nutriments` (lot C3 du J3, J3-08 point 3 b) : 1 par défaut ; à 2, le disque est aussi nourri en P, de la même façon
 * (un gisement inépuisable de P de richesse `phi` sur les mêmes cellules ; concentration et réserves de P au niveau
 * `phi`).
 * @returns {{ monde, org }}
 */
export function sceneDisqueNourri({ graine = 1, cellules = 200, phi = 0.8, acte = 1, nutriments = 1, surcharges = {}, regles = {}, bruitLongueur = 0.15 } = {}) {
  if (nutriments !== 1 && nutriments !== 2) throw new RangeError(`sceneDisqueNourri : nutriments ${nutriments} (1 ou 2)`);
  const cote = 26, c = cote >> 1, monde = creerMonde({ largeur: cote, hauteur: cote, graine, nutriments, bruitLongueur });
  installerRegles(monde, regles);
  monde.etat.acte = acte;
  // les cellules de la maille (hors du bord) par carré de la distance au centre, puis par indice croissant : celles des
  // plus petits carrés, et au carré du seuil les premières par indice, jusqu'à en avoir `cellules`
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
  for (let k = 0; k < nutriments; k++) poserGisement(monde, { k, x: c, y: c, rayon: cote, quantite: 1e4, richesse: phi, odorat: 0 });
  const org = creerCorps(monde, { nom: 'disque', joueur: true, surcharges });
  for (let i = 0; i < monde.N; i++) {
    if (!pris[i] || !naitre(monde, org, i, 1)) continue;
    for (let k = 0; k < nutriments; k++) { monde.phi[k][i] = phi; monde.provision[k][i] = org.P.capaciteReserve[k] * phi; }
  }
  placerCoeur(monde, org, c * cote + c);
  monde.etat.cadre = [0, 0, cote, cote];
  return { monde, org };
}

/** Les bornes de sceneGrandCorps (lot C4 du J3) : 10 à 8 000 cellules (le disque tient dans l'intérieur de 98 × 98), K de 1 à 3. */
export const GRAND_CORPS = Object.freeze({ cote: 100, celluleMin: 10, celluleMax: 8000 });

/**
 * La scène `grandCorps` de J3-14 (cahier du jalon 3, partie 1 : J3-14 et § 5.1 ; lot C4) : la mesure du tic à 5 000
 * cellules. Une maille de 100 × 100 (10 000 sites) ; les `cellules` cellules les plus proches du centre (50, 50), rangées
 * par (dx² + dy², indice) comme celles de sceneDisqueNourri, forment le corps ; tout le reste est mur, si bien que le
 * corps ne pousse nulle part. Chaque nutriment k < K a un gisement inépuisable (1e4 par cellule, richesse φ 0,8, sans
 * odeur) sous tout le disque, et chaque cellule naît nourrie (biomasse 1, φ 0,8, réserves à 0,8) : le sol nourrit le corps
 * en S et en P (K ≥ 2) assez pour qu'il ne se résorbe pas (J1-23 : sans nourriture, le disque de 5 000 cellules tombait à
 * 1 597). Le cœur est au centre. Acte I à K = 1, acte II sinon (à K = 3, la scène de la partie 5, J3-104, garde l'acte
 * II). Bruit des longueurs 0,15 par défaut (la valeur du jeu : la graine change la maille).
 * @returns {{ monde, org }}
 */
export function sceneGrandCorps({ graine = 1, cellules = 5000, K = 2, phi = 0.8, bruitLongueur = 0.15, surcharges = {}, regles = {} } = {}) {
  if (!(Number.isInteger(cellules) && cellules >= GRAND_CORPS.celluleMin && cellules <= GRAND_CORPS.celluleMax)) throw new RangeError(`sceneGrandCorps : cellules ${cellules} (un entier de ${GRAND_CORPS.celluleMin} à ${GRAND_CORPS.celluleMax})`);
  if (!(Number.isInteger(K) && K >= 1 && K <= 3)) throw new RangeError(`sceneGrandCorps : K ${K} (1 à 3)`);
  const cote = GRAND_CORPS.cote, c = cote >> 1;
  const monde = creerMonde({ largeur: cote, hauteur: cote, graine, nutriments: K, bruitLongueur });
  installerRegles(monde, regles);
  monde.etat.acte = K === 1 ? 1 : 2;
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
  for (let k = 0; k < K; k++) poserGisement(monde, { k, x: c, y: c, rayon: cote, quantite: 1e4, richesse: phi, odorat: 0 });
  const org = creerCorps(monde, { nom: 'grandCorps', joueur: true, surcharges });
  for (let i = 0; i < monde.N; i++) {
    if (!pris[i] || !naitre(monde, org, i, 1)) continue;
    for (let k = 0; k < K; k++) { monde.phi[k][i] = phi; monde.provision[k][i] = org.P.capaciteReserve[k] * phi; }
  }
  placerCoeur(monde, org, c * cote + c);
  monde.etat.cadre = [0, 0, cote, cote];
  return { monde, org };
}

/**
 * La scène `barre` de J1-09 (cahier du jalon 1, § 2.2 et § 2.3) : une maille de 60 × 20, toute en murs sauf une barre de
 * 40 × 5 (x de 10 à 49, y de 8 à 12) ; la goutte de 200 cellules la remplit et le cœur est en (12, 10) ; aucun gisement ;
 * la notion « coupe » seule ouverte ; acte I (plafond du trésor [60, 0, 0], 2 jetons) ; maille exacte (bruitLongueur 0).
 * Les cellules de la goutte sont celles du départ d'un lieu (§ 4.3) : biomasse 0,6, φ 0,5, réserve 0,5·capR·m de chaque
 * nutriment, ne0 = −(i mod 4) (les notes des pointes étalées sur quatre tics), trésor 0. Les coupes passent par le
 * journal (soumettre) : coupe A de (44, 8) à (44, 12), qui laisse 20 cellules sans cœur ; coupe B de (22, 8) à (22, 12),
 * qui en laisse 55 avec le cœur et 130 sans.
 * @returns {{ monde, org }}
 */
export function sceneBarre({ graine = 1, surcharges = {}, regles = {} } = {}) {
  const monde = creerMonde({ largeur: 60, hauteur: 20, graine, nutriments: 1, notions: ['coupe'] });
  installerRegles(monde, regles);
  monde.etat.acte = 1;
  const L = monde.L;
  for (let i = 0; i < monde.N; i++) { const x = i % L, y = (i / L) | 0; if (x < 10 || x > 49 || y < 8 || y > 12) monde.mur[i] = 1; }
  const org = creerCorps(monde, { nom: 'barre', joueur: true, surcharges }), P = org.P;
  // la goutte : les 200 cellules libres les plus proches du départ, rangées par (dx² + dy², indice) ; ici toute la barre
  const libres = [];
  for (let i = 0; i < monde.N; i++) if (!monde.mur[i]) libres.push(i);
  const goutte = trier(libres, i => { const dx = i % L - 12, dy = ((i / L) | 0) - 10; return dx * dx + dy * dy; }).slice(0, 200);
  for (const i of goutte) {
    if (!naitre(monde, org, i, 0.6)) continue;
    monde.ne[i] = monde.tic - (i % 4);
    for (let k = 0; k < monde.K; k++) { monde.phi[k][i] = 0.5; monde.provision[k][i] = 0.5 * P.capaciteReserve[k] * 0.6; }
  }
  placerCoeur(monde, org, 10 * L + 12);
  monde.etat.cadre = [0, 0, 60, 20];
  return { monde, org };
}

/** Le flocon cible de la scène `appel` (J1-03) : 13 cellules (rayon 2) en (92, 52), à 40 cellules du centre. */
export const CIBLE_APPEL = Object.freeze({ x: 92, y: 52 });

/**
 * La scène `appel` de J1-03 (cahier du jalon 1, § 2.2 et § 2.3) : la boîte d'Éveil (maille 104 × 104, boîte ronde de
 * centre (52, 52) et de rayon 50) ; F0 d'Éveil sous la goutte (§ 4.2, mêmes données : rayon 2, 23 S par cellule, richesse
 * 1,5, odorat 6 ; arbitrage 1 du directeur sur le rapport du lot A : sans lui, la goutte meurt de faim avant tout contact
 * et la scène mesure la faim, pas l'Appel) ; le flocon cible de 13 cellules (rayon 2) en (92, 52), à 40 cellules du
 * centre, 55 S par cellule (715 S), richesse 1,5, odorat 6 ; la goutte de 40 cellules au centre (§ 4.3) ; acte I,
 * Curiosité 1, notion « appel » seule ; maille exacte (bruitLongueur 0) ; ni fin datée ni objectif. Chargée comme un lieu :
 * F0 porte le numéro 0 du lieu, le flocon cible le numéro 1 (cibleAppel rend son numéro dans le monde).
 * @returns {{ monde, org }}
 */
export function sceneAppel({ graine = 1, bruitLongueur = 0 } = {}) {
  const monde = chargerLieu({
    nom: 'appel', refLieu: 2000, acte: 1, largeur: 104, hauteur: 104,
    murs: { boiteRonde: { cx: 52, cy: 52, rayon: 50 } }, depart: { x: 52, y: 52 }, goutte: 40,
    gisements: [
      { numero: 0, x: 52, y: 52, rayon: 2, parCellule: 23, richesse10: 15, odorat: 6 },
      { numero: 1, x: CIBLE_APPEL.x, y: CIBLE_APPEL.y, rayon: 2, parCellule: 55, richesse10: 15, odorat: 6 },
    ],
    notions: ['appel'], fin: null, objectif: null, observateur: null, vigilanceDepart: 0, curiositeDepart: 1, zonesCachees: [],
  }, { graine, bruitLongueur });
  return { monde, org: monde.organismes[1] };
}

/** Le numéro, dans le monde (monde.gisement), du flocon cible de la scène `appel` ; −1 s'il n'y est pas. */
export function cibleAppel(monde) {
  for (const g of monde.etat.gisements) if (g && g.x === CIBLE_APPEL.x && g.y === CIBLE_APPEL.y) return g.numero;
  return -1;
}

/**
 * La scène `disque` (§ 2.2), déplacée de tools/perf.mjs : un corps en disque d'environ `cellules` cellules (φ 1,2,
 * réserve pleine) dans une boîte ronde de 10 cellules de plus de rayon, 6 gisements de rayon 3 (60 S par cellule) à 0,6 R
 * du centre, nutriments alternés sur K ; maille exacte. `regles` : options d'installerRegles ; graine 11 par défaut (celle
 * des mesures de temps du J0).
 * @returns {{ monde, org }}
 */
export function sceneDisque(cellules, K, surcharges = {}, regles = {}, graine = 11) {
  const R = Math.round(Math.sqrt(cellules / Math.PI)), cote = 2 * R + 24, c = cote >> 1;
  const monde = creerMonde({ largeur: cote, hauteur: cote, graine, nutriments: K });
  installerRegles(monde, regles);
  boiteRonde(monde, c, c, R + 10);
  // les 6 gisements aux angles g·60° (cosinus et sinus exacts : la logique n'appelle pas Math.cos, alea.js)
  const s3 = Math.sqrt(3) / 2, COS = [1, 0.5, -0.5, -1, -0.5, 0.5], SIN = [0, s3, s3, 0, -s3, -s3];
  for (let g = 0; g < 6; g++) {
    const x = Math.round(c + 0.6 * R * COS[g]), y = Math.round(c + 0.6 * R * SIN[g]);
    poserGisement(monde, { k: g % K, x, y, rayon: 3, quantite: 60, richesse: 1.5, odorat: 6 });
  }
  const org = creerCorps(monde, { nom: 'disque', joueur: true, surcharges });
  semer(monde, org, c, c, R, { phi: 1.2, psi: 1 });
  return { monde, org };
}

// ---------------------------------------------------------------- scènes du J2 (cahier du jalon 2, § 2.2)

// une goutte de `n` cellules : les n cellules libres les plus proches de (cx, cy), rangées par (dx² + dy², indice)
function goutte(monde, cx, cy, n) {
  const L = monde.L, libres = [];
  for (let i = 0; i < monde.N; i++) if (!monde.mur[i] && !monde.proprio[i]) libres.push(i);
  return trier(libres, i => { const dx = i % L - cx, dy = ((i / L) | 0) - cy; return dx * dx + dy * dy; }).slice(0, n);
}

// fait naître les cellules (une liste d'indices) pour org, biomasse m, concentration phi, réserve au niveau psi
function peupler(monde, org, cellules, { m = 0.6, phi = 0.5, psi = 0.5 } = {}) {
  const P = org.P;
  for (const i of cellules) {
    if (!naitre(monde, org, i, m)) continue;
    for (let k = 0; k < monde.K; k++) { monde.phi[k][i] = phi; monde.provision[k][i] = psi * P.capaciteReserve[k] * m; }
  }
}

/**
 * Les paramètres de la scène miroir (b = 0 à part) : bruit des pointes nul, solveur à 1e-12, et les exploratrices éteintes
 * par gExploratrice 0, la valeur de la Curiosité 0 (parametres.js, REGLAGES), dans les BORNES : leur élection par blocs
 * de la maille n'est pas symétrique par x ↔ 59 − x et rompait le miroir au tic 233 (rapport du lot 0a, Divergence).
 * Employés par tests/contact.test.mjs (J2-01 a).
 */
export const MIROIR_FIXE = Object.freeze({ wBruit: 0, tolerance: 1e-12, gExploratrice: 0 });

/**
 * Cibles de l'Appel du tic 0 de l'attaquante dans la scène contact, option attaque (décision 63 du cahier du jalon 2,
 * § 0.11) : au-delà du front, au milieu de la barre de la défenseuse ((45, 10) dans la barre de l'organisme 2, x de 35 à 54 ;
 * (14, 10), son image par x ↔ 59 − x, dans celle de l'organisme 1), pour qu'elle ne soit jamais atteinte avant la percée
 * (première cellule de l'attaquante à 5 cellules au-delà du premier contact, vers x = 35 ou x = 24), comme en jeu.
 * Indice : le numéro de l'attaquante.
 */
export const CIBLES_ATTAQUE = Object.freeze([null, Object.freeze([45, 10]), Object.freeze([14, 10])]);

/**
 * Le couloir de la scène contact, option couloir (décision 68 du cahier du jalon 2, § 0.12) : murs aux lignes y ≤ 7 et
 * y ≥ 13, sur toute la largeur ; seules les lignes de la barre, y de 8 à 12, restent libres, et la percée doit passer par
 * la morsure au lieu de contourner la barre par le sol libre.
 */
export const MURS_COULOIR = Object.freeze([7, 13]);

/**
 * La scène `contact` du J2 (cahier du jalon 2, § 2.2 ; J2-01, J2-02a). **Choix** du cahier : maille 60 × 20 sans mur (hors
 * du bord) ; deux barres de 20 × 5 cellules, y de 8 à 12, x de 5 à 24 (organisme 1, cœur en (6, 10)) et de 35 à 54
 * (organisme 2, Azur, cœur en (53, 10)) ; symétrique par x ↔ 59 − x. Au tic 0, chaque barre pousse vers l'autre par un
 * Appel : l'organisme 1 sur (29, 10), l'organisme 2 sur (30, 10). φ des barres tenu par un gisement de 1 000 S, de rayon 1,
 * centré sous chaque cœur. Options : paroi [p1, p2] et morsure [b1, b2] (org.etatJ2, lues par la règle du contact), veine D
 * (une veine de calibre D sur la ligne y = 10 du corps 2), tenirVeine (cette veine tenue à D à chaque tic, état déclaré
 * monde.etat.veineTenue : décision 43), miroir (b = 0, bruit des pointes nul, solveur à 1e-12 ; sans veine ; l'organisme 2
 * y est de souche 3), attaque (1 ou 2 : l'Appel du tic 0 de cet organisme vise CIBLES_ATTAQUE[attaque], au-delà du
 * front, au lieu de (29, 10) ou (30, 10) ; décision 63, montage déclaré des scènes de J2-01 c, J2-01 d et J2-02 a ; sans
 * miroir ; aucun état neuf : l'épingle est déjà déclarée), couloir (décision 68, montage déclaré des scènes de J2-01 c,
 * J2-01 d et J2-02 a, avec attaque : murs aux lignes y ≤ 7 et y ≥ 13, MURS_COULOIR, et la défenseuse, 3 − attaque, tient
 * un Appel renouvelé au-delà de son front sur y = 10, étape defenseTenue ; aucun état neuf : murs et épingles sont déjà
 * déclarés, et une partie reprise d'un instantané rejoue la défense dans une scène créée avec la même option), veineFront
 * (décision 68 (b), avec tenirVeine : la veine tenue suit la ligne y = 10 du corps 2 jusqu'à son front, au lieu de x ≥ 35).
 * Notions : appel et coupe. Sans décision de rivale.
 * @returns {{ monde, orgs: [org1, org2] }}
 */
export function sceneContact({ graine = 1, paroi = [1, 1], morsure = [1, 1], veine = null, tenirVeine = false, veineFront = false, souche2 = null, miroir = false, attaque = null, couloir = false, bruitLongueur = 0.15, regles = {} } = {}) {
  if (miroir && veine !== null) throw new RangeError('sceneContact : miroir et veine ne vont pas ensemble');
  if (attaque !== null && !(attaque === 1 || attaque === 2)) throw new RangeError(`sceneContact : attaque ${attaque} (1 ou 2)`);
  if (miroir && attaque !== null) throw new RangeError('sceneContact : miroir et attaque ne vont pas ensemble');
  if (tenirVeine && veine === null) throw new RangeError('sceneContact : tenirVeine sans veine');
  if (typeof couloir !== 'boolean') throw new RangeError(`sceneContact : couloir ${couloir} (un booléen)`);
  if (couloir && attaque === null) throw new RangeError('sceneContact : couloir sans attaque (la défenseuse est 3 − attaque)');
  if (typeof veineFront !== 'boolean') throw new RangeError(`sceneContact : veineFront ${veineFront} (un booléen)`);
  if (veineFront && !tenirVeine) throw new RangeError('sceneContact : veineFront sans tenirVeine');
  const surcharges = miroir ? MIROIR_FIXE : {};
  const monde = creerMonde({ largeur: 60, hauteur: 20, graine, nutriments: 1, bruitLongueur: miroir ? 0 : bruitLongueur, notions: ['appel', 'coupe'] });
  // (décision 68 : le couloir de murs, posé avant les gisements, donc avant le calcul de leur odeur)
  if (couloir) for (let y = 0; y < 20; y++) if (y <= MURS_COULOIR[0] || y >= MURS_COULOIR[1]) for (let x = 0; x < 60; x++) monde.mur[y * 60 + x] = 1;
  installerRegles(monde, regles);
  monde.etat.acte = 1;
  // une scène de règles, sans décision de rivale (Choix, docs/v2/j2/lot-0a.md, second passage) : seuls les Appels du tic 0
  // jouent ; et la veine tenue (décision 43), une étape juste après celle des veines, qui lit l'état déclaré
  // monde.etat.veineTenue (0 : rien ; une partie reprise d'un instantané la garde)
  const rang = monde.etapes.findIndex(e => e.nom === 'rivales'); if (rang >= 0) monde.etapes.splice(rang, 1);
  const rangV = monde.etapes.findIndex(e => e.nom === 'veines');
  monde.etapes.splice(rangV + 1, 0, { nom: 'veineTenue', fonction: veineFront ? tenirVeineFront : tenirVeineContact, periode: 1, phase: 0 });
  monde.etat.veineTenue = 0;
  const L = monde.L;
  // (un gisement par cœur : 1 000 S sur le disque de rayon 1, 5 cellules, soit 200 S par cellule)
  poserGisement(monde, { k: 0, x: 6, y: 10, rayon: 1, quantite: 200, richesse: 1.5, odorat: 6 });
  poserGisement(monde, { k: 0, x: 53, y: 10, rayon: 1, quantite: 200, richesse: 1.5, odorat: 6 });
  const a = creerCorps(monde, { nom: 'joueur', joueur: true, surcharges }), b = creerCorps(monde, { nom: 'azur', surcharges });
  const barre = (x0, x1) => { const l = []; for (let y = 8; y <= 12; y++) for (let x = x0; x <= x1; x++) l.push(y * L + x); return l; };
  peupler(monde, a, barre(5, 24));
  // (l'image miroir de la barre 1, dans l'ordre miroir : x ↔ 59 − x)
  peupler(monde, b, barre(5, 24).map(i => ((i / L) | 0) * L + (59 - i % L)));
  placerCoeur(monde, a, 10 * L + 6); placerCoeur(monde, b, 10 * L + 53);
  a.etatJ2.paroi = paroi[0]; b.etatJ2.paroi = paroi[1]; a.etatJ2.morsure = morsure[0]; b.etatJ2.morsure = morsure[1];
  // l'organisme 2 est Azur (souche 2) ; en miroir, une souche étrangère sans règle propre (3), car la règle de naissance
  // d'Azur n'est pas celle de l'organisme 1 et romprait le miroir (Choix, docs/v2/j2/lot-0a.md, second passage)
  if (souche2 !== null && !(souche2 === 2 || souche2 === 3)) throw new RangeError(`sceneContact : souche2 ${souche2} (2 ou 3)`);
  b.etatJ2.souche = souche2 !== null ? souche2 : miroir ? 3 : 2;
  if (veine !== null) {
    if (!(typeof veine === 'number' && veine > 0 && Number.isFinite(veine))) throw new RangeError(`sceneContact : veine ${veine} (un calibre D > 0)`);
    for (let x = 35; x < 54; x++) monde.D[4 * (10 * L + x)] = veine;   // arêtes vers l'est de la ligne y = 10 du corps 2
    if (tenirVeine) monde.etat.veineTenue = veine;
  }
  // (décision 63 : l'attaquante appelle au-delà du front, dans la barre de la défenseuse ; l'autre garde l'Appel du cahier)
  const c1 = attaque === 1 ? CIBLES_ATTAQUE[1] : [29, 10], c2 = attaque === 2 ? CIBLES_ATTAQUE[2] : [30, 10];
  soumettre(monde, { type: 'appeler', org: 1, x: c1[0], y: c1[1] });
  soumettre(monde, { type: 'appeler', org: 2, x: c2[0], y: c2[1] });
  // (décision 68 (b) : la veine qui suit le front est aussi tenue en fin de tic, pour l'arête d'une cellule née après
  // l'étape des veines ; décision 68 (a) : dans le couloir, la défenseuse tient son Appel, renouvelé en dernier)
  if (veineFront) monde.etapes.push({ nom: 'veineTenueFin', fonction: tenirVeineFront, periode: 1, phase: 0 });
  if (couloir) monde.etapes.push({ nom: 'defenseTenue', fonction: defenseur(3 - attaque), periode: 1, phase: 0 });
  monde.etat.cadre = [0, 0, 60, 20];
  return { monde, orgs: [a, b] };
}

/**
 * Étape de la scène contact, option couloir (décision 68 du cahier du jalon 2) : la défenseuse `def` tient son Appel sur
 * la ligne de sa barre. À la fin de chaque tic, si elle n'a plus d'épingle (son Appel a été atteint), elle en reçoit une
 * sur la cellule de la ligne y = 10 juste au-delà de son front, vers l'attaquante (plus petit x de ses cellules de cette
 * ligne, moins 1, pour l'organisme 2 ; plus grand, plus 1, pour l'organisme 1), avec son jeton libre. **Choix** de
 * lecture de « tient le sien sur sa propre barre, renouvelé s'il est atteint » (au directeur) : un Appel posé sur une de
 * ses propres cellules est atteint à la pose et n'attire rien. Rien si elle n'a pas de cellule sur cette ligne ou si la
 * cellule visée est un mur. Lit l'état déclaré (épingles, propriétaires) ; n'alloue que l'épingle posée (un événement).
 */
function defenseur(def) {
  return function tenirDefense(monde) {
    const org = monde.organismes[def];
    if (org.n === 0 || org.etat.intentions.length > 0) return;
    const L = monde.L, proprio = monde.proprio;
    let f = -1;
    if (def === 2) { for (let x = 1; x < L - 1; x++) if (proprio[10 * L + x] === 2) { f = x - 1; break; } }
    else for (let x = L - 2; x > 0; x--) if (proprio[10 * L + x] === 1) { f = x + 1; break; }
    if (f < 0 || monde.mur[10 * L + f] === 1) return;
    appelerEpingle(monde, org, f, 10, typeDeCible(monde, org, f, 10));
  };
}

/**
 * Étape de la scène contact : la veine imposée tenue à son calibre (décision 43 du cahier du jalon 2, pour J2-01 c). Après
 * l'adaptation des veines, chaque arête vers l'est de la ligne y = 10, x de 35 à 53, dont les deux cellules sont au corps
 * 2, reprend D = monde.etat.veineTenue (le volume des veines reste celui que l'étape des veines vient de compter : la
 * matière n'est pas touchée). Rien si veineTenue vaut 0.
 */
function tenirVeineContact(monde) {
  const D0 = monde.etat.veineTenue; if (!(D0 > 0)) return;
  const L = monde.L, proprio = monde.proprio, D = monde.D;
  for (let x = 35; x < 54; x++) { const i = 10 * L + x; if (proprio[i] === 2 && proprio[i + 1] === 2) D[4 * i] = D0; }
}

/**
 * Variante de l'étape veineTenue, option veineFront (décision 68 (b) du cahier du jalon 2 : la veine imposée posée jusqu'à
 * la colonne du premier contact) : chaque arête vers l'est de la ligne y = 10 tenue par le corps 2, de x = 53 (arête vers x = 54) vers
 * l'ouest tant que les cellules sont au corps 2 sans trou, reprend D = monde.etat.veineTenue ; la veine suit le corps 2 jusqu'à
 * son front, où qu'il soit. Rien si veineTenue vaut 0.
 */
function tenirVeineFront(monde) {
  const D0 = monde.etat.veineTenue; if (!(D0 > 0)) return;
  const L = monde.L, proprio = monde.proprio, D = monde.D;
  for (let x = 53; x > 0; x--) { const i = 10 * L + x; if (proprio[i] !== 2 || proprio[i + 1] !== 2) break; D[4 * i] = D0; }
}

/**
 * La scène `duelMiroir` du J2 (cahier du jalon 2, § 2.2 ; J2-03). **Choix** du cahier : maille 120 × 120, boîte ronde de
 * centre (59,5 ; 59,5) et de rayon 56 ; gouttes de 40 cellules en (28, 60) et (91, 60), organismes 1 et 2 ; gisements sous
 * chaque goutte (rayon 2, 23 S par cellule, 299 S), en (40, 40), (79, 40), (40, 79) et (79, 79) (rayon 2, 55 S par
 * cellule, 715 S, richesse 1,5) et au centre le bloc de 4 × 4 cellules x et y de 58 à 61 (88 S par cellule, 1 408 S,
 * richesse 2 : un seul gisement) ; symétrique par x ↔ 119 − x ; b = 0,15. Notions appel, cran, poussee, rendre, coupe,
 * morsure et traiter. La règle de victoire (biomasse à 6 000 tics) est celle de l'arène (lot L). Souches : 1 et 3
 * (décision 52).
 * @returns {{ monde, orgs: [org1, org2] }}
 */
// Option nourri (décision 66 du cahier du jalon 2, § 0.11 : J2-43 b se juge « dans une partie où le monde vit pendant
// toute la fenêtre ») : sans commande, les deux corps meurent de faim avant le tic 7 000 ; nourrie, la scène pose 10 fois
// la quantité du cahier sous chaque goutte (230 S par cellule au lieu de 23). Montage déclaré ; aucun état neuf.
export const QUANTITE_GOUTTE_NOURRIE = 230;
// option disposition (J2-03, les deux batteries du duel en miroir ; lot L) : 'base' (l'organisme 1 à l'ouest), 'permutee'
// (numéros permutés : l'organisme 1 part à l'est, le 2 à l'ouest) ou 'tournee' (la carte tournée de 90° : (x, y) →
// (119 − y, x) pour les gisements, les gouttes et les cœurs ; la boîte ronde, centrée, est sa propre image)
export const DISPOSITIONS_DUEL = Object.freeze(['base', 'permutee', 'tournee']);
// option souche2 (décision 91 b du cahier du jalon 2, J2-03 mesuré avec la même souche aux deux organismes) : la souche de
// l'organisme 2, 3 par défaut (décision 52) ou 1, celle de l'organisme 1 (deux organismes de même souche ne se touchent
// pas : la partie est alors une course) ; la souche 2 (Azur, sa règle propre) est refusée
// option carmin (cahier du J3, J3-20 ; lot R2) : l'organisme 2 est Carmin, la rivale de la souche 3 (rivales/carmin.js,
// marquerRivale : souche 3, rivale, pouls de 30 tics, trésor sans plafond) ; elle décide comme toute rivale. Sans l'option,
// l'organisme 2 de la souche 3 n'est pas une rivale et n'a pas de règle propre (décision 52 du J2)
export function sceneDuelMiroir({ graine = 1, bruitLongueur = 0.15, regles = {}, surcharges = {}, nourri = false, disposition = 'base', souche2 = 3, carmin = false } = {}) {
  if (typeof nourri !== 'boolean') throw new RangeError(`duelMiroir : nourri ${nourri} (un booléen)`);
  if (souche2 !== 1 && souche2 !== 3) throw new RangeError(`duelMiroir : souche2 ${souche2} (1 ou 3)`);
  if (typeof carmin !== 'boolean' || (carmin && souche2 !== 3)) throw new RangeError(`duelMiroir : carmin ${carmin} (un booléen ; Carmin est de la souche 3)`);
  if (!DISPOSITIONS_DUEL.includes(disposition)) throw new RangeError(`duelMiroir : disposition ${disposition} (${DISPOSITIONS_DUEL.join(', ')})`);
  const tourne = disposition === 'tournee', X = (x, y) => (tourne ? 119 - y : x), Y = (x, y) => (tourne ? x : y);
  const monde = creerMonde({ largeur: 120, hauteur: 120, graine, nutriments: 1, bruitLongueur,
    notions: ['appel', 'cran', 'poussee', 'rendre', 'coupe', 'morsure', 'traiter'] });
  installerRegles(monde, regles);
  monde.etat.acte = 1;
  boiteRonde(monde, 59.5, 59.5, 56);
  const L = monde.L;
  const qGoutte = nourri ? QUANTITE_GOUTTE_NOURRIE : 23;
  poserGisement(monde, { k: 0, x: X(28, 60), y: Y(28, 60), rayon: 2, quantite: qGoutte, richesse: 1.5, odorat: 6 });
  poserGisement(monde, { k: 0, x: X(91, 60), y: Y(91, 60), rayon: 2, quantite: qGoutte, richesse: 1.5, odorat: 6 });
  for (const [x, y] of [[40, 40], [79, 40], [40, 79], [79, 79]]) poserGisement(monde, { k: 0, x: X(x, y), y: Y(x, y), rayon: 2, quantite: 55, richesse: 1.5, odorat: 6 });
  // le bloc central : un gisement d'une cellule en (58, 58), étendu aux 15 autres cellules du bloc (le bloc est sa propre
  // image par la rotation ; la cellule de départ tourne avec lui)
  const g = poserGisement(monde, { k: 0, x: X(58, 58), y: Y(58, 58), rayon: 0, quantite: 88, richesse: 2, odorat: 6 }), fiche = monde.etat.gisements[g];
  for (let y = 58; y <= 61; y++) for (let x = 58; x <= 61; x++) {
    const i = y * L + x; if (monde.gisement[i] === g) continue;
    monde.reserve[0][i] += 88; if (monde.richesse[0][i] < 2) monde.richesse[0][i] = 2; monde.gisement[i] = g;
    fiche.initial += 88; fiche.reste += 88;
  }
  recalculerOdeur(monde);
  // décision 44 du directeur (§ 0.9) : aucun gisement n'a de tache floue (les taches, tirées du numéro du gisement, ne
  // sont pas symétriques x ↔ 119 − x, et le flair des rivales les vise)
  const st = monde.etatJ2.sansTache;
  for (let n = 1; n < st.length; n++) st[n] = 1;
  const a = creerCorps(monde, { nom: 'joueur', joueur: true, surcharges }), b = creerCorps(monde, { nom: 'azur', surcharges });
  // décision 52 du directeur (§ 0.10) : souche 1 par défaut ; un duel suppose deux souches (deux organismes de même souche
  // ne se touchent pas : ni contact, ni Morsure qui morde, ni merci) ; comme la scène contact en miroir, l'organisme 2 est
  // de la souche 3, sans règle propre (la règle d'Azur, souche 2, romprait la symétrie x ↔ 119 − x)
  b.etatJ2.souche = souche2;
  if (carmin) marquerRivale(b, SOUCHE_CARMIN);
  const ga = goutte(monde, 28, 60, 40), gb = ga.map(i => ((i / L) | 0) * L + (119 - i % L));
  const image = i => { const x = i % L, y = (i / L) | 0; return Y(x, y) * L + X(x, y); };
  const [ca, cb] = disposition === 'permutee' ? [gb, ga] : [ga, gb], [ka, kb] = disposition === 'permutee' ? [60 * L + 91, 60 * L + 28] : [60 * L + 28, 60 * L + 91];
  peupler(monde, a, ca.map(image)); peupler(monde, b, cb.map(image));
  placerCoeur(monde, a, image(ka)); placerCoeur(monde, b, image(kb));
  monde.etat.cadre = [0, 0, 120, 120];
  return { monde, orgs: [a, b] };
}
/** La colonie de sceneColonie (J3-05) : K_col 120, taux1000 150 (cahier du jalon 3, partie 1 § 2.5). */
export const COLONIE_SCENE = Object.freeze({ capacite: 120, taux1000: 150 });

/**
 * La scène de la colonie de J3-05 et J3-06 (cahier du jalon 3, partie 1 § 5.1) : une maille de 32 × 16, acte II, K = 2
 * (S et P), toute en murs sauf un disque de rayon 3 en (8, 8), un pont de x = 12 à 19 sur y = 8 et les `delta` cellules
 * du disque de rayon 2 en (22, 8) les plus proches de l'extrémité du pont (19, 8), rangées par (dx² + dy², indice). Le
 * disque est posé sur un gisement de S inépuisable (richesse 1,5) ; les `delta` cellules sont la colonie, un gisement de
 * P (richesse 1,5, sans odeur) de N0 = `N0` (120, K_col, par défaut) réparti à parts égales, qui repousse (K_col 120,
 * r = 0,15 par pouls). L'organisme (sans exploratrice) tient le disque, le pont et les `delta` cellules : aucune autre
 * cellule n'est libre, il ne pousse nulle part ; son cœur est en (8, 8), ses cellules ont la biomasse 1, φ 0,8 et leurs
 * réserves à 50 % ; sa Retenue sur la colonie (numéro 1 du lieu, ligne 1) est `cran` (2, Piller, par défaut).
 * Le Delta du cahier (« un Delta de `delta` cellules ; s'il n'est pas reconnu, la scène pose 6 cellules sur le
 * gisement ») : la scène pose les `delta` cellules sur le gisement sans demander aux structures de les reconnaître (lot
 * C2, rapport). `organisme: false` : la colonie seule (J3-05, point 1).
 * @returns {{ monde, org, colonie }} colonie : le numéro du gisement de P dans le monde (2) ; org null sans organisme.
 */
export function sceneColonie({ graine = 1, K = 2, cran = 2, delta = 6, N0 = COLONIE_SCENE.capacite, organisme = true, bruitLongueur = 0.15, surcharges = {}, regles = {} } = {}) {
  if (K !== 2) throw new RangeError(`sceneColonie : K ${K} (2 : S et P)`);
  if (!(Number.isInteger(delta) && delta >= 1 && delta <= 13)) throw new RangeError(`sceneColonie : delta ${delta} (un entier de 1 à 13)`);
  const monde = creerMonde({ largeur: 32, hauteur: 16, graine, nutriments: 2, bruitLongueur });
  installerRegles(monde, regles);
  monde.etat.acte = 2;
  const L = monde.L, libre = new Uint8Array(monde.N);
  for (let y = 5; y <= 11; y++) for (let x = 5; x <= 11; x++) if ((x - 8) * (x - 8) + (y - 8) * (y - 8) <= 9) libre[y * L + x] = 1;
  for (let x = 12; x <= 19; x++) libre[8 * L + x] = 1;
  const disque = [];
  for (let y = 6; y <= 10; y++) for (let x = 20; x <= 24; x++) if ((x - 22) * (x - 22) + (y - 8) * (y - 8) <= 4) disque.push(y * L + x);
  const tenues = trier(disque, i => { const dx = i % L - 19, dy = ((i / L) | 0) - 8; return dx * dx + dy * dy; }).slice(0, delta);
  for (const i of tenues) libre[i] = 1;
  for (let i = 0; i < monde.N; i++) if (!libre[i]) monde.mur[i] = 1;
  poserGisement(monde, { k: 0, x: 8, y: 8, rayon: 3, quantite: 1e7, richesse: 1.5, odorat: 0 });
  const colonie = poserGisement(monde, { k: 1, x: 22, y: 8, rayon: 2, quantite: N0 / delta, richesse: 1.5, odorat: 0 });
  poserColonie(monde, colonie, { capacite: COLONIE_SCENE.capacite, taux: COLONIE_SCENE.taux1000 / 1000 });
  monde.etat.cadre = [0, 0, 32, 16];
  if (!organisme) return { monde, org: null, colonie };
  const org = creerCorps(monde, { nom: 'joueur', joueur: true, surcharges: { gExploratrice: 0, ...surcharges } });
  for (let i = 0; i < monde.N; i++) {
    if (!libre[i] || !naitre(monde, org, i, 1)) continue;
    for (let k = 0; k < 2; k++) { monde.phi[k][i] = 0.8; monde.provision[k][i] = org.P.capaciteReserve[k] * 0.5; }
  }
  placerCoeur(monde, org, 8 * L + 8);
  org.retenue[colonie - 1] = cran;
  return { monde, org, colonie };
}

/** Les notions de sceneLichen par défaut : celles de duelMiroir (Appel, cran, Poussée, Rétracter, coupe, Morsure, Traiter). */
export const NOTIONS_LICHEN = Object.freeze(['appel', 'cran', 'poussee', 'rendre', 'coupe', 'morsure', 'traiter']);

/**
 * La scène du Lichen de J3-21 (cahier du J3, partie 2 § 2.3 et § 4 ; lot R3). **Choix** du lot (le cahier ne donne que
 * sa signature, sceneLichen({ graine, lumiere, gue })) : maille 64 × 32 (bord en murs), acte II, K = 2 (S et P), b = 0,15 ;
 * le joueur (organisme 1) en barre de x = 4 à 46 et de y = 13 à 18 (258 cellules), cœur en (6, 15) sur un gisement de S de
 * rayon 2 (2 000 S par cellule) ; le Lichen (organisme 2, marquerRivale : souche 4, rivale, pouls de 120 tics) en disque
 * de rayon 4 autour de (51, 15) (49 cellules), au contact du bout de la barre, cœur en (51, 15) sur un gisement de S de
 * rayon 2 (200 S par cellule) ; m 0,6, φ 0,5, réserves à 50 % ; 3 jetons chacun (acte II). Options : `lumiere`, lum ∈
 * [0 ; 1] posée sur toute la maille (une plaque) ; `gue`, null (aucun) ou { x, y }, posé dans monde.etatJ2.lieu.gue comme
 * le chargeur le pose ; `notions`, NOTIONS_LICHEN par défaut. Aucun état neuf : la lumière, le gué et le drapeau de
 * rivale sont déclarés.
 * @returns {{ monde, joueur, lichen }}
 */
export function sceneLichen({ graine = 1, lumiere = 1, gue = null, veine = null, notions = NOTIONS_LICHEN, bruitLongueur = 0.15, souche = SOUCHE_LICHEN } = {}) {
  // (lot R6 : l'option souche, 4 le Lichen par défaut, ou 2 Azur, une rivale qui agit plus souvent, pour les essais du
  // Troc proposé, J3-28 ; Azur garde le pouls par défaut, 60 tics)
  if (souche !== SOUCHE_LICHEN && souche !== 2) throw new RangeError(`sceneLichen : souche ${souche} (4, le Lichen, ou 2, Azur)`);
  if (!(typeof lumiere === 'number' && lumiere >= 0 && lumiere <= 1)) throw new RangeError(`sceneLichen : lumiere ${lumiere} (dans [0 ; 1])`);
  if (veine !== null && !(typeof veine === 'number' && veine > 0 && Number.isFinite(veine))) throw new RangeError(`sceneLichen : veine ${veine} (null ou un calibre D > 0)`);
  if (gue !== null && !(gue && Number.isInteger(gue.x) && Number.isInteger(gue.y) && gue.x > 0 && gue.y > 0 && gue.x < 63 && gue.y < 31)) throw new RangeError(`sceneLichen : gue ${JSON.stringify(gue)} (null ou { x, y } dans la maille)`);
  const monde = creerMonde({ largeur: 64, hauteur: 32, graine, nutriments: 2, bruitLongueur, notions: [...notions] });
  installerRegles(monde);
  monde.etat.acte = 2;
  const L = monde.L;
  monde.lumiere.fill(lumiere);
  poserGisement(monde, { k: 0, x: 6, y: 15, rayon: 2, quantite: 2000, richesse: 1.5, odorat: 6 });
  poserGisement(monde, { k: 0, x: 51, y: 15, rayon: 2, quantite: 200, richesse: 1.5, odorat: 6 });
  const joueur = creerCorps(monde, { nom: 'joueur', joueur: true }), lichen = creerCorps(monde, { nom: 'lichen' });
  marquerRivale(lichen, souche);
  const barre = []; for (let y = 13; y <= 18; y++) for (let x = 4; x <= 46; x++) barre.push(y * L + x);
  const disque = []; for (let y = 11; y <= 19; y++) for (let x = 47; x <= 55; x++) if ((x - 51) * (x - 51) + (y - 15) * (y - 15) <= 16) disque.push(y * L + x);
  peupler(monde, joueur, barre); peupler(monde, lichen, disque);
  placerCoeur(monde, joueur, 15 * L + 6); placerCoeur(monde, lichen, 15 * L + 51);
  for (const o of [joueur, lichen]) { const J = o.etat.jetons; while (J.length < 3) J.push(nouveauJeton()); }
  if (gue !== null) monde.etatJ2.lieu.gue = { x: gue.x, y: gue.y };
  // la veine tenue (montage déclaré, comme celle de sceneContact, décision 43 du J2) : une étape juste après celle des
  // veines, qui lit l'état déclaré monde.etat.veineTenue (0 : rien)
  if (veine !== null) {
    const rangV = monde.etapes.findIndex(e => e.nom === 'veines');
    monde.etapes.splice(rangV + 1, 0, { nom: 'veineTenue', fonction: tenirVeineLichen, periode: 1, phase: 0 });
    monde.etat.veineTenue = veine;
    tenirVeineLichen(monde);
  }
  monde.etat.cadre = [0, 0, 64, 32];
  return { monde, joueur, lichen };
}

/**
 * Étape de sceneLichen, option veine (lot R3, J3-21 point 5) : après l'adaptation des veines, chaque arête vers l'est de
 * la ligne y = 15, x de VEINE_LICHEN[0] à VEINE_LICHEN[1], dont les deux cellules sont au joueur et qui n'est pas
 * entaillée, reprend D = monde.etat.veineTenue (comme tenirVeineContact : le volume des veines reste celui que l'étape
 * des veines vient de compter ; la matière n'est pas touchée). Rien si veineTenue vaut 0.
 */
function tenirVeineLichen(monde) {
  const D0 = monde.etat.veineTenue; if (!(D0 > 0)) return;
  const L = monde.L, proprio = monde.proprio, D = monde.D, ent = monde.entaillee;
  for (let x = VEINE_LICHEN[0]; x <= VEINE_LICHEN[1]; x++) { const i = 15 * L + x; if (proprio[i] === 1 && proprio[i + 1] === 1 && ent[4 * i] === 0) D[4 * i] = D0; }
}

/** Les arêtes de la veine tenue de sceneLichen : vers l'est, ligne y = 15, x de 30 à 45 (lot R3). */
export const VEINE_LICHEN = Object.freeze([30, 45]);

/** La ligne de scenePhage (lot R4) : y, x de la cellule 1, nombre de cellules ; la cellule n est en (X0 + n − 1, Y). */
export const LIGNE_PHAGE = Object.freeze({ y: 4, x0: 4, n: 40 });

/**
 * La scène du Phage de J3-22 (cahier du J3, partie 2 § 2.4 et § 4 ; lot R4). Le cahier ne donne que sa signature et sa
 * forme (« un organisme en ligne de 40 cellules sur une colonie infectée, avec ou sans un Sphincter fermé à la cellule
 * 20 ») ; le reste est un **Choix** du lot : maille 48 × 8, acte II, K = 2 (S et P), b = 0,15, structures non installées
 * (aucune passe ne réécrit le score du site fabriqué) ; toute la maille en murs sauf la ligne y = 4, x de 4 à 43 (les
 * cellules 1 à 40) ; la colonie infectée sous les cellules 1 à 3 (gisement de P de rayon 1 en (5, 4) : seules ses trois
 * cases libres comptent ; colonie de K_col 120, taux 0,15 par pouls, N0 = 120 à parts égales, comme sceneColonie ; Retenue
 * du joueur en Piller), et ces trois cellules sont les sources du Phage ; un gisement de S de 100 S par case (richesse 1,5)
 * sous les cellules 38 à 40, le cœur sur la cellule 40 (43, 4) ; l'organisme (joueur, sans exploratrice)
 * tient les 40 cellules, biomasse 1, φ 0,8 et réserves à 50 % pour les deux nutriments. `sphincter` : un site de
 * Sphincter (Pont fabriqué, une cellule, la cellule 20 en (23, 4)), actif, son tissu organe posé, score ρ_pont 1, fermé
 * au tic 0 par basculerSphincter (le drapeau de la partie 3, organes/vouer.js) ; sinon aucun site. Notions : sphincter.
 * @returns {{ monde, org, cellules, site }} cellules : les 40 indices de la ligne, de la cellule 1 à la 40 ; site : le
 * rang du site du Sphincter (−1 sans).
 * (Corrigé après contre-r4.md, m3. Forme d'avant : un gisement de S « inépuisable », `quantite: 1e7` par case ; la matière
 * de S au départ valait alors 30 000 086,4, et l'écart relatif de 1e-12 des essais de matière (J3-22 (3), J3-38 (a))
 * laissait passer 3e-5 S. L'absorption ne lit pas la quantité du sol tant qu'il en reste (transport.js) : les cellules 38 à
 * 40 en prennent 16 à 18 S chacune en 1 200 tics (graines 1 à 10), et les empreintes de ι au tic 1 200 sont les mêmes
 * qu'avec 1e7 ; à 100 S par case, le gisement tient environ 6 000 tics, et la matière de S au départ vaut 386,4.)
 */
export function scenePhage({ graine = 1, sphincter = false, bruitLongueur = 0.15 } = {}) {
  const W = 48, H = 8, { y: Y, x0: X0, n: NL } = LIGNE_PHAGE;
  const monde = creerMonde({ largeur: W, hauteur: H, graine, nutriments: 2, bruitLongueur, notions: ['sphincter'] });
  installerRegles(monde, { structures: false });
  monde.etat.acte = 2;
  const cellules = [];
  for (let n = 0; n < NL; n++) cellules.push(Y * W + X0 + n);
  const libre = new Uint8Array(monde.N); for (const i of cellules) libre[i] = 1;
  for (let i = 0; i < monde.N; i++) if (!libre[i]) monde.mur[i] = 1;
  const colonie = poserGisement(monde, { k: 1, x: X0 + 1, y: Y, rayon: 1, quantite: 120 / 3, richesse: 1.5, odorat: 0 });
  poserColonie(monde, colonie, { capacite: 120, taux: 0.15 });
  poserGisement(monde, { k: 0, x: X0 + NL - 2, y: Y, rayon: 1, quantite: 100, richesse: 1.5, odorat: 0 });
  installerPhage(monde, { source: [0, 1, 2].map(n => ({ x: X0 + n, y: Y })) });
  const org = creerCorps(monde, { nom: 'joueur', joueur: true, surcharges: { gExploratrice: 0 } });
  peupler(monde, org, cellules, { m: 1, phi: 0.8, psi: 0.5 });
  placerCoeur(monde, org, cellules[NL - 1]);
  org.retenue[colonie - 1] = 2;
  let site = -1;
  if (sphincter) {
    const i20 = cellules[19];
    site = fabriquerSite(monde, org, { type: TYPES_STRUCTURE.pont, cellules: [i20], maturite: 10, vocation: 'sphincter', etat: ETATS_SITE.actif });
    poserTypeTissu(monde, i20, 1);
    poserScore(org, site, 'pont', 1);
    const r = basculerSphincter(monde, org, site, true);
    if (r !== null) throw new Error(`scenePhage : le Sphincter ne se ferme pas (${r})`);
  }
  monde.etat.cadre = [0, 0, W, H];
  return { monde, org, cellules, site };
}

/** Les parades de sceneRaid (J3-34 (b)) : leurs noms, dans l'ordre de la table de parade-raid.md. */
// (lot R9b, décision 133 et m8 de contre-r9.md : `complete`, la parade écrite complète du § 2.9 sans soin : second chemin
// avant, contre-Poussée à t_A + 180 et contre-Morsure à t_A + 240 ; forme d'avant : les six premières seules)
export const PARADES_RAID = Object.freeze(['aucune', 'contrePoussee', 'contreMorsure', 'deux', 'cuirasseMorsure', 'secondChemin', 'complete']);

/** Le plan de sceneRaid (lot R9) : maille, salles, couloir (le pont) et départs. */
export const PLAN_RAID = Object.freeze({
  W: 72, H: 52,
  ouest: Object.freeze({ x: 12, y: 18, r: 7 }),       // la salle du joueur, son cœur et son gisement de S
  est: Object.freeze({ x: 46, y: 18, r: 7 }),         // le côté que le pont sert : un gisement de P
  pont: Object.freeze({ x0: 19, x1: 39, y0: 17, y1: 19 }), // le couloir de 3 cellules de large
  passe: Object.freeze({ x0: 27, x1: 31, y0: 20, y1: 27 }), // l'ouverture du couloir vers la salle de Carmin
  carmin: Object.freeze({ x0: 18, x1: 40, y0: 28, y1: 49, cx: 29, cy: 40, r: 4 }),
  second: Object.freeze({ y0: 3, y1: 5 }),             // le second chemin (parade secondChemin) : un couloir au nord
  // option deuxPonts : un second pont, de la salle est à une salle est2 (un gisement de P), ouvert sur la salle de
  // Carmin, qui s'étend vers l'est, et Carmin plus près de lui que du premier
  pont2: Object.freeze({ x0: 54, x1: 60, y0: 17, y1: 19 }), est2: Object.freeze({ x: 65, y: 18, r: 4 }),
  passe2: Object.freeze({ x0: 55, x1: 59, y0: 20, y1: 27 }), carmin2: Object.freeze({ x1: 66, cx: 52 }),
});

/**
 * La scène du raid de Carmin, J3-34 (cahier du J3, partie 2 § 2.8 et § 2.9 ; lot R9). Le cahier n'en donne que la forme
 * (« un pont du joueur qui sert un gisement, Carmin à 20 cellules avec 3 jetons ») ; le reste est un **Choix** du lot :
 * maille PLAN_RAID (72 × 52), toute en murs sauf trois salles : la salle ouest du joueur (disque de rayon 7 en (12, 18),
 * son cœur au centre, sur un gisement de S de rayon 3, 100 S par case), un couloir de x = 19 à 39 et de y = 17 à 19 (le
 * pont), la salle est (disque de rayon 7 en (46, 18), un gisement de P de rayon 2, 60 P par case, que le pont sert) ; le
 * joueur tient les trois, biomasse 0,6, φ 0,5, réserves à 50 %, sans exploratrice ; une passe de x = 27 à 31, de y = 20 à
 * 27, ouvre le couloir sur la salle de Carmin (x de 18 à 40, y de 28 à 49), où Carmin (souche 3, marquerRivale) tient le
 * disque de rayon 4 en (29, 40) (son centre à 21 cellules du couloir), son cœur au centre sur un gisement de S de rayon 2
 * (100 S par case), trésor de S 200 au départ ; acte II, K = 2 (S et P), notions appel, cran, poussee, rendre, coupe,
 * morsure, traiter ; la maille entière est révélée à Carmin (sa vue n'est pas l'objet de l'essai) ; le lieu donne
 * `raids: { desRonde }` (monde.etatJ2.lieu.raids, comme le chargeur le pose). Les 3 jetons de Carmin sont verrouillés
 * jusqu'au tic `debut` (état déclaré des jetons, fin du verrou ; aucun état neuf) : ils se libèrent ensemble, et le
 * premier raid ne part qu'après que les structures du joueur ont vu le pont (les Appels d'étendue de Carmin prendraient
 * sinon ses jetons un à un). `prise` (40 par défaut) : la matière que le joueur a prise à Carmin avant la scène
 * (etatJ2.prise, état déclaré, décision 101 e) ; sans elle, la valeur du raid (la somme de ses parts, § 2.8) reste sous
 * celle d'un Appel d'étendue et Carmin ne raide pas (mesure du lot, lot-r9.md § 3 : U du raid −9,8 contre 34,0 pour le
 * meilleur Appel, graine 1, tic 602). Le joueur a 3 jetons. `parade` (PARADES_RAID) monte la part « avant » de la parade :
 * 'cuirasseMorsure' pose le tissu cuirasse (type 2, poserTypeTissu) sur les cellules du couloir à ≤ 2 de la passe ;
 * 'secondChemin' ouvre un second couloir de 3 cellules au nord (y de 3 à 5, de la salle ouest à la salle est, et les
 * deux montées x = 12 et x = 46), tenu par le joueur : le lien du couloir n'est alors plus un pont. Les parts « à
 * l'annonce » et « au raid » (contre-Poussée, contre-Morsure) sont des commandes du joueur, jouées par
 * jouerParadeRaid (tests/aides/raid.mjs) qui lit les événements. `deuxPonts` (J3-34 (a), point 3) : un second couloir
 * (x de 54 à 60, y de 17 à 19) mène de la salle est à une salle est2 (disque de rayon 4 en (65, 18), un gisement de P de
 * rayon 1, 60 P par case), une passe (x de 55 à 59, y de 20 à 27) l'ouvre sur la salle de Carmin, qui s'étend jusqu'à
 * x = 66, et Carmin part de (52, 40) : le second pont est plus près de lui, le premier isole plus de matière.
 * (Lot R9b, m5 de contre-r9.md : les gisements de S sont de 100 par case, rayon 3 pour le joueur, 2 pour Carmin ; l'en-tête
 * d'avant disait « rayon 2, 2 000 S par case » et « 400 S par case », que le code n'a jamais posés.)
 * 'complete' (lot R9b, décision 133) pose la part « avant » de la parade écrite complète : le second chemin, comme
 * 'secondChemin' ; ses parts « à l'annonce » et « au raid » sont celles de 'deux'.
 * `tenu` (lot R9b, décision 133 (a) : « une sceneRaid où le joueur ne s'affame pas avant t_A, son second chemin tenu ») :
 * sans lui, le joueur perd son tissu avant t_A, non par famine (aucune de ses cellules n'est sous sFaim) mais parce
 * que le tissu sans flux se résorbe (tissu.js : la biomasse visée d'une cellule sans usage est nulle ; 359 cellules au
 * tic 0, 186 au tic 600 sans second chemin, 504 et 241 avec ; graine 1). **Choix** du lot R9b : `tenu` pose l'empreinte
 * pleine (1, champ `empreinte`, état déclaré) sur chaque arête entre deux cellules du joueur au tic 0, comme le tracé
 * d'un corps qui a servi ces chemins : l'entretien du tissu garde alors au moins pEmpreinte × empreinte (tissu.js), et
 * l'empreinte ne s'oublie qu'en τOubli (150 s). Aucune règle ni donnée de lieu ne change.
 * (Lot R9c, décision 139 (c), n4 de contre-r9b.md : avec la seule empreinte, le cœur du joueur avait faim dès le tic 179
 * (le sucre de sa cellule sous phiCoeur + faimCoeur, coeur.js), faisait 8 pas de migration de faim et finissait en
 * (20, 18), sur le Pont du couloir, dans son anneau ôté. **Choix R9c-1** : sous `tenu`, le gisement de S du joueur couvre
 * toute la salle ouest (rayon 7 au lieu de 3, 100 S par case) et sa richesse est de 6 au lieu de 3 ; le cœur n'a plus
 * faim avant t_A (graines 1 à 10, sans parade et avec la parade complète) et reste en (12, 18). Données de scène d'essai,
 * comme l'empreinte ; la scène de base est inchangée.)
 * `nordOuvert` (lot R9c, décision 139 (b), la parade de réponse) : le couloir du second chemin (le même que 'secondChemin')
 * est ouvert, ni mur ni au joueur ; le joueur peut le prendre par ses Appels après l'annonce (jouerReponseRaid,
 * tests/aides/raid.mjs). **Choix R9c-3** : sans ce couloir, la scène tenue n'a aucun second chemin possible et la ligne
 * « second chemin » ne peut pas se jouer en réponse. Sans effet avec 'secondChemin' et 'complete' (le couloir est déjà au
 * joueur). Donnée de scène d'essai ; la scène de base est inchangée.
 * @returns {{ monde, joueur, carmin, parade }}
 */
export function sceneRaid({ graine = 1, parade = 'aucune', desRonde = 1, debut = 600, bruitLongueur = 0.15, tresorCarmin = 200, prise = 40, deuxPonts = false, tenu = false, nordOuvert = false } = {}) {
  if (typeof deuxPonts !== 'boolean') throw new RangeError(`sceneRaid : deuxPonts ${deuxPonts} (un booléen)`);
  if (typeof tenu !== 'boolean') throw new RangeError(`sceneRaid : tenu ${tenu} (un booléen)`);
  if (typeof nordOuvert !== 'boolean') throw new RangeError(`sceneRaid : nordOuvert ${nordOuvert} (un booléen)`);
  if (!PARADES_RAID.includes(parade)) throw new RangeError(`sceneRaid : parade ${parade} (${PARADES_RAID.join(', ')})`);
  if (!(Number.isInteger(desRonde) && desRonde >= 1)) throw new RangeError(`sceneRaid : desRonde ${desRonde} (un entier ≥ 1)`);
  if (!(Number.isInteger(debut) && debut >= 0)) throw new RangeError(`sceneRaid : debut ${debut} (un entier ≥ 0)`);
  const { W, H, ouest: O, est: E, pont: P, passe: S, second: D } = PLAN_RAID;
  const C = deuxPonts ? { ...PLAN_RAID.carmin, ...PLAN_RAID.carmin2 } : PLAN_RAID.carmin;
  const monde = creerMonde({ largeur: W, hauteur: H, graine, nutriments: 2, bruitLongueur, notions: ['appel', 'cran', 'poussee', 'rendre', 'coupe', 'morsure', 'traiter'] });
  installerRegles(monde);
  monde.etat.acte = 2;
  const L = monde.L, libre = new Uint8Array(monde.N), aJoueur = [], aCarmin = [];
  const disque = (cx, cy, r, f) => { for (let y = cy - r; y <= cy + r; y++) for (let x = cx - r; x <= cx + r; x++) if ((x - cx) * (x - cx) + (y - cy) * (y - cy) <= r * r) f(y * L + x); };
  const rect = (x0, x1, y0, y1, f) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) f(y * L + x); };
  const joueur = i => { if (!libre[i]) { libre[i] = 1; aJoueur.push(i); } };
  disque(O.x, O.y, O.r, joueur); disque(E.x, E.y, E.r, joueur); rect(P.x0, P.x1, P.y0, P.y1, joueur);
  if (parade === 'secondChemin' || parade === 'complete') { rect(O.x, E.x, D.y0, D.y1, joueur); rect(O.x - 1, O.x + 1, D.y0, O.y - O.r, joueur); rect(E.x - 1, E.x + 1, D.y0, E.y - E.r, joueur); }
  // (lot R9c, décision 139 (b), Choix R9c-3 : le même couloir, ouvert mais pas au joueur)
  else if (nordOuvert) { const ouvrir = i => { libre[i] = 1; }; rect(O.x, E.x, D.y0, D.y1, ouvrir); rect(O.x - 1, O.x + 1, D.y0, O.y - O.r, ouvrir); rect(E.x - 1, E.x + 1, D.y0, E.y - E.r, ouvrir); }
  if (deuxPonts) {
    const P2 = PLAN_RAID.pont2, E2 = PLAN_RAID.est2, S2 = PLAN_RAID.passe2;
    rect(P2.x0, P2.x1, P2.y0, P2.y1, joueur); disque(E2.x, E2.y, E2.r, joueur);
    rect(S2.x0, S2.x1, S2.y0, S2.y1, i => { libre[i] = 1; });
  }
  rect(S.x0, S.x1, S.y0, S.y1, i => { libre[i] = 1; });
  rect(C.x0, C.x1, C.y0, C.y1, i => { libre[i] = 1; });
  disque(C.cx, C.cy, C.r, i => aCarmin.push(i));
  for (let i = 0; i < monde.N; i++) if (!libre[i]) monde.mur[i] = 1;
  // (lot R9c, décision 139 c : sous `tenu`, rayon O.r et richesse 6 ; forme d'avant, pour toutes : rayon 3, richesse 3)
  poserGisement(monde, { k: 0, x: O.x, y: O.y, rayon: tenu ? O.r : 3, quantite: 100, richesse: tenu ? 6 : 3, odorat: 6 });
  poserGisement(monde, { k: 1, x: E.x, y: E.y, rayon: 2, quantite: 60, richesse: 1.5, odorat: 6 });
  poserGisement(monde, { k: 0, x: C.cx, y: C.cy, rayon: 2, quantite: 100, richesse: 1.5, odorat: 6 });
  if (deuxPonts) poserGisement(monde, { k: 1, x: PLAN_RAID.est2.x, y: PLAN_RAID.est2.y, rayon: 1, quantite: 60, richesse: 1.5, odorat: 6 });
  const j = creerCorps(monde, { nom: 'joueur', joueur: true, surcharges: { gExploratrice: 0 } }), c = creerCorps(monde, { nom: 'carmin' });
  marquerRivale(c, SOUCHE_CARMIN);
  peupler(monde, j, aJoueur); peupler(monde, c, aCarmin);
  placerCoeur(monde, j, O.y * L + O.x); placerCoeur(monde, c, C.cy * L + C.cx);
  c.etat.coeurs[0].tresor[0] = tresorCarmin;
  c.etatJ2.prise[j.id] = prise;
  for (const o of [j, c]) { const J = o.etat.jetons; while (J.length < 3) J.push(nouveauJeton()); }
  for (const jt of c.etat.jetons) { jt.etat = VERROUILLE; jt.fin = debut; jt.x = -1; jt.y = -1; jt.type = 0; }
  c.revele.fill(1);
  if (parade === 'cuirasseMorsure') rect(S.x0 - 2, S.x1 + 2, P.y0, P.y1, i => { poserTypeTissu(monde, i, 2); });
  if (tenu) for (const i of aJoueur) for (let k = 0; k < 4; k++) { if (monde.proprio[i + monde.voisin[2 * k]] === j.id) monde.empreinte[4 * i + k] = 1; }
  monde.etatJ2.lieu.raids = { desRonde };
  monde.etat.cadre = [0, 0, W, H];
  return { monde, joueur: j, carmin: c, parade };
}
