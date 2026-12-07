// PLASMODE v2 — structures du réseau : chauffe du moteur JavaScript, une fois par processus, à la première installation.
// Le moteur compile une fonction quand elle a assez servi, d'après ce qu'il a vu passer (types des valeurs, formes des
// objets, branches prises). Tant qu'une fonction n'est pas compilée, ou après une désoptimisation (une branche jamais
// prise, un type jamais vu), chaque nombre décimal qu'elle calcule est mis en boîte sur le tas : la passe alloue, et
// elle est lente (de 3 à 10 ms les premières minutes). La chauffe fait tourner la passe sur un petit monde dessiné, jeté
// ensuite, qui emprunte les chemins du code : veines qui passent les seuils dans les deux sens, boucle autour d'un mur,
// rival enclos, delta, pont, étoile, fourche, plexus, cordon épais, tissu à empreinte, isthme, fragment sur un gisement
// en partie épuisé, avancée, cœur qui change de place, mur posé puis retiré, structures qui naissent, s'éclipsent,
// finissent et reviennent, rival puis corps qui meurent ; d'abord sur le même dessin avec des capacités minuscules
// (débordements). Les valeurs posées sont décimales comme dans une partie (une conductance entière apprendrait au moteur
// des entiers qu'une partie démentirait), et les débits de signes mêlés (une veine parcourue dans le sens inverse de ses
// arêtes porte un débit négatif). Les durées du suivi sont raccourcies (mêmes types) pour que les fins, les retours et
// les noms repris arrivent en peu de passes.
// Rien n'en reste dans le monde réel ni dans un autre : son monde, ses organismes, ses tableaux de travail et ses
// événements sont jetés ; seul le moteur a appris. Coût unique, au chargement : de 0,68 à 0,97 s (médiane 0,83 s sur
// sept essais, dont de 0,43 à 0,68 s pour le rodage), contre de 0,24 à 0,31 s pour la v2 (80bce8e), sans rodage (docs § 10.3).

import { creerMonde, arete, retirer, VX, VY } from '../monde.js';
import { installerRegles } from '../regles.js';
import { creerCorps, naitre, nouveauCoeur } from '../corps.js';
import { poserGisement } from '../sol.js';
import { passeStructures } from './installation.js';
import { tableau, evenementsReseau } from './tableau.js';
import { E_C_PASSE } from './etat.js';

let faite = false, finie = false;

/** La chauffe de ce processus est-elle finie ? (fausse avant elle et pendant elle : ses propres mondes) */
export function chauffeFinie() { return finie; }

// durées du suivi raccourcies (entiers comme les valeurs par défaut) ; chemins du tableau de bord à chaque passe utile
const RAPIDE = { confirme: 2, dureeMin: 1, tenue: 2, finCourte: 6, sursis: 3, sursisCourt: 2, memoire: 3, memoireCoupe: 4, memoireNom: 9, classeDelai: 2, tableauPeriode: 2 };
// capacités minuscules : chaque débordement passe au moins une fois
// bouts des sept rayons du delta autour du gisement (10, 10), de 30° en 30° (de 120° à 300°, hors des côtés de la boucle)
const RAYONS = Int32Array.of(6, 18, 2, 15, 1, 10, 2, 6, 6, 2, 10, 1, 15, 2);
const PETIT = { ...RAPIDE, maxGisements: 3, maxNoeuds: 7, maxSegments: 9, maxFaces: 1, maxCandidats: 3, maxPistes: 4, cellulesPistes: 40, maxPaires: 2, maxNoyaux: 1, maxTerminaux: 2 };

/**
 * Chauffe la passe des structures, une seule fois par processus (les appels suivants ne font rien et rendent false).
 * `modele` : le monde réel en cours d'installation, dont le monde dessiné reprend le nombre de nutriments, le pas de temps
 * et bruitLongueur (mêmes formes d'objets, mêmes branches).
 */
export function prechaufferStructures(modele) {
  if (faite) return false;
  faite = true;
  // les débordements d'abord : le moteur note leurs chemins, puis compile la passe sur la partie dessinée avec ce qu'il a
  // vu des deux ; dans l'ordre inverse, les dernières passes (capacités minuscules) désoptimisaient le suivi, que la
  // partie réelle reprenait sans code compilé pendant 100 à 250 passes (2,3 Kio alloués par passe en moyenne sur les
  // 1 000 premières, au lieu de 1 Kio au plus : docs § 10.3)
  jouer(modele, PETIT, 30);
  jouer(modele, RAPIDE, 150);
  completer(modele, RAPIDE, 12);
  roder(modele, RAPIDE, RODAGE);
  finie = true;
  return true;
}

// Outils de dessin d'un monde de chauffe, pour le corps A : conductances données pour Dmax = 400 (facteur f), comme les
// seuils ; les débits portent le signe du sens de parcours (une veine parcourue à rebours de ses arêtes porte un débit
// négatif).
function atelier(monde, A, f) {
  const L = monde.L, H = monde.H, mur = monde.mur, proprio = monde.proprio, D = monde.D, Qm = monde.Qm;
  const vivant = (o, x, y) => { const i = y * L + x; if (!proprio[i] && !mur[i]) naitre(monde, o, i, 1.37); return i; };
  const tuer = (x, y) => { const i = y * L + x; if (proprio[i]) retirer(monde, i); };
  const poser = (a, b, d, q) => {
    const dx = b % L - a % L, dy = ((b / L) | 0) - ((a / L) | 0);
    for (let k = 0; k < 8; k++) if (VX[k] === dx && VY[k] === dy) { const e = arete(monde, a, k), sg = k & 1 ? -1 : 1; D[e] = d * f; for (let n = 0; n < Qm.length; n++) Qm[n][e] = sg * (n ? 0.5 * q : q); return e; }
    return -1;
  };
  const veine = (x0, y0, x1, y1, d, q) => {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) || 1; let prec = -1;
    for (let s = 0; s <= n; s++) { const i = vivant(A, Math.round(x0 + (x1 - x0) * s / n), Math.round(y0 + (y1 - y0) * s / n)); if (prec >= 0 && prec !== i && proprio[i] === A.id) poser(prec, i, d, q); prec = i; }
  };
  const grain = (x, y, r) => { poserGisement(monde, { k: 0, x, y, rayon: r, quantite: 50.5, richesse: 1.5, odorat: 0 }); for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (dx * dx + dy * dy <= r * r) vivant(A, x + dx, y + dy); };
  const disque = (o, cx, cy, r) => { for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (dx * dx + dy * dy <= r * r) vivant(o, cx + dx, cy + dy); };
  const bloc = (o, x0, y0, x1, y1) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) vivant(o, x, y); };
  // tissu : une petite conductance sur chaque arête entre deux cellules d'un même organisme (le corps est connexe)
  const tisser = () => {
    for (let i = L; i < L * (H - 1); i++) {
      const o = proprio[i]; if (!o) continue;
      for (let k = 0; k < 8; k++) { const j = i + monde.voisin[k]; if (proprio[j] === o) { const e = arete(monde, i, k); if (!(D[e] > 0)) D[e] = 1.3 * f; } }
    }
  };
  const murs = () => { for (let x = 0; x < L; x++) { mur[x] = 1; mur[(H - 1) * L + x] = 1; } for (let y = 0; y < H; y++) { mur[y * L] = 1; mur[y * L + L - 1] = 1; } };
  return { vivant, tuer, veine, grain, disque, bloc, tisser, murs };
}

// Compléments du monde dessiné, sur un monde à part (la place y manque) : un corps en trois masses reliées par deux
// couloirs (isthme à deux frontières : la seconde paire de parts et les coupes entre plusieurs paires), un amas de quatre
// jonctions (deux veines croisées par deux autres, à 4 cellules l'une de l'autre) et un amas étiré (quatre jonctions sur
// une veine, à 5 cellules l'une de l'autre, abandonné). Sans eux, le premier amas, le premier amas étiré ou le premier
// corps en trois parts d'une partie désoptimisait plexus ou partsIsthme (scène de croissance vers le tic 2 900, gélose
// vers le tic 1 400 ; cahier du jalon 1, § 7.4, lot 0b, tâche 12).
function completer(modele, options, passes) {
  const L = 48, H = 30;
  const monde = creerMonde({ largeur: L, hauteur: H, graine: 1, nutriments: modele.K, dt: modele.dt, bruitLongueur: modele.bruitLongueur });
  installerRegles(monde, { structures: options });
  const A = creerCorps(monde, { nom: 'complements' });
  const f = (A.P.Dmax > 0 ? A.P.Dmax : 400) / 400, { veine, disque, bloc, tisser, murs } = atelier(monde, A, f);
  murs();
  disque(A, 7, 8, 4); disque(A, 21, 8, 4); disque(A, 35, 8, 4); bloc(A, 11, 8, 17, 9); bloc(A, 25, 8, 31, 9);   // trois parts
  veine(4, 19, 20, 19, 30.5, 1.1); veine(4, 23, 20, 23, 30.5, 1.1); veine(9, 14, 9, 28, 30.5, 1.1); veine(13, 14, 13, 28, 30.5, 1.1);   // amas
  veine(22, 21, 46, 21, 30.5, 1.1); for (let x = 27; x <= 42; x += 5) veine(x, 15, x, 27, 30.5, 1.1);   // amas étiré
  for (let k = 0; k < passes; k++) {
    monde.tic += 10;
    tisser();
    passeStructures(monde);
    monde.evenements.length = 0;
  }
}

// Rodage : `passes` passes sur un petit monde fixe — une boucle autour d'un mur, un pont vers une feuille, un tissu à
// empreinte collé à la boucle, une avancée qui naît et meurt — jouées après le monde dessiné, dont le moteur a déjà noté
// les chemins. Le moteur ne compile une fonction qu'après qu'elle a assez servi : quelque 5 000 appels pour une fonction
// appelée une fois par passe et presque sans boucle (records du réseau, tableau de bord, reconnaitre, liaisons d'une
// ossature courte, détecteurs qui ne trouvent rien ou peu), et chaque nombre décimal qu'elle lit d'ici là est mis en
// boîte sur le tas (de 100 à 400 octets par passe dans la partie de référence, jusqu'à la 700e passe et au-delà).
// Une passe y coûte environ 90 µs : le rodage prend de 0,43 à 0,68 s au chargement (cahier du jalon 1, § 7.4, lot 0b,
// tâche 12).
const RODAGE = 5000;
function roder(modele, options, passes) {
  const L = 32, H = 20;
  const monde = creerMonde({ largeur: L, hauteur: H, graine: 1, nutriments: modele.K, dt: modele.dt, bruitLongueur: modele.bruitLongueur });
  installerRegles(monde, { structures: options });
  // un cadre, comme les scènes de partie (sans effet sur la passe : il ne sert qu'aux images) : le moteur voit monde.etat
  // sous ses deux formes, avec et sans cadre, et majSites, compilé ici pour les deux, ne se désoptimise pas à la première
  // passe d'une partie
  monde.etat.cadre = [0, 0, L, H];
  const A = creerCorps(monde, { nom: 'rodage' }), mur = monde.mur, emp = monde.empreinte, X = monde.travail.structures;
  const f = (A.P.Dmax > 0 ? A.P.Dmax : 400) / 400, { vivant, tuer, veine, grain, bloc, tisser, murs } = atelier(monde, A, f);
  murs();
  for (let y = 8; y <= 11; y++) for (let x = 14; x <= 17; x++) mur[y * L + x] = 1;            // mur enclos par la boucle
  grain(5, 4, 1); grain(26, 4, 1); grain(26, 15, 1); grain(5, 15, 1); grain(29, 10, 1);
  veine(5, 4, 26, 4, 40.3, 2.1); veine(26, 4, 26, 15, 20.7, 0.6); veine(26, 15, 5, 15, 30.1, 1.2); veine(5, 15, 5, 4, 25.4, 0.9);
  veine(26, 10, 29, 10, 12.3, 0.4);                                                             // pont vers une feuille
  // branche en équerre sur le côté haut, avec un éperon d'une cellule à son coin : l'élagage coupe l'éperon à chaque passe
  // et le coin, redevenu simple, est aminci (reamincir le retire) ; la partie retirait ses premières cellules ainsi sans
  // code compilé jusque vers sa 375e passe (de 3 à 4 Kio sur ses 300 premières passes ; cahier du jalon 1, § 7.4, lot 0b,
  // tâche 12)
  veine(12, 4, 12, 2, 40.3, 2.1); veine(12, 2, 16, 2, 40.3, 2.1); veine(12, 2, 11, 1, 40.3, 2.1);
  bloc(A, 8, 16, 13, 18);                                                                        // tissu collé à la boucle
  for (let x = 8; x <= 13; x++) { const i = 17 * L + x; for (let d = 0; d < 4; d++) emp[4 * i + d] = 0.71; }   // empreinte
  if (A.etat.coeurs.length === 0) A.etat.coeurs.push(nouveauCoeur(monde.K));
  A.etat.coeurs[0].cellule = 4 * L + 5;
  for (let k = 0; k < passes; k++) {
    monde.tic += 10;
    const x = 19 + (k & 3); for (let y = 16; y <= 18; y++) { if (k & 4) tuer(x, y); else vivant(A, x, y); }   // avancée
    // toutes les seize passes, l'index des sites, les distances entre gisements (lignes libres, géodésiques) et les
    // chemins du tableau de bord sont refaits, comme après une restauration : le réseau du rodage ne change pas, et une
    // partie reprenait ces fonctions sans code compilé pendant ses 300 premières passes (de 100 à 700 octets par passe) ;
    // majSites, qui rend la main dès sa première ligne quand rien n'a changé, n'était recompilé qu'à la première passe
    // d'une partie (2,7 Kio sur ses dix premières passes)
    if ((k & 15) === 0) { X.sitesVersion = -1; X.dGeoValide = false; A.structEtat[E_C_PASSE] = -1; }
    tisser();
    passeStructures(monde);
    monde.evenements.length = 0;
  }
}

function jouer(modele, options, passes) {
  const L = 80, H = 60;
  const monde = creerMonde({ largeur: L, hauteur: H, graine: 1, nutriments: modele.K, dt: modele.dt, bruitLongueur: modele.bruitLongueur });
  installerRegles(monde, { structures: options });
  // le rival d'abord : la passe traite les organismes dans l'ordre de leur numéro (tic multiple de 10), et les tableaux de
  // travail gardent à la fin de la passe l'état du dernier, le corps dessiné, que reprennent les appels qui suivent la passe
  const B = creerCorps(monde, { nom: 'rival' }), A = creerCorps(monde, { nom: 'chauffe' }), X = monde.travail.structures;
  const mur = monde.mur, D = monde.D, emp = monde.empreinte;
  const f = (A.P.Dmax > 0 ? A.P.Dmax : 400) / 400;                  // conductances données pour Dmax = 400, comme les seuils
  const { vivant, tuer, veine, grain, disque, bloc, tisser, murs } = atelier(monde, A, f);
  murs();
  for (let y = 22; y <= 27; y++) for (let x = 30; x <= 33; x++) mur[y * L + x] = 1;          // mur enclos par la boucle
  // gisements : quatre coins de la boucle, une feuille au bout d'un pont, trois feuilles d'une étoile, un sous le fragment
  grain(10, 10, 2); grain(50, 10, 2); grain(50, 40, 2); grain(10, 40, 2); grain(30, 4, 1);
  grain(70, 17, 1); grain(73, 25, 1); grain(69, 32, 1); poserGisement(monde, { k: 0, x: 72, y: 52, rayon: 1, quantite: 20.5, richesse: 1.5, odorat: 0 });
  for (let n = 0; n < monde.K; n++) monde.reserve[n][52 * L + 71] = 0;                           // une cellule épuisée du gisement
  disque(A, 6, 50, 4); disque(A, 22, 52, 4); bloc(A, 10, 51, 18, 52);                          // isthme : deux masses et un couloir
  veine(10, 40, 10, 46, 18.7, 0.9);
  bloc(A, 53, 44, 62, 54); veine(50, 40, 54, 45, 14.1, 0.6);                                     // tissu (empreinte)
  bloc(B, 24, 25, 26, 27);                                                                       // rival enclos par la boucle
  const coeur = [10 * L + 10, 18 * L + 40];
  for (let k = 0; k < passes; k++) {
    monde.tic += 10;
    const t = k % 40;
    // boucle : trois côtés fixes, le quatrième passe les seuils dans les deux sens ; coupée une partie du temps
    veine(10, 10, 50, 10, 40.3, 2.1); veine(50, 10, 50, 40, 20.7, 0.4 + (k % 5) * 0.21); veine(10, 40, 10, 10, 30.1, 1.2);
    veine(50, 40, 10, 40, 5.3 + (k % 6), 0.3);
    for (let r = 0; r < 7; r++) veine(10, 10, RAYONS[2 * r], RAYONS[2 * r + 1], 15.2 + r * 0.7, 0.2 + (k & 1) * 0.1);   // delta
    veine(30, 4, 30, 10, 12.3, 0.4);                                                             // pont vers une feuille
    veine(50, 24, 64, 24, 15.2, 0.5); veine(64, 24, 70, 17, 9.7, 0.2); veine(64, 24, 73, 25, 9.7, 0.2); veine(64, 24, 69, 32, 9.7, 0.2);   // étoile
    veine(20, 18, 20, 11, 22.6, 0.8); veine(20, 18, 14, 23, 22.6, 0.8); veine(20, 18, 26, 23, 22.6, 0.8);   // fourche
    veine(40, 18, 40, 11, 30.5, 1.1); veine(40, 18, 40, 25, 30.5, 1.1); veine(40, 18, 35, 18, 30.5, 1.1); veine(40, 18, 46, 18, 30.5, 1.1);   // plexus
    for (let y = 30; y <= 34; y++) veine(14, y, 46, y + ((k >> 3) & 1), 25.4 + (y & 1) * 10.2, 0.6);   // cordon de cinq brins
    veine(10, 32, 14, 32, 25.4, 0.6); veine(46, 32, 50, 32, 25.4, 0.6);
    // empreinte : une ligne de mémoire de service dans le tissu, sans veine ; parfois une veine la reprend
    for (let x = 53; x <= 62; x++) { const i = 49 * L + x; for (let d = 0; d < 4; d++) emp[4 * i + d] = 0.71; }
    if (t >= 30) veine(53, 49, 62, 49, 9.1, 0.3);
    else for (let x = 53; x < 62; x++) { const i = 49 * L + x; for (let d = 0; d < 4; d++) if (D[4 * i + d] > 2 * f) D[4 * i + d] = 1.3 * f; }
    // avancée : une colonne naît à chaque passe, puis meurt
    if (k % 20 < 10) { const x = 27 + (k % 10); for (let y = 50; y <= 53; y++) vivant(A, x, y); }
    else { const x = 27 + (k % 10); for (let y = 50; y <= 53; y++) tuer(x, y); }
    // fragment (sur un gisement : bouture) une partie du temps
    if (k % 24 >= 4 && k % 24 < 16) bloc(A, 71, 51, 73, 53); else for (let y = 51; y <= 53; y++) for (let x = 71; x <= 73; x++) tuer(x, y);
    tisser();
    if (t >= 12 && t < 24) for (let y = 11; y < 40; y++) { const i = y * L + 10; for (let d = 0; d < 8; d++) D[arete(monde, i, d)] = 0; }   // boucle coupée
    if (t >= 20 && t < 26) for (let y = 51; y <= 52; y++) tuer(14, y);                              // isthme rompu : deux fragments
    else for (let y = 51; y <= 52; y++) vivant(A, 14, y);
    if (A.etat.coeurs.length === 0) A.etat.coeurs.push(nouveauCoeur(monde.K));   // le cœur de départ, sans battement
    A.etat.coeurs[0].cellule = coeur[(k / 25 | 0) & 1];
    if (k === passes - 8) for (let y = 25; y <= 27; y++) for (let x = 24; x <= 26; x++) tuer(x, y);   // le rival meurt
    // un mur posé puis retiré loin du corps : les caches déduits des murs sont refaits en cours de partie (et pas seulement
    // à la première passe, quand le moteur n'a encore rien noté), comme après une restauration ou un mur posé par le joueur
    if (k === 40 || k === 80) mur[3 * L + 60] ^= 1;
    passeStructures(monde);
    // le tableau de bord et les records, appelés une fois par passe et presque sans boucle, ne sont compilés par le moteur
    // qu'après un millier d'appels : la chauffe les refait trois fois sur la même passe (sans effet sur ce qu'elle apprend
    // d'autre : chemins déjà à jour, mêmes mesures)
    for (let r = 0; r < 3; r++) { tableau(monde, X, A.structEtat); evenementsReseau(monde, X, A.structEtat); }
    monde.evenements.length = 0;
  }
  // mort : le corps disparaît de gauche à droite, veines, boucles et gisements compris, puis l'organisme est vide
  for (let k = 0; k < 22; k++) {
    monde.tic += 10;
    const x1 = 4 * (k + 1); for (let y = 1; y < H - 1; y++) for (let x = x1 - 4; x < x1 && x < L - 1; x++) tuer(x, y);
    passeStructures(monde);
    monde.evenements.length = 0;
  }
}
