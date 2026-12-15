// PLASMODE v2 — structures du réseau : le tableau de bord (port de tableau, detecter.mjs § 4) et les records du réseau.
// À chaque passe : les comptes du graphe et du corps, le maillage, la fragilité (tout cela est linéaire). Les chemins
// entre gisements — plus courts chemins de moindre résistance (Dijkstra depuis chaque terminal sur l'ossature de la
// composante principale) et arbre couvrant minimal des terminaux (Prim, distances de sites.js) — ne sont refaits que si
// l'ossature a changé (signature de sa forme, de ses terminaux et du nœud du cœur ; ou sa résistance totale a dérivé de
// plus de tableauDerive) et au plus une passe sur tableauPeriode ; entre deux calculs, leurs sommes gardées dans l'état
// servent avec les grandeurs courantes. Terminaux : les gisements de la composante principale, au plus maxTerminaux ; au-delà
// (débordement compté), les chemins entre une partie des gisements mentiraient sur le réseau : les mesures qui en dérivent
// (coût, longueur, détours, résistance moyenne, acm, dépendance au cœur) restent indéfinies et leurs records suspendus.
// Une mesure indéfinie vaut −1 dans l'état (null dans l'API) : moins de deux gisements reliés, ou, pour la dépendance au
// cœur, cœur hors de l'ossature de la composante principale (hors du réseau, ailleurs, ou sur une branche élaguée).

import { publierSi } from '../monde.js';
import { BOUT, JONCTION } from './extraction.js';
import { distancesSites, empreinteMurs } from './sites.js';
import { copierF, copierI, quotientEntiers, quotientF, quotient, quotientProduit, produitQuotient, positif, auDessus, auDessous } from './decimaux.js';
import {
  E_PASSE, E_TB, M, E_C_SIG, E_C_RES, E_C_PASSE, E_C_TIC, E_C_ACM, E_C_ARB, E_C_SLEN, E_C_SRES, E_C_NP, E_C_DEP,
  E_R_RELIES, E_R_ATTENTE, E_R_ATTENTE_N, E_R_COEUR, E_R_COEUR_N, E_R_COEUR_VU, E_R_MAILLAGE, E_R_MAIL_N, E_R_MAIL_VU, vueEtat, entierEtat, entierSigneEtat,
} from './etat.js';

const INF = 1e300;
const INDEFINIES = ['cout', 'longueur', 'detour', 'detourHydraulique', 'fragilite', 'fragiliteLiaisons', 'maillage', 'maillageOssature', 'dependanceCoeur',
  'acm', 'resistanceMoyenne'].map(n => M[n]);

function tasPousser(X, n, k, v) {
  const { hk, hv } = X; let i = n;
  while (i > 0) { const p = (i - 1) >> 1; if (hk[p] <= k) break; hk[i] = hk[p]; hv[i] = hv[p]; i = p; }
  hk[i] = k; hv[i] = v; return n + 1;
}
function tasTirer(X, n) {
  const { hk, hv } = X; n--; const k = hk[n], v = hv[n]; let i = 0;
  for (;;) { let c = 2 * i + 1; if (c >= n) break; if (c + 1 < n && hk[c + 1] < hk[c]) c++; if (hk[c] >= k) break; hk[i] = hk[c]; hv[i] = hv[c]; i = c; }
  hk[i] = k; hv[i] = v; return n;
}
const melanger = (h, x) => Math.imul(h ^ (x | 0), 16777619);
const SIG0 = Int32Array.of(0x811c9dc5 | 0);   // (base de la signature, lue par copierI : décision 66)

export function tableau(monde, X, S) {
  const P = X.P, nn = X.nN, ns = X.nS, TB = E_TB, pr = X.principale, vS = vueEtat(X, S);
  const { nType, gVivant, gTouche, comp, compT, compVol, compN, compS, bout2, lA, lB, nCell } = X;
  // sommes décimales par élément, dans les fonctions qui suivent tableau (voir leur commentaire) : 0 volume, 1 longueur,
  // 2 longueur de l'ossature, 3 longueur des ponts, 4 résistance totale ; signature dans X.sig[0]
  const som = X.somme; som[0] = 0; som[1] = 0; som[2] = 0; som[3] = 0; som[4] = 0;
  let bouts = 0, jonctions = 0, viv = 0, touches = 0;
  for (let v = 0; v < nn; v++) { if (nType[v] === BOUT) bouts++; else if (nType[v] === JONCTION) jonctions++; sommerNoeud(X.somme, X.nVol, v); }
  for (let s = 0; s < ns; s++) sommerSegment(X.somme, X.sLen, X.sVol, s);
  for (let g = 0; g < X.nSites; g++) if (gVivant[g]) { viv++; if (gTouche[g]) touches++; }
  S[TB + M.cellules] = X.nCellules; copierF(S, TB + M.fluxTotal, X.flux, 0); S[TB + M.noeuds] = nn; S[TB + M.segments] = ns; S[TB + M.bouts] = bouts;
  S[TB + M.jonctions] = jonctions; S[TB + M.composantes] = X.nComp; S[TB + M.cycles] = ns - nn + X.nComp; copierF(S, TB + M.longueurVeines, som, 1);
  copierF(S, TB + M.volumeVeines, som, 0); S[TB + M.gisementsVivants] = viv; S[TB + M.gisementsTouches] = touches;
  // composantes sans cœur (tissus.js : un corps qui n'en porte aucun garde sa plus grande composante) ; corps mort : 0
  S[TB + M.fragments] = X.nCompCoeur > 0 ? X.nCompCorps - X.nCompCoeur : X.nCompCorps > 1 ? X.nCompCorps - 1 : 0;
  S[TB + M.gisementsRelies] = pr >= 0 ? compT[pr] : 0; S[TB + M.coeurSurReseau] = X.noeudCoeur >= 0 ? 1 : 0;
  S[TB + M.noeudsPrincipale] = 0; S[TB + M.liaisons] = 0; S[TB + M.terminaux] = 0; S[TB + M.calculChemins] = entierSigneEtat(vS, S, E_C_TIC);
  for (let k = 0; k < INDEFINIES.length; k++) S[TB + INDEFINIES[k]] = -1;
  if (pr < 0) return;
  // maillage α (indice de maillage des réseaux plans) de la composante principale : (E − V + 1) / (2V − 5)
  const V = compN[pr], Eg = compS[pr]; S[TB + M.noeudsPrincipale] = V; if (V >= 3) quotientEntiers(S, TB + M.maillage, Eg - V + 1, 2 * V - 5);
  // ossature de la composante principale : nœuds, liaisons, fragilité
  const { oIdx, oNoeud, oDeb, oLien, oAutre, oPos } = X; let nO = 0, nLp = 0, nPont = 0;
  for (let v = 0; v < nn; v++) { oIdx[v] = -1; if (bout2[v] && comp[v] === pr) { oIdx[v] = nO; oNoeud[nO] = v; oPos[nO] = 0; nO++; } }
  for (let k = 0; k < X.nL; k++) {
    if (comp[lA[k]] !== pr) continue; nLp++; nPont += sommerLiaison(X, k);
    oPos[oIdx[lA[k]]]++; oPos[oIdx[lB[k]]]++;
  }
  if (nO >= 3) quotientEntiers(S, TB + M.maillageOssature, nLp - nO + 1, 2 * nO - 5);
  S[TB + M.liaisons] = nLp;
  // terminaux : les gisements de la composante principale, par numéro
  const term = X.term, termSite = X.termSite, gNoeud = X.gNoeud, TMAX = X.T; let nt = 0, horsT = 0;
  for (let g = 0; g < X.nSites; g++) {
    const v = gNoeud[g]; if (v < 0 || comp[v] !== pr || oIdx[v] < 0) continue;
    if (nt < TMAX) { term[nt] = oIdx[v]; termSite[nt] = g; nt++; } else horsT++;
  }
  if (horsT) X.debordeTerminaux += horsT;
  S[TB + M.terminaux] = nt;
  if (nt < 2 || nLp === 0) return;
  quotientF(S, TB + M.fragilite, som, 3, som, 2, -1); quotientEntiers(S, TB + M.fragiliteLiaisons, nPont, nLp);
  if (horsT) { S[E_C_SIG] = -1; S[E_C_PASSE] = -1; return; }      // terminaux en débordement : chemins indéfinis, cache oublié
  let acc = 0; for (let a = 0; a < nO; a++) { oDeb[a] = acc; acc += oPos[a]; oPos[a] = oDeb[a]; } oDeb[nO] = acc;
  for (let k = 0; k < X.nL; k++) {
    if (comp[lA[k]] !== pr) continue; const a = oIdx[lA[k]], b = oIdx[lB[k]];
    oLien[oPos[a]] = k; oAutre[oPos[a]++] = b; oLien[oPos[b]] = k; oAutre[oPos[b]++] = a;
  }
  const coeurO = X.noeudCoeur >= 0 ? oIdx[X.noeudCoeur] : -1;
  // signature de l'ossature : forme (extrémités et nombre de segments de chaque liaison, longueur au huitième de cellule),
  // terminaux, nœud du cœur, empreinte des murs (lue seulement quand les chemins peuvent être refaits) ; et résistance
  // totale
  const sig = X.sig; copierI(sig, 0, SIG0, 0); signer(sig, nO); signer(sig, nLp);
  for (let k = 0; k < X.nL; k++) if (comp[lA[k]] === pr) signerLiaison(X, k, S);
  for (let a = 0; a < nt; a++) signer(sig, termSite[a]);
  signer(sig, coeurO >= 0 ? nCell[X.noeudCoeur] : -1);
  // (l'état lu par mots, entiers sans boîte : décision 66)
  const cPasse = entierSigneEtat(vS, S, E_C_PASSE), passe = entierEtat(vS, S, E_PASSE), jamais = cPasse < 0, due = jamais || passe - cPasse >= P.tableauPeriode;
  if (due) {
    X.mursEmpreinte = empreinteMurs(monde); signer(sig, X.mursEmpreinte);
    if (X.mursEmpreinte !== X.sitesMurs) X.sitesVersion = -1;     // les amas de gisements dépendent des murs : index refait à la passe suivante
    if (jamais || cheminsChanges(X)) { chemins(monde, X, S, nO, nt, coeurO); copierI(S, E_C_SIG, sig, 0); copierF(S, E_C_RES, som, 4); S[E_C_PASSE] = passe; S[E_C_TIC] = X.tic; }
  }
  S[TB + M.calculChemins] = entierSigneEtat(vS, S, E_C_TIC);
  copierF(S, TB + M.acm, S, E_C_ACM);
  if (positif(S, E_C_ACM) === 1) { quotientProduit(S, TB + M.cout, compVol, pr, S, E_C_ACM, X.seuils, 1); quotient(S, TB + M.longueur, som, 2, S, E_C_ACM); }
  if (positif(S, E_C_ARB) === 1) {
    quotient(S, TB + M.detour, S, E_C_SLEN, S, E_C_ARB); produitQuotient(S, TB + M.detourHydraulique, S, E_C_SRES, X.seuils, 0, S, E_C_ARB);
    quotient(S, TB + M.resistanceMoyenne, S, E_C_SRES, S, E_C_NP);
  }
  if (coeurO < 0) S[TB + M.dependanceCoeur] = -1; else copierF(S, TB + M.dependanceCoeur, S, E_C_DEP);
}

// Les sommes décimales du tableau de bord sont faites par élément dans les fonctions qui suivent : appelées des centaines de
// fois par passe, elles sont compilées dès les premières passes et le restent ; tableau, appelée une fois par passe, ne
// manie presque que des entiers, et ne met donc presque rien en boîte sur le tas quand elle n'est pas compilée (un nombre
// décimal lu ou calculé hors du code compilé est mis en boîte). L'ordre des additions est celui d'une boucle unique.
// (sommerNoeud et sommerSegment ne lisent que des tableaux, décision 91 b, J2-43 b : l'objet de travail change de forme
// d'un monde à l'autre, et une primitive qui le lit est désoptimisée au premier appel avec le monde suivant ; elle restait
// ensuite interprétée longtemps, et mettait en boîte ce qu'elle lisait : 94 octets par tic au détour, après 2 000 tics)
function sommerNoeud(som, nVol, v) { som[0] += nVol[v]; }
function sommerSegment(som, sLen, sVol, s) { som[1] += sLen[s]; som[0] += sVol[s]; }
// liaison k de la composante principale : longueur de l'ossature, et des ponts (rend 1 pour un pont qui isole un gisement)
function sommerLiaison(X, k) { const som = X.somme, l = X.lLen[k]; som[2] += l; if (X.lPont[k] && X.lIsole[k] >= 1) { som[3] += l; return 1; } return 0; }
// signature de la liaison k (forme : extrémités, nombre de segments, longueur au huitième de cellule) et résistance totale ;
// et, pour cheminsChanges, la dérive de la résistance cumulée jusqu'ici à celle du cache (la valeur du dernier appel est
// celle de la résistance totale : tableau l'appelle au moins une fois avant, nLp > 0) et la signature du cache recopiée
// en entier (un entier 32 bits, ou −1)
function signerLiaison(X, k, S) {
  const sig = X.sig, lA = X.lA, lB = X.lB, nCell = X.nCell, som = X.somme; som[4] += X.lRes[k];
  sig[0] = melanger(melanger(melanger(melanger(sig[0], nCell[lA[k]]), nCell[lB[k]]), X.lDeb[k + 1] - X.lDeb[k]), Math.round(X.lLen[k] * 8));
  const r = som[4], c = S[E_C_RES]; X.derive[0] = Math.abs(r - c) > X.P.tableauDerive * c ? 1 : 0; X.sigCache[0] = S[E_C_SIG];
}
function signer(sig, x) { sig[0] = melanger(sig[0], x); }
// (appelée une passe sur tableauPeriode, souvent sans code compilé : elle ne lit que des entiers, décision 60 du cahier du
// jalon 2 ; la signature et le cache par mots de 16 bits, la dérive jugée par signerLiaison. Elle lisait les décimaux de
// la résistance et du cache, et une signature hors des petits entiers, qu'elle mettait en boîte : 32 à 128 octets)
function cheminsChanges(X) { return X.sig16[0] !== X.sigCache16[0] || X.sig16[1] !== X.sigCache16[1] || X.derive[0] !== 0; }

// Chemins entre terminaux : moindre résistance (Σ L/D des liaisons) depuis chacun, longueur de ces chemins, passage
// par le nœud du cœur ; arbre couvrant minimal des gisements (Prim) et distances le long de l'arbre. Garde leurs sommes.
// Le parcours depuis le terminal a s'arrête dès que les terminaux suivants (b > a, les paires a < b sont les seules lues)
// et le nœud du cœur sont fixés ; les distances d'une paire viennent donc du parcours de son plus petit terminal.
function chemins(monde, X, S, nO, nt, coeurO) {
  const { oDeb, oLien, oAutre, dist, dlen, dRes, dLen, dCoeurRes, hk, hv, term, termSite, lRes, lLen, primD, primP, primVu, dArbre, regle, cible, dTerm } = X;
  for (let x = 0; x < nO; x++) cible[x] = -1;
  for (let b = 0; b < nt; b++) cible[term[b]] = b;
  for (let a = 0; a < nt; a++) {
    let reste = nt - 1 - a + (coeurO >= 0 ? 1 : 0); if (!reste) break;
    for (let x = 0; x < nO; x++) { dist[x] = INF; dlen[x] = 0; regle[x] = 0; }
    const src = term[a]; dist[src] = 0; let nh = tasPousser(X, 0, 0, src);
    while (nh) {
      const k = hk[0], x = hv[0]; nh = tasTirer(X, nh); if (k > dist[x] || regle[x]) continue;
      regle[x] = 1; if (cible[x] > a) reste--; if (x === coeurO) reste--; if (reste <= 0) break;
      for (let e = oDeb[x]; e < oDeb[x + 1]; e++) { const l = oLien[e], y = oAutre[e], nd = k + lRes[l]; if (nd < dist[y]) { dist[y] = nd; dlen[y] = dlen[x] + lLen[l]; nh = tasPousser(X, nh, nd, y); } }
    }
    for (let b = a + 1; b < nt; b++) { dRes[a * nt + b] = dist[term[b]]; dLen[a * nt + b] = dlen[term[b]]; }
    dCoeurRes[a] = coeurO >= 0 ? dist[coeurO] : INF;
  }
  distancesSites(monde, X, termSite, nt, dTerm);
  let acm = 0;
  for (let a = 0; a < nt; a++) { primD[a] = INF; primP[a] = -1; primVu[a] = 0; for (let b = 0; b < nt; b++) dArbre[a * nt + b] = a === b ? 0 : -1; }
  primD[0] = 0;
  for (let it = 0; it < nt; it++) {
    let u = -1; for (let a = 0; a < nt; a++) if (!primVu[a] && (u < 0 || primD[a] < primD[u])) u = a;
    primVu[u] = 1;
    if (primP[u] >= 0) {
      const p = primP[u], w = primD[u]; acm += w;
      for (let a = 0; a < nt; a++) if (primVu[a] && a !== u) { const d = dArbre[p * nt + a] + w; dArbre[u * nt + a] = d; dArbre[a * nt + u] = d; }
    }
    for (let a = 0; a < nt; a++) if (!primVu[a]) { const d = dTerm[u * nt + a]; if (d < primD[a]) { primD[a] = d; primP[a] = u; } }
  }
  let sRes = 0, sLen = 0, sArb = 0, np = 0, parCoeur = 0, npc = 0;
  for (let a = 0; a < nt; a++) for (let b = a + 1; b < nt; b++) {
    sRes += dRes[a * nt + b]; sLen += dLen[a * nt + b]; sArb += dArbre[a * nt + b]; np++;
    if (coeurO >= 0 && term[a] !== coeurO && term[b] !== coeurO) { npc++; if (dCoeurRes[a] + dCoeurRes[b] <= dRes[a * nt + b] * (1 + 1e-9)) parCoeur++; }
  }
  S[E_C_ACM] = acm; S[E_C_ARB] = sArb; S[E_C_SLEN] = sLen; S[E_C_SRES] = sRes; S[E_C_NP] = np;
  S[E_C_DEP] = coeurO >= 0 && npc > 0 ? parCoeur / npc : -1;
}

// Records du tableau de bord, avec hystérésis : gisements reliés (au moins 2, tenu 3 passes), décentralisation (dépendance
// au cœur sous 0,70 puis 0,55, tenue 5 passes, au moins 4 gisements reliés), maillage (α au-dessus de 0,05, 0,1, 0,2, tenu
// 5 passes, au moins 8 nœuds dans la composante principale). Une passe où la mesure est indéfinie (ou sous son minimum
// de gisements ou de nœuds) interrompt sa tenue. Un débordement rend les mesures partielles : celui du graphe (nœuds,
// segments) suspend les trois records, celui des gisements que touche l'organisme les deux premiers, celui des terminaux
// la dépendance au cœur ; leur tenue recommence après.
// Appelée une fois par passe : toutes les lectures, comparaisons et additions sont faites à chaque appel, et les valeurs
// choisies sans branche ; l'annonce passe par publierSi (une seule écriture, toujours faite). Un record qu'une partie bat
// pour la première fois ne désoptimise donc pas la fonction (avant : vers le tic 1 200 de la partie de référence, une
// comparaison jamais faite pendant la chauffe ; cahier du jalon 1, § 7.4, lot 0b, tâche 12).
export function evenementsReseau(monde, X, S) {
  // (l'état lu par mots, entiers sans boîte ; les mesures décimales lues et comparées par les primitives : décision 66)
  const TB = E_TB, vS = vueEtat(X, S), relies = entierEtat(vS, S, TB + M.gisementsRelies), iD = TB + M.dependanceCoeur, iA = TB + M.maillage, noeuds = entierEtat(vS, S, TB + M.noeudsPrincipale);
  const T = X.tic, id = X.id, graphe = (X.debordeNoeuds > 0 ? 1 : 0) | (X.debordeSegments > 0 ? 1 : 0), sites = X.sitesDebordeOrg > 0 ? 1 : 0;
  const chemins = X.debordeTerminaux > 0 ? 1 : 0, essai = X.essaiReseau > 0 ? 1 : 0;
  // les deux premières passes d'un monde créent l'objet de chaque annonce sans le publier (un littéral jamais exécuté
  // désoptimise la fonction le jour où il l'est : ici à la première annonce d'une partie, comme dans coeur.js)
  X.essaiReseau -= essai;
  // gisements reliés
  const rN = entierEtat(vS, S, E_R_ATTENTE_N), rAtt = entierEtat(vS, S, E_R_ATTENTE), r0 = entierEtat(vS, S, E_R_RELIES);
  const okR = ((graphe | sites) === 0 ? 1 : 0) & (relies > r0 ? 1 : 0) & (relies >= 2 ? 1 : 0);
  const attR = (rN === relies ? rAtt : 0) + 1, recR = okR & (attR >= 3 ? 1 : 0);
  S[E_R_ATTENTE] = (okR & (attR < 3 ? 1 : 0)) === 1 ? attR : 0; S[E_R_ATTENTE_N] = okR === 1 ? relies : rN; S[E_R_RELIES] = recR === 1 ? relies : r0;
  publierSi(monde, recR, (recR | essai) === 1 ? { tic: T, type: 'structure', genre: 'reseau', org: id, id: null, numero: 0, structure: null, classe: null, poids: 1, depuis: T, date: T,
    duree: null, valeurs: { mesure: 'gisementsRelies', niveau: 0, valeur: relies } } : SANS_ANNONCE);
  // décentralisation (d < 0 : indéfinie, la tenue est interrompue)
  const cN = entierEtat(vS, S, E_R_COEUR_N), cVu = entierEtat(vS, S, E_R_COEUR_VU), c0 = entierEtat(vS, S, E_R_COEUR), niveauC = auDessous(S, iD, 0.55) + auDessous(S, iD, 0.70);
  const montC = ((graphe | sites | chemins) === 0 ? 1 : 0) & auDessus(S, iD, 0) & (relies >= 4 ? 1 : 0) & (niveauC > c0 ? 1 : 0);
  const nC = (cVu === niveauC ? cN : 0) + 1, recC = montC & (nC >= 5 ? 1 : 0);
  S[E_R_COEUR_N] = montC === 1 ? nC : 0; S[E_R_COEUR_VU] = montC === 1 ? niveauC : cVu; S[E_R_COEUR] = recC === 1 ? niveauC : c0;
  publierSi(monde, recC, (recC | essai) === 1 ? { tic: T, type: 'structure', genre: 'reseau', org: id, id: null, numero: 0, structure: null, classe: null, poids: 1, depuis: T, date: T,
    duree: null, valeurs: { mesure: 'dependanceCoeur', niveau: niveauC, valeur: S[iD] } } : SANS_ANNONCE);
  // maillage
  const mN = entierEtat(vS, S, E_R_MAIL_N), mVu = entierEtat(vS, S, E_R_MAIL_VU), m0 = entierEtat(vS, S, E_R_MAILLAGE), niveauM = auDessus(S, iA, 0.2) + auDessus(S, iA, 0.1) + auDessus(S, iA, 0.05);
  const montM = (graphe === 0 ? 1 : 0) & auDessus(S, iA, 0) & (noeuds >= 8 ? 1 : 0) & (niveauM > m0 ? 1 : 0);
  const nM = (mVu === niveauM ? mN : 0) + 1, recM = montM & (nM >= 5 ? 1 : 0);
  S[E_R_MAIL_N] = montM === 1 ? nM : 0; S[E_R_MAIL_VU] = montM === 1 ? niveauM : mVu; S[E_R_MAILLAGE] = recM === 1 ? niveauM : m0;
  publierSi(monde, recM, (recM | essai) === 1 ? { tic: T, type: 'structure', genre: 'reseau', org: id, id: null, numero: 0, structure: null, classe: null, poids: 1, depuis: T, date: T,
    duree: null, valeurs: { mesure: 'maillage', niveau: niveauM, valeur: S[iA] } } : SANS_ANNONCE);
}
const SANS_ANNONCE = {};   // (ce que publierSi range à l'écart quand il n'y a rien à annoncer)
