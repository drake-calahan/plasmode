// PLASMODE v2 — scènes de référence : des mondes tout prêts pour les tests, les mesures et les images.
// La scène de référence est celle du prototype « morphologie » : une boîte ronde, 9 grains de sucre, un corps de
// départ de 13 cellules au centre, et un joueur scripté qui vise le grain non touché le plus proche du corps.
// Deux autres scènes : deux organismes qui se disputent les 9 grains de la même boîte, et un organisme à deux nutriments
// dont les gisements de sucre sont loin de ceux du second nutriment ; leurs joueurs scriptés passent par la commande
// appeler (creerJoueurIntentions). Et le cordon large de l'expérience 1a du prototype, qui se résorbe en un tronc.

import { creerMonde, executeur, soumettre } from './monde.js';
import { installerRegles } from './regles.js';
import { creerCorps, naitre } from './corps.js';
import { poserGisement } from './sol.js';
import { placerCoeur } from './coeur.js';
import { recalculerAttrait } from './intention.js';
import { organismeDe, celluleValide, refuser, notionOuverte } from './commandes.js';
import { trier } from './alea.js';
import { chargerLieu } from './lieux/charger.js';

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
export function sceneReference({ graine = 7, surcharges = {}, quota = 1, regles = {}, bruitLongueur = 0, notions = null, grains = GRAINS9 } = {}) {
  const monde = creerMonde({ largeur: 120, hauteur: 90, graine, nutriments: 1, bruitLongueur, notions });
  installerRegles(monde, regles);
  installerVisee(monde);
  boiteRonde(monde, 60, 45, 42);
  for (const [x, y, rayon, q] of grains) poserGisement(monde, { k: 0, x, y, rayon, quantite: q * quota, richesse: 1.5, odorat: 6 });
  const org = creerCorps(monde, { nom: 'joueur', joueur: true, surcharges });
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
  // réserve et stock mobile de chaque nutriment dans le corps, relevés à la fin de chaque seconde (avant le tic ≡ 0 mod 10,
  // dès la première seconde jouée) : les valeurs que portait le bilan à 1 Hz, retiré du jeu (arbitrage 10 du § 7.4 du
  // cahier du jalon 1), mêmes sommes dans le même ordre ; nulles avant la première seconde, comme lui
  const stocks = new Float64Array(monde.K);
  const releverStocks = () => {
    const P = org.P, m = monde.m, vol = monde.vol;
    for (let k = 0; k < monde.K; k++) {
      const phi = monde.phi[k], prov = monde.provision[k], cap = P.capacite[k], capV = P.capaciteVeine[k];
      let mobile = 0, provision = 0;
      for (let a = 0; a < org.n; a++) { const i = org.liste[a]; mobile += (cap * m[i] + capV * vol[i]) * phi[i]; provision += prov[i]; }
      stocks[k] = provision + mobile;
    }
  };
  const stockLibre = k => stocks[k];
  return {
    tic() {
      if (monde.tic > 0 && monde.tic % 10 === 0) releverStocks();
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
 * second nutriment (nutriment 1) à l'est (le plus proche à 29 cellules du corps de départ, les autres de 55 à 85). Le
 * tissu contient les deux (composition 1,5 et 0,5 : construire exige les deux parts), seul le sucre l'entretient. Le
 * corps de départ, posé sur un gisement de sucre, a 29 cellules (disque de rayon 3) : c'est ce qu'il lui faut de second
 * nutriment en réserve pour pousser jusqu'au premier gisement de l'est (avec 13 cellules, il s'arrête en chemin, faute
 * de quoi construire). Son joueur scripté appelle d'abord un gisement du nutriment qu'il n'a jamais extrait, puis celui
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
 * @returns {{ monde, org }}
 */
export function sceneDisqueNourri({ graine = 1, cellules = 200, phi = 0.8, acte = 1, surcharges = {}, regles = {}, bruitLongueur = 0.15 } = {}) {
  const cote = 26, c = cote >> 1, monde = creerMonde({ largeur: cote, hauteur: cote, graine, nutriments: 1, bruitLongueur });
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
  poserGisement(monde, { k: 0, x: c, y: c, rayon: cote, quantite: 1e4, richesse: phi, odorat: 0 });
  const org = creerCorps(monde, { nom: 'disque', joueur: true, surcharges });
  for (let i = 0; i < monde.N; i++) {
    if (!pris[i] || !naitre(monde, org, i, 1)) continue;
    monde.phi[0][i] = phi; monde.provision[0][i] = org.P.capaciteReserve[0] * phi;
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
