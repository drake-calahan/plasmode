// PLASMODE v2 — installation des règles du corps sur un monde neuf : champs, comptes de matière, tableaux de travail
// et étapes du tic, dans l'ordre du cahier du jalon 1 (§ 7.4, tâche 6). Les étapes qui servent les organismes un à un le
// font dans l'ordre de ordre(monde), qui tourne d'un cran à chaque tic ; aucun résultat n'en dépend : chaque étape lit
// l'état du début de l'étape, et toute somme sur les organismes se fait par numéro croissant.
//
// Ordre du tic : fins des verrous des jetons → commandes → pouls → pointes (notées par tic de naissance) → transport (et
//   bilans locaux, épaississement) → veines → tissu → croissance (deux phases, puis la révélation autour des cellules
//   nées) → morts (deux phases : relevé, puis enterrer) → cœurs (une fois par seconde, les corps, le cœur d'un corps
//   séparé sans coupe dans le plus grand morceau, et le statut délié ; à chaque tic, la migration de faim, qui fait ses pas aux tics ≡ 59 mod 60 ; une fois par seconde,
//   cœurs provisoires et fontes : coeur.js, etapeCoeurs) → (une fois par seconde : le mucus s'efface, les gisements sont
//   recomptés et annoncés, les Appels atteints sont retirés) → passe des structures de l'organisme o, d'un seul tenant,
//   aux tics ≡ 2o − 1 mod 10 (structures/) → objectifs (la règle du lieu : lieux/regle.js) → bilans (sommes faites à chaque tic, écrites une fois par seconde ; bilan du
//   pouls à sa fin).
// Au J2 (cahier du jalon 2, § 3.2) s'ajoutent : le lieu (effets datés) après les commandes ; les contacts aux tics ≡ 1
//   (mod 10) avant les structures ; le territoire de o après sa passe et la décision des rivales, toutes au tic ≡ 2 (mod
//   10 ; décision 44) ; après les bilans, la fin de pouls (tic ≡ 59 mod 60 : expression, marques, aperçus, Humeur) puis l'observateur. Ces étapes
//   sont des souches neutres à la tâche 1 du lot 0a : le tic du J1 est inchangé.
// « Une fois par seconde » : au tic de reste 9. Une étape d'une fois par seconde reste interprétée pendant des milliers de
// tics, et l'interpréteur met en boîte chaque nombre à virgule qu'il calcule (une allocation) : celles qui calculent avec
// des nombres à virgule (cœurs, bilans) sont appelées à chaque tic et n'écrivent qu'une fois par seconde ; les autres
// (gisements, intentions) ne manipulent que des entiers et confient leurs nombres à virgule à des
// fonctions optimisées tôt (longues boucles, ou appelées à chaque tic).

import { etape, ORGANISMES_MAX } from './monde.js';
import { installerSol, effacerMucus, releverGisements, revelerParExploratrices } from './sol.js';
import { installerCorps } from './corps.js';
import { horlogeInterne } from './evolution/regles-propres.js';
import { installerPouls, battre } from './pouls.js';
import { evaluerPointes } from './pointes.js';
import { installerTransport, transporter } from './transport.js';
import { installerVeines, adapterVeines } from './veines.js';
import { ajusterTissu, installerTissusPassifs, tissusPassifs } from './tissu.js';
import { installerCroissance, bourgeonner, releverMorts, enterrer } from './croissance.js';
import { installerCoeur, etapeCoeurs } from './coeur.js';
import { installerRuptures, publierRuptures } from './rupture.js';
import { installerBudget, ecrireBudget } from './budget.js';
import { installerIntention, verifierIntentions, etapeJetons, entretenirMorsures } from './intention.js';
import { installerCommandes } from './commandes.js';
import { installerBilans, faireBilans } from './bilan.js';
import { installerStructures } from './structures/index.js';
import { etapeObjectifs } from './lieux/regle.js';
import { installerAppels } from './appels.js';
import { suivreOdeurs } from './odeur.js';
import { installerContacts, etapeContacts, demandeContact, arbitrageNaissance } from './contact.js';
import { calculerTerritoire, installerTerritoire, pointsTerritoire, facteurTerritoire } from './territoire.js';
import { humeurFinDePouls } from './humeur.js';
import { installerCoupes, naissanceCicatrice } from './coupe.js';
import { versementPoussee, avancerPoussees } from './poussee.js';
import { fonteRendre, installerRendre } from './rendre.js';
import { installerSel, autodigerer, habituer } from './sel.js';
import { effetsDates, accumuler, finDeRonde, installerObservateur, facteurLampe, facteurAbsorption } from './observateur.js';
import { calculerApercus, installerApercus } from './apercus.js';
import { deciderRivales, prechaufferRivales, suivreCoupes, suivreAnnonces, PHASE_RIVALES } from './rivales/rivale.js';
import { finDeRondeTroc, finDePacte } from './troc.js';
import { avancerContactAmi } from './fusion.js';
import { naissanceAzur } from './rivales/azur.js';
import { sucreDeLumiere } from './rivales/lichen.js';
import { installerChampsPhage, marquerMortsPhage, enterrerPhage } from './rivales/phage.js';
import { etapeExpression, parametresCellule } from './evolution/expression.js';
import { evaluerMarques } from './evolution/marques.js';
import { ouvrirPiocheDue } from './evolution/pioche.js';
import { suivreCoeurs } from './viser-coeur.js';
import { installerTraiter, finirMercis, marquesDeLActe } from './traiter.js';
import { installerRepas } from './repas.js';
import { installerRetenue, repousserColonies, calculerApercusRetenue } from './retenue.js';
import { installerSitesOrgane, majSitesOrgane } from './organes/sites-organe.js';

/**
 * Point d'appel naissancePermise (appels.js) : les deux règles de l'étape 9 (§ 3.2) qui l'occupent, sans en changer
 * aucune. La cicatrice (coupe.js, lot 0a) vaut pour toute souche et efface la cicatrice échue : elle est lue d'abord ; la
 * règle d'Azur (rivales/azur.js, lot R) ne vaut que pour la souche Azur. Une cellule naît si les deux le permettent.
 */
/** Le facteur d'entretien du J2 : l'attrition du territoire (territoire.js) puis la lampe du laborantin
 *  (observateur.js, § 3.10.11), multipliés ; chacun vaut 1 hors de sa règle. */
function facteurTerritoireEtLampe(monde, i) {
  return facteurTerritoire(monde, i) * facteurLampe(monde, i);
}

function naissanceCicatriceEtAzur(monde, o, i) {
  return naissanceCicatrice(monde, o, i) && naissanceAzur(monde, o, i);
}

/** Options des règles (communes à tous les organismes, gardées dans monde.etat.regles). */
export const REGLES = {
  richesseDetritus: 1,       // richesse du sol que laisse une cellule morte seule ou coupée (gisement pauvre)
  effacementMucus: 0.995,    // facteur appliqué au mucus chaque seconde
};

/**
 * Installe les règles du corps. À appeler sur un monde neuf, avant de créer les organismes.
 * `options.structures` : paramètres de la reconnaissance des structures (structures/parametres.js), ou false pour ne pas
 * l'installer (mesures du corps seul).
 * @param {object} monde
 * @param {Partial<typeof REGLES> & { structures?: object | false }} [options]
 */
export function installerRegles(monde, options = {}) {
  const { structures = {}, appels = {}, ...regles } = options;
  for (const nom of Object.keys(regles)) if (!(nom in REGLES)) throw new RangeError(`installerRegles : option inconnue « ${nom} »`);
  monde.travail = {};
  // les points d'appel du J2 (appels.js ; cahier du jalon 2, § 3.11) : posés avant tout, gelés, jamais réassignés
  // (le contact, contact.js, installe ses deux points : la demande dans le système de S et la naissance disputée ; le
  // territoire, territoire.js, la préemption des pointes et l'attrition ; ils ne jouent que dans un lieu ou une scène du
  // J2, acte ≥ 1, deux organismes au moins ; naissancePermise : la cicatrice, coupe.js, lot 0a, puis la règle d'Azur,
  // rivales/azur.js, lot R, composées par naissanceCicatriceEtAzur ci-dessous ; facteurEntretien : l'attrition du
  // territoire puis la lampe du laborantin, composées par facteurTerritoireEtLampe ci-dessus ; facteurAbsorption : la
  // lampe du laborantin coupe l'absorption, observateur.js, décision 88 a ; parametresCellule : le jeu
  // de paramètres de chaque cellule pendant une onde d'expression, evolution/expression.js, lot E, lu par le pouls, les
  // pointes, le transport, les veines, le tissu et la croissance : appels.js, modeJeu ; décision 45 du cahier)
  installerAppels(monde, { demandeContact, arbitrageNaissance, pointsPointe: pointsTerritoire, facteurEntretien: facteurTerritoireEtLampe, facteurAbsorption, naissancePermise: naissanceCicatriceEtAzur, versementPoussee, fonteRendre, parametresCellule, ...appels });
  // Rendre (rendre.js, lot 0a, tâche 6) : ses tableaux de travail (branche aval, structures lues)
  installerRendre(monde);
  // Traiter (traiter.js, lot 0a, tâche 7) : le drapeau d'acte du joueur, lu à l'étape 15
  installerTraiter(monde); installerRepas(monde);
  // la chauffe de la décision des rivales, une fois par processus, avec les structures (lot R ; rivales/rivale.js)
  if (structures !== false) prechaufferRivales(monde);
  installerSol(monde, { ...REGLES, ...regles });
  installerCorps(monde);
  // les colonies et la Retenue (retenue.js, lot C2 du jalon 3) : champs d'organisme retenue et retenueSuivi, travail
  installerRetenue(monde);
  // les sites d'organe de l'acte II (organes/sites-organe.js ; cahier du J3, partie 3 § 2.8, lot E4) : champs d'organisme
  // sitesOrgane et sitesOrganeCellules, tableaux des effets (facteurG, citerne, plancher) lus par le transport, les veines,
  // le tissu et le contact
  installerSitesOrgane(monde);
  // le sel et l'habituation de l'acte II (sel.js ; cahier du J3, partie 4 § 2.3, lot L1) : champs sel (sol) et hab
  installerSel(monde);
  // le Phage de l'acte II (rivales/phage.js ; cahier du J3, partie 2 § 2.4 et § 5.2, lot R4) : champs iota et tPhage,
  // neutres à 0 hors d'un lieu qui a un Phage
  installerChampsPhage(monde);
  installerPouls(monde);
  installerTransport(monde);
  installerVeines(monde);
  installerIntention(monde);
  // les coupes du J2 (coupe.js) : cellules coupées, recherche bornée, chute du drapeau entaillee avec son arête
  installerCoupes(monde);
  installerCroissance(monde);
  // sprint S1, § 2.16 (rupture.js) : le relevé des morts du joueur, avant le crochet qui ôte un cœur mort de coeurs[]
  installerRuptures(monde);
  installerCoeur(monde);
  installerBilans(monde);
  installerBudget(monde);   // sprint S1, § 2.17
  // l'observateur du J2 (observateur.js, lot 0b, § 3.10.10) : champs lampe et qmFige, compte sorti, travail
  installerObservateur(monde);
  // les verrous des jetons qui finissent à ce tic, avant les commandes du tic (un jeton libéré au tic fin sert à une
  // commande de ce tic ; intention.js) : la seule étape placée avant celle des commandes
  etape(monde, 'jetons', etapeJetons);
  monde.etapes.unshift(monde.etapes.pop());
  // J2, étape 3 : les effets datés du lieu (observateur.js ; cahier du jalon 2, § 3.2), juste après les commandes
  // (et la fin des mercis : traiter.js)
  etape(monde, 'lieu', etapeLieu);
  etape(monde, 'pouls', battre);
  etape(monde, 'pointes', evaluerPointes);
  etape(monde, 'transport', transporter);
  etape(monde, 'veines', adapterVeines);
  etape(monde, 'tissu', ajusterTissu);
  etape(monde, 'croissance', croitre);
  etape(monde, 'morts', releverMorts);
  // (J3-22, lot R4 : dans un lieu qui a un Phage, ses morts sont marquées en phase 1, après le relevé, et meurent en
  // phase 2, après les morts de maigreur ; rivales/phage.js. Rien ailleurs)
  etape(monde, 'enterrer', enterrerDuTic);
  // (décision 161 k du J3, tâche S1-2c3) les Appels du joueur posés sur une odeur suivent les flocons révélés par les naissances du tic
  etape(monde, 'odeurs', suivreOdeurs);
  // la migration de faim ne fait un pas qu'aux tics ≡ 59 (mod 60), mais son choix est calculé à chaque tic (coeur.js)
  etape(monde, 'coeurs', etapeCoeurs);
  etape(monde, 'mucus', effacerMucus, { periode: 10, phase: 9 });
  etape(monde, 'gisements', releverGisements, { periode: 10, phase: 9 });
  // (décision 212 a du J3, lot T2b-7) les ordres du joueur posés sur le cœur d'une rivale le suivent, après son pas et avant le relevé des épingles
  etape(monde, 'viser', suivreCoeurs, { periode: 10, phase: 9 });
  etape(monde, 'intentions', verifierIntentions, { periode: 10, phase: 9 });
  // J3-04 : les tissus passifs (cuirasse, grenier, gaine), au bloc 1/s, après les intentions (tissu.js) ; rien avant l'acte II
  installerTissusPassifs(monde);
  etape(monde, 'tissusPassifs', tissusPassifs, { periode: 10, phase: 9 });
  // J2, étape 11 : les contacts entre organismes, aux tics ≡ 1 (mod 10), avant la passe des structures de l'organisme 1
  installerContacts(monde);
  etape(monde, 'contacts', etapeContacts, { periode: 10, phase: 1 });
  if (structures !== false) installerStructures(monde, structures);
  // J2, étape 12 : le territoire de l'organisme o après sa passe (tics ≡ 2o − 1 mod 10) ; étape 13 : la décision de
  // toutes les rivales au même tic, ≡ PHASE_RIVALES = 2 (mod 10), sur l'état figé, puis leurs actions dans l'ordre des
  // indices (décision 44 du directeur, § 0.9 ; rivales/rivale.js, deciderRivales), dans un tableau préalloué (une ligne
  // de 8 entiers par organisme)
  installerTerritoire(monde);
  etape(monde, 'territoires', etapeTerritoires);
  monde.travail.decisionRivale = new Int32Array(8 * (ORGANISMES_MAX + 1));
  etape(monde, 'rivales', etapeRivales);
  // la règle du lieu (lieux/regle.js ; cahier du jalon 1, § 4.6) : défaites à chaque tic, objectif aux tics ≡ 0 (mod 10),
  // fin datée au tic fin − 1 ; rien sur un monde sans lieu
  etape(monde, 'objectifs', etapeObjectifs);
  // les bilans ne sont écrits qu'une fois par seconde (tic de reste 9), mais leurs sommes sont faites à chaque tic (bilan.js)
  etape(monde, 'bilans', m => faireBilans(m, m.tic % 10 === 9));
  // J2, étape 15 : en fin de pouls (tic ≡ 59 mod 60) l'expression, les marques, les aperçus et l'Humeur ; à chaque tic
  // l'observateur accumule, et sa ronde finit aux tics ≡ 1 799 (mod 1 800)
  // les aperçus des réglages (apercus.js, lot 0b, § 3.10.13) : état déclaré `apercus`, sortie monde.travail.apercus
  installerApercus(monde);
  etape(monde, 'finDePouls', finDePouls, { periode: 60, phase: 59 });
  etape(monde, 'observateur', etapeObservateur);
  installerCommandes(monde);
  return monde;
}

// (décision 182 a du J3, lot T2b-1a) la cellule que chaque Poussée fait à ce tic est payée juste avant les naissances : rien ne la mange entre les deux
function croitre(monde) { avancerPoussees(monde); bourgeonner(monde); }

// l'étape enterrer (phase 2 des morts), précédée des marques du Phage (phase 1) et suivie de ses morts (lot R4)
function enterrerDuTic(monde) {
  marquerMortsPhage(monde);
  enterrer(monde);
  enterrerPhage(monde);
  publierRuptures(monde);   // sprint S1, § 2.16 : les séparations des morts du tic, coupes de l'étape des commandes comprises
}

function etapeLieu(monde) {
  effetsDates(monde);
  // J3-05 (cahier du jalon 3, § 3.3, étape 3) : la repousse des colonies, après les effets datés (retenue.js)
  repousserColonies(monde);
  // J3-21 (cahier du J3, § 3.3, étape 3, après la repousse) : le sucre de lumière du Lichen (rivales/lichen.js ; lot R3)
  sucreDeLumiere(monde);
  // décision 63 (b) du cahier du J3 : les gisements sansTache révélés par les exploratrices élues (sol.js)
  revelerParExploratrices(monde);
  finirMercis(monde);
  // lot E1 du J3 (partie 3 § 2.2) : l'Horloge interne de chaque organisme (gel à prevu − 60, manques ; regles-propres.js),
  // avant le transport et le tissu qui lisent la zone gelée
  const nO = monde.organismes.length;
  for (let o = 1; o < nO; o++) if (monde.organismes[o].etatJ2 !== undefined) horlogeInterne(monde, o);
  // J3-61 (cahier du J3, § 3.3, étape 3, en dernier) : l'autodigestion des cellules sur le sel (sel.js ; acte II)
  autodigerer(monde);
}

function etapeTerritoires(monde) {
  const r = monde.tic % 10, nO = monde.organismes.length;
  for (let o = 1; o < nO; o++) if ((2 * o - 1) % 10 === r) calculerTerritoire(monde, o);
}

function etapeRivales(monde) {
  suivreCoupes(monde);   // (décision 164 c, à chaque tic : une coupe se voit au tic où elle prend, sous `conduite: 1`)
  suivreAnnonces(monde);   // (décision 215 d, avant ses échéances : une coupe se pare jusqu'au tic où elle partirait)
  // (dès l'organisme 1 : deux rivales sauvages dans duelMiroir, lot R, tâche 6 ; deciderRivales ne joue que les rivales)
  if (monde.tic % 10 === PHASE_RIVALES) deciderRivales(monde, monde.travail.decisionRivale);
}

function finDePouls(monde) {
  // J3-61 (cahier du J3, § 3.3, étape 19, en tête ; DA-7 : après le bilan) : l'habituation au sel (sel.js ; acte II)
  habituer(monde);
  etapeExpression(monde);
  // les sites d'organe du joueur (lot E4 du J3, partie 3 § 5 : après etapeExpression) : naissance, maturité, siteMur,
  // actif, étiolé ; les coûts des organes livrés (Citerne, Sphincter) sont l'entretien de leur tissu organe (tissu.js)
  const nO = monde.organismes.length, sortie = monde.travail.apercus;
  if (nO > 1) majSitesOrgane(monde, monde.organismes[1]);
  evaluerMarques(monde);
  // (J3-43, lot E3b, partie 3 § 2.5 : la pioche due de l'acte II s'ouvre à la fin du pouls, après les marques ; pioche.js)
  if ((monde.etat.acte | 0) >= 2 && monde.etat.lieu && monde.etat.lieu.issue.etat === 'enCours') ouvrirPiocheDue(monde);
  for (let o = 1; o < nO; o++) calculerApercus(monde, o, sortie);
  // J3-06 : les aperçus de la Retenue écrits pour la trame (retenue.js ; § 3.3, étape 19)
  calculerApercusRetenue(monde);
  // les épingles de Morsure dont la cible est morte tombent, les couloirs sont recalculés (intention.js), puis l'Humeur
  entretenirMorsures(monde);
  humeurFinDePouls(monde);
  // (lot R7 du J3, partie 2 § 5.3, étape 19 : les fins de Pacte ; troc.js)
  if ((monde.etat.acte | 0) >= 2) finDePacte(monde);
  // (lot R8 du J3, partie 2 § 3.6, étape 19 : le contact ami de chaque rivale, que la Fusion lit ; fusion.js)
  if ((monde.etat.acte | 0) >= 2) avancerContactAmi(monde);
}

function etapeObservateur(monde) {
  // (étape 15, après la fin de pouls : au tic d'un Dévorer ou d'un Épargner du joueur hors d'une fin de pouls, les marques,
  // faits 5 et 17 ; traiter.js)
  marquesDeLActe(monde, evaluerMarques);
  accumuler(monde);
  // (lot R6 : le plafond d'Humeur du Troc, +3 par ronde et par rivale, repart en fin de ronde ; troc.js)
  if (monde.tic % 1800 === 1799) { finDeRonde(monde); finDeRondeTroc(monde); }
  publierRuptures(monde);   // sprint S1, § 2.16 : celles des morts d'après l'étape des morts (contacts, coupes des rivales, prélèvement)
  ecrireBudget(monde);      // sprint S1, § 2.17 : le champ 49, à la fin du pouls
}
