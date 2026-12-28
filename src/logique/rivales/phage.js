// PLASMODE v2 — le Phage (cahier du J3, partie 2 § 2.4 ; § 20 du modèle de la conception ; lot R4 ; critère J3-22).
// Le Phage est une règle de lieu sans corps (La fièvre) : il se range avec les rivales (lexique de la conception), et
// son essai vit avec elles (tests/phage.test.mjs).
//
// - Étiquette : ι ∈ [0 ; 1] par cellule vivante (champ `iota`, Float64, champ vivant de l'acte II : 0 à la naissance et à
//   la mort), la part infectée de son stock mobile, tous nutriments réunis. Ce n'est pas une matière : la matière
//   exacte ne la voit pas. tPhage (champ `tPhage`, Uint8) compte les tics de suite où ι > 0,5.
// - Source : 3 cellules de la colonie infectée (JSON du lieu, `phage.source`) sont à ι = 1 ; une cellule qui absorbe sur
//   ce gisement (le gisement de la première source) prend ι ← max(ι ; 0,5).
// - Propagation, après le transport de tous les k (transport.js, transporter, avant perirHorsTissu) : σ_i = Σ_k σ_i,k ;
//   sur chaque arête e sortant de i, F_e = Σ_k max(0 ; F_e,k) ; O_i = Σ_e F_e ; f_i = min(1 ; O_i/σ_i) ; chaque arête
//   sortante emporte q_e = ι_i·σ_i·f_i·F_e/O_i ; ι_j ← (ι_j·σ_j,reste + Σ q entrants)/σ_j,nouveau, inchangé si
//   σ_j,nouveau = 0 ; puis ι += 0,05·ι(1 − ι)·dt.
// - Mort : tPhage_i += 1 par tic où ι_i > 0,5, sinon 0 ; à 30, la cellule est marquée (marquerMortsPhage) et meurt à
//   l'étape des morts du même tic, en deux phases ; toute sa matière va au sol (mourirAuSol), et à la ligne « Mort par
//   Phage » de son organisme (etatJ2.mortPhage[k], une part des Pertes, comme etatJ2.autodigestion). Événement
//   mortPhage {cellules}, une fois par pouls (tic ≡ 59 mod 60) où il y en a.
// - Sphincter : « un Sphincter fermé réduit le flux de ses arêtes à 2 %, donc l'étiquette aussi. Le Phage lit la
//   conductance réduite par le transport : il n'a aucune règle propre au Sphincter » (§ 2.4). **Décision 105 (a)**
//   (errata du § 2.4 : « la seule règle propre au Sphincter est l'étiquette réduite sur une arête fermée ») : l'étiquette
//   qu'emporte une arête fermée, min(facteurG_i ; facteurG_j) = 0,02 (organes/organes.js, FACTEUR_FERME), est
//   q_e·0,02 ; sur toute autre arête (un Sphincter ouvert compris, × 0,8 pour le transport), elle suit le flux seul ; la
//   matière, elle, suit le flux du transport. (Forme d'avant, Choix du lot R4 : q_e·min(facteurG_i ; facteurG_j) sur
//   toute arête, donc × 0,8 sur un Sphincter ouvert.) Raison, mesurée (lot-r4.md § 5.2) : sur une ligne en série vers
//   le cœur, g × 0,02 ne réduit le flux moyen de l'arête 20 → 21 que de 33 % (1,30e-2 → 8,74e-3 par tic ; le gradient
//   monte), et la croissance logistique (× e^6 en 1 200 tics) amplifie toute fuite : avec le flux seul, ι en aval passe
//   0,05 dans 10 graines sur 10 (point 5 de J3-22) ; avec le facteur, ι en aval reste sous 5e-4. LECTURE_PHAGE.facteurG = 0 rend la lecture du flux seul.
//
// **Choix** du lot R4 (portés au directeur, docs/v2/j3/lot-r4.md ; σ_i du début du transport, dénominateur et
// fluxSortant en 8N adoptés par la décision 105, b à d) :
// - σ_i,k est le stock mobile (capacite·m + capaciteVeine·vol)·φ de la cellule ; σ_i (dans f_i et q_e) est celui du
//   début du transport, σ_j,nouveau celui de sa fin (avant le périssable du chantier et du trésor, perirHorsTissu, qui ne
//   touche pas le stock mobile) ; σ_j,reste = σ_j·(1 − f_j) = max(0 ; σ_j − O_j).
// - F_e,k = dt·g_e·(φ*_i − φ*_j), le flux de l'arête que le gradient conjugué a résolu (g_e, la conductance du système,
//   Sphincter compris), en matière par tic.
// - Le dénominateur : max(σ_j,nouveau ; σ_j,reste + Σ c entrants), c_e = σ_i·f_i·F_e/O_i la matière qu'emporte l'arête
//   (q_e = ι_i·c_e). Il vaut σ_j,nouveau dès que la cellule n'a pas perdu de stock hors des arêtes (entretien, prélèvement
//   du cœur, réserve) ; sinon la lettre (σ_j,nouveau seul) ferait monter ι par la seule consommation et sortirait de
//   [0 ; 1] (mesuré : LECTURE_PHAGE.litterale, docs/v2/j3/lot-r4.md). La consommation emporte la part infectée et la
//   part saine au prorata ; une source (réserve, pompe) dilue.
// - Ordre dans propagerPhage : la source et les absorbeuses d'abord (l'infection entre avec le transport du tic), puis la
//   propagation, puis la croissance logistique ; une cellule de source non occupée n'a pas d'étiquette.
// - Absorber sur le gisement : l'absorption du tic de la cellule (monde.travail.absorbe > 0, transport.js) sur une case
//   du gisement de la première source.
// - Une cellule déjà relevée par maigreur au même tic meurt de sa mort naturelle (leguer) et non du Phage.

import { publier, champ } from '../monde.js';
import { mourirAuSol } from '../corps.js';
import { FACTEUR_FERME } from '../organes/organes.js';

/** Constantes du Phage (§ 20 du modèle) : ι d'une source, plancher d'une absorbeuse, seuil de mort, tics au seuil, taux de la croissance logistique (par seconde). */
export const PHAGE = Object.freeze({ source: 1, absorbe: 0.5, seuil: 0.5, tics: 30, taux: 0.05 });

/**
 * Interrupteurs de mesure (tools/sondes/phage-r4.mjs ; en jeu : litterale 0, facteurG 1) : litterale = 1 prend
 * σ_j,nouveau seul au dénominateur (la lettre du § 2.4), sans le max du Choix ; facteurG = 0 laisse l'étiquette suivre le
 * flux seul, sans le facteur de conductance des organes (le Choix du Sphincter).
 */
export const LECTURE_PHAGE = { litterale: 0, facteurG: 1 };

/** Déclare les champs `iota` (Float64) et `tPhage` (Uint8), champs vivants de l'acte II (partie 2 § 5.2) ; installerRegles. */
export function installerChampsPhage(monde) {
  champ(monde, 'iota', { j3: true });
  champ(monde, 'tPhage', { type: Uint8Array, j3: true });
}

/** Le monde a-t-il un Phage ? */
export function aPhage(monde) { return monde.etatJ2 !== undefined && monde.etatJ2.phage !== undefined; }

/**
 * Installe le Phage d'un lieu : `donnees` = { source: [{ x, y } × 3] } (JSON du lieu, `phage`). Pose
 * monde.etatJ2.phage = { source: [i0, i1, i2] (indices de cellule), gisement (le numéro du gisement de la première
 * source, 0 s'il n'y en a pas), morts (morts du Phage depuis la dernière fin de pouls) }, puis ses tableaux de travail.
 * À appeler après les gisements (le chargeur, une scène). RangeError si une source est hors de la maille ou sur un mur.
 */
export function installerPhage(monde, donnees) {
  const s = donnees && donnees.source, L = monde.L, H = monde.H;
  if (!(Array.isArray(s) && s.length === 3)) throw new RangeError('installerPhage : source, trois cellules { x, y }');
  const source = [];
  for (const p of s) {
    if (!(p && Number.isInteger(p.x) && Number.isInteger(p.y) && p.x >= 0 && p.y >= 0 && p.x < L && p.y < H) || monde.mur[p.y * L + p.x] !== 0) throw new RangeError(`installerPhage : source ${JSON.stringify(p)} hors de la maille ou sur un mur`);
    source.push(p.y * L + p.x);
  }
  monde.etatJ2.phage = { source, gisement: monde.gisement[source[0]] | 0, morts: 0 };
  travailPhage(monde);
  return monde.etatJ2.phage;
}

/**
 * Les tableaux de travail du Phage (remplis puis lus dans le même tic ; aucun n'est de l'état) : fluxSortant (Float64 ×
 * 8N : le flux sortant de la cellule c vers sa voisine de direction d, en 8·c + d, Σ_k max(0 ; F_e,k)), et, par cellule,
 * σ du début et de la fin du transport, la part emportée, les entrées (matière et part infectée), la sortie infectée
 * Σ q_e et ι lu par la propagation. Créés une fois (aussi après une restauration dans un monde qui ne les avait pas).
 */
export function travailPhage(monde) {
  const T = monde.travail;
  if (T.fluxSortant !== undefined) return T.phage;
  const N = monde.N, f = () => new Float64Array(N);
  T.fluxSortant = new Float64Array(8 * N);
  T.phage = { sigmaAvant: f(), sigmaApres: f(), part: f(), cEntrant: f(), qEntrant: f(), qSortant: f(), iotaLu: f(), reste: f(), morts: new Int32Array(N), nMorts: 0 };
  return T.phage;
}

// le stock mobile Σ_k (capacite·m + capaciteVeine·vol)·φ de chaque cellule vivante, dans s
function stocks(monde, s) {
  const O = monde.organismes, K = monde.K, m = monde.m, vol = monde.vol;
  for (let o = 1; o < O.length; o++) {
    const org = O[o], P = org.P, liste = org.liste;
    for (let a = 0; a < org.n; a++) {
      const i = liste[a]; let t = 0;
      for (let k = 0; k < K; k++) t += (P.capacite[k] * m[i] + P.capaciteVeine[k] * vol[i]) * monde.facteurC[i] * monde.phi[k][i];
      s[i] = t;
    }
  }
}

/**
 * Au début du transport (transport.js, transporter), dans un monde qui a un Phage : σ du début du tic, et fluxSortant
 * remis à 0. Rend 1 (Phage) ou 0.
 */
export function preparerPhage(monde) {
  if (!aPhage(monde)) return 0;
  const W = travailPhage(monde);
  monde.travail.fluxSortant.fill(0);
  stocks(monde, W.sigmaAvant);
  return 1;
}

/**
 * Le flux d'un système résolu du transport (transport.js, transporterOrganisme, après chaque k) : pour chaque arête
 * ea → eb du système, F = dt·g·(φ*_a − φ*_b), sa part positive cumulée dans fluxSortant du côté d'où elle sort.
 * `liste` : indice local → cellule ; `x` : la solution φ* ; `eg` : les conductances (Sphincter compris).
 */
export function cumulerFlux(monde, liste, nE, ea, eb, eg, x) {
  const fs = monde.travail.fluxSortant, voisin = monde.voisin, dt = monde.dt;
  const v0 = voisin[0], v2 = voisin[2], v4 = voisin[4];
  for (let e = 0; e < nE; e++) {
    const a = ea[e], b = eb[e], i = liste[a], j = liste[b], F = dt * eg[e] * (x[a] - x[b]), dif = j - i;
    const k = dif === v0 ? 0 : dif === v2 ? 1 : dif === v4 ? 2 : 3;
    if (F > 0) fs[8 * i + 2 * k] += F; else if (F < 0) fs[8 * j + 2 * k + 1] -= F;
  }
}

/**
 * Après le transport de tous les organismes (transport.js, transporter, avant perirHorsTissu) : la source et les
 * absorbeuses, la propagation de ι le long des flux du tic, puis la croissance logistique. Rien sans Phage.
 */
export function propagerPhage(monde) {
  if (!aPhage(monde)) return;
  const Ph = monde.etatJ2.phage, W = monde.travail.phage, fs = monde.travail.fluxSortant;
  const iota = monde.iota, proprio = monde.proprio, voisin = monde.voisin, gis = monde.gisement, abs = monde.travail.absorbe;
  const O = monde.organismes, dt = monde.dt, litt = LECTURE_PHAGE.litterale === 1, lireG = LECTURE_PHAGE.facteurG;
  const fG = monde.travail.organes.facteurG;
  const sA = W.sigmaAvant, sN = W.sigmaApres, part = W.part, cIn = W.cEntrant, qIn = W.qEntrant, qOut = W.qSortant, lu = W.iotaLu, rs = W.reste;
  stocks(monde, sN);
  // 1. la source (cellules occupées), puis les cellules qui ont absorbé sur le gisement de la source
  for (let s = 0; s < 3; s++) { const i = Ph.source[s]; if (proprio[i] !== 0) iota[i] = PHAGE.source; }
  const g = Ph.gisement;
  for (let o = 1; o < O.length; o++) {
    const org = O[o], liste = org.liste;
    for (let a = 0; a < org.n; a++) {
      const i = liste[a];
      if (g > 0 && gis[i] === g && abs[i] > 0 && iota[i] < PHAGE.absorbe) iota[i] = PHAGE.absorbe;
      cIn[i] = 0; qIn[i] = 0;
    }
  }
  // 2. ce que chaque cellule envoie : O_i, f_i, la part c_e/F_e = σ_i·f_i/O_i, la sortie infectée Σ q_e = ι_i·σ_i·f_i
  for (let o = 1; o < O.length; o++) {
    const org = O[o], liste = org.liste;
    for (let a = 0; a < org.n; a++) {
      const i = liste[a], b = 8 * i, s = sA[i];
      let Oi = 0; for (let d = 0; d < 8; d++) Oi += fs[b + d];
      const f = s > 0 ? (Oi < s ? Oi / s : 1) : 0;
      part[i] = Oi > 0 ? s * f / Oi : 0; qOut[i] = iota[i] * s * f; lu[i] = iota[i]; rs[i] = s * (1 - f);
    }
  }
  // 3. les entrées de chaque cellule, arête par arête
  for (let o = 1; o < O.length; o++) {
    const org = O[o], liste = org.liste;
    for (let a = 0; a < org.n; a++) {
      const i = liste[a], p = part[i]; if (p === 0) continue;
      const b = 8 * i, li = lu[i];
      for (let d = 0; d < 8; d++) {
        const F = fs[b + d]; if (F <= 0) continue;
        const j = i + voisin[d], c = F * p; cIn[j] += c;
        // (décision 105 a : le facteur sur la seule arête fermée ; forme d'avant, lot R4 :
        // « const fe = lireG === 1 ? (fG[i] < fG[j] ? fG[i] : fG[j]) : 1; », × 0,8 aussi sur un Sphincter ouvert)
        const fe = lireG === 1 && (fG[i] < fG[j] ? fG[i] : fG[j]) === FACTEUR_FERME ? FACTEUR_FERME : 1;
        qIn[j] += fe * li * c;
      }
    }
  }
  // 4. le mélange, puis la croissance logistique
  for (let o = 1; o < O.length; o++) {
    const org = O[o], liste = org.liste;
    for (let a = 0; a < org.n; a++) {
      const j = liste[a], sn = sN[j], reste = rs[j];
      let v = lu[j];
      if (sn > 0) { const m = reste + cIn[j], den = litt ? sn : (sn > m ? sn : m); v = (v * reste + qIn[j]) / den; }
      iota[j] = v + PHAGE.taux * v * (1 - v) * dt;
    }
  }
}

/**
 * Étape des morts (regles.js, phase 1, après releverMorts) : tPhage avance (ι > 0,5) ou revient à 0 ; à 30, la cellule
 * est marquée (monde.travail.mourante) pour mourir à la phase 2 (enterrerPhage). Rien sans Phage.
 */
export function marquerMortsPhage(monde) {
  if (!aPhage(monde)) return;
  const W = monde.travail.phage, iota = monde.iota, tP = monde.tPhage, mourante = monde.travail.mourante, O = monde.organismes, morts = W.morts;
  let n = 0;
  for (let o = 1; o < O.length; o++) {
    const org = O[o], liste = org.liste;
    for (let a = 0; a < org.n; a++) {
      const i = liste[a], t = iota[i] > PHAGE.seuil ? (tP[i] < 255 ? tP[i] + 1 : 255) : 0;
      tP[i] = t;
      if (t >= PHAGE.tics && mourante[i] === 0) { mourante[i] = 1; morts[n++] = i; }
    }
  }
  W.nMorts = n;
}

/**
 * Étape des morts (regles.js, phase 2, après enterrer) : les cellules marquées meurent, toute leur matière au sol
 * (mourirAuSol) et à la ligne « Mort par Phage » de leur organisme (etatJ2.mortPhage[k]) ; puis, en fin de pouls
 * (tic ≡ 59 mod 60), l'événement mortPhage {cellules} s'il y en a eu depuis la précédente. Rien sans Phage.
 */
export function enterrerPhage(monde) {
  if (!aPhage(monde)) return;
  const Ph = monde.etatJ2.phage, W = monde.travail.phage, morts = W.morts, n = W.nMorts, mourante = monde.travail.mourante;
  for (let a = 0; a < n; a++) {
    const i = morts[a], org = monde.organismes[monde.proprio[i]]; if (mourante[i] === 0) continue;   // (décision 274 : le cœur à la merci du joueur attend, coeur.js, refugierCoeurs)
    mourante[i] = 0;
    if (org === undefined || monde.proprio[i] === 0) continue;
    const P = org.P, mp = org.etatJ2.mortPhage, mi = monde.m[i], vi = monde.vol[i];
    for (let k = 0; k < monde.K; k++) mp[k] += P.composition[k] * mi + monde.mtEcart[k][i] + (P.capacite[k] * mi + P.capaciteVeine[k] * vi) * monde.facteurC[i] * monde.phi[k][i] + monde.provision[k][i] + monde.chantier[k][i];
    mourirAuSol(monde, org, i, 1);
    Ph.morts++;
  }
  W.nMorts = 0;
  if (monde.tic % 60 === 59 && Ph.morts > 0) { publier(monde, 'mortPhage', { cellules: Ph.morts }); Ph.morts = 0; }
}
