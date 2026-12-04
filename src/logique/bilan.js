// PLASMODE v2 — les comptes rendus. Une fois par seconde, le bilan de chaque organisme (`org.etat.bilan`) : ce qui
// s'est passé pendant la dernière seconde (la différence de chaque cumul, nutriment par nutriment : extrait, brûlé par
// cause, rendu, construit, prélevé par le cœur, gaspillé, laissé au sol, dépensé ; cellules nées et mortes), et l'état
// à la fin de la seconde (cellules, biomasse, stocks de chaque nutriment). C'est ce que liront le bandeau du jeu, les
// lentilles, les rivales et l'arène. La matière d'un organisme se conserve d'une seconde à l'autre :
//   total(t) − total(t − 1 s) = extrait − brûlé − dépensé − détritus.
// Un organisme qui n'a plus aucune cellule publie organismeMort, une seule fois.

import { publierSi, apresRestauration } from './monde.js';
import { CUMULS, STOCKS } from './corps.js';

const BRULES = ['entretien', 'pompe', 'faim', 'pertes', 'perissable', 'gaspille'];

/** Prépare l'annonce organismeMort de chaque organisme (et un brouillon) : publiée au plus une fois, sans branche. */
export function installerBilans(monde) {
  monde.travail.annoncesMort = [];
  apresRestauration(monde, m => { m.travail.annoncesMort.length = 0; });
}

/**
 * Étape d'une fois par seconde : le bilan de chaque organisme, puis l'annonce organismeMort de ceux qui viennent de
 * perdre leur dernière cellule (publierSi : pas de chemin jamais vu dans la fonction optimisée le jour d'une mort).
 */
export function faireBilans(monde) {
  const annonces = monde.travail.annoncesMort, tic = monde.tic;
  if (annonces.length !== monde.organismes.length) preparerAnnonces(monde);   // (au premier appel)
  for (let id = 1; id < monde.organismes.length; id++) {
    const org = monde.organismes[id], E = org.etat;
    bilanOrganisme(monde, org);
    const meurt = (org.n === 0) & !E.mort, a = annonces[id];
    E.mort = (meurt | E.mort) !== 0;
    (meurt !== 0 ? a : annonces[0]).tic = tic;
    publierSi(monde, meurt, a);
  }
}

function preparerAnnonces(monde) {
  const a = monde.travail.annoncesMort;
  a.length = 0;
  for (let id = 0; id < monde.organismes.length; id++) a.push({ tic: 0, type: 'organismeMort', org: id });   // 0 : le brouillon
}

/** Met à jour le bilan de `org` (aucune allocation). */
export function bilanOrganisme(monde, org) {
  const E = org.etat, B = E.bilan, vu = E.vu, cumul = E.cumul, K = monde.K;
  for (let c = 0; c < CUMULS.length; c++) difference(B[CUMULS[c]], cumul[CUMULS[c]], vu[CUMULS[c]], K);
  B.nees = E.nees - vu.nees; vu.nees = E.nees;
  B.mortes = E.mortes - vu.mortes; vu.mortes = E.mortes;
  for (let k = 0; k < K; k++) { let b = 0; for (let c = 0; c < BRULES.length; c++) b += B[BRULES[c]][k]; B.brule[k] = b; }
  // stocks : une passe sur les cellules par nutriment
  const P = org.P, liste = org.liste, n = org.n, m = monde.m, vol = monde.vol;
  let bio = 0;
  for (let a = 0; a < n; a++) bio += m[liste[a]];
  B.tic = monde.tic; B.cellules = n; B.biomasse = bio;
  for (let k = 0; k < K; k++) {
    const phi = monde.phi[k], prov = monde.provision[k], chan = monde.chantier[k], cap = P.capacite[k], capV = P.capaciteVeine[k];
    let mobile = 0, provision = 0, chantier = 0;
    for (let a = 0; a < n; a++) { const i = liste[a]; mobile += (cap * m[i] + capV * vol[i]) * phi[i]; provision += prov[i]; chantier += chan[i]; }
    const tissu = P.composition[k] * bio, tresor = E.tresor[k];
    B.mobile[k] = mobile; B.provision[k] = provision; B.chantier[k] = chantier; B.tissu[k] = tissu; B.tresor[k] = tresor;
    B.total[k] = mobile + provision + chantier + tissu + tresor;
  }
}

/** b = a − v, puis v = a (nutriment par nutriment). */
function difference(b, a, v, K) { for (let k = 0; k < K; k++) { b[k] = a[k] - v[k]; v[k] = a[k]; } }
