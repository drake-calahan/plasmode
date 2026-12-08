// PLASMODE v2 — les textes de l'acte I à l'écran (cahier du jalon 2, § 5.1 à § 5.6, § 4.6) : le marqueur de menace, les
// jetons immobilisés, les feuilles neuves du § 5.4 (rivale, structure et épingle d'une rivale, Traiter, observateur), les
// boutons des actes, les aperçus du panneau Pouls, l'écran de la pioche et la carte « Fin de l'acte I ». Données et
// fonctions pures, sans DOM ni monde ; hud.js les met en page. Chaque texte passe le relevé du lexique (J2-54).
// Typographie d'Éveil : signe moins « − », virgule décimale, « ± 0 » pour zéro.
//
// Les noms provisoires (§ 7.9 : un nom que le cahier emploie et que le lexique n'a pas) sont listés dans NOMS_PROVISOIRES
// avec le terme que le lot I propose ; tant que le directeur ne les a pas arrêtés, l'écran garde le nom provisoire
// (RENOMMAGES_ARRETES est vide). Le relevé de textes-j2.test.mjs refuse chaque nom provisoire dont le terme est arrêté.
import { LEXIQUE } from './lexique.js';
import { duree } from './eveil.js';
import { nomStructure } from './eveil.js';

const gele = o => Object.freeze(o);

/** Une décimale, virgule décimale : 4,1. */
export const virgule = (x, n = 1) => (Number.isFinite(x) ? Math.abs(x) < 0.5 * 10 ** -n ? 0 : x : 0).toFixed(n).replace('.', ',').replace('-', '−');
/** Un écart signé à une décimale : « + 1,0 », « − 0,5 », « ± 0,0 ». */
export const ecart = (x, n = 1) => {
  const r = Math.round((Number.isFinite(x) ? x : 0) * 10 ** n) / 10 ** n;
  return r > 0 ? `+ ${virgule(r, n)}` : r < 0 ? `− ${virgule(-r, n)}` : `± ${virgule(0, n)}`;
};
/** Un entier signé : « + 4 », « − 1 », « ± 0 ». */
export const signeEntier = n => { const r = Math.round(n); return r > 0 ? `+ ${r}` : r < 0 ? `− ${-r}` : '± 0'; };

/** Les boutons des actes et des écrans du J2 (Commandes et boutons du lexique ; « Poussée ici » et les noms provisoires). */
export const BOUTONS = gele({
  retracter: 'Rétracter', trancher: 'Trancher', lever: 'Lever', poussee: 'Poussée ici', morsure: 'Morsure', traiter: 'Traiter',
  devorer: 'Dévorer', epargner: 'Épargner', confirmer: 'Confirmer', prendre: 'Prendre', fantomeCarte: 'Fantôme 10 pouls',
  rejouerActe: "Rejouer l'acte", pouls: 'Pouls', lame: 'Lame', fermer: 'Fermer',
});

/**
 * Les noms provisoires (§ 7.9 ; § 0.6, décision 24 c) : le nom que le cahier emploie, où il paraît, s'il s'écrit entre
 * crochets (un bouton), et le terme du lexique que le lot I propose au directeur.
 */
export const NOMS_PROVISOIRES = gele([
  gele({ nom: 'Prendre', crochets: true, ou: 'bouton de la pioche (§ 5.6)', propose: 'Exprimer' }),
  gele({ nom: 'Fantôme 10 pouls', crochets: true, ou: 'bouton des cartes de Plasticité, Rythme et Largeur (§ 5.6)', propose: 'Lire' }),
  gele({ nom: 'exploratrice', crochets: false, ou: 'aperçu de la Curiosité (§ 5.3) et conseil de La lampe', propose: 'Avancée' }),
  gele({ nom: 'Poussée ici', crochets: true, ou: 'bouton de la feuille de ton épingle (§ 5.4)', propose: 'Poussée' }),
  gele({ nom: "Rejouer l'acte", crochets: true, ou: "bouton de la carte « Fin de l'acte I » (§ 4.6)", propose: 'Rejouer' }),
]);
/** Les renommages arrêtés par le directeur : { nom provisoire: terme }. Vide tant qu'il n'a pas tranché. */
export const RENOMMAGES_ARRETES = gele({});
/** Le texte d'un bouton, le terme arrêté s'il y en a un. */
export const bouton = nom => RENOMMAGES_ARRETES[BOUTONS[nom]] ?? BOUTONS[nom];

/** Le nom d'une souche par son code (champ 23) : 2 Azur, 3 Carmin, 4 Lichen (l'ordre de la famille du lexique). */
export const nomSouche = code => LEXIQUE['Rivales et souches'][(code | 0) - 2] ?? LEXIQUE['Rivales et souches'][0];
/** « d'Azur », « de Carmin ». */
export const deSouche = nom => (/^[AEIOUÉÈÊÂÎÔÛaeiouéèêâîôû]/.test(nom) ? `d'${nom}` : `de ${nom}`);

// ---------------------------------------------------------------- le bandeau (§ 5.1)

/** Le marqueur de menace : le scalpel annoncé, la Vigilance permanente, la lampe annoncée ou allumée. */
export const menaceScalpel = tics => `Scalpel · ${duree(tics)}`;
export const menaceLampe = tics => `Lampe · ${duree(tics)}`;
export const menaceVigilance = (v, plafond = 6) => `Vigilance ${Math.round(v)}/${plafond}`;
// ---------------------------------------------------------------- la lentille Solidité et la carte (§ 5.2, § 5.7)

/** « tombe dans 3 pouls » : l'étiquette d'un front qui perd, sur sa cellule de plus petit N. */
export const tombeDans = n => `tombe dans ${Math.round(n)} pouls`;
/** « Fragilité 0,42 », en haut de la lentille Solidité complète. */
export const fragiliteDe = f => `Fragilité ${virgule(f, 2)}`;
/** Le décompte d'une épingle télégraphiée d'une rivale : « dans 10 s ». */
export const dansSecondes = tics => `dans ${Math.max(0, Math.ceil(tics / 10))} s`;
/** Le reste d'une Poussée, sur son épingle : « 30 S ». */
export const restePoussee = s => `${Math.max(0, Math.round(s))} S`;
/** Le décompte de la cible du scalpel, en tirets : « 0:40 ». */
export const decompteMenace = tics => duree(tics);

/** Le décompte du premier jeton immobilisé qui revient : « jeton libre dans 10 s ». */
export const decompteImmobilise = tics => `jeton libre dans ${Math.max(0, Math.ceil(tics / 10))} s`;
/** Les causes d'un jeton immobilisé (champ 35, CAUSES_JETON) : 1 Poussée, 2 coupe étrangère, 3 Morsure. */
export const CAUSES = gele(['aucune', 'poussee', 'coupeEtrangere', 'morsure']);

// ---------------------------------------------------------------- les feuilles (§ 5.4)

/** Les pulsions des rivales, dans l'ordre du champ 25. */
export const PULSIONS = LEXIQUE['Pulsions des rivales'];
/** Les actions préparées (GENRES_INTENTION, champs 24 et 25), en mots. */
export const ACTIONS = gele(['aucune action', 'Appel sur un flocon', 'Appel', 'Appel au flair', 'Morsure', 'Poussée', 'coupe', 'sort', 'Rétracter']);
const nomAction = g => ACTIONS[g | 0] ?? ACTIONS[0];

export function feuilleRivale({ souche = 2, cellules = 0, humeur = 0, epargnee = false, aMerci = false, pulsions = [], genre = 0, U = 0, prix = 0 } = {}) {
  const nom = nomSouche(souche), etat = aMerci ? ' · son cœur est à merci' : epargnee ? ' · épargnée' : '';
  return {
    vu: [`${nom} · ${cellules} cellules${etat}`, `Humeur ${signeEntier(humeur)}`],
    // U (l'utilité de l'action, champ 25) n'a pas de terme au lexique : elle ouvre sa ligne (rapport du lot I, au directeur)
    pourquoi: [PULSIONS.map((p, k) => `${p} ${virgule(pulsions[k] ?? 0)}`).join(' · ') + ' S sur 10 pouls', `Elle prépare : ${nomAction(genre)}`, `U ${virgule(U)} · prix ${virgule(prix)}`],
  };
}
export function feuilleStructureAutre({ souche = 2, t = 0, c = 0, longueur = 0, gisements = 0, cellules = 0 } = {}) {
  const nom = nomStructure(t, c);
  return {
    vu: [`${nom} ${deSouche(nomSouche(souche))} · longueur ${longueur}`],
    pourquoi: [`Elle relie ${gisements} gisement${gisements > 1 ? 's' : ''} ; la couper délierait ${cellules} cellule${cellules > 1 ? 's' : ''}`],
  };
}
export function feuilleEpingleRivale({ souche = 2, genre = 0, x = 0, y = 0, decompte = -1 } = {}) {
  return {
    vu: [`${nomAction(genre)} ${deSouche(nomSouche(souche))} · cible (${x}, ${y})`, decompte >= 0 ? `effet dans ${Math.ceil(decompte / 10)} s` : 'posée'],
    pourquoi: [],
  };
}
/** La feuille Traiter (§ 5.4) : le décompte de la merci, cellules et trésor, Humeur ; le prix réel de chaque acte. */
export function feuilleTraiter({ souche = 2, reste = 0, cellules = 0, tresor = 0, humeur = 0 } = {}) {
  const nom = nomSouche(souche);
  return {
    vu: [`Cœur ${deSouche(nom)} à merci · ${duree(reste)}`, `${nom} : ${cellules} cellules · trésor ${Math.round(tresor)} S`, `Humeur ${signeEntier(humeur)}`],
    pourquoi: [
      `Dévorer : toute ${nom} meurt et tombe au sol en lysat ; le laborantin le saura : Vigilance + 4 au lieu suivant`,
      `Épargner : Humeur ${signeEntier(humeur)} → ${Math.max(Math.round(humeur) + 3, 3)} ; tes Morsures sur elle sont levées ; elle reviendra avec cette Humeur, bornée à + 5`,
    ],
  };
}
/** La feuille du marqueur de menace : points, niveau, plafond, annonce en cours ; gains prévus, part visible, extraction. */
export function feuilleObservateur({ points = 0, niveau = 0, plafond = 0, annonce = null, gains = 0, part = 0, extraction = 0 } = {}) {
  return {
    vu: [`Points ${Math.round(points)} · niveau ${Math.round(niveau)} sur ${Math.round(plafond)}`, ...(annonce ? [annonce] : [])],
    pourquoi: [`Gains prévus de la ronde : ${Math.round(gains)} points`, `Part visible ${Math.round(100 * part)} % · extraction ${virgule(extraction)} S par pouls`],
  };
}

// ---------------------------------------------------------------- le panneau Pouls (§ 5.3)

export const NOMS_CRANS = gele({ cran: gele(['Calme', 'Franc', 'Fort']), garde: gele(['Garde Forte', 'Garde Moyenne', 'Garde Faible']) });
export const apercuCran = (k, veines, courant) => `${NOMS_CRANS.cran[k]} · veines ${virgule(veines)} S/pouls (${ecart(veines - courant)})`;
export const apercuCuriosite = (k, tissu, exploratrices) => `Curiosité ${k} · tissu ${virgule(tissu)} S/pouls · ${Math.round(exploratrices)} exploratrices`;
export const apercuGarde = (k, coeur) => `${NOMS_CRANS.garde[k]} · cœur ${virgule(coeur)} S/pouls`;
export const verrouReglage = tics => `réglage libre dans ${duree(tics)}`;

// ---------------------------------------------------------------- la pioche (§ 5.6) et la fin de l'acte (§ 4.6)

export const PIOCHE = gele({ titre: 'Choisis une règle' });
/** Les catégories du profil des marques, dans l'ordre du champ 33 (s_c des 6 catégories de la campagne). */
export const CATEGORIES_PROFIL = gele(['Réseau', 'Prédation', 'Alliance', 'Exploration', 'Sobriété', 'Apprentissage']);
export const ligneProfil = (k, milliemes) => `${CATEGORIES_PROFIL[k]} ${Math.round(milliemes / 10)} %`;
/** Le nom d'une carte : « Plasticité · Tranchante » (locus et allèle dans l'ordre des familles du lexique). */
export const nomCarte = (locus, allele) => `${LEXIQUE.Locus[locus | 0] ?? LEXIQUE.Locus[0]} · ${LEXIQUE['Allèles'][allele | 0] ?? LEXIQUE['Allèles'][0]}`;
/** Les locus dont la carte porte le fantôme de 10 pouls : Plasticité, Rythme, Largeur. */
export const LOCUS_FANTOME = gele([0, 1, 2]);
export const attenteCarte = () => "En attente : s'exprimera au premier pouls de Carmin où le trésor atteint 80 S";
export const FIN_ACTE = gele({ titre: "Fin de l'acte I", devoree: 'Azur dévorée', epargnee: 'Azur épargnée', sans: 'Azur jamais rencontrée' });
export const ligneAttenteFin = (locus, allele) => `En attente : ${nomCarte(locus, allele)} · son prix : 80 S au trésor de Carmin`;
