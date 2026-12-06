// PLASMODE v2 — le corps : les champs d'une cellule vivante et de ses arêtes, la naissance et la mort d'une cellule,
// les comptes de matière du corps. Toute la matière d'un nutriment k se trouve, à tout instant, dans l'un de ces
// comptes : le stock mobile des veines (capacité × phi), la réserve locale (provision), le chantier (matière mise de
// côté pour construire), le tissu (composition × biomasse) et le trésor de l'organisme. Une cellule qui meurt la
// rend toute : aux voisines de son organisme (moins la part brûlée du tissu), ou au sol si elle meurt seule.

import { champ, champOrganisme, compte, aLaNaissance, apresRestauration, ajouter, retirer, arete, ouverte, creerOrganisme } from './monde.js';
import { parametres } from './parametres.js';
import { deposerDetritus } from './sol.js';

export const JAMAIS = -(1 << 30);   // date de dernier passage de l'onde d'une cellule que l'onde n'a jamais touchée

/** Déclare les champs du corps et ses comptes de matière. */
export function installerCorps(monde) {
  // --- par cellule (remis à leur valeur par défaut quand la cellule meurt) ---
  champ(monde, 'm');                                        // biomasse
  champ(monde, 'cible');                                    // biomasse visée par le tissu (calculée par l'étape du tissu)
  champ(monde, 'phi', { nutriment: true });                 // concentration du stock mobile
  champ(monde, 'provision', { nutriment: true });           // réserve locale (quantité)
  champ(monde, 'chantier', { nutriment: true });            // matière mise de côté pour construire (quantité)
  champ(monde, 'solution', { nutriment: true });            // concentration rendue par le gradient conjugué au dernier tic
  champ(monde, 'variation', { nutriment: true });           // sa variation d'un tic à l'autre (départ extrapolé du solveur)
  champ(monde, 'vol');                                      // volume des veines de la cellule : Σ L·√D / 2 sur ses 8 arêtes
  champ(monde, 'usage');                                    // usage du tissu au dernier tic (flux net, appétits, absorption)
  champ(monde, 'sat', { defaut: 1 });                       // satisfaction de l'entretien au dernier tic, de 0 à 1
  champ(monde, 'tissu', { type: Uint8Array });              // vocation (0 : tissu ordinaire, 1 : cœur)
  champ(monde, 'front', { type: Uint8Array });              // 0 : pas une pointe, 1 : pointe, 2 : née, pas encore évaluée
  champ(monde, 'score');                                    // note de la meilleure voisine libre d'une pointe
  champ(monde, 'bdir', { type: Uint8Array });               // direction de cette voisine (0 à 7)
  champ(monde, 'dirige', { type: Uint8Array });             // 1 : cette voisine est attirée par une intention
  champ(monde, 'dir', { type: Uint8Array, defaut: 255 });   // direction dans laquelle la cellule est née (255 : aucune)
  champ(monde, 'elu', { type: Uint8Array });                // 1 : exploratrice élue de son bloc au dernier tic
  champ(monde, 'tFeu', { type: Int32Array, defaut: JAMAIS });   // tic du dernier passage de l'onde du pouls
  champ(monde, 'ne', { type: Int32Array });                 // tic de naissance
  // --- par arête ---
  champ(monde, 'D', { par: 'arete' });                      // conductance (la veine)
  champ(monde, 'Q', { par: 'arete' });                      // débit du dernier tic : Σ_k poidsFlux[k] · |flux_k|
  champ(monde, 'Qm', { par: 'arete', nutriment: true });    // flux signé lissé (flux net) de chaque nutriment
  champ(monde, 'empreinte', { par: 'arete' });              // mémoire de service de la veine, de 0 à 1
  // --- par organisme ---
  champOrganisme(monde, 'attrait');                         // attrait des intentions pour les pointes (voir intention.js)

  aLaNaissance(monde, (m, org, i) => {
    const D0 = org.P.D0, proprio = m.proprio, voisin = m.voisin, D = m.D;
    for (let d = 0; d < 8; d++) if (proprio[i + voisin[d]] === org.id && ouverte(m, i, d)) D[arete(m, i, d)] = D0;
    m.ne[i] = m.tic; m.front[i] = 2;
  });

  // les paramètres d'un organisme restauré sont refaits par parametres() : mêmes valeurs, rangées comme à la création
  apresRestauration(monde, m => { for (let id = 1; id < m.organismes.length; id++) { const org = m.organismes[id]; org.P = parametres(org.P, m.K); } });

  compte(monde, 'mobile', (m, k) => {
    let s = 0;
    for (let id = 1; id < m.organismes.length; id++) {
      const org = m.organismes[id], cap = org.P.capacite[k], capV = org.P.capaciteVeine[k], phi = m.phi[k];
      for (let a = 0; a < org.n; a++) { const i = org.liste[a]; s += (cap * m.m[i] + capV * m.vol[i]) * phi[i]; }
    }
    return s;
  });
  compte(monde, 'provisions', (m, k) => somme(m, m.provision[k]));
  compte(monde, 'chantiers', (m, k) => somme(m, m.chantier[k]));
  compte(monde, 'tissus', (m, k) => {
    let s = 0;
    for (let id = 1; id < m.organismes.length; id++) { const org = m.organismes[id]; let b = 0; for (let a = 0; a < org.n; a++) b += m.m[org.liste[a]]; s += org.P.composition[k] * b; }
    return s;
  });
  compte(monde, 'tresors', (m, k) => { let s = 0; for (let id = 1; id < m.organismes.length; id++) s += m.organismes[id].etat.tresor[k]; return s; });
}

function somme(m, t) {
  let s = 0;
  for (let id = 1; id < m.organismes.length; id++) { const org = m.organismes[id]; for (let a = 0; a < org.n; a++) s += t[org.liste[a]]; }
  return s;
}

/**
 * Cumuls par nutriment, depuis le début de la partie (le bilan en tire les quantités de chaque seconde) : extrait du
 * sol ; brûlé par l'entretien, le prix du pouls, la faim (autodigestion), les pertes (part brûlée du tissu résorbé ou
 * mort), le périssable ; rendu à la réserve (recycle : tissu résorbé, mortes entourées) ; construit (épaississement et
 * cellules neuves) ; prélevé par le cœur ; gaspillé (trop-plein du trésor, brûlé) ; laissé au sol (détritus) ; dépensé.
 */
export const CUMULS = ['extrait', 'entretien', 'pompe', 'faim', 'pertes', 'perissable', 'recycle', 'construit', 'coeur', 'gaspille', 'detritus', 'depense'];
/** Stocks du bilan, par nutriment : stock mobile, réserve, chantier, tissu, trésor. */
export const STOCKS = ['mobile', 'provision', 'chantier', 'tissu', 'tresor'];

/** État simple d'un organisme neuf (monde à K nutriments). */
export function etatOrganisme(K) {
  // tableaux de nombres à virgule dès le départ : un tableau d'entiers qui reçoit son premier nombre à virgule (le
  // premier trop-plein du trésor, au bout de quelques minutes) désoptimise les fonctions qui l'écrivent
  const zeros = () => Array.from({ length: K }, () => 0.5).fill(0), cumul = {}, vu = {}, bilan = {};
  for (const c of CUMULS) { cumul[c] = zeros(); vu[c] = zeros(); bilan[c] = zeros(); }
  bilan.brule = zeros();
  for (const s of STOCKS) bilan[s] = zeros();
  bilan.total = zeros();
  const etat = {
    coeur: -1,             // cellule du cœur (-1 : aucune)
    tresor: zeros(),       // trésor de l'organisme, par nutriment (compte de matière)
    revenu: zeros(),       // prélèvement du cœur, par seconde, lissé
    prelevement: zeros(),  // prélèvement du cœur au dernier tic, par seconde
    smax: -1e9,            // meilleure note d'une pointe dirigée au dernier tic (sélection du front)
    phiMoy: 0,             // concentration moyenne du sucre, pondérée par la biomasse, au dernier tic
    pointes: 0, exploratrices: 0,   // pointes servies au dernier tic
    iterations: 0,         // itérations du gradient conjugué au dernier tic (somme sur les nutriments)
    // part des sorties du transport retirée au dernier tic faute de contenu (1 − theta, la plus grande sur les
    // nutriments : transport.js) ; 0 quand le solveur a convergé. Créée avec un nombre à virgule, comme les tableaux.
    reduction: 0.5,
    // absorption de nourriture lissée (tous nutriments) et ses moments en x et en y : leur rapport est le barycentre de
    // l'absorption, vers lequel se déplace un cœur affamé (coeur.js)
    baryPoids: 0, baryX: 0, baryY: 0,
    nees: 0, mortes: 0,    // cellules nées et mortes depuis le début
    cumul,
    // intentions (intention.js) : { numero, x, y } de la plus ancienne à la plus récente, dernier numéro donné, et cible
    // de scène (commande viser du joueur scripté, -1 : aucune)
    intentions: [], numeroIntention: 0, visee: -1,
    // bilan de la dernière seconde (bilan.js), mis à jour une fois par seconde : tic de la mise à jour, cellules,
    // biomasse, cellules nées et mortes pendant la seconde ; par nutriment, la différence de chaque cumul sur la
    // seconde, le total brûlé, les stocks et leur total
    bilan: { tic: -1, cellules: 0, biomasse: 0.5, nees: 0, mortes: 0, ...bilan },
    vu: { nees: 0, mortes: 0, ...vu },   // les cumuls et les compteurs à la dernière mise à jour du bilan
    mort: false,           // organismeMort a été publié
  };
  etat.bilan.biomasse = 0; etat.reduction = 0;   // (créés avec un nombre à virgule, comme les tableaux ci-dessus)
  return etat;
}

/** Crée un organisme avec ses paramètres (valeurs par défaut + surcharges) et son état initial. */
export function creerCorps(monde, { nom = '', joueur = false, surcharges = {} } = {}) {
  return creerOrganisme(monde, { nom, joueur, parametres: parametres(surcharges, monde.K), etat: etatOrganisme(monde.K) });
}

/** Fait naître la cellule i dans `org` avec la biomasse `m` (et rien d'autre : ses stocks sont vides). */
export function naitre(monde, org, i, m) {
  if (!ajouter(monde, org, i)) return false;
  monde.m[i] = m; monde.cible[i] = m; org.etat.nees++;
  return true;
}

/**
 * Mort naturelle de la cellule i : si elle a des voisines de son organisme, sa matière (le tissu, moins la part brûlée,
 * et tous ses stocks) passe à leurs réserves ; sinon tout reste au sol, comme détritus (ce que fait mourirAuSol). Elle
 * laisse du mucus. Le cas sans voisine est écrit dans le même chemin, sans appel ni branche (le reste à déposer vaut 0
 * quand tout est passé aux voisines) : la première mort isolée, rare, ne doit pas emprunter un chemin que la version
 * optimisée de la fonction n'a jamais vu (une désoptimisation).
 */
export function mourir(monde, org, i) {
  const { proprio, voisin, K } = monde, id = org.id;
  // les voisines de son organisme qui la touchent par un pas ouvert (une diagonale fermée par un mur ne compte pas)
  let nb = 0;
  for (let d = 0; d < 8; d++) if (proprio[i + voisin[d]] === id && ouverte(monde, i, d)) nb++;
  const seule = nb === 0, P = org.P, mi = monde.m[i], vi = monde.vol[i], recy0 = P.recyclage, recy = seule ? 1 : recy0;
  const cumul = org.etat.cumul, rDet = monde.etat.regles.richesseDetritus;
  for (let k = 0; k < K; k++) {
    const bio = P.composition[k] * mi, stock = (P.capacite[k] * mi + P.capaciteVeine[k] * vi) * monde.phi[k][i];
    const total = recy * bio + stock + monde.provision[k][i] + monde.chantier[k][i], part = total / nb, prov = monde.provision[k];
    let reste = total, vus = 0;
    for (let d = 0; d < 8; d++) { const j = i + voisin[d]; if (proprio[j] !== id || !ouverte(monde, i, d)) continue; vus++; const q = vus < nb ? part : reste; prov[j] += q; reste -= q; }
    // reste : 0 quand la dernière voisine a pris ce qui restait, tout quand il n'y a pas de voisine (au sol)
    const sol = monde.reserve[k], richesse = monde.richesse[k], ri = richesse[i];
    sol[i] += reste; richesse[i] = seule & (ri < rDet) ? rDet : ri;
    const brule = bio - recy * bio, rb = recy * bio, recycle = seule ? 0 : rb;
    monde.brule[k] += brule; cumul.pertes[k] += brule; cumul.recycle[k] += recycle; cumul.detritus[k] += reste;
  }
  retirer(monde, i);
  monde.mucus[i] = 1; org.etat.mortes++;
}

/**
 * Tue la cellule i en laissant TOUTE sa matière (tissu, stock mobile, réserve, chantiers) dans le sol de sa cellule,
 * comme détritus. `mucus` : le mucus laissé (1 pour une mort naturelle). Sert aux morts sans voisine et aux coupes.
 */
export function mourirAuSol(monde, org, i, mucus = 1) {
  const P = org.P, mi = monde.m[i], vi = monde.vol[i], cumul = org.etat.cumul;
  for (let k = 0; k < monde.K; k++) {
    const q = P.composition[k] * mi + (P.capacite[k] * mi + P.capaciteVeine[k] * vi) * monde.phi[k][i] + monde.provision[k][i] + monde.chantier[k][i];
    deposerDetritus(monde, i, k, q); cumul.detritus[k] += q;
  }
  retirer(monde, i);
  monde.mucus[i] = mucus; org.etat.mortes++;
}
