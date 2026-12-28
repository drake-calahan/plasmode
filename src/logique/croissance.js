// PLASMODE v2 — croissance et morts, chacune en deux phases (cahier du jalon 1, § 7.4, tâche 6) : chaque phase lit l'état
// du début de l'étape, et l'ordre de service des organismes (monde.js, ordre) ne change aucun résultat.
// Croissance. Phase 1 : chaque pointe dont le chantier contient le prix d'une cellule neuve (composition[k] × mNeuve de
// chaque nutriment) demande sa meilleure voisine (bdir, sa dernière note) ; si la voisine a été prise depuis, ou si le
// pas s'est fermé (une cellule d'un autre organisme à un coin : monde.js, ouverte), la cellule cesse d'être une pointe.
// Phase 2 : chaque cellule demandée va à la demande au plus grand min_k chantier[k] / composition[k] ; à égalité exacte
// (deux pointes du même organisme ou non), elle reste vide. Une naissance dont le pas en diagonale a pour coin une
// cellule gagnée au même tic par un autre organisme n'a pas lieu (le pas se fermerait). Les naissances se font par indice
// croissant de la cellule neuve : elle reçoit le prix comme tissu et le reste du chantier, et partage avec sa mère le
// stock mobile de celle-ci ; ne0 = tic (sa première note au tic + 4 : pointes.js) ; la révélation autour d'elle suit
// (sol.js, au crochet de naissance). Une pointe qui n'a pas sa cellule cesse d'être une pointe (jusqu'à sa note suivante).
// Arborescence (lot E1b du J3) : en phase 1, une pointe dont la voisine visée est exclue (pointes.js, arboExclue : elle
// touche une cellule du corps à plus de 20 pas de la pointe, depuis la note) cesse d'être une pointe.
// Morts. Phase 1 : on relève les cellules dont la biomasse est à mMort ou dessous. Phase 2 : elles meurent, organisme
// par organisme par numéro croissant (corps.js : leur matière va à leurs seules voisines vivantes, une voisine qui
// meurt au même tic ne recevant rien, ou au sol si elles n'en ont aucune).

import { ordre, ORGANISMES_MAX, ouverte, VX, VY } from './monde.js';
import { estNeutre, modeJeu } from './appels.js';
import { PC, PC_TAILLE } from './evolution/alleles.js';
import { naitre, mourir, leguer } from './corps.js';
import { refugierCoeurs } from './coeur.js';
import { causeMort } from './rupture.js';
import { CAUSES_RUPTURE, CG_AUTRE } from './trame-format.js';
import { EGALITE_NAISSANCE } from './contact.js';
import { arboExclue } from './pointes.js';

const UX = Int32Array.from(VX), UY = Int32Array.from(VY);   // pas (dx, dy) de chaque direction

/** Déclare les tableaux de travail de la croissance (demandes) et des morts. */
export function installerCroissance(monde) {
  const N = monde.N, T = monde.travail;
  // demandes d'un tic, par cellule demandée : la plus forte valeur (min_k chantier[k] / composition[k] ; -1 : aucune),
  // la pointe qui la fait, l'égalité exacte avec elle, la naissance annulée par un coin ; la liste des cellules demandées
  // et celle des pointes qui demandent (remises à zéro, cellule par cellule, à la fin de l'étape)
  T.valeurDemande = new Float64Array(N).fill(-1);
  T.quiDemande = new Int32Array(N).fill(-1);
  T.egaliteDemande = new Uint8Array(N);
  T.annuleDemande = new Uint8Array(N);
  T.demandees = new Int32Array(N); T.demandeurs = new Int32Array(N);
  T.nCibles = 0; T.nDemandeurs = 0;
  // J2 (naissance disputée, contact.js) : la plus forte demande de chaque organisme pour chaque cellule (-1 : aucune)
  T.valeurOrg = new Float64Array((ORGANISMES_MAX + 1) * N).fill(-1);
  // la naissance en j disputée (1) ou non (0), notée à chaque demande (demander, disputee) et lue par arbitrageNaissance
  // (contact.js) ; décision 66
  T.disputeNaissance = new Uint8Array(N);
  // deux cellules dans le désordre, rangées à chaque tic par l'essai de rangerCibles (voir naissances)
  T.essaiCibles = new Int32Array(2);
  // morts du tic, organisme par organisme (fin de chacun par numéro) ; T.mourante (corps.js) les marque
  T.morts = new Int32Array(N);
  T.mortsFin = new Int32Array(ORGANISMES_MAX + 1);
  // le jeu de paramètres de l'organisme ou d'une cellule (cahier du jalon 2, § 0.9, décision 45 ; appels.js, modeJeu)
  T.jeuCroissance = new Float64Array(PC_TAILLE);
}

/** Le lieu offre le fait 9 (monde.etatJ2.lieu.marquesOffertes ; marques.js) et `org` porte l'état de l'évolution. */
function faitNeufOffert(monde, org) {
  const J = monde.etatJ2, lieu = J === undefined ? undefined : J.lieu;
  if (lieu === undefined || lieu === null || !Array.isArray(lieu.marquesOffertes)) return false;
  return lieu.marquesOffertes.indexOf(9) >= 0 && org.etatJ2 !== undefined && org.etatJ2.evolution !== undefined;
}

/**
 * Coût d'exploration de la pointe i de `org` (décision 45 : l'Éclaireuse paie coutExploration fois le prix de la cellule
 * neuve d'une exploratrice, pointe non dirigée ; 1 pour une pointe dirigée ou hors de l'Éclaireuse). `mode` et `jeu` :
 * appels.js, modeJeu (mode 1, `jeu` est le jeu du corps ; mode 2, le jeu de la cellule i est lu).
 */
function coutExploration(monde, org, i, mode, jeu) {
  if (mode === 0 || monde.dirige[i] !== 0) return 1;
  if (mode === 2) monde.appels.parametresCellule(monde, org.id, i, jeu);
  return jeu[PC.coutExploration];
}

/** Étape du tic : les demandes des pointes (phase 1), puis les naissances (phase 2). */
export function bourgeonner(monde) {
  const orgs = ordre(monde);
  for (let o = 0; o < orgs.length; o++) demander(monde, orgs[o]);
  naissances(monde);
}

/** Phase 1 de la croissance pour `org` : chaque pointe prête demande sa meilleure voisine, sur l'état du début de l'étape. */
function demander(monde, org) {
  const P = org.P, T = monde.travail;
  T.D0[org.id] = P.D0;                            // la conductance que naitre copie sur les arêtes neuves (corps.js)
  const n = org.n; if (n === 0) return;
  const K = monde.K, liste = org.liste, mNeuve = P.mNeuve, comp = P.composition;
  const { mur, proprio, voisin, pasX, pasY, front, bdir } = monde, id = org.id;
  const valeur = T.valeurDemande, qui = T.quiDemande, egal = T.egaliteDemande, cibles = T.demandees, demandeurs = T.demandeurs;
  let nC = T.nCibles, nD = T.nDemandeurs;
  const permise = monde.appels === null || estNeutre(monde, 'naissancePermise') ? null : monde.appels.naissancePermise;
  const valOrg = T.valeurOrg, NN = monde.N, baseOrg = id * NN;
  const jeu = T.jeuCroissance, mode = jeu === undefined ? 0 : modeJeu(monde, org, jeu);
  // l'Arborescence (lot E1b du J3 ; drapeau greffeArbo du jeu du corps, ou de la cellule pendant une onde)
  const arbo1 = mode === 1 ? jeu[PC.greffeArbo] : 0;
  for (let a = 0; a < n; a++) {
    const i = liste[a];
    if (front[i] !== 1) continue;
    // (le prix d'une exploratrice de l'Éclaireuse : coutExploration fois celui d'une cellule neuve, décision 45)
    const ce = coutExploration(monde, org, i, mode, jeu);
    let pret = true;
    for (let k = 0; k < K; k++) if (comp[k] > 0 && monde.chantier[k][i] < comp[k] * mNeuve * ce) { pret = false; break; }
    if (!pret) continue;
    const d = bdir[i], j = i + voisin[d], pa = proprio[i + pasX[d]], pb = proprio[i + pasY[d]];
    // la voisine visée a été prise depuis la note, ou le pas s'est fermé : la pointe s'éteint (écrit à chaque fois, pour
    // qu'un cas rare ne désoptimise pas)
    const prise = ((mur[j] | proprio[j]) !== 0) | ((pa !== 0) & (pa !== id)) | ((pb !== 0) & (pb !== id));
    front[i] = prise ? 0 : 1;
    if (prise) continue;
    // (Arborescence : la voisine visée touche, depuis la note, une cellule de son corps à plus de 20 pas de la pointe ;
    // la pointe s'éteint, comme devant une voisine prise : pointes.js, arboExclue)
    let arbo = arbo1;
    if (mode === 2) { monde.appels.parametresCellule(monde, id, i, jeu); arbo = jeu[PC.greffeArbo]; }
    if (arbo === 1 && arboExclue(monde, id, i, j) === 1) { front[i] = 0; continue; }
    // (point d'appel naissancePermise du J2 : cicatrice, règle d'Azur ; appelé seulement s'il n'est pas neutre)
    if (permise !== null && !permise(monde, id, j)) continue;
    let v = Infinity;
    for (let k = 0; k < K; k++) { const c = comp[k]; if (c > 0) { const q = monde.chantier[k][i] / c; v = q < v ? q : v; } }
    // la plus forte demande de la cellule j et l'égalité exacte avec elle (sans branche : l'ordre des demandes ne compte pas ;
    // chaque case est lue à chaque demande : une lecture faite seulement à la deuxième demande d'une même cellule, rare,
    // désoptimiserait la fonction ce jour-là)
    const v0 = valeur[j], e0 = egal[j], q0 = qui[j], plus = v > v0, pareil = v === v0;
    cibles[nC] = j; nC += v0 < 0 ? 1 : 0;
    egal[j] = plus ? 0 : pareil ? 1 : e0; qui[j] = plus ? i : q0; valeur[j] = plus ? v : v0;
    demandeurs[nD++] = i;
    // (la plus forte demande de l'organisme pour j, tenue à chaque demande, sans branche : naissance disputée du J2)
    const c = baseOrg + j, w = valOrg[c]; valOrg[c] = v > w ? v : w;
    // (naissance disputée, décision 66 du cahier du jalon 2 : la comparaison décimale du contact (arbitrageNaissance,
    // contact.js), refaite ici à chaque demande sur l'état courant des demandes ; la dernière demande de j laisse le
    // drapeau de l'état final. arbitrageNaissance, appelée une fois par naissance, ne lit plus que ce drapeau entier)
    // (écrite ici, dans le corps de demander, et non dans une fonction à part : une demande est rare, une fonction
    // appelée seulement aux demandes resterait sans code compilé ; la règle : disputée quand un autre organisme a une
    // demande w ≥ 0 pour j à EGALITE_NAISSANCE ou moins de celle de o1, le gagnant de la règle du J1, sans branche)
    const o1 = proprio[qui[j]], v1 = valOrg[o1 * NN + j];
    let disputee = 0;
    for (let o = 1; o <= ORGANISMES_MAX; o++) { const wo = valOrg[o * NN + j]; disputee |= (o !== o1) & (wo >= 0) & (v1 - wo <= EGALITE_NAISSANCE); }
    T.disputeNaissance[j] = disputee;
  }
  T.nCibles = nC; T.nDemandeurs = nD;
}

/** Organisme qui gagne la cellule c à ce tic (0 : aucun ; avant la règle des coins). */
function gagnant(monde, c) {
  // (proprio est lu à chaque appel, à la case 0, un mur, quand personne ne demande c : une lecture faite seulement quand
  // un coin est lui-même demandé, rare, désoptimiserait la fonction)
  // (décision 66 du cahier du jalon 2 : appelée une fois par naissance, elle ne lit que des entiers ; une cellule demandée
  // a sa pointe (quiDemande ≥ 0) et sa valeur (valeurDemande ≥ 0, une demande valant au moins mNeuve > 0) ensemble, une
  // cellule non demandée ni l'une ni l'autre (-1, -1))
  const T = monde.travail, q = T.quiDemande[c], p = monde.proprio[q < 0 ? 0 : q];
  return (q >= 0) & (T.egaliteDemande[c] === 0) ? p : 0;
}

/**
 * Range les n premières cases de t par valeur croissante (tri par insertion : quelques cellules par tic). naissances
 * l'appelle à chaque tic sur deux cases dans le désordre avant le vrai tri : les lectures de la boucle intérieure, qui ne
 * tourne que quand deux cellules demandées arrivent dans le désordre, sont ainsi faites dès le premier tic ; sinon la
 * première fois désoptimiserait naissances.
 */
function rangerCibles(t, n) {
  for (let a = 1; a < n; a++) { const x = t[a]; let b = a - 1; while (b >= 0 && t[b] > x) { t[b + 1] = t[b]; b--; } t[b + 1] = x; }
}

/** Phase 2 de la croissance : chaque cellule demandée va à sa plus forte demande, sans égalité ; naissances par indice croissant. */
function naissances(monde) {
  const T = monde.travail, nC = T.nCibles, nD = T.nDemandeurs;
  const cibles = T.demandees, demandeurs = T.demandeurs, valeur = T.valeurDemande, qui = T.quiDemande, egal = T.egaliteDemande, annule = T.annuleDemande;
  const { proprio, voisin, pasX, pasY, front, bdir, dir, m, vol, capX, capY, ecart, hab } = monde, K = monde.K;
  // les cellules demandées par indice croissant (et l'essai du tri, sur deux cases dans le désordre)
  const essai = T.essaiCibles; essai[0] = 1; essai[1] = 0; rangerCibles(essai, 2);
  rangerCibles(cibles, nC);
  // une naissance en diagonale dont un coin est gagné par un autre organisme n'a pas lieu (pour un pas droit, les « coins »
  // sont la mère et la cellule demandée : ni l'une ni l'autre n'est gagnée par un autre organisme)
  for (let a = 0; a < nC; a++) {
    const j = cibles[a], i = qui[j], id = proprio[i], d = bdir[i], ga = gagnant(monde, i + pasX[d]), gb = gagnant(monde, i + pasY[d]);
    annule[j] = (egal[j] === 1) | ((ga !== 0) & (ga !== id)) | ((gb !== 0) & (gb !== id)) ? 1 : 0;
  }
  // (point d'appel arbitrageNaissance du J2 : l'organisme qui gagne une cellule ; o1, le gagnant de la règle du J1, et o2 = 0 :
  // la règle du J1 ne garde pas de second, le contact le cherche dans travail.valeurOrg ; appelé seulement s'il n'est pas
  // neutre)
  const arbitre = monde.appels === null || estNeutre(monde, 'arbitrageNaissance') ? null : monde.appels.arbitrageNaissance;
  for (let a = 0; a < nC; a++) {
    const j = cibles[a]; if (annule[j] === 1) continue;
    if (arbitre !== null && arbitre(monde, j, proprio[qui[j]], 0) !== proprio[qui[j]]) continue;
    const i = qui[j], org = monde.organismes[proprio[i]], P = org.P, mNeuve = P.mNeuve, comp = P.composition, cu = org.etat.cumul, d = bdir[i];
    // (Éclaireuse, décision 45 : la cellule née d'une exploratrice coûte ce fois le prix ; le surplus brûle, aux Pertes de
    // l'organisme et au compte brûlé du monde ; la source du fait 9, une exploratrice qui atteint un gisement, n'est
    // comptée que dans un lieu qui offre le fait 9 : l'état des scènes du J1 reste celui du J1)
    const jeu = T.jeuCroissance, ce = coutExploration(monde, org, i, jeu === undefined ? 0 : modeJeu(monde, org, jeu), jeu);
    // (faitNeufOffert est appelée à chaque naissance : un appel fait seulement à la première exploratrice qui atteint un
    // gisement désoptimiserait naissances ce jour-là)
    const offert = faitNeufOffert(monde, org);
    if (offert && monde.dirige[i] === 0 && monde.gisement[j] !== 0) org.etatJ2.evolution.exploration += 1;
    // (la biomasse est écrite ici : un nombre à virgule passé à une fonction non incorporée serait mis en boîte)
    naitre(monde, org, j, 0); m[j] = mNeuve; monde.cible[j] = mNeuve;
    // cap continu (pointes.js) : la neuve prend le cap de sa mère et l'écart e + cap × u (u le pas de la mère vers elle ;
    // cap × u = cx·uy − cy·ux) ; règle éteinte, le cap reste nul et l'écart aussi
    const cx = capX[i], cy = capY[i];
    dir[j] = d; capX[j] = cx; capY[j] = cy; ecart[j] = ecart[i] + cx * UY[d] - cy * UX[d];
    // J3-61 (partie 4 § 2.3, Choix) : la neuve prend l'habituation au sel de sa mère (0 hors de l'acte II)
    hab[j] = hab[i];
    for (let k = 0; k < K; k++) {
      const prix = comp[k] * mNeuve, chi = monde.chantier[k];
      const surplus = (ce - 1) * prix;
      chi[j] = chi[i] - prix - surplus; chi[i] = 0; cu.construit[k] += prix;
      if (surplus > 0) { cu.pertes[k] += surplus; monde.brule[k] += surplus; if (k === 0) org.etatJ2.comptes[CG_AUTRE] += surplus; }
      const cap = P.capacite[k], phi = monde.phi[k], Ci = (cap * m[i] + P.capaciteVeine[k] * vol[i]) * monde.facteurC[i], Cj = cap * mNeuve;
      const pm = Ci * phi[i] / (Ci + Cj); phi[i] = pm; phi[j] = pm;
    }
  }
  // une pointe qui n'a pas sa cellule (prise par une autre, égalité, coin) cesse d'être une pointe
  for (let a = 0; a < nD; a++) {
    const i = demandeurs[a], j = i + voisin[bdir[i]], gagne = (proprio[j] === proprio[i]) & (qui[j] === i), f = front[i];
    front[i] = gagne === 1 ? f : 0;
  }
  for (let a = 0; a < nC; a++) { const j = cibles[a]; valeur[j] = -1; qui[j] = -1; egal[j] = 0; annule[j] = 0; }
  const vo = T.valeurOrg, NN = monde.N;
  for (let a = 0; a < nC; a++) { const j = cibles[a]; for (let o = 1; o <= ORGANISMES_MAX; o++) vo[o * NN + j] = -1; }
  T.nCibles = 0; T.nDemandeurs = 0;
}

/**
 * Étape du tic, phase 1 des morts : relevé des cellules trop maigres (biomasse à mMort ou dessous), sans branche, par
 * numéro d'organisme croissant et à rebours de chaque liste (l'ordre dans lequel elles meurent : une mort met la
 * dernière cellule de la liste à sa place, déjà vue), marquées (T.mourante : leguer ne leur donne rien). Elles meurent à
 * l'étape suivante (enterrer). Les deux étapes sont séparées pour qu'un appel jamais vu ne désoptimise pas le relevé à
 * la première mort, qui survient souvent après plusieurs minutes (consigne 10 c) : enterrer, appelée depuis la boucle
 * des étapes, n'est pas incorporée au relevé et n'a presque rien à faire tant qu'aucune cellule ne meurt.
 * (T2b-1b) Une cellule d'un bras qui se rentre attend son tour (retenir).
 */
export function releverMorts(monde) {
  const O = monde.organismes, T = monde.travail, morts = T.morts, fin = T.mortsFin, mourante = T.mourante, m = monde.m;
  let nM = 0;
  for (let id = 1; id < O.length; id++) {
    const org = O[id], mMort = org.P.mMort, liste = org.liste;
    for (let a = org.n - 1; a >= 0; a--) { const i = liste[a], meurt = m[i] > mMort ? 0 : 1; morts[nM] = i; nM += meurt; mourante[i] = meurt; }
    fin[id] = nM = retenir(monde, id, id > 1 ? fin[id - 1] : 0, nM);
  }
}
/** (T3-2) 1 si la cellule i touche, par un pas ouvert, une cellule de l'organisme `id` de rang plus bas qu'elle (le corps qui reste a le rang 0). */
function basse(monde, id, i) {
  const { rendue, proprio, voisin } = monde, r = rendue[i]; let b = 0;
  for (let d = 0; d < 8; d++) { const j = i + voisin[d]; b |= (proprio[j] === id) & (rendue[j] < r) & ouverte(monde, i, d); }
  return b;
}
/**
 * (T2b-1b, point 5) Un bras rentré part par le bout : parmi les morts relevées de l'organisme `id` (de `debut` à `nM`), une cellule rendue attend, sous le seuil,
 * que les cellules rendues de rang plus haut qui la touchent soient parties (`rendue` : son rang depuis la fourche, rendre.js) ; ses réserves passent ainsi de
 * proche en proche au corps. Forme d'avant : le milieu, plus fin, mourait le premier ; le bout se déliait, et 21 S sur 44 tombaient au sol (docs/v2/s1/lot-t2b-1b.md).
 * (T3-2) Un bras rendu par sa structure porte les mêmes rangs, et part de même. À rang égal, une cellule qui a encore une voisine plus basse attend celle qui n'en a plus (une rivale
 * a pris un coin, la diagonale s'est fermée) : mortes ensemble, la seconde n'avait plus personne à qui léguer, et 42 S tombaient au sol. Rend le nombre de morts gardées. Le dernier tour est un essai sur une vivante, sans effet,
 * comme celui d'enterrer : la boucle est vue avant la première mort.
 */
function retenir(monde, id, debut, nM) {
  const { morts, mourante } = monde.travail, { rendue, proprio, voisin } = monde;
  let n = debut;
  for (let a = debut; a <= nM; a++) {
    const i = morts[a], r = rendue[i], vraie = a < nM ? 1 : 0;
    let tenue = 0;
    const appui = basse(monde, id, i);
    for (let d = 0; d < 8; d++) { const j = i + voisin[d], seule = appui & (1 - basse(monde, id, proprio[j] === id ? j : i)); tenue |= (proprio[j] === id) & (r > 0) & ((rendue[j] > r) | ((rendue[j] === r) & ouverte(monde, i, d) & seule)); }
    const part = vraie * (1 - tenue);
    morts[n] = i; n += part; mourante[i] = part + (1 - vraie) * mourante[i];
  }
  return n;
}

/**
 * Étape du tic, phase 2 des morts : d'abord le refuge des cœurs dont la cellule est relevée (coeur.js, refugierCoeurs),
 * puis les cellules relevées par releverMorts meurent (corps.js), par numéro d'organisme croissant, puis leurs marques
 * s'effacent. Puis un essai de leguer sur une cellule vivante (la première du premier
 * organisme qui en a), qui ne change rien : leguer est ainsi appelée à chaque tic et optimisée bien avant les premières
 * morts, souvent tardives ; sinon chaque mort serait calculée par l'interpréteur, qui met en boîte chaque nombre à
 * virgule (une allocation).
 */
export function enterrer(monde) {
  const O = monde.organismes, T = monde.travail, morts = T.morts, fin = T.mortsFin, mourante = T.mourante;
  let a = 0, essai = 0;
  // refuge : un cœur dont la cellule va mourir de maigreur passe d'abord sur sa voisine la plus épaisse (coeur.js)
  refugierCoeurs(monde);
  causeMort(monde, CAUSES_RUPTURE.atrophie);   // (sprint S1, § 2.16 : la cause d'une rupture du joueur ; rupture.js)
  for (let id = 1; id < O.length; id++) { const org = O[id], f = fin[id]; for (; a < f; a++) if (mourante[morts[a]] === 1) mourir(monde, org, morts[a]); }   // (274 : refugierCoeurs rend celle d'un cœur à ta merci)
  causeMort(monde, 0);
  for (let b = 0; b < a; b++) mourante[morts[b]] = 0;
  for (let id = 1; id < O.length; id++) { const org = O[id]; if (essai === 0 && org.n > 0) { leguer(monde, org, org.liste[0], 0); essai = 1; } }
}
