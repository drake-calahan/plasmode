// PLASMODE v2 — les comptes rendus : le bilan du pouls de chaque organisme (`org.etat.bilan`, cahier du jalon 1, § 5.1 et
// § 7.3, tâche 5), que lit la trame, et l'annonce organismeMort. Les bilans à 1 Hz (le compte rendu de chaque seconde :
// différences des cumuls, stocks, cellules, biomasse) sont retirés du jeu (§ 7.3, tâche 5, et arbitrage 10 du § 7.4) ;
// les outils et les essais lisent les cumuls (`org.etat.cumul`) et recomptent les stocks depuis l'état.
// Un organisme qui n'a plus aucune cellule publie organismeMort, une seule fois.

import { publierSi, apresRestauration, apresCopie } from './monde.js';
import { clorePouls } from './comptes.js';

/** Prépare l'annonce organismeMort de chaque organisme (et un brouillon) : publiée au plus une fois, sans branche. */
export function installerBilans(monde) {
  monde.travail.annoncesMort = [];
  apresRestauration(monde, m => { m.travail.annoncesMort.length = 0; });
  apresCopie(monde, m => { m.travail.annoncesMort.length = 0; });   // (jumelle du J2 : monde.js, copierMondeDans)
}

/**
 * Étape de chaque tic : la matière de chaque organisme (matiereOrganisme) et son bilan du pouls (bilanPouls, écrit à la
 * fin du pouls) ; puis, une fois par seconde (`agir`, le tic de reste 9 : voir regles.js ; vrai par défaut, pour un appel
 * direct), l'annonce organismeMort de ceux qui viennent de perdre leur dernière cellule (publierSi : pas de chemin jamais
 * vu dans la fonction optimisée le jour d'une mort). Les sommes sont faites à chaque tic : appelées une fois par pouls,
 * elles resteraient longtemps interprétées, et l'interpréteur met en boîte chaque nombre à virgule qu'il calcule.
 */
export function faireBilans(monde, agir = true) {
  const annonces = monde.travail.annoncesMort, tic = monde.tic;
  if (annonces.length !== monde.organismes.length) preparerAnnonces(monde);   // (au premier appel)
  for (let id = 1; id < monde.organismes.length; id++) {
    const org = monde.organismes[id], E = org.etat, per = org.P.periodePouls | 0;
    matiereOrganisme(monde, org);
    bilanPouls(monde, org, tic % per === per - 1);
    clorePouls(org, tic % per === per - 1 ? 1 : 0);   // (décision 194 b : le champ 54, au même tic que les lignes)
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
 * La matière de `org`, nutriment par nutriment, dans `org.etat.bilan.matiere` (aucune allocation) : stock mobile
 * ((capacite·m + capaciteVeine·vol)·facteurC·φ ; facteurC 4 dans une Citerne active, décision 100 c du J3), réserves, chantiers, tissu (Σ mt[k], soit composition × biomasse plus les écarts
 * mtEcart des cellules qui ne sont pas ordinaires : J3-02, tissu.js) et trésors de ses cœurs. Le
 * bilan du pouls la lit pour l'arrondi.
 */
export function matiereOrganisme(monde, org) {
  const E = org.etat, B = E.bilan, K = monde.K, P = org.P, liste = org.liste, n = org.n, m = monde.m, vol = monde.vol, fC = monde.facteurC;
  let bio = 0;
  for (let a = 0; a < n; a++) bio += m[liste[a]];
  for (let k = 0; k < K; k++) {
    const phi = monde.phi[k], prov = monde.provision[k], chan = monde.chantier[k], cap = P.capacite[k], capV = P.capaciteVeine[k];
    const ecart = monde.mtEcart[k];
    let mobile = 0, provision = 0, chantier = 0, tissu = 0;
    for (let a = 0; a < n; a++) { const i = liste[a]; mobile += (cap * m[i] + capV * vol[i]) * fC[i] * phi[i]; provision += prov[i]; chantier += chan[i]; tissu += ecart[i]; }
    let tresor = 0;
    for (let h = 0; h < E.coeurs.length; h++) tresor += E.coeurs[h].tresor[k];
    // (le reste d'une Poussée en cours de l'organisme, poussee.js, compte dans ses trésors)
    if (k === 0 && monde.etatJ2) { const PZ = monde.etatJ2.poussees; for (let a = 0; a < PZ.length; a++) if (PZ[a].org === org.id) tresor += PZ[a].reste; }
    // (tissu : la somme des écarts, 0 tant qu'aucune cellule n'a d'autre type que l'ordinaire ; x + 0 = x)
    B.matiere[k] = mobile + provision + chantier + (P.composition[k] * bio + tissu) + tresor;
  }
}

/** rnd(x) = signe(x)·floor(|x| + 0,5) (cahier du jalon 1, § 5.1). */
// (0 − r et non −r : un zéro négatif, perdu par JSON, ferait différer l'instantané repris de la partie continue)
function rnd(x) { const ax = x < 0 ? -x : x, r = Math.floor(ax + 0.5); return x < 0 ? 0 - r : r; }

const NL = 8, NT = 4, ZEROS = new Float64Array(8);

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
  // le contact (contact.js) : la moitié laissée au sol « combat » est une Perte (ligne L7) ; les Échanges sont le reçu
  // moins ce qui est cédé aux attaquantes (le cédé, moins la moitié au sol)
  const cx = org.etatJ2.contact;
  // la ligne « apporté » (décision 104 i, lot R5 : le sucre du Lichen) entre au Revenu ; 0 ailleurs (x + 0 = x)
  const ap = org.etatJ2.apporte ?? ZEROS;
  // les Trocs (lot R6 du J3 ; troc.js) entrent aux Échanges, + reçu, − donné ; 0 hors du Troc (x + 0 = x)
  const ec = org.etatJ2.echange ?? ZEROS;
  for (let k = 0; k < K; k++) {
    const l0 = cu.extraitGisement[k], l1 = cu.extrait[k] - l0, l2 = cu.entretien[k], l3 = cu.pompe[k], l4 = cu.pertes[k];
    const l5 = cu.faim[k] + cu.perissable[k], l6 = cu.tropPlein[k] + cu.gaspille[k], l7 = cu.detritus[k] + cx.sol[k], b = k * NL;
    L[b] = l0; L[b + 1] = l1; L[b + 2] = l2; L[b + 3] = l3; L[b + 4] = l4; L[b + 5] = l5; L[b + 6] = l6; L[b + 7] = l7;
    const tR = l0 + l1 + ap[k], tE = 0 - (l2 + l3), tP = 0 - (l4 + l5 + l6 + l7), tX = cx.recu[k] - cx.cede[k] - cu.depense[k] + cx.sol[k] + ec[k], M = B.matiere[k];   // (0 − x : aucun zéro négatif)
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
  // (décision 92 e, lot I2b) le champ 46 : la perte d'autodigestion du dernier pouls, différence d'etatJ2.autodigestion
  // d'une fin de pouls à l'autre, prise au même instant que les lignes du champ 18
  const J = org.etatJ2, ad = J.autodigestion, adP = J.autodigestionPouls, adD = J.autodigestionDernier;
  if (adP !== undefined) for (let k = 0; k < K; k++) { const a = ad[k], p = adP[k], d = adD[k]; adD[k] = f === 1 ? a - p : d; adP[k] = f === 1 ? a : p; }
  const dep = B.depart, tp = B.ticPouls;
  B.depart = init === 1 ? tic : dep; B.ticPouls = f === 1 ? tic : tp;
}
