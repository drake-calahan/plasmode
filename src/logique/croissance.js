// PLASMODE v2 — croissance et morts. Une pointe dont le chantier contient le prix d'une cellule neuve (composition[k]
// × mNeuve de chaque nutriment) la fait naître sur sa meilleure voisine libre : la neuve reçoit ce prix comme tissu et
// le reste du chantier ; les deux cellules se partagent le stock mobile de la mère. Si la voisine a été prise entre-
// temps (par une autre pointe, servie avant), ou si le pas s'est fermé (une pointe d'un autre organisme, servie avant, a
// pris une de ses cellules de coin : monde.js, ouverte), la cellule cesse d'être une pointe. Une cellule dont la biomasse tombe
// sous mMort meurt (corps.js : sa matière va aux voisines de son organisme, ou au sol si elle n'en a aucune).

import { ordre } from './monde.js';
import { naitre, mourir, leguer } from './corps.js';

/** Étape du tic : bourgeonnement des pointes, organisme par organisme (le premier servi prend la cellule). */
export function bourgeonner(monde) {
  const orgs = ordre(monde);
  for (let o = 0; o < orgs.length; o++) bourgeonnerOrganisme(monde, orgs[o]);
}

function bourgeonnerOrganisme(monde, org) {
  const P = org.P;
  monde.travail.D0[org.id] = P.D0;               // la conductance que naitre copie sur les arêtes neuves (corps.js)
  const n = org.n; if (n === 0) return;           // les cellules nées pendant l'étape (en fin de liste) attendent le tic suivant
  const K = monde.K, liste = org.liste, mNeuve = P.mNeuve, comp = P.composition, cu = org.etat.cumul;
  const { mur, proprio, voisin, pasX, pasY, front, bdir, dir, m, vol } = monde, id = org.id;
  for (let a = 0; a < n; a++) {
    const i = liste[a];
    if (front[i] !== 1) continue;
    let pret = true;
    for (let k = 0; k < K; k++) if (comp[k] > 0 && monde.chantier[k][i] < comp[k] * mNeuve) { pret = false; break; }
    if (!pret) continue;
    const d = bdir[i], j = i + voisin[d], pa = proprio[i + pasX[d]], pb = proprio[i + pasY[d]];
    // la voisine visée a été prise, ou le pas s'est fermé : la pointe s'éteint (écrit à chaque fois, pour qu'un cas rare
    // ne désoptimise pas)
    const prise = ((mur[j] | proprio[j]) !== 0) | ((pa !== 0) & (pa !== id)) | ((pb !== 0) & (pb !== id));
    front[i] = prise ? 0 : 1;
    if (prise) continue;
    // (la biomasse est écrite ici : un nombre à virgule passé à une fonction non incorporée serait mis en boîte)
    naitre(monde, org, j, 0); m[j] = mNeuve; monde.cible[j] = mNeuve;
    dir[j] = d;
    for (let k = 0; k < K; k++) {
      const prix = comp[k] * mNeuve, chi = monde.chantier[k];
      chi[j] = chi[i] - prix; chi[i] = 0; cu.construit[k] += prix;
      const cap = P.capacite[k], phi = monde.phi[k], Ci = cap * m[i] + P.capaciteVeine[k] * vol[i], Cj = cap * mNeuve;
      const pm = Ci * phi[i] / (Ci + Cj); phi[i] = pm; phi[j] = pm;
    }
  }
}

/** Déclare les tableaux de travail des morts. */
export function installerCroissance(monde) {
  monde.travail.morts = new Int32Array(monde.N);
  monde.travail.mortsFin = new Int32Array(8);
}

/**
 * Étape du tic : relevé des cellules trop maigres, sans branche, organisme par organisme et à rebours de chaque liste
 * (l'ordre dans lequel elles meurent : une mort met la dernière cellule de la liste à sa place, déjà vue). Elles
 * meurent à l'étape suivante (enterrer) : la mort d'une cellule ne change pas la biomasse des autres, le relevé est
 * donc le même que si elles mouraient au fil du parcours. Les deux étapes sont séparées pour qu'un appel jamais vu ne
 * désoptimise pas le relevé à la première mort, qui survient souvent après plusieurs minutes (consigne 10 c) :
 * enterrer, appelée depuis la boucle des étapes, n'est pas incorporée au relevé et n'a presque rien à faire tant
 * qu'aucune cellule ne meurt.
 */
export function releverMorts(monde) {
  const orgs = ordre(monde), T = monde.travail, morts = T.morts, fin = T.mortsFin, m = monde.m;
  let nM = 0;
  for (let o = 0; o < orgs.length; o++) {
    const org = orgs[o], mMort = org.P.mMort, liste = org.liste;
    for (let a = org.n - 1; a >= 0; a--) { const i = liste[a]; morts[nM] = i; nM += m[i] > mMort ? 0 : 1; }
    fin[o] = nM;
  }
}

/**
 * Étape du tic : les cellules relevées par releverMorts meurent (corps.js). Puis un essai de leguer sur une cellule
 * vivante (la première du premier organisme qui en a), qui ne change rien : leguer est ainsi appelée à chaque tic et
 * optimisée bien avant les premières morts, souvent tardives ; sinon chaque mort serait calculée par l'interpréteur, qui
 * met en boîte chaque nombre à virgule (une allocation).
 */
export function enterrer(monde) {
  const orgs = ordre(monde), T = monde.travail, morts = T.morts, fin = T.mortsFin;
  let a = 0, essai = 0;
  for (let o = 0; o < orgs.length; o++) { const org = orgs[o], f = fin[o]; for (; a < f; a++) mourir(monde, org, morts[a]); }
  for (let o = 0; o < orgs.length; o++) { const org = orgs[o]; if (essai === 0 && org.n > 0) { leguer(monde, org, org.liste[0], 0); essai = 1; } }
}
