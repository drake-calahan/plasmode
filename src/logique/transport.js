// PLASMODE v2 — le transport des nutriments dans les veines, et les bilans locaux qui en découlent.
//
// Pour chaque organisme et chaque nutriment k, un pas implicite en phi (concentration du stock mobile) :
//   C·(φ' − φ)/dt = − Σ_voisines g·(φ'_i − φ'_j)          flux dans les arêtes, g = D / longueur
//                   − (d0 + dT)·φ'/(K½ + φ)               entretien (brûle) et épaississement (vers le chantier)
//                   − aG·(φ' − pr)                         appétit d'une pointe servie (vers le chantier)
//                   − kr·(φ' − ψ) + (1 − coût)·J           échange avec la réserve locale, systole de la pompe
//                   − hK·(φ' − phiCoeur)                   prélèvement d'un cœur (vers son trésor), sur sa cellule
// C = capacite·m + capaciteVeine·vol. Le système (diagonale + laplacien pondéré, symétrique défini positif) est
// résolu par gradient conjugué préconditionné par un Cholesky incomplet sans remplissage, sur la diagonale (DIC), les
// cellules prises dans l'ordre de la maille (paramètre preconditionneur ; 0 : Jacobi, 3 à 4 fois plus d'itérations
// pour le même critère d'arrêt). Départ extrapolé (departExtrapole) : les concentrations du tic
// plus la variation de la solution d'un tic à l'autre (champs `solution` et `variation`, déclarés : un instantané
// restauré repart du même point). Une cellule qui n'avait pas de solution au tic précédent part de sa concentration.
//
// Termes bornés : un terme dont l'activité se décide au début du tic (puits du cœur, appétit d'une pointe) ou qui puise
// dans un compte (chantier, réserve) deviendrait une source si la solution passait sous sa cible : le cœur ne rend
// jamais, un chantier ou une réserve rendent au plus ce qu'ils contiennent. Un tel terme est remplacé par ce que son
// compte peut donner et le système résolu de nouveau (retenir) : les transferts sont ceux que la solution a supposés.
//
// Mise à jour : des concentrations φ' on tire chaque transfert local (entretien, appétits, échange avec la réserve,
// pompe, prélèvement du cœur, absorption du sol), chacun retiré d'un compte et ajouté à un autre ; un transfert qui sort
// d'une réserve ou d'un chantier est borné par leur contenu, et le total des sorties d'un organisme par ce qu'il
// contient (sinon elles sont réduites ensemble, au prorata : theta, org.etat.reduction ; seulement si le solveur n'a pas
// convergé). Le contenu mobile de chaque cellule devient C·φ' (concentration négative mise à zéro), puis une seule
// correction par corps (composante du tic) et par nutriment, au prorata du contenu, rend exact le total attendu Ma (contenu d'avant, moins
// les sorties, plus les entrées) ; enfin le périssable. Rien n'est compté comme un brûlé négatif, sauf si Ma < 0 (un état
// au stock mobile déjà négatif : stocks mis à zéro, Ma au brûlé et à l'écart, debordement publié) : le transport ne crée
// pas de matière (tests/sorties.test.mjs). Identité, à chaque tic : E = Ma − Σσ = dt·Σr + R (résidu vrai du solveur, et
// R = Σ (terme·dt − transfert compté) + Σ C·min(φ* ; 0), que l'écart du bilan cumule) : tests/lignes.test.mjs. Une résolution inachevée ne peut pas diverger : rendre le
// résidu à chaque cellule (φ + r·dt/C, ce que fait le prototype, et la forme de flux arête par arête, qui lui est
// équivalente) amplifie l'erreur d'un facteur de l'ordre de dt·g/C, des centaines sur une grosse veine
// (tests/plafond.test.mjs).
// Le débit des arêtes, qui fait grossir les veines, se tire des concentrations de fin de transport (T.phiFin : voir
// veines.js).
//
// Construction (loi du minimum) : chaque cellule a un chantier par nutriment. Son appétit pour k (épaississement,
// pointe) s'éteint quand le chantier couvre le besoin du prochain travail : épaissir jusqu'à la biomasse visée, plus,
// pour une pointe, le prix d'une cellule neuve. L'épaississement avance de min_k(chantier[k] / composition[k]),
// borné par la vitesse du tissu, et prélève composition[k]·Δm dans chaque chantier ; le reste attend le bourgeon
// (croissance.js). Ce qui dépasse le besoin (chantier devenu inutile) retourne au stock mobile.

import { ordre, publier, rangerAnnonces, travailGarde } from './monde.js';
import { verserBrule } from './corps.js';
import { verserFlocons } from './comptes.js';
import { perirHorsTissu } from './perir.js';
import { plafonnerRetenue, finirRetenue, debuterRetenue } from './retenue.js';
import { blocDe, nombreBlocsAxe } from './pointes.js';
import { REGLAGE_CONTACT } from './contact.js';
import { crediterTresor, lobeGras, evaluerRepu, plafondCoeur, COEUR_DETRESSE, COEUR_SORTIE } from './coeur.js';
import { coeurPousse } from './poussee.js';
import { SERVIES_CASES, SERVIES_TICS, SERVIES_LARGEUR, TYPE_TENIR } from './intention.js';
import { modeJeu, estNeutre } from './appels.js';
import { PC, PC_TAILLE, SAUVAGE } from './evolution/alleles.js';
import { zoneGel } from './evolution/regles-propres.js';
import { COMPOSITIONS, ENTRETIEN_TYPE, REGLAGES } from './parametres.js';
import { perteComposee, perteNeutre } from './tissu.js';
import { preparerPhage, cumulerFlux, propagerPhage } from './rivales/phage.js';

// les types de tissu (J3-02 ; parametres.js) : l'entretien propre de chaque type, ET[type][k], et son surcoût de
// composition sur l'ordinaire, SC[type][k] = COMPOSITIONS[type][k] − COMPOSITIONS[0][k] (tissu.js, compType)
const ET = ENTRETIEN_TYPE;
// (décision 259) la Garde Forte (parametres.js) : à elle, un Tenir et le cœur partagent
const GARDE_FORTE = REGLAGES.garde[0];
const SC = Object.freeze(COMPOSITIONS.map(c => Object.freeze(c.map((v, k) => v - COMPOSITIONS[0][k]))));
// le grenier (J3-04, partie 1 § 2.4) double la capacité de réserve Rc de sa cellule (et le Lobe gras la double aussi :
// Choix, les deux facteurs se multiplient)
const GRENIER = 5;

/**
 * La capacité de réserve Rc du nutriment k dans la cellule vivante i hors du transport : capaciteReserve[k]·m, doublée
 * pour un grenier (J3-04). (Pendant le transport, le Lobe gras la double encore : transporter la calcule de même avec sa
 * marque du Lobe, qui n'existe que dans l'étape.) 0 pour une cellule morte.
 */
export function capaciteReserve(monde, k, i) {
  const id = monde.proprio[i]; if (id === 0) return 0;
  return (monde.typeTissu[i] === GRENIER ? 2 : 1) * monde.organismes[id].P.capaciteReserve[k] * monde.m[i];
}

/**
 * Le manque en nutriment k d'un changement de type demandé (J3-03 ; cahier du jalon 3, partie 1 § 2.3) : max(0 ; mt'[k] −
 * mt[k]) = max(0 ; SC[cible][k]·m − mtEcart[k]), car mt = composition·m + mtEcart et mt' = (composition + SC[cible])·m.
 * 0 sans demande (255), pour une demande déjà servie (cible = type), vers un kyste (il ne paie ni ne rend) ou un type
 * inconnu. Le même calcul que changerTypes (tissu.js), qui paie.
 */
function manqueType(tc, ty, k, mi, e) {
  const d = tc !== 255 && tc !== ty && tc !== 4 && tc < SC.length ? (k < 3 ? SC[tc][k] : 0) * mi - e : 0;
  return d > 0 ? d : 0;
}

/**
 * Interrupteurs d'essai des tests (des mutations qui doivent faire échouer leur test ; 0 en jeu) : psiLobe, ψ = res/(capR·m)
 * dans le Lobe gras, au lieu de res/Rc avec Rc doublée (J1-27) ; creditDouble, l'épaississement crédité deux fois au
 * chantier ; debitOublie, l'absorption n'est pas retirée du sol ; phiEtoileDenominateur, s = φ*⁺/(K½ + φ*⁺) au lieu de
 * φ*⁺/(K½ + φ) (tests/lignes.test.mjs, cahier du jalon 1, § 7.3, tâche 8).
 */
export const MUTATIONS = { psiLobe: 0, creditDouble: 0, debitOublie: 0, phiEtoileDenominateur: 0 };

/** Nombre de blocs du pavage de taille `taille` (pointes.js, blocDe : numéros dans [0, nb_x·nb_y)). */
function nombreBlocs(monde, taille) { return nombreBlocsAxe(monde.L, taille) * nombreBlocsAxe(monde.H, taille); }

/** Tableaux de travail du transport (remplis puis lus dans le même tic). */
export function installerTransport(monde) {
  const N = monde.N, T = monde.travail, f = () => new Float64Array(N);
  // système local d'un organisme : indices 0..n-1 dans l'ordre de org.liste
  for (const nom of ['x', 'x0', 'b', 'dg', 'sg', 'di', 'rD', 'r', 'z', 'p', 'q', 'S', 'C', 'iK', 'd0', 'dT', 'aGk', 'kr', 'psi', 'J', 'w', 'fm', 'aG', 'pr', 'sigma', 'qP', 'qR']) T[nom] = f();
  T.vide = new Uint8Array(N);   // termes bornés retenus de chaque cellule (retenir) : 1 chantier, 2 réserve, 4 cœur, 8 contact
  // phiCoeur et dt du nutriment en cours, que lit retenir (un nombre à virgule passé en argument à une fonction que
  // l'optimiseur n'incorpore pas serait mis en boîte : une allocation par appel) ; puits d'un cœur de chaque cellule (hK :
  // 0 hors d'un cœur) et prélèvement du tic (qC)
  T.bornes = new Float64Array(2); T.hK = new Float64Array(N); T.qC = new Float64Array(N);
  // le versement de la Poussée du tic (poussee.js) : indice local de la cellule du cœur (−1 : aucun) et quantité
  T.verse = new Float64Array(2);
  // 1 pendant le transport d'un monde qui a un Phage (rivales/phage.js, lot R4) : les flux des systèmes sont cumulés
  T.phageActif = 0;
  // les cœurs de l'organisme (au plus quatre), indexés par rang + 1 (l'indice 0 : pas de cœur) : rang + 1 de chaque
  // cellule (coeurDe) ; onde sur la phase du cœur, puits du nutriment en cours, repu, retenue du Lobe, prélèvement du tic
  T.coeurDe = new Uint8Array(N); T.ondeH = new Float64Array(5); T.hKH = new Float64Array(5); T.repuH = new Int32Array(5);
  T.retientH = new Int32Array(5); T.upH = new Float64Array(5);
  // points d'appel du J2 (appels.js ; cahier du jalon 2, § 3.11) : le contexte du système en cours, que lisent
  // demandeContact et versementPoussee (organisme, nutriment, taille : diag et rhs sont dans l'ordre de org.liste) ; la
  // région du solveur (bordFige : masque Uint8 × N, null aucune) que pose copierDans dans une jumelle
  T.systeme = { o: 0, k: 0, n: 0 };
  T.bordFige = monde.appels === null ? null : monde.appels.bordFige;
  // cœur en détresse (corps de moins de COEUR_DETRESSE cellules), par rang : étiquette du corps de sa cellule, sa taille,
  // détresse (lue aussi par evaluerRepu, au même tic)
  T.labH = new Int32Array(4); T.tailleH = new Int32Array(4); T.detresseH = new Int32Array(4);
  // les corps du tic (correction par corps, cahier du jalon 2, § 3.10.11) : racine de la composante de chaque indice local
  // dans le graphe des arêtes du transport, et, par racine, le total attendu, le contenu provisoire, le contenu d'avant
  // plus les entrées, les sorties et le facteur de correction (calculés à chaque tic, rien n'est gardé d'un tic à l'autre)
  T.racine = new Int32Array(N); T.corpsAttendu = f(); T.corpsProvisoire = f(); T.corpsBase = f(); T.corpsSorties = f(); T.corpsFacteur = f(); T.corpsCapacite = f(); T.corpsTheta = f();
  T.ea = new Int32Array(4 * N); T.eb = new Int32Array(4 * N); T.eg = new Float64Array(4 * N); T.n = 0; T.nE = 0;
  // cellules de l'organisme dans l'ordre de la maille (tri par comptage : par colonne, puis par ligne)
  T.tri = new Int32Array(N); T.triX = new Int32Array(N); T.compteX = new Int32Array(monde.L + 1); T.compteY = new Int32Array(monde.H + 1);
  // par cellule de la maille, lus par les étapes suivantes du même tic
  // (absorbe : la part de l'absorption dans l'usage de chaque cellule au tic, Σk poidsFlux[k]·absorbé[k]/dt, que le grenier
  // retire de l'usage qu'il lit : décision 73 e du J3, tissu.js)
  for (const nom of ['usageAvant', 'volA', 'absorbe']) T[nom] = f();
  T.sK = Array.from({ length: monde.K }, f);               // satisfaction de chaque nutriment au dernier transport
  // (lue au tic suivant par le contact, contact.js, et la demande de contact : de l'état, gardé par la sauvegarde ;
  // décision 91 a du cahier du jalon 2)
  travailGarde(monde, 'sK');
  T.phiFin = Array.from({ length: monde.K }, f);           // concentration de fin de transport (les veines en tirent le débit)
  // élection des exploratrices : meilleure note de chaque bloc (indices de bloc < N), candidates
  T.blocNote = new Float64Array(N).fill(-1e9); T.blocElu = new Int32Array(N).fill(-1);
  T.candidates = new Int32Array(N); T.candBloc = new Int32Array(N); T.phiEpingle = new Float64Array(SERVIES_LARGEUR);
  // le jeu de paramètres de l'organisme ou d'une cellule (cahier du jalon 2, § 0.9, décision 45 ; appels.js, modeJeu) et,
  // pendant une onde d'expression, par indice local : coût d'exploration, richesse des détritus et facteur des flocons
  // frais (Éclaireuse, Charognard) du jeu de chaque cellule
  T.jeuTransport = new Float64Array(PC_TAILLE);
  T.jxExplo = f(); T.jxDetritus = f(); T.jxFlocon = f();
  // identité du transport du dernier tic, par organisme (indice org.id) et par nutriment, 8 nombres : E = Ma − Σσ, dt·Σr,
  // R, la borne dt·√(Σ A_ii)·√(rᵀD⁻¹r), Ma, Σσ, le contenu mobile d'avant Σ C·φ, et le cas de la correction (0 : Σσ > 0,
  // 1 : Σσ = 0, 2 : Ma < 0) ; place pour 8 organismes (agrandie au besoin)
  T.identite = new Float64Array(8 * monde.K * 8);
}

/**
 * Gradient conjugué préconditionné pour (diag(dg) + L)·x = b, où L est le laplacien des arêtes (ea, eb, eg) :
 * (L·x)_a = Σ_arêtes a–b eg·(x_a − x_b). `sg[a]` : somme des conductances des arêtes de a. Départ : x tel quel.
 * Préconditionneur (`reglage.preconditionneur`) : 1, Cholesky incomplet sans remplissage, sur la diagonale (DIC :
 * factoriser, balayer), qui suppose chaque arête ea → eb orientée dans le sens d'un ordre d'élimination des cellules et
 * les arêtes rangées dans l'ordre de leur cellule de départ (le transport prend l'ordre de la maille) ; 0, Jacobi.
 * Arrêt quand le résidu rᵀD⁻¹r (D : diagonale de la matrice, quel que soit le préconditionneur, pour que la tolérance
 * dise la même chose) passe sous tol² fois celui de `ref` (pour le transport : les concentrations d'avant le pas, dont
 * le résidu est ce qui change en un tic ; rapporté à b, dominé par C/dt·φ, un résidu relatif de 1e-3 laissait une bonne
 * part de ce changement), plancher compris : tol²·1e-12·bᵀD⁻¹b (quand plus rien ne change).
 * Sans `ref`, la référence est 0 (résidu rapporté à b). `reglage` : { tolerance, iterationsMax, preconditionneur } (les
 * paramètres de l'organisme : un objet, pour qu'aucun nombre à virgule ne soit mis en boîte à chaque appel). Rend le
 * nombre d'itérations.
 * Par itération : (cellules) nouvelle direction p et partie diagonale de q = A·p ; (arêtes) partie laplacienne de q,
 * avec pᵀA·p = Σ dg·p² + Σ_arêtes eg·(p_u − p_v)² ; (cellules) x, résidu, z = M⁻¹·r pour Jacobi ou sa partie
 * diagonale pour le DIC ; pour le DIC, (arêtes) descente puis remontée, et (cellules) rᵀz.
 */
export function gradientConjugue(s, n, ne, reglage, ref = null) {
  const { x, b, dg, sg, di, rD, r, z, p, q, ea, eb, eg } = s, tol = reglage.tolerance, maxIt = reglage.iterationsMax;
  const ic = reglage.preconditionneur === 1, M = ic ? rD : di;
  for (let a = 0; a < n; a++) { di[a] = 1 / (dg[a] + sg[a]); q[a] = dg[a] * x[a]; }
  if (ic) factoriser(s, n, ne);
  for (let e = 0; e < ne; e++) { const u = ea[e], v = eb[e], f = eg[e] * (x[u] - x[v]); q[u] += f; q[v] -= f; }
  let rr = 0, rz = 0, bb = 0;
  for (let a = 0; a < n; a++) {
    const ia = di[a], ra = b[a] - q[a]; r[a] = ra; const za = ra * M[a]; z[a] = za; rr += ra * ra * ia; rz += ra * za; bb += b[a] * b[a] * ia;
  }
  if (ic) { balayer(s, ne); rz = 0; for (let a = 0; a < n; a++) rz += r[a] * z[a]; }
  for (let a = 0; a < n; a++) p[a] = z[a];
  let rrRef = bb;
  if (ref === x) rrRef = rr;
  else if (ref) {
    // résidu de la référence, calculé dans q (A·ref), libre jusqu'à la première itération
    for (let a = 0; a < n; a++) q[a] = dg[a] * ref[a];
    for (let e = 0; e < ne; e++) { const u = ea[e], v = eb[e], f = eg[e] * (ref[u] - ref[v]); q[u] += f; q[v] -= f; }
    rrRef = 0;
    for (let a = 0; a < n; a++) { const ra = b[a] - q[a]; rrRef += ra * ra * di[a]; }
  }
  const arret = tol * tol * (rrRef + 1e-12 * bb) + 1e-30;
  let it = 0, be = 0;
  while (it < maxIt && rr > arret) {
    let pq = 0;
    for (let a = 0; a < n; a++) { const pa = z[a] + be * p[a]; p[a] = pa; const v = dg[a] * pa; q[a] = v; pq += v * pa; }
    for (let e = 0; e < ne; e++) { const u = ea[e], v = eb[e], dp = p[u] - p[v], f = eg[e] * dp; q[u] += f; q[v] -= f; pq += f * dp; }
    const al = rz / pq;
    let rz2 = 0; rr = 0;
    for (let a = 0; a < n; a++) {
      x[a] += al * p[a]; const ra = r[a] - al * q[a]; r[a] = ra; const za = ra * M[a]; z[a] = za; rr += ra * ra * di[a]; rz2 += ra * za;
    }
    if (ic) { balayer(s, ne); rz2 = 0; for (let a = 0; a < n; a++) rz2 += r[a] * z[a]; }
    be = rz2 / rz; rz = rz2;
    it++;
  }
  return it;
}

/**
 * DIC : M = (Δ + Lᵢ)·Δ⁻¹·(Δ + Lᵢᵀ), Lᵢ la partie de la matrice sous la diagonale dans l'ordre d'élimination, Δ diagonale
 * telle que M et la matrice aient la même diagonale : δ_v = A_vv − Σ_{arêtes u → v} g²/δ_u. Pour cette matrice (M-matrice
 * à diagonale strictement dominante), δ_v ≥ dg_v + Σ des conductances vers les cellules suivantes > 0 : la factorisation
 * existe toujours. Rend rD = 1/δ. Les arêtes sont rangées dans l'ordre de leur cellule de départ : δ_u est complet quand
 * on lit l'arête u → v.
 */
function factoriser(s, n, ne) {
  const { dg, sg, rD, ea, eb, eg } = s;
  for (let a = 0; a < n; a++) rD[a] = dg[a] + sg[a];
  for (let e = 0; e < ne; e++) { const g = eg[e]; rD[eb[e]] -= g * g / rD[ea[e]]; }
  for (let a = 0; a < n; a++) rD[a] = 1 / rD[a];
}

/** z ← M⁻¹·r, z valant déjà Δ⁻¹·r : descente (Δ + Lᵢ), puis remontée (Δ + Lᵢᵀ), arête par arête. */
function balayer(s, ne) {
  const { rD, z, ea, eb, eg } = s;
  for (let e = 0; e < ne; e++) { const v = eb[e]; z[v] += rD[v] * eg[e] * z[ea[e]]; }
  for (let e = ne - 1; e >= 0; e--) { const u = ea[e]; z[u] += rD[u] * eg[e] * z[eb[e]]; }
}

// résolutions supplémentaires au plus, quand des termes bornés sont retenus (retenir) ; chaque terme retenu abaisse la
// solution, si bien qu'il le reste : il en faut une, rarement deux. Au-delà, les bornes des transferts et la réduction
// des sorties au prorata (theta) gardent la matière exacte et rien ne se crée.
const PASSES_BORNES = 4;

/**
 * Termes bornés du transport, après une résolution : repère chaque cellule dont un terme « rendrait » au stock mobile
 * plus que son compte ne contient, et le remplace par ce que le compte peut donner, dans la matrice et le second membre
 * (dg, b) :
 * - un cœur (puits vers phiCoeur sur sa cellule, actif selon la concentration du début du tic) ne rend jamais : si la
 *   solution passe sous phiCoeur, son puits est retiré pour ce tic ;
 * - l'appétit d'une pointe vers son seuil fait rendre le chantier sous ce seuil, au plus ce qu'il contient avec
 *   l'épaississement du tic : au-delà, le chantier rend tout (l'épaississement, qui y entre et en ressort, s'annule) ;
 * - l'échange avec la réserve la fait rendre sous son niveau, au plus ce qu'elle contient moins ce qu'en tire la
 *   pompe : au-delà, elle rend tout.
 * Une cellule retenue le reste jusqu'à la fin du tic (vide[a] : 1 chantier, 2 réserve, 4 cœur). Chaque terme remplacé
 * était une source plus forte que ce qui la remplace : la solution suivante est plus basse partout, et une borne atteinte
 * le reste. Rend le nombre de termes retenus. (Tout est calculé pour chaque cellule, hors des conditions : un cas rare
 * ne désoptimise pas la fonction.)
 */
function retenir(T, n, liste, chan, prov) {
  const { x, dg, b, aGk, pr, dT, iK, kr, psi, J, vide, bornes, hK } = T, phiC = bornes[0], dt = bornes[1];
  const gC = T.gC, phiM = T.phiM;
  const iDt = 1 / dt;
  let nouveaux = 0;
  for (let a = 0; a < n; a++) {
    const i = liste[a], phn = x[a], phr = phn > 0 ? phn : 0, marque = vide[a], ag = aGk[a], dTi = dT[a] * iK[a], agT = ag + dTi;
    // un cœur
    const hKa = hK[a], coeur = (hKa > 0) & (phr < phiC) & ((marque & 4) === 0);
    // le chantier
    const ch = chan[i], pointe = ag * (phr - pr[a]) * dt, rendC = ch * iDt - ag * pr[a];
    const chantier = (ag > 0) & (pointe < -(ch + dTi * phr * dt)) & ((marque & 1) === 0);
    // la réserve
    const pv = prov[i], pvp = pv > 0 ? pv : 0, Jd0 = J[a] * dt, dispo = pvp - (Jd0 < pvp ? Jd0 : pvp);
    const kra = kr[a], ech = kra * (phr - psi[a]) * dt, rendR = dispo * iDt - kra * psi[a];
    const reserve = (ech < -dispo) & ((marque & 2) === 0);
    // le puits du contact (contact.js) : sous φM, il rendrait (γ·(φM − φ*)) ce que la consommation κ = γ·max(0 ; φ* − φM)
    // ne compte pas ; il est retiré pour ce tic
    const g = gC[a], contact = (g > 0) & (phn < phiM) & ((marque & 8) === 0);
    dg[a] -= coeur * hKa + chantier * agT + reserve * kra + contact * g;
    b[a] += chantier * rendC + reserve * rendR - coeur * hKa * phiC - contact * g * phiM;
    vide[a] = marque | chantier | (reserve << 1) | (coeur << 2) | (contact << 3);
    nouveaux += coeur + chantier + reserve + contact;
  }
  return nouveaux;
}

/**
 * Étape du tic : transport de chaque nutriment et bilans locaux, organisme par organisme. Ce que chacun a brûlé est versé
 * au compte du monde par numéro croissant, et ses annonces sont rangées de même : l'ordre de service ne change aucun
 * résultat (cahier du jalon 1, § 7.4, tâche 6).
 */
export function transporter(monde) {
  const orgs = ordre(monde), e0 = monde.evenements.length;
  // le Phage (J3-22, lot R4 ; rivales/phage.js) : σ du début du tic et flux remis à 0, seulement dans un lieu qui en a un
  const phage = preparerPhage(monde);
  monde.travail.phageActif = phage;
  debuterRetenue(monde);   // (décision 145 c du J3 : les permises déjà prises au tic sur chaque colonie, à 0)
  for (let o = 0; o < orgs.length; o++) transporterOrganisme(monde, orgs[o]);
  // la propagation de l'étiquette du Phage, après le dernier k de tous les organismes, avant le périssable (partie 2 § 5.3)
  if (phage === 1) propagerPhage(monde);
  // le chantier et le trésor périssent après le transport de tous les organismes (J3-01 ; perir.js)
  perirHorsTissu(monde);
  verserBrule(monde); rangerAnnonces(monde, e0);
}

// bordFige (jumelle, partie.js copierDans) : hors de la région (masque à 0), φ est tenu à sa valeur de début de tic par un
// terme de rappel très raide (symétrique : le gradient conjugué s'applique tel quel) ; dans la région, ces cellules
// sont un bord de Dirichlet. La matière des cellules figées n'est pas comptée exactement : la jumelle sert à estimer.
const RAIDEUR_BORD = 1e9;
// la racine de l'indice local a dans la forêt rac (chemins raccourcis de moitié)
function racineDe(rac, a) {
  while (rac[a] !== a) { const p = rac[rac[a]]; rac[a] = p; a = p; }
  return a;
}

function figerBord(region, liste, n, phi, dg, b, x) {
  for (let a = 0; a < n; a++) {
    const i = liste[a]; if (region[i] !== 0) continue;
    const r = RAIDEUR_BORD * (dg[a] > 1 ? dg[a] : 1); dg[a] += r; b[a] += r * phi[i]; x[a] = phi[i];
  }
}

function transporterOrganisme(monde, org) {
  const n = org.n; if (n === 0) return;
  const T = monde.travail, P = org.P, E = org.etat, K = monde.K, dt = monde.dt, iDt = 1 / dt, tick = monde.tic, id = org.id;
  const liste = org.liste, pos = monde.pos, proprio = monde.proprio, voisin = monde.voisin, mur = monde.mur, pasX = monde.pasX, pasY = monde.pasY;
  const m = monde.m, vol = monde.vol, cible = monde.cible, front = monde.front, score = monde.score, dirige = monde.dirige;
  const elu = monde.elu, tFeu = monde.tFeu, ne_ = monde.ne, usage = monde.usage, sat = monde.sat, D = monde.D, tDelie = monde.tDelie, typeTissu = monde.typeTissu, typeCible = monde.typeCible;
  // pointes gelées du corps délié (delieGele = 1, la règle du jeu ; 0 : option des essais, arbitrage 2 du directeur sur la
  // correction 5 du lot A)
  const gele = P.delieGele === 0 ? 0 : 1;
  // (point d'appel facteurAbsorption du J2 : la lampe du laborantin coupe l'absorption, décision 88 a ; appelé seulement
  // s'il n'est pas neutre, comme facteurEntretien dans tissu.js)
  const fAbs = monde.appels === null || estNeutre(monde, 'facteurAbsorption') ? null : monde.appels.facteurAbsorption;
  // (point d'appel tauxPerte du J3 : la perte de la cellule, Citerne et antibiotique, J3-01 ; appelé seulement s'il n'est
  // pas neutre : sinon la perte de l'organisme, org.P.perte[k], pour toute cellule)
  // la Citerne active compte aussi, sans point d'appel : perteComposee de tissu.js, décision 98 j)
  const fPerte = perteNeutre(monde) ? null : perteComposee;
  const { ea, eb, eg, sg } = T, inverseLongueur = monde.inverseLongueur;
  // le facteur des Sphincters (lot E4 du J3, organes/organes.js) : g × min(fG_i, fG_j), 1 hors d'un Sphincter actif
  const fG = T.organes.facteurG, fuO = T.organes.fu, faO = T.organes.absorption;
  if (T.identite.length < (id + 1) * 8 * K) { const t = new Float64Array(2 * (id + 1) * 8 * K); t.set(T.identite); T.identite = t; }
  const identite = T.identite, ecartB = E.bilan.ecart;
  const mutCD = MUTATIONS.creditDouble | 0, mutDO = MUTATIONS.debitOublie | 0, mutPD = MUTATIONS.phiEtoileDenominateur | 0;

  // ---- 1. arêtes de l'organisme : les cellules dans l'ordre de la maille, puis les 4 arêtes que possède chaque
  // cellule (vers l'est, le sud, le sud-est et le sud-ouest : vers des cellules plus loin dans cet ordre), l'ordre
  // d'élimination du préconditionneur (gradientConjugue) ; tri par comptage, par colonne puis, stable, par ligne ----
  // (une diagonale dont une cellule de coin est un mur ou une cellule d'un autre organisme est fermée : monde.js, ouverte)
  const largeur = monde.L, hauteur = monde.H, tri = T.tri, triX = T.triX, cX = T.compteX, cY = T.compteY;
  for (let v = 0; v <= largeur; v++) cX[v] = 0;
  for (let v = 0; v <= hauteur; v++) cY[v] = 0;
  for (let a = 0; a < n; a++) { const i = liste[a], y = (i / largeur) | 0; cX[i - y * largeur + 1]++; cY[y + 1]++; sg[a] = 0; }
  for (let v = 0; v < largeur; v++) cX[v + 1] += cX[v];
  for (let v = 0; v < hauteur; v++) cY[v + 1] += cY[v];
  for (let a = 0; a < n; a++) { const i = liste[a], y = (i / largeur) | 0; triX[cX[i - y * largeur]++] = a; }
  for (let c = 0; c < n; c++) { const a = triX[c]; tri[cY[(liste[a] / largeur) | 0]++] = a; }
  let nE = 0;
  for (let c = 0; c < n; c++) {
    const a = tri[c], i = liste[a];
    for (let k = 0; k < 4; k++) {
      const j = i + voisin[2 * k], ca = i + pasX[2 * k], cb = i + pasY[2 * k], pa = proprio[ca], pb = proprio[cb];
      if ((proprio[j] !== id) | ((mur[ca] | mur[cb]) !== 0) | ((pa !== 0) & (pa !== id)) | ((pb !== 0) & (pb !== id))) continue;
      const fi = fG[i], fj = fG[j], e = 4 * i + k, g = D[e] * inverseLongueur[e] * Math.min(fi, fj), bj = pos[j];
      ea[nE] = a; eb[nE] = bj; eg[nE] = g; nE++; sg[a] += g; sg[bj] += g;
    }
  }
  T.n = n; T.nE = nE;   // (lus par les tests : taille du système du dernier organisme résolu)
  // les corps du tic : les composantes du graphe des arêtes (la règle des pas ouverts de composerCorps), vues à chaque tic,
  // après les coupes et les prélèvements de l'étape 2 et les morts du tic précédent ; racine = le plus petit indice local
  // de la composante (union par le plus petit, chemins raccourcis), puis aplatie
  const rac = T.racine;
  for (let a = 0; a < n; a++) rac[a] = a;
  for (let e = 0; e < nE; e++) {
    const ru = racineDe(rac, ea[e]), rv = racineDe(rac, eb[e]);
    rac[ru < rv ? rv : ru] = ru < rv ? ru : rv;
  }
  for (let a = 0; a < n; a++) rac[a] = racineDe(rac, a);

  // ---- 2. ce qui ne dépend pas du nutriment : onde, pointes servies, élection des exploratrices ; un corps délié (sans
  // cœur : coeur.js, composerCorps) a ses pointes gelées, ni servies, ni candidates, ni prêtes à bourgeonner (front remis à
  // 0 à chaque tic, après l'évaluation des pointes et avant la croissance) ----
  const per = P.periodePouls | 0, mP0 = P.mPompe0, iMP = 1 / (P.mPompe1 - P.mPompe0);
  const seuil0 = E.smax - (P.largeur0 + P.largeur1 * E.phiMoy), phiG = P.phiPointe, phiX = P.phiExploratrice, gG = P.gPointe, gX = P.gExploratrice;
  const taille = P.bloc | 0, wJ = P.wJeune, ageJ = P.ageJeune;
  // les paramètres exprimés (décision 45 du cahier ; appels.js, modeJeu) : mode 1, un jeu pour tout le corps (org.P porte
  // la largeur du front et le bloc ; le jeu, le coût d'exploration de l'Éclaireuse, les détritus et les flocons du
  // Charognard) ; mode 2, une onde d'expression : la largeur du front, le bloc (un pavage de taille différente prend des
  // numéros au-delà de ceux du pavage de l'organisme) et ces trois places suivent le jeu de chaque cellule
  const jeu = T.jeuTransport, mode = jeu === undefined ? 0 : modeJeu(monde, org, jeu), parCellule = mode === 2;
  const explo = mode === 1 ? jeu[PC.coutExploration] : 1, riD = mode === 1 ? jeu[PC.richesseDetritus] : 1, flF = mode === 1 ? jeu[PC.floconsFrais] : 1;
  const jxE = T.jxExplo, jxD = T.jxDetritus, jxF = T.jxFlocon, cur2 = E.curiosite === 2, nbTaille = parCellule ? nombreBlocs(monde, taille) : 0;
  const blocNote = T.blocNote, blocElu = T.blocElu, cand = T.candidates, candBloc = T.candBloc;
  const phi0 = monde.phi[0], w = T.w, fm = T.fm, aGt = T.aG, prt = T.pr, volA = T.volA, uA = T.usageAvant, absorbe = T.absorbe;
  // la zone gelée de l'Horloge interne (lot E1 du J3, partie 3 § 2.2 ; regles-propres.js) : ses pointes gelées, comme
  // celles d'un corps délié ; sans gel, un rectangle vide (calculé pour toute cellule, sans branche)
  const ZG = zoneGel(monde, org), gx0 = ZG[0], gy0 = ZG[1], gx1 = ZG[2], gy1 = ZG[3], LG = monde.L;
  let smax = -1e9, phiSomme = 0, mSomme = 0, pointes = 0, exploratrices = 0, nC = 0;
  // les pointes servies par épingle (sprint S1, docs/v2/s1/SPEC.md § 3.1, champ 50) : la case des dix tics en cours, remise
  // à 0 à son premier tic ; une pointe servie compte à l'épingle qui donne l'attrait de la voisine qu'elle vise
  // (epingleDe : rang + 1, 0 aucune). Sous le service « max », epingleDe est nul et rien n'est écrit.
  const epingleDe = org.epingleDe, servies = org.serviesEpingles, bdir = monde.bdir, caseS = (((tick / SERVIES_TICS) | 0) % SERVIES_CASES) * SERVIES_LARGEUR;
  const neuve = tick % SERVIES_TICS === 0;
  for (let r = 0; r < SERVIES_LARGEUR; r++) servies[caseS + r] = neuve ? 0 : servies[caseS + r];
  // (décision 259 du J3, lot T3-5) le seuil de φ des pointes de chaque épingle, au même rang : phiPointe ; sous Garde Forte,
  // celui du cœur pour un Tenir : les deux partagent, là où Tenir passait avant lui. Au service « max », aucune n'a de rang
  const phiE = T.phiEpingle, pins = org.etat.intentions, forte = P.phiCoeur[0] <= GARDE_FORTE;
  for (let r = 0; r < SERVIES_LARGEUR; r++) phiE[r] = forte && r > 0 && r <= pins.length && pins[r - 1].type === TYPE_TENIR ? P.phiCoeur[0] : phiG;
  for (let a = 0; a < n; a++) {
    const i = liste[a], mi = m[i], ph = phi0[i];
    // l'onde du pouls dans la cellule : la formule d'ondeCellule (pouls.js), écrite ici pour que sa valeur ne soit pas
    // mise en boîte par un appel de fonction (une allocation par cellule et par tic)
    // (les deux moitiés sont calculées pour toutes les cellules : une cellule que l'onde a manquée, rare, ne doit pas
    // emprunter un chemin que la fonction optimisée n'a jamais vu)
    const age = tick - tFeu[i], u = age - per, x = (u < 0 ? age : u) / per;
    const w1 = 16 * x * (0.5 - x), w2 = -16 * (x - 0.5) * (1 - x), wi = age < 2 * per ? (x < 0.5 ? w1 : w2) : 0;
    w[a] = wi;
    let f = 0; if (mi > mP0 && wi !== 0) { f = (mi - mP0) * iMP; if (f > 1) f = 1; } fm[a] = f;
    let aG = 0, pr = 0;
    const xg = i % LG, yg = (i / LG) | 0, dansGel = (xg >= gx0) & (xg <= gx1) & (yg >= gy0) & (yg <= gy1);
    front[i] = ((tDelie[i] >= 0) & (gele === 1)) | dansGel ? 0 : front[i];
    let seuil = seuil0, tA = taille, decal = 0;
    // (les trois places du jeu sont écrites et lues pour toute cellule, à tout mode : une lecture faite seulement au
    // premier détritus ou à la première exploratrice désoptimiserait la fonction ce jour-là)
    jxE[a] = explo; jxD[a] = riD; jxF[a] = flF;
    if (parCellule) {
      monde.appels.parametresCellule(monde, id, i, jeu);
      seuil = E.smax - (jeu[PC.largeur0] + jeu[PC.largeur1] * E.phiMoy);
      tA = jeu[PC.bloc] !== SAUVAGE[PC.bloc] ? jeu[PC.bloc] | 0 : cur2 ? 12 : 16;
      decal = tA !== taille ? nbTaille : 0;
      jxE[a] = jeu[PC.coutExploration]; jxD[a] = jeu[PC.richesseDetritus]; jxF[a] = jeu[PC.floconsFrais];
    }
    if (front[i] === 1) {
      // pointe dirigée (servie si sa note atteint le seuil), ou exploratrice candidate de son bloc (servie si elle en a
      // été l'élue au tic précédent) : les deux sont évaluées pour toute pointe, sans branche, pour qu'une partie jouée
      // des minutes sans intention puis un premier appel ne fassent pas passer la fonction optimisée par un calcul
      // jamais vu (consigne 10 c)
      const sc = score[i], d = dirige[i] !== 0, x = !d & (ph > phiX);
      const epingle = epingleDe[i + voisin[bdir[i]]], phiS = phiE[epingle];
      const servie = d & (sc >= seuil) & (ph > phiS), exploratrice = x & (elu[i] !== 0);
      smax = d & (sc > smax) ? sc : smax;
      aG = servie ? gG : exploratrice ? gX : 0; pr = servie ? phiS : exploratrice ? phiX : 0;
      pointes += servie ? 1 : 0; exploratrices += exploratrice ? 1 : 0;
      servies[caseS + epingle] += servie & (epingle !== 0);
      const age = tick - ne_[i], note = age < ageJ ? sc + wJ * (1 - age / ageJ) : sc, bloc = decal + blocDe(monde, i, tA);
      const meilleure = x & (note > blocNote[bloc]), bn = blocNote[bloc], be = blocElu[bloc];
      blocNote[bloc] = meilleure ? note : bn; blocElu[bloc] = meilleure ? i : be;
      cand[nC] = i; candBloc[nC] = bloc; nC += x ? 1 : 0;
    }
    aGt[a] = aG; prt[a] = pr;
    phiSomme += ph * mi; mSomme += mi;
    volA[i] = vol[i]; uA[i] = usage[i]; usage[i] = 0; absorbe[i] = 0;
  }
  // les élues de ce tic serviront au prochain
  for (let a = 0; a < n; a++) elu[liste[a]] = 0;
  for (let c = 0; c < nC; c++) if (blocElu[candBloc[c]] === cand[c]) elu[cand[c]] = 1;
  for (let c = 0; c < nC; c++) { blocNote[candBloc[c]] = -1e9; blocElu[candBloc[c]] = -1; }
  E.smax = smax; E.phiMoy = mSomme > 0 ? phiSomme / mSomme : 0; E.pointes = pointes; E.exploratrices = exploratrices;

  // couplage retardé de l'entretien : si plusieurs nutriments entretiennent le tissu, la consommation de chacun est
  // ramenée à la satisfaction du plus rare, lue sur l'état du début du tic
  let nEntretien = 0; for (let k = 0; k < K; k++) if (P.entretien[k] > 0 || P.entretienVeine[k] > 0) nEntretien++;
  const sigma = T.sigma;
  if (nEntretien > 1) for (let a = 0; a < n; a++) {
    const i = liste[a]; let s = 1;
    for (let k = 0; k < K; k++) { if (!(P.entretien[k] > 0 || P.entretienVeine[k] > 0)) continue; const ph = monde.phi[k][i], phr = ph > 0 ? ph : 0, sk = phr / (P.demiSaturation[k] + phr); if (sk < s) s = sk; }
    sigma[a] = s;
  }

  // ---- 3. chaque nutriment : assemblage, gradient conjugué, transferts ----
  const iTauM = 1 / P.tauTissu, iTauIn = 1 / P.tauRemplissage, iTauOut = 1 / P.tauRestitution, pompe = P.pompe, aspire = P.aspiration, gain = 1 - P.coutPompe;
  const mNeuve = P.mNeuve, absorption = P.absorption * dt;
  const extrap = P.departExtrapole === 1, L = monde.L;
  // les cœurs de l'organisme (coeur.js : coeurs[], quatre au plus ; coeurs[0], le cœur de départ), indexés par rang + 1
  // (0 : pas de cœur), marqués sur leur cellule (coeurDe). Chacun a son puits sur sa cellule ; w_c, l'onde du pouls sur
  // la cellule du cœur, est lue sur la phase du cœur (l'âge de son dernier battement : prochain − période), qui est celle
  // de sa cellule tant qu'il n'a pas changé de cellule depuis ; un cœur qui vient de passer sur une voisine garde sa phase
  // (la cellule, allumée par l'onde un tic ou deux après le battement, retarderait le puits d'autant). Un corps délié n'a
  // pas de cœur, donc pas de puits (hK = 0).
  // Dans un lieu (acte ≥ 1), chaque cœur a son Lobe gras (coeur.js, lobeGras ; une cellule à portée de deux cœurs va au
  // premier de coeurs[] : lobeMarque, rang + 1 ; monde.travail.lobeListes[rang], lobeN[rang]) : ses cellules ont une
  // réserve de capacité doublée, Rc = 2·capR·m, qui entre dans ψ = res/Rc comme dans kr ; le prélèvement qui dépasse le
  // plafond du trésor du cœur va à leurs réserves (crediterTresor). Hors d'un lieu (acte 0 : trésor sans plafond,
  // plafondCoeur), pas de Lobe gras : le cœur n'a pas de trop-plein
  const coeurs = E.coeurs, nH = coeurs.length < 4 ? coeurs.length : 4, coeurDe = T.coeurDe, ondeH = T.ondeH;
  const hKH = T.hKH, repuH = T.repuH, retientH = T.retientH, upH = T.upH, hK = T.hK, qC = T.qC;
  const lobe = T.lobeMarque, listes = T.lobeListes, lobeN = T.lobeN, tmp = T.lobeTmp, avecLobe = (monde.etat.acte | 0) >= 1 ? 1 : 0;
  for (let h = 0; h < 4; h++) lobeN[h] = 0;
  for (let h = 0; h < nH; h++) {
    const H = coeurs[h], c = H.cellule, cv = c >= 0 ? c : 0, vivant = proprio[cv] === id ? 1 : 0, r = h + 1, liste = listes[h];
    coeurDe[cv] = vivant === 1 ? r : coeurDe[cv];
    // l'onde du pouls sur la phase du cœur : la formule d'onde (pouls.js), écrite ici, ses deux moitiés calculées, pour
    // que sa valeur ne soit pas mise en boîte par un appel que le moteur n'aurait pas inliné (16 octets par tic)
    const ageH = ((tick - H.prochain) % per + per) % per, xH = ageH / per, o1 = 16 * xH * (0.5 - xH), o2 = -16 * (xH - 0.5) * (1 - xH);
    ondeH[r] = xH < 0.5 ? o1 : o2;
    const nl = lobeGras(monde, (avecLobe & vivant) === 1 ? c : -1, tmp);
    let nn = 0;
    for (let a = 0; a < nl; a++) { const j = tmp[a], libre = lobe[j] === 0 ? 1 : 0; liste[nn] = j; nn += libre; lobe[j] = libre === 1 ? r : lobe[j]; }
    lobeN[h] = nn;
  }
  hKH[0] = 0; repuH[0] = 1; retientH[0] = 0;
  // cœur en détresse (arbitrage 1 du directeur sur la correction 3 du lot A, révisé par l'arbitrage 2 sur la correction 4 ;
  // coeur.js, COEUR_DETRESSE) : la taille du corps de sa cellule (son étiquette du dernier calcul des corps, composerCorps ;
  // les cellules mortes depuis n'y sont plus), comptée à chaque tic, sans branche. Une cellule née depuis ce calcul a le
  // corps 0 : un cœur posé dessus garde son état jusqu'au calcul suivant. L'état (H.detresse, H.arme) est déclaré : une
  // reprise d'instantané le retrouve. Il s'arme à COEUR_SORTIE cellules ; armé, il entre en détresse sous COEUR_DETRESSE
  // cellules, et en sort à COEUR_SORTIE cellules ou plus (hystérésis).
  const corpsC = monde.corps, labH = T.labH, tailleH = T.tailleH, detH = T.detresseH;
  for (let h = 0; h < 4; h++) { labH[h] = -1; tailleH[h] = 0; detH[h] = 0; }
  for (let h = 0; h < nH; h++) { const c = coeurs[h].cellule, cv = c >= 0 ? c : 0; labH[h] = (c >= 0) & (proprio[cv] === id) ? corpsC[cv] : -1; }
  for (let a = 0; a < n; a++) {
    const lab = corpsC[liste[a]];
    tailleH[0] += lab === labH[0] ? 1 : 0; tailleH[1] += lab === labH[1] ? 1 : 0;
    tailleH[2] += lab === labH[2] ? 1 : 0; tailleH[3] += lab === labH[3] ? 1 : 0;
  }
  for (let h = 0; h < nH; h++) {
    const H = coeurs[h], connu = labH[h] > 0 ? 1 : 0, t = tailleH[h], grand = connu & (t >= COEUR_SORTIE ? 1 : 0);
    const arme = (H.arme === 1 ? 1 : 0) | grand, entre = arme & connu & (t < COEUR_DETRESSE ? 1 : 0);
    const d = ((H.detresse === 1 ? 1 : 0) | entre) & (grand ^ 1);
    H.arme = arme; H.detresse = d; detH[h] = d;
  }
  const mutPsi = MUTATIONS.psiLobe | 0, retenueLobe = P.retenueLobe === 1 ? 1 : 0, sLow = P.sFaim, modulation = P.modulationCoeur;
  const { x, x0, b, dg, S, C, iK, d0: d0t, dT: dTt, aGk: aGkt, kr: krt, psi: psit, J: Jt, qP, qR, vide } = T;
  // demande du contact (contact.js) par indice local, φM ; consommation du contact κ·dt de chaque cellule (qK)
  const gCt = T.gC, phiMc = T.phiM, livre = org.livre, forceDemande = (REGLAGE_CONTACT.force & 1) === 1 ? 1 : 0;
  let bruleContact = -0;
  let iterations = 0, baryP = 0, baryX = 0, baryY = 0, reduction = 0;
  for (let k = 0; k < K; k++) {
    const phi = monde.phi[k], prov = monde.provision[k], chan = monde.chantier[k], phiFin = T.phiFin[k], sK = T.sK[k], ecartK = monde.mtEcart[k];
    const solution = monde.solution[k], variation = monde.variation[k];
    const sol = monde.reserve[k], richesse = monde.richesse[k], gis = monde.gisement;
    const cap = P.capacite[k], capV = P.capaciteVeine[k], capR = P.capaciteReserve[k], Kh = P.demiSaturation[k], facC = monde.facteurC;
    const u0 = P.entretien[k], u1 = P.entretienVeine[k], comp = P.composition[k], pF = P.poidsFlux[k], perteK = P.perte[k], perte = perteK * dt;
    const entretient = u0 > 0 || u1 > 0, phiC = P.phiCoeur[k], gC = P.prelevement[k];
    // le puits d'un cœur, gCoeur·(1 + pCoeur·w_c), est éteint quand il est repu de ce nutriment (repu et trésor à 0,9 du
    // plafond au moins : une dépense sous ce seuil le rallume au tic suivant) ; retenueLobe : la réserve d'une cellule du
    // Lobe d'un cœur ne rend rien tant que son trésor est à 0,9 du plafond, sauf en famine
    // un cœur en détresse (detH) n'a pas de puits, et pas de dégel : son trésor reste gelé (arbitrage 2 du directeur sur
    // la correction 4 du lot A : le dégel de la correction 4 vidait le trésor en oscillant, docs/v2/j1/lot-a.md, § 15.2)
    const pz = coeurPousse(monde, id);   // le cœur sous Poussée : hK = 0 jusqu'à fin (poussee.js)
    for (let h = 0; h < nH; h++) {
      const H = coeurs[h], r = h + 1, haut = H.tresor[k] >= 0.9 * plafondCoeur(monde, org, k, h) ? 1 : 0, det = detH[h];
      const hk = gC * (1 + modulation * ondeH[r]);
      hKH[r] = (det === 1) | (h === pz) ? 0 : hk; repuH[r] = (H.repu[k] === 1 ? 1 : 0) & haut; retientH[r] = retenueLobe & haut; upH[r] = 0;
    }
    for (let a = 0; a < n; a++) {
      const i = liste[a], mi = m[i], vi = vol[i], Cm = (cap * mi + capV * vi) * facC[i], Ct = Cm * iDt; C[a] = Cm;
      const ph = phi[i], phr = ph > 0 ? ph : 0;
      // (l'entretien propre du type de la cellule, J3-02 : 0,010 de P par unité de biomasse pour un organe ; 0 sinon, et
      // d0 + 0 = d0)
      const ty = typeTissu[i], uT = ET[ty] !== undefined && k < 3 ? ET[ty][k] : 0, sc = SC[ty] !== undefined && k < 3 ? SC[ty][k] : 0;
      // (fu des organes, lot E4b : Citerne × 1,2, Bouche × 1,3 ; 1 ailleurs, et u0·m·1 = u0·m au bit près)
      const fuI = fuO[i];
      let d0 = u0 * mi * fuI + u1 * vi + uT * mi * fuI;
      if (nEntretien > 1 && entretient) { const sk = phr / (Kh + phr); if (sk > 0) d0 *= sigma[a] / sk; }
      // (le prix d'une cellule neuve d'une exploratrice, pointe non dirigée : coutExploration fois le prix, Éclaireuse ;
      // croissance.js)
      const cE = (front[i] !== 0) & (dirige[i] === 0) ? jxE[a] : 1;
      // (le tissu manquant se construit à comp(type) de la cellule, la cellule neuve d'une pointe à l'ordinaire : J3-02)
      const manque = cible[i] - mi, mq = manque > 0 ? manque : 0, prixP = front[i] !== 0 ? mNeuve * cE : 0;
      // (un changement de type demandé, J3-03 : le manque du type visé, SC[cible]·m − mtEcart, tiré vers le chantier par le
      // même appétit que l'épaississement ; 0 sans demande, et besoin + 0 = besoin : le tic du J2 est inchangé)
      // (décision 73 a du J3 : sous le périssable, cette part est divisée par 1 − perte·dt de la cellule, pour que le chantier
      // couvre encore le manque après perirHorsTissu ; sans périssable, la division par 1 est exacte)
      const dk = manqueType(typeCible[i], ty, k, mi, ecartK[i]) / (1 - (fPerte === null ? perte : fPerte(monde, k, i, perteK) * dt));
      const besoin = (sc === 0 ? comp * (mq + prixP) : (comp + sc) * mq + comp * prixP) + dk, ouvert = chan[i] < besoin;
      const dT = (manque > 0 && ouvert ? (comp + sc) * manque * iTauM : 0) + (ouvert ? dk * iTauM : 0);
      const ik = 1 / (Kh + phr), c = (d0 + dT) * ik;
      const aG = aGt[a] > 0 && phr > prt[a] && ouvert ? aGt[a] : 0, pr = prt[a];
      const dansLobe = lobe[i] !== 0, cR = (dansLobe ? 2 : 1) * (typeTissu[i] === GRENIER ? 2 : 1) * capR * mi, cPsi = mutPsi === 1 ? capR * mi : cR;
      const pv = prov[i], psi = pv > 0 ? pv / cPsi : 0;
      let kr = cR * (phr < psi ? iTauOut : iTauIn), J = 0;
      const wi = w[a], f = fm[a];
      if (f > 0) { if (wi > 0) J = pompe * (pv > 0 ? pv : 0) * wi * f; else kr -= cR * aspire * wi * f; }
      // retenueLobe : la réserve ne rend rien au stock (pas de restitution quand φ < ψ, diastole comprise) ; la systole,
      // qui injecte, reste
      const garde = retientH[lobe[i]] & (phr * ik >= sLow) & (phr < psi);
      kr = garde !== 0 ? 0 : kr;
      // la pompe tire de la réserve au plus ce qu'elle contient : une source fixe, bornée avant la résolution
      const Jmax = (pv > 0 ? pv : 0) * iDt; J = J < Jmax ? J : Jmax;
      // puits d'un cœur (0 hors d'un cœur) : gCoeur·(1 + pCoeur·w_c), si φ_c > φC et hors repu
      const hh = coeurDe[i], on = (repuH[hh] === 0) & (phr > phiC), hKi = on === 1 ? hKH[hh] : 0;
      dg[a] = Ct + c + aG + kr + hKi; b[a] = Ct * ph + aG * pr + kr * psi + gain * J + hKi * phiC; hK[a] = hKi;
      x0[a] = ph;
      if (extrap) { const v = ph + variation[i]; x[a] = v > 0 ? v : 0; } else x[a] = ph;
      iK[a] = ik; d0t[a] = d0; dTt[a] = dT; aGkt[a] = aG; krt[a] = kr; psit[a] = psi; Jt[a] = J; vide[a] = 0;
      gCt[a] = 0;   // (la demande du contact : demandeContact la pose, nutriment 0)
    }
    // points d'appel du J2 : le puits du contact, le versement de la Poussée (nutriment 0), la région figée d'une jumelle
    const A = monde.appels, sys = T.systeme; sys.o = id; sys.k = k; sys.n = n;
    T.verse[0] = -1; T.verse[1] = 0;
    if (A !== null) { A.demandeContact(monde, dg, b); if (k === 0) A.versementPoussee(monde, b); }
    if (T.bordFige !== null) figerBord(T.bordFige, liste, n, phi, dg, b, x);
    T.bornes[0] = phiC; T.bornes[1] = dt;
    // résolution, puis termes bornés : un terme dont l'activité se décide au début du tic (le puits du cœur, l'appétit
    // d'une pointe) ou qui puise dans un compte (chantier, réserve) devient une source quand la concentration de fin de
    // pas passe sous sa cible. S'il « rendrait » plus que son compte ne contient (le cœur ne rend jamais ; un chantier ou
    // une réserve rendent au plus leur contenu), il est remplacé par ce que le compte peut donner (retenir) et le système
    // est résolu de nouveau : les transferts sont alors ceux que le solveur a supposés, et la solution ne garde aucune
    // matière fantôme que d'autres sorties emporteraient (une cellule maigre dont la pointe vidait le stock que le
    // puits du cœur, devenu source, y maintenait).
    // (le compteur avance à chaque résolution, la première comprise : une opération qui ne s'exécuterait qu'à la
    // seconde, rare, désoptimiserait la fonction le jour où elle l'est)
    for (let passe = 0; ; ) {
      iterations += gradientConjugue(T, n, nE, P, extrap ? x0 : x);
      passe = passe + 1;
      if (passe > PASSES_BORNES || retenir(T, n, liste, chan, prov) === 0) break;
    }
    // le flux de chaque arête de ce système, cumulé pour le Phage (J3-22, lot R4) ; seulement dans un lieu qui en a un
    if (T.phageActif === 1) cumulerFlux(monde, liste, nE, ea, eb, eg, x);
    // résidu vrai de la solution, r = b − A·φ* (A = diag(dg) + laplacien des arêtes, la matrice de la dernière
    // résolution), calculé dans q, libre après le solveur : Σ r, rᵀD⁻¹r (D : la diagonale de A) et Σ A_ii, pour
    // l'identité du transport et sa borne (cahier du jalon 1, § 7.3, tâche 8)
    const Aq = T.q;
    for (let a = 0; a < n; a++) Aq[a] = dg[a] * x[a];
    for (let e = 0; e < nE; e++) { const u = ea[e], v = eb[e], f = eg[e] * (x[u] - x[v]); Aq[u] += f; Aq[v] -= f; }
    let sR = -0, rDr = -0, sA = -0;
    for (let a = 0; a < n; a++) { const Aa = dg[a] + sg[a], ra = b[a] - Aq[a]; sR += ra; rDr += ra * ra / Aa; sA += Aa; }

    // transferts locaux, tirés de la solution : ce qui sort du stock mobile de chaque cellule (entretien,
    // épaississement, appétit de pointe, échange vers la réserve, prélèvement du cœur) et ce qui y entre (chantier ou
    // réserve qui rendent, pompe) ; total attendu : contenu d'avant, moins les sorties, plus les entrées ; contenu
    // provisoire de chaque cellule : C·φ* (négatif lu comme zéro)
    // identité (cahier du jalon 1, § 7.3, tâche 8) : la somme des termes de la matrice en φ*, chacun avec son coefficient
    // (un terme retenu par retenir : ce que son compte donne), fois dt (termes) ; le contenu mobile d'avant Σ C·φ (contenu) ;
    // Σ C·min(φ* ; 0) (negatifs). Alors R = termes − (contenu − Ma) + negatifs, et E = Ma − Σσ = dt·Σr + R.
    // (sommes parties de −0 : des nombres à virgule dès le départ, voir extraitG plus bas)
    let attendu = 0, provisoire = 0, termes = -0, contenu = -0, negatifs = -0;
    const verseA = T.verse[0], verseQ = T.verse[1];
    const cAtt = T.corpsAttendu, cPro = T.corpsProvisoire, cBas = T.corpsBase, cSor = T.corpsSorties, cFac = T.corpsFacteur;
    const cCap = T.corpsCapacite, cTh = T.corpsTheta;
    for (let a = 0; a < n; a++) { cAtt[a] = 0; cPro[a] = 0; cBas[a] = 0; cSor[a] = 0; cFac[a] = 0; cCap[a] = 0; }
    for (let a = 0; a < n; a++) {
      const i = liste[a], phn = x[a], phr = phn > 0 ? phn : 0, marque = vide[a];
      const s = mutPD === 1 ? phr / (Kh + phr) : phr * iK[a];
      sK[i] = s;
      // pour le départ du prochain tic : variation de la solution, si la cellule en avait une au tic précédent (née avant)
      if (extrap) { variation[i] = ne_[i] < tick - 1 ? phn - solution[i] : 0; solution[i] = phn; }
      const brule = d0t[a] * s * dt;                       // entretien : brûle
      const epais = dTt[a] * s * dt;                       // épaississement : vers le chantier
      // (toutes les bornes sont calculées hors des conditions : un bras qui calculerait, jamais pris, désoptimiserait la
      // fonction le jour où il l'est)
      // appétit de pointe (négatif : le chantier rend, au plus ce qu'il contient avec l'épaississement du tic)
      const basP = -(chan[i] + epais), linP = aGkt[a] * (phr - prt[a]) * dt;
      const pointe = (marque & 1) !== 0 ? basP : aGkt[a] > 0 ? (linP < basP ? basP : linP) : 0;
      // échange avec la réserve (négatif : la réserve rend, au plus ce qu'elle contient moins ce qu'en tire la pompe)
      const pv = prov[i], pvp = pv > 0 ? pv : 0, Jd0 = Jt[a] * dt, Jd = Jd0 < pvp ? Jd0 : pvp, basR = Jd - pvp;
      const linR = krt[a] * (phr - psit[a]) * dt, ech = (marque & 2) !== 0 ? basR : linR < basR ? basR : linR;
      // prélèvement d'un cœur : seulement le surplus au-dessus de phiCoeur
      const hKa = hK[a], linC = hKa * (phr - phiC) * dt, up = (hKa > 0) & ((marque & 4) === 0) ? (linC > 0 ? linC : 0) : 0;
      const pompeMobile = gain * Jd, netC = epais + pointe, rendC = -netC, rendR = -ech;
      // les termes de la matrice en φ* : entretien et épaississement (c·φ*), appétit, échange avec la réserve, pompe, cœur ;
      // un chantier retenu rend tout (−chantier/dt, sans épaississement), une réserve retenue ce qu'elle a hors de la
      // pompe ((Jd − réserve)/dt), un cœur retenu n'a plus de puits (tout est calculé, puis choisi : aucun bras ne calcule)
      const ik = iK[a], ret1 = (marque & 1) !== 0, ret2 = (marque & 2) !== 0, ret4 = (marque & 4) !== 0;
      const tEnt = d0t[a] * ik * phn, e1 = dTt[a] * ik * phn, p0 = aGkt[a] * (phn - prt[a]), p1 = 0 - chan[i] * iDt;
      const r0 = krt[a] * (phn - psit[a]), r1 = (Jd - pvp) * iDt, c0 = hKa * (phn - phiC), tP = 0 - gain * Jt[a];
      const tEpa = ret1 ? 0 : e1, tPt = ret1 ? p1 : p0, tRes = ret2 ? r1 : r0, tCo = ret4 ? 0 : c0;
      // le puits du contact, γ·(φ* − φM) ; sa consommation κ = γ·max(0 ; φ* − φM), comptée comme l'entretien (brûle)
      const gCa = (marque & 8) !== 0 ? 0 : gCt[a], tG = gCa * (phn - phiMc), kap = gCa * (phr > phiMc ? phr - phiMc : 0) * dt;
      // le versement de la Poussée (q, une source du système : rhs += q/dt) entre au stock comme la pompe
      const vP = a === verseA ? verseQ : 0;
      termes += (tEnt + tEpa + tPt + tRes + tP + tCo + tG) * dt - vP;
      const Cp = C[a] * phi[i]; contenu += Cp; negatifs += C[a] * (phn < 0 ? phn : 0);
      const dAtt = Cp - brule - epais - pointe - ech + pompeMobile - up - kap + vP;
      const dBas = C[a] * phi[i] + (rendC > 0 ? rendC : 0) + (rendR > 0 ? rendR : 0) + pompeMobile + vP;
      const dSor = brule + (netC > 0 ? netC : 0) + (ech > 0 ? ech : 0) + up + kap;
      attendu += dAtt;
      qP[a] = pointe; qR[a] = ech; qC[a] = up; upH[coeurDe[i]] += up;
      const c = C[a] * phr; S[a] = c; provisoire += c;
      const r = rac[a]; cAtt[r] += dAtt; cBas[r] += dBas; cSor[r] += dSor; cPro[r] += c; cCap[r] += C[a];
    }
    // aucune sortie ne dépasse ce que le corps contient : si leur total dépasse le contenu d'avant plus les entrées
    // (une résolution inachevée), elles sont réduites ensemble, au prorata (theta, corps par corps : plus bas), et le total
    // attendu reste positif. Rien n'est jamais compté comme un brûlé négatif.
    // une correction par corps (une par organisme au J1) rend le total exact (cahier du jalon 1, § 7.3, tâche 8) : σ_i = C_i·φ*⁺_i (S),
    // Ma la matière attendue des stocks (attendu), E = Ma − Σσ (résidu du solveur, valeurs négatives mises à zéro, bornes).
    // Si Ma ≥ 0 : σ_i·Ma/Σσ quand Σσ > 0 (au prorata du contenu ; une résolution inachevée ne peut donc pas diverger), ou
    // Ma·C_i/ΣC quand Σσ = 0 (selon les capacités). Si Ma < 0 (seulement un état où le stock mobile est négatif : la
    // réduction theta garde Ma ≥ 0 sinon) : σ ← 0 et φ ← 0, le brûlé (L2) reçoit Ma, négatif, que l'écart compte aussi,
    // et debordement { stock } est publié.
    // Correction par corps (cahier du jalon 2, § 3.10.11) : la même règle, corps par corps (les composantes du tic, rac) ;
    // chaque corps reçoit la correction de son propre écart, et aucune matière ne passe d'un corps à l'autre. Un corps
    // seul (le cas courant) fait exactement les sommes de l'organisme.
    const sigmaS = provisoire;
    // (par racine : Ma du corps, ajusté par theta comme celui de l'organisme ; facteur Ma/Σσ, ou Ma/ΣC quand Σσ = 0, ou 0
    // quand Ma < 0 ; tout est calculé puis choisi, sans bras)
    // (la réduction theta se fait aussi corps par corps : les sorties d'un corps sont bornées par ce qu'il contient ; la
    // réduction publiée est la plus forte)
    let dL2 = -0, negatif = 0, thetaMin = 1, attTotal = -0;
    for (let a = 0; a < n; a++) {
      if (rac[a] !== a) continue;
      const bas = cBas[a], sor = cSor[a], tropC = sor > bas, rapC = bas / sor, th = tropC ? (bas > 0 ? rapC : 0) : 1;
      const ajusteC = bas - th * sor, att = tropC ? ajusteC : cAtt[a], neg = att < 0 ? 1 : 0, pro = cPro[a];
      const fS = att / pro, fC = att / cCap[a];
      dL2 += neg === 1 ? att : 0; negatif |= neg; attTotal += att;
      cFac[a] = neg === 1 ? 0 : pro > 0 ? fS : fC; cTh[a] = th; thetaMin = th < thetaMin ? th : thetaMin;
    }
    const retire = 1 - thetaMin;
    attendu = attTotal;   // (Ma de l'organisme : la somme de ceux de ses corps ; un corps seul, le même nombre)
    const cas = negatif === 1 ? 2 : sigmaS > 0 ? 0 : 1;
    const R = termes - (contenu - attendu) + negatifs, o8 = (id * K + k) * 8;
    identite[o8] = attendu - sigmaS; identite[o8 + 1] = dt * sR; identite[o8 + 2] = R; identite[o8 + 3] = dt * Math.sqrt(sA) * Math.sqrt(rDr);
    identite[o8 + 4] = attendu; identite[o8 + 5] = sigmaS; identite[o8 + 6] = contenu; identite[o8 + 7] = cas;
    reduction = retire > reduction ? retire : reduction;
    // (extraitG : l'absorption sur les cellules de gisement, ligne L0 du bilan du pouls ; brDelie : les pertes des cellules
    // d'un corps délié, entretien, pompe et périssable : bilan.js, bilanPouls)
    // (extraitG et brDelie partent de −0, un nombre à virgule : partis de l'entier 0 et ne recevant que des 0 tant qu'aucune
    // cellule ne mange sur un gisement ou n'est déliée, ils seraient compilés en entiers, et le premier nombre à virgule
    // désoptimiserait la fonction ; −0 + 0 = +0, rien ne change aux sommes)
    let brEntretien = 0, brPompe = 0, brPerissable = 0, extrait = 0, extraitG = -0, brDelie = -0;
    // le plafond de la Retenue sur les colonies (J3-05 ; retenue.js) : le facteur de chaque gisement, 1 hors d'une colonie
    // plafonnée (et xa·1 = xa : le tic du J2 est inchangé) ; posé avant l'application, remis à 1 après
    const xP = T.extraitPar, fR = T.facteurRetenue, plafonne = plafonnerRetenue(monde, org, k, n, psit, jxF, fAbs);
    for (let a = 0; a < n; a++) {
      const i = liste[a], s = sK[i], pointe = qP[a], ech = qR[a];
      // les transferts, appliqués (les sorties multipliées par le theta de son corps)
      const theta = cTh[rac[a]];
      const brule = theta * d0t[a] * s * dt, epais = dTt[a] * s * dt, sortC = epais + pointe > 0;
      const tE = theta * epais, tP = theta * pointe, tR = theta * ech, uP = tP * iDt;
      chan[i] = chan[i] + (sortC ? tE : epais) + (sortC ? tP : pointe) + (mutCD === 1 ? epais : 0);
      let u = pointe > 0 ? uP : 0;
      const pv0 = prov[i], pvp = pv0 > 0 ? pv0 : 0, Jd0 = Jt[a] * dt, Jd = Jd0 < pvp ? Jd0 : pvp;
      let pv = pv0 + (ech > 0 ? tR : ech) - Jd;
      // absorption : le tissu posé sur un sol riche remplit sa réserve, d'autant moins vite qu'elle est pleine ; une
      // cellule d'un corps délié (sans cœur, tDelie ≥ 0) n'absorbe pas : elle ne vit que de ce qu'elle contient (arbitrage
      // 1 a du directeur sur la correction du lot A) ; le cœur provisoire d'un délié qui a son droit (né délié à 30 cellules
      // au moins, encore 15 au moins : composerCorps) remet tDelie à −1, et l'absorption revient avec lui ; un délié
      // rejoint par le corps d'un cœur la retrouve aussi (tDelie remis à −1 au calcul des corps suivant)
      const rs = tDelie[i] >= 0 ? 0 : sol[i];
      if (rs > 0) {
        // (le Charognard, décision 45 : un détritus, sol hors gisement, lui rend richesseDetritus fois sa richesse ; un
        // flocon frais, floconsFrais fois l'absorption ; 1 et 1 hors du Charognard)
        // (les deux produits sont calculés sur tout sol : un produit fait seulement au premier détritus désoptimiserait la
        // fonction ce jour-là)
        const surG = gis[i] !== 0, r0 = richesse[i], rD = r0 * jxD[a], ri = surG ? r0 : rD;
        let xa = ri > 0 ? absorption * (1 - psit[a] / ri) : 0;
        const xF = xa * jxF[a]; xa = surG ? xF : xa;
        if (fAbs !== null) xa *= fAbs(monde, i);
        xa *= faO[i];   // (la Bouche, lot E4b : absorption × 1,5 ; 1 ailleurs)
        if (xa > 0) { if (xa > rs) xa = rs; xa *= fR[gis[i]]; sol[i] = mutDO === 1 ? rs : rs - xa; pv += xa; extrait += xa; extraitG += gis[i] !== 0 ? xa : 0; xP[gis[i]] += xa; u += xa * iDt; absorbe[i] += pF * xa * iDt; baryP += xa; baryX += xa * (i % L); baryY += xa * ((i / L) | 0); }
      }
      u += theta * qC[a] * iDt;
      prov[i] = pv;
      usage[i] += pF * u;
      brEntretien += brule; brPompe += Jd - gain * Jd;
      // le contact : κ·dt brûlé (Entretien), mis au livre de la cellule (les sorties multipliées par theta)
      const gCa = (vide[a] & 8) !== 0 ? 0 : gCt[a], phC = x[a] > phiMc ? x[a] - phiMc : 0, kap = theta * gCa * phC * dt;
      const dem = x0[a] > phiMc ? gCt[a] * (x0[a] - phiMc) * dt : 0;
      brEntretien += kap; bruleContact += kap; livre[i] += forceDemande === 1 ? dem : kap;
      // contenu mobile : le contenu provisoire, corrigé
      const ra = rac[a], Sa = cPro[ra] > 0 ? S[a] : C[a];
      let st = Sa * cFac[ra];
      // le périssable : une part du stock mobile et de la réserve périt (brûle), après la correction du transport (J3-01 ;
      // le chantier et le trésor périssent à la fin de transporter, perirHorsTissu) ; la perte de la cellule (tauxPerte)
      let perC = 0;
      const pc = fPerte === null ? perte : fPerte(monde, k, i, perteK) * dt;
      if (pc > 0) {
        const ps = st > 0 ? pc * st : 0, pp = pv > 0 ? pc * pv : 0;
        st -= ps; brPerissable += ps + pp; prov[i] = pv - pp; perC = ps + pp;
      }
      // (la somme est faite pour toute cellule : faite dans la seule branche d'un corps délié, elle désoptimiserait la
      // fonction le jour du premier corps délié)
      const pd = brule + (Jd - gain * Jd) + perC; brDelie += tDelie[i] >= 0 ? pd : 0;
      const pf = st / C[a]; phi[i] = pf; phiFin[i] = pf;
    }
    if (plafonne === 1) finirRetenue(monde);
    // Ma < 0 (d'un corps) : le brûlé (L2) et l'écart reçoivent ce Ma ; sinon l'écart reçoit R
    T.bruleOrg[id * K + k] += brEntretien + brPompe + brPerissable + dL2;   // (versé à monde.brule par transporter)
    const cu = E.cumul;
    cu.entretien[k] += brEntretien + dL2; cu.pompe[k] += brPompe; cu.perissable[k] += brPerissable; cu.extrait[k] += extrait;
    ecartB[k] += R + dL2;
    if (negatif === 1) publier(monde, 'debordement', { debordement: 'stock', org: id, k });
    cu.extraitGisement[k] += extraitG; cu.pertesDelie[k] += brDelie;
    verserFlocons(monde, org, k);   // (décision 194 b : le champ 55)
    org.etatJ2.contact.brule[k] += bruleContact; bruleContact = -0;
    // le prélèvement de chaque cœur (les sorties multipliées par theta), à son trésor ; celui de l'organisme, leur somme
    let preleve = 0;
    // (le theta du corps de la cellule du cœur ; un cœur hors de l'organisme n'a rien prélevé)
    for (let h = 0; h < nH; h++) { const c = coeurs[h].cellule, ac = c >= 0 && proprio[c] === id ? pos[c] : 0, q = cTh[rac[ac]] * upH[h + 1]; T.credit[0] = q; crediterTresor(monde, org, k, h); preleve += q; }
    const taux = preleve / dt;
    E.prelevement[k] = taux; E.revenu[k] += (taux - E.revenu[k]) * dt / P.tauRevenu;
  }
  E.iterations = iterations; E.reduction = reduction;
  evaluerRepu(monde, org);
  for (let h = 0; h < nH; h++) {
    const liste = listes[h], nl = lobeN[h], c = coeurs[h].cellule;
    for (let a = 0; a < nl; a++) lobe[liste[a]] = 0;
    coeurDe[c >= 0 ? c : 0] = 0;
  }
  // barycentre de l'absorption, lissé en tauBarycentre (moments lissés : leur rapport est le barycentre)
  const kB = dt / P.tauBarycentre;
  E.baryPoids += kB * (baryP - E.baryPoids); E.baryX += kB * (baryX - E.baryX); E.baryY += kB * (baryY - E.baryY);

  // ---- 4. satisfaction, épaississement (loi du minimum), chantiers devenus inutiles ----
  const kM = dt * iTauM, cu = E.cumul;
  if (K === 1) {
    // un seul nutriment (le cas courant) : le même calcul que la boucle générale ci-dessous, sans les boucles sur k
    // (le tissu contient forcément ce nutriment : composition[0] > 0)
    const s0 = T.sK[0], chan0 = monde.chantier[0], phi0 = monde.phi[0], comp0 = P.composition[0], cap0 = P.capacite[0], capV0 = P.capaciteVeine[0], fC0 = monde.facteurC;
    const entretient0 = P.entretien[0] > 0 || P.entretienVeine[0] > 0, construit = cu.construit;
    for (let a = 0; a < n; a++) {
      const i = liste[a], sk = s0[i];
      sat[i] = entretient0 && sk < 1 ? sk : 1;
      let mi = m[i];
      const manque = cible[i] - mi;
      if (manque > 0) {
        let dm = manque * kM * (sk > 0 ? sk : 0);
        const q = chan0[i] / comp0; if (q < dm) dm = q;
        if (dm > 0) {
          const mAvant = mi, vi = vol[i]; mi += dm; m[i] = mi;
          const qc = comp0 * dm; chan0[i] -= qc; construit[0] += qc;
          phi0[i] *= (cap0 * mAvant + capV0 * vi) / (cap0 * mi + capV0 * vi);
        }
      }
      // (une exploratrice de l'Éclaireuse garde coutExploration fois le prix : décision 45, croissance.js)
      const cE = (front[i] !== 0) & (dirige[i] === 0) ? jxE[a] : 1;
      const reste = cible[i] - mi, besoin = comp0 * ((reste > 0 ? reste : 0) + (front[i] !== 0 ? mNeuve * cE : 0)), ch = chan0[i];
      if (ch > besoin) { const Cm = (cap0 * mi + capV0 * vol[i]) * fC0[i]; chan0[i] = besoin; phi0[i] += (ch - besoin) / Cm; }
    }
    return;
  }
  // (le type de la cellule, J3-02 : la satisfaction est le minimum sur les nutriments que son tissu entretient, ceux de
  // l'organisme et ceux de son type ; la construction prend comp(type)·Δm, le surcoût du type allant à l'écart mtEcart)
  for (let a = 0; a < n; a++) {
    const i = liste[a], ty = typeTissu[i], etT = ET[ty], scT = SC[ty];
    let s = 1;
    for (let k = 0; k < K; k++) if (P.entretien[k] > 0 || P.entretienVeine[k] > 0 || (k < 3 && etT[k] > 0)) { const sk = T.sK[k][i]; if (sk < s) s = sk; }
    sat[i] = s;
    let mi = m[i];
    const manque = cible[i] - mi;
    if (manque > 0) {
      let sMax = 0; for (let k = 0; k < K; k++) if (P.composition[k] + (k < 3 ? scT[k] : 0) > 0 && T.sK[k][i] > sMax) sMax = T.sK[k][i];
      let dm = manque * kM * sMax;
      for (let k = 0; k < K; k++) { const c = P.composition[k] + (k < 3 ? scT[k] : 0); if (c > 0) { const q = monde.chantier[k][i] / c; if (q < dm) dm = q; } }
      if (dm > 0) {
        const mAvant = mi, vi = vol[i]; mi += dm; m[i] = mi;
        for (let k = 0; k < K; k++) {
          const sk = k < 3 ? scT[k] : 0, c = P.composition[k] + sk;
          if (c > 0) { const q = c * dm; monde.chantier[k][i] -= q; cu.construit[k] += q; monde.mtEcart[k][i] += sk * dm; }
          // la capacité a changé : la concentration suit, pour que le stock mobile reste le même
          const cap = P.capacite[k], capV = P.capaciteVeine[k];
          monde.phi[k][i] *= (cap * mAvant + capV * vi) / (cap * mi + capV * vi);
        }
      }
    }
    const cE = (front[i] !== 0) & (dirige[i] === 0) ? jxE[a] : 1;
    const reste = cible[i] - mi, prix = front[i] !== 0 ? mNeuve * cE : 0, rp = reste > 0 ? reste : 0;
    for (let k = 0; k < K; k++) {
      // (et le manque d'un changement de type demandé, J3-03, relu à la biomasse de fin d'épaississement)
      // (divisé par 1 − perte·dt de la cellule, décision 73 a, comme dans l'appétit)
      const pk = P.perte[k] * dt, sk = k < 3 ? scT[k] : 0, dk = manqueType(typeCible[i], ty, k, mi, monde.mtEcart[k][i]) / (1 - (fPerte === null ? pk : fPerte(monde, k, i, P.perte[k]) * dt));
      const besoin = (sk === 0 ? P.composition[k] * (rp + prix) : (P.composition[k] + sk) * rp + P.composition[k] * prix) + dk, ch = monde.chantier[k][i];
      if (ch > besoin) {
        const trop = ch - besoin, Cm = (P.capacite[k] * mi + P.capaciteVeine[k] * vol[i]) * monde.facteurC[i];
        monde.chantier[k][i] = besoin; monde.phi[k][i] += trop / Cm;
      }
    }
  }
  // le prélèvement du cœur compte dans l'usage de sa cellule (déjà ajouté dans la boucle des transferts)
}
