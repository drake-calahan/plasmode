// PLASMODE v2 — l'écran au-dessus de la toile (cahier du J1, § 5.1, § 5.5 à § 5.7, § 6.3) : le bandeau sur deux étages,
// les boutons de coin et de marge, la feuille du bas (Vu / Pourquoi / Décision) et la phrase de cause, la question
// « Remplacer quelle épingle ? », la carte de lecture et les deux loupes, la ligne du carnet, la rangée de puces et les
// puces des premières apparitions, les cartes de titre et de fin avec la planche datée. DOM sans dépendance.
//
// Deux couches. La première est pure : disposition(largeur, hauteur) place chaque chose ; modeleHud(...) dit ce que
// chaque place montre, tiré de la trame (la vue du lecteur), de l'état du contrôle (controle.etat()), de la ligne du
// carnet, de la vitesse de l'horloge et de la caméra ; creerEmergences() suit les premières apparitions. Les tests la
// lisent sous Node. La seconde, creerHud, pose ce modèle dans le DOM (un texte n'est réécrit que s'il change) et rend
// chaque bouton au contrôle par controle.bouton(nom, k) ; le rendu à l'œil est vu au banc par le lot C.
//
// La racine du bandeau couvre la toile sans prendre les gestes (pointer-events: none) : seuls ses boutons, la feuille,
// la question et les cartes les prennent, et ce qui tombe ailleurs va à la toile, que gestes.js écoute. Aucun bouton ne
// prend le focus du clavier (Espace reste la pause, V la lentille).
import { PointEcran, versEcran, versEcranDans, versMonde, cellule } from './camera.js';
import { echelleEcran, taillesEcran, aEchelle } from './echelle.js';
import { LOUPE_RAYON, LOUPE_FACTEUR, HAUTEUR_FEUILLE, RANGEES, LENTILLE_BESOINS } from './controle.js';
import { STYLE_BARRE, COULEURS_BARRE } from './barre.js';
import { STYLE_DOIGT } from './feuille-doigt.js';
import { insecable } from './textes/typographie.js';
import { dabordRalentit, etapeRoute, feuilleRelier, feuilleCouture, feuilleReprise, appelsMordent, feuilleBranche, feuilleAttendue, ligneBrasMort, feuilleBras, REFUS_BRAS, effetRetracter, renverra, BRAS_NOURRIT, apresRendu, UN_COTE, SUR_TON_COEUR } from './textes/ordres.js';
import { ordreEnCours } from './ordres.js';
import { memeCible, ligneStructure, enScene, PUCES, RAYON_TETE, SOMMET_EPINGLE, RAYON_JALON, SOMMET_JALON, tetesDe, tetesNeuves, STRUCTURES_PUCE_J2 } from './selection.js';
import {
  distancesCorps, gisementDe, tacheDe, jetonsVus, LOIN, feuilleRivale, observateurDe, resteMenace, mercis, structuresAutres, epinglesRivales, piocheDe,
  marquesDe, coeurAzur,
} from './vue-ecran.js';
import {
  bouton as texteBouton, menaceScalpel, menaceLampe, menaceVigilance, MOT_MENACE, SIGNE_SCALPEL, titreScalpel, titreLampe,
  titreLampeAllumee, LIGNE_SCALPEL, LIGNE_SCALPEL_PREVU, LIGNE_LAMPE, LIGNE_LAMPE_ALLUMEE, LIGNE_LAMPE_OCTANTS, LIGNE_LAMPE_OCTANTS_ALLUMEE, decompteImmobilise, CAUSES, feuilleRivale as texteRivale, puceDeSouche,
  feuilleStructureAutre, feuilleEpingleRivale, feuilleTraiter, feuilleTraiterCartes, humeurEpargnee, apresEpargner, rancuneApres, ARRET_CHOISIS, feuilleObservateur, apercuCran, apercuCuriosite, apercuGarde, SIGNES_BOUTONS, nomCran, detailCran, EFFETS_CRANS, EFFETS_CURIOSITE, EFFETS_GARDE, CRAN_EN_COURS, nomCuriosite, detailTissu, detailCuriosite, nomGarde, nomGardeBref, detailGarde, PARTAGE_TENIR,
  titreScalpelPossible, scalpelCourt, vigilanceCourte, ETAPE_CACHE_TROUVE, nomSouche, deSouche, PIOCHE, ligneProfil, nomCarte, LOCUS_FANTOME, attenteCarte, FIN_ACTE, ligneAttenteFin, VEINE_EN_DECLIN,
  OBJECTIFS_ABREGES, MOT_OBJECTIF, OBJECTIFS_PANNEAU, PRELEVEMENTS_DETOUR, SUITE_DETOUR, etapePrelevements, tempsRestant, resteRelie, relieLe, reversCarte, apercuCarte, CHIFFRES_CARTE, legendesPlanche, signeEntier,
} from './textes/acte1.js';
import { nomLieu } from './textes/campagne.js';
import {
  JOUEUR, PROPRIO_MUR, VIDE, CE_M, CE_STOCK, CE_LARGEUR, VE_D, VE_QM, VE_LARGEUR, ARETE_DX, ARETE_DY, GI_NUMERO, GI_X, GI_Y,
  GI_RESTE, GI_RESTE_INITIAL, GI_DEBIT, GI_TENU_RAYON, GI_LARGEUR, TA_NUMERO, TA_CX, TA_CY, TA_CLASSE, TA_LARGEUR,
  EP_NUMERO, EP_X, EP_Y, EP_T0, EP_LARGEUR, EP_LIGNES, JE_LIBRES, JE_PREMIER, JE_LARGEUR, JE_LIGNES, JE_FIN, JE_X, CO_X, CO_TRESOR, CO_PLAFOND, CO_REPU, CO_FAIM, CO_LARGEUR,
  CO_LIGNES, BI_REVENU, BI_ENTRETIEN, BI_PERTES, BI_ECHANGES, BI_SURPLUS, BI_ARRONDI, BI_ECART, OB_ID, OB_PROGRES, OB_CIBLE,
  OB_FIN, OB_ETAPE, ST_NUMERO, ST_TYPE, ST_X, ST_Y, ST_ETAT, ST_LARGEUR, ST_LIGNES, TR_X0, TR_Y0, TR_X1, TR_Y1, TR_DEBIT,
  TR_LARGEUR, TR_LIGNES, LI_LARGEUR, tenuDe, rayonDe, typeDeCode, classeDeCode, longueurDe, sursisDe, TYPES_STRUCTURE, CO_Y, GENRES_ANNONCE, GENRES_INTENTION, EJ_LARGEUR, JJ_PREMIERE,
  JJ_LIGNES, EJ_VISE, EP_TYPE, TYPES_EPINGLE, TYPE_MORSURE, TB_APERCU_CRAN, TB_APERCU_CURIOSITE, TB_APERCU_EXPLORATRICES, TB_APERCU_GARDE, TB_CRAN, TB_CURIOSITE, TB_PHI_COEUR,
  TB_VERROU, OBJECTIFS, BI_LARGEUR, NUTRIMENTS, AA_CODE, AA_CIBLE, AA_K1, AA_X, AA_K2, AA_Y, AA_COUT, AA_RAISON, RENDRE_MANGE, RENDRE_SU, TJ_APERCU, TJ_LARGEUR, TJ_AU_DELA, TJ_COURUS, COMMANDES, RAISONS, AF_HUMEUR,
  OA_TYPE, OA_PROGRES, OA_TENUS, OA_SEUIL, OA_R_REF, OA_R_RONDE, OA_IOTA_MAX, OA_FIN, PP_APERCU, PP_LARGEUR, PP_N, PP_PRIX,
} from './lecteur-trame.js';
import {
  ETIQUETTES, PAGE_JOUR_1, addition, tresor, delie, deliePortrait, objectifAbrege, decompteVerrou, decomptePose, attentePouls, vitesse as texteVitesse,
  calibreDe, classeDe, nomStructure, phraseCause, phraseCauseU1, GAIN_INCHANGE, carteLectureU1, teteMotsFlocon, resteMots, debitFlocon, motsTache, motsCellule, feuilleEpingle, feuilleCoeur, feuilleStructure, feuilleFlocon, feuilleTache,
  feuilleBilan, carteLecture, carteTitre, carteFin, lignePlanche, rnd, ligneBiomasse, ligneConcentration, ligneStock,
  ligneCalibre, ligneReste, LIGNE_CACHE, teteFlocon, queueFlocon, CLASSES, debutEpingle, duree, teteCalibre, queueCalibre, CALIBRES,
  objectifPanneau, etapeFlocons, surplusPouls, additionNommee, effetNomme, effetPoussee, VITESSE_NULLE, tresorNomme, appelsLibres, delieEtat, MONTRER_DELIE, LEGENDES_LENTILLE,
} from './textes/eveil.js';
import { memoire, tableEntiers, tronquer } from './garde.js';
import { pourquoiIci, repasDeLaRivale } from './feuille-azur.js';
import { nutrimentsEnJeu, passageDe, suitCoeur, tenirAttire, retenueDe, equilibreCran, siteDe, cibleSoin, relationsDe, contactAvec, coeurQuiTraite, tresorCoeur } from './vue-ecran.js';
import { puceNutriment, tonSurplus, jauge as texteJauge, ICONES, CRANS_RETENUE, BOUTONS_RETENUE, BOUTON_APPEL, apercuRetenue, equilibreRetenue, feuilleGisement, PUCE_GISEMENT, ligneAutodigestion, BOUTON_DEPLACER, LIGNE_REMPLACER, LIGNES_REMPLACER, feuilleCoeurActe2, feuilleObjectif, objectifAbregeActe2,
  NOMS_VOCATIONS_ECRAN, EFFETS_VOCATION, BOUTONS_SITE, APERCU_SOIN, feuilleSite, feuilleOrgane, puceSite, NOMS_GREFFES_ECRAN, EXCLUSIONS_ECRAN, exclueAvec,
  feuilleRivaleActe2, feuilleProposition, feuilleTroc, feuilleTribut, boutonTribut, MONTANTS_ECHANGE, TEXTES_TROC, menaceRaid, SIGNES_ECHANGE,
  titreRaidPrevu, titreRaidPossible, LIGNE_RAID_PREVU, LIGNE_RAID, titreSort, LIGNE_SORT, LIGNE_SORT_PART, PANNEAU_STOCK, PANNEAU_SORTIE, allureDite, conseilGarde } from './textes/acte2.js';
import { ALLURES, tenirsPoses } from './allure.js';
import { RE_POULS, GI_LIGNES, VOCATIONS_SITE, ETATS_SITE, SO_ALLELES, PI_OUVERTE, PI_PASSABLE, CP_STOCK, CP_LARGEUR, RE_COLONIE, RE_LARGEUR, RE_LIGNES } from './lecteur-trame.js';
// (lot V1, décision 148 b) le champ 47 et la merci du champ 28
import { VO_PRESSION, VO_PAS, VO_SIEGE, VO_ASSIEGEE, ME_LIGNES as ME_LIGNES_V1, MC_LARGEUR as MC_LARGEUR_V1, ME_ORG, ME_FIN, ME_ATTAQUANT,
  SO_LIGNES as SO_LIGNES_V1, SO_LARGEUR as SO_LARGEUR_V1, SOUCHE_AZUR, SO_NUMERO as SO_NUMERO_V1, SO_SOUCHE as SO_SOUCHE_V1 } from './lecteur-trame.js';
import { autreVoie, vivresAuPanneau, vifAuPortrait, sensDuCompte, floconsDuCoeur } from './vivres-azur.js';
import { voiesRivale, DIRES_LAME, quiEstCoupe, sansAppelPourCouper, plutot, MOT_MERCI, titreMerci, menaceMerci, LIGNE_MERCI, TEMPS_RETENU, ISSUE_RETENUE } from './textes/acte1.js';
// (sprint S1, lot S1-1d) les textes du ressenti
import { ligneTresor, OUVRIR_GAIN, OUVRIR_GAIN_DIT, ouVaLeGain, senSansJauge, termeEchanges, montrerOu, seMontre, causeAuTelephone } from './textes/gain.js';
import { refusParade, DEFAUTS_MORSURE, DEFAUTS_QUESTION, MORSURE_ARRIVE, MORSURE_CALCUL, MORSURE_TIENT, texteGeste, texteRefus, texteCoupeRefusee, causeBouton, coutPoussee, ligneSansService, stockP, pourrisP, tresorPlein, GESTES_TRESOR, LOBE_EN_PLUS, additionPortrait, verrouille, etatReglage, REGLAGE_ATTENDU, REGLAGE_TENU, fantomeEnCalcul,
  consequencesFantome, PLAIE_DE_COUPE, phraseArret, phraseAttente, phraseReste, suitSonCoeur, ETATS_CORPS, ETAT_MORSURES, NOUVELLES, secondPromis } from './textes/ressenti.js';
import { ligneDuBras, phraseFeuille } from './textes/mots-bras.js';
import { SANS_PROGRES } from './ressenti.js';
import { presser } from './appui-bouton.js';
import { deliesDits } from './delies.js';
import { phraseForme } from './textes/formes.js';
import { ligneForme } from './formes.js';
import { conseilDe } from './conseil.js';
import { FANTOME_SAUVEE, BP_STOCK_P, BP_POURRI_P, BP_PLEIN, BP_SEUL, OR_ORDRE, OR_DABORD, OR_SERVIE, OR_SANS_PROGRES, OR_JALON, OR_NB_JALONS, OR_LARGEUR, CT_LARGEUR, CT_TENUE, CT_PRESSION, AF_MEURENT, AF_TOMBENT } from './lecteur-trame.js';
import { contactDe, marcheDuCoeur, departEnSecondes, ordreDuCoeur, coeurAttendCorps, coeurCoupe, auDelaApercu, coeurRepu, coeurCache, estReste, resteUse, lireTresor, seuleRivale } from './vue-ecran.js';
import { offreHate, offrePlaie } from './hater.js';
import { boutonPlaie, compteHater, etiquetteHater, HATER, lignePlaie, prixHater } from './textes/hater.js';
import { motPlaie, phrasePlaie } from './textes/signes.js';
import { phraseSousTitre, titreBulle } from './textes/titres.js';
import { JAMAIS, appelsEnRoute, brasDeMorsure, brasRalentis, epinglePremiere, normaleA, refusCoupe, refusDabord, refusPoussee, detailPoussee, refusTenir, pousseePossible, segmentCoupe, cellulesDePoussee } from './offre.js';
import { lireRetrait } from './retrait.js';
import { appelDuSol, refusCouvert, soucheDe, surSonCoeur, PORTEE_COEUR } from './visee.js';
import { avecAppelIci } from './appel-ici.js';
import { creerNomACote } from './nom-a-cote.js';
import { boutsDuFilet } from './filet-coeur.js';
import { parade, seTranche } from './parer.js';
import { vientMangerLa } from './annonces.js';
import { defautPortee } from './portee-morsure.js';
import { lignesFin, VICTOIRE_LAMPE } from './textes/fins.js';
import { placerGoutte } from './ecarts.js';

/** La hauteur d'un étage du bandeau ; le côté d'un bouton de coin ; la plus petite taille de texte (px). */
export const ETAGE = 40, BOUTON = 56, TEXTE_MIN = 14;
/** (Décision 92 e, lot I2b) Le rang de la ligne « Autodigestion » dans `vu` de la feuille du bilan : après les quatre
 * lignes des Pertes (L4 à L7), avant le terme Échanges. */
export const LIGNE_AUTODIGESTION_RANG = 11;
/** Le côté de la zone de toucher d'une puce (px). */
export const PUCE_TOUCHER = 48;
/** La durée d'une puce de première apparition, en secondes d'affichage (au moins 3 s, § 5.7). */
export const DUREE_PUCE = 6;
/** (J2, décision 91 a, J2-58) Le temps (s) qu'une puce garde au moins, sur sa dernière cellule si sa structure est partie. */
export const PUCE_MINIMUM = 3;
/** La largeur de la carte de lecture (px). */
export const CARTE_LARGEUR = 240;

const ECART = 8;                 // px entre deux places voisines
// (lot U1a, U1-1) les tailles de base de la mise en page (à l'échelle 1) ; disposition() les met à l'échelle e
const ETAGE_BASE = ETAGE, ADDITION_BASE = 240, ETAGE_LARGEUR_BASE = 180, FEUILLE_BASE = HAUTEUR_FEUILLE;
const LIGNE = 18, MARGE_CARTE = 12, SIGNES_PAR_LIGNE = 27, DECALAGE_SOURIS = 16, ECART_LOUPE = 24;
const LIGNE_MOTS = 22;   // (lot U1d, U1-13) la ligne en mots de la carte de lecture, en 16 px
const CARNET_BASE = 40;          // la ligne du carnet : deux lignes de 14 px au plus (à l'échelle 1)
const LIGNE_CARNET_PORTRAIT = 72;   // (J2) quatre lignes de 18 px

const rect = (x, y, l, h) => ({ x, y, l, h });
const dedans = (vue, x, y) => Number.isInteger(x) && Number.isInteger(y) && x >= 0 && y >= 0 && x < vue.W && y < vue.H;
const borner = (v, a, b) => Math.min(Math.max(v, a), Math.max(a, b));

// ---------------------------------------------------------------- la mise en page

/** (J2, § 5.1) Le marqueur de menace : étage 2 à gauche, 90 × 40 px ; « Cœur repu » et Délié passent à sa droite. */
export const LARGEUR_MENACE = 90;
// (J2, contre-épreuve du lot C2, c2-3, c2-4, c2-12) l'objectif abrégé du lieu va jusqu'à 40 caractères (§ 5.1) : sa
// première ligne passe sur deux, le temps restant dessous ; la carte prend une ligne de plus que l'étage
const LIGNE_OBJECTIF = 17;
function menaceA(places, e = 1) {
  const o = places.objectif, lm = aEchelle(LARGEUR_MENACE, e);
  places.objectif = rect(o.x, o.y, o.l, o.h + aEchelle(LIGNE_OBJECTIF, e));
  const a = places.alterne;
  places.menace = rect(a.x, a.y, lm, a.h);
  places.alterne = rect(a.x + lm, a.y, lm, a.h);
}

// (Lot U1a, U1-2 ; audit-design.md § 3.2, D1, D3) La disposition de l'acte I en paysage (option u1) : le panneau
// Objectif en haut à gauche (8, 8), 262 px de large à e = 1 et 300 px à e = 1,35 (la marge passe de 8 à 12 px), 136 px
// de haut à l'échelle (mesuré au banc avec la barre du progrès ; l'audit plaçait la menace à 142, sans la barre) ; la Menace dessous, à 8 px × e, même largeur, 104 px de haut à l'échelle. L'addition, le trésor et
// l'alternance passent en colonne au coin haut droit (le panneau Économie de U1-5 les remplacera). Le portrait et l'acte
// II gardent la disposition d'avant (décision 128 : la grammaire vient à l'acte II avec I4 et I5).
// (lot U1e, vu au banc final-2) l'Économie à deux lignes d'addition nommée et deux puces : 183 px en 823 × 707
// (detour-43-bulle-delie) ; sa place passe de 156 à 184 px à e = 1, que la bulle Délié évite.
const OBJECTIF_U1 = Object.freeze({ largeur: 262, hauteur: 136, menace: 104, marge: 8, economie: 212, hauteurEconomie: 184 });
function panneauxU1(places, L, e, j2) {
  const m = Math.round(OBJECTIF_U1.marge + (e - 1) * 80 / 7), lo = Math.round(OBJECTIF_U1.largeur + (e - 1) * 760 / 7);
  const ho = aEchelle(OBJECTIF_U1.hauteur, e), ecart = aEchelle(ECART_U1, e), A = places.addition, a = places.alterne;
  places.objectif = rect(m, m, lo, ho);
  places.addition = rect(L - m - A.l, m, A.l, A.h);
  places.tresor = rect(L - m - A.l, m + A.h, A.l, A.h);
  places.alterne = rect(L - m - a.l, m + 2 * A.h, a.l, a.h);
  if (j2) places.menace = rect(m, m + ho + ecart, lo, aEchelle(OBJECTIF_U1.menace, e));
  // (lot U1b, U1-5 ; audit D6, § 3.2) le panneau Économie au coin haut droit : 212 px de large à e = 1, 288 px à e = 1,35
  // (maquette detour-3-flux-joueur-1400), ancré à droite ; c'est la largeur la plus petite : le DOM l'élargit vers la
  // gauche quand une puce d'état est plus longue (« largeur libre, jamais coupées »). La hauteur est celle du panneau avec
  // ses deux puces empilées (la place que les puces de premières apparitions évitent).
  const le = Math.round(OBJECTIF_U1.economie + (e - 1) * 1520 / 7);
  places.economie = rect(L - m - le, m, le, aEchelle(OBJECTIF_U1.hauteurEconomie, e));
}
const ECART_U1 = 8;
// (Lot U1b, U1-6 ; audit-design.md C3/D8, § 3.2) La place du carnet en paysage de l'acte I : au-dessus de la seconde
// rangée de boutons (son bas à H − 2 × BOUTON − 8 : y 587 en 823 × 707, y 814 en 1400 × 966), jamais sous un bouton, avec
// ou sans Lame ; sa largeur bornée à l'écart entre les colonnes de boutons, 530 px à e = 1 et 540 px à e = 1,35 (audit
// C3), centrée sur le disque. Sa hauteur, 80 px à l'échelle, tient trois lignes de 16 px sur leur plaque (les lignes de
// l'acte I vont jusqu'à 137 caractères) ; la plaque se pose au bas de cette place (le DOM l'aligne en bas) et remonte avec
// ses lignes : l'audit place le haut à y 548 pour une ligne de 40 px, la place garde ici celle de trois lignes (Choix,
// rapport du lot u1b).
const CARNET_U1 = Object.freeze({ largeur: 530, hauteur: 80 });
// (Lot U1b, U1-8 ; audit-design.md D4) La place de la légende de lentille : 262 px à e = 1, 316 px à e = 1,35 (maquette
// detour-3-flux-joueur-1400 : x 1072, y 560) ; une hauteur nominale de 150 px à l'échelle (le DOM l'ancre par son bas, sa
// hauteur suit ses lignes). Au coin bas droit au-dessus des boutons quand elle y tient à côté du carnet (1400 × 966) ;
// sinon à gauche, au-dessus du bouton Lentille, son bas au-dessus du carnet (823 × 707, audit D4).
const LEGENDE_U1 = Object.freeze({ largeur: 262, hauteur: 150 });
function legendeU1(places, L, H, BOUTON, e) {
  const m = Math.round(OBJECTIF_U1.marge + (e - 1) * 80 / 7), ll = Math.round(LEGENDE_U1.largeur + (e - 1) * 1080 / 7), hl = aEchelle(LEGENDE_U1.hauteur, e);
  const c = places.carnet, droite = L - m - ll;
  return droite >= c.x + c.l + ECART ? rect(droite, H - 2 * BOUTON - ECART - hl, ll, hl) : rect(m, c.y - ECART - hl, ll, hl);
}
/** (Lot U1b, U1-8) La légende d'une lentille reste dépliée DUREE_LEGENDE secondes après chaque allumage ou toucher. */
export const DUREE_LEGENDE = 10;
function carnetU1(disque, H, BOUTON, e) {
  const lc = Math.min(Math.round(1.6 * disque.rayon), Math.round(CARNET_U1.largeur + (e - 1) * 200 / 7)), hc = aEchelle(CARNET_U1.hauteur, e);
  return rect(Math.round(disque.cx - lc / 2), H - 2 * BOUTON - ECART - hc, lc, hc);
}

/** (J2, § 5.6) Les cartes de la pioche : 190 × 420 px en paysage (4 visibles), 172 × 400 px en portrait (2 par rangée). */
export const CARTE_PIOCHE = Object.freeze({ paysage: Object.freeze([190, 420]), portrait: Object.freeze([172, 400]) });
/** (J2, § 5.3) La hauteur d'un cran du panneau Pouls. */
export const HAUTEUR_CRAN = 56;
/** (J2, § 5.6) La zone de [Prendre] au bas de la pioche : le bouton de 48 px et ses deux marges de 8 px. */
export const ZONE_PRENDRE = PUCE_TOUCHER + 2 * 8;

/**
 * (J2, § 5.6) Les cartes de la pioche entièrement visibles pour `nombre` cartes et un défilement de `defilement` px
 * (horizontal en paysage, vertical en portrait) : `[{ k, x, y, l, h }]`, k le rang de la carte.
 */
export function cartesPioche(d, nombre, defilement = 0) {
  const [l, h] = d.portrait ? CARTE_PIOCHE.portrait : CARTE_PIOCHE.paysage, cartes = [], dec = Number.isFinite(defilement) ? defilement : 0;
  // (contre-épreuve du lot C2, c2-10) le bas de l'écran garde la place de [Prendre] (48 px et ses marges)
  const bas = d.hauteur - ZONE_PRENDRE;
  if (d.portrait) {
    const x0 = (d.largeur - 2 * l - ECART) / 2;
    for (let k = 0; k < nombre; k++) {
      const x = x0 + (k % 2) * (l + ECART), y = 2 * ETAGE + Math.floor(k / 2) * (h + ECART) - dec;
      if (y >= 0 && y + h <= bas) cartes.push({ k, x, y, l, h });
    }
  } else {
    // (décision 93 c du J2, contre-d92 défaut 7) la rangée se centre sur les cartes qui tiennent dans la largeur (toutes,
    // si elles tiennent) et non plus sur 4 : à la souris, 1 280 px, les 5 cartes centrées (248 et 50 px de marges avant)
    const m = Math.max(1, Math.min(nombre, Math.floor((d.largeur + ECART) / (l + ECART))));
    const x0 = (d.largeur - m * l - (m - 1) * ECART) / 2, y = Math.max(2 * ETAGE, Math.min(Math.round((d.hauteur - h) / 2), bas - h));
    for (let k = 0; k < nombre; k++) {
      const x = x0 + k * (l + ECART) - dec;
      if (x >= 0 && x + l <= d.largeur && y + h <= bas) cartes.push({ k, x, y, l, h });
    }
  }
  return cartes;
}

/**
 * (Contre-s1-1d.md, D1 et D2) Au portrait, une rangée du panneau Pouls a une ligne au-dessus de ses crans, qui dit le cran tenu
 * et son verrou (ENTETE_RANGEE px), et ses crans, larges de 112 px, prennent au moins la hauteur de leur texte : le nom, son prix sur une
 * ligne, et ce qu'il fait sur deux (décision 245 a ; trois lignes de chiffres à la Curiosité qui n'a rien à en dire). Forme d'avant : le prix sur deux
 * lignes, quatre à la Curiosité, et aucun effet ; 18 px, puis 56, 86 et 56, 4 px entre les rangées, 268 px en tout, 269 à présent.
 */
export const ENTETE_RANGEE = 16;
const CRANS_PORTRAIT = Object.freeze({ cran: 71, curiosite: 71, garde: 71 }), MARGE_PORTRAIT = 2;
const nombreRangees = rangees => rangees.reduce((n, p) => n + (CRANS_PORTRAIT[p] ? 1 : 0), 0);
// la hauteur du panneau du portrait, ses crans au plus bas
const hauteurPortrait = rangees => rangees.reduce((h, p) => h + (CRANS_PORTRAIT[p] ? ENTETE_RANGEE + CRANS_PORTRAIT[p] + MARGE_PORTRAIT : 0), MARGE_PORTRAIT);

/**
 * (J2, § 5.3) Les crans du panneau Pouls, dans la feuille du bas : une rangée de trois crans de 56 px par réglage ouvert
 * (`rangees`, dans l'ordre Cran, Curiosité, Garde), `[{ parametre, valeur, x, y, l, h }]`. Au portrait, la ligne de chaque
 * rangée (ENTETE_RANGEE) est juste au-dessus de ses crans, et la place qui reste se partage entre les rangées.
 */
export function cransPouls(d, rangees, place = d.places.feuille) {
  const f = place, crans = [], l = Math.floor((f.l - 4 * ECART) / 3), marge = ECART / 2;
  const n = nombreRangees(rangees);
  if (d.portrait) {
    const reste = Math.max(0, Math.floor((f.h - hauteurPortrait(rangees)) / Math.max(1, n)));
    let y = f.y + MARGE_PORTRAIT;
    for (const parametre of ['cran', 'curiosite', 'garde']) {
      if (!rangees.includes(parametre)) continue;
      const h = Math.max(CRANS_PORTRAIT[parametre], Math.min(2 * HAUTEUR_CRAN, CRANS_PORTRAIT[parametre] + reste));
      y += ENTETE_RANGEE;
      RANGEES[parametre].forEach((valeur, c) => crans.push({ parametre, valeur, x: f.x + ECART + c * (l + ECART), y, l, h }));
      y += h + MARGE_PORTRAIT;
    }
    return crans;
  }
  // (contre-épreuve du lot C2, c2-7) la hauteur d'un cran : la feuille partagée entre les rangées (56 px au moins, 112 au
  // plus), pour que l'aperçu tienne sur ses lignes (au portrait, trois colonnes de 112 px en prennent cinq)
  // (lot U1a, U1-1) à l'échelle de l'écran : 56 px à e = 1, 76 px à 1,35
  const hc = aEchelle(HAUTEUR_CRAN, d.e ?? 1);
  // (lot U1d, U1-12) hors de la feuille (le panneau monté au-dessus d'une menace), un cran descend jusqu'à 48 px × e
  const hMin = f === d.places.feuille ? hc : Math.min(hc, aEchelle(PUCE_TOUCHER, d.e ?? 1));
  const h = Math.max(hMin, Math.min(2 * hc, Math.floor((f.h - 2 * marge - (n - 1) * marge) / Math.max(1, n))));
  let r = 0;
  for (const parametre of ['cran', 'curiosite', 'garde']) {
    if (!rangees.includes(parametre)) continue;
    const y = f.y + marge + r * (h + marge);
    RANGEES[parametre].forEach((valeur, c) => crans.push({ parametre, valeur, x: f.x + ECART + c * (l + ECART), y, l, h }));
    r++;
  }
  return crans;
}

/**
 * (Lot U1d, U1-12 ; audit § 3.6, M1, lampe-24) La place du panneau Pouls pour `rangees` (leurs paramètres), écrite dans `o` : la
 * feuille du bas (`d.places.feuille`, rendue telle quelle) tant qu'aucune menace (`menaces` : zonesMenace, centrées) ne la
 * coupe ; sinon, du côté opposé du disque : en haut, de la même largeur, sous les panneaux du haut (Objectif, Menace,
 * Économie), sa hauteur bornée au-dessus de la plus haute menace qui coupe sa colonne (au plus celle de la feuille, au
 * moins les crans de 48 px × e) ; si elle n'y tient pas, celle des deux qui couvre le moins de menace. `o.limite` : jusqu'où
 * elle peut descendre, `o.minimum` : sa plus petite hauteur (ecran-j2.js la pose sous le bas vrai des panneaux).
 * (Contre-s1-1d.md, D1) Au portrait : la feuille si les rangées y tiennent (acte I : 344 px) ; sinon (acte II : 160 px) sur le
 * disque, à sa hauteur, contre les boutons du bas, ou contre les panneaux du haut si elle y couvre moins de menace.
 */
export function placePouls(d, rangees, menaces, o = { x: 0, y: 0, l: 0, h: 0 }) {
  const f = d.places.feuille;
  if (d.portrait) {
    const h = hauteurPortrait(rangees), D = d.disque;
    if (h <= f.h) return f;
    o.x = f.x; o.l = f.l; o.h = h; o.y = Math.round(D.cy + D.rayon) - h;
    const haut = Math.round(D.cy - D.rayon);
    if (menaces.length > 0 && aireZones(o.x, haut, o.l, h, menaces) < aireZones(o.x, o.y, o.l, h, menaces)) o.y = haut;
    return o;
  }
  if (d.u1 !== true || menaces.length === 0 || aireZones(f.x, f.y, f.l, f.h, menaces) === 0) return f;
  const P = d.places, e = d.e ?? 1, n = Math.max(1, rangees.length);
  let haut = P.objectif.y + P.objectif.h;
  if (P.menace) haut = Math.max(haut, P.menace.y + P.menace.h);
  if (P.economie) haut = Math.max(haut, P.economie.y + P.economie.h);
  haut += ECART;
  let limite = haut + f.h;
  for (let k = 0; k < menaces.length; k++) {
    const z = menaces[k], zx0 = z.x - z.l / 2, zx1 = z.x + z.l / 2, zy0 = z.y - z.h / 2;
    if (zx1 > f.x && zx0 < f.x + f.l && z.y + z.h / 2 > haut) limite = Math.min(limite, zy0 - ECART);
  }
  const minimum = n * aEchelle(PUCE_TOUCHER, e) + (n + 1) * (ECART / 2);
  o.x = f.x; o.y = haut; o.l = f.l; o.h = Math.min(f.h, Math.floor(limite - haut)); o.limite = limite; o.minimum = minimum;
  if (o.h >= minimum) return o;
  o.h = minimum;
  return aireZones(o.x, o.y, o.l, o.h, menaces) < aireZones(f.x, f.y, f.l, f.h, menaces) ? o : f;
}
function aireZones(x, y, l, h, Z) {
  let a = 0;
  for (let k = 0; k < Z.length; k++) {
    const z = Z[k], lx = Math.min(x + l, z.x + z.l / 2) - Math.max(x, z.x - z.l / 2), ly = Math.min(y + h, z.y + z.h / 2) - Math.max(y, z.y - z.h / 2);
    if (lx > 1 && ly > 1) a += lx * ly;
  }
  return a;
}

/**
 * La place de la ligne du carnet, écrite dans `q` ({ x, y, l, h }) : celle de la disposition, montée au-dessus de la rangée
 * de puces quand une feuille est ouverte, ou de la question, si elles la couvriraient (jamais en transparence dessous). Au
 * portrait du J2, la feuille est sous les boutons : la ligne reste au bas du disque (contre-épreuve du lot C2, c2-7).
 */
export function placeCarnet(d, e, q) {
  const p = d.places.carnet;
  q.x = p.x; q.l = p.l; q.h = p.h; q.y = p.y;
  const f = d.places.question ?? d.places.feuille;
  if (e.question && f.y < p.y + p.h) {
    q.y = f.y - ECART - p.h;
    const b = d.places.pouls;   // (S1-2c1) au portrait, la rangée des boutons est juste au-dessus de la question : la ligne passe au-dessus d'elle
    if (coupePlace(q.x, q.y, q.l, q.h, b) !== 0) q.y = b.y - ECART - p.h;
  }
  else if (e.feuille && !(e.feuille.genre === 'bilan' && revenuMonte(d)) && d.places.puces.y < p.y + p.h) q.y = d.places.puces.y - ECART - p.h;
  return q;
}

/**
 * (Sprint S1, lot S1-1d, § 3.5 : « le carnet ne couvre pas une épingle ») La place de la ligne du carnet, écrite dans `q` : celle de
 * la disposition ; si elle couvre une épingle du joueur, une croix de `ruptures` (en cellules) ou `bulle` ({ x, y, l, h } ou
 * null), la première place libre au-dessus, de 24 px en 24 px à l'échelle, HAUTS_LIGNE au plus ; aucune libre : la sienne. Sous la
 * même ligne (`ligne`, l'objet du carnet), une place libre se garde : la plaque ne va pas et vient. Sans allocation.
 */
export function placeLigneLibre(d, vue, camera, ruptures, bulle, ligne, q) {
  const p = d.places.carnet, pas = aEchelle(PAS_LIGNE, d.e);
  if (q.ligne === ligne && q.d === d && q.x === p.x && !couvreMarque(q.x, q.y, q.l, q.h, d.e, vue, camera, ruptures, bulle)) return q;
  q.ligne = ligne; q.d = d; q.x = p.x; q.y = p.y; q.l = p.l; q.h = p.h;
  for (let k = 0; k <= HAUTS_LIGNE; k++) {
    const y = p.y - k * pas;
    if (y < 0 || airePlacesHautes(p.x, y, p.l, p.h, d.places) > 0) break;
    if (!couvreMarque(p.x, y, p.l, p.h, d.e, vue, camera, ruptures, bulle)) { q.y = y; break; }
  }
  return q;
}
const PAS_LIGNE = 24, HAUTS_LIGNE = 10, MARGE_MARQUE = 12, POINT_LIGNE = { x: 0, y: 0 }, TETES = tetesNeuves();
function airePlacesHautes(x, y, l, h, P) { return coupePlace(x, y, l, h, P.objectif) + coupePlace(x, y, l, h, P.menace) + coupePlace(x, y, l, h, P.economie); }
const coupePlace = (x, y, l, h, r) => (r && x < r.x + r.l && x + l > r.x && y < r.y + r.h && y + h > r.y ? 1 : 0);
function couvreMarque(x, y, l, h, e, vue, camera, ruptures, bulle) {
  const E = vue.epingles, m = MARGE_MARQUE * (e > 1 ? e : 1);
  if (bulle !== null && coupePlace(x, y, l, h, bulle) === 1) return true;
  for (let r = 0; r < EP_LIGNES; r++) {
    const b = r * EP_LARGEUR;
    if (E[b + EP_NUMERO] === VIDE) continue;
    const T = tetesDe(vue, r, TETES), goutte = T.route ? SOMMET_JALON * (e > 1 ? e : 1) : 0;   // (S1-2c1) une Route : chaque jalon, sa goutte entière
    for (let k = 0; k < T.n; k++) if (sousLigne(x, y, l, h, m, camera, T.xy[2 * k], T.xy[2 * k + 1], goutte, true)) return true;
  }
  for (let r = 0; r < ruptures.length; r++) if (sousLigne(x, y, l, h, m, camera, ruptures[r].x, ruptures[r].y, 0)) return true;
  return false;
}
// `goutte` : la hauteur au-dessus de la cellule que la ligne laisse lire aussi (0 : la marge suffit)
function sousLigne(x, y, l, h, m, camera, cx, cy, goutte, epingle = false) {
  const p = versEcranDans(camera, 2 * cx + 1, 2 * cy + 1, POINT_LIGNE, 0.5); if (epingle) placerGoutte(camera, cx, cy, p);
  return p.x > x - m && p.x < x + l + m && p.y > y - m && p.y - goutte < y + h + (goutte > 0 ? 0 : m);
}

/** Le rang du premier rectangle `{ x, y, l, h }` qui contient le point (x, y), −1 sinon. */
export function placeSous(rects, x, y) {
  for (let k = 0; k < rects.length; k++) { const r = rects[k]; if (x >= r.x && x < r.x + r.l && y >= r.y && y < r.y + r.h) return k; }
  return -1;
}

// (S1-2c1, décision 161 a, i) La barre d'ordres, au ras du bas : ses cases gardent leur place du début à la fin du lieu, une place réservée
// comprise. Paysage : entre les boutons de coin, centrée sur le disque (ramenée entre eux à 823 × 707), à leur hauteur (56 px, 72 à
// e = 1,35) ; [Lame] quitte la colonne de droite pour elle ; le disque, la feuille, les puces et la ligne du carnet montent d'autant.
// Portrait : toute la largeur, sur un rang jusqu'à six places, deux au-delà (sept cases d'un rang auraient 47 px, sous les 54 de la
// décision) ; les boutons tiennent sur un seul rang sous le disque, la feuille va d'eux à la barre.
const CASE_BASE = 80, CASE_PORTRAIT = 96, CASE_MIN = 54, ECART_CASE = 6;
// La question « Remplacer quelle épingle ? » entière, sans défiler : ses bords, sa phrase et son annonce à l'échelle, un choix par jeton de
// l'acte II (48 px et sa marge ; style .question). Au portrait, elle garde la place de la feuille, plus haute sauf à l'acte II.
const CHOIX_QUESTION = 3, hauteurQuestion = e => 34 + 2 * aEchelle(18, e) + CHOIX_QUESTION * 54;
const rangsPortrait = (L, m) => Math.ceil(m / Math.max(1, Math.floor((L + ECART_CASE) / (CASE_MIN + ECART_CASE)))), hauteurBarre = (rangs, BOUTON) => rangs * BOUTON + (rangs - 1) * ECART_CASE;
// (décision 197 e) Le disque du portrait cède ce qu'il faut pour que les boutons, la feuille et la barre tiennent dessous. Avant, il prenait
// toujours la largeur : à 823 × 966, la feuille et [Confirmer] tombaient hors de la fenêtre et la barre couvrait la pause et le zoom. `reste` :
// ce que le bandeau, les boutons et la barre lui laissent. La feuille garde 150 px (161 i) tant que le disque en a 300 ; ensuite elle cède.
const FEUILLE_PORTRAIT = 150, DISQUE_PORTRAIT = 300;
const disquePortrait = (L, reste) => Math.max(0, Math.min(L, Math.max(Math.min(DISQUE_PORTRAIT, reste), reste - FEUILLE_PORTRAIT)));
function barreAuBas({ L, H, portrait, e, BOUTON, disque, marges, places, barre, u1, j2, carnetPage }) {
  const cases = {}, m = barre.length + (portrait && carnetPage ? 1 : 0);
  const rangs = portrait ? rangsPortrait(L, m) : 1, n = Math.ceil(m / rangs), x0 = portrait ? 0 : BOUTON + ECART, x1 = portrait ? L : L - 2 * BOUTON - ECART;
  const l = Math.min(portrait ? CASE_PORTRAIT : aEchelle(CASE_BASE, e), Math.floor((x1 - x0 - (n - 1) * ECART_CASE) / n)), total = n * l + (n - 1) * ECART_CASE, h = hauteurBarre(rangs, BOUTON);
  const x = Math.min(x1 - total, Math.max(x0, Math.round(L / 2 - total / 2))), y = H - h;
  const place = k => rect(x + (k % n) * (l + ECART_CASE), y + Math.floor(k / n) * (BOUTON + ECART_CASE), l, BOUTON);
  barre.forEach((c, k) => { cases[c.nom] = place(k); });
  places.barre = rect(x, y, total, h); places.cases = cases;
  if (portrait && carnetPage) places.carnetPage = place(m - 1);
  delete places.lame;
  if (cases.lame) places.lame = cases.lame;
  const c = places.carnet;
  if (!portrait) {
    const bas = BOUTON + ECART, f = places.feuille;
    disque = { cx: L / 2, cy: (H - bas) / 2, rayon: (H - bas) / 2 };
    places.feuille = rect(x0, H - bas - f.h, x1 - x0, f.h);
    places.puces = rect(x0, places.feuille.y - PUCE_TOUCHER - ECART, x1 - x0, PUCE_TOUCHER);
    const lc = Math.min(c.l, x1 - x0);
    places.carnet = rect(Math.min(x1 - lc, Math.max(x0, Math.round(L / 2 - lc / 2))), H - bas - c.h, lc, c.h);
    const hq = Math.max(places.feuille.h, hauteurQuestion(e)), la = 2 * Math.min(Math.floor(L / 2) - x0, x1 - Math.ceil(L / 2));
    places.question = rect(x0, H - bas - hq, x1 - x0, hq);
    places.aide = rect(Math.round((L - la) / 2), places.carnet.y, la, places.carnet.h);   // la consigne et [Annuler] sur une ligne, centrés sur le disque
    if (u1) places.legende = legendeU1(places, L, H, BOUTON, e);
    return { disque, marges: { ...marges, bas } };
  }
  const bas = disque.cy + disque.rayon, b = Math.min(BOUTON, Math.floor(L / 6)), rang = k => rect(k < 0 ? L + k * b : k * b, bas, b, b);
  places.lentille = rang(0); places.moins = rang(-4); places.plus = rang(-3); places.pause = rang(-2); places.vitesse = rang(-1);
  places.temps = rect(L - 2 * b, bas, 2 * b, b);
  if (j2) places.pouls = rang(1);
  places.feuille = rect(0, bas + b, L, Math.max(0, y - ECART_CASE - bas - b));
  places.puces = rect(0, bas - PUCE_TOUCHER - ECART, L, PUCE_TOUCHER);
  places.question = places.feuille;
  places.carnet = rect(c.x, y - ECART - c.h, c.l, c.h);
  places.aide = places.carnet;
  return { disque, marges };
}

// (décision 270 d) Au téléphone debout, [Hâter] est en haut de la bande vide sous la carte, là où une fiche s'ouvre ; une bande trop basse n'en a pas la place, et la ligne du Trésor garde le compte.
const HATER_BANDE = Object.freeze({ l: 420, h: 52 });

/**
 * La place de chaque chose pour un écran de `largeur × hauteur` px CSS (§ 5.1) : `{ largeur, hauteur, portrait, disque:
 * { cx, cy, rayon }, marges, places }`. `marges` : celles que la caméra laisse à l'interface (redimensionner), pour que la
 * boîte remplisse le disque au palier × 1. `places` : addition, alterne (Cœur repu et Délié), tresor (trésor, jetons,
 * décompte), objectif, lentille, temps (et ses moitiés pause et vitesse), plus, moins, feuille, puces (la rangée, au-dessus
 * de la feuille), carnet (la ligne au bas du disque), chacune `{ x, y, l, h }`.
 * Paysage : le disque occupe toute la hauteur, le bandeau tient sur deux étages de 40 px de chaque côté du disque, les
 * boutons aux coins du bas. Portrait : le bandeau passe au-dessus du disque, les boutons au-dessous, la feuille en bas.
 * (décision 197 e) le disque du portrait a toute la largeur si ce qui est dessous y tient, moins sinon (disquePortrait).
 * (S1-2c1, décision 161 i) `barre` : les places de la barre d'ordres du lieu (casesBarre d'ordres.js), ouvertes ou réservées ; `places` a
 * alors `barre`, `cases` ({ nom: rect }), `aide` (la ligne d'aide, à la hauteur de celle du carnet) et `question` (ses trois choix entiers) ; `carnetPage` : au portrait, le bouton
 * [Carnet] de l'acte II prend une place au bout de la barre. Sans `barre`, rien ne change.
 */
export function disposition(largeur, hauteur, { j2 = false, u1 = false, portraitU1 = false, barre = null, carnetPage = false } = {}) {
  const L = Number.isFinite(largeur) && largeur > 0 ? largeur : 0, H = Number.isFinite(hauteur) && hauteur > 0 ? hauteur : 0;
  const portrait = H > L;
  // (lot U1a, U1-1 ; décision 125 e) l'échelle de l'écran : 1 à 823 × 707 et en portrait, 1,35 à 1400 × 966 ; chaque taille
  // de la mise en page la suit (les étages, les boutons, les largeurs du bandeau, la feuille, la ligne du carnet)
  const e = echelleEcran(L, H), tailles = taillesEcran(e);
  const BOUTON = tailles.bouton, ETAGE = aEchelle(ETAGE_BASE, e), LARGEUR_ADDITION = aEchelle(ADDITION_BASE, e), LARGEUR_ETAGE = aEchelle(ETAGE_LARGEUR_BASE, e);
  const HAUTEUR_FEUILLE = aEchelle(FEUILLE_BASE, e), LIGNE_CARNET = aEchelle(CARNET_BASE, e);
  let disque, places, marges;
  if (!portrait) {
    disque = { cx: L / 2, cy: H / 2, rayon: H / 2 };
    // (J2) la Lame prend la place à gauche de Temps : la feuille s'arrête avant elle ; Pouls monte au-dessus de Lentille
    const feuille = rect(BOUTON + ECART, H - HAUTEUR_FEUILLE, L - (j2 ? 4 : 3) * BOUTON - 2 * ECART, HAUTEUR_FEUILLE), lc = Math.round(1.6 * disque.rayon);
    places = {
      addition: rect(0, 0, LARGEUR_ADDITION, ETAGE), alterne: rect(0, ETAGE, LARGEUR_ETAGE, ETAGE),
      tresor: rect(L - LARGEUR_ADDITION, 0, LARGEUR_ADDITION, ETAGE), objectif: rect(L - LARGEUR_ETAGE, ETAGE, LARGEUR_ETAGE, ETAGE),
      lentille: rect(0, H - BOUTON, BOUTON, BOUTON), temps: rect(L - 2 * BOUTON, H - BOUTON, 2 * BOUTON, BOUTON),
      pause: rect(L - 2 * BOUTON, H - BOUTON, BOUTON, BOUTON), vitesse: rect(L - BOUTON, H - BOUTON, BOUTON, BOUTON),
      moins: rect(L - 2 * BOUTON, H - 2 * BOUTON, BOUTON, BOUTON), plus: rect(L - BOUTON, H - 2 * BOUTON, BOUTON, BOUTON),
      feuille, puces: rect(feuille.x, feuille.y - PUCE_TOUCHER - ECART, feuille.l, PUCE_TOUCHER),
      carnet: rect(Math.round(disque.cx - lc / 2), H - LIGNE_CARNET - ECART, lc, LIGNE_CARNET),
    };
    if (j2) { places.pouls = rect(0, H - 2 * BOUTON, BOUTON, BOUTON); places.lame = rect(L - 3 * BOUTON, H - BOUTON, BOUTON, BOUTON); }
    if (u1) { panneauxU1(places, L, e, j2); places.carnet = carnetU1(disque, H, BOUTON, e); places.legende = legendeU1(places, L, H, BOUTON, e); }
    else if (j2) menaceA(places, e);
    marges = { haut: 0, bas: 0, gauche: 0, droite: 0 };
  } else {
    // (lot I5-carmin-b, décision 145 h, D8 d'I5-carmin) les panneaux Objectif et Menace d'U1 en portrait (Carmin : reglesPage
    // de page.js, portraitU1) : côte à côte sous les trois étages (le troisième porte les puces et les icônes des nutriments,
    // décision 82 h), à la hauteur du panneau Objectif du paysage ; le disque descend d'autant, la feuille garde le reste
    // ; l'écart au-dessus et au-dessous des panneaux est la moitié de celui du paysage (4 px à e = 1), pour que la feuille
    // garde 160 px à 369 × 905 (152 avec l'écart entier). Sans condition sur j2 : hud.disposer (sans j2) place Lentille, −,
    // + et le temps sous le même disque qu'ecran-j2.js (essai (7 b) ; forme d'abord écrite : « j2 && u1 && portraitU1 »)
    const panneauxP = u1 && portraitU1, hp = aEchelle(OBJECTIF_U1.hauteur, e), ep = aEchelle(ECART_U1 / 2, e), yp = 3 * ETAGE + ep;
    // (J2, contre-épreuve du lot C2, c2-7) la ligne du carnet du portrait prend toute la largeur et quatre lignes : les
    // lignes de l'acte I vont jusqu'à 131 caractères, que 295 px sur deux lignes coupaient
    const haut = panneauxP ? yp + hp + ep : 2 * ETAGE, sous = barre !== null && barre.length > 0 ? BOUTON + ECART_CASE + hauteurBarre(rangsPortrait(L, barre.length + (carnetPage ? 1 : 0)), BOUTON) : 2 * BOUTON;
    const d = disquePortrait(L, H - haut - sous), bas = haut + d, lc = j2 ? L - 2 * ECART : Math.round(0.8 * L), hc = j2 ? LIGNE_CARNET_PORTRAIT : LIGNE_CARNET;
    disque = { cx: L / 2, cy: haut + d / 2, rayon: d / 2 };
    // (J2, § 5.7) la feuille tient dans ce qui reste sous les deux rangées de boutons (344 px à 369 × 905)
    const feuille = j2 ? rect(0, bas + 2 * BOUTON, L, Math.max(0, H - bas - 2 * BOUTON)) : rect(0, H - HAUTEUR_FEUILLE, L, HAUTEUR_FEUILLE);
    places = {
      addition: rect(0, 0, LARGEUR_ETAGE, ETAGE), tresor: rect(L - LARGEUR_ETAGE, 0, LARGEUR_ETAGE, ETAGE),
      alterne: rect(0, ETAGE, LARGEUR_ETAGE, ETAGE), objectif: rect(L - LARGEUR_ETAGE, ETAGE, LARGEUR_ETAGE, ETAGE),
      lentille: rect(0, bas, BOUTON, BOUTON), moins: rect(L - 2 * BOUTON, bas, BOUTON, BOUTON), plus: rect(L - BOUTON, bas, BOUTON, BOUTON),
      temps: rect(L - 2 * BOUTON, bas + BOUTON, 2 * BOUTON, BOUTON), pause: rect(L - 2 * BOUTON, bas + BOUTON, BOUTON, BOUTON),
      vitesse: rect(L - BOUTON, bas + BOUTON, BOUTON, BOUTON),
      feuille, puces: rect(0, feuille.y - PUCE_TOUCHER - ECART, L, PUCE_TOUCHER),
      carnet: rect(Math.round(disque.cx - lc / 2), bas - hc - ECART, lc, hc),
    };
    if (j2) {
      places.pouls = rect(BOUTON, bas, BOUTON, BOUTON); places.lame = rect(2 * BOUTON, bas, BOUTON, BOUTON);
      places.puces = rect(0, bas + BOUTON + (BOUTON - PUCE_TOUCHER) / 2, L - 2 * BOUTON - ECART, PUCE_TOUCHER);   // à gauche de Temps
      menaceA(places, e);
    }
    if (panneauxP) {
      // le marqueur de menace de l'étage 2 reste la place que les puces des nutriments suivent (acte2Dans : menaceEtage)
      const m = Math.round(OBJECTIF_U1.marge + (e - 1) * 80 / 7), lo = Math.floor((L - 2 * m - aEchelle(ECART_U1, e)) / 2);
      places.menaceEtage = places.menace;
      places.objectif = rect(m, yp, lo, hp);
      places.menace = rect(L - m - lo, yp, lo, hp);
    }
    marges = { haut, bas: H - bas, gauche: 0, droite: 0 };
  }
  if (barre !== null && barre.length > 0) ({ disque, marges } = barreAuBas({ L, H, portrait, e, BOUTON, disque, marges, places, barre, u1, j2, carnetPage }));
  if (portrait && places.feuille.h >= HATER_BANDE.h + 8) { const l = Math.min(L - 2 * ECART, HATER_BANDE.l); places.hater = rect(Math.round((L - l) / 2), places.feuille.y + Math.min(ECART, places.feuille.h - HATER_BANDE.h), l, HATER_BANDE.h); }
  // panneaux : les panneaux Objectif et Menace d'U1 (le paysage sous u1 ; le portrait avec portraitU1)
  return { largeur: L, hauteur: H, portrait, u1: u1 && !portrait, panneaux: u1 && (!portrait || portraitU1), serre: u1 && !portrait && H < COUCHE, e, tailles, disque, marges, places };
}

// ---------------------------------------------------------------- le bandeau

// Les textes du bandeau, gardés par ce qu'ils affichent (garde.js : un redessin n'alloue rien) : l'addition par ses
// quatre termes arrondis, l'attente du premier pouls et le décompte du verrou par leurs secondes (écrits d'avance), le
// temps restant de l'objectif par ses secondes (écrit d'avance jusqu'à 20 minutes), le reste par ses entiers.
const ADDITION = memoire((r, e, p, x) => addition({ revenu: r, entretien: e, pertes: p, echanges: x }));
const ATTENTE = tableEntiers(k => attentePouls(59 - 10 * k), 6);
const DELIE = memoire((n, x) => delie(n, x)), DELIE_PORTRAIT = memoire((n, x) => deliePortrait(n, x));
// (décision 194 a) `sens` : ce que fait le Trésor (SENS_TRESOR de textes/gain.js), 0 : ne rien en dire (249 c, 2 : au portrait aussi, avec son nom)
const TRESOR = memoire((t, plafond, sens) => ligneTresor(tresor(t, plafond), sens, true));
const DECOMPTE = tableEntiers(k => decompteVerrou(10 * k), 6), ANNONCE = decompteVerrou(60);
// (décision 266 d) [Hâter], par ce qu'il montre : des secondes et des S entiers
const COMPTE_HATE = memoire(compteHater), PRIX_HATE = memoire(prixHater), DIT_HATE = memoire(etiquetteHater);
// (décision 160 f) le même quand ce jeton porte déjà un Appel ([Remplacer]) : il ne se libère pas, il se pose
const DECOMPTE_POSE = tableEntiers(k => decomptePose(10 * k), 6), ANNONCE_POSE = decomptePose(60);
const OBJECTIF = memoire((progres, cible) => objectifAbrege({ progres, cible, resteTics: 0 })[0]);
const RESTE_OBJECTIF = tableEntiers(sec => objectifAbrege({ resteTics: 10 * sec })[1], 1200);
// (J2) le décompte seul des lieux 2 à 4 (§ 4.3 à § 4.5), écrit d'avance jusqu'à 20 minutes
const DECOMPTE_OBJECTIF = tableEntiers(sec => duree(10 * sec), 1200);
const OBJECTIF_ACTE2 = memoire((type, progres) => objectifAbregeActe2(type, progres));
// (lot U1a, U1-2) les textes du panneau Objectif, gardés de même
const ETAPE_PRELEVEMENTS = tableEntiers(k => etapePrelevements(k, PRELEVEMENTS_DETOUR), PRELEVEMENTS_DETOUR + 1);
const TEMPS_RESTANT = tableEntiers(sec => tempsRestant(10 * sec), 1200);
const RESTE_RELIE = tableEntiers(sec => resteRelie(10 * sec), 1200), RELIE_LE = tableEntiers(sec => relieLe(10 * sec), 1200);
const BUT_FLOCONS = memoire(n => objectifPanneau(n).but), CONDITION_FLOCONS = objectifPanneau(3).condition;
const ETAPE_FLOCONS = memoire((p, n) => etapeFlocons(p, n));
// (lot U1b, U1-5) les textes du panneau Économie, gardés de même
const SURPLUS = memoire((n, k) => surplusPouls(n, NUTRIMENTS[k]));
// (lot U1e, décision 138 c) l'addition du panneau Économie, ses quatre termes nommés sur deux lignes
const ADDITION_NOMMEE = memoire((r, e, p, x) => additionNommee({ revenu: r, entretien: e, pertes: p, echanges: x }));
// (249 c, 4) à l'acte I, le quatrième terme en mots ; `souche` : la seule rivale du lieu, 0 sinon
const ADDITION_DITE = memoire((r, e, p, q) => { const souche = q & 7; return additionNommee({ revenu: r, entretien: e, pertes: p, mot: termeEchanges((q - souche) / 8, souche) }); });   // q : huit fois le terme, plus la souche
// (sprint S1, lot S1-1d, § 3.3 point 4) un trésor au-dessus du plafond de base : le Lobe gras porte le reste
const TRESOR_NOMME = memoire((t, plafond, sens) => (sens === 0 ? tresorNomme(t, plafond) : ligneTresor(tresor(t, plafond), sens)) + (t > plafond ? LOBE_EN_PLUS : ''));
const STOCK_P = tableEntiers(n => stockP(n), 2000), POURRIS_P = tableEntiers(n => pourrisP(n), 500), ADDITION_PORTRAIT = memoire((r, d) => additionPortrait(r, d));
// la ligne du trésor plein, par ses gestes ouverts (bit 0 : Poussée, bit 1 : Exprimer, bit 2 : Déplacer le cœur) ; null sans geste
/** Déplacer un de tes cœurs coûte-t-il du S ? Affamé (3 pouls, FAIM_AFFAME d'observer.js, qui lit ce fichier-ci), ses pas sont gratuits. */
const PAS_GRATUIT = 3, deplacerCoute = C => { for (let h = 0; h < CO_LIGNES; h++) if (C[h * CO_LARGEUR + CO_X] >= 0 && C[h * CO_LARGEUR + CO_FAIM] < PAS_GRATUIT) return true; return false; };
const PLEIN = tableEntiers(g => { const l = GESTES_TRESOR.filter((x, k) => (g >> k) & 1); return l.length ? tresorPlein(l) : null; }, 8);
const APPELS = tableEntiers(n => appelsLibres(n), 8);
const DELIE_ETAT = memoire((n, x) => delieEtat(n, x));
const TRAVAUX_BANDEAU = new WeakMap();   // pour chaque bandeau : les jetons vus, la paire de lignes de l'objectif
function travailBandeau(b) {
  let t = TRAVAUX_BANDEAU.get(b);
  if (t === undefined) {
    t = { jetons: { libres: 0, pris: 0, verrouilles: 0, prochainLibre: -1, attentes: [] }, paire: ['', ''],
      panneau: { titre: MOT_OBJECTIF, but: '', condition: '', conseil: '', etape: '', temps: '', issue: '', pastilles: { faites: 0, total: 0 }, progres: 0, retenu: false },
      economie: { surplus: '', ton: 'attente', addition: '', tresor: null, jauge: 0, appels: '', puces: { delie: null }, stockP: null, pourri: null, plein: null, nutriments: false } };
    TRAVAUX_BANDEAU.set(b, t);
  }
  return t;
}

/**
 * Le bandeau d'une trame à l'instant `temps` (secondes d'affichage) : `{ addition, alterne, tresor, jetons, decompte,
 * objectif }`. addition : celle du dernier pouls (raccourcie en portrait) ; alterne : la ligne d'un bras coupé
 * (null sans lui ; 249 c, 5 : « Cœur repu » n'y alterne plus) ; tresor : « 60 / 60 S » (le premier cœur ; null sans
 * cœur) ; jetons : 'libre', 'pris' puis 'verrou' pour chaque jeton (épingles pleines, creuses, barrées) ; decompte : celui
 * du verrou le plus proche (null sans verrou) ; objectif : ses deux lignes (null sans objectif). `sortie` : le bandeau
 * écrit, repris d'un appel à l'autre (ses listes aussi ; un objet neuf par défaut).
 */
export function bandeau(vue, temps, { portrait = false, j2 = false, nutriment = 0, disposition: d = null } = {}, sortie = { addition: '', alterne: null, tresor: null, jetons: [], decompte: null, attente: -1, objectif: null, panneau: null, economie: null }) {
  bandeauDans(vue, portrait, sortie);
  const places = d !== null ? d.places : disposition(portrait ? 369 : 823, portrait ? 905 : 707, { j2 }).places;
  acte2Dans(vue, nutriment | 0, portrait, places, sortie);
  if (j2) immobilisesDans(vue, sortie);
  return sortie;
}

// ---------------------------------------------------------------- le bandeau à K ≥ 2 (cahier du jalon 3, partie 5 § 2.1 ; J3-86)

// Les textes des puces (une table par place de puce) et des jauges (une par nutriment), gardés par ce qu'ils affichent.
const PUCES_NUTRIMENT = [0, 1].map(() => memoire((k, surplus) => puceNutriment(NUTRIMENTS[k], surplus)));
const JAUGES = [0, 1, 2].map(k => memoire(t => texteJauge(t, NUTRIMENTS[k])));
/** Les icônes chiffrées `{ repus, delies }` ; leur place est une propriété non énumérable (elle se lit, sans compter
 * dans l'égalité profonde des chiffres). */
function iconesChiffrees() {
  const I = { repus: 0, delies: 0 };
  Object.defineProperty(I, 'place', { value: rect(0, 0, 0, 0), enumerable: false, writable: false });
  return I;
}

/** La largeur de la place des icônes chiffrées en portrait (px) : deux icônes de 14 px et leurs chiffres. */
export const LARGEUR_ICONES = 72;
/** (Décision 82 h du J3) La largeur des icônes chiffrées sous le marqueur de menace, au portrait du J2 à K = 2 (px) : 64,
 * la mesure à 0 px² sur le disque (72 px en couvrent 2 ; docs/v2/j3/lot-i1.md, tableau des candidats). */
export const LARGEUR_ICONES_MENACE = 64;
/** (Sprint S1, lot S1-1d) Où commence la ligne du P stocké du portrait (px) : après les icônes et 8 px. */
const LARGEUR_PUCE_P = LARGEUR_ICONES_MENACE + 8;

/**
 * Le bandeau à K ≥ 2 (§ 2.1 ; K lu par nutrimentsEnJeu) : l'addition de l'étage 1 devient celle du nutriment choisi
 * `nutriment` (S, 0, s'il n'est pas en jeu), le texte du trésor et l'alternance « Cœur repu » / Délié s'effacent, et
 * `b.acte2` porte `{ K, nutriment, puces: [{ k, lettre, texte, ton, place }], jauges: [{ k, lettre, tresor, plafond, part,
 * texte }], icones: { repus, delies, place } }` : une puce par autre nutriment (le surplus du dernier pouls arrondi, au
 * ton de son signe : 'hausse', 'baisse', 'neutre') ; une jauge par nutriment, celle du premier cœur (le trésor du bandeau
 * du J2), remplie à trésor sur plafond ; les icônes chiffrées : les cœurs repus dans le nutriment choisi (bit repu_k du
 * champ 11, sur tout cœur) et les corps déliés du champ 13 (delieN). Places (`places` : celles de la disposition) :
 * paysage, les puces à l'étage 1 après l'addition, les icônes à la place de l'alternance ; portrait, les puces à l'étage
 * 2 de gauche (la place de l'alternance), puis les icônes ; portrait du J2 (places.menace) à K = 2 (décision 82 h du
 * J3), la puce à l'étage 2 (la place de l'alternance, x 90) et les icônes, de LARGEUR_ICONES_MENACE px, sous le marqueur
 * de menace ; à K = 3, les icônes à la place de l'alternance et les puces au rang sous le marqueur de menace (D1 de la
 * contre-épreuve du lot I1 ; tranché à I6, J3-93). À K = 1, `b.acte2`
 * vaut null et le bandeau du J2 reste.
 * Les objets et les listes de `b.acte2` sont repris d'un appel à l'autre.
 */
function acte2Dans(vue, nutriment, portrait, places, b) {
  const K = nutrimentsEnJeu(vue);
  if (b.economie != null) b.economie.nutriments = K > 1;
  if (K < 2) { b.acte2 = null; return b; }
  const a = b.acte2Gardes ?? (b.acte2Gardes = {
    K: 2, nutriment: 0, puces: [], jauges: [], icones: iconesChiffrees(), stock: null,
    stockGarde: { texte: '', pourri: null, place: rect(0, 0, 0, 0) },
    reservePuces: [0, 1].map(() => ({ k: 0, lettre: '', texte: '', ton: '', place: rect(0, 0, PUCE_TOUCHER, ETAGE) })),
    reserveJauges: [0, 1, 2].map(k => ({ k, lettre: NUTRIMENTS[k], tresor: 0, plafond: 0, part: 0, texte: '' })),
  });
  const choisi = nutriment >= 0 && nutriment < K ? nutriment : 0, B = vue.bilan, C = vue.coeurs, o = BI_LARGEUR * choisi;
  a.K = K; a.nutriment = choisi;
  // l'addition du nutriment choisi (l'attente du premier pouls, comme au J2, quand ses termes sont tous nuls)
  const r = rnd(B[o + BI_REVENU]) | 0, e = rnd(B[o + BI_ENTRETIEN]) | 0, p = rnd(B[o + BI_PERTES]) | 0, x = rnd(B[o + BI_ECHANGES]) | 0;
  b.addition = vue.tic < 59 && B[o + BI_REVENU] === 0 && B[o + BI_ENTRETIEN] === 0 && B[o + BI_PERTES] === 0 && B[o + BI_ECHANGES] === 0
    ? ATTENTE(Math.ceil(Math.max(0, 59 - vue.tic) / 10) | 0) : portrait ? ADDITION_PORTRAIT(r, (e + p + x) | 0) : ADDITION(r, e, p, x);
  b.tresor = null; b.alterne = null;
  // (lot S1-1d, § 3.3 point 4) le panneau Économie sert aussi à K ≥ 2 : son surplus et ses quatre termes sont ceux du nutriment choisi
  if (choisi > 0 && b.economie != null && b.economie.ton !== 'attente') {
    const somme = (r + e + p + x) | 0;
    b.economie.surplus = SURPLUS(somme, choisi); b.economie.ton = somme > 0 ? 'gain' : somme < 0 ? 'perte' : 'neutre'; b.economie.addition = ADDITION_NOMMEE(r, e, p, x);
  }
  // les puces des autres nutriments, et leurs places. (Contre-épreuve du lot I1, D1) Dans la disposition du J2, le
  // marqueur de menace prend l'étage 2 de gauche (0 à 90 px) et l'objectif 189 à 369 px : il n'y reste que 99 px, pour une
  // puce et les icônes (128 px). Au portrait du J2, les icônes prennent donc la place de l'alternance, comme au paysage, et
  // les puces passent au rang sous l'étage 2, sous le marqueur de menace, de gauche à droite (Choix, au directeur :
  // docs/v2/j3/lot-i1.md, corrections après contre-épreuve). (Décision 82 h du J3) À K = 2, la forme la plus proche du
  // § 2.1, mesurée sans chevauchement et à 0 px² sur le disque : la puce à l'étage 2 (la place de l'alternance), les
  // icônes de 64 px sous le marqueur de menace. K = 3 reste tel que livré, tranché à I6.
  const A = places.addition, L = places.alterne, E = places.economie ?? null, M = places.menaceEtage ?? places.menace ?? null, sousMenace = portrait && M !== null;
  const iconesSousMenace = sousMenace && K === 2;
  let n = 0;
  for (let k = 0; k < K; k++) {
    if (k === choisi) continue;
    const q = a.reservePuces[n], surplus = B[BI_LARGEUR * k + BI_SURPLUS];
    q.k = k; q.lettre = NUTRIMENTS[k]; q.texte = PUCES_NUTRIMENT[n](k, rnd(surplus) | 0); q.ton = tonSurplus(surplus);
    // (lot S1-1d, § 3.5) sous la grammaire d'U1 en paysage, la rangée des puces est la dernière du panneau Économie, contre son bord
    // droit : toute puce reste dans la fenêtre (avant, à droite de l'addition : x 1 396 à 1 444 pour 1 400)
    if (E !== null && !portrait) { q.place.x = E.x + E.l - 12 - (K - 1 - n) * (PUCE_TOUCHER + ECART) + ECART; q.place.y = E.y + E.h - ETAGE; a.puces[n++] = q; continue; }
    q.place.x = iconesSousMenace ? L.x : sousMenace ? M.x + n * (PUCE_TOUCHER + ECART) : portrait ? L.x + n * (PUCE_TOUCHER + ECART) : A.x + A.l + ECART + n * (PUCE_TOUCHER + ECART);
    q.place.y = iconesSousMenace ? L.y : sousMenace ? M.y + M.h : portrait ? L.y : A.y;
    a.puces[n++] = q;
  }
  tronquer(a.puces, n);
  // les jauges du premier cœur
  let premier = -1, repus = 0;
  for (let h = 0; h < CO_LIGNES; h++) {
    if (C[h * CO_LARGEUR + CO_X] < 0) continue;
    if (premier < 0) premier = h;
    repus += coeurRepu(vue, h, choisi) ? 1 : 0;
  }
  for (let k = 0; k < K; k++) {
    const j = a.reserveJauges[k], t = premier < 0 ? 0 : C[premier * CO_LARGEUR + CO_TRESOR + k], pl = premier < 0 ? 0 : C[premier * CO_LARGEUR + CO_PLAFOND + k];
    j.tresor = t; j.plafond = pl; j.part = pl > 0 ? Math.min(1, Math.max(0, t / pl)) : 0; j.texte = JAUGES[k](Math.round(t) | 0);
    a.jauges[k] = j;
  }
  // (sprint S1, lot S1-1d, S1-06) au portrait des panneaux d'U1, le P stocké et la perte du pouls sur le troisième étage, à droite des
  // icônes (le panneau Économie du paysage les dit déjà) ; la jauge « 0 P », le trésor, s'y tait : une seule grandeur de P
  const eco = b.economie ?? null;
  a.stock = null;
  if (portrait && K === 2 && places.menaceEtage != null && eco !== null && eco.stockP !== null) {
    const s = a.stockGarde, G = places.addition, x0 = LARGEUR_PUCE_P;
    s.texte = eco.stockP; s.pourri = eco.pourri; s.place.x = x0; s.place.y = 2 * G.h; s.place.l = places.tresor.x + places.tresor.l - x0 - ECART; s.place.h = G.h;
    a.stock = s;
  }
  tronquer(a.jauges, premier < 0 ? 0 : a.stock !== null ? 1 : K);
  const I = a.icones;
  I.repus = repus; I.delies = deliesDits(vue);
  if (portrait && !sousMenace) { I.place.x = L.x + n * (PUCE_TOUCHER + ECART); I.place.y = L.y; I.place.l = LARGEUR_ICONES; I.place.h = ETAGE; }
  else if (iconesSousMenace) { I.place.x = M.x; I.place.y = M.y + M.h; I.place.l = LARGEUR_ICONES_MENACE; I.place.h = ETAGE; }
  else { I.place.x = L.x; I.place.y = L.y; I.place.l = L.l; I.place.h = L.h; }
  b.acte2 = a;
  return b;
}

/**
 * (J2, § 5.1) Les jetons immobilisés du champ 35 (état 2 : Morsure, coupe étrangère, Poussée), ajoutés au bandeau : un
 * jeton 'immobilise' de plus par jeton, `immobilises` ([{ cause, fin }], dans l'ordre des jetons) et
 * `decompteImmobilise`, le décompte du premier qui revient (null sans jeton immobilisé).
 */
function immobilisesDans(vue, b) {
  const T = vue.epinglesJetons, liste = Array.isArray(b.immobilises) ? b.immobilises : (b.immobilises = []);
  let n = 0, fin = Infinity;
  for (let r = 0; r < JJ_LIGNES; r++) {
    const o = (JJ_PREMIERE + r) * EJ_LARGEUR;
    if (T[o] !== 2) continue;
    const l = liste[n] ?? (liste[n] = { cause: 'aucune', fin: -1 });
    l.cause = CAUSES[T[o + 2]] ?? CAUSES[0]; l.fin = T[o + 1]; n++;
    b.jetons.push('immobilise');
    if (T[o + 1] >= 0 && T[o + 1] < fin) fin = T[o + 1];
  }
  liste.length = n;
  b.decompteImmobilise = n === 0 ? null : fin === Infinity ? null : decompteImmobilise(fin - vue.tic);
  return b;
}

/**
 * (J2, § 5.1) Le marqueur de menace, sans lentille : `{ genre, texte }` ou null. Pendant une annonce, « Scalpel · 0:40 »
 * (le prélèvement), « Lampe · 2:10 » (annoncée) ou « Lampe · 0:50 » (allumée, jusqu'à sa fin) ; sinon, à La lampe,
 * « Vigilance 6/6 » en permanence (Vigilance au champ 26 non nulle).
 */
export function marqueurMenace(vue, datees = AUCUNE) {
  // (lot V1, décision 148 b) un cœur d'une rivale à la merci du joueur (champ 28 : org, cœur, fin, attaquant ; une ligne de
  // comptage s'écrit VIDE) passe avant toute menace : elle ne dure que 18 s et demande un choix
  const merci = merciDuJoueur(vue);
  if (merci !== null) return merci;
  const o = observateurDe(vue, travailMenace);
  for (let k = 0; k < o.n; k++) {
    const a = o.annonces[k];
    if (a.etat === 2) continue;
    // (lot U1a, U1-4) le temps qui reste, lu par la même fonction que la toile (resteMenace) ; le panneau Menace porte un
    // mot d'en-tête, un titre et une ligne (audit D3), le marqueur d'avant garde son texte (portrait, acte II)
    const reste = resteMenace(a, vue.tic);
    if (a.genre === GENRES_ANNONCE.prelevement)
      return { genre: 'scalpel', texte: menaceScalpel(reste), mot: `${SIGNE_SCALPEL} ${MOT_MENACE}`, titre: titreScalpel(reste), ligne: LIGNE_SCALPEL, reste };
    if (a.genre === GENRES_ANNONCE.lampe) {
      // (lot I5-carmin-b, décision 145 h, D6 d'I5-carmin) la Lampe ne prend jamais le panneau tant qu'un raid est annoncé ou
      // en cours (l'épingle de genre 10 d'une rivale, plus bas)
      if (raidAnnonce(vue)) continue;
      // (décision 230 g) sans cellule visée, c'est la lampe à deux octants (observateur.js, laborantin) : elle ne brûle rien
      const allumee = a.etat === 1, octants = a.cellules[0] < 0 && a.cx >= 0;
      return { genre: 'lampe', texte: menaceLampe(reste), mot: MOT_MENACE, titre: allumee ? titreLampeAllumee(reste) : titreLampe(reste),
        ligne: octants ? (allumee ? LIGNE_LAMPE_OCTANTS_ALLUMEE : LIGNE_LAMPE_OCTANTS) : allumee ? LIGNE_LAMPE_ALLUMEE : LIGNE_LAMPE, reste };
    }
  }
  // (lot U1e, décision 138 a) une menace datée du lieu (ecranDuLieu de src/jeu/page.js : les scalpels du Détour), avant le
  // tic de son annonce : l'heure où elle est possible, ce qu'elle cherche et la parade ; à son annonce, la trame prend le
  // relais (la boucle ci-dessus) ; une annonce sans cible (rien à viser) laisse passer à la suivante
  for (let k = 0; k < datees.length; k++) {
    const a = datees[k];
    if (a.genre !== 'scalpel' || !(vue.tic < a.annonce)) continue;
    // (sprint S1, lot S1-1d, § 2.11, voie a de 13 bis : la cible se choisit à l'annonce, et sans cible il n'y a pas de coup)
    // l'heure où il est possible, arrondie à la seconde, sans décompte. Avant : « Scalpel dans 5:59 » dès le tic 0
    const t = titreScalpelPossible(Math.round(a.effet / 10) * 10);
    return { genre: 'scalpel', texte: t, mot: `${SIGNE_SCALPEL} ${MOT_MENACE}`, titre: t, ligne: LIGNE_SCALPEL_PREVU, reste: 0, prevue: true, court: scalpelCourt(Math.round(a.effet / 10) * 10) };
  }
  // (lot I4, § 5.1 de la partie 5) le raid d'une rivale (épingle de genre 10, champ 24) : « Raid · 0:18 » jusqu'à son
  // effet, puis « Raid en cours » tant que l'épingle reste ; après le Scalpel, la Lampe et les menaces datées, avant la Vigilance
  const I = epinglesRivales(vue, travailRaid);
  // (fusion d'ui-u1, 129 b) le marqueur du raid porte aussi le mot, le titre et la ligne du panneau Menace d'U1
  // (lot I5-carmin) la ligne de la parade seulement au lieu qui date ses raids (Carmin à la grammaire d'U1) ; ailleurs, ''
  for (let k = 0; k < I.n; k++) if (I.lignes[k].genre === GENRES_INTENTION.raid) return marqueurRaid(menaceRaid(I.lignes[k].decompte), raidDate(datees));
  // (lot I5-carmin, décision 144 c) le raid daté du lieu (ecranDuLieu : raids.desRonde), tant qu'aucun raid n'est annoncé :
  // avant son tic, le temps qui reste (« Carmin : raids dans 6:00 ») ; après, le raid possible ; la ligne dit ce qu'il
  // visera et la parade. Après le Scalpel, la Lampe et l'épingle du raid, avant la Vigilance.
  for (let k = 0; k < datees.length; k++) {
    const a = datees[k];
    if (a.genre !== 'raid') continue;
    const reste = Math.max(0, a.effet - vue.tic), t = reste > 0 ? titreRaidPrevu(a.souche, reste) : titreRaidPossible(a.souche);
    return { genre: 'raid', texte: t, mot: MOT_MENACE, titre: t, ligne: LIGNE_RAID_PREVU, reste, prevue: true };
  }
  // (S1-2d, décision 189) `vigilance`, au champ 26, est celle du départ du lieu : elle dit s'il t'observe ici, pas où il en est ; ses points d'aujourd'hui
  // sont `points`. Forme d'avant : la vigilance du départ, « 8 » jusqu'à la fin de La lampe, même après un relevé à 5 où il n'agit pas
  if (!(o.vigilance > 0)) return null;
  const t = menaceVigilance(o.points);
  return { genre: 'vigilance', texte: t, mot: MOT_MENACE, titre: t, ligne: '', reste: 0, court: vigilanceCourte(o.points) };
}
const travailMenace = {}, travailObjectif = {}, travailRaid = {};
// (lot V1, décision 148 b) la merci la plus proche de sa fin d'un cœur d'une rivale envers le joueur, en panneau Menace (la
// souche lue au champ 23 pour son nom), ou null
function merciDuJoueur(vue) {
  const M = vue.mercisCicatrices;
  if (!M) return null;
  let fin = -1, org = 0;
  for (let r = 0; r < ME_LIGNES_V1; r++) {
    const b = r * MC_LARGEUR_V1;
    if (M[b + ME_ORG] === VIDE || M[b + ME_ATTAQUANT] !== JOUEUR || !(M[b + ME_FIN] > vue.tic)) continue;
    if (fin < 0 || M[b + ME_FIN] < fin) { fin = M[b + ME_FIN]; org = M[b + ME_ORG]; }
  }
  if (fin < 0) return null;
  let souche = 2;
  const S = vue.souches;
  for (let r = 0; S && r < SO_LIGNES_V1; r++) { const b = r * SO_LARGEUR_V1; if (S[b + SO_NUMERO_V1] === org) souche = S[b + SO_SOUCHE_V1]; }
  const reste = fin - vue.tic;
  return { genre: 'merci', texte: menaceMerci(reste), mot: MOT_MERCI, titre: titreMerci(souche, reste), ligne: LIGNE_MERCI, reste, org };
}
/** (Décision 262) Une merci à toi (champ 28) sera-t-elle encore ouverte à la fin datée `fin` du lieu, ou l'est-elle après ? La règle la retient alors (regle.js, finDatee). */
function merciAZero(vue, fin) {
  const M = vue.mercisCicatrices; if (M === undefined || !(fin >= 0)) return false;
  for (let r = 0; r < ME_LIGNES_V1; r++) { const b = r * MC_LARGEUR_V1; if (M[b + ME_ORG] !== VIDE && M[b + ME_ATTAQUANT] === JOUEUR && M[b + ME_FIN] >= fin && M[b + ME_FIN] > vue.tic) return true; }
  return false;
}
// (sprint S1, lot S1-1d, § 3.3 point 9, S1-03) le sort Dévorer qu'une rivale annonce sur un cœur du joueur (`sorts` : ressenti.js,
// qui garde l'acte lu à l'événement sortAnnonce ; la trame n'en porte que l'épingle, champ 24), en panneau Menace, ou null
function menaceSort(vue, sorts, part) {
  for (let k = 0; k < sorts.length; k++) {
    const s = sorts[k], reste = s.tEffet - vue.tic;
    if (!(reste > 0)) continue;
    const t = titreSort(s.souche, reste);
    return { genre: 'sort', texte: t, mot: MOT_MENACE, titre: t, ligne: part ? LIGNE_SORT_PART : LIGNE_SORT, reste };
  }
  return null;
}
// (lot I5-carmin, 144 c) au lieu qui date ses raids, la ligne du raid annoncé dit la parade (Poussée, Morsure) ; ailleurs ''
function marqueurRaid(tr, parade) { return { genre: 'raid', texte: tr, mot: MOT_MENACE, titre: tr, ligne: parade ? LIGNE_RAID : '', reste: 0 }; }
function raidAnnonce(vue) {
  const I = epinglesRivales(vue, travailRaid);
  // (le test s'écrit à l'envers de marqueurMenace : le motif de la mutation M1 de tools/sondes/mutations-i4.mjs reste
  // unique dans ce fichier, essai 123 (d) de juger-mutation ; forme d'abord écrite, le même test qu'à marqueurMenace)
  for (let k = 0; k < I.n; k++) if (GENRES_INTENTION.raid === I.lignes[k].genre) return true;
  return false;
}
function raidDate(datees) { for (let k = 0; k < datees.length; k++) if (datees[k].genre === 'raid') return true; return false; }

/** (J2, § 5.3, § 6.1) Les boutons de coin neufs : Pouls dès qu'un réglage est ouvert, Lame avec la coupe. */
export function boutonsCoin(notions) {
  const n = Array.isArray(notions) ? notions : [];
  return { pouls: n.includes('cran') || n.includes('curiosite') || n.includes('garde'), lame: n.includes('coupe') };
}

/**
 * (J2, § 5.3) Le panneau Pouls : `{ rangees: [{ parametre, verrou, crans: [{ valeur, texte, courant }] }] }`, une rangée par
 * réglage ouvert (Cran, Curiosité, Garde), chaque cran avec son aperçu chiffré du champ 29 ; le cran en cours marqué ; le
 * verrou de réglage en secondes (null sans verrou). (Sprint S1, lot S1-1d, § 3.3 point 10) `reglages` : les réglages choisis que la
 * trame n'a pas encore pris (controle.etat().reglages, { paramètre: valeur }) : le cran choisi est « en cours » à l'image
 * qui suit le clic, « au prochain pouls » ; puis, sous le verrou, « verrouillé · 24 s ». `etat` d'une rangée : les mêmes
 * mots sur une ligne, pour le portrait (contre-s1-1d.md, D2). `court` d'un cran : ses chiffres sur une ligne, quand le mot du
 * réglage prend la dernière. `fait` d'un cran : ce qu'il fait, sous le verrou aussi ('' : rien à en dire), pour le portrait (245 a). `verrous` : la fin du verrou de chaque réglage, que le contrôle suit (controle.etat().verrous) ; sans
 * lui, la fin la plus lointaine des trois, la seule que la trame porte (contre-s1-1d.md, m2).
 */
export function panneauPouls(vue, notions, reglages = null, verrous = null, tenus = null) {
  const T = vue.tableauBord, n = Array.isArray(notions) ? notions : [], rangees = [];
  const verrouDe = p => { const fin = verrous ? verrous[p] : T[TB_VERROU]; return fin > vue.tic ? verrouille(Math.max(1, Math.ceil((fin - vue.tic) / 10))) : null; };
  const proche = (valeurs, v) => { let k = 0; for (let i = 1; i < valeurs.length; i++) if (Math.abs(valeurs[i] - v) < Math.abs(valeurs[k] - v)) k = i; return k; };
  // le cran tenu : le choix en attente, sinon celui de la trame ; et ce que dit sa troisième ligne
  const tenu = (p, v) => { const x = reglages ? reglages[p] : undefined, k = x === undefined ? -1 : RANGEES[p].indexOf(x); return k >= 0 ? k : proche(RANGEES[p], v); };
  const enAttente = p => !!reglages && reglages[p] !== undefined;
  const mot = p => (tenus?.[p] !== undefined ? REGLAGE_TENU : enAttente(p) ? REGLAGE_ATTENDU : verrouDe(p));
  const effetDe = (p, k, c, defaut) => (k !== c ? defaut : mot(p) ?? defaut);
  if (n.includes('cran')) {
    const c = tenu('cran', T[TB_CRAN]), courant = T[TB_APERCU_CRAN + c];
    rangees.push({ parametre: 'cran', verrou: verrouDe('cran'), etat: etatReglage(nomCran(c), mot('cran')), crans: RANGEES.cran.map((valeur, k) => ({ valeur, texte: apercuCran(k, T[TB_APERCU_CRAN + k], courant), nom: nomCran(k), detail: detailCran(T[TB_APERCU_CRAN + k], courant), effet: effetDe('cran', k, c, EFFETS_CRANS[k]), fait: EFFETS_CRANS[k], etat: k === c ? CRAN_EN_COURS : '', courant: k === c })) });
  }
  if (n.includes('curiosite')) {
    const c = tenu('curiosite', T[TB_CURIOSITE]), seul = vue.budget !== undefined && vue.budget[BP_SEUL] > 0;
    rangees.push({ parametre: 'curiosite', verrou: verrouDe('curiosite'), etat: etatReglage(nomCuriosite(c), mot('curiosite')), crans: RANGEES.curiosite.map((valeur, k) => ({ valeur, texte: apercuCuriosite(k, T[TB_APERCU_CURIOSITE + k], T[TB_APERCU_EXPLORATRICES + k]), nom: nomCuriosite(k), detail: detailCuriosite(T[TB_APERCU_CURIOSITE + k], T[TB_APERCU_EXPLORATRICES + k]), court: detailTissu(T[TB_APERCU_CURIOSITE + k]), effet: effetDe('curiosite', k, c, seul ? EFFETS_CURIOSITE[k] : ''), fait: seul ? EFFETS_CURIOSITE[k] : '', etat: k === c ? CRAN_EN_COURS : '', courant: k === c })) });
  }
  if (n.includes('garde')) {
    const c = tenu('garde', T[TB_PHI_COEUR]), poses = tenirsPoses(vue), faitDe = k => (k === 0 && poses > 0 ? PARTAGE_TENIR[poses > 1 ? 1 : 0] : EFFETS_GARDE[k]);   // (décision 259) Forte partage avec tes Tenir
    rangees.push({ parametre: 'garde', verrou: verrouDe('garde'), etat: etatReglage(nomGarde(c), mot('garde')), crans: RANGEES.garde.map((valeur, k) => ({ valeur, texte: apercuGarde(k, T[TB_APERCU_GARDE + k]), nom: nomGarde(k), bref: nomGardeBref(k), detail: detailGarde(T[TB_APERCU_GARDE + k]), effet: effetDe('garde', k, c, faitDe(k)), fait: faitDe(k), etat: k === c ? CRAN_EN_COURS : '', courant: k === c })) });
  }
  return { rangees };
}

/** (décision 92 d) Le dossier des planches A/B des cartes, relatif à la page (assets/pioche/<locus>-<allèle>-A.png et -B.png). */
export const PLANCHES = 'assets/pioche/';
/** (Décision 230 g, lot T3-1) Les cartes dont les planches sont livrées, « locus-allèle » : les autres (les allèles de l'acte II, les greffes : banc B1) s'affichent sans image. Avant, une image cassée. */
const PLANCHES_LIVREES = new Set(['0-1', '0-2', '0-3', '1-1', '1-2', '1-3', '2-1', '2-2', '2-3', '4-1', '4-2']);
const plancheDe = (locus, allele, planche) => (PLANCHES_LIVREES.has(`${locus}-${allele}`)
  ? { a: `${PLANCHES}${locus}-${allele}-A.png`, b: `${PLANCHES}${locus}-${allele}-B.png`, montree: planche === 'B' ? 'B' : 'A', legendes: [...legendesPlanche(locus, allele)] } : null);
// (décision 92 d) Les mesures d'une carte, en px : la marge (.cartePioche : padding 12px), le nom (16 px, sa ligne de 18 et
// sa marge de 8), la ligne de texte (line-height 18px), l'écart entre deux blocs, [Fantôme 10 pouls] (48 px et sa marge de 8)
const CARTE_MARGE = 12, CARTE_NOM = 26, CARTE_LIGNE = 18, CARTE_ECART = 6, CARTE_FANTOME = 8 + 48;
// le nombre de lignes d'un texte dans `l` px (8 px par caractère et 8 de marge : largeurTexte de lentilles.js)
const lignesTexte = (t, l) => Math.ceil((8 * [...String(t ?? '')].length + 8) / Math.max(1, l));
// les chiffres d'arène de la carte (locus, allèle) dans la table `chiffres` (assets/pioche/chiffres.json), écrits ; null sans table
function chiffresCarte(chiffres, locus, allele) {
  const c = chiffres && chiffres[locus] && chiffres[locus][allele];
  if (!c) return null;
  return { entetes: [...CHIFFRES_CARTE.entetes], lignes: CHIFFRES_CARTE.lignes.map(([cle, nom]) => [nom, ...CHIFFRES_CARTE.temps.map(t => (c[t] ? signeEntier(c[t][cle]) : '—'))]) };
}
// (lot I3) les allèles visibles du joueur (champ 23, ligne 0 : SO_ALLELES, 2 bits par locus 0 à 5) ; 0 sans sa ligne
const allelesJoueur = vue => (vue.souches[0] === JOUEUR ? vue.souches[SO_ALLELES] : 0);
// (lot I3, partie 3 § 2.4) le premier allèle visible (locus, allèle) qui exclut la greffe n, ou null ; les greffes
// portées ne sont pas dans la trame (aucune source à l'écran : au directeur), leurs exclusions ne se voient donc pas
function exclusionGreffe(n, alleles) {
  const e = EXCLUSIONS_ECRAN[n];
  if (!e) return null;
  for (const [l, a] of e.alleles) if (((alleles >> (2 * l)) & 3) === a) return [l, a];
  return null;
}
// (lot I3, décision 97 e) le contenu d'une carte de greffe (locus −1, allèle −1, greffe n) : son nom, le revers « Exclue
// avec … » quand un allèle visible l'exclut, ni aperçu ni chiffres d'arène ni fantôme ; ni planche, tant que le banc B1
// n'en livre pas (décision 230 g ; avant : assets/pioche/greffe-<n>-A.png, une image cassée)
function contenuGreffe(n, alleles) {
  const x = exclusionGreffe(n, alleles), nom = NOMS_GREFFES_ECRAN[n] ?? `Greffe ${n}`;
  return {
    nom, greffe: n, exclue: x !== null, revers: x !== null ? exclueAvec(nomCarte(x[0], x[1])) : '', apercu: '', chiffres: null, fantome: false,
    planche: null,
  };
}
// le contenu d'une carte (sans sa place) : nom, revers, aperçu, chiffres, planche, fantôme ; (lot I3) greffe et exclue
function contenuCarte(p, k, planche, chiffres, alleles = 0) {
  const { locus, allele, greffe } = p.cartes[k];
  // (trame-format.js, PI_PASSABLE) une carte de greffe s'écrit locus −1, allèle −1, greffe n ; une carte d'allèle garde son
  // locus, quelle que soit sa troisième colonne
  if (locus < 0 && greffe > 0) return contenuGreffe(greffe, alleles);
  return {
    greffe: 0, exclue: false, nom: nomCarte(locus, allele), revers: reversCarte(locus, allele) ?? '', apercu: apercuCarte(locus, p.apercus[2 * k], p.apercus[2 * k + 1]),
    chiffres: chiffresCarte(chiffres, locus, allele), fantome: LOCUS_FANTOME.includes(locus),
    planche: plancheDe(locus, allele, planche),
  };
}
/**
 * (décision 92 d, § 5.6) La place de la carte ouverte en grand : sous les deux étages du haut, au-dessus de [Prendre], la
 * pleine largeur moins 16 px de chaque côté (8 au portrait).
 */
export function placeCarteGrande(d) {
  const marge = d.portrait ? 8 : 16, y = 2 * ETAGE;
  return { x: marge, y, l: d.largeur - 2 * marge, h: d.hauteur - ZONE_PRENDRE - y };
}

/**
 * (J2, § 5.6) L'écran de la pioche : `{ titre, profil: [6 lignes], cartes: [{ k, nom, revers, apercu, chiffres, planche,
 * vignette, fantome, x, y, l, h }], focus, grande: null | { k, place, cote, carte }, planche, prendre: { texte, actif },
 * fantome: texte, fermer: texte, attente }` ; `etat` : celui du contrôle (focus, defilement, planche A ou B, grande) ;
 * `chiffres` : la table des chiffres d'arène (assets/pioche/chiffres.json), lue par la page (décision 92 d).
 */
export function piocheModele(vue, d, { focus = -1, defilement = 0, planche = 'A', grande = false } = {}, chiffres = null) {
  const p = piocheDe(vue), m = marquesDe(vue), alleles = allelesJoueur(vue);
  const cartes = cartesPioche(d, p.nombre, defilement).map(c => {
    // (décision 93 c du J2) la vignette de la petite carte montre B, l'allèle : en A, les vignettes étaient toutes la même
    // image du sauvage ; la carte en grand garde la bascule A/B (§ 5.6)
    const k = contenuCarte(p, c.k, 'B', chiffres, alleles), t = c.l - 2 * CARTE_MARGE;
    // la vignette de la planche : ce qui reste de la carte sous ses textes, carrée, au plus la largeur du texte
    const reste = c.h - 2 * CARTE_MARGE - CARTE_NOM - CARTE_LIGNE * (lignesTexte(k.revers, t) + lignesTexte(k.apercu, t)) - 2 * CARTE_ECART - (k.fantome ? CARTE_FANTOME : 0);
    return { ...c, ...k, vignette: k.planche === null ? 0 : Math.max(0, Math.floor(Math.min(t, reste))) };
  });
  let g = null;
  if (grande && focus >= 0 && focus < p.nombre) {
    const place = placeCarteGrande(d), carte = contenuCarte(p, focus, planche, chiffres, alleles), t = place.l - 2 * CARTE_MARGE;
    // les deux planches côte à côte (8 px entre elles), sous le nom, le revers, l'aperçu, les 4 lignes des chiffres et la
    // ligne des légendes, au-dessus de [Fermer]
    const reste = place.h - 2 * CARTE_MARGE - CARTE_NOM - CARTE_LIGNE * (lignesTexte(carte.revers, t) + lignesTexte(carte.apercu, t) + 4 + 1)
      - 2 * CARTE_ECART - 8 - 8 - 48;
    g = { k: focus, place, cote: Math.max(0, Math.floor(Math.min((t - 8) / 2, reste))), carte };
  }
  return {
    // (le champ 33 porte s_c en fraction ; ligneProfil écrit des millièmes, comme la carte de fin : contre-épreuve du lot C2)
    titre: PIOCHE.titre, profil: m.profil.map((v, k) => ligneProfil(k, Math.round(1000 * v))), cartes, focus, grande: g, planche: planche === 'B' ? 'B' : 'A',
    // (lot I3) la pioche passable (état 3) se prend comme l'ouverte ; une greffe exclue par un allèle visible garde [Prendre] gris
    prendre: { texte: texteBouton('prendre'), actif: (p.etat === PI_OUVERTE || p.etat === PI_PASSABLE) && focus >= 0 && focus < p.nombre && !exclueFocus(p, focus, alleles) },
    fantome: texteBouton('fantomeCarte'), fermer: texteBouton('fermer'), attente: p.attente ? attenteCarte() : null,
    // (lot I3, décision 96 h) [Passer] à la pioche passable seulement
    passer: p.etat === PI_PASSABLE ? { texte: texteBouton('passer') } : null,
  };
}

// (lot I3) la carte au focus est-elle une greffe exclue par un allèle visible ?
const exclueFocus = (p, k, alleles) => k >= 0 && k < p.nombre && p.cartes[k].locus < 0 && p.cartes[k].greffe > 0 && exclusionGreffe(p.cartes[k].greffe, alleles) !== null;

/**
 * (J2, § 4.6) La carte « Fin de l'acte I » : sort d'Azur, profil des marques, l'allèle en attente, son prix et son revers
 * (décision 92 d) ; [Rejouer l'acte].
 */
export function carteFinActeModele({ sort = 'sans', profil = [0, 0, 0, 0, 0, 0], locus = null, allele = null } = {}) {
  // (lot V1 du J3, décision 148 c) la carte suit la victoire à La lampe : sa ligne dit ce qui l'a donnée, sous le sort d'Azur
  // (forme d'avant : le sort d'Azur, puis le profil)
  const lignes = [FIN_ACTE[sort] ?? FIN_ACTE.sans, VICTOIRE_LAMPE, profil.map((v, k) => ligneProfil(k, v)).join(' · ')];
  if (Number.isInteger(locus) && Number.isInteger(allele)) {
    lignes.push(ligneAttenteFin(locus, allele));
    const r = reversCarte(locus, allele); if (r) lignes.push(r);
  }
  return { titre: FIN_ACTE.titre, lignes, bouton: { nom: 'rejouerActe', texte: texteBouton('rejouerActe') } };
}
// (S1-2c2, vu aux captures) `enVol` : les jetons des ordres partis que la trame ne montre pas encore (etat().enVol) ; « Appels libres : 1 »
// restait écrit quand cet Appel venait de partir, jusqu'à la trame suivante, et tout le temps d'une pause
// (décision 194 a) `sens` : ce que fait le Trésor depuis un pouls (gain.js, modele.tresor)
function bandeauDans(vue, portrait, b, enVol = 0, sens = 0) {
  const B = vue.bilan, C = vue.coeurs, O = vue.objectif;
  // (les clés des textes gardés passent en entiers 32 bits : un −0, que rnd rend pour un terme entre −0,5 et 0, serait
  // mis en boîte à chaque appel)
  const r = rnd(B[BI_REVENU]) | 0, e = rnd(B[BI_ENTRETIEN]) | 0, p = rnd(B[BI_PERTES]) | 0, x = rnd(B[BI_ECHANGES]) | 0;
  let premier = -1;
  for (let k = 0; k < CO_LIGNES; k++) {
    if (C[k * CO_LARGEUR + CO_X] < 0) continue;
    if (premier < 0) premier = k;
  }
  // avant le premier pouls, la trame porte un bilan tout nul : l'attente du premier pouls, pas « ± 0 ± 0 ± 0 ± 0 = ± 0 »
  b.addition = vue.tic < 59 && B[BI_REVENU] === 0 && B[BI_ENTRETIEN] === 0 && B[BI_PERTES] === 0 && B[BI_ECHANGES] === 0
    ? ATTENTE(Math.ceil(Math.max(0, 59 - vue.tic) / 10) | 0) : portrait ? ADDITION_PORTRAIT(r, (e + p + x) | 0) : ADDITION(r, e, p, x);   // (S1-07 : en mots ; avant, « + 28 − 24 = + 4 »)
  const delies = deliesDits(vue);   // (T2b-4, 193 c) dès cinq cellules, comme « Rompu ici » ; forme d'avant : dès trois, le compte de la trame
  // (249 c, 5) « Cœur repu » n'est plus un mot de l'écran : ni un bouton ni un bonus, et « Trésor 15 / 15 S » le dit déjà. Forme d'avant : il alternait ici avec un bras coupé, toutes les trois secondes
  b.alterne = delies < 1 ? null : (portrait ? DELIE_PORTRAIT : DELIE)(delies, Math.round(Math.abs(vue.delieX)) | 0);   // (S1-2c3) au portrait, sa place n'a que deux lignes
  const lu = premier < 0 ? null : lireTresor(vue, premier);   // (228 e) une seule lecture pour la ligne, la jauge et « Trésor plein »
  b.tresor = lu === null ? null : TRESOR(lu.t, lu.plafond, sens);
  b.sens = premier < 0 ? 0 : sens; b.ouVa = premier < 0 ? null : ouVaLeGain(sens);
  const t = travailBandeau(b), j = jetonsVus(vue, t.jetons), jetons = b.jetons;
  let n = 0;
  const vol = Math.min(j.libres, enVol) | 0, libres = (j.libres - vol) | 0;
  for (let k = 0; k < libres; k++) jetons[n++] = 'libre';
  // (lot V1, joueur neuf, m2) l'épingle d'une Morsure ne prend pas de jeton « pris » : son jeton est le jeton immobilisé
  // (cause Morsure, intention.js, poserMorsure) qu'immobilisesDans montre déjà ; compté deux fois, il faisait passer les
  // logements de 2 à 4
  let morsures = 0;
  for (let r = 0; r < EP_LIGNES; r++) if (vue.epingles[r * EP_LARGEUR + EP_NUMERO] !== VIDE && soucheMorsure(vue, r) > 0) morsures++;
  for (let k = 0; k < j.pris - morsures + vol; k++) jetons[n++] = 'pris';
  for (let k = 0; k < j.verrouilles; k++) jetons[n++] = 'verrou';
  tronquer(jetons, n);
  const reste = j.prochainLibre - vue.tic;
  const pose = j.prochainLibre >= 0 && jetonPose(vue, j.prochainLibre), s = Math.max(0, Math.ceil(reste / 10)) | 0;
  b.attente = attenteAppel(vue);
  b.decompte = j.prochainLibre < 0 ? null : reste >= 60 ? (pose ? ANNONCE_POSE : ANNONCE) : pose ? DECOMPTE_POSE(s) : DECOMPTE(s);
  // (lot U1b, U1-5 ; audit D6, D7) le panneau Économie de l'acte I : le surplus par pouls en tête (l'attente du premier
  // pouls avant lui), l'addition sans son total, le trésor nommé et sa jauge en millièmes, les Appels libres, et les deux
  // puces d'état, « Cœur repu » et Délié, montrées ensemble (elles ne s'alternent plus)
  const ec = t.economie;
  if (vue.tic < 59 && B[BI_REVENU] === 0 && B[BI_ENTRETIEN] === 0 && B[BI_PERTES] === 0 && B[BI_ECHANGES] === 0) {
    ec.surplus = ATTENTE(Math.ceil(Math.max(0, 59 - vue.tic) / 10) | 0); ec.ton = 'attente'; ec.addition = '';
  } else {
    const somme = (r + e + p + x) | 0;
    ec.surplus = SURPLUS(somme, 0); ec.ton = somme > 0 ? 'gain' : somme < 0 ? 'perte' : 'neutre'; ec.addition = nutrimentsEnJeu(vue) >= 2 ? ADDITION_NOMMEE(r, e, p, x) : ADDITION_DITE(r, e, p, (8 * x + seuleRivale(vue)) | 0);
  }
  if (lu === null) { ec.tresor = null; ec.sens = 0; ec.jauge = 0; } else { ec.tresor = TRESOR_NOMME(lu.t, lu.plafond, sens); ec.sens = sens; ec.jauge = lu.jauge; }
  ec.appels = APPELS(libres);
  // (sprint S1, lot S1-1d, § 3.3 point 4 ; S1-06) le champ 49, écrit par la logique au dernier pouls : le P du corps, celui
  // que le pouls a fait pourrir, et depuis combien de pouls le trésor est plein (la ligne se pose dans modeleHud, qui
  // connaît les gestes ouverts)
  const G = vue.budget, aP = G !== undefined && nutrimentsEnJeu(vue) >= 2;
  ec.stockP = aP ? STOCK_P(Math.floor(Math.max(0, G[BP_STOCK_P])) | 0) : null;
  ec.pourri = aP && Math.abs(G[BP_POURRI_P]) > 0 ? POURRIS_P(Math.round(Math.abs(G[BP_POURRI_P])) | 0) : null;
  ec.plein = null; ec.corps = null; ec.cause = null;
  ec.puces.delie = delies >= 1 ? DELIE_ETAT(delies, Math.round(Math.abs(vue.delieX)) | 0) : null;
  b.economie = ec;
  const id = O[OB_ID] | 0, OA = vue.objectifActe, typeActe = OA !== undefined ? OA[OA_TYPE] | 0 : 0;
  if (typeActe >= 7 && typeActe <= 12) {
    // (J3, lot I2b, § 5.2) l'objectif abrégé de l'acte II, lu au champ 44 : le titre et l'avancement, le temps restant
    const paire = t.paire;
    paire[0] = OBJECTIF_ACTE2(typeActe, Math.round(OA[OA_PROGRES] / 10) * 10);
    paire[1] = OA[OA_FIN] >= 0 ? DECOMPTE_OBJECTIF(Math.floor(Math.max(0, OA[OA_FIN] - vue.tic) / 10) | 0) : '';
    b.objectif = paire;
  } else if (id === OBJECTIFS.relie || id === OBJECTIFS.rivale || id === OBJECTIFS.tenir) {
    // (J2, § 5.1) l'objectif abrégé du lieu : au Détour, le décompte du prochain prélèvement, une fois annoncé (rien avant
    // l'annonce : l'écran ne le connaît pas) ; à Premier contact et à La lampe, le temps restant jusqu'à la fin datée
    const paire = t.paire;
    let reste = -1, dernier = false;   // dernier : après la dernière coupe, le compte se nomme comme au panneau (226 a)
    if (id === OBJECTIFS.relie) {
      const o = observateurDe(vue, travailObjectif);
      for (let k = 0; k < o.n; k++) {
        const a = o.annonces[k];
        if (a.genre === GENRES_ANNONCE.prelevement && a.etat === 0 && (reste < 0 || a.decompte < reste)) reste = a.decompte;
      }
      dernier = O[OB_ETAPE] >= PRELEVEMENTS_DETOUR && O[OB_FIN] >= 0; if (dernier) reste = Math.max(0, O[OB_FIN] - vue.tic);   // (décision 155 g) ce qu'il reste à tenir
    } else if (O[OB_FIN] >= 0) reste = Math.max(0, O[OB_FIN] - vue.tic);
    paire[0] = id === OBJECTIFS.relie ? OBJECTIFS_ABREGES.relie : id === OBJECTIFS.rivale ? OBJECTIFS_ABREGES.rivale : OBJECTIFS_ABREGES.tenir;
    paire[1] = reste < 0 ? '' : (dernier ? (O[OB_PROGRES] >= TENU_RELIE ? RESTE_RELIE : RELIE_LE) : DECOMPTE_OBJECTIF)(Math.floor(reste / 10) | 0);
    b.objectif = paire;
  } else if (O[OB_CIBLE] > 0 || O[OB_FIN] >= 0) {
    const paire = t.paire;
    paire[0] = OBJECTIF(Math.round(O[OB_PROGRES]) | 0, Math.round(O[OB_CIBLE]) | 0);
    paire[1] = RESTE_OBJECTIF(Math.max(0, Math.floor((O[OB_FIN] >= 0 ? O[OB_FIN] - vue.tic : 0) / 10)) | 0);
    b.objectif = paire;
  } else b.objectif = null;
  b.panneau = typeActe >= 7 && typeActe <= 12 ? null : panneauDans(vue, id, t.panneau);
  return b;
}

const TENU_RELIE = 750;   // l'avancement de relie, sa première fenêtre passée et son flocon tenu (lieux/objectifs.js)
/**
 * (Lot U1a, U1-2 ; audit D1, C1, M6, § 3.9) Le panneau Objectif de l'acte I, lu au champ 14 : `{ titre, but, condition,
 * etape, temps, pastilles: { faites, total }, progres }` (null sans objectif des types 1 à 4). progres : OB_PROGRES sur
 * OB_CIBLE, en millièmes (la barre). Le Détour : les prélèvements passés sont les annonces de prélèvement finies (état 2)
 * du champ 26 ; le décompte du prochain prélèvement quitte l'objectif (il vit dans la Menace). Premier contact et La
 * lampe : le temps restant jusqu'à OB_FIN. Éveil : les flocons tenus sur n, et le temps restant.
 */
function panneauDans(vue, id, p) {
  const O = vue.objectif, cible = O[OB_CIBLE];
  if (id !== OBJECTIFS.flocons && id !== OBJECTIFS.relie && id !== OBJECTIFS.rivale && id !== OBJECTIFS.tenir) return null;
  p.progres = cible > 0 ? Math.max(0, Math.min(1000, Math.round(1000 * O[OB_PROGRES] / cible))) | 0 : 0;
  const reste = O[OB_FIN] >= 0 ? Math.max(0, O[OB_FIN] - vue.tic) : -1;
  p.temps = reste < 0 || id === OBJECTIFS.relie ? '' : TEMPS_RESTANT(Math.min(1199, Math.floor(reste / 10)) | 0);
  p.pastilles.faites = 0; p.pastilles.total = 0; p.conseil = ''; p.etape = ''; p.issue = ''; p.retenu = false;
  if (id === OBJECTIFS.flocons) {
    const n = Math.round(cible) | 0, k = Math.max(0, Math.min(n, Math.round(O[OB_PROGRES]))) | 0;
    p.but = BUT_FLOCONS(n); p.condition = CONDITION_FLOCONS; p.etape = ETAPE_FLOCONS(k, n);
    p.pastilles.faites = k; p.pastilles.total = n;
  } else if (id === OBJECTIFS.relie) {
    // (U1-3) les prélèvements passés lus à OB_ETAPE ; une trame sans la colonne (−1) les compte aux annonces finies
    let k = O[OB_ETAPE] | 0;
    if (k < 0) {
      const o = observateurDe(vue, travailObjectif);
      k = 0;
      for (let j = 0; j < o.n; j++) { const a = o.annonces[j]; if (a.genre === GENRES_ANNONCE.prelevement && a.etat === 2) k++; }
    }
    if (k > PRELEVEMENTS_DETOUR) k = PRELEVEMENTS_DETOUR;
    p.but = OBJECTIFS_PANNEAU.relie.but; p.condition = OBJECTIFS_PANNEAU.relie.condition; p.etape = ETAPE_PRELEVEMENTS(k);
    // (lot U1e, 138 c) ce qu'est un prélèvement, et ce qui fait monter son compte
    p.issue = OBJECTIFS_PANNEAU.relie.issue;
    p.pastilles.faites = k; p.pastilles.total = PRELEVEMENTS_DETOUR;
    // (décision 155 g, D9 du joueur neuf ; décision 226 a) les prélèvements passés, il reste à tenir le flocon riche vingt secondes de suite, ou jusqu'à la fin du lieu (OB_FIN dit laquelle) : le
    // décompte, à la place des deux lignes qui parlent d'une coupe à venir, et une barre qui avance avec lui (OB_PROGRES y reste à 750 millièmes tenu, 500 perdu : le flocon perdu, elle retombe). Avant,
    // la barre partait du dernier coup, lu au champ 26, pour quatre-vingt-dix secondes
    if (k === PRELEVEMENTS_DETOUR && reste >= 0) {
      const tenu = O[OB_PROGRES] >= TENU_RELIE, sec = Math.min(1199, Math.floor(reste / 10)) | 0;
      p.condition = ''; p.issue = ''; p.temps = tenu ? RESTE_RELIE(sec) : RELIE_LE(sec);
      if (tenu && p.progres < 1000) p.progres = TENU_RELIE + Math.round((1000 - TENU_RELIE) * Math.max(0, 1 - reste / SUITE_DETOUR)) | 0;
    }
  } else {
    const T = id === OBJECTIFS.rivale ? OBJECTIFS_PANNEAU.rivale : OBJECTIFS_PANNEAU.tenir;
    p.but = T.but; p.condition = T.condition;
    // (lot V1, décision 148 b ; lot S1-1b, décision 153 a et c) Premier contact : le moyen de la merci et son état (le siège
    // et le compte sur VO_PAS, champ 47), l'autre voie et le sien (260 d : presser ; forme d'avant : les cellules qui restent) ; sans le champ, les voies sans leurs nombres
    if (id === OBJECTIFS.rivale) {
      const V = vue.voies, pas = V !== undefined ? V[VO_PAS] | 0 : -1, vu = pas > 0;
      // (décision 253 d) sur combien de flocons son cœur mange (champ 51), à l'instant ; vivresAuPanneau y met le compte du suivi
      const mange = floconsDuCoeur(vue);
      const w = voiesRivale(vu ? V[VO_PRESSION] | 0 : 0, pas, vu && (V[VO_SIEGE] & VO_ASSIEGEE) !== 0, mange, vu ? sensDuCompte(V) : 0);
      p.but = w.but; p.condition = w.condition; p.etape = vu ? autreVoie(vue, mange) : w.etape;
      // (décision 160 g) la barre ne montre que le compte écrit au-dessus d'elle, comme le stock (145 h) ; avant : OB_PROGRES, le
      // plus grand des cellules tuées, des brèches, de la merci et de l'Humeur, que rien n'expliquait ; (décision 253 d) elle montre la victoire
      // elle-même, vide tant que son cœur mange, puis les secondes tenues sur 6, qu'il soit affamé ou pressé. Avant (163 h) : ce qu'elle avait mangé
      p.progres = vu ? Math.max(0, Math.min(1000, Math.round(1000 * V[VO_PRESSION] / pas))) | 0 : 0;
    }
    // (lot U1e, 138 b) ce qui arrive à 0:00, sous le temps restant
    if (reste >= 0 && T.issue) p.issue = T.issue;
    // (décision 262 c) une merci à toi, encore ouverte à 0:00, retient la fin : il n'y est pas perdu. À 0:00, la ligne du temps le dit, seule
    if (id === OBJECTIFS.rivale && merciAZero(vue, O[OB_FIN])) { p.retenu = reste < 10; if (p.retenu) p.temps = TEMPS_RETENU; p.issue = p.retenu ? '' : ISSUE_RETENUE; }
  }
  return p;
}

/**
 * (Lot I5-carmin, décision 144 c) Le panneau Objectif d'un objectif de stock (type 7, champ 44), de la forme de panneauDans :
 * le but (OA_SEUIL et la lettre du lieu), la condition (le nombre et le seuil des colonies, `ob` : ecranDuLieu(lieu).objectif),
 * l'étape (le nutriment qui manque, les colonies à tenir), le temps restant jusqu'à OA_FIN, l'issue (vide), les
 * pastilles (les colonies au-dessus du seuil, sur leur nombre) et la barre (le stock seul, sur le seuil : 145 h). Le stock lu à l'écran : les stocks
 * de P des cellules du joueur (champ 36, CP_STOCK) et les trésors de ses cœurs (champ 11) — la logique ne compte que le
 * corps relié à un cœur et ses chantiers (objectifs-acte2.js, stockMarque) : une approximation, au rapport du lot. Les
 * colonies : les lignes du champ 38 qui en portent une (RE_COLONIE ≥ 0) ; une colonie au-dessus du seuil a N > seuil (la
 * règle de l'évaluation) ; une colonie pas encore vue compte parmi celles à tenir.
 */
function panneauStock(vue, ob, p) {
  const OA = vue.objectifActe, q = OA[OA_SEUIL], k = Math.max(0, NUTRIMENTS.indexOf(ob.lettre));
  // (sprint S1, lot S1-1d, S1-06) une seule grandeur de P : celle du champ 49, écrite par la logique au dernier pouls et lue
  // aussi au bandeau (« P stocké 58 »). Avant : les stocks des cellules du joueur (champ 36) et ses trésors, additionnés ici
  // à chaque trame, corps déliés compris. Une trame sans le champ garde ce compte
  let stock = 0;
  const G = vue.budget;
  if (G !== undefined && k === 1) stock = Math.floor(G[BP_STOCK_P]);   // (vers le bas : 99,7 ne se lit pas « Stock tenu »)
  else {
    const Q = vue.proprio, CP = vue.cellulesP, N = vue.N, C = vue.coeurs;
    if (CP) for (let i = 0; i < N; i++) if (Q[i] === JOUEUR) stock += CP[CP_LARGEUR * i + CP_STOCK];
    for (let h = 0; C && h < CO_LIGNES; h++) { const b = h * CO_LARGEUR; if (C[b + CO_X] !== VIDE) stock += C[b + CO_TRESOR + k]; }
  }
  let tenues = 0;
  const R = vue.retenue;
  for (let r = 0; R && r < RE_LIGNES; r++) { const n = R[r * RE_LARGEUR + RE_COLONIE]; if (n >= 0 && n > ob.colonies) tenues++; }
  if (tenues > ob.nombre) tenues = ob.nombre;
  const reste = OA[OA_FIN] >= 0 ? Math.max(0, OA[OA_FIN] - vue.tic) : -1;
  p.but = PANNEAU_STOCK.but(q, ob.lettre); p.condition = PANNEAU_STOCK.condition(ob.nombre, ob.colonies, ob.lettre);
  const manque = Math.ceil(q - stock);
  p.etape = PANNEAU_STOCK.etape(manque, ob.lettre);
  p.temps = reste < 0 ? '' : TEMPS_RESTANT(Math.min(1199, Math.floor(reste / 10)) | 0);
  p.issue = PANNEAU_STOCK.issue;
  p.pastilles.faites = tenues; p.pastilles.total = ob.nombre;
  // (lot I5-carmin-b, décision 145 h) la barre ne montre que le stock rapporté au seuil, en P entiers comme l'étape (« Manque
  // 68 P » : 32 %) ; les colonies restent en pastilles. Forme d'avant : OA_PROGRES, 0,5·S/q + 0,5·N/seuil des colonies
  p.progres = q > 0 ? Math.max(0, Math.min(1000, Math.round(1000 * (q - manque) / q))) : 0;
  return p;
}

// (sprint S1, lot S1-1d, § 3.5) le panneau Objectif de la sortie du cœur (type 11, champ 44)
// (décision 230 e) `sortie` : celle de creerSortie (reperes.js), les pas qui restent ; sans elle, ou sans chemin, l'étape se tait
// (décision 243) `sortie` porte aussi l'allure de ton cœur, dite à la place de la condition dès qu'il a son ordre. (254 c, 3) Il ne dit plus à quelle heure il sort
const ETAPE_SORTIE = memoire(PANNEAU_SORTIE.etape), COURT_SORTIE = memoire((n, sec, a, plus) => PANNEAU_SORTIE.court(n, 10 * sec, plus) + (a > 0 ? `\n${PANNEAU_SORTIE.alluresCourtes[a]}` : '')), CONSEIL_SORTIE = memoire((s, va, auBout) => conseilGarde(s, va, auBout === 1));
/** La Garde de ton cœur est-elle Forte (champ 29) ? */
export const gardeForte = vue => Math.abs(vue.tableauBord[TB_PHI_COEUR] - RANGEES.garde[0]) < 1e-3;
const conditionSortie = sortie => (!sortie ? PANNEAU_SORTIE.condition : sortie.pas === 0 ? '' : sortie.allure > 0 ? allureDite(sortie.allure, sortie.leve === true) : PANNEAU_SORTIE.condition);
/**
 * (Décision 245 b, lot T3-3 ; 254 c, 2, lot T3-5) Le conseil d'un cœur lent, sous sa cause, à l'Objectif et à sa feuille ; '' : aucun. Il se donne quand ton bras prend le sucre, ou quand tout son chemin est tenu et
 * qu'il ne va pas à un pas par seconde ; et seulement si [Garde Forte] lui promet plus vite (`garde`, allure.js), n'est ni tenue ni déjà choisie (`reglages`). Forme d'avant : sous la même cause, dans la même phrase,
 * qu'elle change quelque chose ou non, et sans mener à son bouton.
 */
function conseilSortie(vue, sortie, reglages) {
  if (!sortie || !(sortie.pas > 0) || !(sortie.garde > 0) || gardeForte(vue) || (reglages?.garde ?? -1) === RANGEES.garde[0]) return '';
  const a = sortie.allure, lent = a === ALLURES.vide || a === ALLURES.revient || a === ALLURES.court || a === ALLURES.tenir || a === ALLURES.tenirs;
  return a === ALLURES.bras || (lent && sortie.tenu) ? CONSEIL_SORTIE(sortie.garde, sortie.va, sortie.tenu ? 1 : 0) : '';
}
function panneauSortie(vue, p, sortie, reglages) {
  const OA = vue.objectifActe, mil = Math.max(0, Math.min(1000, Math.round(OA[OA_PROGRES]))) | 0, reste = OA[OA_FIN] >= 0 ? Math.max(0, OA[OA_FIN] - vue.tic) : -1;
  p.but = PANNEAU_SORTIE.but; p.condition = conditionSortie(sortie); p.conseil = conseilSortie(vue, sortie, reglages); p.etape = sortie && sortie.pas > 0 ? ETAPE_SORTIE(sortie.pas, sortie.plus | 0) : ''; p.issue = '';
  p.temps = reste < 0 ? '' : TEMPS_RESTANT(Math.min(1199, Math.floor(reste / 10)) | 0);
  p.pastilles.faites = 0; p.pastilles.total = 0; p.progres = mil;
  return p;
}
/** Sa ligne au téléphone, une fois plié : les pas qui restent et le temps ; sans l'un, l'autre seul. */
function courtSortie(vue, p, sortie) {
  const fin = vue.objectifActe[OA_FIN];
  return p.etape === '' || fin < 0 ? p.etape || p.temps : COURT_SORTIE(sortie.pas | 0, Math.floor(Math.max(0, fin - vue.tic) / 10) | 0, sortie.allure | 0, sortie.plus | 0);
}

// ---------------------------------------------------------------- les feuilles

// La ligne d'une structure (numéro, type t) dans le champ 15 : ligneStructure de selection.js (la logique numérote les
// structures par type).
function ligneEpingle(vue, numero) {
  for (let r = 0; r < EP_LIGNES; r++) if (vue.epingles[r * EP_LARGEUR + EP_NUMERO] !== VIDE && vue.epingles[r * EP_LARGEUR + EP_NUMERO] === numero) return r;
  return -1;
}
// (lot V1, joueur neuf, m1) la souche visée par l'épingle de Morsure de la ligne r du champ 9 (champ 35, même ordre :
// l'organisme visé, puis sa souche au champ 23) ; 0 pour une autre épingle
function soucheMorsure(vue, r) {
  if (vue.epingles[r * EP_LARGEUR + EP_TYPE] !== TYPE_MORSURE || !vue.epinglesJetons) return 0;
  const org = vue.epinglesJetons[r * EJ_LARGEUR + EJ_VISE], S = vue.souches;
  let souche = org;
  for (let k = 0; S && k < SO_LIGNES_V1; k++) { const b = k * SO_LARGEUR_V1; if (S[b + SO_NUMERO_V1] === org) souche = S[b + SO_SOUCHE_V1]; }
  return souche;
}
// La cible d'une épingle de la ligne r du champ 9, posée en (x, y) : 'flocon' (classe du gisement visé), 'tache' (sa
// classe), 'morsure' (la souche mordue, et son nom) ou 'sol'.
const jalonCourant = (vue, r) => vue.ordres?.[r * OR_LARGEUR + OR_JALON] ?? 1;
function cibleEpingle(vue, x, y, r) {
  const souche = soucheMorsure(vue, r);
  if (souche > 0) return { cible: 'morsure', classe: souche, nom: nomSouche(souche) };
  const suivi = coeurSuivi(vue, x, y, r);
  if (suivi >= 0) return { cible: 'coeur', classe: suivi, nom: suivi > 0 ? deSouche(nomSouche(suivi)) : '' };   // avant (212 a) : « sol »
  // (S1-2c1 ; 158 c) une Route : le jalon que le corps gagne, et leur nombre
  if (vue.epingles[r * EP_LARGEUR + EP_TYPE] === TYPES_EPINGLE.route) return { cible: 'route', classe: 0, etape: etapeRoute(jalonCourant(vue, r), vue.ordres?.[r * OR_LARGEUR + OR_NB_JALONS] ?? 0) };
  // (S1-2c3 ; 158 d, 164 f) un Relier : ce qui est poussé de son passage, ou ce qui le tient
  if (vue.epingles[r * EP_LARGEUR + EP_TYPE] === TYPES_EPINGLE.relier) { const p = passageDe(vue, r); return { cible: 'relier', classe: p.ouvert ? 1 : 0, ...feuilleRelier(p.faites, p.n, p.ouvert) }; }
  // (sprint S1, lot S1-1b) une épingle Tenir : le flocon qu'elle attire, sinon le corps qu'elle garde
  const tenir = vue.epingles[r * EP_LARGEUR + EP_TYPE] === TYPES_EPINGLE.tenir;
  if (tenir && !tenirAttire(vue, x, y)) return { cible: 'corps', classe: 0, tenir };
  const i = dedans(vue, x, y) ? y * vue.W + x : -1, g = gisementDe(vue, i);
  if (g >= 0) return { cible: 'flocon', classe: classeDe(vue.gisements[g * GI_LARGEUR + GI_RESTE_INITIAL]), tenir };
  const t = tacheDe(vue, i);
  return t >= 0 ? { cible: 'tache', classe: vue.taches[t * TA_LARGEUR + TA_CLASSE] } : { cible: 'sol', classe: 0 };
}
/** (Décision 212 a) La souche dont l'épingle de la ligne r, posée en (x, y), suit le cœur ; 0 s'il est hors de vue ; −1 : elle n'en suit aucun. */
function coeurSuivi(vue, x, y, r) {
  const suit = suitCoeur(vue, r), org = suit === 1 ? vue.proprio[y * vue.W + x] : 0;
  return suit < 0 ? -1 : org > JOUEUR && org <= SO_LIGNES_V1 ? soucheDe(vue, org) : 0;
}
const nomDe = (vue, r) => nomStructure(typeDeCode(vue.structures[r * ST_LARGEUR + ST_TYPE]), classeDeCode(vue.structures[r * ST_LARGEUR + ST_TYPE]));
// (J2, J2-58) les types que nomme une puce, et le nom d'une ligne : un Tronc en sursis est une Veine en déclin
const TYPES_PUCE_J2 = STRUCTURES_PUCE_J2;
const nomJ2 = (vue, r) => ((vue.structures[r * ST_LARGEUR + ST_TYPE] & 15) === TYPES_STRUCTURE.tronc && sursisDe(vue.structures[r * ST_LARGEUR + ST_ETAT]) === 1
  ? VEINE_EN_DECLIN : nomDe(vue, r));
function ligneJ2(vue, numero, t) {
  const S = vue.structures;
  for (let r = 0; r < ST_LIGNES; r++) if (S[r * ST_LARGEUR + ST_NUMERO] === numero && (S[r * ST_LARGEUR + ST_TYPE] & 15) === t) return r;
  return -1;
}

/**
 * Le débit d'une structure (§ 5.6) : le plus fort débit des tronçons épais (champ 16) dont la cellule du milieu (le
 * milieu de leurs deux bouts, arrondi) porte son rang au champ 4 (`rang`, de 1 à 64) ; null s'il n'y en a pas (« — »).
 */
export function debitStructure(vue, rang) {
  const T = vue.troncons;
  let m = null;
  for (let r = 0; r < TR_LIGNES; r++) {
    const b = r * TR_LARGEUR;
    if (T[b + TR_X0] < 0) continue;
    const x = Math.round((T[b + TR_X0] + T[b + TR_X1]) / 2), y = Math.round((T[b + TR_Y0] + T[b + TR_Y1]) / 2);
    if (dedans(vue, x, y) && vue.structure[y * vue.W + x] === rang && (m === null || T[b + TR_DEBIT] > m)) m = T[b + TR_DEBIT];
  }
  return m;
}

const FLUX_MIN = 1e-6, PAS_MAX = 200;
/**
 * La cause du débit d'une structure (§ 5.6), depuis sa puce (x, y) : à chaque pas, la voisine reliée par une arête du
 * joueur (D > 0, champ 5) dont le flux net de sucre entre le plus fort dans la cellule courante ; arrêt sur une cellule
 * d'un gisement révélé, sur un flux entrant de moins de 1e-6, ou après 200 pas. Le frein est l'arête du chemin de plus
 * forte perte de charge h = |Qm|·ℓ/D (ℓ = 1, ou √2 en diagonale ; à égalité, la plus proche de la puce). Rend
 * `{ source: 'flocon' | 'corps', pas, calibre }` (pas : le rang de l'arête qui freine sur le chemin, de 1 à 200 ; calibre :
 * rang dans CALIBRES de son D), ou null si aucun flux n'entre dans la puce.
 */
export function causeDe(vue, x, y) {
  return causeDans(vue, x, y, {});
}
// causeDe, écrite dans `sortie` (`{ source, pas, calibre }`) : la feuille gardée d'une structure la relit à chaque image
function causeDans(vue, x, y, sortie) {
  if (!dedans(vue, x, y)) return null;
  const W = vue.W, P = vue.proprio, V = vue.veines;
  let i = y * W + x, source = 'corps', pas = 0, frein = -1, hMax = -1, dFrein = 0;
  if (P[i] !== JOUEUR) return null;
  for (let n = 0; n < PAS_MAX; n++) {
    if (gisementDe(vue, i) >= 0) { source = 'flocon'; break; }
    const cx = i % W, cy = (i - cx) / W;
    let suivante = -1, entree = 0, D = 0, l = 1;
    for (let k = 0; k < 4; k++) {
      const diag = k >= 2 ? Math.SQRT2 : 1;
      // l'arête « avant » k de la cellule : Qm va de la cellule vers la voisine, il entre donc pour −Qm
      let nx = cx + ARETE_DX[k], ny = cy + ARETE_DY[k];
      if (dedans(vue, nx, ny)) {
        const j = ny * W + nx, d = V[i * VE_LARGEUR + VE_D + k], e = -V[i * VE_LARGEUR + VE_QM + k];
        if (d > 0 && P[j] === JOUEUR && e >= FLUX_MIN && e > entree) { suivante = j; entree = e; D = d; l = diag; }
      }
      // l'arête « avant » k de la voisine d'en face, qui arrive sur la cellule : il entre pour +Qm
      nx = cx - ARETE_DX[k]; ny = cy - ARETE_DY[k];
      if (dedans(vue, nx, ny)) {
        const j = ny * W + nx, d = V[j * VE_LARGEUR + VE_D + k], e = V[j * VE_LARGEUR + VE_QM + k];
        if (d > 0 && P[j] === JOUEUR && e >= FLUX_MIN && e > entree) { suivante = j; entree = e; D = d; l = diag; }
      }
    }
    if (suivante < 0) break;
    pas++;
    const h = entree * l / D;
    if (h > hMax) { hMax = h; frein = pas; dFrein = D; }
    i = suivante;
  }
  if (frein < 0) return null;
  sortie.source = source; sortie.pas = frein; sortie.calibre = calibreDe(dFrein);
  return sortie;
}

// Les distances d'écran du corps (distancesCorps), gardées pour la dernière trame lue : la carte de lecture les demande
// à chaque image tant qu'elle est ouverte.
let distances = new Int32Array(0), vueDistances = null, ticDistances = -1;
function distanceA(vue, x, y) {
  if (vue !== vueDistances || vue.tic !== ticDistances) {
    if (distances.length < vue.N) distances = new Int32Array(vue.N);
    distancesCorps(vue, distances); vueDistances = vue; ticDistances = vue.tic;
  }
  if (!dedans(vue, x, y)) return Infinity;
  const d = distances[y * vue.W + x];
  return d >= LOIN ? Infinity : d / 5;
}

/**
 * Ce que la carte de lecture dit de la cellule (x, y) (§ 5.5) : `{ biomasse, concentration, stock, calibre, debit,
 * reste, cache, flocon, tache }`, ou null hors de la maille ou sur un mur. La veine la plus forte est l'arête de plus
 * grand D parmi les 8 de la cellule (ses 4 arêtes « avant » et celles de ses voisines O, N, NO et NE qui arrivent sur
 * elle ; à égalité de D, le plus fort |Qm|) ; débit = 6·|Qm| S par pouls ; calibre −1 sans arête. Sur un flocon révélé,
 * `flocon` porte le contenu de sa feuille (reste, reste initial, débit du dernier pouls, tenu, distance de ta cellule la
 * plus proche, et `org`, l'organisme étranger qui le tient, 0 sans) ; sur une tache, `tache` porte sa classe et cette distance, et le reste est caché.
 */
export function lectureDe(vue, x, y) {
  const s = lectureDans(vue, x, y, {}, {}, {});
  if (s !== null) s.reste = s.flocon !== null ? s.flocon.reste : null;
  return s;
}
// (décision 160 i) l'organisme étranger dont une cellule est dans le disque du gisement `g` (la règle du disque, gisementDe), 0 sans :
// c'est elle que le flocon nourrit, et Azur n'est à merci que si aucun flocon plein ne la nourrit (traiter.js, assiegee)
function autreSur(vue, g) {
  const G = vue.gisements, b = g * GI_LARGEUR, gx = G[b + GI_X], gy = G[b + GI_Y], r = rayonDe(G[b + GI_TENU_RAYON]);
  for (let y = Math.ceil(gy - r); y <= gy + r; y++) for (let x = Math.ceil(gx - r); x <= gx + r; x++) {
    if (!dedans(vue, x, y) || (x - gx) * (x - gx) + (y - gy) * (y - gy) > r * r) continue;
    const p = vue.proprio[y * vue.W + x];
    if (p > JOUEUR && p !== PROPRIO_MUR) return p;
  }
  return 0;
}
// lectureDe, écrite dans `s` (son flocon dans `f`, sa tache dans `t`), sans fermeture : la carte de lecture gardée la relit
// à chaque trame (troisième contrôle du lot C, arbitrage 2 du 08/12 à 3 h 30)
function lectureDans(vue, x, y, s, f, t) {
  if (!dedans(vue, x, y)) return null;
  const W = vue.W, i = y * W + x, V = vue.veines;
  if (vue.proprio[i] === PROPRIO_MUR) return null;
  let dMax = 0, q = 0;
  for (let k = 0; k < 4; k++) {
    if (dedans(vue, x + ARETE_DX[k], y + ARETE_DY[k])) {
      const d = V[i * VE_LARGEUR + VE_D + k], a = Math.abs(V[i * VE_LARGEUR + VE_QM + k]);
      if (d > dMax || (d === dMax && d > 0 && a > q)) { dMax = d; q = a; }
    }
    const nx = x - ARETE_DX[k], ny = y - ARETE_DY[k];
    if (dedans(vue, nx, ny)) {
      const j = ny * W + nx, d = V[j * VE_LARGEUR + VE_D + k], a = Math.abs(V[j * VE_LARGEUR + VE_QM + k]);
      if (d > dMax || (d === dMax && d > 0 && a > q)) { dMax = d; q = a; }
    }
  }
  const g = gisementDe(vue, i), ta = g < 0 ? tacheDe(vue, i) : -1, G = vue.gisements, T = vue.taches;
  if (g >= 0) {
    f.reste = G[g * GI_LARGEUR + GI_RESTE]; f.resteInitial = G[g * GI_LARGEUR + GI_RESTE_INITIAL]; f.debit = G[g * GI_LARGEUR + GI_DEBIT];
    f.tenu = tenuDe(G[g * GI_LARGEUR + GI_TENU_RAYON]) === 1; f.distance = distanceA(vue, G[g * GI_LARGEUR + GI_X], G[g * GI_LARGEUR + GI_Y]);
    f.org = autreSur(vue, g);
  }
  if (ta >= 0) { t.classe = T[ta * TA_LARGEUR + TA_CLASSE]; t.distance = distanceA(vue, T[ta * TA_LARGEUR + TA_CX], T[ta * TA_LARGEUR + TA_CY]); }
  s.biomasse = vue.cellules[i * CE_LARGEUR + CE_M]; s.concentration = vue.phi[i]; s.stock = vue.cellules[i * CE_LARGEUR + CE_STOCK];
  s.calibre = dMax > 0 ? calibreDe(dMax) : -1; s.debit = dMax > 0 ? 6 * q : 0;
  // (le reste, nombre ou null, n'est pas écrit ici : un champ qui mêle les deux mettrait le nombre en boîte à chaque trame ;
  // lectureDe l'ajoute, carteDans le lit sur le flocon)
  s.cache = ta >= 0; s.flocon = g >= 0 ? f : null; s.tache = ta >= 0 ? t : null;
  return s;
}

/**
 * La feuille du bas de l'état `feuille` du contrôle (§ 5.6) : `{ genre, vu: [lignes], pourquoi: [lignes], decision:
 * { nom, texte } | null }`, ou null (aucune feuille, ou sa cible a disparu ; la feuille d'une épingle levée reste, sans
 * bouton). Épingle : cible et âge, état du jeton, [Lever] ; cœur : trésor sur plafond, repu ou affamé, surplus du pouls ;
 * structure : nom, longueur, débit, phrase de cause ; bilan : ce que dit le panneau du gain, d'où il vient, les Pertes une à une (`options.gain` :
 * ressenti.js, modele.gain) ; sans lui, les termes et leurs lignes.
 */
export function feuilleDe(vue, feuille, options = null) {
  if (!feuille) return null;
  if (options && Array.isArray(options.notions)) return avecAppelIci(vue, feuille, feuilleJ2(vue, feuille, options), options);
  const forme = f => { const m = { genre: feuille.genre, vu: [f.vu].flat(), pourquoi: [f.pourquoi].flat(), decision: f.decision ? { nom: 'lever', texte: f.decision } : null }; return options === null ? m : avecAppelIci(vue, feuille, m, options); };   // (T2b-26, 271 d) à l'Éveil ; sans options, la base de feuilleJ2
  switch (feuille.genre) {
    case 'epingle': {
      const r = ligneEpingle(vue, feuille.numero);
      if (r < 0) return null;
      const E = vue.epingles, b = r * EP_LARGEUR;
      return forme(feuilleEpingle({ ...cibleEpingle(vue, E[b + EP_X], E[b + EP_Y], r), age: vue.tic - E[b + EP_T0] }));
    }
    // (T2b-11) une épingle en route, encore en pointillés : ce qu'elle attend, et [Lever]
    case 'attendue': return forme({ ...feuilleAttendue(feuille), decision: feuille.levee ? null : texteBouton('lever') });
    case 'coeur': {
      const C = vue.coeurs, b = (feuille.rang | 0) * CO_LARGEUR;
      if (!(feuille.rang >= 0 && feuille.rang < CO_LIGNES) || C[b + CO_X] < 0) return null;
      return forme(feuilleCoeur({ tresor: C[b + CO_TRESOR], plafond: C[b + CO_PLAFOND], repu: (C[b + CO_REPU] & 1) === 1, faim: C[b + CO_FAIM], surplus: vue.bilan[BI_SURPLUS], marche: marcheDuCoeur(vue, feuille.rang | 0), ordre: ordreDuCoeur(vue, feuille.rang | 0), attend: coeurAttendCorps(vue, feuille.rang | 0), coupe: coeurCoupe(vue, feuille.rang | 0), libres: vue.jetons[JE_LIBRES], secondes: departEnSecondes(vue, feuille.rang | 0) }));
    }
    case 'structure': {
      const r = ligneStructure(vue, feuille.numero, feuille.t);
      if (r < 0) return null;
      const S = vue.structures, b = r * ST_LARGEUR, code = S[b + ST_TYPE];
      return forme(feuilleStructure({ t: typeDeCode(code), c: classeDeCode(code), longueur: longueurDe(S[b + ST_ETAT]), debit: debitStructure(vue, r + 1),
        cause: phraseCause(causeDe(vue, S[b + ST_X], S[b + ST_Y])) }));
    }
    case 'bilan': {
      // (décision 194 c) la feuille s'ouvre sur ce que le panneau vient de dire, puis dit d'où vient le gain et nomme les Pertes (gain.js) ; avant
      // le premier pouls, ou sans lui, l'addition et ses lignes du J1
      const g = options !== null ? options.gain ?? null : null;
      if (g !== null && g.feuille !== null) return forme({ ...g.feuille, decision: null });
      const B = vue.bilan, lignes = [];
      for (let k = 0; k < LI_LARGEUR; k++) lignes.push(vue.lignes[k]);
      const f = forme(feuilleBilan({ revenu: B[BI_REVENU], entretien: B[BI_ENTRETIEN], pertes: B[BI_PERTES], echanges: B[BI_ECHANGES], surplus: B[BI_SURPLUS] }, lignes));
      // (décision 92 e, lot I2b) la ligne « Autodigestion » sous les lignes des Pertes (après « vers le sol »), lue au
      // champ 46, quand la perte du dernier pouls n'est pas nulle (Choix : hors du sel, la feuille reste celle du J1)
      const a = vue.autodigestion !== undefined ? vue.autodigestion[0] : 0;
      if (a !== 0) f.vu.splice(LIGNE_AUTODIGESTION_RANG, 0, ligneAutodigestion(a));
      return f;
    }
    default: return null;
  }
}

/**
 * (J2, § 5.4) La feuille du bas au J2 : celle du J1 et ses `decisions` ([{ nom, texte }], les boutons des notions ouvertes
 * seulement), et les feuilles neuves : rivale (une cellule d'une rivale), structureAutre, epingleRivale, traiter,
 * observateur (le marqueur de menace). `options` : `{ notions, actes, u1, pause }` (les actes du lieu, pour Traiter ; (lot
 * U1c, U1-11) sous la disposition u1, la feuille Traiter en deux cartes, et `pause` : le temps arrêté).
 */
const NUTRIMENTS_LETTRES = Object.freeze(['S', 'P', 'M']);
// (lot I4, § 3.2) le champ 45 porte-t-il l'aperçu de ce Troc (code traiter, rivale, k1, x, k2) ? Rend vrai, ou undefined.
function trocApercu(vue, f) {
  const A = vue.apercuActe;
  if (A === undefined || f.etape !== 4 || A[AA_CODE] !== COMMANDES.traiter || A[AA_CIBLE] !== f.org || A[AA_K1] !== f.k1 || A[AA_X] !== f.montant || A[AA_K2] !== f.k2) return undefined;
  return true;
}
// (Lot S1-1d) les mots de la cellule (x, y) : « de ton corps », ou le nom de la souche qui la tient ; gardés par calibre et souche
const MOTS_AUTRE = memoire((calibre, plein, souche) => motsCellule(calibre, plein, nomSouche(souche)));
function motsDeCellule(vue, x, y, l) {
  const org = vue.proprio[y * vue.W + x];
  return org > 0 && org !== JOUEUR ? MOTS_AUTRE(l.calibre | 0, l.biomasse > 0 ? 1 : 0, soucheDe(vue, org) | 0) : motsCellule(l.calibre, l.biomasse);
}
/**
 * (Lot I4, § 3.2) [Confirmer] du fantôme est-il grisé ? Comme le contrôle le refuse : un Troc dont le champ 45 ne porte
 * pas l'aperçu (code traiter, rivale, k1, x, k2), ou un refus prévu ; un Tribut, un Pacte, une Fusion ou Accepter dont
 * l'aperçu porte un refus prévu. Les autres actes : jamais (le comportement des lots I1 à I3).
 */
// (lot V1, joueur neuf, M2) le nom de l'acte d'un aperçu : celui du bouton qui l'a ouvert, null pour les autres
// ; (sprint S1, lot S1-1d, § 3.3 point 5) la Poussée, [Rétracter] et [Trancher] aussi
const NOMS_ACTES_FANTOME = { mordre: 'morsure', pousser: 'poussee', rendre: 'retracter', couper: 'trancher' };
export const nomActeFantome = c => NOMS_ACTES_FANTOME[c.type] !== undefined ? texteBouton(NOMS_ACTES_FANTOME[c.type])
  : c.type === 'traiter' && (c.acte === 'devorer' || c.acte === 'epargner') ? texteBouton(c.acte) : null;
// (décision 154 f) la feuille d'une rivale, d'une de ses structures ou de ses épingles, ouverte par un toucher à côté d'elle
// (controle.js, garderSol), offre l'Appel à l'endroit touché tant qu'il est libre ; (163 b) sur un flocon qu'elle couvre, l'Appel à sa
// cellule libre, ou le bouton gris et sa cause. Rend les décisions à ajouter (visee.js, appelDuSol)
function appelIci(vue, feuille, notions, causes) {
  const a = notions.includes('appel') ? appelDuSol(vue, feuille.sol ?? null) : null;
  if (a === null) return [];
  if (a.cible !== null) return [{ nom: a.nom, texte: texteBouton(a.nom) }];
  causes.push(texteRefus(COMMANDES.appeler, refusCouvert(vue, feuille.org)));
  return [{ nom: a.nom, texte: texteBouton(a.nom), inactif: true }];
}

/**
 * (Sprint S1, lot S1-1d, § 3.3 point 5) Ce que dit l'aperçu `c`, lu aux champs 22, 30 et 31 : son acte et les quatre termes nommés,
 * puis, à la ligne, qui meurt (par propriétaire), ce qui tombe, l'Humeur et le jeton ; « Morsure · Fantôme 40 % » tant qu'il se
 * calcule. Avant : « Morsure · + 23 − 8 − 1 − 2 = + 12 · 8 meurent · 3 tombent ».
 * (Décision 172 c, point 1) Tout y est ce que l'acte change, sans ce qui serait arrivé de toute façon (fantome.js) : « Trancher · effet : Revenu + 3 ».
 * (Décision 168 c) Une Morsure qui ne prendra pas une cellule en 15 s (champ 45, fantome.js) le dit d'abord : MORSURE_TIENT, puis ses chiffres.
 * (S1-2c3, décision 173 a, 2) Elle ne compte plus alors qui meurt : « meurent : 2 à toi · 1 à Azur », les morts d'un pouls, disait que la Morsure
 * prend, deux lignes sous « Elle tient ici » ; ce qui tombe, l'Humeur et le jeton restent.
 */
export function texteFantome(vue, c, appels = null) {
  const nom = nomActeFantome(c), A = vue.pause, F = vue.additionFantome, tient = neprendPas(vue, c);
  // (décision 236 b) une coupe dit d'abord qui est coupé ; forme d'avant : « Trancher », pour ton bras comme pour celui d'Azur
  const tete = c.type === 'couper' ? `${quiEstCoupe(soucheCoupee(vue, c))} · ` : nom ? `${nom} · ` : '';
  if (!(A && A[1] === 2)) return `${tete}${fantomeEnCalcul(Math.round((A ? A[2] : 0) / 10))}`;
  const Q = vue.proprio;
  const parSouche = bit => {
    const l = new Map();
    for (let i = 0; i < vue.N; i++) if ((vue.fantome[i] & bit) !== 0 && Q[i] !== PROPRIO_MUR && Q[i] > 0) l.set(Q[i], (l.get(Q[i]) ?? 0) + 1);
    return [...l].sort((a, b) => a[0] - b[0]).map(([org, n]) => ({ n, nom: org === JOUEUR ? null : nomSouche(soucheDe(vue, org)) }));
  };
  const morts = parSouche(1), sauves = tient ? [] : parSouche(FANTOME_SAUVEE);   // (194 f) une Morsure qui ne prend rien n'en compte aucune, comme ses morts (173 a)
  // (décision 218 c) ce que cette coupe fait de son cœur, avant le compte des morts : la trame le porte, l'écran le dit
  const dire = c.type === 'couper' && vue.repasPhrase !== undefined ? DIRES_LAME[vue.repasPhrase[0]] ?? '' : '';
  const autres = consequencesFantome({ morts: tient ? [] : morts, sauves, total: tient ? 0 : Math.round(F[AF_MEURENT]), tombent: Math.round(F[AF_TOMBENT]), ...humeurDeLActe(vue, c, Math.round(F[AF_HUMEUR])), jeton: jetonDeLActe(c) });
  const suite = dire && autres ? `${dire} · ${autres}` : dire || autres;
  // (décision 184 b) une Poussée se paie au Trésor, hors des quatre termes du pouls : son prix d'abord ; (182 c) celui du chemin qu'elle fera (champ 56)
  const P = PP_APERCU * PP_LARGEUR, n = c.type === 'pousser' ? vue.cheminsPoussee[P + PP_N] : 0;
  // (T2b-4, 197 f) le trajet du cœur se paie au Trésor, hors des termes du pouls : « ton sucre ne change pas » se lisait à côté de « 38 S » ; sous un demi S aussi, comme les termes s'arrondissent
  const termes = c.type === 'deplacerCoeur' && Math.max(Math.abs(F[0]), Math.abs(F[1]), Math.abs(F[2]), Math.abs(F[3])) < 0.5 ? GAIN_INCHANGE : c.type === 'pousser' ? effetPoussee(n, n * vue.cheminsPoussee[P + PP_PRIX] / 1000, F[0], F[1], F[2], F[3]) : effetNomme(F[0], F[1], F[2], F[3]);
  // (décision 190 h) une coupe qui tue laisse une plaie où rien ne naît, chez toi non plus : le joueur neuf l'apprenait quand ses bras s'y arrêtaient
  const plaie = c.type === 'couper' && (morts.length > 0 || F[AF_MEURENT] > 0) ? `\n${PLAIE_DE_COUPE}` : '';
  // (T2b-1b, 5) [Rétracter] : les cellules qui partent, et ce que leur fonte rend au corps (champ 45). (T3-2) Les quatre termes ne s'y ajoutent plus : ce sont ceux du premier pouls de la fonte, et leurs
  // (T2b-20, 257 b) et de quel côté de ton cœur, et l'Appel qui renverrait ce bras (`appels` : ceux que le contrôle offre de lever ; sans lui, retrait.js)
  // Pertes, la chair qui brûle, sont déjà ôtées de ce qui est rendu. Forme d'avant : « Rétracter · Pertes : 3 S de plus », sur la ligne du dessus
  const R = vue.apercuActe, retrait = lireRetrait(vue, c), renvoient = appels ?? retrait.appels, rentre = c.type === 'rendre' && R !== undefined && R[AA_CODE] === COMMANDES.rendre && R[AA_X] > 0 ? `${effetRetracter(R[AA_X], R[AA_K1] / 1000, retrait.cote)}${suiteRendu(R)}${renvoient.length > 0 ? `\n${renverra(renvoient.map(a => a.rang))}` : ''}` : '';
  // (T3-3, décision 242 b) une coupe qui fait naître un second cœur le dit avant : champ 45, le pouls joué
  const promis = c.type === 'couper' && R !== undefined && R[AA_CODE] === COMMANDES.couper && R[AA_K1] > 0 ? `\n${secondPromis(soucheCoupee(vue, c), Math.round(R[AA_K1] / 10), R[AA_X] === 1)}` : '';
  return `${tient ? `${MORSURE_TIENT}\n` : ''}${rentre || `${tete}${termes}`}${suite ? `\n${suite}` : ''}${promis}${plaie}`;
}
// (T3-3) ce que ce bras rendu change ensuite : prévu sans nombre tant que l'aperçu ne le sait pas, puis en nombre ; rien quand le gain n'y perd pas un S
function suiteRendu(R) {
  const mange = (R[AA_Y] & RENDRE_MANGE) !== 0, n = Math.round(-R[AA_COUT] / 1000);
  return (R[AA_Y] & RENDRE_SU) === 0 ? (mange ? `\n${BRAS_NOURRIT}` : '') : n >= 1 ? `\n${apresRendu(n, mange)}` : '';
}
// (Décision 182 b) ce qu'un refus de Poussée sait de ce qui bouche son chemin (controle.js, `detail`) : le tic où la plaie se referme, ou la rivale
const detailRefus = (vue, r) => ({ detail: r.detail ?? 0, tic: vue.tic, souche: r.raison === RAISONS.rivaleDevant && r.detail > 0 ? soucheDe(vue, r.detail) : 0 });
// (Décision 190 h) [Épargner] pose l'Humeur (traiter.js) : l'aperçu dit d'où à où, comme son bouton. Avant, l'écart d'un pouls joué, « Humeur + 12 » quand
// elle passait de − 10 à + 3 : à la fin de ce pouls, la rivale qui chevauche ton corps en perd 1.
// (Décision 244) À l'acte I, sans chiffre : le seuil passé, où elle se met à viser ton cœur, ou cesse. Formes d'avant : « Humeur − 3 », « Humeur de − 10 à + 3 », qui restent à l'acte II.
function humeurDeLActe(vue, c, ecart) {
  const r = c.cible > JOUEUR ? feuilleRivale(vue, c.cible) : null, epargne = r !== null && c.type === 'traiter' && c.acte === 'epargner';
  if (r !== null && relationsDe(vue, c.cible) === null) return { rancune: rancuneApres(r.souche, r.humeur, epargne ? apresEpargner(r.humeur) - r.humeur : ecart) };
  return { humeur: ecart, humeurVa: epargne ? humeurEpargnee(r.humeur) : '' };
}
/** (Décision 168 c) Le S d'une petite cellule prise à Azur au contact : la moitié de ce qu'elle porte va à qui la mord (contact.js), 0,38 au médian de cent
 * cellules touchées. Un peu dessous : 2 avertissements faux sur ces cent Morsures, 6 à 0,385 (docs/v2/s1/releves/s2c2-morsures.jsonl). */
export const CELLULE_PRISE = 0.3;
// (décision 186 c) une Morsure hors de portée dont l'aperçu dit déjà le S qu'elle prendra au bout de 15 s : ton corps pousse jusqu'à elle. Un bout délié y mord
// déjà, et meurt : sa phrase reste
const yArrive = (vue, c, defaut) => {
  const A = vue.apercuActe;
  return defaut !== 'delie' && c.type === 'mordre' && A !== undefined && A[AA_CODE] === COMMANDES.mordre && A[AA_RAISON] === 0 && A[AA_Y] > 0 && A[AA_K1] >= 1000 * CELLULE_PRISE;
};
// (décision 189 a) l'aperçu ne sait pas encore ce que la Morsure prendra : le champ 45 est vide, à un autre acte, ou à elle sans ses 15 s ; refusée, il n'y a rien à savoir
const enCalcul = vue => { const A = vue.apercuActe; return A !== undefined && (A[AA_CODE] !== COMMANDES.mordre || (A[AA_RAISON] === 0 && !(A[AA_Y] > 0))); };
/** Ce que l'aperçu dit d'une Morsure hors de portée ; `defaut` : defautPortee, non nul. « Trop loin » attend qu'il ait calculé (décision 189 a). */
export const texteLoin = (vue, c, defaut) => (yArrive(vue, c, defaut) ? MORSURE_ARRIVE : defaut === 'loin' && enCalcul(vue) ? MORSURE_CALCUL : DEFAUTS_MORSURE[defaut]);
const neprendPas = (vue, c) => {
  const A = vue.apercuActe;
  return c.type === 'mordre' && A !== undefined && A[AA_CODE] === COMMANDES.mordre && A[AA_RAISON] === 0 && A[AA_Y] > 0 && A[AA_K1] < 1000 * CELLULE_PRISE;
};
// ce que l'acte prend à un jeton : la Morsure le tient tant qu'elle mord (intention.js, poserMorsure : sans fin), une Poussée
// 1 pouls (poussee.js, 60 tics), une coupe chez une autre souche 3 pouls (coupe.js, COUPE.immobilisation 180 tics)
// (236 b) la souche que coupe cette Lame ; 0, le joueur
const soucheCoupee = (vue, c) => (c.cible > 0 && c.cible !== JOUEUR ? soucheDe(vue, c.cible) : 0);
const jetonDeLActe = c => c.type === 'mordre' ? 'morsure' : c.type === 'pousser' ? 1 : c.type === 'couper' && c.cible > 0 && c.cible !== JOUEUR ? 3 : 0;
export function confirmerInactif(vue, c) {
  if (!c || vue.apercuActe === undefined) return false;
  const A = vue.apercuActe;
  if (c.type === 'traiter' && c.acte === 'troc') {
    return !(A[AA_CODE] === COMMANDES.traiter && A[AA_CIBLE] === c.cible && A[AA_K1] === c.k1 && A[AA_X] === c.x && A[AA_K2] === c.k2 && A[AA_RAISON] === 0);
  }
  const echange = (c.type === 'traiter' && (c.acte === 'tribut' || c.acte === 'pacte' || c.acte === 'fusionner')) || c.type === 'accepter';
  if (!echange) return false;
  return A[AA_CODE] === COMMANDES[c.type] && A[AA_CIBLE] === (c.type === 'accepter' ? c.rivale : c.cible) && A[AA_RAISON] !== 0;
}
// (lot I4) les actes d'échange de la feuille de la rivale, dans l'ordre du § 2.3 ; le genre 11 du champ 24, la proposition
const ACTES_ECHANGE = Object.freeze(['troc', 'tribut', 'pacte', 'fusionner']), GENRE_PROPOSITION = 11;
// (lot I4c, décision 141 d ; U1-13, U1-14) une feuille d'I4 sous la grammaire d'U1 : `u1` (data-u1 de la page : la ligne
// en mots d'abord, les boutons signe et mot de --bouton px) ; chaque décision reçoit son signe et son mot (SIGNES_ECHANGE,
// sinon ceux que la feuille lui a donnés)
function enU1(f) {
  f.u1 = true;
  for (const d of f.decisions) {
    const sm = SIGNES_ECHANGE[d.nom];
    if (d.signe === undefined && sm !== undefined) { d.signe = sm[0]; d.mot = sm[1]; }
  }
  return f;
}
// (Sprint S1, lot S1-1d, § 3.4) Ce que dit une épingle que rien ne sert : le rang de la première servie (« l'épingle 1 passe
// d'abord »), ou que rien ne pousse encore, si sa feuille n'en dit pas déjà la cause (`dite`, 208) ; null si elle est servie, sans ligne au champ 50, ou si elle n'attire rien.
function sansService(vue, numero, dite = false) {
  const T = vue.ordres, r = ligneEpingle(vue, numero);
  if (T === undefined || r < 0 || T[r * OR_LARGEUR + OR_SERVIE] !== 0) return null;
  const type = vue.epingles[r * EP_LARGEUR + EP_TYPE];
  if (type === TYPES_EPINGLE.relier && passageDe(vue, r).ouvert) return null;   // (164 f) un passage ouvert ne pousse plus : il n'attend rien
  if (type === TYPE_MORSURE || (type === TYPES_EPINGLE.tenir && !tenirAttire(vue, vue.epingles[r * EP_LARGEUR + EP_X], vue.epingles[r * EP_LARGEUR + EP_Y]))) return null;
  // (décision 157 l) celle qui porte « d'abord » passe la première, servie ou non ; sinon la première servie
  let premiere = 0;
  for (const c of [OR_DABORD, OR_SERVIE]) for (let k = 0; k < EP_LIGNES && premiere === 0; k++) if (vue.epingles[k * EP_LARGEUR + EP_NUMERO] !== VIDE && T[k * OR_LARGEUR + c] > 0) premiere = k + 1;
  return dite && (premiere === 0 || premiere === r + 1) ? null : ligneSansService(r + 1, premiere);
}
// (241 a) une autre épingle que celle de la ligne `r` attire-t-elle ton corps ?
function autresAppels(vue, r) { for (let k = 0; k < EP_LIGNES; k++) if (k !== r && vue.epingles[k * EP_LARGEUR + EP_NUMERO] !== VIDE && vue.ordres[k * OR_LARGEUR + OR_SERVIE] >= 0 && vue.epingles[k * EP_LARGEUR + EP_TYPE] !== TYPE_MORSURE) return true; return false; }
// (Lot S1-1d, § 3.3 point 5) La force et la tenue (champ 34) au contact de la rivale `org` : la cellule touchée si elle y est, sinon
// la plus pressée ; null sans contact.
function contactRivale(vue, org, x, y) {
  const I = vue.contactIndices, F = vue.contactForces;
  if (I === undefined || F === undefined) return null;
  if (Number.isInteger(x) && Number.isInteger(y) && dedans(vue, x, y)) {
    const i = y * vue.W + x, c = contactDe(vue, i, travailContact);
    if (vue.proprio[i] === org && c.ligne >= 0) return { pression: c.pression, tenue: c.tenue, ici: true };
  }
  let l = -1, mieux = -Infinity;
  for (let k = 0; k < I.length; k++) {
    if (I[k] === VIDE || I[k] < 0 || vue.proprio[I[k]] !== org) continue;
    const d = F[k * CT_LARGEUR + CT_PRESSION] - F[k * CT_LARGEUR + CT_TENUE];
    if (d > mieux) { mieux = d; l = k; }
  }
  return l < 0 ? null : { pression: F[l * CT_LARGEUR + CT_PRESSION], tenue: F[l * CT_LARGEUR + CT_TENUE], ici: false };
}
const travailContact = {}, PLAIE_HATEE = {};
function feuilleJ2(vue, feuille, { notions, actes = ['devorer', 'epargner'], u1 = false, pause = false, besoins = false, seuilPoussee = 5, attendus = AUCUNE, arrets = AUCUNE, causes: retenus = AUCUNE, gain = null, coeurCourt = false, versSortie = null, reglages = null, verrous = null, hate = false }) {
  const ouverte = n => notions.includes(n), decision = nom => ({ nom, texte: texteBouton(nom) });
  // (décision 155 d) l'offre lit le même refus que la commande (offre.js) : la décision `nom` est offerte, grisée avec sa cause
  // écrite dans `causes`, ou absente (JAMAIS)
  const causes = [];
  const offrir = (decisions, nom, commande, raison, detail = 0) => {
    if (raison === JAMAIS) return;
    if (raison === 0) { decisions.push(decision(nom)); return; }
    decisions.push({ ...decision(nom), inactif: true });
    // (décision 172 c) le bras d'une Morsure ne se conseille que s'il y en a un
    const cause = causeBouton(texteBouton(nom), texteRefus(commande, raison, seuilPoussee, raison !== RAISONS.horsTerritoire || brasDeMorsure(vue), null, detailRefus(vue, { raison, detail })));
    if (!causes.includes(cause)) causes.push(cause);
  };
  // (266 d) [Hâter] la plaie de la case de la fiche : le bouton dit ce qu'il prend, la ligne ce qu'il ôte ; ses nombres courent dans le bouton même (`vif` : ecran-j2.js). Grisé : le Trésor vide, et pourquoi, ou un [Hâter] qui vient de partir
  const haterPlaie = decisions => {
    const o = offrePlaie(vue, feuille.x, feuille.y, PLAIE_HATEE); if (o === null) return decisions;
    causes.push(o.s === 0 ? causeBouton(HATER, texteRefus(COMMANDES.hater, RAISONS.tresorVide)) : lignePlaie(motPlaie(o.avant), o.apres));
    decisions.push({ nom: 'haterIci', texte: boutonPlaie(o.s, o.entier), inactif: o.s === 0 || hate, vif: true }); return decisions;
  };
  const avec = (f, decisions) => ({ genre: feuille.genre, vu: [f.vu].flat(), pourquoi: [f.pourquoi, causes].flat(), decision: decisions[0] ?? null, decisions });
  switch (feuille.genre) {
    case 'forme': {   // (T2b-4, 193 c) une forme que l'écran nomme sans décision à y prendre : ce que c'est (textes/formes.js). Forme d'avant : sa puce se touchait, et rien ne s'ouvrait
      const r = ligneForme(vue, feuille.numero, feuille.t);
      return r < 0 ? null : { genre: 'forme', vu: [nomJ2(vue, r)], pourquoi: [phraseForme(feuille.t)], decision: null, decisions: [] };
    }
    case 'structure': {
      const base = feuilleDe(vue, feuille);
      if (!base) return null;
      // (lot U1d, U1-13 ; audit M2) sous u1, la phrase de cause sans « en amont »
      if (u1) {
        const rs = ligneStructure(vue, feuille.numero, feuille.t), S = vue.structures;
        base.pourquoi = [phraseCauseU1(causeDe(vue, S[rs * ST_LARGEUR + ST_X], S[rs * ST_LARGEUR + ST_Y]))];
      }
      const r = ligneStructure(vue, feuille.numero, feuille.t), decisions = [];
      // (T2b-1b, 5) sur un bras qui ne mène à rien, [Rétracter] rentre le bras entier, et la feuille le dit d'abord (controle.js)
      const mort = ouverte('rendre') ? feuille.branche ?? null : null;
      if (mort !== null) base.vu = [ligneBrasMort(mort.n), ...base.vu];
      // (T3-2, décision 242 b) ton cœur est sur cette forme : touchée loin de lui, son côté seul se rend. Forme d'avant : [Rétracter] absent, sans un mot
      const part = feuille.part ?? null, dessus = ouverte('rendre') && mort === null && coeurDansEmpreinte(vue, r);
      if (dessus && part !== null && (part.loin || part.ailleurs)) base.pourquoi = [part.loin ? UN_COTE : SUR_TON_COEUR, ...[base.pourquoi].flat()];
      if (ouverte('rendre') && (!dessus || part?.loin === true)) decisions.push(decision('retracter'));
      // (décision 155 d) sans veine sous la puce, il n'y a rien à trancher : le bouton ne faisait rien, sans un mot
      if (ouverte('coupe') && r >= 0 && normaleA(vue, vue.structures[r * ST_LARGEUR + ST_X], vue.structures[r * ST_LARGEUR + ST_Y]) !== null) decisions.push(decision('trancher'));
      return { ...base, decision: decisions[0] ?? null, decisions };
    }
    case 'epingle': {
      const base = feuilleDe(vue, feuille);
      if (!base) return null;
      const decisions = [decision('lever')];
      // (lot I5-carmin-b, décision 145 h, voie P2) [Remplacer], la notion appel ouverte ; la feuille qui attend la cible le dit
      if (ouverte('appel')) decisions.push(decision('remplacerEpingle'));
      // (sprint S1, lot S1-1b, § 3.2) [Tenir], sauf sur une Morsure ou une épingle Tenir ; une épingle Tenir du corps n'attire
      // rien : la Poussée n'y mène pas (poussee.js la refuse)
      const l = ligneEpingle(vue, feuille.numero) * EP_LARGEUR, type = l >= 0 ? vue.epingles[l + EP_TYPE] : 0;
      // (lot S1-1d, § 3.2) [D'abord], posé deux fois il s'ôte : la même commande au clavier (F) et à deux touchers
      // (décision 155 d) forme d'avant : [D'abord] sur toute épingle, [Tenir] sauf sur une Morsure ou une épingle Tenir, [Poussée]
      // sauf sur une épingle Tenir du corps, Morsure comprise (D3)
      if (ouverte('priorite')) offrir(decisions, 'dabord', COMMANDES.prioriser, refusDabord(vue, feuille.numero, appelsEnRoute(vue, attendus)));
      if (ouverte('tenir')) offrir(decisions, 'tenir', COMMANDES.remplacer, refusTenir(vue, feuille.numero));
      if (ouverte('poussee')) offrir(decisions, 'poussee', COMMANDES.pousser, refusPoussee(vue, feuille.numero, seuilPoussee), detailPoussee(vue, feuille.numero));
      if (feuille.cible === 'attente') base.pourquoi = [LIGNES_REMPLACER[type] ?? LIGNE_REMPLACER, ...base.pourquoi];
      // (sprint S1, lot S1-1d, § 3.4) une épingle que rien ne sert (OR_SERVIE = 0 au champ 50) dit laquelle passe d'abord
      // (décision 183) ce qui arrête son bras, d'abord, et quoi faire : le mot de l'étiquette (ressenti.js, modele.arrets)
      // (208) avant que la carte le dise, ce qui le retient déjà, si rien ne le sert ou si son compte court : la phrase de la souris (signes.js)
      const retenu = retenus.find(a => a.numero === feuille.numero) ?? null, arret = arrets.find(a => a.numero === feuille.numero), O = vue.ordres, b = l / EP_LARGEUR * OR_LARGEUR, court = O !== undefined && l >= 0 && O[b + OR_SANS_PROGRES] >= SANS_PROGRES;
      const fond = arret === undefined && retenu !== null && (court || retenu.cause === 'seule' || O[b + OR_SERVIE] === 0) ? retenu : undefined;
      // (237 a, 241 a) le mot de la carte, en entier, et quoi faire quand une autre épingle prend le sucre
      const mot = retenu !== null && (retenu.mot ?? null) !== null ? ligneDuBras(arret ?? null, retenu) : null, cause = mot ?? arret ?? fond;
      const sans = cause?.cause === 'dabord' ? null : sansService(vue, feuille.numero, fond !== undefined || mot !== null);   // (190 b) sans le redire
      if (sans !== null) base.pourquoi = [...base.pourquoi, sans];
      if (mot !== null) base.pourquoi = [conseilDe(vue, phraseFeuille(mot, retenu, { bouton: decisions.some(x => x.nom === 'dabord' && !x.inactif), court, autres: autresAppels(vue, l / EP_LARGEUR), tic: vue.tic, souche: soucheDe(vue, mot.org) })), ...base.pourquoi];
      else if (cause !== undefined) base.pourquoi = [conseilDe(vue, (arret !== undefined || court ? phraseArret : phraseAttente)(cause, vue.tic, soucheDe(vue, cause.org))), ...base.pourquoi];
      // (décision 212 a) elle suit le cœur d'une rivale, ou l'a perdu de vue : d'abord
      const suit = l >= 0 ? suitCoeur(vue, l / EP_LARGEUR) : -1;
      if (suit >= 0) base.pourquoi = [suitSonCoeur(suit === 1, coeurSuivi(vue, vue.epingles[l + EP_X], vue.epingles[l + EP_Y], l / EP_LARGEUR)), ...base.pourquoi];
      // (décision 163 e) ce que la Poussée offerte coûtera à cet instant ; avant, la feuille ne parlait que des 5 S qu'il faut
      // (décision 194 f) et ce que [D'abord] offert ôtera aux autres bras ; déjà donné à celle-ci, il ne ralentit plus personne : il s'ôte
      const lents = feuille.numero !== epinglePremiere(vue) && decisions.some(x => x.nom === 'dabord' && !x.inactif) ? brasRalentis(vue, feuille.numero) : 0;
      if (lents > 0) causes.push(dabordRalentit(lents));
      // (182 a) le prix d'une cellule, et combien le Trésor en paie : son chemin est à l'aperçu
      const paie = decisions.some(x => x.nom === 'poussee' && !x.inactif) ? cellulesDePoussee(vue, feuille.numero) : null;
      if (paie !== null) causes.push(coutPoussee(paie));
      if (causes.length > 0) base.pourquoi = [...base.pourquoi, ...causes];
      return { ...base, decision: decisions[0] ?? null, decisions };
    }
    // (T2b-1b, 4) la croix d'une rupture : ce que [Relier] y fera, son prix ; l'Appel ordinaire reste à côté
    case 'rupture': {
      const a = ouverte('appel') ? appelDuSol(vue, feuille.sol ?? null) : null;
      // (249 b) sans Appel libre : l'Appel qu'il reprend, ou les Morsures qui les tiennent tous ; à la question, rien ne change
      const n = feuille.couture.cellules, q = feuille.prise ?? null, mordent = q !== null && q.mordent > 0; if (mordent) causes.push(`${appelsMordent(q.mordent)}.`);
      return avec(q !== null && !mordent ? feuilleReprise(n, q.rang) : feuilleCouture(n), haterPlaie([mordent ? { ...decision('recoudre'), inactif: true } : decision('recoudre'), ...(a !== null && a.cible !== null ? [decision(a.nom)] : [])]));   // (266 d) les deux attendraient sa plaie
    }
    // (266 d) la plaie d'une coupe : son temps ; [Appel ici] d'abord (271), c'est ce que ce toucher faisait
    case 'plaie': {
      const o = offrePlaie(vue, feuille.x, feuille.y, PLAIE_HATEE); if (o === null) return null;   // (T2b-25) avecAppelIci met [Appel ici] devant
      return avec({ vu: titreBulle('plaie'), pourquoi: phraseSousTitre('plaie', 0, phrasePlaie(o.avant)) }, haterPlaie([]));
    }
    // (T2b-1b, 5) un bras de ton corps, sans forme sous le doigt
    case 'branche': {
      // (254 b 3, 257) un bras vivant aussi, ou pourquoi il ne se rétracte pas (retrait.js) ; touché à côté de lui, ou sur un trou étroit, l'Appel ici reste offert
      const a = ouverte('appel') ? appelDuSol(vue, feuille.sol ?? null) : null, f = feuille.refus !== null ? REFUS_BRAS[feuille.refus] : feuille.vif ? feuilleBras({ ...feuille, appels: feuille.appels.map(q => q.rang) }) : feuilleBranche(feuille.n);
      return avec(f, [...(feuille.refus === null && ouverte('rendre') ? [decision('retracter')] : []), ...(a !== null && a.cible !== null ? [decision(a.nom)] : [])]);
    }
    case 'rivale': {
      const r = feuilleRivale(vue, feuille.org);
      if (!r) return null;
      const aMerci = merciDeToi(vue, feuille.org) !== null, decisions = [];
      if (ouverte('morsure')) decisions.push(decision('morsure'));
      if (ouverte('traiter') && aMerci) decisions.push(decision('traiter'));
      // (164 a) le toucher douteux, sur un flocon et sur elle : l'Appel au flocon d'abord
      decisions[feuille.sol?.dabord === true ? 'unshift' : 'push'](...appelIci(vue, feuille, notions, causes));
      // (lot I4, § 2.3) à l'acte II (le champ 39 porte la rivale) : Humeur, Pacte, Front commun, besoins ; les actes
      // d'échange selon les notions ouvertes
      const rel = relationsDe(vue, feuille.org);
      // (sprint S1, lot S1-1d, § 3.3 point 5, § 3.4) des mots, la force et la tenue au contact ; les chiffres bruts des pulsions à
      // la lentille Besoins seulement, dans les deux dispositions (avant, sans u1, « Voracité … », « U … · prix … »)
      if (rel === null) {
        const f = texteRivale({ ...r, aMerci: aMerci || r.aMerci, u1: true, besoins, repas: repasDeLaRivale(vue, r.souche, feuille.x, feuille.y), contact: contactRivale(vue, feuille.org, feuille.x, feuille.y), cache: r.souche === SOUCHE_AZUR && !aMerci && !r.aMerci && coeurCache(vue) });
        // (décision 203 d) touchée sur son cœur, sur une part promise à un second cœur, ou sur lui : les lignes de cet endroit, à la place de celles du front et de son tempérament
        const ici = aMerci || r.aMerci ? null : pourquoiIci(vue, feuille.org, r.souche, feuille.x, feuille.y);
        if (ici !== null) { const repas = ici.reste ? null : repasDeLaRivale(vue, r.souche, feuille.x, feuille.y); f.pourquoi = repas === null ? ici.lignes : [repas, ...ici.lignes]; }
        // (décision 172 c, point 5) la cellule touchée est grise : ce qu'elle est, d'abord
        if (feuille.x >= 0 && feuille.y >= 0 && estReste(vue, feuille.y * vue.W + feuille.x)) f.pourquoi = [phraseReste(r.souche, resteUse(vue, feuille.y * vue.W + feuille.x)), ...f.pourquoi];
        return avec(f, decisions);
      }
      for (const n of ACTES_ECHANGE) if (ouverte(n)) decisions.push(decision(n));
      return enU1(avec(feuilleRivaleActe2({ ...r, aMerci: aMerci || r.aMerci, repas: repasDeLaRivale(vue, r.souche, feuille.x, feuille.y) }, rel, vue.tic), decisions));
    }
    // (lot I4, § 3.2) la feuille de Troc, étapes 1 à 5 (l'état du contrôle) ; les chiffres des champs 11, 23, 31, 39, 45
    case 'troc': {
      const r = feuilleRivale(vue, feuille.org), rel = relationsDe(vue, feuille.org);
      if (!r || rel === null) return null;
      const contact = contactAvec(vue, feuille.org) >= 0, K = nutrimentsEnJeu(vue), h = coeurQuiTraite(vue, feuille.org), e = feuille.etape;
      const A = vue.apercuActe, yA = trocApercu(vue, feuille), raison = yA === undefined ? 0 : A[AA_RAISON];
      const t = feuilleTroc(feuille, { souche: r.souche, contact, yApercu: yA === undefined ? null : A[AA_Y], raison, humeurFantome: vue.additionFantome[AF_HUMEUR], humeur: r.humeur, besoins: rel.besoins });
      const decisions = [], retour = decision('retour');
      if (e >= 2 && e <= 4) decisions.push(retour);
      for (let k = 0; k < K && e <= 3; k++) {
        // (lot I4c) le signe : la lettre du nutriment ; le mot : son aperçu
        if (e === 1) { const ap = TEXTES_TROC.tresorDonne(tresorCoeur(vue, h, k)); decisions.push({ nom: 'donne', k, texte: NUTRIMENTS_LETTRES[k], apercu: ap, signe: NUTRIMENTS_LETTRES[k], mot: ap, ...(contact ? {} : { inactif: true }) }); }
        else if (e === 3 && k !== feuille.k1) { const ap = k === 0 ? TEXTES_TROC.tresorRivale(r.tresor) : TEXTES_TROC.besoinRivale(rel.besoins[k]); decisions.push({ nom: 'demande', k, texte: NUTRIMENTS_LETTRES[k], apercu: ap, signe: NUTRIMENTS_LETTRES[k], mot: ap, ...(contact ? {} : { inactif: true }) }); }
      }
      // (lot I4c) le signe : le montant ; le mot : la lettre du nutriment donné
      if (e === 2) MONTANTS_ECHANGE.forEach((x, k) => decisions.push({ nom: 'montant', k, texte: String(x), signe: String(x), mot: NUTRIMENTS_LETTRES[feuille.k1] ?? '?', ...(!contact || tresorCoeur(vue, h, feuille.k1) < x ? { inactif: true } : {}) }));
      if (e === 5 && feuille.issue && feuille.issue.genre === 'refus') decisions.push(decision('refaire'));
      return enU1(avec(t, decisions));
    }
    // (lot I4, § 3.1) la feuille du Tribut : un bouton par nutriment en jeu et par montant (k = 3·k1 + rang du montant)
    case 'tribut': {
      const r = feuilleRivale(vue, feuille.org), rel = relationsDe(vue, feuille.org);
      if (!r || rel === null) return null;
      const K = nutrimentsEnJeu(vue), h = coeurQuiTraite(vue, feuille.org), tresors = [], decisions = [];
      for (let k = 0; k < K; k++) {
        tresors.push(tresorCoeur(vue, h, k));
        MONTANTS_ECHANGE.forEach((x, i) => decisions.push({ nom: 'tributMontant', k: k * MONTANTS_ECHANGE.length + i, texte: boutonTribut(x, k), signe: String(x), mot: NUTRIMENTS_LETTRES[k], ...(tresors[k] < x ? { inactif: true } : {}) }));
      }
      return enU1(avec(feuilleTribut({ souche: r.souche, tresors, besoins: rel.besoins }), decisions));
    }
    case 'structureAutre': {
      const l = structureAutreDe(vue, feuille.org, feuille.numero);
      if (!l) return null;
      const souche = feuilleRivale(vue, l.org)?.souche ?? l.org;
      const decisions = [], norme = Math.hypot(l.nx, l.ny) || 1;
      if (ouverte('coupe')) offrir(decisions, 'trancher', COMMANDES.couper, refusCoupe(vue, segmentCoupe(l.x, l.y, l.nx / norme, l.ny / norme, l.org), l.x, l.y));
      decisions.push(...appelIci(vue, feuille, notions, causes));
      return avec(feuilleStructureAutre({ souche, t: l.t, c: l.c, longueur: l.longueur, gisements: l.gisements, cellules: l.cellules }), decisions);
    }
    case 'epingleRivale': {
      const e = epinglesRivales(vue), l = feuille.rang < e.n ? e.lignes[feuille.rang] : null;
      if (!l || l.org !== feuille.org) return null;
      const ici = appelIci(vue, feuille, notions, causes);
      // (lot I4, § 2.3) l'épingle avec proposition (genre 11) : la proposition du champ 39 ; [Accepter] dans sa fenêtre
      if (l.genre === GENRE_PROPOSITION) {
        const r = feuilleRivale(vue, l.org), rel = relationsDe(vue, l.org), propose = rel !== null ? rel.propose : null;
        if (r) return enU1(avec(feuilleProposition(r, propose), propose !== null && ouverte('troc') ? [decision('accepter'), ...ici] : ici));
      }
      const souche = feuilleRivale(vue, l.org)?.souche ?? l.org;   // (164 d) la parade du moment, selon tes Appels libres
      const coupe = ouverte('coupe') && seTranche(l.genre, l.cible) ? parade(vue, l.org, l.x, l.y).raison : null, decisions = [];   // (215 d) [Trancher] : le geste même des ciseaux
      if (coupe !== null) offrir(decisions, 'trancher', COMMANDES.couper, refusParade(coupe));
      return avec(feuilleEpingleRivale({ souche, genre: l.genre, x: l.x, y: l.y, decompte: l.decompte, libres: jetonsVus(vue).libres, faim: vientMangerLa(vue, l, souche), coupe, cible: l.cible }), [...decisions, ...ici]);
    }
    case 'traiter': {
      const r = feuilleRivale(vue, feuille.org), m = merciDeToi(vue, feuille.org);
      if (!r) return null;
      const ouverts = ouverte('traiter') ? ['devorer', 'epargner'].filter(a => actes.includes(a)) : [];
      if (u1) {
        // (lot U1c, U1-11 ; maquette contact-2-merci-823) deux cartes côte à côte, chacune avec son effet (son aperçu)
        const t = feuilleTraiterCartes({ souche: r.souche, reste: m ? m.decompte : 0, cellules: r.cellules, tresor: r.tresor, humeur: r.humeur, acte2: relationsDe(vue, feuille.org) !== null });
        const cartes = ouverts.map(nom => ({ nom, texte: texteBouton(nom), apercu: t.effets[nom] }));
        return { ...avec(t, cartes), cartes: true, titre: t.titre, arret: pause ? ARRET_CHOISIS : null };
      }
      const decisions = ouverts.map(decision);
      return avec(feuilleTraiter({ souche: r.souche, reste: m ? m.decompte : 0, cellules: r.cellules, tresor: r.tresor, humeur: r.humeur }), decisions);
    }
    case 'gisement': {
      // (J3, lot I1, § 2.3) le gisement à colonie : champs 7 et 38 ; [Cueillir] [Récolter] [Piller] avec la notion retenue
      const r = ligneGisement(vue, feuille.numero), l = r < 0 ? null : retenueDe(vue, r);
      if (!l) return null;
      const reste = vue.gisements[r * GI_LARGEUR + GI_RESTE];
      const g = { numero: l.numero, reste, cran: l.cran, plafond: l.plafond, colonie: l.colonie, equilibre: l.equilibre, epuisement: l.epuisement, prevu: l.prevu };
      // (décision 82 d) chaque bouton porte son plafond (RE_POULS) et son N* (RE_EQ_0 + cran, champ 38)
      const decisions = ouverte('retenue') ? CRANS_RETENUE.map((nom, k) => {
        const equilibre = equilibreCran(vue, r, k);
        return { nom, texte: BOUTONS_RETENUE[nom], cran: k, plafond: RE_POULS[k], apercu: apercuRetenue(RE_POULS[k]), equilibre, apercuEquilibre: equilibreRetenue(equilibre), tenu: k === (feuille.cranChoisi ?? l.cran) };
      }) : [];
      // (décision 82 f) [Appel] pose l'Appel sur le gisement : le geste du J2 à un toucher de plus, avec ou sans la Retenue
      return { ...avec(feuilleGisement(g), decisions), gisement: g, apercu: { cran: l.cran, prevu: l.prevu, equilibre: l.equilibre }, appel: { nom: 'appel', texte: BOUTON_APPEL } };
    }
    case 'coeur': {
      // (J3, lot I2b, partie 5 § 2.3 et § 3.3) la feuille du cœur : trésor, repu, faim (champ 11) ; [Déplacer le cœur] avec
      // la notion deplacerCoeur ; l'aperçu du fantôme du déplacement (champ 45), la cible attendue ou le refus « hors du
      // corps ». À K = 1 sans la notion, la feuille d'Éveil (la feuille du J2, inchangée).
      const C = vue.coeurs, rang = feuille.rang | 0, b = rang * CO_LARGEUR;
      if (!(feuille.rang >= 0 && feuille.rang < CO_LIGNES) || C[b + CO_X] < 0) return null;
      const decisions = ouverte('deplacerCoeur') ? [{ nom: 'deplacerCoeur', texte: BOUTON_DEPLACER }] : [];
      // (décision 254 c, 2) le conseil de l'Objectif, et son bouton ; sous le verrou de la Garde, grisé avec sa cause
      const conseil = rang === 0 && ouverte('garde') ? conseilSortie(vue, versSortie, reglages) : '';
      if (conseil !== '') { const fin = verrous !== null ? verrous.garde : vue.tableauBord[TB_VERROU], tenue = fin > vue.tic; decisions.push({ nom: 'gardeForte', texte: nomGarde(0), ...(tenue ? { inactif: true } : {}) }); if (tenue) causes.push(causeBouton(nomGarde(0), verrouille(Math.max(1, Math.ceil((fin - vue.tic) / 10))))); }
      if (decisions.length === 0 && nutrimentsEnJeu(vue) < 2) return { ...feuilleDe(vue, feuille), decisions };
      const coeur = { rang, tresor: C[b + CO_TRESOR], plafond: C[b + CO_PLAFOND], repu: (C[b + CO_REPU] & 1) === 1, faim: C[b + CO_FAIM] };
      const A = vue.apercuActe;
      const apercu = A !== undefined && A[AA_CODE] === COMMANDES.deplacerCoeur
        ? { cible: A[AA_CIBLE], pas: A[AA_K1], restants: A[AA_X], duree: A[AA_Y], cout: A[AA_COUT], raison: A[AA_RAISON] } : null;
      const etat = feuille.refus === 'horsCorps' ? 'horsCorps' : feuille.cible === 'attente' ? 'attente' : null;
      const texte = feuilleCoeurActe2({ ...coeur, surplus: vue.bilan[BI_SURPLUS], marche: marcheDuCoeur(vue, rang), ordre: ordreDuCoeur(vue, rang), attend: coeurAttendCorps(vue, rang), coupe: coeurCoupe(vue, rang), libres: vue.jetons[JE_LIBRES], etat, allure: rang === 0 && versSortie !== null ? versSortie.allure : 0, leve: versSortie?.leve === true, conseil,
        apercu: apercu === null ? null : { pas: apercu.pas, restants: apercu.restants, duree: apercu.duree, cout: apercu.cout, auDela: auDelaApercu(vue, apercu.pas), payes: vue.trajets === undefined ? 0 : vue.trajets[TJ_APERCU * TJ_LARGEUR + TJ_COURUS], court: coeurCourt, refus: apercu.raison !== 0, horsCorps: apercu.raison === RAISONS.cibleInvalide, coeur: A[AA_K2] } });
      return { ...avec(texte, decisions), coeur, apercu, trajet: texte.trajet };
    }
    case 'site': case 'organe': {
      // (J3, lot I3, partie 5 § 2.3) le site (germe ou mûr) et l'organe (voué : en construction, actif, étiolé), lus au
      // champ 41 (siteDe) ; la feuille d'un site n'est pas celle d'un organe (le contrôle suit le genre à chaque trame)
      const s = siteDe(vue, feuille.numero);
      if (s === null || (feuille.genre === 'site') !== (s.etat <= ETATS_SITE.mur)) return null;
      const A = vue.apercuActe, code = A !== undefined ? A[AA_CODE] : 0;
      const apercu = (code === COMMANDES.vouer || code === COMMANDES.fermer || code === COMMANDES.ouvrir) && A[AA_K1] === s.rang
        ? { code, site: A[AA_K1], x: A[AA_X], raison: A[AA_RAISON] } : null;
      const decisions = [];
      if (feuille.genre === 'site') {
        // mûr : une carte par vocation offerte dont la notion est ouverte (vouer est ouvert dès qu'une l'est, partie 3 § 2.8)
        if (s.etat === ETATS_SITE.mur) for (let k = 0; k < s.cartes.length; k++) {
          const carte = NOMS_CARTES[s.cartes[k]];
          if (carte && ouverte(carte)) decisions.push({ nom: 'vouer', k, carte, texte: NOMS_VOCATIONS_ECRAN[s.cartes[k]], apercu: EFFETS_VOCATION[s.cartes[k]] });
        }
        // [Nourrir d'abord] avec la notion soin, sauf sous un soin en cours ; grisé sans jeton libre ou sans cellule du corps
        if (ouverte('soin') && !s.soin) {
          const inactif = jetonsVus(vue, jetonsSoin).libres <= 0 || cibleSoin(vue, s.rang) < 0;
          decisions.push({ nom: 'nourrir', texte: BOUTONS_SITE.nourrir, apercu: APERCU_SOIN, ...(inactif ? { inactif: true } : {}) });
        }
        const texte = feuilleSite({ nomType: nomStructure(s.type, 0), etat: s.etat, maturite: s.maturite, cartes: s.cartes, soin: s.soin, apercu });
        return { ...avec(texte, decisions), site: s, apercu };
      }
      if (s.vocation === VOCATIONS_SITE.sphincter && s.etat === ETATS_SITE.actif && ouverte('sphincter')) {
        const nom = s.ferme ? 'ouvrirSphincter' : 'fermerSphincter';
        decisions.push({ nom, texte: BOUTONS_SITE[nom] });
      }
      const texte = feuilleOrgane({ vocation: s.vocation, etat: s.etat, construit: s.construit, ferme: s.ferme, apercu });
      return { ...avec(texte, decisions), site: s, apercu };
    }
    case 'objectif': {
      // (J3, lot I2b, partie 5 § 2.3) la fiche de l'objectif des types 7 à 12, lue au champ 44 ; aucun bouton
      const o = objectifActeDe(vue);
      if (o === null) return null;
      return { ...avec(feuilleObjectif({ ...o, reste: o.fin >= 0 ? Math.max(0, o.fin - vue.tic) : -1 }), []), objectif: o };
    }
    case 'observateur': {
      const o = observateurDe(vue), m = marqueurMenace(vue);
      return avec(feuilleObservateur({ points: o.points, niveau: o.niveau, plafond: o.plafond, annonce: m && m.genre !== 'vigilance' ? m.texte : null, gains: o.gains, part: o.part, extraction: o.extraction }), []);
    }
    default: {
      const base = feuilleDe(vue, feuille, { gain });
      return base ? { ...base, decisions: base.decision ? [base.decision] : [] } : null;
    }
  }
}
// (lot I3) Les noms des vocations par leur code (les notions et les cartes de la commande vouer) ; les jetons relus pour
// [Nourrir d'abord].
const NOMS_CARTES = Object.freeze(Object.fromEntries(Object.entries(VOCATIONS_SITE).map(([n, c]) => [c, n])));
const jetonsSoin = { libres: 0, pris: 0, verrouilles: 0, prochainLibre: -1, attentes: [] };
// (J3, lot I2b) L'objectif de l'acte II du champ 44, ou null hors des types 7 à 12.
function objectifActeDe(vue) {
  const A = vue.objectifActe;
  if (A === undefined || !(A[OA_TYPE] >= 7 && A[OA_TYPE] <= 12)) return null;
  return { type: A[OA_TYPE], progres: A[OA_PROGRES], tenus: A[OA_TENUS], seuil: A[OA_SEUIL], rRef: A[OA_R_REF], rRonde: A[OA_R_RONDE], iotaMax: A[OA_IOTA_MAX], fin: A[OA_FIN] };
}
// (J3) La ligne du champ 7 du gisement de numéro `numero` (GI_NUMERO), ou −1.
function ligneGisement(vue, numero) {
  if (!(numero >= 0)) return -1;
  for (let r = 0; r < GI_LIGNES; r++) if (vue.gisements[r * GI_LARGEUR + GI_NUMERO] === numero) return r;
  return -1;
}
// La merci posée par toi (l'attaquante est le joueur) sur le cœur de l'organisme org : sa ligne, ou null.
function merciDeToi(vue, org) {
  const m = mercis(vue);
  for (let r = 0; r < m.n; r++) if (m.lignes[r].org === org && m.lignes[r].attaquant === JOUEUR) return m.lignes[r];
  return null;
}
function structureAutreDe(vue, org, numero) {
  const a = structuresAutres(vue);
  for (let r = 0; r < a.n; r++) if (a.lignes[r].org === org && a.lignes[r].numero === numero) return a.lignes[r];
  return null;
}
// Un cœur du joueur est-il sur l'empreinte (champ 4) de la structure de rang r ? [Rétracter] est alors absent (§ 5.4).
function coeurDansEmpreinte(vue, r) {
  for (let k = 0; k < CO_LIGNES; k++) {
    const x = vue.coeurs[k * CO_LARGEUR + CO_X], y = vue.coeurs[k * CO_LARGEUR + CO_Y];
    if (dedans(vue, x, y) && vue.structure[y * vue.W + x] === r + 1) return true;
  }
  return false;
}

/**
 * La question « Remplacer quelle épingle ? » (§ 6.1, § 6.2) : `{ texte, annonce, epingles: [{ numero, texte }] }` — son
 * texte, l'annonce du verrou (« jeton libre dans 1 pouls ») et les épingles posées, la plus ancienne d'abord (t0, puis
 * numéro), chacune décrite par sa cible et son âge ; null sans question.
 */
export function questionDe(vue, question, attendus) {
  if (!question) return null;
  const E = vue.epingles, liste = [];
  for (let r = 0; r < EP_LIGNES; r++) {
    const b = r * EP_LARGEUR, numero = E[b + EP_NUMERO];
    if (numero === VIDE || levee(attendus, E[b + EP_X], E[b + EP_Y], numero)) continue;
    liste.push({ numero, t0: E[b + EP_T0], texte: feuilleEpingle({ ...cibleEpingle(vue, E[b + EP_X], E[b + EP_Y], r), etape: null, age: vue.tic - E[b + EP_T0] }).vu });   // comme questionDans : la cible, sans l'avancement
  }
  liste.sort((a, b) => a.t0 - b.t0 || a.numero - b.numero);
  // chaque choix porte son rang (1, 2…), que la surcouche écrit près de son épingle sur la carte (lentilles.js, marques)
  return { texte: ETIQUETTES.question, annonce: annonceQuestion(vue, question), epingles: liste.map(({ numero, texte }, k) => ({ numero, rang: k + 1, texte: texte.replace(/^Cible :/, `Cible ${k + 1} :`) })) };
}

/**
 * La carte de lecture de l'état `lecture` du contrôle (`{ x, y, doigt }`, en px de l'écran), posée pour ne masquer ni
 * le point lu ni sa loupe : `{ lignes, x, y, l, h, loupe }` (null hors de la maille ou sur un mur). Au doigt, une loupe
 * × 2 en cadre pointillé (`{ cx, cy, rayon, facteur, x, y, pointille: true }`) s'ouvre au-dessus du doigt (au-dessous
 * près du haut de l'écran) et la carte se pose à côté d'elle ; à la souris, la carte suit le pointeur, 16 px en bas à
 * droite (de l'autre côté près d'un bord). La hauteur de la carte compte ses lignes coupées à 27 signes.
 * (T2b-4, décision 206) `dite` : le mot du signe ou du front qui est là (signes.js, phraseSous), en tête de la carte ; seul, là où la maille n'a rien à lire et sur le sol nu.
 */
export function carteDe(vue, lecture, camera, d, menaces = AUCUNE, flocons = AUCUNE, dite = null) {
  if (!lecture) return null;
  const w = versMonde(camera, lecture.x, lecture.y), l = lectureDe(vue, Math.floor(w.x), Math.floor(w.y));
  if (!l && dite === null) return null;
  // (lot U1d, U1-13 ; audit M2) sous u1, la ligne en mots d'abord (16 px), puis les chiffres (carteLectureU1)
  const u1 = d.u1 === true, mots = u1 || dite !== null ? 1 : 0;
  if (!l || (dite !== null && solNu(vue, Math.floor(w.y) * vue.W + Math.floor(w.x), l))) return poserCarte([dite], 1, lecture, d, menaces, flocons);
  if (l.flocon) l.flocon.autre = l.flocon.org > 0 ? nomSouche(soucheDe(vue, l.flocon.org)) : null;
  const lignes = u1 ? carteLectureU1(l) : carteLecture(l);
  // (sprint S1, lot S1-1d, § 3.4 ; S1-07) la cellule d'une autre souche porte son nom (« Capillaire d'Azur »)
  if (u1 && !l.flocon && !l.tache) lignes[0] = motsDeCellule(vue, Math.floor(w.x), Math.floor(w.y), l);
  if (!u1 && l.flocon) { const f = feuilleFlocon(l.flocon); lignes.push(f.vu, f.pourquoi); }
  else if (!u1 && l.tache) { const f = feuilleTache(l.tache); lignes.push(f.vu, f.pourquoi); }
  if (dite !== null) lignes.unshift(dite);
  return poserCarte(lignes, mots, lecture, d, menaces, flocons);
}
// (T2b-4, 204 c, 2) à la cellule `i`, lue `l` : ni corps, ni flocon, ni tache, ni sucre ; un signe posé là dit son mot seul
const solNu = (vue, i, l) => vue.proprio[i] === 0 && l.flocon === null && l.tache === null && !(l.stock > 0);
// la place de la carte de `lignes`, les `mots` premières en grand
function poserCarte(lignes, mots, lecture, d, menaces, flocons) {
  const u1 = d.u1 === true;
  // (lot U1e, 138 d) la hauteur à l'échelle e : 27 / e signes par ligne, 18 × e px par ligne (22 × e en mots), comme le
  // style de la carte (police var(--t), interligne 18 px × e, largeur fixe). Forme d'avant : 2 × 12 + 18 × (lignes à 27
  // signes) + mots × 4, quelle que soit l'échelle.
  const e = echelleCarte(d), signes = e > 1 ? Math.floor(SIGNES_PAR_LIGNE / e) : SIGNES_PAR_LIGNE;
  let k0 = 0, k = 0;
  for (let a = 0; a < lignes.length; a++) { const n = Math.max(1, Math.ceil(lignes[a].length / signes)); if (a === 0 && mots) k0 = n; else k += n; }
  const h = hauteurCarte(k, k0, e), L = d.largeur, H = d.hauteur;
  const px = lecture.x, py = lecture.y, o = { x: 0, y: 0 };
  if (lecture.doigt) {
    const R = LOUPE_RAYON, haut = py - R - ECART_LOUPE - R >= 0;
    let cx = borner(px, R, L - R), cy = borner(haut ? py - R - ECART_LOUPE : py + R + ECART_LOUPE, R, H - R);
    if (u1) { placeLoupeEtCarteU1(o, px, py, h, L, H, menaces, d.places, flocons); cx = LOUPE_PLACE[0]; cy = LOUPE_PLACE[1]; }
    else placeCarteDoigt(o, px, py, cx, cy, h, L, H, menaces);
    return { lignes, mots, x: o.x, y: o.y, l: CARTE_LARGEUR, h, loupe: { cx, cy, rayon: R, facteur: LOUPE_FACTEUR, x: px, y: py, pointille: true } };
  }
  if (u1) placeCarteSourisU1(o, px, py, h, L, H, menaces, d.places, flocons);
  else placeCarteSouris(o, px, py, h, L, H, menaces);
  return { lignes, mots, x: o.x, y: o.y, l: CARTE_LARGEUR, h, loupe: null };
}

// (Lot U1d, U1-12 ; audit § 3.6, M1, detour-32) La carte de lecture ne se pose jamais sur une menace (`menaces` : les zones
// de zonesMenace, centrées) : elle passe du côté du disque opposé à la menace la plus proche du doigt. Sans menace, la règle
// d'avant : à droite de la loupe (à gauche près du bord droit), ou à 16 px du pointeur en bas à droite (de l'autre côté
// près d'un bord). Avec une menace : parmi les places (à droite et à gauche de la loupe, à sa hauteur puis sous le doigt ;
// puis sous la loupe et au-dessus d'elle ; ou les quatre coins du pointeur), d'abord celles du côté opposé, la première qui tient dans l'écran sans couvrir de
// menace ; sinon celle qui en couvre le moins. Écrit `o.x`, `o.y`.
const aireMenaces = (x, y, l, h, Z) => {
  let a = 0;
  for (let k = 0; k < Z.length; k++) {
    const z = Z[k], lx = Math.min(x + l, z.x + z.l / 2) - Math.max(x, z.x - z.l / 2), ly = Math.min(y + h, z.y + z.h / 2) - Math.max(y, z.y - z.h / 2);
    if (lx > 1 && ly > 1) a += lx * ly;
  }
  return a;
};
// la menace la plus proche du point (px, py) : son x, ou NaN sans menace
function xMenaceProche(Z, px, py) {
  let best = Infinity, x = NaN;
  for (let k = 0; k < Z.length; k++) { const z = Z[k], d = (z.x - px) * (z.x - px) + (z.y - py) * (z.y - py); if (d < best) { best = d; x = z.x; } }
  return x;
}
// (deux tableaux, non un objet { x, y } de tableaux : un tel objet donne aux champs x et y de forme { x, y } la
// représentation « objet », et chaque nombre à virgule écrit dans un point { x, y } de la toile était alors mis en boîte,
// 2,9 Kio à chaque redessin, vu à tests/ecran-allocations.test.mjs)
const CANDIDATS_X = new Float64Array(6), CANDIDATS_Y = new Float64Array(6);
function choisirPlace(o, n, h, L, H, Z) {
  const X = CANDIDATS_X, Y = CANDIDATS_Y;
  let k0 = -1, moindre = Infinity;
  for (let k = 0; k < n; k++) {
    const x = X[k], y = Y[k];
    if (x < 0 || x + CARTE_LARGEUR > L || y < 0 || y + h > H) continue;
    const a = aireMenaces(x, y, CARTE_LARGEUR, h, Z);
    if (a < moindre) { moindre = a; k0 = k; }
    if (a === 0) break;
  }
  if (k0 < 0) k0 = 0;
  o.x = Math.max(0, Math.min(X[k0], L - CARTE_LARGEUR)); o.y = Math.max(0, Math.min(Y[k0], H - h));
  return o;
}
function placeCarteDoigt(o, px, py, cx, cy, h, L, H, Z) {
  const R = LOUPE_RAYON, droite = cx + R + ECART, gauche = cx - R - ECART - CARTE_LARGEUR, y0 = borner(cy - R, 0, H - h);
  if (Z.length === 0) {
    o.x = Math.max(0, droite + CARTE_LARGEUR > L ? gauche : droite); o.y = y0;
    return o;
  }
  const mx = xMenaceProche(Z, px, py), aGauche = mx > px, yb = borner(py + ECART_LOUPE, 0, H - h);
  const X = CANDIDATS_X, Y = CANDIDATS_Y, a = aGauche ? gauche : droite, b = aGauche ? droite : gauche;
  X[0] = a; Y[0] = y0; X[1] = a; Y[1] = yb; X[2] = b; Y[2] = y0; X[3] = b; Y[3] = yb;
  // puis sous la loupe et au-dessus d'elle, centrée sur elle (vu à l'essai : un doigt près du bord gauche, la menace au
  // milieu du disque, n'a de place libre ni à gauche ni à droite de la loupe)
  X[4] = cx - CARTE_LARGEUR / 2; Y[4] = cy + R + ECART; X[5] = X[4]; Y[5] = cy - R - ECART - h;
  return choisirPlace(o, 6, h, L, H, Z);
}
function placeCarteSouris(o, px, py, h, L, H, Z) {
  if (Z.length === 0) {
    let x = px + DECALAGE_SOURIS, y = py + DECALAGE_SOURIS;
    if (x + CARTE_LARGEUR > L) x = px - DECALAGE_SOURIS - CARTE_LARGEUR;
    if (y + h > H) y = py - DECALAGE_SOURIS - h;
    o.x = Math.max(0, x); o.y = Math.max(0, y);
    return o;
  }
  const mx = xMenaceProche(Z, px, py), aGauche = mx > px, X = CANDIDATS_X, Y = CANDIDATS_Y;
  const d = px + DECALAGE_SOURIS, g = px - DECALAGE_SOURIS - CARTE_LARGEUR, bas = py + DECALAGE_SOURIS, haut = py - DECALAGE_SOURIS - h;
  const a = aGauche ? g : d, b = aGauche ? d : g;
  X[0] = a; Y[0] = bas; X[1] = a; Y[1] = haut; X[2] = b; Y[2] = bas; X[3] = b; Y[3] = haut;
  return choisirPlace(o, 4, h, L, H, Z);
}

// (Lot U1e du J3, décision 138 d ; 127 a) Sous u1, la carte de lecture et sa loupe évitent aussi les panneaux fixes (les
// places de la bulle, PLACES_BULLE : Objectif, Menace, Économie, légende, carnet, boutons de coin). Avant, elles
// n'évitaient que les menaces de la toile : la carte couvrait l'Objectif et la Menace sur detour-1400-28-feuille-gisement,
// la loupe sur detour-28 (relevé corrigé du banc). Un px² de panneau pèse POIDS_PANNEAU, comme pour la bulle ; un px² de
// la loupe ou du doigt que la carte couvrirait pèse plus encore (la carte ne les cache jamais). Les places sont essayées
// dans l'ordre (d'abord celles d'avant) ; la première sans rien à éviter est prise, sinon celle qui en couvre le moins.
// Sans objet neuf : tableaux repris.
const echelleCarte = d => (d && Number.isFinite(d.e) && d.e > 1 ? d.e : 1);
const hauteurCarte = (k, k0, e) => 2 * MARGE_CARTE + e * (LIGNE * k + LIGNE_MOTS * k0);
const airePlaces = (x, y, l, h, P) => {
  let a = 0;
  if (!P) return 0;
  for (let j = 0; j < PLACES_BULLE.length; j++) {
    const q = P[PLACES_BULLE[j]];
    if (!q) continue;
    const lx = Math.min(x + l, q.x + q.l) - Math.max(x, q.x), ly = Math.min(y + h, q.y + q.h) - Math.max(y, q.y);
    if (lx > 1 && ly > 1) a += lx * ly;
  }
  return a;
};
const aireRect = (x, y, l, h, qx, qy, ql, qh) => {
  const lx = Math.min(x + l, qx + ql) - Math.max(x, qx), ly = Math.min(y + h, qy + qh) - Math.max(y, qy);
  return lx > 1 && ly > 1 ? lx * ly : 0;
};
// le centre de la loupe choisie (cx, cy), écrit par placeLoupeEtCarteU1
const LOUPE_PLACE = new Float64Array(2), LOUPE_X = new Float64Array(42), LOUPE_Y = new Float64Array(42);
// huit directions (cos, sin), en tête les verticales et les horizontales
const DIR_X = Float64Array.of(0, 0, -1, 1, -0.7071, 0.7071, -0.7071, 0.7071), DIR_Y = Float64Array.of(-1, 1, 0, 0, -0.7071, -0.7071, 0.7071, 0.7071);
// La loupe du doigt : au-dessus du doigt (au-dessous près du haut), comme avant ; si elle y coupe un panneau, de l'autre
// côté, puis à gauche, à droite, en biais, puis plus loin à gauche et à droite (2,5 fois l'écart : un doigt serré entre
// deux panneaux) ; jamais sur le doigt (bornée dans l'écran, elle s'en écarte). Écrit les places essayées, bornées dans
// l'écran, dans LOUPE_X, LOUPE_Y ; rend leur nombre.
function candidatsLoupe(px, py, L, H) {
  const R = LOUPE_RAYON, D = R + ECART_LOUPE, haut = py - R - ECART_LOUPE - R >= 0, X = LOUPE_X, Y = LOUPE_Y, b = 0.72 * D;
  X[0] = px; Y[0] = haut ? py - D : py + D; X[1] = px; Y[1] = haut ? py + D : py - D;
  X[2] = px - D; Y[2] = py; X[3] = px + D; Y[3] = py;
  X[4] = px - b; Y[4] = py - b; X[5] = px + b; Y[5] = py - b; X[6] = px - b; Y[6] = py + b; X[7] = px + b; Y[7] = py + b;
  X[8] = px - 2.5 * D; Y[8] = py; X[9] = px + 2.5 * D; Y[9] = py;
  // puis huit directions à 1,6, 2,2, 3 et 3,8 fois l'écart
  let n = 10;
  for (let i = 0; i < ECARTS_LOUPE_LOIN.length; i++) { const f = ECARTS_LOUPE_LOIN[i]; for (let j = 0; j < 8; j++) { X[n] = px + f * D * DIR_X[j]; Y[n] = py + f * D * DIR_Y[j]; n++; } }
  for (let k = 0; k < n; k++) { X[k] = borner(X[k], R, L - R); Y[k] = borner(Y[k], R, H - R); }
  return n;
}
// (corrections d'U1e, M1 de contre-u1e ; décision 138 c, « la carte de lecture du gisement posée sur le bon flocon ») Sur
// la trame du banc du Détour en 823 × 707 (tic 3 160), la loupe allait sur la zone du scalpel (son « ✂ ») et la carte,
// à droite d'elle, sur le flocon 2, à 200 px du flocon 1 lu : la loupe ne comptait que les panneaux, la carte ne comptait
// pas les flocons. Le coût d'une loupe : un px² de panneau pèse POIDS_PANNEAU, le doigt couvert 1e15 (comme avant), un px²
// de menace (plaque et cercle) POIDS_MENACE_LOUPE, un autre flocon sous elle POIDS_FLOCON_LOUPE. Forme d'avant : les
// panneaux et le doigt seulement.
const POIDS_MENACE_LOUPE = 10, POIDS_FLOCON_LOUPE = 2e4;
function coutLoupe(cx, cy, px, py, P, Z, F, k0) {
  const R = LOUPE_RAYON, dx = cx - px, dy = cy - py;
  let a = airePlaces(cx - R, cy - R, 2 * R, 2 * R, P) * POIDS_PANNEAU;
  if (dx * dx + dy * dy < (R + 6) * (R + 6)) a += 1e15;   // sur le doigt
  a += aireMenaces(cx - R, cy - R, 2 * R, 2 * R, Z) * POIDS_MENACE_LOUPE;
  for (let k = 0; k < F.length; k++) {
    if (k === k0) continue;
    const f = F[k], fx = f.x - cx, fy = f.y - cy;
    if (fx * fx + fy * fy < R * R) a += POIDS_FLOCON_LOUPE;
  }
  return a;
}
// Le flocon lu : celui de la scène (`F`, ses centres à l'écran et ses rayons) dont le disque, élargi de 4 px, contient le
// doigt ; le plus proche s'il y en a deux ; −1 sinon.
function floconLu(F, px, py) {
  let k0 = -1, best = Infinity;
  for (let k = 0; k < F.length; k++) {
    const f = F[k], dx = f.x - px, dy = f.y - py, d2 = dx * dx + dy * dy, r = (f.r > 0 ? f.r : 0) + 4;
    if (d2 <= r * r && d2 < best) { best = d2; k0 = k; }
  }
  return k0;
}
// la distance du point (qx, qy) au rectangle (x, y, l, h), 0 dedans
const distanceRect = (x, y, l, h, qx, qy) => Math.hypot(Math.max(x - qx, 0, qx - x - l), Math.max(y - qy, 0, qy - y - h));
// Le coût des flocons pour une carte en (x, y, l, h) : un autre centre de flocon dans la carte (élargie de MARGE_FLOCON)
// pèse POIDS_FLOCON ; le flocon lu (k0 ≥ 0) doit être le plus proche d'elle, de MARGE_PROCHE px au moins, sinon chaque
// px qui manque pèse POIDS_PROCHE (borné à PROCHE_MAX). Sous le poids d'un px² de panneau : la carte évite d'abord les
// panneaux, puis les autres flocons, puis se tient près du flocon lu ; les menaces pèsent un par px² (aireMenaces).
const POIDS_FLOCON = 3e5, POIDS_PROCHE = 2e3, PROCHE_MAX = 2.5e5, MARGE_FLOCON = 6, MARGE_PROCHE = 4;
function coutFlocons(x, y, l, h, F, k0) {
  let a = 0, dmin = Infinity;
  for (let k = 0; k < F.length; k++) {
    if (k === k0) continue;
    const f = F[k];
    if (f.x >= x - MARGE_FLOCON && f.x <= x + l + MARGE_FLOCON && f.y >= y - MARGE_FLOCON && f.y <= y + h + MARGE_FLOCON) a += POIDS_FLOCON;
    if (k0 >= 0) { const dk = distanceRect(x, y, l, h, f.x, f.y); if (dk < dmin) dmin = dk; }
  }
  if (k0 >= 0 && dmin < Infinity) {
    const dl = distanceRect(x, y, l, h, F[k0].x, F[k0].y) + MARGE_PROCHE;
    if (dl > dmin) a += Math.min(PROCHE_MAX, POIDS_PROCHE * (dl - dmin));
  }
  return a;
}
// La loupe et la carte ensemble, sous u1 : pour chaque place de loupe, dans l'ordre de candidatsLoupe, la meilleure place
// de carte (placeCarteDoigtU1) ; la première paire sans rien à éviter est prise, sinon celle qui coûte le moins (loupe et
// carte ensemble). Une loupe qui coûte déjà plus que la meilleure paire n'est pas essayée. Écrit LOUPE_PLACE, `o.x`, `o.y`.
// (Avant : la première loupe sans panneau, puis la carte autour d'elle ; une loupe à droite du doigt ne laissait à la carte
// que le côté du flocon 2.)
function placeLoupeEtCarteU1(o, px, py, h, L, H, Z, P, F) {
  const n = candidatsLoupe(px, py, L, H), k0 = floconLu(F, px, py);
  let best = Infinity, bx = LOUPE_X[0], by = LOUPE_Y[0], ox = 0, oy = 0;
  for (let k = 0; k < n; k++) {
    const cx = LOUPE_X[k], cy = LOUPE_Y[k], aL = coutLoupe(cx, cy, px, py, P, Z, F, k0);
    if (aL >= best) continue;
    placeCarteDoigtU1(o, px, py, cx, cy, h, L, H, Z, P, F, k0);
    const t = aL + COUT_PLACE[0];
    if (t < best) { best = t; bx = cx; by = cy; ox = o.x; oy = o.y; }
    if (t === 0) break;
  }
  LOUPE_PLACE[0] = bx; LOUPE_PLACE[1] = by; o.x = ox; o.y = oy;
  return o;
}
const ECARTS_LOUPE_LOIN = Object.freeze([1.6, 2.2, 3, 3.8]), ECARTS_CARTE_LOIN = Object.freeze([0.5, 1, 1.6, 2.4]);
// (les places : un côté, COTE_MAX au plus, et ses trois premières ; douze autour de la loupe ; CANDIDATS_DOIGT contre le
// doigt, corrections d'U1e : 4 + 2 × 35 + 2 × 36 pour une carte de 240 px de large et de 248 px de haut, bornées ;
// l'autre côté, COTE_MAX au plus ; 32 plus loin)
const COTE_MAX = 2 * 260, PAS_COTE = 4, PAS_DOIGT = 8, CANDIDATS_DOIGT = 160, TAILLE_U1 = 3 + 2 * COTE_MAX + 12 + CANDIDATS_DOIGT + 32;
const CANDIDATS_U1_X = new Float64Array(TAILLE_U1), CANDIDATS_U1_Y = new Float64Array(TAILLE_U1);
// (les places lointaines de la carte : son centre dans huit directions autour de la loupe, à f × (R + largeur de la carte))
function cartesLoin(n, cx, cy, R, h) {
  const X = CANDIDATS_U1_X, Y = CANDIDATS_U1_Y, W = CARTE_LARGEUR;
  for (let i = 0; i < ECARTS_CARTE_LOIN.length; i++) { const f = ECARTS_CARTE_LOIN[i]; for (let j = 0; j < 8; j++) { X[n] = cx + DIR_X[j] * (R + f * W) - W / 2; Y[n] = cy + DIR_Y[j] * (R + f * W) - h / 2; n++; } }
  return n;
}
// le choix sous u1 : panneaux, loupe (lx, ly, ll, lh ; ll = 0 sans loupe), doigt (px, py), menaces et flocons (F, k0 le
// flocon lu) ; le coût de la place prise dans COUT_PLACE[0]
const COUT_PLACE = new Float64Array(1);
function choisirPlaceU1(o, n, h, L, H, Z, P, px, py, lx, ly, ll, lh, F, k0) {
  const X = CANDIDATS_U1_X, Y = CANDIDATS_U1_Y;
  let j0 = -1, moindre = Infinity;
  for (let k = 0; k < n; k++) {
    const x = X[k], y = Y[k];
    if (x < 0 || x + CARTE_LARGEUR > L || y < 0 || y + h > H) continue;
    let a = aireMenaces(x, y, CARTE_LARGEUR, h, Z) + airePlaces(x, y, CARTE_LARGEUR, h, P) * POIDS_PANNEAU;
    if (ll > 0) a += aireRect(x, y, CARTE_LARGEUR, h, lx, ly, ll, lh) * 1e9;
    a += aireRect(x, y, CARTE_LARGEUR, h, px - 8, py - 8, 16, 16) * 1e9;
    if (F.length > 0) a += coutFlocons(x, y, CARTE_LARGEUR, h, F, k0);
    if (a < moindre) { moindre = a; j0 = k; }
    if (a === 0) break;
  }
  if (j0 < 0) { j0 = 0; moindre = 1e18; }
  COUT_PLACE[0] = moindre;
  o.x = Math.max(0, Math.min(X[j0], L - CARTE_LARGEUR)); o.y = Math.max(0, Math.min(Y[j0], H - h));
  return o;
}
function placeCarteDoigtU1(o, px, py, cx, cy, h, L, H, Z, P, F = AUCUNE, k0 = -1) {
  const R = LOUPE_RAYON, W = CARTE_LARGEUR, droite = cx + R + ECART, gauche = cx - R - ECART - W, y0 = borner(cy - R, 0, H - h);
  const yb = borner(py + ECART_LOUPE, 0, H - h), y1 = borner(cy + R - h, 0, H - h);
  // sans menace, d'abord la place d'avant (à droite de la loupe, à gauche près du bord droit) ; avec une menace, d'abord
  // le côté opposé à la plus proche
  let aGauche = droite + W > L;
  if (Z.length > 0) aGauche = xMenaceProche(Z, px, py) > px;
  const a = aGauche ? gauche : droite, b = aGauche ? droite : gauche, X = CANDIDATS_U1_X, Y = CANDIDATS_U1_Y;
  // le côté voulu (a) : les places d'avant, puis toute sa hauteur de PAS_COTE (4) en PAS_COTE px autour de y0 (la carte reste du
  // côté opposé à la menace là où une hauteur sans panneau existe)
  // (la loupe écartée d'un panneau peut passer de l'autre côté du doigt : la colonne du côté voulu se compte alors depuis le
  // doigt, à une loupe de lui, comme si la loupe était au-dessus)
  const ad = aGauche ? px - R - ECART - W : px + R + ECART, col = (aGauche ? a + W / 2 < px : a + W / 2 > px) ? a : ad;
  X[0] = col; Y[0] = y0; X[1] = col; Y[1] = yb; X[2] = col; Y[2] = y1;
  let n = 3;
  for (let k = 1; k * PAS_COTE < H && n < 3 + COTE_MAX; k++) { X[n] = col; Y[n] = y0 + k * PAS_COTE; n++; X[n] = col; Y[n] = y0 - k * PAS_COTE; n++; }
  // puis l'autre côté, sous et sur la loupe (centrée, alignée sur ses bords), sous ou sur le doigt, et plus loin
  X[n] = b; Y[n] = y0; X[n + 1] = b; Y[n + 1] = yb; X[n + 2] = b; Y[n + 2] = y1;
  X[n + 3] = cx - W / 2; Y[n + 3] = cy + R + ECART; X[n + 4] = X[n + 3]; Y[n + 4] = cy - R - ECART - h;
  X[n + 5] = cx - R; Y[n + 5] = Y[n + 3]; X[n + 6] = cx + R - W; Y[n + 6] = Y[n + 3]; X[n + 7] = X[n + 5]; Y[n + 7] = Y[n + 4]; X[n + 8] = X[n + 6]; Y[n + 8] = Y[n + 4];
  X[n + 9] = px - W / 2; Y[n + 9] = cy < py ? py + 16 : py - 16 - h;
  X[n + 10] = a + (aGauche ? -W / 2 : W / 2); Y[n + 10] = y0; X[n + 11] = b + (aGauche ? W / 2 : -W / 2); Y[n + 11] = y0;
  // (corrections d'U1e, M1 de contre-u1e) puis contre le doigt lui-même, à DECALAGE_SOURIS de lui : dessous et dessus
  // (centrée, puis de PAS_DOIGT en PAS_DOIGT px, d'en biais à gauche à en biais à droite), à droite et à gauche (de même,
  // d'en biais dessus à en biais dessous) ; quand la loupe
  // a dû s'écarter, la carte reste près du flocon lu
  const g = DECALAGE_SOURIS;
  let m = n + 12;
  const mf = m + CANDIDATS_DOIGT;
  X[m] = px - W / 2; Y[m++] = py + g; X[m] = px - W / 2; Y[m++] = py - g - h;
  X[m] = px + g; Y[m++] = py - h / 2; X[m] = px - g - W; Y[m++] = py - h / 2;
  for (let x = px - W - g; x <= px + g && m + 2 <= mf; x += PAS_DOIGT) { X[m] = x; Y[m++] = py + g; X[m] = x; Y[m++] = py - g - h; }
  for (let y = py - h - g; y <= py + g && m + 2 <= mf; y += PAS_DOIGT) { X[m] = px + g; Y[m++] = y; X[m] = px - g - W; Y[m++] = y; }
  // puis l'autre côté sur toute sa hauteur
  const m0 = m;
  for (let k = 1; k * PAS_COTE < H && m < m0 + COTE_MAX; k++) { X[m] = b; Y[m] = y0 + k * PAS_COTE; m++; X[m] = b; Y[m] = y0 - k * PAS_COTE; m++; }
  return choisirPlaceU1(o, cartesLoin(m, cx, cy, R, h), h, L, H, Z, P, px, py, cx - R, cy - R, 2 * R, 2 * R, F, k0);
}
function placeCarteSourisU1(o, px, py, h, L, H, Z, P, F = AUCUNE) {
  const W = CARTE_LARGEUR, d = px + DECALAGE_SOURIS, g = px - DECALAGE_SOURIS - W, bas = py + DECALAGE_SOURIS, haut = py - DECALAGE_SOURIS - h;
  let aGauche = d + W > L;
  if (Z.length > 0) aGauche = xMenaceProche(Z, px, py) > px;
  const a = aGauche ? g : d, b = aGauche ? d : g, X = CANDIDATS_U1_X, Y = CANDIDATS_U1_Y;
  const enBas = !(bas + h > H);
  X[0] = a; Y[0] = enBas ? bas : haut; X[1] = a; Y[1] = enBas ? haut : bas; X[2] = b; Y[2] = enBas ? bas : haut; X[3] = b; Y[3] = enBas ? haut : bas;
  X[4] = px - W / 2; Y[4] = bas; X[5] = X[4]; Y[5] = haut;
  return choisirPlaceU1(o, 6, h, L, H, Z, P, px, py, 0, 0, 0, 0, F, floconLu(F, px, py));
}
/**
 * (Décision 244) La carte de lecture ouverte à la souris ou au clavier sur le cœur d'Azur, en (cx, cy) : contre son anneau, là où elle couvre le moins des deux corps, des signes et du filet qui le nourrit ;
 * si elle en couvre trop partout, sur le bord de l'écran, à sa hauteur. Forme d'avant : à 16 px du pointeur, comme sur toute cellule ; elle couvrait le bras que son nom ne nomme pas, et quatre lecteurs
 * sur quatre l'ont lue « loin de son cœur ». Écrit `o.x`, `o.y`.
 */
export const CONTRE_COEUR = 24;
const TROP_COUVERT = 0.12, COUTS_COEUR = new Float64Array(16), BOUTS_COEUR = [];
export function placeCarteAuCoeur(o, vue, camera, d, menaces, flocons, poses, cx, cy) {
  const e = echelleCarte(d), W = o.l, h = o.h, L = d.largeur, H = d.hauteur, X = CANDIDATS_U1_X, Y = CANDIDATS_U1_Y, C = COUTS_COEUR, r = CONTRE_COEUR * e, g = 15 * e; let n = 0;
  const essai = (x, y) => { X[n] = Math.round(x); Y[n++] = Math.round(y); };
  // dessous et dessus : son nom au milieu, puis d'un côté, puis de l'autre ; à droite et à gauche : son nom à la hauteur du cœur, puis la carte au-dessus
  essai(cx - W / 2, cy + r); essai(cx - g, cy + r); essai(cx + g - W, cy + r); essai(cx + r, cy - g); essai(cx - r - W, cy - g);
  essai(cx - W / 2, cy - r - h); essai(cx - g, cy - r - h); essai(cx + g - W, cy - r - h); essai(cx + r, cy + g - h); essai(cx - r - W, cy + g - h);
  const bord = n, y = borner(cy - h / 2, 12, H - h - 12), droite = L - W - 12; essai(cx > L / 2 ? droite : 12, y); essai(cx > L / 2 ? 12 : droite, y);
  BOUTS_COEUR.length = 0; boutsDuFilet(BOUTS_COEUR, vue, camera, d.e);
  for (let k = 0; k < n; k++) {
    const x = X[k], w = Y[k]; if (x < 0 || w < 0 || x + W > L || w + h > H) { C[k] = Infinity; continue; }
    let a = (k < bord ? 0 : TROP_COUVERT * W * h) + POIDS_PANNEAU * airePlaces(x, w, W, h, d.places) + 4 * aireMenaces(x, w, W, h, menaces);
    if (d.vraies) for (const nom of VRAIS_PANNEAUX) { const q = d.vraies[nom]; if (q) a += POIDS_PANNEAU * aireRect(x, w, W, h, q.x, q.y, q.l, q.h); }
    for (const q of BOUTS_COEUR) a += 100 * aireRect(x, w, W, h, q.x, q.y, q.l, q.h);
    for (const f of flocons) if (f.x > x && f.x < x + W && f.y > w && f.y < w + h) a += 600;
    for (const q of poses) a += 3 * aireRect(x, w, W, h, q.x - q.l / 2, q.y - q.h / 2, q.l, q.h);
    C[k] = a;
  }
  const { proprio: P, revele: R } = vue, c = camera.echelle, q = COIN_COEUR;
  for (let i = 0; i < vue.N; i++) {
    if (P[i] === 0 || P[i] === PROPRIO_MUR || R[i] !== 1) continue; const u = i % vue.W; versEcranDans(camera, 2 * u + 1, 2 * ((i - u) / vue.W) + 1, q, 0.5);
    for (let k = 0; k < n; k++) if (q.x > X[k] && q.x < X[k] + W && q.y > Y[k] && q.y < Y[k] + h) C[k] += c * c;
  }
  let k0 = 0; for (let k = 1; k < n; k++) if (C[k] < C[k0]) k0 = k;
  o.x = borner(X[k0], 0, L - W); o.y = borner(Y[k0], 0, H - h); return o;
}
const COIN_COEUR = new PointEcran(), VRAIS_PANNEAUX = Object.freeze(['objectif', 'menace', 'economie']), SANS_POSE = Object.freeze([]);

// La carte de lecture gardée (troisième contrôle du lot C, arbitrage 2 du 08/12 à 3 h 30) : les mêmes lignes que carteDe,
// chacune gardée par la valeur qu'elle affiche (arrondie comme son texte l'arrondit), écrites dans une liste et un objet
// repris ; une trame nouvelle qui ne change pas l'affichage ne fabrique aucune chaîne. (L'égalité avec carteDe est essayée
// sur des trames réelles dans tests/hud.test.mjs.)
// (les valeurs qui changent presque à chaque trame sont écrites d'avance, sur leur plage d'Éveil : biomasse de 0 à 200 %,
// concentration de 0 à 10, Stock de 0 à 200 S, reste de 0 à 3 000 S ; au-delà, gardées par leur dernière valeur)
const L_BIOMASSE = tableEntiers(n => ligneBiomasse(n / 100), 200), L_CONCENTRATION = tableEntiers(n => ligneConcentration(n / 100), 1000);
const L_STOCK = tableEntiers(n => ligneStock(n / 10), 2000), L_RESTE = tableEntiers(ligneReste, 3000);
// la ligne du calibre : son début par calibre écrit d'avance, son débit (dixièmes de 0 à 200 S par pouls) aussi
const TETES_CALIBRE = CALIBRES.map((_, c) => teteCalibre(c)), QUEUES_CALIBRE = tableEntiers(n => queueCalibre(n / 10), 2000);
const L_CALIBRE = memoire((c, n) => (c >= 0 ? TETES_CALIBRE[c] + QUEUES_CALIBRE(n) : ligneCalibre(-1, 0)));
// le Vu d'un flocon : son début par classe et sa fin écrits d'avance ou gardés, le reste par la table ; un reste qui change
// ne coûte que l'assemblage des trois morceaux
const TETES_FLOCON = CLASSES.map((_, c) => teteFlocon(c)), QUEUE_FLOCON = memoire((debit, tenu) => queueFlocon(debit, tenu === 1));
const L_FLOCON_VU = memoire((classe, reste, debit, tenu) => TETES_FLOCON[classe] + L_RESTE(reste) + QUEUE_FLOCON(debit, tenu));
const L_FLOCON_POURQUOI = memoire(d => feuilleFlocon({ distance: d }).pourquoi);   // (les distances sont des cinquièmes : gardées telles quelles)
const L_TACHE_VU = memoire(c => feuilleTache({ classe: c }).vu), L_TACHE_POURQUOI = memoire(d => feuilleTache({ distance: d }).pourquoi);
// (lot U1d, U1-13) les lignes de la carte sous u1 : la ligne en mots d'un flocon (sa tête par classe et tenu, son reste
// écrit d'avance jusqu'à 3 000 S), son débit, la ligne d'une tache
const TETES_MOTS_FLOCON = [0, 1, 2].map(c => [teteMotsFlocon(c, false), teteMotsFlocon(c, true)]), RESTES_MOTS = tableEntiers(resteMots, 3000);
// (décision 160 i) `souche` : celle de la rivale qui le tient, 0 sans
const TETE_FLOCON_AUTRE = memoire((classe, tenu, souche) => teteMotsFlocon(classe, tenu === 1, nomSouche(souche)));
const L_MOTS_FLOCON = memoire((classe, tenu, reste, souche) => (souche > 0 ? TETE_FLOCON_AUTRE(classe, tenu, souche) : TETES_MOTS_FLOCON[classe][tenu]) + RESTES_MOTS(reste));
const L_DEBIT_FLOCON = tableEntiers(debitFlocon, 3000), L_MOTS_TACHE = memoire(motsTache);
const travailLecture = () => ({
  s: { biomasse: 0.5, concentration: 0.5, stock: 0.5, calibre: 0, debit: 0.5, cache: false, flocon: null, tache: null },
  f: { reste: 0.5, resteInitial: 0.5, debit: 0.5, tenu: false, distance: 0.5, org: 0 }, t: { classe: 0, distance: 0.5 },
  lignes: [], sortie: { lignes: null, mots: 0, x: 0.5, y: 0.5, l: 0, h: 0, loupe: null },
  loupe: { cx: 0.5, cy: 0.5, rayon: 0, facteur: 0, x: 0.5, y: 0.5, pointille: true },
});
function carteDans(vue, lecture, camera, d, c, menaces = AUCUNE, flocons = AUCUNE, dite = null) {
  // (la cellule lue, sans objet neuf : celle de carteDe, Math.floor du point du monde ; hors de la maille, aucune carte)
  const i = cellule(camera, lecture.x, lecture.y);
  if (i < 0 || camera.largeur !== vue.W) return carteDe(vue, lecture, camera, d, menaces, flocons, dite);
  const x0 = i % vue.W, l = lectureDans(vue, x0, (i - x0) / vue.W, c.s, c.f, c.t);
  if (!l) return dite === null ? null : carteDe(vue, lecture, camera, d, menaces, flocons, dite);
  const L = c.lignes, u1 = d.u1 === true, f = l.flocon, t = l.tache;
  let n = 0;
  if (dite !== null) L[n++] = dite;
  if (dite !== null && solNu(vue, i, l)) { /* son mot seul */ }
  else if (u1) {
    // (lot U1d, U1-13) les lignes de carteLectureU1, gardées par la valeur qu'elles affichent
    if (f !== null) { L[n++] = L_MOTS_FLOCON(classeDe(f.resteInitial), f.tenu ? 1 : 0, Math.round(f.reste) | 0, f.org > 0 ? soucheDe(vue, f.org) | 0 : 0); L[n++] = L_DEBIT_FLOCON(Math.round(f.debit)); L[n++] = L_FLOCON_POURQUOI(f.distance); }
    else if (t !== null) { L[n++] = L_MOTS_TACHE(t.classe); L[n++] = L_TACHE_POURQUOI(t.distance); }
    else {
      L[n++] = motsDeCellule(vue, x0, (i - x0) / vue.W, l);
      if (l.calibre >= 0) L[n++] = QUEUES_CALIBRE(Math.round(10 * l.debit));
      L[n++] = L_STOCK(Math.round(10 * l.stock)); L[n++] = L_BIOMASSE(Math.round(100 * l.biomasse));
    }
  } else {
    L[n++] = L_BIOMASSE(Math.round(100 * l.biomasse)); L[n++] = L_CONCENTRATION(Math.round(100 * l.concentration)); L[n++] = L_STOCK(Math.round(10 * l.stock));
    L[n++] = L_CALIBRE(l.calibre, l.calibre >= 0 ? Math.round(10 * l.debit) : 0);
    if (l.cache) L[n++] = LIGNE_CACHE;
    if (!l.cache && f !== null) L[n++] = L_RESTE(Math.round(f.reste));
    if (f !== null) { L[n++] = L_FLOCON_VU(classeDe(f.resteInitial), Math.round(f.reste) | 0, Math.round(f.debit) | 0, f.tenu ? 1 : 0); L[n++] = L_FLOCON_POURQUOI(f.distance); }
    else if (t !== null) { L[n++] = L_TACHE_VU(t.classe); L[n++] = L_TACHE_POURQUOI(t.distance); }
  }
  tronquer(L, n);
  // (lot U1e, 138 d) la hauteur à l'échelle e, comme carteDe
  const mots = u1 || dite !== null ? 1 : 0, e = echelleCarte(d), signes = e > 1 ? Math.floor(SIGNES_PAR_LIGNE / e) : SIGNES_PAR_LIGNE;
  let k = 0, k0 = 0;
  for (let a = 0; a < n; a++) { const m = Math.max(1, Math.ceil(L[a].length / signes)); if (a === 0 && mots) k0 = m; else k += m; }
  const h = hauteurCarte(k, k0, e), LL = d.largeur, H = d.hauteur, px = lecture.x, py = lecture.y, o = c.sortie;
  o.lignes = L; o.mots = mots; o.l = CARTE_LARGEUR; o.h = h;
  if (lecture.doigt) {
    const R = LOUPE_RAYON, haut = py - R - ECART_LOUPE - R >= 0;
    let cx = borner(px, R, LL - R), cy = borner(haut ? py - R - ECART_LOUPE : py + R + ECART_LOUPE, R, H - R);
    if (u1) { placeLoupeEtCarteU1(o, px, py, h, LL, H, menaces, d.places, flocons); cx = LOUPE_PLACE[0]; cy = LOUPE_PLACE[1]; }
    else placeCarteDoigt(o, px, py, cx, cy, h, LL, H, menaces);
    const lo = c.loupe;
    lo.cx = cx; lo.cy = cy; lo.rayon = R; lo.facteur = LOUPE_FACTEUR; lo.x = px; lo.y = py;
    o.loupe = lo;
    return o;
  }
  if (u1) placeCarteSourisU1(o, px, py, h, LL, H, menaces, d.places, flocons);
  else placeCarteSouris(o, px, py, h, LL, H, menaces);
  o.loupe = null;
  return o;
}

// une épingle en (x, y) est-elle déjà levée, à un tic que la trame ne montre pas encore ? (`attendus` de controle.js)
// ou l'ordre parti à ce tic prend-il déjà sa place (`remplace`, son numéro) ?
function levee(attendus, x, y, numero) {
  if (attendus !== undefined) for (let k = 0; k < attendus.length; k++) if (attendus[k].remplace === numero || (attendus[k].genre === 'lever' && attendus[k].x === x && attendus[k].y === y)) return true;
  return false;
}
// La question gardée : les mêmes choix que questionDe, dans une liste et des objets repris ; le texte de chaque choix est
// gardé par son rang, sa cible (code : 8 × genre + classe ; genre 0 sol, 1 flocon, 2 tache, 3 morsure dont la « classe »
// est la souche mordue) et l'âge en secondes affiché.
function cibleCode(vue, x, y, r) {
  const souche = soucheMorsure(vue, r);
  if (souche > 0) return 24 + (souche & 7);
  const suivi = coeurSuivi(vue, x, y, r);
  if (suivi >= 0) return 64 + (suivi & 7);   // (212 a) le cœur qu'elle suit ; 0, hors de vue
  if (vue.epingles[r * EP_LARGEUR + EP_TYPE] === TYPES_EPINGLE.route) return 48 + (jalonCourant(vue, r) & 7);   // (S1-2c1) une Route, et son jalon
  if (vue.epingles[r * EP_LARGEUR + EP_TYPE] === TYPES_EPINGLE.relier) return 56 + (passageDe(vue, r).ouvert ? 1 : 0);   // (S1-2c3) un Relier, son passage ouvert ou non
  // (sprint S1, lot S1-1b) une épingle Tenir : 32 sur le corps, 40 et la classe sur un flocon
  const tenir = vue.epingles[r * EP_LARGEUR + EP_TYPE] === TYPES_EPINGLE.tenir;
  if (tenir && !tenirAttire(vue, x, y)) return 32;
  const i = dedans(vue, x, y) ? y * vue.W + x : -1, g = gisementDe(vue, i);
  if (g >= 0) return (tenir ? 40 : 8) + classeDe(vue.gisements[g * GI_LARGEUR + GI_RESTE_INITIAL]);
  const t = tacheDe(vue, i);
  return t >= 0 ? 16 + vue.taches[t * TA_LARGEUR + TA_CLASSE] : 0;
}
const GENRES_CIBLE = ['sol', 'flocon', 'tache', 'morsure', 'corps', 'flocon', 'route', 'relier', 'coeur'];   // (4 et 5 : une épingle Tenir, S1-1b)
// (le début de chaque choix, gardé par son rang et sa cible ; l'âge, écrit d'avance jusqu'à 20 minutes : un âge qui change
// ne coûte que l'assemblage des deux morceaux)
const DEBUTS_CHOIX = Array.from({ length: EP_LIGNES }, () => memoire((rang, code) => debutEpingle(GENRES_CIBLE[code >> 3], code & 7, rang, code >> 3 === 3 ? nomSouche(code & 7) : code > 64 ? deSouche(nomSouche(code & 7)) : '', code >> 3 === 4 || code >> 3 === 5)));
const AGES = tableEntiers(secondes => duree(10 * secondes), 1200, EP_LIGNES);
const TEXTES_CHOIX = Array.from({ length: EP_LIGNES }, (_, k) => memoire((rang, code, secondes) => DEBUTS_CHOIX[k](rang, code) + AGES(secondes, k)));
// (décision 164 b) la question d'une Morsure que le corps ne peut pas mener d'ici le dit avant qu'une épingle soit levée pour elle
const annonceQuestion = (vue, q) => { const d = defautPortee(vue, q); return d !== null ? `${DEFAUTS_QUESTION[d]} · ${ETIQUETTES.annonceQuestion}` : ETIQUETTES.annonceQuestion; };   // (S1-2c2, 164 h)
const travailQuestion = () => ({ sortie: { texte: ETIQUETTES.question, annonce: ETIQUETTES.annonceQuestion, epingles: [] }, reserve: [], rangs: new Int32Array(EP_LIGNES) });
function questionDans(vue, c, attendus) {
  const E = vue.epingles, R = c.rangs, liste = c.sortie.epingles;
  let n = 0;
  for (let r = 0; r < EP_LIGNES; r++) {
    const b = r * EP_LARGEUR;
    if (E[b + EP_NUMERO] === VIDE) continue;
    // (décision 157 h) une épingle déjà levée, que la trame montre encore, n'est plus à remplacer
    if (levee(attendus, E[b + EP_X], E[b + EP_Y], E[b + EP_NUMERO])) continue;
    // rangée par t0 puis numéro (la plus ancienne d'abord), en place
    let k = n++;
    while (k > 0) {
      const p = R[k - 1] * EP_LARGEUR;
      if (E[p + EP_T0] < E[b + EP_T0] || (E[p + EP_T0] === E[b + EP_T0] && E[p + EP_NUMERO] < E[b + EP_NUMERO])) break;
      R[k] = R[k - 1]; k--;
    }
    R[k] = r;
  }
  for (let k = 0; k < n; k++) {
    const b = R[k] * EP_LARGEUR;
    let o = c.reserve[k];
    if (o === undefined) { o = { numero: 0, rang: 0, texte: '' }; c.reserve[k] = o; }
    o.numero = E[b + EP_NUMERO]; o.rang = k + 1;
    o.texte = TEXTES_CHOIX[k](k + 1, cibleCode(vue, E[b + EP_X], E[b + EP_Y], R[k]), Math.max(0, Math.floor((vue.tic - E[b + EP_T0]) / 10)));
    liste[k] = o;
  }
  tronquer(liste, n);
  return c.sortie;
}

// La signature d'une feuille : les valeurs qu'elle affiche, arrondies comme ses textes les arrondissent (écrites dans
// `sig`, leur nombre rendu). Tant qu'elle ne change pas, la feuille gardée n'est pas refaite.
const CAUSE = { source: 'corps', pas: 0, calibre: 0 };
// (une fonction par genre : une seule fonction pour les quatre n'était pas optimisée et mettait en boîte chaque nombre lu)
function signatureEpingle(vue, numero, sig) {
  const r = ligneEpingle(vue, numero);
  if (r < 0) { sig[0] = 0; return 1; }
  const E = vue.epingles, b = r * EP_LARGEUR;
  sig[0] = 1; sig[1] = cibleCode(vue, E[b + EP_X], E[b + EP_Y], r); sig[2] = Math.max(0, Math.floor((vue.tic - E[b + EP_T0]) / 10)) | 0;
  sig[3] = E[b + EP_TYPE] === TYPES_EPINGLE.relier ? passageDe(vue, r).faites : 0; sig[4] = suitCoeur(vue, r);
  return 5;
}
function signatureStructure(vue, numero, t, sig) {
  const r = ligneStructure(vue, numero, t);
  if (r < 0) { sig[0] = 0; return 1; }
  const S = vue.structures, b = r * ST_LARGEUR, debit = debitStructure(vue, r + 1), cause = causeDans(vue, S[b + ST_X], S[b + ST_Y], CAUSE);
  sig[0] = 1; sig[1] = S[b + ST_TYPE]; sig[2] = Math.round(longueurDe(S[b + ST_ETAT])); sig[3] = debit === null ? -Infinity : Math.round(debit);
  sig[4] = cause === null ? -1 : cause.source === 'flocon' ? 1 : 0; sig[5] = cause === null ? 0 : Math.round(cause.pas); sig[6] = cause === null ? 0 : cause.calibre;
  return 7;
}
function signatureBilan(vue, sig, gain) {
  const B = vue.bilan;
  sig[0] = B[BI_REVENU]; sig[1] = B[BI_ENTRETIEN]; sig[2] = B[BI_PERTES]; sig[3] = B[BI_ECHANGES]; sig[4] = B[BI_SURPLUS]; sig[5] = B[BI_ARRONDI]; sig[6] = B[BI_ECART];
  for (let k = 0; k < LI_LARGEUR; k++) sig[7 + k] = vue.lignes[k];
  sig[7 + LI_LARGEUR] = gain === null ? -1 : gain.version;
  return 8 + LI_LARGEUR;
}
function signatureCoeur(vue, rang, sig) {
  const C = vue.coeurs, b = rang * CO_LARGEUR;
  if (!(rang >= 0 && rang < CO_LIGNES) || C[b + CO_X] < 0) { sig[0] = 0; return 1; }
  sig[0] = 1; sig[1] = Math.round(C[b + CO_TRESOR]) | 0; sig[2] = Math.round(C[b + CO_PLAFOND]) | 0; sig[3] = C[b + CO_REPU] & 1;
  const m = marcheDuCoeur(vue, rang); sig[4] = C[b + CO_FAIM] >= 3 && !(rnd(vue.bilan[BI_SURPLUS]) > 0) ? 1 : 0; sig[5] = rnd(vue.bilan[BI_SURPLUS]) | 0;
  sig[6] = m === null ? -3 : m; sig[7] = coeurAttendCorps(vue, rang) ? -1 - coeurCoupe(vue, rang) : ordreDuCoeur(vue, rang); sig[8] = vue.jetons[JE_LIBRES] > 0 ? 1 : 0; sig[9] = m > 0 ? departEnSecondes(vue, rang) ?? 6 * m : 0;
  return 10;
}
function signatureFeuille(vue, f, sig, gain) {
  switch (f.genre) {
    case 'epingle': return signatureEpingle(vue, f.numero, sig);
    case 'coeur': return signatureCoeur(vue, f.rang | 0, sig);
    case 'structure': return signatureStructure(vue, f.numero, f.t, sig);
    case 'bilan': return signatureBilan(vue, sig, gain);
    default: sig[0] = -1; return 1;
  }
}

/**
 * La rangée de puces de la feuille ouverte (§ 6.3) : 4 au plus, chacune `{ k, texte, ouverte }` — le nom de son candidat
 * (Épingle, Cœur, ou le nom de la structure), et la puce de la cible ouverte marquée ; [] sans feuille ou sans puces.
 */
export function pucesRangee(vue, feuille) {
  if (!feuille || !Array.isArray(feuille.puces) || feuille.puces.length === 0) return [];
  return feuille.puces.slice(0, PUCES).map((p, k) => {
    const r = p.genre === 'structure' ? ligneStructure(vue, p.numero, p.t) : -1;
    const s = p.genre === 'site' || p.genre === 'organe' ? siteDe(vue, p.numero) : null;   // (lot I3) le site : sa vocation, ou Germe
    const texte = p.genre === 'epingle' ? ETIQUETTES.epingle : p.genre === 'coeur' ? ETIQUETTES.coeur : p.genre === 'gisement' ? PUCE_GISEMENT
      : s !== null ? puceSite(s.etat, s.vocation) : r >= 0 ? nomDe(vue, r) : p.org > JOUEUR ? puceAutrui(vue, p) : '';
    return { k, texte, ouverte: memeCible(p, feuille) };
  });
}

// ---------------------------------------------------------------- les premières apparitions (§ 5.7, J1-15)

/**
 * Le suivi des premières apparitions. `capturer({ nom, numero, tic, x, y })` : appelé à chaque nom nouveau, il rend
 * l'image que la page prend pour la planche datée (une URL, une toile ; null sans image).
 * - `trame(vue, temps)`, à chaque trame prise : le premier nom (nomStructure du type et de la classe, champ 15) qui
 *   paraît ouvre une apparition, datée du tic de la trame et de l'instant d'affichage `temps` (secondes) ;
 * - `actives(vue, temps, ligne, pause)` : les puces à montrer — chaque apparition de moins de DUREE_PUCE s dont la structure
 *   est encore visible (relue par son identité : sa puce et son nom du moment) ; au J2 (décision 91 a, J2-58), pendant ses
 *   PUCE_MINIMUM premières secondes, une apparition dont la structure est partie garde sa puce sur sa dernière cellule,
 *   sous son dernier nom (rang −1) ; puis celle de la ligne du carnet qui en
 *   porte une (l'aparté du premier Tronc), tant qu'elle est affichée ; `[{ numero, t, nom, x, y, rang }]` (x, y : la
 *   cellule de sa puce ; rang : sa ligne au champ 15, le champ 4 portant rang + 1) ; la liste et ses objets sont repris
 *   d'un appel à l'autre ;
 * - `planche()` : les premières apparitions dans l'ordre du temps, `[{ nom, numero, tic, image }]`.
 */
export function creerEmergences({ capturer = null, j2 = false } = {}) {
  const vus = new Set(), apparitions = [], planche = [];
  // (J2, J2-58) les structures nommées par une puce : celles du J1 et Pont, Boucle, Anneau, Charnière, Isthme, Fourche,
  // mais pas Empreinte (décision 190 h) ; un Tronc en sursis est une Veine en déclin
  const montree = j2 ? (code => TYPES_PUCE_J2.includes(code & 15)) : enScene;
  const nomVu = j2 ? nomJ2 : nomDe;
  const ligneDe = j2 ? ligneJ2 : ligneStructure;
  // la liste que rend actives(), reprise d'un appel à l'autre avec ses objets (un redessin n'alloue rien)
  const actifs = [], reserve = [];
  let vuA = 0;   // l'instant du dernier appel d'actives()
  // `a` : l'apparition (J2), qui garde la dernière cellule et le dernier nom de sa puce ; `garde` : sa puce reste sur cette
  // cellule si sa structure est partie (décision 91 a, J2-58), rang −1
  function ajouter(vue, n, numero, t, a = null, garde = false) {
    for (let k = 0; k < n; k++) if (actifs[k].numero === numero && actifs[k].t === t) return n;
    const r = ligneDe(vue, numero, t);
    if (r < 0 && !(garde && a !== null && a.dernierNom)) return n;
    let o = reserve[n];
    if (o === undefined) { o = { numero: 0, t: 0, nom: '', x: 0, y: 0, rang: 0 }; reserve[n] = o; }
    o.numero = numero; o.t = t;
    if (r < 0) { o.nom = a.dernierNom; o.x = a.dernierX; o.y = a.dernierY; o.rang = -1; }
    else {
      o.nom = nomVu(vue, r); o.x = vue.structures[r * ST_LARGEUR + ST_X]; o.y = vue.structures[r * ST_LARGEUR + ST_Y]; o.rang = r;
      if (a !== null) { a.dernierNom = o.nom; a.dernierX = o.x; a.dernierY = o.y; }
    }
    actifs[n] = o;
    return n + 1;
  }
  return {
    trame(vue, temps) {
      const S = vue.structures;
      for (let r = 0; r < ST_LIGNES; r++) {
        const b = r * ST_LARGEUR, numero = S[b + ST_NUMERO];
        if (numero === VIDE || !montree(S[b + ST_TYPE])) continue;
        const nom = nomVu(vue, r), t = S[b + ST_TYPE] & 15;
        if (!nom || vus.has(nom)) continue;
        vus.add(nom);
        apparitions.push({ nom, numero, t, tic: vue.tic, debut: temps, dernierNom: nom, dernierX: S[b + ST_X], dernierY: S[b + ST_Y] });
        const entree = { nom, numero, t, tic: vue.tic, image: null };
        if (typeof capturer === 'function') { try { entree.image = capturer({ nom, numero, tic: vue.tic, x: S[b + ST_X], y: S[b + ST_Y] }) ?? null; } catch { entree.image = null; } }
        planche.push(entree);
      }
    },
    actives(vue, temps, ligne, pause = false) {
      // (décision 163 c) la partie arrêtée, l'apparition ne vieillit pas : son mot reste là où le joueur l'a lu, et se touche
      if (pause && temps > vuA) for (const a of apparitions) if (vuA - a.debut < DUREE_PUCE) a.debut += temps - Math.max(vuA, a.debut);
      vuA = temps;
      // (à un milliardième près : des instants comptés en 1/60 de seconde ne tombent pas juste en flottants)
      let n = 0;
      for (let k = 0; k < apparitions.length; k++) {
        const a = apparitions[k];
        if (temps >= a.debut && temps - a.debut < DUREE_PUCE - 1e-9) n = ajouter(vue, n, a.numero, a.t, a, j2 && temps - a.debut < PUCE_MINIMUM - 1e-9);
      }
      if (ligne && ligne.puce) n = ajouter(vue, n, ligne.puce.identite, 0);   // le premier Tronc, tant que sa ligne est à l'écran (206 d : elle a pu attendre, ses heures ne sont plus celles de la page)
      return tronquer(actifs, n);
    },
    planche: () => planche.map(e => ({ ...e })),
  };
}

/** L'écart, en px, entre la pointe d'une puce de première apparition et son bouton. */
export const ECART_PUCE = 6;
/** Les places d'une puce de première apparition autour de sa pointe, dans l'ordre où elles sont essayées. */
export const PLACES_PUCE = Object.freeze(['dessus', 'dessous', 'droite', 'gauche']);
// (S1-2c2) quand les quatre sont prises par un autre nom ou un panneau, les quatre coins, la pointe au coin de la puce : un nom écrit ailleurs plutôt que tu
const COINS_PUCE = Object.freeze(['dessus-droite', 'dessus-gauche', 'dessous-droite', 'dessous-gauche']), TOUTES_PLACES = Object.freeze([...PLACES_PUCE, ...COINS_PUCE]);
// la largeur d'une puce : son nom en 14 px (8 px par signe, une borne haute de system-ui), 14 px de marge de chaque côté et
// le bord ; 48 px au moins (le toucher)
const largeurPuce = nom => Math.max(PUCE_TOUCHER, 30 + 8 * nom.length);
/**
 * La boîte à l'écran d'une puce de première apparition `{ nom, x, y, place }` (x, y : sa pointe, en px) : `{ x, y, l, h }`
 * (coin haut gauche), écrite dans `sortie`. Le bouton est posé comme elle (CSS de data-place).
 */
export function boitePuce(p, sortie) {
  if (p.place === 'cote') { const b = p.boite; sortie.x = b.x; sortie.y = b.y; sortie.l = b.l; sortie.h = b.h; return sortie; }   // (T2b-29) à côté de ton corps
  return boiteA(p, largeurPuce(p.nom), p.place, sortie);
}
// (la pointe passe dans un objet : des nombres à virgule passés seuls à une fonction que le compilateur n'insère pas
// seraient mis en boîte à chaque appel)
function boiteA(pointe, l, place, b) {
  const h = PUCE_TOUCHER, x = pointe.x, y = pointe.y;
  if (place === 'dessous') { b.x = x - l / 2; b.y = y + ECART_PUCE; }
  else if (place === 'droite') { b.x = x + ECART_PUCE; b.y = y - h / 2; }
  else if (place === 'gauche') { b.x = x - ECART_PUCE - l; b.y = y - h / 2; }
  else if (place === 'dessus-droite') { b.x = x + ECART_PUCE; b.y = y - ECART_PUCE - h; }
  else if (place === 'dessus-gauche') { b.x = x - ECART_PUCE - l; b.y = y - ECART_PUCE - h; }
  else if (place === 'dessous-droite') { b.x = x + ECART_PUCE; b.y = y + ECART_PUCE; }
  else if (place === 'dessous-gauche') { b.x = x - ECART_PUCE - l; b.y = y + ECART_PUCE; }
  else { b.x = x - l / 2; b.y = y - ECART_PUCE - h; }
  b.l = l; b.h = h;
  return b;
}
// la part de la boîte b couverte par les étiquettes (centrées, l × h), par les places fixes du HUD (coin haut gauche,
// l × h) et par les k premières puces déjà posées
function recouvrement(b, etiquettes, places, posees, k) {
  let aire = 0;
  for (let a = 0; a < places.length; a++) {
    const q = places[a];
    const lx = Math.min(b.x + b.l, q.x + q.l) - Math.max(b.x, q.x), ly = Math.min(b.y + b.h, q.y + q.h) - Math.max(b.y, q.y);
    if (lx > 0 && ly > 0) aire += lx * ly;
  }
  for (let a = 0; a < etiquettes.length; a++) {
    const e = etiquettes[a];
    const lx = Math.min(b.x + b.l, e.x + e.l / 2) - Math.max(b.x, e.x - e.l / 2), ly = Math.min(b.y + b.h, e.y + e.h / 2) - Math.max(b.y, e.y - e.h / 2);
    if (lx > 0 && ly > 0) aire += lx * ly;
  }
  for (let a = 0; a < k; a++) {
    const q = posees[a].boite;
    const lx = Math.min(b.x + b.l, q.x + q.l) - Math.max(b.x, q.x), ly = Math.min(b.y + b.h, q.y + q.h) - Math.max(b.y, q.y);
    if (lx > 0 && ly > 0) aire += lx * ly;
  }
  return Math.ceil(aire) | 0;   // en px entiers (un entier rendu n'est pas mis en boîte)
}
// (les boîtes commencent par l et h : une forme { x, y, l, h } prolongerait celle de la place des étiquettes de
// lentilles.js, { x, y, l }, et ses écritures y deviendraient des nombres mis en boîte — mesuré par l'essai d'allocation)
const essai = { l: 0.5, h: 0.5, x: 0.5, y: 0.5 }, POINTE = { x: 0, y: 0 };

/**
 * Les puces des premières apparitions à l'écran : `[{ numero, t, rang, nom, x, y, place, dessus, boite }]` — (x, y) en px,
 * le centre de la cellule de leur puce vu par la caméra de l'image (la pointe de la puce, à moins d'une cellule de son
 * empreinte) ; place : la première de PLACES_PUCE dont la boîte tient dans l'écran sans couvrir aucune des `etiquettes`
 * de la toile (lentilles.js, etiquettesScene : `{ x, y, l, h }` centrées) ni les puces déjà posées ; si aucune n'est
 * libre, celle qui en couvre le moins (arbitrages du directeur sur le second contrôle du lot C, point 4 : la puce
 * « Tronc » couvrait l'étiquette de la flèche de faim) ; dessus : place === 'dessus' ; boite : boitePuce.
 * `places` : les places fixes du HUD à éviter aussi, `{ x, y, l, h }` (coin haut gauche) — modeleHud passe le bandeau, la
 * carte d'objectif, la ligne du carnet et les boutons de coin (troisième contrôle du lot C, point 4).
 */
export function pucesEcran(vue, actives, camera, etiquettes = [], places = []) {
  return pucesEcranDans(vue, actives, camera, [], [], etiquettes, places);
}
// (T2b-4, décision 203 b) la boîte `b` couvre-t-elle la marque d'un de tes cœurs, au doigt (44 px) ? Une puce y prenait le toucher du cœur (« Veine en déclin », à 823 × 966)
const POINT_COEUR = { x: 0, y: 0 }, DOIGT_COEUR = 22, SUR_COEUR = 1e6;
function surTonCoeur(b, vue, camera) {
  const C = vue.coeurs; if (C === undefined) return false;
  for (let r = 0; r < CO_LIGNES; r++) {
    const k = r * CO_LARGEUR; if (C[k + CO_X] < 0) continue;
    const q = versEcranDans(camera, 2 * C[k + CO_X] + 1, 2 * C[k + CO_Y] + 1, POINT_COEUR, 0.5);
    if (Math.min(b.x + b.l, q.x + DOIGT_COEUR) > Math.max(b.x, q.x - DOIGT_COEUR) && Math.min(b.y + b.h, q.y + DOIGT_COEUR) > Math.max(b.y, q.y - DOIGT_COEUR)) return true;
  }
  return false;
}
// (T2b-4, décision 228 c) `garde` : les signes de la carte (noms-carte.js), qu'un nom ne couvre pas ; sans place, il n'est pas dessiné ; null, la carte d'avant
// (T2b-29, décision 274 d) au téléphone, `cote` (nom-a-cote.js) : la place libre la plus proche hors de ton corps ; ce qu'une place doit encore à la page
const PLACE_LIBRE = { vue: null, camera: null, etiquettes: null, places: null, liste: null, garde: null, actives: null, n: 0, k: 0 };
const placeLibre = (b, q) => !((q.etiquettes.fortes | 0) > 0 && coupeFortes(b, q.etiquettes, q.etiquettes.fortes | 0)) && !coupePanneaux(b, q.places) && !coupePosees(b, q.liste, q.n) && recouvrement(b, q.etiquettes, q.places, q.liste, q.n) === 0
  && !surTonCoeur(b, q.vue, q.camera) && !couvrePointe(b, q.actives, q.k, q.camera) && (q.garde === null || q.garde.libre(b, q.actives[q.k].x, q.actives[q.k].y, q.n));
function pucesEcranDans(vue, actives, camera, liste, reserve, etiquettes, places, garde = null, cote = null) {
  const L = camera.largeurEcran, H = camera.hauteurEcran, fortes = etiquettes.fortes | 0;
  let n = 0;
  for (let k = 0; k < actives.length; k++) {
    const a = actives[k];
    let o = reserve[k];
    if (o === undefined) { o = { numero: 0, t: 0, rang: 0, nom: '', x: 0.5, y: 0.5, cx: 0.5, cy: 0.5, place: 'dessus', dessus: false, boite: { l: 0.5, h: 0.5, x: 0.5, y: 0.5 } }; reserve[k] = o; }
    // (la pointe dans un point de travail de la forme { x, y }, comme ceux de lentilles.js : versEcranDans, partagé, reste
    // monomorphe, et ses écritures de nombres à virgule ne sont pas mises en boîte)
    const p = versEcranDans(camera, 2 * a.x + 1, 2 * a.y + 1, POINTE, 0.5);
    o.x = p.x; o.y = p.y; o.cx = a.x; o.cy = a.y; o.numero = a.numero; o.t = a.t; o.rang = a.rang; o.nom = a.nom;
    const l = largeurPuce(a.nom);
    if (cote !== null) {
      const q = PLACE_LIBRE; q.vue = vue; q.camera = camera; q.etiquettes = etiquettes; q.places = places; q.liste = liste; q.garde = garde; q.actives = actives; q.n = n; q.k = k;
      if (cote.placer(vue, camera, o, l, PUCE_TOUCHER, placeLibre, q)) { o.place = 'cote'; o.dessus = false; liste[n++] = o; }
      continue;
    }
    let choisie = -1, moindre = Infinity, sous = false;
    for (let c = 0; c < TOUTES_PLACES.length; c++) {
      if (c === PLACES_PUCE.length && ((choisie >= 0 && moindre < SUR_COEUR) || !sous)) break;   // les coins : seulement quand un autre nom ou un panneau a pris les quatre places
      const b = boiteA(p, l, TOUTES_PLACES[c], essai);
      // dans l'écran (au-dessus : la règle d'avant, la place d'un toucher et un écart sous le haut)
      if (b.x < 0 || b.x + b.l > L || b.y + b.h > H || (c === 0 ? p.y < PUCE_TOUCHER + ECART : b.y < 0)) continue;
      // (lot U1d, U1-12) jamais sur une étiquette plus forte (menace, objectif, cœur, Azur : les `fortes` premières)
      if (fortes > 0 && coupeFortes(b, etiquettes, fortes)) continue;
      if (coupePanneaux(b, places) || coupePosees(b, liste, n)) { sous = true; continue; }   // (S1-2c2) ni sous un panneau, ni sur un autre nom
      if (garde !== null && !garde.libre(b, a.x, a.y, n)) { sous = true; continue; }
      const dessus = surTonCoeur(b, vue, camera);   // (203 b) sur ton cœur, en dernier recours
      const r = recouvrement(b, etiquettes, places, liste, n) + (couvrePointe(b, actives, k, camera) ? 1 : 0) + (dessus ? SUR_COEUR : 0);
      if (r < moindre) { moindre = r; choisie = c; }
      if (r === 0) break;
    }
    // (lot U1d, U1-12) sous u1, une puce sans place hors des étiquettes plus fortes se cache (audit § 3.6)
    if (choisie < 0 && (fortes > 0 || sous || garde !== null)) continue;
    // aucune place dans l'écran : la règle d'avant (dessus, ou dessous près du haut)
    if (choisie < 0) choisie = p.y >= PUCE_TOUCHER + ECART ? 0 : 1;
    o.place = TOUTES_PLACES[choisie]; o.dessus = choisie === 0;
    boiteA(p, l, o.place, o.boite);
    liste[n++] = o;
  }
  return tronquer(liste, n);
}
// (S1-2c2, vu aux captures) la barre, l'Objectif, la Menace et l'Économie à leur taille vraie, la feuille, ses puces et la bande ouvertes (modeleHud,
// places 10 à 16) : un nom qui ne tient nulle part ailleurs ne s'écrit pas à demi dessous (« Tronc » coupé par la Menace), il se cache
const PREMIER_PANNEAU = 10;
function coupePanneaux(b, places) {
  for (let k = PREMIER_PANNEAU; k < places.length; k++) {
    const q = places[k];
    if (Math.min(b.x + b.l, q.x + q.l) - Math.max(b.x, q.x) > 1 && Math.min(b.y + b.h, q.y + q.h) - Math.max(b.y, q.y) > 1) return true;
  }
  return false;
}
// (S1-2c2) ni sur un des `n` noms déjà posés (« Pont » s'écrivait sur « Tronc » à 390 px)
const coupePosees = (b, posees, n) => {
  for (let k = 0; k < n; k++) { const q = posees[k].boite; if (Math.min(b.x + b.l, q.x + q.l) - Math.max(b.x, q.x) > 1 && Math.min(b.y + b.h, q.y + q.h) - Math.max(b.y, q.y) > 1) return true; }
  return false;
};
// (S1-2c2) à place égale, un nom laisse libre la pointe des autres : posé dessus, il leur ôtait toutes leurs places à la fois
const AUTRE_POINTE = { x: 0, y: 0 };
function couvrePointe(b, actives, k, camera) {
  for (let j = 0; j < actives.length; j++) {
    if (j === k) continue;
    const q = versEcranDans(camera, 2 * actives[j].x + 1, 2 * actives[j].y + 1, AUTRE_POINTE, 0.5);
    if (q.x > b.x - ECART_PUCE && q.x < b.x + b.l + ECART_PUCE && q.y > b.y - ECART_PUCE && q.y < b.y + b.h + ECART_PUCE) return true;
  }
  return false;
}
// (lot U1d, U1-12) la boîte b (coin haut gauche) coupe-t-elle de plus de 1 px une des k premières étiquettes (centrées) ?
function coupeFortes(b, etiquettes, k) {
  for (let a = 0; a < k; a++) {
    const e = etiquettes[a];
    if (Math.min(b.x + b.l, e.x + e.l / 2) - Math.max(b.x, e.x - e.l / 2) > 1 && Math.min(b.y + b.h, e.y + e.h / 2) - Math.max(b.y, e.y - e.h / 2) > 1) return true;
  }
  return false;
}

// ---------------------------------------------------------------- le modèle de l'écran et les cartes

// Les longueurs CSS « n px » des entiers de −1 024 à 8 191, écrites d'avance (une place du HUD au pixel entier).
const PX_MIN = -1024, PX = Array.from({ length: 8192 - PX_MIN }, (_, k) => `${k + PX_MIN}px`);
const px = n => (n >= PX_MIN && n < 8192 ? PX[n - PX_MIN] : `${n}px`);

// La vitesse du bouton Temps, gardée par la vitesse choisie et l'effective au dixième (garde.js).
const AUCUNE = Object.freeze([]);   // pas d'étiquettes de la toile
// (J3) le remplissage d'une jauge, « 0% 100% » à « 100% 100% », et les chiffres des icônes, écrits d'avance
const POURCENTS = Array.from({ length: 101 }, (_, k) => `${k}% 100%`), CHIFFRES = tableEntiers(n => String(n), 999);
const VITESSE = memoire((choisie, dixiemes) => texteVitesse(choisie, dixiemes < 0 ? null : dixiemes / 10));
// (lot U1e, décision 138 c) sous u1, le bouton du temps dit toujours sa vitesse, « × 0 » comprise (la vitesse 0 du banc) ;
// en pause, la vitesse choisie (le bouton Pause dit « ▶ Jouer », SIGNES_BOUTONS.reprendre ; il disait « Reprendre » avant
// ffb969f, corrections d'U1e, m5 de contre-u1e) : le mot « pause » n'est plus sur deux boutons
const VITESSE_U1 = memoire((choisie, dixiemes) => (choisie > 0 ? texteVitesse(choisie, dixiemes < 0 ? null : dixiemes / 10) : VITESSE_NULLE));
const TRAVAUX_HUD = new WeakMap();
function travailHud(m) {
  let t = TRAVAUX_HUD.get(m);
  if (t === undefined) {
    t = {
      carnet: { voix: '', texte: '', place: { x: 0, y: 0, l: 0, h: 0 } },
      // (lot U1b, U1-8) la légende de lentille : la lentille vue à l'image précédente, l'instant de son allumage (ou du
      // dernier toucher), le toucher en attente, et l'objet rendu (repris)
      legende: { vue: 0, depuis: 0, rouvrir: false, l: { lentille: 0, titre: '', ligne: '', rangs: AUCUNE_LEGENDE, repli: '', replie: false, place: null } },
      temps: 0.5, bandePrise: -Infinity,   // (270 d) l'instant de l'image, et l'instant où la bande des fiches était prise, la dernière fois (bandeLibre)
      loupe: { x: 0.5, y: 0.5, cx: 0.5, cy: 0.5, rayon: 0.5, facteur: 0.5, plein: true },
      // (lot U1c, U1-9) la bulle de première rencontre rendue (reprise) et le point de son ancre
      bulle: { id: '', titre: '', texte: '', bouton: null, signe: -1, x: 0, y: 0, l: 0, h: 0, largeur: 0, hauteur: 0, vise: null, p: { x: 0, y: 0 } },
      reserveEmergences: [], cote: creerNomACote(), croix: { x: 0.5, y: 0.5, doigt: false }, coeurLu: new PointEcran(),   // (204-4) la croix du clavier, à l'écran
      // les places fixes du HUD que la puce d'une première apparition évite (reprises : aucune liste neuve par image)
      placesHud: [],
      // les feuilles, la question, la rangée et la carte de lecture : refaites seulement quand leur trame ou leur état change
      feuille: { vue: null, tic: -1, f: null, genre: '', numero: 0, rang: 0, t: 0, valeur: null, sig: new Float64Array(32), n: 0, tampon: new Float64Array(32),
        coeur: { genre: 'coeur', vu: [''], pourquoi: [''], decision: null } },
      question: { vue: null, tic: -1, q: null, valeur: null, travail: travailQuestion() },
      puces: { vue: null, tic: -1, f: null, liste: null, n: -1, valeur: null, sig: new Float64Array(2 * PUCES), ns: 0, tampon: new Float64Array(2 * PUCES) },
      lecture: { vue: null, tic: -1, x: NaN, y: NaN, doigt: false, cx: NaN, cy: NaN, echelle: NaN, L: NaN, H: NaN, dite: null, valeur: null, travail: travailLecture() },
    };
    TRAVAUX_HUD.set(m, t);
  }
  return t;
}
const nouveauModele = () => ({
  bandeau: { addition: '', alterne: null, tresor: null, sens: 0, large: false, ouVa: null, jetons: [], decompte: null, objectif: null, panneau: null, economie: null },
  temps: { pause: false, vitesse: '' }, passer: false, lentille: { active: false, texte: ETIQUETTES.lentille },
  feuille: null, question: null, puces: [], carnet: null, lecture: null, loupe: null, emergences: [], legende: null, bulle: null, propose: null, objectifVif: null, gain: null, hater: null,
});
/**
 * (Lot U1b, U1-8) Un toucher sur la légende repliée la rouvre : elle reste dépliée DUREE_LEGENDE secondes de plus, à
 * compter de l'image suivante du modèle `m` (celui que la page garde d'une image à l'autre).
 */
export function rouvrirLegende(m) { if (m) travailHud(m).legende.rouvrir = true; }
// La feuille de l'état f, gardée tant que la cible de f et ce qu'elle affiche (signatureFeuille) ne changent pas : une trame
// nouvelle la relit sans la refaire ; elle n'est refaite (feuilleDe) que quand son contenu change (troisième contrôle du lot C,
// arbitrage 2 du 08/12 à 3 h 30).
function feuilleGardee(c, vue, f, gain) {
  if (!f) return null;
  const memeCible = c.f === f && c.genre === f.genre && c.numero === f.numero && c.rang === f.rang && c.t === f.t;
  if (memeCible && c.vue === vue && c.tic === vue.tic) return c.valeur;
  const sig = c.tampon, n = signatureFeuille(vue, f, sig, gain);
  c.vue = vue; c.tic = vue.tic;
  if (memeCible && n === c.n) {
    let pareil = true;
    for (let k = 0; k < n && pareil; k++) pareil = sig[k] === c.sig[k];
    if (pareil) return c.valeur;
  }
  c.f = f; c.genre = f.genre; c.numero = f.numero; c.rang = f.rang; c.t = f.t;
  c.tampon = c.sig; c.sig = sig; c.n = n;
  // la feuille du cœur (celle qu'on garde ouverte en jouant) : ses deux lignes gardées par leurs valeurs, dans un objet repris
  if (f.genre === 'coeur' && sig[0] === 1) {
    const o = c.coeur;
    o.vu[0] = VU_COEUR(sig[1], sig[2], sig[3], sig[4]); o.pourquoi = POURQUOI_COEUR(sig[5], sig[6], sig[7], sig[1], sig[8], sig[9]);
    return (c.valeur = o);
  }
  return (c.valeur = feuilleDe(vue, f, { gain }));
}
const VU_COEUR = memoire((tresor, plafond, repu, affame) => feuilleCoeur({ tresor, plafond, repu: repu === 1, faim: affame === 1 ? 3 : 0 }).vu);
// (décision 155 c) marche : −3 sans faim à dire, sinon celle de marcheDuCoeur ; la liste des lignes, gardée par ses valeurs
const POURQUOI_COEUR = memoire((surplus, marche, ordre, tresor, libres, secondes) => [feuilleCoeur({ tresor, surplus, marche: marche === -3 ? null : marche, ordre: ordre < 0 ? 1 : ordre, attend: ordre < 0, coupe: ordre < 0 ? -1 - ordre : 0, libres, secondes }).pourquoi].flat());   // ordre : ses pas (186 b) ; −1 il attend, −2 et −3 coupé (coeurCoupe) ; tresor, libres : ce que dit phraseFaim (199 a)
// la question, relue à chaque trame dans ses objets repris (questionDans)
function questionGardee(c, vue, q, attendus) {
  if (!q) return null;
  if (c.vue === vue && c.tic === vue.tic && c.q === q) return c.valeur;
  c.vue = vue; c.tic = vue.tic; c.q = q;
  c.travail.sortie.annonce = annonceQuestion(vue, q);
  return (c.valeur = questionDans(vue, c.travail, attendus));
}
// la rangée de puces, gardée tant que la feuille, sa liste de puces et leurs noms (signaturePuces) ne changent pas
function pucesGardees(c, vue, f, vide) {
  const l = f && Array.isArray(f.puces) ? f.puces : null;
  if (!l || l.length === 0) return vide;
  const meme = c.f === f && c.liste === l && c.n === l.length;
  if (meme && c.vue === vue && c.tic === vue.tic) return c.valeur;
  c.vue = vue; c.tic = vue.tic;
  const sig = c.tampon, n = signaturePuces(vue, l, sig);
  if (meme && n === c.ns) {
    let pareil = true;
    for (let k = 0; k < n && pareil; k++) pareil = sig[k] === c.sig[k];
    if (pareil) return c.valeur;
  }
  c.f = f; c.liste = l; c.n = l.length; c.tampon = c.sig; c.sig = sig; c.ns = n;
  return (c.valeur = pucesRangee(vue, f));
}
// ce que nomme chaque puce : son genre (1 épingle, 2 cœur, 3 structure) et, pour une structure, son type et sa classe du
// moment (−1 : disparue)
// (décision 157 i) la puce d'une rivale (son nom), d'une de ses formes ou de ses épingles (leur nom) ; avant : une puce vide
function puceAutrui(vue, p) {
  if (p.genre === 'structureAutre') return puceDeSouche(nomStructure(p.t, structureAutreDe(vue, p.org, p.numero)?.c ?? 0), soucheDe(vue, p.org));
  if (p.genre === 'epingleRivale') return puceDeSouche(ETIQUETTES.epingle, soucheDe(vue, p.org));
  return nomSouche(soucheDe(vue, p.org));
}
function signaturePuces(vue, l, sig) {
  const n = Math.min(l.length, PUCES);
  for (let k = 0; k < n; k++) {
    const p = l[k], structure = p.genre === 'structure';
    const r = structure ? ligneStructure(vue, p.numero, p.t) : -1;
    sig[2 * k] = p.genre === 'epingle' ? 1 : p.genre === 'coeur' ? 2 : structure ? 3 : p.genre === 'structureAutre' ? 4 : 0;
    sig[2 * k + 1] = r >= 0 ? vue.structures[r * ST_LARGEUR + ST_TYPE] : p.genre === 'structureAutre' ? structureAutreDe(vue, p.org, p.numero)?.c ?? 0 : -1;
  }
  return 2 * n;
}
function lectureGardee(c, vue, l, camera, d, menaces = AUCUNE, flocons = AUCUNE, dite = null) {
  if (!l) return null;
  if (c.vue === vue && c.tic === vue.tic && c.x === l.x && c.y === l.y && c.doigt === !!l.doigt && c.cx === camera.cx && c.cy === camera.cy
    && c.echelle === camera.echelle && c.L === d.largeur && c.H === d.hauteur && c.dite === dite) return c.valeur;
  c.dite = dite;
  c.vue = vue; c.tic = vue.tic; c.x = l.x; c.y = l.y; c.doigt = !!l.doigt; c.cx = camera.cx; c.cy = camera.cy; c.echelle = camera.echelle; c.L = d.largeur; c.H = d.hauteur;
  return (c.valeur = carteDans(vue, l, camera, d, c.travail, menaces, flocons, dite));
}
/**
 * (Sprint S1, lot S1-1d, § 3.2 et § 3.5) Où s'écrit un refus ou ce que dit un geste raté : entre les panneaux du paysage ; au
 * portrait des panneaux, juste au-dessus de la ligne du carnet ; au portrait de l'acte I, sous le bandeau. px, sans hauteur.
 * (Contre-s1-1d.md, D1) `economie` : la largeur vraie de l'Économie, qui grandit vers la gauche avec ses lignes ; `monte` : le
 * panneau Pouls est sur le disque du portrait (surDisque) : le refus passe alors dans la feuille du bas, vide.
 * (Finitions de T1, décision 154 q.5) `haut` : sa hauteur entre les panneaux du paysage, hors des menaces (hautRefus).
 * (Lot T2b-17, 245 c) `pris` : ce qui se lit déjà au bas du portrait des panneaux (basPris), hautAuPortrait. (260 a, 2) `ecarte` : sa hauteur hors des menaces datées (refusEcarte), ou null.
 */
export function placeRefus(d, largeur, economie = 0, monte = false, haut = HAUT_REFUS, pris = 0, ecarte = null) {
  const P = d.places, h = Math.round(44 * d.e);
  if (ecarte !== null) { const r = placeRefus(d, largeur, economie, monte, haut, pris); r.y = ecarte; return r; }
  if (d.panneaux && !d.portrait) { const x = P.objectif.x + P.objectif.l + 8, E = P.economie; return { x, y: haut, l: E.x + E.l - Math.max(E.l, economie) - 8 - x, h }; }
  return { x: 8, y: monte ? P.feuille.y + 8 : d.panneaux ? hautAuPortrait(P, h, pris) : d.alerte ? d.alerte.y + d.alerte.h + ECART : 100, l: largeur - 16, h };
}
const HAUT_REFUS = 96;
/**
 * (Lot T2b-17, 245 c, vu à 390 × 844) Au téléphone, sa hauteur : juste au-dessus de la ligne du carnet si rien n'est dessous ; jamais sur la rangée des boutons, ni sur ce qui se lit déjà en bas. `pris` : 0, rien ; 1, la
 * ligne du carnet, une bulle ou la consigne d'un ordre ; 2, une feuille, une question ou un aperçu, sa rangée de puces comprise. Forme d'avant : au-dessus de la ligne du carnet, toujours ; « Aucun Appel » était écrit
 * sur [Pouls] et sur le haut de la feuille.
 */
function hautAuPortrait(P, h, pris) {
  const y = P.carnet.y - h - 4, b = P.pouls ?? P.lentille, bas = b.y + b.h;
  if (pris === 2) return Math.min(b.y, P.puces.y) - h - 4;
  if (y >= bas || y + h <= b.y) return y;
  return pris === 0 && P.barre !== undefined && bas + 2 + h <= P.barre.y ? bas + 2 : b.y - h - 4;
}
/**
 * (Lot T2b-17, 245 c) Au téléphone du dédale, la feuille n'a que cent pixels entre les boutons et la barre d'ordres, et la ligne du carnet s'y écrit : le panneau du revenu, qui ne montre rien sur la carte, prend le bas du disque comme le
 * panneau Pouls, à la hauteur de ce qu'il dit (creerHauteurFeuille), et la ligne se lit dessous. Forme d'avant : cinq lignes, et la phrase se taisait derrière lui.
 */
export const revenuMonte = d => d.portrait && d.panneaux && d.places.barre !== undefined;
/**
 * (S1-2c2, vu aux captures) La plaque de la Menace au portrait de l'acte I quand une rivale va dévorer ton cœur (`d.alerte`, posée et mesurée par
 * ecran-j2.js le temps de l'annonce) : toute la largeur, sous les deux étages, avec les mots du paysage. Avant : 90 × 40 px, « Azur va dévorer »,
 * sans « ton cœur », ni le décompte, ni quoi faire, dans les six secondes où la partie se perd. `h` : trois lignes de 14 px et deux de 18, estimées.
 */
export const placeAlerte = d => ({ x: ECART, y: d.places.objectif.y + d.places.objectif.h + ECART, l: d.largeur - 2 * ECART, h: Math.round(118 * d.e) });
/**
 * (Finitions de T1, décision 154 q.5 ; vue sur use-01 : « Ton corps y est déjà » couvrait « Scalpel 2:51 ») La hauteur de la ligne des
 * refus entre les panneaux du paysage : la plus proche de HAUT_REFUS, juste au-dessus ou au-dessous d'une menace (`menaces` : zonesMenace,
 * centrées), qui n'en coupe aucune ; HAUT_REFUS sans menace dessous, ou si rien n'est libre. Rien n'est alloué.
 */
export function hautRefus(d, menaces) {
  if (!d.panneaux || d.portrait) return HAUT_REFUS;
  const h = Math.round(44 * d.e), g = d.places.objectif.x + d.places.objectif.l + 8, D = d.places.economie.x - 8;
  if (refusLibre(HAUT_REFUS, h, g, D, menaces)) return HAUT_REFUS;
  let mieux = HAUT_REFUS, ecart = Infinity;
  for (let k = 0; k < menaces.length; k++) for (let s = 0; s < 2; s++) {
    const Z = menaces[k], y = s === 0 ? Math.floor(Z.y - Z.h / 2) - h - 4 : Math.ceil(Z.y + Z.h / 2) + 4, a = Math.abs(y - HAUT_REFUS);
    if (a < ecart && y >= 8 && y + h <= d.hauteur - 8 && refusLibre(y, h, g, D, menaces)) { mieux = y; ecart = a; }
  }
  return mieux;
}
function refusLibre(y, h, g, D, menaces) {
  for (let k = 0; k < menaces.length; k++) { const Z = menaces[k]; if (Z.x + Z.l / 2 > g && Z.x - Z.l / 2 < D && Z.y + Z.h / 2 > y && Z.y - Z.h / 2 < y + h) return false; }
  return true;
}
/**
 * (Décision 260 a, 2) La hauteur où un refus de `texte` ne couvre aucune menace datée (`datees`, placesDatees de lentilles.js : le mot ; MARGE_CISEAUX sous lui, les ciseaux qu'on touche), ou null : la sienne
 * (placeRefus) n'en couvre pas. Sinon, au téléphone, la place vide de la feuille, sous les boutons, quand rien ne s'y lit ; puis juste au-dessus ou au-dessous d'une menace, au plus près de la sienne. Forme
 * d'avant : seules les plaques des scalpels et des lampes, au paysage (hautRefus) ; à 390 px, « Azur te coupe dans 2 s » se lisait sous un refus. (T2b-20) Une fiche ouverte (`pris` 2), jamais sur ses puces.
 */
export function refusEcarte(d, texte, haut, pris, datees) {
  if (datees.length === 0) return null;
  const r = placeRefus(d, d.largeur, 0, false, haut, pris), h = Math.max(r.h, Math.round((20 * lignesTexte(texte, r.l - 20) + 4) * d.e)), bas = d.portrait ? (pris === 2 ? Math.min(d.places.lentille.y, d.places.puces.y) : d.places.lentille.y) - 4 : d.hauteur - 8, sommet = d.portrait ? d.places.objectif.y + d.places.objectif.h + 4 : 8;
  const libre = y => { for (const q of datees) if (q.x < r.x + r.l && q.x + q.l > r.x && q.y - 4 < y + h && q.y + q.h + MARGE_CISEAUX > y) return false; return true; };
  if (libre(r.y)) return null;
  if (d.portrait && pris === 0) return d.places.feuille.y + 8;
  let mieux = null;
  for (const q of datees) for (const y of [Math.floor(q.y) - h - 4, Math.ceil(q.y + q.h + MARGE_CISEAUX)]) if (y >= sommet && y + h <= bas && libre(y) && (mieux === null || Math.abs(y - r.y) < Math.abs(mieux - r.y))) mieux = y;
  return mieux;
}
const MARGE_CISEAUX = 34;
/** Le panneau Pouls `pouls` (modeleHud().pouls, ou null) est-il monté sur le disque du portrait ? */
export const surDisque = (d, pouls) => d.portrait && pouls !== null && pouls.place !== d.places.feuille;

/**
 * La place de l'aperçu d'un acte et de [Confirmer], écrite dans `o` : la rangée de puces au paysage, le haut de la feuille au portrait.
 * (S1-2c2, vu aux captures) `d.bandeFantome` : la hauteur que son texte demande, lue par ecran-j2.js (absente : la place seule). Plus haute que
 * la place, la bande monte au paysage et descend au portrait : le bord où tient [Confirmer] ne bouge pas. Avant, un aperçu de trois lignes
 * débordait d'une bande d'une ligne, et la première s'écrivait sur la carte, sans fond.
 * (Décision 197 e) Au portrait, si la place manque sous elle, elle remonte : jamais hors de la fenêtre, jamais sur la barre d'ordres.
 */
export function zoneFantome(d, o) {
  const q = d.portrait ? d.places.feuille : d.places.puces, base = d.portrait ? 2 * PUCE_TOUCHER : q.h, h = Math.max(base, d.bandeFantome ?? 0);
  const bas = d.places.barre ? d.places.barre.y - ECART_CASE : d.hauteur;
  o.x = q.x; o.y = d.portrait ? Math.max(0, Math.min(q.y, bas - h)) : q.y + base - h; o.l = q.l; o.h = h;
  return o;
}
// La bande, gardée par la disposition (un objet du module, à lui seul, ajoutait 150 octets à chaque redessin : tests/ecran-allocations.test.mjs)
const bandeDe = d => zoneFantome(d, d.bande ??= { x: 0, y: 0, l: 0, h: 0 });
/**
 * (S1-2c2, vu aux captures) Les places qui s'ouvrent sur la carte, ajoutées à `liste` : la bande d'un aperçu, la feuille, avec la rangée de ses puces, ou la question. Les mots
 * de la carte les évitent comme le bandeau et les coins : « dévore » d'Azur se lisait à travers la feuille du cœur. L'Objectif, la Menace et
 * l'Économie y sont à leur taille mesurée (d.vraies, ecran-j2.js) : ils grandissent avec leurs lignes, de 184 à 306 px à Premier contact.
 */
export function placesOuvertes(d, etat, liste) {
  const V = d.vraies ?? null;
  if (V !== null) { if (V.objectif.h > 0) liste.push(V.objectif); if (V.menace.h > 0) liste.push(V.menace); if (V.economie.h > 0) liste.push(V.economie); }
  if (etat.fantome) liste.push(bandeDe(d));
  if (etat.feuille || etat.question) liste.push(d.places.feuille);
  if (etat.feuille && Array.isArray(etat.feuille.puces) && etat.feuille.puces.length > 0) liste.push(d.places.puces);
  return liste;
}

/**
 * (Lot T2b-17) Les places du bandeau `eviter`, ajoutées à `liste` ; au téléphone, l'Objectif plié (`plie`), ses 136 px gardés et ceux de la Menace ne tiennent plus rien : leur taille mesurée suffit (placesOuvertes), et la
 * flèche de la sortie garde une place au-dessus du panneau du revenu.
 */
export function placesBandeau(eviter, d, plie, liste) {
  const V = d.vraies ?? null, P = d.places, mesure = plie === true && d.portrait && V !== null && V.objectif.h > 0;
  for (let k = 0; k < eviter.length; k++) if (!mesure || (eviter[k] !== P.objectif && eviter[k] !== P.menace)) liste.push(eviter[k]);
  return liste;
}
/** (227, lot T2b-17) Ce que le bandeau `b` de l'acte II écrit sous les étages : les puces, les icônes et, au portrait, le P stocké ; leurs places, ajoutées à `liste` comme placesOuvertes. */
export function placesActe2(b, liste) {
  const a = b.acte2 ?? null; if (a === null) return liste;
  for (let k = 0; k < a.puces.length; k++) liste.push(a.puces[k].place);
  liste.push(a.icones.place); if (a.stock !== null) liste.push(a.stock.place);
  return liste;
}

// (Lot U1c, U1-9 ; audit § 3.5 ; refondu aux décisions 206 d et 208 b 4, lot T2b-4) La place d'une bulle de première rencontre, ou d'une proposition : la ligne du bas, celle du
// carnet, à sa largeur, son bas sur le bas de la ligne (ligne-bas.js : la ligne remplacée attend). Hauteur estimée : le titre et les lignes du texte à 14 px × e (7,4 px × e par
// signe, interligne 1,35), le jeu de 8 px × e en haut et en bas. Elle monte, de PAS_LIGNE en PAS_LIGNE, au-dessus de ce qu'elle ne doit pas couvrir : un panneau, une feuille, une
// épingle, ce qu'elle désigne ; si rien n'est libre au-dessus, plus étroite, la place de l'écran entier la plus proche. Elle garde sa place tant qu'elle y tient. Ce qu'elle désigne est entouré de
// quatre coins (signes.js) : `vise`, à l'écran, ou null (le Délié, sous l'Économie). Formes d'avant : à 28, 70 ou 112 px du point désigné, d'un côté ou de l'autre, un trait vers lui ; le
// Délié sous l'Économie : elle cachait le contact, et le compte d'une coupe.
const PLACES_BULLE = Object.freeze(['objectif', 'menace', 'economie', 'legende', 'carnet', 'lentille', 'temps', 'plus', 'moins', 'pouls', 'lame', 'barre', 'carnetPage']);
// la ligne du carnet, dont elle prend la place, et la légende, qui n'est là que sous une lentille (zonesBulle)
const PAS_POUR_ELLE = Object.freeze(PLACES_BULLE.map(nom => nom === 'carnet' || nom === 'legende'));
// (corrections de S1-1f, m6) si toutes les places au-dessus de la ligne coupent un panneau, celles de l'écran entier, à ce pas
const PAS_GRILLE = 24;
/** La largeur d'une bulle qui n'a pas trouvé de place au-dessus de la ligne du bas, à l'échelle 1 : elle se glisse entre deux panneaux (celle de la forme d'avant). */
export const LARGEUR_BULLE = 270;
/** (S1-2c3, décision 172 b, 3) La place de la croix d'une bulle partie prend encore les touchers ces ms-là. */
export const DUREE_GARDE = 1000;
// (T2b-24) les lignes que font des mots entiers, à `n` signes par ligne : sans la croix (12 px à gauche, 28 à droite) et avec ses mots coupés, une bulle étroite se croyait plus basse d'une ligne et couvrait les puces d'une fiche
function lignesDeMots(texte, n) {
  let lignes = 1, x = 0, mot = 0;
  for (let i = 0; i <= texte.length; i++) {
    if (i < texte.length && texte.charCodeAt(i) !== 32) { mot++; continue; }
    if (x > 0 && x + 1 + mot > n) { lignes++; x = mot; } else x += (x > 0 ? 1 : 0) + mot;
    mot = 0;
  }
  return lignes;
}
/** La hauteur estimée d'une bulle de largeur `l` (px) pour `texte`, à l'échelle `e` ; (S1-2c3, 161 h) sans titre, avec un bouton : une proposition. */
export function hauteurBulle(texte, l, e, titre = true, bouton = false) {
  const interieur = l - 24 * e, signe = 7.4 * e, ligne = 14 * 1.35 * e;
  const n = Math.max(1, Math.ceil(((texte || '').length * signe) / Math.max(1, interieur)), lignesDeMots(texte || '', Math.max(1, l - 40 * e) / (6.8 * e)));
  return 16 * e + ((titre ? 1 : 0) + n) * ligne + 4 * e + (bouton ? HAUT_ACTION * e : 0);
}
const HAUT_ACTION = 50;   // le bouton d'une proposition : 44 px, et 6 au-dessus
function aireCouverte(x, y, l, h, q) {
  const a = Math.min(x + l, q.x + q.l) - Math.max(x, q.x), b = Math.min(y + h, q.y + q.h) - Math.max(y, q.y);
  return a > 0 && b > 0 ? a * b : 0;
}
// (banc d'u1c, Premier contact) la largeur que prend vraiment le panneau Économie : ancré à droite (style.right), il
// s'élargit vers la gauche pour sa plus longue ligne (7,4 px par signe à 14 px × e comme hauteurBulle ; le surplus à
// 18 px ; la jauge du trésor 6 + 96 × e ; la puce Délié, « ◌ » compris, padding 10 + 10 et bord 1 + 1), plus son padding
// (12 + 12 × e) et son bord ; au moins sa place `l`
const longueur = t => (typeof t === 'string' ? t.length : 0);
// (lot U1e, 138 c) la plus longue ligne d'un texte à sauts de ligne (l'addition nommée), sans objet neuf
function longueurLigne(t) {
  if (typeof t !== 'string') return 0;
  let m = 0, n = 0;
  for (let k = 0; k < t.length; k++) { if (t.charCodeAt(k) === 10) n = 0; else if (++n > m) m = n; }
  return m;
}
// (décision 194 c) « Détail › », son bord et l'écart avec le gain ; (194 a) la jauge du Trésor, après ses mots ; la largeur la plus petite du panneau tient « Trésor baisse à
// 10 / 15 S » et sa jauge : il ne change pas de largeur d'un pouls à l'autre, sauf pour une cause plus longue
const LARGEUR_DETAIL = 74, JAUGE_TRESOR = 52, LARGEUR_ECONOMIE = 246;
// (T2b-20) au téléphone couché, la carte n'a que la hauteur de l'écran : une longue phrase élargissait le panneau jusque sur le cœur d'Azur. Là, il garde sa largeur (`serre`), et sa phrase va à la ligne
const COUCHE = 480, TEXTE_SERRE = LARGEUR_ECONOMIE - 26, PUCE_SERREE = TEXTE_SERRE - 22;
const enPlus = (l, large) => Math.max(0, Math.ceil(l / large) - 1);
function largeurEconomie(ec, e, l, serre = false) {
  if (!ec) return l;
  if (serre) return Math.max(l, LARGEUR_ECONOMIE * e);
  const s = 7.4 * e;
  let w = longueur(ec.surplus) * s * 18 / 14 + LARGEUR_DETAIL * e;
  w = Math.max(w, longueurLigne(ec.addition) * s, longueur(ec.appels) * s + 40 * e);
  if (ec.cause) w = Math.max(w, (longueur(ec.cause) + (ec.causeOu ? 2 : 0)) * 7 * e);
  if (ec.tresor) w = Math.max(w, longueur(ec.tresor) * s + (senSansJauge(ec.sens) ? 0 : 6 + JAUGE_TRESOR * e));
  if (ec.stockP) w = Math.max(w, (longueur(ec.stockP) + (ec.pourri ? longueur(ec.pourri) : 0)) * s + 8);
  if (ec.hater) w = Math.max(w, longueur(ec.hater.texte) * s + 20 * e, (longueur(ec.hater.prix) + 7) * s + 28 * e);   // (266 d) ses deux lignes, sa marge et son bord
  if (ec.puces && ec.puces.delie) w = Math.max(w, (4 + longueur(ec.puces.delie)) * s + 22);   // ses deux signes, « ◌ » et « › »
  return Math.max(l, LARGEUR_ECONOMIE * e, w + 24 * e + 2);
}
// (lot S1-1d) la hauteur du panneau par ses lignes, estimée : l'addition sur deux lignes, le P, le trésor plein, les puces des nutriments
// (lot S1-1f) « Trésor plein » et la ligne d'état vont à la ligne dans la largeur de la place (212 px moins 24 de marge et 2 de bord) :
// à 260 px, elles élargissaient le panneau sous une bulle qui le croyait à sa place
const LIGNE_ETAT = 186;
function hauteurEconomie(ec, e, serre = false) {
  if (!ec) return 0;
  let n = 5;
  if (ec.stockP) n++;
  if (ec.cause) n++;   // (décision 194) une rangée, jamais deux ; forme d'avant : à la ligne dans LIGNE_ETAT
  if (serre) n += enPlus(longueur(ec.cause) * 7, TEXTE_SERRE) + enPlus((longueur(ec.puces.delie) + 2) * 7, PUCE_SERREE);
  const large = serre ? TEXTE_SERRE : LIGNE_ETAT;
  if (ec.plein) n += Math.ceil(longueur(ec.plein) * 7.4 / large);
  if (ec.corps) n += Math.ceil(longueur(ec.corps) * 7.4 / large);
  if (serre && ec.hater) n += enPlus(longueur(ec.hater.texte) * 7.4, TEXTE_SERRE - 20);
  return (24 + (ec.hater ? 52 : 0) + (serre ? 17 : 19) * n + (ec.puces.delie ? 28 : 0) + (ec.nutriments ? 54 : 0)) * e;
}
// (corrections d'u1d, M1 de contre-u1d.md ; décision 127 a) le poids d'un px² de panneau fixe : plus que tout le reste
// qu'une bulle peut couvrir (le point ×100 sur 24 × 24 px × e², les épingles), pour qu'une place qui coupe un panneau ne
// soit jamais retenue tant qu'une autre n'en coupe aucun
const POIDS_PANNEAU = 1e6;
// (S1-1e) une épingle du joueur : sa demi-largeur et 2 px ; le poids d'un de ses px², et de toutes au plus ; POIDS_LOIN, un
// bord effleuré
const POINTS_ROUTE = 24, MARGE_EPINGLE = RAYON_TETE + 2, POIDS_EPINGLE = 1000, EPINGLES_MAX = 9e5, POIDS_LOIN = 1e5;
// ce que couvre la bulle posée en (x, y) : les panneaux fixes (l'Économie à sa largeur vraie, `Eco`), sauf la ligne du carnet dont elle prend la place et la légende cachée, au poids
// POIDS_PANNEAU ; puis le point désigné (×100) et les épingles du joueur. (Forme d'avant : aussi les étiquettes de la toile, les murs et le corps ; en bas, ce sont les étiquettes qui
// l'évitent, comme elles évitent la ligne du carnet.)
function couvertureBulle(x, y, l, h, p, e, P, camera, Eco, zones, epingles) {
  const u = Math.min(x + l, p.x + 12 * e) - Math.max(x, p.x - 12 * e), v = Math.min(y + h, p.y + 12 * e) - Math.max(y, p.y - 12 * e);
  let couvre = u > 0 && v > 0 ? u * v * 100 : 0;
  for (let j = 0; j < PLACES_BULLE.length; j++) { if (PAS_POUR_ELLE[j]) continue; const q = Eco !== null && PLACES_BULLE[j] === 'economie' ? Eco : P[PLACES_BULLE[j]]; if (q) couvre += aireCouverte(x, y, l, h, q) * POIDS_PANNEAU; }
  // (S1-1d) l'aperçu d'un acte et la réponse d'un geste, tant qu'ils sont montrés : au poids d'un panneau
  for (let j = 0; j < zones.length; j++) if (zones[j] !== null) couvre += aireCouverte(x, y, l, h, zones[j]) * POIDS_PANNEAU;
  // (S1-1e, banc des gestes) les épingles du joueur, tête et pointe : sous la bulle, un toucher ne les atteint pas. Elles pèsent plus que
  // tout le reste, moins qu'un px² de panneau (EPINGLES_MAX)
  let cachees = 0;
  if (epingles !== null) for (let r = 0; r < EP_LIGNES; r++) {
    const b = r * EP_LARGEUR;
    if (epingles.epingles[b + EP_NUMERO] === VIDE) continue;
    // (S1-2c1) une Route : chaque jalon qui reste, à l'échelle de l'écran
    const T = tetesDe(epingles, r, TETES), m = T.route ? RAYON_JALON * e + 2 : MARGE_EPINGLE, haut = T.route ? SOMMET_JALON * e : SOMMET_EPINGLE;
    for (let k = 0; k < T.n; k++) {
      const q = versEcranDans(camera, 2 * T.xy[2 * k] + 1, 2 * T.xy[2 * k + 1] + 1, POINT_LIGNE, 0.5), x0 = q.x, y0 = q.y; placerGoutte(camera, T.xy[2 * k], T.xy[2 * k + 1], q);
      const a = Math.min(x + l, q.x + m) - Math.max(x, q.x - m), c = Math.min(y + h, q.y + 3) - Math.max(y, q.y - haut - 2);
      if (a > 0 && c > 0) cachees += POIDS_LOIN + a * c * POIDS_EPINGLE;   // (finitions de T1) un bord effleuré suffit pour chercher plus loin
      // (S1-2c2, 164 h) le trait d'une Route, d'un jalon au suivant : chaque point relevé sous la bulle, comme un bord d'épingle effleuré
      if (k + 1 < T.n) {
        const s = versEcranDans(camera, 2 * T.xy[2 * k + 2] + 1, 2 * T.xy[2 * k + 3] + 1, POINT_LIGNE, 0.5), dx = (s.x - x0) / POINTS_ROUTE, dy = (s.y - y0) / POINTS_ROUTE;
        for (let i = 1; i < POINTS_ROUTE; i++) { const u = x0 + i * dx, v = y0 + i * dy; if (u > x - 2 && u < x + l + 2 && v > y - 2 && v < y + h + 2) cachees += POIDS_LOIN; }
      }
    }
  }
  return couvre + Math.min(EPINGLES_MAX, cachees);
}
// l'Économie à la largeur et à la hauteur que ses lignes lui donnent (`economie` : le modèle du panneau), écrite dans `o.economie` ; null sans elle
function placeEconomie(o, d, economie, e) {
  const E = d.places.economie, serre = d.serre; if (!E) return null;
  const w = largeurEconomie(economie, e, E.l, serre), Eco = o.economie ??= { x: 0, y: 0, l: 0, h: 0 };
  Eco.x = E.x + E.l - w; Eco.y = E.y; Eco.l = w; Eco.h = Math.max(E.h, hauteurEconomie(economie, e, serre));
  return Eco;
}
// (S1-1f, m6 ; commune depuis S1-1e, n3) la place de l'écran entier, au pas PAS_GRILLE, qui couvre le moins de panneaux, d'épingles et du point `point`,
// et de celles-là la plus proche du point `vers`, écrite dans `o`
const SANS_POINT = Object.freeze({ x: -1e6, y: -1e6 });
function chercherPlace(o, L, H, marge, vx, vy, point, e, P, camera, Eco, zones, epingles) {
  const l = o.l, h = o.h, pas = PAS_GRILLE * e, nx = Math.max(1, Math.ceil((L - 2 * marge - l) / pas)), ny = Math.max(1, Math.ceil((H - 2 * marge - h) / pas));
  let pire = Infinity, dMin = Infinity;
  for (let j = 0; j <= ny; j++) for (let k = 0; k <= nx; k++) {
    const x = marge + (L - 2 * marge - l) * k / nx, y = marge + (H - 2 * marge - h) * j / ny;
    const couvre = couvertureBulle(x, y, l, h, point, e, P, camera, Eco, zones, epingles), dist = Math.hypot(x - vx, y - vy);
    if (couvre < pire || (couvre === pire && dist < dMin)) { pire = couvre; dMin = dist; o.x = x; o.y = y; }
  }
}
export function placeBulle(d, camera, bulle, o = { id: '', vise: null, p: { x: 0, y: 0 } }, vue = null, economie = null, zones = AUCUNE) {
  const e = d.e || 1, L = d.largeur, H = d.hauteur, P = d.places, C = P.carnet, marge = 8 * e, epingles = vue !== null && vue.epingles !== undefined ? vue : null;
  const l = Math.min(C.l, L - 2 * marge), titre = bulle.titre !== '', bouton = (bulle.bouton ?? null) !== null, h = hauteurBulle(bulle.texte, l, e, titre, bouton);
  const etroite = Math.min(LARGEUR_BULLE * e, L - 2 * marge), haute = hauteurBulle(bulle.texte, etroite, e, titre, bouton);
  const meme = o.id === bulle.id && (o.l === l && o.h === h || o.l === etroite && o.h === haute) && o.largeur === L && o.hauteur === H;   // (S1-2c3) une fenêtre d'une autre taille (un téléphone tourné) : sa place d'avant peut être hors de l'écran
  o.largeur = L; o.hauteur = H;
  o.id = bulle.id; o.titre = bulle.titre; o.texte = bulle.texte; o.partante = bulle.partante === true; o.bouton = bulle.bouton ?? null; o.numero = bulle.numero ?? 0; o.signe = bulle.signe ?? -1;
  const a = bulle.ancre; o.vise = a.genre === 'place' ? null : versEcranDans(camera, 2 * a.x + 1, 2 * a.y + 1, o.p, 0.5);
  const p = o.vise ?? SANS_POINT, Eco = placeEconomie(o, d, economie, e), x = Math.max(marge, C.x), bas = C.y + C.h - h;
  if (meme && couvertureBulle(o.x, o.y, o.l, o.h, p, e, P, camera, Eco, zones, epingles) === 0) return o;
  // la ligne du carnet, puis de plus en plus haut ; aucune libre : plus étroite, la plus proche de l'écran entier
  o.l = l; o.h = h; o.x = x;
  for (let y = bas; y >= marge; y -= PAS_LIGNE * e) if (couvertureBulle(x, y, l, h, p, e, P, camera, Eco, zones, epingles) === 0) { o.y = y; return o; }
  o.l = etroite; o.h = haute; chercherPlace(o, L, H, marge, x, bas, p, e, P, camera, Eco, zones, epingles);
  return o;
}
// (S1-1d, § 3.3 point 5 et § 3.5) ce que la bulle évite tant que c'est montré : l'aperçu d'un acte, la réponse d'un geste,
// (corrections de S1-1f, m6) la place ouverte en bas, `ouvert` (le panneau Pouls, ou la feuille ; null sans elle), les panneaux du haut à leur taille vraie ; une liste reprise, ses places refaites quand la disposition change
// (S1-2c2, 164 h) la rangée des puces d'une feuille ouverte, tant qu'elle en a ; (décision 190 c) les comptes à rebours de l'adversaire (`datees`, placesDatees de
// lentilles.js), au poids d'un panneau : une bulle déjà posée s'en va quand l'un d'eux arrive dessous
const ZONES_FIXES = 12;
function zonesBulle(d, fantome, refus, ouvert, t, haut, puces, datees, legende, pris, hater) {
  const z = t.zonesBulle ??= { d: null, liste: Array(ZONES_FIXES).fill(null), fantome: { x: 0, y: 0, l: 0, h: 0 }, refus: null };
  if (z.d !== d) { z.d = d; z.refus = placeRefus(d, d.largeur); }
  if (fantome) zoneFantome(d, z.fantome);   // (S1-2c2) sa hauteur suit son texte
  if (d.panneaux) z.refus.y = d.portrait ? hautAuPortrait(d.places, z.refus.h, pris) : haut;
  z.liste[0] = fantome ? z.fantome : null; z.liste[1] = refus !== null ? z.refus : null; z.liste[2] = ouvert;
  // (corrections de S1-1f, m6) l'Objectif, la Menace et l'Économie tels qu'ils sont à l'écran (d.vraies, mesurés par ecran-j2.js)
  const v = d.vraies ?? null; z.liste[3] = v && v.objectif; z.liste[4] = v && v.menace; z.liste[5] = v && v.economie; z.liste[6] = puces ? d.places.puces : null;
  // (S1-2c3, 161 h) au portrait, les étages du haut : le revenu, le trésor et l'état du cœur (l'Objectif est déjà une place de PLACES_BULLE)
  const P = d.portrait ? d.places : null; z.liste[7] = P && P.addition; z.liste[8] = P && P.tresor; z.liste[9] = P && P.alterne;
  z.liste[10] = legende !== null ? legende.place : null;   // (208 b 4) dépliée ou repliée, tant qu'elle est là
  z.liste[11] = hater;   // (270 d) [Hâter] au téléphone debout, comme une fiche
  for (let k = 0; k < datees.length; k++) z.liste[ZONES_FIXES + k] = datees[k];
  return tronquer(z.liste, ZONES_FIXES + datees.length);
}
const AUCUNE_PUCE = Object.freeze([]);
const AUCUNE_LEGENDE = Object.freeze([]);

// (décision 266 d) [Hâter], tant qu'un de tes Appels revient, au Trésor de qui le lieu le permet : il prend la place du compte, qu'il porte avec ce qu'il ôte et ce qu'il prend. `parti` : pressé à l'instant.
// (270 d) Au téléphone debout, il est dans la bande des fiches, et une fiche ouverte la lui prend : la ligne du Trésor dit alors le compte. Rend sa place dans cette bande, null sans elle.
function haterDans(vue, m, t, e, d) {
  const o = offreHate(vue, t.hater ??= { jeton: -1, fin: -1, s: 0, avant: 0, apres: 0, entier: false, pose: false, inactif: false, texte: '', prix: '', dit: '' }), ec = m.bandeau.economie, libre = !d.portrait || bandeLibre(e, d, t);
  m.hater = libre ? o : null; if (ec !== null) ec.hater = m.hater; if (o === null) return null;
  if (!libre) { m.bandeau.decompte = (o.pose ? DECOMPTE_POSE : DECOMPTE)(o.avant); return null; }
  o.inactif = o.s === 0 || e.hate === true; o.texte = COMPTE_HATE(o.avant, o.apres, o.pose); o.prix = PRIX_HATE(o.s, o.entier); o.dit = DIT_HATE(o.avant, o.apres, o.pose, o.s); m.bandeau.decompte = null;
  return d.portrait ? d.places.hater : null;
}
// Une feuille (celle du gain et le panneau Pouls aussi), une question ou un aperçu la prend ; la consigne d'un ordre armé aussi, là où elles se toucheraient. Fermée, elle reste vide GARDE_BANDE secondes : le
// second toucher d'un doigt qui pressait [Pousser] ne paie pas un Appel.
const GARDE_BANDE = 1;
function bandeLibre(e, d, t) {
  const q = d.places.hater, a = d.places.aide, temps = t.temps; if (q === undefined) return false; if (temps < t.bandePrise) t.bandePrise = -Infinity;
  if (e.feuille || e.question || e.fantome || (ordreEnCours(e) && a !== undefined && coupePlace(q.x, q.y, q.l, q.h, a) === 1)) { t.bandePrise = temps; return false; }
  return temps - t.bandePrise >= GARDE_BANDE;
}
/** (270 d) La ligne du carnet, `q`, là où [Hâter] la couvrirait au téléphone debout (une bande basse) : au-dessus des boutons, comme sur une question. `m` : le modèle de l'image. Réécrit `q`, et le rend. */
export function laisserHater(d, m, q) {
  const h = d.portrait && (m.hater ?? null) !== null ? d.places.hater : undefined; if (h !== undefined && coupePlace(q.x, q.y, q.l, q.h, h) === 1) q.y = d.places.lentille.y - ECART - q.h;
  return q;
}
// (270 d) Au téléphone debout, la ligne du Trésor et ses gouttes, une par Appel, tiennent entières : « Dépensé » lui laisse la place (ADDITION_ETROITE). Une cause écrite à la place de l'addition la prend, et un
// écran de moins de TRESOR_LARGE px ne l'a pas : la ligne perd son verbe, jamais une goutte. Forme d'avant : « Trésor monte à 12 / 15 S » poussait la troisième hors de l'écran, à 390 px.
const ADDITION_ETROITE = 130, TRESOR_LARGE = 360;
function tresorEntier(vue, m, d) {
  const b = m.bandeau, large = b.large = d.portrait && d.largeur >= TRESOR_LARGE && !(m.gain !== null && m.gain.dansAddition); if (!d.portrait || large || b.sens === 0 || b.tresor === null) return;
  let h = 0; while (vue.coeurs[h * CO_LARGEUR + CO_X] < 0) h++;
  const lu = lireTresor(vue, h); b.tresor = TRESOR(lu.t, lu.plafond, 0); b.sens = 0;
}

/**
 * Ce que l'écran montre à une image. Entrées : `vue` (la dernière trame lue), `etat` (controle.etat()), `ligne`
 * (carnet.ligne()), `temps` (secondes d'affichage), `vitesse` (`{ choisie, effective }`, vitesseAffichee de l'horloge),
 * `camera`, `disposition`, `emergences` (actives() du suivi), `etiquettes` (celles de la toile, etiquettesScene de
 * lentilles.js : les puces d'apparition les évitent), `datees` (placesDatees de lentilles.js, que la bulle ne couvre pas). Rend `{ bandeau, temps: { pause, vitesse }, lentille:
 * { active, texte }, feuille, question, puces, carnet: { voix, texte, place } | null, lecture, loupe, emergences }`.
 * La loupe de sélection a un cadre plein (`plein: true`) ; la ligne du carnet monte au-dessus de la rangée de puces quand
 * une feuille est ouverte.
 * `sortie` : le modèle écrit, que la page garde d'une image à l'autre : ses objets et ses listes sont repris, ses textes
 * gardés par ce qu'ils affichent, et la feuille, la question, la rangée de puces et la carte de lecture ne sont refaites
 * que si leur trame (vue et tic) ou leur état change ; un redessin n'alloue alors rien (arbitrage du 08/12, J1-21). Sans
 * sortie, un modèle neuf, entièrement recalculé.
 */
export function modeleHud({ vue, etat = {}, ligne = null, temps = 0, vitesse = { choisie: 1, effective: null }, camera, disposition: d, emergences = [], etiquettes = AUCUNE, notions = null, actes = undefined, chiffresPioche = null, bulle = null, menaces = AUCUNE, flocons = AUCUNE, lieuEcran = null, seuilPoussee = 5, sorts = AUCUNE, placeLigne = null, suiviAzur = null, gain = null, arrets = AUCUNE, causes = AUCUNE, datees = AUCUNE, signes = null, pression = null, versSortie = null }, sortie) {
  const garder = sortie !== undefined, m = garder ? sortie : nouveauModele(), t = travailHud(m), e = etat ?? {}, pause = !!e.pause;
  if (m.bandeau === undefined) Object.assign(m, nouveauModele());
  bandeauDans(vue, d.portrait, m.bandeau, e.enVol | 0, gain !== null ? gain.tresor : 0);
  if (d.portrait) t.temps = Number.isFinite(temps) ? temps : 0;   // (écrit, pas passé : un nombre à virgule passé à une fonction s'alloue à chaque redessin)
  const placeHater = haterDans(vue, m, t, e, d);
  acte2Dans(vue, e.nutriment | 0, d.portrait, d.places, m.bandeau);   // (J3, § 2.1) le bandeau à K ≥ 2
  // (sprint S1, lot S1-1d, § 3.3 point 4) le trésor plein depuis au moins 2 pouls : par quels gestes ouverts le dépenser
  // (décision 155 d : la Poussée n'y est nommée que si une épingle posée peut la recevoir ; forme d'avant : la notion ouverte)
  // (décision 186 b : ni le déplacement du cœur quand le joueur l'a déjà envoyé quelque part)
  // (décision 197 a, la réunion de T2b : ni quand il a faim, ses pas sont gratuits ; l'écran le disait à côté de « rapproche ton cœur du flocon, c'est gratuit »)
  // (T2b-12, 4) et à côté d'un Trésor écrit plein, à la trame même : la jauge de la ligne du Trésor. Forme d'avant : le compte du dernier pouls seul, à neuf dixièmes du plafond ; il restait jusqu'au pouls
  // suivant après une Poussée, à côté de « Trésor baisse à 9 / 15 S »
  if (vue.budget !== undefined && m.bandeau.economie !== null && m.bandeau.economie.jauge >= 1000 && vue.budget[BP_PLEIN] >= 2 && Array.isArray(notions)) {
    m.bandeau.economie.plein = PLEIN((notions.includes('poussee') && pousseePossible(vue, seuilPoussee) ? 1 : 0) | (notions.includes('exprimer') ? 2 : 0) | (notions.includes('deplacerCoeur') && ordreDuCoeur(vue, 0) === 0 && ordreDuCoeur(vue, 1) === 0 && deplacerCoute(vue.coeurs) ? 4 : 0));
  }
  // (décision 163 h) Premier contact : la barre et le flocon de plus, de ce que la page a vu des vivres d'Azur (vivres-azur.js)
  if (suiviAzur !== null && (vue.objectif[OB_ID] | 0) === OBJECTIFS.rivale && m.bandeau.panneau !== null) {
    vivresAuPanneau(vue, suiviAzur.vivres, m.bandeau.panneau, pression);
    // (S1-2c2, 164 h) au portrait, la barre porte cette condition vivante, en bref, et sa jauge, à la place du texte fixe
    m.objectifVif = d.panneaux ? null : vifAuPortrait(vue, m.bandeau.panneau, t.vif ??= { texte: '', progres: 0, alerte: false }, pression);
  } else m.objectifVif = null;
  if (lieuEcran !== null && lieuEcran.toucher > 0) cacheTrouve(vue, lieuEcran.toucher, travailBandeau(m.bandeau).panneau, m.bandeau.panneau);
  // (lot I5-carmin, décision 144 c) le panneau Objectif chiffré d'un objectif de stock de l'acte II, avec les données du
  // lieu que la trame ne porte pas (lieuEcran.objectif : la lettre, le seuil et le nombre des colonies)
  if (lieuEcran !== null && lieuEcran.objectif && vue.objectifActe && (vue.objectifActe[OA_TYPE] | 0) === 7) m.bandeau.panneau = panneauStock(vue, lieuEcran.objectif, travailBandeau(m.bandeau).panneau);
  // (lot S1-1d, § 3.5) Le Dédale à la grammaire d'U1 : son objectif de sortie (type 11) au panneau aussi
  else if (lieuEcran !== null && vue.objectifActe && (vue.objectifActe[OA_TYPE] | 0) === 11) m.bandeau.panneau = panneauSortie(vue, travailBandeau(m.bandeau).panneau, versSortie, e.reglages);
  m.temps.pause = pause; m.passer = e.passer === true && !pause;   // (T3-3, 242 c)
  const effective = pause ? null : vitesse?.effective ?? null;
  m.temps.vitesse = d.u1 ? VITESSE_U1(vitesse?.choisie ?? 1, effective === null ? -1 : Math.round(effective * 10) | 0)
    : VITESSE(pause ? 0 : vitesse?.choisie ?? 1, effective === null ? -1 : Math.round(effective * 10) | 0);
  // (décision 230) au téléphone, l'Objectif du dédale se plie : sa ligne (null : il ne se plie pas), et s'il l'est
  m.objectifCourt = d.portrait && d.panneaux && (vue.objectifActe?.[OA_TYPE] | 0) === 11 && m.bandeau.panneau !== null ? courtSortie(vue, m.bandeau.panneau, versSortie) : null; m.objectifPlie = e.objectifPlie === true || e.feuille?.genre === 'pouls' || (e.feuille?.genre === 'bilan' && revenuMonte(d));   // (245 a) le panneau Pouls prend le disque jusque sous lui
  m.lentille.active = (e.lentille | 0) > 0;
  m.feuille = garder && e.feuille?.sol?.premier !== true ? feuilleGardee(t.feuille, vue, e.feuille, gain) : feuilleDe(vue, e.feuille, { gain, refusIci: e.refusIci ?? null });   // (T2b-26) avec [Appel ici], refaite à chaque image, comme au J2
  m.question = garder ? questionGardee(t.question, vue, e.question, e.attendus) : questionDe(vue, e.question, e.attendus);
  m.puces = garder ? pucesGardees(t.puces, vue, e.feuille, AUCUNE_PUCE) : pucesRangee(vue, e.feuille);
  // (lot I3, J3-95 ; sprint S1, lot S1-1d) la ligne sous le bandeau, à l'image qui suit : ce que dit un geste raté, sinon le
  // dernier refus gardé par le contrôle, avec sa cause et son remède (textes/ressenti.js) ; Éveil aussi
  const ligneRefus = texteGeste(e.message) ?? (e.refus ? (e.refus.commande === COMMANDES.couper ? texteCoupeRefusee(e.refus.raison, e.lame, e.refus.raison !== RAISONS.horsTerritoire || brasDeMorsure(vue)) : texteRefus(e.refus.commande, e.refus.raison, seuilPoussee, true, e.refus.relier ?? null, detailRefus(vue, e.refus))) : null);
  if (ligneRefus === null) m.refus = null; else { t.refus ??= { texte: '' }; t.refus.texte = ligneRefus; m.refus = t.refus; }
  m.refusMuet = ligneRefus !== null && e.causeDite === true;   // (164 h) la bulle l'a déjà dit sous le doigt
  m.nouvelle = ligneRefus !== null && e.message != null && NOUVELLES.includes(e.message.cle);   // (161 g)
  m.hautRefus = ligneRefus === null ? HAUT_REFUS : hautRefus(d, menaces);
  // (décisions 172 c, 194 a et b) sous le gain, une rangée : ce qui le fait baisser, ou ce qu'un Appel lui apporte, sinon où en est le corps (gain.js).
  // Au panneau seulement : la carte et le carnet n'en disent rien (194-3). Forme d'avant : « Ton flocon est vide : 9 S de moins », et au portrait le carnet
  if (m.bandeau.economie !== null) { m.bandeau.economie.cause = gain !== null && gain.texte !== '' ? gain.texte : null; m.bandeau.economie.causeTon = gain !== null ? gain.ton : 'etat'; m.bandeau.economie.causeOu = gain !== null && seMontre(gain.cause ?? null); }
  // (décision 154 c ; o.2, S1-1e : une Morsure posée, que mordre n'attire pas le corps) le corps sans Appel : ce qu'il fait, à la place des états (Économie ; au portrait, la ligne des refus)
  m.etatCorps = null;
  // (S1-2c1, 161 i) un ordre armé a sa propre consigne, au bas de l'écran : celle-ci se tait
  // (T2b-17, 245 c) ni quand son cœur est en route et que ton corps tient tout son chemin jusqu'à la sortie : il n'y a plus rien à envoyer
  const corps = ligneRefus === null && !ordreEnCours(e) && versSortie?.tenu !== true ? etatCorps(vue, e.attendus) : 0;
  if (corps > 0) { t.etatCorps ??= { texte: '' }; t.etatCorps.texte = ETATS_CORPS[corps]; if (mordSeulement(vue)) t.etatCorps.texte = ETAT_MORSURES; m.etatCorps = t.etatCorps; if (m.bandeau.economie !== null) m.bandeau.economie.corps = t.etatCorps.texte; }
  m.carnet = null;
  // (lot U1b, U1-6 ; audit D9, § 3.6) sous u1, la ligne ne passe ni sous une feuille ouverte ni sur la toile au-dessus
  // d'elle : elle se tait tant qu'une feuille ou une question est ouverte (son temps court ; Choix, rapport du lot u1b)
  const tue = d.u1 === true && (!!e.feuille || !!e.question);
  if (ligne && typeof ligne.texte === 'string' && !tue) {
    const c = t.carnet;
    placeCarnet(d, e, c.place);
    // (lot S1-1d, § 3.5) hors des épingles et des croix, la place que la toile évite aussi (placeLigneLibre)
    if (placeLigne !== null) { c.place.x = placeLigne.x; c.place.y = placeLigne.y; }
    c.voix = ligne.carnet === true ? 'carnet' : ligne.voix; c.texte = ligne.texte;   // les deux gestes : voix du carnet
    // (lot T2b-10, vu à 390 px, 236 b) la bande d'un aperçu, à deux boutons et six lignes, passait sur elle : elle se tait dessous
    const B = d.portrait && e.fantome ? bandeDe(d) : null; if (coupePlace(c.place.x, c.place.y, c.place.l, c.place.h, B) === 0) m.carnet = c;
    laisserHater(d, m, c.place);
  }
  // (lot U1b, U1-8 ; audit D4) la légende de la lentille allumée (acte I en paysage, u1) : dépliée DUREE_LEGENDE secondes
  // après chaque allumage ou toucher, puis repliée en une ligne
  m.legende = null;
  const tl = t.legende, kl = e.lentille | 0, Lg = d.u1 === true && kl > 0 ? LEGENDES_LENTILLE[kl] : undefined, tps = Number.isFinite(temps) ? temps : 0;
  if (kl !== tl.vue || tl.rouvrir) { tl.vue = kl; tl.depuis = tps; tl.rouvrir = false; }
  if (Lg !== undefined) {
    const o = tl.l;
    o.lentille = kl; o.titre = Lg.titre; o.ligne = Lg.ligne; o.rangs = Lg.rangs; o.repli = Lg.repli;
    o.replie = tps - tl.depuis >= DUREE_LEGENDE; o.place = d.places.legende;
    m.legende = o;
  }
  // (corrections de S1-1f, m6 : avant la bulle, qui évite le panneau que ceci ouvre)
  if (Array.isArray(notions)) modeleJ2(m, vue, e, d, notions, actes, chiffresPioche, menaces, t, lieuEcran, sorts, seuilPoussee, arrets, causes, gain, versSortie);
  m.gain = d.portrait ? gainPortrait(d, gain, m, t.gain ??= { texte: '', ton: '', ou: false, dansAddition: false, place: null }) : null; tresorEntier(vue, m, d);
  const ouvert = m.pouls ? m.pouls.place : m.feuille ? d.places.feuille : m.question ? d.places.question ?? d.places.feuille : null;   // (254 b 1) la question aussi : une bulle couvrait ses choix
  m.basPris = e.question || e.fantome || placeHater !== null || (m.feuille && !(m.feuille.genre === 'bilan' && revenuMonte(d))) ? 2 : m.carnet !== null || bulle || ordreEnCours(e) ? 1 : 0;   // (T2b-17, 245 c) placeRefus
  m.refusEcarte = ligneRefus === null || m.refusMuet || surDisque(d, m.pouls ?? null) ? null : refusEcarte(d, ligneRefus, m.hautRefus, m.basPris, datees);   // (T2b-20) le panneau Pouls sur le disque : il a sa place en bas (placeRefus, `monte`)
  // (lot U1c, U1-9 ; audit § 3.5) la bulle de première rencontre (rencontres.js) ; (206 d, 208 b 4) à la ligne du bas
  // (S1-2c3, 161 h ; décision 186 f) au portrait aussi, une proposition comme une première rencontre ; forme d'avant : la seconde s'y comptait vue sans se montrer
  const proposition = bulle ? (bulle.ordre ?? bulle.bouton ?? null) !== null : false;
  m.bulle = bulle && (d.u1 === true || d.portrait || proposition) ? placeBulle(d, camera, bulle, t.bulle, vue, m.bandeau.economie, zonesBulle(d, e.fantome, m.refusMuet ? null : m.refus, ouvert, t, m.hautRefus, m.puces.length > 0, datees, m.legende, m.basPris, placeHater)) : null;
  if (d.portrait && (m.bulle !== null || e.fantome)) m.etatCorps = null;   // (T3-5, vu à 390 × 844) « Aucun Appel : ton corps attend… » s'écrivait sur la bulle, sa croix, et la première ligne d'un aperçu : une phrase à la fois
  m.propose = m.bulle !== null ? bulle.ordre ?? null : null;   // (S1-2c3, 161 h) la case de la proposition que dit la bulle
  // (lot U1d, U1-12) la carte de lecture du côté opposé aux menaces (zonesMenace de lentilles.js)
  // (corrections d'U1e, M1 de contre-u1e) et près du flocon lu, sans couvrir les autres (`flocons` : ceux de la scène)
  let lu = e.lecture ?? null, dite = signes !== null && lu ? signes.phraseSous(lu.x, lu.y) : null;   // (T2b-4, 206) ce qui est dessiné là se dit ici
  // (204-4) au clavier, la croix lit ce qu'elle touche, là où un signe a un mot ; une feuille ou un aperçu ouvert le dit déjà
  if (!lu && signes !== null && e.croix && !e.feuille && !e.fantome) { const q = versEcranDans(camera, 2 * e.croix.x + 1, 2 * e.croix.y + 1, t.croix, 0.5); dite = signes.phraseSous(q.x, q.y); if (dite !== null) lu = q; }
  m.lecture = garder ? lectureGardee(t.lecture, vue, lu, camera, d, menaces, flocons, dite) : carteDe(vue, lu, camera, d, menaces, flocons, dite);
  // (244) sur le cœur d'Azur, elle se pose contre lui, ou au bord
  if (m.lecture !== null && m.lecture.loupe === null) {
    const c = coeurAzur(vue); if (c >= 0) { const x = c % vue.W, q = versEcranDans(camera, 2 * x + 1, 2 * ((c - x) / vue.W) + 1, t.coeurLu, 0.5); if (Math.hypot(lu.x - q.x, lu.y - q.y) <= PORTEE_COEUR) placeCarteAuCoeur(m.lecture, vue, camera, d, menaces, flocons, signes?.pose ?? SANS_POSE, q.x, q.y); }
  }
  const l = e.loupe;
  if (l) { const o = t.loupe; o.x = l.x; o.y = l.y; o.cx = l.cx; o.cy = l.cy; o.rayon = l.rayon; o.facteur = l.facteur; m.loupe = o; } else m.loupe = null;
  // la puce évite aussi les places fixes du HUD : le bandeau, la carte d'objectif, la ligne du carnet (là où elle est
  // montrée, sa place au bas du disque sinon) et les boutons de coin (troisième contrôle du lot C, point 4)
  const P = d.places, F = t.placesHud;
  F[0] = P.addition; F[1] = m.gain !== null ? m.gain.place : P.alterne; F[2] = P.tresor; F[3] = P.objectif; F[4] = m.carnet !== null ? m.carnet.place : P.carnet;
  F[5] = P.lentille; F[6] = P.temps; F[7] = P.plus; F[8] = P.moins;
  // (lot U1d, U1-12 ; § 2 de lot-u1c.md) la puce évite aussi la bulle de première rencontre
  // (sans bulle, une place déjà évitée, l'Addition : une place vide de plus dans la liste, d'une autre forme, faisait
  // allouer chaque redessin, vu à tests/ecran-allocations.test.mjs)
  F[9] = m.bulle !== null ? m.bulle : P.addition; m.motsCarte = etiquettes.length > 0;   // (S1-2c2) lu par ecran-j2.js, qui mesure les panneaux
  F[10] = P.barre ?? P.addition;   // (S1-2c1) ni la barre d'ordres
  // (S1-2c2, vu aux captures) ni les panneaux du haut à leur taille vraie (« Tronc » se posait sur l'Objectif, plus haut que sa place), ni ce
  // qui est ouvert en bas ; une place déjà évitée quand il n'y en a pas
  const V = d.vraies ?? null;
  F[11] = V !== null && V.objectif.h > 0 ? V.objectif : P.addition; F[12] = V !== null && V.menace.h > 0 ? V.menace : P.addition; F[13] = V !== null && V.economie.h > 0 ? V.economie : P.addition;
  F[14] = ouvert ?? P.addition; F[15] = e.fantome ? bandeDe(d) : P.addition; F[16] = m.puces.length > 0 ? P.puces : P.addition;
  m.emergences = pucesEcranDans(vue, emergences, camera, m.emergences, t.reserveEmergences, etiquettes, F, signes?.noms?.(vue, camera, etiquettes) ?? null, d.e === 1 ? t.cote : null);
  // (contre-s1-1d.md, D1) sous le panneau Pouls monté sur le disque du portrait, la ligne du carnet passe dans la feuille, vide
  if (m.carnet !== null && surDisque(d, m.pouls ?? null)) m.carnet.place.y = d.places.feuille.y + 64;
  // (lot V1, joueur neuf, m3) la légende ne passe pas sous la feuille du bas ni sous le panneau Pouls ouverts : elle monte
  // au-dessus d'eux, de sa hauteur (sa place d'avant sans feuille)
  if (m.legende !== null) m.legende.place = placeLegende(d.places.legende, ouvert, t.placeLegende ??= { x: 0, y: 0, l: 0, h: 0 });
  return m;
}
// (Décision 194 a, b) Le portrait n'a pas de panneau Économie : la même rangée va sous l'addition, à l'étage des états (« Cœur repu », Délié), qu'une cause remplace
// et devant qui l'état du corps se tait. Une menace, ou les puces des nutriments, tiennent cet étage : la cause prend alors la place de l'addition, le temps d'être lue.
function gainPortrait(d, gain, m, o) {
  if (gain === null || gain.texte === '') return null;
  const b = m.bandeau, libre = (m.menace ?? null) === null && (b.acte2 ?? null) === null, A = d.places.addition;
  if (gain.ton === 'etat' && (!libre || b.alterne !== null)) return null;
  o.texte = causeAuTelephone(gain.texte, gain.cause ?? null); o.ton = gain.ton; o.ou = seMontre(gain.cause ?? null); o.dansAddition = !libre;
  if (libre) { const p = d.places; p.gain ??= { x: A.x, y: A.y + A.h, l: A.l, h: A.h }; o.place = p.gain; b.alterne = null; } else o.place = A;
  return o;
}
// La place de la légende de lentille `q` hors du panneau `f` qui la couvrirait (feuille ou Pouls) : au-dessus de lui ; `q`
// elle-même sans panneau ni recouvrement ; `o` repris.
function placeLegende(q, f, o) {
  if (f === null || !(q.x < f.x + f.l && f.x < q.x + q.l && q.y < f.y + f.h && f.y < q.y + q.h)) return q;
  o.x = q.x; o.l = q.l; o.h = q.h; o.y = Math.min(q.y, f.y - ECART - q.h);
  return o;
}

// (Décision 154 c) Le code d'ETATS_CORPS : BP_SEUL quand aucun Appel n'est actif ni attendu (une Morsure n'envoie pas le corps), ou 0.
function etatCorps(vue, attendus) {
  const seul = vue.budget === undefined ? 0 : vue.budget[BP_SEUL] | 0;
  if (seul <= 0 || seul >= ETATS_CORPS.length) return 0;
  for (let r = 0; r < EP_LIGNES; r++) {
    if (vue.epingles[r * EP_LARGEUR + EP_NUMERO] !== VIDE && vue.epingles[r * EP_LARGEUR + EP_TYPE] !== TYPE_MORSURE && !(vue.ordres !== undefined && vue.ordres[r * OR_LARGEUR + OR_ORDRE] === ORDRE_MORSURE)) return 0;
  }
  if (Array.isArray(attendus)) for (let k = 0; k < attendus.length; k++) if (attendus[k].genre === 'appel') return 0;
  for (let j = 0; j < JE_LIGNES; j++) if (vue.jetons[JE_PREMIER + j * JE_LARGEUR + JE_X] >= 0) return 0;   // (160 f) un Appel attend son jeton
  return seul;
}
// (Décision 160 f) Le jeton dont le verrou finit au tic `fin` porte-t-il un Appel qui attend (champ 10, une cible) ?
function jetonPose(vue, fin) {
  for (let j = 0; j < JE_LIGNES; j++) { const b = JE_PREMIER + j * JE_LARGEUR; if (vue.jetons[b + JE_FIN] === fin && vue.jetons[b + JE_X] >= 0) return true; }
  return false;
}
/**
 * (Décision 249 c, 3) Dans combien de secondes un Appel se libère : le plus proche des verrous que n'attend aucun Appel et des Appels qu'une coupe a pris (champ 35, dix-huit secondes) ; − 1 : aucun compte ne court.
 * C'est ce que porte la case de la Lame sans Appel libre (barre.js).
 */
function attenteAppel(vue) {
  const T = vue.epinglesJetons; let fin = -1;
  for (let j = 0; j < JE_LIGNES; j++) {
    const b = JE_PREMIER + j * JE_LARGEUR, o = (JJ_PREMIERE + j) * EJ_LARGEUR, f = T !== undefined && T[o] === 2 ? T[o + 1] : vue.jetons[b + JE_FIN];
    if (f >= 0 && vue.jetons[b + JE_X] < 0 && (fin < 0 || f < fin)) fin = f;
  }
  return fin < 0 ? -1 : Math.max(0, Math.ceil((fin - vue.tic) / 10)) | 0;
}
const ORDRE_MORSURE = 5;
// (S1-1e, décision 154 o.2) Une épingle est-elle posée ? Lue seulement quand etatCorps() a dit qu'aucune n'est un Appel : c'est une Morsure.
function mordSeulement(vue) {
  for (let r = 0; r < EP_LIGNES; r++) if (vue.epingles[r * EP_LARGEUR + EP_NUMERO] !== VIDE) return true;
  return false;
}

// (Sprint S1, lot S1-1d, § 3.4) La première étape de La lampe : le flocon caché `numero` (ecranDuLieu(lieu).toucher) touché une
// fois reste trouvé (objectifs.js, E.touche, que la trame ne porte pas) ; le fait vit dans le panneau gardé `p`, d'une trame à l'autre,
// et s'efface quand le tic recule (une partie neuve) ; `montre` : le panneau de cette image, ou null.
function cacheTrouve(vue, numero, p, montre) {
  if (p.cacheTrouve === undefined || vue.tic < p.cacheTic) p.cacheTrouve = false;
  p.cacheTic = vue.tic;
  const r = p.cacheTrouve ? -1 : ligneGisement(vue, numero);
  if (r >= 0 && tenuDe(vue.gisements[r * GI_LARGEUR + GI_TENU_RAYON]) === 1) p.cacheTrouve = true;
  if (montre !== null && p.cacheTrouve) montre.but = ETAPE_CACHE_TROUVE;
}

// (J2) Ce que le modèle gagne au J2 : les jetons immobilisés au bandeau, le marqueur de menace, les boutons de coin neufs
// (Lame armée), la feuille avec ses décisions (la feuille neuve d'une rivale, Traiter…), le panneau Pouls quand sa feuille
// est ouverte, l'écran de la pioche quand elle est ouverte. Refaits à chaque image (Divergence au rapport du lot I : le
// modèle gardé sans allocation du J1-21 ne couvre pas encore ces places).
function modeleJ2(m, vue, e, d, notions, actes, chiffres, menaces = AUCUNE, t = null, lieuEcran = null, sorts = AUCUNE, seuilPoussee = 5, arrets = AUCUNE, causes = AUCUNE, gain = null, versSortie = null) {
  immobilisesDans(vue, m.bandeau);
  // (lot U1e, décision 138 a) les menaces datées du lieu (lieuEcran : ecranDuLieu de la page)
  // (sprint S1, lot S1-1d, S1-03) le sort annoncé d'une rivale sur un cœur du joueur passe avant tout : il ne dure que 6 s
  m.menace = menaceSort(vue, sorts, notions !== null && notions !== undefined && notions.includes('deplacerCoeur')) ?? marqueurMenace(vue, lieuEcran !== null && lieuEcran.menaces ? lieuEcran.menaces : AUCUNE);
  m.boutons = { ...boutonsCoin(notions), lameArmee: !!e.lame };
  // (lot U1c, U1-11) la disposition u1 et le temps arrêté passent à la feuille (Traiter en deux cartes)
  const u1 = d.u1 === true, pause = !!e.pause;
  // (lot S1-1d) la lentille Besoins allumée : les chiffres bruts de la rivale
  const besoins = (e.lentille | 0) === LENTILLE_BESOINS;
  const attendus = e.attendus ?? AUCUNE, options = actes === undefined ? { notions, u1, pause, besoins, seuilPoussee, attendus, arrets, causes, gain } : { notions, actes, u1, pause, besoins, seuilPoussee, attendus, arrets, causes, gain };
  options.versSortie = versSortie; options.reglages = e.reglages ?? null; options.verrous = e.verrous ?? null;   // (décision 243) l'allure de ton cœur, celle de l'Objectif ; (254 c, 2) la Garde que tu as choisie, et son verrou
  options.hate = e.hate === true; options.coeurCourt = e.coeurCourt === true;   // (décision 230 c) la règle du lieu, de l'état du contrôle
  options.refusIci = e.refusIci ?? null;   // (T2b-26) [Appel ici] d'une fiche est alors grisé
  options.refusElle = e.refusElle ?? null;   // (T2b-27, 274 c) et l'[Appel] d'une colonie
  m.feuille = e.feuille && e.feuille.genre !== 'pouls' ? feuilleDe(vue, e.feuille, options) : null;
  m.pouls = e.feuille && e.feuille.genre === 'pouls' ? panneauPouls(vue, notions, e.reglages ?? null, e.verrous ?? null, e.reglagesTenus ?? null) : null;
  // (lot U1d, U1-12) sa place : la feuille, ou en haut si une menace est sous la feuille (placePouls)
  if (m.pouls !== null) m.pouls.place = placePouls(d, m.pouls.rangees.map(r => r.parametre), menaces, t !== null ? (t.placePouls ??= { x: 0, y: 0, l: 0, h: 0 }) : { x: 0, y: 0, l: 0, h: 0 });
  m.pioche = e.pioche ? piocheModele(vue, d, e.pioche, chiffres) : null;
  // (lot I4) [Confirmer] grisé quand le contrôle le refuserait (confirmerInactif)
  // (lot V1, joueur neuf, M2) l'aperçu nomme l'acte qu'il calcule : le nom de son bouton (Morsure, Dévorer, Épargner)
  // (décision 164 b) hors de portée, il le dit à la place de ce qu'il calcule, et [Appel jusqu'ici] passe d'abord ; au contact, rien ne change
  // (décision 168 b) seule une part détachée la touche : il le dit à la place de « trop loin »
  // (S1-2c3, décision 172 b, 1) une Morsure demandée par un glisser : l'Appel qu'il pouvait vouloir dire est à côté, et [Confirmer] y dit ce
  // qu'il fait, [Mordre] ; hors de portée, [Appel jusqu'ici] est déjà cet Appel
  const defaut = e.fantome ? defautPortee(vue, e.fantome) : null;
  m.fantome = !e.fantome ? null : defaut !== null
    ? { nom: nomActeFantome(e.fantome), texte: texteLoin(vue, e.fantome, defaut), appelJusquici: texteBouton(surSonCoeur(vue, e.fantome.cible, e.fantome.x, e.fantome.y) ? 'appelCoeur' : 'appelJusquici'), confirmer: texteBouton('mordreQuandMeme'), inactif: false }
    : { nom: nomActeFantome(e.fantome), texte: texteFantome(vue, e.fantome, e.renvoient ?? null), confirmer: texteBouton(e.appelIci ? 'mordre' : 'confirmer'), inactif: confirmerInactif(vue, e.fantome) };
  // (décision 186 a) au portrait, la bande couvre la fiche du cœur jusqu'à « Pourquoi » : elle dit elle-même les pas, le prix et la durée
  if (d.portrait && m.fantome !== null && e.fantome.type === 'deplacerCoeur' && m.feuille?.trajet) m.fantome.texte = `${m.feuille.trajet}\n${m.fantome.texte}`;
  if (e.appelIci && defaut === null && m.fantome !== null) m.fantome.appelIci = texteBouton(e.appelIci);
  if (e.renvoient?.length > 0 && m.fantome !== null) m.fantome.leverRetracter = texteBouton('leverRetracter');   // (257 b)
  // (décision 236 b) le trait croise les deux corps : le même bouton, d'un corps à l'autre ; sans Appel libre, la rivale reste, et rien ne se confirme
  if (e.autreCorps && m.fantome !== null) {
    m.fantome.autreCorps = plutot(soucheCoupee(vue, e.autreCorps));
    if (e.sansAppel === true) { m.fantome.texte = sansAppelPourCouper(soucheCoupee(vue, e.fantome)); m.fantome.inactif = true; }
  }
}

/** La carte de titre (§ 1, 1) : PLASMODE, « Éveil », la page Jour 1, [Continuer] s'il y a une sauvegarde, [Commencer]. */
export function carteTitreModele({ sauvegarde = false } = {}) {
  const t = carteTitre({ sauvegarde });
  const nom = texte => (texte === ETIQUETTES.continuer ? 'continuer' : 'commencer');
  return { jeu: ETIQUETTES.jeu, lieu: nomLieu(0), page: { titre: PAGE_JOUR_1.titre, texte: PAGE_JOUR_1.texte }, boutons: t.boutons.map(texte => ({ nom: nom(texte), texte })) };
}

/**
 * La carte de fin (§ 5.7) et la planche datée sous elle : l'issue et sa cause, la durée, le pic de cellules (que la page
 * passe : la trame ne le porte pas), les flocons tenus, [Rejouer] ; puis chaque première apparition dans l'ordre du temps,
 * son image (prise par la page), son nom et son heure.
 */
export function carteFinModele(fin, planche = []) {
  const c = carteFin(fin);
  const entrees = [...planche].sort((a, b) => a.tic - b.tic).map(e => ({ nom: e.nom, tic: e.tic, texte: lignePlanche(e.nom, e.tic), image: e.image ?? null }));
  // (lot V1 du J3, décision 148 c) Éveil joué hors campagne : la cause en clair et ce qui aurait gagné, ou ce qui a donné
  // la victoire (textes/fins.js), sous les flocons tenus
  const lignes = [...c.lignes, ...lignesFin('eveil', fin && fin.cause ? fin.cause : 'finDatee')];
  return { titre: c.titre, lignes, bouton: c.bouton, planche: { titre: ETIQUETTES.planche, entrees } };
}

// ---------------------------------------------------------------- le DOM

// (lot U1a, U1-2) les largeurs de la barre du panneau Objectif, écrites d'avance : « 0% » à « 100% »
const LARGEURS_BARRE = Object.freeze(Array.from({ length: 101 }, (_, k) => `${k}%`));

// (tâche S1-2c2, captures) un bouton enfoncé, la puce choisie : les couleurs de la case armée (161), opaques. Le fond doré à demi transparent d'avant
// prenait la couleur du corps dessous : « Cœur » s'y lisait à 1,4:1 (WCAG 1.4.3 : 4,5)
const ENFONCE = `background: ${COULEURS_BARRE.fondArmee}; color: ${COULEURS_BARRE.texteArmee}; border-color: ${COULEURS_BARRE.bordArmee};`;

/** La feuille de style du bandeau : aucun texte sous 14 px, les puces à 48 px au toucher, les boutons de coin de 56 px. */
export const STYLE = `
.hud { position: absolute; left: 0; top: 0; right: 0; bottom: 0; overflow: hidden; pointer-events: none; font-family: system-ui, -apple-system, "Segoe UI", sans-serif; font-size: var(--t, 14px); line-height: calc(17px * var(--e, 1)); color: #ece5d0; user-select: none; -webkit-user-select: none; }
.hud [hidden] { display: none !important; }
.hud .gros { font-size: var(--t-gros, 18px); line-height: calc(22px * var(--e, 1)); font-weight: 700; }
.hud .place { position: absolute; box-sizing: border-box; }
.hud button { pointer-events: auto; font: inherit; font-size: var(--t, 14px); color: inherit; background: rgba(22, 19, 14, 0.74); border: 1px solid rgba(236, 229, 208, 0.32); border-radius: 8px; padding: 0; margin: 0; touch-action: manipulation; cursor: pointer; }
/* (lot S1-1d ; WCAG 2.4.7) le bouton atteint au clavier se voit */
.hud button:focus-visible { outline: 3px solid #ffd27a; outline-offset: 2px; }
.hud .addition { text-align: left; padding: 0 10px; white-space: pre-line; line-height: calc(17px * var(--e, 1)); border-radius: 0 0 8px 0; }
.hud .etage2 { padding: 3px 10px; overflow: hidden; }
.hud .etage2 .ligne { display: block; white-space: nowrap; }
.hud .objectif-j2 { padding: 3px 6px; }
.hud .objectif-j2 .ligne:first-child { white-space: normal; }
/* (S1-2c2, décision 164 h) au portrait, la condition vivante sur deux lignes, puis le temps et la jauge de 163 h côte à côte */
.hud .objectif[data-vif="1"] { height: auto !important; overflow: visible; display: flex; flex-wrap: wrap; align-items: center; column-gap: calc(8px * var(--e, 1)); padding: calc(2px * var(--e, 1)) calc(8px * var(--e, 1)) calc(3px * var(--e, 1)); background: rgba(12, 12, 10, 0.86); border-radius: 0 0 0 8px; line-height: calc(17px * var(--e, 1)); }
.hud .objectif[data-vif="1"][hidden] { display: none; }
.hud .objectif[data-vif="1"] .ligne:first-child { flex: 1 1 100%; white-space: normal; }
.hud .objectif[data-vif="1"][data-alerte="1"] .ligne:first-child { color: #ff6a4d; font-weight: 600; }
.hud .objectif[data-vif="1"] .barre { flex: 1 1 40%; height: calc(6px * var(--e, 1)); border-radius: 3px; background: rgba(241, 234, 214, 0.16); overflow: hidden; }
.hud .objectif[data-vif="1"] .barre > div { width: 0; height: 100%; background: #ffd27a; }
.hud .objectif.u1 { height: auto !important; overflow: visible; padding: calc(8px * var(--e, 1)) calc(12px * var(--e, 1)); background: rgba(12, 12, 10, 0.86); border: 1px solid rgba(241, 234, 214, 0.22); border-left: calc(4px * var(--e, 1)) solid #ffd27a; border-radius: 10px; color: #f1ead6; line-height: 1.3; text-align: left; }
.hud .objectif.u1 .kicker { font-size: var(--t, 14px); letter-spacing: 0.12em; text-transform: uppercase; color: #ffd27a; font-weight: 600; }
.hud .objectif.u1[data-plie="1"] .court { margin-top: 2px; white-space: pre-line; }
.hud .objectif.u1:is([data-plie="0"], [data-plie="1"]) .kicker { display: flex; justify-content: space-between; gap: 12px; }
.hud .objectif.u1:is([data-plie="0"], [data-plie="1"]) .kicker::after { content: '\\203a'; transform: rotate(90deg); }
.hud .objectif.u1[data-plie="0"] .kicker::after { transform: rotate(-90deg); }
.hud .objectif.u1 .but { margin-top: 2px; line-height: 1.3; white-space: normal; }
.hud .objectif.u1 .doux { margin-top: 2px; color: #c9c1ab; white-space: normal; }
/* (254 c, 2) le conseil se touche, et cela se voit : « › » */
.hud .objectif.u1 .conseil { margin-top: 2px; padding: calc(4px * var(--e, 1)) 0; color: #ffd27a; white-space: normal; pointer-events: auto; cursor: pointer; touch-action: manipulation; }
.hud .objectif.u1 .conseil::after { content: "›"; margin-left: 6px; font-weight: 700; }
.hud .objectif.u1 .etapes { display: flex; gap: 6px; align-items: center; margin-top: 6px; }
.hud .objectif.u1[data-voies="1"] [data-role="objectif-condition"] { color: inherit; }
.hud .objectif.u1 [data-role="objectif-condition"][data-alerte="1"] { color: #ff6a4d; font-weight: 600; }
.hud .objectif.u1[data-voies="1"] .etapes { color: #c9c1ab; margin-top: 2px; }
.hud .objectif.u1 .pastilles { display: inline-flex; gap: 6px; }
.hud .objectif.u1 .pastille { display: inline-block; box-sizing: border-box; width: calc(14px * var(--e, 1)); height: calc(14px * var(--e, 1)); border-radius: 50%; border: 2px solid #ffd27a; }
.hud .objectif.u1 .pastille[data-faite="1"] { background: #ffd27a; }
.hud .objectif.u1 .barre { height: calc(6px * var(--e, 1)); margin-top: 6px; border-radius: 3px; background: rgba(241, 234, 214, 0.16); overflow: hidden; }
.hud .objectif.u1 .barre > div { width: 0; height: 100%; background: #ffd27a; }
.hud .tresor { padding: 3px 10px; text-align: right; }
.hud .bulle { position: absolute; box-sizing: border-box; background: #f1ead6; color: #17130c; border-radius: 10px; padding: calc(8px * var(--e, 1)) calc(28px * var(--e, 1)) calc(8px * var(--e, 1)) calc(12px * var(--e, 1)); font-size: var(--t, 14px); line-height: 1.35; box-shadow: 0 4px 18px rgba(0, 0, 0, 0.6); pointer-events: none; z-index: 3; }
.hud .bulle[data-partante="1"] { opacity: 0; transition: opacity 0.5s; }
.hud .bulle .titre { font-size: var(--t, 14px); letter-spacing: 0.08em; text-transform: uppercase; color: #7a4b00; font-weight: 700; }
.hud .bulle .texte { margin-top: calc(2px * var(--e, 1)); }
/* (S1-2c3, décision 168 e) [Mordre] d'une proposition : une cible de 44 px, à l'encre de la bulle */
.hud .bulle .action { display: block; margin-top: calc(6px * var(--e, 1)); min-width: calc(96px * var(--e, 1)); min-height: calc(44px * var(--e, 1)); padding: 0 calc(16px * var(--e, 1)); border: none; border-radius: 10px; background: #17130c; color: #f1ead6; font-size: var(--t, 14px); font-weight: 700; pointer-events: auto; }
/* (S1-2c2, 164 h) la bulle ne prend le doigt que sur sa croix : une cible de 44 px, son signe au coin */
.hud .bulle .fermer { position: absolute; right: 0; top: 0; min-width: calc(44px * var(--e, 1)); min-height: calc(44px * var(--e, 1)); padding: calc(3px * var(--e, 1)) calc(9px * var(--e, 1)); display: flex; justify-content: flex-end; align-items: flex-start; font-size: var(--t, 14px); font-weight: 700; color: #7a4b00; background: transparent; border: none; pointer-events: auto; }
/* (S1-2c3, décision 172 b, 3) la place de la croix d'une bulle partie, une seconde : le toucher qui la visait n'y pose rien */
.hud .bulle-garde { position: absolute; width: calc(44px * var(--e, 1)); height: calc(44px * var(--e, 1)); pointer-events: auto; touch-action: none; z-index: 3; }
/* (lot U1e, 138 d ; lampe-30) une carte pleine montrée cache la bulle */
.hud:has(> .cartePleine:not([hidden])) .bulle { visibility: hidden; }
.hud .legende { box-sizing: border-box; height: auto; padding: calc(8px * var(--e, 1)) calc(12px * var(--e, 1)); background: rgba(12, 12, 10, 0.86); border: 1px solid rgba(241, 234, 214, 0.22); border-radius: 10px; color: #f1ead6; line-height: 1.3; pointer-events: auto; cursor: pointer; }
.hud .legende .kicker, .hud .legende .repli { letter-spacing: 0.12em; text-transform: uppercase; color: #ffd27a; font-weight: 600; }
.hud .legende .ligne { margin-top: 2px; }
.hud .legende .rang { display: flex; align-items: center; gap: 8px; margin-top: 4px; }
.hud .legende .ech { flex: none; padding: 0 4px; border: 1px solid rgba(241, 234, 214, 0.5); border-radius: 3px; background: rgba(10, 9, 7, 0.9); font-weight: 700; white-space: nowrap; }
.hud .economie.u1 { box-sizing: border-box; width: max-content !important; height: auto !important; padding: calc(8px * var(--e, 1)) calc(12px * var(--e, 1)); background: rgba(12, 12, 10, 0.86); border: 1px solid rgba(241, 234, 214, 0.22); border-radius: 10px; color: #f1ead6; line-height: 1.3; text-align: right; white-space: nowrap; pointer-events: auto; cursor: pointer; }
.hud .economie.u1 [data-role="economie-addition"] { white-space: pre-line; }
.hud .economie.u1[data-serre="1"] { line-height: 1.2; } .hud .economie.u1[data-serre="1"] :is(.cause, .puceEtat) { white-space: normal; text-wrap: balance; } .hud .economie.u1[data-serre="1"] :is(.plein, .corps) { max-width: none; }
/* (décision 163 c) une plaque cache la carte : le doigt posé dessus n'y ordonne rien ; (260 a, 2) sauf un refus, qui ne prend jamais le doigt : il le cachait à ce qui pressait dessous ; (163 d) la Lame armée, les panneaux de texte laissent passer le trait */
.hud .objectif.u1, .hud .carnet.u1 > span, .hud .menace.u1 { pointer-events: auto; touch-action: none; }
.hud[data-lame="1"] :is(.objectif, .menace, .economie, .legende, .bulle, .carnet > span, .refus > span, .carte, .aideOrdre .dit, .etage2) { pointer-events: none; }
.hud .economie .surplus { font-size: var(--t-gros, 18px); font-weight: 700; }
.hud .economie .surplus[data-ton="gain"] { color: #9be8b0; } .hud .economie .surplus[data-ton="perte"] { color: #ff9a86; }
.hud .economie .tete { display: flex; justify-content: space-between; align-items: center; gap: calc(10px * var(--e, 1)); }
/* (décision 194 c) le panneau se touche, et cela se voit : un bouton, sa cible portée à 44 px sans grandir la rangée */
.hud .economie .ouvrir { position: relative; padding: 0 calc(7px * var(--e, 1)); line-height: calc(20px * var(--e, 1)); font-weight: 600; color: #ffd27a; border-color: rgba(255, 210, 122, 0.6); }
.hud .economie .ouvrir::after { content: ""; position: absolute; left: calc(-8px * var(--e, 1)); right: calc(-8px * var(--e, 1)); top: 50%; height: calc(44px * var(--e, 1)); transform: translateY(-50%); }
.hud .economie .cause { margin-top: 2px; font-weight: 600; }
/* (251 c, 4) une usure se touche, et cela se voit : « › », et une cible plus haute que la rangée, sans la grandir */
.hud .economie .cause[data-touche="1"] { cursor: pointer; touch-action: manipulation; border-top: calc(9px * var(--e, 1)) solid transparent; border-bottom: calc(9px * var(--e, 1)) solid transparent; margin-top: calc(2px - 9px * var(--e, 1)); margin-bottom: calc(-9px * var(--e, 1)); position: relative; }
.hud .economie .cause[data-touche="1"]::after { content: "›"; margin-left: 6px; color: #ffd27a; font-weight: 700; }
.hud .economie .cause[data-ton="perte"], .hud .gain[data-ton="perte"] { color: #ffb3a2; } .hud .economie .cause[data-ton="hausse"], .hud .gain[data-ton="hausse"] { color: #9be8b0; }
/* (décision 194) au portrait, la même rangée sous l'addition, deux lignes ou trois ; les deux ouvrent la feuille du gain, et le montrent */
.hud .gain { height: auto !important; min-height: calc(40px * var(--e, 1)); padding: 2px 22px 2px 10px; text-align: left; line-height: calc(17px * var(--e, 1)); font-weight: 600; border-radius: 0 0 8px 0; }
.hud .addition::after, .hud .gain::after { content: "›"; position: absolute; right: 9px; top: 50%; transform: translateY(-50%); color: #ffd27a; font-weight: 700; font-size: var(--t-gros, 18px); }
.hud .tresor[data-sens="1"] { margin-left: calc(-50px * var(--e, 1)); min-width: calc(230px * var(--e, 1)); padding-left: 0; white-space: nowrap; }
.hud .addition[data-etroit="1"] { width: calc(${ADDITION_ETROITE}px * var(--e, 1)) !important; }
.hud .economie .doux, .hud .economie .ligne { margin-top: 2px; color: #c9c1ab; }
.hud .economie .jaugeTresor { display: inline-block; box-sizing: border-box; width: calc(52px * var(--e, 1)); height: calc(10px * var(--e, 1)); margin-left: 6px; vertical-align: middle; border: 1px solid rgba(241, 234, 214, 0.22); border-radius: 5px; }
.hud .economie .jaugeTresor > span { display: block; width: 0; height: 100%; border-radius: 4px; background: #ffcf5a; }
.hud .economie .jeton { width: calc(11px * var(--e, 1)); height: calc(14px * var(--e, 1)); }
.hud .economie .pourri, .hud .stock-portrait .pourri { color: #ff9a86; margin-left: 8px; }
.hud .stock-portrait { display: flex; align-items: center; justify-content: flex-end; white-space: nowrap; text-shadow: 0 0 4px #000, 0 0 4px #000; }
.hud .stock-portrait[hidden] { display: none; }
.hud .economie .plein { margin-top: 4px; max-width: calc(186px * var(--e, 1)); margin-left: auto; white-space: normal; color: #ffcf5a; font-weight: 600; }
.hud .economie .corps { margin-top: 4px; max-width: calc(186px * var(--e, 1)); margin-left: auto; white-space: normal; color: #f1ead6; }
.hud .nutriments[data-panneau="1"] { display: flex; justify-content: flex-end; gap: 8px; margin-top: 6px; }
.hud .nutriments[data-panneau="1"] .nutriment { position: static; min-height: 48px; width: max-content !important; padding: 0 calc(10px * var(--e, 1)); font-size: var(--t, 14px); white-space: nowrap; }
.hud .economie .pucesEtat { display: flex; flex-direction: column; align-items: flex-end; gap: 4px; margin-top: 6px; }
.hud .economie .puceEtat { display: inline-block; padding: 3px 10px; border-radius: 14px; font-size: var(--t, 14px); font-weight: 600; white-space: nowrap; }
.hud .economie .puceEtat[data-etat="delie"] { background: rgba(255, 154, 134, 0.15); color: #ff9a86; }
.hud .economie .puceEtat[data-etat="delie"]::before { content: "◌ "; }
/* (T2b-15) elle se touche, et cela se voit (194 c) : « › », et une cible de 44 px sans grandir la rangée */
.hud .economie .puceEtat[data-etat="delie"] { cursor: pointer; touch-action: manipulation; border: calc(10px * var(--e, 1)) solid transparent; margin: calc(-10px * var(--e, 1)); border-radius: calc(14px + 10px * var(--e, 1)); background-clip: padding-box; box-shadow: inset 0 0 0 1px #ff9a86; }
.hud .economie .puceEtat[data-etat="delie"]::after { content: "›"; margin-left: 6px; color: #ffd27a; font-weight: 700; }
.hud .etage2[data-touche="1"] { pointer-events: auto; background: rgba(22, 19, 14, 0.74); border: 1px solid rgba(236, 229, 208, 0.32); border-radius: 8px; cursor: pointer; touch-action: manipulation; }
.hud .etage2[data-touche="1"]::after { content: "›"; margin-left: 6px; color: #ffd27a; font-weight: 700; }
.hud .jetons { margin-left: 8px; }
.hud .jeton { display: inline-block; box-sizing: border-box; width: 11px; height: 14px; margin-left: 4px; vertical-align: -2px; border: 2px solid currentColor; border-radius: 6px 6px 6px 0; }
.hud .jeton[data-etat="libre"] { background: currentColor; }
.hud .jeton[data-etat="verrou"] { opacity: 0.65; background: linear-gradient(to top right, transparent 42%, currentColor 42%, currentColor 58%, transparent 58%); }
.hud .decompte { display: block; }
/* (décision 266 d) [Hâter] : son nom et son prix, puis le compte, avant et après ; 44 px au moins sous le doigt */
.hud button.hater { pointer-events: auto; cursor: pointer; touch-action: manipulation; box-sizing: border-box; display: grid; grid-template-columns: auto 1fr; column-gap: 10px; align-items: center; width: 100%; min-height: 44px; margin-top: 4px; padding: calc(4px * var(--e, 1)) calc(9px * var(--e, 1)); font-size: var(--t, 14px); line-height: calc(17px * var(--e, 1)); text-align: left; white-space: normal; border-color: rgba(255, 210, 122, 0.6); }
.hud button.hater[data-bande="1"] { position: absolute; margin: 0; padding: 4px 14px; background: rgba(18, 16, 12, 0.92); }
.hud .hater[hidden] { display: none; }
.hud .hater .nom { font-weight: 700; color: #ffd27a; } .hud .hater .prix { text-align: right; font-weight: 700; } .hud .hater .compte { grid-column: 1 / -1; }
.hud .hater[data-inactif="1"] { border-style: dashed; border-color: rgba(236, 229, 208, 0.3); background: transparent; } .hud .hater[data-inactif="1"] .nom, .hud .hater[data-inactif="1"] .prix { color: #a39c88; }
.hud .coin { font-size: var(--t, 14px); letter-spacing: -0.2px; }
.hud .nutriment { position: absolute; box-sizing: border-box; min-width: 48px; min-height: 40px; font-size: 14px; }
.hud .nutriment[data-ton="hausse"] { color: #9be8b0; } .hud .nutriment[data-ton="baisse"] { color: #ff9a86; }
.hud .jauges { display: inline-flex; gap: 6px; margin-right: 6px; }
.hud .jauge { display: inline-block; min-width: 44px; padding: 2px 4px; font-size: 14px; border: 1px solid rgba(236, 229, 208, 0.32); border-radius: 4px; background-image: linear-gradient(rgba(236, 229, 208, 0.28), rgba(236, 229, 208, 0.28)); background-repeat: no-repeat; background-size: 0% 100%; }
.hud .icones { display: flex; gap: 10px; align-items: center; }
.hud .icone { font-size: 14px; } .hud .icone[data-icone="repus"]::before { content: "♥ "; } .hud .icone[data-icone="delies"]::before { content: "◌ "; }
.hud .menace { padding: 3px 8px; font-size: var(--t, 14px); line-height: calc(17px * var(--e, 1)); overflow: hidden; }
.hud .menace.u1 { height: auto !important; padding: calc(8px * var(--e, 1)) calc(12px * var(--e, 1)); background: rgba(92, 20, 10, 0.92); border: 2px solid #ff6a4d; border-radius: 10px; line-height: 1.3; overflow: visible; }
.hud .menace[data-genre="merci"] { pointer-events: auto; cursor: pointer; touch-action: manipulation; }   /* (262) il rouvre « Dévorer ou épargner ? », et cela se voit (194 c) */
.hud .menace[data-genre="merci"]:not(.u1) { min-height: 44px; }
.hud .menace[data-genre="merci"]:not(.u1)::after, .hud .menace[data-genre="merci"] .titre::after { content: "›"; margin-left: 6px; color: #ffd27a; font-weight: 700; }
.hud .menace.u1 .kicker { display: block; color: #ff6a4d; font-size: var(--t, 14px); font-weight: 600; letter-spacing: 0.12em; text-transform: uppercase; }
.hud .menace.u1 .titre { display: block; color: #fff1ec; font-size: var(--t-gros, 18px); line-height: calc(22px * var(--e, 1)); font-weight: 700; }
.hud .menace.u1 .ligne { display: block; color: #ffd9cf; font-size: var(--t, 14px); }
.hud .pouls, .hud .lame { font-size: var(--t, 14px); }
.hud .lame[data-armee="1"] { border-color: #ece5d0; }
.hud .cran { min-height: 56px; font-size: var(--t, 14px); line-height: 16px; line-height: calc(16px * var(--e, 1)); text-align: left; padding: 4px 8px; }
.hud .cran[data-courant="1"] { border-color: #ece5d0; }
/* (lot U1d, U1-13) un cran en deux parts : son nom, puis ses chiffres (une ou deux lignes : la Curiosité en prend deux) ;
   les trois lignes tiennent dans 54 px × e, sous les crans de 56 px (ou ceux, plus bas, du panneau monté sur une menace) */
.hud .cran.mots { display: flex; flex-direction: column; justify-content: center; padding: calc(3px * var(--e, 1)) calc(8px * var(--e, 1)); }
.hud .cran .nom { display: block; font-size: var(--t-mots, 16px); line-height: calc(18px * var(--e, 1)); font-weight: 700; }
.hud .cran .detail { display: block; font-size: var(--t, 14px); line-height: calc(15px * var(--e, 1)); }
.hud .cran .effet { display: block; font-size: var(--t, 14px); line-height: calc(15px * var(--e, 1)); color: #c9c1ab; white-space: nowrap; }
.hud .cran .etat { position: absolute; right: calc(8px * var(--e, 1)); top: calc(3px * var(--e, 1)); font-size: var(--t, 14px); line-height: calc(18px * var(--e, 1)); color: #ffd27a; }
.hud .etatRangee { position: absolute; pointer-events: none; overflow: hidden; white-space: nowrap; display: flex; justify-content: space-between; gap: 8px; font-size: 14px; line-height: 16px; color: #ffd27a; }
.hud .etatRangee .parPouls { color: #c9c1ab; }
.hud .pioche { position: absolute; left: 0; top: 0; right: 0; bottom: 0; pointer-events: auto; background: rgba(12, 10, 8, 0.94); font-size: 14px; }
.hud .pioche .cartePioche { position: absolute; box-sizing: border-box; padding: 12px; font-size: 14px; line-height: 18px; }
.hud .coin[aria-pressed="true"] { ${ENFONCE} }
.hud .temps { display: flex; }
.hud .moitie { width: var(--bouton, 56px); height: var(--bouton, 56px); white-space: pre-line; line-height: calc(16px * var(--e, 1)); }
.hud .moitie[data-propose="1"], .hud .moitie[data-propose="2"] { border-color: #ffd27a; color: #ffe9bd; box-shadow: 0 0 0 2px #ffd27a; }
.hud .moitie[data-propose="2"] { animation: ordre-propose 0.625s ease-in-out 8 alternate; }
@media (prefers-reduced-motion: reduce) { .hud .moitie[data-propose="2"] { animation: none; box-shadow: 0 0 0 4px #ffd27a; } }
@media (forced-colors: active) { .hud .moitie[data-propose="1"], .hud .moitie[data-propose="2"] { outline: 3px solid Highlight; outline-offset: 2px; } }
.hud .u1b { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px; padding: 0; }
.hud .u1b .signe { display: block; font-size: var(--t-gros, 18px); line-height: 1; }
.hud .u1b .mot { display: block; font-size: var(--t, 14px); line-height: calc(17px * var(--e, 1)); white-space: pre-line; }
.hud .u1b[aria-pressed="true"] { ${ENFONCE} }
.hud .carnet { text-align: center; font-size: var(--t, 14px); line-height: calc(18px * var(--e, 1)); text-shadow: 0 1px 3px #000, 0 0 2px #000; overflow: hidden; }
.hud .carnet[data-voix="aparte"], .hud .carnet[data-voix="carnet"] { font-style: italic; }
.hud .carnet.u1 { display: flex; flex-direction: column; justify-content: flex-end; align-items: center; font-size: var(--t-titre, 16px); line-height: 1.35; text-shadow: none; overflow: visible; }
.hud .carnet.u1 > span { display: block; box-sizing: border-box; max-width: 100%; padding: calc(6px * var(--e, 1)) calc(14px * var(--e, 1)); border-radius: 10px; background: rgba(10, 9, 7, 0.78); color: #f1ead6; }
.hud .feuille { pointer-events: auto; background: rgb(18, 16, 12); border-radius: 12px 12px 0 0; padding: 10px 14px; overflow-y: auto; display: flex; gap: 14px; }
.hud .feuille section { flex: 1 1 0; min-width: 0; }
.hud .feuille section.decision { flex: 0 0 auto; }
/* (décision 194 c) la feuille du gain : sa première ligne, celle du panneau ; ses deux colonnes à même hauteur de texte */
.hud .feuille[data-genre="bilan"] section.vu { flex: 5 1 0; } .hud .feuille[data-genre="bilan"] section.pourquoi { flex: 6 1 0; }
.hud .feuille[data-genre="bilan"] section.vu .ligne:first-child { font-size: var(--t-mots, 16px); line-height: calc(20px * var(--e, 1)); font-weight: 700; }
.hud .feuille[data-genre="bilan"][data-forme="portrait"] section.vu, .hud .feuille[data-genre="bilan"][data-forme="portrait"] section.pourquoi { flex: 1 0 100%; }
.hud .feuille h3 { margin: 0 0 6px; font-size: var(--t, 14px); font-weight: 600; opacity: 0.7; }
.hud .feuille .action { min-width: 96px; min-height: 48px; padding: 0 14px; }
.hud .feuille-j2 section.pourquoi { flex: 2 1 0; }
.hud .feuille-j2 section.decision > div { display: flex; flex-direction: column; gap: 6px; }
/* (226 b) la feuille a la hauteur de son contenu, et son bas ne bouge pas : ses boutons tiennent à ce bas, une ligne de plus ne les déplace pas sous le doigt */
.hud .feuille-j2[data-forme="paysage"] section.decision { align-self: flex-end; }
.hud .feuille .action .apercu { display: block; font-size: var(--t, 14px); font-weight: 400; opacity: 0.8; }
.hud .action[data-inactif="1"] { color: rgba(236, 229, 208, 0.5); border-style: dashed; border-color: rgba(236, 229, 208, 0.3); background: transparent; }
.hud .feuille .action[data-tenu="1"] { box-shadow: inset 0 0 0 2px rgba(244, 234, 208, 0.9); }
.hud .feuille-j2[data-grille="1"] section.decision > div { display: grid; grid-template-columns: repeat(2, max-content); gap: 6px; }
.hud .feuille-j2[data-forme="portrait"][data-grille="1"] section.vu { flex: 1 0 100%; }
.hud .feuille-j2[data-forme="portrait"][data-grille="1"] section.decision { flex: 1 0 100%; order: 2; }
.hud .feuille-j2[data-grille="2"] section.decision > div { display: grid; grid-template-columns: repeat(2, max-content); gap: 6px; }
.hud .feuille-j2[data-forme="portrait"][data-grille="2"] section.decision > div { grid-template-columns: repeat(auto-fill, minmax(96px, max-content)); }
.hud .feuille-j2[data-forme="portrait"][data-grille="2"] section.vu { flex: 1 0 100%; }
.hud .feuille-j2[data-forme="portrait"][data-grille="2"] section.decision { flex: 1 0 100%; order: 2; }
.hud .feuille-j2[data-forme="portrait"] { flex-wrap: wrap; row-gap: 10px; align-content: flex-start; }
.hud .feuille-j2[data-forme="portrait"] section.pourquoi { flex: 1 0 100%; order: 3; }
.hud .feuille-j2[data-u1="1"] { flex-wrap: wrap; row-gap: 10px; align-content: flex-start; }
.hud .feuille-j2[data-u1="1"] section.decision { flex: 1 0 100%; order: 3; }
.hud .feuille-j2[data-u1="1"] section.decision h3 { display: none; }
.hud .feuille-j2[data-u1="1"] section.decision > div { display: flex; flex-wrap: wrap; gap: 6px; }
.hud .feuille-j2[data-u1="1"] section.decision > div { flex-direction: row; align-items: stretch; }
.hud .feuille-j2[data-u1="1"] .action { min-width: var(--bouton, 56px); min-height: var(--bouton, 56px); padding: 0 8px; }
.hud .feuille-j2[data-u1="1"] section.vu .ligne:first-child { font-size: var(--t-mots, 16px); line-height: calc(20px * var(--e, 1)); font-weight: 700; }
.hud .feuille-j2[data-forme="portrait"][data-u1="1"] section.vu { flex: 1 0 100%; }
.hud .feuille-j2[data-forme="portrait"][data-u1="1"] section.decision { order: 2; }
.hud .feuille-j2[data-cartes="1"] { flex-wrap: wrap; row-gap: 8px; align-content: flex-start; }
.hud .feuille-j2[data-cartes="1"][data-serre="1"] { row-gap: 3px; padding-top: 4px; }
.hud .feuille-j2[data-cartes="1"] h3, .hud .feuille-j2[data-cartes="1"] section.pourquoi { display: none; }
.hud .feuille-j2[data-cartes="1"] section.vu, .hud .feuille-j2[data-cartes="1"] section.decision { flex: 1 0 100%; }
.hud .feuille-j2[data-cartes="1"] section.decision > div { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
.hud .feuille-j2[data-cartes="1"] .action { min-width: 0; min-height: 0; text-align: left; padding: calc(8px * var(--e, 1)) calc(10px * var(--e, 1)); border: 2px solid; border-radius: 10px; font-size: var(--t-gros, 18px); line-height: calc(22px * var(--e, 1)); font-weight: 700; }
.hud .feuille-j2[data-cartes="1"] .action[data-nom="devorer"] { border-color: #ff6a4d; }
.hud .feuille-j2[data-cartes="1"] .action[data-nom="epargner"] { border-color: #6cb2ff; }
.hud .feuille-j2[data-cartes="1"] .action .apercu { margin-top: 2px; font-size: var(--t, 14px); line-height: calc(17px * var(--e, 1)); font-weight: 400; color: #c9c1ab; opacity: 1; white-space: normal; }
.hud .feuille-j2[data-cartes="1"] section.vu .ligne { color: #c9c1ab; line-height: calc(17px * var(--e, 1)); }
.hud .feuille .entete { display: flex; justify-content: space-between; align-items: center; gap: 12px; flex: 1 0 100%; line-height: calc(22px * var(--e, 1)); }
.hud .feuille .entete .titre { font-weight: 700; white-space: nowrap; }
.hud .feuille .entete .arret { white-space: nowrap; color: #ffd27a; border: 1px solid #ffd27a; border-radius: 999px; padding: 0 10px; line-height: calc(20px * var(--e, 1)); }
.hud .feuille .entete .arret::before { content: "❚❚ "; }
.hud .fantome-j2 .action { flex: 0 0 auto; min-width: 96px; min-height: 48px; padding: 0 14px; }
.hud .question { pointer-events: auto; background: rgb(18, 16, 12); border-radius: 12px 12px 0 0; padding: 10px 14px; overflow-y: auto; }
.hud .question .annonce { opacity: 0.8; margin: 4px 0 8px; }
.hud .question .choix { display: block; width: 100%; min-height: 48px; margin: 0 0 6px; padding: 0 12px; text-align: left; }
.hud .rangee { display: flex; gap: 8px; justify-content: center; }
.hud .puce { min-width: 48px; min-height: 48px; padding: 0 14px; border-radius: 24px; white-space: nowrap; }
.hud .puce[aria-pressed="true"] { ${ENFONCE} }
.hud .emergences .puce { position: absolute; transform: translate(-50%, calc(-100% - 6px)); background: rgba(22, 19, 14, 0.82); }
.hud .emergences .puce[data-place="cote"] { transform: none; box-sizing: border-box; padding: 0; }
.hud .emergences .puce[data-place="dessous"] { transform: translate(-50%, 6px); }
.hud .emergences .puce[data-place="droite"] { transform: translate(6px, -50%); }
.hud .emergences .puce[data-place="gauche"] { transform: translate(calc(-100% - 6px), -50%); }
.hud .emergences .puce[data-place="dessus-droite"] { transform: translate(6px, calc(-100% - 6px)); }
.hud .emergences .puce[data-place="dessus-gauche"] { transform: translate(calc(-100% - 6px), calc(-100% - 6px)); }
.hud .emergences .puce[data-place="dessous-droite"] { transform: translate(6px, 6px); }
.hud .emergences .puce[data-place="dessous-gauche"] { transform: translate(calc(-100% - 6px), 6px); }
.hud .loupe { position: absolute; box-sizing: border-box; border-radius: 50%; overflow: hidden; background: #000; }
.hud .loupe[data-cadre="plein"] { border: 2px solid #f2e7c6; }
.hud .loupe[data-cadre="pointille"] { border: 2px dashed #f2e7c6; }
.hud .loupe canvas { display: block; width: 100%; height: 100%; }
.hud .carte { position: absolute; box-sizing: border-box; width: 240px; padding: 12px; background: rgba(18, 16, 12, 0.9); border-radius: 8px; font-size: var(--t, 14px); line-height: calc(18px * var(--e, 1)); }
.hud .carte[data-mots="1"] > :first-child { font-size: var(--t-mots, 16px); line-height: calc(22px * var(--e, 1)); font-weight: 600; }
.hud .cartePleine { position: absolute; left: 0; top: 0; right: 0; bottom: 0; box-sizing: border-box; overflow-y: auto; overscroll-behavior: contain; touch-action: pan-y; -webkit-overflow-scrolling: touch; pointer-events: auto; background: rgba(10, 9, 7, 0.95); text-align: center; padding: 48px 16px; }
.hud .cartePleine h1 { margin: 0 0 6px; font-size: calc(40px * var(--e, 1)); line-height: calc(44px * var(--e, 1)); letter-spacing: 0.18em; font-weight: 600; }
.hud .cartePleine h2 { margin: 0 0 18px; font-size: calc(22px * var(--e, 1)); line-height: calc(28px * var(--e, 1)); font-weight: 400; }
.hud .cartePleine h3 { margin: 18px 0 4px; font-size: var(--t-titre, 16px); font-weight: 600; }
.hud .cartePleine p { margin: 0 auto 18px; max-width: 32em; font-size: var(--t-titre, 16px); line-height: calc(24px * var(--e, 1)); font-style: italic; }
.hud .cartePleine .lignes div { font-size: var(--t-titre, 16px); line-height: calc(24px * var(--e, 1)); }
.hud .cartePleine .lignes div[data-genre] { max-width: 38em; margin: 0 auto 6px; text-wrap: balance; }
.hud .cartePleine .lignes div[data-genre="premiere"] { font-size: calc(19px * var(--e, 1)); line-height: calc(26px * var(--e, 1)); font-weight: 600; margin-bottom: 12px; }
.hud .cartePleine .lignes div[data-genre="cause"] { font-size: var(--t-titre, 16px); color: #fff; }
.hud .cartePleine .lignes div[data-genre="geste"] { font-size: var(--t-titre, 16px); color: #ffd27a; margin-top: 12px; }
.hud .cartePleine .lignes div[data-genre="entete"] { font-size: var(--t, 14px); color: #a49d8b; margin-top: 16px; }
.hud .cartePleine .lignes div[data-role="profil-lignes"] div { max-width: 38em; margin: 0 auto 6px; text-wrap: balance; }
.hud .cartePleine .lignes button[data-nom="profil"] { min-width: 0; margin: 4px auto 0; background: none; border-color: transparent; color: #d8cfb6; text-decoration: underline; text-underline-offset: 4px; }
.hud .cartePleine button { min-width: 160px; min-height: 48px; margin: 8px; font-size: var(--t-titre, 16px); padding: 0 18px; }
.hud .cartePleine[data-role="aide-gestes"] { padding-top: 0; }
.hud .cartePleine .tete { position: sticky; top: 0; z-index: 1; margin: 0 -16px 12px; padding: 18px 16px; background: #0a0907; }
.hud .cartePleine .tete h2 { margin: 0; }
.hud .cartePleine .tete button { position: absolute; right: 16px; top: 8px; min-width: 96px; margin: 0; }
.hud .planche { display: flex; flex-wrap: wrap; gap: 14px; justify-content: center; margin-top: 8px; }
.hud .planche figure { margin: 0; width: 160px; }
.hud .planche img, .hud .planche canvas, .hud .planche .vide { display: block; width: 160px; height: 160px; object-fit: cover; border-radius: 8px; background: #1a1712; }
.hud .planche figcaption { font-size: var(--t, 14px); margin-top: 4px; }
${STYLE_BARRE}${STYLE_DOIGT}`;

/**
 * Crée l'écran au-dessus de la toile, dans `racine` (l'élément qui contient la toile, en position relative). `controle` :
 * le contrôle, dont chaque bouton appelle bouton(nom, k) ; `commencer`, `continuer`, `rejouer` : les rappels des cartes ;
 * `toiles` : les toiles que les loupes grossissent (la toile WebGL et celle des lentilles ; sans elles, les loupes ne
 * montrent que leur cadre). Rend `{ racine, disposer(largeur, hauteur), image(modele), titre({ sauvegarde }),
 * fin(fin, planche), cacher(), modele() }` : disposer place tout et rend la disposition (ses marges vont à la caméra) ;
 * image pose un modèle de modeleHud.
 */
export function creerHud({ document = globalThis.document, racine, controle, commencer = () => {}, continuer = () => {}, rejouer = () => {}, toiles = [], fermerBulle = () => {} } = {}) {
  const creer = (tag, classe, role, parent) => {
    const e = document.createElement(tag);
    if (classe) e.className = classe;
    if (role) e.setAttribute('data-role', role);
    if (parent) parent.appendChild(e);
    return e;
  };
  const bouton = (classe, role, parent, texte, action) => {
    const b = creer('button', classe, role, parent);
    b.setAttribute('type', 'button'); b.tabIndex = -1;
    if (texte !== undefined) b.textContent = insecable(texte);
    presser(b, controle, action);
    return b;
  };
  // Poser le modèle n'alloue rien quand rien ne change (arbitrage du 08/12, J1-21) : un texte, un attribut, une place ou
  // une liste d'enfants ne s'écrit que s'il diffère de ce que l'élément porte déjà (gardé sur l'élément).
  // Le texte est porté par un nœud de texte gardé, dont on réécrit `data` : textContent ferait un nœud neuf à chaque écriture
  // (troisième contrôle du lot C, arbitrage 2 : les lignes d'un panneau changent presque à chaque trame). Sans
  // createTextNode (un document réduit), textContent.
  const poser = (e, texte) => {
    const t = texte ?? '';
    if (e.texteHud === t) return;
    const n = e.noeudHud;
    if (n !== undefined) n.data = insecable(t);
    else if (typeof document.createTextNode === 'function') { e.textContent = ''; const m = document.createTextNode(insecable(t)); e.appendChild(m); e.noeudHud = m; }
    else e.textContent = insecable(t);
    e.texteHud = t;
  };
  const montrer = (e, oui) => { if (e.hidden === !!oui) e.hidden = !oui; };
  // (lot U1d, U1-14 ; maquettes detour-1-debut-823, contact-1-azur-823) un bouton de coin sous u1 : deux enfants, le signe
  // (classe signe, 18 px) et le mot (classe mot, 14 px), gardés sur le bouton (signeHud, motHud) pour que poser() y écrive
  // sans rien refaire ; la classe u1b. Hors de u1, son texte seul, comme avant (`avant`).
  const signeMot = (b, u1, signe, mot, avant) => {
    if (b.u1Hud !== u1) {
      b.u1Hud = u1;
      b.textContent = ''; b.noeudHud = undefined; b.texteHud = undefined; b.signeHud = null; b.motHud = null;
      const c = b.className.replace(/ u1b\b/g, '');
      b.className = u1 ? `${c} u1b` : c;
      if (u1) { b.signeHud = creer('span', 'signe', null, b); b.motHud = creer('span', 'mot', null, b); }
    }
    if (u1) { poser(b.signeHud, signe); poser(b.motHud, mot); } else poser(b, avant);
  };
  // Une place, côté par côté, au pixel entier : « 412px » vient d'une table écrite d'avance, alors qu'un nombre à virgule
  // ferait une chaîne neuve à chaque déplacement d'une puce. (Les nombres passent dans un objet : seuls, ils seraient mis
  // en boîte à chaque appel.)
  const gauche = (e, o) => { const n = Math.round(o.x) | 0; if (e.gaucheHud !== n) { e.gaucheHud = n; e.style.left = px(n); } };
  const haut = (e, o) => { const n = Math.round(o.y) | 0; if (e.hautHud !== n) { e.hautHud = n; e.style.top = px(n); } };
  // (T2b-29) une boîte n'a pas la forme des objets que gauche et haut lisent : lue par eux, elle leur ferait allouer deux nombres à chaque image. Rend sa largeur
  const aSaBoite = (e, b) => { const x = Math.round(b.x) | 0, y = Math.round(b.y) | 0; if (e.gaucheHud !== x) { e.gaucheHud = x; e.style.left = px(x); } if (e.hautHud !== y) { e.hautHud = y; e.style.top = px(y); } return Math.round(b.l) | 0; };
  const placer = (e, r) => {
    gauche(e, r); haut(e, r);
    const l = Math.round(r.l) | 0, h = Math.round(r.h) | 0;
    if (e.largeurHud !== l) { e.largeurHud = l; e.style.width = px(l); }
    if (e.hauteurHud !== h) { e.hauteurHud = h; e.style.height = px(h); }
  };
  // oublie la place écrite par `placer` : l'élément suit de nouveau son panneau
  const deplacer = e => { e.gaucheHud = e.hautHud = e.largeurHud = e.hauteurHud = undefined; e.style.left = e.style.top = e.style.width = e.style.height = ''; };
  const attribut = (e, nom, v) => {
    const a = (e.attributsHud ??= {}), s = typeof v === 'string' ? v : String(v);
    if (a[nom] !== s) { a[nom] = s; e.setAttribute(nom, s); }
  };
  // Une liste d'enfants refaite seulement quand ce qu'elle montre change : `pareil(ancienne, nouvelle)` compare la copie
  // gardée à la liste du modèle, `copier` en garde une copie (au changement seulement), `fabriquer` refait les enfants.
  // (fabriquer(valeur) est une fonction faite une fois : une fonction fléchée écrite à l'appel naîtrait à chaque image)
  const liste = (conteneur, valeur, pareil, copier, fabriquer) => {
    if (conteneur.listeHud !== undefined && pareil(conteneur.listeHud, valeur)) return false;
    conteneur.listeHud = copier(valeur); conteneur.replaceChildren(...fabriquer(valeur));
    return true;
  };
  // une liste des cartes de titre et de fin, refaite quand sa clé change (elles ne se posent pas à chaque image)
  const listeCle = (conteneur, cle, fabriquer) => { if (conteneur.cleHud === cle) return false; conteneur.cleHud = cle; conteneur.replaceChildren(...fabriquer()); return true; };
  const memesTextes = (a, b) => { if (a.length !== b.length) return false; for (let k = 0; k < a.length; k++) if (a[k] !== b[k]) return false; return true; };
  const copieTextes = l => l.slice();
  const fabriquerLignes = textes => textes.map(t => { const e = creer('div', 'ligne'); poser(e, t); return e; });
  // des lignes de texte : au même nombre, chaque ligne est réécrite en place (seulement si son texte change) ; refaites
  // seulement quand leur nombre change (troisième contrôle du lot C, arbitrage 2 : un panneau ouvert n'alloue rien)
  const lignes = (conteneur, textes) => {
    const enfants = conteneur.enfantsHud;
    if (enfants !== undefined && enfants.length === textes.length) { for (let k = 0; k < textes.length; k++) poser(enfants[k], textes[k]); return false; }
    const nouveaux = fabriquerLignes(textes);
    conteneur.enfantsHud = nouveaux; conteneur.replaceChildren(...nouveaux);
    return true;
  };
  const memesPuces = (a, b) => { if (a.length !== b.length) return false; for (let k = 0; k < a.length; k++) if (a[k].k !== b[k].k || a[k].texte !== b[k].texte || a[k].ouverte !== b[k].ouverte) return false; return true; };
  const copieObjets = l => l.map(o => ({ ...o }));
  const VITESSE_BOUTON = memoire(t => t.replace(' → ', '\n→ '));

  const hud = creer('div', 'hud', 'hud', racine);
  creer('style', null, null, hud).textContent = STYLE;
  // le bandeau
  const additionB = bouton('place addition', 'addition', hud, '', () => controle.bouton('bilan'));
  const alterne = creer('div', 'place etage2', 'alterne', hud);
  alterne.addEventListener('click', () => { if (alterne.getAttribute('data-touche') === '1') controle.bouton('delie'); });   // (T2b-15) au portrait, la ligne « Délié » ; « Cœur repu », à la même place, ne se touche pas
  const gainB = bouton('place gain', 'gain', hud, '', () => controle.bouton(gainB.getAttribute('data-touche') === '1' ? 'usure' : 'bilan')); gainB.hidden = true;   // (décision 194) au portrait ; (251 c, 4) une usure mène à l'endroit
  const tresorP = creer('div', 'place tresor', 'tresor', hud);
  const tresorTexte = creer('span', 'valeur', 'tresor-texte', tresorP), jetonsP = creer('span', 'jetons', 'jetons', tresorP), decompte = creer('span', 'decompte', 'decompte', tresorP), tresorGain = creer('span', 'decompte', 'tresor-gain', tresorP);   // (228 e) tresorGain : où va le gain, au téléphone
  // (J3, § 2.1) le bandeau à K ≥ 2 : les puces des autres nutriments, les jauges du trésor, les icônes chiffrées
  const nutrimentsP = creer('div', 'nutriments', 'nutriments', hud);
  // (lot S1-1d) dans le panneau Économie, une puce ne l'ouvre pas en plus (le toucher du panneau ouvre le bilan)
  nutrimentsP.addEventListener('click', ev => { if (ev && typeof ev.stopPropagation === 'function') ev.stopPropagation(); });
  const jaugesP = creer('span', 'jauges', 'jauges', tresorP);
  const stockPortrait = creer('div', 'place stock-portrait', 'stock-portrait', hud), stockTexte = creer('span', null, null, stockPortrait), stockPourri = creer('span', 'pourri', null, stockPortrait);
  const iconesP = creer('div', 'place icones', 'icones', hud);
  const iconeRepus = creer('span', 'icone', 'icone-repus', iconesP), iconeDelies = creer('span', 'icone', 'icone-delies', iconesP);
  iconeRepus.setAttribute('data-icone', 'repus'); iconeRepus.setAttribute('aria-label', ICONES.repus);
  iconeDelies.setAttribute('data-icone', 'delies'); iconeDelies.setAttribute('aria-label', ICONES.delies);
  // (lot U1b, U1-5 ; audit D6, D7) le panneau Économie de l'acte I en paysage (disposition u1) : le surplus en tête, l'addition
  // sans total, le trésor et sa jauge, les Appels libres et leurs jetons, les deux puces d'état empilées ; le toucher ouvre la
  // feuille du bilan, comme l'addition d'avant. Caché hors de u1 (l'addition, le trésor et l'alternance d'avant).
  // (lot U1b, U1-8) la légende de lentille : son titre, sa ligne, trois rangées (échantillon, sens), sa ligne repliée ; un
  // toucher la rouvre
  const legende = creer('div', 'place legende', 'legende', hud);
  const lgTitre = creer('div', 'kicker', 'legende-titre', legende), lgLigne = creer('div', 'ligne', 'legende-ligne', legende);
  const lgRangs = [0, 1, 2].map(() => { const r = creer('div', 'rang', 'legende-rang', legende); return { r, ech: creer('span', 'ech', null, r), sens: creer('span', 'sens', null, r) }; });
  const lgRepli = creer('div', 'repli', 'legende-repli', legende);
  legende.addEventListener('click', () => { if (dernier) rouvrirLegende(dernier); });
  // (lot U1c, U1-9) la bulle de première rencontre : son titre, son texte, sa croix (fermerBulle, passée par la page :
  // rencontres.fermer()) ; ce qu'elle désigne, signes.js l'entoure (208 b 4 ; forme d'avant : un trait, un filet tourné)
  const bulleP = creer('div', 'bulle', 'bulle', hud);
  const buTitre = creer('div', 'titre', 'bulle-titre', bulleP), buTexte = creer('div', 'texte', 'bulle-texte', bulleP);
  buTexte.setAttribute('role', 'status'); buTexte.setAttribute('aria-live', 'polite');   // (S1-2c3, 161 h ; WCAG 4.1.3) la case qui bat ne se voit pas de tous
  // (S1-2c3, décision 168 e) le bouton d'une proposition qui n'a pas de case dans la barre : [Mordre]
  const buAction = bouton('action', 'bulle-action', bulleP, '', () => { const b = dernier?.bulle; if (b?.bouton) { if (b.numero > 0) controle.bouton(b.bouton, b.numero); else controle.bouton(b.bouton); } });
  const buFermer = bouton('fermer', 'bulle-fermer', bulleP, '\u00d7', () => fermerBulle());
  buFermer.setAttribute('data-nom', 'fermer'); buFermer.setAttribute('aria-label', texteBouton('fermer'));
  bulleP.hidden = true;
  // (S1-2c3, décision 172 b, 3) la bulle partie (à sa croix, à son heure, remplacée par la suivante), la place de sa croix, et d'elle seule, prend
  // encore les touchers DUREE_GARDE : une bulle s'en allait sous le doigt qui visait la croix, et le toucher posait un Appel dessous
  const garde = creer('div', 'bulle-garde', 'bulle-garde', hud), croixVue = { id: null, x: 0, y: 0 };
  garde.hidden = true;
  let finGarde = null;
  function garderCroix() {
    gauche(garde, croixVue); haut(garde, croixVue); garde.hidden = false;
    if (finGarde !== null) clearTimeout(finGarde);
    finGarde = setTimeout(() => { garde.hidden = true; finGarde = null; }, DUREE_GARDE);
  }
  // (S1-2c2, décision 164 h) elle ne prend le doigt que sur sa croix (STYLE) : un toucher sur son titre ou son texte va à la carte. Forme
  // d'avant (S1-1d, § 3.2, S1-04) : ce toucher la fermait, et n'arrivait pas à la carte
  legende.hidden = true;
  const economie = creer('div', 'place economie', 'economie', hud);
  economie.addEventListener('click', () => controle.bouton('bilan'));
  // (décision 194 c) le signe d'ouverture, à gauche du gain ; son clic monte au panneau, qui ouvre la feuille : rien de plus ici
  const ecTete = creer('div', 'tete', null, economie), ecOuvrir = bouton('ouvrir', 'economie-ouvrir', ecTete, OUVRIR_GAIN, () => {});
  ecOuvrir.setAttribute('aria-label', OUVRIR_GAIN_DIT);
  const ecSurplus = creer('div', 'surplus', 'economie-surplus', ecTete), ecCause = creer('div', 'cause', 'economie-cause', economie), ecAddition = creer('div', 'doux', 'economie-addition', economie);
  // (251 c, 4) la rangée d'une usure se touche : elle mène à l'endroit, et n'ouvre pas le détail du gain ; une autre laisse le clic monter au panneau
  ecCause.addEventListener('click', ev => { if (ecCause.getAttribute('data-touche') !== '1') return; if (ev && typeof ev.stopPropagation === 'function') ev.stopPropagation(); controle.bouton('usure'); });
  let causeLue = null, causeDite = ''; const direOu = t => { if (t !== causeLue) { causeLue = t; causeDite = montrerOu(t); } return causeDite; }, menerOu = (el, ou, t) => { attribut(el, 'data-touche', ou ? '1' : '0'); attribut(el, 'aria-label', ou ? direOu(t) : ''); };
  const ecTresor = creer('div', 'ligne', 'economie-tresor', economie), ecTresorTexte = creer('span', null, 'economie-tresor-texte', ecTresor);
  const ecJauge = creer('span', 'jaugeTresor', 'economie-jauge', ecTresor), ecJaugePleine = creer('span', null, null, ecJauge);
  const ecAppels = creer('div', 'ligne', 'economie-appels', economie), ecAppelsTexte = creer('span', null, 'economie-appels-texte', ecAppels);
  const ecJetons = creer('span', 'jetons', 'economie-jetons', ecAppels), ecDecompte = creer('span', 'decompte', 'economie-decompte', ecAppels);
  // (décision 266 d) [Hâter], au bas du panneau qui compte les Appels ; au portrait, de l'Objectif (disposer) : le panneau le tient, et rien de la carte ne s'écrit dessous. Le dernier : quand il paraît, « 1 bras
  // coupé », qui se touche aussi, ne glisse pas sous le doigt, et personne ne paie sans le vouloir. Le presser n'ouvre pas ce qui le porte
  const hateurB = bouton('hater', 'hater', economie, '', () => controle.bouton('hater')); hateurB.hidden = true;
  for (const type of ['pointerdown', 'click']) hateurB.addEventListener(type, ev => { if (ev && typeof ev.stopPropagation === 'function') ev.stopPropagation(); });
  const hateurNom = creer('span', 'nom', null, hateurB), hateurPrix = creer('span', 'prix', null, hateurB), hateurCompte = creer('span', 'compte', null, hateurB);
  // (sprint S1, lot S1-1d, § 3.3 point 4) le P du corps et celui que le dernier pouls a perdu ; le trésor plein
  const ecStock = creer('div', 'ligne', 'economie-stock', economie), ecStockP = creer('span', null, 'economie-stock-p', ecStock), ecPourri = creer('span', 'pourri', 'economie-pourri', ecStock);
  const ecPlein = creer('div', 'plein', 'economie-plein', economie);
  const ecEtat = creer('div', 'corps', 'economie-etat', economie); ecEtat.hidden = true;   // (décision 154 c) le corps sans Appel
  const ecPuces = creer('div', 'pucesEtat', 'economie-puces', economie);
  const puceDelie = creer('span', 'puceEtat', 'puce-delie', ecPuces);
  puceDelie.setAttribute('data-etat', 'delie');
  // (T2b-15) toucher « 1 bras coupé » montre où il est, et n'ouvre pas le détail du gain
  puceDelie.setAttribute('role', 'button'); puceDelie.setAttribute('data-touche', '1'); puceDelie.setAttribute('aria-label', MONTRER_DELIE);
  puceDelie.addEventListener('click', ev => { if (ev && typeof ev.stopPropagation === 'function') ev.stopPropagation(); controle.bouton('delie'); });
  economie.hidden = true;
  let jaugeEco = -1;
  const objectif = creer('div', 'place etage2', 'objectif', hud);
  // (J3, lot I2b, § 2.3) toucher l'objectif abrégé ouvre la fiche de l'objectif (le contrôle la refuse hors de l'acte II)
  // (décision 230) au téléphone, celui du dédale se plie et se rouvre à la place (`pliable` : il a une ligne courte)
  let pliable = false;
  objectif.addEventListener('click', () => controle.bouton(pliable ? 'plierObjectif' : 'objectif'));
  // (218 b) sous la souris, le doigt posé ou le clavier, la carte montre d'où mange son cœur, tant que tu le vois (filet-coeur.js)
  objectif.setAttribute('tabindex', '0');
  for (const [type, oui] of [['pointerenter', true], ['pointerleave', false], ['pointerdown', true], ['pointerup', false], ['pointercancel', false], ['focus', true], ['blur', false]]) objectif.addEventListener(type, () => controle.surObjectif?.(oui));
  const objectif1 = creer('span', 'ligne', null, objectif), objectif2 = creer('span', 'ligne', null, objectif);
  // (lot U1a, U1-2) le panneau Objectif de l'acte I en paysage (disposition u1) : le mot « Objectif », le but en gros, la
  // condition, les pastilles et l'étape, le temps restant, la barre du progrès ; caché hors de u1 (les deux lignes d'avant)
  objectif.className += ' objectif';
  const obTitre = creer('div', 'kicker', 'objectif-titre', objectif), obBut = creer('div', 'gros but', 'objectif-but', objectif);
  const obCondition = creer('div', 'doux', 'objectif-condition', objectif), obConseil = creer('div', 'conseil', 'objectif-conseil', objectif), obEtapes = creer('div', 'etapes', 'objectif-etapes', objectif);
  // (décision 254 c, 2) le conseil se touche : il ouvre le panneau Pouls, où est sa Garde, et ne plie ni n'ouvre l'Objectif
  obConseil.setAttribute('role', 'button'); obConseil.setAttribute('data-touche', '1');
  obConseil.addEventListener('click', ev => { if (ev && typeof ev.stopPropagation === 'function') ev.stopPropagation(); controle.bouton('conseilGarde'); });
  const obPastilles = creer('span', 'pastilles', 'objectif-pastilles', obEtapes), obEtape = creer('span', null, 'objectif-etape', obEtapes);
  const obTemps = creer('div', 'doux', 'objectif-temps', objectif), obIssue = creer('div', 'doux', 'objectif-issue', objectif), obBarre = creer('div', 'barre', 'objectif-barre', objectif);
  const obCourt = creer('div', 'court', 'objectif-court', objectif);
  const obRemplie = creer('div', null, null, obBarre), pastilles = [];
  let largeurBarre = -1;
  // les boutons de coin et de marge
  const lentille = bouton('place coin', 'lentille', hud, ETIQUETTES.lentille, () => controle.bouton('lentille'));
  const temps = creer('div', 'place temps', 'temps', hud);
  const pauseB = bouton('moitie', 'pause', temps, '❚❚', () => controle.bouton('pause'));
  const vitesseB = bouton('moitie', 'vitesse', temps, '', () => controle.bouton('vitesse'));
  const plus = bouton('place coin', 'plus', hud, ETIQUETTES.plus, () => controle.bouton('plus'));
  const moins = bouton('place coin', 'moins', hud, ETIQUETTES.moins, () => controle.bouton('moins'));
  lentille.setAttribute('aria-label', ETIQUETTES.lentille); plus.setAttribute('aria-label', ETIQUETTES.plus); moins.setAttribute('aria-label', ETIQUETTES.moins);
  temps.setAttribute('aria-label', ETIQUETTES.temps); vitesseB.setAttribute('aria-label', ETIQUETTES.temps);
  // la ligne du carnet
  const carnet = creer('div', 'place carnet', 'carnet', hud);
  // (lot U1b, U1-6) le texte du carnet dans son propre élément : la plaque sous u1 (audit C3), un simple texte sinon
  const carnetTexte = creer('span', null, 'carnet-texte', carnet);
  // la feuille du bas
  const feuille = creer('div', 'place feuille', 'feuille', hud);
  const section = (role, titre) => { const s = creer('section', role, role, feuille); creer('h3', null, null, s).textContent = insecable(titre); return s; };
  const vu = section('vu', ETIQUETTES.vu), vuLignes = creer('div', 'lignes', null, vu);
  const pourquoi = section('pourquoi', ETIQUETTES.pourquoi), pourquoiLignes = creer('div', 'lignes', null, pourquoi);
  const decision = section('decision', ETIQUETTES.decision);
  bouton('action', 'lever', decision, ETIQUETTES.lever, () => controle.bouton('lever'));
  // la question
  const question = creer('div', 'place question', 'question', hud);
  const questionTexte = creer('div', 'texte', 'texte', question), questionAnnonce = creer('div', 'annonce', 'annonce', question), questionChoix = creer('div', 'liste', null, question);
  // la rangée de puces, les puces des premières apparitions
  const puces = creer('div', 'place rangee', 'puces', hud);
  const emergences = creer('div', 'emergences', 'emergences', hud);
  // la lecture (loupe pointillée et carte), la loupe de sélection (cadre plein)
  const lecture = creer('div', 'lecture', 'lecture', hud);
  const loupeLecture = creer('div', 'loupe', 'loupe-lecture', lecture);
  loupeLecture.setAttribute('data-cadre', 'pointille');
  const toileLecture = creer('canvas', null, null, loupeLecture);
  const carte = creer('div', 'carte', 'carte', lecture);
  const loupe = creer('div', 'loupe', 'loupe', hud);
  loupe.setAttribute('data-cadre', 'plein');
  const toileLoupe = creer('canvas', null, null, loupe);
  // les cartes de titre et de fin
  const titre = creer('div', 'cartePleine', 'titre', hud);
  const titreJeu = creer('h1', null, null, titre), titreLieu = creer('h2', null, null, titre), titrePage = creer('h3', null, null, titre), titreTexte = creer('p', null, null, titre);
  const titreBoutons = creer('div', 'boutons', null, titre);
  const fin = creer('div', 'cartePleine', 'fin', hud);
  const finTitre = creer('h2', null, null, fin), finLignes = creer('div', 'lignes', null, fin), finBouton = creer('div', 'boutons', null, fin);
  const planche = creer('section', 'planche-section', 'planche', fin), plancheTitre = creer('h3', null, null, planche), plancheEntrees = creer('div', 'planche', null, planche);
  for (const e of [feuille, question, lecture, loupe, titre, fin]) e.hidden = true;

  let d = disposition(0, 0), dernier = null;

  // La loupe grossit les toiles autour du point (l.x, l.y) de l'écran, vu au centre de son cadre.
  function grossir(toile, l) {
    if (!toiles.length || !d.largeur) return;
    const ctx = toile.getContext && toile.getContext('2d');
    if (!ctx) return;
    const cote = Math.max(1, Math.round(2 * l.rayon * (globalThis.devicePixelRatio || 1)));
    if (toile.width !== cote) { toile.width = cote; toile.height = cote; }
    ctx.clearRect(0, 0, cote, cote);
    const demi = l.rayon / l.facteur;
    for (const source of toiles) {
      if (!source || !source.width) continue;
      const k = source.width / d.largeur;
      try { ctx.drawImage(source, (l.x - demi) * k, (l.y - demi) * k, 2 * demi * k, 2 * demi * k, 0, 0, cote, cote); } catch { /* toile pas prête */ }
    }
  }

  // (lot U1a, U1-1) les variables de la feuille de style, posées sur la racine du HUD à chaque disposition (seulement quand
  // elles changent) : --e l'échelle, --t le plus petit texte, --t-titre, --t-gros, --bouton
  const variable = (nom, v) => {
    const g = (hud.variablesHud ??= {});
    if (g[nom] === v) return;
    g[nom] = v;
    if (typeof hud.style.setProperty === 'function') hud.style.setProperty(nom, v); else hud.style[nom] = v;
  };
  // (S1-2c1) `barre` : les places de la barre d'ordres (casesBarre d'ordres.js), que barre.js remplit ; ici, ce qui se range autour d'elle
  function disposer(largeur, hauteur, { u1 = false, portraitU1 = false, barre = null, carnetPage = false } = {}) {
    d = disposition(largeur, hauteur, { u1, portraitU1, j2: barre !== null && barre.length > 0, barre, carnetPage });
    // (lot U1a, U1-2) la classe u1 de l'objectif : le panneau, ou les deux lignes d'avant ; (lot I5-carmin-b) le panneau
    // aussi en portrait (d.panneaux)
    const c = objectif.className.replace(/ u1\b/g, ''), cu = d.panneaux ? `${c} u1` : c;
    if (objectif.className !== cu) objectif.className = cu;
    const P = d.places, T = d.tailles;
    variable('--e', String(T.e)); variable('--t', px(T.texte)); variable('--t-titre', px(T.titre)); variable('--t-gros', px(T.gros)); variable('--bouton', px(T.bouton));
    // (lot U1d, U1-13) la ligne en mots des cartes et des crans : 16 px à l'échelle
    variable('--t-mots', px(aEchelle(16, T.e)));
    placer(additionB, P.addition); placer(alterne, P.alterne); placer(tresorP, P.tresor); placer(objectif, P.objectif);
    // (266 d) le dernier de l'Économie ; (270 d) debout, dans la bande des fiches, sous elles. Forme d'avant : le dernier de l'Objectif
    if (d.portrait) { if (hateurB.parentNode !== hud) hud.insertBefore(hateurB, feuille); if (P.hater) placer(hateurB, P.hater); }
    else { const chezLui = d.u1 ? economie : objectif; if (hateurB.parentNode !== chezLui || hateurB.nextSibling) { chezLui.appendChild(hateurB); deplacer(hateurB); } }
    attribut(hateurB, 'data-bande', d.portrait ? '1' : '0');
    // (lot U1b, U1-5) l'Économie ancrée à droite, à sa largeur la plus petite (le contenu l'élargit vers la gauche)
    const ce = d.u1 ? 'place economie u1' : 'place economie';
    if (economie.className !== ce) economie.className = ce;
    if (P.economie) {
      const E = P.economie;
      economie.style.right = px(Math.round(d.largeur - E.x - E.l)); economie.style.top = px(E.y); economie.style.minWidth = px(Math.max(E.l, Math.round(LARGEUR_ECONOMIE * d.e)));   // (décision 194) voir LARGEUR_ECONOMIE
      economie.setAttribute('data-serre', d.serre ? '1' : '0'); economie.style.maxWidth = d.serre ? economie.style.minWidth : '';   // (T2b-20) voir COUCHE
    }
    placer(lentille, P.lentille); placer(temps, P.temps); placer(plus, P.plus); placer(moins, P.moins);
    // (lot U1d, U1-14) le signe et le mot sous u1 (le bouton Pause et celui du temps les reçoivent à l'image)
    const SB = SIGNES_BOUTONS;
    signeMot(lentille, d.u1, SB.lentille[0], SB.lentille[1], ETIQUETTES.lentille);
    signeMot(plus, d.u1, SB.plus[0], SB.plus[1], ETIQUETTES.plus); signeMot(moins, d.u1, SB.moins[0], SB.moins[1], ETIQUETTES.moins);
    const cc = d.u1 ? 'place carnet u1' : 'place carnet';
    if (carnet.className !== cc) carnet.className = cc;
    placer(carnet, P.carnet); placer(feuille, P.feuille); placer(question, P.question ?? P.feuille); placer(puces, P.puces);
    return d;
  }

  // les jetons du bandeau : un enfant par jeton, refaits quand la suite des états change
  const fabriquerJetons = l => l.map(etat => {
    const j = creer('span', 'jeton');
    j.setAttribute('data-etat', etat);
    j.setAttribute('aria-label', etat === 'libre' ? ETIQUETTES.jetonLibre : etat === 'pris' ? ETIQUETTES.jetonPris : ETIQUETTES.jetonVerrouille);
    return j;
  });
  const fabriquerChoix = l => l.map(e => {
    const numero = e.numero, c = bouton('choix', null, null, undefined, () => controle.bouton('remplacer', numero));
    c.setAttribute('data-epingle', String(numero)); c.numeroHud = numero;
    poser(c, e.texte);
    return c;
  });
  // les choix de la question : les mêmes épingles dans le même ordre, leurs textes réécrits en place ; refaits sinon
  const choix = (conteneur, l) => {
    const b = conteneur.choixHud;
    let memes = b !== undefined && b.length === l.length;
    for (let k = 0; memes && k < l.length; k++) memes = b[k].numeroHud === l[k].numero;
    if (memes) { for (let k = 0; k < l.length; k++) poser(b[k], l[k].texte); return false; }
    const nouveaux = fabriquerChoix(l);
    conteneur.choixHud = nouveaux; conteneur.replaceChildren(...nouveaux);
    return true;
  };
  const fabriquerPuces = l => l.map(p => {
    const k = p.k, c = bouton('puce', null, null, p.texte, () => controle.bouton('puce', k));
    c.setAttribute('data-puce', String(k)); c.setAttribute('aria-pressed', String(p.ouverte));
    return c;
  });
  // (J3) les puces des nutriments, gardées (la j-ième au rang j), et les jauges (la k-ième pour le nutriment k)
  const boutonsNutriment = [], elementsJauge = [];
  const boutonNutriment = () => { const c = bouton('place nutriment', null, null, undefined, () => controle.bouton('nutriment', c.kHud)); return c; };
  const boutonsApparitions = [];
  const boutonApparition = () => { const c = bouton('puce', null, null, undefined, () => controle.bouton('structure', c.numeroHud, c.tHud)); return c; };
  const cadre = { x: 0.5, y: 0.5, l: 0.5, h: 0.5 };   // le cadre d'une loupe
  const cadreLoupe = l => { cadre.x = l.cx - l.rayon; cadre.y = l.cy - l.rayon; cadre.l = 2 * l.rayon; cadre.h = 2 * l.rayon; return cadre; };

  // (lot U1a, U1-2) le panneau Objectif : ses textes, une pastille par étape (pleine quand elle est faite), la barre en
  // centièmes du progrès (une largeur écrite d'avance par centième : le redessin n'alloue rien)
  function panneauObjectif(p, court, ferme) {
    const titre = p !== null;
    pliable = titre && court !== null; const plie = pliable && ferme, vu = titre && !plie;
    attribut(objectif, 'data-plie', plie ? '1' : pliable ? '0' : ''); montrer(obCourt, plie); if (plie) { poser(obTitre, p.titre); poser(obCourt, court); }
    montrer(obTitre, titre); montrer(obBut, vu); montrer(obBarre, vu);
    montrer(obCondition, vu && p.condition !== ''); montrer(obConseil, vu && !!p.conseil); montrer(obTemps, vu && p.temps !== ''); montrer(obIssue, vu && p.issue !== '' && p.issue !== undefined); montrer(obEtapes, vu && p.etape !== '');
    if (!vu) return;
    poser(obTitre, p.titre); poser(obBut, p.but); poser(obCondition, p.condition); poser(obConseil, p.conseil ?? ''); poser(obEtape, p.etape); poser(obTemps, p.temps); poser(obIssue, p.issue ?? '');
    attribut(obCondition, 'data-alerte', p.alerte === true ? '1' : '0');   // (décision 163 h) un flocon de plus
    const n = p.pastilles.total | 0;
    // (lot S1-1b, vu au banc) sans pastille, l'étape est la seconde voie de Premier contact : en gris, le moyen de la merci
    // au-dessus d'elle ressort (data-voies), et la place vide des pastilles s'en va
    montrer(obPastilles, n > 0); attribut(objectif, 'data-voies', n === 0 && p.etape !== '' ? '1' : '0');
    if (pastilles.length !== n) {
      while (pastilles.length < n) pastilles.push(creer('span', 'pastille', null, obPastilles));
      while (pastilles.length > n) { const e = pastilles.pop(); e.remove ? e.remove() : obPastilles.removeChild(e); }
    }
    for (let k = 0; k < n; k++) attribut(pastilles[k], 'data-faite', k < p.pastilles.faites ? '1' : '0');
    remplirBarre(p.progres);
  }
  function remplirBarre(progres) {
    const cent = Math.max(0, Math.min(100, Math.round(progres / 10))) | 0;
    if (cent !== largeurBarre) { largeurBarre = cent; obRemplie.style.width = LARGEURS_BARRE[cent]; }
  }

  function image(m) {
    dernier = m;
    // (lot U1c, U1-9) la bulle, posée par son coin haut gauche (sa hauteur suit son texte)
    const bu = m.bulle ?? null;
    if (croixVue.id !== null && (bu === null || bu.id !== croixVue.id)) { garderCroix(); croixVue.id = null; }
    if (bu !== null) { croixVue.id = bu.id; croixVue.x = Math.round(bu.x) + Math.round(bu.l) - 44 * d.e; croixVue.y = Math.round(bu.y); }
    montrer(bulleP, bu !== null);
    if (bu !== null) {
      gauche(bulleP, bu); haut(bulleP, bu);
      const l = Math.round(bu.l) | 0;
      if (bulleP.largeurHud !== l) { bulleP.largeurHud = l; bulleP.style.width = px(l); }
      montrer(buTitre, bu.titre !== ''); poser(buTitre, bu.titre); poser(buTexte, bu.texte);
      const agit = (bu.bouton ?? null) !== null;
      montrer(buAction, agit); if (agit) poser(buAction, texteBouton(bu.bouton));
      attribut(bulleP, 'data-id', bu.id); attribut(bulleP, 'data-partante', bu.partante ? '1' : '0');
    }
    const b = m.bandeau;
    // (lot U1b, U1-8) la légende de lentille, ancrée par son bas (sa hauteur suit ses lignes)
    const lg = m.legende ?? null;
    montrer(legende, lg !== null);
    if (lg !== null) {
      const q = lg.place;
      if (q) {
        gauche(legende, q);
        const bas = Math.round(d.hauteur - q.y - q.h) | 0, l = Math.round(q.l) | 0;
        if (legende.basHud !== bas) { legende.basHud = bas; legende.style.bottom = px(bas); }
        if (legende.largeurHud !== l) { legende.largeurHud = l; legende.style.width = px(l); }
      }
      attribut(legende, 'data-replie', lg.replie);
      montrer(lgTitre, !lg.replie); montrer(lgLigne, !lg.replie); montrer(lgRepli, lg.replie);
      poser(lgTitre, lg.titre); poser(lgLigne, lg.ligne); poser(lgRepli, lg.repli);
      for (let k = 0; k < lgRangs.length; k++) {
        const r = lgRangs[k], x = k < lg.rangs.length ? lg.rangs[k] : null;
        montrer(r.r, x !== null && !lg.replie);
        if (x !== null) { poser(r.ech, x[0]); poser(r.sens, x[1]); }
      }
    }
    // (décision 194) au portrait, ce que dit le panneau Économie du paysage
    const gp = m.gain ?? null, sous = gp !== null && !gp.dansAddition;
    poser(additionB, gp !== null && gp.dansAddition ? gp.texte : b.addition);
    montrer(gainB, sous); if (sous) { poser(gainB, gp.texte); placer(gainB, gp.place); attribut(gainB, 'data-ton', gp.ton); menerOu(gainB, gp.ou, gp.texte); }
    poser(alterne, b.alterne); montrer(alterne, b.alterne !== null); const ligneDelie = b.alterne !== null; attribut(alterne, 'data-touche', ligneDelie ? '1' : '0'); attribut(alterne, 'aria-label', ligneDelie ? MONTRER_DELIE : '');
    poser(tresorTexte, b.tresor); montrer(tresorP, b.tresor !== null || b.jetons.length > 0); attribut(tresorP, 'data-sens', b.sens > 0 || (b.large === true && b.decompte !== null) ? '1' : '0'); attribut(additionB, 'data-etroit', d.portrait && !(gp !== null && gp.dansAddition) ? '1' : '0');
    // (lot U1b, U1-5) sous u1, l'Économie remplace l'addition, le trésor et l'alternance d'avant
    const ec = d.u1 ? b.economie : null;   // (lot S1-1d, § 3.5) à K ≥ 2 aussi ; avant, l'acte II gardait l'addition sans mots
    montrer(economie, ec != null);
    if (ec != null) {
      montrer(additionB, false); montrer(alterne, false); montrer(tresorP, false);
      poser(ecSurplus, ec.surplus); attribut(ecSurplus, 'data-ton', ec.ton);
      poser(ecCause, ec.cause ?? null); montrer(ecCause, (ec.cause ?? null) !== null); attribut(ecCause, 'data-ton', ec.causeTon ?? 'etat'); { const ou = ec.causeOu === true && (ec.cause ?? null) !== null; menerOu(ecCause, ou, ec.cause); attribut(ecCause, 'role', ou ? 'button' : ''); }
      poser(ecAddition, ec.addition); montrer(ecAddition, ec.addition !== '');
      poser(ecTresorTexte, ec.tresor); montrer(ecTresor, ec.tresor !== null);
      const cent = Math.max(0, Math.min(100, Math.round(ec.jauge / 10))) | 0;
      if (cent !== jaugeEco) { jaugeEco = cent; ecJaugePleine.style.width = LARGEURS_BARRE[cent]; }
      montrer(ecJauge, !senSansJauge(ec.sens));   // ses mots prennent sa place
      poser(ecAppelsTexte, ec.appels);
      liste(ecJetons, b.jetons, memesTextes, copieTextes, fabriquerJetons);
      poser(ecDecompte, b.decompte); montrer(ecDecompte, b.decompte !== null);
      montrer(puceDelie, ec.puces.delie !== null); poser(puceDelie, ec.puces.delie);
      montrer(ecPuces, ec.puces.delie !== null);
      poser(ecStockP, ec.stockP); poser(ecPourri, ec.pourri);
      montrer(ecStock, ec.stockP !== null); montrer(ecPourri, ec.pourri !== null);
      poser(ecPlein, ec.plein); montrer(ecPlein, ec.plein !== null);
      const corps = m.etatCorps ?? null;
      poser(ecEtat, corps === null ? null : corps.texte); montrer(ecEtat, corps !== null);
    } else montrer(additionB, true);
    const ht = m.hater ?? null; montrer(hateurB, ht !== null);   // (décision 266 d)
    if (ht !== null) { poser(hateurNom, HATER); poser(hateurPrix, ht.prix); poser(hateurCompte, ht.texte); attribut(hateurB, 'aria-label', ht.dit); attribut(hateurB, 'data-inactif', ht.inactif ? '1' : '0'); attribut(hateurB, 'aria-disabled', ht.inactif ? 'true' : 'false'); }
    liste(jetonsP, b.jetons, memesTextes, copieTextes, fabriquerJetons);
    poser(decompte, b.decompte); montrer(decompte, b.decompte !== null);
    // (J3, § 2.1) le bandeau à K ≥ 2
    const a2 = b.acte2 ?? null;
    const ou = b.decompte === null && a2 === null && ec == null ? b.ouVa ?? null : null; poser(tresorGain, ou); montrer(tresorGain, ou !== null);   // (228 e) sa ligne, quand aucun Appel n'y compte son temps
    // (lot S1-1d, § 3.5) sous le panneau Économie, les puces des nutriments en sont la dernière rangée, et ses puces d'état disent
    // les cœurs repus et les corps déliés que les icônes comptent ; ses lignes disent le trésor et le P : ni jauges ni icônes
    const dansEco = a2 !== null && ec != null, parent = dansEco ? economie : hud;
    if (nutrimentsP.parentNode !== parent) parent.appendChild(nutrimentsP);
    attribut(nutrimentsP, 'data-panneau', dansEco ? '1' : '0');
    montrer(nutrimentsP, a2 !== null); montrer(jaugesP, a2 !== null && !dansEco); montrer(iconesP, a2 !== null && !dansEco);
    const st = a2 !== null && !dansEco ? a2.stock : null;
    montrer(stockPortrait, st !== null);
    if (st !== null) { poser(stockTexte, st.texte); poser(stockPourri, st.pourri ?? ''); placer(stockPortrait, st.place); }
    if (a2 !== null) {
      if (!dansEco) montrer(tresorP, true);
      for (let j = 0; j < a2.puces.length; j++) {
        const q = a2.puces[j];
        let c = boutonsNutriment[j];
        if (c === undefined) { c = boutonNutriment(); boutonsNutriment[j] = c; }
        if (nutrimentsP.children[j] !== c) nutrimentsP.appendChild(c);
        c.kHud = q.k;
        attribut(c, 'data-nutriment', q.k); attribut(c, 'data-ton', q.ton);
        poser(c, q.texte); placer(c, q.place);
      }
      while (nutrimentsP.children.length > a2.puces.length) nutrimentsP.removeChild(nutrimentsP.children[nutrimentsP.children.length - 1]);
      for (let k = 0; k < a2.jauges.length; k++) {
        const g = a2.jauges[k];
        let c = elementsJauge[k];
        if (c === undefined) { c = creer('span', 'jauge'); c.setAttribute('data-jauge', String(k)); elementsJauge[k] = c; }
        if (jaugesP.children[k] !== c) jaugesP.appendChild(c);
        poser(c, g.texte);
        const pc = Math.round(100 * g.part) | 0;
        if (c.partHud !== pc) { c.partHud = pc; c.style.backgroundSize = POURCENTS[pc]; }
      }
      while (jaugesP.children.length > a2.jauges.length) jaugesP.removeChild(jaugesP.children[jaugesP.children.length - 1]);
      poser(iconeRepus, CHIFFRES(a2.icones.repus)); poser(iconeDelies, CHIFFRES(a2.icones.delies));
      placer(iconesP, a2.icones.place);
    }
    const pan = d.panneaux ? b.panneau : null;
    const vif = pan === null && b.objectif ? m.objectifVif ?? null : null;   // (S1-2c2, 164 h) la condition vivante du portrait, et sa barre
    poser(objectif1, vif !== null ? vif.texte : pan === null && b.objectif ? b.objectif[0] : ''); poser(objectif2, pan === null && b.objectif ? b.objectif[1] : '');
    montrer(objectif1, pan === null); montrer(objectif2, pan === null);
    montrer(objectif, pan !== null || b.objectif !== null || (ht !== null && !d.u1));
    panneauObjectif(pan, m.objectifCourt ?? null, m.objectifPlie);
    attribut(objectif, 'data-vif', vif !== null ? '1' : '0'); attribut(objectif, 'data-alerte', vif !== null && vif.alerte ? '1' : '0');
    if (vif !== null) { montrer(obBarre, true); remplirBarre(vif.progres); }
    // les boutons
    attribut(lentille, 'aria-pressed', m.lentille.active);
    const sp = m.temps.pause ? SIGNES_BOUTONS.reprendre : SIGNES_BOUTONS.pause;
    signeMot(pauseB, d.u1, sp[0], sp[1], m.temps.pause ? '▶' : '❚❚');
    attribut(pauseB, 'aria-label', m.temps.pause ? ETIQUETTES.reprendre : ETIQUETTES.pause);
    if (d.u1) attribut(pauseB, 'aria-pressed', m.temps.pause ? 'true' : 'false');
    // (T3-3, décision 242 c) rien de neuf depuis deux pouls : le bouton du temps s'allume et dit ce qu'il fait, × 4
    const vb = m.passer ? SIGNES_BOUTONS.passer : SIGNES_BOUTONS.vitesse, vm = m.passer ? vb[1] : VITESSE_BOUTON(m.temps.vitesse);
    signeMot(vitesseB, d.u1, vb[0], vm, vm); attribut(vitesseB, 'data-propose', m.passer ? (m.propose === 'vitesse' ? '2' : '1') : '0'); attribut(vitesseB, 'aria-label', m.passer ? ETIQUETTES.passer : ETIQUETTES.temps);
    // la ligne du carnet
    if (m.carnet) { poser(carnetTexte, m.carnet.texte); attribut(carnet, 'data-voix', m.carnet.voix); placer(carnet, m.carnet.place); }
    montrer(carnet, m.carnet !== null);
    // la feuille, ou la question (la plus haute des deux)
    const f = m.question ? null : m.feuille;
    montrer(feuille, f !== null);
    if (f) {
      attribut(feuille, 'data-genre', f.genre);
      lignes(vuLignes, f.vu); lignes(pourquoiLignes, f.pourquoi);
      montrer(vu, f.vu.length > 0); montrer(decision, f.decision !== null);
      // (lot I4c, décision 141 d) sous la grammaire d'U1, un Pourquoi sans ligne laisse sa largeur à Vu ; (décision 198 b) la feuille du bilan aussi, avant le premier pouls
      montrer(pourquoi, (f.u1 !== true && f.genre !== 'bilan') || f.pourquoi.length > 0);
    }
    montrer(question, m.question !== null);
    if (m.question) {
      const q = m.question;
      poser(questionTexte, q.texte); poser(questionAnnonce, q.annonce);
      choix(questionChoix, q.epingles);
    }
    // la rangée de puces
    const P = m.puces;
    liste(puces, P, memesPuces, copieObjets, fabriquerPuces);
    montrer(puces, P.length > 0 && m.question === null);
    // les puces des premières apparitions : des boutons gardés (le k-ième au rang k), ajoutés ou retirés au bout quand la
    // liste s'allonge ou raccourcit, renommés et replacés à chaque image
    const A = m.emergences;
    for (let k = 0; k < A.length; k++) {
      const p = A[k];
      let c = boutonsApparitions[k];
      if (c === undefined) { c = boutonApparition(); boutonsApparitions[k] = c; }
      if (emergences.children[k] !== c) emergences.appendChild(c);
      c.numeroHud = p.numero; c.tHud = p.t;
      if (c.numeroAttribut !== p.numero) { c.numeroAttribut = p.numero; c.setAttribute('data-numero', String(p.numero)); }
      poser(c, p.nom);
      let l = 0; if (p.place === 'cote') l = aSaBoite(c, p.boite); else { gauche(c, p); haut(c, p); }   // (T2b-29) à côté : sa boîte même
      if (c.largeurNom !== l) { c.largeurNom = l; c.style.width = l > 0 ? px(l) : ''; }
      attribut(c, 'data-dessus', p.dessus ? 'oui' : 'non');
      attribut(c, 'data-place', p.place);
    }
    while (emergences.children.length > A.length) emergences.removeChild(emergences.children[emergences.children.length - 1]);
    // la lecture
    montrer(lecture, m.lecture !== null);
    if (m.lecture) {
      const c = m.lecture;
      lignes(carte, c.lignes);
      // (lot U1d, U1-13) sous u1, la première ligne est en mots (16 px, gras), les chiffres dessous (14 px)
      attribut(carte, 'data-mots', c.mots === 1 ? '1' : '0');
      gauche(carte, c); haut(carte, c);
      montrer(loupeLecture, c.loupe !== null);
      if (c.loupe) { placer(loupeLecture, cadreLoupe(c.loupe)); grossir(toileLecture, c.loupe); }
    }
    // la loupe de sélection
    montrer(loupe, m.loupe !== null);
    if (m.loupe) { placer(loupe, cadreLoupe(m.loupe)); grossir(toileLoupe, m.loupe); }
  }

  function montrerTitre(o = {}) {
    const t = carteTitreModele(o);
    poser(titreJeu, t.jeu); poser(titreLieu, t.lieu); poser(titrePage, t.page.titre); poser(titreTexte, t.page.texte);
    listeCle(titreBoutons, JSON.stringify(t.boutons), () => t.boutons.map(x => {
      const c = bouton(null, null, null, x.texte, () => (x.nom === 'continuer' ? continuer() : commencer()));
      c.setAttribute('data-nom', x.nom);
      return c;
    }));
    montrer(fin, false); montrer(titre, true);
  }

  function montrerFin(o, entrees = []) {
    const f = carteFinModele(o, entrees);
    poser(finTitre, f.titre); lignes(finLignes, f.lignes);
    listeCle(finBouton, f.bouton, () => { const c = bouton(null, null, null, f.bouton, () => rejouer()); c.setAttribute('data-nom', 'rejouer'); return [c]; });
    poser(plancheTitre, f.planche.titre);
    listeCle(plancheEntrees, JSON.stringify(f.planche.entrees.map(e => [e.tic, e.texte, typeof e.image === 'string' ? e.image : !!e.image])), () => f.planche.entrees.map(e => {
      const fig = creer('figure');
      fig.setAttribute('data-tic', String(e.tic));
      if (typeof e.image === 'string') { const img = creer('img', null, null, fig); img.setAttribute('src', e.image); img.setAttribute('alt', e.texte); }
      else if (e.image && typeof e.image === 'object' && 'tagName' in e.image) fig.appendChild(e.image);
      else creer('div', 'vide', null, fig);
      creer('figcaption', null, null, fig).textContent = insecable(e.texte);
      return fig;
    }));
    montrer(titre, false); montrer(fin, true);
  }

  return {
    racine: hud,
    disposer,
    image,
    titre: montrerTitre,
    fin: montrerFin,
    cacher() { montrer(titre, false); montrer(fin, false); },
    modele: () => dernier,
  };
}
