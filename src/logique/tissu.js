// PLASMODE v2 — le tissu suit l'usage. Biomasse visée t = s / (usageDemi + s), s = usage − usage0, où l'usage est le
// flux net qui traverse la cellule (plus ses appétits et son absorption) ; une voisine de tronc est entretenue comme
// sa gaine ; une grosse veine protège sa cellule ; le tissu posé sur un gisement est entretenu au moins à mNourrie.
// Au-dessus de sa cible, le tissu se résorbe en tauTissu : une part `recyclage` de sa matière va à la réserve de la
// cellule, le reste brûle. Une cellule mal entretenue (satisfaction sous sFaim) se digère : la part de son tissu faite
// du nutriment qui manque à l'entretien brûle, les autres composants retournent à sa réserve.
// L'épaississement (vers la cible) se fait dans transport.js, avec la matière des chantiers.

import { ordre } from './monde.js';

/** Étape du tic : biomasse visée, résorption, autodigestion ; la concentration suit la capacité. */
export function ajusterTissu(monde) {
  const orgs = ordre(monde);
  for (let o = 0; o < orgs.length; o++) tissuOrganisme(monde, orgs[o]);
}

function tissuOrganisme(monde, org) {
  const n = org.n; if (n === 0) return;
  const P = org.P, dt = monde.dt, K = monde.K, liste = org.liste, cu = org.etat.cumul;
  const { m, cible, usage, sat, vol, gisement } = monde, T = monde.travail, sup = T.sup, dmx = T.dmx, imx = T.imx;
  const kM = dt / P.tauTissu, use0 = P.usage0, useH = P.usageDemi, kGa = P.kGaine, qGa = P.qGaine;
  const pV = P.pVeine, Dprot = P.Dprotege, DprotH = P.DprotegeDemi, pI = P.pEmpreinte, mAlim = P.mNourrie;
  const recy = P.recyclage, sLow = P.sFaim, kFaim = P.kFaim * dt;
  for (let a = 0; a < n; a++) {
    const i = liste[a], mAvant = m[i];
    let mi = mAvant;
    let s = usage[i]; const g = kGa * (sup[i] - qGa); if (g > s) s = g; s -= use0;
    let t = s > 0 ? s / (useH + s) : 0;
    const v = dmx[i] - Dprot; if (v > 0) { const pv = pV * v / (DprotH + v); if (pv > t) t = pv; }
    if (pI > 0) { const pim = pI * imx[i]; if (pim > t) t = pim; }
    if (t < mAlim && gisement[i]) { for (let k = 0; k < K; k++) if (monde.reserve[k][i] > 0) { t = mAlim; break; } }
    cible[i] = t;
    if (t < mi) {
      const dm = (mi - t) * kM; mi -= dm;
      for (let k = 0; k < K; k++) {
        const q = P.composition[k] * dm, r = recy * q, br = q - r;
        monde.provision[k][i] += r; monde.brule[k] += br; cu.recycle[k] += r; cu.pertes[k] += br;
      }
    }
    const si = sat[i];
    if (si < sLow) {
      const dm = kFaim * (1 - si / sLow) * mi; mi -= dm;
      for (let k = 0; k < K; k++) {
        const q = P.composition[k] * dm;
        const manque = (P.entretien[k] > 0 || P.entretienVeine[k] > 0) && T.sK[k][i] < sLow;
        if (manque) { monde.brule[k] += q; cu.faim[k] += q; } else monde.provision[k][i] += q;
      }
    }
    if (mi === mAvant) continue;
    m[i] = mi;
    // la capacité a changé : la concentration suit, pour que le stock mobile reste le même
    const vi = vol[i];
    for (let k = 0; k < K; k++) {
      const cap = P.capacite[k], capV = P.capaciteVeine[k];
      monde.phi[k][i] *= (cap * mAvant + capV * vi) / (cap * mi + capV * vi);
    }
  }
}
