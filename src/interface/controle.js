// PLASMODE v2 — le contrôle du J1 (cahier du J1, § 6) : les gestes deviennent des commandes du § 3.4, des changements de
// vue et des états de l'écran, avec la caméra et la trame, jamais le monde.
//
// Le contrôle crée la machine à gestes (gestes.js, table TOUCHES_J1) et la tient : la page passe `controle.gestes` à
// ecouter() et appelle `trame(vue)` à chaque trame lue, `image(t, secondes)` à chaque image. Il rend ses commandes à
// `soumettre(commande)` (sans org : partie.js l'ajoute), et la vitesse choisie à `regler(vitesse)` (0, 1, 2 ou 4) et
// `ralentir(oui)` (B tenue ; Maj avant le lot S1-1d), que la page branche sur l'horloge.
//
// (S1-2c1, décision 161 b, c, e, f, g ; critère 1) La table état × geste. Un état de l'écran est ouvert (la pioche, la loupe, la question
// « Remplacer quelle épingle ? », l'aperçu d'un acte, une feuille), ou un ordre armé (une case de la barre : D'abord, Tenir, la Route et
// son esquisse, Relier et son premier bras, le Cœur, la Lame), ou les deux ; le plus haut décide : pioche, loupe, question, aperçu, Lame, ordre armé, feuille. Au repos, l'ordre
// est [Appel]. « Ferme » : l'état se ferme sans perdre l'ordre donné. Un essai par case : tests/ordres-s2c1.test.mjs.
//   geste                     au repos            un état ouvert                              un ordre armé
//   glisser depuis le corps   Appel ; sans jeton  le ferme, et l'Appel part ; la question     l'ordre va au point où l'on relâche ; la
//                             libre, la question  se repose pour la cible neuve               Lame : une coupe
//   toucher un flocon,        Appel               feuille, loupe : la ferme, et Appel ;       l'ordre va là ; la cible refusée dit pourquoi et
//   une tache                                     question : la cible change ; aperçu : le    garde l'ordre ; la Route : un jalon ; Lame : la
//                                                 ferme, et le dit                            range, et le dit
//   toucher le sol nu         Appel               ferme l'état, et le dit                     comme une cible
//   toucher une épingle       sa feuille          la sienne : la ferme ; une autre : la       D'abord : la sert d'abord, sans jeton ; Tenir : elle
//                                                 remplace ; question : elle est remplacée    devient Tenir ; la Route : un jalon
//   toucher ton corps         une structure : sa  feuille, loupe : la ferme ; question :      Tenir : là ; Relier : le premier bras, puis le second
//                             feuille ; nu : dit  l'annule ; aperçu : le ferme, et le dit     et il part ; le Cœur : l'aperçu de son déplacement
//                             d'où glisser
//   toucher les ciseaux       la Lame tranche la  de même ; feuille, aperçu : les ferme ;     l'ordre armé va là ; la Lame : la même parade
//   d'une coupe annoncée      cellule qui la      question : elle attend une autre réponse
//   (T2b-9, décision 215 d)   porte, ou la cause
//   glisser gauche de souris  dit d'où partir     ferme l'état le plus haut, et le dit        l'ordre va au point où l'on relâche
//   hors du corps
//   [Appel]                   rien                ferme tout ; question : le dit              désarme ; une Route commencée : le dit
//   [D'abord] [Tenir] [Route] arme                ferme tout, et arme ; question : le dit     la même : désarme ; une autre : elle s'arme ;
//   [Relier] [Cœur]                                                                           [Route] dès un jalon : [Envoyer] ; un premier
//                                                                                             bras marqué : rangé, et le dit
//   [Lame]                    arme                ferme et arme ; aperçu : le ferme seul      la même : désarme ; elle remplace un autre ordre
//   [Pouls]                   son panneau         le panneau, sur l'état ; aperçu : ferme     l'ordre reste armé sous le panneau ; la Lame se range
//   Échap                     range la croix      ferme l'état le plus haut                   désarme, puis range la croix
//   Entrée, la croix posée    comme un toucher    aperçu : [Confirmer] ; sinon un toucher     donne l'ordre ; la Route : pose et envoie (avec Maj,
//   (C, puis les flèches)     à la croix          à la croix                                  pose seulement) ; la Lame : un bout, puis l'autre
//   un jeton se libère        rien                question : elle se ferme, l'ordre part et   rien
//                                                 l'écran le dit
//   l'écran s'ouvre de lui-   sa carte, ou la     question : gardée dessous, elle revient     l'ordre reste armé, avec ses jalons ; la Lame :
//   même : la pioche, Azur    feuille Traiter     quand rien ne la couvre ; aperçu : Azur     la range, et le dit
//   à merci                                       à merci le ferme, et le dit
//   l'addition ou l'objectif  sa feuille          de même ; l'aperçu reste ouvert             l'ordre reste armé, la Lame aussi
//   touchés
// (S1-2c3, décisions 161 d et 172 b) Le glisser depuis le corps, sans ordre armé, donne l'ordre que son ruban nomme avant le relâcher :
//   sur le sol, un flocon         l'Appel, comme avant
//   sur une rivale                l'aperçu de la Morsure ; [Appel ici] est à côté de [Mordre], tous deux donnés par une main
//   là où ta peau et la sienne    le doute se demande : l'aperçu ou la feuille de la rivale, avec [Mordre] et [Appel ici], celui du ruban
//   sont à PORTEE_PEAU du doigt   en premier ; jamais une Morsure sans [Appel ici], jamais un Appel posé sans un mot
//   sur un autre endroit du corps Relier si la commande l'accepte ; sinon Tenir s'il convient ; sinon rien, et la cause. Un flocon tenu garde
//                                 l'Appel ; un lieu où Relier et Tenir sont fermés garde la table d'avant (viserCorps d'ordres.js)
// Un ordre armé garde sa règle, et T pendant le glisser son sens (Tenir). Un mot de la carte qui n'ouvre rien laisse le toucher passer.
// (S1-2c3) Un ordre de plusieurs touchers (la Route, Relier) est décrit par les `points` de sa ligne (ordres.js) : rien ici ne le nomme.
// La pioche garde la main : tout ordre y attend, et l'écran dit de choisir une carte d'abord. Sans la barre (à l'Éveil, dont la table est
// celle du J1), aucun ordre ne s'arme ; la croix, la question et les feuilles y suivent la même table. Les boutons de vue et de temps
// agissent dans tous les états ; un changement de palier ferme la loupe.
// Forme d'avant (cahier du J1 § 6.4, du J2 § 6.2 ; décision 155 b) : quatre états, sans ordre armé que la Lame —
//   glisser depuis le corps       toujours : Appel ; sans jeton libre, la question ; un état ouvert se ferme avec lui
//   toucher un flocon révélé,     rien : Appel par toucher ; feuille : la ferme, et Appel ; question : la cible change ;
//   une tache                     loupe : choisit sous le doigt dans la loupe (dehors : la ferme, et Appel)
//   toucher le sol nu             rien : Appel par toucher ; sinon ferme l'état, et le dit
//   toucher une épingle           rien : sa feuille ; feuille : la ferme ; question : remplacer cette épingle par la cible
//                                 du glisser ; loupe : la choisit
//   toucher une structure, le     rien : sa feuille, ou la loupe (deux candidats, cellule de moins de 8 px) ; feuille : la
//   cœur                          ferme ; question : l'annule ; loupe : choisit sous le doigt
// et, avant la décision 155 b, un geste d'ordre donné sur un état ouvert le fermait sans poser l'Appel. Toucher une structure ou le cœur
// n'a pas changé. (Décision 155 b, toujours vraie) aucun état ne perd un ordre sans un mot.
// Dans la loupe, « sous le doigt » est la forme dessinée la plus proche du doigt, à l'aimant près, à l'échelle de la loupe
// (sousLeDoigt de selection.js) ; sans forme sous le doigt, le toucher vaut celui du sol, du flocon ou de la tache.
// Toucher son propre corps hors de toute cible ne produit rien : sur son corps, seul un flocon révélé est une cible (l'Appel
// sur lui, dans le cercle que la lentille en dessine), et l'aimant n'y attire pas. Une puce ouvre son candidat ; toucher
// la puce ouverte passe au suivant. Échap ferme l'état le plus haut. Les boutons de l'écran (hud.js) passent par bouton(nom, k) : en plus des
// boutons de coin et de la feuille, l'épingle choisie dans la question et la puce qui nomme une structure.
//
// (J2, cahier du jalon 2, § 6.1 et § 6.2) Avec `notions` (les notions ouvertes du lieu), la table du J2 : trois états de
// plus, Lame armée, fantôme en attente (la commande d'un acte à fantôme, soumise à [Confirmer], rendue à
// `lancerFantome`, `annulerFantome`, `confirmerFantome`), pioche ouverte (lue au champ 29). Rang : pioche, loupe,
// question, fantôme, Lame, feuille. Le glisser droit (souris, notion coupe ouverte) et le glisser Lame armée tracent une
// coupe, dont la cible est la rivale que le trait croise dans la lumière, sinon le joueur (236 a ; forme d'avant : la première cellule vivante croisée) ; le glisser droit ne bouge jamais la
// vue (le bouton du milieu la bouge). Un glisser depuis le corps relâché sur une cellule étrangère est une Morsure (161 d et 172 b : plus haut).
// (Décision 155 b) Un glisser donné pendant un aperçu, ou pendant qu'une feuille attend une cible, l'annule et pose son ordre ;
// un toucher de cible y annule, et le dit, comme Lame armée ; (211-4) celui que [Remplacer] refuse dit pourquoi, et la feuille attend encore. La pioche garde la main : elle dit de choisir une carte d'abord.
// (Décision 90 a) Au J2, toucher une cellule de son corps qui porte un gisement révélé donne l'Appel « gisement » quand
// aucun autre candidat n'est sous le doigt (appelSurCorps) ; (décision 90 b) Lame armée, le jeu du doigt est de 4 px.
import { echelleEcran } from './echelle.js';
import { RANGEES } from './rangees.js';
import { creerGestes, TOUCHES_J1, TOUCHES_J2 } from './gestes.js';
import { estCaractere } from './raccourcis.js';
import {
  PointEcran, versMonde, versEcran, versEcranDans, pointVise, viser, zoomer as zoomerCamera, deplacer as deplacerCamera, changerPalier, allerAuPalier, palierProche, dansMarges,
  garderAuDessus, redescendre, animer, estPortrait,
} from './camera.js';
import { selectionner, selectionnerJ2, sousLeDoigt, cibleAppel, celluleDuCoeur, loupeOuverte, surCorps, surGoutte, presDeGoutte, memeCible, ligneStructure, floconDessine, feuilleDAutrui, PUCES, PORTEE_STRUCTURE, RAYON_EPINGLE } from './selection.js';
import { DUREE_MESSAGE, DEFAUTS_QUESTION, REFUS_ECRAN, lireBouton, morsurePasPrise, refusParade } from './textes/ressenti.js';
import { ligneForme } from './formes.js';
import { tropLoin, defautPortee, cibleAppelJusquici, cellulePres, contactPres } from './portee-morsure.js';
import { formesSousLeDoigt, solDispute } from './dispute.js';
import { appelDeFiche, solDeFiche, surLeSol, cibleColonie } from './appel-ici.js';
import { rivaleVisee, rivaleGlissee, resteSousBut, sansAppelRival, rivaleDouteuse, glisserDouteux, solDouteux, sansRivale, floconCouvert, nomAppel, refusCouvert, soucheDe, coeurVu, surSonCoeur, coeurSous, coeurTouche, surLosange, PORTEE_COEUR } from './visee.js';
import { placerGoutte } from './ecarts.js';
import { etiquetteSous, sujetDe, carteDessous } from './etiquettes.js';
import { APPELS_FLOCON, aimantCorps, casesBarre, caseDe, cibleTenir, epingleDuFlocon, pointsDe, prendJeton, viserCorps, reponseCouture } from './ordres.js';
import { RELIER_MAX, apercuRelier } from './relier.js';
import { apercuAppel, apercuDuClic, encadrer, traitDePassage } from './passage-appel.js';
import { BULLES, bulleReprise, appelsMordent } from './textes/ordres.js';
import { ETIQUETTES } from './textes/eveil.js';
import { ORDRE_COUTURE, couture } from './couture.js';
import { appelQuiRecoud, appelsQuiMordent } from './recoudre.js';
import { brancheMorte, partTouchee } from './branche.js';
import { lireBras, lireRetrait } from './retrait.js';
import { coupeAnnoncee, parade, paradeTracee, seTranche } from './parer.js';
import { nomDuBouton } from './appui-bouton.js';
import { GARDE_HATE, offreHate, offrePlaie } from './hater.js';
import { JAMAIS, appelsEnRoute, epinglePremiere, nomDeStructure, normaleA, refusCoupe, refusDabord, refusPoussee, detailPoussee, refusTenir, autreCorps, coupeDuTrait, segmentCoupe, traitALaPortee } from './offre.js';
import { appelerIci, jetonsVus, celluleAzur, coeurAzur, gisementDe, tenirAttire, tacheDe, mercis, structuresAutres, epinglesRivales, menaceArrivee, nutrimentsEnJeu, retenueDe, siteDe, cibleSoin, relationsDe, contactAvec, coeurQuiTraite, tresorCoeur, tenirConvient, bordARecoudre, passageVersPart, trouPres } from './vue-ecran.js';
import { CRANS_RETENUE, RAISONS_ANNONCEES, RAISONS_ORGANISME, MONTANTS_ECHANGE, RAISONS_TROC } from './textes/acte2.js';   // (J3) les boutons de la Retenue, dans l'ordre des crans
import {
  JE_FIN, JE_X, JE_LARGEUR, JE_LIGNES, JE_PREMIER,
  JOUEUR, PROPRIO_MUR, PROPRIO_LIBRE, VIDE, EP_NUMERO, EP_X, EP_Y, EP_TYPE, EP_T0, EP_LARGEUR, EP_LIGNES, TYPES_EPINGLE, TYPE_MORSURE, CO_X, CO_Y, CO_LARGEUR, CO_LIGNES, TJ_APERCU, TJ_ETAT, TJ_X, TJ_Y, TJ_LARGEUR, ST_LARGEUR, ST_TYPE, ST_X, ST_Y,
  ST_LIGNES, VE_D, VE_LARGEUR, ARETE_DX, ARETE_DY, EV_TYPE, EV_A1, EV_A2, EV_A3, EV_LARGEUR, EV_LIGNES, EVENEMENTS, CAUSES_RELIER, PI_ETAT, PI_NOMBRE, PI_OUVERTE, PI_PASSABLE,
  GI_NUMERO, GI_X, GI_Y, GI_RESTE, GI_LARGEUR, GI_LIGNES, TB_CRAN, TB_CURIOSITE, TB_PHI_COEUR, TB_VERROU, RAISONS,
  OA_TYPE, VOCATIONS_SITE, ETATS_SITE, COMMANDES, AA_CODE, AA_CIBLE, AA_K1, AA_X, AA_K2, AA_Y, AA_RAISON, PP_APERCU, PP_LARGEUR, PP_DETAIL, PS_SOMMETS,
} from './lecteur-trame.js';

/** Le rayon du cadre de la loupe de sélection, en pixels, et son grossissement. */
export const LOUPE_RAYON = 80, LOUPE_FACTEUR = 2;
/** (Lot I3, J3-95) Combien de tics l'annonce d'un refus reste écrite (90 tics : 3 s à la vitesse 1, un pouls et demi). */
export const DUREE_REFUS = 90;
/** (Décision 245 c) Combien de tics un réglage pris reste verrouillé (parametres.js, VERROU_REGLAGE ; un essai compare) : la trame ne le dit qu'au tic d'après. */
export const VERROU_REGLAGE = 300;
/** (Sprint S1, lot S1-1d) Combien de tics après une commande un refus de sa sorte est tenu pour sa réponse. */
export const FENETRE_REFUS = 12;
/** (Contre-s1-1d.md, m4) Combien de tics une Morsure due attend son jeton (verrouillé un pouls), au plus. */
export const ATTENTE_MORSURE = 120;
/** (décision 157 h) Les tics qu'un Appel noté attend son jeton : un verrou dure 60 tics. */
const ATTENTE_JETON = 90;
/** (T2b-11) Le temps, en ms, où un coup de plus sur la Lentille qu'on vient d'éteindre ouvre la suivante. */
const RETOUR_LENTILLE = 1500;
/** (T2b-11) Les tics qu'un ordre met au plus à paraître dans la trame, le temps du fil de la logique ; la feuille d'une épingle en route l'attend. */
const ATTENTE_TRAME = 3;
/** (Sprint S1, § 3.2) Deux touchers en moins de DOUBLE_TOUCHER ms et JEU_DOUBLE px sur une épingle : « d'abord ». */
export const DOUBLE_TOUCHER = 400, JEU_DOUBLE = 12;
/** La hauteur de la feuille du bas, au plus (§ 5.6). */
export const HAUTEUR_FEUILLE = 200;
/** (J2, § 5.7) En portrait, la loupe grossit × 3 (8 px par cellule au palier × 1) et la feuille du bas tient 344 px. */
export const LOUPE_FACTEUR_PORTRAIT = 3, HAUTEUR_FEUILLE_PORTRAIT = 344;
// la bande de l'aperçu au paysage, trois lignes et ses jeux (zoneFantome de hud.js), en px
const HAUTEUR_BANDE = 80;
/** Le grossissement de la loupe de sélection pour cette caméra : × 3 au J2 en portrait, × 2 sinon. */
export const facteurLoupe = (camera, j2) => (j2 && estPortrait(camera) ? LOUPE_FACTEUR_PORTRAIT : LOUPE_FACTEUR);
/** La vitesse de la vue aux flèches, ZQSD ou WASD, en pixels par seconde. */
export const VITESSE_CLAVIER = 600;
/** Les vitesses du bouton Temps et des touches 1, 2 et 3. */
export const VITESSES = Object.freeze([1, 2, 4]);
/** Le nombre de lentilles du J1 : aucune (0) et Flux (1). */
export const LENTILLES = 2;
/** (J3, § 2.2) L'index de la lentille Besoins (celui de lentilles.js, LENTILLE_BESOINS) : après la Solidité du J2 (2). */
export const LENTILLE_BESOINS = 3;
/** (J3, § 2.2 ; lot I2) L'index de la lentille Traces (lentilles.js, LENTILLE_TRACES) : après Besoins. */
export const LENTILLE_TRACES = 4;
export { RANGEES } from './rangees.js';
export { DEMI_COUPE } from './offre.js';
/** (décision 155 d) les actes dont l'aperçu refusé se ferme et dit la cause (apercuRefuse). */
const SANS_APPEL_A_LEVER = Object.freeze([]);
const APERCUS_ACTE_I = new Set(['mordre', 'pousser', 'rendre', 'couper', 'traiter']);
export { RAYON_COUPE } from './offre.js';
/** (J2, décision 91 a, J2-60) L'appui long (ms) qui ouvre la feuille du corps, même sur un gisement ; son jeu (px). */
export const APPUI_LONG = 500, JEU_APPUI_LONG = 10;

// (J2) Les boutons de la feuille du J1, refusés pendant qu'un fantôme attend [Confirmer].
const FEUILLE_J1 = new Set(['lever', 'dabord', 'puce', 'remplacer', 'structure', 'bilan']);
const AIMANT_DOIGT = 14, AIMANT_SOURIS = 3;   // rayonDoigt et rayonSouris de gestes.js
// (S1-2c1, décision 161 c) à combien de px du dernier jalon un toucher l'envoie ; la croix du clavier, sur sa cellule seulement
const JEU_JALON = Object.freeze({ doigt: 22, stylet: 22, souris: 10, croix: 0 });
/** (S1-2c1, décision 161 e) Les flèches mènent la croix d'une cellule, avec Maj de cinq. */
export const PAS_CROIX = 1, PAS_CROIX_MAJ = 5;
const MARGE_CROIX = 24;   // px : plus près du bord utile, la vue suit la croix
const FLECHES = Object.freeze({ ArrowLeft: Object.freeze([-1, 0]), ArrowRight: Object.freeze([1, 0]), ArrowUp: Object.freeze([0, -1]), ArrowDown: Object.freeze([0, 1]) });
const CRAN_PALIER = 100 * 0.002;              // un cran de molette de 100 px (ou une touche de zoom) : un palier

// La description courte d'un candidat, pour la rangée de puces.
const puceDe = c => c.genre === 'coeur' ? { genre: c.genre, rang: c.rang } : c.genre === 'structure' ? { genre: c.genre, numero: c.numero, t: c.t, rang: c.rang }
  : c.genre === 'rivale' ? { genre: c.genre, org: c.org, x: c.x, y: c.y } : c.genre === 'epingleRivale' ? { genre: c.genre, org: c.org, rang: c.rang }
    : c.genre === 'structureAutre' ? { genre: c.genre, org: c.org, numero: c.numero, t: c.t, rang: c.rang }
      : c.genre === 'site' || c.genre === 'organe' ? { genre: c.genre, numero: c.numero, rang: c.rang, piste: c.piste } : { genre: c.genre, numero: c.numero, rang: c.rang };
// Les champs d'identité d'une cible ouverte (une structure se nomme par son numéro et son type t, § 3.5).
const identite = c => c.genre === 'coeur' ? {} : c.genre === 'structure' || c.genre === 'forme' ? { numero: c.numero, t: c.t }
  : c.genre === 'site' || c.genre === 'organe' ? { numero: c.numero, piste: c.piste }
  : c.genre === 'rivale' || c.genre === 'epingleRivale' ? { org: c.org }
    : c.genre === 'structureAutre' ? { org: c.org, numero: c.numero, t: c.t, nx: c.nx, ny: c.ny } : { numero: c.numero };

/**
 * Crée le contrôle. `camera` : la caméra de l'écran (poserBoite faite) ; `soumettre(commande)`, `regler(vitesse)`,
 * `ralentir(oui)` : les sorties ; `retirer(commande)` : reprend une commande soumise que son tic n'a pas encore jouée, rend vrai si elle attendait (null : la page ne sait pas) ; `hauteurFeuille` : la place de la feuille du bas (200 px). (T2b-15) `montrerPart(vue)` : la croix d'une part détachée revient, rend sa cellule ou null (montrer-part.js) ; (251 c, 4) `montrerUsure(vue)` : ce qui use tes cellules, { org, x, y } ou null (lieu-usure.js) ;
 * `couverte(x, y)` : un panneau cache-t-il ce point de l'écran ?
 * @returns {{ gestes: object, trame: Function, image: Function, bouton: Function, etat: Function }}
 */
const SIGNE_DU_COEUR = Object.freeze({ genre: 'coeurAzur', texte: '', ax: 0, ay: 0 });   // (260 a, 4) l'étiquette que rend `nommee` sur le losange de son cœur
const AUCUN_ATTENDU = Object.freeze([]);   // (S1-1d) la liste vide des ordres attendus : la même, sans allocation
const SANS_JALON = Object.freeze([]);      // (S1-2c1) l'esquisse vide : la même, sans allocation

/** (Sprint S1, lot S1-1b, § 3.2) Après le relâcher d'un glisser, T change l'ordre de son Appel pendant 1,5 s (ms). */
export const DELAI_ORDRE = 1500;
export function creerControle({
  camera, soumettre: sortir = () => {}, retirer = null, regler = () => {}, ralentir = () => {}, hauteurFeuille = HAUTEUR_FEUILLE,
  notions = null, actes = ['devorer', 'epargner'], solidite = 0, lancerFantome = () => {}, annulerFantome = () => {}, juger = () => null,
  confirmerFantome = () => {}, choisirCarte = () => {}, besoins = false, traces = false, priorite = false, seuilPoussee = 5, coeurFixe = false, coeurCourt = false, appelDroit = false, motSous = () => null, montrerPart = () => null, montrerUsure = () => null, couverte = () => false,
} = {}) {
  // (J2) Avec `notions` (les notions et aides ouvertes du lieu), le contrôle suit la table du § 6.2 du J2 ; sans, celle du J1.
  const j2 = Array.isArray(notions), ouverte = n => j2 && notions.includes(n);
  // (sprint S1, lot S1-1d, § 3.2) `priorite` : « d'abord » (prioriser) ouvert, à l'Éveil aussi, dont la table est celle du J1
  const dabordOuvert = priorite === true || ouverte('priorite');
  // (décision 190 h) `coeurFixe` : la donnée du lieu ; tant que [Déplacer le cœur] n'est pas ouvert, rien n'y bouge le cœur, et le toucher le dit
  // (décision 230 c) `coeurCourt`, de même : ses pas s'y paient tant que son Trésor a de quoi ; l'écran n'y dit pas « gratuit » (etat)
  const coeurTenu = coeurFixe === true && !ouverte('deplacerCoeur');
  // (décision 205 c) `appelDroit` : la donnée du lieu ; là où un Appel va droit, l'aperçu montre le passage que la pose tracera
  const droit = appelDroit === true;
  let lame = false, fantome = null, pioche = null;   // Lame armée ; commande du fantôme en attente ; pioche ouverte
  // (S1-2c1, décision 161) la barre d'ordres : les cases ouvertes du lieu, l'ordre armé (le nom d'une case ; la Lame garde `lame`), les
  // jalons posés de l'esquisse ([[x, y], …]) et le dernier refusé ({ rang, x, y, cause }) ; le clavier : la croix ({ x, y }, une cellule), « un clavier a servi », le premier bout d'un trait de la Lame
  const cases = casesBarre(notions).filter(c => c.ouverte).map(c => c.nom);
  let arme = null, jalons = SANS_JALON, jalonRefuse = null, aLaPlace = 0;   // (211-4) `aLaPlace` : l'épingle que l'ordre armé par [Remplacer] remplacera
  let croix = null, clavier = false, boutTrait = null, lettres = true;   // (S1-2c2, 164 h) lettres : les raccourcis d'une lettre servent
  // Maj + clic (souris) : `majClic`, Maj tenue à l'appui ; `majRoute`, une Route commencée ainsi, que le relâcher de Maj envoie
  let majClic = false, majRoute = false, majTenue = false;   // (211 a) `majTenue` : Maj est tenue maintenant, au clavier ou sous la souris qui bouge
  // l'aperçu : ce que vise l'ordre (visee, un objet de `viser` d'ordres.js) au point `pointe` de l'écran (souris, ou doigt qui glisse) ou à
  // la croix ; `parCroix` : le dernier des deux qui a bougé ; refait à l'image, et seulement si ce qui le fait a changé (majVisee)
  let visee = null, pointe = null, parCroix = false, glisseVide = false;
  // (lot I4, § 3.3) la feuille de Troc gardée sous le panneau Pouls ou sous la pioche, rendue à leur fermeture
  let feuilleGardee = null, piocheGardee = null;
  let vue = null, ticVu = -1;
  let genre = 'doigt';                       // le genre du dernier contact posé : son aimant sert au toucher
  let feuille = null, question = null, loupe = null, ruban = null, lecture = null;
  let descente = null;   // (T2b-4, 199 d) la visée de la vue qui redescend, une feuille refermée
  // (contre-s1-2c1.md, D2) la question recouverte par ce qui s'est ouvert sur elle, ou par le glisser en cours : elle revient (rendreQuestion)
  let questionGardee = null;
  let vitesse = 1, memoire = 1, lents = 0, lentille = 0;
  let arretDeLaPage = false;   // (décision 194 f) la page a arrêté le temps elle-même, à la merci ; le joueur n'y a pas touché depuis
  let nutriment = 0;                         // (J3, § 2.1) le nutriment de l'addition du bandeau à K ≥ 2 : S au départ
  let consomme = false;                      // le glisser en cours ne donnera rien (la pioche est ouverte)
  let pincement = false, pinceX = NaN, pinceY = NaN, cumulMolette = 0;
  // (sprint S1, lot S1-1b, § 3.2) Tenir : l'ordre armé par T pendant le glisser ; le dernier relâcher, sa cible, le
  // tic et l'instant de son Appel ({ x, y, typeAppel, tic, t }, t en ms)
  let ordreTenir = false, relache = null, instant = 0;
  // (contre-s1-2c1.md, m1) les ordres dus à des Appels en route, dont la trame ne montre pas encore l'épingle : ceux qui deviendront Tenir
  // ([{ x, y, typeAppel, tic }]) ; celui qui passera d'abord ({ x, y, tic } ; un seul, le dernier donné, avec `dabord` d'un Appel noté) ; et
  // l'épingle à qui les ordres de ce tic laissent « d'abord » (0 : aucune ; −1 : la trame le dit, champ 50)
  let tenirsDus = AUCUN_ATTENDU, dabordDu = null, porteuseDue = -1;
  let enVol = 0, rendus = 0;                 // jetons pris par des ordres que la trame ne montre pas encore ; de ceux-là, libres en un pouls (Poussée)
  let version = 0;                           // change à chaque geste, bouton ou trame reçus : l'écran se refait alors
  // (sprint S1, lot S1-1d, § 3.2) ce que dit un geste raté ({ cle, t }, textes/ressenti.js), l'épingle choisie par Tab, le
  // dernier point survolé, le dernier toucher qui a ouvert une feuille d'épingle (deux touchers : « d'abord »), la Morsure
  // qui attend le jeton d'une épingle levée ({ cible, x, y, tic }), l'anneau et le mot « Azur » de la toile, et le tic de la
  // dernière commande soumise de chaque type (un refus sans organisme n'est annoncé que s'il répond à elle)
  let message = null, epingleChoisie = 0, survole = null, dernierToucher = null, solTouche = null, doigtSol = null, morsureDue = null, azurToile = null;
  let doigt = null;   // (T3-2) le point du monde touché sous la feuille ouverte (poserPart)
  let coupeOfferte = null;                   // (236 b) la même coupe sur l'autre corps que croise le trait, que l'aperçu en attente offre à côté de [Confirmer] ({ acte, autre, sansAppel }), ou null
  let proposee = null, suivie = null;        // (236 d) le trait de la Lame que l'écran propose (principal.js), et celui qu'il proposait quand le tracé en cours a commencé
  let appelOffert = null;                    // (S1-2c3, 172 b, 1) l'Appel que l'aperçu en attente offre à côté de son acte ({ acte, cible }), ou null
  let arrete = null;                         // (261 f) son cœur qu'il vient d'arrêter en touchant sa propre case ({ coeur, x, y, vers }), jusqu'à un autre ordre du cœur
  let jusquici = null;                       // (S1-2c3, 168 e) la Morsure que visait le dernier [Appel jusqu'ici] ({ cible, x, y }), jusqu'à ce qu'une Morsure parte
  let sceneToile = null, motsToile = null, dessins = 0;   // (décision 163 c) les étiquettes de la carte à la dernière image ; (211 a) `dessins` : combien de fois la toile les a reposées
  const soumisesAu = new Map();
  // (S1-1d, S1-01) les ordres soumis que la trame ne montre pas encore ({ genre: 'appel' | 'dabord' | 'lever', x, y }) : la toile
  // les dessine à l'image qui suit (leur effet n'arrive qu'au tic suivant, et en pause il attend la reprise)
  let attendus = AUCUN_ATTENDU;
  // (défaut 4 de T2b-2) les commandes parties à ce tic, que rien n'a encore jouées ({ c, o, leve }) : `o` ce que la toile en montre, ou null ; `leve` celle qui lève l'épingle dont l'ordre prend la place.
  // Un ordre annulé à l'écran s'en va d'ici et de la partie (reprendre). Forme d'avant : effacé de l'image, il se jouait au tic suivant, et l'ancienne épingle perdait sa place
  let partis = AUCUN_ATTENDU;
  // (décision 157 h) les Appels notés, donnés sans jeton libre mais avec un jeton qui revient ({ x, y, typeAppel, ordre, tic })
  let appelsDus = AUCUN_ATTENDU;
  // (T2b-11) les épingles levées avant d'être posées ({ x, y, jalons, tic, vu }) : la commande part quand la trame les montre
  let leveesDues = AUCUN_ATTENDU;
  let tracee = false;                        // (décision 160 b) la dernière coupe lancée vient d'un trait de la Lame
  function attendre(c, points) {
    const b = rangEpinglePosee(c.epingle ?? 0) * EP_LARGEUR, genre = c.type === 'appeler' || c.type === 'remplacer' ? 'appel' : c.type === 'prioriser' ? 'dabord' : c.type === 'rappeler' ? 'lever' : null;
    if (genre === null || (genre !== 'appel' && b < 0)) return null;
    // (S1-2c1) un ordre de plusieurs touchers attend à son premier point, et la toile le dessine entier
    const o = points !== null ? { genre, ordre: c.ordre, x: points[0][0], y: points[0][1], jalons: points } : genre === 'appel' ? { genre, x: c.x, y: c.y } : { genre, x: vue.epingles[b + EP_X], y: vue.epingles[b + EP_Y] };
    if (c.ordre === 'tenir') o.tenir = true;
    if (c.type === 'remplacer') o.remplace = c.epingle;
    attendus = [...attendus, o]; return o;
  }
  // la commande partie `p` n'a pas eu lieu : elle quitte la partie, la toile, et rend l'Appel qu'elle prenait ; faux si son tic est passé
  function reprendre(p) {
    if (p === undefined || retirer === null || !partis.includes(p) || !retirer(p.c)) return false;
    partis = partis.filter(q => q !== p); attendus = attendus.filter(o => o !== p.o);
    if (prendJeton(p.c)) enVol--;
    compte[p.c.type === 'rappeler' ? 'levees' : p.c.type === 'remplacer' ? 'remplacements' : 'appels']--;
    if (p.o !== null) oublierPromesses(p.o.x, p.o.y);
    reprendre(p.leve);
    return true;
  }
  // une épingle n'a qu'un ordre par tic, le dernier : levée ou remplacée après avoir été remplacée, le premier remplacement n'a pas lieu (la règle aurait refusé le second)
  const remplacementDe = numero => (retirer === null ? undefined : partis.find(p => p.c.type === 'remplacer' && p.c.epingle === numero)), oublierRemplacement = numero => reprendre(remplacementDe(numero));
  // le Tenir et le [D'abord] promis à l'Appel en route vers (x, y) s'en vont avec lui
  function oublierPromesses(x, y) {
    tenirsDus = tenirsDus.filter(o => o.x !== x || o.y !== y); if (dabordDu !== null && dabordDu.x === x && dabordDu.y === y) dabordDu = null;
  }
  // (décision 230, au téléphone) l'Objectif est ouvert jusqu'au premier ordre du joueur, puis plié ; son toucher bascule (`pli`, null : ni l'un ni l'autre), l'ordre d'après le replie
  const REGLAGES = new Set(['regler', 'retenue', 'pioche']);
  let ordonne = false, pli = null;
  const dejaOrdonne = v => { for (let r = 0; r < EP_LIGNES; r++) if (v.epingles[r * EP_LARGEUR + EP_NUMERO] > 0) return true; if (v.trajets) for (let h = 0; h < CO_LIGNES; h++) if (v.trajets[h * TJ_LARGEUR + TJ_ETAT] > 0) return true; return false; };
  // (décision 254 b 4, lot T2b-20) Un ordre a sa réponse au toucher, à l'arrêt comme en marche : `juger(c)`, la règle jouée d'avance par la séance, rend null, ou le refus `{ raison, detail }`. Refusé, il ne part pas : la
  // ligne dit pourquoi, sans épingle dessinée ni Appel pris. `sauf` : une raison que l'écran sert lui-même ; `sans` : l'ordre parti à ce tic que celui-ci remplace. Forme d'avant : à l'arrêt, l'ordre semblait pris, puis tout était rendu à la reprise
  function refusee(c, sauf = 0, sans = null) {
    const r = vue === null ? null : juger(c, sans ?? null); if (r === null || r === undefined || r.raison === sauf) return false;
    poserRefus(COMMANDES[c.type] ?? COMMANDES.autre, r.raison, r.detail, vue.tic); causeDite = false; version++; return true;
  }
  // (254 b 4) l'acte pris à l'arrêt dont la carte ne montre rien avant que le temps avance ({ type, tic, trajet, rang, x, y }) : la ligne le nomme, et le trajet du cœur, celui de son aperçu, reste tracé ; null sinon
  let envoye = null;
  const SE_VOIENT = new Set(['appeler', 'remplacer', 'prioriser', 'rappeler']);
  function montrerEnvoi(c) {
    if (vitesse !== 0 || vue === null || SE_VOIENT.has(c.type) || REGLAGES.has(c.type) || (c.type === 'traiter' && arretDeLaPage)) return;
    // (réunion avec T3-5, 261 f) sa propre case : l'ordre qui court, ou qui partait à cet arrêt du temps, s'efface ; sans lui, rien ne part
    const h = (c.coeur | 0) * CO_LARGEUR; if (c.type === 'deplacerCoeur' && vue.coeurs[h + CO_X] === c.x && vue.coeurs[h + CO_Y] === c.y) { if (arrete !== null || (envoye !== null && envoye.trajet !== null)) envoye = { type: 'arreter', tic: vue.tic, trajet: null, rang: 0, x: 0, y: 0 }; return; }
    const S = vue.trajets, s0 = TJ_APERCU * TJ_LARGEUR, coeur = c.type === 'deplacerCoeur' && S !== undefined && S[s0 + TJ_ETAT] !== 0;
    envoye = coeur ? { type: c.type, tic: vue.tic, trajet: S.slice(s0, s0 + TJ_LARGEUR), rang: c.coeur | 0, x: c.x, y: c.y } : { trajet: null, rang: 0, x: 0, y: 0, ...envoye, type: c.type, tic: vue.tic };
  }
  // rend faux, et rien ne part, si la règle le refuserait
  const soumettre = (c, points = null) => {
    const change = c.type === 'rappeler' || c.type === 'remplacer';   // jugé sans l'ordre qu'il efface
    if (!REGLAGES.has(c.type) && refusee(c, 0, change ? remplacementDe(c.epingle)?.c : null)) return false;
    if (!REGLAGES.has(c.type)) { ordonne = true; pli = null; }
    if (change) oublierRemplacement(c.epingle);
    soumisesAu.set(COMMANDES[c.type] ?? COMMANDES.autre, Math.max(0, ticVu)); partis = [...partis, { c, o: attendre(c, points) }];
    if (prendJeton(c)) { enVol++; if (c.type === 'pousser') rendus++; }
    if (c.type === 'mordre') jusquici = null; else if (c.type === 'deplacerCoeur') arrete = arretDe(c);
    accepter(); montrerEnvoi(c); sortir(c); return true;
  };
  // (261 f) l'ordre du cœur que `c` efface, sa cible étant la case où il est : `vers`, où il allait ; null, elle n'efface rien (commandes.js, deplacerCoeur)
  function arretDe(c) {
    const h = c.coeur * CO_LARGEUR, t = c.coeur * TJ_LARGEUR, T = vue.trajets;
    return T === undefined || T[t + TJ_ETAT] === 0 || vue.coeurs[h + CO_X] !== c.x || vue.coeurs[h + CO_Y] !== c.y ? null : { coeur: c.coeur, x: c.x, y: c.y, vers: { x: T[t + TJ_X], y: T[t + TJ_Y] } };
  }
  // (décision 190 f) le geste d'après est accepté, ou son aperçu s'ouvre : le refus d'avant s'en va. Forme d'avant : il restait 9 s de jeu, et tant que durait la pause,
  // « Trop loin pour couper » au-dessus d'une coupe acceptée. Un ordre noté qui part seul, à une trame, n'est pas un geste : il laisse le refus d'après lui
  const oublierRefus = () => { refus = null; causeDite = false; };
  const accepter = () => { if (!parTrame) oublierRefus(); };
  let parTrame = false;
  const compte = { lectures: 0, ouverturesFlux: 0, appels: 0, remplacements: 0, levees: 0 };
  const jetons = { libres: 0, pris: 0, verrouilles: 0, prochainLibre: -1, attentes: [] };

  const aimant = () => (genre === 'croix' ? 0 : genre === 'souris' ? AIMANT_SOURIS : AIMANT_DOIGT);   // la croix vise sa cellule, sans aimant
  // (décision 157 a) ce que désigne le point `w` (pointVise), mesuré là où c'est dessiné, à l'échelle `echelle`
  const choisir = (v, w, echelle, a) => (j2 ? sansAppelRival(v, choisirTout(v, w, echelle, a), w, echelle, a) : selectionner(v, w.x, w.y, echelle, a, PORTEE_STRUCTURE, w));
  // (T2b-1b) la même, l'épingle d'un Appel d'une rivale comprise là où l'on mange : les puces de la feuille d'Azur et l'appui long l'atteignent encore
  const choisirTout = (v, w, echelle, a) => selectionnerJ2(v, w.x, w.y, echelle, a, echelle, w);
  const cedees = (w, echelle, C) => (j2 ? choisirTout(vue, w, echelle, aimant()).candidats.filter(c => c.genre === 'epingleRivale' && !C.some(q => q.genre === c.genre && q.rang === c.rang)) : []);
  // (J2) en portrait, la feuille du bas tient 344 px, sauf si la page en donne une autre hauteur
  // (lot U1a, U1-1) la feuille de 200 px suit l'échelle de l'écran (270 px à 1400 × 966, comme disposition() de hud.js)
  // (S1-2c1, décision 161 i) la barre est sous la feuille : la page donne alors la distance du bas de l'écran au haut de la feuille
  const hFeuille = () => (typeof hauteurFeuille === 'function' ? hauteurFeuille() : j2 && estPortrait(camera) && hauteurFeuille === HAUTEUR_FEUILLE ? HAUTEUR_FEUILLE_PORTRAIT
    : hauteurFeuille === HAUTEUR_FEUILLE ? Math.round(HAUTEUR_FEUILLE * echelleEcran(camera.largeurEcran, camera.hauteurEcran)) : hauteurFeuille);
  const centreUtile = () => versEcran(camera, camera.cx, camera.cy);
  // Un glisser part du corps à rayon px au plus d'une cellule du joueur, jamais dans les marges de 58 px (§ 6.2).
  function corpsSous(x, y, rayon) {
    // (S1, § 3.2 ; 153 e, D7) à la souris, le glisser gauche ne bouge jamais la vue : il part du corps jusqu'au bord de l'écran
    if (!vue || (genre !== 'souris' && dansMarges(camera, x, y))) return false;
    const w = versMonde(camera, x, y);
    return surCorps(vue, w.x, w.y, rayon / camera.echelle);
  }

  // (S1-2c1) les touches des cases ouvertes que la table du J2 n'a pas déjà (F, T et L y sont), et Retour arrière, qui ôte un jalon
  const touches = { ...(j2 ? TOUCHES_J2 : TOUCHES_J1) };
  for (const nom of cases) { const { code } = caseDe(nom); if (code !== null && !(code in touches)) touches[code] = `ordre:${nom}`; }
  if (cases.some(nom => pointsDe(nom) !== null)) touches.Backspace = 'oterJalon';
  const caseMaj = cases.find(nom => pointsDe(nom)?.maj === true) ?? null;   // l'ordre que Maj + clic commence
  const machine = creerGestes({
    touches, surCorps: corpsSous, emettre: recevoir, centre: centreUtile, videSansVue: true, rayonSouris: AIMANT_DOIGT,
    coupe: j2 ? { droit: () => ouverte('coupe') && pioche === null, armee: () => lame && pioche === null } : null,
  });
  // La machine que la page écoute : la même, qui note au passage le genre de chaque contact posé, et (J2, décision 91 a)
  // l'instant et le point de l'appui d'un doigt ou d'un stylet, pour l'appui long qui ouvre la feuille du corps.
  let appuiLong = null, lectureConsommee = false, lueDuCorps = false;   // lueDuCorps : la lecture en cours est partie du corps
  const contacts = new Set();   // les contacts posés (166 d)
  const gestes = {
    ...machine,
    pointeur(entree) {
      if (entree && entree.phase === 'bas' && typeof entree.genre === 'string') {
        genre = entree.genre;
        majClic = entree.maj === true && genre === 'souris'; if (!majClic) majRoute = false;   // le relâcher de Maj s'est perdu
        if (genre === 'doigt' && clavier) { clavier = false; version++; }                      // la lettre des cases ne se montre jamais au doigt
      }
      // (166 d) l'aimant est celui du pointeur qui survole, dès le premier survol : la bulle dit ce que le clic fera (un doigt posé garde le sien)
      if (entree && entree.phase === 'bouge' && contacts.size === 0 && typeof entree.genre === 'string') { genre = entree.genre; majTenue = entree.maj === true; }
      if (entree && entree.phase === 'bas') contacts.add(entree.id); else if (entree && (entree.phase === 'haut' || entree.phase === 'annule')) contacts.delete(entree.id);
      if (entree && entree.phase === 'bouge' && glisseVide) viserEn(entree.x, entree.y);
      if (entree && entree.phase === 'bas' && j2) appuiLong = entree.genre !== 'souris' && Number.isFinite(entree.t) ? { x: entree.x, y: entree.y, t: entree.t, fait: false } : null;
      noter(entree);
      machine.pointeur(entree);
      if (entree && (entree.phase === 'haut' || entree.phase === 'annule')) appuiLong = null;
    },
    // (S1-1d ; WCAG 2.1.1, 2.1.2) Tab et Entrée rendues au navigateur quand le jeu n'a rien à en faire : Tab va alors aux
    // boutons (feuille, question, aperçu ou pioche ouverts, ou aucune épingle posée), Entrée les presse
    touche(entree) {
      noter(entree);
      if (entree && (entree.code === 'ShiftLeft' || entree.code === 'ShiftRight')) { majTenue = entree.phase === 'bas'; if (!majTenue) relacherMaj(); }
      if (entree && entree.phase === 'bas') {
        // (S1-2c2, 164 h ; WCAG 2.1.4) les raccourcis d'une lettre coupés, elle reste au navigateur ; Maj et une flèche posent alors la croix
        if (!lettres && estCaractere(entree.code)) return false;
        if (!lettres && croix === null && vue !== null && entree.maj === true && entree.code in FLECHES) { poserCroix(); return croix !== null; }
        if (!clavier && entree.code in touches) { clavier = true; version++; }
        // (161 e) la croix posée, les flèches la mènent, répétitions comprises ; sans elle, elles bougent la vue
        if (croix !== null && vue !== null && entree.code in FLECHES) { menerCroix(FLECHES[entree.code], entree.maj === true); return true; }
        if (entree.code === 'Backspace' && jalons.length === 0) return false;   // sans jalon à ôter, la touche reste au navigateur
      }
      const rendue = !!entree && ((entree.code === 'Tab' && !tabAuJeu()) || (entree.code === 'Enter' && !entreeAuJeu()));
      if (rendue && entree.phase === 'bas') return false;
      return machine.touche(entree) === true && !rendue;
    },
  };
  gestes.annuler = t => { contacts.clear(); majRoute = false; glisseVide = false; machine.annuler(t); };   // la fenêtre perd la main : le relâcher de Maj n'arrivera pas
  function noter(entree) { if (entree && Number.isFinite(entree.t)) instant = entree.t; }

  // ---------------------------------------------------------------- (S1-1d) les messages et les épingles au clavier

  // (164 h) la bulle dit déjà la cause du dernier refus, là où l'on vise : la ligne du haut ne la redit pas à l'œil (hud.js, refusMuet)
  let causeDite = false;
  function dire(cle, plus = null) { message = { cle, t: instant, ...plus }; refus = null; causeDite = false; version++; }
  // ce que dit une cible d'Appel nulle au point de l'écran : un mur, ou hors du lieu
  function direSansCible(sx, sy) { const [cx, cy] = mondeEntier(sx, sy); dire(proprioSous(cx, cy) === PROPRIO_MUR ? 'mur' : 'dehors'); }
  function rangEpinglePosee(numero) {
    if (vue !== null && numero !== 0) for (let r = 0; r < EP_LIGNES; r++) if (vue.epingles[r * EP_LARGEUR + EP_NUMERO] === numero) return r;
    return -1;
  }
  // l'épingle posée qui suit celle de numéro `n` (sens 1) ou la précède (−1), dans l'ordre des numéros, en boucle ; 0 : aucune
  function epingleVoisine(n, sens) {
    let premiere = 0, suivante = 0;
    for (let r = 0; r < EP_LIGNES; r++) {
      const q = vue.epingles[r * EP_LARGEUR + EP_NUMERO];
      if (q === VIDE) continue;
      if (premiere === 0 || (q - premiere) * sens < 0) premiere = q;
      if (n !== 0 && (q - n) * sens > 0 && (suivante === 0 || (q - suivante) * sens < 0)) suivante = q;
    }
    return suivante !== 0 ? suivante : premiere;
  }
  function tabAuJeu() { return lettres && vue !== null && feuille === null && question === null && loupe === null && fantome === null && pioche === null && epingleVoisine(0, 1) !== 0; }
  function entreeAuJeu() { return fantome !== null || (vue !== null && pioche === null && (croix !== null || arme !== null || lame)) || (vue !== null && feuille === null && question === null && loupe === null && pioche === null && epingleVisee() !== 0); }
  // l'épingle que visent F, Suppr et Entrée : celle de la feuille ouverte, sinon (161 e) celle de la croix, sinon la survolée, sinon la
  // choisie ; 0 : aucune
  function epingleVisee() {
    if (feuille !== null && feuille.genre === 'epingle') return feuille.numero;
    const n = croix === null || vue === null ? 0 : aLaCroix(epingleSous);
    if (n !== 0) return n;
    const m = vue !== null && survole !== null ? epingleSous(survole.x, survole.y) : 0;
    return m !== 0 ? m : croix === null && rangEpinglePosee(epingleChoisie) >= 0 ? epingleChoisie : 0;
  }
  function epingleSous(sx, sy) {
    const w = pointVise(camera, sx, sy), c = selectionner(vue, w.x, w.y, camera.echelle, AIMANT_SOURIS, PORTEE_STRUCTURE, w).candidats[0];
    return c !== undefined && c.genre === 'epingle' ? c.numero : 0;
  }
  function parcourir(sens) {
    const n = vue === null ? 0 : epingleVoisine(rangEpinglePosee(epingleChoisie) >= 0 ? epingleChoisie : 0, sens);
    if (n === 0) return;
    epingleChoisie = n; survole = null;
    const b = rangEpinglePosee(n) * EP_LARGEUR;
    viser(camera, { cx: vue.epingles[b + EP_X] + 0.5, cy: vue.epingles[b + EP_Y] + 0.5 });
    if (croix !== null) { croix = { x: vue.epingles[b + EP_X], y: vue.epingles[b + EP_Y] }; croixLit(); }   // (161 e) Tab y mène la croix
  }
  // (décision 155 d) le refus que la commande aurait, dit tout de suite, sans rien soumettre ni lancer
  function refuserIci(commande, raison, detail = 0) { refus = { commande, raison, detail, tic: vue.tic }; message = null; causeDite = false; version++; return false; }
  // (163 e ; 160 a, contre-s1-2c1.md m1) les Appels que la trame ne montre pas encore en épingle : avec eux, un Appel posé n'est plus seul
  const autresAppels = () => appelsEnRoute(vue, attendus) + appelsDus.length;
  function mettreDabord(numero) {
    if (!dabordOuvert) return false;
    if (numero === 0) { dire('sansEpingle'); return false; }
    const non = refusDabord(vue, numero, autresAppels());   // (163 e) un seul Appel : l'ordre ne changerait rien, l'écran le dit
    if (non !== 0) return refuserIci(COMMANDES.prioriser, non === JAMAIS ? RAISONS.epingleInconnue : non);
    prioriser(numero);
    if (feuille !== null && feuille.genre === 'epingle') feuille = null;
    return true;
  }
  // (contre-s1-2c1.md, D1 ; docs/v2/s1/SPEC.md § 2.2) Une épingle au plus passe d'abord : la commande le lui donne, et le lui ôte si elle l'a
  // déjà, ce que la bulle annonce (ordres.js, viserDabord) et que l'écran confirme. Promis à un Appel en route, « d'abord » se reprend par le
  // dernier ordre donné : l'épingle qui l'a encore le garde alors, sans commande, qui le lui ôterait.
  const porteuse = () => (porteuseDue >= 0 ? porteuseDue : epinglePremiere(vue));
  function dabordPromis() {
    if (dabordDu !== null) return true;
    for (let k = 0; k < appelsDus.length; k++) if (appelsDus[k].dabord === true) return true;
    return false;
  }
  const premiereAnnoncee = () => (dabordPromis() ? 0 : porteuse());
  function oublierDabord() {
    dabordDu = null;
    if (dabordPromis()) appelsDus = appelsDus.map(a => (a.dabord === true ? { ...a, dabord: false } : a));
  }
  // (164 h) l'épingle `numero` devient Tenir à sa place : la même place, un numéro neuf (docs/v2/s1/SPEC.md § 2.6) ; celle qui passait d'abord
  // le donne à la nouvelle ; sur son corps, une épingle Tenir n'attire pas, elle n'a rien à faire passer d'abord : l'écran dit que c'est fini
  function changerEnTenir(numero, x, y) {
    const tenir = { type: 'remplacer', epingle: numero, x, y, ordre: 'tenir' }; if (refusee(tenir, 0, remplacementDe(numero)?.c)) return;
    oublierRemplacement(numero); const garde = premiereAnnoncee() === numero;
    soumettre(tenir); compte.remplacements++;
    if (garde) { if (tenirAttire(vue, x, y)) devoirDabord(x, y); else dire('dabordOte'); }
  }
  function devoirDabord(x, y) { oublierDabord(); dabordDu = { x, y, tic: vue.tic }; }
  function prioriser(numero) {
    const promis = dabordPromis(), sienne = porteuse() === numero;
    oublierDabord();
    if (promis && sienne) return;
    soumettre({ type: 'prioriser', epingle: numero }); porteuseDue = sienne ? 0 : numero;
    if (sienne) dire('dabordOte');
  }
  function leverVisee() {
    const n = epingleVisee();
    if (n === 0) { dire('sansEpingle'); return; }
    if (feuille !== null && feuille.genre === 'epingle') { bouton('lever'); return; }
    soumettre({ type: 'rappeler', epingle: n }); compte.levees++; epingleChoisie = 0;
  }
  function valider(maj) {
    // (166 c) un ordre armé et la croix posée : Entrée est à la croix, l'aperçu ouvert se ferme comme sous tout ordre donné (155 b)
    if (croix !== null && (arme !== null || lame) && pioche === null) { if (fantome !== null) annuler(); entreeCroix(maj); return; }
    if (fantome !== null) { bouton(tropLoin(vue, fantome) ? 'appelJusquici' : 'confirmer'); return; }   // (164 b) Entrée suit le premier bouton de l'aperçu
    // (S1-2c3 ; S1-18, WCAG 2.1.1) la croix sur ton cœur, sa feuille ouverte : Entrée y choisit [Déplacer le cœur], son seul bouton ; [Cœur] n'a pas de
    // touche (161 e : C est la croix), et le clavier ne pouvait pas donner cet ordre. Forme d'avant : la même feuille rouverte
    if (croix !== null && feuille !== null && feuille.genre === 'coeur' && feuille.x === croix.x && feuille.y === croix.y && !attenteCible() && bouton('deplacerCoeur')) return;
    if (croix !== null) { entreeCroix(maj); return; }
    const n = epingleVisee(), r = rangEpinglePosee(n);
    // (161 e) un ordre armé, sans croix : à l'épingle choisie ou survolée ; sinon l'écran dit comment viser
    if (arme !== null || lame) {
      // (190 h) rien de visé, des jalons posés : Entrée fait comme la touche de la Route, qui l'envoie ; forme d'avant : « Rien n'est visé »
      if (r < 0 && jalons.length > 0 && pointsDe(arme)?.envoi) { envoyer(); return; }
      if (r < 0 || lame) { dire('croixDabord'); return; }
      const ex = vue.epingles[r * EP_LARGEUR + EP_X], ey = vue.epingles[r * EP_LARGEUR + EP_Y], p = placerGoutte(camera, ex, ey, versEcran(camera, ex + 0.5, ey + 0.5));   // (260 a, 4) là où elle est dessinée
      donner(p.x, p.y); return;
    }
    if (r < 0) return;
    const b = r * EP_LARGEUR, c = { genre: 'epingle', numero: n, rang: r, x: vue.epingles[b + EP_X], y: vue.epingles[b + EP_Y] };
    ouvrirFeuille(c, [c]);
  }

  // (153 d) Une Morsure demandée : son aperçu avec un jeton libre ; sans jeton, la question « Remplacer quelle épingle ? » ;
  // sans épingle à lever, la cause en mots. L'épingle choisie est levée, et l'aperçu s'ouvre au tic où un jeton est libre.
  // (S1-2c3, décision 172 b, 1) `ici` : l'Appel que le même glisser pouvait demander, l'autre bouton de son aperçu ; il la suit jusque-là
  function demanderMorsure(c, ici = null) {
    if (libres() > 0) { lancer(c, ici); return; }
    const due = { cible: c.cible, x: c.x, y: c.y, ...(surSonCoeur(vue, c.cible, c.x, c.y) ? { coeur: true } : null), ...(ici === null ? null : { ici }) };   // (212 a) elle partira où il sera
    if (aRevenir() > 0) { feuille = null; message = null; accepter(); morsureDue = { ...due, tic: vue.tic }; return; }   // (157 h) après [Lever], son jeton la sert
    if (epingleVoisine(0, 1) === 0) { dire('sansMorsure'); return; }
    feuille = null; poserQuestion({ type: 'mordre', ...due });
  }
  function repondre(numero, q) {
    if (q.type === 'mordre') {
      soumettre({ type: 'rappeler', epingle: numero }); compte.levees++;
      const { type, ...due } = q;
      morsureDue = { ...due, tic: vue.tic, leve: partis.at(-1) }; message = null;
      return;
    }
    // (161 c) `remplacer` ne pose ni Route ni Relier : l'épingle choisie se lève, et l'ordre part avec le jeton qu'elle rend
    if (q.jalons !== undefined) { soumettre({ type: 'rappeler', epingle: numero }); compte.levees++; appelsDus = [...appelsDus, { ...q, tic: vue.tic, leve: partis.at(-1) }]; message = null; return; }
    if (!soumettre(remplacement(numero, auCoeur(q)))) return; compte.remplacements++;
    if (q.dabord) devoirDabord(q.x, q.y);
  }
  // (161 g) la question se referme seule : dès qu'un jeton est libre, l'ordre part, et l'écran le dit ; une Morsure ouvre son aperçu, comme
  // après une épingle levée (rendreMorsure), et attend qu'aucune feuille ne soit ouverte
  function servirQuestion(v) {
    if (question === null || pioche !== null || appelsDus.length > 0 || libres() <= 0) return;
    const q = question;
    if (q.type === 'mordre') {
      if (feuille !== null || loupe !== null || fantome !== null) return;
      const { type, ...due } = q;
      question = null; morsureDue = { ...due, tic: v.tic - 1 }; rendreMorsure(v);
      if (fantome !== null) dire('morsureServie');
      return;
    }
    question = null; poster(q); dire('ordreServi');
  }
  // (contre-s1-2c1.md, D2 ; 161, critère 1 : « aucun état ne perd un ordre sans un mot ») Ce que l'écran ouvre par-dessus la question (la
  // pioche, Azur à merci, l'addition, l'objectif) la garde, un glisser aussi ; elle revient dès que rien ne la couvre, et l'ordre part s'il a
  // un jeton. L'ordre neuf qui demande lui aussi une épingle prend sa place : la question se repose pour lui.
  function garderQuestion() { if (question !== null) { questionGardee = question; question = null; } }
  // (164 h) l'ordre neuf prend la place d'une question recouverte : l'écran dit que le précédent n'aura pas lieu, quel qu'il soit
  function poserQuestion(c) { if (questionGardee !== null) dire(pointsDe(questionGardee.ordre)?.mots.range ?? 'questionRemplacee'); questionGardee = null; question = c;
    // (S1-2c2, vu aux captures) la cible demandée reste visible : la question la couvrait, et on ne savait plus où irait l'ordre
    if (Number.isFinite(c.x) && Number.isFinite(c.y)) garderAuDessus(camera, c.x + 0.5, c.y + 0.5, hFeuille());
  }
  function rendreQuestion() {
    if (questionGardee === null || vue === null || pioche !== null || feuille !== null || loupe !== null || fantome !== null || ruban !== null || question !== null
      || lame || arme !== null || morsureDue !== null) return;
    question = questionGardee; questionGardee = null; version++; servirQuestion(vue);
  }
  // (contre-s1-1d.md, m4) elle n'attend ni une feuille refermée, ni un jeton qui ne vient pas : autre chose d'ouvert, ou
  // ATTENTE_MORSURE tics passés, elle s'abandonne et le dit ; le tic recule (une partie neuve), elle s'oublie
  // (211-4) Celle que [Remplacer] déplace (`droit`) est déjà décidée : elle part seule, quoi qu'on ait ouvert ; la place ne la porte plus : son aperçu, comme les autres
  function rendreMorsure(v) {
    if (morsureDue === null || v.tic === morsureDue.tic) return;
    if (v.tic < morsureDue.tic) { morsureDue = null; return; }
    const ici = morsureDue.droit === true && libres() > 0 ? contactPres(v, morsureDue) : null;
    if (ici !== null) { const { cible } = morsureDue; morsureDue = null; message = null; soumettre({ type: 'mordre', cible, ...ici }); return; }
    if (pioche || fantome || question || feuille) { morsureDue = null; dire('morsureQuittee'); return; }
    if (v.tic - morsureDue.tic > ATTENTE_MORSURE) { morsureDue = null; dire('sansMorsure'); return; }
    if (loupe || libres() <= 0) return;
    const d = morsureDue, W = v.W, h = d.coeur === true ? coeurVu(v, d.cible) : null, meilleure = h !== null ? h.y * W + h.x : cellulePres(v, d); morsureDue = null; message = null;
    if (meilleure < 0) { dire('cibleMorsure'); return; }
    lancer({ type: 'mordre', cible: d.cible, x: meilleure % W, y: (meilleure - (meilleure % W)) / W }, d.ici);
  }

  // (153 e) Le mot « Azur » de la toile, ou l'intérieur de son anneau, sous le point (sx, sy)
  function surAzur(sx, sy, anneau) {
    const a = azurToile;
    if (a === null || genre === 'croix') return false;   // (161 e) la croix vise la cellule où elle est dessinée, pas un mot posé dessus
    const E = a.etiquette, jeu = 4;
    if (!E.cachee && Math.abs(sx - E.x) <= E.l / 2 + jeu && Math.abs(sy - E.y) <= E.h / 2 + jeu) return true;
    return anneau && Math.hypot(sx - a.x, sy - a.y) <= a.r;
  }
  // Un glisser du corps relâché en (sx, sy) : la Morsure qu'il demande, ou null (un Appel). Sur une cellule d'une rivale, elle.
  // (décision 163 a) À côté d'elle, là où sa peau est dessinée, sa cellule la plus proche (visee.js) ; forme d'avant (155 g) : dans le
  // seul cercle « Azur ». (Décisions 165 a, 170 a) Seule une épingle à toi passe devant : le glisser vise ce qui est dessous.
  function morsureSous(sx, sy) {
    if (!vue || !ouverte('morsure')) return null;
    const [cx, cy] = mondeEntier(sx, sy), p = proprioSous(cx, cy), w = pointVise(camera, sx, sy);
    if (etrangere(p) && !resteSousBut(vue, w, camera.echelle, aimant())) return { type: 'mordre', cible: p, x: cx, y: cy, ...coeurSous(vue, w, camera.echelle, aimant(), p) };   // (T2b-1b) un reste gris sur un flocon n'en est pas une
    const r = rivaleSous(sx, sy, w, choisir(vue, w, camera.echelle, aimant()).candidats, rivaleGlissee);
    return r === null ? null : { type: 'mordre', cible: r.org, x: r.x, y: r.y };
  }
  // (décision 163 a) la rivale que vise le point (sx, sy), `w` au monde : lue par le glisser, son ruban, le toucher, et (161 b) l'ordre armé et sa bulle, viserOrdre (visee.js)
  const dansAnneau = (sx, sy) => azurToile !== null && !azurToile.repere && Math.hypot(sx - azurToile.x, sy - azurToile.y) <= azurToile.r;
  const rivaleSous = (sx, sy, w, candidats, viser = rivaleVisee) => (j2 ? viser(vue, w, camera.echelle, aimant(), candidats, dansAnneau(sx, sy)) : null);
  // sa feuille en tête, ce qui est sous le doigt avec elle dans les puces (une de ses structures, la tienne), et l'endroit touché
  function ouvrirRivale(r, w, echelle, candidats) {
    ouvrirFeuille(r, [r, ...cedees(w, echelle, candidats), ...candidats.filter(c => c.genre !== 'rivale')].slice(0, PUCES)); garderSol(w, echelle); dernierToucher = null;
  }
  // (décision 220) le toucher sur son cœur : sa feuille, tes épingles posées sur lui en puces ; sur la tête de l'une d'elles, la sienne. Ni l'un ni l'autre n'attend la loupe
  function coeurDessous(sx, sy, w, echelle, candidats) {
    const c = j2 ? coeurTouche(vue, w, echelle, aimant(), candidats) : null;
    if (c === null) return null;
    if (c.genre === 'epingle') return effet(() => ouvrirSous(sx, sy, w, { candidats: [c, ...candidats.filter(q => q !== c)] }, undefined, true));
    const dessus = selectionner(vue, c.x + 0.5, c.y + 0.5, echelle, 0).candidats.filter(q => q.genre === 'epingle' && q.x === c.x && q.y === c.y);
    return effet(() => ouvrirRivale(c, w, echelle, [...dessus, ...candidats.filter(q => !dessus.some(e => e.numero === q.numero && q.genre === 'epingle'))]));
  }
  // (décision 164 a) un toucher à la fois sur un flocon libre et sur la peau d'une rivale ne pose rien : sa feuille, [Appel au flocon] d'abord. Vrai
  // s'il l'a ouverte (visee.js, rivaleDouteuse ; `anneau` : le doigt est dans l'anneau de son cœur)
  function toucherDouteux(w, echelle, candidats, anneau) {
    const d = douteuse(w, echelle, candidats, anneau);
    if (d === null) return false;
    ouvrirDouteuse(d, w, echelle, candidats);
    return true;
  }
  const douteuse = (w, echelle, candidats, anneau) => (j2 ? rivaleDouteuse(vue, w, echelle, aimant(), candidats, anneau) : null);
  function ouvrirDouteuse(d, w, echelle, candidats) { ouvrirRivale(d.rivale, w, echelle, candidats); solTouche = solDouteux(vue, w, d, cibleAppel(vue, w.x, w.y, echelle, aimant(), w)); poserSol(); }
  // (décision 163 c) l'étiquette de la carte sous le doigt et ce qu'elle nomme : `{ e, c }` (c : le candidat de sa feuille, ou null), ou
  // null. Une épingle ou un cœur sous le doigt même est dessiné par-dessus : il répond, et le mot se tait.
  function nommee(sx, sy, w) {
    const h = j2 && genre !== 'croix' && surLosange(w) ? coeurAzur(vue) : -1; if (h >= 0) return { e: SIGNE_DU_COEUR, c: { genre: 'rivale', org: vue.proprio[h], x: h % vue.W, y: (h - (h % vue.W)) / vue.W } };   // (260 a, 4) sur le signe de son cœur, c'est lui, avant toute épingle et toute annonce
    const e = genre === 'croix' ? null : etiquetteSous(sceneToile, motsToile, sx, sy);   // (161 e) la croix, elle, vise sa cellule
    if (e === null || carteDessous(vue, e, w)) return null;
    const la = choisir(vue, w, camera.echelle, 0).candidats[0];
    return la !== undefined && (la.genre === 'epingle' || la.genre === 'epingleRivale' || la.genre === 'coeur') ? null : { e, c: sujetDe(vue, e, camera) };
  }
  // Le toucher sur une étiquette : la feuille de ce qu'elle nomme (`fermee` : l'épingle dont la feuille se ferme, qui ne se rouvre pas). Vrai s'il a
  // répondu. (S1-2c3, décision 172 b, 2) Un mot qui n'ouvre rien (« Rompu ici », « il reste un trou ») n'avale pas un ordre : le toucher va à ce qui
  // est dessous. Forme d'avant (163 c) : « jamais un Appel sous un mot », la carte de lecture du lieu, tenue jusqu'au geste suivant
  function toucherEtiquette(sx, sy, w, fermee = VIDE) {
    const m = nommee(sx, sy, w), c = m === null ? null : m.c;
    if (c === null) return false;
    if (m.e === SIGNE_DU_COEUR) { coeurDessous(sx, sy, w, camera.echelle, choisir(vue, w, camera.echelle, aimant()).candidats).faire(); return true; }
    if (c.genre !== 'epingle' || c.numero !== fermee) ouvrirFeuille(c, [c]);
    return true;
  }
  function choisirAzur() {
    const i = azurToile.repere ? -1 : celluleAzur(vue);
    if (i < 0) { dire('azurCachee'); return; }
    const c = { genre: 'rivale', org: vue.proprio[i], x: i % vue.W, y: (i - (i % vue.W)) / vue.W };
    ouvrirFeuille(c, [c]); poserSol();
  }

  // ---------------------------------------------------------------- les états

  function fermerHaut() {
    if (!j2) return fermerHautJ1();
    // (décision 92 d) la pioche : Échap (ou [Fermer]) referme la carte ouverte en grand ; rien d'autre ne se ferme d'elle
    if (pioche) { if (!pioche.grande) return false; pioche.grande = false; return true; }
    if (loupe) loupe = null;
    else if (question) quitterQuestion();
    else if (fantome) annuler();
    else if (lame && boutTrait !== null) boutTrait = null;   // (161 e) le premier bout du trait, posé au clavier
    else if (lame) lame = false;
    else if (feuille) feuille = null;
    else if (arme !== null) desarmer();
    else if (croix !== null) croix = null;
    else if (lecture) lecture = null;
    else if (morsureDue) { reprendre(morsureDue.leve); morsureDue = null; message = null; }   // l'épingle levée pour elle reste, si le tic ne l'a pas encore levée
    else return false;
    return true;
  }
  function fermerHautJ1() {
    if (loupe) loupe = null;
    else if (question) question = null;
    else if (feuille) feuille = null;
    else if (croix !== null) croix = null;
    else if (lecture) lecture = null;
    else return false;
    return true;
  }
  const ouvert = () => loupe !== null || question !== null || feuille !== null || (j2 && (fantome !== null || lame));
  // (décision 155 b) un ordre donné par-dessus ferme tout ce qui est ouvert, sauf la pioche ; la feuille gardée sous Pouls aussi ; la
  // question, elle, est gardée : un glisser perdu la rend (contre-s1-2c1.md, D2)
  function fermerTout() {
    if (fantome) annuler();
    garderQuestion(); loupe = null; feuille = null; feuilleGardee = null; lame = false;
  }
  // (décision 155 b) Ce que viserait un toucher au point de l'écran s'il n'y avait rien d'ouvert : la cible de son Appel, et
  // `nette` si c'est un flocon montré où il reste à manger ; null s'il n'appellerait rien (une forme, Azur, le corps, un mur). (254 b 2) forme d'avant : une tache floue et un flocon vide aussi, et un bras partait où le
  // joueur n'avait voulu que fermer
  const montre = c => { const g = c.typeAppel === 'gisement' ? gisementDe(vue, c.y * vue.W + c.x) : -1; return g >= 0 && vue.gisements[g * GI_LARGEUR + GI_RESTE] > 0; };
  function viseeSous(sx, sy) {
    const w = pointVise(camera, sx, sy), sel = choisir(vue, w, camera.echelle, aimant()), x = Math.floor(w.x), y = Math.floor(w.y);
    if (!(x >= 0 && y >= 0 && x < vue.W && y < vue.H) || (j2 && surAzur(sx, sy, azurToile !== null && azurToile.repere)) || rivaleSous(sx, sy, w, sel.candidats) !== null) return null;
    const formes = sansRivale(sel);
    if (formes.candidats.length > 0 && !(j2 && appelSurCorps(formes))) return null;
    const i = y * vue.W + x, p = vue.proprio[i];
    if (p === PROPRIO_MUR) return null;
    if (p === JOUEUR) { const f = gisementDe(vue, i) >= 0 ? { x, y, typeAppel: 'gisement' } : floconDessine(vue, w.x, w.y, w); return f === null || !montre(f) ? null : { cible: f, nette: true }; }
    const cible = cibleAppel(vue, w.x, w.y, camera.echelle, aimant(), w);
    if (cible !== null && !montre(cible) && formes.candidats.length === 0 && brasPres(w) >= 0) return null;   // (257) tout contre un bras, le toucher suivant ouvrira sa feuille
    return cible === null ? null : { cible, nette: montre(cible) };
  }
  // (260 a, 3) un toucher a fermé ce qui était ouvert, et rien d'autre : `mot`, s'il appellerait la fois d'après ; sur Azur, ton corps ou une épingle, ce qu'il a fermé ; hors de la carte ou sur un mur, ce que dit le même toucher au repos
  function direFermeture(sx, sy, mot, appelle = viseeSous(sx, sy) !== null) {
    const [x, y] = mondeEntier(sx, sy);
    if (appelle) dire(mot); else if (x < 0 || y < 0 || x >= vue.W || y >= vue.H || proprioSous(x, y) === PROPRIO_MUR) direSansCible(sx, sy); else dire(`${mot}Ici`);
  }
  // Le toucher qui ferme un état : l'Appel s'il vise un flocon montré ; sinon `mot` s'il visait le sol. (décisions 157 b, 254 b 2)
  // Sur une autre épingle que celle de la feuille fermée (`numero`), sa feuille s'ouvre : un toucher, un effet
  function appelerEnFermant(sx, sy, mot, numero = VIDE) {
    const w = pointVise(camera, sx, sy), candidats = choisir(vue, w, camera.echelle, aimant()).candidats, c = candidats[0];
    if (toucherEtiquette(sx, sy, w, numero)) { if (feuille === null) direFermeture(sx, sy, mot, false); return; }
    if (c !== undefined && c.genre === 'epingle') { if (c.numero !== numero) (lireDispute(sx, sy, w, { candidats }, null) ?? effet(() => ouvrirFeuille(c, [c]))).faire(); else direFermeture(sx, sy, mot, false); return; }   // (260 e) le sol à côté d'une autre : la loupe, comme au repos
    const due = attendueSous(w); if (due !== null) { ouvrirAttendue(due); garderSol(w, camera.echelle); return; }   // (T2b-11)
    if (toucherDouteux(w, camera.echelle, candidats, dansAnneau(sx, sy))) return;   // (164 a)
    const v = viseeSous(sx, sy);
    if (v !== null && v.nette) appelTouche(v.cible); else direFermeture(sx, sy, mot, v !== null);
  }
  // (J2) le fantôme en attente est annulé : la commande n'est pas soumise ; sa feuille se ferme avec lui
  function annuler() { fantome = null; feuille = null; annulerFantome(); }
  // (J2) le premier toucher d'un acte à fantôme : la pause, la commande en attente de [Confirmer] ; `ici` : l'Appel de son [Appel ici] (172 b, 1)
  function lancer(commande, ici = null, autre = null) { oublierRefus(); fantome = commande; appelOffert = ici === null ? null : { acte: commande, cible: ici }; coupeOfferte = autre === null ? null : { acte: commande, autre, sansAppel: prendJeton(commande) && libres() <= 0 }; lancerFantome(commande);
    // (182 c) au paysage, la bande de l'aperçu se pose sur la feuille : la vue monte d'autant, sinon elle couvre l'épingle et le bout du chemin
    if (commande.type === 'pousser' && feuille !== null && !estPortrait(camera)) garderAuDessus(camera, feuille.x + 0.5, feuille.y + 0.5, hFeuille() + HAUTEUR_BANDE);
  }
  const offreCoupe = () => (fantome !== null && coupeOfferte !== null && coupeOfferte.acte === fantome ? coupeOfferte : null);
  // (257 b) les Appels qui renverraient le bras que l'aperçu en attente rétracte (retrait.js), sans ceux que tu lèves déjà ; la même liste tant que rien ne change
  let renvoientDe = null, renvoientLus = [];
  function quiRenvoient() {
    if (vue === null || fantome === null || fantome.type !== 'rendre') return SANS_APPEL_A_LEVER;
    const l = lireRetrait(vue, fantome).appels; if (l !== renvoientDe || renvoientLus.some(a => enLevee(a.numero))) { renvoientDe = l; renvoientLus = l.filter(a => !enLevee(a.numero)); }
    return renvoientLus;
  }
  const offertIci = () => (fantome !== null && appelOffert !== null && appelOffert.acte === fantome ? appelOffert.cible : null);

  function ouvrirFeuille(c, puces) {
    solTouche = null; doigtSol = null;
    feuille = { genre: c.genre, ...identite(c), rang: c.rang, x: c.x, y: c.y, puces: puces.map(puceDe) };
    doigt = null; poserPart();
    garderAuDessus(camera, c.x + 0.5, c.y + 0.5, hFeuille());
  }
  // (T3-2) La cellule touchée de la forme ouverte, `feuille.part` (branche.js, partTouchee) : [Rétracter] part avec elle. `doigt` : le point du monde touché, gardé d'une puce à l'autre ; null, la forme s'est
  // ouverte par son nom : sa puce
  function poserPart() {
    if (feuille === null || feuille.genre !== 'structure' || !j2 || !ouverte('rendre')) return;
    const r = ligneStructure(vue, feuille.numero, feuille.t);
    feuille.part = r < 0 ? null : partTouchee(vue, r, doigt === null ? feuille.x + 0.5 : doigt.x, doigt === null ? feuille.y + 0.5 : doigt.y);
  }

  // (lot V1, décision 148 b) la cellule révélée la plus basse de l'organisme `org` (champs 3 et 6), gardée au-dessus de la
  // feuille du bas (garderAuDessus) ; rien sans cellule révélée
  function garderRivaleAuDessus(v, org) {
    const Q = v.proprio, R = v.revele, W = v.W;
    let bas = -1;
    for (let i = v.N - 1; i >= 0; i--) if (Q[i] === org && R[i] !== 0) { bas = i; break; }
    if (bas < 0) return;
    const x = bas % W, y = (bas - x) / W;
    garderAuDessus(camera, x + 0.5, y + 0.5, hFeuille());
  }

  function libres() { return vue ? jetonsVus(vue, jetons).libres - enVol : 0; }
  // (160 a) le refus qu'une offre lit dans la trame, au compte de l'écran : le dernier jeton libre vient peut-être de partir
  const auCompte = (raison, c) => (raison === 0 && prendJeton(c) && libres() <= 0 ? RAISONS.aucunJeton : raison);
  // (décision 157 h, défaut N2 du second joueur neuf de S1-1) les jetons qui reviennent d'eux-mêmes et que rien n'attend : une épingle
  // levée que la trame montre encore, un verrou sans cible d'un pouls au plus, (160 a) une Poussée qui part ; moins les Appels notés
  // et la Morsure due
  function aRevenir() {
    if (!vue) return 0;
    const J = vue.jetons;
    let n = rendus + leveesDues.length - appelsDus.length - (morsureDue !== null ? 1 : 0);
    for (let j = 0; j < JE_LIGNES; j++) { const b = JE_PREMIER + j * JE_LARGEUR, fin = J[b + JE_FIN]; if (fin >= 0 && fin - vue.tic <= 60 && J[b + JE_X] < 0) n++; }
    for (const a of attendus) if (a.genre === 'lever') n++;
    return n;
  }
  // l'épingle `numero` est-elle déjà levée, à un tic que la trame ne montre pas encore ?
  function enLevee(numero) {
    const b = rangEpinglePosee(numero) * EP_LARGEUR;
    return b >= 0 && attendus.some(a => a.genre === 'lever' && a.x === vue.epingles[b + EP_X] && a.y === vue.epingles[b + EP_Y]);
  }
  // ou un ordre parti à ce tic prend-il sa place ? Une question ne la propose plus
  function enPartance(numero) {
    return enLevee(numero) || attendus.some(a => a.remplace === numero);
  }
  // la question a-t-elle une épingle à proposer ? Toutes peuvent avoir déjà un ordre parti à ce tic ; sans épingle posée, elle se pose comme avant
  function appelsQuiRestent() {
    let posees = 0, reste = 0;
    for (let r = 0; r < EP_LIGNES; r++) { const n = vue.epingles[r * EP_LARGEUR + EP_NUMERO]; if (n !== VIDE) { posees++; if (!enPartance(n)) reste++; } }
    return posees === 0 || reste > 0;
  }
  // les Appels notés partent dans l'ordre où ils ont été donnés, dès qu'un jeton est libre ; ATTENTE_JETON tics passés, ils
  // s'abandonnent et l'écran le dit ; le tic recule (une partie neuve), ils s'oublient
  function rendreAppels(v) {
    if (appelsDus.length === 0) return;
    if (v.tic < appelsDus[0].tic) { appelsDus = AUCUN_ATTENDU; return; }
    while (appelsDus.length > 0 && v.tic > appelsDus[0].tic) {
      const { tic, ...c } = appelsDus[0];
      if (libres() > 0) poster(c);
      else if (v.tic - tic > ATTENTE_JETON) dire('appelAbandonne');
      else return;
      appelsDus = appelsDus.length > 1 ? appelsDus.slice(1) : AUCUN_ATTENDU;
    }
  }

  // Un Appel vers la cible : appeler, ou la question s'il ne reste aucun jeton libre (rien n'est remplacé en silence).
  // (sprint S1, lot S1-1b, § 2.6) avec `tenir`, l'Appel porte l'ordre « tenir » ; la question le garde.
  function appel(cible, tenir = false) {
    if (!cible) return;
    const c = { x: cible.x, y: cible.y, typeAppel: cible.typeAppel };
    if (tenir) c.ordre = 'tenir';
    if (cible.coeur === true) c.coeur = true;
    deposer(c);
  }
  // (S1-2c1) L'Appel noté `c` ({ x, y, typeAppel }, avec `ordre` : 'tenir', ou celui d'une ligne à `points` et ses `jalons` ; `dabord` : son épingle passera
  // d'abord) part s'il y a un jeton ; sinon il attend celui qui revient, ou l'écran demande quelle épingle remplacer
  // (211 a) ce qu'il devient : 'part', 'note', ou null, la question ; le clic et son aperçu lisent la même réponse
  const sortAppel = () => (libres() > 0 && appelsDus.length === 0 ? 'part' : aRevenir() > 0 ? 'note' : null);
  // (211-4) `remplace` : l'épingle dont [Remplacer] a rearmé l'ordre ; elle s'en va avec lui, ou lui rend son Appel (repondre), sans question
  function deposer({ remplace = 0, ...c }) {
    const sort = sortAppel();
    if (sort !== 'part' && refusee(commandeAppel(auCoeur(c)), RAISONS.aucunJeton)) return;   // (254 b 4) ni question ni attente pour un Appel que la règle refuserait
    if (rangEpinglePosee(remplace) >= 0) { if (sort !== 'part') { repondre(remplace, c); return; } if (!poster(c)) return; const p = partis.at(-1); soumettre({ type: 'rappeler', epingle: remplace }); compte.levees++; p.leve = partis.at(-1); return; }
    if (sort === 'part') poster(c);
    else if (sort === 'note') { if (c.dabord) oublierDabord(); appelsDus = [...appelsDus, { ...c, tic: vue.tic }]; message = null; accepter(); }
    else if (appelsQuiRestent()) poserQuestion(c); else dire('sansJeton');
  }
  // (249 b) Un Relier par `chemin` sans Appel libre, ni aucun qui revient : { rang, numero, mordent: 0 }, l'Appel qu'il reprend à la part qu'il recoud (recoudre.js) ; { mordent } seul, toutes tes épingles
  // sont des Morsures ; null, l'ordre ordinaire, la question comprise. Un ordre parti à ce tic, que la trame ne montre pas encore, en a peut-être pris un : la question aussi. Relu à chaque tic, le même
  // objet tant que la réponse ne change pas
  let priseLue = null, priseTic = -1, priseChemin = null;
  function prise(chemin) {
    if (sortAppel() !== null || enVol > 0 || attendus.some(a => a.remplace !== undefined)) return null;
    if (vue.tic === priseTic && chemin === priseChemin) return priseLue;
    const mordent = appelsQuiMordent(vue), a = mordent > 0 ? null : appelQuiRecoud(vue, chemin), q = mordent > 0 ? { rang: 0, numero: 0, mordent } : a === null ? null : { ...a, mordent: 0 };
    if (q === null || priseLue === null || q.numero !== priseLue.numero || q.rang !== priseLue.rang || q.mordent !== priseLue.mordent) priseLue = q;
    priseTic = vue.tic; priseChemin = chemin; return priseLue;
  }
  // la réponse `r` (ordres.js) d'un Relier accepté (la ligne de sa case dit `reprend`), avec elle : son mot, ou son refus ; toute autre, telle quelle, et celle d'un Relier que [Remplacer] a rearmé
  function direPrise(r) {
    const q = r.refus !== null || r.commande === null || pointsDe(r.commande.ordre)?.reprend !== true || aLaPlace !== 0 ? null : prise(r.chemin);
    return q === null ? r : q.mordent > 0 ? { ...r, commande: null, refus: { cle: 'mordent', n: q.mordent }, dite: true, mot: appelsMordent(q.mordent), prise: q } : { ...r, mot: bulleReprise(q.rang), prise: q };
  }
  // (212 a) l'Appel au cœur `c` part là où est ce cœur : sa cible à cet instant ; caché, la dernière case vue
  function auCoeur(c) {
    const h = c.coeur !== true ? null : coeurMontre();
    return h === null ? c : { ...c, ...h };
  }
  const coeurMontre = () => { const i = coeurAzur(vue); return i < 0 ? null : coeurVu(vue, vue.proprio[i]); };
  const commandeAppel = ({ x, y, typeAppel, ordre, jalons: js }) => (js !== undefined ? pointsDe(ordre).commande(js) : ordre ? { type: 'appeler', x, y, typeAppel, ordre } : { type: 'appeler', x, y, typeAppel });
  // rend faux si la règle le refuse : rien n'est parti (254 b 4)
  function poster(q) {
    const c = auCoeur(q); if (!soumettre(commandeAppel(c), c.jalons ?? null)) return false;
    compte.appels++;
    if (c.dabord) devoirDabord(c.x, c.y);
    return true;
  }
  // (contre-s1-2c1.md, m1 ; décision 157 b) L'Appel déjà en route vers la cellule (x, y), vers son flocon, ou dont la goutte dessinée est sous
  // le point `w` (pointVise) : soumis à ce tic (la pause), noté (157 h), ou sous le verrou d'une épingle remplacée. `{ x, y, route, tenir,
  // dabord, remplace }` : est-ce une Route ou un Relier, l'ordre qu'il porte ou qui lui est dû, l'épingle qu'il remplace (0 : aucune) ; null sans lui
  function appelEnRoute(x, y, w = null) {
    const g = gisementDe(vue, y * vue.W + x);
    const la = a => (a.x === x && a.y === y) || (g >= 0 && gisementDe(vue, a.y * vue.W + a.x) === g) 
      || (w !== null && (a.jalons !== undefined ? a.jalons.some(([jx, jy]) => surGoutte(w, jx, jy, camera.echelle, true)) : surGoutte(w, a.x, a.y, camera.echelle)));
    const a = appelsDus.find(la) ?? attendus.find(o => o.genre === 'appel' && la(o)) ?? jetonsVus(vue, jetons).attentes.find(o => APPELS_FLOCON.includes(o.type) && la(o));
    if (a === undefined) return null;
    const memes = o => o.x === a.x && o.y === a.y;
    return { x: a.x, y: a.y, route: a.jalons !== undefined, tenir: a.ordre === 'tenir' || a.tenir === true || a.type === TYPES_EPINGLE.tenir || tenirsDus.some(memes),
      dabord: a.dabord === true || (dabordDu !== null && memes(dabordDu)), remplace: a.remplace ?? 0 };
  }
  // (T2b-11, le huitième joueur neuf) L'épingle en route que désigne `est` : notée ('note'), sous le verrou d'une autre ('attend') ou soumise à ce tic ('part') ; { x, y, jalons, etat,
  // levee : elle se lèvera dès qu'elle sera posée }, ou null
  function attendue(est) {
    const de = (a, etat) => ({ x: a.x, y: a.y, jalons: a.jalons, etat, levee: etat === 'attend' && leveesDues.some(d => d.x === a.x && d.y === a.y) });
    const n = appelsDus.find(est); if (n !== undefined) return de(n, 'note');
    const p = attendus.find(o => o.genre === 'appel' && est(o)); if (p !== undefined) return de(p, 'part');
    const a = jetonsVus(vue, jetons).attentes.find(o => APPELS_FLOCON.includes(o.type) && est(o)); return a === undefined ? null : de(a, 'attend');
  }
  // celle que le point `w` touche, comme une épingle posée : sa pointe à l'aimant près, ou sa tête ; un jalon d'une Route en route aussi
  const attendueSous = w => attendue(a => (a.jalons !== undefined ? a.jalons : [[a.x, a.y]]).some(([x, y]) => presDeGoutte(w, x, y, camera.echelle, aimant(), a.jalons !== undefined) < Infinity));
  const attendueEn = (x, y) => attendue(a => a.x === x && a.y === y);
  function ouvrirAttendue(a) { ouvrirFeuille({ genre: 'attendue', x: a.x, y: a.y }, []); feuille = { ...feuille, etat: a.etat, levee: a.levee, jalons: a.jalons, tic: vue.tic, vu: vue.tic, flocon: a.jalons === undefined && gisementDe(vue, a.y * vue.W + a.x) >= 0 }; }
  // [Lever] sur sa feuille : notée, elle s'oublie ; partie et pas encore jouée, sa commande est reprise, et l'épingle dont elle prenait la place la garde ; sous un verrou, la commande suit, dès que la trame montre l'épingle. Le Tenir et le [D'abord] promis s'en vont avec elle
  function leverAttendue({ x, y }) {
    const a = attendueEn(x, y); if (a === null || a.levee) return false;
    const la = o => o.x === x && o.y === y;
    const du = a.etat === 'note' ? appelsDus.find(la) : partis.find(p => p.o !== null && p.o.genre === 'appel' && la(p.o));
    if (a.etat === 'note') appelsDus = appelsDus.filter(o => !la(o));
    else if (!reprendre(du)) { attendus = attendus.filter(o => o.genre !== 'appel' || !la(o)); leveesDues = [...leveesDues, { x, y, jalons: a.jalons, tic: vue.tic, vu: vue.tic }]; }
    if (a.etat === 'note') reprendre(du.leve);
    oublierPromesses(x, y);
    feuille = null; accepter(); return true;
  }
  // sa feuille suit : ce qu'elle attend ; posée, elle devient la feuille de l'épingle ; ATTENTE_TRAME tics sans l'une ni l'autre (l'Appel refusé), elle se ferme
  function suivreAttendue(v) {
    const a = attendueEn(feuille.x, feuille.y), n = a === null ? poseeDepuis(v, feuille) : 0;
    if (a !== null) { if (a.etat !== feuille.etat || a.levee !== feuille.levee) feuille = { ...feuille, etat: a.etat, levee: a.levee }; feuille.vu = v.tic; return; }
    if (n > 0 && !enLevee(n)) { const q = trouver({ genre: 'epingle', numero: n }), p = puceDe(q); feuille = { genre: 'epingle', ...identite(q), rang: q.rang, x: q.x, y: q.y, puces: [p] }; poserSol(); return; }
    if (n > 0 || v.tic < feuille.vu || v.tic - feuille.vu > ATTENTE_TRAME) feuille = null;
  }
  // l'épingle posée depuis le tic `d.tic`, au point de l'Appel `d` ou à l'un de ses jalons ; 0 sans elle
  function poseeDepuis(v, d) {
    for (let r = 0; r < EP_LIGNES; r++) {
      const b = r * EP_LARGEUR, x = v.epingles[b + EP_X], y = v.epingles[b + EP_Y];
      if (v.epingles[b + EP_NUMERO] !== VIDE && v.epingles[b + EP_T0] >= d.tic && ((x === d.x && y === d.y) || d.jalons?.some(j => j[0] === x && j[1] === y))) return v.epingles[b + EP_NUMERO];
    }
    return 0;
  }
  // FENETRE_REFUS tics sans elle (l'Appel refusé, ou atteint aussitôt), la levée s'oublie ; le tic recule (une partie neuve), aussi
  function rendreLevees(v) {
    if (leveesDues.length === 0) return;
    const dues = leveesDues, reste = []; leveesDues = AUCUN_ATTENDU;
    for (const d of dues) {
      const n = v.tic < d.tic ? 0 : poseeDepuis(v, d);
      if (n > 0) { soumettre({ type: 'rappeler', epingle: n }); compte.levees++; continue; }
      if (attendueEn(d.x, d.y) !== null) d.vu = v.tic;
      if (v.tic >= d.tic && v.tic - d.vu <= FENETRE_REFUS) reste.push(d);
    }
    if (reste.length > 0) leveesDues = reste;
  }
  // L'Appel en route vers (x, y), donné au tic `tic`, reçoit `ordre` (Tenir), ou `dabord` : vrai, il passera d'abord ; faux, il ne le fera
  // plus, et l'écran le dit
  function ordonnerEnRoute({ x, y, typeAppel, ordre = null, dabord = null, tic = vue.tic }) {
    const du = appelsDus.findIndex(a => a.x === x && a.y === y);
    accepter();
    if (dabord !== null) oublierDabord();
    if (du >= 0) appelsDus = appelsDus.map((a, k) => (k !== du ? a : ordre !== null ? { ...a, ordre } : { ...a, dabord }));
    else if (ordre !== null) tenirsDus = [...tenirsDus, { x, y, typeAppel, tic }];
    else if (dabord) devoirDabord(x, y);
    if (dabord === false) dire('dabordOte');
  }
  // (décision 157 b) L'Appel que donne un TOUCHER : sur un flocon qui porte déjà une de tes épingles, sa feuille s'ouvre (c'est elle
  // qu'on touche) ; s'il en part une (jeton verrouillé, ordre soumis à la pause), l'écran le dit. Forme d'avant : un second Appel
  // sur le même flocon, un jeton perdu. Le glisser pose toujours.
  function appelTouche(c) { lireAppel(c).faire(); }
  function lireAppel(c) {
    if (!c || c.typeAppel !== 'gisement') return effet(() => appel(c), c);
    const g = gisementDe(vue, c.y * vue.W + c.x);
    return lireUnique(c, (x, y) => gisementDe(vue, y * vue.W + x) === g);
  }
  // l'Appel c, s'il n'y en a pas déjà un là (`la(x, y)`) : posé, sa feuille s'ouvre ; en route, l'écran le dit
  function lireUnique(c, la) {
    const E = vue.epingles;
    for (let r = 0; r < EP_LIGNES; r++) {
      const b = r * EP_LARGEUR, x = E[b + EP_X], y = E[b + EP_Y];
      if (E[b + EP_NUMERO] === VIDE || !APPELS_FLOCON.includes(E[b + EP_TYPE]) || !la(x, y)) continue;
      const q = { genre: 'epingle', rang: r, numero: E[b + EP_NUMERO], x, y };
      return effet(() => ouvrirFeuille(q, [q]));
    }
    const a = attendue(o => la(o.x, o.y)); if (a !== null) return effet(() => ouvrirAttendue(a));   // (T2b-11) forme d'avant : « Un Appel part déjà vers ce flocon », et rien à toucher
    return effet(() => appel(c), c);
  }
  // (décision 157 d) Le toucher sur une part détachée de ton corps la recoud : l'Appel va sur le bord de cette part qui fait face au corps relié ; null ailleurs. (257) Sur le corps relié, tout près d'elle ou au
  // bord d'un trou étroit entre deux bras, ce même Appel s'offre sur la feuille du bras (recoudreIci). Formes d'avant : la feuille d'une structure, ou « C'est ton corps » ; puis l'Appel, qui partait aussi d'un bras relié
  function lireRecoudre(w) {
    const W = vue.W, i = Math.floor(w.y) * W + Math.floor(w.x);
    if (vue.proprio[i] !== JOUEUR) return null;
    const bord = vue.delieN >= 1 ? bordARecoudre(vue, i) : -1;
    if (bord >= 0) return lireUnique({ x: bord % W, y: (bord - bord % W) / W, typeAppel: 'etendue' }, (u, v) => bordARecoudre(vue, v * W + u) >= 0);
    // (décision 157 m) une part qui vit de son second cœur : au milieu du passage libre, celui que la commande accepte
    const q = passageVersPart(vue, i);
    return q === null ? null : lireUnique({ x: q.x, y: q.y, typeAppel: 'etendue' }, (u, v) => Math.max(Math.abs(u - q.x), Math.abs(v - q.y)) <= Math.max(4, q.n >> 1));
  }
  // la cible de l'Appel qui recoudrait ton corps relié au point du monde `w`, à l'aimant du doigt : le bord d'une part détachée, ou le milieu d'un trou étroit ; null sans elle
  function recoudreIci(w, echelle) {
    const W = vue.W, r = echelle > 0 ? aimant() / echelle : 0; let bord = -1, dMin = Infinity;
    if (vue.delieN >= 1) for (let v = Math.max(0, Math.floor(w.y - r)); v <= Math.min(vue.H - 1, Math.floor(w.y + r)); v++) for (let u = Math.max(0, Math.floor(w.x - r)); u <= Math.min(W - 1, Math.floor(w.x + r)); u++) {
      const d = Math.hypot(Math.max(u - w.x, 0, w.x - u - 1), Math.max(v - w.y, 0, w.y - v - 1));
      if (d > r || d >= dMin || vue.proprio[v * W + u] !== JOUEUR) continue;
      const b = bordARecoudre(vue, v * W + u); if (b >= 0) { bord = b; dMin = d; }
    }
    if (bord >= 0) return { x: bord % W, y: (bord - bord % W) / W, typeAppel: 'etendue' };
    const t = trouPres(vue, Math.floor(w.y) * W + Math.floor(w.x));
    return t === null || Math.hypot(t.x + 0.5 - w.x, t.y + 0.5 - w.y) > r + 0.5 ? null : { x: t.x, y: t.y, typeAppel: 'etendue' };
  }
  // (décision 157 m) un Appel tiré sur la part d'un second cœur : là où il la recoud ; ailleurs, la cible même
  function versPart(c) {
    const q = c.typeAppel === 'etendue' ? passageVersPart(vue, c.y * vue.W + c.x) : null;
    return q === null ? c : { x: q.x, y: q.y, typeAppel: 'etendue' };
  }
  // (S1-1b, § 3.2) la cible d'un glisser qui porte Tenir : la cellule de son corps sous le doigt (à l'aimant près), sinon
  // celle d'un Appel (sur le sol libre aussi : la logique la refuse, et l'écran dit pourquoi)
  function cibleTenirSous(sx, sy) {
    return cibleTenir(vue, pointVise(camera, sx, sy), camera.echelle, aimant());
  }
  // (S1-1b, § 3.2) T : pendant le glisser, l'ordre bascule ; dans les DELAI_ORDRE ms après le relâcher, l'Appel qu'il a posé
  // devient Tenir (remplacer, au même point : aucun jeton de plus) ; (161 e) sinon, T arme la case [Tenir], ou la désarme.
  function ordonnerTenir() {
    if (!ouverte('tenir') || !vue || pioche) return;
    if (ruban !== null && ruban.genre !== 'lame' && !consomme) { ordreTenir = !ordreTenir; majRuban(ruban.x0, ruban.y0, ruban.x, ruban.y); return; }
    if (relache === null || instant - relache.t > DELAI_ORDRE || fantome || arme !== null) { ordonner('tenir'); return; }
    const r = relache; relache = null;
    const q = question ?? questionGardee;
    if (q !== null && !appelsDus.some(a => a.x === r.x && a.y === r.y)) {
      if (q.type !== 'mordre' && q.x === r.x && q.y === r.y) { if (question !== null) question = { ...q, ordre: 'tenir' }; else questionGardee = { ...q, ordre: 'tenir' }; }
      return;
    }
    ordonnerEnRoute({ ...r, ordre: 'tenir' }); rendreTenir(vue);
  }
  function rangEpingleEn(v, x, y) {
    for (let r = 0; r < EP_LIGNES; r++) { const b = r * EP_LARGEUR; if (v.epingles[b + EP_NUMERO] !== VIDE && v.epingles[b + EP_X] === x && v.epingles[b + EP_Y] === y) return r; }
    return -1;
  }
  // les épingles posées de la trame v reçoivent le Tenir qui leur est dû ; il attend l'Appel encore en route ; un tic passé sans épingle
  // (atteinte aussitôt, sur son corps, ou l'Appel refusé), Tenir s'y pose d'un jeton libre, sans prendre la place d'une question ouverte ; le
  // tic recule (une partie neuve), il s'oublie
  function rendreTenir(v) {
    if (tenirsDus.length === 0) return;
    const dus = tenirsDus, reste = [];
    tenirsDus = AUCUN_ATTENDU;
    for (const d of dus) {
      if (v.tic < d.tic) continue;
      const r = rangEpingleEn(v, d.x, d.y), n = r < 0 ? 0 : v.epingles[r * EP_LARGEUR + EP_NUMERO];
      if (n !== 0) { if (v.epingles[r * EP_LARGEUR + EP_TYPE] !== TYPES_EPINGLE.tenir) changerEnTenir(n, d.x, d.y); continue; }
      if (appelEnRoute(d.x, d.y) !== null) { d.tic = v.tic; reste.push(d); }
      else if (v.tic > d.tic && (libres() > 0 || (question === null && questionGardee === null))) appel(d, true); else reste.push(d);
    }
    if (reste.length > 0) tenirsDus = reste;
  }
  // le ruban du glisser en cours, de (x0, y0) à (x, y) : Morsure sur une rivale, Tenir si T l'a armé, (161 d) l'ordre d'un glisser de corps à
  // corps, Appel sinon. Il dit ce que `relacher` ferait à la trame lue ; majVisee le refait quand la trame ou la vue change sous un doigt immobile
  function majRuban(x0, y0, x, y) {
    const w = pointVise(camera, x, y);
    versCorps = null; rTic = vue.tic; rcx = camera.cx; rcy = camera.cy; rEchelle = camera.echelle;
    if (ordreTenir) {
      const c = cibleTenirSous(x, y);
      ruban = { x0, y0, x, y, genre: 'tenir', valide: c !== null && tenirConvient(vue, c.x, c.y), cx: c === null ? -1 : c.x, cy: c === null ? -1 : c.y };
      return;
    }
    const morsure = morsureSous(x, y) !== null, d = morsure ? null : doute(w);
    if (!morsure && d === null) versCorps = corpsACorps(x0, y0, x, y);
    if (versCorps !== null) { ruban = { x0, y0, x, y, genre: versCorps.nom, valide: versCorps.r.refus === null, cx: versCorps.r.x, cy: versCorps.r.y }; return; }
    ruban = { x0, y0, x, y, genre: morsure ? 'morsure' : 'appel', valide: morsure || d !== null || cibleAppel(vue, w.x, w.y, camera.echelle, aimant(), w) !== null };
  }
  // (161 d) ce que donnerait un glisser de (x0, y0) à (x, y), d'un endroit de ton corps à un autre (ordres.js, viserCorps), ou null
  function corpsACorps(x0, y0, x, y) {
    const k = croixRompue(x, y), c = k === null ? null : coutureMemo(k);   // (T2b-1b, 4) jusqu'à la croix d'une rupture : le passage que Relier y pousserait
    if (c !== null && c.refus === null) return { nom: 'relier', r: direPrise(reponseCouture(c)), depart: [c.a] };
    const w = pointVise(camera, x, y);
    const v = viserCorps({ vue, de: pointVise(camera, x0, y0), w, echelle: camera.echelle, aimantDe: aimant(), aimant: aimant(), ouverte,
      candidats: choisir(vue, w, camera.echelle, 0).candidats, enRoute: (cx, cy) => appelEnRoute(cx, cy, w), apercu: passageMemo });
    return v === null || v.r === null ? v : { ...v, r: direPrise(v.r) };
  }
  // (T2b-1b, 4) La croix d'une rupture de ton corps, ou le trou devant un bras, sous le point (sx, sy), là où elle est dessinée et à l'aimant près ;
  // null sans elle, là où Relier est fermé, ou si ton corps y est revenu
  function croixRompue(sx, sy) {
    const L = j2 && ouverte(ORDRE_COUTURE) ? sceneToile?.ressenti?.coutures ?? null : null;
    let mieux = null, dMin = Infinity;
    if (L !== null) for (const k of L) { const d = Math.hypot(sx - k.px, sy - k.py); if (d < dMin && d <= Math.max(k.r, aimant()) && vue.proprio[k.y * vue.W + k.x] !== JOUEUR) { dMin = d; mieux = k; } }
    return mieux;
  }
  // ses deux bras et leur passage (couture.js), refaits au plus une fois par dizaine de tics
  let coutureLue = null, coutureCle = '';
  function coutureMemo({ x, y }) {
    const cle = `${Math.floor(vue.tic / 10)} ${x} ${y}`;
    if (cle !== coutureCle) { coutureCle = cle; coutureLue = couture(vue, x, y); }
    return coutureLue;
  }
  // Relier ne peut pas recoudre la croix `k` (`c` : couture) : l'Appel ordinaire est parti, ou l'écran demande lequel remplacer ; il dit pourquoi le trou
  // restera. Deux bras déjà reliés de près : rien à dire, il n'y a pas de trou
  function direCouture(c) { if (c === null || c.refus.cause !== CAUSES_RELIER.pres) dire('couture', { cause: c === null ? null : c.refus.cause, cellules: c === null ? 0 : c.cellules, part: question === null }); }
  // Un toucher sur la croix : sa feuille, [Relier] et [Appel ici], le passage tracé ; sinon l'Appel, et la cause. Null hors d'elle
  function lireCroix(sx, sy, w) {
    const k = croixRompue(sx, sy);
    if (k === null) return null;
    const c = coutureMemo(k);
    if (c === null || c.refus !== null) { if (celluleDuBras(w, 0) >= 0 && vue.proprio[Math.floor(w.y) * vue.W + Math.floor(w.x)] === JOUEUR) return null; const e = lireSol(w, camera.echelle, true); return effet(() => { e.faire(); if (c !== null || !k.boucle) direCouture(c); }, e.appel); }   // (211-6) les deux bouts d'une petite boucle se rejoignent tout près : couture n'y voit qu'un bras
    return effet(() => ouvrirCroix(k, c, w, Math.hypot(sx - k.px, sy - k.py) > k.r), null, c);
  }
  // (T2b-25) `aCote` : le doigt est à côté de la croix dessinée, à l'aimant ; sur le sol, [Appel ici] passe devant [Relier]
  function ouvrirCroix(k, c, w, aCote) {
    ouvrirFeuille({ genre: 'rupture', x: k.x, y: k.y }, []);
    feuille = { ...feuille, couture: c, sol: { x: Math.floor(w.x), y: Math.floor(w.y), cible: cibleAppel(vue, w.x, w.y, camera.echelle, aimant(), w), flocon: -1, proche: true, premier: aCote && surLeSol(vue, w, camera.echelle, feuille) } };
  }
  // (T2b-1b, 5) Le bras de ton corps qui ne mène à rien (branche.js), sous le point du monde `w` : { x, y, n }, la cellule du corps et le nombre de ses cellules ;
  // null sans lui, et là où [Rétracter] est fermé. Sur le sol, la cellule la plus proche à `r` cellules au plus : à PORTEE_BRAS de ton corps, un Appel sur le
  // sol nu ne mènerait à rien ; un flocon où il reste à manger, une tache ou une odeur sous le doigt passent avant
  const PORTEE_BRAS = 1.25;
  function brasMort(w, r = PORTEE_BRAS) {
    const m = celluleDuBras(w, r); if (m < 0) return null;
    const n = longueurMorte(vue, m % vue.W, (m - m % vue.W) / vue.W);
    return n === 0 ? null : { x: m % vue.W, y: (m - m % vue.W) / vue.W, n };
  }
  // (254 b 3, 257) La cellule de ton corps dont un toucher en `w` ouvre la feuille, vivante ou morte : sous un doigt, à PORTEE_BRAS près, ou à PRES_BRAS pixels, l'erreur d'un doigt, quand la carte d'un grand lieu les
  // rapetisse ; une souris et la croix visent la cellule même. −1 sans elle
  const PRES_BRAS = 4.5, brasPres = (w, seul = false) => celluleDuBras(w, genre === 'doigt' ? Math.max(PORTEE_BRAS, PRES_BRAS / camera.echelle) : 0, seul);
  // la cellule de ton corps sous le point `w`, ou la plus proche sur le sol, à `r` cellules au plus ; −1 sans elle, ou là où [Rétracter] est fermé. (T2b-24) `seul` : sans regarder si un flocon ou une tache est là
  function celluleDuBras(w, r, seul = false) {
    if (!j2 || !ouverte('rendre')) return -1;
    const { W, H } = vue, x = Math.floor(w.x), y = Math.floor(w.y);
    let m = x >= 0 && y >= 0 && x < W && y < H && vue.proprio[y * W + x] === JOUEUR ? y * W + x : -1;
    if (m < 0) {
      const c = seul ? null : cibleAppel(vue, w.x, w.y, camera.echelle, aimant(), w);
      // (la réunion) un flocon vide aussi, sous le doigt ou à son aimant (T2b-20) : le bras mort mène d'ordinaire au sien, et un Appel n'y prendrait rien
      const g = c !== null ? gisementDe(vue, c.y * W + c.x) : -1, vide = g >= 0 && vue.gisements[g * GI_LARGEUR + GI_RESTE] <= 0;
      if (!seul && (c === null || (!vide && (c.typeAppel !== 'etendue' || c.x !== x || c.y !== y)) || tacheDe(vue, y * W + x) >= 0)) return -1;
      let dm = r * r;
      for (let v = Math.max(0, Math.floor(w.y - r)); v <= Math.min(H - 1, Math.floor(w.y + r)); v++) for (let u = Math.max(0, Math.floor(w.x - r)); u <= Math.min(W - 1, Math.floor(w.x + r)); u++) {
        const d = (u + 0.5 - w.x) * (u + 0.5 - w.x) + (v + 0.5 - w.y) * (v + 0.5 - w.y);
        if (vue.proprio[v * W + u] === JOUEUR && d <= dm) { dm = d; m = v * W + u; }
      }
    }
    return m;
  }
  // ses cellules, refaites au plus une fois par dizaine de tics ; 0 : ce bras sert
  let morteLue = 0, morteCle = '';
  function longueurMorte(v, x, y) {
    const cle = `${Math.floor(v.tic / 10)} ${x} ${y}`;
    if (cle !== morteCle) { morteCle = cle; const b = brancheMorte(v, x, y); morteLue = b === null ? 0 : b.length; }
    return morteLue;
  }
  // (254 b 3, 257) Le bras de la cellule `m` de ton corps, touché en `w` : sa feuille, ce qu'il nourrit et [Rétracter], ou pourquoi il ne se rétracte pas ; touché à côté de lui, ou là où un Appel recoudrait,
  // [Appel ici] reste offert. Relu au plus une fois par dizaine de tics
  // (T2b-26, décision 271 c) [Appel ici] fait ce qu'aurait fait le doigt sur le sol nu, au même endroit : `ici` (appelDeFiche) joué par le même chemin
  const versIci = ({ nom, cible: c }) => (nom === 'appelFlocon' ? lireAppel(c) : nom === 'appelCoeur' ? lireUnique(c, (x, y) => x === c.x && y === c.y) : effet(() => appel(c), c));
  // Ce que le sol nu y refuserait, d'une fiche ouverte par un toucher sur le sol : { raison, detail }, la règle ; { cle }, tous tes Appels en train de partir ; null, l'Appel part, est noté, ou demande quelle épingle
  // remplacer. Le bouton n'est grisé que là. Forme d'avant (T2b-25) : grisé sans Appel libre. La règle est relue une fois par seconde de jeu, ou quand un Appel se libère
  const SANS_APPEL = Object.freeze({ cle: 'sansJeton' }), LU_ICI = { cle: '', non: null }, LU_ELLE = { cle: '', non: null };
  function refusVers(c, lu) {
    const cle = `${Math.floor(vue.tic / 10)} ${partis.length} ${libres()} ${c.x} ${c.y} ${c.typeAppel}`; if (cle !== lu.cle) { lu.cle = cle; lu.non = juger(commandeAppel(auCoeur(c)), null) ?? null; }
    const sort = sortAppel(); if (lu.non !== null && (sort === 'part' || lu.non.raison !== RAISONS.aucunJeton)) return lu.non;
    return sort === null && !appelsQuiRestent() ? SANS_APPEL : null;
  }
  function refusIci() {
    const s = vue === null || feuille?.sol?.premier !== true ? null : appelDeFiche(vue, feuille), c = s === null || s.cible === null ? null : versIci(s).appel; return c === null ? null : refusVers(c, LU_ICI);
  }
  // (T2b-27, décision 274 c) et ce que la règle refuserait à l'[Appel] de la fiche d'une colonie : il est alors gris lui aussi
  function refusElle() { const r = vue === null || feuille?.genre !== 'gisement' ? -1 : colonieDe(vue, feuille.numero); return r < 0 ? null : refusVers(cibleColonie(vue, r), LU_ELLE); }
  // un bouton gris, pressé : la fiche reste, la ligne dit pourquoi
  function direNon(non) { if (non.cle === undefined) return refuserIci(COMMANDES.appeler, non.raison, non.detail); dire(non.cle); return false; }
  // [Appel ici] ou [Appel au flocon] de la fiche ouverte, pressé : la fiche se ferme et l'Appel part, ou, refusé, elle reste et la ligne dit pourquoi
  function appelerDeFiche(nom) {
    const s = vue === null || feuille === null ? null : appelDeFiche(vue, feuille); if (s === null || s.nom !== nom) return false;
    const non = refusIci(); if (non !== null) return direNon(non);
    if (s.cible === null) return refuserIci(COMMANDES.appeler, refusCouvert(vue, feuille.org));   // (163 b) un flocon qu'elle couvre tout entier : l'écran dit pourquoi, et la feuille reste
    feuille = null; versIci(s).faire(); return true;
  }

  let brasLu = null, brasCle = '';
  function relireBras(v, x, y) { const cle = `${Math.floor(v.tic / 10)} ${x} ${y}`; if (cle !== brasCle) { brasCle = cle; brasLu = lireBras(v, x, y); } return brasLu; }
  // (T2b-24) `C` : ce que l'aimant tient d'autre là, en puces, comme à la fiche d'une forme : le doigt visait peut-être l'un d'eux (J2-55)
  function ouvrirBras(m, w, C = [], echelle = camera.echelle) {
    const x = m % vue.W, y = (m - x) / vue.W, b = relireBras(vue, x, y); if (b.refus === 'part') { dire('corps'); return; }
    const u = Math.floor(w.x), v = Math.floor(w.y), premier = surLeSol(vue, w, echelle, { genre: 'branche' }), c = vue.proprio[v * vue.W + u] === JOUEUR ? recoudreIci(w, camera.echelle) : cibleAppel(vue, w.x, w.y, camera.echelle, aimant(), w);
    ouvrirFeuille({ genre: 'branche', x, y }, C.slice(0, PUCES)); if (C.length > 0) garderSol(w, echelle);
    feuille = { ...feuille, ...b, ...(c === null ? null : { sol: { x: u, y: v, cible: c, flocon: -1, proche: true, premier } }) };
  }
  // (172 b, 1) la rivale d'un glisser douteux, sa peau et la tienne sous le doigt `w` ; null sans doute, ou là où la Morsure est fermée
  const doute = w => (j2 && ouverte('morsure') ? glisserDouteux(vue, w, camera.echelle, aimant()) : null);
  // la cible d'un Appel encore bonne, ou la cellule libre la plus proche d'elle ; un flocon que ton corps tient se vise dans ton corps
  function encoreLibre(c) {
    if (c.coeur === true) { const h = coeurMontre(); return h === null ? cibleAppelJusquici(vue, c) : h.x === c.x && h.y === c.y ? c : { ...c, ...h }; }   // (212 a) son cœur a marché
    const p = vue.proprio[c.y * vue.W + c.x];
    return c.typeAppel !== undefined && (p === PROPRIO_LIBRE || (p === JOUEUR && c.typeAppel === 'gisement')) ? c : cibleAppelJusquici(vue, c);
  }
  // (172 b, 1) l'Appel que demandait un doigt sur la peau d'une rivale : sa cible, ou la cellule libre la plus proche ; null, aucune. (188 b) Sur une
  // pierre, d'où aucun chemin ne part, la recherche part de `r`, la cellule de la rivale que la Morsure vise
  function appelProche(sx, sy, r) {
    if (r.type === 'mordre' && surSonCoeur(vue, r.cible, r.x, r.y)) return { x: r.x, y: r.y, typeAppel: 'etendue', coeur: true };   // (212 a) la Morsure visait son cœur : l'Appel aussi
    const w = pointVise(camera, sx, sy), c = cibleAppel(vue, w.x, w.y, camera.echelle, aimant(), w);
    return encoreLibre(c !== null ? versPart(c) : { x: r.x, y: r.y });
  }
  // Un glisser sans ordre armé, parti de (x0, y0), relâché en (sx, sy) : l'ordre que le ruban annonçait
  function relacher(x0, y0, sx, sy) {
    relache = null;
    if (ordreTenir) { appel(cibleTenirSous(sx, sy), true); return; }
    const m = morsureSous(sx, sy), w = pointVise(camera, sx, sy), c = m !== null ? null : cibleAppel(vue, w.x, w.y, camera.echelle, aimant(), w), d = doute(w);   // (188 b) sur une pierre aussi
    // (172 b, 1) le doute se demande : l'aperçu de la Morsure a son [Appel ici] ; sans lui (le ruban disait Appel, ou aucun Appel n'est libre), la feuille
    // de la rivale offre les deux, l'ordre du ruban d'abord. Rien ne part en silence
    if (d !== null && (m === null || (libres() <= 0 && aRevenir() <= 0))) {
      const cible = appelProche(sx, sy, m ?? d);
      ouvrirFeuille(m === null ? d : { ...d, x: m.x, y: m.y }, [d]);
      solTouche = { x: Math.floor(w.x), y: Math.floor(w.y), cible, flocon: -1, proche: true, dabord: m === null }; poserSol();
      return;
    }
    if (m !== null) { demanderMorsure(m, appelProche(sx, sy, m)); return; }
    const g = corpsACorps(x0, y0, sx, sy);
    if (g !== null) { if (g.r.refus !== null) refuserReponse(g.r); else partir(g.r); return; }
    if (c === null) { direSansCible(sx, sy); return; }
    appel(versPart(c)); relache = { ...c, tic: vue.tic, t: instant };   // (S1-1b) la cible gardée pour T
    const k = croixRompue(sx, sy); if (k !== null) direCouture(coutureMemo(k));
  }

  // ---------------------------------------------------------------- (S1-2c1, décision 161) la barre d'ordres

  // Une case touchée, ou sa touche. La case de l'ordre armé le désarme, ou envoie dès qu'un jalon est posé ; une autre case ferme tout ce
  // qui est ouvert (161 f) et arme son ordre ; [Appel] remet l'ordre au repos. Une case fermée dans le lieu, ou la pioche : rien.
  function ordonner(nom) {
    if (nom === 'lame') return j2 && boutonJ2('lame') === true;   // sa règle n'a pas changé (décision 161 a)
    return ranger(nom);
  }
  function ranger(nom) {
    if (pioche !== null || !(cases.includes(nom) || (nom === 'lame' && ouverte('coupe')))) return false;
    const meme = nom === (lame ? 'lame' : arme);
    if (meme && jalons.length > 0 && pointsDe(nom).envoi) return envoyer();
    const mot = question !== null || questionGardee !== null ? 'questionFermee' : jalons.length > 0 ? pointsDe(arme).mots.range : null;
    fermerTout(); questionGardee = null; oublierOrdre(); relache = null; lecture = null;   // un Tenir promis à un Appel en route (tenirsDus) reste dû
    if (!meme && nom === 'lame') lame = true; else if (!meme && nom !== 'appel') arme = nom;
    if (mot !== null) dire(mot);
    return true;
  }
  // (S1-2c3) un point posé sur ton corps qui n'y est plus (le bras est mort pendant la visée) s'oublie avec un mot ; l'ordre reste armé
  function oublierMorts(v) {
    if (arme === null || jalons.length === 0 || !pointsDe(arme).corps || jalons.every(([x, y]) => v.proprio[y * v.W + x] === JOUEUR)) return;
    jalons = SANS_JALON; dire(pointsDe(arme).mots.perdu);
  }
  // l'écran s'ouvre de lui-même : la Lame armée se range, et le dit ; sans un mot, le trait suivant posait un Appel
  function rangerLame() { if (lame) { lame = false; boutTrait = null; dire('lameRangee'); } }
  function oublierOrdre() { arme = null; aLaPlace = 0; jalons = SANS_JALON; jalonRefuse = null; boutTrait = null; majRoute = false; }
  // l'ordre armé est abandonné ; une Route ou un Relier commencé le dit (155 b : aucun ordre ne se perd sans un mot)
  function desarmer() {
    if (arme === null) return false;
    const mot = jalons.length > 0 ? pointsDe(arme).mots.range : null;
    oublierOrdre(); if (mot !== null) dire(mot);
    return true;
  }
  // la question quittée sans réponse : l'Appel est abandonné ; un ordre de plusieurs touchers redevient armé tel qu'il était avant le
  // dernier : la Route avec tous ses jalons, Relier avec son premier bras
  function quitterQuestion() {
    const q = question, k = q === null || q.jalons === undefined ? null : pointsDe(q.ordre); question = null;
    if (k !== null) { arme = q.ordre; jalons = k.envoi ? q.jalons : q.jalons.slice(0, -1); jalonRefuse = null; lame = false; dire(k.mots.garde); }
  }
  // F : l'épingle visée passe d'abord, tout de suite ; sans elle, là où la barre existe, [D'abord] s'arme (ou se désarme)
  function toucheDabord() {
    if (pioche || !vue) return;
    const barre = cases.includes('dabord'), n = arme === null && !lame && !fantome ? epingleVisee() : 0;
    if (n === 0 && barre) ordonner('dabord'); else if (!fantome) mettreDabord(n);
  }

  // Ce que l'ordre `nom` ferait au point de l'écran : la réponse de sa ligne (ordres.js, `viser`), pour le toucher comme pour l'aperçu.
  // (163 a) `rivale` : celle que vise ce point, la même que pour le toucher et le glisser ; (163 c) le mot d'une épingle est cette épingle
  function viserOrdre(nom, sx, sy, apercu = pointsDe(nom)?.apercu) {
    const w = pointVise(camera, sx, sy), echelle = camera.echelle, tout = choisir(vue, w, echelle, aimant()), m = nommee(sx, sy, w);
    const nomme = m !== null && m.c !== null && m.c.genre === 'epingle' ? m.c : null, formes = sansRivale(tout).candidats;
    const rivale = nomme !== null ? null : rivaleSous(sx, sy, w, tout.candidats);
    // (166 a) le doute (164 a) ne dure que sans ordre armé : armé, l'ordre dit lequel des deux il prend
    const d = j2 && rivale === null && nomme === null ? rivaleDouteuse(vue, w, echelle, aimant(), tout.candidats, dansAnneau(sx, sy)) : null;
    const doute = d === null ? null : solDouteux(vue, w, d, cibleAppel(vue, w.x, w.y, echelle, aimant(), w)).cible;
    return direPrise(caseDe(nom).viser({ vue, w, echelle, aimant: aimant(), jeu: JEU_JALON[genre] ?? JEU_JALON.doigt, candidats: nomme !== null ? [nomme, ...formes] : formes,
      rivale, souche: rivale === null ? 0 : soucheDe(vue, rivale.org), doute, jalons, apercu, premiere: premiereAnnoncee(), autres: autresAppels(), enRoute: (x, y) => appelEnRoute(x, y, w) }));
  }
  // (161 b) L'ordre armé donné au point de l'écran : il part et vaut une fois ; une cible refusée dit pourquoi et le garde armé ; un jalon
  // s'ajoute à l'esquisse ; le Cœur ouvre l'aperçu de son déplacement. `garde` : le dernier jalon retouché n'envoie pas (Maj + Entrée).
  function donner(sx, sy, garde = false) {
    const r = viserOrdre(arme, sx, sy);
    feuille = null; feuilleGardee = null; pointe = null;
    if (r.refus !== null) {
      if (r.refus.cle === 'jalon') jalonRefuse = { rang: r.refus.rang, x: r.x, y: r.y, cause: r.refus.cause };
      else if (genre !== 'croix') { viserEn(sx, sy); pointe.refus = genre === 'doigt'; }   // la bulle du refus reste là où l'on a touché
      refuserReponse(r); causeDite = r.dite;
      return;
    }
    if (r.envoi) { if (!garde) envoyer(); return; }
    if (r.jalon !== null) { jalons = [...jalons, r.jalon]; jalonRefuse = null; accepter(); return; }
    const remplace = aLaPlace; oublierOrdre(); partir(remplace === 0 ? r : { ...r, commande: { ...r.commande, remplace } });
  }
  // la cause d'une réponse refusée (ordres.js), dite en haut
  function refuserReponse(r) { if (r.refus.raison !== undefined) refuserIci(r.refus.commande, r.refus.raison); else { const { cle, ...plus } = r.refus; dire(cle, plus); } }
  // l'ordre d'une réponse acceptée part : celui de la barre, ou (161 d) celui d'un glisser de corps à corps
  function partir(r) {
    if (r.enRoute !== null) { ordonnerEnRoute(r.enRoute); return; }
    const { type, ...c } = r.commande;
    if ((r.prise ?? null) !== null) { poster(c); return; }   // (249 b) l'Appel qu'il reprend change de travail : rien à demander, rien à attendre
    if (type === 'appeler') { deposer(r.dabord ? { ...c, dabord: true } : c); return; }
    if (type === 'prioriser') { prioriser(c.epingle); return; }
    if (type === 'deplacerCoeur') { feuille = { genre: 'coeur', rang: c.coeur, x: c.x, y: c.y, puces: [] }; garderAuDessus(camera, c.x + 0.5, c.y + 0.5, hFeuille()); lancer(r.commande); return; }
    if (type === 'remplacer' && c.ordre === 'tenir') { changerEnTenir(c.epingle, c.x, c.y); return; }
    soumettre(r.commande); if (type === 'remplacer') compte.remplacements++;
  }
  // (161 c) la Route part, un jeton pour tous ses jalons ; sans jeton libre, la question, comme un Appel
  function envoyer() {
    const k = pointsDe(arme);
    if (jalons.length < k.min) { dire(k.mots.courte); return false; }
    const c = { ordre: arme, jalons, x: jalons[0][0], y: jalons[0][1], remplace: aLaPlace };
    oublierOrdre(); deposer(c);
    return true;
  }
  function oterJalon() {
    if (jalons.length === 0) return;
    jalons = jalons.length > 1 ? jalons.slice(0, -1) : SANS_JALON; jalonRefuse = null; message = null;
  }
  // (161 c) Maj relâchée : la Route commencée par Maj + clic part ; trop courte, elle reste armée et le dit ; sans un jalon, elle se range
  function relacherMaj() {
    if (!majRoute) return;
    majRoute = false; version++;
    if (arme !== caseMaj) return;
    if (jalons.length > 0) envoyer(); else arme = null;
  }
  // l'épingle de l'Appel donné avec [D'abord] passe d'abord dès que la trame la montre, et qu'elle ne doit plus devenir Tenir ; l'ordre attend
  // l'Appel encore en route (une épingle remplacée renaît au bout d'un pouls) ; FENETRE_REFUS tics sans elle (l'Appel refusé, ou atteint
  // aussitôt), il s'oublie. L'épingle qui l'a déjà le garde : la commande le lui ôterait.
  function rendreDabord(v) {
    if (dabordDu === null) return;
    const d = dabordDu;
    if (v.tic < d.tic) { dabordDu = null; return; }
    if (tenirsDus.some(a => a.x === d.x && a.y === d.y) || appelEnRoute(d.x, d.y) !== null) { d.tic = v.tic; return; }
    let r = rangEpingleEn(v, d.x, d.y);
    if (r < 0) r = epingleDuFlocon(v, d.x, d.y);
    if (r < 0) { if (v.tic - d.tic > FENETRE_REFUS) dabordDu = null; return; }
    const n = v.epingles[r * EP_LARGEUR + EP_NUMERO]; dabordDu = null;
    if (refusDabord(v, n) !== JAMAIS && porteuse() !== n) prioriser(n);   // (163 e) seule ou non : la bulle l'a promis, et un Appel peut suivre
  }

  // (161 e) la croix de visée : C la pose sur ton cœur (et l'y ramène) ; les flèches la mènent ; la vue la suit quand elle sort de l'écran
  function poserCroix() {
    if (vue === null) return;
    for (let r = 0; r < CO_LIGNES; r++) {
      const x = vue.coeurs[r * CO_LARGEUR + CO_X], y = vue.coeurs[r * CO_LARGEUR + CO_Y];
      if (x < 0 || y < 0) continue;
      croix = { x: Math.floor(x), y: Math.floor(y) }; montrerCroix(); return;
    }
  }
  function menerCroix([dx, dy], maj) {
    const pas = maj ? PAS_CROIX_MAJ : PAS_CROIX;
    croix = { x: Math.min(vue.W - 1, Math.max(0, croix.x + dx * pas)), y: Math.min(vue.H - 1, Math.max(0, croix.y + dy * pas)) };
    message = null; montrerCroix();
  }
  // (T2b-4, 204-4) la croix a bougé la dernière : une souris qui dort sur la carte ne lit plus à sa place
  function croixLit() { parCroix = true; if (lecture !== null && !lecture.doigt) lecture = null; }
  function montrerCroix() { croixLit(); version++; relireTrait(); versPoint(croix.x, croix.y); }
  // la vue va à cette cellule si elle est hors du bord utile de l'écran, ou sous ce qui la couvre
  function versPoint(x, y, cachee = () => false) {
    // vue de là où la caméra va, pas d'où elle est : une suite de flèches ne la fait pas osciller
    const c = camera.cible ?? camera, p = versEcran(camera, x + 0.5, y + 0.5), k = c.echelle / camera.echelle, o = versEcran(camera, camera.cx, camera.cy);
    const sx = o.x + (p.x - o.x) * k + (camera.cx - c.cx) * c.echelle, sy = o.y + (p.y - o.y) * k + (camera.cy - c.cy) * c.echelle, M = camera.marges;
    if (sx < (M?.gauche ?? 0) + MARGE_CROIX || sx > camera.largeurEcran - (M?.droite ?? 0) - MARGE_CROIX || sy < (M?.haut ?? 0) + MARGE_CROIX || sy > camera.hauteurEcran - (M?.bas ?? 0) - MARGE_CROIX || cachee(sx, sy)) viser(camera, { cx: x + 0.5, cy: y + 0.5 });
  }
  // f au point de l'écran de la croix, visée sans aimant : la cellule, et elle seule
  function aLaCroix(f, plus) {
    const g = genre, p = versEcran(camera, croix.x + 0.5, croix.y + 0.5);
    genre = 'croix';
    try { return f(p.x, p.y, plus); } finally { genre = g; }
  }
  // Entrée, la croix posée : l'ordre armé y part ; la Route pose un jalon, puis part (avec Maj, elle reste) ; la Lame pose un bout de son
  // trait, puis l'autre ; au repos ou sur un état ouvert, un toucher (la loupe, qui grossit la carte sous le doigt, se ferme d'abord)
  function entreeCroix(maj) {
    // (254 b 2) comme au doigt : l'Entrée qui ferme la loupe sur une tache floue ou du sol nu ne fait que la fermer
    if (loupe !== null) { loupe = null; const v = arme === null && !lame && question === null ? aLaCroix(viseeSous) : null; if (v !== null && !v.nette) { dire('feuilleFermee'); return; } }
    if (lame) {
      const b = boutTrait;
      if (b === null) { boutTrait = { ...croix, valide: true, de: 0, a: 1 }; suivie = proposee; return; }
      const p = versEcran(camera, b.x + 0.5, b.y + 0.5); boutTrait = null;
      aLaCroix((sx, sy) => coupeTracee(p.x, p.y, sx, sy)); return;
    }
    if (question === null && maj && arme === null && caseMaj !== null) ordonner(caseMaj);
    if (arme === null || question !== null) { aLaCroix(j2 && (attenteCible() || attenteRemplacer()) ? cibleAttendue : toucher); return; }
    const n = jalons.length, nom = arme, k = pointsDe(nom);
    aLaCroix(donner, maj);
    if (k !== null && k.envoi && !maj && arme === nom && jalons.length > n && jalons.length >= k.min) envoyer();
  }
  function cibleAttendue(sx, sy) { if (attenteCible()) cibleCoeur(sx, sy); else cibleRemplacer(sx, sy); }

  function viserEn(x, y) { pointe = { x, y, refus: false }; parCroix = false; }
  // (161 b, j) L'aperçu de l'ordre visé, refait à l'image quand son point, la vue ou l'ordre ont changé, ou toutes les 10 tics (le corps
  // pousse) : l'ordre armé à la souris et au glisser, [Appel] au glisser ; à la croix, l'ordre armé, ou [Appel] si rien n'est ouvert.
  // Rien d'alloué tant que rien ne change.
  let vx = NaN, vy = NaN, vcx = NaN, vcy = NaN, vEchelle = NaN, vOrdre = null, vJalons = null, vTic = -1, vGenre = '';
  // et ce que les ordres donnés changent à la réponse (D1, m1) : l'épingle qui passe d'abord, les Appels en route et ce qui leur est dû
  let vPremiere = -1, vAttendus = null, vNotes = null, vTenirs = null, vDabord = null, vDessins = -1;
  // (161 d) le glisser de corps à corps sous le ruban ({ nom, r, depart }), et la trame et la vue où le ruban a été lu
  let versCorps = null, rTic = -1, rcx = NaN, rcy = NaN, rEchelle = NaN, vCorps = null;
  let pointsMemo = null, pointsCle = '';
  // l'aperçu d'un ordre de plusieurs touchers par cellule visée : la souris qui tremble dans sa cellule ne refait pas le passage
  function apercuMemo(v, js) {
    const cle = `${vOrdre} ${vTic} ${js.map(j => j.join(',')).join(' ')}`;
    if (cle !== pointsCle) { pointsCle = cle; pointsMemo = pointsDe(vOrdre).apercu(v, js); }
    return pointsMemo;
  }
  // de même pour le passage d'un glisser de corps à corps, que le ruban relit à chaque tic
  let passage = null, passageCle = '';
  function passageMemo(v, [a, b]) {
    const cle = `${Math.floor(v.tic / 10)} ${a} ${b}`;
    if (cle !== passageCle) { passageCle = cle; passage = apercuRelier(v, a, b); }
    return passage;
  }
  // (205 c) Le trait de l'Appel visé à la cellule `c`, par son passage (passage-appel.js), ou null : refait à un nouveau tic ou à une autre cellule, et la même liste tant qu'il ne change pas
  let trait = null, loin = false, limite = false, vMot = null, tCellule = -1, tTic = -1;   // `loin` : la pose serait refusée, trop loin ; `limite` : elle peut l'être
  let boiteLue = false;   // la boîte du corps, une fois par trame
  const boite = new Int32Array(4), passageVu = new Int32Array(2 * PS_SOMMETS), passageDit = new Int32Array(2 * PS_SOMMETS);
  function traitVers(c) {
    if (c === null || !droit) return null;
    const i = c.y * vue.W + c.x;
    if (i === tCellule && vue.tic === tTic) return trait;
    if (!boiteLue) { encadrer(vue, boite); boiteLue = true; }
    const n = apercuAppel(vue, c.x, c.y, passageVu, boite);
    let change = i !== tCellule;
    for (let k = 0; k < passageVu.length; k++) if (passageVu[k] !== passageDit[k]) { change = true; passageDit[k] = passageVu[k]; }
    if (change) { const l = traitDePassage(passageVu, n); trait = l.length > 0 ? l : null; }
    loin = n === 0; limite = n < 0;   // (la portée compte aussi le corps d'où ne part aucun Appel : elle change sans que le passage bouge)
    tCellule = i; tTic = vue.tic;
    return trait;
  }
  // ce trait dans la visée `v`, ou « Trop loin », ou « À la limite de ta portée », à la place de sa promesse
  function direTrait(v) {
    const t = traitVers(v.appel);   // (une réponse qui a sa cellule d'Appel n'est jamais un refus : le seul est « Trop loin »)
    if (t === v.trait && loin === v.refus && limite === v.limite) return;
    v.trait = t; v.refus = loin; v.limite = limite; v.mot = loin ? BULLES.tropLoin : limite ? BULLES.limite : vMot; version++;
  }
  // la cellule où l'Appel de la réponse `r` se poserait au point (sx, sy), ou null : au glisser, celle du relâcher (`relacher`) ; à la croix, pas sur un flocon déjà appelé (sa feuille s'ouvre)
  function appelVise(nom, r, sx, sy) {
    if (r.appel === null) return null;
    if (nom === 'appel' && parCroix) return r.appel === 'gisement' && (epingleDuFlocon(vue, r.x, r.y) >= 0 || appelEnRoute(r.x, r.y) !== null) ? null : { x: r.x, y: r.y };
    if (nom !== 'appel') return { x: r.x, y: r.y };
    const d = doute(pointVise(camera, sx, sy));
    return d !== null ? appelProche(sx, sy, d) : { x: r.x, y: r.y };
  }
  function ordreVise() {
    if (vue === null || pioche !== null || fantome !== null || question !== null || loupe !== null || lame) return null;
    if (parCroix ? croix === null : pointe === null) return null;
    if (arme !== null) return arme;
    if (ruban !== null) return ruban.genre === 'morsure' || ruban.genre === 'lame' ? null : ruban.genre ?? 'appel';
    if (feuille !== null) return attenteRemplacer() ? 'remplacer' : null;   // (211-4)
    return parCroix ? 'appel' : droit && !(majTenue && genre === 'souris' && caseMaj !== null) ? 'survol' : null;   // (211 a) Maj tenue, le clic commencerait une Route
  }
  const viseeCouture = c => { const r = direPrise(reponseCouture(c)); return { nom: 'relier', mot: r.mot, x: r.x, y: r.y, refus: r.refus !== null, disque: 0, chemin: r.chemin, envoi: false, depart: [c.a], appel: null, trait: null, limite: false, prise: r.prise ?? null }; };
  // (décision 211 a) L'aperçu du clic, à la souris, rien d'armé ni d'ouvert : le trait de l'Appel qu'il poserait, et un mot si la pose serait refusée ou peut l'être ; sans Appel libre, le mot que
  // le clic dirait ; le passage d'une rupture dont il ouvrirait la feuille ; null s'il ferait autre chose
  function viseeSurvol(sx, sy) {
    const nouvelle = attenteRemplacer() ? lireRemplacer(sx, sy) : null;   // (211-4) ce que le toucher donnerait à l'épingle que l'on remplace
    if (nouvelle !== null && nouvelle.appel === null) return nouvelle.mot === null ? null : { nom: 'remplacer', mot: nouvelle.mot, x: nouvelle.x, y: nouvelle.y, refus: nouvelle.refus, disque: 0, chemin: null, envoi: false, depart: null, appel: null, trait: null, limite: false };
    const e = nouvelle ?? lireRien(sx, sy), c = e.appel;
    if (e.couture !== null) return { ...viseeCouture(e.couture), survol: true };
    if (c === null) return null;
    const pose = nouvelle !== null || sortAppel() !== null, t = pose ? traitVers(c) : null;   // il part, ou il part dès que son jeton revient ; sinon, la question
    return { nom: 'appel', mot: !pose ? ETIQUETTES.question : loin ? BULLES.tropLoin : limite ? BULLES.limite : null, x: c.x, y: c.y, refus: pose && loin, disque: 0, chemin: null, envoi: false, depart: null, appel: pose ? c : null, trait: t, limite: pose && limite, survol: true };
  }
  const memeVisee = (a, b) => a === b || (a !== null && b !== null && a.nom === b.nom && a.mot === b.mot && a.x === b.x && a.y === b.y && a.trait === b.trait && a.chemin === b.chemin && a.limite === b.limite && a.survol === b.survol);
  // (211-2) la version, c'est toute la carte et les panneaux à refaire : l'aperçu d'un Appel, qui vient, court et s'en va avec la souris, a ses toiles à lui (survol.js)
  const aPart = v => v === null || apercuDuClic(v) !== null;
  function poserVisee(v) { if (!aPart(visee) || !aPart(v)) version++; visee = v; }
  function majVisee() {
    if (pointe !== null && pointe.refus === true && message === null && refus === null) pointe = null;   // le doigt est parti : la bulle suit la cause
    // (161 d, 172 b, 1) le doigt est immobile, mais la trame ou la vue ont changé : le ruban dit ce que le relâcher donnerait maintenant
    if (j2 && ruban !== null && ruban.genre !== undefined && ruban.genre !== 'lame' && pioche === null && (vue.tic !== rTic || camera.cx !== rcx || camera.cy !== rcy || camera.echelle !== rEchelle)) { majRuban(ruban.x0, ruban.y0, ruban.x, ruban.y); version++; }
    // (T2b-1b, 4) la feuille d'une croix montre le passage de son [Relier], comme le second toucher de l'ordre armé
    if (feuille?.genre === 'rupture' && fantome === null) { const c = feuille.couture; vOrdre = null; if (visee === null || visee.chemin !== c.chemin || visee.prise !== prise(c.chemin)) { visee = viseeCouture(c); feuille = { ...feuille, prise: visee.prise }; version++; } return; }
    const nom = ordreVise();
    if (nom === null) { vOrdre = null; if (visee !== null) poserVisee(null); return; }
    const survol = nom === 'survol' || nom === 'remplacer';   // (211 a) au survol, relu à chaque tic, et quand les mots de la carte ont bougé : le clic, lui, lit la trame qu'on voit
    const x = parCroix ? croix.x : pointe.x, y = parCroix ? croix.y : pointe.y, tic = survol ? vue.tic : Math.floor(vue.tic / 10), g = parCroix ? 'croix' : genre, premiere = premiereAnnoncee();
    if (nom === vOrdre && x === vx && y === vy && camera.cx === vcx && camera.cy === vcy && camera.echelle === vEchelle && jalons === vJalons && tic === vTic && g === vGenre && versCorps === vCorps
      && premiere === vPremiere && attendus === vAttendus && appelsDus === vNotes && tenirsDus === vTenirs && dabordDu === vDabord && (!survol || dessins === vDessins)) {
      if (visee !== null && visee.appel !== null && tTic !== vue.tic) direTrait(visee);   // le corps pousse : le passage se relit à chaque tic
      return;
    }
    vCorps = versCorps; vPremiere = premiere; vAttendus = attendus; vNotes = appelsDus; vTenirs = tenirsDus; vDabord = dabordDu; vDessins = dessins;
    vOrdre = nom; vx = x; vy = y; vcx = camera.cx; vcy = camera.cy; vEchelle = camera.echelle; vJalons = jalons; vTic = tic; vGenre = g;
    if (survol) { const v = parCroix ? aLaCroix(viseeSurvol) : viseeSurvol(x, y); if (!memeVisee(v, visee)) poserVisee(v); return; }
    const lire = (sx, sy) => {
      if (versCorps !== null) return versCorps.r;
      if (nom !== 'appel' || parCroix) return viserOrdre(nom, sx, sy, apercuMemo);
      const w = pointVise(camera, sx, sy);   // un glisser pose un Appel, sur une épingle aussi : ce qu'il y a sous lui ne compte pas
      const v = caseDe(nom).viser({ vue, w, echelle: camera.echelle, aimant: aimant(), jeu: 0, candidats: SANS_JALON, jalons }), q = v.mot === null && v.refus === null ? passageVersPart(vue, v.y * vue.W + v.x) : null;
      return q === null ? v : { ...v, x: q.x, y: q.y, mot: BULLES.explorer, appel: 'etendue' };   // (205 c, 157 m) sur la part d'un second cœur, il ira où il la recoud (versPart)
    };
    const r = parCroix ? aLaCroix(lire) : lire(x, y);
    const cible = r.mot === null || !droit ? null : appelVise(nom, r, x, y);
    const neuve = r.mot === null ? null : { nom, mot: r.mot, x: r.x, y: r.y, refus: r.refus !== null, disque: r.disque, chemin: r.chemin, envoi: r.envoi, depart: versCorps === null ? null : versCorps.depart, appel: cible, trait: null, limite: false, prise: r.prise ?? null };
    if (neuve !== null && cible !== null) { vMot = r.mot; direTrait(neuve); }
    if (neuve !== null || visee !== null) { visee = neuve; version++; }
  }

  // Un toucher hors de toute forme, au point du monde w : l'Appel sur le sol, la tache ou le flocon révélé ; rien dehors, sur
  // un mur, ni sur son corps, sauf sur un flocon révélé : une cellule de son disque, ou le cercle que la lentille dessine
  // (rayon + ½, floconDessine) ; sans l'aimant, qui n'attire que depuis le dehors.
  // (266 d) Le sol haché d'une plaie que ton corps touche : sa fiche, [Appel ici] puis [Hâter]. Un flocon dessiné là passe avant ; ailleurs, ou sans [Hâter] dans ce lieu, le sol répond comme avant
  const PLAIE = {};
  function lirePlaie(w) {
    const x = Math.floor(w.x), y = Math.floor(w.y); if (!j2 || offrePlaie(vue, x, y, PLAIE) === null || gisementDe(vue, y * vue.W + x) >= 0 || floconDessine(vue, w.x, w.y, w) !== null) return null;
    return effet(() => { ouvrirFeuille({ genre: 'plaie', x, y }, []); feuille = { ...feuille, sol: { x, y, cible: cibleAppel(vue, w.x, w.y, camera.echelle, aimant(), w), flocon: -1, proche: true, premier: true } }; });
  }
  function lireSol(w, echelle, croix = false) {
    const x = Math.floor(w.x), y = Math.floor(w.y);
    if (!(x >= 0 && y >= 0 && x < vue.W && y < vue.H)) return effet(() => dire('dehors'));
    const i = y * vue.W + x, p = vue.proprio[i];
    if (p === PROPRIO_MUR) return effet(() => dire('mur'));
    if (p === JOUEUR) {
      // (257) un flocon vide n'appelle plus rien, et tout ton corps relié ouvre la feuille de son bras. Forme d'avant : l'Appel y partait, au milieu d'un trou étroit aussi, et le reste disait « C'est ton corps »
      const c = gisementDe(vue, i) >= 0 ? { x, y, typeAppel: 'gisement' } : floconDessine(vue, w.x, w.y, w);
      if (c !== null && montre(c)) return lireAppel(c);
      return lireRecoudre(w) ?? (celluleDuBras(w, 0) < 0 ? effet(() => dire('corps')) : effet(() => ouvrirBras(i, w)));
    }
    const pres = croix ? -1 : brasPres(w); if (pres >= 0) return effet(() => ouvrirBras(pres, w));   // tout contre un bras, sous un doigt
    return lireAppel(cibleAppel(vue, w.x, w.y, echelle, aimant(), w));
  }

  // (J2, décision 90 a, puis décision 91 a, J2-60 i) Le toucher sur une cellule de son corps qui porte un gisement révélé
  // donne l'Appel « gisement » quand aucun autre candidat n'est sous le doigt : une épingle (la tienne ou d'une rivale), un
  // cœur, une cellule ou une structure d'une rivale. La feuille du corps (une structure du joueur, sa puce comprise) ne
  // passe plus avant : elle s'ouvre par un toucher hors des gisements, ou par l'appui long (APPUI_LONG, image()). Une
  // cellule du sol d'un gisement révélé, au bord du corps, aussi (rejeu du portrait : le doigt bruité y tombait, et la
  // feuille du corps s'ouvrait au lieu de l'Appel).
  function appelSurCorps(sel) {
    if ((sel.proprio !== JOUEUR && sel.proprio !== 0) || sel.gisement < 0) return false;   // 0 : le sol (PROPRIO_LIBRE)
    for (const c of sel.candidats) if (c.genre !== 'structure') return false;
    return true;
  }

  // (J2, décision 91 a) L'appui long d'un doigt, rien d'ouvert, quand la feuille du corps (une structure du joueur) est
  // parmi les candidats : ce qu'un toucher y ouvrirait, sans l'Appel (la loupe si les candidats sont serrés, sinon la
  // feuille du premier), à la place de la lecture ; rend vrai s'il a ouvert quelque chose.
  function feuilleDuCorps(sx, sy) {
    if (!vue || pioche || fantome || lame || feuille || loupe || question) return false;
    const w = pointVise(camera, sx, sy), sel = j2 ? choisirTout(vue, w, camera.echelle, aimant()) : choisir(vue, w, camera.echelle, aimant());
    const b = sel.candidats.length === 0 ? brasMort(w, Math.max(PORTEE_BRAS, aimant() / camera.echelle)) : null, m = b !== null ? b.y * vue.W + b.x : sel.candidats.length === 0 ? celluleDuBras(w, 0) : -1;
    if (m >= 0 && relireBras(vue, m % vue.W, Math.floor(m / vue.W)).refus !== 'part') { ouvrirBras(m, w); return true; }   // (T2b-1b, 5) un bras fin, sous un doigt ; (257) un bras vivant, sous lui
    if (!sel.candidats.some(c => c.genre === 'structure' || c.genre === 'epingleRivale')) return false;   // (T2b-1b) l'épingle d'une rivale : le toucher, sur un flocon, y pose ton Appel
    ouvrirSous(sx, sy, w, sel);
    return true;
  }

  // (décision 211 a) Ce qu'un toucher donnerait, lu sans rien faire : `faire` le fait, `appel` est la cible de l'Appel qu'il demande, ou null, `couture` celle dont il ouvrirait la feuille,
  // ou null. Le clic et son aperçu lisent la même réponse : le trait paraît si et seulement si le clic demande un Appel.
  const effet = (faire, appel = null, couture = null) => ({ faire, appel, couture });
  // (T2b-24) Des formes de ton corps à l'aimant, et rien d'autre : la cellule de ton corps relié sous le doigt, ou tout contre lui, passe avant celles qui ne sont pas sous lui (dispute.js). Null : pas de cellule, comme avant
  function lireFormes(sx, sy, w, sel, tout) {
    if (!j2 || sel.candidats.length === 0 || !sel.candidats.every(c => c.genre === 'structure')) return null;
    const m = brasRelie(w); if (m < 0) return null;
    const q = formesSousLeDoigt(vue, w, camera.echelle, sel.candidats, m, genre === 'croix' ? true : undefined);
    if (q.candidats.length === 0) return effet(() => ouvrirBras(m, w, enPuces(sel, tout, w)));
    return effet(() => { if (q.loupe) ouvrirLoupe(sx, sy, q.candidats); else ouvrirSous(sx, sy, w, { ...sel, candidats: q.candidats }, tout); });
  }
  // dans la loupe, à son échelle : le doigt est-il sur une cellule d'un bras, et sur aucune des formes de ton corps ?
  function brasSous(w, echelle, sel) {
    const m = celluleDuBras(w, 0); return m >= 0 && relireBras(vue, m % vue.W, Math.floor(m / vue.W)).refus !== 'part' && formesSousLeDoigt(vue, w, echelle, sel.candidats.filter(c => c.genre === 'structure'), m, true).candidats.length === 0;
  }
  // la cellule de brasPres, si elle tient à un de tes cœurs ; −1 sinon
  // (un flocon ou une tache à l'aimant n'y change rien : la forme passait déjà avant eux, et la fiche du bras a [Appel ici])
  function brasRelie(w) { const m = brasPres(w, true); return m >= 0 && relireBras(vue, m % vue.W, Math.floor(m / vue.W)).refus !== 'part' ? m : -1; }
  // Un toucher sans état ouvert, au point de l'écran (sx, sy) : la loupe, la feuille du premier candidat, ou le sol.
  function toucherRien(sx, sy) { lireRien(sx, sy).faire(); }
  const sousMontre = (i, w) => { const c = gisementDe(vue, i) >= 0 ? { x: i % vue.W, y: Math.floor(i / vue.W), typeAppel: 'gisement' } : floconDessine(vue, w.x, w.y, w); return c !== null && montre(c); };
  function lireRien(sx, sy) {
    const w = pointVise(camera, sx, sy), tout = choisir(vue, w, camera.echelle, aimant());
    // (153 e) le mot « Azur » passe avant la carte, comme toute étiquette (163 c) ; l'anneau, après une épingle ou un cœur
    if (j2 && surAzur(sx, sy, false)) return effet(choisirAzur);
    const m = nommee(sx, sy, w); if (m !== null && m.c !== null && m.e !== SIGNE_DU_COEUR) return effet(() => ouvrirFeuille(m.c, [m.c]));   // comme toucherEtiquette ; son cœur, à la ligne d'après
    if (m !== null && m.e.genre === 'rupture') { const c = lireCroix(m.e.ax, m.e.ay, pointVise(camera, m.e.ax, m.e.ay)); if (c !== null) return c; }   // (238 d) toucher « Bras coupé », c'est toucher sa croix
    const k = coeurDessous(sx, sy, w, camera.echelle, tout.candidats); if (k !== null) return k;   // (220)
    const due = tout.candidats[0]?.genre === 'epingle' ? null : attendueSous(w); if (due !== null) return effet(() => { ouvrirAttendue(due); garderSol(w, camera.echelle); });   // (T2b-11) une épingle posée passe avant
    // (163 a) la rivale là où on la voit ; visée par rien, elle cède à ce qui est sous le doigt
    const r = rivaleSous(sx, sy, w, tout.candidats), sel = sansRivale(tout), g = tout.candidats.length > 0 ? tout.candidats[0].genre : '';
    const e = lireDispute(sx, sy, w, r !== null ? tout : sel, r); if (e !== null) return e;   // (260 e)
    if (r !== null) return effet(() => ouvrirRivale(r, w, camera.echelle, tout.candidats));
    const d = douteuse(w, camera.echelle, tout.candidats, dansAnneau(sx, sy)); if (d !== null) return effet(() => ouvrirDouteuse(d, w, camera.echelle, tout.candidats));   // (164 a)
    const formes = sel.candidats.every(c => c.genre === 'structure'), croisee = formes ? lireCroix(sx, sy, w) : null;   // (T2b-1b, 4)
    if (croisee !== null) return croisee;
    if (formes) { const h = lirePlaie(w); if (h !== null) return h; }   // (266 d) le sol haché, sous le doigt même : avant le bras d'à côté, que l'aimant prendrait
    if (j2 && azurToile !== null && azurToile.repere && surAzur(sx, sy, g !== 'epingle' && g !== 'epingleRivale' && g !== 'coeur')) return effet(choisirAzur);
    const mort = formes ? brasMort(w) : null;   // (T2b-1b, 5) sur un flocon vide aussi : il n'y a plus rien à y appeler
    if (mort !== null && sel.candidats.length === 0) return effet(() => ouvrirBras(mort.y * vue.W + mort.x, w));
    if (mort === null && j2 && appelSurCorps(sel) && (sel.proprio !== JOUEUR || sousMontre(sel.cellule, w))) return lireSol(w, camera.echelle);   // (257) un flocon vide sous une forme laisse passer sa feuille
    // (157 d) sur une part détachée, sans autre forme qu'une de ses structures : l'Appel qui la recoud (l'appui long ouvre la feuille)
    const couds = sel.gisement < 0 && formes && (vue.delieN >= 1 && bordARecoudre(vue, sel.cellule) >= 0 || passageVersPart(vue, sel.cellule) !== null) ? lireRecoudre(w) : null;
    if (couds !== null) return couds;
    return lireFormes(sx, sy, w, sel, tout) ?? (sel.candidats.length > 0 ? effet(() => ouvrirSous(sx, sy, w, sel, tout)) : lireSol(w, camera.echelle));
  }
  // (décision 154 f) la feuille d'une rivale, d'une de ses structures ou de ses épingles garde l'endroit touché, et la cible
  // qu'aurait eue un Appel touché là (le flocon à l'aimant près, sinon la cellule) : [Appel] l'envoie, offert (hud.js) et joué
  // tant que la cellule touchée est libre
  function garderSol(w, echelle) {
    doigt = { x: w.x, y: w.y }; poserPart();
    solTouche = { x: Math.floor(w.x), y: Math.floor(w.y), cible: cibleAppel(vue, w.x, w.y, echelle, aimant(), w), flocon: floconCouvert(vue, w) }; doigtSol = { w, echelle, aimant: aimant() };
    poserSol();
    const b = feuille.genre === 'structure' ? brasMort(w) : null; if (b !== null) feuille.branche = b;   // (T2b-1b, 5) son [Rétracter] rentre tout le bras mort
  }
  // (T2b-25) `doigtSol` : le doigt même, d'un toucher seulement ; tombé sur le sol, [Appel ici] passe devant (`premier` ; un toucher douteux, 164 a, l'y mettait déjà), et la fiche de ton corps, de ton cœur, d'un site ou d'une colonie l'a aussi (appel-ici.js)
  function poserSol() {
    const touche = doigtSol !== null && (!j2 || ouverte('appel'));   // (T2b-26, 271 d) à l'Éveil aussi : l'Appel y est la première notion
    if (solTouche !== null && feuilleDAutrui(feuille.genre)) feuille.sol = touche && solTouche.dabord !== true && surLeSol(vue, doigtSol.w, doigtSol.echelle, feuille) ? { ...solTouche, premier: true } : solTouche;
    else if (solTouche !== null && touche) { const s = solDeFiche(vue, doigtSol.w, doigtSol.echelle, feuille, solTouche.cible, doigtSol.aimant); if (s !== null) feuille.sol = s; }
    if (feuille.genre === 'rivale' && feuille.sol?.dabord !== true && surSonCoeur(vue, feuille.org, feuille.x, feuille.y)) feuille.sol = { ...feuille.sol, coeur: feuille.org };   // (212 a)
  }
  const direCoeurTenu = c => { if (coeurTenu && c.genre === 'coeur') dire('coeurFixe'); };   // (décision 190 h)
  // (Lot T2b-17, J2-55) Sans loupe, la feuille ouverte du premier coup nomme en puces ce qui est là. Plus de PUCES : une forme de ton corps, que l'appui long ouvre aussi, laisse sa place, la plus loin d'abord ;
  // l'épingle d'Azur, cinquième, n'en avait pas
  function tenirEnPuces(C) {
    for (let k = C.length - 1; k > 0 && C.length > PUCES; k--) if (C[k].genre === 'structure') C.splice(k, 1);
    return C.slice(0, PUCES);
  }
  const enPuces = (sel, tout, w) => tenirEnPuces([...sel.candidats, ...tout.candidats.filter(q => !sel.candidats.includes(q)), ...cedees(w, camera.echelle, tout.candidats)]);
  function ouvrirLoupe(sx, sy, candidats) {
    const r = LOUPE_RAYON;
    loupe = { x: sx, y: sy, cx: Math.min(Math.max(sx, r), Math.max(r, camera.largeurEcran - r)), cy: Math.min(Math.max(sy, r), Math.max(r, camera.hauteurEcran - r)), rayon: r, facteur: facteurLoupe(camera, j2), candidats: candidats.map(puceDe) };
  }
  // (T2b-20, 260 e) le sol libre sous le doigt et une épingle ou une rivale à côté : la loupe, et ses mots ; dans l'anneau de son cœur, c'est elle
  function lireDispute(sx, sy, w, sel, r) {
    const C = j2 && genre !== 'croix' && !dansAnneau(sx, sy) ? solDispute(vue, w, camera.echelle, sel, r, cibleAppel(vue, w.x, w.y, camera.echelle, aimant(), w)) : null;
    return C === null ? null : effet(() => { ouvrirLoupe(sx, sy, C); dire('loupe', { souche: C[0].genre === 'epingle' ? 0 : soucheDe(vue, C[0].org) }); });
  }
  // La loupe ou la feuille du premier candidat de la sélection `sel` au point (sx, sy) ; faux s'il n'y a aucun candidat. (163 a) `tout` : la
  // sélection avant sansRivale, dont la rivale à l'aimant garde sa puce sur la feuille de ton corps, plus près du doigt.
  function ouvrirSous(sx, sy, w, sel, tout = sel, sansLoupe = false) {
    // (S1-2c3, 161 e) la croix vise une cellule, sans aimant : rien à grossir ; sous elle, la loupe se rouvrait à chaque Entrée, sans issue
    if (!sansLoupe && genre !== 'croix' && loupeOuverte(sel, camera.echelle)) { ouvrirLoupe(sx, sy, sel.candidats); direCoeurTenu(sel.candidats[0]); return true; }
    if (sel.candidats.length > 0) {
      const c = sel.candidats[0];
      ouvrirFeuille(c, enPuces(sel, tout, w)); garderSol(w, camera.echelle);
      dernierToucher = c.genre === 'epingle' ? { numero: c.numero, x: sx, y: sy, t: instant } : null;   // (S1-1d) deux touchers : d'abord
      direCoeurTenu(c); return true;
    }
    return false;
  }

  // (décision 215 d) Les ciseaux d'une coupe annoncée, ou leur mot, sous le point de l'écran : le candidat qui les nomme, ou null. Plus loin d'eux que cette précision, une épingle à toi dessinée plus près passe avant.
  const tranchable = c => { if (c === undefined || c === null || c.genre !== 'epingleRivale') return false; epinglesRivales(vue, rivalesVues); const l = c.rang < rivalesVues.n ? rivalesVues.lignes[c.rang] : null; return l !== null && l.org === c.org && seTranche(l.genre, l.cible); };
  function ciseauxSous(sx, sy) {
    if (!j2 || vue === null || !ouverte('coupe') || coupeAnnoncee(vue) === null) return null;
    const w = pointVise(camera, sx, sy), m = nommee(sx, sy, w); if (m !== null) return tranchable(m.c) ? m.c : null;
    const C = choisir(vue, w, camera.echelle, aimant()).candidats, c = C.find(tranchable); if (c === undefined) return null;
    if (c.distance <= aimant()) return c;   // (236 d) à la précision de ce qui vise, l'annonce gagne : elle ne dure que six secondes. Forme d'avant : l'épingle, au doigt aussi
    return C.some(q => q.genre === 'epingle' && q.bord < Math.max(0, c.distance - RAYON_EPINGLE)) ? null : c;
  }
  // La Lame sur la cellule qui porte la coupe : l'ordre part tout de suite, ou la ligne dit pourquoi il ne part pas. En pause, le second toucher du même instant n'en prend pas un second.
  let pareeAu = null;
  const empeche = p => (p.raison !== 0 ? p.raison : libres() <= 0 ? RAISONS.aucunJeton : 0);
  function parer(c) {
    const p = parade(vue, c.org, c.x, c.y), raison = empeche(p);
    if (pareeAu !== null && pareeAu.tic === vue.tic && pareeAu.x === c.x && pareeAu.y === c.y) return true;
    if (raison !== 0) { refuserIci(COMMANDES.couper, refusParade(raison)); refus.paree = true; return false; }
    pareeAu = { tic: vue.tic, x: c.x, y: c.y }; feuille = null; tracee = false; soumettre(p.commande); return true;
  }
  function parerSous(sx, sy) { const c = ciseauxSous(sx, sy); if (c === null) return false; feuille = null; lame = false; boutTrait = null; dernierToucher = null; parer(c); return true; }

  function toucher(x, y) {
    if (!vue) { dire('ouverture'); return; }
    if (loupe === null && parerSous(x, y)) return;
    if (loupe) {
      const l = loupe;
      loupe = null;
      if (Math.hypot(x - l.cx, y - l.cy) > l.rayon) { if (!parerSous(x, y)) appelerEnFermant(x, y, 'feuilleFermee'); return; }   // dehors : la loupe se ferme ; (215 d) sur les ciseaux, la Lame part du même toucher
      // dedans : le point du monde sous le doigt, vu à l'échelle de la loupe
      const w = pointVise(camera, l.x + (x - l.cx) / l.facteur, l.y + (y - l.cy) / l.facteur), echelle = camera.echelle * l.facteur;
      // (lot I4c, 141 c) la loupe grossit la carte : l'épingle avec proposition y garde la place qu'elle a sur la carte
      const { choisi, selection } = sousLeDoigt(vue, w.x, w.y, echelle, aimant(), { j2, echelleCarte: camera.echelle, vise: w });
      const k = coeurDessous(x, y, w, echelle, selection.candidats);   // (220 d)
      // (163 a) comme hors d'elle ; (260 e) ouverte entre le sol et une rivale, c'est elle, sa structure en puce : sans la loupe, le premier toucher ouvrait sa feuille
      const cede = !choisi || choisi.genre === 'rivale' || (choisi.genre === 'structureAutre' && l.candidats[0].genre === 'rivale'), r = j2 && cede ? rivaleVisee(vue, w, echelle, aimant(), selection.candidats) : null;
      if (tranchable(choisi) && ouverte('coupe')) { parer(choisi); return; }   // (215 d)
      if (k !== null) { k.faire(); dernierToucher = null; } else if (r !== null) ouvrirRivale(r, w, echelle, selection.candidats);
      else if ((!choisi || choisi.genre === 'rivale') && toucherDouteux(w, echelle, selection.candidats, false)) return;   // (164 a)
      else if (j2 && choisi?.genre === 'structure' && brasSous(w, echelle, selection)) ouvrirBras(Math.floor(w.y) * vue.W + Math.floor(w.x), w, selection.candidats, echelle);   // (T2b-24) la cellule touchée, et non la forme d'à côté
      else if (choisi) { ouvrirFeuille(choisi, [choisi, ...selection.candidats.filter(c => c !== choisi)].slice(0, PUCES)); garderSol(w, echelle); direCoeurTenu(choisi); }
      else lireSol(w, echelle).faire();
      return;
    }
    if (question) {
      const q = question, w = pointVise(camera, x, y), sel = selectionner(vue, w.x, w.y, camera.echelle, aimant(), PORTEE_STRUCTURE, w);
      question = null;
      const m = nommee(x, y, w), c = sel.candidats[0]?.genre !== 'epingle' && m !== null && m.c !== null && m.c.genre === 'epingle' ? m.c : sel.candidats[0];   // (163 c) son numéro la nomme
      if (c && c.genre === 'epingle' && enPartance(c.numero)) { question = q; dire('questionDabord'); return; }   // (157 h) elle part déjà : la question attend une autre réponse
      if (c && c.genre === 'epingle') { repondre(c.numero, q); return; }
      if (m !== null && m.e.genre === 'demande') { question = q; dire('questionDabord'); return; }   // (S1-2c2) son « ? » se lit : l'ordre est déjà demandé là
      // (163 c) un mot de la carte ouvre la feuille de ce qu'il nomme ; (164 a) un toucher douteux aussi ; (contre-s1-2c1.md, D2) la question que l'un ou l'autre recouvre revient, aucun ordre ne se perd
      if (m !== null && m.c !== null) { questionGardee = q; toucherEtiquette(x, y, w); return; }
      if (toucherDouteux(w, camera.echelle, choisir(vue, w, camera.echelle, aimant()).candidats, dansAnneau(x, y))) { questionGardee = q; return; }   // (164 a)
      if (q.jalons !== undefined) { question = q; quitterQuestion(); return; }   // (161 c) l'esquisse n'est pas perdue : elle redevient armée
      const v = viseeSous(x, y);
      if (v !== null && v.nette) appel(v.cible); else dire('questionFermee');
      return;
    }
    if (feuille) {
      // (S1, § 3.2) le second de deux touchers rapides au même point, sur une épingle : « d'abord »
      const d = dernierToucher; dernierToucher = null;
      if (dabordOuvert && d !== null && feuille.genre === 'epingle' && feuille.numero === d.numero && instant - d.t <= DOUBLE_TOUCHER && Math.hypot(x - d.x, y - d.y) <= JEU_DOUBLE) { if (!mettreDabord(d.numero)) feuille = null; return; }   // refusé, la feuille se ferme, et le refus reste écrit
      const n = feuille.genre === 'epingle' ? feuille.numero : VIDE;
      feuille = null; appelerEnFermant(x, y, 'feuilleFermee', n); return;
    }
    toucherRien(x, y);
  }
  // la commande qui remplace l'épingle `numero` par la cible `q` de la question, avec son ordre s'il est « tenir » (S1-1b)
  const remplacement = (numero, q) => (q.ordre === 'tenir' ? { type: 'remplacer', epingle: numero, x: q.x, y: q.y, ordre: 'tenir' } : { type: 'remplacer', epingle: numero, x: q.x, y: q.y });
  const monde = (x, y) => { const w = versMonde(camera, x, y); return [w.x, w.y]; };
  // (décision 211 a) le sol nu, sous la souris : ni un corps, ni un flocon, ni une tache. Sa carte ne disait que « Hors de ton corps », là où l'on veut voir l'Appel qu'on va poser
  // (204-4 et 206, à la réunion) un signe de la carte posé là n'est pas du sol nu : `motSous` (signes.js, phraseSous), ce qu'il dit au point (sx, sy), ou null
  function solNu(sx, sy) {
    if (vue === null) return false;
    const [x, y] = mondeEntier(sx, sy), i = y * vue.W + x;
    return proprioSous(x, y) === PROPRIO_LIBRE && gisementDe(vue, i) < 0 && tacheDe(vue, i) < 0 && motSous(sx, sy) === null;
  }

  // ---------------------------------------------------------------- la vue et le temps

  function palier(pas, x, y) { changerPalier(camera, pas, x, y); loupe = null; }

  function basculerPause() {
    arretDeLaPage = false;
    if (vitesse > 0) { memoire = vitesse; vitesse = 0; } else { vitesse = memoire; partirReglages(); }
    regler(vitesse);
  }
  function choisirVitesse(v) { arretDeLaPage = false; retour = 0; vitesse = v; memoire = v; if (v > 0) partirReglages(); regler(v); }
  function vitesseSuivante() {
    arretDeLaPage = false;
    if (passable()) { retour = vitesse; vitesse = VITESSES.at(-1); memoire = vitesse; regler(vitesse); return; }
    retour = 0;
    if (vitesse === 0) vitesse = memoire;
    else vitesse = VITESSES[(VITESSES.indexOf(vitesse) + 1) % VITESSES.length];
    memoire = vitesse; partirReglages();
    regler(vitesse);
  }
  // (T3-3, décision 242 c) rien de neuf depuis deux pouls (calme.js) : le bouton du temps donne × 4 d'un coup ; au premier événement, le jeu reprend la vitesse d'avant (`retour`, 0 sans elle). Une vitesse que le
  // joueur choisit lui-même reste la sienne
  let rienDeNeuf = false, retour = 0;
  const passable = () => rienDeNeuf && vitesse > 0 && vitesse < VITESSES.at(-1);
  function calme(oui) {
    if (oui === rienDeNeuf) return;
    rienDeNeuf = oui; version++;
    if (!oui && retour > 0) { memoire = retour; if (vitesse > 0) { vitesse = retour; regler(vitesse); } retour = 0; }
  }
  // La rotation du bouton Lentille : aucune (0), Flux (1), puis (J2) Solidité (2) et (J3, § 2.2) Besoins (3), chacune
  // seulement si le lieu l'ouvre ; une lentille fermée est sautée.
  // (lot I2) puis Traces (4), si le lieu l'ouvre ('traces' ou 'tracesComplete')
  const lentilleOuverte = k => k < LENTILLES || (k === 2 && j2 && solidite > 0) || (k === LENTILLE_BESOINS && j2 && besoins) || (k === LENTILLE_TRACES && j2 && traces);
  // (T2b-11, le huitième joueur neuf) allumée, elle s'éteint au premier coup ; éteinte depuis moins de RETOUR_LENTILLE ms, un coup de plus ouvre la suivante ; plus tard,
  // la même se rallume. Forme d'avant : chaque coup passait à la suivante, la nuit après la dernière, et l'éteindre ouvrait d'abord la Solidité
  let derniereLentille = 1, eteinteA = -Infinity;
  function toucherLentille() {
    if (lentille > 0) { derniereLentille = lentille; lentille = 0; eteinteA = instant; return; }
    lentille = derniereLentille;
    if (instant - eteinteA < RETOUR_LENTILLE) do lentille = lentille % LENTILLE_TRACES + 1; while (!lentilleOuverte(lentille));
    if (lentille === 1) compte.ouverturesFlux++;
  }

  function action(nom, phase, maj) {
    if (nom === 'lent') {
      if (phase === 'bas') { lents++; if (lents === 1) ralentir(true); }
      else if (phase === 'haut' && lents > 0) { lents--; if (lents === 0) ralentir(false); }
      return;
    }
    if (phase !== 'bas') return;
    if (nom === 'annuler') fermerHaut();
    else if (nom === 'pause') basculerPause();
    else if (nom === 'lentille:suivante') toucherLentille();
    // (S1, § 3.2) les épingles au clavier ; rien pendant un aperçu ou la pioche, sauf Entrée qui confirme l'aperçu
    else if (nom === 'valider') valider(maj);
    else if (nom === 'croix') poserCroix();
    else if (nom === 'dabord') toucheDabord();
    else if (nom === 'epingle:suivante' || nom === 'lever') {
      if (fantome || pioche || !vue) return;
      if (nom === 'lever') leverVisee(); else parcourir(maj ? -1 : 1);
    }
    // (161 e) les touches des cases que la table du J2 n'a pas (ordres.js, `code`), et Retour arrière
    else if (nom.startsWith('ordre:')) ordonner(nom.slice(6));
    else if (nom === 'oterJalon') oterJalon();
    else if (nom.startsWith('raccourci:')) {
      const n = Number(nom.slice(10));
      if (n >= 1 && n <= VITESSES.length) choisirVitesse(VITESSES[n - 1]);
    }
  }

  // ---------------------------------------------------------------- les gestes reçus

  // ---------------------------------------------------------------- (J2) les gestes de la table du § 6.2

  let consommeVue = false, consommeCoupe = false;
  const mondeEntier = (x, y) => { const w = versMonde(camera, x, y); return [Math.floor(w.x), Math.floor(w.y)]; };
  const proprioSous = (cx, cy) => (vue && cx >= 0 && cy >= 0 && cx < vue.W && cy < vue.H ? vue.proprio[cy * vue.W + cx] : -1);
  const etrangere = p => p >= 2 && p <= 4;

  // Une coupe tracée de (sx0, sy0) à (sx1, sy1) à l'écran : son fantôme, ou rien si elle ne passe à moins de RAYON_COUPE d'aucune
  // cellule (décision 91 a, J2-60 ii : l'écran suit la règle, qui coupe dans P.rayonCoupe). (Décision 236 a) Quel corps elle coupe : offre.js, coupeDuTrait.
  // (décision 155 g, D6) Le tracé lit le même refus que la commande (offre.js, refusCoupe) : refusé, il ne lance rien et la ligne dit
  // où couper ; dans le vide, elle le dit aussi. Formes d'avant : un aperçu, [Confirmer], puis « Refus : hors du territoire » ;
  // et rien, sans un mot.
  // (240 c) `{ coupe, envers }`, ou null ; `envers` : la Lame part de l'autre bout du tracé
  function coupeSous(sx0, sy0, sx1, sy1) {
    const s = traitSuivi(sx0, sy0, sx1, sy1); if (s !== null) return s;
    const [x0, y0] = mondeEntier(sx0, sy0), [x1, y1] = mondeEntier(sx1, sy1); return coupeEntre(x0, y0, x1, y1);
  }
  // (Décision 236 d : ce que l'écran propose, un doigt l'obtient) Un tracé dont les deux bouts tombent à AIMANT_DOIGT px de ceux du trait proposé est ce trait, à la case près,
  // dans un sens ou dans l'autre (`envers`). Null ailleurs. Forme d'avant : les cases du doigt ; à 8 px près, son cœur mangeait encore vingt-six fois sur vingt-huit. La croix du clavier vise sa case, sans aimant.
  function traitSuivi(sx0, sy0, sx1, sy1) {
    const r = genre === 'croix' ? 1 : AIMANT_DOIGT;
    for (const c of [proposee, suivie]) {
      if (c === null || (c !== proposee && vue && refusCoupe(vue, c) !== 0)) continue;
      const a = versEcran(camera, c.x0 + 0.5, c.y0 + 0.5), b = versEcran(camera, c.x1 + 0.5, c.y1 + 0.5), pres = (p, x, y) => Math.hypot(p.x - x, p.y - y) <= r;
      if (pres(a, sx0, sy0) && pres(b, sx1, sy1)) return { coupe: c, envers: false };
      if (pres(b, sx0, sy0) && pres(a, sx1, sy1)) return { coupe: c, envers: true };
    }
    return null;
  }
  // (240 c) un trait à travers les ciseaux d'une coupe annoncée la pare, d'un bout ou de l'autre (parer.js, paradeTracee) ; sinon, le corps que ce trait coupe
  function coupeEntre(x0, y0, x1, y1) {
    if (!vue || (x0 === x1 && y0 === y1)) return null;
    const t = { x0, y0, x1, y1 }, p = paradeTracee(vue, t); if (p !== null) return p;
    const c = coupeDuTrait(vue, t); return c === null ? null : { coupe: c, envers: false };
  }
  // le trait de la Lame est plein, ou en tirets là où la coupe serait refusée ; dans le vide, il reste plein : il n'a pas fini
  // (décision 224 a) et il s'arrête où la Lame s'arrêtera : `de` et `a`, ses parts qui coupent (trace-lame.js) ; relu à chaque trame, ta portée bouge avec ton corps
  function partsDuTrait(s) {
    if (s === null) return { valide: true, de: 0, a: 1 };
    const c = s.coupe, court = traitALaPortee(vue, c), de = court?.de ?? 0, a = court?.a ?? 1; return { valide: auCompte(refusCoupe(vue, c), c) === 0, de: s.envers ? 1 - a : de, a: s.envers ? 1 - de : a };
  }
  const rubanLame = g => ({ x0: g.x0, y0: g.y0, x: g.x, y: g.y, genre: 'lame', ...partsDuTrait(vue ? coupeSous(g.x0, g.y0, g.x, g.y) : null) });
  function relireTrait() {
    if (ruban !== null && ruban.genre === 'lame') ruban = rubanLame(ruban);
    if (boutTrait !== null && croix !== null && vue) boutTrait = { x: boutTrait.x, y: boutTrait.y, ...partsDuTrait(coupeEntre(boutTrait.x, boutTrait.y, croix.x, croix.y)) };
  }
  // (236 d) Le trait proposé sous le point de l'écran, touché sans être tracé : le même. Un trait de 24 px que le doigt prend à 12 px près d'un bout et de l'autre ne bouge parfois pas assez pour un tracé.
  function traitTouche(x, y) {
    if (proposee === null) return false;
    const a = versEcran(camera, proposee.x0 + 0.5, proposee.y0 + 0.5), b = versEcran(camera, proposee.x1 + 0.5, proposee.y1 + 0.5), u = b.x - a.x, v = b.y - a.y, t = Math.max(0, Math.min(1, ((x - a.x) * u + (y - a.y) * v) / (u * u + v * v)));
    if (Math.hypot(a.x + t * u - x, a.y + t * v - y) > aimant()) return false;
    coupeTracee(a.x, a.y, b.x, b.y); return true;
  }
  function coupeTracee(sx0, sy0, sx1, sy1) {
    const c = coupeSous(sx0, sy0, sx1, sy1)?.coupe ?? null, raison = c === null ? RAISONS.invalide : auCompte(refusCoupe(vue, c), c);
    // (décision 157 k, N9) un trait mal placé se retrace : la Lame reste armée, et le refus le dit. Avant, elle se rangeait sans un mot,
    // et le trait suivant posait un Appel
    // (essai I7) son cœur qui l'arrête avant toute cellule, vu avant de rien lancer, aussi : la ligne dit de tracer plus loin de lui
    lame = (malPlacee(raison) || raison === RAISONS.coeur) && arme === null;   // (161) un ordre armé et la Lame ne le sont jamais ensemble
    // (décision 236 b) sans Appel libre, un trait qui croise les deux corps garde la rivale, et son aperçu le dit : le bouton d'à côté change de corps, l'écran jamais tout seul
    const autre = c === null ? null : autreCorps(vue, c);
    if (raison !== 0 && !(raison === RAISONS.aucunJeton && autre !== null)) { if (vue) refuserIci(COMMANDES.couper, raison); return; }
    feuille = null; tracee = true;
    lancer(c, null, autre);
  }
  // un trait refusé pour sa place se retrace, ou le même dans quelques secondes (décision 172 c, une Morsure qui n'a pas pris) ; un refus de jeton ou de cœur, non
  const malPlacee = raison => raison === RAISONS.invalide || raison === RAISONS.horsTerritoire || raison === REFUS_ECRAN.courte || morsurePasPrise(raison);
  // (décision 160 b) Le trait que l'aperçu ou la règle refuse pour sa place (une Morsure posée, l'écran ne juge pas le lieu : offre.js) :
  // la Lame redevient armée, si rien d'autre ne s'est ouvert depuis. Avant, l'écran la disait armée et le trait suivant posait un Appel.
  function rearmer(commande, raison) {
    if (commande === COMMANDES.couper && tracee && malPlacee(raison) && feuille === null && fantome === null && pioche === null && question === null && arme === null) lame = true;
  }

  function recevoirJ2(g) {
    switch (g.type) {
      case 'toucher':
        if (pioche) { dire('piocheDabord'); return true; }
        if ((fantome || lame) && ciseauxSous(g.x, g.y) !== null) { if (fantome) annuler(); parerSous(g.x, g.y); return true; }   // (215 d) l'annonce ne dure que six secondes : son geste ne demande pas deux touchers
        if (fantome) { annuler(); if (vue) direFermeture(g.x, g.y, 'apercuFerme'); return true; }
        if (lame && traitTouche(g.x, g.y)) return true;
        if (lame) { lame = false; if (vue) direFermeture(g.x, g.y, 'lameRangee'); return true; }
        // (161 c) Maj + clic : un jalon, sans la barre ; (161 b) un ordre armé part vers le point touché
        if (question === null && loupe === null && majClic && caseMaj !== null && (arme === null || arme === caseMaj)) { if (arme === null) ordonner(caseMaj); majRoute = true; }
        if (arme !== null && question === null && loupe === null) { donner(g.x, g.y); return true; }
        if (attenteCible()) { cibleCoeur(g.x, g.y); return true; }
        if (attenteRemplacer()) { cibleRemplacer(g.x, g.y); return true; }
        return false;
      case 'intention:debut':
        ordreTenir = false; relache = null;   // (S1-1b) un ordre armé ne passe pas au glisser suivant
        if (pioche) { consomme = true; return true; }
        if (arme !== null) { consomme = false; feuille = null; return true; }   // (161 b) le glisser donne l'ordre armé : pas de ruban, son aperçu
        return false;   // (décision 155 b) un aperçu ou l'attente d'une cible se ferme, et l'ordre part (recevoir)
      case 'intention:bouge':
        if (consomme || !vue) return true;
        viserEn(g.x, g.y);
        if (arme === null) majRuban(g.x0, g.y0, g.x, g.y);
        return true;
      case 'intention:fin':
        pointe = null;
        if (!consomme && vue && arme !== null) donner(g.x, g.y);
        else if (!consomme && vue) relacher(ruban?.x0 ?? g.x, ruban?.y0 ?? g.y, g.x, g.y);
        else if (consomme && pioche) dire('piocheDabord');
        ruban = null; versCorps = null; consomme = false; ordreTenir = false;
        return true;
      case 'vide:bouge': if (pioche) pioche.defilement += g.dy; return true;
      case 'vue:debut':
        pincement = false; consommeVue = false;
        if (pioche) return true;
        if (fantome) { annuler(); consommeVue = true; return true; }
        feuille = null;   // (245 c) elle se ferme, et la vue suit le doigt du même geste ; avant, ce glissement ne faisait que la fermer
        return true;
      case 'vue:bouge':
        if (consommeVue) return true;
        if (pioche) { pioche.defilement += g.dy; return true; }
        return false;
      case 'vue:fin':
        if (consommeVue || pioche) { consommeVue = false; pincement = false; return true; }
        return false;
      case 'coupe:debut':
        consommeCoupe = false;
        if (pioche) { consommeCoupe = true; return true; }
        if (fantome) annuler();   // (décision 155 b) la coupe tracée remplace l'aperçu
        if (feuille) feuille = null;
        ruban = { x0: g.x, y0: g.y, x: g.x, y: g.y, genre: 'lame', valide: false, de: 0, a: 1 }; suivie = proposee;
        return true;
      case 'coupe:bouge':
        if (!consommeCoupe) ruban = rubanLame(g);
        return true;
      case 'coupe:fin':
        if (!consommeCoupe) coupeTracee(g.x0, g.y0, g.x, g.y); else if (pioche) dire('piocheDabord');
        ruban = null; consommeCoupe = false;
        return true;
      case 'coupe:annule': ruban = null; consommeCoupe = false; return true;
      case 'action':
        if (g.phase !== 'bas') return g.nom !== 'lent';   // seule la touche « lent » a un relâcher (action)
        if (g.nom === 'lame') { bouton('lame'); return true; }
        if (g.nom === 'pouls') { bouton('pouls'); return true; }
        if (g.nom === 'tenir') { ordonnerTenir(); return true; }
        if ((pioche || fantome) && (g.nom === 'pause' || g.nom.startsWith('raccourci:'))) return true;
        if (pioche && g.nom === 'lentille:suivante') return true;
        return false;
      default: return false;
    }
  }

  // (S1, § 3.2) le glisser gauche de la souris parti hors du corps : il ferme l'état le plus haut et dit pourquoi il ne
  // donne rien (155 b) ; la vue ne bouge jamais
  let consommeVide = false;
  const EFFACENT = new Set(['toucher', 'intention:debut', 'vide:debut', 'vue:debut', 'coupe:debut']);
  function recevoir(g) {
    if (g.type !== 'survol' || lecture !== null) version++;   // (211-2) la souris qui court ne refait pas la carte : ce qu'elle change, l'aperçu ou un ordre visé, le dit (majVisee)
    if (EFFACENT.has(g.type)) message = null;
    if (g.type === 'survol') { survole = { x: g.x, y: g.y }; viserEn(g.x, g.y); } else if (g.type === 'survol:fin') { survole = null; pointe = null; }
    if (g.type === 'vide:debut') { consommeVide = pioche !== null; glisseVide = !consommeVide && arme !== null; if (!consommeVide && ouvert()) fermerHaut(); return; }
    if (g.type === 'vide:annule') { consommeVide = false; glisseVide = false; pointe = null; return; }
    if (g.type === 'vide:fin') {
      // (161 b) un ordre armé part vers le point où le glisser finit ; sans lui, la forme d'avant : « Pars de ton corps »
      pointe = null;
      if (!consommeVide) { if (arme !== null && vue !== null) donner(g.x, g.y); else dire(vue === null ? 'ouverture' : 'depart'); }
      consommeVide = false; glisseVide = false; return;
    }
    if (j2 && recevoirJ2(g)) return;
    switch (g.type) {
      case 'toucher': toucher(g.x, g.y); break;
      case 'intention:debut':
        consomme = false; if (ouvert()) fermerTout();
        ruban = { x0: g.x, y0: g.y, x: g.x, y: g.y, valide: false };
        break;
      case 'intention:bouge':
        viserEn(g.x, g.y);
        if (ruban && vue) { const w = pointVise(camera, g.x, g.y); ruban = { x0: g.x0, y0: g.y0, x: g.x, y: g.y, valide: cibleAppel(vue, w.x, w.y, camera.echelle, aimant(), w) !== null }; }
        break;
      case 'intention:fin':
        if (!consomme && vue) {
          const w = pointVise(camera, g.x, g.y), c = cibleAppel(vue, w.x, w.y, camera.echelle, aimant(), w);
          if (c === null) direSansCible(g.x, g.y); else appel(versPart(c));
        }
        ruban = null; consomme = false; pointe = null;
        break;
      case 'intention:annule': ruban = null; versCorps = null; consomme = false; pointe = null; break;
      case 'vue:debut': pincement = false; break;
      case 'vue:bouge': deplacerCamera(camera, g.dx, g.dy); break;
      case 'vue:zoom':
        if (machine.etat() === 'pincement') { zoomerCamera(camera, g.facteur, g.x, g.y); pincement = true; pinceX = g.x; pinceY = g.y; loupe = null; }
        else {
          const l = Math.log(g.facteur);
          if (Math.sign(l) !== Math.sign(cumulMolette)) cumulMolette = 0;
          cumulMolette += l;
          if (Math.abs(cumulMolette) >= CRAN_PALIER - 1e-12) { palier(Math.sign(cumulMolette), g.x, g.y); cumulMolette = 0; }
        }
        break;
      case 'vue:fin':
        if (pincement) { allerAuPalier(camera, palierProche(camera), pinceX, pinceY); loupe = null; }
        pincement = false;
        break;
      case 'lecture:debut': case 'lecture:bouge':
        if (lectureConsommee) break;   // (J2) l'appui long a ouvert la feuille du corps : plus de lecture jusqu'à la levée
        if (g.type === 'lecture:debut') { compte.lectures++; lueDuCorps = corpsSous(g.x, g.y, aimant()); }
        lecture = { x: g.x, y: g.y, doigt: true };
        break;
      case 'lecture:fin':
        // (décision 155 b) un doigt resté posé sur le corps, puis glissé vers une cible : il lisait, et l'écran le dit
        if (lueDuCorps && !lectureConsommee && lecture !== null && vue !== null && !corpsSous(lecture.x, lecture.y, aimant()) && viseeSous(lecture.x, lecture.y) !== null) dire('lecture');
        lecture = null; lectureConsommee = false; lueDuCorps = false; break;
      case 'survol': if (lecture && !lecture.doigt) lecture = null; break;
      case 'survol:repos':
        if (arme !== null || solNu(g.x, g.y)) break;   // (161 b) un ordre armé a sa bulle de visée à cette place ; (211 a) le sol nu n'a rien à lire
        compte.lectures++; lecture = { x: g.x, y: g.y, doigt: false }; break;
      case 'survol:fin': if (lecture && !lecture.doigt) lecture = null; break;
      case 'action': action(g.nom, g.phase, g.maj === true); break;
      default: break;
    }
  }

  // ---------------------------------------------------------------- l'interface publique

  /** La vue de la dernière trame lue : les états dont la cible a disparu se ferment. */
  function trame(v) { parTrame = true; suivreTrame(v); if (lame) relireTrait(); parTrame = false; }
  function suivreTrame(v) {
    vue = v; boiteLue = false; version++;
    if (reglagesTenus !== null && v.tic > ticTenus) partirReglages();
    if (!ordonne) ordonne = dejaOrdonne(v);   // une partie reprise
    if (lecture !== null && !lecture.doigt && solNu(lecture.x, lecture.y)) lecture = null;   // (211 a) ce qu'on lisait n'y est plus
    if (v.tic !== ticVu) { ticVu = v.tic; enVol = 0; rendus = 0; attendus = AUCUN_ATTENDU; partis = AUCUN_ATTENDU; envoye = null; porteuseDue = -1; if (feuille !== null && feuille.cranChoisi !== undefined) feuille = { ...feuille, cranChoisi: undefined }; }
    oublierMorts(v);
    // (260 a, 2) une menace datée qui arrive prend la place de ce que l'écran répondait à un geste : un refus restait neuf secondes sur « Azur te coupe dans 2 s ». Celui d'un geste fait depuis reste (hud.js, à côté d'elle)
    if (menaceArrivee(v, menacesVues) && (refus !== null || message !== null)) { oublierRefus(); message = null; }
    // (172 b, 1) la feuille du doute : la cellule du doigt vient d'être prise, son Appel va à la plus proche encore libre
    if (feuille !== null && feuille.sol?.proche === true && feuille.sol.cible !== null) { const c = encoreLibre(feuille.sol.cible); if (c !== feuille.sol.cible) feuille = { ...feuille, sol: { ...feuille.sol, cible: c } }; }
    // (212 a) la feuille ouverte sur son cœur, et la Morsure qui l'attend, marchent avec lui tant qu'il est vu
    const suivi = feuille?.sol?.coeur !== undefined ? coeurVu(v, feuille.org) : null;
    if (suivi !== null && (suivi.x !== feuille.x || suivi.y !== feuille.y)) feuille = { ...feuille, ...suivi };
    if (jusquici?.coeur === true) Object.assign(jusquici, coeurVu(v, jusquici.cible));
    rendreLevees(v);
    rendreAppels(v);
    servirQuestion(v);
    rendreDabord(v);
    if (j2) trameJ2(v); else refusDuTic(v);
    if (nutriment > 0 && nutriment >= nutrimentsEnJeu(v)) nutriment = 0;   // (J3) un nutriment sorti du jeu : retour à S
    if (feuille) {
      if (feuille.genre === 'epingle' && !cherche(v.epingles, EP_LIGNES, EP_LARGEUR, EP_NUMERO, feuille.numero)) feuille = null;
      else if (feuille.genre === 'attendue') suivreAttendue(v);
      else if (feuille.genre === 'structure' && ligneStructure(v, feuille.numero, feuille.t) < 0) feuille = null;
      else if (feuille.genre === 'forme' && ligneForme(v, feuille.numero, feuille.t) < 0) feuille = null;
      else if (feuille.genre === 'coeur' && v.coeurs[feuille.rang * CO_LARGEUR + CO_X] < 0) feuille = null;
      else if (feuille.genre === 'gisement' && colonieDe(v, feuille.numero) < 0) feuille = null;   // (J3) la colonie disparue
      // (T2b-1b, 4) les deux bras se sont joints, ou plus rien ne les joindrait : la feuille de la croix se ferme
      else if (feuille.genre === 'rupture') { const c = v.proprio[feuille.y * v.W + feuille.x] === JOUEUR ? null : coutureMemo(feuille); if (c === null || c.refus !== null) feuille = null; else if (c !== feuille.couture) feuille = { ...feuille, couture: c }; }
      // (T2b-1b, 5) le bras est parti : sa feuille se ferme ; (257) il mène de nouveau quelque part, il pousse : elle le dit. Celle d'une forme garde la forme
      else if (feuille.genre === 'branche') { const b = relireBras(v, feuille.x, feuille.y); if (b.refus === 'part') feuille = null; else if (b.appels !== feuille.appels) feuille = { ...feuille, ...b }; }
      else if (feuille.genre === 'plaie') { if (offrePlaie(v, feuille.x, feuille.y, PLAIE) === null) feuille = null; }   // (266 d) fermée, ou ton corps ne la touche plus
      else if (feuille.genre === 'structure' && (feuille.branche ?? null) === null) poserPart();   // (T3-2) ton cœur a marché
      else if (feuille.genre === 'structure') { const b = feuille.branche, n = longueurMorte(v, b.x, b.y); if (n !== b.n) feuille = { ...feuille, branche: n === 0 ? null : { ...b, n } }; }
      // (lot I3) le site disparu, ou une autre piste sur sa ligne : la feuille se ferme ; voué, il passe à la feuille de l'organe
      else if (feuille.genre === 'site' || feuille.genre === 'organe') {
        const l = siteDe(v, feuille.numero, ligneSite);
        if (l === null || l.piste !== feuille.piste) feuille = null;
        else { const g = l.etat <= ETATS_SITE.mur ? 'site' : 'organe'; if (g !== feuille.genre) feuille = { ...feuille, genre: g }; }
      }
    }
    rendreQuestion();
  }
  // (J2) La pioche ouverte par la trame (champ 29) passe avant tout ; à coeurAMerci dont l'attaquante est le joueur, la
  // feuille Traiter s'ouvre seule et le jeu se met en pause (une fois par tic).
  let ticMerci = -1, piochePassable = false;
  // (lot I3, J3-95) le dernier refus annoncé (raisons RAISONS_ANNONCEES) : { commande, raison, tic }, gardé DUREE_REFUS tics
  let refus = null;
  const menacesVues = { n: 0, dates: undefined };
  // (sprint S1, lot S1-1d, § 3.3 point 10) les réglages choisis que la trame n'a pas encore pris : { paramètre: valeur } ; un choix
  // s'efface quand le tableau de bord (champ 29) le suit, quand la logique le refuse, ou après deux pouls
  let reglages = null, reglagesTic = -1;
  // (décision 245 c) à l'arrêt, un choix ne part pas : il attend la reprise, et se reprend jusque-là. Ceux qui attendent sont dans `reglages` comme les autres, et ici : { paramètre: valeur }. Avant, il partait
  // aussitôt, et verrouillait son réglage trente secondes : un doigt qui voulait lire « Franc » l'avait choisi, et ne pouvait plus revenir
  let reglagesTenus = null, ticTenus = -1;
  const COLONNES_REGLAGE = { cran: TB_CRAN, curiosite: TB_CURIOSITE, garde: TB_PHI_COEUR };
  // (contre-s1-1d.md, m2) la fin du verrou de chaque réglage (tic). Le tableau de bord n'en porte qu'une, la plus lointaine des
  // trois (trame.js, TB_VERROU) : quand elle avance, elle est celle du réglage que ce contrôle vient de demander et que sa
  // colonne suit, ou dont la colonne a changé. D'un verrou déjà là à la première trame, ou quand le tic recule, on ne sait pas
  // duquel il est : les trois portent cette fin (`finCommune`), et l'écran laisse la règle répondre.
  const verrous = { cran: -1, curiosite: -1, garde: -1 }, colonnes = { cran: 0, curiosite: 0, garde: 0 }, PARAMETRES = Object.keys(COLONNES_REGLAGE);
  let finVerrou = -1, finCommune = -1, ticVerrous = -1;
  const pres = (a, b) => Math.abs(a - b) <= 1e-3;
  function verrousDuTic(v) {
    const T = v.tableauBord, fin = T[TB_VERROU];
    if (ticVerrous < 0 || v.tic < ticVerrous) {
      finCommune = fin;
      for (let k = 0; k < 3; k++) verrous[PARAMETRES[k]] = fin;
    } else if (fin > finVerrou) {
      for (let k = 0; k < 3; k++) {
        const p = PARAMETRES[k], x = T[COLONNES_REGLAGE[p]];
        if (!pres(x, colonnes[p]) || (reglages !== null && reglages[p] !== undefined && pres(x, reglages[p]))) verrous[p] = fin;
      }
    }
    for (let k = 0; k < 3; k++) colonnes[PARAMETRES[k]] = T[COLONNES_REGLAGE[PARAMETRES[k]]];
    finVerrou = fin; ticVerrous = v.tic;
  }
  // le réglage p refuserait-il un choix à la commande qui part maintenant ? (elle joue au tic suivant) Un choix qui attend la reprise ne le verrouille pas
  const parti = p => reglages !== null && reglages[p] !== undefined && reglagesTenus?.[p] === undefined;
  const verrouille = p => vue !== null && (parti(p) || (verrous[p] !== finCommune && verrous[p] - vue.tic > 1));
  // la fin de son verrou, que le refus dit ; parti à l'instant, la trame ne l'a pas encore
  const finDuVerrou = p => (parti(p) ? reglagesTic + VERROU_REGLAGE : verrous[p]);
  function oublierReglage(p) { const { [p]: _, ...reste } = reglages, { [p]: __, ...tenus } = reglagesTenus; reglages = Object.keys(reste).length > 0 ? reste : null; reglagesTenus = Object.keys(tenus).length > 0 ? tenus : null; }
  // le temps repart (ou un tic a passé : une page qui avance à la main) : les choix de l'arrêt partent, dans l'ordre du panneau
  function partirReglages() {
    if (reglagesTenus === null) return;
    const q = reglagesTenus; reglagesTenus = null; reglagesTic = Math.max(0, ticVu); version++;
    for (const p of PARAMETRES) if (q[p] !== undefined) soumettre({ type: 'regler', parametre: p, valeur: q[p] });
  }
  function reglagesDuTic(v) {
    if (reglages === null) return;
    const reste = {};
    let n = 0;
    if (v.tic >= reglagesTic && v.tic - reglagesTic < 120) {
      for (const p of Object.keys(reglages)) if (reglagesTenus?.[p] !== undefined || Math.abs(v.tableauBord[COLONNES_REGLAGE[p]] - reglages[p]) > 1e-3) { reste[p] = reglages[p]; n++; }
    }
    if (n < Object.keys(reglages).length) { reglages = n > 0 ? reste : null; version++; }
  }
  const reponseAttendue = (commande, tic) => { const t = soumisesAu.get(commande); return t !== undefined && tic > t && tic - t <= FENETRE_REFUS; };
  // (158 d) la cause d'un Relier refusé après coup, que l'écran dit comme son aperçu : 34 la porte seize fois au-dessus de l'organisme, 33
  // porte les cellules d'un passage trop long (plus de RELIER_MAX) ; le refus d'une Route ou d'un Tenir n'en porte pas
  function causeRelier(commande, raison, a3) {
    if (commande !== COMMANDES.appeler) return null;
    if (raison === RAISONS.ordreInvalide && a3 >= 16) return { relier: { cause: a3 >> 4, cellules: 0 } };
    return raison === RAISONS.jalonHorsDePortee && a3 > RELIER_MAX ? { relier: { cause: CAUSES_RELIER.loin, cellules: a3 } } : null;
  }
  // le refus du joueur, celui de la trame ou celui que la séance prévoit (254 b 4) ; `a3` : ce que l'événement en porte
  function poserRefus(a1, raison, a3, tic) {
    refus = { commande: a1, raison, detail: raison === RAISONS.plaieFraiche || raison === RAISONS.rivaleDevant ? a3 : a1 === COMMANDES.regler && raison === RAISONS.verrou ? vue.tableauBord[TB_VERROU] : 0, tic, ...causeRelier(a1, raison, a3) }; message = null;
    if (a1 === COMMANDES.regler) reglages = reglagesTenus;
    rearmer(a1, raison);
  }
  function refusDuTic(v) {
    for (let r = 0; r < EV_LIGNES; r++) {
      const b = r * EV_LARGEUR;
      // (lot I3b, décision 106 d) a3 porte l'organisme d'un refus 29 à 32 : seuls ceux du joueur sont annoncés ; (lot I4)
      // 21 à 28 n'ont pas d'organisme (a3 = l'épingle, 0) : annoncés de traiter et d'accepter seulement, qu'une rivale
      // n'envoie jamais pour ces raisons (traiter d'une rivale : Dévorer ou Épargner)
      if (v.evenements[b + EV_TYPE] !== EVENEMENTS.refus) continue;
      const raison = v.evenements[b + EV_A2], a1 = v.evenements[b + EV_A1], a3 = v.evenements[b + EV_A3];
      // (S1, § 2.15 et § 3.2 ; 151 g, 153 d) toute raison d'un refus du joueur est annoncée : celles qui ne portent pas
      // l'organisme, quand elles répondent à une commande que ce contrôle vient de soumettre (FENETRE_REFUS tics)
      if (!RAISONS_ORGANISME.includes(raison) && reponseAttendue(a1, v.tic)) {
        poserRefus(a1, raison, a3, v.tic);
        continue;
      }
      if (!RAISONS_ANNONCEES.includes(raison)) continue;
      // (158 d) 34 porte aussi la cause d'un Relier, 16 fois, au-dessus de l'organisme
      if (RAISONS_ORGANISME.includes(raison) ? (a3 & 15) === JOUEUR : a3 === 0 && (a1 === COMMANDES.traiter || a1 === COMMANDES.accepter)) {
        refus = { commande: v.evenements[b + EV_A1], raison: v.evenements[b + EV_A2], tic: v.tic, ...causeRelier(a1, raison, a3) };
      }
    }
    if (refus && (v.tic - refus.tic >= DUREE_REFUS || v.tic < refus.tic)) refus = null;
    // (215 d, 219 c) ce qui empêche ta Lame de parer ne se dit que tant que c'est vrai : ni après la coupe, ni quand un Appel est revenu. Forme d'avant : neuf secondes, comme tout refus
    if (refus?.commande === COMMANDES.regler && refus.raison === RAISONS.verrou && refus.detail > 0 && refus.detail <= v.tic) refus = null;   // (245 c) le verrou fini, son décompte s'en va
    if (refus?.paree === true) { const c = coupeAnnoncee(v); if (c === null || refusParade(empeche(parade(v, c.org, c.x, c.y))) !== refus.raison) refus = null; }
  }
  // (décision 155 d, D3 et D6) l'aperçu dont la commande serait refusée (champ 45 : son code et sa raison, fantome.js) se ferme à la
  // trame qui le dit, et la ligne donne la cause : ni chiffre, ni [Confirmer]. Sa feuille reste. Les actes de l'acte II, dont la
  // feuille écrit elle-même « Refus prévu », gardent leur aperçu.
  function apercuRefuse(v) {
    const A = v.apercuActe;
    if (fantome === null || A === undefined || A[AA_RAISON] === 0 || A[AA_CODE] !== COMMANDES[fantome.type] || !APERCUS_ACTE_I.has(fantome.type) || (fantome.type === 'traiter' && fantome.acte !== 'devorer' && fantome.acte !== 'epargner')) return;
    if (A[AA_RAISON] === RAISONS.aucunJeton && offreCoupe() !== null) return;   // (236 b) il reste, avec son bouton
    fantome = null; annulerFantome();
    // (182 b) une Poussée dont le chemin est bouché : le champ 56 porte le détail de sa raison
    refuserIci(A[AA_CODE], A[AA_RAISON], A[AA_CODE] === COMMANDES.pousser ? v.cheminsPoussee[PP_APERCU * PP_LARGEUR + PP_DETAIL] : 0); rearmer(A[AA_CODE], A[AA_RAISON]);
  }
  function trameJ2(v) {
    verrousDuTic(v);
    refusDuTic(v);
    apercuRefuse(v);
    reglagesDuTic(v);
    if (offreCoupe()?.sansAppel === true && libres() > 0) { const o = coupeOfferte; annulerFantome(); lancer(o.acte, null, o.autre); }   // (236 b) un Appel est revenu
    rendreTenir(v);
    issueTroc(v);
    rendreMorsure(v);
    // (lot I3) la pioche passable (état 3, décision 96 h) s'ouvre comme l'ouverte ; passable : [Passer] y est permis
    const e = v.pioche[PI_ETAT];
    if (e === PI_OUVERTE || e === PI_PASSABLE) {
      // (lot I4, § 3.3, Choix) au fantôme du Troc en attente (T4), la pioche attend la fin du fantôme ; aux étapes 1 à 3
      // et 5, elle prend le dessus et garde la feuille de Troc, rendue à sa fermeture à l'étape atteinte
      if (!pioche && fantomeTroc()) { piochePassable = false; return; }
      if (!pioche) {
        piocheGardee = feuille !== null && feuille.genre === 'troc' ? feuille : null;
        pioche = { focus: -1, defilement: 0, nombre: v.pioche[PI_NOMBRE], planche: 'A', grande: false }; rangerLame(); feuille = null; loupe = null; garderQuestion();
      } else pioche.nombre = v.pioche[PI_NOMBRE];
      piochePassable = e === PI_PASSABLE;
      return;
    }
    piochePassable = false;
    if (pioche && piocheGardee !== null) feuille = piocheGardee;
    piocheGardee = null;
    pioche = null;
    // (lot V1, joueur neuf, M1) la merci levée (le temps repris sans choix, traiter.js : merciLeve) : la feuille Traiter se
    // ferme, et l'aperçu de son acte avec elle ; rien n'y reste à confirmer (§ 3.5 du cahier S1 : jamais de texte périmé)
    if (feuille !== null && feuille.genre === 'traiter' && !aMerci(feuille.org)) {
      if (fantome !== null && fantome.type === 'traiter') annuler(); else feuille = null;
    }
    if (v.tic === ticMerci || !ouverte('traiter')) return;
    for (let r = 0; r < EV_LIGNES; r++) {
      const b = r * EV_LARGEUR;
      if (v.evenements[b + EV_TYPE] !== EVENEMENTS.coeurAMerci || v.evenements[b + EV_A3] !== JOUEUR) continue;
      ticMerci = v.tic;
      if (fantome) { annuler(); dire('apercuFerme'); }
      rangerLame(); loupe = null; garderQuestion();
      feuille = { genre: 'traiter', org: v.evenements[b + EV_A2], puces: [] };
      // (lot V1, décision 148 b) la feuille ouverte d'elle-même ne recouvre pas le corps de la rivale à merci : la caméra
      // garde sa cellule révélée la plus basse au-dessus de la feuille, comme une feuille ouverte sur une cellule
      garderRivaleAuDessus(v, feuille.org);
      if (vitesse > 0) { basculerPause(); arretDeLaPage = true; }
      return;
    }
  }
  // (lot I4, § 3.2) l'issue d'un Troc envoyé (T5), au premier tic qui suit l'envoi : l'événement troc de la rivale, ou un
  // refus de traiter des raisons du Troc (RAISONS_TROC ; a3 : 0, ou le joueur pour 32)
  function issueTroc(v) {
    if (feuille === null || feuille.genre !== 'troc' || feuille.etape !== 5 || feuille.issue !== null || v.tic <= feuille.ticEnvoi) return;
    for (let r = 0; r < EV_LIGNES; r++) {
      const b = r * EV_LARGEUR, t = v.evenements[b + EV_TYPE];
      if (t === EVENEMENTS.troc && v.evenements[b + EV_A1] === feuille.org) { feuille = { ...feuille, issue: { genre: 'troc' } }; return; }
      if (t === EVENEMENTS.refus && v.evenements[b + EV_A1] === COMMANDES.traiter && RAISONS_TROC.includes(v.evenements[b + EV_A2])
        && (v.evenements[b + EV_A3] === 0 || v.evenements[b + EV_A3] === JOUEUR)) { feuille = { ...feuille, issue: { genre: 'refus', raison: v.evenements[b + EV_A2] } }; return; }
    }
  }
  const cherche = (t, lignes, largeur, colonne, numero) => { for (let r = 0; r < lignes; r++) if (t[r * largeur + colonne] !== VIDE && t[r * largeur + colonne] === numero) return true; return false; };

  // (décision 245 c) l'appui long d'un doigt sur un bouton de l'écran (appui-bouton.js) : APPUI_LONG passés, il se lit, et le clic qui suit ne le presse pas ; le même instant que sur la carte
  let tenuDuDoigt = null, tenuLu = false, tenuDepuis = 0;
  function lireTenu(t) { if (tenuDuDoigt === null || tenuLu || !(t - tenuDepuis >= APPUI_LONG)) return; tenuLu = true; dire('lu', { texte: tenuDuDoigt.lireHud ?? lireBouton(nomDuBouton(tenuDuDoigt)) }); }
  function appuyer(b, t) { tenuDuDoigt = b; tenuLu = false; tenuDepuis = t; }
  function lacher(b, t) { if (b !== tenuDuDoigt) return; lireTenu(t); if (!tenuLu) tenuDuDoigt = null; }
  /** Le clic de ce bouton finit-il un appui long, déjà lu ? Une fois. */
  function aEteLu(b) { const lu = tenuLu && b === tenuDuDoigt; tenuDuDoigt = null; tenuLu = false; return lu; }

  /** À chaque image : l'appui long et le repos du survol (instant t, en ms), la vue aux touches tenues, la visée de la caméra. */
  function image(t, secondes) {
    if (Number.isFinite(t)) instant = t;
    if (message !== null && instant - message.t >= DUREE_MESSAGE) { message = null; version++; }
    machine.tic(t); lireTenu(t);
    // (J2, décision 91 a) l'appui long : la lecture ouverte, le doigt resté à JEU_APPUI_LONG de son appui, APPUI_LONG passés
    if (appuiLong && !appuiLong.fait && lecture && lecture.doigt && machine.etat() === 'lecture' && t - appuiLong.t >= APPUI_LONG
      && Math.hypot(lecture.x - appuiLong.x, lecture.y - appuiLong.y) < JEU_APPUI_LONG) {
      appuiLong.fait = true;
      if (feuilleDuCorps(appuiLong.x, appuiLong.y)) { lecture = null; lectureConsommee = true; }
    }
    const d = machine.deplacement(), s = Number.isFinite(secondes) && secondes > 0 ? Math.min(secondes, 0.1) : 0;
    if (s > 0 && (d.x !== 0 || d.y !== 0)) deplacerCamera(camera, d.x * VITESSE_CLAVIER * s, d.y * VITESSE_CLAVIER * s);
    // (T2b-4, 199 d) plus rien en bas : la vue reprend sa place ; jamais sous un geste en cours ni sous la loupe, dont elle ôterait le départ et la cible : en route, elle les attend
    const calme = machine.etat() === 'repos' && loupe === null;
    if (camera.avantFeuille && feuille === null && question === null && questionGardee === null && fantome === null && calme) { const c = camera.cible; redescendre(camera); descente = camera.cible === c ? null : camera.cible; }
    if (camera.cible === null) descente = null;
    const bouge = (calme || descente === null || camera.cible !== descente) && animer(camera, s);
    rendreQuestion(); majVisee();
    const sur = sousSonCoeur(); if (sur !== surCoeurAzur) { surCoeurAzur = sur; version++; }
    return bouge;
  }

  // (218 b) Son cœur est-il là où tu regardes ? Sa feuille ouverte (244 : où que tu l'aies touchée ; elle dit d'où il mange), sinon le point de la souris ou du doigt dans son anneau, sinon la croix du clavier sur sa cellule : le dernier des deux
  // qui a bougé. La carte montre alors d'où il mange (filet-coeur.js), comme sous l'Objectif. Rien d'alloué : lu à chaque image
  let surCoeurAzur = false, surObjectif = false;
  const ici218 = new PointEcran();
  function sousSonCoeur() {
    const i = vue === null || !j2 ? -1 : coeurAzur(vue); if (i < 0) return false;
    const x = i % vue.W, y = (i - x) / vue.W;
    if (feuille !== null && feuille.genre === 'rivale' && feuille.org === vue.proprio[i]) return true;
    if (parCroix) return croix !== null && croix.x === x && croix.y === y;
    if (pointe === null) return false;
    versEcranDans(camera, x + 0.5, y + 0.5, ici218); return Math.hypot(pointe.x - ici218.x, pointe.y - ici218.y) <= PORTEE_COEUR;
  }
  /** (218 b) Le panneau Objectif est sous la souris, le doigt posé ou le clavier, ou ne l'est plus. */
  function viserObjectif(oui) { if (oui === surObjectif) return; surObjectif = oui; version++; }

  /**
   * Les boutons de l'interface : 'plus', 'moins' (paliers), 'pause' et 'vitesse' (les deux moitiés du bouton Temps),
   * 'lentille', 'lever' (le bouton de la feuille d'une épingle ; k : celui d'une bulle, pour l'épingle k), 'bilan' (toucher l'addition), 'delie' (toucher « 1 bras coupé »), 'usure' (toucher ce qui use tes cellules, sous le gain), 'puce' (k : la puce k de la
   * rangée ; la puce ouverte, ou k omis : la suivante), 'remplacer' (k : le numéro d'une épingle posée, dans la question :
   * remplacer cette épingle par la cible du glisser), 'structure' (k : le numéro d'une structure, t : son type, la puce qui la nomme à
   * sa première apparition : elle vaut un toucher sur la structure, hors loupe — sa feuille si rien n'est ouvert, sinon
   * l'état le plus haut se ferme, sans commande), 'fermer'. Rend vrai si le bouton a agi.
   */
  function bouton(nom, k, t) {
    version++; message = null;
    if (j2) { const r = boutonJ2(nom, k, t); if (r !== undefined) return r; }
    if (!j2 && (nom === 'appel' || nom === 'appelFlocon')) return appelerDeFiche(nom);   // (T2b-26, 271 d)
    switch (nom) {
      case 'plus': palier(1); return true;
      case 'moins': palier(-1); return true;
      case 'pause': basculerPause(); return true;
      case 'vitesse': vitesseSuivante(); return true;
      case 'lentille': toucherLentille(); return true;
      case 'lever':
        if (k !== undefined) {   // (décision 209-3) [Lever] de la bulle « Ce bras tient : lève l'épingle » : l'épingle k, sans feuille
          if (!vue || !cherche(vue.epingles, EP_LIGNES, EP_LARGEUR, EP_NUMERO, k) || enLevee(k)) return false;
          soumettre({ type: 'rappeler', epingle: k }); compte.levees++;
          return true;
        }
        if (feuille?.genre === 'attendue') return vue !== null && leverAttendue(feuille);   // (T2b-11)
        if (!feuille || feuille.genre !== 'epingle' || enLevee(feuille.numero)) return false;
        soumettre({ type: 'rappeler', epingle: feuille.numero }); compte.levees++;
        // (décision 160 c) la feuille se ferme avec l'action : ouverte et vide, elle prenait le toucher suivant pour se fermer
        feuille = null;
        return true;
      case 'dabord':   // (S1, § 3.2) [D'abord] sur la feuille d'une épingle : la feuille se ferme avec l'action
        if (!feuille || feuille.genre !== 'epingle') return false;
        return mettreDabord(feuille.numero);
      // (décision 245 c) la case du revenu ouvre son panneau et le referme ; avant, un doigt ne le fermait qu'en touchant ailleurs, et cet ailleurs donnait un ordre
      case 'bilan': loupe = null; garderQuestion(); feuille = feuille?.genre === 'bilan' ? null : { genre: 'bilan', puces: [] }; return true;
      case 'delie': {   // (T2b-15) toucher « 1 bras coupé » : la croix de la part revient, et la vue s'y place si elle est hors de l'écran
        const q = vue === null ? null : montrerPart(vue); if (q === null) return false;
        loupe = null; garderQuestion(); feuille = null; versPoint(q.x, q.y, couverte); return true;
      }
      case 'usure': {   // (251 c, 4) toucher « Usé contre un bras coupé d'Azur » : la vue y va, et la feuille de ce qui t'use s'ouvre là ; il n'y est plus : la vue seule
        const q = vue === null ? null : montrerUsure(vue); if (q === null) return false;
        loupe = null; garderQuestion(); feuille = null; versPoint(q.x, q.y, couverte); if (q.org > 0) { const r = { genre: 'rivale', org: q.org, x: q.x, y: q.y }; ouvrirFeuille(r, [r]); } return true;
      }
      // (J3, partie 5 § 2.1, J3-86) toucher la puce d'un nutriment en jeu passe l'addition du bandeau à lui, sans commande
      case 'nutriment':
        if (!vue || !Number.isInteger(k) || k < 0 || k >= nutrimentsEnJeu(vue)) return false;
        nutriment = k;
        return true;
      case 'puce': {
        const puces = feuille?.puces;
        if (!puces || puces.length === 0 || !vue) return false;
        const ouverte = puces.findIndex(p => memeCible(p, feuille));
        const n = k === undefined || k === ouverte ? (ouverte + 1) % puces.length : k;
        const p = puces[n];
        if (!p) return false;
        const c = trouver(p);
        if (!c) return false;
        feuille = { genre: c.genre, ...identite(c), rang: c.rang, x: c.x, y: c.y, puces };
        poserPart(); poserSol();
        return true;
      }
      case 'remplacer': {
        if (!question || !vue || !cherche(vue.epingles, EP_LIGNES, EP_LARGEUR, EP_NUMERO, k) || enPartance(k)) return false;
        const q = question;
        question = null;
        repondre(k, q);
        return true;
      }
      case 'structure': {
        const c = vue ? trouver({ genre: 'structure', numero: k, t }) ?? trouver({ genre: 'forme', numero: k, t }) : null;
        if (!c) return false;
        if (ouvert()) fermerHaut();
        else ouvrirFeuille(c, c.genre === 'forme' ? [] : [c]);
        return true;
      }
      case 'fermer': return fermerHaut();
      case 'ordre': return ordonner(k);          // (161 a) une case de la barre, par son nom (ordres.js)
      case 'envoyer': return arme !== null && jalons.length > 0 && envoyer();
      case 'annulerOrdre': return desarmer();    // [Annuler] de la ligne d'aide
      default: return false;
    }
  }
  // le réglage `p` à `t` : soumis, et tenu pour choisi dès le clic ; vrai s'il l'est déjà
  function choisirReglage(p, t) {
    if (reglages !== null && reglages[p] === t) return true;   // déjà choisi : il attend la reprise, ou le prochain pouls
    // (contre-s1-1d.md, m2) sous son verrou, le refus de la règle dès le clic, en pause aussi : rien n'est soumis
    if (verrouille(p)) { refus = { commande: COMMANDES.regler, raison: RAISONS.verrou, detail: finDuVerrou(p), tic: vue.tic }; return false; }
    if (vitesse === 0 && vue) {
      if (pres(vue.tableauBord[COLONNES_REGLAGE[p]], t)) { if (reglagesTenus?.[p] !== undefined) oublierReglage(p); return true; }   // revenu au réglage tenu : rien à envoyer
      reglagesTenus = { ...reglagesTenus, [p]: t }; ticTenus = vue.tic; reglages = { ...reglages, [p]: t }; reglagesTic = vue.tic;
      return true;
    }
    soumettre({ type: 'regler', parametre: p, valeur: t });
    reglages = { ...reglages, [p]: t }; reglagesTic = Math.max(0, ticVu);
    return true;
  }
  // (266 d) le tic du dernier [Hâter] parti : un second appui, avant que son effet se lise, ne prend rien, et ne paie pas non plus l'Appel d'après, que le bouton montre déjà
  let hateAu = -1; const HATE = {}, hateParti = () => hateAu >= 0 && vue !== null && vue.tic >= hateAu && vue.tic < hateAu + GARDE_HATE;
  // (J2) Les boutons du § 5.4 et du § 6.2 : rend vrai ou faux s'il a tranché, undefined pour laisser faire le J1.
  function boutonJ2(nom, k, t) {
    switch (nom) {
      case 'plus': case 'moins': return pioche ? false : undefined;
      // (lot I4, § 3.3) au fantôme du Troc (T4), Lentille ne fait rien : le fantôme tient la pause
      case 'lentille': return pioche || fantomeTroc() ? false : undefined;
      case 'pause': case 'vitesse': return pioche || fantome ? false : undefined;
      case 'lame':
        if (!ouverte('coupe') || pioche) return false;
        if (fantome) { annuler(); lame = false; return true; }
        return ranger('lame');
      case 'pouls':
        if (pioche || !(ouverte('cran') || ouverte('curiosite') || ouverte('garde'))) return false;
        if (fantomeTroc()) return false;   // (lot I4, § 3.3) T4 : rien
        if (fantome) { annuler(); return true; }
        rangerLame();   // (164 h) elle se range, et le dit
        // (lot I4, § 3.3) la feuille de Troc (étapes 1 à 3 et 5) est gardée sous le panneau et rendue à sa fermeture
        if (feuille && feuille.genre === 'pouls') { feuille = feuilleGardee; feuilleGardee = null; }
        else { feuilleGardee = feuille !== null && feuille.genre === 'troc' ? feuille : null; feuille = { genre: 'pouls', puces: [] }; }
        return true;
      // (décision 266 d) [Hâter] l'Appel qui revient : ce que le bouton dit est ce qui part, `s` ; la règle ne prend jamais plus. Un aperçu ouvert se ferme : son prix ne serait plus vrai
      case 'hater': {
        const o = pioche || vue === null || hateParti() ? null : offreHate(vue, HATE); if (o === null) return false;
        if (o.s === 0) return refuserIci(COMMANDES.hater, RAISONS.tresorVide);
        if (fantome) annuler();
        if (!soumettre({ type: 'hater', jeton: o.jeton, s: o.s })) return false;
        hateAu = vue.tic; return true;
      }
      // [Hâter] la plaie de la fiche ouverte, la sienne ou celle de la croix d'un bras coupé
      case 'haterIci': {
        const o = pioche || fantome || vue === null || (feuille?.genre !== 'plaie' && feuille?.genre !== 'rupture') || hateParti() ? null : offrePlaie(vue, feuille.x, feuille.y, PLAIE); if (o === null) return false;
        if (o.s === 0) return refuserIci(COMMANDES.hater, RAISONS.tresorVide);
        if (!soumettre({ type: 'hater', x: o.c % vue.W, y: Math.floor(o.c / vue.W), s: o.s })) return false;
        hateAu = vue.tic; return true;
      }
      // (décision 254 c, 2) le conseil de l'Objectif mène à son bouton : le panneau Pouls s'ouvre, l'aperçu en cours s'en va ; déjà ouvert, il le reste
      case 'conseilGarde':
        if (!ouverte('garde')) return false;
        if (feuille !== null && feuille.genre === 'pouls') return true;
        if (fantome) annuler();
        return boutonJ2('pouls');
      // (254 c, 2) [Garde Forte] de la feuille du cœur : le même réglage qu'au panneau Pouls
      case 'gardeForte': return !fantome && vue !== null && feuille !== null && feuille.genre === 'coeur' && ouverte('garde') && choisirReglage('garde', RANGEES.garde[0]);
      case 'cran': {
        const rangee = RANGEES[k];
        if (!rangee || !feuille || feuille.genre !== 'pouls' || !ouverte(k) || !rangee.includes(t)) return false;
        return choisirReglage(k, t);
      }
      case 'retracter': {
        if (fantome || !vue || !ouverte('rendre') || !feuille || (feuille.genre !== 'structure' && feuille.genre !== 'branche')) return false;
        const b = feuille.genre === 'branche' ? feuille : feuille.branche ?? null;
        if (feuille.genre === 'branche' && feuille.refus !== null) return false;   // (257 c) la feuille a dit pourquoi
        if (b !== null) { lancer({ type: 'rendre', x: b.x, y: b.y }); return true; }   // (T2b-1b, 5) le bras, par sa cellule touchée
        const r = ligneStructure(vue, feuille.numero, feuille.t);
        const part = feuille.part ?? null;
        if (r < 0 || (coeurDans(r) && part?.loin !== true)) return false;
        lancer({ type: 'rendre', structure: nomDeStructure(vue, feuille.numero, feuille.t), ...(part === null ? {} : { x: part.x, y: part.y }) });   // (155 d) forme d'avant : feuille.numero ; (T3-2) sa cellule touchée
        return true;
      }
      case 'trancher': {
        if (fantome || !vue || !ouverte('coupe') || !feuille) return false;
        if (feuille.genre === 'structure') {
          const r = ligneStructure(vue, feuille.numero, feuille.t);
          if (r < 0) return false;
          const px = vue.structures[r * ST_LARGEUR + ST_X], py = vue.structures[r * ST_LARGEUR + ST_Y], n = normaleA(vue, px, py);
          if (!n) return false;
          tracee = false; lancer(segmentCoupe(px, py, n[0], n[1], 0));
          return true;
        }
        if (feuille.genre === 'epingleRivale') return tranchable(feuille) ? parer(feuille) : false;   // (215 d)
        if (feuille.genre === 'structureAutre') {
          const c = segmentCoupe(feuille.x, feuille.y, feuille.nx, feuille.ny, feuille.org), raison = auCompte(refusCoupe(vue, c, feuille.x, feuille.y), c);
          if (raison !== 0) return refuserIci(COMMANDES.couper, raison);
          tracee = false; lancer(c);
          return true;
        }
        return false;
      }
      case 'poussee': {
        if (fantome || !vue || !ouverte('poussee') || !feuille || feuille.genre !== 'epingle') return false;
        const c = { type: 'pousser', epingle: feuille.numero }, raison = auCompte(refusPoussee(vue, feuille.numero, seuilPoussee), c);
        if (raison === JAMAIS) return false;
        if (raison !== 0) return refuserIci(COMMANDES.pousser, raison, detailPoussee(vue, feuille.numero));
        lancer(c);
        return true;
      }
      case 'morsure':
        if (fantome || !ouverte('morsure') || !feuille || feuille.genre !== 'rivale') return false;
        demanderMorsure({ type: 'mordre', cible: feuille.org, x: feuille.x, y: feuille.y });
        return true;
      case 'traiter':
        if (fantome || !vue || !ouverte('traiter') || !feuille || (feuille.genre !== 'rivale' && feuille.genre !== 'structureAutre') || !aMerci(feuille.org)) return false;
        feuille = { genre: 'traiter', org: feuille.org, puces: [] };
        return true;
      // (décision 262) le panneau de la merci rouvre « Dévorer ou épargner ? », fermée sans réponse : à 0:00, la fin du lieu attend ce choix. Avant, il disait « Choisis » et ne répondait pas au doigt
      case 'merci': {
        if (fantome || pioche || !vue || !ouverte('traiter')) return false;
        mercis(vue, lesMercis); let l = null; for (let r = 0; r < lesMercis.n; r++) { const q = lesMercis.lignes[r]; if (q.attaquant === JOUEUR && (l === null || q.fin < l.fin)) l = q; }
        if (l === null) return false;
        rangerLame(); loupe = null; garderQuestion(); feuille = { genre: 'traiter', org: l.org, puces: [] };
        return true;
      }
      case 'devorer': case 'epargner':
        // (lot V1, joueur neuf, M1) hors merci, rien à lancer : la logique le refuserait sans le dire (refus 14)
        if (fantome || !vue || !feuille || feuille.genre !== 'traiter' || !actes.includes(nom) || !aMerci(feuille.org)) return false;
        lancer({ type: 'traiter', cible: feuille.org, acte: nom });
        return true;
      // (J3, lot I1, partie 5 § 3.1) la Retenue : [Cueillir], [Récolter] ou [Piller] sur la feuille d'un gisement à colonie,
      // sans fantôme (l'aperçu est sur chaque bouton) ; la feuille reste ouverte et montre le cran tenu à la trame suivante
      case 'cueillir': case 'recolter': case 'piller': {
        if (fantome || !vue || !ouverte('retenue') || !feuille || feuille.genre !== 'gisement' || colonieDe(vue, feuille.numero) < 0) return false;
        soumettre({ type: 'retenue', gisement: feuille.numero, cran: CRANS_RETENUE.indexOf(nom) });
        feuille = { ...feuille, cranChoisi: CRANS_RETENUE.indexOf(nom) };   // (S1-1d, S1-01) pressé à l'image qui suit, jusqu'au tic suivant
        return true;
      }
      // (décision 82 f du J3, tâche I1b) [Appel] sur la feuille d'un gisement à colonie : l'Appel « gisement » sur son centre
      // (champ 7), ou la question sans jeton libre ; la feuille se ferme
      // (décision 154 f) sur une feuille d'Azur ouverte à côté d'elle, l'Appel à l'endroit touché, tant qu'il est libre
      case 'recoudre': {
        if (fantome || !vue || !feuille || feuille.genre !== 'rupture') return false;
        const r = direPrise(reponseCouture(feuille.couture)); if (r.refus !== null) { refuserReponse(r); return false; }   // (249 b) gris : la feuille reste, sa cause aussi
        feuille = null; partir(r);
        return true;
      }
      case 'appel': case 'appelFlocon': case 'appelCoeur': {
        if (!fantome && vue && feuille && (feuilleDAutrui(feuille.genre) || feuille.genre === 'rupture' || feuille.genre === 'branche' || (feuille.sol?.premier === true && (feuille.genre !== 'gisement' || nom === 'appel')))) return appelerDeFiche(nom);   // (T2b-25) à côté d'une colonie, deux boutons : [Appel ici], du doigt, et le sien, qui la nomme
        if (nom !== (feuille?.sol?.premier === true ? 'appelFlocon' : 'appel') || fantome || !vue || !feuille || feuille.genre !== 'gisement') return false;
        const r = colonieDe(vue, feuille.numero);
        if (r < 0) return false;
        const c = cibleColonie(vue, r), non = refusElle(); if (non !== null) return direNon(non);   // (T2b-27, 274 c) forme d'avant : son centre, même sous ton corps
        feuille = null;
        appel(c);
        return true;
      }
      // (lot I5-carmin-b, décision 145 h, voie P2 du D1 de L3-4) [Remplacer] sur la feuille d'une épingle posée, la notion
      // appel ouverte, même quand un jeton est libre : la feuille attend la nouvelle cible (comme [Déplacer le cœur]) ; le
      // prochain toucher la donne (cibleRemplacer), un glisser l'annule
      case 'remplacerEpingle': {
        if (fantome || pioche || !vue || !ouverte('appel') || !feuille || feuille.genre !== 'epingle') return false;
        if (ligneEpinglePosee(feuille.numero) < 0) return false;
        // (décision 211-4) une Route et un Relier ont plusieurs points : le même ordre s'arme, et l'épingle s'en va quand le nouveau part (deposer)
        const type = vue.epingles[rangEpinglePosee(feuille.numero) * EP_LARGEUR + EP_TYPE], meme = cases.find(nom => pointsDe(nom) !== null && TYPES_EPINGLE[nom] === type);
        if (meme !== undefined) { const { numero } = feuille; feuille = null; lame = false; oublierOrdre(); arme = meme; aLaPlace = numero; dire(pointsDe(meme).mots.remplace); return true; }
        feuille = { ...sansCible(feuille), cible: 'attente' };
        return true;
      }
      // (sprint S1, lot S1-1b, § 3.2) [Tenir] sur la feuille d'une épingle posée : la même cible, avec l'ordre « tenir » ; la
      // feuille se ferme (§ 3.5) ; une cible qui ne convient pas est refusée par la logique (34) et dite en mots
      case 'tenir': {
        if (fantome || pioche || !vue || !ouverte('tenir') || !feuille || feuille.genre !== 'epingle') return false;
        const E = vue.epingles, raison = refusTenir(vue, feuille.numero);
        if (raison === JAMAIS) return false;
        if (raison !== 0) return refuserIci(COMMANDES.remplacer, raison);
        for (let r = 0; r < EP_LIGNES; r++) {
          const b = r * EP_LARGEUR;
          if (E[b + EP_NUMERO] === VIDE || E[b + EP_NUMERO] !== feuille.numero || E[b + EP_TYPE] === TYPES_EPINGLE.tenir) continue;
          changerEnTenir(feuille.numero, E[b + EP_X], E[b + EP_Y]);
          feuille = null;
          return true;
        }
        return false;
      }
      // (J3, lot I2b, partie 5 § 3.3) [Déplacer le cœur] sur la feuille du cœur : la feuille attend la cible (état
      // transitoire, Choix du § 3.3) ; le prochain toucher la donne (cibleCoeur)
      case 'deplacerCoeur':
        if (fantome || !vue || !ouverte('deplacerCoeur') || !feuille || feuille.genre !== 'coeur') return false;
        feuille = { ...sansCible(feuille), cible: 'attente' };
        return true;
      // (J3, lot I3, partie 5 § 3.1) vouer : la carte k de la feuille d'un site mûr (champ 41), sa notion ouverte, lance le
      // fantôme { type: 'vouer', site, carte } (la carte par son nom) ; [Confirmer] le soumet (3 touchers)
      case 'vouer': {
        if (fantome || !vue || !feuille || feuille.genre !== 'site' || !Number.isInteger(k)) return false;
        const l = siteDe(vue, feuille.numero, ligneSite);
        if (l === null || l.etat !== ETATS_SITE.mur || k < 0 || k >= l.cartes.length) return false;
        const carte = NOMS_CARTES[l.cartes[k]];
        if (!carte || !ouverte(carte)) return false;
        lancer({ type: 'vouer', site: feuille.numero, carte });
        return true;
      }
      // (lot I3, § 3.1) [Fermer] ou [Ouvrir] sur la feuille d'un Sphincter actif, la notion sphincter ouverte : le fantôme de
      // { type: 'fermer' | 'ouvrir', site } ; [Confirmer] le soumet (3 touchers). [Fermer] d'un Sphincter fermé : refusé.
      case 'fermerSphincter': case 'ouvrirSphincter': {
        if (fantome || !vue || !ouverte('sphincter') || !feuille || feuille.genre !== 'organe') return false;
        const l = siteDe(vue, feuille.numero, ligneSite);
        if (l === null || l.vocation !== VOCATIONS_SITE.sphincter || l.etat !== ETATS_SITE.actif || l.ferme === (nom === 'fermerSphincter')) return false;
        lancer({ type: nom === 'fermerSphincter' ? 'fermer' : 'ouvrir', site: feuille.numero });
        return true;
      }
      // (lot I3, § 3.1) [Nourrir d'abord] sur la feuille d'un site, la notion soin ouverte : l'Appel de soin sur la cellule du
      // corps de sa structure la plus proche de sa place (cibleSoin), sans fantôme (2 touchers) ; refusé sans jeton libre ou
      // sans cellule ; la feuille reste ouverte (elle montre le soin à la trame suivante)
      case 'nourrir': {
        if (fantome || !vue || !ouverte('soin') || !feuille || feuille.genre !== 'site' || libres() <= 0) return false;
        const l = siteDe(vue, feuille.numero, ligneSite);
        if (l === null || l.soin) return false;
        const i = cibleSoin(vue, feuille.numero);
        if (i < 0) return false;
        soumettre({ type: 'appeler', typeAppel: 'soin', x: i % vue.W, y: (i - (i % vue.W)) / vue.W }); compte.appels++;
        return true;
      }
      // (J3, lot I2b, § 2.3) toucher l'objectif abrégé : la fiche de l'objectif des types 7 à 12 (champ 44), ou la fermer
      case 'objectif': {
        if (pioche || fantome || !vue || !(vue.objectifActe[OA_TYPE] >= 7 && vue.objectifActe[OA_TYPE] <= 12)) return false;
        loupe = null; garderQuestion();
        feuille = feuille && feuille.genre === 'objectif' ? null : { genre: 'objectif', puces: [] };
        return true;
      }
      // (décision 230) au téléphone, l'Objectif du dédale : plié ou rouvert
      case 'plierObjectif': pli = !(pli ?? ordonne); return true;
      // (décision 164 b) l'aperçu d'une Morsure hors de portée : l'Appel jusqu'à elle, à la place de la Morsure
      case 'appelJusquici': {
        if (!fantome || !vue || !tropLoin(vue, fantome)) return false;
        const coeur = surSonCoeur(vue, fantome.cible, fantome.x, fantome.y), c = coeur ? { x: fantome.x, y: fantome.y, typeAppel: 'etendue', coeur } : cibleAppelJusquici(vue, fantome);   // (212 a) sur son cœur, il le suit
        if (c === null) return refuserIci(COMMANDES.appeler, RAISONS.invalide);
        jusquici = { cible: fantome.cible, x: fantome.x, y: fantome.y, ...(coeur ? { coeur } : null) };   // (168 e) l'écran dira quand elle peut mordre
        fantome = null; feuille = null; annulerFantome();
        appel(c);
        return true;
      }
      // (S1-2c3, décision 168 e) [Mordre] de la bulle « Ton corps la touche : mords maintenant » : la Morsure demandée part, à sa cellule la plus
      // proche ; sans Appel libre, « Remplacer quelle épingle ? », comme pour toute Morsure
      case 'mordre': {
        const c = jusquici === null || !vue || !ouverte('morsure') ? null : contactPres(vue, jusquici);
        if (c === null) return false;
        const acte = { type: 'mordre', cible: jusquici.cible, ...c };
        if (libres() > 0) soumettre(acte); else demanderMorsure(acte);
        return true;
      }
      // (décision 261 f) [Repartir] de la ligne « Ton cœur s'arrête ici » : l'ordre qu'il venait d'effacer, le même ; il l'avait confirmé, il n'a pas d'aperçu
      case 'repartir': {
        if (arrete === null || !vue || !ouverte('deplacerCoeur') || !(vue.coeurs[arrete.coeur * CO_LARGEUR + CO_X] >= 0)) return false;
        soumettre({ type: 'deplacerCoeur', coeur: arrete.coeur, x: arrete.vers.x, y: arrete.vers.y }); return true;
      }
      // (décision 261 b) [Appel ici] de la ligne « Ton cœur attend ton corps » : l'Appel qu'un toucher à la case entourée poserait, relu à cet instant
      case 'appelCorps': {
        const c = vue && ouverte('deplacerCoeur') ? appelerIci(vue) : null; if (c === null) return false;
        appel(cibleAppel(vue, c.x + 0.5, c.y + 0.5, camera.echelle, 0)); return true;
      }
      // (S1-2c3, décision 172 b, 1) l'aperçu d'une Morsure demandée par un glisser : l'Appel que ce glisser pouvait vouloir dire, à sa place
      case 'appelIci': {
        const ici = offertIci(), c = ici === null || !vue ? null : encoreLibre(ici);
        if (ici === null) return false;
        if (c === null) return refuserIci(COMMANDES.appeler, RAISONS.invalide);
        annuler();
        if (c.typeAppel === 'gisement') appelTouche(c); else appel(c);
        return true;
      }
      // (décision 236 b) la même coupe, sur l'autre corps que croise le trait
      case 'autreCorps': {
        const o = offreCoupe(); if (o === null) return false;
        annulerFantome(); lancer(o.autre, null, o.acte); return true;
      }
      // (décision 254 b 5) [Annuler] : le devis est refusé, rien ne part ; la feuille dont il vient reste, un Troc revient à son étape d'avant. Échap et un toucher ailleurs ferment tout, comme avant
      case 'annulerDevis': {
        if (!fantome) return false;
        if (feuille !== null && feuille.genre === 'troc' && feuille.etape === 4) return boutonJ2('retour');
        fantome = null; annulerFantome(); return true;
      }
      case 'confirmer': {
        if (!fantome) return false;
        const c = fantome;
        if (offreCoupe()?.sansAppel === true) return refuserIci(COMMANDES.couper, RAISONS.aucunJeton);   // (236 b) grisé
        // (lot I4, § 3.2) le Troc : la commande porte le y de l'aperçu de ce Troc au champ 45 ; sans lui, ou avec un refus
        // prévu, [Confirmer] est grisé ; envoyé, la feuille passe à l'étape 5
        if (c.type === 'traiter' && c.acte === 'troc') {
          const y = yApercu(c);
          if (y === null) return false;
          const f = feuille !== null && feuille.genre === 'troc' ? feuille : null;
          fantome = null;
          feuille = f !== null ? { ...f, etape: 5, y, issue: null, ticEnvoi: vue.tic } : null;
          const envoi = { ...c, y };
          soumettre(envoi); confirmerFantome(envoi);
          return true;
        }
        // (lot I4) un acte d'échange (Tribut, Pacte, Fusionner, Accepter) dont le champ 45 prévoit un refus : grisé
        if (refusPrevuEchange(c)) return false;
        fantome = null; feuille = null;
        confirmerFantome(c); if (!soumettre(c)) return true;   // (254 b 4) l'aperçu fini, la règle répond d'abord ; refusé, la ligne le dit
        // (décision 194 f) Dévorer ou Épargner choisi, la page relance le temps qu'elle avait arrêté pour ce choix : rien d'autre n'attend le joueur, et la
        // plaque lui demandait encore de choisir. Forme d'avant : le temps restait arrêté, jusqu'à ▶
        if (c.type === 'traiter' && arretDeLaPage && vitesse === 0) basculerPause();
        return true;
      }
      // (décision 257 b) [Lever et rétracter] : le bras d'abord, celui que l'aperçu montrait, puis l'Appel qui le renverrait ; levé d'abord, l'Appel ne tiendrait plus ce bras, qui partirait jusqu'à sa fourche
      case 'leverRetracter': {
        const l = quiRenvoient(); if (!fantome || l.length === 0) return false;
        const c = fantome; fantome = null; feuille = null; confirmerFantome(c); if (!soumettre(c)) return true;
        for (const a of l) { soumettre({ type: 'rappeler', epingle: a.numero }); compte.levees++; } return true;
      }
      // (lot I4, § 3.1 et § 3.2) la feuille de la rivale à l'acte II : [Troc] ouvre la feuille de Troc à l'étape 1
      case 'troc':
        if (fantome || !vue || !ouverte('troc') || !feuille || feuille.genre !== 'rivale' || relationsDe(vue, feuille.org) === null) return false;
        feuille = { genre: 'troc', org: feuille.org, puces: [], etape: 1 };
        return true;
      // étape 1 : le nutriment donné k ; étape 2 : le montant MONTANTS_ECHANGE[k], au plus le trésor en k1 du cœur qui
      // traite (coeurQuiTraite) ; étape 3 : le nutriment demandé k ≠ k1, et le fantôme part (T4). Sans contact : refusés.
      case 'donne': case 'montant': case 'demande': {
        if (fantome || !vue || !feuille || feuille.genre !== 'troc' || contactAvec(vue, feuille.org) < 0 || !Number.isInteger(k)) return false;
        const K = nutrimentsEnJeu(vue);
        if (nom === 'donne') {
          if (feuille.etape !== 1 || k < 0 || k >= K) return false;
          feuille = { ...feuille, etape: 2, k1: k };
          return true;
        }
        if (nom === 'montant') {
          const x = MONTANTS_ECHANGE[k];
          if (feuille.etape !== 2 || x === undefined || tresorCoeur(vue, coeurQuiTraite(vue, feuille.org), feuille.k1) < x) return false;
          feuille = { ...feuille, etape: 3, montant: x };
          return true;
        }
        if (feuille.etape !== 3 || k < 0 || k >= K || k === feuille.k1) return false;
        feuille = { ...feuille, etape: 4, k2: k };
        lancer({ type: 'traiter', cible: feuille.org, acte: 'troc', k1: feuille.k1, x: feuille.montant, k2: k });
        return true;
      }
      // [‹] : une étape en arrière aux étapes 2 à 4 (à 4, le fantôme est annulé, la feuille reste)
      case 'retour': {
        if (!feuille || feuille.genre !== 'troc' || feuille.etape < 2 || feuille.etape > 4) return false;
        const e = feuille.etape;
        if (e === 4) { fantome = null; annulerFantome(); }
        const { k1, montant, k2, ...reste } = feuille;
        feuille = e === 4 ? { ...reste, etape: 3, k1, montant } : e === 3 ? { ...reste, etape: 2, k1 } : { ...reste, etape: 1 };
        return true;
      }
      // [Refaire] (T5, après un refus) : T4 avec k1, x et k2 gardés ; le fantôme repart ; `avant` garde le y envoyé
      case 'refaire': {
        if (fantome || !vue || !feuille || feuille.genre !== 'troc' || feuille.etape !== 5 || feuille.issue === null || feuille.issue.genre !== 'refus') return false;
        const { y, issue, ticEnvoi, ...reste } = feuille;
        feuille = { ...reste, etape: 4, avant: y };
        lancer({ type: 'traiter', cible: feuille.org, acte: 'troc', k1: feuille.k1, x: feuille.montant, k2: feuille.k2 });
        return true;
      }
      // [Tribut] : la feuille des montants ; [k] : k1 = ⌊k / 3⌋, x = MONTANTS_ECHANGE[k mod 3] (4 touchers, Choix du § 3.1)
      case 'tribut':
        if (fantome || !vue || !ouverte('tribut') || !feuille || feuille.genre !== 'rivale' || relationsDe(vue, feuille.org) === null) return false;
        feuille = { genre: 'tribut', org: feuille.org, puces: [] };
        return true;
      case 'tributMontant': {
        if (fantome || !vue || !ouverte('tribut') || !feuille || feuille.genre !== 'tribut' || !Number.isInteger(k) || k < 0) return false;
        const k1 = Math.floor(k / MONTANTS_ECHANGE.length);
        if (k1 >= nutrimentsEnJeu(vue)) return false;
        lancer({ type: 'traiter', cible: feuille.org, acte: 'tribut', k1, x: MONTANTS_ECHANGE[k % MONTANTS_ECHANGE.length] });
        return true;
      }
      // [Pacte] et [Fusionner] : le fantôme de l'acte (3 touchers)
      case 'pacte': case 'fusionner':
        if (fantome || !vue || !ouverte(nom) || !feuille || feuille.genre !== 'rivale' || relationsDe(vue, feuille.org) === null) return false;
        lancer({ type: 'traiter', cible: feuille.org, acte: nom });
        return true;
      // [Accepter] sur l'épingle avec proposition (genre 11), dans sa fenêtre, la notion troc ouverte
      case 'accepter': {
        if (fantome || !vue || !ouverte('troc') || !feuille || feuille.genre !== 'epingleRivale') return false;
        epinglesRivales(vue, rivalesVues);
        const l = feuille.rang < rivalesVues.n ? rivalesVues.lignes[feuille.rang] : null, r = l !== null ? relationsDe(vue, l.org) : null;
        if (l === null || l.org !== feuille.org || l.genre !== GENRE_PROPOSITION || r === null || r.propose === null) return false;
        lancer({ type: 'accepter', rivale: l.org });
        return true;
      }
      case 'carte':
        if (!pioche || !Number.isInteger(k) || k < 0 || k >= pioche.nombre) return false;
        pioche.focus = k; pioche.grande = true; choisirCarte({ focus: k });
        return true;
      case 'fermer': return pioche ? fermerHaut() : undefined;   // (décision 92 d) [Fermer] de la carte en grand
      case 'planche':   // (décision 92 d, § 5.6) toucher la planche bascule A et B
        if (!pioche) return false;
        pioche.planche = pioche.planche === 'B' ? 'A' : 'B';
        return true;
      case 'prendre':
        if (!pioche || pioche.focus < 0) return false;
        soumettre({ type: 'pioche', carte: pioche.focus });
        return true;
      case 'passer':   // (lot I3, décision 96 h) [Passer] de la pioche passable : 1 toucher
        if (!pioche || !piochePassable) return false;
        soumettre({ type: 'pioche', passer: true });
        return true;
      default:
        if (pioche || (fantome && FEUILLE_J1.has(nom))) return false;
        return undefined;
    }
  }
  // (lot I4) Le fantôme en attente est-il un Troc (T4) ?
  function fantomeTroc() { return fantome !== null && fantome.type === 'traiter' && fantome.acte === 'troc'; }
  // (lot I4, § 3.2) Le y de l'aperçu de ce Troc au champ 45 (code, rivale, k1, x, k2 égaux), sans refus prévu ; null sinon.
  function yApercu(c) {
    const A = vue !== null ? vue.apercuActe : undefined;
    if (A === undefined || A[AA_CODE] !== COMMANDES.traiter || A[AA_CIBLE] !== c.cible || A[AA_K1] !== c.k1 || A[AA_X] !== c.x || A[AA_K2] !== c.k2) return null;
    return A[AA_RAISON] === 0 ? A[AA_Y] : null;
  }
  // (lot I4) Un acte d'échange (Tribut, Pacte, Fusionner, Accepter) dont le champ 45 porte l'aperçu avec un refus prévu.
  function refusPrevuEchange(c) {
    const echange = (c.type === 'traiter' && (c.acte === 'tribut' || c.acte === 'pacte' || c.acte === 'fusionner')) || c.type === 'accepter';
    const A = vue !== null ? vue.apercuActe : undefined;
    if (!echange || A === undefined) return false;
    const cible = c.type === 'accepter' ? c.rivale : c.cible;
    return A[AA_CODE] === COMMANDES[c.type] && A[AA_CIBLE] === cible && A[AA_RAISON] !== 0;
  }
  // (J3, lot I2b) L'état transitoire de [Déplacer le cœur] : la feuille du cœur attend sa cible.
  function attenteCible() { return feuille !== null && feuille.genre === 'coeur' && feuille.cible === 'attente'; }
  // La feuille du cœur sans attente ni refus écrit.
  function sansCible(f) { const { cible, refus, ...reste } = f; return reste; }
  // (lot I2b, § 3.3) Le toucher de la cible : une cellule de ton corps (champ 3, propriétaire JOUEUR) lance le fantôme
  // { type: 'deplacerCoeur', coeur, x, y } et la feuille reste pour son aperçu (champ 45) ; ailleurs, l'attente est
  // annulée avec le refus écrit « hors du corps » (feuille.refus), sans fantôme ni commande.
  // (lot I3b, décision 96 g) la cible s'aimante à la cellule du corps la plus proche à `aimant` px (14 au doigt), comme
  // l'Appel (celluleCorpsAimantee de selection.js) ; forme d'avant : la cellule sous le doigt seulement
  // (lot P1, décision 122 d) seules les cellules que le cœur atteint dans son corps (sa cellule : champ 15, la ligne de son
  // rang) : la cible bruitée ou aimantée ne tombe plus sur une cellule que la logique refuse (« cible invalide »)
  // (décision 230 a, lot T3-1) ou le sol qu'un passage relie à lui (celluleDuCoeur) ; le refus, partout ailleurs
  function cibleCoeur(sx, sy) {
    const f = sansCible(feuille), hx = vue.coeurs[f.rang * CO_LARGEUR + CO_X], hy = vue.coeurs[f.rang * CO_LARGEUR + CO_Y];
    const depuis = hx >= 0 && hy >= 0 && hx < vue.W && hy < vue.H ? hy * vue.W + hx : vue.N;
    const w = versMonde(camera, sx, sy), i = celluleDuCoeur(vue, w.x, w.y, camera.echelle, aimantCorps(camera.echelle, aimant()), depuis);
    if (i >= 0) { feuille = f; lancer({ type: 'deplacerCoeur', coeur: f.rang, x: i % vue.W, y: (i - (i % vue.W)) / vue.W }); }
    else feuille = { ...f, refus: 'horsCorps' };
  }
  // (lot I5-carmin-b, voie P2) L'état transitoire de [Remplacer] : la feuille de l'épingle attend la nouvelle cible.
  function attenteRemplacer() { return feuille !== null && feuille.genre === 'epingle' && feuille.cible === 'attente'; }
  // La ligne du champ 9 de l'épingle posée de numéro `numero`, −1 sinon.
  function ligneEpinglePosee(numero) { return vue ? (cherche(vue.epingles, EP_LIGNES, EP_LARGEUR, EP_NUMERO, numero) ? 0 : -1) : -1; }
  // (lot I5-carmin-b, voie P2) Le toucher de la nouvelle cible : la cible d'un Appel au même point (toucherSol : une cellule
  // de son corps qui porte un gisement, un flocon révélé ; sinon cibleAppel, l'aimant compris) ; trouvée, remplacer est
  // soumis et la feuille se ferme ; sinon rien ne part, l'écran dit pourquoi, et la feuille attend encore.
  // (décision 211-4) L'ordre de l'épingle est gardé : la règle `remplacer` tire le type de la cible, une Morsure et un Tenir se demandent donc eux-mêmes. Lu sans rien faire, pour le
  // toucher et pour son aperçu : `{ x, y, mot, refus, faire, appel, couture }`, `mot` celui de la bulle, `appel` la cible dont le trait se dessine. Formes d'avant : une Morsure devenait
  // un Appel, sans un mot ; la cible d'un Tenir était celle d'un Appel, ton corps refusé ; une cible refusée annulait l'attente, et le toucher d'après posait un Appel.
  function cibleRemplacer(sx, sy) { lireRemplacer(sx, sy).faire(); }
  function lireRemplacer(sx, sy) {
    const numero = feuille.numero, type = vue.epingles[rangEpinglePosee(numero) * EP_LARGEUR + EP_TYPE], [cx, cy] = mondeEntier(sx, sy);
    const non = (mot, cle, plus = null, x = cx, y = cy) => ({ x, y, mot, refus: true, faire: () => dire(cle, plus), appel: null, couture: null });
    const oui = (mot, x, y, faire) => ({ x, y, mot, refus: false, faire: () => { feuille = null; faire(); }, appel: null, couture: null });
    if (type === TYPE_MORSURE) {
      const m = morsureSous(sx, sy);
      if (m === null) return non(BULLES.mordreRien, 'mordreRien');
      if (m.x === feuille.x && m.y === feuille.y) return non(BULLES.dejaMordue, 'dejaMordue', null, m.x, m.y);
      const defaut = defautPortee(vue, m);
      return defaut !== null ? non(DEFAUTS_QUESTION[defaut], 'morsureRestee', { defaut }, m.x, m.y) : oui(BULLES.mordreIci, m.x, m.y, () => deplacerMorsure(numero, m));
    }
    if (type === TYPES_EPINGLE.tenir) {
      const c = cibleTenirSous(sx, sy);
      return c === null || !tenirConvient(vue, c.x, c.y) ? non(BULLES.tenirRien, 'tenirCible') : oui(tenirAttire(vue, c.x, c.y) ? BULLES.tenirFlocon : BULLES.tenirBras, c.x, c.y, () => changerEnTenir(numero, c.x, c.y));
    }
    const c = cibleRemplacement(sx, sy);
    if (c === null) return { ...non(null, ''), faire: () => { if (proprioSous(cx, cy) === JOUEUR) dire('corps'); else direSansCible(sx, sy); } };
    return { ...oui(null, c.x, c.y, () => { if (soumettre({ type: 'remplacer', epingle: numero, x: c.x, y: c.y })) compte.remplacements++; }), appel: c };
  }
  // La Morsure `m` prend la place de l'épingle `numero` : avec un Appel libre, au même tic ; sinon l'ancienne se lève et la nouvelle part avec son Appel (rendreMorsure). À l'acte II, où elle
  // peut rompre un Pacte, son aperçu garde le dernier mot
  function deplacerMorsure(numero, m) {
    const droit = relationsDe(vue, m.cible) === null, libre = libres() > 0;
    if (libre && droit) soumettre(m);
    soumettre({ type: 'rappeler', epingle: numero }); compte.levees++;
    if (libre && !droit) lancer(m); else if (!libre) { morsureDue = { cible: m.cible, x: m.x, y: m.y, droit, tic: vue.tic, leve: partis.at(-1) }; message = null; }
  }
  function cibleRemplacement(sx, sy) {
    const w = pointVise(camera, sx, sy), x = Math.floor(w.x), y = Math.floor(w.y);
    let c = null;
    if (x >= 0 && y >= 0 && x < vue.W && y < vue.H) {
      const i = y * vue.W + x, p = vue.proprio[i];
      if (p === JOUEUR) c = gisementDe(vue, i) >= 0 ? { x, y } : floconDessine(vue, w.x, w.y, w);
      else if (p !== PROPRIO_MUR) c = cibleAppel(vue, w.x, w.y, camera.echelle, aimant(), w);
    }
    return c;
  }
  // (J3) La ligne du champ 7 du gisement de numéro `numero` s'il porte une colonie (champ 38), −1 sinon.
  function colonieDe(v, numero) {
    for (let r = 0; r < GI_LIGNES; r++) if (v.gisements[r * GI_LARGEUR + GI_NUMERO] === numero) return retenueDe(v, r, ligneRetenue) ? r : -1;
    return -1;
  }
  // (J2) Le cœur du joueur est-il dans l'empreinte (champ 4) de la structure de rang r ? [Rétracter] est alors refusé.
  function coeurDans(r) {
    for (let c = 0; c < CO_LIGNES; c++) {
      const x = vue.coeurs[c * CO_LARGEUR + CO_X], y = vue.coeurs[c * CO_LARGEUR + CO_Y];
      if (x >= 0 && y >= 0 && x < vue.W && y < vue.H && vue.structure[y * vue.W + x] === r + 1) return true;
    }
    return false;
  }
  const lesMercis = { n: 0, lignes: [] }, rivalesVues = { n: 0, lignes: [] }, autresVues = { n: 0, lignes: [] };
  const GENRE_PROPOSITION = 11;   // (lot I4) le genre de l'épingle avec proposition (champ 24)
  const ligneRetenue = {};   // (J3) la ligne du champ 38 relue par colonieDe, reprise
  const ligneSite = {};      // (lot I3) la ligne du champ 41 relue par siteDe, reprise
  // (lot I3) le nom de chaque vocation par son code : la carte de vouer et sa notion (partie 3 § 2.8)
  const NOMS_CARTES = Object.fromEntries(Object.entries(VOCATIONS_SITE).map(([n, c]) => [c, n]));
  function aMerci(org) {
    mercis(vue, lesMercis);
    for (let r = 0; r < lesMercis.n; r++) if (lesMercis.lignes[r].org === org && lesMercis.lignes[r].attaquant === JOUEUR) return true;
    return false;
  }

  // Le candidat décrit par une puce, relu dans la trame (sa position a pu changer).
  function trouver(p) {
    if (p.genre === 'rivale') return vue.proprio[p.y * vue.W + p.x] === p.org ? { genre: 'rivale', org: p.org, x: p.x, y: p.y } : null;
    if (p.genre === 'epingleRivale') {
      epinglesRivales(vue, rivalesVues);
      const l = rivalesVues.lignes[p.rang];
      return p.rang < rivalesVues.n && l.org === p.org ? { genre: 'epingleRivale', org: l.org, rang: p.rang, x: l.x, y: l.y } : null;
    }
    if (p.genre === 'structureAutre') {
      structuresAutres(vue, autresVues);
      for (let r = 0; r < autresVues.n; r++) {
        const l = autresVues.lignes[r];
        if (l.org === p.org && l.numero === p.numero) { const n = Math.hypot(l.nx, l.ny) || 1; return { genre: 'structureAutre', org: l.org, numero: l.numero, t: l.t, rang: r, x: l.x, y: l.y, nx: l.nx / n, ny: l.ny / n }; }
      }
      return null;
    }
    if (p.genre === 'site' || p.genre === 'organe') {   // (lot I3) relu au champ 41 ; voué entre-temps, il est un organe
      const l = siteDe(vue, p.numero, ligneSite);
      return l === null || l.piste !== p.piste ? null : { genre: l.etat <= ETATS_SITE.mur ? 'site' : 'organe', numero: p.numero, rang: p.numero, piste: l.piste, x: l.x, y: l.y };
    }
    if (p.genre === 'forme') {   // (T2b-4, 193 c) une forme nommée qui n'est pas une cible de la carte
      const r = ligneForme(vue, p.numero, p.t);
      return r < 0 ? null : { genre: 'forme', numero: p.numero, t: p.t, rang: r, x: vue.structures[r * ST_LARGEUR + 2], y: vue.structures[r * ST_LARGEUR + 3] };
    }
    if (p.genre === 'gisement') {
      const r = colonieDe(vue, p.numero);
      return r < 0 ? null : { genre: 'gisement', numero: p.numero, rang: r, x: vue.gisements[r * GI_LARGEUR + GI_X], y: vue.gisements[r * GI_LARGEUR + GI_Y] };
    }
    if (p.genre === 'epingle') {
      for (let r = 0; r < EP_LIGNES; r++) if (vue.epingles[r * EP_LARGEUR + EP_NUMERO] === p.numero) return { genre: 'epingle', numero: p.numero, rang: r, x: vue.epingles[r * EP_LARGEUR + 1], y: vue.epingles[r * EP_LARGEUR + 2] };
    } else if (p.genre === 'coeur') {
      if (vue.coeurs[p.rang * CO_LARGEUR + CO_X] >= 0) return { genre: 'coeur', rang: p.rang, x: vue.coeurs[p.rang * CO_LARGEUR], y: vue.coeurs[p.rang * CO_LARGEUR + 1] };
    } else {
      const r = ligneStructure(vue, p.numero, p.t);
      if (r >= 0) return { genre: 'structure', numero: p.numero, t: vue.structures[r * ST_LARGEUR + ST_TYPE] & 15, rang: r, x: vue.structures[r * ST_LARGEUR + 2], y: vue.structures[r * ST_LARGEUR + 3] };
    }
    return null;
  }

  // un message sans son instant : `{ cle }`, et ce que son texte nomme (un jalon refusé, une rivale touchée)
  const copieMessage = ({ t, ...reste }) => reste;   // sans son instant : ce qu'il dit, et de quoi le dire

  /** L'état de l'écran que lisent le bandeau, les feuilles, les lentilles et observer() : un objet neuf à chaque appel. */
  function etat() {
    return { feuille, question, loupe, ruban, lecture, pause: vitesse === 0, vitesse, passer: passable(), passe: retour > 0, lent: lents > 0, lentille, nutriment, palier: camera.palier ?? 0, ...compte, objectifPlie: pli ?? ordonne,
      // une Morsure due dit ce qu'elle attend tant qu'elle attend, sous un message plus frais
      message: message ? copieMessage(message) : morsureDue ? { cle: morsureDue.droit ? 'morsureDeplacee' : 'morsureDue' } : appelsDus.length > 0 ? { cle: 'appelDu' } : envoye !== null ? { cle: 'acteDu', type: envoye.type } : null, envoye, epingle: rangEpinglePosee(epingleChoisie) >= 0 ? epingleChoisie : 0,
      attendus: appelsDus.length === 0 ? attendus : [...attendus, ...appelsDus.map(a => (a.jalons !== undefined ? { genre: 'appel', ordre: a.ordre, x: a.x, y: a.y, jalons: a.jalons } : { genre: 'appel', x: a.x, y: a.y }))], lame,
      // (S1-2c1, décision 161) la barre et l'esquisse, l'aperçu de l'ordre visé, la croix du clavier
      arme, coeurCourt, jalons, jalonRefuse, visee, croix, clavier: clavier && lettres, raccourcis: lettres, boutTrait, fantome, appelIci: offertIci() === null ? null : nomAppel(offertIci()), refusIci: refusIci(), refusElle: refusElle(), autreCorps: offreCoupe()?.autre ?? null, sansAppel: offreCoupe()?.sansAppel === true, renvoient: quiRenvoient(), jusquici, arrete, pioche: pioche ? { ...pioche } : null, refus: refus ? { ...refus } : null, causeDite: causeDite && (message !== null || refus !== null), reglages, reglagesTenus, verrous, enVol, hate: hateParti(), surCoeurAzur, surObjectif };
  }

  /** Un compteur qui change dès que l'état de l'écran a pu changer (geste, bouton, trame) : la page ne refait la surcouche
   * et le HUD que s'il a bougé (ou la caméra, ou le temps affiché). */
  const versionEtat = () => version;

  /** Une loupe (de sélection ou de lecture) est-elle ouverte ? Elle grossit la peau vivante : l'écran se refait à chaque image. */
  const loupeOuverteEcran = () => loupe !== null || lecture !== null;

  /** (S1-1d, 153 e) L'anneau et le mot « Azur » que la toile vient de dessiner (scene().azur de lentilles.js), ou null ; (163 c) la
   * scene entière et les mots de l'écran du J2 (ecran-j2.js, mots) : un toucher dessus est un toucher sur ce qu'ils nomment. */
  function etiquettes(azur, scene = null, mots = null) { azurToile = azur ?? null; sceneToile = scene; motsToile = mots; dessins++; }

  /** (236 d) Le trait de la Lame que l'écran dessine à cette image (propositions.js, trait), ou null : le tracé s'y aimante. */
  function proposer(coupe) { proposee = coupe ?? null; }

  /** (S1-2c2, 164 h ; WCAG 2.1.4) Les raccourcis d'une lettre servent-ils ? Avec un argument, le choix du joueur (raccourcis.js). */
  function raccourcis(oui) { if (oui !== undefined && oui !== lettres) { lettres = oui; clavier = false; version++; } return lettres; }

  return { gestes, trame, image, bouton, appuyer, lacher, aEteLu, etat, etiquettes, proposer, calme, raccourcis, surObjectif: viserObjectif, version: versionEtat, loupeOuverte: loupeOuverteEcran };
}
