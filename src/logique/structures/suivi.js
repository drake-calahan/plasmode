// PLASMODE v2 — structures du réseau : le suivi d'identité (port de suivre, detecter.mjs § 5) et ses événements.
// Une piste est une structure suivie d'une passe à l'autre ; elle vit dans org.structPistes (NF champs, ordre de
// création) et son empreinte dans org.structCellules. Pour chaque type, dans l'ordre du registre :
//   1. appariement des candidats de la passe aux pistes : par clé (delta : son gisement), sinon par recouvrement — les
//      empreintes des pistes sont peintes dans une carte (dilatées de 0 à 2 cellules selon le type), chaque candidat
//      compte ses cellules sur chaque piste, une paire est retenue si ce compte atteint `recouvrement` × la plus petite des
//      deux empreintes, et les paires sont prises par recouvrement décroissant (tri stable : à égalité, ordre des
//      candidats puis des pistes) ;
//   2. les candidats forts restants ouvrent des pistes ;
//   3. bilan de chaque piste : confirmation (annonce) après `confirme` observations fortes et la tenue du type, sursis
//      (le même pour tous les types : D5), mémoire latente, fin immédiate d'une structure absente coupée ou morte (D5),
//      reprise d'identité, changement de classe, fin ;
//      une structure finie reste une piste éteinte (invisible, jamais appariée) dont le nom est réservé `memoireNom`
//      passes : la même structure qui revient (même clé, ou `renom` de chaque empreinte à une cellule près) le reprend.
// Puis les démentis (deux structures contraires visibles — coupe et boucle, tronc et empreinte — ne sont jamais
// affichées l'une sur l'autre : celle qui est en sursis quitte la liste quand l'autre est observée).
// Enfin les pistes finies sont retirées et les empreintes rangées de nouveau, sans trou (ordre de création conservé).
// Une passe où la détection d'un type est incomplète (capacité débordée : graphe, gisements que touche l'organisme,
// faces, candidats, paires) n'annonce rien de neuf pour lui : les pistes appariées sont mises à jour ; aucune n'est
// ouverte, confirmée, ne revient ni ne change de classe, et aucun événement de ce type n'est publié. Une structure
// annoncée et absente compte pourtant son absence : après le sursis elle quitte la liste visible (latente) ; sa fin
// attend une passe complète (le débordement peut la cacher sans qu'elle ait disparu), elle garde donc son identité si
// elle revient. Une piste non confirmée (invisible) attend telle quelle.

import { NA, NT, TYPES, T_TRONC, T_BOUCLE, T_EMPREINTE, T_FRAGMENT, valeurAttribut, attribut } from './types.js';
import {
  E_NPISTES, E_NCELLULES, E_COMPTEUR, E_PREMIER, NT_J1, NF, P_TYPE, P_NUM, P_T0, P_TVU, P_VUES, P_FORTES, P_MANQUES, P_CONFIRME,
  P_LATENT, P_VU, P_ABSORBE, P_FINI, P_CLE, P_CLASSE, P_CLASSE_VUE, P_CLASSE_N, P_CLASSE_OBS, P_PART, P_FLUX, P_FLUX_REF, P_TABSENT,
  P_DEB, P_N, P_FORT, P_CAND, P_ETEINTE, P_VIVANTES, P_A, vueEtat, entierEtat, entierSigneEtat,
} from './etat.js';

const STAMP_MAX = 1 << 30;
const A_FLUX = attribut(T_TRONC, 'flux'), A_PART = attribut(T_TRONC, 'part');

/** Le suivi de l'organisme en cours (X.id) pour cette passe. */
export function suivre(monde, X, org) {
  // (le nombre de pistes lu par mots : une fois par passe, suivre peut rester sans code optimisé ; décision 60, etat.js)
  const S = org.structEtat, Pi = org.structPistes, np = entierEtat(vueEtat(X, S), S, E_NPISTES);
  for (let k = 0; k < np; k++) { const b = k * NF; Pi[b + P_VU] = 0; Pi[b + P_CAND] = -1; Pi[b + P_ABSORBE] = 0; Pi[b + P_FINI] = 0; }
  X.npAvant = np;                       // les pistes de rang ≥ npAvant sont ouvertes à cette passe (rangement)
  for (let ty = 0; ty < NT; ty++) {
    apparier(X, org, ty);
    ouvrir(X, org, ty);
    bilan(monde, X, org, ty);
  }
  if (X.P.dementis) dementir(X, org);
  compacter(monde, X, org);
}

// ------------------------------------------------------------------------------------------------- appariement

/** Lie la piste k au candidat c : observation de la passe (attributs, force, classe) ; l'empreinte est rangée à la fin. */
function lier(X, Pi, k, c) {
  const b = k * NF;
  Pi[b + P_VU] = 1; Pi[b + P_CAND] = c; X.cPris[c] = 1; Pi[b + P_FORT] = X.cFort[c]; Pi[b + P_CLASSE_OBS] = X.cClasse[c];
  // Les attributs (décimaux) sont copiés par mots de 16 bits, entiers que tout étage du moteur lit sans les mettre en
  // boîte. Copiés comme décimaux, ils allouaient 16 octets chacun (176 par piste liée) quand l'appel passait par une
  // version de lier ni compilée ni intégrée à l'appelant, ce qui dépend de l'ordre des compilations en tâche de fond
  // (essai R2 : une partie sur trois sous charge, passes 448 et suivantes, après deux Veines en déclin).
  const src = X.cA16, dst = vuePistes(X, Pi), d0 = 4 * (b + P_A), s0 = 4 * NA * c;
  for (let r = 0; r < 4 * NA; r++) dst[d0 + r] = src[s0 + r];
}
/** Vue en mots de 16 bits de org.structPistes (Pi), gardée par numéro d'organisme ; refaite si le tableau a changé. */
function vuePistes(X, Pi) {
  const id = X.id & 7, sources = X.vuesPistesSrc;
  if (sources[id] !== Pi) { sources[id] = Pi; X.vuesPistes[id] = new Uint16Array(Pi.buffer, Pi.byteOffset, 4 * Pi.length); }
  return X.vuesPistes[id];
}

/** Peint la cellule q dilatée de r (0 : elle seule ; 1 : ses 8 voisines ; 2 : le carré 5 × 5) avec le tampon st. */
function peindre(X, q, r, st, val) {
  const carteSt = X.carteSt, carteVal = X.carteVal;
  if (r === 0) { carteSt[q] = st; carteVal[q] = val; return; }
  if (r === 1) { const o8 = X.o8; carteSt[q] = st; carteVal[q] = val; for (let d = 0; d < 8; d++) { const z = q + o8[d]; carteSt[z] = st; carteVal[z] = val; } return; }
  // (bornes calculées à chaque appel, puis choisies : au bord droit ou au bord bas de la maille, la première dilatation
  // désoptimisait l'appariement, qui ne l'avait jamais vue — graphe gélosé, cahier du jalon 1, § 7.4, lot 0b, tâche 12)
  const L1 = X.L - 1, H1 = X.H - 1, x = q % X.L, y = (q / X.L) | 0, x0 = x - r, x1 = x + r, y0 = y - r, y1 = y + r;
  const xa = x0 < 0 ? 0 : x0, xb = x1 > L1 ? L1 : x1, ya = y0 < 0 ? 0 : y0, yb = y1 > H1 ? H1 : y1, L = X.L;
  for (let yy = ya; yy <= yb; yy++) for (let xx = xa; xx <= xb; xx++) { const z = yy * L + xx; carteSt[z] = st; carteVal[z] = val; }
}
function tamponCarte(X) { let st = ++X.stCarte; if (st >= STAMP_MAX) { X.carteSt.fill(0); st = X.stCarte = 1; } return st; }

function apparier(X, org, ty) {
  const S = org.structEtat, Pi = org.structPistes, Ce = org.structCellules, np = S[E_NPISTES], nc = X.nCand2, cType = X.cType, lt = X.listeType;
  let nT = 0, nC = 0;
  for (let k = 0; k < np; k++) if (Pi[k * NF + P_TYPE] === ty && !Pi[k * NF + P_ETEINTE]) lt[nT++] = k;   // une piste éteinte n'est jamais appariée
  for (let c = 0; c < nc; c++) if (cType[c] === ty) nC++;
  if (!nT || !nC) return;
  const { cCle, cPris, cDeb, cN, cPool, carteSt, carteVal, votes, votants, paires } = X;
  if (TYPES[ty].cle) {
    for (let c = 0; c < nc; c++) {
      if (cType[c] !== ty) continue;
      // la première piste libre de même clé ; la liste est lue en entier (sans sortie de boucle à la première trouvée : un
      // deuxième delta qu'une partie fait naître ne désoptimise pas la boucle que la chauffe a apprise avec un seul)
      let m = -1;
      for (let j = 0; j < nT; j++) { const k = lt[j], b = k * NF; if (m < 0 && Pi[b + P_CLE] === cCle[c] && !Pi[b + P_VU]) m = k; }
      if (m >= 0) lier(X, Pi, m, c);
    }
    return;
  }
  // empreintes des pistes peintes, dilatées (une piste plus récente recouvre une plus ancienne là où leurs dilatations se
  // touchent), puis leurs cellules propres par-dessus : deux structures parallèles à deux cellules l'une de l'autre (de
  // part et d'autre d'un mur mince) gardent chacune les votes de leurs propres cellules
  const st = tamponCarte(X), r = TYPES[ty].dilate;
  for (let j = 0; j < nT; j++) { const b = lt[j] * NF, d0 = Pi[b + P_DEB], n = Pi[b + P_N]; for (let a = 0; a < n; a++) peindre(X, Ce[d0 + a], r, st, j + 1); }
  if (r > 0) for (let j = 0; j < nT; j++) { const b = lt[j] * NF, d0 = Pi[b + P_DEB], n = Pi[b + P_N]; for (let a = 0; a < n; a++) { const q = Ce[d0 + a]; carteSt[q] = st; carteVal[q] = j + 1; } }
  // votes des candidats (seules les pistes touchées sont lues puis remises à zéro, dans l'ordre des pistes) ; paires
  const PMAX = X.P.maxPaires, rec = X.P.recouvrement; let npa = 0;
  for (let j = 0; j < nT; j++) votes[j] = 0;
  for (let c = 0; c < nc; c++) {
    if (cType[c] !== ty) continue;
    const d0 = cDeb[c], n = cN[c]; let nv = 0;
    for (let a = 0; a < n; a++) { const q = cPool[d0 + a]; if (carteSt[q] === st) { const j = carteVal[q] - 1; if (votes[j]++ === 0) votants[nv++] = j; } }
    for (let a = 1; a < nv; a++) { const j = votants[a]; let b = a - 1; while (b >= 0 && votants[b] > j) { votants[b + 1] = votants[b]; b--; } votants[b + 1] = j; }
    for (let a = 0; a < nv; a++) {
      const j = votants[a], v = votes[j]; votes[j] = 0;
      const nk = Pi[lt[j] * NF + P_N], mn = n < nk ? n : nk;
      if (v >= rec * mn) {
        if (npa < PMAX) { paires[3 * npa] = v; paires[3 * npa + 1] = c; paires[3 * npa + 2] = lt[j]; npa++; }
        else { X.debordePaires++; X.debordeType[ty] = 1; }
      }
    }
  }
  if (npa > X.nPaires) X.nPaires = npa;                       // usage de la passe (le plus grand des types), pour la mesure des plafonds
  // tri par insertion, stable, par recouvrement décroissant ; puis appariement glouton
  for (let a = 1; a < npa; a++) {
    const v = paires[3 * a], c = paires[3 * a + 1], k = paires[3 * a + 2]; let b = a - 1;
    while (b >= 0 && paires[3 * b] < v) { paires[3 * b + 3] = paires[3 * b]; paires[3 * b + 4] = paires[3 * b + 1]; paires[3 * b + 5] = paires[3 * b + 2]; b--; }
    paires[3 * b + 3] = v; paires[3 * b + 4] = c; paires[3 * b + 5] = k;
  }
  for (let a = 0; a < npa; a++) { const c = paires[3 * a + 1], k = paires[3 * a + 2]; if (cPris[c] || Pi[k * NF + P_VU]) continue; lier(X, Pi, k, c); }
}

/** Les candidats forts restants ouvrent des pistes (sauf passe débordée pour ce type ; table pleine : compté). */
function ouvrir(X, org, ty) {
  if (X.debordeType[ty]) return;
  const S = org.structEtat, Pi = org.structPistes, nc = X.nCand2, { cType, cPris, cFort, cCle, cClasse, cN } = X, T = X.tic;
  let np = S[E_NPISTES];
  for (let c = 0; c < nc; c++) {
    if (cType[c] !== ty || cPris[c] || !cFort[c]) continue;
    if (np >= X.TP) { X.debordePistes++; continue; }
    const b = np * NF; for (let f = 0; f < NF; f++) Pi[b + f] = 0;
    Pi[b + P_TYPE] = ty; Pi[b + P_T0] = T; Pi[b + P_TVU] = T; Pi[b + P_CLE] = cCle[c]; Pi[b + P_CLASSE] = cClasse[c]; Pi[b + P_CLASSE_VUE] = -1;
    Pi[b + P_N] = cN[c];
    lier(X, Pi, np, c); np++;
  }
  S[E_NPISTES] = np;
}

// ------------------------------------------------------------------------------------------------- bilan

/** Empreinte de la piste k : celle de son candidat si elle a été vue à cette passe, sinon celle qui est rangée. */
// (les entiers des pistes y sont lus par mots, décision 91 b, J2-43 b : renommer et reprendre, rares, ne sont souvent pas
// compilées, et chaque élément d'un Float64Array qu'elles lisaient était mis en boîte)
function empreinteDe(X, org, k, sortie) {
  const Pi = org.structPistes, vP = vuePistes(X, Pi), b = k * NF, c = entierSigneEtat(vP, Pi, b + P_CAND);
  if (c >= 0) { sortie.t = X.cPool; sortie.deb = X.cDeb[c]; sortie.n = X.cN[c]; }
  else { sortie.t = org.structCellules; sortie.deb = entierEtat(vP, Pi, b + P_DEB); sortie.n = entierEtat(vP, Pi, b + P_N); }
}
const EMP_P = { t: null, deb: 0, n: 0 }, EMP_Q = { t: null, deb: 0, n: 0 };

// Reprise d'identité : piste latente du même type (confirmée, absente depuis plus que le sursis, pas revenue d'elle-même
// à cette passe) dont l'empreinte dilatée couvre au moins `reprise` des cellules de la piste k (sur la plus petite des
// deux) ; rend la meilleure (le plus de cellules communes ; à égalité, la plus ancienne) ou −1. Rare : appelée quand une
// piste est confirmée.
function reprendre(X, org, ty, k) {
  const S = org.structEtat, Pi = org.structPistes, np = S[E_NPISTES], r = TYPES[ty].dilate, rep = X.P.reprise, carteSt = X.carteSt;
  empreinteDe(X, org, k, EMP_P);
  const tp = EMP_P.t, dp = EMP_P.deb, npc = EMP_P.n;
  let meilleure = -1, meilleurV = 0;
  for (let q = 0; q < np; q++) {
    const b = q * NF;
    if (q === k || Pi[b + P_TYPE] !== ty || !Pi[b + P_CONFIRME] || !Pi[b + P_LATENT] || Pi[b + P_VU] || Pi[b + P_ABSORBE] || Pi[b + P_FINI] || Pi[b + P_ETEINTE]) continue;
    empreinteDe(X, org, q, EMP_Q);
    const st = tamponCarte(X), tq = EMP_Q.t, dq = EMP_Q.deb, nq = EMP_Q.n;
    for (let a = 0; a < nq; a++) peindre(X, tq[dq + a], r, st, 1);
    // le compte et le choix sans branche : la chauffe ne fait aucune reprise depuis la tâche 13 du lot 0b (son avancée
    // finit et renaît), et la première reprise d'une partie désoptimisait reprendre (partie de référence graine 8, tic
    // 2 200 : un compte qui n'avait jamais été incrémenté)
    let n = 0; for (let a = 0; a < npc; a++) n += carteSt[tp[dp + a]] === st ? 1 : 0;
    const mn = npc < nq ? npc : nq, mieux = (n >= rep * mn ? 1 : 0) & (n > meilleurV ? 1 : 0);
    meilleure = mieux === 1 ? q : meilleure; meilleurV = mieux === 1 ? n : meilleurV;
  }
  return meilleure;
}

// Nom réservé : piste éteinte du même type (structure finie depuis au plus memoireNom passes) qui est la même structure
// que la piste k — même clé pour un type à clé (delta : son gisement), sinon au moins `renom` des cellules de chacune
// des deux empreintes à une cellule près de l'autre ; rend la meilleure (le plus de cellules communes ; à égalité, la
// plus ancienne) ou −1. Rare : appelée quand une piste est confirmée sans reprise.
// (renommer ne lit ni ne calcule de décimal, décision 91 b, J2-43 b : les entiers de l'état et des pistes sont lus par
// mots, et la part renom est jugée par auMoinsPart ; avant, chaque élément lu, renom et le produit ren · n étaient mis en
// boîte quand elle n'était pas compilée)
function renommer(X, org, ty, k) {
  const S = org.structEtat, Pi = org.structPistes, vP = vuePistes(X, Pi), np = entierEtat(vueEtat(X, S), S, E_NPISTES), P = X.P, carteSt = X.carteSt, cle = TYPES[ty].cle === true;
  empreinteDe(X, org, k, EMP_P);
  const tp = EMP_P.t, dp = EMP_P.deb, npc = EMP_P.n;
  let meilleure = -1, meilleurV = -1;
  for (let q = 0; q < np; q++) {
    const b = q * NF;
    if (q === k || entierEtat(vP, Pi, b + P_TYPE) !== ty || entierEtat(vP, Pi, b + P_ETEINTE) === 0 || entierEtat(vP, Pi, b + P_ABSORBE) !== 0
      || entierEtat(vP, Pi, b + P_FINI) !== 0) continue;
    const memeCle = entierSigneEtat(vP, Pi, b + P_CLE) === entierSigneEtat(vP, Pi, k * NF + P_CLE);      // lu pour tous les types (le premier delta renommé d'une partie ne désoptimise rien)
    if (cle) { if (memeCle) { meilleure = q; break; } continue; }
    empreinteDe(X, org, q, EMP_Q);
    const tq = EMP_Q.t, dq = EMP_Q.deb, nq = EMP_Q.n;
    let st = tamponCarte(X); for (let a = 0; a < nq; a++) peindre(X, tq[dq + a], 1, st, 1);
    let n = 0; for (let a = 0; a < npc; a++) if (carteSt[tp[dp + a]] === st) n++;
    if (auMoinsPart(P, n, npc) === 0) continue;
    st = tamponCarte(X); for (let a = 0; a < npc; a++) peindre(X, tp[dp + a], 1, st, 1);
    let m = 0; for (let a = 0; a < nq; a++) if (carteSt[tq[dq + a]] === st) m++;
    if (auMoinsPart(P, m, nq) === 1 && n > meilleurV) { meilleure = q; meilleurV = n; }
  }
  return meilleure;
}
// 1 si n ≥ renom · total (n et total entiers), 0 sinon
function auMoinsPart(P, n, total) { return n >= P.renom * total ? 1 : 0; }

// Sursis selon D5 (cahier du jalon 1, § 7.4, lot 0b, tâche 13) : une structure annoncée et absente reste visible tant que
// son absence ne dépasse pas `sursis` passes (10), quel que soit son type ; latente ensuite jusqu'à sursis + memoire passes
// (25 ; sursis + memoireCoupe pour Pont et Charnière, 55), elle finit au-delà, datée de sa dernière observation. Elle finit
// aussitôt, datée de même, si une cellule de son empreinte est morte ou si une arête entre deux de ses cellules a été coupée
// depuis cette observation (coupee). Les démentis restent (dementir). La révision 3 gardait 4 passes de sursis pour les
// types autres que Tronc, Pont et Charnière, et remettait la fin immédiate au J2 : D5 l'emporte.
function bilan(monde, X, org, ty) {
  const P = X.P, S = org.structEtat, Pi = org.structPistes, np = S[E_NPISTES], T = X.tic, dt = monde.dt, Ty = TYPES[ty];
  const grace = P.sursis, limite = grace + (Ty.coupe ? P.memoireCoupe : P.memoire), tenue = Math.round((Ty.lent ? P.tenue : Ty.bref ? 0 : P.dureeMin) / dt);
  const finCourte = Math.round(P.finCourte / dt), deborde = X.debordeType[ty] !== 0, lam = P.troncLissage, imm = P.finImmediate !== 0;
  const partEntree = P.troncPart, partBas = P.troncPartBas, garde0 = P.troncGarde, raz = Ty.bref ? 1 : 0;   // (lus une fois : aucun accès nommé qu'un premier tronc absent ferait voir au moteur)
  for (let k = 0; k < np; k++) {
    const b = k * NF; if (Pi[b + P_TYPE] !== ty || Pi[b + P_ABSORBE] || Pi[b + P_FINI]) continue;
    if (Pi[b + P_ETEINTE]) { if (++Pi[b + P_MANQUES] > limite + P.memoireNom) Pi[b + P_FINI] = 1; continue; }   // nom oublié
    let vu = Pi[b + P_VU] !== 0; const manques = Pi[b + P_MANQUES];
    // tronc : part et flux lissés ; un tronc n'est perdu que si sa part lissée passe sous troncPartBas, sauf s'il porte
    // encore troncGarde du flux qu'il portait à sa confirmation
    if (vu && ty === T_TRONC) {
      const part = Pi[b + P_A + A_PART], flux = Pi[b + P_A + A_FLUX];
      if (Pi[b + P_VUES] === 0) { Pi[b + P_PART] = part; Pi[b + P_FLUX] = flux; }
      else { Pi[b + P_PART] = (1 - lam) * Pi[b + P_PART] + lam * part; Pi[b + P_FLUX] = (1 - lam) * Pi[b + P_FLUX] + lam * flux; }
      // les trois termes sont lus à chaque passe (une part qui passe sous le seuil pour la première fois ne désoptimise rien).
      // Hystérésis de retour (R8, cahier du jalon 2, § 7.3, tâche 1) : un tronc absent (en sursis ou latent) ne revient
      // que si sa part lissée passe de nouveau le seuil d'entrée troncPart, et la garde ne vaut que pour un tronc présent ;
      // sans elle, une part qui oscille autour de troncPartBas faisait sortir le tronc de la liste et l'y ramenait
      const absent = Pi[b + P_MANQUES] > 0 ? 1 : 0, seuil = absent === 1 ? partEntree : partBas;
      const bas = Pi[b + P_PART] < seuil, confirme = Pi[b + P_CONFIRME] !== 0;
      const garde = ((Pi[b + P_FLUX] >= garde0 * Pi[b + P_FLUX_REF] ? 1 : 0) & (1 - absent)) === 1;
      const perdu = !deborde && bas && !(confirme && garde); if (perdu) vu = false;
      Pi[b + P_VU] = perdu ? 0 : Pi[b + P_VU];
    }
    // type bref (la Veine en déclin) : ses observations fortes ne comptent que consécutives tant qu'il n'est pas annoncé
    // (une observation faible remet le compte à zéro : « pendant 3 passes ») ; lu sans branche
    if (vu) { Pi[b + P_TVU] = T; Pi[b + P_VUES]++; const fo = Pi[b + P_FORT] !== 0 ? 1 : 0; Pi[b + P_FORTES] = fo * (Pi[b + P_FORTES] + 1) + (1 - fo) * (raz * (1 - Pi[b + P_CONFIRME]) === 1 ? 0 : Pi[b + P_FORTES]); Pi[b + P_MANQUES] = 0; }
    if (deborde) {                      // détection incomplète : l'absence d'une structure annoncée compte (elle quitte la
      if (!vu && Pi[b + P_CONFIRME]) {  // liste visible après le sursis, ou aussitôt si elle a été coupée), sa fin attend une
        Pi[b + P_MANQUES]++;            // passe complète ; une piste non confirmée (invisible) attend telle quelle
        const coupe = imm && coupee(monde, X, org, k);
        if ((Pi[b + P_MANQUES] > grace || coupe) && !Pi[b + P_LATENT]) { Pi[b + P_LATENT] = 1; Pi[b + P_TABSENT] = Pi[b + P_TVU]; }
      }
      continue;
    }
    if (vu && Pi[b + P_LATENT]) {        // retour annoncé après la mémoire latente ; une structure cachée par un démenti qui
      Pi[b + P_LATENT] = 0;               // revient avant la fin de son sursis revient sans événement, comme dans le sursis
      if (manques > grace) evenement(monde, X, org, 'retour', 3, ty, b, Pi[b + P_TVU], null, 'absence', (T - Pi[b + P_TABSENT]) * dt);
    }
    if (!vu) {
      Pi[b + P_MANQUES]++;
      const confirmee = Pi[b + P_CONFIRME] !== 0, coupe = confirmee && imm && coupee(monde, X, org, k);
      if (confirmee && Pi[b + P_MANQUES] > grace && !Pi[b + P_LATENT]) { Pi[b + P_LATENT] = 1; Pi[b + P_TABSENT] = Pi[b + P_TVU]; }
      if (!confirmee || Pi[b + P_MANQUES] > limite || coupe) {
        if (Pi[b + P_CONFIRME]) {        // la fin est datée de la dernière observation, et sa durée aussi
          const vie = Pi[b + P_TVU] - Pi[b + P_T0];
          evenement(monde, X, org, 'fin', vie < finCourte ? 3 : Ty.poids, ty, b, Pi[b + P_TVU], vie * dt, 'cause', ty === T_FRAGMENT ? causeFragment(monde, X, org, k) : null);
          if (P.memoireNom > 0) { Pi[b + P_ETEINTE] = 1; continue; }   // éteinte : son nom reste réservé
        }
        Pi[b + P_FINI] = 1; continue;
      }
      continue;
    }
    // vue à cette passe : classe observée (tronc : d'après sa part lissée, avec hystérésis)
    let cl = Pi[b + P_CLASSE_OBS];
    if (ty === T_TRONC) cl = Pi[b + P_CLASSE] === 1 ? (Pi[b + P_PART] < P.arterePartBas ? 0 : 1) : (Pi[b + P_PART] >= P.arterePart ? 1 : 0);
    if (!Pi[b + P_CONFIRME]) {
      Pi[b + P_CLASSE] = cl;
      if (Pi[b + P_FORTES] >= P.confirme && T - Pi[b + P_T0] >= tenue) {
        Pi[b + P_CONFIRME] = 1; Pi[b + P_FLUX_REF] = Pi[b + P_FLUX];
        // reprise (qr) : même identité, même naissance, « T3 réapparaît » plutôt que « nouveau tronc T7 » ; sinon nom repris
        // (qn) : la même structure revient après sa fin, son nom et une vie neuve (naissance à cette piste). Un seul chemin
        // pour les deux : la naissance est celle de la piste reprise (qr) ou la sienne (qn), lue sans branche ; une reprise
        // qu'une partie fait pour la première fois ne désoptimise donc pas le bilan (la chauffe ne fait que des noms repris).
        const qr = Ty.cle || !(P.reprise > 0) ? -1 : reprendre(X, org, ty, k);
        const qn = qr >= 0 || !(P.memoireNom > 0) ? -1 : renommer(X, org, ty, k), q = qr >= 0 ? qr : qn;
        if (q >= 0) {
          const bq = q * NF, b0 = qr >= 0 ? bq : b; Pi[b + P_NUM] = Pi[bq + P_NUM]; Pi[b + P_T0] = Pi[b0 + P_T0]; Pi[bq + P_ABSORBE] = 1;
          evenement(monde, X, org, 'retour', 3, ty, b, T, null, 'absence', (T - Pi[bq + P_TABSENT]) * dt);
          continue;
        }
        // compteurs du type : structEtat pour les types du J1, org.structJ2 pour ceux du J2 (premier tic + 1 ; etat.js)
        const neuf = ty >= NT_J1, Sx = neuf ? org.structJ2 : S, kc = neuf ? 2 * (ty - NT_J1) : E_COMPTEUR + ty, kp = neuf ? kc + 1 : E_PREMIER + ty, dp = neuf ? 1 : 0;
        Pi[b + P_NUM] = ++Sx[kc];
        if (Sx[kp] - dp < 0) { Sx[kp] = T + dp; evenement(monde, X, org, 'premier', 1, ty, b, T, null, null, null); }
        else evenement(monde, X, org, 'naissance', Ty.poids, ty, b, T, null, null, null);
      }
    } else if (cl !== Pi[b + P_CLASSE]) {
      if (Pi[b + P_CLASSE_VUE] === cl) Pi[b + P_CLASSE_N]++; else { Pi[b + P_CLASSE_VUE] = cl; Pi[b + P_CLASSE_N] = 1; }
      if (Pi[b + P_CLASSE_N] >= P.classeDelai) {
        const avant = Pi[b + P_CLASSE]; Pi[b + P_CLASSE] = cl; Pi[b + P_CLASSE_VUE] = -1; Pi[b + P_CLASSE_N] = 0;
        evenement(monde, X, org, 'classe', Ty.poidsClasse[cl], ty, b, T, null, 'avant', Ty.classes[avant]);
      }
    } else { Pi[b + P_CLASSE_VUE] = -1; Pi[b + P_CLASSE_N] = 0; }
  }
}

// Fin immédiate (D5) : la piste k, absente, a-t-elle perdu depuis sa dernière observation (P_TVU) une cellule ou une arête
// de son empreinte rangée ? Une cellule est morte si elle n'est plus à l'organisme ou si elle y est née de nouveau
// (monde.ne > P_TVU) : le compte des cellules de l'empreinte qui étaient à l'organisme, nées au plus tard à P_TVU, ne peut
// que baisser, et il baisse dès que l'une d'elles meurt (P_VIVANTES, fait au rangement ; une cellule de site qui n'était
// pas au corps n'y compte pas). Une arête est coupée si elle s'est fermée : entre deux cellules vivantes de l'organisme,
// un côté reste ouvert (les murs ne changent pas), une diagonale se ferme quand une cellule d'un autre organisme prend
// l'un de ses coins (monde.js, fermerCoins) — née depuis l'observation, alors que l'autre coin n'en était pas une. Tout est
// lu sans court-circuit : la première structure coupée d'une partie ne désoptimise pas le suivi.
function coupee(monde, X, org, k) {
  const Pi = org.structPistes, Ce = org.structCellules, b = k * NF, d0 = Pi[b + P_DEB], n = Pi[b + P_N], tvu = Pi[b + P_TVU];
  const proprio = monde.proprio, ne = monde.ne, voisin = monde.voisin, pasX = monde.pasX, pasY = monde.pasY, id = X.id, carteSt = X.carteSt;
  const st = tamponCarte(X); let viv = 0, coupe = 0;
  for (let a = 0; a < n; a++) {
    const i = Ce[d0 + a], v = (proprio[i] === id ? 1 : 0) & (ne[i] <= tvu ? 1 : 0);
    viv += v; carteSt[i] = v === 1 ? st : carteSt[i];
  }
  for (let a = 0; a < n; a++) {
    const i = Ce[d0 + a]; if (carteSt[i] !== st) continue;
    for (let d = 4; d < 8; d += 3) {                 // diagonales SE (4) et NE (7) : chaque paire de cellules une fois
      if (carteSt[i + voisin[d]] !== st) continue;
      const ca = i + pasX[d], cb = i + pasY[d], pa = proprio[ca], pb = proprio[cb];
      const ra = (pa !== 0 ? 1 : 0) & (pa !== id ? 1 : 0), rb = (pb !== 0 ? 1 : 0) & (pb !== id ? 1 : 0);
      const na = ne[ca] > tvu ? 1 : 0, nb = ne[cb] > tvu ? 1 : 0;
      coupe |= ((ra & na) | (rb & nb)) & (((ra & (1 - na)) | (rb & (1 - nb))) ^ 1);
    }
  }
  return ((viv < Pi[b + P_VIVANTES] ? 1 : 0) | coupe) !== 0;
}

// Démentis, après le bilan de tous les types : deux structures contraires visibles ne sont jamais affichées l'une sur
// l'autre — une coupe (pont, charnière) et une boucle (une cellule est sur un cycle ou sur un pont, jamais les deux), un
// tronc et une empreinte (une veine porte, ou ne porte plus). Quand l'une est observée à cette passe et que l'autre, en
// sursis, est sur ses cellules, celle en sursis quitte la liste aussitôt (latente, comme au bout du sursis ; elle garde son
// identité, sans événement). « Sur ses cellules » : une cellule commune, ou bien l'empreinte rangée, dilatée comme pour
// l'appariement, couvre au moins `recouvrement` de la plus petite des deux empreintes (squelette décalé d'une cellule ;
// une charnière n'a qu'une cellule, celle de son nœud, qui n'est la cellule d'aucun segment). Une cellule d'un nœud tient
// lieu du nœud entier, c'est-à-dire de toutes ses cellules (etendre) : le disque d'un gisement, dont la cellule du nœud
// est le centre arrondi (une boucle le traverse, ses segments commencent au bord du disque, à plus de deux cellules du
// centre dès le rayon 2), et les jonctions voisines que le nœud a absorbées (fusion par un segment court), avec les
// cellules de ces segments (une boucle qui passe par une jonction absorbée passe par le nœud, parfois à trois cellules du
// disque : cahier du jalon 1, § 7.4, restes du contrôle des structures) ; elle est couverte (ou commune) dès qu'une
// cellule du nœud l'est. Une charnière et une boucle observées toutes deux restent affichées
// toutes deux (un nœud peut séparer des gisements et être sur un cycle) : seule celle qui est en sursis est démentie.
// Une structure observée mais pas encore annoncée ne dément rien : invisible, elle ne contredit pas l'affichage, et une
// boucle qui ne fait que clignoter ne cache pas les ponts qu'elle double.
// Les paires de types contraires sont lues dans des tables, et la visibilité sans court-circuit : toutes les comparaisons
// sont faites à chaque appel, si bien qu'une paire qu'une partie rencontre pour la première fois ne désoptimise pas le
// suivi (la paire tronc–empreinte, absente de la chauffe, le désoptimisait jusque-là pour 200 passes). La visibilité de
// chaque piste est lue une fois, au début, dans dementir même (X.visibles) : lue par une petite fonction appelée de trois
// endroits, elle n'était pas toujours incorporée au code compilé de dementir et tournait sans être compilée, chaque case
// lue mise en boîte (5 Kio sur onze passes sans événement de la partie de référence, vers la 450e ; cahier du jalon 1,
// § 7.4, lot 0b, tâche 12). Un démenti ne change que la piste démentie, qui n'est pas observée : il ne change donc la
// visibilité d'aucune piste lue ensuite.
const CONTRAIRE = new Uint8Array(NT * NT), DEMENTISSABLE = new Uint8Array(NT);
for (let a = 0; a < NT; a++) {
  DEMENTISSABLE[a] = a === T_BOUCLE || a === T_TRONC || a === T_EMPREINTE || TYPES[a].coupe ? 1 : 0;
  for (let c = 0; c < NT; c++) CONTRAIRE[a * NT + c] = (a === T_BOUCLE && TYPES[c].coupe) || (c === T_BOUCLE && TYPES[a].coupe) || (a === T_TRONC && c === T_EMPREINTE) || (a === T_EMPREINTE && c === T_TRONC) ? 1 : 0;
}
const contraire = (ta, tb) => CONTRAIRE[ta * NT + tb] !== 0;
const dementissable = ty => DEMENTISSABLE[ty] !== 0;
// Cellules que vaut la cellule z d'une empreinte, rangées dans X.etendus ; rend leur nombre (au moins 1). La cellule d'un
// nœud de cette passe vaut toutes celles du nœud : le centre d'un site (la cellule de son nœud ; pour des gisements
// collés, il peut n'être sur aucun d'eux) vaut le disque du site, la cellule d'un proto-nœud vaut celles du nœud qui l'a
// absorbé, et un nœud compte, en plus du disque de son site s'il en a un, les cellules chaînées par assembler (ses
// proto-nœuds, ses segments internes). Le centre d'un site hors du graphe vaut encore son disque ; une autre cellule ne
// vaut qu'elle-même. Les lectures sont faites quelle que soit la cellule (indices ramenés à 0) et chaque boucle fait un
// tour au moins (écritures sans effet au-delà du compte et dans la case N) : le premier nœud de gisement, ou le premier
// nœud qui a absorbé une jonction, qu'une partie rencontre dans un démenti ne désoptimise pas le suivi (un nœud de
// gisement le faisait vers la 800e passe de la partie de référence).
function etendre(X, z) {
  const et = X.etendus, siteDeb = X.siteDeb, siteCells = X.siteCells, ncSuiv = X.ncSuiv, N = X.N;
  const g = X.siteCentre[z], vg = X.gNoeud[g < 0 ? 0 : g];                                   // z, centre du site g, de nœud vg
  const a0 = X.noeud[z], a = a0 < 0 ? 0 : a0, vp = X.pnId[a];                               // z, cellule du proto-nœud a0 ?
  const pn = (a0 >= 0 ? 1 : 0) & (a0 < X.nProto ? 1 : 0) & (X.pnCell[a] === z ? 1 : 0);
  const okg = (vg >= 0 ? 1 : 0) & (vg < X.nN ? 1 : 0);
  const v = g >= 0 ? (okg === 1 ? vg : -1) : (pn === 1 ? vp : -1), sv = X.nSite[v < 0 ? 0 : v], s = g >= 0 ? g : (v >= 0 ? sv : -1);
  let n = 0, j = siteDeb[s < 0 ? 0 : s];                                                     // le disque du site s
  const jf = s < 0 ? j : siteDeb[(s < 0 ? 0 : s) + 1];
  do { const dedans = j < jf, y = siteCells[dedans ? j : 0]; et[n] = y; n += dedans ? 1 : 0; j++; } while (j < jf);
  const t0 = X.ncTete[v < 0 ? 0 : v]; let c = v < 0 ? -1 : t0;                              // les cellules chaînées du nœud v
  do { const dedans = c >= 0, q = dedans ? c : N, suiv = ncSuiv[q]; et[n] = q; n += dedans ? 1 : 0; c = dedans ? suiv : -1; } while (c >= 0);
  et[n] = z; return n === 0 ? 1 : n;                                                         // sinon, z seule
}
function dementir(X, org) {
  const S = org.structEtat, Pi = org.structPistes, Ce = org.structCellules, np = S[E_NPISTES], rec = X.P.recouvrement;
  const carteSt = X.carteSt, carteVal = X.carteVal, vis = X.visibles, et = X.etendus, { cDeb, cN, cPool } = X;
  for (let k = 0; k < np; k++) {
    const b = k * NF;
    vis[k] = (Pi[b + P_CONFIRME] !== 0 ? 1 : 0) & (Pi[b + P_LATENT] === 0 ? 1 : 0) & (Pi[b + P_FINI] === 0 ? 1 : 0) & (Pi[b + P_ABSORBE] === 0 ? 1 : 0) & (Pi[b + P_ETEINTE] === 0 ? 1 : 0);
  }
  for (let k = 0; k < np; k++) {
    const b = k * NF, ty = Pi[b + P_TYPE];
    if (!dementissable(ty) || Pi[b + P_VU] || vis[k] === 0) continue;
    let q = 0;                                      // une structure contraire visible et observée à cette passe ?
    for (; q < np; q++) { const bq = q * NF; if (Pi[bq + P_VU] && Pi[bq + P_CAND] >= 0 && vis[q] !== 0 && contraire(ty, Pi[bq + P_TYPE])) break; }
    if (q === np) continue;
    const d0 = Pi[b + P_DEB], n = Pi[b + P_N]; if (n === 0) continue;
    const st = tamponCarte(X), r = TYPES[ty].dilate;
    // l'empreinte en sursis, dilatée (1), puis elle-même (2) ; une cellule d'un nœud vaut toutes celles du nœud
    for (let a = 0; a < n; a++) { const ne = etendre(X, Ce[d0 + a]); for (let j = 0; j < ne; j++) peindre(X, et[j], r, st, 1); }
    for (let a = 0; a < n; a++) { const ne = etendre(X, Ce[d0 + a]); for (let j = 0; j < ne; j++) { const y = et[j]; carteSt[y] = st; carteVal[y] = 2; } }
    let dementie = false;
    for (; q < np && !dementie; q++) {
      const bq = q * NF; if (!Pi[bq + P_VU] || Pi[bq + P_CAND] < 0 || vis[q] === 0 || !contraire(ty, Pi[bq + P_TYPE])) continue;
      const c = Pi[bq + P_CAND], e = cDeb[c], m = cN[c]; let v = 0;
      for (let a = 0; a < m; a++) {
        const ne = etendre(X, cPool[e + a]); let t = 0;                   // 0 libre, 1 couverte, 2 commune
        for (let j = 0; j < ne && t < 2; j++) { const y = et[j]; if (carteSt[y] === st && carteVal[y] > t) t = carteVal[y]; }
        if (t === 2) { dementie = true; break; }
        if (t === 1) v++;
      }
      if (v > 0 && v >= rec * (n < m ? n : m)) dementie = true;
    }
    if (dementie) { Pi[b + P_LATENT] = 1; Pi[b + P_TABSENT] = Pi[b + P_TVU]; }
  }
}

/** Fin d'un fragment : « reuni » si au moins la moitié de ses cellules sont encore à l'organisme, sinon « mort ». */
function causeFragment(monde, X, org, k) {
  empreinteDe(X, org, k, EMP_Q);
  const t = EMP_Q.t, d = EMP_Q.deb, n = EMP_Q.n, proprio = monde.proprio, id = X.id; let viv = 0;
  for (let a = 0; a < n; a++) if (proprio[t[d + a]] === id) viv++;
  return 2 * viv >= n ? 'reuni' : 'mort';
}

/**
 * Publie un événement de structure. `date` : le tic auquel il se rapporte (la dernière observation pour une fin, la passe
 * sinon) ; `depuis` : le tic de naissance de la structure ; `duree` : sa durée de vie en secondes (fin) ou null.
 * `valeurs` : les attributs de la dernière observation (et, pour un tronc, sa part lissée), plus une valeur propre au
 * genre (absence d'un retour en secondes, cause de la fin d'un fragment, classe d'avant un changement).
 */
// L'objet valeurs d'un événement reçoit ses propriétés une à une, toujours dans le même ordre pour un type et un genre
// (attributs, partLissee d'un tronc, puis la valeur propre au genre) : le moteur lui donne une forme par suite de noms, et
// dans chaque forme un champ qui n'a reçu que des nombres serait rangé comme décimal, dans une boîte à part que chaque
// nouvel objet allouerait (16 octets par attribut, en plus du nombre lui-même). Ces formes sont faites ici, au chargement,
// avec des champs quelconques (null, puis un nombre) : chaque valeur y est rangée telle quelle (cahier du jalon 1, § 7.4,
// lot 0b, tâche 12). Sans effet sur ce que voient les lecteurs des événements.
// Noms des valeurs d'un événement, par type : ses attributs, puis la part lissée pour un tronc. Elles sont toutes écrites
// par la même ligne (une écriture par nom, qui a vu tous les types) : une écriture réservée aux troncs n'avait encore rien
// vu quand le moteur compilait evenement dans la chauffe, sur les seules avancées du rodage, et la première annonce d'un
// tronc d'une partie le désoptimisait (exploration graine 8, appel au tic 3 000 : trois essais sur quatre, après la tâche
// 13 du lot 0b, qui fait finir et renaître l'avancée du rodage à chaque cycle au lieu d'y revenir).
const NOMS_EVENEMENT = TYPES.map((t, ty) => t.attributs.concat(ty === T_TRONC ? ['partLissee'] : []));
for (let ty = 0; ty < NT; ty++) for (const cle of [null, 'absence', 'cause', 'avant']) {
  const v = {}, noms = NOMS_EVENEMENT[ty].concat(cle === null ? [] : [cle]);
  for (let r = 0; r < noms.length; r++) { v[noms[r]] = null; v[noms[r]] = 0; }
}

function evenement(monde, X, org, genre, poids, ty, b, date, duree, cle, valeur) {
  const Pi = org.structPistes, Ty = TYPES[ty], noms = NOMS_EVENEMENT[ty], na = Ty.attributs.length, part = Pi[b + P_PART], valeurs = {};
  for (let r = 0; r < noms.length; r++) valeurs[noms[r]] = r < na ? valeurAttribut(ty, r, Pi[b + P_A + r]) : part;
  if (cle !== null && valeur !== null) valeurs[cle] = valeur;
  // l'objet écrit d'un seul tenant, dans l'ordre des champs de publier (tic, type, puis les données), et chaque case de la
  // piste lue une fois : publier recopierait un second objet champ par champ, et l'interpréteur met en boîte chaque nombre
  // lu dans un tableau de décimaux (cahier du jalon 1, § 7.4, lot 0b, tâche 12)
  const numero = Pi[b + P_NUM] | 0, classe = Pi[b + P_CLASSE] | 0, depuis = Pi[b + P_T0] | 0;
  monde.evenements.push({
    tic: monde.tic, type: 'structure', genre, org: X.id, id: Ty.prefixe + numero, numero, structure: Ty.nom, classe: Ty.classes[classe], poids,
    depuis, date, duree, valeurs,
  });
}

// ------------------------------------------------------------------------------------------------- rangement

// Retire les pistes finies ou absorbées (les éteintes restent, dans la limite de la moitié de la place) et range de
// nouveau les empreintes, sans trou, dans l'ordre des pistes : celle du candidat pour une piste vue à cette passe,
// l'ancienne sinon. Une empreinte n'est jamais tronquée. Réserve trop petite (débordement compté) : une piste ancienne
// vue à cette passe garde la plus petite de ses deux empreintes (les anciennes tenaient dans la réserve, la somme tient
// donc encore) ; une piste ouverte à cette passe (pas encore confirmée, invisible) qui ne tient pas est abandonnée, sans
// événement — elle sera rouverte quand la place reviendra. Une piste appariée à cette passe compte les cellules de son
// empreinte rangée qui sont à l'organisme, nées au plus tard à sa dernière observation (P_VIVANTES : fin immédiate) ; une
// autre garde le compte de la passe où elle a été rangée.
function compacter(monde, X, org) {
  const S = org.structEtat, Pi = org.structPistes, Ce = org.structCellules, neuf = X.poolNeuf, cap = neuf.length, np = S[E_NPISTES], usage = S[E_NCELLULES], n0 = X.npAvant;
  const proprio = monde.proprio, nee = monde.ne, id = X.id;
  // une piste éteinte ne prend jamais la place d'une piste vivante : avec les vivantes, les éteintes occupent au plus la
  // moitié de la table et de la réserve des empreintes ; au-delà, la plus longtemps absente est oubliée d'abord (sans
  // débordement : ce n'est qu'un nom réservé)
  let nv = 0, cv = 0, ne = 0, ce = 0;
  for (let k = 0; k < np; k++) {
    const b = k * NF; if (Pi[b + P_FINI] || Pi[b + P_ABSORBE]) continue;
    const c = Pi[b + P_CAND], n = c >= 0 ? X.cN[c] : Pi[b + P_N];
    if (Pi[b + P_ETEINTE]) { ne++; ce += n; } else { nv++; cv += n; }
  }
  while (ne > 0 && (2 * (nv + ne) > X.TP || 2 * (cv + ce) > cap)) {
    let kx = -1, mx = -1;
    for (let k = 0; k < np; k++) { const b = k * NF; if (Pi[b + P_ETEINTE] && !Pi[b + P_FINI] && !Pi[b + P_ABSORBE] && Pi[b + P_MANQUES] > mx) { mx = Pi[b + P_MANQUES]; kx = k; } }
    Pi[kx * NF + P_FINI] = 1; ne--; ce -= Pi[kx * NF + P_N];
  }
  let besoin = 0;
  for (let k = 0; k < np; k++) { const b = k * NF; if (Pi[b + P_FINI] || Pi[b + P_ABSORBE]) continue; const c = Pi[b + P_CAND]; besoin += c >= 0 ? X.cN[c] : Pi[b + P_N]; }
  const plein = besoin > cap; if (plein) X.debordeCellulesPistes += besoin - cap;
  let w = 0, pos = 0;
  for (let k = 0; k < np; k++) {
    const b = k * NF; if (Pi[b + P_FINI] || Pi[b + P_ABSORBE]) continue;
    const c = Pi[b + P_CAND]; let src = Ce, d0 = Pi[b + P_DEB], n = Pi[b + P_N];
    if (c >= 0) {
      const nc = X.cN[c];
      if (k >= n0) { if (pos + nc > cap) continue; src = X.cPool; d0 = X.cDeb[c]; n = nc; }
      else if (!plein || nc <= n) { src = X.cPool; d0 = X.cDeb[c]; n = nc; }
    }
    const tvu = Pi[b + P_TVU]; let viv = 0;
    for (let a = 0; a < n; a++) { const i = src[d0 + a]; neuf[pos + a] = i; viv += (proprio[i] === id ? 1 : 0) & (nee[i] <= tvu ? 1 : 0); }
    Pi[b + P_DEB] = pos; Pi[b + P_N] = n; pos += n; Pi[b + P_VIVANTES] = c >= 0 ? viv : Pi[b + P_VIVANTES];
    if (w !== k) { const bw = w * NF; for (let f = 0; f < NF; f++) Pi[bw + f] = Pi[b + f]; }
    w++;
  }
  for (let f = w * NF; f < np * NF; f++) Pi[f] = 0;
  for (let a = 0; a < pos; a++) Ce[a] = neuf[a];
  for (let a = pos; a < usage; a++) Ce[a] = 0;
  S[E_NPISTES] = w; S[E_NCELLULES] = pos;
}
