// PLASMODE v2 — l'écriture de la trame du J1 (cahier du jalon 1, § 3.5 et § 3.6). À chaque tic, la logique publie dans un
// tampon (ArrayBuffer) une trame en lecture seule : l'interface et la peau ne lisent qu'elle (src/interface/lecteur-trame.js).
// Les décalages, les colonnes et les codes viennent de trame-format.js, seule source de la disposition.
//
// creerEcrivain(monde, tampons) prépare l'écriture dans des tampons donnés une fois (3 pour une partie : src/jeu/partie.js) :
// une vue typée par partie de la trame et par tampon, faite ici, puis plus aucune allocation. ecrireTrame(E, rang) écrit
// dans tampons[rang] l'état du monde à la fin du dernier tic joué (monde.tic − 1) et rend le nombre d'événements qu'elle
// porte (32 au plus).
//
// Événements. Les événements du monde (monde.evenements, objets) sont codés en entiers (§ 3.6) dans une file circulaire de
// FILE_MAX événements, dans leur ordre ; ceux d'un autre organisme que le joueur (org 2 à 4) n'entrent pas dans la trame.
// Une trame porte les 32 plus anciens de la file qui n'ont pas été validés. validerEvenements(E, n) retire de la file les n
// premiers, quand la trame qui les porte a été prise par le lecteur : une trame publiée et remplacée sans avoir été prise
// (sautée) ne valide rien, et la suivante porte donc ses événements en tête, dans l'ordre (protocole du § 3.1). Ce qui
// dépasse 32 attend les trames suivantes. Si la file déborde (aucun lecteur ne prend les trames, comme dans l'arène), les
// plus anciens sont oubliés et comptés (E.perdus) ; les outils lisent les événements complets du monde, pas la trame.
//
// Champs calculés (§ 3.5) : la puce d'une structure (cellule de l'empreinte la plus proche du barycentre, en entiers,
// départage par indice) ; l'ordre de la Sélection des structures visibles (cleSelection, tri par insertion sur une clé
// entière, sans .sort) et le rang par cellule de la première qui la couvre ; les gisements par leur numéro dans le lieu
// (numéro du monde − 1) ; les cibles en attente des jetons ; les tronçons épais recopiés de org.troncons (rangés par la
// passe des structures : structures/installation.js, rangerTroncons). E.structuresTronquees compte les trames qui ont
// laissé des structures visibles hors des 64 lignes.

import {
  disposition, EN_TIC, EN_POULS, EN_W, EN_H, EN_VIVANTES, PROPRIO_MUR, VIDE, GI_LIGNES, TA_LIGNES, EP_LIGNES, JE_LIGNES, CO_LIGNES,
  ST_LIGNES, TR_LIGNES, TR_LARGEUR, EV_LIGNES, EVENEMENTS, COMMANDES, GENRES, TYPES_STRUCTURE, CLASSES_STRUCTURE, CAUSES_PERTE,
  CAUSES_DEPLACEMENT, DEBORDEMENTS, OBJECTIFS, REPU_PROVISOIRE, cleSelection, coderStructure, coderEtat, coderTenu,
} from './trame-format.js';
import { plafondCoeur } from './coeur.js';
import { tache } from './sol.js';
import { TYPES, NT } from './structures/types.js';
import { NF, E_NPISTES, P_TYPE, P_NUM, P_CONFIRME, P_LATENT, P_ETEINTE, P_CLASSE, P_DEB, P_N, P_MANQUES, P_A } from './structures/etat.js';

/** Événements que la file des événements codés garde au plus avant d'oublier les plus anciens. */
export const FILE_MAX = 4096;

const TABLEAUX = { Uint8: Uint8Array, Uint16: Uint16Array, Int16: Int16Array, Int32: Int32Array, Uint32: Uint32Array, Float32: Float32Array };
const DIRECTION_ARETE = [0, 2, 4, 6];   // direction (monde.js, VX/VY) de l'arête « avant » k : E, S, SE, SO
// rang de l'attribut « longueur » de chaque type de structure (−1 : la longueur est le nombre de cellules)
const RANG_LONGUEUR = Int32Array.from(TYPES, T => T.attributs.indexOf('longueur'));
const aCle = (table, cle) => typeof cle === 'string' && Object.prototype.hasOwnProperty.call(table, cle);

function vues(tampon, d) {
  const v = {};
  for (const nom in d.parties) { const p = d.parties[nom]; v[nom] = new TABLEAUX[p.type](tampon, p.decalage, p.nombre); }
  // les cellules du joueur à la dernière écriture de ce tampon : ailleurs, ses champs 2, 5 et 19 sont déjà à zéro (1 au
  // départ : la première écriture remet tout à zéro, quel que soit le contenu du tampon)
  v.joueurAvant = new Uint8Array(d.N).fill(1);
  return v;
}

/**
 * Prépare l'écriture des trames du monde dans les tampons donnés (un ou plusieurs ArrayBuffer d'au moins
 * tailleTrame(W, H) octets ; RangeError sinon). Rend l'écrivain, à passer à ecrireTrame et validerEvenements. Champs lus
 * par les appelants : perdus (événements oubliés par la file), structuresTronquees (trames à plus de 64 structures
 * visibles), lus (événements du monde déjà codés : un appelant qui retire des événements du début de monde.evenements le
 * diminue d'autant).
 */
// Compte, par corps, les cellules déliées (tDelie ≥ 0) des n premières de la liste ; rend le plus grand corps compté.
function compterDelies(liste, n, corps, tDelie, compte) {
  let max = 0;
  for (let a = 0; a < n; a++) {
    const i = liste[a];
    if (tDelie[i] >= 0) { const lab = corps[i]; compte[lab]++; if (lab > max) max = lab; }
  }
  return max;
}
// (chauffe : les deux chemins de compterDelies ont leur retour de type avant le premier corps délié d'une partie ; V8
// n'attache son vecteur de retour qu'après quelques appels, d'où les 64 appels)
{ const l = Int32Array.of(0, 1), c = new Int32Array(4), co = Int32Array.of(1, 2), td = Int32Array.of(-1, 5); for (let a = 0; a < 64; a++) compterDelies(l, 2, co, td, c); }

export function creerEcrivain(monde, tampons) {
  const d = disposition(monde.L, monde.H);
  if (!Array.isArray(tampons) || tampons.length === 0) throw new RangeError('trame : au moins un tampon');
  for (const t of tampons) if (!(t instanceof ArrayBuffer) || t.byteLength < d.taille) throw new RangeError(`trame : un tampon d'au moins ${d.taille} octets`);
  const maxPistes = monde.organismes[1] && monde.organismes[1].structPistes ? (monde.organismes[1].structPistes.length / NF) | 0 : 1;
  return {
    monde, d, tampons, places: tampons.map(t => vues(t, d)),
    file: new Int32Array(4 * FILE_MAX), debut: 0, fin: 0, lus: 0, perdus: 0, structuresTronquees: 0,
    cles: new Float64Array(maxPistes), pistes: new Int32Array(maxPistes), compteCorps: new Int32Array(monde.N + 1),
    tache: { cx: 0, cy: 0, rayon: 0, classe: 0 },
    murs: Int32Array.from(listeMurs(monde)),
    // abscisse et ordonnée de chaque cellule (les puces des structures les somment sans division)
    xs: Int32Array.from({ length: monde.N }, (_, i) => i % monde.L), ys: Int32Array.from({ length: monde.N }, (_, i) => (i / monde.L) | 0),
  };
}

function listeMurs(monde) { const l = []; for (let i = 0; i < monde.N; i++) if (monde.mur[i] !== 0) l.push(i); return l; }

/** Événements codés en attente (pas encore validés). */
export function evenementsEnAttente(E) { return E.fin - E.debut; }

/** Retire de la file les n premiers événements en attente : ceux de la trame que le lecteur vient de prendre. */
export function validerEvenements(E, n) {
  const m = n < E.fin - E.debut ? n : E.fin - E.debut;
  E.debut += m > 0 ? m : 0;
}

// range [type, a1, a2, a3] au bout de la file (oublie le plus ancien si elle est pleine)
function ranger(E, type, a1, a2, a3) {
  if (E.fin - E.debut >= FILE_MAX) { E.debut++; E.perdus++; }
  const o = 4 * (E.fin % FILE_MAX), f = E.file;
  f[o] = type; f[o + 1] = a1; f[o + 2] = a2; f[o + 3] = a3;
  E.fin++;
}

// code l'événement e du monde (§ 3.6) et le range, s'il est du joueur (ou sans organisme)
function coder(E, e, L) {
  const org = e.org;
  if (org !== undefined && org !== 0 && org !== 1) return;
  const type = e.type;
  if (!aCle(EVENEMENTS, type)) return;
  const T = EVENEMENTS[type];
  switch (type) {
    case 'gisementRevele': ranger(E, T, e.gisement - 1, org | 0, 0); break;
    case 'gisementAtteint': ranger(E, T, e.numero - 1, org | 0, 0); break;
    case 'gisementEpuise': ranger(E, T, e.numero - 1, 0, 0); break;
    case 'intentionAtteinte': ranger(E, T, e.epingle | 0, org | 0, (e.y | 0) * L + (e.x | 0)); break;   // a3 : la cible (indice de cellule)
    case 'coupe': ranger(E, T, org | 0, e.cellules | 0, e.partiel ? 1 : 0); break;
    case 'delie': ranger(E, T, org | 0, e.corps | 0, e.cellules | 0); break;
    case 'coeurAffame': ranger(E, T, e.coeur | 0, e.cible | 0, org | 0); break;
    case 'coeurDeplace': ranger(E, T, e.coeur | 0, e.vers | 0, aCle(CAUSES_DEPLACEMENT, e.cause) ? CAUSES_DEPLACEMENT[e.cause] : 0); break;
    case 'coeurRepu': ranger(E, T, e.coeur | 0, e.k | 0, org | 0); break;
    case 'coeurProvisoire': ranger(E, T, e.coeur | 0, e.cellule | 0, org | 0); break;
    case 'coeurFondu': ranger(E, T, e.coeur | 0, e.recoit | 0, org | 0); break;
    case 'coeurPerdu': ranger(E, T, e.coeur | 0, e.cellule | 0, org | 0); break;
    case 'organismeMort': ranger(E, T, org | 0, 0, 0); break;
    case 'refus': ranger(E, T, aCle(COMMANDES, e.commande) ? COMMANDES[e.commande] : COMMANDES.autre, e.code | 0, e.epingle | 0); break;
    case 'structure': {
      const nom = e.structure, t = aCle(TYPES_STRUCTURE, nom) ? TYPES_STRUCTURE[nom] : -1;
      const c = t >= 0 ? CLASSES_STRUCTURE[t].indexOf(e.classe) : 0;
      ranger(E, T, aCle(GENRES, e.genre) ? GENRES[e.genre] : 0, e.numero | 0, t >= 0 ? coderStructure(t, c > 0 ? c : 0) : 0);
      break;
    }
    case 'debordement': ranger(E, T, aCle(DEBORDEMENTS, e.debordement) ? DEBORDEMENTS[e.debordement] : 0, org | 0, 0); break;
    case 'objectifAtteint': ranger(E, T, aCle(OBJECTIFS, e.objectif) ? OBJECTIFS[e.objectif] : 0, e.progres | 0, 0); break;
    case 'floconTenu': ranger(E, T, e.gisement - 1, 0, 0); break;
    case 'premierTronc': ranger(E, T, e.identite | 0, e.puce | 0, 0); break;
    case 'lieuGagne': ranger(E, T, 0, 0, 0); break;
    case 'lieuPerdu': ranger(E, T, aCle(CAUSES_PERTE, e.cause) ? CAUSES_PERTE[e.cause] : 0, 0, 0); break;
    default: break;
  }
}

/**
 * Écrit dans tampons[rang] la trame de l'état du monde après le tic monde.tic − 1 (§ 3.5) ; les événements publiés depuis
 * l'appel précédent sont d'abord codés dans la file. Rend le nombre d'événements portés (à valider par validerEvenements
 * quand la trame est prise). Sans allocation.
 */
export function ecrireTrame(E, rang) {
  const monde = E.monde, v = E.places[rang];
  if (v === undefined) throw new RangeError(`trame : pas de tampon de rang ${rang}`);
  const ev = monde.evenements;
  for (let a = E.lus; a < ev.length; a++) coder(E, ev[a], monde.L);
  E.lus = ev.length;
  const tic = monde.tic - 1, { L: W, H, N, mur, proprio } = monde, org = monde.organismes.length > 1 ? monde.organismes[1] : null;
  // 1. en-tête
  let vivantes = 0;
  for (let o = 1; o < monde.organismes.length; o++) vivantes += monde.organismes[o].n;
  const en = v.entete;
  en[EN_TIC] = tic < 0 ? 0 : tic; en[EN_POULS] = tic < 0 ? 0 : Math.floor(tic / 60); en[EN_W] = W; en[EN_H] = H; en[EN_VIVANTES] = vivantes;
  // 2, 3, 5, 6, 19 : une passe sur la maille, dans l'ordre des indices (les tableaux du monde et de la trame sont lus et
  // écrits dans l'ordre de la mémoire) : propriétaire, pénombre, et, sur les cellules du joueur, cellules, veines et
  // concentration (0 ailleurs : remises à zéro d'abord) ; les corps déliés y sont comptés (champ 13)
  const pr = v.proprio, ce = v.cellules, ve = v.veines, ph = v.phi, rv = v.revele, rs = v.resteSol;
  let maxCorps = 0;
  if (org !== null) {
    const m = monde.m, sat = monde.sat, ne = monde.ne, prov = monde.provision[0], phi = monde.phi[0], revele = org.revele, reserve = monde.reserve[0];
    const D = monde.D, Qm = monde.Qm[0], voisin = monde.voisin, vE = voisin[DIRECTION_ARETE[0]], vS = voisin[DIRECTION_ARETE[1]];
    const vSE = voisin[DIRECTION_ARETE[2]], vSO = voisin[DIRECTION_ARETE[3]];
    const corps = monde.corps, tDelie = monde.tDelie, compte = E.compteCorps, delies = tDelie !== undefined ? 1 : 0;
    pr.set(proprio); rv.set(revele);
    // (trois passes de peu de tableaux chacune plutôt qu'une seule : le code compilé garde ses tableaux en registres)
    for (let i = 0; i < N; i++) rs[i] = revele[i] === 1 ? reserve[i] : 0;
    const avant = v.joueurAvant;
    for (let i = 0; i < N; i++) {
      const j4 = 4 * i;
      if (proprio[i] !== 1) {
        if (avant[i] !== 0) { ce[j4] = 0; ce[j4 + 1] = 0; ce[j4 + 2] = 0; ce[j4 + 3] = 0; ph[i] = 0; }
        continue;
      }
      const jeune = 1 - (tic - ne[i]) / 12;
      ce[j4] = m[i]; ce[j4 + 1] = sat[i]; ce[j4 + 2] = jeune > 0 ? jeune : 0; ce[j4 + 3] = prov[i];
      ph[i] = phi[i];
    }
    // les corps déliés : seulement si la dernière composition des corps en a trouvé un (avant elle, ou tant qu'aucune
    // n'a tourné, toujours) ; compterDelies a été chauffée à la création de l'écrivain, ses deux chemins compris
    const T = monde.travail, nCorps = T.nCorps !== undefined ? T.nCorps : 0, orgDe = T.corpsOrg, avecCoeur = T.corpsCoeur;
    let sansCoeur = nCorps === 0 ? 1 : 0;
    for (let lab = 1; lab <= nCorps; lab++) sansCoeur |= orgDe[lab] === 1 && avecCoeur[lab] === 0 ? 1 : 0;
    maxCorps = compterDelies(org.liste, delies === 1 && sansCoeur === 1 ? org.n : 0, corps, tDelie, compte);
    for (let i = 0; i < N; i++) {
      const j4 = 4 * i, j8 = 8 * i;
      if (proprio[i] !== 1) {   // (chaque octet de la trame est écrit une fois au plus : la trame est bornée par la mémoire)
        if (avant[i] !== 0) { ve[j8] = 0; ve[j8 + 1] = 0; ve[j8 + 2] = 0; ve[j8 + 3] = 0; ve[j8 + 4] = 0; ve[j8 + 5] = 0; ve[j8 + 6] = 0; ve[j8 + 7] = 0; avant[i] = 0; }
        continue;
      }
      avant[i] = 1;
      const e1 = proprio[i + vE] === 1, e2 = proprio[i + vS] === 1, e3 = proprio[i + vSE] === 1, e4 = proprio[i + vSO] === 1;
      ve[j8] = e1 ? D[j4] : 0; ve[j8 + 1] = e2 ? D[j4 + 1] : 0; ve[j8 + 2] = e3 ? D[j4 + 2] : 0; ve[j8 + 3] = e4 ? D[j4 + 3] : 0;
      ve[j8 + 4] = e1 ? Qm[j4] : 0; ve[j8 + 5] = e2 ? Qm[j4 + 1] : 0; ve[j8 + 6] = e3 ? Qm[j4 + 2] : 0; ve[j8 + 7] = e4 ? Qm[j4 + 3] : 0;
    }
  } else { pr.set(proprio); rv.fill(0); rs.fill(0); ce.fill(0); ve.fill(0); ph.fill(0); v.joueurAvant.fill(0); }
  const murs = E.murs;   // (les murs ne changent pas en cours de partie : leur liste est faite avec l'écrivain)
  for (let a = 0; a < murs.length; a++) pr[murs[a]] = PROPRIO_MUR;
  // 7, 8 : gisements révélés au joueur, taches des autres (numéros du lieu)
  const G = monde.etat.gisements, Rv = monde.etat.gisementsReveles, lieu = monde.etat.lieu, gi = v.gisements, ta = v.taches, sortieTache = E.tache;
  let ng = 0, nt = 0;
  if (G !== undefined) {
    for (let g = 1; g < G.length; g++) {
      const f = G[g];
      if ((Rv[g] & 1) !== 0) {
        if (ng >= GI_LIGNES) continue;
        const o = 7 * ng++, tenu = lieu ? lieu.gisements.tenu[g] : 0;
        gi[o] = g - 1; gi[o + 1] = f.x; gi[o + 2] = f.y; gi[o + 3] = f.reste; gi[o + 4] = f.initial;
        gi[o + 5] = lieu ? lieu.gisements.debit[g] : 0; gi[o + 6] = coderTenu(tenu, f.rayon);
      } else {
        if (nt >= TA_LIGNES) continue;
        tache(monde, g, sortieTache);
        const o = 5 * nt++;
        ta[o] = g - 1; ta[o + 1] = sortieTache.cx; ta[o + 2] = sortieTache.cy; ta[o + 3] = sortieTache.rayon; ta[o + 4] = sortieTache.classe;
      }
    }
  }
  for (let r = ng; r < GI_LIGNES; r++) { const o = 7 * r; gi[o] = VIDE; for (let c = 1; c < 7; c++) gi[o + c] = 0; }
  for (let r = nt; r < TA_LIGNES; r++) { const o = 5 * r; ta[o] = VIDE; for (let c = 1; c < 5; c++) ta[o + c] = 0; }
  // 9, 10 : épingles et jetons
  const ep = v.epingles, je = v.jetons, Es = org !== null ? org.etat : null;
  const intentions = Es !== null && Es.intentions ? Es.intentions : null, jetons = Es !== null && Es.jetons ? Es.jetons : null;
  for (let r = 0; r < EP_LIGNES; r++) {
    const o = 5 * r, p = intentions !== null && r < intentions.length ? intentions[r] : null;
    ep[o] = p !== null ? p.n : VIDE; ep[o + 1] = p !== null ? p.x : 0; ep[o + 2] = p !== null ? p.y : 0; ep[o + 3] = p !== null ? p.type : 0; ep[o + 4] = p !== null ? p.t0 : 0;
  }
  let libres = 0;
  for (let j = 0; j < JE_LIGNES; j++) {
    const o = 1 + 4 * j, J = jetons !== null && j < jetons.length ? jetons[j] : null;
    libres += J !== null && J.etat === 0 ? 1 : 0;
    const fin = J !== null ? J.fin : -1;   // (lu sur tout jeton : aucun chemin neuf au premier jeton en attente)
    je[o] = J !== null && J.etat === 3 ? fin : -1; je[o + 1] = J !== null ? J.x : -1; je[o + 2] = J !== null ? J.y : -1; je[o + 3] = J !== null ? J.type : 0;
  }
  je[0] = libres;
  // 11. cœurs
  const co = v.coeurs, coeurs = Es !== null && Es.coeurs ? Es.coeurs : null, K = monde.K;
  for (let h = 0; h < CO_LIGNES; h++) {
    const o = 12 * h, C = coeurs !== null && h < coeurs.length ? coeurs[h] : null;
    if (C === null) { co[o] = VIDE; for (let c = 1; c < 12; c++) co[o + c] = 0; continue; }
    const c = C.cellule;
    co[o] = c % W; co[o + 1] = (c / W) | 0;
    let repu = C.provisoire === 1 ? REPU_PROVISOIRE : 0;
    for (let k = 0; k < 3; k++) {
      const dedans = k < K;
      co[o + 2 + k] = dedans ? C.tresor[k] : 0; co[o + 5 + k] = dedans ? plafondCoeur(monde, org, k, h) : 0;
      repu |= (dedans && C.repu[k] ? 1 : 0) << k;   // (le décalage est fait à chaque tour : aucun chemin neuf au premier repu)
    }
    co[o + 8] = repu; co[o + 9] = C.faim;
    // (le reste et le quotient sont calculés à chaque tour : aucun chemin neuf à la première cible)
    const cb = C.cible, cp = cb < 0 ? 0 : cb, cx = cp % W, cy = (cp / W) | 0;
    co[o + 10] = cb < 0 ? -1 : cx; co[o + 11] = cb < 0 ? -1 : cy;
  }
  // 12, 18 : bilan du pouls et ses lignes
  const bi = v.bilan, li = v.lignes, B = Es !== null && Es.bilan ? Es.bilan : null;
  for (let k = 0; k < 3; k++) {
    const dedans = B !== null && k < K, o = 7 * k;
    bi[o] = dedans ? B.termes[4 * k] : 0; bi[o + 1] = dedans ? B.termes[4 * k + 1] : 0; bi[o + 2] = dedans ? B.termes[4 * k + 2] : 0;
    bi[o + 3] = dedans ? B.termes[4 * k + 3] : 0; bi[o + 4] = dedans ? B.surplus[k] : 0; bi[o + 5] = dedans ? B.arrondi[k] : 0;
    bi[o + 6] = dedans ? B.ecart[k] : 0;
    for (let l = 0; l < 8; l++) li[8 * k + l] = dedans ? B.lignes[8 * k + l] : 0;
  }
  // 13. délié : corps déliés d'au moins 3 cellules (champs corps et tDelie, comptés plus haut), matière perdue affichée
  let nDelie = 0;
  const compte = E.compteCorps;
  // (la boucle part de 0 et compte sans saut, pour que son corps tourne dès le premier tic : aucun chemin neuf au premier
  // corps délié ; le corps 0 n'est pas un corps et ne compte pas)
  for (let lab = 0; lab <= maxCorps; lab++) { nDelie += (compte[lab] >= 3 ? 1 : 0) & (lab > 0 ? 1 : 0); compte[lab] = 0; }
  v.delieN[0] = nDelie; v.delieX[0] = B !== null ? B.delie[0] : 0;
  // 14. objectif
  const ob = v.objectif, objectif = lieu ? lieu.objectif : null;
  ob[0] = objectif !== null && aCle(OBJECTIFS, objectif.type) ? OBJECTIFS[objectif.type] : 0;
  ob[1] = objectif !== null ? lieu.etatObjectif.progres : 0; ob[2] = objectif !== null ? objectif.n : 0; ob[3] = lieu ? lieu.fin : -1;
  // 15, 4 : structures visibles dans l'ordre de la Sélection, rang par cellule
  ecrireStructures(E, v, org, W);
  // 16. tronçons épais
  const tr = v.troncons, Tr = org !== null && org.troncons ? org.troncons : null, nTr = Tr !== null ? Tr[0] : 0;
  for (let r = 0; r < TR_LIGNES; r++) {
    const o = TR_LARGEUR * r;
    if (r < nTr) for (let c = 0; c < TR_LARGEUR; c++) tr[o + c] = Tr[1 + o + c];
    else { tr[o] = VIDE; for (let c = 1; c < TR_LARGEUR; c++) tr[o + c] = 0; }
  }
  // 17. événements : les plus anciens de la file
  const evs = v.evenements, f = E.file, nEv = E.fin - E.debut < EV_LIGNES ? E.fin - E.debut : EV_LIGNES;
  for (let a = 0; a < EV_LIGNES; a++) {
    const o = 4 * a, s = 4 * ((E.debut + a) % FILE_MAX), oui = a < nEv;
    evs[o] = oui ? f[s] : 0; evs[o + 1] = oui ? f[s + 1] : 0; evs[o + 2] = oui ? f[s + 2] : 0; evs[o + 3] = oui ? f[s + 3] : 0;
  }
  return nEv;
}

// Champs 15 et 4 : les structures visibles (confirmées, ni latentes ni éteintes) rangées par cleSelection (tri par
// insertion sur la clé, départage par l'ordre des pistes : les clés sont distinctes), 64 au plus ; le rang de la première
// qui couvre chaque cellule.
function ecrireStructures(E, v, org, W) {
  const st = v.structures, rg = v.structure;
  rg.fill(0);
  let n = 0;
  const Pi = org !== null && org.structPistes ? org.structPistes : null;
  if (Pi !== null) {
    const S = org.structEtat, np = S[E_NPISTES], cles = E.cles, pistes = E.pistes;
    for (let k = 0; k < np; k++) {
      const b = k * NF;
      if (Pi[b + P_CONFIRME] === 0 || Pi[b + P_LATENT] !== 0 || Pi[b + P_ETEINTE] !== 0) continue;
      const t = Pi[b + P_TYPE], cle = t >= 0 && t < NT ? cleSelection(t, Pi[b + P_NUM]) : Infinity;
      let a = n++;
      while (a > 0 && cles[a - 1] > cle) { cles[a] = cles[a - 1]; pistes[a] = pistes[a - 1]; a--; }
      cles[a] = cle; pistes[a] = b;
    }
    if (n > ST_LIGNES) E.structuresTronquees++;
    const m = n < ST_LIGNES ? n : ST_LIGNES, Ce = org.structCellules;
    for (let r = m - 1; r >= 0; r--) {
      const b = pistes[r], deb = Pi[b + P_DEB], nc = Pi[b + P_N];
      for (let a = 0; a < nc; a++) rg[Ce[deb + a]] = r + 1;
    }
    const xs = E.xs, ys = E.ys;
    for (let r = 0; r < m; r++) {
      const b = pistes[r], t = Pi[b + P_TYPE], deb = Pi[b + P_DEB], nc = Pi[b + P_N], o = 5 * r;
      let sx = 0, sy = 0;
      for (let a = 0; a < nc; a++) { const i = Ce[deb + a]; sx += xs[i]; sy += ys[i]; }
      let puce = -1, bd = Infinity;
      for (let a = 0; a < nc; a++) {
        const i = Ce[deb + a], ex = nc * xs[i] - sx, ey = nc * ys[i] - sy, d = ex * ex + ey * ey;
        if (d < bd || (d === bd && i < puce)) { bd = d; puce = i; }
      }
      const rl = RANG_LONGUEUR[t], longueur = rl >= 0 ? Math.round(Pi[b + P_A + rl]) : nc;
      st[o] = Pi[b + P_NUM]; st[o + 1] = coderStructure(t, Pi[b + P_CLASSE]);
      st[o + 2] = puce < 0 ? -1 : puce % W; st[o + 3] = puce < 0 ? -1 : (puce / W) | 0;
      st[o + 4] = coderEtat(Pi[b + P_MANQUES] > 0, longueur);
    }
    n = m;
  }
  for (let r = n; r < ST_LIGNES; r++) { const o = 5 * r; st[o] = VIDE; st[o + 1] = 0; st[o + 2] = 0; st[o + 3] = 0; st[o + 4] = 0; }
}
