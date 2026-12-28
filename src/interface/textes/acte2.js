// PLASMODE v2 — les textes de l'acte II à l'écran (cahier du jalon 3, partie 5 § 2.1 à § 2.3 ; lot I1) : les puces des
// nutriments et les jauges du bandeau à K ≥ 2, les noms des icônes chiffrées, la feuille du gisement à colonie et les
// boutons de la Retenue. Données et fonctions pures, sans DOM ni monde ; hud.js les met en page. Chaque texte passe le
// relevé du lexique (Cueillir, Récolter, Piller, Retenue, colonie, lysat sont des termes ; « Cœurs repus », pluriel de
// « Cœur repu »). Typographie d'Éveil : signe moins « − », virgule décimale, « ± 0 » pour zéro.
import { rnd, dixieme, duree, feuilleCoeur as feuilleCoeurEveil, COEUR_ATTEND, COEUR_COUPE, phraseCoupure } from './eveil.js';
import { virgule, AIDE_GESTES, nomSouche, PULSIONS, ACTIONS, signeEntier, TITRE_PREMIERE_FOIS, TITRE_PREMIERE_RENCONTRE, cellulesVues } from './acte1.js';

const gele = o => Object.freeze(o);
const signe = n => (n > 0 ? `+ ${n}` : n < 0 ? `− ${-n}` : '± 0');
const entier = x => String(Math.round(x));

/** Les noms lus par un lecteur d'écran des icônes chiffrées du bandeau à K ≥ 2 (§ 2.1). */
export const ICONES = gele({ repus: 'Cœurs repus', delies: 'Bras coupés' });

/** La puce d'un nutriment : sa lettre et le surplus du dernier pouls arrondi à l'unité, « P + 3 », « P − 2 », « P ± 0 ». */
export const puceNutriment = (lettre, surplus) => `${lettre} ${signe(rnd(surplus))}`;
/** Le ton d'une puce : celui du signe du surplus arrondi (le ton du surplus positif ou négatif du J2 ; nul : neutre). */
export const tonSurplus = surplus => { const r = rnd(surplus); return r > 0 ? 'hausse' : r < 0 ? 'baisse' : 'neutre'; };
/** Le chiffre d'une jauge du trésor : « 40 S ». */
export const jauge = (tresor, lettre) => `${entier(tresor)} ${lettre}`;

/** Les crans de la Retenue, dans l'ordre de leurs codes (0, 1, 2 ; champ 38, RE_CRAN) : les noms des boutons. */
export const CRANS_RETENUE = gele(['cueillir', 'recolter', 'piller']);
/** Le nom de la puce d'un gisement à colonie dans la rangée de puces de la feuille. */
export const PUCE_GISEMENT = 'Colonie';
/** Les boutons de la feuille du gisement à colonie (Crans et réglages du lexique). */
export const BOUTONS_RETENUE = gele({ cueillir: 'Cueillir', recolter: 'Récolter', piller: 'Piller' });
/** (Décision 82 f du J3, tâche I1b) Le bouton de la feuille du gisement à colonie qui pose l'Appel sur le gisement. */
export const BOUTON_APPEL = 'Appel';

/**
 * L'aperçu d'un bouton de la Retenue (§ 2.3), sa première ligne : le plafond de son cran, « ≤ 2 P par pouls », ou « sans
 * plafond » (plafond −1). (Tâche I1b, décision 82 d : « 2 P par pouls au plus » avant ; raccourci pour que N* tienne sur
 * la ligne suivante et que les boutons tiennent sur deux colonnes.) Le P prévu et l'équilibre du cran tenu (champ 38)
 * sont dans la feuille (feuilleGisement).
 */
export const apercuRetenue = plafond => (plafond < 0 ? 'sans plafond' : `≤ ${entier(plafond)} P par pouls`);
/** (Décision 82 d) La seconde ligne de l'aperçu d'un bouton de la Retenue : N* de son cran, « équilibre 105 P », ou
 * « aucun équilibre » (−1). */
export const equilibreRetenue = n => (n < 0 ? 'aucun équilibre' : `équilibre ${entier(n)} P`);

/**
 * La feuille du gisement à colonie (§ 2.3) : `{ vu, pourquoi }`. Vu : le reste du gisement (champ 7) et la colonie N ;
 * Pourquoi : le cran tenu et son P prévu par pouls, l'équilibre N* au rythme prévu et l'épuisement en pouls (champ 38).
 */
// (T3-6) `environ` : la colonie n'est pas couverte entière, ou une autre y mange : le prévu n'y est juste qu'à peu près, il se dit en P entiers
export function feuilleGisement({ reste, colonie, cran, prevu, equilibre, epuisement, environ = false }) {
  const nom = BOUTONS_RETENUE[CRANS_RETENUE[cran]] ?? BOUTONS_RETENUE.piller;
  return {
    vu: [`Gisement de P · reste ${entier(reste)} P`, `colonie : ${entier(colonie)} P`],
    pourquoi: [
      `Retenue ${nom} : ${environ && prevu >= 0.5 ? `environ ${entier(prevu)}` : `prévu ${virgule(prevu)}`} P par pouls.`,
      equilibre < 0 ? 'Au rythme prévu, aucun équilibre : la colonie se vide.' : `Au rythme prévu, la colonie tient à ${entier(equilibre)} P.`,
      epuisement < 0 ? 'À ce rythme, elle ne s\'épuise pas.' : `Vide dans ${dureeDite(6 * Math.round(epuisement))}.`,
    ],
  };
}

/** (Décision 92 e, lot I2b) La ligne « Autodigestion » de la feuille du bilan, sous les lignes des Pertes : la perte
 * d'autodigestion du sel du dernier pouls (champ 46), au dixième, comme les lignes du champ 18. En minuscules, comme les
 * huit lignes du champ 18 (« autodigestion » en tête de phrase serait hors du lexique au milieu de la feuille) ; « du sel »
 * la distingue de la ligne L5, « autodigestion et famine ». */
export const ligneAutodigestion = a => `· autodigestion du sel ${dixieme(a)} S`;

/** (Lot I2b, partie 5 § 2.3 et § 3.3) Le bouton de la feuille du cœur qui mène le cœur ailleurs dans le corps. */
export const BOUTON_DEPLACER = 'Déplacer le cœur';
// (Lot I5-carmin-b, décision 145 h, voie P2) la feuille de l'épingle qui attend la nouvelle cible de [Remplacer]
export const LIGNE_REMPLACER = 'Touche la nouvelle cible de l\'épingle.';
/** (Décision 211-4) La même ligne pour l'épingle qui garde un ordre à elle, par son type (TYPES_EPINGLE) : une Morsure (5) vise la rivale, un Tenir (6) ton corps. */
export const LIGNES_REMPLACER = gele({ 5: 'Touche la rivale là où ta Morsure doit mordre.', 6: 'Touche ton corps, ou un flocon que tu tiens : ton Tenir y va.' });
/** (Lot I2b) Les lignes de l'état transitoire de [Déplacer le cœur] (§ 3.3, Choix) : la cible attendue, et le refus écrit
 * d'un toucher hors du corps (« hors du corps »), qui annule. */
export const LIGNES_DEPLACER = gele({
  // (décision 230 a) forme d'avant : « Touche la cellule de ton corps où mener le cœur. »
  attente: 'Touche où mener le cœur, même plus loin que ton corps.',
  // (S1-1d, § 3.4 : le refus est celui de la règle, la portée. Avant, « Hors du corps : le cœur ne va que dans ton corps. »)
  // (décision 230 a : comme coeurCorps de ressenti.js. Forme d'avant : « Trop loin : ton cœur n'atteint que les cellules éclairées. Touche l'une d'elles. »)
  horsCorps: 'Ton cœur ne peut pas aller là : aucun passage n\'y mène.',
  refus: 'Le cœur ne peut pas y aller.',
});

// (Décision 186 a) Le prix, ce que tu as, et la durée au rythme vrai : « 62 S, tu en as 15 · environ 1 min 20 ». `duree` : les tics de l'ordre à
// l'arrivée, lus dans la jumelle (champ 45, y) ; 0 tant qu'elle calcule, −1 s'il n'arrive pas, MARCHE_LONGUE et plus au-delà. Tant que l'arrivée n'est
// pas sue, le prix est celui de l'ordre pour tous ses pas : il se dit « au plus » ; (décision 197 a) celui d'un cœur affamé est « gratuit », et le reste. Avant (décision 169 b) : « 62 S, 31 s » pour un
// cœur qui n'avait que 15 S et mettait plus d'une minute ; les pas restants d'un pouls (J3-88) se lisent toujours au champ 45, plus sur la fiche.
const MARCHE_LONGUE = 1800;
// (Décision 230 a à c, lot T3-1) `auDela` : les pas qui restent là où ton corps n'est pas encore, dits à part ; `payes` : ceux qu'il a payés dans la jumelle (0 : pas encore su) ; les autres sont gratuits et
// lents. Un bras qui se retire ne perd plus l'ordre : forme d'avant, « il n'arrivera pas : ce bras se retire avant ».
// (Décision 230 c) `court` : là où il paie tant que son Trésor a de quoi, et va gratuit et lent en dessous ; au-delà de trois minutes, et tant que la jumelle calcule, ce qu'il paiera n'est pas su : la
// règle se dit à sa place. Forme d'avant, en calcul : « gratuit », et un joueur neuf a payé 78 pas.
// (Décision 261 f) `enRoute` : un ordre court, et la case demandée est la sienne : [Confirmer] l'efface (commandes.js, deplacerCoeur). Forme d'avant, là aussi : « il y est déjà », et il s'arrêtait sans un mot.
function trajetDit({ pas, auDela = 0, payes = 0, duree = 0, cout, tresor, court = false, enRoute = false }) {
  if (pas === 0) return auDela > 0 ? `il attend ici que ton corps avance : encore ${entier(auDela)} pas` : enRoute ? 'il s\'arrête ici, son ordre s\'efface' : 'il y est déjà';
  if (duree < 0) return `${entier(pas)} pas · ce bras se retire avant : il attendra au bout`;
  const su = duree > 0 && duree < MARCHE_LONGUE, moitie = su && payes > 0 && payes < pas, reste = pas - payes;
  const prix = court && !su ? '2\u00a0S par pas tant que ton Trésor en a, puis gratuit et lent' : moitie ? `${entier(cout / 1000)} S pour ${entier(payes)}, ${reste === 1 ? 'l\'autre gratuit et lent' : `les ${entier(reste)} autres gratuits et lents`}` : cout > 0 ? `${entier(cout / 1000)} S${su ? '' : ' au plus'}, tu en as ${entier(tresor)}` : 'gratuit';
  return `${entier(pas)} pas · ${prix} · ${dureeTrajet(duree, su)}${auDela > 0 ? `, puis il attend que ton corps avance : encore ${entier(auDela)} pas` : ''}`;
}
const dureeTrajet = (duree, su) => `${su ? dureeDite(Math.max(1, Math.round(duree / 10))) : duree > 0 ? `plus de ${MARCHE_LONGUE / 600} min` : 'durée en calcul'}`;
/** Une durée en mots : à la seconde sous une minute, à dix secondes près au-delà (« 54 s », « environ 2 min 40 », « environ 3 min »), d'un seul tenant sur la ligne. */
export function dureeDite(s) {
  if (s < 60) return `${s} s`;
  const d = Math.round(s / 10) * 10, m = Math.floor(d / 60), r = d % 60; return `environ\u00a0${m}\u00a0min${r > 0 ? `\u00a0${r}` : ''}`;
}

/**
 * (Lot I2b, partie 5 § 2.3) La feuille du cœur à l'acte II : `{ vu, pourquoi }`. Vu : le trésor sur le plafond, repu ou
 * affamé (la feuille d'Éveil), et la faim en pouls de suite (champ 11, CO_FAIM). Pourquoi : le surplus du pouls, puis
 * l'aperçu du déplacement s'il y a un fantôme (champ 45 : pas, coût en S, durée, ou le refus
 * prévu), ou la cible attendue, ou le refus « hors du corps ». `apercu` : `{ pas, restants (−1 en calcul ; plus écrits), duree (tics jusqu'à l'arrivée ; 0 en calcul, −1 il n'arrive pas), cout (S × 1 000),
 * auDela, payes et court (trajetDit), refus (true : refus prévu), horsCorps (refus prévu de raison « cible invalide »), coeur (le cœur déplacé, rang + 1 ;
 * 0 ou absent : non nommé) }` ou null ; `allure` (ALLURES, allure.js ; 0 : rien) : décision 243 ; `leve` : allureDite ; `conseil`, la phrase de [Garde Forte], ou '' (254 c, 2) ; `etat` : null, 'attente',
 * 'horsCorps'.
 */
export function feuilleCoeurActe2({ tresor, plafond, repu, faim, surplus, marche = null, ordre = 0, attend = false, coupe = 0, libres = 1, apercu = null, etat = null, allure = 0, leve = false, conseil = '' }) {
  const base = feuilleCoeurEveil({ tresor, plafond, repu, faim, surplus, marche, ordre, attend, coupe, libres });
  const pourquoi = [base.pourquoi].flat();
  if (ordre > 0 && allure > 0 && (allure < 6 || allure > 8)) pourquoi.splice(1, 0, allureDite(allure, leve), ...(conseil !== '' ? [conseil] : []));   // (243) il attend, ou il est coupé (6 à 8) : sa première ligne le dit
  let trajet = null;
  if (etat === 'attente') pourquoi.push(LIGNES_DEPLACER.attente);
  else if (etat === 'horsCorps') pourquoi.push(LIGNES_DEPLACER.horsCorps);
  else if (apercu !== null) {
    if (apercu.refus) pourquoi.push(apercu.horsCorps ? LIGNES_DEPLACER.horsCorps : LIGNES_DEPLACER.refus);
    // (décision 96 d, lot I3) le cœur déplacé nommé (apercu.coeur : rang + 1 ; 0 non nommé)
    else { trajet = trajetDit({ ...apercu, tresor, enRoute: ordre > 0 }); pourquoi.push(`Déplacement${apercu.coeur > 0 ? ` du cœur ${entier(apercu.coeur)}` : ''} : ${trajet}`); }
  }
  return { vu: marche !== null && marche < -1 ? [base.vu] : [base.vu, `Faim : ${dureeDite(6 * Math.round(faim))}`], pourquoi, trajet };
}

/**
 * (Lot I2b, partie 5 § 2.3, J3-88) Les titres des objectifs de l'acte II, par leur code (champ 44, OA_TYPE ; OBJECTIFS de
 * trame-format.js : 7 stock, 8 rive, 9 sain, 10 poles, 11 sortie, 12 revenu). Choix du lot I2b (au directeur) : aucun mot
 * ne nomme une notion (§ 2.3, règle de J2-50).
 */
export const TITRES_OBJECTIF = gele({ 7: 'Amasser un stock', 8: 'Tenir l’autre rive', 9: 'Garder le cœur sain', 10: 'Tenir des pôles', 11: 'Sortir le cœur', 12: 'Tenir le revenu' });
/** L'objectif abrégé du bandeau à l'acte II, sa première ligne : « Tenir l’autre rive · 60 % » (la seconde : le temps restant). */
export const objectifAbregeActe2 = (type, progres) => `${TITRES_OBJECTIF[type] ?? ''} · ${entier(progres / 10)} %`;
/** Le temps restant d'un objectif de l'acte II, dans sa fiche. */
export const tempsRestant = tics => `Temps restant ${duree(tics)}`;

/**
 * (Lot I2b, partie 5 § 2.3) La fiche d'un objectif de l'acte II : `{ vu, pourquoi }`, lue au champ 44 : `type`, `progres`
 * (millièmes), `tenus` (tics), `seuil` (quantite, duree, L0 ou part1000 selon le type), `rRef` et `rRonde` (S × 1 000 par
 * pouls), `iotaMax` (× 1 000), `reste` (tics jusqu'à la fin ; −1 sans fin). Vu : le titre et l'avancement ; Pourquoi : ce
 * qu'il faut tenir, avec les chiffres du champ, puis le temps restant.
 */
export function feuilleObjectif({ type, progres = 0, tenus = 0, seuil = 0, rRef = 0, rRonde = 0, iotaMax = 0, reste = -1 }) {
  const pourquoi = [];
  switch (type) {
    // (lot T3-6, décision 267 b) la règle de La moisson, le seul lieu au stock, redite par son ouverture : elle se retrouve ici après être partie. Forme d'avant : « À la fin : un stock d’au moins 75 dans ton corps, et chaque colonie au-dessus de son seuil. », fausse depuis
    case 7: pourquoi.push(LIGNES_ACTE_II.find(l => l.id === 'carmin.debut').texte); break;
    case 8: pourquoi.push(`Garder assez de cellules dans la zone, ${duree(seuil)} de suite : tenu ${duree(tenus)}.`); break;
    case 9: pourquoi.push(`Le cœur de départ reste sain jusqu’à la fin, puis un stock d’au moins ${entier(seuil)}.`, `ι la plus haute au cœur : ${virgule(iotaMax / 1000, 2)}`); break;
    case 10: pourquoi.push(`Tenir des gisements reliés au cœur par des veines larges, ${duree(seuil)} de suite : tenu ${duree(tenus)}.`); break;
    case 11: pourquoi.push(`Mener le cœur de départ hors de la zone : ${entier(seuil)} pas au départ.`); break;
    case 12: pourquoi.push(`Revenu de la ronde : ${dixieme(rRonde / 1000)} par pouls, pour ${entier(seuil / 10)} % de celui de la ronde de référence, ${dixieme(rRef / 1000)}.`); break;
  }
  if (reste >= 0) pourquoi.push(tempsRestant(reste));
  // (lot T3-6) au stock, pas d'avancement : il compte pour moitié des colonies que personne n'a entamées, et disait 56 % à 0:26, sans une colonie prise ; le panneau dit ce qui manque
  return { vu: type === 7 ? [TITRES_OBJECTIF[type]] : [TITRES_OBJECTIF[type] ?? '', `Avancement ${entier(progres / 10)} %`], pourquoi };
}

// ---------------------------------------------------------------- (lot I3, partie 5 § 2.3) les sites et les organes

/** Les noms à l'écran des vocations, par leur code (champ 41, colonne vocation ; VOCATIONS_SITE de trame-format.js). */
export const NOMS_VOCATIONS_ECRAN = gele({ 1: 'Citerne', 2: 'Sphincter', 3: 'Cœur relais', 4: 'Bouche', 5: 'Jardin', 6: 'Enclos' });
/**
 * L'effet de chaque vocation, sur sa carte (partie 3 § 2.8 et § 31 du modèle, en mots du lexique ; Choix du lot I3,
 * provisoire, relu à I5 de chaque lieu ; 13 signes au plus, pour que deux cartes tiennent côte à côte dans la feuille de
 * 583 px du paysage) : Citerne, la perte de P moitié moindre (S1-1d, § 3.4 : la même valeur que la bulle et le carnet ; avant, « stock × 4 ») ; Sphincter, fermé, le flux à 2 % ; Cœur
 * relais, un cœur et un jeton de plus ; Bouche, absorption × 1,5 ; Jardin, la colonie sous le site repousse ; Enclos, la
 * Boucle fermée aux pointes étrangères.
 */
export const EFFETS_VOCATION = gele({ 1: 'P perdu ÷ 2', 2: 'flux à 2 %', 3: 'cœur + Appel', 4: 'absorbe × 1,5', 5: 'colonie neuve', 6: 'Boucle close' });
/** Les états d'un site, par leur code (champ 41, colonne état ; ETATS_SITE de trame-format.js). */
export const ETATS_SITE_ECRAN = gele(['germe', 'mûr', 'en construction', 'actif', 'étiolé']);
/** Les boutons des feuilles du site et de l'organe (Commandes et boutons du lexique). */
/**
 * (Lot L2-5, décision 119 c ; Choix C1 d'I5-dédale) Le bouton du carnet de l'acte II : son nom, et la marque qu'il prend
 * quand une page s'ouvre (au Dédale, le premier cul-de-sac), sans pause ni carte ; il ouvre la page du lieu.
 */
export const CARNET_ACTE_II = gele({ bouton: 'Carnet', pageNeuve: 'page neuve' });
export const BOUTONS_SITE = gele({ nourrir: 'Nourrir d\'abord', fermerSphincter: 'Fermer', ouvrirSphincter: 'Ouvrir' });
/** L'aperçu de [Nourrir d'abord] (§ 3.1 : « aperçu ») : son prix ; ce qu'il garde est écrit dans la feuille. */
export const APERCU_SOIN = '1 Appel';
/**
 * (Lot I3, J3-95) Le texte de chaque raison de refus (RAISONS de trame-format.js, par code), en minuscules : la feuille
 * l'écrit après « Refus prévu : » et l'annonce d'un refus après le nom de la commande. 29 à 31 : la partie 3 (« carte non
 * acquise » est le nom du lexique de l'allèle non acquis).
 */
export const TEXTES_REFUS = gele({
  1: 'notion fermée', 2: 'aucun Appel libre', 3: 'le cœur est là', 4: 'commande inconnue', 5: 'invalide', 6: 'verrou',
  7: 'épingle inconnue', 8: 'souche inconnue', 9: 'souche morte', 10: 'hors de portée', 11: 'hors du territoire',
  12: 'lieu déjà gagné', 13: 'exclu', 14: 'pas à ta merci', 15: 'déjà épargnée', 16: 'structure inconnue', 17: 'trésor vide',
  18: 'cible invalide', 19: 'aucune pioche', 20: 'expression en attente', 29: 'greffe exclue', 30: 'carte non acquise',
  31: 'site pas mûr',
  // (lot I4) les raisons des échanges (partie 2 § 3, RAISONS de commandes.js) : Troc, Pacte, Fusion, trésor insuffisant
  21: 'y changé', 22: 'Troc refusé', 23: 'pas de contact', 24: 'Humeur insuffisante', 25: 'pas de proposition',
  26: 'fusion impossible', 27: 'fusion déjà faite', 28: 'Pacte en cours', 32: 'trésor insuffisant',
  // (sprint S1, lot S1-1b, § 3.3) l'ordre qui ne convient pas à sa cible : où il se pose
  34: 'Tenir vise ton corps ou ton flocon',
});
/** « Refus prévu : site pas mûr » (une raison sans texte : « refusé »). */
export const refusPrevu = raison => `Refus prévu : ${TEXTES_REFUS[raison] ?? 'refusé'}`;
/** Le nom de la puce d'un site ou d'un organe dans la rangée de puces : sa vocation, ou « Germe », « Site mûr ». */
export const puceSite = (etat, vocation) => NOMS_VOCATIONS_ECRAN[vocation] ?? (etat === 1 ? 'Site mûr' : 'Germe');

const maturite = m => `maturité ${entier(10 * m)} %`;

/**
 * La feuille d'un site non voué, germe ou mûr (§ 2.3) : `{ vu, pourquoi }`. Vu : le type de structure (`nomType`) et
 * l'état, la maturité en % (10 % par pouls, mûr à 100 %). Pourquoi : mûr, les cartes offertes (noms) ; germe, ce qui
 * fait mûrir ; sous Nourrir d'abord, la maturité gardée ; puis l'aperçu du fantôme (`apercu` : { code, x, raison }).
 */
export function feuilleSite({ nomType, etat, maturite: m, cartes = [], soin = false, apercu = null }) {
  const pourquoi = [];
  if (etat === 1) pourquoi.push(`Mûr : ${cartes.map(c => NOMS_VOCATIONS_ECRAN[c] ?? '').join(', ')}.`);
  else pourquoi.push('Sa maturité monte à chaque pouls où son score tient, et baisse sinon.');
  if (soin) pourquoi.push('Nourrir d\'abord : sa maturité ne baisse pas.');
  if (apercu !== null) pourquoi.push(apercu.raison !== 0 ? refusPrevu(apercu.raison) : `Vouer : ${NOMS_VOCATIONS_ECRAN[apercu.x] ?? ''}`);
  return { vu: [`${nomType} · ${ETATS_SITE_ECRAN[etat] ?? ''}`, maturite(m)], pourquoi };
}

/**
 * (Lot T3-6, décision 276 b) Ce que coûte une Citerne, avant de confirmer : `prix`, le P que sa chair prendra au stock ; `perd` et `perdra`, ce que le stock perd par pouls (il pourrit, et la chair des organes en mange),
 * aujourd'hui et une fois la Citerne active. « environ » : le prix tombe à 10 % près neuf fois sur dix. Forme d'avant : « effet : ton sucre ne change pas », et trois joueurs neufs ont perdu 8 à 16 P en un pouls sans un mot.
 */
export const prixCiterne = (prix, perd, perdra) => `prend environ ${entier(Math.round(prix))} P à ton stock ; il en perd ensuite ${virgule(perdra)} par pouls au lieu de ${virgule(perd)}`;
/** Ce qu'une Citerne active garde, `p` P, et ce qui en pourrit par pouls, dedans (0,0085 par seconde) et ailleurs (0,0174) : organes.js, parametres.js, que tests/citerne-276 confronte. */
export const POURRI_CITERNE = 0.0085 * 6, POURRI_AILLEURS = 0.0174 * 6;
const ceQuElleGarde = p => `Elle garde ${entier(Math.round(p))} P. Il en pourrit ${virgule(p * POURRI_CITERNE)} par pouls ; hors d'elle, ce serait ${virgule(p * POURRI_AILLEURS)}.`;

/**
 * La feuille d'un organe (§ 2.3) : `{ vu, pourquoi }`. Vu : la vocation et l'état, ses cellules construites (`faites` sur `cellules`). Pourquoi :
 * l'effet de la vocation ; une Citerne active, ce qu'elle garde (`garde` P) ; un Sphincter, fermé ou ouvert ; puis l'aperçu du fantôme d'une bascule (`apercu` : { code, x
 * (1 fermé), raison }). (Décision 279 d) Forme d'avant : « construit 222 ‰ », qu'un joueur neuf a lu comme une panne.
 */
export function feuilleOrgane({ vocation, etat, faites = 0, cellules = 0, garde = 0, ferme = false, apercu = null }) {
  const nom = NOMS_VOCATIONS_ECRAN[vocation] ?? '', pourquoi = [vocation === 1 && etat === 3 ? ceQuElleGarde(garde) : vocation === 1 && etat === 4 ? 'Étiolée : elle ne garde plus ton P.' : `${nom} : ${EFFETS_VOCATION[vocation] ?? ''}.`];
  if (vocation === 2) pourquoi.push(ferme ? 'Fermé : le flux passe à 2 %.' : 'Ouvert : le flux passe à 80 %.');
  if (apercu !== null) pourquoi.push(apercu.raison !== 0 ? refusPrevu(apercu.raison) : apercu.x === 1 ? 'Fermer : le flux passe à 2 %.' : 'Ouvrir : le flux revient à 80 %.');
  return { vu: [`${nom} · ${ETATS_SITE_ECRAN[etat] ?? ''}`, `${entier(faites)} cellule${faites > 1 ? 's' : ''} sur ${entier(cellules)}`], pourquoi };
}

// ---------------------------------------------------------------- lot I3 : la pioche de l'acte II, les refus annoncés

/** (Lot I3, décision 97 e) Les noms des greffes à l'écran, par numéro (lexique : Termes du J3). */
export const NOMS_GREFFES_ECRAN = gele({ 1: 'Arborescence', 2: 'Trésor gonflé', 3: 'Symbiose' });
/**
 * (Lot I3) La table d'exclusion du § 2.4 de la partie 3, recopiée pour l'écran (qui ne lit pas la logique) : par greffe,
 * les (locus, allèle) et les greffes avec lesquels elle est exclue. tests/pioche-acte2.test.mjs la confronte à
 * EXCLUSIONS de src/logique/evolution/greffes.js, ligne à ligne.
 */
export const EXCLUSIONS_ECRAN = gele({
  1: gele({ alleles: gele([gele([0, 1]), gele([0, 2]), gele([0, 3])]), greffes: gele([7]) }),
  2: gele({ alleles: gele([]), greffes: gele([]) }),
  3: gele({ alleles: gele([gele([4, 3])]), greffes: gele([]) }),
});
/** Le revers d'une greffe exclue par un allèle visible : « Exclue avec Plastique ». */
export const exclueAvec = nom => `Exclue avec ${nom}`;
/**
 * (Lot I3, J3-95) Les raisons de refus que l'écran annonce : 29 à 31 (lot I3), puis 21 à 28 et 32 (lot I4 : le Troc, le
 * Tribut, le Pacte, la Fusion). RAISONS_ORGANISME (29 à 32) portent l'organisme en a3 (décision 106 d) ; les autres
 * (21 à 28) l'épingle ; 34 (l'ordre invalide, S1) porte aussi l'organisme. Pour 21 à 28 : 0 pour traiter et accepter : le contrôle les annonce de ces deux commandes seulement.
 */
export const RAISONS_ANNONCEES = gele([21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 34]);
export const RAISONS_ORGANISME = gele([29, 30, 31, 32, 34]);
/** L'annonce d'un refus : « Refus : site pas mûr ». */
export const annonceRefus = raison => `Refus : ${TEXTES_REFUS[raison] ?? 'refusé'}`;

// ---------------------------------------------------------------- lot I5-dédale (partie 5 § 4 ; décisions 44, 108 i, 115 c)
//
// Les textes du Dédale, le premier lieu de l'acte II livré. Ils sont proposés au directeur (décision 44 : écrits dans la
// voix du laborantin pour les pages et les apartés, de l'instinct pour les conseils, chacun avec son événement d'ancrage
// mesuré sur les parties du Scripté ; tools/sondes/carnet-dedale-i5.mjs, rapport docs/v2/j3/lot-i5-dedale.md). Chaque
// texte est sur une ligne de ces tables : le directeur le change là seulement. Les ancrages sont dans carnet.js
// (ANCRAGES_ACTE_II, ANCRAGES_PAGES_ACTE_II). Les pages des jours 7, 9, 10, 12 et 15 viennent à l'I5 de leur lieu.

/**
 * Les pages du carnet de l'acte II par jour : `{ titre, texte }`. Jour 13, Le dédale (Choix d'I5-dédale, § 4.1) : une
 * seule page, sans porte ; elle dit la question du lieu (115 c : les couloirs qui ne mènent nulle part) et ce qui compte
 * (le premier cœur). Son événement d'ancrage : un cul-de-sac atteint (b1 ou b2, carnet.js).
 */
export const PAGES_ACTE_II = gele({
  // (Lot I5-carmin) Jour 7, Carmin : les deux textes de la conception (§ 4.1), choisis par la porte lampeEvitee (1 si
  // plus de la moitié des cellules sont sorties de la zone annoncée à La lampe) ; pageJour7 les lit.
  7: gele({ titre: 'Jour 7', evitee: "Elle quitte le côté où je pose la lampe, avant que je l'allume.", restee: 'Elle est restée sous la lampe et a repoussé ailleurs.' }),
  13: gele({ titre: 'Jour 13', texte: "Trois cercles de verre autour d'elle, chacun ouvert d'un seul côté. Au fond de deux couloirs, j'ai mis un grain : ces couloirs ne mènent nulle part. Je ne note qu'une chose, le moment où son premier cœur passe le dernier cercle." }),
});

/**
 * (Lot I5-carmin, § 4.2) La page du jour 7 selon la porte de la campagne (`lampeEvitee`, page.js portePageDe) : 1, « Elle
 * quitte le côté… » ; sinon (0, ou un lieu joué seul, sans porte), « Elle est restée sous la lampe… ».
 */
export const pageJour7 = ({ lampeEvitee = 0 } = {}) => ({ titre: PAGES_ACTE_II[7].titre, texte: lampeEvitee ? PAGES_ACTE_II[7].evitee : PAGES_ACTE_II[7].restee });

const ligne = (id, voix, texte) => gele({ id, lieu: id.split('.')[0], voix, texte, structures: gele([]), grandeurs: gele([]) });
/**
 * Les apartés (voix du laborantin) et les conseils (voix de l'instinct) de l'acte II, de la forme de LIGNES_ACTE_I
 * (texteLigne d'acte1.js les écrit). Le dédale : le départ ; la première faim du cœur ; le premier déplacement
 * commandé (§ 4.4 : « premier déplacement du cœur ») ; le premier cul-de-sac atteint, b1 ou b2 (115 c : il se lit comme
 * un chemin qui ne mène nulle part) ; la première branche rendue (le mucus du noyau, § 3.5 de la partie 4 : la trace
 * repousse les pointes) ; le premier site mûr du joueur (§ 4.4 : `siteMur` ; reprise après la contre-épreuve, D1 : un
 * conseil, voix de l'instinct, car la voix du carnet n'emploie pas « site » ; il dit le geste de vouer, la feuille du
 * site, une carte, [Confirmer], comme le contrôle du lot I3) ; la fin.
 */
export const LIGNES_ACTE_II = gele([
  ligne('dedale.debut', 'conseil', 'Seul ton cœur de départ compte : mène-le hors du dernier cercle de murs. Touche-le, puis [Déplacer le cœur].'),
  // (décision 191 a) il ne marche plus seul ; avant : « Ton cœur affamé avance seul, d'un pas par pouls : trop lent pour sortir à temps. Mène-le : [Déplacer le cœur]. »
  // (décision 164 d) « a faim » seulement quand il a faim (163 k ; `faim`, lue dans la trame)
  // (décision 230 a et c, lot T3-1) ses pas s'y paient tant que son Trésor a de quoi, et il s'envoie plus loin que ton corps ; avant : « […], c'est gratuit. »
  ligne('dedale.faim', 'conseil', g => `${g.faim === 0 ? 'Peu de sucre arrive à ton cœur' : 'Ton cœur a faim'}. Il ne bouge que si tu le mènes : [Déplacer le cœur], même plus loin que ton corps.`),
  ligne('dedale.marche', 'aparte', 'Son cœur se met en route. Il suit ses propres fils.'),
  ligne('dedale.culDeSac.aparte', 'aparte', "Le couloir s'arrête sur le grain. Il ne mène nulle part."),
  ligne('dedale.culDeSac.conseil', 'conseil', 'Ce couloir ne mène nulle part : son flocon te nourrit, la sortie est ailleurs. Garde ce bras, ou rends-le : [Rétracter].'),
  ligne('dedale.rendu.aparte', 'aparte', 'Elle a retiré un bras. Là où elle est passée, elle ne repousse pas.'),
  ligne('dedale.rendu.conseil', 'conseil', 'Un bras rendu laisse sa trace : tes pointes n\'y repoussent pas de sitôt. La lentille Traces la montre.'),
  ligne('dedale.siteMur', 'conseil', 'Un site de ton corps est mûr. Touche-le : sa feuille montre ce qu\'il peut devenir. Touche une carte, puis [Confirmer].'),
  ligne('dedale.gagne', 'aparte', 'Son premier cœur a passé le dernier cercle.'),
  ligne('dedale.perdu', 'aparte', "Son premier cœur n'a pas passé le dernier cercle."),
  // (Lot I5-carmin ; décisions 44 et 119 f : proposées au directeur) Carmin : le départ dit la mission (le but et la
  // condition du panneau Objectif, et le pourrissement) ; la première colonie atteinte par le joueur (C1 ou C2,
  // gisements 7 et 8 de carmin.json), un aparté et le conseil de la Retenue ; le premier site mûr qui offre la Citerne
  // (conseil : la voix du carnet n'emploie ni « site » ni « Citerne ») ; la Citerne active ; le raid annoncé
  // (raidAnnonce, § 4.4), un aparté et la parade écrite (second chemin ; lot T2b-1a : avant, « Sinon, [Poussée] vers le pont, puis [Morsure] sur elle. », que la
  // Poussée de 182 ne fait plus, et qui ne sauvait rien, docs/v2/j3/parade-raid.md) ; la première colonie vidée
  // (lysat) ; la fin.
  // (T3-6, décision 264 e : le but de 263, à l'heure que l'écran montre, et ce que les 71 parties gagnées du jugement ont toutes fait : une Citerne, et [Piller] après 0:30. Forme d'avant : « Il te faut 100 P en
  // stock et tes 2 colonies au-dessus de 60 P à la fin de la ronde 4 sur 4. Le P pourrit : garde-le dans une Citerne. »)
  // (décision 267, lot T3-6 : les deux ensemble, dès 1:00, et le cran pressé à 1:00, qui a gagné des parties sans en perdre. Forme d'avant : « À 0:00, il te faut 90 P en stock et tes 2 colonies au-dessus de 60 P.
  // Le P pourrit : garde-le dans une Citerne, et [Piller] dans les 30 dernières secondes. », faux : pressé à 0:30 et tenu, il perdait toutes les parties)
  // (décision 269 : deux chemins, mesurés sur 100 parties chacun. Garder tôt : qui ne presse jamais [Piller] à la fin en gagne 60 avec une Citerne, 0 sans. Piller tard : qui le presse en gagne 82 avec, 83 sans. Forme
  // d'avant : « … Le P pourrit : garde-le dans une Citerne. À 1:00, [Piller] remplit ton stock. », qui ordonnait les deux)
  // (décision 276 c : lue « à 1:00 pile » par un joueur neuf ; la même phrase à l'Objectif touché et à la carte de fin. Forme d'avant : « Dès 1:00, il te faut en même temps… »)
  ligne('carmin.debut', 'conseil', 'Pendant la dernière minute, il te faut en même temps 75 P en stock et tes 2 colonies au-dessus de 60 P. Le P pourrit : garde-le dans une Citerne, ou remplis ton stock à 1:00 avec [Piller].'),
  // (décision 276 : « Elle » disait tantôt ton corps, tantôt Carmin. Formes d'avant des apartés d'ici : « Elle a trouvé la colonie. Elle y boit. », « Elle a fait une poche. Ce qu'elle y garde tourne moins vite. », « L'autre
  // culture se masse contre son pont. », « Elle a gardé de quoi bâtir, et ses deux colonies vivent. », « Ce qu'elle gardait n'a pas tenu. »)
  ligne('carmin.colonie.aparte', 'aparte', 'Une colonie est trouvée. Ce qui y reste repousse.'),
  ligne('carmin.colonie.conseil', 'conseil', 'Une colonie repousse si tu lui en laisses. Touche-la : [Récolter] la garde au-dessus de 60 P ; [Piller] la vide pour de bon.'),
  // (décision 269 : elle ne sert que l'un des deux chemins ; l'écran dit ce qu'elle fait et comment en faire une, il ne l'ordonne plus. Forme d'avant : « Un site mûr offre la Citerne : P perdu ÷ 2 dedans. Touche le
  // site, la carte Citerne, puis [Confirmer]. » ; la bulle de même, plus bas)
  ligne('carmin.siteMur', 'conseil', 'Un site mûr peut devenir une Citerne : P perdu ÷ 2 dedans. Pour en faire une : touche-le, la carte Citerne, puis [Confirmer].'),
  ligne('carmin.citerne', 'aparte', 'Une poche s\'est formée. Ce qui y est gardé tourne moins vite.'),
  ligne('carmin.raid.aparte', 'aparte', 'Carmin se masse contre un pont.'),
  ligne('carmin.raid.conseil', 'conseil', 'Raid de Carmin sur ton pont : un second chemin te garde la colonie.'),
  ligne('carmin.lysat', 'aparte', 'Une colonie est vide. Elle ne repoussera pas.'),
  ligne('carmin.gagne', 'aparte', 'De quoi bâtir est gardé, et les deux colonies vivent.'),
  ligne('carmin.perdu', 'aparte', 'La réserve n\'a pas tenu.'),
]);

/** (Lot I5-dédale) Les titres de la carte de fin des causes de l'acte II qu'Éveil et le J2 n'ont pas (ISSUES, ISSUES_J2). */
// (lot I5-carmin, proposés au directeur) les deux causes de Carmin (CAUSES_PERTE 5 et 6), qui tombaient sur « Fin datée »
export const ISSUES_ACTE_II = gele({ coeurDepartMort: 'Cœur de départ mort', stockInsuffisant: 'Stock trop bas', colonieSousSeuil: 'Colonie trop basse' });
/**
 * (Lot L3, tâche 4 ; décision 144 d) La ligne de la carte « à suivre » : la carte de fin d'un lieu de l'acte II gagné dans
 * la campagne quand le lieu suivant n'est pas encore livré à l'écran (page.js, `aSuivre`). Le mot de la décision.
 */
export const A_SUIVRE = 'À suivre';
/**
 * (Lot I5-dédale ; décision 108 i ; texte du S1, § 3.4) La ligne de la carte de fin d'un lieu de l'acte II, par cause : au Dédale,
 * la mort du premier cœur quand la défaite vient de sa mort, qu'il soit seul (plusDeCoeur) ou non (coeurDepartMort).
 */
export const LIGNES_ISSUE = gele({
  dedale: gele({
    objectif: 'Ton cœur de départ est sorti.',
    // (S1-1d, § 3.4 ; avant, « Ton cœur de départ est mort. »)
    plusDeCoeur: 'Ton premier cœur est mort. Un autre bat encore, mais seul le premier comptait.', coeurDepartMort: 'Ton premier cœur est mort. Un autre bat encore, mais seul le premier comptait.',
    finDatee: 'Ton cœur de départ n\'est pas sorti à temps.', objectifManque: 'Ton cœur de départ n\'est pas sorti à temps.',
  }),
  // (Lot I5-carmin) Carmin : les causes 5 et 6 de son objectif (stock, partie 4 § 3.1), jugé à 0:00. (T3-6, décision 264 e : le seuil de 263, et l'heure de l'écran. Formes d'avant : « Tu as gardé 100 P, et tes 2
  // colonies au-dessus de 60 P. », « Moins de 100 P en stock à la fin de la ronde 4 sur 4. », « Une colonie sous 60 P à la fin de la ronde 4 sur 4. »)
  carmin: gele({
    // (décision 267 b) gagnée dès que les deux sont vrais, dans la dernière minute ; perdue, la carte dit ce qui manquait (causeFin, fin-stock.js) ; ces deux phrases, sans le suivi de la partie. Avant : « À 0:00, tu
    // avais tes 90 P en stock, et tes 2 colonies au-dessus de 60 P. », « À 0:00, tu avais moins de 90 P en stock. »
    objectif: 'Tu as eu en même temps 75 P en stock et tes 2 colonies au-dessus de 60 P.',
    stockInsuffisant: 'À 0:00, tu avais moins de 75 P en stock.',
    colonieSousSeuil: 'À 0:00, une colonie était sous 60 P.',
  }),
});
/** La ligne de fin du lieu `lieu` pour la cause `cause`, ou null (un lieu sans ligne : l'acte I). */
export const ligneIssue = (lieu, cause) => LIGNES_ISSUE[lieu]?.[cause] ?? null;
/** (S1-1d, § 3.4) Au Dédale, la mort du premier cœur quand aucun autre ne bat. */
export const PREMIER_COEUR_SEUL = 'Ton premier cœur est mort.';

/**
 * (Lot I5-dédale) L'aide des gestes de l'acte II, voix de l'instinct : une ligne par geste neuf, par la notion qui l'ouvre
 * (la suite de touchers de l'automate à l'écran, J3-91 : le cœur, [Déplacer le cœur], la cible, [Confirmer]). Les gestes
 * des autres notions de l'acte II (Retenue, Sphincter, Troc…) viennent à l'I5 du premier lieu qui les sert ; vouer (notion
 * citerne) et le soin (notion soin) s'y ajoutent au lot L2-5 (décision 119 g).
 */
export const AIDE_GESTES_ACTE_II = gele({
  deplacerCoeur: 'Touche ton cœur : sa feuille. [Déplacer le cœur], puis touche la cellule de ton corps où le mener ; le fantôme dit ses pas et leur prix, puis [Confirmer].',
  // (S1-2c3, décisions 158 d, 164 f) la case [Relier] : ses deux touchers, et ce qui tient le passage
  relier: 'Relier : touche deux de tes bras, et ton corps pousse un passage de l\'un à l\'autre. Il tient tant que son Appel y reste.',
  // (lot L2-5, décision 119 g, proposées au directeur) vouer, par la notion citerne : les trois touchers du contrôle (la
  // feuille d'un site mûr, une carte, [Confirmer]) ; le soin : [Nourrir d'abord] de la feuille d'un site (BOUTONS_SITE),
  // son prix (APERCU_SOIN) et ce qu'il garde (la ligne de feuilleSite)
  citerne: 'Touche un site mûr de ton corps : sa feuille montre ses cartes. Touche une carte, puis [Confirmer] : le site devient cet organe.',
  soin: 'Touche un site de ton corps : sa feuille. [Nourrir d\'abord] y garde un Appel : sa maturité ne baisse pas.',
  // (lot I5-carmin) la Retenue, le premier lieu qui la sert : les trois crans de la feuille d'une colonie (BOUTONS_RETENUE)
  retenue: 'Touche une colonie : sa feuille. [Cueillir], [Récolter] ou [Piller] règle ce que tu y prends ; l\'aperçu dit l\'équilibre de chaque cran.',
});
/**
 * (Lot U1d du J3, U1-14 ; audit § 3.4 M3) Les notions qui ouvrent chaque geste de l'acte I (AIDE_GESTES) : un geste
 * s'écrit si l'une d'elles est ouverte ; une liste vide, toujours (lire une feuille, lire sous le doigt). La pioche
 * n'est pas une notion : elle suit le champ `pioche` du lieu.
 */
export const NOTIONS_GESTES_ACTE_I = gele({
  appel: gele(['appel']), vue: gele([]), appelFlocon: gele(['appel']), feuille: gele([]), morsure: gele(['morsure']), lame: gele(['coupe']),
  barre: gele(['tenir', 'route', 'coupe']), route: gele(['route']), croix: gele(['appel']),   // (S1-2c1) la barre naît avec l'un de ces ordres (casesBarre)
  pouls: gele(['cran', 'curiosite', 'garde']), pioche: null, lire: gele([]),
});
/** (Décision 190 g) Les ordres de la barre, dans l'ordre de ses cases : la page des gestes s'ouvre sur eux. Le sixième joueur neuf : « un mur de texte de douze phrases ». */
const GESTES_BARRE = gele(['barre', 'appel', 'route', 'relier', 'lame']);
/**
 * Les lignes de l'aide des gestes d'un lieu, `[[clé, texte]]` dans l'ordre : les ordres de la barre (GESTES_BARRE), puis les autres
 * lignes de l'acte I (AIDE_GESTES), puis celles de l'acte II ; un geste s'écrit si les notions du lieu l'ouvrent (la pioche
 * si `pioche` ; `notions` : notions et aides du lieu).
 */
export function aideGestes(notions = [], { pioche = false } = {}) {
  const n = Array.isArray(notions) ? notions : [];
  const ouvert = cle => { const l = NOTIONS_GESTES_ACTE_I[cle]; return l === null ? pioche === true : l === undefined || l.length === 0 || l.some(x => n.includes(x)); };
  const lignes = [...Object.entries(AIDE_GESTES).filter(([cle]) => ouvert(cle)), ...Object.entries(AIDE_GESTES_ACTE_II).filter(([cle]) => n.includes(cle))];
  const barre = GESTES_BARRE.map(cle => lignes.find(l => l[0] === cle)).filter(l => l !== undefined);
  return [...barre, ...lignes.filter(l => !barre.includes(l))];
}

// ---------------------------------------------------------------- lot I4 (partie 5 § 2.3, § 3.1, § 3.2 ; partie 2 § 3)
//
// La feuille de la rivale de l'acte II, l'épingle avec proposition, la feuille de Troc en 5 étapes et celle du Tribut.
// Chaque chiffre vient d'un champ que hud.js lit (23, 24, 25, 39, 11, 45, 31) ; les mots des besoins v_k sont ceux de la
// partie 5 § 3.2 (« n'en veut pas », « en prend », « en manque »).

/** Les montants x du Troc et du Tribut (partie 2 § 3.2 ; TAILLES_TROC de src/logique/troc.js, vérifié par un essai). */
export const MONTANTS_ECHANGE = gele([20, 40, 80]);
/** Les raisons de refus qui closent un Troc envoyé (T5) : y changé, Troc refusé, pas de contact, Humeur insuffisante, trésor insuffisant. */
export const RAISONS_TROC = gele([21, 22, 23, 24, 32]);
/** Les lettres des nutriments, dans l'ordre k = 0, 1, 2 (lexique : S, P, M). */
export const LETTRES_NUTRIMENTS = gele(['S', 'P', 'M']);
/** Les besoins de la rivale par v_k (0, 1, 2 ; partie 5 § 3.2). */
export const BESOINS_RIVALE = gele(["n'en veut pas", 'en prend', 'en manque']);
const lettre = k => LETTRES_NUTRIMENTS[k] ?? '?';
const secondes = tics => Math.max(0, Math.ceil(tics / 10));
const nomAction = g => ACTIONS[g | 0] ?? ACTIONS[0];
/** (Lot I4, J3-87) La ligne du Front commun sous Besoins : « ta part 0,42 / seuil 0,50 ». */
export const partFrontCommun = (part, seuil) => `ta part ${virgule(part, 2)} / seuil ${virgule(seuil, 2)}`;
/** « Front commun : ta part 0,42 / seuil 0,50 » (la lentille Besoins écrit la même mesure, partie 5 § 2.2). */
export const ligneFrontCommun = (part, seuil) => `Front commun : ${partFrontCommun(part, seuil)}`;
/** « Ses besoins : S en manque · P en prend » (les nutriments en jeu : v_k ≥ 0). */
export const ligneBesoins = besoins => `Ses besoins : ${besoins.map((v, k) => (v >= 0 ? `${lettre(k)} ${BESOINS_RIVALE[v] ?? BESOINS_RIVALE[0]}` : null)).filter(t => t !== null).join(' · ')}`;

/** (Lot I4) Le marqueur de menace du raid (§ 5.1 de la partie 5) : « Raid · 0:18 » jusqu'à son effet, puis « Raid en cours ». */
export const menaceRaid = tics => (tics > 0 ? `Raid · ${duree(tics)}` : 'Raid en cours');
// (Lot T3-6) Le panneau Menace de La moisson, tant que rien n'est annoncé : ce qui vient, et quoi garder pour y répondre. Sur 100 parties, elle coupe dans neuf sur dix, d'habitude avant 6:00 ; un raid vient dans moins
// d'une sur dix (tools/sondes/annonces-t36.mjs). Forme d'avant (I5-carmin, décision 144 c) : « Carmin : raids dans 6:00 », puis « Carmin peut lancer un raid », et la ligne « Elle coupera un pont vers une colonie. Un
// second chemin te la garde. ». Le raid garde son annonce (l'épingle de genre 10) : le titre d'I4 (menaceRaid) et la ligne de sa parade.
export const titreCoupePrevue = souche => `${nomSouche(souche)} veut te couper`;
export const LIGNE_COUPE_PREVUE = 'Garde un Appel libre pour la parer, et un second chemin vers tes colonies.';
/** (Sprint S1, § 3.3 point 9 ; S1-03) Le sort qu'une rivale annonce à ton cœur : son temps, puis la parade ouverte dans le lieu. */
export const titreSort = (souche, tics) => `${nomSouche(souche)} va dévorer ton cœur dans ${duree(tics)}`;
// (décision 159 c : la parade écrite est celle qui marche ; la merci d'une rivale tombe quand elle ne presse plus ton cœur, traiter.js.
// Avant, « Dégage-le : Poussée vers lui, Morsure sur elle. », où la Morsure ne dégage rien, et « Tiens-le ou éloigne-le. ». Tâche S1-2a2 :
// « Tranche ce qui le presse, ou éloigne-le. », dite là où Tenir et Déplacer le cœur sont ouverts, est retirée ; mesuré par
// tools/sondes/coeur-presse-s1.mjs, un cœur qui part se dégage, mais son trésor ne paie un pas que 25 fois sur 86.)
export const LIGNE_SORT = 'Dégage-le : tranche à la Lame ce qui le presse.';
/** (Décision 169 b) La même là où le cœur se déplace : affamé et pressé, il court, gratuitement (décision 165 e, critère 165-2). */
export const LIGNE_SORT_PART = 'Dégage-le : tranche à la Lame ce qui le presse, ou éloigne-le.';
// (lot T2b-1a) avant : « Sur ton pont : Poussée vers lui, Morsure sur elle. »
// (lot T3-6) elle se nomme, et sa coupe se pare comme les autres (256 a) : le troisième joueur neuf l'a fait. Forme d'avant : « Elle coupera ce pont. Un second chemin te garde la colonie. »
export const LIGNE_RAID = 'Carmin coupera ce pont. Garde un Appel libre pour parer sa coupe, ou un second chemin.';
/**
 * (Lot I5-carmin, 144 c ; proposés au directeur) Le panneau Objectif du type stock (7), en lignes de 29 signes au plus
 * (une ligne chacune en 1400 × 966, la règle du panneau d'U1e) : le but (la quantité et la lettre du lieu, décision 96 e),
 * la condition (les colonies et leur seuil), l'étape (ce qu'il reste du stock ; les colonies à tenir sont les pastilles
 * vides), l'issue (vide : le temps restant dit le moment du jugement).
 */
// (sprint S1, lot S1-1d, § 3.5) Le panneau Objectif du Dédale (type 11, « sortie ») à la grammaire d'U1 : le but, où aller, ce qui
// est fait (OA_PROGRES), le temps restant. Avant, à la disposition du J2 : « Sortir le cœur · 40 % ». (Décision 230 e, lot T3-1) L'étape dit les pas qui restent,
// comptés à chaque pas du cœur (reperes.js, creerSortie). Forme d'avant : « Fait à 42 % », qui reculait sans raison dite. (Décision 254 c, 5, lot T3-5) Quand il remonte, il dit de combien, et pourquoi.
// (254 c, 3) L'heure de sortie est retirée : « Sorti dans 6 min 10 » s'est écrit 68 secondes avant la sortie, et aucune formule n'est juste neuf fois sur dix sur la partie d'un joueur (docs/v2/s1/lot-t3-5.md, § 3).
export const PANNEAU_SORTIE = gele({ but: 'Sors ton premier cœur', condition: 'Mène-le hors du dernier cercle de murs.', etape: (n, plus = 0) => (plus > 0 ? `Encore ${entier(n)} pas jusqu'à la sortie, ${entier(plus)} de plus : son chemin a changé` : `Encore ${entier(n)} pas jusqu'à la sortie`),
  // (décision 243) dès l'ordre du cœur, son allure et sa cause, à la place de la condition (ALLURES, allure.js, dans l'ordre). (254 c, 1) Un Tenir qui prend le sucre se nomme ; son geste, à part (LEVE)
  allures: gele(['', 'Cœur lent : ton bras prend le sucre. Il courra quand ton bras sera arrivé.', 'Cœur lent : ton Trésor est presque vide, et chaque pas coûte 2\u00a0S.', 'Ton bras est arrivé : ton cœur va courir.',
    'Ton cœur court : 1 pas toutes les 2 secondes.', 'Ton cœur court : 1 pas par seconde.', `${COEUR_ATTEND}.`, phraseCoupure(1), phraseCoupure(2),
    'Cœur lent : ton Tenir prend le sucre.', 'Cœur lent : tes Tenir prennent le sucre.']),
  // au téléphone, plié (dès le premier ordre) : ses deux lignes, ce qui reste, et l'allure avec sa cause, sans ce qui la suit ; il tient au-dessus du disque
  court: (n, tics, plus = 0) => `Encore ${entier(n)} pas${plus > 0 ? `, ${entier(plus)} de plus` : ''} · ${duree(tics)}`,
  alluresCourtes: gele(['', 'Cœur lent : ton bras prend le sucre', 'Cœur lent : ton Trésor est presque vide', 'Ton bras est arrivé : ton cœur va courir', 'Ton cœur court : 1 pas toutes les 2\u00a0s',
    'Ton cœur court : 1 pas par seconde', COEUR_ATTEND, COEUR_COUPE, COEUR_COUPE, 'Cœur lent : ton Tenir prend le sucre', 'Cœur lent : tes Tenir prennent le sucre']) });
// (décision 259 b) le geste d'un Tenir nommé, quand il gagne deux pas (allure.js, LEVE_POINTES). Forme d'avant, dans ce même lot, à toute heure et à toute Garde : « Lève-le, ton cœur ira plus vite. »
const LEVE = gele({ 9: ' Lève-le : au moins 2 pas de plus en 30\u00a0s.', 10: ' Lève-les : au moins 2 pas de plus en 30\u00a0s.' }), LEVES = gele(PANNEAU_SORTIE.allures.map((t, a) => t + (LEVE[a] ?? '')));
/** L'allure `a` de ton cœur, à l'Objectif et à sa feuille ; `leve` : avec le geste. */
export const allureDite = (a, leve) => (leve ? LEVES : PANNEAU_SORTIE.allures)[a];
/**
 * (Décision 254 c, 2, lot T3-5) Le conseil d'un cœur lent, à l'Objectif et à sa feuille : [Garde Forte], un pas toutes les `s` secondes au moins, au lieu de `va`, et son prix ; `auBout` : tout son chemin est tenu, elle
 * n'en a plus. Formes d'avant, sans chiffre : « [Garde Forte] : il va plus vite tout de suite, ton bras pousse moins. » (décision 243), et « [Garde Forte] : ton bras est à la sortie, ton cœur ira plus vite. » (245 b) ;
 * « tout de suite » était faux, le sucre met un pouls à lui venir.
 */
export const conseilGarde = (s, va, auBout) => `[Garde Forte] : 1 pas toutes les ${entier(s)}\u00a0s au moins, au lieu de ${entier(va)}. ${auBout ? 'Ton bras est arrivé.' : 'Ton bras pousse moins.'}`;
/** (Décision 230 e) Le nom de la sortie, sous sa flèche, sur la carte. */
export const SORTIE = 'Sortie';
export const PANNEAU_STOCK = gele({
  // (vu au banc d'I5-carmin, 1400 × 966 : le but et l'étape sur deux lignes poussaient le panneau sous la Menace) une
  // ligne chacun ; les colonies à tenir sont les pastilles vides, à côté de l'étape. Forme d'avant : but « Amasse 100 P en
  // stock », condition « Tes 2 colonies : plus de 60 P », étape « Manque 68 P · 1 colonie à tenir » (ou « Stock tenu ·
  // colonies tenues »), issue « Jugé à 0:00, fin de la ronde 4. »
  but: (q, lettre) => `Stocke ${entier(q)} ${lettre}`,
  // (vu au banc, tic 4 300 : « 2 colonies au-dessus de 60 P », 28 signes, passait à la ligne en 1400 × 966)
  condition: (n, seuil, lettre) => `${entier(n)} colonies à plus de ${entier(seuil)}\u00a0${lettre}`,
  // (décision 267 d, lot T3-6) `juge` : le temps qui reste avant la dernière minute, « 1:20 », '' sans elle ou une fois ouverte ; jusque-là, un stock atteint ne gagne pas encore, et la barre est pleine : « Jugé dans 1:20 », à la
  // place de « Stock tenu » (276 c : « dès 1:00 » se lisait de deux façons ; 16 signes au plus, à côté des pastilles. Forme d'avant : « Jugé dès 1:00 », l'heure où elle s'ouvre)
  etape: (manque, lettre, juge = '') => (manque > 0 ? `Manque ${entier(manque)} ${lettre}` : juge === '' ? 'Stock tenu' : `Jugé dans ${juge}`),
  derniere: 'Dernière minute',
  // (vu au banc, relevé carmin-1400-g2 : cinq lignes débordaient de 11 px sur la Menace) quatre lignes, comme à l'acte I :
  // le temps restant dit quand le stock est jugé ; 0:00 est dit au carnet (carmin.debut) et sur la carte
  // de fin (264 e ; avant, « la fin de la ronde 4 sur 4 »). Forme d'avant : issue « Jugé à la fin de la ronde 4. »
  issue: '',
});
/**
 * (Lot I5-carmin, 144 c ; proposées au directeur) Les bulles de première rencontre de Carmin (rencontres.js) : la colonie
 * (la Retenue), le site mûr qui offre la Citerne, Carmin, le raid annoncé (sa valeur : les tics jusqu'à son effet).
 */
export const BULLES_ACTE_II = gele({
  colonie: gele({ titre: TITRE_PREMIERE_FOIS, texte: () => 'Colonie : du P qui repousse. Ta Retenue règle ce que tu y prends. Touche-la : [Récolter] la garde, [Piller] la vide.' }),
  citerne: gele({ titre: TITRE_PREMIERE_FOIS, texte: () => 'Ce site mûr peut devenir une Citerne : P perdu ÷ 2 dedans. Pour en faire une : touche-le, la carte Citerne, puis [Confirmer].' }),
  // (vu au banc : Carmin est peinte de la couleur de la souche 2, le bleu ; forme d'avant : « Carmin, la rivale rouge. … »)
  // (lot T3-6) forme d'avant : « … ; elle lance des raids. », venus dans moins d'une partie sur dix
  carmin: gele({ titre: TITRE_PREMIERE_RENCONTRE, texte: () => 'Carmin, l\'autre culture. Elle coupe tes ponts, et te prévient : ta Lame peut la parer.' }),
  raid: gele({ titre: TITRE_PREMIERE_FOIS, texte: tics => `Raid de Carmin dans ${duree(tics)} : elle coupera ce pont. Un second chemin te garde la colonie.` }),
});
/** (Lot I4) Le décompte de l'épingle du raid : « Raid dans 10 s ». */
export const epingleRaid = tics => `Raid dans ${secondes(tics)} s`;
/** (Lot I4, § 2.3) La pastille de l'épingle d'un Troc proposé et son décompte jusqu'à la fin de la fenêtre : « Troc · 18 s ». */
export const pastilleTroc = tics => `Troc · ${secondes(tics)} s`;

/**
 * La feuille de la rivale à l'acte II (§ 2.3 : Humeur, sort, Pacte (fin), Front commun) : son nom, ses cellules et son
 * sort (à merci, épargnée) ; l'Humeur (champ 23) et le Pacte ou le Pacte rompu et leur temps restant (champ 39).
 * Pourquoi (plus large que Vu en paysage) : la proposition de Troc ouverte et son décompte, l'action préparée (champ 25),
 * le Front commun actif (ta part et le seuil), les besoins v_k en mots. `r` : relationsDe (vue-ecran.js) ; `tic` : le tic de la trame.
 * (Lot I4c, décision 141 d ; U1-13) Sous la grammaire d'U1, Vu dit d'abord la situation en mots (« Lichen : en Pacte
 * avec toi »), puis les chiffres (« 6 cellules · Humeur + 3 »), puis le temps du Pacte (« Pacte : encore 8:00 »).
 * (Corrections après la contre-épreuve d'I4c, M1) Sans borne : « au plus + 5 » de l'acte I est la borne du report de
 * campagne (HUMEUR_BORNE), et dans un lieu l'Humeur va de − 10 à + 10 ; la trame ne porte aucune borne (J3-88, J3-113).
 * La situation, dans cet ordre : son cœur à ta merci, le Pacte, le Pacte rompu, la proposition de Troc, épargnée, sinon
 * « ta rivale ».
 */
export function feuilleRivaleActe2({ souche = 2, cellules = 0, humeur = 0, epargnee = false, aMerci = false, genre = 0, repas = null } = {}, r, tic = 0) {
  const nom = nomSouche(souche), pacte = r.pacteFin > tic, rompu = !pacte && r.pacteRompuFin > tic;
  const situation = aMerci ? 'son cœur est à ta merci' : pacte ? 'en Pacte avec toi' : rompu ? 'Pacte rompu'
    : r.propose !== null ? 'elle te propose un Troc' : epargnee ? 'épargnée' : 'ta rivale';
  const vu = [`${nom} : ${situation}`, `${cellulesVues(cellules)} · Humeur ${signeEntier(humeur)}`];
  if (pacte) vu.push(`Pacte : encore ${duree(r.pacteFin - tic)}`);
  else if (rompu) vu.push(`Pacte rompu : encore ${duree(r.pacteRompuFin - tic)}`);
  const pourquoi = repas !== null ? [repas] : [];   // (décisions 168 d et 244) son repas, ou sa faim, d'abord
  if (r.propose !== null) pourquoi.push(`Elle propose un Troc · encore ${secondes(r.propose.reste)} s`);
  pourquoi.push(`Elle prépare : ${nomAction(genre)}`);
  if (r.frontCommun.actif) pourquoi.push(ligneFrontCommun(r.frontCommun.part, r.frontCommun.seuil));
  if (r.besoins.some(v => v >= 0)) pourquoi.push(ligneBesoins(r.besoins));
  return { vu, pourquoi };
}

/**
 * (Lot I4c, décision 141 d ; U1-14) Le signe et le mot des boutons des feuilles d'I4, comme les boutons de coin d'U1 :
 * `[signe, mot]` par nom de décision. Les boutons du nutriment portent sa lettre en signe et leur aperçu en mot, ceux du
 * montant le nombre en signe et la lettre en mot (hud.js).
 */
export const SIGNES_ECHANGE = gele({
  morsure: gele(['⋀', 'Morsure']), traiter: gele(['⊙', 'Traiter']), troc: gele(['⇄', 'Troc']), tribut: gele(['⤓', 'Tribut']),
  pacte: gele(['∥', 'Pacte']), fusionner: gele(['⋈', 'Fusionner']), accepter: gele(['✓', 'Accepter']), refaire: gele(['↻', 'Refaire']),
  retour: gele(['‹', 'Retour']),
});

/**
 * La feuille de l'épingle avec proposition (§ 2.3) : la proposition vue du joueur (la rivale donne x de k1 et demande y
 * de k2 : tu reçois x de k1, tu donnes y de k2), le décompte de la fenêtre en secondes ; Pourquoi : les cinq pulsions et
 * l'action préparée (champ 25). Sans proposition ouverte : une ligne le dit.
 */
export function feuilleProposition({ souche = 2, pulsions = [], genre = 0 } = {}, propose) {
  const nom = nomSouche(souche);
  const pourquoi = [PULSIONS.map((p, k) => `${p} ${virgule(pulsions[k] ?? 0)}`).join(' · ') + ' S en 60 s', `Elle prépare : ${nomAction(genre)}`];
  if (propose === null) return { vu: [`${nom} ne propose plus de Troc`], pourquoi };
  return {
    vu: [`${nom} te propose un Troc · encore ${secondes(propose.reste)} s`, `Tu reçois ${propose.x} ${lettre(propose.k1)}, tu donnes ${propose.y} ${lettre(propose.k2)}`],
    pourquoi,
  };
}

/** L'en-tête de la feuille de Troc : « Troc avec Lichen · étape 2 sur 5 », « · envoyé », « · fait », « · refusé ». */
const teteTroc = (souche, quoi) => `Troc avec ${nomSouche(souche)} · ${quoi}`;
/** Les lignes de la feuille de Troc à chaque étape (§ 3.2) ; les boutons sont mis par hud.js. */
export const TEXTES_TROC = gele({
  // (lot I4c) « Pas de contact avec Lichen », en tête de la feuille (forme d'avant : « pas de contact », en seconde ligne)
  choixDonne: 'Quel nutriment donnes-tu ?', pasDeContact: souche => `Pas de contact avec ${nomSouche(souche)}`,
  montant: k1 => `Tu donnes ${lettre(k1)} : combien ?`,
  choixDemande: (x, k1) => `Tu donnes ${x} ${lettre(k1)} : que demandes-tu ?`,
  apercu: (x, k1, y, k2) => `Tu donnes ${x} ${lettre(k1)}, tu reçois ${y === null ? '…' : y} ${lettre(k2)}`,
  fait: (x, k1, y, k2) => `Tu as donné ${x} ${lettre(k1)}, tu as reçu ${y} ${lettre(k2)}`,
  avant: (y, k2) => `avant : ${y} ${lettre(k2)}`,
  tresorDonne: tresor => `à toi ${entier(tresor)}`, besoinRivale: v => `elle ${BESOINS_RIVALE[v] ?? BESOINS_RIVALE[0]}`,
  tresorRivale: t => `à elle ${entier(t)} S`,
});
/**
 * La feuille de Troc (§ 3.2) : `f` la feuille du contrôle (etape, k1, montant, k2, y, avant, issue), `souche`, `contact`
 * (faux : « pas de contact » aux étapes 1 à 3), `yApercu` (le y du champ 45 pour ce Troc, null en calcul), `raison` (le
 * refus prévu du champ 45, 0 sans), `humeurFantome` (champ 31, AF_HUMEUR), `humeur` (l'Humeur de la rivale, champ 23),
 * `besoins` (champ 39).
 */
export function feuilleTroc(f, { souche = 2, contact = true, yApercu = null, raison = 0, humeurFantome = 0, humeur = 0, besoins = [] } = {}) {
  const T = TEXTES_TROC, e = f.etape;
  // (lot I4c, décision 141 d ; U1-13) la question ou l'issue d'abord (la ligne en mots), l'étape ensuite
  if (e <= 3) {
    const tete = teteTroc(souche, `étape ${e} sur 5`);
    const ligne = !contact ? T.pasDeContact(souche) : e === 1 ? T.choixDonne : e === 2 ? T.montant(f.k1) : T.choixDemande(f.montant, f.k1);
    return { vu: [ligne, tete], pourquoi: e === 1 && besoins.some(v => v >= 0) ? [ligneBesoins(besoins)] : [] };
  }
  if (e === 4) {
    const pourquoi = [`Humeur ${signeEntier(humeurFantome)}`];
    if (raison !== 0) pourquoi.push(refusPrevu(raison));
    if (f.avant !== undefined) pourquoi.push(T.avant(f.avant, f.k2));
    return { vu: [T.apercu(f.montant, f.k1, raison === 0 ? yApercu : null, f.k2), teteTroc(souche, 'étape 4 sur 5')], pourquoi };
  }
  if (f.issue === null || f.issue === undefined) return { vu: [T.apercu(f.montant, f.k1, f.y, f.k2), teteTroc(souche, 'envoyé')], pourquoi: [] };
  if (f.issue.genre === 'troc') return { vu: [T.fait(f.montant, f.k1, f.y, f.k2), teteTroc(souche, 'fait')], pourquoi: [`Humeur ${signeEntier(humeur)}`] };
  return { vu: [annonceRefus(f.issue.raison), teteTroc(souche, 'refusé')], pourquoi: [] };
}
/** La feuille du Tribut (§ 3.1) : « Tribut à Lichen », ton trésor par nutriment en jeu, ses besoins. */
export function feuilleTribut({ souche = 2, tresors = [], besoins = [] } = {}) {
  const pourquoi = [`Ton trésor : ${tresors.map((t, k) => `${entier(t)} ${lettre(k)}`).join(' · ')}`];
  if (besoins.some(v => v >= 0)) pourquoi.push(ligneBesoins(besoins));
  // (lot I4c, décision 141 d) la question d'abord, en mots ; forme d'avant : [`Tribut à ${nom}`, 'Que lui donnes-tu ?']
  return { vu: [`Que donnes-tu à ${nomSouche(souche)} ?`, `Tribut à ${nomSouche(souche)}`], pourquoi };
}
/** Le texte d'un bouton de montant du Tribut : « 40 P ». */
export const boutonTribut = (x, k) => `${x} ${lettre(k)}`;
