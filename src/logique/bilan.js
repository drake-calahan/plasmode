// PLASMODE v2 — les comptes rendus. Une fois par seconde, le bilan de chaque organisme (`org.etat.bilan`) : ce qui
// s'est passé pendant la dernière seconde (la différence de chaque cumul, nutriment par nutriment : extrait, brûlé par
// cause, rendu, construit, prélevé par le cœur, gaspillé, laissé au sol, dépensé ; cellules nées et mortes), et l'état
// à la fin de la seconde (cellules, biomasse, stocks de chaque nutriment). C'est ce que liront le bandeau du jeu, les
// lentilles, les rivales et l'arène. La matière d'un organisme se conserve d'une seconde à l'autre :
//   total(t) − total(t − 1 s) = extrait − brûlé − dépensé − détritus.
// Un organisme qui n'a plus aucune cellule publie organismeMort, une seule fois.

import { publierSi, apresRestauration } from './monde.js';
import { CUMULS, STOCKS } from './corps.js';

const BRULES = ['entretien', 'pompe', 'faim', 'pertes', 'perissable', 'gaspille', 'tropPlein'];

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
    const org = monde.organismes[id], E = org.etat, per = org.P.periodePouls | 0;
    bilanOrganisme(monde, org, agir);
    bilanPouls(monde, org, tic % per === per - 1);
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
    B.matiere[k] = total;   // (à chaque tic : le bilan du pouls la lit)
  }
}

/** rnd(x) = signe(x)·floor(|x| + 0,5) (cahier du jalon 1, § 5.1). */
// (0 − r et non −r : un zéro négatif, perdu par JSON, ferait différer l'instantané repris de la partie continue)
function rnd(x) { const ax = x < 0 ? -x : x, r = Math.floor(ax + 0.5); return x < 0 ? 0 - r : r; }

const NL = 8, NT = 4;

/**
 * Bilan du pouls de `org` (cahier du jalon 1, § 5.1 et § 7.3, tâche 5), à chaque tic, écrit seulement à la fin d'un pouls
 * (`fin`, tic ≡ 59 mod 60) : tout est calculé à chaque appel, et les valeurs sont récrites telles quelles sinon. Les lignes
 * sont tirées des cumuls par cause de l'organisme, que chaque transfert tient à jour (corps.js, CUMULS) : L0 l'extraction
 * des gisements (absorption sur une cellule de gisement), L1 les détritus repris (absorption ailleurs), L2 l'entretien,
 * L3 la pompe, L4 la part non recyclée, L5 l'autodigestion, la famine et le périssable, L6 le trop-plein au-delà du Lobe
 * gras, L7 ce qui va au sol. Termes : Revenu = L0 + L1, Entretien = −(L2 + L3), Pertes = −(L4 + … + L7), Échanges =
 * −dépense (aucune ligne). Terme affiché = rnd(terme) − rnd(cumulPouls[terme]) ; surplus affiché = leur somme ; arrondi =
 * somme des surplus affichés − variation de matière depuis le départ (matiere0 : la matière d'avant le premier tic de
 * l'organisme, déduite au premier appel). Les pertes des corps déliés (cumulDelie) suivent la même règle d'arrondi.
 */
export function bilanPouls(monde, org, fin) {
  const E = org.etat, B = E.bilan, cu = E.cumul, K = monde.K, tic = monde.tic, init = B.depart < 0 ? 1 : 0, f = fin ? 1 : 0;
  const L = B.cumul, LP = B.lignesPouls, CP = B.cumulPouls, ligne = B.lignes, termes = B.termes;
  for (let k = 0; k < K; k++) {
    const l0 = cu.extraitGisement[k], l1 = cu.extrait[k] - l0, l2 = cu.entretien[k], l3 = cu.pompe[k], l4 = cu.pertes[k];
    const l5 = cu.faim[k] + cu.perissable[k], l6 = cu.tropPlein[k] + cu.gaspille[k], l7 = cu.detritus[k], b = k * NL;
    L[b] = l0; L[b + 1] = l1; L[b + 2] = l2; L[b + 3] = l3; L[b + 4] = l4; L[b + 5] = l5; L[b + 6] = l6; L[b + 7] = l7;
    const tR = l0 + l1, tE = 0 - (l2 + l3), tP = 0 - (l4 + l5 + l6 + l7), tX = 0 - cu.depense[k], M = B.matiere[k];   // (0 − x : aucun zéro négatif)
    const m0 = B.matiere0[k], m0n = M - (tR + tE + tP + tX); B.matiere0[k] = init === 1 ? m0n : m0;
    // fin de pouls : termes affichés, surplus, lignes et échanges du pouls, puis cumulPouls et lignesPouls
    const c = k * NT, p0 = CP[c], p1 = CP[c + 1], p2 = CP[c + 2], p3 = CP[c + 3];
    const aR = rnd(tR) - rnd(p0), aE = rnd(tE) - rnd(p1), aP = rnd(tP) - rnd(p2), aX = rnd(tX) - rnd(p3), s = aR + aE + aP + aX;
    const t0 = termes[c], t1 = termes[c + 1], t2 = termes[c + 2], t3 = termes[c + 3];
    termes[c] = f === 1 ? aR : t0; termes[c + 1] = f === 1 ? aE : t1; termes[c + 2] = f === 1 ? aP : t2; termes[c + 3] = f === 1 ? aX : t3;
    CP[c] = f === 1 ? tR : p0; CP[c + 1] = f === 1 ? tE : p1; CP[c + 2] = f === 1 ? tP : p2; CP[c + 3] = f === 1 ? tX : p3;
    const s0 = B.surplus[k], x0 = B.echanges[k], x1 = tX - p3, af0 = B.affiche[k], af1 = af0 + s;
    B.surplus[k] = f === 1 ? s : s0; B.echanges[k] = f === 1 ? x1 : x0; B.affiche[k] = f === 1 ? af1 : af0;
    for (let l = 0; l < NL; l++) { const v = L[b + l], w = LP[b + l], g = ligne[b + l], d = v - w; ligne[b + l] = f === 1 ? d : g; LP[b + l] = f === 1 ? v : w; }
    const ar0 = B.arrondi[k], ar1 = af1 - (M - B.matiere0[k]); B.arrondi[k] = f === 1 ? ar1 : ar0;
    // les pertes des corps déliés, à la même règle d'arrondi
    const cd = cu.pertesDelie[k], dP = B.deliePouls[k], d0 = B.delie[k], d1 = rnd(cd) - rnd(dP); B.cumulDelie[k] = cd;
    B.delie[k] = f === 1 ? d1 : d0; B.deliePouls[k] = f === 1 ? cd : dP;
  }
  const dep = B.depart, tp = B.ticPouls;
  B.depart = init === 1 ? tic : dep; B.ticPouls = f === 1 ? tic : tp;
}

/** Si `e` : b = a − v, puis v = a (nutriment par nutriment) ; sinon b et v sont récrits tels quels. */
function difference(b, a, v, K, e) {
  for (let k = 0; k < K; k++) { const ak = a[k], vk = v[k], bk = b[k], d = ak - vk; b[k] = e ? d : bk; v[k] = e ? ak : vk; }
}
