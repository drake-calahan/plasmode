// PLASMODE v2 — le corps : les champs d'une cellule vivante et de ses arêtes, la naissance et la mort d'une cellule,
// les comptes de matière du corps. Toute la matière d'un nutriment k se trouve, à tout instant, dans l'un de ces
// comptes : le stock mobile des veines (capacité × phi), la réserve locale (provision), le chantier (matière mise de
// côté pour construire), le tissu (composition × biomasse) et le trésor de chaque cœur de l'organisme. Une cellule qui
// meurt la rend toute : aux voisines vivantes de son organisme (moins la part brûlée du tissu), ou au sol si elle n'en a
// aucune.

import { champ, champOrganisme, compte, aLaNaissance, apresRestauration, ajouter, retirer, arete, ouverte, creerOrganisme, variables, listeObjets, ORGANISMES_MAX } from './monde.js';
import { parametres } from './parametres.js';
import { deposerDetritus } from './sol.js';
import { nouveauJeton, JETONS_ACTE_I, EPINGLES_MAX, SERVIES_CASES, SERVIES_LARGEUR } from './intention.js';
import { PC, PC_TAILLE, SAUVAGE as SAUVAGE_JEU } from './evolution/alleles.js';
import { chocsNeufs, horlogeNeuve, placeJeu } from './evolution/regles-propres.js';
import { comptesNeufs, colonneSol, reprendreComptes } from './comptes.js';
import { CG_DELIE, CG_RENDUE } from './trame-format.js';
import { coupsNeufs, coupsInconnus } from './coups.js';
import { CHEMIN_MAX } from './chemin-poussee.js';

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
  // le type de tissu de l'acte II (J3-02, cahier du jalon 3, partie 1 § 2.2 et § 5.2 ; Divergence D-2 : le champ tissu garde
  // la vocation) : 0 ordinaire, 1 organe, 2 cuirasse, 3 blindé, 4 kyste, 5 grenier, 6 gaine (TYPES_TISSU) ; et l'écart de
  // la matière du tissu de la cellule à un tissu ordinaire de même biomasse : mt[k] = composition[k]·m + mtEcart[k]
  // (tissu.js, matiereTissu). Déclarés j3 (comptés comme ceux du J2 : l'empreinte ne les lit que s'ils ne sont pas
  // neutres, 0 tant qu'aucune cellule n'a d'autre type que l'ordinaire ; un état du J1 ou du J2 relu les met à 0).
  champ(monde, 'typeTissu', { type: Uint8Array, j3: true });
  champ(monde, 'mtEcart', { nutriment: true, j3: true });
  // la demande de changement de type (J3-03, partie 1 § 2.3 et § 5.2) : le type visé, servi au chantier par changerTypes
  // (tissu.js) ; 255 (SANS_DEMANDE) : aucune demande. Déclaré j3, neutre à 255.
  champ(monde, 'typeCible', { type: Uint8Array, defaut: 255, j3: true });
  // l'attente d'un changement de type (décision 73 f du cahier du jalon 3), en tics, saturée à 65 535 : avancée de 1 à
  // chaque tic où la cellule attend son type (tissu.js, changerTypes à l'étape du tissu), remise à 0 dès qu'elle n'attend
  // plus ; l'événement typeEnAttente (38) est publié une fois, au 21e pouls d'attente (ATTENTE_PUBLIEE). Déclaré j3,
  // neutre à 0.
  champ(monde, 'attenteType', { type: Uint16Array, j3: true });
  // le facteur de la capacité C du stock mobile (Citerne C × 4, décision 100 c du cahier du jalon 3, lot E4c) : 4 dans une
  // cellule de tissu organe d'une Citerne active, 1 ailleurs. Partout où le contenu mobile se lit, C = (capacite·m +
  // capaciteVeine·vol)·facteurC (× 1 : le résultat au bit près). Il change avec φ ← φ/4 (ou × 4) à l'activation et quand
  // l'organe cesse (organes/sites-organe.js, refaireOrganes), le contenu C·φ restant le même ; une cellule qui meurt revient
  // à 1 (vivant). Déclaré j3, neutre à 1.
  champ(monde, 'facteurC', { type: Uint8Array, defaut: 1, j3: true });
  // les compteurs des tissus passifs (J3-04, partie 1 § 2.4 et § 5.2), en tics, saturés à 65 535 : stress (contact
  // continu) et sansContact (absence de contact continue), avancés de 10 à chaque contact (contact.js, tics ≡ 1) ;
  // grenierT (usage continu sous use0), avancé de 10 à chaque passage 1/s (tissu.js, tissusPassifs). Neutres à 0 ; ils
  // ne bougent qu'à l'acte II, à K ≥ 2.
  champ(monde, 'stress', { type: Uint16Array, j3: true });
  champ(monde, 'sansContact', { type: Uint16Array, j3: true });
  champ(monde, 'grenierT', { type: Uint16Array, j3: true });
  champ(monde, 'front', { type: Uint8Array });              // 0 : pas une pointe, 1 : pointe, 2 : née, pas encore évaluée
  champ(monde, 'score');                                    // note de la meilleure voisine libre d'une pointe
  champ(monde, 'bdir', { type: Uint8Array });               // direction de cette voisine (0 à 7)
  champ(monde, 'dirige', { type: Uint8Array });             // 1 : cette voisine est attirée par une intention
  champ(monde, 'dir', { type: Uint8Array, defaut: 255 });   // direction dans laquelle la cellule est née (255 : aucune)
  champ(monde, 'capX', { type: Int32Array });               // cap continu (pointes.js) : cap (cx, cy), entiers de norme 256, ou nul
  // (Int32Array comme les autres champs entiers : une sorte de tableau de plus rend polymorphes les boucles sur les champs)
  champ(monde, 'capY', { type: Int32Array });
  champ(monde, 'ecart', { type: Int32Array });              // écart entier de la cellule au trait de son cap (Σ cap × u de ses pas)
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

  // La conductance d'une arête neuve (org.P.D0) de chaque organisme, par identifiant, est recopiée dans un tableau
  // typé (à la création du corps, à la restauration et à chaque tic, par bourgeonner) ; une naissance la copie sur ses
  // arêtes par TypedArray.set, d'un tableau typé à l'autre, sans la lire : une naissance est rare, ce code reste
  // longtemps interprété, et l'interpréteur met en boîte chaque nombre à virgule qu'il lit (une allocation).
  const D0 = new Float64Array(256);   // (moins de 256 organismes : monde.proprio)
  monde.travail.D0 = D0;
  // 1 : cellule relevée pour mourir à ce tic (croissance.js, releverMorts) ; leguer ne lui donne rien
  monde.travail.mourante = new Uint8Array(monde.N);
  // ce qu'une étape a brûlé pour chaque organisme (indice id·K + k), versé à monde.brule par numéro croissant (verserBrule)
  monde.travail.bruleOrg = new Float64Array((ORGANISMES_MAX + 1) * monde.K);
  monde.travail.vueD0 = Array.from({ length: 256 }, (_, id) => D0.subarray(id, id + 1));
  aLaNaissance(monde, (m, org, i) => {
    const proprio = m.proprio, voisin = m.voisin, D = m.D, d0 = m.travail.vueD0[org.id];
    for (let d = 0; d < 8; d++) if (proprio[i + voisin[d]] === org.id && ouverte(m, i, d)) D.set(d0, arete(m, i, d));
    m.ne[i] = m.tic; m.front[i] = 2;
  });

  // les paramètres et l'état d'un organisme restauré sont refaits comme à la création, avec les valeurs lues :
  // parametres() pour les paramètres, un état neuf rempli clé par clé pour l'état (un champ à virgule qui vaut un entier
  // dans l'instantané serait sinon rangé en entier : voir etatOrganisme). Décision 58 du jalon 3 : la clé plafondActeI,
  // retirée des paramètres, est ignorée à la relecture des sauvegardes du J1 et du J2 qui la portent encore (conteneurs
  // de version 1 et 2, états creux de version 1 à 3) ; aucune sauvegarde écrite depuis ne la porte
  apresRestauration(monde, m => {
    for (let id = 1; id < m.organismes.length; id++) {
      const org = m.organismes[id];
      if ('plafondActeI' in org.P) delete org.P.plafondActeI;
      org.P = parametres(org.P, m.K); m.travail.D0[id] = org.P.D0;
      org.etat = remplir(etatOrganisme(m.K), org.etat);
    }
  });

  installerEtatJ2(monde);

  compte(monde, 'mobile', (m, k) => {
    let s = 0;
    for (let id = 1; id < m.organismes.length; id++) {
      const org = m.organismes[id], cap = org.P.capacite[k], capV = org.P.capaciteVeine[k], phi = m.phi[k], fC = m.facteurC;
      for (let a = 0; a < org.n; a++) { const i = org.liste[a]; s += (cap * m.m[i] + capV * m.vol[i]) * fC[i] * phi[i]; }
    }
    return s;
  });
  compte(monde, 'provisions', (m, k) => somme(m, m.provision[k]));
  compte(monde, 'chantiers', (m, k) => somme(m, m.chantier[k]));
  compte(monde, 'tissus', (m, k) => {
    let s = 0;
    for (let id = 1; id < m.organismes.length; id++) { const org = m.organismes[id]; let b = 0, e = 0; for (let a = 0; a < org.n; a++) { const i = org.liste[a]; b += m.m[i]; e += m.mtEcart[k][i]; } s += org.P.composition[k] * b + e; }
    return s;
  });
  compte(monde, 'tresors', (m, k) => {
    let s = 0;
    for (let id = 1; id < m.organismes.length; id++) { const coeurs = m.organismes[id].etat.coeurs; for (let h = 0; h < coeurs.length; h++) s += coeurs[h].tresor[k]; }
    // le reste d'une Poussée en cours (poussee.js, nutriment 0) compte dans les trésors (cahier du jalon 2, § 3.10.4)
    if (k === 0 && m.etatJ2) { const P = m.etatJ2.poussees; for (let a = 0; a < P.length; a++) s += P[a].reste; }
    return s;
  });
  // la matière sortie du monde par le scalpel (sortirCellule ; cahier du jalon 2, § 3.10.10 et § 3.10.11) : un compte de
  // l'invariant, comme le brûlé
  compte(monde, 'sorti', (m, k) => m.etatJ2 ? m.etatJ2.sorti[k] : 0);
}

/**
 * Verse au compte brûlé du monde (monde.brule) ce qu'une étape a brûlé pour chaque organisme (monde.travail.bruleOrg),
 * par numéro d'organisme croissant, et remet ces sommes à 0 : une étape qui sert les organismes dans l'ordre de la
 * rotation fait ainsi la même somme quel que soit l'ordre de service (cahier du jalon 1, § 7.4, tâche 6).
 */
export function verserBrule(monde) {
  const b = monde.travail.bruleOrg, brule = monde.brule, K = monde.K, n = monde.organismes.length;
  for (let id = 1; id < n; id++) for (let k = 0; k < K; k++) { const x = id * K + k; brule[k] += b[x]; b[x] = 0; }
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
// (extraitGisement : la part de extrait prise sur une cellule de gisement, ligne L0 du bilan du pouls ; tropPlein : le trésor
// d'un cœur fondu qui ne trouve place ni dans l'autre cœur ni dans son Lobe gras, L6 ; pertesDelie : les pertes, entretien,
// pompe, périssable, résorption, famine et morts, des cellules d'un corps délié : bilan.js, bilanPouls)
export const CUMULS = ['extrait', 'entretien', 'pompe', 'faim', 'pertes', 'perissable', 'recycle', 'construit', 'coeur', 'gaspille', 'detritus', 'depense', 'extraitGisement', 'tropPlein', 'pertesDelie'];

/**
 * Un cœur neuf de coeurs[] (cahier du jalon 1, § 7.3, tâche 2 ; coeur.js) : sa cellule ; son trésor par nutriment (un
 * compte de matière) ; phase, le décalage de son battement (0 au J1 ; celui d'un relais, plus tard) ; prochain, le tic de
 * son prochain battement ; rang, ses battements depuis sa naissance ; repu par nutriment (1 : son puits est éteint) ; faim,
 * ses pouls de faim d'affilée ; provisoire (1 : né sur un corps délié, plafond [40, 20, 15]) ; cible, la cellule visée
 * par sa migration de faim (-1 hors d'un épisode) ; deplacement { actif, x, y }, la cible d'un deplacerCoeur (commande
 * fermée au J1 : jamais actif) ; detresse (1 : en détresse) et arme (1 : son corps a compté COEUR_SORTIE cellules au moins
 * une fois ; coeur.js, transport.js). Monde à K nutriments.
 */
export function nouveauCoeur(K, cellule = -1, prochain = 0, provisoire = 0, phase = 0) {
  // trésor : nombres à virgule dès le départ, comme les tableaux de l'état (voir etatOrganisme) ; sans Array.from ni
  // variables (Object.keys) : un cœur provisoire naît en cours de partie, et le tic n'alloue que ce qu'il crée et annonce
  // (1 360 octets par cœur avant, 1 512 au premier)
  const tresor = [0.5], repu = [0];
  for (let k = 1; k < K; k++) { tresor.push(0.5); repu.push(0); }
  // (chaque case est écrite ici : un tableau tiré d'un littéral partage le stockage du modèle jusqu'à sa première
  // écriture, et le code optimisé qui écrit repu[k] est désoptimisé par le premier cœur né en cours de partie)
  for (let k = 0; k < K; k++) { tresor[k] = 0; repu[k] = 0; }
  return { cellule, tresor, phase, prochain, rang: 0, repu, faim: 0, provisoire, cible: -1, deplacement: { actif: 0, x: -1, y: -1 }, detresse: 0, arme: 0 };
}
// (deplacement ne commence pas par x, y entiers : la forme cachée de { x, y } est celle des points de l'écran, qu'un objet
// de la logique ne partage pas ; docs/v2/architecture.md, décision 42 e du cahier du jalon 2)
// Les formes des cœurs sont fixées dès le chargement du module, sur deux cœurs jetés : leurs champs simples sont rendus
// « variables » (monde.js : un champ jamais réécrit est tenu pour constant, et le code qui l'a lu est désoptimisé le
// jour où il change), ce qui vaut pour tous les cœurs, qui ont la même forme ; et au deuxième cœur, le moteur fait le
// modèle du littéral et généralise le type du champ `deplacement`, ce qui désoptimise le code qui lit les cœurs (un cœur
// provisoire né tard dans une partie le faisait : migrerCoeurs, partie de référence graine 1, vers le tic 6 990).
for (let n = 0; n < 2; n++) { const c = nouveauCoeur(1); variables(c); variables(c.deplacement); }

/** État simple d'un organisme neuf (monde à K nutriments). */
export function etatOrganisme(K) {
  // tableaux de nombres à virgule dès le départ : un tableau d'entiers qui reçoit son premier nombre à virgule (le
  // premier trop-plein du trésor, au bout de quelques minutes) désoptimise les fonctions qui l'écrivent
  const zerosN = n => Array.from({ length: n }, () => 0.5).fill(0), zeros = () => zerosN(K), cumul = {};
  for (const c of CUMULS) cumul[c] = zeros();
  const etat = {
    // les cœurs, quatre au plus (nouveauCoeur ; coeur.js) : coeurs[0] est le cœur de départ (placerCoeur) ; une liste
    // d'objets dès le départ (listeObjets : monde.js)
    coeurs: listeObjets(),
    revenu: zeros(),       // prélèvement des cœurs, par seconde, lissé
    prelevement: zeros(),  // prélèvement des cœurs au dernier tic, par seconde
    smax: 0.5,             // meilleure note d'une pointe dirigée au dernier tic (sélection du front ; -1e9 : aucune)
    phiMoy: 0.5,           // concentration moyenne du sucre, pondérée par la biomasse, au dernier tic
    pointes: 0, exploratrices: 0,   // pointes servies au dernier tic
    iterations: 0,         // itérations du gradient conjugué au dernier tic (somme sur les nutriments)
    // part des sorties du transport retirée au dernier tic faute de contenu (1 − theta, la plus grande sur les
    // nutriments : transport.js) ; 0 quand le solveur a convergé
    reduction: 0.5,
    // absorption de nourriture lissée (tous nutriments) et ses moments en x et en y : leur rapport est le barycentre de
    // l'absorption, vers lequel migre un cœur affamé (coeur.js, migrerCoeurs)
    baryPoids: 0.5, baryX: 0.5, baryY: 0.5,
    nees: 0, mortes: 0,    // cellules nées et mortes depuis le début
    // tic de la dernière coupe (joueur ou rivale) qui a ôté des cellules, -1 : aucune (coupe.js) ; un corps qui se sépare
    // sans coupe depuis le dernier calcul des corps garde son cœur dans le plus grand morceau (coeur.js, composerCorps)
    ticCoupe: -1,
    cumul,
    // épingles (intention.js) : { n, x, y, type, t0 } de la plus ancienne à la plus récente, dernier numéro donné, cible
    // de scène (commande viser du joueur scripté, -1 : aucune) et jetons { etat, fin, x, y, type }, deux à l'acte I
    intentions: listeObjets(), numeroIntention: 0, visee: -1,   // (listeObjets : monde.js)
    jetons: listeObjets(Array.from({ length: JETONS_ACTE_I }, nouveauJeton)),
    // réglages de jeu (commande regler ; parametres.js, REGLAGES) : cran kc, curiosité, garde (notion d'après, toujours 0
    // au J1), le premier tic où chaque réglage se peut de nouveau (verrou de 300 tics), et l'entretien à la curiosité 1
    // (par nutriment, posé par creerCorps : la curiosité 2 le multiplie par 1,15)
    cran: 1, curiosite: 1, garde: 0, verrous: { cran: 0, curiosite: 0, garde: 0, phaseRelais: 0 }, entretien1: zeros(),
    bilan: {
      // bilan du pouls (cahier du jalon 1, § 5.1 et § 7.3, tâche 5 ; bilan.js, bilanPouls ; les bilans à 1 Hz sont retirés
      // du jeu, arbitrage 10 du § 7.4), par nutriment k : matiere, la matière de l'organisme (matiereOrganisme) ; cumul,
      // les lignes L0 à L7 depuis le départ (indice 8k + ligne) ; cumulPouls, les quatre termes exacts (Revenu,
      // Entretien, Pertes, Échanges ; indice 4k + terme) à la dernière fin de pouls ; lignesPouls, les lignes à la
      // dernière fin de pouls ; cumulDelie et deliePouls, les pertes des corps déliés ; ecart, la somme des R ; arrondi,
      // la somme des surplus affichés (affiche) moins la variation de matière depuis le départ (matiere − matiere0) ;
      // et ce qu'affiche le dernier pouls (ticPouls) : termes (entiers), surplus, lignes (non arrondies), echanges
      // (exacts), delie (entier). depart : le tic du premier bilan (−1 : pas encore)
      depart: -1, ticPouls: -1, cumul: zerosN(8 * K), cumulPouls: zerosN(4 * K), lignesPouls: zerosN(8 * K),
      cumulDelie: zeros(), deliePouls: zeros(), ecart: zeros(), arrondi: zeros(), affiche: zeros(), matiere: zeros(),
      matiere0: zeros(), termes: zerosN(4 * K), surplus: zeros(), lignes: zerosN(8 * K), echanges: zeros(), delie: zeros(),
    },
    mort: false,           // organismeMort a été publié
  };
  // les champs à virgule sont créés avec un nombre à virgule, comme les tableaux ci-dessus, puis mis à leur valeur de
  // départ : un champ créé avec un entier (-1e9 et 0 en sont) changerait de représentation à sa première vraie valeur
  // (pour smax, la première pointe dirigée, qui peut attendre une commande tardive), ce qui change la forme de l'objet
  // et désoptimise toutes les fonctions qui le lisent (consigne 10 c)
  etat.smax = -1e9; etat.phiMoy = 0; etat.reduction = 0; etat.baryPoids = 0; etat.baryX = 0; etat.baryY = 0;
  variables(etat); variables(etat.bilan);   // (monde.js : un champ jamais réécrit est tenu pour constant)
  return etat;
}

/**
 * Range les valeurs de `lu` dans l'objet neuf `neuf`, clé par clé et seulement pour les clés de `neuf` (sa forme reste
 * celle de la création) : listes de nombres copiées terme à terme, liste des épingles refaite par listeObjets
 * (une liste d'objets dès le départ : monde.js), listes des cœurs et des jetons refaites de même, chacun rempli dans un
 * cœur neuf (nouveauCoeur) ou un jeton neuf (nouveauJeton).
 */
function remplir(neuf, lu) {
  for (const cle of Object.keys(neuf)) {
    if (!(cle in lu)) continue;
    const n = neuf[cle], v = lu[cle];
    if (cle === 'intentions') neuf[cle] = listeObjets(v);
    else if (cle === 'jetons') { const t = listeObjets(); for (let a = 0; a < v.length; a++) t.push(remplir(nouveauJeton(), v[a])); neuf[cle] = t; }
    else if (cle === 'coeurs') { const t = listeObjets(); for (let h = 0; h < v.length; h++) t.push(remplir(nouveauCoeur(neuf.revenu.length), v[h])); neuf[cle] = t; }
    else if (Array.isArray(n)) { for (let k = 0; k < n.length; k++) n[k] = v[k]; }
    else if (n !== null && typeof n === 'object') { if (v !== null && typeof v === 'object') remplir(n, v); }
    else neuf[cle] = v;
  }
  return neuf;
}

// ---------------------------------------------------------------- état déclaré du J2 (cahier du jalon 2, § 3.7)

/** Lignes des listes de taille fixe du J2 (§ 8 : 24 intentions, 16 cicatrices, ORGANISMES_MAX Poussées, 4 mercis, 5 cartes). */
export const CICATRICES_MAX = 16, MERCIS_MAX = 4, CARTES_MAX = 5, TELEGRAPHES_MAX = 8, JETONS_MAX = 6, ANNONCES_MAX = 4;
/** Les catégories de marques (7) et de fin (6) (§ 3.10.15) ; les formes du corps suivies (Choix : 3, faits 14 à 16). */
export const CATEGORIES = 7, CATEGORIES_FIN = 6, FORMES = 3;

const nombres = (n, v = 0) => { const t = []; for (let a = 0; a < n; a++) t.push(v); return t; };
// Le budget du pouls (budget.js) : à virgule dès le départ, et fait à part de `nombres`. Une liste plus longue parmi celles de
// `nombres` en change le rangement au moment où le moteur l'optimise : les listes d'une case (contact.brule) sortaient alors à
// trous, noyau (apercus.js) se désoptimisait et mettait ses nombres en boîte (tests/perf-j2.test.mjs, duelMiroir : 102 Ko).
const budgetNeuf = () => [0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5].fill(0);
const lignes = (n, f) => { const t = []; for (let a = 0; a < n; a++) t.push(f(a)); return t; };

/** L'état simple du J2 d'un monde, à sa valeur de chargement (monde.etatJ2 ; § 3.7). */
export function etatMondeJ2(monde) {
  return {
    observateur: {
      points: 0, niveau: 0, plafond: 0, finRonde: 1799, vigilanceDepart: 0, devoresAPorter: 0, accumulateurs: {},
      annonces: lignes(ANNONCES_MAX, () => ({ genre: 0, tAnnonce: -1, tEffet: -1, fin: -1, cible: -1, cx: -1, cy: -1, n: 0, c0: -1, c1: -1, c2: -1, etat: 0 })),
    },
    // les interventions 2 (sel) et 3 (antibiotique) du laborantin de l'acte II (cahier du J3, partie 4 § 2.2 ; lot L1),
    // copiées du lieu par configurerObservateur : rayon et durée (0, pas d'intervention), perte de P × perte10/10 ; à
    // part de l'observateur, pour que celui de La lampe garde son empreinte
    interventions: { selRayon: 0, selDuree: 0, abRayon: 0, abDuree: 0, abPerte10: 10 },
    // la vigilance de la ronde (lot R1 du J3, partie 2 § 5.1 : vigilance(monde, n), observateur.js), lue et remise à 0 par
    // la fin de ronde du laborantin ; à part de l'observateur, pour que celui de La lampe garde son empreinte ; à 0, neutre
    vigilanceAPorter: 0,
    // (lot I5-carmin-b, décision 145 h, D3 d'I5-carmin) les cellules du joueur (cœurs exceptés) dans le disque de la lampe
    // qui brûle à son annonce, relues à sa chute (observateur.js, laborantin) pour écrire etat.lieu.lampeEvitee ; à 0 hors de
    // l'attente d'une chute : valeur neutre, que l'empreinte des journaux du J2 ne voit pas (le joueur n'y est jamais sous
    // le disque à l'annonce, tests/carmin-i5b.test.mjs (10))
    lampeZone: 0,
    sorti: nombres(monde.K),
    // (poussee.js ; `reste` : le S d'un raid encore à verser au cœur ; la suite, le chemin d'une Poussée, décision 182 du J3, lot T2b-1a : la cellule de l'épingle,
    // −1 pour un raid ; ses cellules, `n` en tout, les `faites` premières poussées ; `depart`, la cellule du corps d'où part sa cellule de rang `debut` ; le S payé)
    poussees: lignes(ORGANISMES_MAX, () => ({ org: 0, coeur: -1, epingle: -1, reste: 0, fin: -1, but: -1, n: 0, faites: 0, debut: 0, depart: -1, paye: 0, chemin: lignes(CHEMIN_MAX, () => -1) })),
    mercis: lignes(MERCIS_MAX, () => ({ org: 0, coeur: -1, fin: -1, attaquant: 0, compte: 0, siege: 0, redescend: 0 })),
    // (fin d'abord : un objet littéral qui commence par x, y partage les formes cachées des objets {} de l'écran que
    // remplit lentilles.js, x, y, r… ; des x, y entiers ici y faisaient allouer chaque nombre à virgule, 190 octets
    // par redessin, tests/ecran-allocations.test.mjs)
    cicatrices: lignes(CICATRICES_MAX, () => ({ fin: -1, x: -1, y: -1, rayon: 0 })),
    pioche: { etat: 0, cartes: lignes(CARTES_MAX, () => ({ locus: -1, allele: -1, greffe: 0 })), focus: -1, perte: 0, apercus: nombres(2 * CARTES_MAX), progression: 0 },
    // les pioches de l'acte II (cahier du J3, partie 3 § 2.5 ; J3-43, lot E3b ; décision 140 c : clé neuve, à 0 hors de
    // l'acte II, valeur neutre que l'empreinte des journaux du J2 ne voit pas) : les marques depuis la dernière pioche
    // (d'un lieu à l'autre, état porté), les pioches ouvertes et passées dans le lieu (evolution/pioche.js)
    pioches: { marquesDepuisPioche: 0, ouvertes: 0, passees: 0 },
    // lieu : rang dans la campagne, actes ouverts (Dévorer, Épargner ; décision 61 : les deux par défaut), rectangle de la
    // brèche (§ 4.4) ou null, pioche à la victoire, faits offerts (§ 3.10.15) et L* en dixièmes (décision 47 : copiés du
    // lieu par le chargeur, lot L ; 35, la valeur de la place de référence, sans lieu) ; les notions du lieu restent
    // monde.notions (une donnée de la partie, comme au J1). Éveil a ces valeurs : son empreinte reste celle du J1.
    // (le plafond du trésor [s, p] d'un lieu de l'acte II, J3-09, partie 1 § 2.6 : lieu.plafond, posé par le chargeur
    // seulement quand le lieu le donne ; absent, celui de l'acte, PLAFONDS ; coeur.js, plafondCoeur. Il n'est pas dans ce
    // modèle : l'objet lieu, haché en entier dans l'empreinte dès qu'un lieu le change, garde ainsi celle des lieux du J2)
    lieu: { rang: 0, actes: ['devorer', 'epargner'], breche: null, pioche: false, marquesOffertes: [], longueurCible10: 35 },
    brecheE: 0, brecheC: 0,
    // sansTache[numero] du gisement numéro (1 : pas de tache floue tant qu'il n'est pas révélé ; sol.js, poserGisement)
    sansTache: [],
    // les colonies (J3-05, cahier du jalon 3, partie 1 § 2.5 et § 5.2 ; retenue.js) : par gisement numéro, capacité K_col
    // et taux r par pouls (0 : il ne repousse pas), lysat stérile (1) ; comme sansTache, une entrée par gisement posé
    colonieK: [], colonieTaux: [], sterile: [],
    // le Front commun (J3-24, partie 2 § 2.6 et § 5.2 ; lot R5 ; rivales/front-commun.js) : actif (0 ou 1), part du joueur
    // et seuil d'entrée, calculés à la fin de chaque pouls de l'acte II ; {0, 0, 0} hors de l'acte II (valeur neutre)
    frontCommun: { actif: 0, part: 0, seuil: 0 },
    // la fusion faite dans l'acte (lot R8 du J3, partie 2 § 3.6 et § 5.2 ; fusion.js) : 1 après une Fusion, 0 sinon (valeur
    // neutre : l'empreinte des journaux du J2 ne la voit pas)
    fusionFaite: 0,
  };
}

/** L'état simple du J2 d'un organisme, à sa valeur de chargement (org.etatJ2 ; § 3.7). */
export function etatOrganismeJ2(org) {
  const K = org.P && org.P.composition ? org.P.composition.length : 1;
  return {
    // souche 1 par défaut, joueur ou non (la souche sauvage, aux règles du J1) ; la souche 2, Azur, et sa règle de naissance
    // (rivales/azur.js) sont posées par la scène ou le lieu qui l'accueille (sceneReference, option souche ; le chargeur
    // des lieux) : un second organisme des scènes du J1 et de duelMiroir n'est pas Azur (lot R, tâche 1)
    // rivale : l'organisme est joué par la décision des rivales (rivales/rivale.js ; posé par la scène ou le lieu, avec sa
    // souche ; lot R) ; prise : la matière que chaque organisme lui a prise dans le lieu, contact et coupes, par paire (5
    // nombres, indice = l'organisme qui a pris ; décision 101 e du J3, partie 2 § 2.7 ; § 3.10.6, § 3.10.8 du J2 ; le
    // contact et les coupes l'augmentent pour une victime qui n'est pas le joueur). Forme d'avant (lot R1) : un seul
    // nombre, la matière que le joueur seul lui avait prise (décision 45 du J2) ; un état qui le porte se relit à l'indice
    // du joueur (priseParPaire)
    souche: 1, epargnee: false, touchees: 0, rivale: false, prise: nombres(ORGANISMES_MAX + 1),
    // le Pacte rompu (partie 2 § 2.12 et § 5.2) : fin = tic de la rupture + 9 000 (posé par R7), −1 sans ; lu par le Front
    // commun (rivales/front-commun.js, lot R5)
    pacteRompu: { fin: -1 },
    // le Pacte du joueur avec cette rivale (lot R7 du J3, partie 2 § 3.5 et § 5.2 ; troc.js) : fin = tic de la signature +
    // 9 000, −1 sans Pacte (remis à −1 à la fin du pouls où il expire, et à la rupture). Valeur neutre hors du Pacte :
    // l'empreinte des journaux du J2 ne la voit pas
    pacte: { fin: -1 },
    // la Fusion (lot R8 du J3, partie 2 § 3.6 et § 5.2 ; fusion.js) : contactAmi, les pouls de suite de contact ami avec le
    // joueur (fin de pouls, acte II) ; derniereMorsure, le tic de la dernière Morsure entre elle et le joueur (−1 : aucune ;
    // posée à l'acte II seulement) ; fusionnee, la rivale fusionnée dans le joueur (un booléen, comme epargnee : la
    // campagne le lit, partie.js, sortRivale ; écart au § 5.2, qui dit Uint8). Valeurs neutres hors de la Fusion
    contactAmi: 0, derniereMorsure: -1, fusionnee: false,
    // le raid de Carmin (lot R9 du J3, partie 2 § 2.8 et § 5.2 ; rivales/carmin.js) : phase 0 sans raid, 1 annoncé (t_A),
    // 2 Poussée (t_A + 180), 3 Morsure et coupe 1 (t_A + 240), 4 coupe 2 (t_A + 300), 5 fini, en attente du verdict (t_A +
    // 360 à t_A + 420) ; tA, le tic d'annonce ; pont, le numéro de la structure visée ; cellulePont, sa cellule où passe
    // la coupe ; epingle, le numéro de l'épingle d'Appel ; morsure, celui de l'épingle de Morsure ; cibleX, cibleY, la
    // cellule de l'épingle ; x0, y0, x1, y1, le segment des deux coupes ; gisements, les numéros des gisements que le pont
    // servait à t_A (nGisements premiers), coeurs, les cœurs du joueur à t_A ; masque0, masque1, les cellules du joueur à
    // ≤ 3 de la cible à t_A + 240 (fenêtre 7 × 7, 49 bits), pertes ; dernierRaidRonde, la ronde du dernier raid (0 : aucun).
    // Valeurs neutres hors du raid : l'empreinte des journaux du J2 ne les voit pas
    raid: { phase: 0, tA: 0, pont: 0, cellulePont: 0, epingle: 0, morsure: 0, cibleX: 0, cibleY: 0, x0: 0, y0: 0, x1: 0, y1: 0,
      gisements: nombres(8), nGisements: 0, coeurs: 0, masque0: 0, masque1: 0, pertes: 0 },
    dernierRaidRonde: 0,
    // le cœur de départ (J3-62, cahier du J3 partie 4 § 2.4) : son rang dans coeurs[] (0 au départ, −1 mort), tenu à jour
    // par tuerCoeur et placerCoeur à l'acte II seulement (coeur.js, coeurDeDepart). Écart au cahier, qui met un drapeau
    // `depart` dans le littéral de nouveauCoeur : ce drapeau change l'empreinte de tous les journaux du J2 (mesuré, lot L1)
    coeurDepart: 0,
    // la perte d'autodigestion du sel (décision 89 g, lot I2 ; sel.js, autodigerer), par nutriment : une part des Pertes
    // (cumul.pertes reçoit la même quantité). Dans l'état du J2, pas dans cumul : une clé de plus dans cumul change les
    // empreintes des journaux du J2 (J2-45, mesuré au lot I2)
    autodigestion: nombres(K),
    // (décision 92 e, lot I2b) le champ 46 : autodigestion[k] à la dernière fin de pouls (autodigestionPouls), et la perte
    // du dernier pouls, sa différence d'un pouls à l'autre (autodigestionDernier) ; tenus par bilanPouls (bilan.js), à la
    // fin du pouls, comme les lignes du champ 18. À 0 hors du sel : l'empreinte du J2 ne les voit pas (valeur neutre)
    autodigestionPouls: nombres(K), autodigestionDernier: nombres(K),
    // la ligne « Mort par Phage » (J3-22, lot R4 ; rivales/phage.js, enterrerPhage), par nutriment : la matière des cellules
    // de l'organisme mortes du Phage, toute laissée au sol (cumul.detritus la compte aussi, ligne L7 des Pertes). Dans
    // l'état du J2, comme autodigestion : à 0 hors de La fièvre, l'empreinte du J2 ne la voit pas (valeur neutre)
    mortPhage: nombres(K),
    // la ligne « apporté » (décision 104 i du J3, lot R5), par nutriment : la matière apportée de l'extérieur à ses
    // cellules, le sucre du Lichen (rivales/lichen.js, sucreDeLumiere) ; elle entre au Revenu de son bilan du pouls
    // (bilan.js). Dans l'état du J2, comme mortPhage : à 0 hors du Lichen, l'empreinte du J2 ne la voit pas
    apporte: nombres(K),
    // le budget du pouls (sprint S1, docs/v2/s1/SPEC.md § 2.17 ; budget.js) : les 8 colonnes du champ 49, puis le cumul de P
    // pourri à la dernière fin de pouls. Hors de l'empreinte (monde.js, partiesJ2)
    budget: budgetNeuf(),
    // les comptes du gain (décision 194 b, lot T2b-3a ; comptes.js) : le champ 55. Hors de l'empreinte, comme le budget
    comptes: comptesNeufs(),
    // le Troc (lot R6 du J3, partie 2 § 3.2 et § 3.3 ; troc.js) : le Troc proposé par cette rivale (k1, x donnés ; k2, y
    // demandés ; fin : premier tic où accepter est refusé, −1 sans proposition ; ronde : la dernière ronde où elle a
    // proposé ; cellule : la cellule de contact du joueur à la proposition), l'Humeur gagnée par le Troc dans la ronde
    // (plafond +3), et la ligne Échanges des Trocs par nutriment (+ reçu, − donné ; bilan.js). Valeurs neutres hors du
    // Troc : l'empreinte des journaux du J2 ne les voit pas
    trocPropose: { k1: 0, x: 0, k2: 0, y: 0, fin: -1, ronde: -1, cellule: -1 }, donsRonde: 0, echange: nombres(K),
    // (lot R6, décision 116 b) le cran de Retenue de la rivale est donné par le lieu (rivales[].retenue, décision 16) : la
    // Retenue dynamique d'Azur ne joue pas (rivales/rivale.js)
    retenueLieu: false,
    parametresExprimes: [], onde: { depart: -1, rayon: 0 }, expressionEnAttente: null,
    formes: nombres(FORMES, -1), accusFlux: { depense: 0, prelevement: 0, tempsRepu: 0 },
    jetons: lignes(JETONS_MAX, () => ({ cause: 0, fin: -1 })),
    // (décision 212 a du J3, lot T2b-7) les ordres du joueur qui visent le cœur d'une rivale (viser-coeur.js) ; org 0 : ligne libre
    visees: lignes(JETONS_MAX, () => ({ epingle: 0, jeton: -1, org: 0, coeur: -1, perdu: 0 })),
    // (décision 278 a du J3, lot T2b-28) par rang d'épingle, le numéro de celle qui passe avant elle depuis une seconde (intention.js, releverAttentes) ; 0 : aucune
    // (des entiers, faits par `lignes` : une liste de `nombres` peut être à virgule, et chaque lecture y mettrait un nombre en boîte, S1-13)
    attentes: lignes(EPINGLES_MAX, () => 0),
    // options de la scène contact (§ 2.2 : paroi, morsure ; Choix de rangement, lues par la règle du contact) : morsure 1,
    // toutes les cellules au contact de l'organisme mordent (γM) ; 0, la valeur hors de la scène (les couloirs de Morsure
    // des épingles viennent des commandes, § 3.10.3)
    paroi: 1, morsure: 0,
    // le contact (§ 3.10.1 ; contact.js), cumuls par nutriment : brûlé de la demande (dans l'Entretien), parts reçues en
    // réserve (Échange +), matière cédée (Échange − pour la moitié reçue par l'attaquante, Perte pour la moitié au sol),
    // moitié laissée au sol « combat » ; cellules mortes au contact ; paires nouées (un bit par numéro d'organisme)
    contact: { brule: nombres(K), recu: nombres(K), cede: nombres(K), sol: nombres(K), mortes: 0 }, noues: 0,
    // rivale (§ 3.7)
    // (x1, y1 : l'autre bout du segment d'une coupe étrangère ; acte : celui d'un sort, 1 dévorer, 2 épargner ; lot R)
    telegraphes: lignes(TELEGRAPHES_MAX, () => ({ genre: 0, x: -1, y: -1, cible: -1, tEffet: -1, x1: -1, y1: -1, acte: 0 })),
    feuille: { g: nombres(5), genre: 0, x: -1, y: -1, U: 0, prix: 0 },
    derniereCoupe: -1, cibleCoeur: false,
    // (décision 215 d du J3, lot T2b-9) sa coupe annoncée, sous `conduite: 1` : la cellule qui la porte (−1 : aucune), 1 si elle était reliée à son cœur ; la dernière parée : le
    // milieu de son trait, et le tic où ce passage se réannonce (−1 : aucune). Valeurs neutres ailleurs : l'empreinte des autres lieux ne les voit pas
    coupe: { porteuse: -1, reliee: 0, paree: -1, fin: -1 },
    // évolution (lot E, § 3.10.14 et § 3.10.15 ; état neuf déclaré, signalé au rapport du lot E) : faits obtenus dans le
    // lieu (bits 1 à 17), offertes du lieu comptées au profil (0 ou 1), pic de biomasse du lieu (fins de pouls), S pris
    // par Morsure, coupes du joueur, et les suivis des faits tenus : début de la Fourche, ronde en cours (revenu,
    // pertes, cœur repu à chaque fin de pouls, Calme avec 3 gisements reliés), gisements reliés au pouls précédent
    // (nombre), tic de la dernière baisse et nombre d'avant, et tic de la dernière fin de pouls évaluée (marques.js) ;
    // exploration : cellules nées d'une exploratrice sur un gisement, source du fait 9 (décision 45, croissance.js)
    evolution: {
      faits: 0, offertes: 0, picBiomasse: 0, morsure: 0, coupes: 0, fourche: -1, evalue: -1, exploration: 0,
      ronde: { revenu: 0, pertes: 0, repu: 1, calme: 1 }, relies: 0, perte: -1, perdus: 0,
    },
    // Horloge interne (cahier du J3, partie 3 § 2.2, lot E1 ; evolution/regles-propres.js) : chocs, t1 et t2 des deux
    // derniers chocs subis par type (lampe, sel, vapeur, chasse, jet, coupe étrangère ; −1 : aucun), et l'horloge posée
    // (type −1 : aucune ; prevu, manques, zone x0 y0 x1 y1, fin du gel en cours, prevu du dernier gel). Deux clés à part,
    // hors d'`evolution` : l'empreinte hache une clé en entier dès qu'elle quitte sa valeur de chargement, et une clé neuve
    // dans `evolution` changerait celle des journaux du J2 (J2-45)
    chocs: chocsNeufs(), horloge: horlogeNeuve(),
    // les suivis des faits 18 à 23 (cahier du J3, partie 3 § 2.6 ; J3-59 a, lot E3b ; marques.js), à part d'`evolution`
    // pour la même raison (J2-45) et touchés à l'acte II seulement : organe actif à chaque fin de pouls de la ronde en cours
    // (fait 18), bits des vocations actives au moins une fois dans le lieu (19), valeur nette donnée par Troc ou Tribut
    // (22, troc.js), raid repoussé (21, carmin.js) et fusion faite dans le lieu (23, fusion.js)
    faitsII: { organesRonde: 1, vocations: 0, donNet: 0, raid: 0, fusion: 0 },
    // la faim d'une coupe (décision 164 c du J3 ; rivales/rivale.js, noterVivres), sous `conduite: 1` : ses vivres au tic d'avant et son plus
    // bas depuis la coupe (−1 : aucune). Valeurs neutres ailleurs : l'empreinte des autres lieux ne les voit pas
    faimCoupe: { avant: -1, bas: -1 },
    // ce que les coups du joueur lui ont pris (décision 194 d du J3 ; coups.js) : aucune règle ne le lit, hors de l'empreinte (monde.js, partiesJ2)
    coups: coupsNeufs(),
  };
}

// remplit l'état neuf `neuf` avec les valeurs lues `lu` (restauration ; un état de versionEtat 1 n'a pas de clés du J2 :
// elles gardent leur valeur de chargement). Une liste de même longueur est remplie élément par élément ; une liste d'une
// autre longueur (parametresExprimes, sansTache) est reprise telle quelle.
// (décision 101 e du J3, lot R5) la prise d'un état d'avant la prise par paire (état creux de version 4 ou moins, instantané
// JSON du J2) est un seul nombre, la matière que le joueur avait prise (décision 45 du J2) : elle passe à l'indice du joueur
function priseParPaire(lu) {
  if (lu === null || typeof lu !== 'object' || typeof lu.prise !== 'number') return;
  const p = lu.prise; lu.prise = nombres(ORGANISMES_MAX + 1); lu.prise[1] = p;
}

function remplirJ2(neuf, lu) {
  if (lu === null || typeof lu !== 'object') return neuf;
  for (const cle of Object.keys(neuf)) {
    if (!(cle in lu)) continue;
    const n = neuf[cle], v = lu[cle];
    if (Array.isArray(n) && Array.isArray(v) && n.length === v.length) {
      for (let a = 0; a < n.length; a++) n[a] = n[a] !== null && typeof n[a] === 'object' ? remplirJ2(n[a], v[a]) : v[a];
    } else if (n !== null && typeof n === 'object' && !Array.isArray(n) && v !== null && typeof v === 'object' && !Array.isArray(v)) remplirJ2(n, v);
    else neuf[cle] = v;
  }
  for (const cle of Object.keys(lu)) if (!(cle in neuf)) neuf[cle] = lu[cle];
  return neuf;
}

// un jeu exprimé d'un état d'avant le lot E1 du J3 (16 places) : les places de l'acte II prennent leur valeur sauvage
// (evolution/alleles.js, SAUVAGE ; partie 3 § 2.2), aucun allèle de l'acte I ne les touchant
function completerJeux(jeux) {
  if (!Array.isArray(jeux)) return;
  for (let j = 0; j < jeux.length; j++) { const t = jeux[j]; if (Array.isArray(t)) while (t.length < PC_TAILLE) t.push(SAUVAGE_JEU[t.length]); }
}

/**
 * Déclare l'état du J2 (§ 3.7) : les champs du monde (territoire, contactN, cicatrice, entaillee), ceux des organismes
 * (humeur, livre, pasContactSuite, genome, marques, profil), tous j2, et l'état simple du monde et des organismes.
 */
export function installerEtatJ2(monde) {
  champ(monde, 'territoire', { type: Uint8Array, vivant: false, j2: true });            // 0 personne, 1 à 4 organisme
  champ(monde, 'contactN', { type: Uint8Array, vivant: false, j2: true });              // N du contact (§ 3.10.1)
  champ(monde, 'cicatrice', { type: Uint16Array, vivant: false, j2: true });            // fin de la cicatrice (tic, modulo)
  champ(monde, 'entaillee', { type: Uint8Array, par: 'arete', vivant: false, j2: true }); // arête entaillée (§ 3.10.3)
  champ(monde, 'rendue', { type: Uint8Array, j2: true });                              // cellule d'une branche rendue (§ 3.10.5) : son rang, 1 et plus (rendre.js) ; 0 à sa mort
  champOrganisme(monde, 'humeur', { type: Int8Array, taille: 1, j2: true });           // envers l'organisme 1
  champOrganisme(monde, 'livre', { j2: true });                                         // sur ses cellules (§ 3.10.11)
  champOrganisme(monde, 'couloir', { type: Uint8Array, j2: true });                    // couloirs de Morsure : bit q, numéro de l'organisme visé (§ 3.10.3, décision 56)
  champOrganisme(monde, 'pasContactSuite', { type: Uint8Array, taille: ORGANISMES_MAX, j2: true });
  champOrganisme(monde, 'genome', { type: Uint8Array, taille: 8, j2: true });
  // les deux cases de greffe du génome (cases 9 et 10 ; 0 : vide ; cahier du J3, partie 3 § 5.2, lot E1 ; evolution/greffes.js)
  champOrganisme(monde, 'greffes', { type: Uint8Array, taille: 2, j3: true });
  // l'acquis (bits des cartes acquises : 3·l + a − 1 pour les allèles, 24 à 30 pour les greffes) et les greffes offertes
  // par la Fusion (bit n − 1 : la première expression de la greffe n est gratuite) ; cahier du J3, partie 3 § 2.3, § 2.4 et
  // § 5.2, lot E2 ; evolution/acquis.js, evolution/expression.js. Écrits à l'acte II seulement (lot-e2.md : une écriture à
  // l'acte I change les empreintes des journaux du J2, J2-45, mesuré)
  champOrganisme(monde, 'acquis', { type: Uint32Array, taille: 1, j3: true });
  champOrganisme(monde, 'greffeOfferte', { type: Uint8Array, taille: 1, j3: true });
  champOrganisme(monde, 'marques', { type: Uint8Array, taille: 2 * CATEGORIES, j2: true });   // lieu (7), campagne (7)
  champOrganisme(monde, 'profil', { type: Uint16Array, taille: 2 * CATEGORIES_FIN, j2: true }); // offertes (6), obtenues (6)
  // le service des épingles (sprint S1, docs/v2/s1/SPEC.md § 2 et § 3.1 ; intention.js, tenue.js, transport.js) : écrits
  // seulement dans un lieu qui donne service « relatif » (sinon à leur valeur de chargement, que l'empreinte ne lit pas)
  champOrganisme(monde, 'epingleDabord', { type: Int32Array, taille: 1, s1: true });              // le numéro de l'épingle « d'abord », 0 aucune
  champOrganisme(monde, 'tenuesEpingles', { type: Int32Array, taille: EPINGLES_MAX, s1: true });  // cellules tenues sur la cible, par rang d'épingle
  champOrganisme(monde, 'sansProgres', { type: Int32Array, taille: EPINGLES_MAX, s1: true });     // tics sans progrès
  champOrganisme(monde, 'meilleureDist', { taille: EPINGLES_MAX, s1: true });                     // la plus petite dmin_p depuis la pose
  champOrganisme(monde, 'meilleuresTenues', { type: Int32Array, taille: EPINGLES_MAX, s1: true }); // le plus de cellules tenues depuis la pose
  champOrganisme(monde, 'epingleDe', { type: Uint8Array, s1: true });                              // l'épingle qui donne l'attrait de la cellule : rang + 1, 0 aucune
  champOrganisme(monde, 'serviesEpingles', { type: Int32Array, taille: SERVIES_CASES * SERVIES_LARGEUR, s1: true }); // pointes servies par épingle, 6 cases de 10 tics
  monde.neutreJ2 = { monde: etatMondeJ2(monde), organisme: etatOrganismeJ2 };
  monde.etatJ2 = etatMondeJ2(monde);
  // un drapeau sansTache à 0 par gisement déjà posé (poserGisement ajoute les suivants)
  for (let g = 0; g < monde.etat.gisements.length; g++) monde.etatJ2.sansTache.push(0);
  const parGisement = m => { const J = m.etatJ2, n = m.etat.gisements.length; for (const cle of ['sansTache', 'colonieK', 'colonieTaux', 'sterile']) { const t = J[cle]; while (t.length < n) t.push(0); } };
  parGisement(monde);
  apresRestauration(monde, m => {
    m.etatJ2 = remplirJ2(etatMondeJ2(m), m.etatJ2);
    // un état sans état du J2 (versionEtat 1) : un drapeau sansTache à 0 par gisement ; un état sans les colonies (J1, J2,
    // C1 du J3) : une colonie à 0 par gisement
    parGisement(m);
    for (let id = 1; id < m.organismes.length; id++) { const org = m.organismes[id], sansBudget = !org.etatJ2 || org.etatJ2.budget === undefined, sansComptes = !org.etatJ2 || org.etatJ2.comptes === undefined,
      sansCoups = !org.etatJ2 || org.etatJ2.coups === undefined;
      priseParPaire(org.etatJ2); org.etatJ2 = remplirJ2(etatOrganismeJ2(org), org.etatJ2); completerJeux(org.etatJ2.parametresExprimes);
      // (sprint S1, § 2.17) une sauvegarde d'avant le budget : le P déjà pourri n'est pas celui du pouls en cours
      if (sansBudget && m.K > 1) org.etatJ2.budget[8] = org.etat.cumul.perissable[1];
      if (sansComptes) reprendreComptes(org);   // (décision 194 b : de même, le contact d'avant)
      // (décision 194 d) une sauvegarde d'avant ce relevé : les coupes déjà données ne sont pas connues, la carte n'en dit pas le nombre
      if (sansCoups && m.tic > 0) coupsInconnus(org.etatJ2.coups);
    }
  });
}

/** Crée un organisme avec ses paramètres (valeurs par défaut + surcharges) et son état initial. */
export function creerCorps(monde, { nom = '', joueur = false, surcharges = {} } = {}) {
  const org = creerOrganisme(monde, { nom, joueur, parametres: parametres(surcharges, monde.K), etat: etatOrganisme(monde.K) });
  for (let k = 0; k < monde.K; k++) org.etat.entretien1[k] = org.P.entretien[k];
  monde.travail.D0[org.id] = org.P.D0;   // (pour les cellules semées avant le premier tic : voir installerCorps)
  return org;
}

/**
 * Fait naître la cellule i dans `org` avec la biomasse `m` (et rien d'autre : ses stocks sont vides). Rend false, sans
 * rien changer, si la cellule n'est pas libre ou si la biomasse n'est pas un nombre fini positif ou nul.
 */
export function naitre(monde, org, i, m) {
  if (!(typeof m === 'number' && Number.isFinite(m) && m >= 0)) return false;
  if (!ajouter(monde, org, i)) return false;
  monde.m[i] = m; monde.cible[i] = m; org.etat.nees++;
  return true;
}

/**
 * Mort naturelle de la cellule i : sa matière passe à ses voisines ou au sol (leguer), elle quitte son organisme et
 * laisse du mucus. Sans aucun nombre à virgule : appelée seulement quand une cellule meurt, cette fonction reste
 * longtemps interprétée, et l'interpréteur met en boîte chaque nombre à virgule qu'il calcule (une allocation) ; le
 * calcul est fait par leguer, qui est optimisée bien avant les premières morts (enterrer l'essaie à chaque tic).
 */
export function mourir(monde, org, i) {
  leguer(monde, org, i, 1);
  retirer(monde, i);
  monde.mucus[i] = 1; org.etat.mortes++;
}

/**
 * Ce que laisse la cellule i de `org` en mourant : si elle a des voisines vivantes de son organisme, sa matière (le
 * tissu, moins la part brûlée, et tous ses stocks) passe à leurs réserves, en parts égales ; sinon tout reste au sol,
 * comme détritus (ce que fait mourirAuSol). Morts en deux phases (cahier du jalon 1, § 7.4, tâche 6) : une voisine qui
 * meurt au même tic (monde.travail.mourante) n'est pas vivante, elle ne reçoit rien. `ecrire` : 1 pour une mort ; 0
 * pour un essai, qui fait tous les calculs et récrit chaque valeur telle qu'elle était (enterrer en fait un à chaque tic
 * sur une cellule vivante : la fonction est optimisée avant les premières morts, qui ne sont alors pas traitées par
 * l'interpréteur). Tout est écrit dans le même chemin, sans branche : le cas sans voisine (le reste à déposer vaut 0
 * quand tout est passé aux voisines) comme l'essai ; une mort, même isolée, n'emprunte aucun chemin que la version
 * optimisée n'a jamais vu (une désoptimisation).
 */
export function leguer(monde, org, i, ecrire) {
  const { proprio, voisin, K } = monde, id = org.id, e = ecrire === 1, mourante = monde.travail.mourante;
  // ses voisines vivantes de son organisme qui la touchent par un pas ouvert (une diagonale fermée par un mur ne compte
  // pas ; une voisine qui meurt au même tic non plus)
  let nb = 0;
  for (let d = 0; d < 8; d++) { const j = i + voisin[d]; nb += (proprio[j] === id) & ouverte(monde, i, d) & (mourante[j] === 0); }
  // (une cellule d'une branche rendue meurt avec le recyclage de Rendre, 0,8 : cahier du jalon 2, § 3.10.5 ; celui du
  // jeu de la cellule, 0,95 avec l'Autotomie : lot E1b du J3 ; en arithmétique, sans branche : la première mort d'une
  // cellule rendue, tardive, ne désoptimise pas leguer)
  const rr = monde.rendue[i] === 0 ? 0 : 1, P = org.P, recy0 = (1 - rr) * P.recyclage + rr * placeJeu(monde, org, i, PC.recyclage);
  const seule = nb === 0, mi = monde.m[i], vi = monde.vol[i], recy = seule ? 1 : recy0;
  const cumul = org.etat.cumul, rDet = monde.etat.regles.richesseDetritus, delie = monde.tDelie[i] >= 0, comptes = org.etatJ2.comptes, col = colonneSol(monde);
  for (let k = 0; k < K; k++) {
    const bio = P.composition[k] * mi + monde.mtEcart[k][i], stock = (P.capacite[k] * mi + P.capaciteVeine[k] * vi) * monde.facteurC[i] * monde.phi[k][i];
    const total = recy * bio + stock + monde.provision[k][i] + monde.chantier[k][i], part = total / nb, prov = monde.provision[k];
    let reste = total, vus = 0;
    for (let d = 0; d < 8; d++) {
      const j = i + voisin[d]; if (proprio[j] !== id || !ouverte(monde, i, d) || mourante[j] !== 0) continue;
      vus++; const q = vus < nb ? part : reste, v = prov[j], w = v + q; prov[j] = e ? w : v; reste -= q;
    }
    // reste : 0 quand la dernière voisine a pris ce qui restait, tout quand il n'y a pas de voisine (au sol)
    const sol = monde.reserve[k], richesse = monde.richesse[k], ri = richesse[i], s = sol[i], s1 = s + reste;
    sol[i] = e ? s1 : s; richesse[i] = e & seule & (ri < rDet) ? rDet : ri;
    const brule = bio - recy * bio, rb = recy * bio, recycle = seule ? 0 : rb;
    const b0 = monde.brule[k], p0 = cumul.pertes[k], r0 = cumul.recycle[k], d0 = cumul.detritus[k], q0 = cumul.pertesDelie[k];
    const perdu = brule + reste, b1 = b0 + brule, p1 = p0 + brule, r1 = r0 + recycle, d1 = d0 + reste, q1 = q0 + (delie ? perdu : 0);
    monde.brule[k] = e ? b1 : b0; cumul.pertes[k] = e ? p1 : p0; cumul.recycle[k] = e ? r1 : r0; cumul.detritus[k] = e ? d1 : d0;
    cumul.pertesDelie[k] = e ? q1 : q0;
    // (décision 194 b, le champ 55) ce qui tombe au sol avec elle, sous la règle qui la tue ; ce que brûle une cellule rendue, ou coupée de tout cœur
    const u = e & (k === 0) ? 1 : 0; comptes[col] += u * reste; comptes[CG_RENDUE] += u * rr * brule; comptes[CG_DELIE] += (delie ? u : 0) * (1 - rr) * brule;
  }
}

/**
 * La cellule i de `org` sort du monde (le prélèvement du scalpel, cahier du jalon 2, § 3.10.10) : toute sa matière (tissu,
 * stock mobile, réserve, chantiers) va à monde.etatJ2.sorti[k], le compte de l'invariant (§ 3.10.11), et aux Pertes de
 * l'organisme (cumul pertes, ligne L4 ; pertesDelie pour un corps délié : Choix du § 3.10.11) ; elle meurt sans recyclage
 * ni sol, et laisse du mucus. Le corps se recompose au transport suivant (correction par corps : transport.js). Le
 * scalpel ne prend jamais une cellule de cœur (§ 3.10.10) : c'est à l'appelant de l'éviter.
 */
export function sortirCellule(monde, org, i) {
  const P = org.P, mi = monde.m[i], vi = monde.vol[i], cumul = org.etat.cumul, delie = monde.tDelie[i] >= 0, sorti = monde.etatJ2.sorti;
  for (let k = 0; k < monde.K; k++) {
    const q = P.composition[k] * mi + monde.mtEcart[k][i] + (P.capacite[k] * mi + P.capaciteVeine[k] * vi) * monde.facteurC[i] * monde.phi[k][i] + monde.provision[k][i] + monde.chantier[k][i];
    sorti[k] += q; cumul.pertes[k] += q; cumul.pertesDelie[k] += delie ? q : 0;
  }
  retirer(monde, i);
  monde.mucus[i] = 1; org.etat.mortes++;
}

/**
 * Tue la cellule i en laissant TOUTE sa matière (tissu, stock mobile, réserve, chantiers) dans le sol de sa cellule,
 * comme détritus. `mucus` : le mucus laissé (1 pour une mort naturelle). Sert aux morts sans voisine et aux coupes.
 */
export function mourirAuSol(monde, org, i, mucus = 1) {
  const P = org.P, mi = monde.m[i], vi = monde.vol[i], cumul = org.etat.cumul, delie = monde.tDelie[i] >= 0;
  for (let k = 0; k < monde.K; k++) {
    const q = P.composition[k] * mi + monde.mtEcart[k][i] + (P.capacite[k] * mi + P.capaciteVeine[k] * vi) * monde.facteurC[i] * monde.phi[k][i] + monde.provision[k][i] + monde.chantier[k][i];
    // (point d'appel solDe du J2 : sol ordinaire, lysat, sol « combat » ; neutre : les détritus ; appels.js)
    if (monde.appels === null) deposerDetritus(monde, i, k, q); else monde.appels.solDe(monde, i, k, q, 0);
    cumul.detritus[k] += q; cumul.pertesDelie[k] += delie ? q : 0;
    if (k === 0) org.etatJ2.comptes[colonneSol(monde)] += q;   // (décision 194 b : le champ 55)
  }
  retirer(monde, i);
  monde.mucus[i] = mucus; org.etat.mortes++;
}
