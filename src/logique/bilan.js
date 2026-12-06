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
 * Étape de chaque tic ; les bilans ne sont écrits qu'une fois par seconde (`agir`, le tic de reste 9 : voir regles.js ;
 * vrai par défaut, pour un appel direct) : le bilan de chaque organisme, puis l'annonce organismeMort de ceux qui viennent
 * de perdre leur dernière cellule (publierSi : pas de chemin jamais vu dans la fonction optimisée le jour d'une mort).
 * Les sommes sont faites à chaque tic (quelques microsecondes) et ne sont gardées qu'une fois par seconde : appelée une
 * fois par seconde, bilanOrganisme resterait interprétée pendant des milliers de tics, et l'interpréteur met en boîte
 * chaque nombre à virgule qu'il calcule (une allocation par cellule et par nutriment).
 */
export function faireBilans(monde, agir = true) {
  const annonces = monde.travail.annoncesMort, tic = monde.tic;
  if (annonces.length !== monde.organismes.length) preparerAnnonces(monde);   // (au premier appel)
  for (let id = 1; id < monde.organismes.length; id++) {
    const org = monde.organismes[id], E = org.etat;
    bilanOrganisme(monde, org, agir);
    const meurt = agir & (org.n === 0) & !E.mort, a = annonces[id];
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

/**
 * Fait le bilan de `org` (aucune allocation) ; ne l'écrit que si `agir` est vrai : tous les calculs sont faits, et
 * chaque valeur est récrite telle qu'elle était sinon (sans branche : la fonction optimisée n'a pas de chemin qu'elle
 * n'aurait jamais vu le jour où elle écrit).
 */
export function bilanOrganisme(monde, org, agir = true) {
  const E = org.etat, B = E.bilan, vu = E.vu, cumul = E.cumul, K = monde.K, e = agir === true;
  for (let c = 0; c < CUMULS.length; c++) difference(B[CUMULS[c]], cumul[CUMULS[c]], vu[CUMULS[c]], K, e);
  const nees = E.nees, mortes = E.mortes, vn = vu.nees, vm = vu.mortes;
  B.nees = e ? nees - vn : B.nees; vu.nees = e ? nees : vn;
  B.mortes = e ? mortes - vm : B.mortes; vu.mortes = e ? mortes : vm;
  for (let k = 0; k < K; k++) { let b = 0; for (let c = 0; c < BRULES.length; c++) b += B[BRULES[c]][k]; const b0 = B.brule[k]; B.brule[k] = e ? b : b0; }
  // stocks : une passe sur les cellules par nutriment
  const P = org.P, liste = org.liste, n = org.n, m = monde.m, vol = monde.vol;
  let bio = 0;
  for (let a = 0; a < n; a++) bio += m[liste[a]];
  const t0 = B.tic, c0 = B.cellules, bio0 = B.biomasse;
  B.tic = e ? monde.tic : t0; B.cellules = e ? n : c0; B.biomasse = e ? bio : bio0;
  for (let k = 0; k < K; k++) {
    const phi = monde.phi[k], prov = monde.provision[k], chan = monde.chantier[k], cap = P.capacite[k], capV = P.capaciteVeine[k];
    let mobile = 0, provision = 0, chantier = 0;
    for (let a = 0; a < n; a++) { const i = liste[a]; mobile += (cap * m[i] + capV * vol[i]) * phi[i]; provision += prov[i]; chantier += chan[i]; }
    let tresor = 0;
    for (let h = 0; h < E.coeurs.length; h++) tresor += E.coeurs[h].tresor[k];
    const tissu = P.composition[k] * bio, total = mobile + provision + chantier + tissu + tresor;
    const s0 = B.mobile[k], s1 = B.provision[k], s2 = B.chantier[k], s3 = B.tissu[k], s4 = B.tresor[k], s5 = B.total[k];
    B.mobile[k] = e ? mobile : s0; B.provision[k] = e ? provision : s1; B.chantier[k] = e ? chantier : s2;
    B.tissu[k] = e ? tissu : s3; B.tresor[k] = e ? tresor : s4; B.total[k] = e ? total : s5;
  }
}

/** Si `e` : b = a − v, puis v = a (nutriment par nutriment) ; sinon b et v sont récrits tels quels. */
function difference(b, a, v, K, e) {
  for (let k = 0; k < K; k++) { const ak = a[k], vk = v[k], bk = b[k], d = ak - vk; b[k] = e ? d : bk; v[k] = e ? ak : vk; }
}
