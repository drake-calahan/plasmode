// PLASMODE v2 — le sol : ce qui n'est pas vivant et reste quand le corps passe. Gisements (et détritus) de chaque
// nutriment, odeur des gisements, mucus laissé par les cellules mortes. Le sol appartient à la maille, pas à un
// organisme : tout corps peut puiser dans un gisement, toute pointe évite le mucus frais.
// Une fois par seconde : le reste de chaque gisement est recompté ; gisementAtteint (première cellule d'un organisme
// posée dessus) et gisementEpuise (reste nul) sont publiés une seule fois ; l'odeur d'un gisement épuisé s'éteint ;
// le mucus s'efface lentement.
// La pénombre (cahier du jalon 1, § 4.4) : chaque organisme ne connaît du sol que ce qu'il a révélé. revele[o][i] devient
// vrai pour toujours quand une cellule de o naît à distance ≤ 60 de i (12 cellules ; distance du § 0 du modèle : pas de
// 5·f ou 7·f, f le facteur de longueur de l'arête ; seuls les murs arrêtent la recherche, un pas en diagonale est fermé
// par un mur de coin ; une cellule étrangère ne cache rien). Un gisement est révélé à un organisme dès qu'une de ses
// cellules l'est (gisementRevele, une fois). Un gisement non révélé se montre en tache floue (tache, fonction pure).

import { champ, champOrganisme, compte, publier, publierSi, aLaNaissance, apresRestauration, variables } from './monde.js';
import { hache } from './alea.js';
import { LOIN } from './distances.js';
import { agrandirTravail } from './retenue.js';
import { codeNature } from './mineraux.js';

/** Déclare les champs du sol et son compte de matière. `regles` : options des règles (richesse des détritus, mucus). */
export function installerSol(monde, regles) {
  champ(monde, 'reserve', { nutriment: true, vivant: false });    // matière restante dans le sol de la cellule
  champ(monde, 'richesse', { nutriment: true, vivant: false });   // concentration de réserve jusqu'à laquelle une cellule y puise
  champ(monde, 'odeur', { vivant: false });                       // odeur des gisements, de 0 à 1
  champ(monde, 'mucus', { vivant: false });                       // mucus des cellules mortes, de 0 à 1
  champ(monde, 'gisement', { type: Int32Array, vivant: false });  // numéro du gisement posé sur la cellule (0 : aucun)
  // la lumière du sol (cahier du J3, partie 2 § 2.3 et § 5.2 ; lot R3) : lum ∈ [0 ; 1], 0 par défaut, posée par le JSON du
  // lieu (`lumiere`, zones de valeur10/10) ; lue par le sucre du Lichen (rivales/lichen.js, sucreDeLumiere). Un champ de
  // l'acte II (j3) : nul, il ne compte ni dans l'empreinte ni dans un état d'avant
  champ(monde, 'lumiere', { type: Float32Array, vivant: false, j3: true });
  monde.etat.gisements = [null];                                  // monde.etat.gisements[numero], le premier numéro est 1
  // pénombre : revele[o][i] (1 : la cellule i est révélée à l'organisme o, pour toujours) ; gisementsReveles[numero] :
  // les organismes à qui le gisement est révélé, un bit par organisme (bit id − 1 ; l'entrée 0, sans gisement, vaut 0)
  champOrganisme(monde, 'revele', { type: Uint8Array });
  monde.etat.gisementsReveles = [0];
  installerRevelation(monde);
  // travail du relevé des gisements : plus petit organisme posé sur un gisement, annonces préparées de chaque gisement
  // (atteint, épuisé : un objet chacune, publié au plus une fois) et brouillons qui reçoivent les écritures non publiées
  const T = monde.travail;
  T.premierOrganisme = new Int32Array(1);
  // la somme des réserves d'un gisement et son drapeau « vide », écrits par ajouterReserve (décision 66)
  T.sommeGisement = new Float64Array(1); T.videGisement = new Int32Array(1);
  T.annoncesGisement = [null, null];
  T.brouillonAtteint = annonceAtteint({ numero: 0, k: 0, x: 0, y: 0 }); T.brouillonEpuise = annonceEpuise({ numero: 0, k: 0, x: 0, y: 0 });
  apresRestauration(monde, m => { m.travail.annoncesGisement.length = 2; for (let g = 1; g < m.etat.gisements.length; g++) preparerAnnonces(m, m.etat.gisements[g]); });
  monde.etat.regles = { ...monde.etat.regles, ...regles };
  compte(monde, 'sol', (m, k) => { const r = m.reserve[k]; let s = 0; for (let i = 0; i < m.N; i++) s += r[i]; return s; });
}

/**
 * Pose un gisement du nutriment k : un disque de rayon `rayon` autour de (x, y) dont chaque cellule libre de la maille
 * (ni mur ni bordure) reçoit `quantite` (matière par cellule) et la richesse `richesse` ; son odeur porte à `odorat`
 * cellules du bord (elle décroît de 1 à 0). Seul ce qui est posé est compté : avant le premier tic, la matière fait
 * partie du total initial ; ensuite elle est comptée comme apportée. Une cellule déjà prise par un gisement passe au
 * nouveau (sa matière avec elle). Un gisement qui ne pose rien est vide dès sa pose (épuisé, sans odeur ni annonce).
 * Arguments invalides (k qui n'est pas un nutriment, centre ou rayon non entiers, rayon négatif, quantité, richesse ou
 * odorat négatifs ou non finis ; une nature qui n'est pas livrée, ou une calcite qui n'est pas de M ou a une odeur : lot L11
 * du J4, mineraux.js, codeNature) : RangeError, et rien n'est posé. `nature` : 'ordinaire' (défaut) ou 'calcite', rangée dans
 * monde.etatJ2.natures (mineraux.js, NATURES).
 * @returns le numéro du gisement : sa fiche est monde.etat.gisements[numero] = { numero, k, x, y, rayon, richesse,
 *   odorat, initial (matière posée), reste (recompté chaque seconde), atteint, atteintPar (le premier organisme posé
 *   dessus, 0 : aucun), epuise }.
 */
export function poserGisement(monde, { k = 0, x, y, rayon, quantite, richesse = 1.5, odorat = 6, nature = 'ordinaire' }) {
  const positif = v => typeof v === 'number' && Number.isFinite(v) && v >= 0;
  if (!(Number.isInteger(k) && k >= 0 && k < monde.K)) throw new RangeError(`poserGisement : nutriment ${k} (un entier de 0 à ${monde.K - 1})`);
  if (!(Number.isInteger(x) && Number.isInteger(y))) throw new RangeError(`poserGisement : centre (${x}, ${y}) (deux entiers)`);
  if (!(Number.isInteger(rayon) && rayon >= 0)) throw new RangeError(`poserGisement : rayon ${rayon} (un entier positif ou nul)`);
  if (!positif(quantite) || !positif(richesse) || !positif(odorat)) throw new RangeError(`poserGisement : quantité ${quantite}, richesse ${richesse}, odorat ${odorat} (des nombres finis positifs ou nuls)`);
  // (lot L11 du J4, § 3.8.1 : la nature du gisement, ordinaire ou calcite ; mineraux.js)
  const codeN = codeNature({ k, odorat, nature });
  const { L, H, mur, gisement } = monde, reserve = monde.reserve[k], rich = monde.richesse[k];
  const numero = monde.etat.gisements.length;
  let total = 0;
  for (let dy = -rayon; dy <= rayon; dy++) for (let dx = -rayon; dx <= rayon; dx++) {
    const X = x + dx, Y = y + dy; if (X < 1 || Y < 1 || X >= L - 1 || Y >= H - 1) continue;
    const i = Y * L + X;
    if (dx * dx + dy * dy <= rayon * rayon && !mur[i]) { reserve[i] += quantite; if (richesse > rich[i]) rich[i] = richesse; gisement[i] = numero; total += quantite; }
  }
  if (monde.tic > 0) monde.apporte[k] += total;
  // (initial et reste sont créés avec un nombre à virgule : le relevé de chaque seconde y écrit des nombres à virgule)
  const fiche = variables({ numero, k, x, y, rayon, richesse, odorat, initial: 0.5, reste: 0.5, atteint: false, atteintPar: 0, epuise: false });
  fiche.initial = total; fiche.reste = total; fiche.epuise = total === 0;
  monde.etat.gisements.push(fiche);
  // drapeau sansTache du gisement (cahier du jalon 2, § 3.7 ; 0 par défaut, le chargeur des lieux le copie du JSON)
  if (monde.etatJ2.sansTache) monde.etatJ2.sansTache.push(0);
  if (monde.etatJ2.natures) monde.etatJ2.natures.push(codeN);
  // la colonie du gisement (J3-05, retenue.js : 0, il ne repousse pas ; poserColonie la pose) ; les tableaux de travail de
  // la Retenue suivent le nombre de gisements
  const J2 = monde.etatJ2;
  if (J2.colonieK) { J2.colonieK.push(0); J2.colonieTaux.push(0); J2.sterile.push(0); }
  agrandirTravail(monde, numero + 1);
  monde.etat.gisementsReveles.push(0);
  preparerAnnonces(monde, fiche);
  if (!fiche.epuise) peindreOdeur(monde, fiche);
  // un gisement posé sur des cellules déjà révélées à un organisme lui est révélé à sa pose
  for (let o = 1; o < monde.organismes.length; o++) {
    const org = monde.organismes[o], revele = org.revele;
    for (let i = 0; i < monde.N; i++) if (gisement[i] === numero && revele[i] === 1) { annoncerGisement(monde, org, numero); break; }
  }
  return numero;
}

// annonces d'un gisement, préparées à sa pose (le tic, et l'organisme pour gisementAtteint, s'écrivent à la publication)
const annonceAtteint = ({ numero, k, x, y }) => ({ tic: 0, type: 'gisementAtteint', numero, k, x, y, org: 0 });
const annonceEpuise = ({ numero, k, x, y }) => ({ tic: 0, type: 'gisementEpuise', numero, k, x, y });
function preparerAnnonces(monde, fiche) {
  const a = monde.travail.annoncesGisement;
  a[2 * fiche.numero] = annonceAtteint(fiche); a[2 * fiche.numero + 1] = annonceEpuise(fiche);
}

/** Ajoute l'odeur du gisement `g` au champ odeur (le maximum de l'odeur de chaque gisement, de 1 au bord à 0). */
function peindreOdeur(monde, g) {
  const { L, H, odeur } = monde, { x, y, rayon, odorat } = g, R = rayon + Math.floor(odorat);   // (des pas entiers)
  if (!(odorat > 0)) return;
  for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
    const X = x + dx, Y = y + dy; if (X < 1 || Y < 1 || X >= L - 1 || Y >= H - 1) continue;
    const i = Y * L + X, o = 1 - (Math.sqrt(dx * dx + dy * dy) - rayon) / odorat;
    if (o > odeur[i]) odeur[i] = o < 1 ? o : 1;
  }
}

/** Refait le champ odeur avec les seuls gisements qui ne sont pas épuisés. */
export function recalculerOdeur(monde) {
  monde.odeur.fill(0);
  const G = monde.etat.gisements;
  for (let g = 1; g < G.length; g++) if (!G[g].epuise) peindreOdeur(monde, G[g]);
}

/** Laisse `quantite` du nutriment k dans le sol de la cellule i, comme détritus : un gisement pauvre que tout corps peut reprendre. */
export function deposerDetritus(monde, i, k, quantite) {
  monde.reserve[k][i] += quantite;
  const r = monde.etat.regles.richesseDetritus;
  if (monde.richesse[k][i] < r) monde.richesse[k][i] = r;
}

/** Le sol de la cellule i nourrit-il le tissu posé dessus ? (un gisement posé, qui n'est pas vide) */
export function solNourricier(monde, i) {
  if (!monde.gisement[i]) return false;
  for (let k = 0; k < monde.K; k++) if (monde.reserve[k][i] > 0) return true;
  return false;
}

/**
 * Étape d'une fois par seconde : le mucus s'efface lentement, par blocs de BLOC_MUCUS cellules. Une longue boucle dans
 * une fonction appelée une fois par seconde est compilée en cours de route (OSR) et peut en rester là : chaque appel
 * repasse alors par l'interpréteur avant d'entrer dans la boucle compilée, et l'interpréteur met en boîte le facteur et
 * la première cellule (des allocations, mesurées sous le profil de tools/alloc.mjs). Une boucle courte appelée plus de
 * cent fois par seconde est optimisée en entier dès les premières secondes ; celle-ci ne manipule que des entiers.
 */
export function effacerMucus(monde) {
  const N = monde.N;
  for (let a = 0; a < N; a += BLOC_MUCUS) effacerBloc(monde, a, Math.min(a + BLOC_MUCUS, N));
}

const BLOC_MUCUS = 64;

/** Le mucus des cellules a à b − 1 est multiplié par effacementMucus. */
function effacerBloc(monde, a, b) {
  const mucus = monde.mucus, f = monde.etat.regles.effacementMucus;
  for (let i = a; i < b; i++) mucus[i] *= f;   // sans condition (0·f = 0) : le premier mucus ne désoptimise pas l'étape
}

/**
 * Étape d'une fois par seconde : recompte le reste de chaque gisement (la matière de son nutriment dans ses cellules),
 * annonce une seule fois qu'il est atteint (première cellule d'un organisme posée dessus) ou épuisé (reste nul), et
 * refait l'odeur, qui ne vient que des gisements non épuisés. Sans branche rare : les annonces sont préparées et
 * publiées par publierSi, l'odeur est refaite chaque seconde (quelques milliers de cellules) ; un gisement qui s'épuise
 * au bout de plusieurs minutes ne fait donc pas passer la fonction, déjà optimisée, par un chemin jamais vu.
 */
export function releverGisements(monde) {
  const G = monde.etat.gisements, T = monde.travail, premier = T.premierOrganisme, annonces = T.annoncesGisement, tic = monde.tic;
  for (let g = 1; g < G.length; g++) {
    // (le reste, un nombre à virgule, est écrit par recompterGisement, optimisée tôt : cette fonction, appelée une fois
    // par seconde, reste longtemps interprétée, et l'interpréteur met en boîte chaque nombre à virgule qu'il manipule)
    const fiche = G[g], vide = recompterGisement(monde, fiche, premier), qui = premier[0];
    const atteint = (qui !== 0) & !fiche.atteint, epuise = vide & !fiche.epuise, par = fiche.atteintPar;
    fiche.atteint = (atteint | fiche.atteint) !== 0; fiche.atteintPar = atteint !== 0 ? qui : par;
    fiche.epuise = (epuise | fiche.epuise) !== 0;
    // l'annonce reçoit le tic (et l'organisme) si elle part, le brouillon sinon
    const pa = annonces[2 * g], pe = annonces[2 * g + 1], a = atteint !== 0 ? pa : T.brouillonAtteint, e = epuise !== 0 ? pe : T.brouillonEpuise;
    a.tic = tic; a.org = qui; e.tic = tic;
    publierSi(monde, atteint, pa); publierSi(monde, epuise, pe);
  }
  recalculerOdeur(monde);
}

/**
 * Recompte le reste du gisement `fiche` (fiche.reste) : somme de la réserve de son nutriment sur ses cellules (celles du
 * disque que le champ gisement lui attribue encore), dans l'ordre de la maille ; rend 1 s'il est nul (ou négatif), 0
 * sinon. `premier[0]` reçoit le plus petit identifiant d'un organisme qui a une cellule dessus (0 : aucun).
 */
function recompterGisement(monde, fiche, premier) {
  // (décision 66 du cahier du jalon 2 : appelée une fois par seconde, cette fonction peut rester longtemps sans code
  // compilé, et l'interpréteur met en boîte chaque décimal qu'il lit ou calcule ; elle ne manipule donc que des entiers.
  // La somme des réserves, son écriture dans fiche.reste et le drapeau « vide » sont faits cellule par cellule par
  // ajouterReserve, appelée pour chaque cellule de chaque gisement, compilée bien avant : même somme, même ordre)
  const { L, gisement, proprio } = monde, { numero, x, y, rayon } = fiche, T = monde.travail, somme = T.sommeGisement, vide = T.videGisement;
  const y0 = Math.max(1, y - rayon), y1 = Math.min(monde.H - 2, y + rayon), x0 = Math.max(1, x - rayon), x1 = Math.min(L - 2, x + rayon);
  somme[0] = 0; vide[0] = 1;
  let p = 255;
  for (let Y = y0; Y <= y1; Y++) for (let X = x0; X <= x1; X++) {
    const i = Y * L + X, dedans = gisement[i] === numero, o = proprio[i];
    ajouterReserve(monde, fiche, i, dedans ? 1 : 0);
    // (sans branche : 255 pour une cellule libre ou hors du gisement, l'identifiant de l'organisme sinon)
    const q = dedans ? o | (((o - 1) >> 31) & 255) : 255;
    p = q < p ? q : p;
  }
  premier[0] = p === 255 ? 0 : p;
  return vide[0];
}

/**
 * Ajoute à la somme du gisement `fiche` (monde.travail.sommeGisement[0]) la réserve de son nutriment en i si `dedans`
 * vaut 1 (0 sinon), puis écrit la somme dans fiche.reste et le drapeau « vide » (somme nulle ou négative) dans
 * monde.travail.videGisement[0]. Les décimaux de recompterGisement passent tous ici (décision 66).
 */
function ajouterReserve(monde, fiche, i, dedans) {
  const T = monde.travail, somme = T.sommeGisement, s = somme[0] + (dedans === 1 ? monde.reserve[fiche.k][i] : 0);
  somme[0] = s; fiche.reste = s; T.videGisement[0] = s <= 0 ? 1 : 0;
}

// ---------------------------------------------------------------- pénombre

/** Rayon de la révélation autour d'une cellule née, en unités du chanfrein (12 cellules : § 4.4). */
export const RAYON_REVELATION = 60;

/** Le gisement `numero` est-il révélé à l'organisme `org` ? */
export function gisementRevele(monde, numero, org) {
  return ((monde.etat.gisementsReveles[numero] ?? 0) & (1 << (org.id - 1))) !== 0;
}

/** Révèle le gisement `numero` à l'organisme `org` s'il ne l'est pas encore, et publie gisementRevele { gisement, org }. */
function annoncerGisement(monde, org, numero) {
  const r = monde.etat.gisementsReveles, bit = 1 << (org.id - 1);
  if ((r[numero] & bit) !== 0) return;
  r[numero] |= bit;
  publier(monde, 'gisementRevele', { gisement: numero, org: org.id });
}

/**
 * Tableaux de travail de la recherche bornée (sans allocation pendant le tic, remis à zéro cellule touchée par cellule
 * touchée) et crochet de naissance : chaque cellule née révèle ce qui l'entoure.
 */
function installerRevelation(monde) {
  const N = monde.N, T = monde.travail;
  T.eRev = new Int32Array(N).fill(LOIN);          // distances entières (b = 0, algorithme de Dial)
  T.dRev = new Float64Array(N).fill(LOIN);        // distances à virgule (b > 0, Dijkstra à tas indexé)
  T.tasRev = new Int32Array(N); T.placeRev = new Int32Array(N).fill(-1);
  T.vusRev = new Int32Array(N);                    // cellules touchées par la recherche en cours
  T.seauxRev = Array.from({ length: 8 }, () => new Int32Array(N)); T.tailleRev = new Int32Array(8);
  T.gisRev = new Int32Array(N);                    // gisements rencontrés qui ne sont pas encore révélés (doublons permis)
  T.nRev = new Int32Array(2);                      // taille du tas, cellules touchées
  // Dijkstra (b > 0) ou Dial (b = 0) : drapeau entier de bruitLongueur, posé à la création du monde et reposé après chaque
  // restauration (restaurer reprend le bruitLongueur de l'instantané)
  T.dijkstraRev = monde.bruitLongueur > 0 ? 1 : 0;
  // le rayon de la révélation (cahier du J4, § 3.8.2 : 5 × vue du lieu ; RAYON_REVELATION sans vue) : un entier, reposé
  // par le chargeur des actes III et IV (charger-actes34.js) quand le lieu donne `vue`
  if (monde.rayonRevelation === undefined) monde.rayonRevelation = RAYON_REVELATION;
  apresRestauration(monde, m => { m.travail.dijkstraRev = m.bruitLongueur > 0 ? 1 : 0; });
  aLaNaissance(monde, revelerAutour);
}

/**
 * Révèle à l'organisme `org` les cellules à distance ≤ monde.rayonRevelation de la cellule i (RAYON_REVELATION sans `vue`
 * du lieu ; 5 × vue sinon, cahier du J4, § 3.8.2 ; forme d'avant : « ≤ RAYON_REVELATION ») (crochet de naissance) : recherche
 * bornée depuis i, que seuls les murs arrêtent ; algorithme de Dial sur des distances entières à b = 0, Dijkstra à tas
 * indexé sur les pas 5·f et 7·f sinon (additions et comparaisons seules, départage par indice : au bit près partout).
 * Les gisements rencontrés qui ne lui étaient pas révélés le deviennent (gisementRevele).
 */
export function revelerAutour(monde, org, i) {
  // (appelée une fois par naissance : elle ne lit pas bruitLongueur, un décimal que l'interpréteur mettrait en boîte, mais
  // son drapeau entier, posé à l'installation ; décision 66 du cahier du jalon 2)
  const n = monde.travail.dijkstraRev === 1 ? revelerDijkstra(monde, monde.travail, org, i) : revelerDial(monde, monde.travail, org, i);
  for (let a = 0; a < n; a++) annoncerGisement(monde, org, monde.travail.gisRev[a]);
}

/** Recherche de Dial (pas entiers 5 et 7) depuis `source` ; rend le nombre de gisements candidats rangés dans gisRev. */
function revelerDial(monde, T, org, source) {
  const { voisin, pasX, pasY, mur, gisement } = monde, de = T.eRev, vus = T.vusRev, seaux = T.seauxRev, taille = T.tailleRev, gis = T.gisRev;
  const revele = org.revele, rp = monde.etat.gisementsReveles, bit = 1 << (org.id - 1), st = monde.etatJ2.sansTache, R = monde.rayonRevelation;
  let nv = 1, ng = 0, attente = 1;
  de[source] = 0; vus[0] = source; seaux[0][0] = source; taille[0] = 1;
  for (let d = 0; attente > 0; d++) {
    const s = d & 7, seau = seaux[s], n = taille[s]; taille[s] = 0; attente -= n;
    for (let a = 0; a < n; a++) {
      const i = seau[a]; if (de[i] !== d) continue;   // entrée périmée : la cellule a été atteinte par plus court
      revele[i] = 1;
      // (sans branche : le gisement est rangé à chaque fois, la place n'est gardée que s'il n'est pas encore révélé ; un
      // gisement sansTache ne se révèle pas ainsi : décision 63 b du J3, revelerParExploratrices)
      const g = gisement[i]; gis[ng] = g; ng += (g !== 0) & ((rp[g] & bit) === 0) & (st[g] !== 1);
      for (let v = 0; v < 8; v++) {
        const j = i + voisin[v], nd = d + (v < 4 ? 5 : 7);
        if (((mur[j] | mur[i + pasX[v]] | mur[i + pasY[v]]) !== 0) | (nd > R) | (nd >= de[j])) continue;
        if (de[j] === LOIN) vus[nv++] = j;
        de[j] = nd; const t = nd & 7; seaux[t][taille[t]++] = j; attente++;
      }
    }
  }
  for (let a = 0; a < nv; a++) de[vus[a]] = LOIN;
  return ng;
}

/** a passe-t-il avant b dans le tas ? (distance, puis indice) : 1 ou 0 */
function avantR(dist, a, b) { const da = dist[a], db = dist[b]; return (da < db) | ((da === db) & (a < b)); }

function monterR(T, r) {
  const tas = T.tasRev, place = T.placeRev, dist = T.dRev, i = tas[r];
  while (r > 0) { const p = (r - 1) >> 1, j = tas[p]; if (avantR(dist, i, j) === 0) break; tas[r] = j; place[j] = r; r = p; }
  tas[r] = i; place[i] = r;
}

function descendreR(T, r, n) {
  const tas = T.tasRev, place = T.placeRev, dist = T.dRev, i = tas[r];
  for (;;) {
    let c = 2 * r + 1; if (c >= n) break;
    if (c + 1 < n && avantR(dist, tas[c + 1], tas[c]) === 1) c++;
    const j = tas[c]; if (avantR(dist, j, i) === 0) break;
    tas[r] = j; place[j] = r; r = c;
  }
  tas[r] = i; place[i] = r;
}

/** La cellule i, tirée du tas, rapproche ses voisines (murs seuls, diagonale fermée par un mur de coin). */
function relacherR(monde, T, i) {
  const { voisin, pasX, pasY, mur } = monde, f = monde.facteurLongueur, dist = T.dRev, place = T.placeRev, tas = T.tasRev, vus = T.vusRev, nR = T.nRev;
  const di = dist[i], R = monde.rayonRevelation;
  for (let v = 0; v < 8; v++) {
    const j = i + voisin[v];
    if ((mur[j] | mur[i + pasX[v]] | mur[i + pasY[v]]) !== 0) continue;
    const e = (v & 1) !== 0 ? 4 * j + (v >> 1) : 4 * i + (v >> 1), nd = di + (v < 4 ? 5 : 7) * f[e], dj = dist[j];
    if ((nd >= dj) | (nd > R)) continue;
    dist[j] = nd;
    if (dj >= LOIN) vus[nR[1]++] = j;
    const pj = place[j], entre = pj < 0 ? 1 : 0, r0 = nR[0], r = entre === 1 ? r0 : pj;
    nR[0] = r0 + entre; tas[r] = j; monterR(T, r);
  }
}

/** Recherche de Dijkstra (pas 5·f et 7·f) depuis `source` ; rend le nombre de gisements candidats rangés dans gisRev. */
function revelerDijkstra(monde, T, org, source) {
  const dist = T.dRev, place = T.placeRev, tas = T.tasRev, vus = T.vusRev, nR = T.nRev, gis = T.gisRev, gisement = monde.gisement;
  const revele = org.revele, rp = monde.etat.gisementsReveles, bit = 1 << (org.id - 1), st = monde.etatJ2.sansTache;
  let ng = 0;
  nR[0] = 1; nR[1] = 1; dist[source] = 0; vus[0] = source; tas[0] = source; place[source] = 0;
  while (nR[0] > 0) {
    const i = tas[0], n = nR[0] - 1; place[i] = -1; nR[0] = n;
    if (n > 0) { tas[0] = tas[n]; descendreR(T, 0, n); }
    revele[i] = 1;
    const g = gisement[i]; gis[ng] = g; ng += (g !== 0) & ((rp[g] & bit) === 0) & (st[g] !== 1);
    relacherR(monde, T, i);
  }
  const nv = nR[1];
  for (let a = 0; a < nv; a++) { dist[vus[a]] = LOIN; place[vus[a]] = -1; }
  return ng;
}

/** Décision 63 (b) du cahier du J3 : la distance (cellules, euclidienne) d'une exploratrice qui révèle un gisement sansTache. */
export const RAYON_EXPLORATRICE = 16;

/**
 * Décision 63 (b) du cahier du J3, pour tout lieu et toute scène (étape « lieu » du tic, regles.js) : un gisement
 * sansTache ne se révèle pas par les cellules nées (revelerAutour) ; il se révèle au joueur (organisme 1) au tic où l'une
 * de ses cellules élues exploratrices (monde.elu, élection du tic précédent : transport.js), avec gExploratrice > 0
 * (Curiosité 1 ou 2), est à RAYON_EXPLORATRICE cellules au plus de son centre (dx² + dy² ≤ 256) ; gisementRevele est
 * publié (annoncerGisement). Aucune allocation hors de l'annonce.
 */
export function revelerParExploratrices(monde) {
  const org = monde.organismes[1];
  if (org === undefined || org === null || org.n === 0 || !(org.P.gExploratrice > 0)) return;
  const st = monde.etatJ2.sansTache, G = monde.etat.gisements, rp = monde.etat.gisementsReveles, bit = 1 << (org.id - 1);
  const L = monde.L, elu = monde.elu, liste = org.liste, n = org.n, R2 = RAYON_EXPLORATRICE * RAYON_EXPLORATRICE;
  for (let g = 1; g < G.length; g++) {
    if (st[g] !== 1 || (rp[g] & bit) !== 0) continue;
    const gx = G[g].x, gy = G[g].y;
    for (let a = 0; a < n; a++) {
      const i = liste[a]; if (elu[i] === 0) continue;
      const dx = i % L - gx, dy = ((i / L) | 0) - gy;
      if (dx * dx + dy * dy <= R2) { annoncerGisement(monde, org, g); break; }
    }
  }
}

// les 113 vecteurs entiers (dx, dy) de dx² + dy² ≤ 36, rangés par (dy, dx) croissant : décalage du centre d'une tache
const VECTEURS_TACHE = (() => {
  const v = [];
  for (let dy = -6; dy <= 6; dy++) for (let dx = -6; dx <= 6; dx++) if (dx * dx + dy * dy <= 36) v.push(dx, dy);
  return Int32Array.from(v);
})();

/**
 * La tache floue du gisement `numero` (numéro du monde, à partir de 1 ; son numéro dans le lieu est numero − 1) : un disque
 * de rayon r + 6, centré sur le centre du gisement décalé du vecteur de rang hache(numero − 1, graine) mod 113, et la
 * classe de sa matière de départ (0 petite, sous 200 ; 1 moyenne, sous 1 000 ; 2 riche). Fonction pure de l'état déclaré :
 * la même après restauration. Remplit et rend `sortie` : { cx, cy, rayon, classe }.
 */
export function tache(monde, numero, sortie = {}) {
  const G = monde.etat.gisements;
  if (!(Number.isInteger(numero) && numero >= 1 && numero < G.length)) throw new RangeError(`tache : gisement ${numero} inconnu`);
  const f = G[numero];
  // (cahier du J4, § 3.8.2 : aucune tache au Noir, ni dans les zones cachées du lieu ; tache vide : centre −1, rayon 0,
  // classe −1 ; charger-actes34.js pose monde.sansTaches et monde.zonesCachees)
  if (monde.sansTaches === 1 || dansZoneCachee(monde.zonesCachees, f.x, f.y)) { sortie.cx = -1; sortie.cy = -1; sortie.rayon = 0; sortie.classe = -1; return sortie; }
  const r = hache(numero - 1, monde.graine) % 113;
  sortie.cx = f.x + VECTEURS_TACHE[2 * r]; sortie.cy = f.y + VECTEURS_TACHE[2 * r + 1]; sortie.rayon = f.rayon + 6;
  sortie.classe = f.initial < 200 ? 0 : f.initial < 1000 ? 1 : 2;
  return sortie;
}

/** Le point (x, y) est-il dans une des zones cachées `Z` ({ x0, y0, x1, y1 }, bornes comprises ; Z absent : non) ? */
function dansZoneCachee(Z, x, y) {
  if (Z === undefined) return false;
  for (let a = 0; a < Z.length; a++) { const z = Z[a]; if (x >= z.x0 && x <= z.x1 && y >= z.y0 && y <= z.y1) return true; }
  return false;
}

/**
 * Pose la lumière du lieu (cahier du J3, partie 4 § 2.1 et partie 2 § 2.3 ; lot R3) : chaque rectangle `zones[a]`
 * ({ x0, y0, x1, y1, valeur10 }, bornes comprises, dans la maille) reçoit lum = valeur10/10 ; une zone posée après une
 * autre la remplace où elles se recouvrent (ordre du lieu). Le chargeur l'appelle ; lum doit être dans [0 ; 1].
 */
export function poserLumiereLieu(monde, zones) {
  const L = monde.L, lum = monde.lumiere;
  for (const z of zones) {
    const v = z.valeur10 / 10;
    if (!(v >= 0 && v <= 1)) throw new RangeError(`lumière : valeur10 ${z.valeur10} (lum = valeur10/10 dans [0 ; 1], partie 2 § 2.3)`);
    for (let y = z.y0; y <= z.y1; y++) for (let x = z.x0; x <= z.x1; x++) lum[y * L + x] = v;
  }
}
