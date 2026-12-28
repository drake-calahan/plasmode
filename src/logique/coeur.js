// PLASMODE v2 — les cœurs et leurs trésors (cahier du jalon 1, § 7.3, tâches 1 et 2). Chaque organisme porte au plus
// quatre cœurs (org.etat.coeurs, nouveauCoeur : corps.js) ; coeurs[0] est le cœur de départ (placerCoeur). Un cœur est une
// cellule dont la vocation (`tissu`) vaut 1 : le pouls part de lui (pouls.js : chaque cœur bat à son tic `prochain`), et
// il prélève le surplus qui lui parvient (transport.js : un puits proportionnel à ce qui dépasse `phiCoeur`, modulé par
// l'onde sur sa cellule). Ce prélèvement remplit son TRÉSOR (un compte de matière) jusqu'au plafond de l'acte ; le reste
// va aux réserves de son Lobe gras, où rien ne brûle.
// Un cœur change de cellule par la migration de faim (migrerCoeurs), un pas gratuit par pouls vers l'absorption, le long
// d'un plus court chemin dans son corps ; par le refuge (refugierCoeurs) ; et quand son corps se sépare sans coupe, il
// passe dans le plus grand morceau (morceauCoeurs, coeurMorceau = 1). Une coupe le laisse dans son morceau, même petit. Le corps (composerCorps, une fois
// par seconde) est la composante connexe des arêtes d'un organisme ; un corps sans cœur est délié (pointes gelées, puits
// nul) et reçoit, au bout de 180 tics, un cœur provisoire s'il est assez grand et touche un gisement ; un cœur provisoire
// fond quand son corps rejoint celui d'un autre cœur. Un cœur dont la cellule meurt est tué (tuerCoeur) : son trésor
// tombe au sol, et aucun cœur mort ne renaît. rassemblerCoeurs, l'ancienne règle des outils (hors du tic), fait passer le
// cœur de départ séparé du gros du corps dans un morceau 1,5 fois plus grand.

import { publierSi, publier, auDeces, champ, VX, VY, ouverte } from './monde.js';
import { nouveauCoeur } from './corps.js';
import { coeurParti } from './viser-coeur.js';
import { prixExpression, attenteGratuite } from './evolution/expression.js';
import { placeJeu } from './evolution/regles-propres.js';
import { PC } from './evolution/alleles.js';
import { estCarmin } from './rivales/carmin.js';
import { tenu } from './traiter.js';
import { GENRES_INTENTION, CG_AUTRE, CG_COEUR, ETATS_SECOND } from './trame-format.js';

// ---------------------------------------------------------------- trésor, Lobe gras, repu (cahier du jalon 1, § 7.3)

/**
 * Plafond du trésor d'un cœur, par acte et par nutriment (S, P, M ; 0 au-delà) : [15, 0, 0] à l'acte I (15 S depuis la
 * chronique recalée, décisions 32 et 42 a du jalon 2 ; décisions 6 et 58 (voie a) du jalon 3 : la ligne de l'acte I de la table est le
 * seul plafond de l'acte I, le paramètre plafondActeI est retiré), [120, 60, 0] à l'acte II, [200, 80, 45] à l'acte III
 * et après. L'acte vient du lieu (monde.etat.acte) ; hors d'un lieu (acte 0, les scènes des tests et des outils), le
 * trésor n'a pas de plafond (Infinity : le cœur n'est jamais repu).
 */
export const PLAFONDS = [null, [15, 0, 0], [120, 60, 0], [200, 80, 45]];
/**
 * Cœur en détresse (arbitrage 1 du directeur sur la correction 3 du lot A, 07/12, 16 h 10 ; révisé par l'arbitrage 2 sur
 * la correction 4, 07/12, 17 h 35). La détresse est un état du cœur (H.detresse), avec une hystérésis : un cœur y entre
 * quand le corps de sa cellule compte moins de COEUR_DETRESSE cellules, et en sort quand il en compte COEUR_SORTIE ou
 * plus ; elle ne s'arme (H.arme) qu'après que ce corps a compté COEUR_SORTIE cellules au moins une fois (la graine de
 * 13 cellules de la scène de référence n'est pas en détresse au départ). Compté à chaque tic par le transport. Un cœur
 * en détresse n'est jamais repu (evaluerRepu ; le plancher d'empreinte de tissu.js ne s'applique donc pas) et son puits
 * vers le trésor est coupé (hK = 0). Il n'a pas de dégel : son trésor reste gelé (le dégel de la correction 4 est retiré).
 * Cellule qui meurt : la partie est perdue comme avant.
 */
export const COEUR_DETRESSE = 15;
export const COEUR_SORTIE = 20;
/** Plafond d'un relais ou d'un cœur provisoire, à tout acte (hors d'un lieu : pas de plafond). */
export const PLAFOND_PROVISOIRE = [40, 20, 15];

/**
 * Plafond du trésor du nutriment k pour le cœur c (rang dans coeurs[], 0 par défaut) de `org` (voir PLAFONDS). Le trésor
 * paie l'évolution (cahier du jalon 2, § 0.9, décision 46) : tant qu'une carte attend son expression
 * (org.etatJ2.expressionEnAttente), le plafond du cœur de départ (coeurs[0], celui que l'expression paie) monte au prix
 * de l'expression à l'acte en cours, pour son nutriment (40 S à l'acte I : evolution/expression.js, prixExpression) ; il
 * revient au plafond de l'acte une fois le prix brûlé (l'attente levée). Trésor gonflé (lot E1b du J3) : le plafond de
 * l'acte (ou du cœur provisoire) est multiplié par le facteur `plafondTresor` du jeu de la cellule du cœur (1,5).
 * Carmin (cahier du J3, partie 2 § 2.2 ; J3-20) : Infinity pour tout cœur de Carmin qui n'est pas un relais, à tous les
 * actes ; un relais de Carmin garde le plafond des relais.
 */
export function plafondCoeur(monde, org, k, c = 0) {
  const acte = monde.etat.acte | 0;
  if (acte < 1) return Infinity;
  if (k > 2) return 0;
  const H = org.etat.coeurs[c];
  // (J3-20 : Carmin n'a pas de plafond, sauf sur un relais ; rivales/carmin.js)
  if (estCarmin(org) && (H === undefined || H.provisoire !== 1)) return Infinity;
  // (J3-09 : à l'acte II, le plafond [s, p] du lieu, s'il en donne un : monde.etatJ2.lieu.plafond, posé par le chargeur)
  const PL = acte === 2 && monde.etatJ2 !== undefined ? monde.etatJ2.lieu.plafond : null;
  const base0 = H !== undefined && H.provisoire === 1 ? PLAFOND_PROVISOIRE[k] : PL !== null && PL !== undefined && k < 2 ? PL[k] : PLAFONDS[acte < 3 ? acte : 3][k];
  // Trésor gonflé (lot E1b du J3) : le facteur `plafondTresor` du jeu de la cellule du cœur (× 1 sauvage, × 1,5)
  const base = base0 * placeJeu(monde, org, H !== undefined ? H.cellule : -1, PC.plafondTresor);
  const J = org.etatJ2;
  if (c !== 0 || J === undefined || J.expressionEnAttente === null || J.expressionEnAttente === undefined) return base;
  // (une greffe offerte par la Fusion attend au prix 0 : le plafond ne monte pas ; lot E2 du J3)
  if (attenteGratuite(org, J.expressionEnAttente)) return base;
  const prix = prixExpression(acte);
  return prix.k === k && prix.quantite > base ? prix.quantite : base;
}

// Les cellules à distance ≤ 15 (3 cellules) sur les pas nominaux 5 et 7 : 29 décalages, rangés par distance du chanfrein,
// et pour chacun l'indice de sa voisine dans chaque direction (-1 hors de la liste).
const RAYON_LOBE = 15;
const LOBE_DX = [], LOBE_DY = [];
{
  const chanfrein = (dx, dy) => { const a = Math.abs(dx), b = Math.abs(dy); return 7 * Math.min(a, b) + 5 * (Math.max(a, b) - Math.min(a, b)); };
  for (let d = 0; d <= RAYON_LOBE; d++) for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) if (chanfrein(dx, dy) === d) { LOBE_DX.push(dx); LOBE_DY.push(dy); }
}
const NL = LOBE_DX.length;   // 29
const LOBE_VOISIN = new Int32Array(8 * NL).fill(-1);
const LOBE_INDEX = new Int8Array(49).fill(-1);   // place (dy + 3)·7 + dx + 3 dans la fenêtre de 7 × 7 → décalage, -1 hors des 29
for (let o = 0; o < NL; o++) LOBE_INDEX[(LOBE_DY[o] + 3) * 7 + LOBE_DX[o] + 3] = o;
for (let o = 0; o < NL; o++) for (let d = 0; d < 8; d++) {
  for (let p = 0; p < NL; p++) if (LOBE_DX[p] === LOBE_DX[o] + VX[d] && LOBE_DY[p] === LOBE_DY[o] + VY[d]) LOBE_VOISIN[8 * o + d] = p;
}

/**
 * Le Lobe gras du cœur posé sur la cellule c : les cellules de son corps (sa composante connexe, par les pas ouverts entre
 * cellules de l'organisme, comme composerCorps) à distance ≤ 15 de c (pas nominaux 5 et 7, sans bruitLongueur ; murs et
 * cellules d'un autre organisme bloquants, une diagonale fermée si une de ses cellules de coin bloque ; une cellule vide,
 * ou une cellule de l'organisme d'un autre corps, ne sert que de passage pour la distance), 29 au plus. Une cellule de
 * l'organisme d'un autre corps, délié ou non, n'entre jamais dans le Lobe. Écrit leurs indices dans `sortie` (de 29 places
 * au moins) et rend leur nombre ; 0 si c n'est pas une cellule vivante. Distances : relaxation des 29 décalages jusqu'à ce
 * qu'elles ne changent plus (un chemin plus long que 15 ne compte pas : il ne passe que par ces décalages). Corps :
 * parcours en largeur depuis c, sur l'état présent (le champ `corps` n'est recalculé qu'au tic ≡ 9), arrêté dès que toutes
 * les cellules à portée sont atteintes ; il ne parcourt tout le corps que si une cellule à portée n'en est pas.
 */
export function lobeGras(monde, c, sortie) {
  const T = monde.travail, dist = T.lobeDist, cel = T.lobeCellule, bloque = T.lobeBloque, cand = T.lobeCandidat, { L, H, mur, proprio } = monde;
  const cv = c >= 0 && c < monde.N ? c : 0, id = proprio[cv], x0 = cv % L, y0 = (cv / L) | 0;
  for (let o = 0; o < NL; o++) {
    const x = x0 + LOBE_DX[o], y = y0 + LOBE_DY[o], dedans = (x >= 0) & (x < L) & (y >= 0) & (y < H), j = dedans === 1 ? y * L + x : 0, p = proprio[j];
    cel[o] = j; bloque[o] = (dedans === 0) | mur[j] | ((p !== 0) & (p !== id)); dist[o] = 0x7fff;
  }
  dist[0] = (id !== 0) & (c === cv) ? 0 : 0x7fff;
  const pasX = monde.pasX, pasY = monde.pasY;
  for (let change = 1; change !== 0; ) {
    change = 0;
    for (let o = 0; o < NL; o++) {
      const d0 = dist[o]; if (d0 > RAYON_LOBE || bloque[o] !== 0) continue;
      const i = cel[o];
      for (let d = 0; d < 8; d++) {
        const v = LOBE_VOISIN[8 * o + d]; if (v < 0 || bloque[v] !== 0) continue;
        // diagonale : ses deux cellules de coin (dans la boîte de i et de la voisine, donc dans la maille)
        const ca = i + pasX[d], cb = i + pasY[d], pa = proprio[ca], pb = proprio[cb];
        const ferme = d < 4 ? 0 : mur[ca] | mur[cb] | ((pa !== 0) & (pa !== id)) | ((pb !== 0) & (pb !== id));
        const nd = d0 + (d < 4 ? 5 : 7);
        if (ferme === 0 && nd < dist[v]) { dist[v] = nd; change = 1; }
      }
    }
  }
  // les cellules de l'organisme à portée (candidates), puis le parcours du corps depuis c, qui les marque
  let reste = 0;
  for (let o = 0; o < NL; o++) { const p = (dist[o] <= RAYON_LOBE) & (proprio[cel[o]] === id) & (id !== 0) & (o !== 0); cand[o] = p; reste += p; }
  const vu = T.lobeVu, file = T.lobeFile, gen = (T.lobeGen[0] = T.lobeGen[0] >= 0x3fffffff ? 1 : T.lobeGen[0] + 1);
  if (gen === 1) vu.fill(0);
  const { voisin } = monde;
  let debut = 0, fin = 0;
  if (dist[0] === 0) { vu[cv] = gen; file[fin++] = cv; }
  while (debut < fin && reste > 0) {
    const i = file[debut++];
    for (let d = 0; d < 8; d++) {
      const j = i + voisin[d]; if (proprio[j] !== id || vu[j] === gen) continue;
      const ca = i + pasX[d], cb = i + pasY[d], pa = proprio[ca], pb = proprio[cb];
      if ((mur[ca] | mur[cb]) !== 0 || ((pa !== 0) & (pa !== id)) === 1 || ((pb !== 0) & (pb !== id)) === 1) continue;
      vu[j] = gen; file[fin++] = j;
      // une candidate atteinte ? (sa place dans la fenêtre de 7 × 7 autour de c)
      const dx = j % L - x0, dy = ((j / L) | 0) - y0;
      if (dx >= -3 && dx <= 3 && dy >= -3 && dy <= 3) { const o = LOBE_INDEX[(dy + 3) * 7 + dx + 3]; if (o >= 0 && cand[o] === 1) { cand[o] = 2; reste--; } }
    }
  }
  let n = 0;
  for (let o = 0; o < NL; o++) { const j = cel[o]; if ((o === 0 && dist[0] === 0) || cand[o] === 2) sortie[n++] = j; }
  return n;
}

/**
 * Verse `q` du nutriment k dans les réserves du Lobe gras `liste` (n cellules ; capacité Rc = 2·capR·m) : au prorata de
 * leur place libre (Rc − res)⁺ ; ce qui dépasse la place libre totale va au prorata de Rc (`bruler` = 0 : le prélèvement du
 * cœur, rien ne brûle) ou brûle (`bruler` = 1 : le trop-plein d'un trésor plein par fonte, ligne L6). q se lit dans
 * monde.travail.credit[1], où l'appel laisse ce qui n'a pas trouvé place (à brûler par l'appelant) : 0 sans `bruler`, sauf
 * sans aucune cellule. (Un nombre à virgule passé en argument ou rendu par une fonction que le moteur n'incorpore pas est
 * mis en boîte : 16 octets par appel, J2-43 b.)
 */
export function verserAuLobe(monde, org, k, liste, n, bruler) {
  const q = monde.travail.credit[1], prov = monde.provision[k], m = monde.m, capR2 = 2 * org.P.capaciteReserve[k];
  let libre = 0, rc = 0;
  for (let a = 0; a < n; a++) { const i = liste[a], R = capR2 * m[i], l = R - prov[i]; libre += l > 0 ? l : 0; rc += R; }
  const dans = q < libre ? q : libre, reste = q - dans, garde = (bruler === 0) & (rc > 0);
  const fL = libre > 0 ? dans / libre : 0, fR = garde === 1 ? reste / rc : 0;
  for (let a = 0; a < n; a++) { const i = liste[a], R = capR2 * m[i], l = R - prov[i]; prov[i] += (l > 0 ? l : 0) * fL + R * fR; }
  monde.travail.credit[1] = garde === 1 ? 0 : reste;
}

/**
 * Réévalue repu de chaque nutriment pour chaque cœur de `org`, après les transferts du transport (son Lobe gras est celui
 * que le transport vient de calculer : monde.travail.lobeListes[c], lobeN[c]) : il devient vrai quand le trésor atteint
 * son plafond et que les réserves du Lobe gras atteignent 0,95 de leur capacité (Σ res ≥ 0,95·Σ Rc), ce qu'annonce
 * coeurRepu { coeur, k } ; il redevient faux dès que le trésor passe sous 0,9 du plafond (le transport éteint le puits
 * d'un cœur repu, et le rallume au tic qui suit une dépense sous ce seuil) ; un cœur en détresse (COEUR_DETRESSE) n'est
 * jamais repu. Tout est calculé à chaque appel, sans branche
 * (seule la création de l'annonce est sous condition).
 */
export function evaluerRepu(monde, org) {
  const E = org.etat, T = monde.travail, coeurs = E.coeurs, id = org.id, P = org.P, m = monde.m, tic = monde.tic, essai = T.essaiAnnonces[ESSAI_REPU] > 0 ? 1 : 0;
  for (let c = 0; c < coeurs.length; c++) {
    const H = coeurs[c], liste = T.lobeListes[c & 3], n = T.lobeN[c & 3];
    for (let k = 0; k < monde.K; k++) {
      const prov = monde.provision[k], capR2 = 2 * P.capaciteReserve[k];
      let res = 0, rc = 0;
      for (let a = 0; a < n; a++) { const i = liste[a]; res += prov[i]; rc += capR2 * m[i]; }
      const plafond = plafondCoeur(monde, org, k, c), t = H.tresor[k], avant = H.repu[k];
      // (un cœur en détresse, monde.travail.detresseH, posé par le transport de ce tic, n'est jamais repu)
      const libre = T.detresseH[c & 3] === 1 ? 0 : 1;
      const plein = (t >= plafond) & (res >= 0.95 * rc), devient = (avant === 0) & plein & libre, garde = (avant === 1) & (t >= 0.9 * plafond) & libre;
      H.repu[k] = devient | garde;
      const cree = devient | essai;
      publierSi(monde, devient, cree === 1 ? { tic, type: 'coeurRepu', org: id, coeur: c, k } : SANS_ANNONCE);
    }
  }
  T.essaiAnnonces[ESSAI_REPU] -= essai & (coeurs.length > 0 ? 1 : 0);
  // J2-24 : les tics où coeurs[0] est repu en S, jusqu'à l'issue du lieu (evaluerRepu : une fois par tic et par organisme)
  const J = org.etatJ2;
  if (J !== undefined && coeurs.length > 0) J.accusFlux.tempsRepu += coeurs[0].repu[0] * fluxOuvert(monde);
}
const SANS_ANNONCE = {};   // (ce que publierSi range à l'écart quand il n'y a rien à annoncer)
// Les annonces rares (cœur repu, tué, corps délié, pas de faim) : une fonction optimisée qui crée pour la première fois
// l'objet d'une annonce (un littéral jamais exécuté jusque-là) est désoptimisée ce jour-là, souvent tard dans la partie.
// Chacune de ces fonctions crée donc son annonce, sans la publier (publierSi la range à l'écart), à chacun de ses
// ESSAIS_ANNONCE premiers appels où elle le peut : le moteur ne donne à une fonction son vecteur de retour de types
// qu'après quelques appels, et une annonce créée avant n'y laisse aucune trace. monde.travail.essaiAnnonces, une case par
// fonction : les essais qui restent.
const ESSAI_REPU = 0, ESSAI_TUER = 1, ESSAI_CORPS = 2, ESSAI_MIGRER = 3, ESSAI_REFUGE = 4, ESSAI_MORCEAU = 5, ESSAI_CHEMIN = 6, ESSAIS_ANNONCE = 16;

/**
 * Les compteurs accusFlux (J2-23, J2-24) avancent-ils ? 1 sans lieu ou tant que son issue est en cours, 0 après : ils se
 * comptent jusqu'à l'issue de la partie, jamais au-delà (exception au prolongement, cahier du jalon 2, § 2.1).
 */
export function fluxOuvert(monde) {
  const L = monde.etat.lieu;
  return L === undefined || L === null || L.issue.etat === 'enCours' ? 1 : 0;
}

/**
 * Crédite le prélèvement du cœur c de `org` (la quantité du nutriment k prise pendant ce tic, lue dans
 * monde.travail.credit[0] : un nombre à virgule passé en argument serait mis en boîte à chaque appel, J2-43 b) : il
 * remplit d'abord son trésor jusqu'à son plafond (plafondCoeur), le reste va aux réserves de son Lobe gras que le
 * transport vient de calculer (monde.travail.lobeListes[c] : verserAuLobe, sans rien brûler). Rien ne brûle au cœur. Le prélèvement de l'organisme
 * (etat.prelevement, etat.revenu) est noté par le transport, sur la somme de ses cœurs.
 */
export function crediterTresor(monde, org, k, c) {
  const e = org.etat, T = monde.travail, H = e.coeurs[c], J = org.etatJ2;
  // décision 91 (b) du cahier du jalon 2, J2-43 b : crediterTresor ne lit ni ne calcule elle-même aucun décimal (sans code
  // compilé, l'interpréteur les mettait en boîte : 288 octets à chaque tic, scène contact) ; le plafond, le crédit et les
  // cumuls passent par le tampon préalloué T.credit (2 : plafond, 3 : versé au trésor) et deux petites fonctions
  // compilées tôt (plafondDans, crediterDans). Mêmes opérations, dans le même ordre : mêmes valeurs au bit près.
  plafondDans(monde, org, k, c, T.credit);
  crediterDans(T.credit, H.tresor, k, e.cumul.coeur);
  // J2-23 : le prélèvement, les crédits du puits au trésor S (sans le Lobe gras), jusqu'à l'issue du lieu
  if (J !== undefined && k === 0) prelevementDans(J.accusFlux, T.credit, fluxOuvert(monde));
  verserAuLobe(monde, org, k, T.lobeListes[c & 3], T.lobeN[c & 3], 0);
}
// T.credit[2] = le plafond du trésor du cœur c (plafondCoeur)
function plafondDans(monde, org, k, c, credit) { credit[2] = plafondCoeur(monde, org, k, c); }
// le crédit de credit[0] au trésor (k) jusqu'au plafond credit[2] : versé dans credit[3], le reste dans credit[1] ; le
// cumul du cœur reçoit tout. (Les deux comparaisons sont faites à chaque appel : la seconde, lue seulement quand le trésor
// atteint son plafond, vers le tic 1 100 d'Éveil, désoptimisait le transport ce jour-là et le tic allouait ≈ 820 Kio
// pendant 25 tics.)
function crediterDans(credit, tresor, k, cumul) {
  const quantite = credit[0], t0 = tresor[k], place = credit[2] - t0, positive = place > 0, vers = quantite < place ? quantite : positive ? place : 0;
  tresor[k] = t0 + vers;
  cumul[k] += quantite;
  credit[3] = vers; credit[1] = quantite - vers;
}
// J2-23 : le versé au trésor S (credit[3]) compté au prélèvement tant que le lieu est en cours (f : 1 ou 0)
function prelevementDans(accus, credit, f) { accus.prelevement += credit[3] * f; }

/**
 * Dépense `quantite` du nutriment k du trésor du cœur c (0 par défaut) de `org` (elle brûle : c'est le prix d'un acte).
 * Rend false, sans rien débiter, si ce cœur n'existe pas, si son trésor ne suffit pas ou si la quantité n'est pas un nombre
 * positif.
 */
export function depenser(monde, org, k, quantite, c = 0) {
  if (!org || (k | 0) !== k || k < 0 || k >= monde.K || typeof quantite !== 'number' || !(quantite >= 0) || quantite === Infinity) return false;
  const H = org.etat.coeurs[c];
  if (H === undefined || H.tresor[k] < quantite) return false;
  H.tresor[k] -= quantite; monde.brule[k] += quantite; org.etat.cumul.depense[k] += quantite;
  return true;
}

// ---------------------------------------------------------------- les cœurs d'un organisme

/** La cellule du cœur c (rang dans coeurs[], 0 par défaut : le cœur de départ) de `org`, ou -1 s'il n'existe pas. */
export function celluleCoeur(org, c = 0) {
  const coeurs = org.etat.coeurs;
  return c >= 0 && c < coeurs.length ? coeurs[c].cellule : -1;
}

/**
 * Le gisement `numero` est-il tenu par `org` ? Tenir un gisement (arbitrage 1 b du directeur sur la correction du lot A ;
 * objectifs du lieu, J1-08, progression) : au moins une cellule vivante de `org`, dans un corps qui porte un cœur (de
 * départ ou provisoire), est sur le gisement. `lab` > 0 : seulement par ce corps (qui doit porter un cœur). Les corps sont
 * ceux du dernier calcul (composerCorps, tic de reste 9 ; une cellule née depuis a le corps 0 et ne tient rien). Le drapeau
 * « atteint » de sol.js reste pour la révélation et l'événement gisementAtteint, jamais pour tenir. Fonction de lecture,
 * hors du tic (outils, mesures, essais).
 */
export function gisementTenu(monde, org, numero, lab = 0) {
  const G = monde.etat.gisements, f = G[numero];
  if (!f) throw new RangeError(`gisementTenu : gisement ${numero} inconnu`);
  const { L, H, gisement, proprio, corps } = monde, id = org.id, coeurs = org.etat.coeurs, porte = [];
  for (let h = 0; h < coeurs.length; h++) { const c = coeurs[h].cellule; if (c >= 0 && proprio[c] === id && corps[c] > 0) porte.push(corps[c]); }
  const y0 = Math.max(1, f.y - f.rayon), y1 = Math.min(H - 2, f.y + f.rayon), x0 = Math.max(1, f.x - f.rayon), x1 = Math.min(L - 2, f.x + f.rayon);
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const i = y * L + x;
    if (gisement[i] !== numero || proprio[i] !== id) continue;
    const b = corps[i];
    if (b > 0 && porte.includes(b) && (lab <= 0 || b === lab)) return true;
  }
  return false;
}

/**
 * Place le cœur de départ (coeurs[0]) de `org` sur la cellule i, qui doit lui appartenir (sinon une erreur : le cœur n'est
 * jamais posé sur un mur ni sur un autre organisme). S'il n'existe pas, il naît là, avec son premier battement au premier
 * tic multiple de la période du pouls à partir de maintenant (0 dans une scène qu'on prépare : « au départ, prochain = 0 ») ;
 * sinon il change de cellule, et garde son trésor et son battement. i = -1 : plus de cœur de départ (les suivants avancent
 * d'un rang).
 */
/**
 * Le cœur de départ de org (J3-62 ; cahier du J3, partie 4 § 2.4) : coeurs[org.etatJ2.coeurDepart], ou null s'il est mort
 * (rang −1) ; `sain` et `sortie` le lisent, et non coeurs[0]. À l'acte I, coeurs[0].
 */
export function coeurDeDepart(org) {
  const r = org.etatJ2 !== undefined && org.etatJ2.coeurDepart !== undefined ? org.etatJ2.coeurDepart : 0, cs = org.etat.coeurs;
  return r >= 0 && r < cs.length ? cs[r] : null;
}

// (acte II : le rang du cœur de départ suit les rangs quand le cœur de rang h quitte coeurs[] ; le sien passe à −1)
function suivreDepart(monde, org, h) {
  if (!(monde.etat.acte >= 2) || org.etatJ2 === undefined) return;
  const r = org.etatJ2.coeurDepart;
  org.etatJ2.coeurDepart = r === h ? -1 : r > h ? r - 1 : r;
}

export function placerCoeur(monde, org, i) {
  if (i >= 0) i |= 0;   // (un entier rangé comme un entier : le `depart` d'un lieu arrive en nombre à virgule quand la page a chargé des points { x: 0.5, y: 0.5 }, et chaque lecture de la cellule du cœur le mettait en boîte)
  if (i >= 0 && monde.proprio[i] !== org.id) throw new Error(`placerCoeur : la cellule ${i} n'est pas à l'organisme ${org.id}`);
  const coeurs = org.etat.coeurs, per = org.P.periodePouls | 0, tic = monde.tic;
  if (coeurs.length > 0) { const c = coeurs[0].cellule; if (c >= 0 && monde.proprio[c] === org.id) monde.tissu[c] = 0; }
  if (i < 0) { if (coeurs.length > 0) { for (let a = 0; a + 1 < coeurs.length; a++) coeurs[a] = coeurs[a + 1]; coeurs.length--; suivreDepart(monde, org, 0); } return; }
  if (coeurs.length === 0) coeurs.push(nouveauCoeur(monde.K, i, tic % per === 0 ? tic : tic - tic % per + per));
  else coeurs[0].cellule = i;
  monde.tissu[i] = 1;
}

/**
 * La cellule de `org` aux plus grosses veines (vol ; la plus petite en indice en cas d'égalité) parmi celles dont
 * l'étiquette (`etiquette[i]`) vaut `e` ; `defaut` si aucune. Sert au cœur provisoire (étiquettes : monde.corps) et au saut
 * de morceau des outils (monde.travail.morceau). Les nombres à virgule des appelants d'une fois par seconde passent par
 * elle : migrerCoeurs l'appelle à chaque tic (un essai dont le résultat ne sert pas), elle est donc optimisée tôt, et ces
 * appelants, qui restent longtemps interprétés, ne manipulent que des entiers (l'interpréteur met en boîte chaque nombre à
 * virgule qu'il calcule : une allocation). Tout est lu et comparé pour chaque cellule, sans branche.
 */
export function plusGrossesVeines(monde, org, etiquette, e, defaut) {
  const liste = org.liste, n = org.n, vol = monde.vol;
  let b = defaut, bv = -1;
  for (let a = 0; a < n; a++) {
    const i = liste[a], v = vol[i], p = (etiquette[i] === e) & ((v > bv) | ((v === bv) & (i < b)));
    bv = p ? v : bv; b = p ? i : b;
  }
  return b;
}

const LOIN = 1e300;   // distance d'une cellule que le plus court chemin n'a pas atteinte
// borne des distances d'un vrai pas de migration : un entier (une borne à virgule passée en argument serait mise en boîte),
// bien au-delà de toute distance dans la maille (au plus 7 × facteur de longueur par cellule)
const SANS_BORNE = 0x3fffffff;

/**
 * Champs et tableaux de travail des cœurs : corps de chaque cellule et tic où il est devenu délié (champs déclarés) ;
 * Lobe gras, corps, plus courts chemins de la migration, morceaux des outils (tableaux d'un tic). Le cœur meurt avec sa
 * cellule, sur-le-champ (crochet auDeces : tuerCoeur).
 */
export function installerCoeur(monde) {
  const N = monde.N, T = monde.travail;
  champ(monde, 'corps', { type: Int32Array });               // corps de la cellule (composerCorps) ; 0 avant son premier calcul
  champ(monde, 'tDelie', { type: Int32Array, defaut: -1 });   // tic où son corps est devenu délié, ou du dernier contact de l'adversaire (toucherParts) ; -1 : pas délié
  // droit de son corps délié au cœur provisoire (1 : né délié à 30 cellules ou plus, et encore 15 au moins ; composerCorps)
  champ(monde, 'droitProvisoire', { type: Uint8Array });
  // Lobe gras : relaxation des distances (lobeGras), listes de chaque cœur (transport, evaluerRepu, crediterTresor), liste
  // d'un calcul de passage (fonte, transport), marque des cellules du Lobe (rang du cœur + 1)
  T.lobeDist = new Int32Array(NL); T.lobeCellule = new Int32Array(NL); T.lobeBloque = new Uint8Array(NL);
  T.lobeListes = Array.from({ length: 4 }, () => new Int32Array(NL)); T.lobeTmp = new Int32Array(NL); T.lobeN = new Int32Array(4);
  T.credit = new Float64Array(4);   // quantité créditée au trésor (crediterTresor) ; versée au Lobe gras (verserAuLobe) ; plafond et versé au trésor (crediterTresor)
  T.lobeMarque = new Uint8Array(N);
  // corps du cœur dans lobeGras : candidates (1 à portée, 2 atteinte), marque des cellules vues (génération), file
  T.lobeCandidat = new Uint8Array(NL); T.lobeVu = new Int32Array(N); T.lobeFile = new Int32Array(N); T.lobeGen = new Int32Array(1);
  if (monde.etat.acte === undefined) monde.etat.acte = 0;   // acte du lieu (plafondCoeur) ; 0 hors d'un lieu
  // corps (composerCorps) : pile du parcours ; par étiquette : taille, cœur, cellules nouvellement déliées, plus petit
  // tDelie, organisme
  T.pileCorps = new Int32Array(N); T.corpsTaille = new Int32Array(N + 1); T.corpsCoeur = new Uint8Array(N + 1);
  T.corpsNouveaux = new Int32Array(N + 1); T.corpsTouches = new Uint8Array(N + 1); T.corpsDepuis = new Int32Array(N + 1); T.corpsOrg = new Uint8Array(N + 1); T.nCorps = 0;
  T.corpsDroit = new Uint8Array(N + 1);   // droit du corps au cœur provisoire (composerCorps, lu par coeursProvisoires)
  // corps de chaque cellule au calcul précédent, plus petite cellule de chaque corps (cœur d'un corps séparé sans coupe)
  T.corpsAvant = new Int32Array(N); T.corpsMin = new Int32Array(N + 1);
  // morceaux d'un cœur (morceauCoeurs) : marque de chaque corps (génération), liste des morceaux
  T.corpsVu = new Int32Array(N + 1); T.corpsCandidats = new Int32Array(N + 1); T.corpsGen = new Int32Array(1);
  // plus court chemin dans un corps (migration de faim) : distances, tas indexé, cellules touchées, [taille du tas, touchées]
  T.dCoeur = new Float64Array(N).fill(LOIN); T.tasC = new Int32Array(N); T.placeC = new Int32Array(N).fill(-1);
  T.vusC = new Int32Array(N); T.nC = new Int32Array(2);
  // morceaux (rassemblerCoeurs, outils seulement)
  T.morceau = new Int32Array(N).fill(-1); T.pileMorceau = new Int32Array(N); T.tailleMorceau = new Int32Array(N);
  T.essaiAnnonces = new Int32Array(7).fill(ESSAIS_ANNONCE);   // (annonces rares : voir ESSAI_REPU)
  auDeces(monde, siCoeurMeurt);
}

// ---------------------------------------------------------------- cœur tué

/**
 * Crochet auDeces : la cellule i de `org` meurt ; si un de ses cœurs y bat, il est tué (tuerCoeur). Sans branche : le cœur
 * est cherché, et tuerCoeur appelé, à chaque mort (et à chaque tic par etapeCoeurs, en essai : i = -1) ; tuerCoeur est
 * ainsi optimisée avant la mort d'un cœur, souvent tardive.
 */
function siCoeurMeurt(monde, org, i) {
  const coeurs = org.etat.coeurs;
  let h = -1;
  for (let a = 0; a < coeurs.length; a++) h = coeurs[a].cellule === i ? a : h;
  tuerCoeur(monde, org, h);
}

/**
 * Le trésor du cœur h de `org` tombe au sol de sa cellule : réserve du sol += trésor, richesse portée à 2 au moins pour
 * chaque nutriment dont il avait du trésor ; c'est compté parmi les pertes de l'organisme vers le sol (cumul.detritus :
 * ligne L7), jamais comme apporté ; la matière reste exacte. `e` : 1 pour le faire, 0 pour un essai qui récrit chaque valeur
 * telle qu'elle était (h valide quand même, s'il y a un cœur).
 */
export function deposerTresor(monde, org, h, e) {
  const H = org.etat.coeurs[h], c = H.cellule, cumul = org.etat.cumul;
  for (let k = 0; k < monde.K; k++) {
    const t = H.tresor[k], q = e === 1 ? t : 0, sol = monde.reserve[k], ri = monde.richesse[k], r0 = ri[c];
    sol[c] = sol[c] + q;
    ri[c] = (e === 1) & (t > 0) & (r0 < 2) ? 2 : r0;
    cumul.detritus[k] += q;
    H.tresor[k] = e === 1 ? 0 : t;
  }
}

/**
 * Tue le cœur h de `org`, dont la cellule meurt (hors de Traiter, qui n'existe pas au J1) : son trésor tombe au sol
 * (deposerTresor), il quitte coeurs[] (les suivants avancent d'un rang : si c'était coeurs[0], le premier cœur restant
 * devient coeurs[0] ; au J1, aucun relais) et coeurPerdu { coeur, cellule } est publié. Son corps devient délié s'il n'y
 * reste aucun cœur, au prochain calcul des corps (composerCorps). Aucun cœur mort ne renaît. h hors de coeurs[] : un essai
 * (rien ne change). Sans branche, comme son appelant (siCoeurMeurt), hors la création de l'annonce.
 */
export function tuerCoeur(monde, org, h) {
  const coeurs = org.etat.coeurs, n = coeurs.length;
  if (n === 0) return;
  const e = (h >= 0) & (h < n), hv = e === 1 ? h : 0, c = coeurs[hv].cellule, tic = monde.tic, essais = monde.travail.essaiAnnonces;
  deposerTresor(monde, org, hv, e);
  // (le rang lu est choisi avant la lecture : une lecture faite dans une seule des deux branches, celle du dernier rang
  // d'une vraie mort, désoptimiserait la fonction le jour de la première mort d'un cœur)
  for (let a = 0; a < n; a++) { const s = a + ((e === 1) & (a >= hv) ? 1 : 0), lu = s < n ? s : a; coeurs[a] = coeurs[lu]; }
  coeurs.length = n - e;
  // (J3-62) le rang du cœur de départ suit, à l'acte II, comme les lignes de merci ci-dessous : sans branche propre à une
  // vraie mort (la forme « if (e === 1) suivreDepart(monde, org, hv) » désoptimisait tuerCoeur à la première mort : le tic
  // seul de la partie graine 1 allouait 313 Ko sur 5 000 tics, tests/tic.test.mjs, seuil 34 Ko)
  const J = org.etatJ2;
  if (J !== undefined) { const rd = J.coeurDepart, sd = (e === 1) & (monde.etat.acte >= 2 ? 1 : 0); J.coeurDepart = sd === 1 ? (rd === hv ? -1 : rd > hv ? rd - 1 : rd) : rd; }
  // les lignes de merci de l'organisme suivent le rang de leur cœur ; celle du cœur tué passe au rang −1 (levée à l'étape
  // du lieu : traiter.js, finirMercis)
  const M = monde.etatJ2.mercis, id = org.id;
  for (let a = 0; a < M.length; a++) {
    const l = M[a], r = l.coeur, s = (e === 1) & (l.org === id);
    l.coeur = s === 1 ? (r === hv ? -1 : r > hv ? r - 1 : r) : r;
  }
  coeurParti(monde, id, e === 1 ? hv : n, c >= 0 ? c : 0);   // (décision 212 a : les ordres du joueur qui le visaient ; un essai : le rang n, à personne)
  // la Poussée en cours de l'organisme suit de même le rang de son cœur ; celle du cœur tué verse son reste au sol de sa
  // cellule, avec le trésor (poussee.reste compte dans les trésors, § 3.10.4 ; trésor au sol, § 3.10.7 ; Choix de ce lot,
  // au directeur), et s'éteint (rang −1 : versementPoussee ne verse plus rien, la ligne est remise à fin)
  const P = monde.etatJ2.poussees, sol = monde.reserve[0], ri = monde.richesse[0], cumul = org.etat.cumul, cv = c >= 0 ? c : 0;
  for (let a = 0; a < P.length; a++) {
    const p = P[a], r = p.coeur, s = (e === 1) & (p.org === id) & (tic < p.fin), tombe = s & (r === hv);
    const q = tombe === 1 ? p.reste : 0, r0 = ri[cv];
    sol[cv] = sol[cv] + q; cumul.detritus[0] += q;
    ri[cv] = (tombe === 1) & (q > 0) & (r0 < 2) ? 2 : r0;
    p.reste = tombe === 1 ? 0 : p.reste;
    p.coeur = s === 1 ? (r === hv ? -1 : r > hv ? r - 1 : r) : r;
  }
  const essai = essais[ESSAI_TUER] > 0 ? 1 : 0, cree = e | essai;
  publierSi(monde, e, cree === 1 ? { tic, type: 'coeurPerdu', org: org.id, coeur: h, cellule: c } : SANS_ANNONCE);
  essais[ESSAI_TUER] -= essai;
}

// ---------------------------------------------------------------- refuge du cœur

/**
 * Refuge du cœur (arbitrage 2 du directeur sur le lot 0b ; règle nouvelle, la révision 3 tuait le cœur avec sa cellule),
 * à la phase 2 des morts, avant qu'aucune cellule ne meure (croissance.js, enterrer) : un cœur dont la cellule meurt de
 * maigreur (relevée en phase 1 : monde.travail.mourante) n'est pas tué ; il passe sur la voisine de son corps (8 voisines,
 * même organisme, pas ouvert : monde.js, ouverte) qui est vivante après la phase 2 (pas relevée), ne porte pas déjà un
 * cœur (vocation 1) et a le plus grand m (m ne change pas pendant la phase 2), départage par indice. Organismes par numéro
 * croissant, cœurs par rang croissant dans coeurs[]. Sans telle voisine, il reste sur sa cellule et meurt avec elle
 * (tuerCoeur, au crochet auDeces) ; sauf à la merci du joueur (décision 274 ; tenu, traiter.js) : sa cellule n'est plus relevée, elle attend le choix. Le trésor suit le cœur (c'est le même objet) : la matière ne change pas. Annonce
 * coeurDeplace { coeur, vers, cause : 'refuge' }. Une cellule coupée, tuée ou isolée tue toujours son cœur : la coupe ne
 * passe pas par ici, et une cellule isolée n'a pas de voisine. Tout est calculé pour chaque cœur à chaque tic, sans branche
 * (seule la création de l'annonce est sous condition) : la première mort d'une cellule de cœur, souvent tardive, ne prend
 * aucun chemin que la fonction optimisée n'a jamais vu.
 */
export function refugierCoeurs(monde) {
  const T = monde.travail, mourante = T.mourante, { proprio, voisin, mur, pasX, pasY, tissu, m } = monde, orgs = monde.organismes, tic = monde.tic;
  const essai = T.essaiAnnonces[ESSAI_REFUGE] > 0 ? 1 : 0;
  let vus = 0;
  for (let id = 1; id < orgs.length; id++) {
    const coeurs = orgs[id].etat.coeurs;
    for (let h = 0; h < coeurs.length; h++) {
      const H = coeurs[h], c = H.cellule, cv = c >= 0 ? c : 0, meurt = (proprio[cv] === id) & (mourante[cv] === 1);
      let b = -1, bm = -1;
      for (let d = 0; d < 8; d++) {
        const j = cv + voisin[d], ca = cv + pasX[d], cb = cv + pasY[d], pa = proprio[ca], pb = proprio[cb], mj = m[j];
        const ouvert = ((mur[j] | mur[ca] | mur[cb]) === 0) & ((pa === 0) | (pa === id)) & ((pb === 0) | (pb === id));
        const p = ouvert & (proprio[j] === id) & (mourante[j] === 0) & (tissu[j] === 0) & ((mj > bm) | ((mj === bm) & (j < b)));
        bm = p === 1 ? mj : bm; b = p === 1 ? j : b;
      }
      const bouge = meurt & (b >= 0 ? 1 : 0), vers = bouge === 1 ? b : cv;
      const attend = meurt & (1 - bouge) & (tenu(monde, orgs[id], h) ? 1 : 0); mourante[cv] = attend === 1 ? 0 : mourante[cv];
      tissu[cv] = bouge === 1 ? 0 : tissu[cv]; tissu[vers] = bouge === 1 ? 1 : tissu[vers]; H.cellule = bouge === 1 ? b : c;
      const cree = bouge | essai;
      publierSi(monde, bouge, cree === 1 ? { tic, type: 'coeurDeplace', org: id, coeur: h, vers, cause: 'refuge' } : SANS_ANNONCE);
      vus++;
    }
  }
  T.essaiAnnonces[ESSAI_REFUGE] -= essai & (vus > 0 ? 1 : 0);
}

// ---------------------------------------------------------------- corps, délié

/**
 * Le morceau `a` passe-t-il avant le morceau `b` (morceauCoeurs) ? Plus de cellules, puis plus de biomasse, puis plus
 * petite cellule : 1 ou 0. Les biomasses sont sommées sur les n premières cellules de org.liste. Les nombres à virgule de
 * composerCorps (une étape d'une fois par seconde, longtemps interprétée : l'interpréteur met en boîte chaque nombre à
 * virgule qu'il calcule) passent par elle ; migrerCoeurs l'essaie à chaque tic sur une cellule, elle est donc optimisée
 * tôt. Sans branche.
 */
export function morceauAvant(monde, org, a, b, n) {
  const T = monde.travail, liste = org.liste, corps = monde.corps, m = monde.m, ta = T.corpsTaille[a], tb = T.corpsTaille[b];
  let ma = 0, mb = 0;
  for (let k = 0; k < n; k++) { const i = liste[k], c = corps[i], mi = m[i]; ma += c === a ? mi : 0; mb += c === b ? mi : 0; }
  const pa = T.corpsMin[a], pb = T.corpsMin[b];
  return (ta > tb) | ((ta === tb) & ((ma > mb) | ((ma === mb) & (pa < pb))));
}

/**
 * Le cœur d'un corps qui se sépare sans coupe (arbitrage 1 du directeur sur le rapport de correction du corps, cahier du
 * jalon 1, fin du § 7.4), appelé par composerCorps après l'étiquetage des corps de `org`. `oui` : 1 si coeurMorceau = 1 et
 * qu'aucune coupe n'a ôté de cellule de `org` depuis le calcul précédent (org.etat.ticCoupe ≤ tic − 10) ; une coupe garde
 * la règle écrite, le cœur reste dans son morceau, même petit. Les morceaux d'un cœur sont les corps de ce calcul où se
 * trouvent des cellules de son corps du calcul précédent (monde.travail.corpsAvant ; aucun avant le premier calcul) ; si
 * le premier d'entre eux (morceauAvant : plus de cellules, puis plus de biomasse, puis plus petite cellule) n'est pas le
 * sien et n'a pas de cœur, le cœur y passe, sur sa cellule aux plus grosses veines (plusGrossesVeines) ; son ancien
 * morceau devient délié (composerCorps, ensuite). Le trésor suit le cœur (c'est le même objet) : la matière ne change pas.
 * Annonce coeurDeplace { coeur, de, vers, cause : 'morceau' }. Cœurs par rang croissant dans coeurs[]. Tout est calculé
 * pour chaque cœur à chaque calcul des corps, sans branche (seule la création de l'annonce est sous condition) : la
 * première séparation, souvent tardive, ne prend aucun chemin que composerCorps optimisée n'aurait jamais vu.
 */
function morceauCoeurs(monde, org, oui) {
  const T = monde.travail, coeurs = org.etat.coeurs, corps = monde.corps, avant = T.corpsAvant, avecCoeur = T.corpsCoeur, liste = org.liste, n = org.n;
  const vu = T.corpsVu, cand = T.corpsCandidats, tissu = monde.tissu, tic = monde.tic, essai = T.essaiAnnonces[ESSAI_MORCEAU] > 0 ? 1 : 0;
  for (let h = 0; h < coeurs.length; h++) {
    const H = coeurs[h], c = H.cellule, ancien = avant[c], sien = corps[c], actif = ancien !== 0 ? 1 : 0;
    // les morceaux du corps d'avant, chacun une fois (marque : génération), le sien d'abord
    const g = (T.corpsGen[0] = T.corpsGen[0] >= 0x3fffffff ? 1 : T.corpsGen[0] + 1);
    vu[sien] = g; cand[0] = sien;
    let nc = 1;
    for (let a = 0; a < n; a++) {
      const i = liste[a], lab = corps[i], neuf = actif & (avant[i] === ancien ? 1 : 0) & (vu[lab] !== g ? 1 : 0);
      cand[nc] = lab; nc += neuf; vu[lab] = neuf === 1 ? g : vu[lab];
    }
    let meilleur = sien;
    for (let q = 0; q < nc; q++) { const lab = cand[q]; meilleur = morceauAvant(monde, org, lab, meilleur, n) === 1 ? lab : meilleur; }
    const libre = avecCoeur[meilleur] === 0 ? 1 : 0, bouge = oui & actif & (meilleur !== sien ? 1 : 0) & libre;
    const v = plusGrossesVeines(monde, org, corps, meilleur, c), vers = bouge === 1 ? v : c;
    tissu[c] = bouge === 1 ? 0 : tissu[c]; tissu[vers] = 1; H.cellule = vers;
    avecCoeur[sien] = 0;
    for (let q = 0; q < coeurs.length; q++) avecCoeur[corps[coeurs[q].cellule]] = 1;
    const cree = bouge | essai;
    publierSi(monde, bouge, cree === 1 ? { tic, type: 'coeurDeplace', org: org.id, coeur: h, de: c, vers, cause: 'morceau' } : SANS_ANNONCE);
  }
  T.essaiAnnonces[ESSAI_MORCEAU] -= essai & (coeurs.length > 0 ? 1 : 0);
}

/**
 * Étape d'une fois par seconde (tic ≡ 9 mod 10), pour tous les organismes, après les morts : les corps, composantes
 * connexes des arêtes de chaque organisme (pas ouverts entre ses cellules : monde.js, ouverte), étiquetés de 1 à n dans
 * l'ordre des organismes puis de leurs listes (champ `corps`). Puis le cœur d'un corps séparé sans coupe (morceauCoeurs,
 * coeurMorceau = 1). Un corps sans cœur est délié : ses cellules sans tDelie prennent tDelie = tic, et delie { corps,
 * cellules } (cellules : la taille du corps) est publié quand il en a de nouvelles ; un corps qui a un cœur remet tDelie à
 * -1. Droit au cœur provisoire (arbitrage 3 du directeur sur la correction 2 du lot A) : il se lit à la naissance du délié
 * (toutes ses cellules nouvellement déliées, 30 au moins) et se garde, cellule par cellule (champ droitProvisoire), tant
 * que le corps délié qui les porte a au moins 15 cellules ; un corps qui a un cœur le remet à 0. Garde, pour le reste du
 * tic, la taille, le cœur, le droit et le plus petit tDelie de chaque corps (coeursProvisoires). Sans
 * nombre à virgule (une étape d'une fois par seconde reste longtemps interprétée ; la biomasse des morceaux est sommée
 * par morceauAvant) ; les écritures du statut délié sont faites pour chaque cellule, sans branche.
 */
export function composerCorps(monde) {
  const T = monde.travail, { proprio, voisin, mur, pasX, pasY } = monde, corps = monde.corps, tDelie = monde.tDelie, tic = monde.tic;
  const droit = monde.droitProvisoire, droitCorps = T.corpsDroit;
  const pile = T.pileCorps, taille = T.corpsTaille, avecCoeur = T.corpsCoeur, nouveaux = T.corpsNouveaux, depuis = T.corpsDepuis, orgDe = T.corpsOrg;
  const orgs = monde.organismes, essai = T.essaiAnnonces[ESSAI_CORPS] > 0 ? 1 : 0;
  let nb = 0;
  const avant = T.corpsAvant, plusPetite = T.corpsMin;
  for (let id = 1; id < orgs.length; id++) { const org = orgs[id], liste = org.liste; for (let a = 0; a < org.n; a++) { const i = liste[a]; avant[i] = corps[i]; corps[i] = 0; } }
  for (let id = 1; id < orgs.length; id++) {
    const org = orgs[id], liste = org.liste, n = org.n, coeurs = org.etat.coeurs, premier = nb + 1;
    for (let a = 0; a < n; a++) {
      const i0 = liste[a]; if (corps[i0] !== 0) continue;
      nb++; corps[i0] = nb;
      let h = 0, t = 0, mi = i0; pile[h++] = i0;
      while (h > 0) {
        const i = pile[--h]; t++; mi = i < mi ? i : mi;
        for (let d = 0; d < 8; d++) {
          const j = i + voisin[d], ca = i + pasX[d], cb = i + pasY[d], pa = proprio[ca], pb = proprio[cb];
          const ouvert = ((mur[ca] | mur[cb]) === 0) & ((pa === 0) | (pa === id)) & ((pb === 0) | (pb === id));
          if (proprio[j] === id && corps[j] === 0 && ouvert === 1) { corps[j] = nb; pile[h++] = j; }
        }
      }
      taille[nb] = t; avecCoeur[nb] = 0; nouveaux[nb] = 0; depuis[nb] = 0x3fffffff; orgDe[nb] = id; plusPetite[nb] = mi; droitCorps[nb] = 0;
    }
    for (let q = 0; q < coeurs.length; q++) avecCoeur[corps[coeurs[q].cellule]] = 1;
    morceauCoeurs(monde, org, (org.P.coeurMorceau === 1 ? 1 : 0) & (org.etat.ticCoupe <= tic - 10 ? 1 : 0));
    for (let a = 0; a < n; a++) {
      const i = liste[a], lab = corps[i], avec = avecCoeur[lab], t0 = tDelie[i], neuf = (avec === 0) & (t0 < 0);
      // (chaque comparaison est faite à chaque tour : celle d'une branche jamais prise avant le premier corps délié
      // désoptimiserait la fonction ce jour-là)
      const tn = neuf === 1 ? tic : t0, t1 = avec === 1 ? -1 : tn;
      tDelie[i] = t1; nouveaux[lab] += neuf; droitCorps[lab] |= droit[i];
      depuis[lab] = (avec === 0) & (t1 < depuis[lab]) ? t1 : depuis[lab];
    }
    // le droit au cœur provisoire : lu à la naissance du délié (30 cellules au moins), gardé jusqu'à 15 cellules
    for (let lab = premier; lab <= nb; lab++) {
      const t = taille[lab], ne = (nouveaux[lab] === t) & (t >= 30), garde = droitCorps[lab] & (t >= 15 ? 1 : 0);
      droitCorps[lab] = (avecCoeur[lab] === 0 ? 1 : 0) & (ne | garde);
    }
    for (let a = 0; a < n; a++) { const i = liste[a]; droit[i] = droitCorps[corps[i]]; }
    for (let lab = premier; lab <= nb; lab++) {
      const oui = nouveaux[lab] > 0 ? 1 : 0, cree = oui | essai;
      publierSi(monde, oui, cree === 1 ? { tic, type: 'delie', org: id, corps: lab, cellules: taille[lab] } : SANS_ANNONCE);
    }
  }
  T.nCorps = nb;
  T.essaiAnnonces[ESSAI_CORPS] -= essai & (nb > 0 ? 1 : 0);
}

// ---------------------------------------------------------------- cœur provisoire et fonte

/** Une cellule du corps `lab` de `org` touche-t-elle un gisement non vide ? (entiers seulement) */
function surGisement(monde, org, lab) {
  const corps = monde.corps, gis = monde.gisement, G = monde.etat.gisements, liste = org.liste;
  for (let a = 0; a < org.n; a++) { const i = liste[a], g = gis[i]; if (corps[i] === lab && g !== 0 && !G[g].epuise) return true; }
  return false;
}

/**
 * Le corps délié `lab` de `org` reçoit un cœur provisoire, sur sa cellule de plus grand vol (la plus petite en indice en cas
 * d'égalité) : trésor 0, plafond [40, 20, 15] (plafondCoeur), le prochain battement et la phase de coeurs[0] (sans cœur
 * de départ : le prochain multiple de la période), aucun jeton. Son corps n'est plus délié. Annonce coeurProvisoire
 * { coeur, cellule }.
 */
function naitreProvisoire(monde, org, lab) {
  const coeurs = org.etat.coeurs, corps = monde.corps, tDelie = monde.tDelie, liste = org.liste, per = org.P.periodePouls | 0, tic = monde.tic;
  const c = plusGrossesVeines(monde, org, corps, lab, -1);
  if (c < 0) return;
  const avec = coeurs.length > 0, prochain = avec ? coeurs[0].prochain : tic - tic % per + per, phase = avec ? coeurs[0].phase : 0;
  coeurs.push(nouveauCoeur(monde.K, c, prochain, 1, phase));
  monde.tissu[c] = 1;
  for (let a = 0; a < org.n; a++) { const i = liste[a]; if (corps[i] === lab) tDelie[i] = -1; }
  monde.travail.corpsCoeur[lab] = 1;
  publier(monde, 'coeurProvisoire', { org: org.id, coeur: coeurs.length - 1, cellule: c });
}

/**
 * Le cœur provisoire p de `org` fond dans le cœur r : sa cellule redevient tissu ; son trésor passe à r jusqu'au plafond
 * de r, l'excédent va au Lobe gras de r, et ce qui n'y trouve pas place brûle (pertes, ligne L6). Il quitte coeurs[] (les
 * suivants avancent d'un rang). Annonce coeurFondu { coeur, recoit } (rangs avant le départ de p ; r < p ou r cœur de
 * départ).
 */
function fondreCoeur(monde, org, p, r) {
  const T = monde.travail, E = org.etat, coeurs = E.coeurs, Pc = coeurs[p], R = coeurs[r], liste = T.lobeTmp;
  // Quorum (lot E1b du J3, partie 3 § 2.2) : drapeau `quorum` du jeu de la cellule du cœur qui fond ; son trésor brûle
  // (pertes de l'organisme) au lieu de passer à r
  if (placeJeu(monde, org, Pc.cellule, PC.quorum) === 1) {
    for (let k = 0; k < monde.K; k++) { const t = Pc.tresor[k]; monde.brule[k] += t; E.cumul.pertes[k] += t; Pc.tresor[k] = 0; if (k === 0) org.etatJ2.comptes[CG_AUTRE] += t; }
    oterCoeur(monde, org, p, r);
    return;
  }
  const n = (monde.etat.acte | 0) >= 1 ? lobeGras(monde, R.cellule, liste) : 0;
  for (let k = 0; k < monde.K; k++) {
    const t = Pc.tresor[k], place = plafondCoeur(monde, org, k, r) - R.tresor[k], vers = t < place ? t : place > 0 ? place : 0;
    R.tresor[k] += vers;
    T.credit[1] = t - vers; verserAuLobe(monde, org, k, liste, n, 1);
    const brule = T.credit[1];
    monde.brule[k] += brule; E.cumul.tropPlein[k] += brule;
    Pc.tresor[k] = 0;
  }
  oterCoeur(monde, org, p, r);
}

// le cœur p, fondu dans r, quitte coeurs[] ; sa cellule redevient tissu ; annonce coeurFondu
function oterCoeur(monde, org, p, r) {
  const coeurs = org.etat.coeurs;
  monde.tissu[coeurs[p].cellule] = 0;
  coeurParti(monde, org.id, p, coeurs[p].cellule);   // (décision 212 a)
  for (let a = p; a + 1 < coeurs.length; a++) coeurs[a] = coeurs[a + 1];
  coeurs.length--;
  // (274) les lignes de merci suivent le rang de leur cœur, comme à une mort (tuerCoeur) ; forme d'avant : la merci d'un cœur de rang plus haut montrait un autre cœur, ou tombait
  const M = monde.etatJ2.mercis; for (let a = 0; a < M.length; a++) { const l = M[a]; if (l.org === org.id && l.coeur >= p) l.coeur = l.coeur === p ? -1 : l.coeur - 1; }
  publier(monde, 'coeurFondu', { org: org.id, coeur: p, recoit: r });
}

// Quorum (lot E1b du J3, partie 3 § 2.2) : le corps délié `lab` compte 30 cellules au moins, et le jeu de la cellule où
// naîtrait son cœur provisoire (plusGrossesVeines) porte le drapeau `quorum` (Choix : lot-e1.md, seconde partie)
function quorum(monde, org, lab, taille) {
  if (taille < 30) return false;
  return placeJeu(monde, org, plusGrossesVeines(monde, org, monde.corps, lab, -1), PC.quorum) === 1;
}

/**
 * Étape d'une fois par seconde (tic ≡ 9 mod 10), après les corps et la migration. Fontes d'abord : un cœur provisoire dont
 * le corps est celui d'un autre cœur fond, dans le premier cœur non provisoire de ce corps (rang dans coeurs[]), sinon
 * dans le provisoire de plus petit rang (entre deux provisoires, celui de plus grand rang fond) ; du plus grand rang au plus
 * petit. Puis naissances : un corps délié, et, s'il est d'une rivale, que l'adversaire ne touche plus (toucherParts), depuis 180 tics au moins (tic − tDelie ≥ 180, le plus petit tDelie du corps),
 * qui a son droit au cœur provisoire (né délié à 30 cellules au moins, encore 15 au moins : composerCorps), dont une
 * cellule touche un gisement non vide, reçoit un cœur provisoire (naitreProvisoire) ; jamais de
 * cinquième cœur. Quorum (lot E1b du J3) : sans gisement, un corps de 30 cellules au moins dont le jeu porte `quorum` ;
 * à la fonte, le trésor d'un cœur provisoire dont le jeu porte `quorum` brûle (pertes) au lieu de passer à l'autre cœur.
 */
export function coeursProvisoires(monde) {
  const T = monde.travail, corps = monde.corps, tic = monde.tic, orgs = monde.organismes, nb = T.nCorps;
  for (let id = 1; id < orgs.length; id++) {
    const org = orgs[id], coeurs = org.etat.coeurs;
    for (let p = coeurs.length - 1; p >= 0; p--) {
      if (coeurs[p].provisoire !== 1 || tenu(monde, org, p)) continue;   // (274 : à ta merci, il attend ton choix)
      const lp = corps[coeurs[p].cellule];
      let r = -1;
      for (let q = 0; q < coeurs.length; q++) {
        const Q = coeurs[q], meme = q !== p && corps[Q.cellule] === lp;
        if (meme && Q.provisoire === 0) { r = q; break; }
        if (meme && q < p && r < 0) r = q;
      }
      if (r >= 0) fondreCoeur(monde, org, p, r);
    }
    for (let lab = 1; lab <= nb; lab++) {
      if (T.corpsOrg[lab] !== id || T.corpsCoeur[lab] === 1 || coeurs.length >= COEURS_MAX) continue;
      if (tic - T.corpsDepuis[lab] < DELAI_SECOND || T.corpsDroit[lab] === 0) continue;
      // un gisement non vide sous le corps ; ou, avec le Quorum, 30 cellules au moins (sans gisement)
      if (!surGisement(monde, org, lab) && !quorum(monde, org, lab, T.corpsTaille[lab])) continue;
      naitreProvisoire(monde, org, lab);
    }
  }
}

/**
 * (Décisions 210-3, 212 c et 215 b du J3) Une part détachée d'une rivale que l'adversaire touche recommence son attente. Au pas de contact (contact.js), `liste` : les n premières cellules
 * qui touchent une autre souche ; chaque corps délié (sans cœur) qui en a une est touché, et toutes ses cellules prennent pour tDelie le dernier calcul des corps (tic ≡ 9) : son second cœur
 * naît DELAI_SECOND tics plus tard, au tic que la trame annonce (champ 58). Pas celles du joueur (id 1), qui gardent leur heure. Forme d'avant : l'attente partait de la coupure pour tous.
 */
export function toucherParts(monde, liste, n) {
  const { corps, tDelie, tic } = monde, touches = monde.travail.corpsTouches, orgs = monde.organismes, t = tic - tic % 10 - 1;
  let vus = 0;
  for (let c = 0; c < n; c++) { const j = liste[c], lab = tDelie[j] >= 0 ? corps[j] : 0; touches[lab] = 1; vus |= lab; }
  touches[0] = 0;
  if (vus === 0) return;
  for (let id = 2; id < orgs.length; id++) {
    const org = orgs[id], cellules = org.liste;
    for (let a = 0; a < org.n; a++) { const i = cellules[a], d = tDelie[i]; tDelie[i] = (d >= 0) & (d < t) & (touches[corps[i]] === 1) ? t : d; }
  }
  for (let c = 0; c < n; c++) touches[corps[liste[c]]] = 0;
}

/**
 * (Décision 203 d du J3) Les parts de `org` coupées de leur cœur à qui la règle promet un second cœur (le droit de composerCorps), au tic présent, dans PROMESSES : `n` parts, et pour chacune
 * son corps, le plus petit tDelie de ses cellules (`depuis` : le cœur naît DELAI_SECOND tics plus tard, coeursProvisoires), son nombre de cellules, son état (ETATS_SECOND) et la cellule où il
 * naîtrait. Avec `revele` (ce que voit un observateur) : aussi ses cellules révélées, et la révélée la plus proche de cette cellule (−1 sans aucune). Rien n'est écrit dans le monde ; la
 * trame la lit (champ 58). PROMESSES_MAX parts au plus : trente cellules à la coupure, quinze ensuite.
 */
export const DELAI_SECOND = 180, COEURS_MAX = 4, PROMESSES_MAX = 8;
export const PROMESSES = { n: 0, corps: new Int32Array(PROMESSES_MAX), depuis: new Int32Array(PROMESSES_MAX), cellules: new Int32Array(PROMESSES_MAX), vues: new Int32Array(PROMESSES_MAX),
  etat: new Int32Array(PROMESSES_MAX), place: new Int32Array(PROMESSES_MAX), vue: new Int32Array(PROMESSES_MAX) };
export function partsPromises(monde, org, revele = null) {
  const P = PROMESSES, { corps, tDelie, droitProvisoire: droit, L } = monde, G = monde.etat.gisements, gis = monde.gisement, liste = org.liste, n = org.n;
  P.n = 0;
  for (let a = 0; a < n; a++) {
    const i = liste[a]; if (tDelie[i] < 0 || droit[i] !== 1) continue;
    let p = 0; while (p < P.n && P.corps[p] !== corps[i]) p++;
    if (p === P.n) { if (p === PROMESSES_MAX) continue; P.n++; P.corps[p] = corps[i]; P.depuis[p] = tDelie[i]; P.cellules[p] = 0; P.vues[p] = 0; P.etat[p] = ETATS_SECOND.sansFlocon; P.vue[p] = -1; }
    if (tDelie[i] < P.depuis[p]) P.depuis[p] = tDelie[i];
    P.cellules[p]++; if (revele !== null && revele[i] === 1) P.vues[p]++;
    if (gis[i] !== 0 && !G[gis[i]].epuise) P.etat[p] = ETATS_SECOND.attend;
  }
  for (let p = 0; p < P.n; p++) {
    const c = P.place[p] = plusGrossesVeines(monde, org, corps, P.corps[p], -1);
    if (org.etat.coeurs.length >= COEURS_MAX) P.etat[p] = ETATS_SECOND.plein;
    else if (P.etat[p] === ETATS_SECOND.sansFlocon && quorum(monde, org, P.corps[p], P.cellules[p])) P.etat[p] = ETATS_SECOND.attend;
    if (revele === null || P.vues[p] === 0) continue;
    let mieux = 0x3fffffff;
    for (let a = 0; a < n; a++) {
      const i = liste[a]; if (corps[i] !== P.corps[p] || revele[i] !== 1) continue;
      const dx = i % L - c % L, dy = ((i / L) | 0) - ((c / L) | 0), d = dx * dx + dy * dy;
      if (d < mieux) { mieux = d; P.vue[p] = i; }
    }
  }
  return P.n;
}

// ---------------------------------------------------------------- migration de faim

// plus court chemin dans un corps (pas du chanfrein 5-7, chacun multiplié par le facteur de longueur de son arête :
// monde.facteurLongueur), Dijkstra à tas indexé, départage par indice ; le travail à virgule est fait par des fonctions
// courtes, appelées à chaque tic par l'essai de migrerCoeurs : elles sont optimisées avant le premier vrai pas

/** a passe-t-il avant b dans le tas ? (distance, puis indice) : 1 ou 0 */
function avantC(dist, a, b) { const da = dist[a], db = dist[b]; return (da < db) | ((da === db) & (a < b)); }

function monterC(T, r) {
  const tas = T.tasC, place = T.placeC, dist = T.dCoeur, i = tas[r];
  while (r > 0) { const p = (r - 1) >> 1, j = tas[p]; if (avantC(dist, i, j) === 0) break; tas[r] = j; place[j] = r; r = p; }
  tas[r] = i; place[i] = r;
}

function descendreC(T, r, n) {
  const tas = T.tasC, place = T.placeC, dist = T.dCoeur, i = tas[r];
  for (;;) {
    let c = 2 * r + 1; if (c >= n) break;
    if (c + 1 < n && avantC(dist, tas[c + 1], tas[c]) === 1) c++;
    const j = tas[c]; if (avantC(dist, j, i) === 0) break;
    tas[r] = j; place[j] = r; r = c;
  }
  tas[r] = i; place[i] = r;
}

/** La cellule i, tirée du tas, rapproche ses voisines de l'organisme `id` (pas ouverts), jusqu'à la distance `max`. */
function relacherC(monde, T, i, id, max) {
  const { proprio, voisin, mur, pasX, pasY } = monde, f = monde.facteurLongueur, dist = T.dCoeur, place = T.placeC, tas = T.tasC, nC = T.nC, vus = T.vusC;
  const di = dist[i];
  for (let d = 0; d < 8; d++) {
    const j = i + voisin[d], ca = i + pasX[d], cb = i + pasY[d], pa = proprio[ca], pb = proprio[cb];
    const ouvert = (proprio[j] === id) & ((mur[ca] | mur[cb]) === 0) & ((pa === 0) | (pa === id)) & ((pb === 0) | (pb === id));
    if (ouvert === 0) continue;
    const e = (d & 1) !== 0 ? 4 * j + (d >> 1) : 4 * i + (d >> 1), nd = di + (d < 4 ? 5 : 7) * f[e], dj = dist[j];
    if (nd >= dj || nd > max) continue;
    dist[j] = nd;
    if (dj >= LOIN) vus[nC[1]++] = j;
    // entrée dans le tas ou rapprochement d'une cellule qui y est déjà (place[j] = r, et alors tas[r] = j) : un seul chemin,
    // sans lecture propre à l'un des deux cas (le rapprochement n'arrive pas dans l'essai borné à deux couches : une
    // lecture faite seulement dans sa branche désoptimiserait la fonction au premier vrai pas)
    const pj = place[j], entre = pj < 0 ? 1 : 0, r0 = nC[0], r = entre === 1 ? r0 : pj;
    nC[0] = r0 + entre; tas[r] = j; monterC(T, r);
  }
}

/**
 * Distances dans le corps de l'organisme `id` depuis la cellule `source` (monde.travail.dCoeur), jusqu'à ce que la cellule
 * `arret` soit tirée (-1 : jusqu'au bout) et sans dépasser `max`. Les distances se remettent à LOIN par effacerC.
 */
function distancesCorps(monde, T, id, source, arret, max) {
  const dist = T.dCoeur, place = T.placeC, tas = T.tasC, vus = T.vusC, nC = T.nC;
  nC[0] = 1; nC[1] = 1; dist[source] = 0; vus[0] = source; tas[0] = source; place[source] = 0;
  while (nC[0] > 0) {
    const i = tas[0], n = nC[0] - 1; place[i] = -1; nC[0] = n;
    if (n > 0) { tas[0] = tas[n]; descendreC(T, 0, n); }
    if (i === arret) break;
    relacherC(monde, T, i, id, max);
  }
  // les cellules restées dans le tas (arrêt à `arret`) en sortent : remise à -1 de chaque cellule touchée (au moins la
  // source : la boucle tourne à chaque appel, l'essai compris)
  for (let a = 0; a < nC[1]; a++) place[vus[a]] = -1;
}

function effacerC(T) { const dist = T.dCoeur, vus = T.vusC, n = T.nC[1]; for (let a = 0; a < n; a++) dist[vus[a]] = LOIN; }

/**
 * Le pas de la cellule c vers la source des distances : la voisine de l'organisme `id` (pas ouvert, atteinte) qui minimise
 * sa distance plus le pas qui l'en sépare, la plus petite en indice en cas d'égalité ; c si aucune.
 */
function pasDepuis(monde, T, id, c) {
  const { proprio, voisin, mur, pasX, pasY } = monde, f = monde.facteurLongueur, dist = T.dCoeur;
  let b = c, bv = LOIN;
  for (let d = 0; d < 8; d++) {
    const j = c + voisin[d], ca = c + pasX[d], cb = c + pasY[d], pa = proprio[ca], pb = proprio[cb];
    const ouvert = (proprio[j] === id) & ((mur[ca] | mur[cb]) === 0) & ((pa === 0) | (pa === id)) & ((pb === 0) | (pb === id));
    const e = (d & 1) !== 0 ? 4 * j + (d >> 1) : 4 * c + (d >> 1), dj = dist[j], v = dj + (d < 4 ? 5 : 7) * f[e];
    const p = ouvert & (dj < LOIN) & ((v < bv) | ((v === bv) & (j < b)));
    bv = p === 1 ? v : bv; b = p === 1 ? j : b;
  }
  return b;
}

/**
 * La cellule du corps `lab` de `org` la plus proche du barycentre de son absorption (tx, ty : baryX / baryPoids,
 * baryY / baryPoids), par dx² + dy², la plus petite en indice en cas d'égalité ; `defaut` si aucune. (Le barycentre est
 * calculé ici : un nombre à virgule passé en argument à une fonction que le compilateur n'a pas incorporée est mis en
 * boîte, une allocation à chaque appel.) Sans absorption (baryPoids nul), aucune distance n'est finie : elle rend `defaut`.
 */
function cibleMigration(monde, org, lab, defaut) {
  const liste = org.liste, n = org.n, corps = monde.corps, L = monde.L, E = org.etat, bp = E.baryPoids, tx = E.baryX / bp, ty = E.baryY / bp;
  let b = defaut, bd = LOIN;
  for (let a = 0; a < n; a++) {
    const i = liste[a], dx = i % L - tx, dy = ((i / L) | 0) - ty, d = dx * dx + dy * dy;
    const p = (corps[i] === lab) & ((d < bd) | ((d === bd) & (i < b)));
    bd = p === 1 ? d : bd; b = p === 1 ? i : b;
  }
  return b;
}

/** Une cellule d'un autre organisme est-elle à 6 cellules au plus de la cellule c (dx² + dy² ≤ 36) ? 1 ou 0 (entiers seulement). */
function corpsEtranger(monde, c, id) {
  const L = monde.L, H = monde.H, proprio = monde.proprio, cx = c % L, cy = (c / L) | 0;
  const x0 = cx > 6 ? cx - 6 : 0, x1 = cx + 6 < L ? cx + 6 : L - 1, y0 = cy > 6 ? cy - 6 : 0, y1 = cy + 6 < H ? cy + 6 : H - 1;
  let e = 0;
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const p = proprio[y * L + x], dx = x - cx, dy = y - cy;
    e |= (p !== 0) & (p !== id) & (dx * dx + dy * dy <= 36);
  }
  return e;
}

/**
 * Étape de chaque tic : la migration de faim (cahier du jalon 1, § 7.3, tâche 2), qui a lieu au tic ≡ 59 (mod 60). À la
 * fin de chaque pouls (tic ≡ periodePouls − 1), la faim de chaque cœur augmente de 1 si le surplus de sucre de sa cellule
 * (φ_c − phiCoeur) est sous faimCoeur, et revient à 0 sinon. Aux tics des pas (≡ pasFaim − 1 mod pasFaim : 59, ou 29 et 59),
 * un cœur dont la faim atteint 3, dans un organisme qui absorbe (baryPoids > 0), fait un pas gratuit vers sa cible, la
 * cellule de son corps la plus proche du barycentre de l'absorption (baryX / baryPoids, baryY / baryPoids ; dx² + dy²,
 * départage par indice), le long d'un plus court chemin dans son corps (départage par indice) ; il ne bouge pas si une
 * cellule d'un autre organisme est à 6 cellules au plus, ni pendant un deplacerCoeur actif (commande fermée au J1), ni, pour le
 * joueur, dans un lieu qui donne `coeurFixe` (décision 155 c, coeurFixe).
 * Annonces : coeurAffame { coeur, cible } au premier pas d'un épisode (faim revenue à 0 : l'épisode finit, cible = -1), ou,
 * sous `coeurFixe`, au pouls où la faim atteint 3 (cible −1 : aucune marche),
 * coeurDeplace { coeur, vers, cause : 'faim' } à chaque pas. La cible, les distances (un essai borné à deux couches quand
 * il n'y a pas de pas) et le pas sont calculés à chaque tic, et le cœur replacé (sur lui-même le plus souvent), sans
 * branche : une fonction appelée une fois par pouls resterait interprétée, et l'interpréteur met en boîte chaque nombre à
 * virgule qu'il calcule ; appelée à chaque tic par le même chemin, elle est optimisée tôt, sans accès ni appel qu'elle
 * n'aurait jamais vu le jour du premier pas. Les essais de plusGrossesVeines et de tuerCoeur sont faits ici.
 */
/**
 * Repli « mort avec un trésor » (interrupteur rendreTresor, éteint par défaut ; cahier du jalon 1, § 7.3, tâche 1) : un cœur
 * affamé depuis 3 pouls au moins (oui = 1) rend, à chaque tic, au plus prelevement_k·(phiCoeur_k − φ_k)⁺·dt de son trésor de
 * chaque nutriment au stock mobile de sa cellule c (φ_k += q / C, C = capacite·m + capaciteVeine·vol : la matière reste
 * exacte). La quantité est celle du pas implicite de la cellule seule, q = (phiCoeur − φ)⁺·g·dt·C / (C + g·dt), qui ne
 * porte jamais φ au-dessus de phiCoeur : le pas explicite g·(phiCoeur − φ)⁺·dt, quatre fois la place sous phiCoeur aux
 * valeurs par défaut (g·dt / C = 0,8 / 0,2), la dépasserait, et le cœur reprendrait au tic suivant ce qu'il vient de rendre.
 * Calculé à chaque tic pour chaque cœur, sans branche : oui = 0 n'écrit que les valeurs inchangées.
 */
function rendreTresor(monde, org, H, c, oui) {
  const P = org.P, dt = monde.dt, m = monde.m[c], vol = monde.vol[c], tresor = H.tresor;
  for (let k = 0; k < monde.K; k++) {
    const phik = monde.phi[k], t = tresor[k], manque = P.phiCoeur[k] - phik[c], cap = (P.capacite[k] * m + P.capaciteVeine[k] * vol) * monde.facteurC[c];
    // (la comparaison est faite à chaque tic, interrupteur éteint compris : faite dans la seule branche du rendu, elle
    // désoptimiserait la fonction le jour où l'interrupteur s'allume)
    const gdt = P.prelevement[k] * dt, q0 = (manque > 0 ? manque : 0) * gdt * cap / (cap + gdt), qm = q0 < t ? q0 : t;
    const q = (oui === 1) & (cap > 0) ? qm : 0;
    tresor[k] = t - q; phik[c] = phik[c] + (cap > 0 ? q / cap : 0);
  }
}

/**
 * (décision 155 c du J3) Le cœur d'`org` reste-t-il en place quand sa faim dure ? Le joueur (organisme 1) d'un lieu qui donne
 * `coeurFixe` 1 (lieux/charger.js) : sa faim se compte comme avant, mais il ne marche que sur ordre. Absente, la règle d'avant.
 */
export function coeurFixe(monde, org) { return org.id === 1 && monde.etatJ2.lieu.coeurFixe === 1; }

/**
 * (décision 157 e du J3) Le cœur H d'`org` ferait-il un pas à cet instant si sa faim valait 3 ? Les conditions de migrerCoeurs, sans la
 * faim ni l'heure : un cœur qui marche seul, dans un corps qui absorbe, sans déplacement ordonné, loin de tout autre corps, et
 * dont la cible n'est pas sa propre cellule. Lue par la trame (champ 48) : une marche ne se date que si elle aura lieu. Pur.
 * (J2-43 b) Aucun nombre à virgule n'est lu ici : appelée aux seuls tics où un cœur a faim, elle reste interprétée des milliers
 * de tics selon le moment où le moteur compile la trame, et l'interpréteur met en boîte chaque champ à virgule lu (16 octets).
 * Le corps qui n'absorbe pas (baryPoids nul) est écarté par cibleMigration, qui rend alors la cellule du cœur.
 */
export function coeurIrait(monde, org, H) {
  const c = H.cellule;
  return !coeurFixe(monde, org) && H.deplacement.actif === 0 && corpsEtranger(monde, c, org.id) === 0
    && cibleMigration(monde, org, monde.corps[c], c) !== c;
}

/**
 * (Décision 172 c, point 6) Le chemin qu'un cœur H d'`org` en marche a devant lui, écrit dans `pas` (des directions de VX et VY), et le nombre de ses
 * pas, `pas.length` au plus : le plus court chemin dans son corps jusqu'à sa cible, par les fonctions mêmes de migrerCoeurs (cibleMigration,
 * distancesCorps, pasDepuis) ; son premier pas est celui que la règle fera si le corps ne change pas d'ici là. 0 si sa faim est sous 3, s'il n'irait nulle
 * part (coeurIrait), ou dans un corps qui n'absorbe pas. Lu par la trame (champ 52) ; rien n'y change de l'état (le travail est remis à LOIN).
 * (J2-43 b) Ses premiers chemins se cherchent sans attendre la faim (ESSAI_CHEMIN, comme les annonces rares) : une fonction optimisée avant le premier
 * cœur affamé serait jetée ce jour-là (relevé sur duelMiroir, au tic 4 100). Un cœur déjà sur sa cible n'a pas de chemin : son essai va à une voisine
 * de son corps, sinon la boucle attend le premier vrai pas (relevé sur la scène disque, au tic 2 100). Un essai rend 0.
 * (Décision 186 b) Un cœur que le joueur envoie quelque part n'a pas ce chemin : la règle tait alors sa faim, et la trame écrit son trajet (tracerTrajet, décision 230 a).
 */
export function cheminDuCoeur(monde, org, H, pas) {
  const c = H.cellule, T = monde.travail, id = org.id, affame = H.faim >= 3, essai = T.essaiAnnonces[ESSAI_CHEMIN] > 0;
  if (c < 0 || (!affame && !essai)) return 0;
  const irait = coeurIrait(monde, org, H);
  if (!irait && !essai) return 0;
  const cible = cibleMigration(monde, org, monde.corps[c], c), voisin = monde.voisin;
  let t = cible;
  if (essai && t === c) for (let d = 0; d < voisin.length; d++) if (monde.corps[c + voisin[d]] === monde.corps[c] && monde.proprio[c + voisin[d]] === id) t = c + voisin[d];
  const vraie = t === cible;
  distancesCorps(monde, T, id, t, c, SANS_BORNE);
  let n = 0;
  for (let i = c; i !== t && n < pas.length;) {
    const j = pasDepuis(monde, T, id, i);
    if (j === i) break;
    let d = 0; while (i + voisin[d] !== j) d++;
    pas[n++] = d; i = j;
  }
  effacerC(T);
  if (essai && n > 0) { T.essaiAnnonces[ESSAI_CHEMIN]--; cheminOrdonne(monde, org, c, t, pas); }   // (186 b) celui d'un ordre se cherche aussi d'avance
  return affame && irait && vraie ? n : 0;
}

export function migrerCoeurs(monde) {
  const T = monde.travail, tic = monde.tic, phi0 = monde.phi[0], corps = monde.corps, tissu = monde.tissu, orgs = monde.organismes;
  const essai = T.essaiAnnonces[ESSAI_MIGRER] > 0 ? 1 : 0;
  let vus = 0;
  for (let id = 1; id < orgs.length; id++) {
    const org = orgs[id], P = org.P, E = org.etat, coeurs = E.coeurs, per = P.periodePouls | 0, pas = P.pasFaim | 0;
    const faimTic = tic % per === per - 1 ? 1 : 0, agir = tic % pas === pas - 1 ? 1 : 0;
    const marche = coeurFixe(monde, org) ? 0 : 1;
    const nourri = E.baryPoids > 0 ? 1 : 0, phiC = P.phiCoeur[0], seuil = P.faimCoeur, rendre = P.rendreTresor === 1 ? 1 : 0;
    for (let h = 0; h < coeurs.length; h++) {
      const H = coeurs[h], c = H.cellule, affame = phi0[c] - phiC < seuil ? 1 : 0, f0 = H.faim, f1 = f0 + 1;
      const fa = affame === 1 ? f1 : 0, f = faimTic === 1 ? fa : f0;
      H.faim = f;
      rendreTresor(monde, org, H, c, (rendre === 1) & (f >= 3) ? 1 : 0);
      const t = cibleMigration(monde, org, corps[c], c), etranger = corpsEtranger(monde, c, id);
      const veut = marche & agir & (f >= 3 ? 1 : 0) & nourri & (etranger ^ 1) & (H.deplacement.actif === 0 ? 1 : 0) & (t !== c ? 1 : 0);
      distancesCorps(monde, T, id, veut === 1 ? t : c, veut === 1 ? c : -1, veut === 1 ? SANS_BORNE : 14);
      const j = pasDepuis(monde, T, id, c);
      effacerC(T);
      const bouge = veut & (j !== c ? 1 : 0), vers = bouge === 1 ? j : c, premier = (bouge & (H.cible < 0 ? 1 : 0)) | ((marche ^ 1) & faimTic & (f === 3 ? 1 : 0));
      const cv = bouge === 1 ? t : H.cible;   // (comparaison faite à chaque tic, comme les autres)
      H.cible = f < 3 ? -1 : cv;
      tissu[c] = bouge === 1 ? 0 : tissu[c]; tissu[vers] = 1; H.cellule = vers;
      const cree1 = premier | essai, cree2 = bouge | essai;
      publierSi(monde, premier, cree1 === 1 ? { tic, type: 'coeurAffame', org: id, coeur: h, cible: marche === 1 ? t : -1 } : SANS_ANNONCE);
      publierSi(monde, bouge, cree2 === 1 ? { tic, type: 'coeurDeplace', org: id, coeur: h, vers, cause: 'faim' } : SANS_ANNONCE);
      vus++;
    }
    plusGrossesVeines(monde, org, corps, -2, -1);   // l'essai du tic (résultat inutile : voir plusGrossesVeines)
    morceauAvant(monde, org, 0, 0, org.n > 0 ? 1 : 0);   // l'essai du tic (résultat inutile : voir morceauAvant)
    siCoeurMeurt(monde, org, -1);                    // l'essai du tic (aucune cellule -1 : rien ne change)
  }
  T.essaiAnnonces[ESSAI_MIGRER] -= essai & (vus > 0 ? 1 : 0);
}

/**
 * L'étape des cœurs, à chaque tic, après les morts : au tic ≡ 9 (mod 10), les corps et le statut délié (composerCorps) ;
 * la migration de faim (migrerCoeurs, à chaque tic : elle n'agit qu'aux tics de ses pas) ; au tic ≡ 9, les cœurs
 * provisoires et les fontes (coeursProvisoires).
 */
export function etapeCoeurs(monde) {
  const neuf = monde.tic % 10 === 9;
  if (neuf) composerCorps(monde);
  // J3-83 (cahier du J3, § 3.3, étape 11) : les pas des deplacerCoeur, au tic ≡ 9, avant la migration de faim
  if (neuf) avancerDeplacements(monde);
  migrerCoeurs(monde);
  if (neuf) coeursProvisoires(monde);
  // (décision 88 c du J3, lot C3) au pouls de chaque organisme : brulerTresorsGonfles lit sa période
  brulerTresorsGonfles(monde);
}

/**
 * Trésor gonflé (lot E1b du J3, partie 3 § 2.4) : à chaque pouls de l'organisme, 2 % du trésor de chaque cœur dont le
 * jeu de la cellule porte `greffeTresor` brûlent, pour chaque nutriment (monde.brule, cumul.pertes de l'organisme).
 * Décision 88 (c) du J3 (lot C3) : le pouls est celui de l'organisme, P.periodePouls (30 tics sous Tachycarde, 120 sous
 * Bradycarde) : la brûlure tombe aux tics ≡ periodePouls − 1, comme la faim des cœurs (avant : tics ≡ 59 mod 60).
 */
export function brulerTresorsGonfles(monde) {
  const orgs = monde.organismes, tic = monde.tic;
  for (let id = 1; id < orgs.length; id++) {
    const org = orgs[id], coeurs = org.etat.coeurs, per = org.P.periodePouls | 0;
    if (per <= 0 || tic % per !== per - 1) continue;
    for (let h = 0; h < coeurs.length; h++) {
      const H = coeurs[h];
      if (placeJeu(monde, org, H.cellule, PC.greffeTresor) !== 1) continue;
      for (let k = 0; k < monde.K; k++) { const q = 0.02 * H.tresor[k]; H.tresor[k] -= q; monde.brule[k] += q; org.etat.cumul.pertes[k] += q; if (k === 0) org.etatJ2.comptes[CG_AUTRE] += q; }
    }
  }
}

// ---------------------------------------------------------------- morceaux, l'ancienne règle des outils (hors du tic)

/** Étiquette `e` le morceau de la cellule `depart` (cellules de l'organisme reliées par des pas ouverts) ; rend sa taille. */
function etiqueter(monde, org, depart, e) {
  const { proprio, voisin, mur, pasX, pasY } = monde, T = monde.travail, etiquette = T.morceau, pile = T.pileMorceau, id = org.id;
  let h = 0, taille = 0;
  pile[h++] = depart; etiquette[depart] = e;
  while (h > 0) {
    const i = pile[--h]; taille++;
    for (let d = 0; d < 8; d++) {
      // (une cellule de l'organisme n'est pas un mur : seuls les coins d'une diagonale comptent, murs et cellules d'un
      // autre organisme ; monde.js, ouverte)
      const j = i + voisin[d], pa = proprio[i + pasX[d]], pb = proprio[i + pasY[d]];
      const ouvert = ((mur[i + pasX[d]] | mur[i + pasY[d]]) === 0) & ((pa === 0) | (pa === id)) & ((pb === 0) | (pb === id));
      if (proprio[j] === id && etiquette[j] < 0 && ouvert === 1) { etiquette[j] = e; pile[h++] = j; }
    }
  }
  return taille;
}

/**
 * L'ancienne règle des outils de mesure (coeurMorceau = 1 ; hors du tic depuis la règle de morceauCoeurs) : si le morceau du cœur
 * de départ a moins de la moitié des cellules du corps et que le plus grand morceau (le premier trouvé dans l'ordre de
 * org.liste en cas d'égalité) en a au moins RAPPORT_MORCEAU fois plus, le cœur passe dans le plus grand, sur sa cellule aux
 * plus grosses veines. Rend true s'il a bougé. Le rapport fait une hystérésis : deux morceaux de tailles voisines dont les
 * tailles se croisent ne se renvoient pas le cœur à chaque seconde. L'événement du saut est publié par l'appelant
 * (rassemblerCoeurs).
 */
export function rassemblerCoeur(monde, org) {
  const n = org.n, c = celluleCoeur(org), id = org.id;
  if (c < 0 || monde.proprio[c] !== id) return false;
  const T = monde.travail, etiquette = T.morceau, taille = T.tailleMorceau, liste = org.liste;
  for (let a = 0; a < n; a++) etiquette[liste[a]] = -1;
  let nb = 0, grand = 0, tGrand = 0;
  for (let a = -1; a < n; a++) {
    const i = a < 0 ? c : liste[a];
    if (etiquette[i] >= 0) continue;
    const t = etiqueter(monde, org, i, nb);
    taille[nb] = t;
    if (t > tGrand) { tGrand = t; grand = nb; }
    nb++;
  }
  const b = plusGrossesVeines(monde, org, etiquette, grand, c);
  // (le rapport 3/2 en entiers : RAPPORT_MORCEAU)
  const t0 = taille[0], bouge = ((2 * t0 < n) & (2 * tGrand >= 3 * t0)) === 1;
  if (bouge) placerCoeur(monde, org, b);
  return bouge;
}

/** Combien de fois plus de cellules que le sien doit avoir le plus grand morceau pour que le cœur y passe (rassemblerCoeur). */
export const RAPPORT_MORCEAU = 3 / 2;

/**
 * L'ancienne étape des outils de mesure (coeurMorceau = 1), qui n'est plus une étape du tic : appelée, le cœur de départ
 * de chaque organisme séparé du gros du corps passe dans le plus grand morceau (rassemblerCoeur), ce qu'annonce
 * coeurDeplace { coeur : 0, de, vers, cause : 'morceau' }.
 */
export function rassemblerCoeurs(monde) {
  const orgs = monde.organismes;
  for (let id = 1; id < orgs.length; id++) {
    const org = orgs[id];
    if (org.P.coeurMorceau !== 1) continue;
    const de = celluleCoeur(org);
    if (rassemblerCoeur(monde, org)) publier(monde, 'coeurDeplace', { org: id, coeur: 0, de, vers: celluleCoeur(org), cause: 'morceau' });
  }
}

// ---------------------------------------------------------------------------------------------- deplacerCoeur (J3-83)

/** Le prix d'un pas de deplacerCoeur, en S pris au trésor du cœur et brûlé (cahier du J3, partie 4, § 12 du modèle). */
export const PRIX_PAS_COEUR = 2;
/** Le rythme d'un pas payé (J3-83) : un par seconde, au tic ≡ 9 (mod 10). */
export const TICS_PAS = 10;

// distances (pas, 8 voisines, pas ouverts) dans le corps de org depuis la cellule `depuis` : travail.deplacer.dist
function distancesDepuis(monde, org, depuis) {
  const T = monde.travail;
  if (!T.deplacer || T.deplacer.dist.length !== monde.N) T.deplacer = { dist: new Int32Array(monde.N), file: new Int32Array(monde.N), gen: new Int32Array(monde.N), g: 0 };
  const X = T.deplacer, dist = X.dist, file = X.file, gen = X.gen, { proprio, voisin } = monde, id = org.id;
  X.g = X.g >= 0x3fffffff ? 1 : X.g + 1;
  if (X.g === 1) gen.fill(0);
  const g = X.g;
  if (depuis < 0 || proprio[depuis] !== id) return X;
  let debut = 0, fin = 0;
  gen[depuis] = g; dist[depuis] = 0; file[fin++] = depuis;
  while (debut < fin) {
    const i = file[debut++];
    for (let d = 0; d < 8; d++) {
      const j = i + voisin[d];
      if (gen[j] === g || proprio[j] !== id || !ouverte(monde, i, d)) continue;
      gen[j] = g; dist[j] = dist[i] + 1; file[fin++] = j;
    }
  }
  return X;
}

// La cellule du pas ordonné depuis `c` : la première voisine, dans l'ordre des voisines, un pas plus près de la cible (X : distancesDepuis la cible) ; −1
// sans elle. Lue par avancerDeplacements, et par le chemin que la trame en écrit (décision 186 b).
function pasOrdonne(monde, X, c) {
  const dist = X.dist, gen = X.gen, g = X.g, voisin = monde.voisin;
  for (let d = 0; d < 8; d++) { const v = c + voisin[d]; if (gen[v] === g && dist[v] === dist[c] - 1 && ouverte(monde, c, d)) return v; }
  return -1;
}
/**
 * (Décision 186 b) Le chemin d'un déplacement ordonné, de la cellule `c` d'`org` à `t`, écrit dans `pas` comme celui de cheminDuCoeur, par les fonctions
 * mêmes d'avancerDeplacements : son premier pas est celui que la règle fera si le corps ne change pas d'ici là. 0 arrivé, ou sans chemin (la règle
 * arrêtera l'ordre). Rien n'y change de l'état : `monde.travail.deplacer` est un travail, refait à chaque lecture.
 */
function cheminOrdonne(monde, org, c, t, pas) {
  if (c < 0 || t < 0 || c === t) return 0;
  const X = distancesDepuis(monde, org, t), voisin = monde.voisin;
  if (X.gen[c] !== X.g) return 0;
  let n = 0;
  for (let i = c; i !== t && n < pas.length;) {
    const j = pasOrdonne(monde, X, i);
    if (j < 0) break;
    let d = 0; while (i + voisin[d] !== j) d++;
    pas[n++] = d; i = j;
  }
  return n;
}

// la cellule i est-elle fermée à un passage par le sol ? Un mur, ou une autre que l'organisme `id` a vue
function solFerme(mur, proprio, revele, id, i) { const p = proprio[i]; return (mur[i] | ((p !== 0) & (p !== id) & revele[i])) !== 0; }
// un pas de la direction d depuis i par le sol : ni la cellule, ni ses coins ne ferment
function solOuvert(monde, org, i, d) { const { mur, proprio } = monde, r = org.revele, o = org.id; return !(solFerme(mur, proprio, r, o, i + monde.voisin[d]) || solFerme(mur, proprio, r, o, i + monde.pasX[d]) || solFerme(mur, proprio, r, o, i + monde.pasY[d])); }
// distances (pas, 8 voisines) par le sol depuis la cellule `t`, jusqu'au rang de la première cellule marquée par `X` (distancesDepuis) : travail.sol. Un mur ferme, coins compris, et une autre que
// `org` a vue (revele) ; cachée, elle ne ferme rien : l'écran ne la montre pas (décision 231). Rend, parmi les cellules marquées de ce rang, la plus proche de la source de X, puis d'indice le plus
// petit ; −1 : aucun passage. `vers` (−1 sans elle) : cette cellule marquée, à tout rang ; un pas ouvert dans le corps l'est aussi par le sol, `t` la
// joint donc dès qu'il joint le cœur.
function solDepuis(monde, org, t, X, vers = -1) {
  const T = monde.travail;
  if (!T.sol || T.sol.dist.length !== monde.N) T.sol = { dist: new Int32Array(monde.N), file: new Int32Array(monde.N), gen: new Int32Array(monde.N), g: 0 };
  const S = T.sol, dist = S.dist, file = S.file, gen = S.gen, voisin = monde.voisin;
  S.g = S.g >= 0x3fffffff ? 1 : S.g + 1;
  if (S.g === 1) gen.fill(0);
  const g = S.g;
  if (solFerme(monde.mur, monde.proprio, org.revele, org.id, t)) return -1;
  let debut = 0, fin = 0, but = -1;
  gen[t] = g; dist[t] = 0; file[fin++] = t;
  while (debut < fin) {
    const i = file[debut++];
    if (but >= 0 && dist[i] > dist[but]) break;
    if (vers >= 0 ? i === vers : X.gen[i] === X.g && (but < 0 || X.dist[i] < X.dist[but] || (X.dist[i] === X.dist[but] && i < but))) but = i;
    if (but >= 0) continue;
    for (let d = 0; d < 8; d++) {
      const j = i + voisin[d];
      if (gen[j] === g || !solOuvert(monde, org, i, d)) continue;
      gen[j] = g; dist[j] = dist[i] + 1; file[fin++] = j;
    }
  }
  return but;
}
/**
 * (Décision 261 a du J3, lot T3-5) Le dernier pas : là où l'objectif est de sortir le premier cœur d'un disque (Le dédale), ce cœur envoyé dehors prend avant tout une cellule de son corps déjà dehors, la plus proche de lui
 * par ce corps (X : distancesDepuis lui), puis d'indice le plus petit ; −1 sans elle, et dans tout autre lieu. Avant, il attendait à un pas de la sortie, la cellule d'à côté n'étant pas plus près de l'endroit demandé que la sienne.
 */
function dehorsDuCorps(monde, org, c, t, X) {
  const lieu = monde.etat.lieu, o = lieu ? lieu.objectif : null; if (!o || o.type !== 'sortie') return -1;
  const H = coeurDeDepart(org), z = o.zone; if (H === null || H.cellule !== c || !horsDe(monde, t, z) || horsDe(monde, c, z)) return -1;
  const liste = org.liste, dist = X.dist; let b = -1;
  for (let a = 0; a < org.n; a++) { const i = liste[a]; if (X.gen[i] === X.g && (b < 0 || dist[i] < dist[b] || (dist[i] === dist[b] && i < b)) && horsDe(monde, i, z)) b = i; }
  return b;
}
function horsDe(monde, i, z) { const x = i % monde.L, dx = x - z.cx, dy = (i - x) / monde.L - z.cy; return dx * dx + dy * dy > z.rayon * z.rayon; }
/**
 * (Décision 230 a et b du J3, lot T3-1) Où va, dans son corps, le cœur en `c` qu'on envoie en `t` : `t` quand son corps y mène ; sinon, pour le joueur, la cellule de son corps la plus proche de `t`
 * par le sol (solDepuis), et avant elle une cellule déjà dehors (dehorsDuCorps) : le cœur y attend que le corps avance ; −1 sans passage, ou, pour une rivale, hors de son corps (la règle d'avant). Rien n'y change de l'état.
 */
export function butDuCoeur(monde, org, c, t) {
  if (c < 0) return -1;
  const X = distancesDepuis(monde, org, c);
  if (X.gen[t] === X.g && monde.proprio[t] === org.id) return t;
  return org.id === 1 ? solDepuis(monde, org, t, X, dehorsDuCorps(monde, org, c, t, X)) : -1;
}
/** Le trajet d'un cœur envoyé, laissé par tracerTrajet : `pas`, ce qu'il a à faire dans son corps ; `auDela`, ce que son corps doit encore pousser jusqu'à la cible (0 : elle y est) ; `n`, les pas
 * écrits. Repris d'un appel à l'autre. */
export const TRAJET = { pas: 0, auDela: 0, n: 0 };
/**
 * (230 a) Écrit dans `pas` (des directions de VX et VY) le trajet entier du cœur en `c` d'`org` envoyé en `t` : dans son corps jusqu'à butDuCoeur, le chemin même d'avancerDeplacements, puis par le
 * sol jusqu'à `t` ; TRAJET dit où finit l'un et commence l'autre. 0 partout sans passage. Rien n'y change de l'état.
 */
export function tracerTrajet(monde, org, c, t, pas) {
  const but = butDuCoeur(monde, org, c, t), S = monde.travail.sol, voisin = monde.voisin;
  TRAJET.pas = 0; TRAJET.auDela = 0; TRAJET.n = 0;
  if (but < 0) return TRAJET;
  let n = cheminOrdonne(monde, org, c, but, pas);
  TRAJET.pas = but === c ? 0 : monde.travail.deplacer.dist[c];
  if (but !== t) {
    TRAJET.auDela = S.dist[but];
    for (let i = but; n === TRAJET.pas + S.dist[but] - S.dist[i] && i !== t && n < pas.length;) {
      let d = 0; while (d < 8 && !(S.gen[i + voisin[d]] === S.g && S.dist[i + voisin[d]] === S.dist[i] - 1 && solOuvert(monde, org, i, d))) d++;
      if (d === 8) break;
      pas[n++] = d; i += voisin[d];
    }
  }
  TRAJET.n = n;
  return TRAJET;
}
/** (230 a) L'ordre en cours du cœur H attend-il son corps ? Il est à la cellule la plus proche de sa cible, et sa cible est plus loin. */
export function coeurAttend(monde, org, H) { const t = H.deplacement.y * monde.L + H.deplacement.x; return H.deplacement.actif !== 0 && H.cellule !== t && butDuCoeur(monde, org, H.cellule, t) === H.cellule; }

/** Le nombre de pas dans le corps de org de la cellule a à la cellule b (8 voisines, pas ouverts) ; −1 hors de son corps. */
export function distanceDansCorps(monde, org, a, b) {
  const X = distancesDepuis(monde, org, a);
  return b >= 0 && X.gen[b] === X.g ? X.dist[b] : -1;
}

/**
 * (décision 164 g du J3) La faim du cœur H d'`org` à la fin de ce tic : celle que migrerCoeurs, juste après les pas ordonnés, comptera à la
 * fin d'un pouls ; sinon celle qu'il a. Pur.
 */
function faimDuTic(monde, org, H) {
  const P = org.P, per = P.periodePouls | 0;
  return monde.tic % per !== per - 1 ? H.faim : monde.phi[0][H.cellule] - P.phiCoeur[0] < P.faimCoeur ? H.faim + 1 : 0;
}

/**
 * (décision 164 g du J3) Les pas ordonnés du cœur H d'`org` sont-ils gratuits ? Le cœur du joueur, tant qu'il a faim : 3 pouls, la condition même de la
 * marche de faim, qu'il la fasse encore (Le dédale, Carmin) ou non (décision 191 a ; avant, là où il reste en place, `coeurFixe`, l'affamé payait aussi) ;
 * et jusqu'au bout d'un ordre donné quand il avait faim (décision 197 a : un ordre garde le prix annoncé ; avant, le prix revenait avec le sucre).
 * Lue par avancerDeplacements et par l'aperçu (fantome.js). Pur.
 */
export function pasGratuit(monde, org, H) {
  if (coeurCourt(monde, org)) return !(H.tresor[0] >= PRIX_PAS_COEUR) || affamePresse(monde, org, H);
  return H.deplacement.actif === ORDRE_GRATUIT || coeurAffame(monde, org, H);
}
/**
 * (Décision 230 c, lot T3-1) Le cœur ordonné d'`org` court-il tant qu'il a de quoi payer ? Le joueur d'un lieu qui donne `coeurCourt` 1 (lieux/charger.js ; Le dédale) : à PRIX_PAS_COEUR S au Trésor ou
 * plus, un pas par seconde, payé, faim ou non ; en dessous, gratuit et au rythme de la marche de faim, sans attendre. Absente, la règle d'avant : l'affamé va gratuit et lent, même Trésor plein.
 */
export function coeurCourt(monde, org) { return org.id === 1 && monde.etatJ2.lieu.coeurCourt === 1; }
// (décision 165 e) affamé et pressé, il court sans payer, là aussi
function affamePresse(monde, org, H) { return coeurAffame(monde, org, H) && coeurPresse(monde, org, org.etat.coeurs.indexOf(H)); }
/** Le cœur du joueur a-t-il faim, au sens de la marche de faim (3 pouls) ? Ce que demande un ordre pour être gratuit jusqu'au bout (deplacerCoeur, commandes.js). */
export function coeurAffame(monde, org, H) { return org.id === 1 && faimDuTic(monde, org, H) >= 3; }
/** (décision 197 a) `deplacement.actif` d'un ordre donné au cœur affamé du joueur : ses pas ne coûtent rien jusqu'à sa cible ; 1 : un ordre dont les pas se paient, 0 : aucun. */
export const ORDRE_GRATUIT = 2;

/**
 * (décision 165 e du J3) Une rivale presse-t-elle le cœur de rang `h` d'`org` ? Sa ligne de merci le dit : comptée dès le premier pas de contact où elle
 * le presse, libérée ou marquée `redescend` au premier sans pression (décision 210-1 ; evaluerMercis, traiter.js) ; ou le sort qu'elle annonce à cet organisme : Dévorer prend tous ses cœurs
 * (télégraphe, rivales/rivale.js). La trame publie l'une au sixième pas (champ 28), l'autre dès l'annonce (champ 24). Pur.
 */
export function coeurPresse(monde, org, h) {
  const M = monde.etatJ2.mercis, O = monde.organismes, id = org.id;
  for (let a = 0; a < M.length; a++) if (M[a].org === id && M[a].coeur === h && M[a].attaquant !== id && (M[a].redescend === 0 || M[a].fin >= 0)) return true;
  for (let o = 1; o < O.length; o++) {
    if (o === id) continue;
    const t = O[o].etatJ2.telegraphes;
    for (let a = 0; a < t.length; a++) if (t[a].genre === GENRES_INTENTION.sort && t[a].cible === id) return true;
  }
  return false;
}

/**
 * (décision 165 e du J3) Les tics entre deux pas ordonnés du cœur de rang `h` d'`org` : TICS_PAS, le rythme de J3-83 ; tant qu'il a faim, celui de la
 * marche de faim (pasFaim), sauf quand une rivale le presse : affamé, il marche ; affamé et pressé, il court. Lue par avancerDeplacements et par
 * l'aperçu (fantome.js). Pur.
 */
export function rythmePas(monde, org, h) {
  if (coeurCourt(monde, org)) { const H = org.etat.coeurs[h]; return H.tresor[0] >= PRIX_PAS_COEUR || affamePresse(monde, org, H) ? TICS_PAS : org.P.pasFaim | 0; }
  return coeurAffame(monde, org, org.etat.coeurs[h]) && !coeurPresse(monde, org, h) ? org.P.pasFaim | 0 : TICS_PAS;
}

// (230 b) la fin d'un ordre du joueur, dite : il est arrivé, ou plus aucun passage n'y mène
function finirOrdre(monde, id, h, cellule, type) { if (id === 1) publier(monde, type, { org: id, coeur: h, cellule }); }

/**
 * Étape des cœurs, tic ≡ 9 (mod 10), avant la migration de faim (J3-83) : chaque cœur dont le deplacerCoeur est actif
 * fait un pas vers sa cible, le long d'un plus court chemin dans son corps (la voisine la plus proche de la cible, la
 * première dans l'ordre des voisines), s'il a PRIX_PAS_COEUR S au trésor : ils sont brûlés (Pertes de l'organisme), et
 * coeurDeplace { cause: 'commande' } est publié. Sous 2 S, ou si la case suivante porte un autre cœur, le pas attend.
 * (décision 164 g du J3) Tant que ses pas sont gratuits (pasGratuit), il ne paie rien, trésor vide ou non, et va au rythme de sa marche de
 * faim : un pas aux tics ≡ pasFaim − 1 seulement ; (décision 165 e) un par seconde tant qu'une rivale le presse (rythmePas). Rassasié, le pas par
 * seconde revient, et le prix aussi, sauf si l'ordre a été donné affamé (décision 197 a). La faim lue est celle de la cellule qu'il quitte ; la marche de faim la compte ensuite sur celle où il arrive.
 * (Décision 230 c) Sous `coeurCourt`, il paie et court tant que son Trésor a 2 S, et va gratuit et lent en dessous (coeurCourt).
 * La cible atteinte : le déplacement finit (au passage suivant pour un pas gratuit : la marche de faim n'en ajoute pas un second au même tic), et coeurArrive est publié.
 * (Décision 230 b, lot T3-1) La cible sortie du corps du joueur ou coupée de lui : l'ordre reste, et le cœur va à la cellule de son corps la plus proche d'elle, où il attend
 * (butDuCoeur). Plus aucun passage : l'ordre finit, et coeurArrete est publié. Avant : l'ordre tombait sans un mot. Un cœur ne change jamais de corps.
 */
export function avancerDeplacements(monde) {
  const orgs = monde.organismes, L = monde.L, tissu = monde.tissu;
  for (let id = 1; id < orgs.length; id++) {
    const org = orgs[id], cs = org.etat.coeurs;
    for (let h = 0; h < cs.length; h++) {
      const H = cs[h], D = H.deplacement;
      if (D.actif === 0) continue;
      const t = D.y * L + D.x, c = H.cellule;
      if (c === t || c < 0) { D.actif = 0; if (c === t) finirOrdre(monde, id, h, t, 'coeurArrive'); continue; }
      const but = butDuCoeur(monde, org, c, t);
      if (but < 0) { D.actif = 0; finirOrdre(monde, id, h, t, 'coeurArrete'); continue; }
      if (but === c) continue;   // il attend que son corps avance
      const X = distancesDepuis(monde, org, but);
      const gratuit = pasGratuit(monde, org, H), rythme = rythmePas(monde, org, h);
      if (monde.tic % rythme !== rythme - 1 || (!gratuit && !(H.tresor[0] >= PRIX_PAS_COEUR))) continue;
      const j = pasOrdonne(monde, X, c);
      if (j < 0) continue;
      let occupe = false;
      for (let q = 0; q < cs.length; q++) if (q !== h && cs[q].cellule === j) occupe = true;
      if (occupe) continue;
      if (!gratuit) { H.tresor[0] -= PRIX_PAS_COEUR; monde.brule[0] += PRIX_PAS_COEUR; org.etat.cumul.pertes[0] += PRIX_PAS_COEUR; org.etatJ2.comptes[CG_COEUR] += PRIX_PAS_COEUR; }
      tissu[c] = 0; tissu[j] = 1; H.cellule = j;
      publier(monde, 'coeurDeplace', { org: id, coeur: h, vers: j, cause: 'commande' });
      if (j === t && !gratuit) { D.actif = 0; finirOrdre(monde, id, h, t, 'coeurArrive'); }
    }
  }
}
