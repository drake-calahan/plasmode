// PLASMODE v2 — croissance et morts. Une pointe dont le chantier contient le prix d'une cellule neuve (composition[k]
// × mNeuve de chaque nutriment) la fait naître sur sa meilleure voisine libre : la neuve reçoit ce prix comme tissu et
// le reste du chantier ; les deux cellules se partagent le stock mobile de la mère. Si la voisine a été prise entre-
// temps (par une autre pointe, servie avant), la cellule cesse d'être une pointe. Une cellule dont la biomasse tombe
// sous mMort meurt (corps.js : sa matière va aux voisines de son organisme, ou au sol si elle n'en a aucune).

import { ordre } from './monde.js';
import { naitre, mourir } from './corps.js';

/** Étape du tic : bourgeonnement des pointes, organisme par organisme (le premier servi prend la cellule). */
export function bourgeonner(monde) {
  const orgs = ordre(monde);
  for (let o = 0; o < orgs.length; o++) bourgeonnerOrganisme(monde, orgs[o]);
}

function bourgeonnerOrganisme(monde, org) {
  const n = org.n; if (n === 0) return;           // les cellules nées pendant l'étape (en fin de liste) attendent le tic suivant
  const P = org.P, K = monde.K, liste = org.liste, mNeuve = P.mNeuve, comp = P.composition, cu = org.etat.cumul;
  const { mur, proprio, voisin, front, bdir, dir, m, vol } = monde;
  for (let a = 0; a < n; a++) {
    const i = liste[a];
    if (front[i] !== 1) continue;
    let pret = true;
    for (let k = 0; k < K; k++) if (comp[k] > 0 && monde.chantier[k][i] < comp[k] * mNeuve) { pret = false; break; }
    if (!pret) continue;
    const d = bdir[i], j = i + voisin[d];
    if (mur[j] || proprio[j]) { front[i] = 0; continue; }
    naitre(monde, org, j, mNeuve);
    dir[j] = d;
    for (let k = 0; k < K; k++) {
      const prix = comp[k] * mNeuve, chi = monde.chantier[k];
      chi[j] = chi[i] - prix; chi[i] = 0; cu.construit[k] += prix;
      const cap = P.capacite[k], phi = monde.phi[k], Ci = cap * m[i] + P.capaciteVeine[k] * vol[i], Cj = cap * mNeuve;
      const pm = Ci * phi[i] / (Ci + Cj); phi[i] = pm; phi[j] = pm;
    }
  }
}

/** Étape du tic : les cellules trop maigres meurent (parcours de la liste à rebours : chacune est vue une fois). */
export function mourirDeMaigreur(monde) {
  const orgs = ordre(monde);
  for (let o = 0; o < orgs.length; o++) {
    const org = orgs[o], mMort = org.P.mMort, m = monde.m, liste = org.liste;
    for (let a = org.n - 1; a >= 0; a--) { const i = liste[a]; if (m[i] > mMort) continue; mourir(monde, org, i); }
  }
}
