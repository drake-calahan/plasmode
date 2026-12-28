// PLASMODE v2 — le lecteur de trame (cahier du J1, § 3.7). C'est le seul module de src/interface/ qui importe
// src/logique/, et seulement trame-format.js (la disposition de la trame et ses codes), qu'il réexporte en entier : les
// autres modules de l'interface et de la peau prennent les tables de codes de lui, jamais d'une copie.
//
// creerLecteur() rend { lire(tampon) }. lire rend une vue de la trame que porte le tampon (un ArrayBuffer écrit par
// trame.js) : ses champs de tableau sont des tableaux typés posés sur ce tampon, sans copie, et ses nombres (tic, pouls,
// vivantes, delieN, delieX) sont relus à chaque appel. Le lecteur garde une vue par tampon, 3 au plus (les 3 tampons en
// rotation de la partie) ; un quatrième tampon prend la place de la vue lue il y a le plus longtemps. Après les trois
// premières trames, lire n'alloue rien.
//
// Champs de la vue, dans cet ordre : tic, pouls, W, H, N (W·H), vivantes, cellules, proprio, structure, veines, revele,
// resteSol, gisements, taches, epingles, jetons, coeurs, bilan, delieN, delieX, objectif, structures, troncons,
// evenements, lignes, phi, puis ceux des champs 20 à 35 du J2 (cahier du jalon 2, § 3.5 ; tâche I0 du lot I), sous le nom
// de leur partie : territoire, contact, fantome, souches, intentionsAutres, feuilles, observateur, annonces, poussees,
// mercisCicatrices, tableauBord, pioche, apercusCartes, pause, additionFantome, structuresAutres, marques, profilFin,
// contactIndices, contactForces, epinglesJetons, puis ceux des champs 36 à 38 de l'acte II (cahier du jalon 3, partie 1
// § 5.4 ; J3-19) : cellulesP, tissus, retenue, et des champs 39 à 45 (lot I2) : relations, phage, sitesOrgane, ambitions,
// selHab, objectifActe, apercuActe, puis autodigestion (champ 46), voies (champ 47, lot V1) ordres (champ 50), echeances (champ 48), budget (champ 49), vivres (champ 51), chemins (champ 52), porteeLame (champ 53), coups (champ 54), comptes (champ 55), cheminsPoussee (champ 56), seconds et presse (champ 58), passages (champ 59), sprint S1. Les colonnes et les codes sont ceux de trame-format.js (CE_, VE_, GI_…,
// CP_, TI_, RE_, SH_, OA_, AA_, EVENEMENTS…).
export * from '../logique/trame-format.js';
import { disposition, EN_TIC, EN_POULS, EN_W, EN_H, EN_VIVANTES, EN_LARGEUR } from '../logique/trame-format.js';

const PLACES = 3;
const TABLEAUX = { Uint8: Uint8Array, Uint16: Uint16Array, Int16: Int16Array, Int32: Int32Array, Uint32: Uint32Array, Float32: Float32Array };
// La trame est petit-boutiste, les tableaux typés suivent la machine : toutes celles qui font tourner un navigateur
// courant sont petit-boutistes, et le lecteur refuse les autres plutôt que de lire de travers.
const PETIT_BOUTISTE = new Uint8Array(new Uint16Array([1]).buffer)[0] === 1;

const tableau = (tampon, p) => new TABLEAUX[p.type](tampon, p.decalage, p.nombre);

// Une place : le tampon, sa vue et les tableaux d'où lire relit les nombres de la vue.
function creerPlace(tampon, entete) {
  const W = entete[EN_W], H = entete[EN_H], d = disposition(W, H), P = d.parties;
  if (tampon.byteLength < d.taille) throw new RangeError(`lire : tampon de ${tampon.byteLength} octets, la trame de ${W} × ${H} en fait ${d.taille}`);
  const vue = {
    tic: 0, pouls: 0, W, H, N: d.N, vivantes: 0,
    cellules: tableau(tampon, P.cellules), proprio: tableau(tampon, P.proprio), structure: tableau(tampon, P.structure),
    veines: tableau(tampon, P.veines), revele: tableau(tampon, P.revele), resteSol: tableau(tampon, P.resteSol),
    gisements: tableau(tampon, P.gisements), taches: tableau(tampon, P.taches), epingles: tableau(tampon, P.epingles),
    jetons: tableau(tampon, P.jetons), coeurs: tableau(tampon, P.coeurs), bilan: tableau(tampon, P.bilan),
    delieN: 0, delieX: 0.5,   // (0,5 : le champ naît nombre à virgule, et la relecture n'en change pas la forme)
    objectif: tableau(tampon, P.objectif), structures: tableau(tampon, P.structures), troncons: tableau(tampon, P.troncons),
    evenements: tableau(tampon, P.evenements), lignes: tableau(tampon, P.lignes), phi: tableau(tampon, P.phi),
    // champs 20 à 35 du J2 (cahier du jalon 2, § 3.5), sous les noms des parties de trame-format.js
    territoire: tableau(tampon, P.territoire), contact: tableau(tampon, P.contact), fantome: tableau(tampon, P.fantome),
    souches: tableau(tampon, P.souches), intentionsAutres: tableau(tampon, P.intentionsAutres), feuilles: tableau(tampon, P.feuilles),
    observateur: tableau(tampon, P.observateur), annonces: tableau(tampon, P.annonces), poussees: tableau(tampon, P.poussees),
    mercisCicatrices: tableau(tampon, P.mercisCicatrices), tableauBord: tableau(tampon, P.tableauBord), pioche: tableau(tampon, P.pioche),
    apercusCartes: tableau(tampon, P.apercusCartes), pause: tableau(tampon, P.pause), additionFantome: tableau(tampon, P.additionFantome),
    structuresAutres: tableau(tampon, P.structuresAutres), marques: tableau(tampon, P.marques), profilFin: tableau(tampon, P.profilFin),
    contactIndices: tableau(tampon, P.contactIndices), contactForces: tableau(tampon, P.contactForces),
    epinglesJetons: tableau(tampon, P.epinglesJetons),
    // champs 36 à 38 de l'acte II (cahier du jalon 3, partie 1 § 5.4 ; J3-19)
    cellulesP: tableau(tampon, P.cellulesP), tissus: tableau(tampon, P.tissus), retenue: tableau(tampon, P.retenue),
    // champs 39 à 45 (§ 3.1, décalages de la décision 85 d ; lot I2) : 39 à 42 réservés (à 0), 43 sel et hab, 44 objectif
    // de l'acte II, 45 aperçu de l'acte (le fantôme)
    relations: tableau(tampon, P.relations), phage: tableau(tampon, P.phage), sitesOrgane: tableau(tampon, P.sitesOrgane),
    ambitions: tableau(tampon, P.ambitions), selHab: tableau(tampon, P.selHab), objectifActe: tableau(tampon, P.objectifActe),
    apercuActe: tableau(tampon, P.apercuActe),
    // champ 46 (décision 92 e, lot I2b) : la perte d'autodigestion du dernier pouls, par nutriment
    autodigestion: tableau(tampon, P.autodigestion),
    // champ 47 (lot V1, décision 148 b) : les voies de l'objectif rivale (pression, pas, reste, siège ; −1 hors de lui)
    voies: tableau(tampon, P.voies),
    // champ 50 (sprint S1, § 3.1) : l'ordre de chaque épingle du joueur (OR_*), dans l'ordre du champ 9
    ordres: tableau(tampon, P.ordres),
    // champs 48 et 49 (sprint S1, lot S1-1c) : les échéances (EC_*) et le budget du dernier pouls (BP_*)
    echeances: tableau(tampon, P.echeances), budget: tableau(tampon, P.budget),
    // champ 51 (décision 162 e) : où en est le cœur de la rivale visée (VI_* ; −1 hors de l'objectif rivale)
    vivres: tableau(tampon, P.vivres),
    // champs 52 et 53 (décision 172 c) : le chemin de chaque cœur qui marche (CM_*), et où la Lame du joueur porte (PL_*, un octet par cellule)
    chemins: tableau(tampon, P.chemins), porteeLame: tableau(tampon, P.porteeLame),
    // champ 54 (décision 194 d) : ce que les coups du joueur ont pris à la rivale visée (CJ_* ; −1 hors de l'objectif rivale)
    coups: tableau(tampon, P.coups),
    // champ 55 (décision 194 b) : ce que chaque flocon a donné au joueur au dernier pouls, et ce que chaque cause lui a ôté (CG_*)
    comptes: tableau(tampon, P.comptes),
    // champ 56 (décision 182 c) : le chemin de la Poussée en cours, et celui de l'aperçu (PP_*)
    cheminsPoussee: tableau(tampon, P.cheminsPoussee),
    // champ 58 (décision 203 d) : les parts promises à un second cœur, et ta force contre le cœur visé
    seconds: tableau(tampon, P.seconds), presse: tableau(tampon, P.presse),
    // champ 59 (décision 199 b) : par épingle, le bras qui la sert et le passage de son Appel (PS_* ; −1 sans passage)
    passages: tableau(tampon, P.passages),
    // champ 60 (décision 230 a) : où ton cœur est envoyé et son trajet entier, puis celui de l'aperçu (TJ_*)
    trajets: tableau(tampon, P.trajets),
    // champ 57 (décision 218) : tant que son cœur est en vue, ce qui le nourrit (RP_*, RF_*), et ce que l'aperçu de la Lame en annonce (PHRASES_LAME)
    repas: tableau(tampon, P.repas), repasFlocons: tableau(tampon, P.repasFlocons), repasPhrase: tableau(tampon, P.repasPhrase),
    // champ 61 (décision 224 d) : le trait de chaque coupe annoncée contre le joueur (TC_* ; −1 sans)
    traitsAnnonces: tableau(tampon, P.traitsAnnonces),
    // champ 63 (décision 266) : le prix de [Hâter], ce que la règle répondrait à [Poussée] par épingle (PD_*), et la case par où ton corps touche chaque plaie
    tauxHate: tableau(tampon, P.tauxHate), refusPoussees: tableau(tampon, P.refusPoussees), plaiesTouchees: tableau(tampon, P.plaiesTouchees),
  };
  return { tampon, vue, entete, delieN: tableau(tampon, P.delieN), delieX: tableau(tampon, P.delieX) };
}

/** Un lecteur de trames : `{ lire(tampon) }` (voir l'en-tête du module). */
export function creerLecteur() {
  if (!PETIT_BOUTISTE) throw new Error('lecteur : la trame est petit-boutiste, cette machine ne l\'est pas');
  const places = [null, null, null];
  const usage = new Float64Array(PLACES + 1);   // dernier usage de chaque place ; usage[PLACES] : le compteur

  function prendrePlace(tampon) {
    if (tampon.byteLength < 4 * EN_LARGEUR) throw new RangeError(`lire : tampon de ${tampon.byteLength} octets, sans en-tête`);
    const place = creerPlace(tampon, new Uint32Array(tampon, 0, EN_LARGEUR));
    let k = 0;
    while (k < PLACES && places[k] !== null) k++;
    if (k === PLACES) { k = 0; for (let j = 1; j < PLACES; j++) if (usage[j] < usage[k]) k = j; }
    places[k] = place;
    return k;
  }

  /** La vue de la trame que porte `tampon`, recâblée sur lui (TypeError si ce n'est pas un ArrayBuffer ; RangeError si
   * son en-tête ne décrit pas une maille valide ou s'il est plus court que sa trame). */
  function lire(tampon) {
    if (!(tampon instanceof ArrayBuffer)) throw new TypeError('lire : la trame est un ArrayBuffer');
    let k = 0;
    while (k < PLACES && (places[k] === null || places[k].tampon !== tampon)) k++;
    if (k === PLACES) k = prendrePlace(tampon);
    else {
      const e = places[k].entete;
      if (e[EN_W] !== places[k].vue.W || e[EN_H] !== places[k].vue.H) places[k] = creerPlace(tampon, e);   // une autre maille
    }
    const place = places[k], e = place.entete, vue = place.vue;
    vue.tic = e[EN_TIC]; vue.pouls = e[EN_POULS]; vue.vivantes = e[EN_VIVANTES];
    vue.delieN = place.delieN[0]; vue.delieX = place.delieX[0];
    usage[PLACES] += 1; usage[k] = usage[PLACES];
    return vue;
  }

  return { lire };
}
