// PLASMODE v2 — le sol : ce qui n'est pas vivant et reste quand le corps passe. Gisements (et détritus) de chaque
// nutriment, odeur des gisements, mucus laissé par les cellules mortes. Le sol appartient à la maille, pas à un
// organisme : tout corps peut puiser dans un gisement, toute pointe évite le mucus frais.
// Une fois par seconde : le reste de chaque gisement est recompté ; gisementAtteint (première cellule d'un organisme
// posée dessus) et gisementEpuise (reste nul) sont publiés une seule fois ; l'odeur d'un gisement épuisé s'éteint ;
// le mucus s'efface lentement.

import { champ, compte, publierSi, apresRestauration, variables } from './monde.js';

/** Déclare les champs du sol et son compte de matière. `regles` : options des règles (richesse des détritus, mucus). */
export function installerSol(monde, regles) {
  champ(monde, 'reserve', { nutriment: true, vivant: false });    // matière restante dans le sol de la cellule
  champ(monde, 'richesse', { nutriment: true, vivant: false });   // concentration de réserve jusqu'à laquelle une cellule y puise
  champ(monde, 'odeur', { vivant: false });                       // odeur des gisements, de 0 à 1
  champ(monde, 'mucus', { vivant: false });                       // mucus des cellules mortes, de 0 à 1
  champ(monde, 'gisement', { type: Int32Array, vivant: false });  // numéro du gisement posé sur la cellule (0 : aucun)
  monde.etat.gisements = [null];                                  // monde.etat.gisements[numero], le premier numéro est 1
  // travail du relevé des gisements : plus petit organisme posé sur un gisement, annonces préparées de chaque gisement
  // (atteint, épuisé : un objet chacune, publié au plus une fois) et brouillons qui reçoivent les écritures non publiées
  const T = monde.travail;
  T.premierOrganisme = new Int32Array(1);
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
 * odorat négatifs ou non finis) : RangeError, et rien n'est posé.
 * @returns le numéro du gisement : sa fiche est monde.etat.gisements[numero] = { numero, k, x, y, rayon, richesse,
 *   odorat, initial (matière posée), reste (recompté chaque seconde), atteint, atteintPar (le premier organisme posé
 *   dessus, 0 : aucun), epuise }.
 */
export function poserGisement(monde, { k = 0, x, y, rayon, quantite, richesse = 1.5, odorat = 6 }) {
  const positif = v => typeof v === 'number' && Number.isFinite(v) && v >= 0;
  if (!(Number.isInteger(k) && k >= 0 && k < monde.K)) throw new RangeError(`poserGisement : nutriment ${k} (un entier de 0 à ${monde.K - 1})`);
  if (!(Number.isInteger(x) && Number.isInteger(y))) throw new RangeError(`poserGisement : centre (${x}, ${y}) (deux entiers)`);
  if (!(Number.isInteger(rayon) && rayon >= 0)) throw new RangeError(`poserGisement : rayon ${rayon} (un entier positif ou nul)`);
  if (!positif(quantite) || !positif(richesse) || !positif(odorat)) throw new RangeError(`poserGisement : quantité ${quantite}, richesse ${richesse}, odorat ${odorat} (des nombres finis positifs ou nuls)`);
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
  preparerAnnonces(monde, fiche);
  if (!fiche.epuise) peindreOdeur(monde, fiche);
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
  const { L, gisement, proprio } = monde, reserve = monde.reserve[fiche.k], { numero, x, y, rayon } = fiche;
  const y0 = Math.max(1, y - rayon), y1 = Math.min(monde.H - 2, y + rayon), x0 = Math.max(1, x - rayon), x1 = Math.min(L - 2, x + rayon);
  let s = 0, p = 255;
  for (let Y = y0; Y <= y1; Y++) for (let X = x0; X <= x1; X++) {
    const i = Y * L + X, dedans = gisement[i] === numero, o = proprio[i];
    s += dedans ? reserve[i] : 0;
    // (sans branche : 255 pour une cellule libre ou hors du gisement, l'identifiant de l'organisme sinon)
    const q = dedans ? o | (((o - 1) >> 31) & 255) : 255;
    p = q < p ? q : p;
  }
  premier[0] = p === 255 ? 0 : p;
  fiche.reste = s;
  return s <= 0 ? 1 : 0;
}
