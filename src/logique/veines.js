// PLASMODE v2 — les veines s'adaptent au flux (Tero, à saturation). Le flux de chaque nutriment dans une arête se lit
// sur les concentrations de fin de transport (T.phiFin, avant que le tissu ne change les capacités) : flux_k =
// g·(φ_i − φ_j), g = D / longueur ; il donne le flux net lissé Qm[k] et le débit Q = Σ_k poidsFlux[k]·|flux_k|, qui
// fixe la conductance visée T = Dmin + Dmax·u^mu / (1 + u^mu), u = Q / Qh.
// D monte vers T en tauMonte, descend en tauDescend, d'autant plus lentement que l'empreinte de la veine est forte ;
// l'empreinte (mémoire de service) se marque lentement quand la veine est épaisse et s'oublie plus lentement encore.
// L'étape refait aussi le volume des veines de chaque cellule, l'usage (flux net lissé qui la traverse), et la plus
// grosse veine et la plus forte empreinte de chaque cellule (lues par l'étape du tissu).

import { ordre } from './monde.js';
import { huitiemes } from './alea.js';
import { modeJeu, APPELS_NEUTRES } from './appels.js';
import { PC, PC_TAILLE } from './evolution/alleles.js';
import { SEUIL_D_M } from './mineraux.js';

/** Tableaux de travail des veines (remplis ici, lus par l'étape du tissu du même tic). */
export function installerVeines(monde) {
  const N = monde.N, T = monde.travail;
  T.sup = new Float64Array(N);   // plus fort usage d'une voisine au tic précédent (gaine)
  T.dmx = new Float64Array(N);   // plus grosse conductance des arêtes de la cellule
  T.imx = new Float64Array(N);   // plus forte empreinte des arêtes de la cellule
  T.coeurRepuIci = new Uint8Array(N);   // cellule d'un cœur repu (marquée et effacée par l'étape du tissu : tissu.js)
  T.bornesVeines = new Float64Array(2); // Dmax et Qh de l'organisme en cours, passés au point d'appel bornesVeines (J2)
  T.jeuVeines = new Float64Array(PC_TAILLE);   // le jeu de paramètres d'une cellule (décision 45 ; appels.js, modeJeu)
  // facteur de τDown par arête, passé au point d'appel masqueDescente (décision 58) : seulement s'il n'est pas neutre
  // (les points d'appel sont posés avant cette installation, et gelés)
  T.facteurDescente = monde.appels && monde.appels.masqueDescente !== APPELS_NEUTRES.masqueDescente ? new Float64Array(4 * N) : null;
}

/** Étape du tic : adaptation des veines de chaque organisme. */
export function adapterVeines(monde) {
  const orgs = ordre(monde);
  for (let o = 0; o < orgs.length; o++) veinesOrganisme(monde, orgs[o]);
}

function veinesOrganisme(monde, org) {
  const n = org.n; if (n === 0) return;
  const P = org.P, dt = monde.dt, K = monde.K, id = org.id, liste = org.liste;
  const { proprio, voisin, mur, pasX, pasY, D, Q, empreinte, vol, usage, demiLongueur, inverseLongueur } = monde, Qm = monde.Qm, pF = P.poidsFlux;
  const fG = monde.travail.organes.facteurG;   // (les Sphincters, lot E4 du J3 : organes/organes.js)
  const T = monde.travail, sup = T.sup, dmx = T.dmx, imx = T.imx, uA = T.usageAvant, phiFin = T.phiFin, kQ = dt / P.tauFluxNet;
  const kUp = dt / P.tauMonte, kDown = dt / P.tauDescend, kI = dt / P.tauMarquage, kO = dt / P.tauOubli, kImp = P.kEmpreinte, Dimp = P.Dempreinte;
  // (point d'appel bornesVeines du J2 : Dmax et Qh lus par l'étape, préremplis des valeurs de l'organisme ; appels.js)
  const bv = T.bornesVeines; bv[0] = P.Dmax; bv[1] = P.Qh; if (monde.appels !== null) monde.appels.bornesVeines(monde, bv);
  const Dmin = P.Dmin, Dmax = bv[0], iQh0 = 1 / bv[1];
  // (point d'appel masqueDescente du J2, décision 58 : le facteur de τDown de chaque arête de l'organisme, mis à 1 puis
  // passé au point ; neutre, rien n'est préparé et la descente est celle du J1, au bit près)
  const fd = T.facteurDescente, masque = fd !== null && fd !== undefined;
  if (masque) {
    for (let a = 0; a < n; a++) { const e = 4 * liste[a]; fd[e] = 1; fd[e + 1] = 1; fd[e + 2] = 1; fd[e + 3] = 1; }
    monde.appels.masqueDescente(monde, id, fd);
  }
  // (8·μ calculé ici, sans appel : un nombre à virgule passé à une fonction que l'optimiseur n'incorpore pas est mis en
  // boîte, une allocation par organisme et par tic ; même règle que huitiemes, alea.js)
  const h8mu = P.mu * 8, h80 = h8mu === Math.round(h8mu) && h8mu >= 0 && h8mu <= 24 ? h8mu | 0 : 8;
  // une onde d'expression en cours (décision 45 du cahier ; appels.js, modeJeu) : chaque arête suit μ et Qh du jeu de sa
  // première cellule i (Qh, sauf si le point bornesVeines l'a changé : les replis de 0b gardent le leur)
  const jc = T.jeuVeines, parCellule = jc !== undefined && modeJeu(monde, org, jc) === 2, QhLibre = bv[1] === P.Qh;
  const un = K === 1, pf0 = phiFin[0], qm0 = Qm[0], pF0 = pF[0];   // un seul nutriment : sans boucle sur k (même calcul)
  for (let a = 0; a < n; a++) { const i = liste[a]; vol[i] = 0; dmx[i] = 0; imx[i] = 0; sup[i] = 0; }
  for (let a = 0; a < n; a++) {
    const i = liste[a];
    for (let k = 0; k < 4; k++) {
      // (diagonale fermée par un mur ou une cellule d'un autre organisme à l'un de ses coins : pas d'arête, sa veine
      // reste à 0, coupée quand elle s'est fermée ; monde.js, ouverte et fermerCoins)
      const j = i + voisin[2 * k], ca = i + pasX[2 * k], cb = i + pasY[2 * k], pa = proprio[ca], pb = proprio[cb];
      if ((proprio[j] !== id) | ((mur[ca] | mur[cb]) !== 0) | ((pa !== 0) & (pa !== id)) | ((pb !== 0) & (pb !== id))) continue;
      // (le facteur des Sphincters, lot E4 du J3 : comme dans le transport, g × min(fG_i, fG_j))
      const fi = fG[i], fj = fG[j], e = 4 * i + k, g = D[e] * inverseLongueur[e] * Math.min(fi, fj);
      let h8 = h80, iQh = iQh0;
      if (parCellule) {
        monde.appels.parametresCellule(monde, id, i, jc);
        h8 = huitiemes(jc[PC.mu]); if (h8 < 0) h8 = 8;
        iQh = QhLibre ? 1 / jc[PC.Qh] : iQh0;
      }
      const entier = h8 >> 3, racine = (h8 & 7) !== 0, demi = (h8 & 4) !== 0, quart = (h8 & 2) !== 0, huitieme = (h8 & 1) !== 0;
      // flux de chaque nutriment : débit, flux net lissé ; usage : la moitié du flux net lissé passe dans chacune des
      // deux cellules
      let debit = 0, hf = 0;
      if (un) {
        const fr = g * (pf0[i] - pf0[j]), q0 = qm0[e], q = q0 + kQ * (fr - q0);
        qm0[e] = q; debit = pF0 * (fr < 0 ? -fr : fr); hf = pF0 * (q < 0 ? -q : q);
      } else for (let c = 0; c < K; c++) {
        const pf = phiFin[c], fr = (c === 2 && D[e] < SEUIL_D_M ? 0 : g) * (pf[i] - pf[j]), qmc = Qm[c], q0 = qmc[e], q = q0 + kQ * (fr - q0);   // (M sur D ≥ 100, mineraux.js)
        qmc[e] = q; debit += pF[c] * (fr < 0 ? -fr : fr); hf += pF[c] * (q < 0 ? -q : q);
      }
      Q[e] = debit;
      hf *= 0.5; usage[i] += hf; usage[j] += hf;
      if (uA[j] > sup[i]) sup[i] = uA[j];
      if (uA[i] > sup[j]) sup[j] = uA[i];
      // conductance visée : u^mu par produits de racines carrées (mu multiple de 1/8)
      const u = debit * iQh;
      let p = entier === 0 ? 1 : entier === 1 ? u : entier === 2 ? u * u : u * u * u;
      if (racine) { const r1 = Math.sqrt(u); if (demi) p *= r1; if (quart || huitieme) { const r2 = Math.sqrt(r1); if (quart) p *= r2; if (huitieme) p *= Math.sqrt(r2); } }
      const cible = Dmin + Dmax * p / (1 + p);
      let Dv = D[e], im = empreinte[e];
      if (cible > Dv) Dv += kUp * (cible - Dv); else Dv += (masque ? kDown / fd[e] : kDown) * (cible - Dv) / (1 + kImp * im);
      const xm = Dv / (Dv + Dimp); im += (xm > im ? kI : kO) * (xm - im);
      empreinte[e] = im; D[e] = Dv;
      const sq = Math.sqrt(Dv) * demiLongueur[e]; vol[i] += sq; vol[j] += sq;
      if (Dv > dmx[i]) dmx[i] = Dv; if (Dv > dmx[j]) dmx[j] = Dv;
      if (im > imx[i]) imx[i] = im; if (im > imx[j]) imx[j] = im;
    }
  }
  // le volume des veines a changé : la concentration suit, pour que le stock mobile de chaque cellule reste le même
  const volA = T.volA, m = monde.m;
  for (let k = 0; k < K; k++) {
    const phi = monde.phi[k], cap = P.capacite[k], capV = P.capaciteVeine[k];
    for (let a = 0; a < n; a++) { const i = liste[a], va = volA[i], vi = vol[i]; if (va !== vi) phi[i] *= (cap * m[i] + capV * va) / (cap * m[i] + capV * vi); }
  }
}
