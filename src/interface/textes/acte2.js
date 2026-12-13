// PLASMODE v2 — les textes de l'acte II à l'écran (cahier du jalon 3, partie 5 § 2.1 à § 2.3 ; lot I1) : les puces des
// nutriments et les jauges du bandeau à K ≥ 2, les noms des icônes chiffrées, la feuille du gisement à colonie et les
// boutons de la Retenue. Données et fonctions pures, sans DOM ni monde ; hud.js les met en page. Chaque texte passe le
// relevé du lexique (Cueillir, Récolter, Piller, Retenue, colonie, lysat sont des termes ; « Cœurs repus », pluriel de
// « Cœur repu »). Typographie d'Éveil : signe moins « − », virgule décimale, « ± 0 » pour zéro.
import { rnd, dixieme, duree, feuilleCoeur as feuilleCoeurEveil } from './eveil.js';
import { virgule } from './acte1.js';

const gele = o => Object.freeze(o);
const signe = n => (n > 0 ? `+ ${n}` : n < 0 ? `− ${-n}` : '± 0');
const entier = x => String(Math.round(x));

/** Les noms lus par un lecteur d'écran des icônes chiffrées du bandeau à K ≥ 2 (§ 2.1). */
export const ICONES = gele({ repus: 'Cœurs repus', delies: 'Délié' });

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
export function feuilleGisement({ reste, colonie, cran, prevu, equilibre, epuisement }) {
  const nom = BOUTONS_RETENUE[CRANS_RETENUE[cran]] ?? BOUTONS_RETENUE.piller;
  return {
    vu: [`Gisement de P · reste ${entier(reste)} P`, `colonie : ${entier(colonie)} P`],
    pourquoi: [
      `Retenue ${nom} : prévu ${virgule(prevu)} P par pouls.`,
      equilibre < 0 ? 'Au rythme prévu, aucun équilibre : la colonie se vide.' : `Au rythme prévu, la colonie tient à ${entier(equilibre)} P.`,
      epuisement < 0 ? 'Elle ne devient jamais lysat.' : `Lysat dans ${entier(epuisement)} pouls.`,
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
/** (Lot I2b) Les lignes de l'état transitoire de [Déplacer le cœur] (§ 3.3, Choix) : la cible attendue, et le refus écrit
 * d'un toucher hors du corps (« hors du corps »), qui annule. */
export const LIGNES_DEPLACER = gele({
  attente: 'Touche la cellule de ton corps où mener le cœur.',
  horsCorps: 'Hors du corps : le cœur ne va que dans ton corps.',
  refus: 'Le cœur ne peut pas y aller.',
});

/**
 * (Lot I2b, partie 5 § 2.3) La feuille du cœur à l'acte II : `{ vu, pourquoi }`. Vu : le trésor sur le plafond, repu ou
 * affamé (la feuille d'Éveil), et la faim en pouls de suite (champ 11, CO_FAIM). Pourquoi : le surplus du pouls, puis
 * l'aperçu du déplacement s'il y a un fantôme (champ 45 : pas, coût en S, pas restants à la fin du fantôme, ou le refus
 * prévu), ou la cible attendue, ou le refus « hors du corps ». `apercu` : `{ pas, restants (−1 en calcul), cout (S × 1 000),
 * refus (true : refus prévu), horsCorps (refus prévu de raison « cible invalide ») }` ou null ; `etat` : null, 'attente',
 * 'horsCorps'.
 */
export function feuilleCoeurActe2({ tresor, plafond, repu, faim, surplus, apercu = null, etat = null }) {
  const base = feuilleCoeurEveil({ tresor, plafond, repu, faim, surplus });
  const pourquoi = [base.pourquoi];
  if (etat === 'attente') pourquoi.push(LIGNES_DEPLACER.attente);
  else if (etat === 'horsCorps') pourquoi.push(LIGNES_DEPLACER.horsCorps);
  else if (apercu !== null) {
    if (apercu.refus) pourquoi.push(apercu.horsCorps ? LIGNES_DEPLACER.horsCorps : LIGNES_DEPLACER.refus);
    else pourquoi.push(`Déplacement : ${entier(apercu.pas)} pas · coût ${entier(apercu.cout / 1000)} S${apercu.restants >= 0 ? ` · ${entier(apercu.restants)} pas restants` : ''}`);
  }
  return { vu: [base.vu, `Faim : ${entier(faim)} pouls`], pourquoi };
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
    case 7: pourquoi.push(`À la fin : un stock d’au moins ${entier(seuil)} dans ton corps, et chaque colonie au-dessus de son seuil.`); break;
    case 8: pourquoi.push(`Garder assez de cellules dans la zone, ${duree(seuil)} de suite : tenu ${duree(tenus)}.`); break;
    case 9: pourquoi.push(`Le cœur de départ reste sain jusqu’à la fin, puis un stock d’au moins ${entier(seuil)}.`, `ι la plus haute au cœur : ${virgule(iotaMax / 1000, 2)}`); break;
    case 10: pourquoi.push(`Tenir des gisements reliés au cœur par des veines larges, ${duree(seuil)} de suite : tenu ${duree(tenus)}.`); break;
    case 11: pourquoi.push(`Mener le cœur de départ hors de la zone : ${entier(seuil)} pas au départ.`); break;
    case 12: pourquoi.push(`Revenu de la ronde : ${dixieme(rRonde / 1000)} par pouls, pour ${entier(seuil / 10)} % de celui de la ronde de référence, ${dixieme(rRef / 1000)}.`); break;
  }
  if (reste >= 0) pourquoi.push(tempsRestant(reste));
  return { vu: [TITRES_OBJECTIF[type] ?? '', `Avancement ${entier(progres / 10)} %`], pourquoi };
}
