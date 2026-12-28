// PLASMODE v2 — les textes d'Éveil (cahier du J1, § 5) : la page Jour 1, les apartés et les conseils (§ 5.2, § 5.3), les
// étiquettes de l'écran, les modèles de phrase (addition, trésor, Délié, objectif, verrou, phrase de cause, vitesse) et le
// contenu des feuilles, de la carte de lecture et des cartes de titre et de fin. Données et fonctions pures, sans DOM ni
// monde : hud.js et lentilles.js les mettent en page, carnet.js les met en file. Chaque texte passe le relevé du lexique
// (J1-16) ; la page et les apartés sont la voix du carnet (le laborantin), les conseils celle de l'instinct (tu), sauf les
// deux gestes du second contrôle du lot C (tache, tenu), dans la voix du carnet.
// Typographie : apostrophes typographiques (’), signe moins « − », virgule décimale, espace insécable entre les milliers.
import { CLASSES_STRUCTURE, POUSSEE_CADENCE } from '../lecteur-trame.js';
import { entier, decimal } from './structures.js';

const gele = o => Object.freeze(o);

/** La page Jour 1, sur la carte de titre : son titre et son texte. */
export const PAGE_JOUR_1 = gele({
  titre: 'Jour 1',
  texte: 'Boîte 7, premier jour. Une goutte jaune sur un grain de flocon, quatre autres autour. Elle ne les voit pas encore.',
});
/** La page telle que la carte de titre l'écrit : le titre, un retour à la ligne, le texte. */
export const pageJour1 = () => `${PAGE_JOUR_1.titre}\n${PAGE_JOUR_1.texte}`;

/** Les apartés (voix du carnet), par clé : l'événement qui les fait sortir (finDatee et inerte : les deux lieuPerdu). */
export const APARTES = gele({
  gisementRevele: 'Elle a senti un grain avant de le toucher.',
  coeurRepu: 'Le centre ne grossit plus. Le reste pousse.',
  coeurAffame: 'Le centre se met en marche vers ce qu’elle mange.',
  premierTronc: 'Un de ses chemins épaissit. Tout passe par lui.',
  lieuGagne: 'Trois grains tenus à la fois. Elle ne lâche plus rien.',
  finDatee: 'Le soir est venu. Elle n’a pas tenu ses grains.',
  inerte: 'Boîte 7 inerte ce matin. Je réensemence.',
});

/**
 * (Décision 94 f du J3, lot I2b) Les lignes de la page, par clé : dites par le carnet du J1 (carnet.js, `evenement`) aux
 * événements d'interface, qui ne viennent pas de la trame. `filIndisponible` : le fil de la logique ne s'est pas ouvert,
 * la logique tourne au fil principal (portail.js, décision 12 du J3). Texte : Choix du lot I2b, porté au directeur.
 */
export const LIGNES_PAGE = gele({
  filIndisponible: 'Le calcul reste sur la page : l’image peut ralentir.',
});

/** Les conseils, par clé : ceux du § 5.3 dans son ordre (voix de l'instinct), puis les deux gestes (voix du carnet). */
export const CONSEILS = gele({
  appel: 'Glisse depuis ton corps vers un flocon.',
  deuxJetons: 'Deux Appels au plus. Touche une épingle, puis [Lever], ou glisse encore pour en remplacer une.',
  atteint: 'Ton Appel est atteint : le voici libre. Glisse depuis ton corps pour le reposer.',
  lire: 'Appui long (au doigt) ou survol (à la souris) : lire ce qui est sous le pointeur.',
  lentille: 'V ou le bouton Lentille : voir ce que portent les veines.',
  // les deux gestes des arbitrages du second contrôle du lot C (point 3), dans la voix du carnet (carnet.js : CONSEILS_CARNET)
  tache: 'Plus un flocon net de libre. Une tache, ça s’appelle aussi.',
  tenu: 'Ce flocon est déjà tenu. L’épingle peut aller ailleurs.',
});

/** Les étiquettes fixes de l'écran : boutons, titres des feuilles, états du cœur, question du remplacement. */
export const ETIQUETTES = gele({
  coeurRepu: 'ton cœur n’en prend plus', coeurAffame: 'Cœur affamé', lever: 'Lever', temps: 'Temps', passer: 'Passer à × 4', lentille: 'Lentille', flux: 'Flux',
  commencer: 'Commencer', continuer: 'Continuer', rejouer: 'Rejouer', fermer: 'Fermer', question: 'Remplacer quelle épingle ?',
  vu: 'Vu', pourquoi: 'Pourquoi', decision: 'Décision', annonceQuestion: 'Un Appel se libère en 6 s', repu: 'repu', pause: 'pause',
  plus: '+', moins: '−', aucuneLentille: 'aucune',
  // la carte de titre, les puces, la planche, le ruban et les jetons du bandeau (noms lus par un lecteur d'écran)
  jeu: 'PLASMODE', epingle: 'Épingle', coeur: 'Cœur', planche: 'Planche datée', appel: 'Appel',
  jetonLibre: 'Appel libre', jetonPris: 'Appel posé', jetonVerrouille: 'Appel qui revient', reprendre: 'reprendre',
  // (décision 159 a) [Commencer] ou [Continuer] pendant que la nouvelle version du site se charge (jeu/mise-a-jour.js)
  nouvelleVersion: 'Une nouvelle version se charge. La page va se rouvrir seule.',
});

/** Les calibres d'une veine, d'après son D (seuils des tronçons, § 3.5) : capillaire < 16, veine < 100, tronc < 900. */
export const CALIBRES = gele(['capillaire', 'veine', 'tronc', 'artère']);
/** Le calibre (rang dans CALIBRES) d'un D. */
export const calibreDe = D => (D < 16 ? 0 : D < 100 ? 1 : D < 900 ? 2 : 3);
const DANS = ['dans un capillaire', 'dans une veine', 'dans un tronc', 'dans une artère'];

/** Les classes d'une tache ou d'un flocon (champ 8 ; matière de départ < 200, < 1 000, ≥ 1 000). */
export const CLASSES = gele(['petite', 'moyenne', 'riche']);
/** La classe d'un gisement d'après sa matière de départ. */
export const classeDe = total => (total < 200 ? 0 : total < 1000 ? 1 : 2);

/** La feuille du bilan : les termes de l'addition, les 8 lignes du champ 18 (§ 5.1). */
export const BILAN = gele({
  termes: gele(['Revenu', 'Entretien', 'Pertes', 'Échanges', 'Surplus']),
  lignes: gele(['extraction des gisements', 'détritus repris', 'entretien du tissu et des veines', 'pompe', 'part non recyclée',
    'autodigestion et famine', 'trop-plein au-delà du Lobe gras', 'vers le sol']),
});

/**
 * Les issues de la carte de fin, par cause (etatPartie(partie).cause). (Lot V1 du J3, décision 148 c) la fin datée se dit
 * « Temps écoulé » à l'écran ; la cause en clair et « Pour gagner : … » suivent (textes/fins.js). Forme d'avant :
 * finDatee: 'Fin datée'.
 */
export const ISSUES = gele({ objectif: 'Objectif tenu', finDatee: 'Temps écoulé', plusDeCellule: 'Plus de cellule', plusDeCoeur: 'Plus de cœur' });

/** Les noms des structures (lexique), par classe (CLASSES_STRUCTURE). */
export const NOMS_STRUCTURES = gele({
  tronc: 'Tronc', artere: 'Artère', delta: 'Delta', eventail: 'Éventail', boucle: 'Boucle', anneau: 'Anneau', pont: 'Pont',
  charniere: 'Charnière', carrefour: 'Plexus', amas: 'Plexus', bouture: 'Fragment', lambeau: 'Fragment', avancee: 'Avancée',
  fourche: 'Fourche', etoile: 'Étoile', empreinte: 'Empreinte', isthme: 'Isthme',
});
/** Le nom d'une structure d'après son type (t) et sa classe (c) du champ 15 ; une classe inconnue prend la première. */
export function nomStructure(t, c) {
  const classes = CLASSES_STRUCTURE[t];
  if (!classes) return '';
  return NOMS_STRUCTURES[classes[c] ?? classes[0]];
}

// ---------------------------------------------------------------- nombres et durées

/** L'arrondi de l'addition : signe(x)·plancher(|x| + 0,5). */
export const rnd = x => (x < 0 ? -Math.floor(-x + 0.5) : Math.floor(x + 0.5));
const signe = n => (n > 0 ? `+ ${n}` : n < 0 ? `− ${-n}` : '± 0');
/** Une durée en tics, en m:ss (10 tics par seconde ; secondes entières, par défaut). */
export function duree(tics) {
  const s = Math.max(0, Math.floor((Number.isFinite(tics) ? tics : 0) / 10));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

// ---------------------------------------------------------------- le bandeau

/** L'addition du pouls, en entiers (chaque terme arrondi par rnd ; le surplus est leur somme) : « + 74 − 60 − 12 ± 0 = + 2 ». */
export function addition({ revenu = 0, entretien = 0, pertes = 0, echanges = 0 } = {}) {
  const t = [revenu, entretien, pertes, echanges].map(rnd);
  return `${t.map(signe).join(' ')} = ${signe(t[0] + t[1] + t[2] + t[3])}`;
}
/** L'addition raccourcie du portrait : le revenu, la somme des trois autres termes, le surplus : « + 15 − 2 = + 13 ». */
export function additionCourte({ revenu = 0, entretien = 0, pertes = 0, echanges = 0 } = {}) {
  const r = rnd(revenu), autres = rnd(entretien) + rnd(pertes) + rnd(echanges);
  return `${signe(r)} ${signe(autres)} = ${signe(r + autres)}`;
}
/** Le trésor sur son plafond : « 60 / 60 S ». */
export const tresor = (t, plafond) => `${entier(t)} / ${entier(plafond)} S`;
/** La ligne Délié : « 2 bras coupés, −14 S » (244 : le mot de la croix ; avant, « Délié : 2 corps déliés ») (x : les pertes des corps déliés sur le dernier pouls). */
// des pertes arrondies à zéro s'écrivent « ± 0 S », comme un terme nul de l'addition, jamais « −0 S »
export const delie = (n, x) => `${entier(n)} bras coupé${Math.round(n) > 1 ? 's' : ''}, ${Math.round(Math.abs(x)) === 0 ? '± 0' : `−${entier(Math.abs(x))}`} S`;
/** (S1-2c3) La même au portrait, sur deux lignes de neuf signes, où « Bras coupé » ne tient pas : « 1 coupé, −1 S », « 2 coupés, −14 S » (244 ; avant, « Délié, −1 S », « 2 déliés, −14 S »). Sa perte ne se coupe pas en deux lignes. */
export const deliePortrait = (n, x) => `${entier(n)} coupé${Math.round(n) > 1 ? 's' : ''}, ${Math.round(Math.abs(x)) === 0 ? '±\u00a00' : `−${entier(Math.abs(x))}`}\u00a0S`;
// (Lot U1b, U1-5 ; audit D6, D7, § 3.8) Les textes du panneau Économie de l'acte I : le surplus par pouls en tête, puis
// l'addition sans son total, le trésor nommé, les Appels libres, et la puce Délié entière avec sa perte.
/** Le surplus du dernier pouls, arrondi : « + 9 S par pouls », « − 1 S par pouls », « ± 0 S par pouls ». */
export const surplusPouls = (n, lettre = 'S') => `${signe(rnd(n))} ${lettre} par pouls`;
/** L'addition du pouls sans son total (le surplus est en tête du panneau) : « + 28 − 16 − 3 ± 0 ». */
export const additionTermes = ({ revenu = 0, entretien = 0, pertes = 0, echanges = 0 } = {}) => [revenu, entretien, pertes, echanges].map(x => signe(rnd(x))).join(' ');
/**
 * (Lot U1e, décision 138 c) L'addition nommée du panneau Économie de l'acte I, sur deux lignes : « Revenu + 28 ·
 * Entretien − 16 », puis « Pertes − 3 · Échanges ± 0 » (le relecteur lisait « + 12 − 12 − 1 ± 0 » sans savoir ce que
 * mesure chaque terme). Les noms sont ceux de la feuille du bilan (BILAN.termes). (Décision 249 c, 4) `mot` : le quatrième terme en mots (termeEchanges de gain.js), '' : rien n'est
 * pris ; sans lui, « Échanges », à l'acte II, où un Troc en est un.
 */
export const additionNommee = ({ revenu = 0, entretien = 0, pertes = 0, echanges = 0, mot } = {}) => {
  const t = (k, x) => `${BILAN.termes[k]} ${signe(rnd(x))}`, dernier = mot ?? t(3, echanges);
  return `${t(0, revenu)} · ${t(1, entretien)}\n${t(2, pertes)}${dernier === '' ? '' : ` · ${dernier}`}`;
};
/**
 * (Décision 172 c, point 1) Les mêmes termes dans l'aperçu d'un acte : ce que l'acte change, et lui seul ; un terme qui ne bouge pas ne s'écrit pas.
 * Forme d'avant : les quatre termes du pouls entier, « Revenu + 28 · Entretien − 16 · Pertes − 3 · Échanges ± 0 ».
 * (Décision 181 c) L'Entretien et les Pertes sont des dépenses : « Entretien + 1 », un gain, se lisait comme une dépense de plus. Elles se disent en mots,
 * « Entretien : 1 S de moins » ; quand l'une d'elles ouvre la ligne, « effet : » s'efface, pour ne pas mettre deux fois deux points à la suite.
 */
export const effetNomme = (...termes) => {
  const l = termesNommes(termes);
  return `${l.length > 0 && l[0].depense ? '' : 'effet : '}${l.length > 0 ? l.map(t => t.dit).join(' · ') : 'ton sucre ne change pas'}`;
};
/** (T2b-4, décision 197 f) L'effet d'un acte que ton Trésor paie et qui ne change rien au pouls : ton gain, non ton sucre. */
export const GAIN_INCHANGE = 'effet : ton gain ne change pas';
// les termes qui bougent, chacun en mots
const termesNommes = termes => termes.map((x, k) => ({ x: rnd(x), nom: BILAN.termes[k], depense: k === 1 || k === 2 })).filter(t => t.x !== 0)
  .map(t => ({ depense: t.depense, dit: t.depense ? `${t.nom} : ${entier(Math.abs(t.x))} S de ${t.x > 0 ? 'moins' : 'plus'}` : `${t.nom} ${signe(t.x)}` }));
/**
 * (Décision 184 b) Ceux d'une Poussée, après son prix, `s` S pris au Trésor : « Trésor : 15 S de moins · Revenu + 3 ». Forme d'avant, fausse : « effet : ton
 * sucre ne change pas », quand elle vidait le Trésor. (Décision 182 c) Et d'abord ses `n` cellules, une tous les quatre tics : « 8 cellules en 4 s ».
 */
export const effetPoussee = (n, s, ...termes) => [`${n} cellule${n > 1 ? 's' : ''} en ${Math.ceil(n * POUSSEE_CADENCE / 10)} s`, `Trésor : ${entier(s)} S de moins`, ...termesNommes(termes).map(t => t.dit)].join(' · ');
/** Le trésor nommé : « Trésor 15 / 15 S ». */
export const tresorNomme = (t, plafond) => `Trésor ${tresor(t, plafond)}`;
/** Les jetons libres nommés : « Appels libres : 2 ». */
export const appelsLibres = n => `Appels libres : ${entier(n)}`;
/** La puce Délié : « 1 bras coupé · −9 S par pouls » (244 ; avant, « 1 corps délié ») (x : les pertes des corps déliés sur le dernier pouls). */
/**
 * (Lot U1b, U1-8 ; audit-design.md D4, L2, maquette detour-3-flux-joueur-1400) La légende de chaque lentille de l'acte I,
 * par son index (1 : Flux, 2 : Solidité) : `{ titre, ligne, rangs: [[échantillon, sens]], repli }` ; repli : la ligne
 * seule de la légende repliée. Les échantillons sont ceux de la maquette (des plaques d'exemple, pas des chiffres lus).
 */
export const LEGENDES_LENTILLE = gele({
  1: gele({ titre: 'Lentille Flux', ligne: 'Ce que portent tes veines', repli: 'Flux',
    rangs: gele([gele(['1 256 S', 'ce qui reste dans un flocon']), gele(['3', 'S par pouls dans la veine']), gele(['+ 28 S', 'Revenu du dernier pouls, sous le cœur'])]) }),
  2: gele({ titre: 'Lentille Solidité', ligne: 'Ce qui tombe si on coupe ici', repli: 'Solidité', rangs: gele([]) }),
  // (lot I5-carmin du J3, décision 144 c ; proposée au directeur) la lentille Besoins (3) : la fraîcheur du P, « ça
  // pourrit » ; les pertes par pouls de la partie 4 § 3.1 (λ 0,0993 hors Citerne, 0,0497 dans une Citerne)
  3: gele({ titre: 'Lentille Besoins', ligne: 'Ce qui manque, et le P qui pourrit', repli: 'Besoins',
    rangs: gele([gele(['−9,9 %', 'de P perdu par pouls, hors Citerne']), gele(['−5 %', 'dans une Citerne'])]) }),
});
/** (T2b-15) Ce que fait un toucher sur cette ligne (montrer-part.js). */
export const MONTRER_DELIE = 'Montrer où ton corps est coupé';
export const delieEtat = (n, x) => `${entier(n)} bras coupé${Math.round(n) > 1 ? 's' : ''} · ${Math.round(Math.abs(x)) === 0 ? '± 0' : `−${entier(Math.abs(x))}`} S par pouls`;
/**
 * L'objectif abrégé d'Éveil, sur deux lignes de 40 caractères au plus en tout : « Flocons tenus 1/3 », puis
 * « hors le premier · 8:00 » (le temps restant avant la fin datée).
 */
export const objectifAbrege = ({ progres = 0, cible = 0, resteTics = 0 } = {}) => [`Flocons tenus ${entier(progres)}/${entier(cible)}`, `hors le premier · ${duree(resteTics)}`];
/** (Lot U1a, U1-2 ; audit § 5, U1-2) Le panneau Objectif d'Éveil : « Tiens 3 flocons à la fois » / « hors le premier ». */
export const objectifPanneau = n => ({ but: `Tiens ${entier(n)} flocons à la fois`, condition: 'hors le premier' });
/** « Flocons tenus : 1 sur 3 », l'étape du panneau d'Éveil. */
export const etapeFlocons = (p, n) => `Flocons tenus : ${entier(p)} sur ${entier(n)}`;
// (208 b, 5) une durée se dit en secondes ; formes d'avant : « dans 1 pouls », puis « dans 0:05 »
const dans = tics => `dans ${Math.max(1, Math.ceil(tics / 10))} s`;
/** Avant la fin du premier pouls (tic 59), l'addition n'existe pas encore : « Premier pouls dans 4 s ». */
export const attentePouls = tic => `Premier pouls ${dans(59 - tic)}`;
/** Le décompte du verrou d'un jeton : « Appel libre dans 6 s » au retrait, puis les secondes qui restent. */
export const decompteVerrou = tics => `Appel libre ${dans(tics)}`;
/** (Décision 160 f) Le même décompte quand le jeton porte déjà un Appel ([Remplacer]) : « ton Appel se pose dans 3 s ». */
export const decomptePose = tics => `ton Appel se pose ${dans(tics)}`;
/** (Lot U1e, décision 138 c) Le mot du bouton du temps à la vitesse 0 (le banc) sous u1 : sa vitesse, pas « pause ». */
export const VITESSE_NULLE = 'arrêt';   // (249 c, 9) forme d'avant : « × 0 »
/** La vitesse du bouton Temps : « × 4 », et la vitesse effective quand elle s'écarte de plus de 5 % : « × 4 → × 2,6 ». */
export function vitesse(choisie, effective) {
  if (!(choisie > 0)) return ETIQUETTES.pause;
  const v = x => `× ${decimal(x)}`;
  return effective === null || effective === undefined ? v(choisie) : `${v(choisie)} → ${v(effective)}`;
}

/**
 * La feuille du bilan (§ 5.1, toucher l'addition) : `bilan` = { revenu, entretien, pertes, echanges, surplus } (champ 12,
 * bloc S), `lignes` = L0 à L7 (champ 18, bloc S). Vu : les quatre termes et le surplus, en entiers, chaque terme suivi de ses
 * lignes au dixième de S ; Pourquoi : rien (décision 198 b du J3 ; forme d'avant : « écart 0,0 S », « arrondi 0,0 S », une
 * ligne d'outil, que les essais gardent) ; aucun bouton.
 */
export function feuilleBilan({ revenu = 0, entretien = 0, pertes = 0, echanges = 0, surplus = 0 } = {}, lignes = []) {
  const L = k => `· ${BILAN.lignes[k]} ${dixieme(lignes[k] ?? 0)} S`, terme = (k, v) => `${BILAN.termes[k]} ${signe(rnd(v))} S`;
  return {
    vu: [terme(0, revenu), L(0), L(1), terme(1, entretien), L(2), L(3), terme(2, pertes), L(4), L(5), L(6), L(7), terme(3, echanges), terme(4, surplus)],
    pourquoi: [],
    decision: null,
  };
}
/** Une valeur au dixième, toujours avec sa décimale, signe moins typographique : « −57,2 », « 0,0 ». */
export function dixieme(x) {
  const n = Math.round((Number.isFinite(x) ? x : 0) * 10), a = Math.abs(n);
  return `${n < 0 ? '−' : ''}${entier(Math.floor(a / 10))},${a % 10}`;
}

// ---------------------------------------------------------------- la lentille Flux

/** Le débit d'un tronçon épais, en S par pouls, en entier. */
export const etiquetteDebit = debit => entier(debit);
/** Le reste d'un gisement révélé, écrit sur son centre. */
export const etiquetteReste = reste => `${entier(reste)} S`;
/** (Lot T3-6) Celui d'une colonie, en P (forme d'avant : « 87 S » sur la carte, « 87 P » dans sa fiche). */
export const etiquetteColonie = reste => `${entier(reste)} P`;
/** Le Revenu du dernier pouls près du cœur, suivi de « repu » tant que le cœur l'est. */
export const etiquetteRevenu = (revenu, repu) => `${signe(rnd(revenu))} S${repu ? ` ${ETIQUETTES.repu}` : ''}`;

// ---------------------------------------------------------------- les feuilles et les cartes

/**
 * La phrase de cause d'une structure (§ 5.6) : `{ source: 'flocon' | 'corps', pas, calibre }` (pas : de la puce à l'arête
 * qui freine ; calibre : rang dans CALIBRES) ; null : aucun flux n'entre.
 */
export function phraseCause(cause) {
  if (!cause) return 'Aucun débit n’entre dans sa puce.';
  const d = Math.max(0, Math.round(cause.pas));
  return `Le débit vient ${cause.source === 'flocon' ? 'd’un flocon' : 'de ton corps'} ; il freine le plus à ${d} cellule${d > 1 ? 's' : ''} en amont, ${DANS[cause.calibre] ?? DANS[0]}.`;
}
/** La distance de ta cellule la plus proche, en cellules (Pourquoi d'un flocon ou d'une tache). */
export function phraseDistance(d) {
  if (!(d > 0)) return 'Une de tes cellules y touche.';
  // (décision 160 i) aucune distance : un mur ou une autre souche ferme le passage ; avant, « à Infinity cellules »
  if (!Number.isFinite(d)) return 'Aucun chemin libre n\'y mène depuis ton corps.';
  return `Ta cellule la plus proche est à ${decimal(d)} cellule${d >= 2 ? 's' : ''}.`;
}
// (lot V1, joueur neuf, m1) une épingle de Morsure (type 5) dit sa morsure et la rivale mordue, nommée par l'appelant
// (« Morsure sur Azur ») ; elle se lisait « sol »
const cibleEpingle = (cible, classe, nom = '') => (cible === 'flocon' ? `flocon de classe ${CLASSES[classe] ?? CLASSES[0]}`
  : cible === 'tache' ? `tache ${CLASSES[classe] ?? CLASSES[0]}` : cible === 'morsure' ? `Morsure sur ${nom}` : cible === 'corps' ? 'ton corps' : cible === 'coeur' ? (nom === '' ? 'son cœur' : `le cœur ${nom}`) : cible === 'route' ? 'Route' : cible === 'relier' ? `ton passage${classe > 0 ? ' ouvert' : ''}` : 'sol');

/**
 * Le début du Vu d'une épingle, jusqu'à son âge : « Cible : flocon de classe moyenne · âge » ; avec un rang (les choix de
 * la question), « Cible 2 : … » (hud.js le garde et n'ajoute que l'âge, qui change chaque seconde).
 */
// (sprint S1, lot S1-1b) une épingle Tenir commence par son ordre : « Tenir : ton corps · âge »
export const debutEpingle = (cible, classe, rang = 0, nom = '', tenir = false) => `${tenir ? 'Tenir' : 'Cible'}${rang > 0 ? ` ${rang}` : ''} : ${cibleEpingle(cible, classe, nom)} · âge `;
/** (S1-1b, § 2.7) Ce que garde une épingle Tenir : sur le corps, ses veines ; sur un flocon, son attrait. */
export const LIGNES_TENIR = Object.freeze({
  corps: 'Dans le cercle, tes veines maigrissent 4 fois moins vite.',
  flocon: 'Ton corps reste attiré par ce flocon, même après l\u2019avoir atteint.',
});
/**
 * La feuille d'une épingle : `{ cible: 'flocon' | 'tache' | 'sol' | 'morsure', classe, nom (la rivale mordue, pour une
 * Morsure), age (tics), etape (une Route : « Route : jalon 2 sur 3 » ; un Relier : « Relier : 8 cellules sur 14 »), tient (ce que garde une
 * épingle qui ne garde pas seulement son Appel : un Relier) }` → { vu, pourquoi, decision }. (S1-2c1, 160 e) Sans `leve` : la feuille se ferme avec [Lever].
 */
export function feuilleEpingle({ cible = 'sol', classe = 0, nom = '', age = 0, tenir = false, etape = null, tient = null } = {}) {
  return {
    vu: etape !== null ? `${etape} · âge ${duree(age)}` : `${debutEpingle(cible, classe, 0, nom, tenir)}${duree(age)}`,
    pourquoi: tenir ? [cible === 'corps' ? LIGNES_TENIR.corps : LIGNES_TENIR.flocon, 'Elle garde ton Appel tant qu’elle tient.'] : tient !== null ? tient : 'Elle garde ton Appel tant qu’elle tient.',
    decision: ETIQUETTES.lever,
  };
}
// (décision 155 c, défaut D2 du joueur neuf de S1-1) La faim du cœur : sa cause, puis ce qui la guérit (un cœur qui reste en
// place) ou ce qu'il va faire, quand et vers où (un cœur qui marche seul), dans `secondes`. `marche` : −1, il reste en place ; sinon les pouls
// avant son premier pas (0 : il marche). (décision 157 e, défaut N3 du second joueur neuf) « Le sucre n'arrive pas » s'affichait
// sur un corps qui gagne : en place, la phrase ne se dit que d'un corps qui perd.
// Un cœur qui marche ne manque de rien non plus (mesuré à Premier contact : faim 14 à 24, le corps gagne) : il suit la nourriture.
// (Décision 199 a, 3 ; défaut 14 du septième joueur neuf) `gain` : le chiffre du panneau ; « dépense plus qu’il ne gagne » ne se dit que d’un gain négatif, et l’Appel ne se conseille que s’il en reste un (`libres`).
// « a faim » et « ne reçoit rien » du seul Trésor vide (`affame`, aFaim, 181 a), sinon ce que sa faim lit : peu de sucre lui arrive (mesuré : il en prend encore, 0 à 4 S par pouls). Forme d’avant : « Ton corps dépense plus
// qu’il ne gagne : ton cœur ne reçoit rien. Pose un Appel vers un flocon. » à tout gain nul ou négatif, même sans Appel libre.
export const phraseFaim = (marche, { gain = -1, affame = true, libres = 1, secondes = 6 * marche } = {}) => (marche < 0 ? `${gain < 0 ? `Ton corps dépense plus qu’il ne gagne : ${affame ? 'ton cœur ne reçoit rien' : 'peu de sucre arrive à ton cœur'}.` : affame ? 'Ton cœur a faim : il ne reçoit rien.' : 'Peu de sucre arrive à ton cœur.'}${libres > 0 ? ' Pose un Appel vers un flocon.' : ''}`
  : marche > 0 ? `Ton cœur va suivre ce qui te nourrit : il part dans ${secondes} s.` : 'Ton cœur marche vers ce qui te nourrit.');
/** Un corps qui gagne et dont le cœur n'a rien de trop (`marche` : FAIM_MUETTE de vue-ecran.js) : où va ce qu'il gagne. */
const surplusPousse = s => `Ton corps gagne ${entier(s)} S ce pouls. Il s’en sert d’abord pour pousser ; ton Trésor reçoit le reste.`;
/** Les étiquettes au cœur : en place, la cause ; avant une marche, la cause et le départ. */
export const COEUR_SANS_SUCRE = 'Ton cœur ne reçoit rien', COEUR_PEU = 'Peu de sucre arrive ici';   // (199 a, 3) le premier d’un Trésor vide
// (décision 181 a) « a faim » reste au cœur affamé (aFaim, 163 k) ; un autre part parce qu’il lui arrive peu de sucre (183 d : sa faim lit le sucre de sa cellule, pas le flocon). `court` : à l'étroit
export const etiquetteDepart = (secondes, affame = true) => `${affame ? 'Ton cœur a faim : il' : 'Peu de sucre arrive ici : ton cœur'} part dans ${secondes} s`;
export const departCourt = secondes => `Ton cœur part dans ${secondes} s`;
/**
 * (Décision 163 k) Un cœur a faim quand son Trésor est vide et que son corps ne gagne rien, aux nombres que l'écran montre ; « Cœur affamé » ne
 * se dit que de lui. Avant : d'un corps qui ne gagne rien, à la feuille, et de tout cœur en route sans cible à montrer, à l'étiquette.
 * (0,5 : l'arrondi de rnd, sans l'appeler : à chaque image, son nombre rendu coûtait 16 octets, essai ecran-allocations.)
 */
export const aFaim = (tresor, surplus) => !(tresor >= 0.5) && !(surplus >= 0.5);
/** La feuille du cœur : `{ tresor, plafond, repu, faim, surplus, marche }` (affamé : faim ≥ 3 et aFaim ; `marche` : phraseFaim, sous −1 surplusPousse, null sans faim à dire ; `ordre` : ses pas vers la cellule où le joueur l'envoie, 0 sans ordre ; `attend` : au bout de son corps, `coupe` : et coupé de ce corps (phraseCoupure) ; `libres` : ses Appels libres ; `secondes`, avant qu'il parte) ; aucun bouton. */
export function feuilleCoeur({ tresor: t = 0, plafond = 0, repu = false, faim = 0, surplus = 0, marche = null, ordre = 0, attend = false, coupe = 0, libres = 1, secondes } = {}) {
  const etat = repu ? ETIQUETTES.coeurRepu : faim >= 3 && aFaim(t, surplus) ? ETIQUETTES.coeurAffame : null;
  return { vu: `Trésor ${tresor(t, plafond)}${etat ? ` · ${etat}` : ''}`,
    pourquoi: ordre > 0 ? [coupe > 0 ? phraseCoupure(coupe) : `${etiquetteOrdre(ordre, attend)}.`, `Surplus du pouls : ${signe(rnd(surplus))} S`] : marche === null || repu ? `Surplus du pouls : ${signe(rnd(surplus))} S` : marche < -1 ? surplusPousse(rnd(surplus)) : [phraseFaim(marche, { gain: rnd(surplus), affame: aFaim(t, surplus), libres, secondes }), `Surplus du pouls : ${signe(rnd(surplus))} S`], decision: null };
}
/** La feuille d'une structure : `{ t, c, longueur, debit (null : « — »), cause }` (cause : la phrase de cause) ; aucun bouton. */
export function feuilleStructure({ t = 0, c = 0, longueur = 0, debit = null, cause = phraseCause(null) } = {}) {
  return {
    vu: `${nomStructure(t, c)} · longueur ${entier(longueur)} · débit ${debit === null || debit === undefined ? '—' : `${entier(debit)} S par pouls`}`,
    pourquoi: cause, decision: null,
  };
}
/** La feuille d'un flocon révélé : `{ reste, resteInitial, debit, tenu, distance }` ; aucun bouton. */
export function feuilleFlocon({ reste = 0, resteInitial = 0, debit = 0, tenu = false, distance = 0 } = {}) {
  return { vu: `${teteFlocon(classeDe(resteInitial))}${ligneReste(reste)}${queueFlocon(debit, tenu)}`, pourquoi: phraseDistance(distance), decision: null };
}
// Le Vu d'un flocon en trois morceaux (hud.js garde chacun par sa valeur : le reste change presque à chaque trame) :
// « Flocon de classe moyenne · », « reste 104 S », « · débit 11 S par pouls · tenu ».
/** Le début du Vu d'un flocon, d'après sa classe (rang dans CLASSES). */
export const teteFlocon = classe => `Flocon de classe ${CLASSES[classe] ?? CLASSES[0]} · `;
/** La fin du Vu d'un flocon : son débit du dernier pouls et s'il est tenu. */
export const queueFlocon = (debit, tenu) => ` · débit ${entier(debit)} S par pouls · ${tenu ? 'tenu' : 'pas tenu'}`;
/** (Décision 219 d) Ce qu'est une tache : ce que sa feuille et sa première phrase en disent. */
export const ODEUR_CACHEE = 'l’odeur d’un flocon que tu ne vois pas encore';
/** La feuille d'une tache : `{ classe, distance }` ; aucun bouton. */
export const feuilleTache = ({ classe = 0, distance = 0 } = {}) => ({ vu: `Tache ${CLASSES[classe] ?? CLASSES[0]} · ${ODEUR_CACHEE}`, pourquoi: phraseDistance(distance), decision: null });

/**
 * La carte de lecture d'une cellule (§ 5.5) : `{ biomasse (m), concentration (φ_S), stock (res_S), calibre (−1 : aucune
 * arête), debit (S par pouls), reste (null : aucun gisement), cache (sur une tache) }` → ses lignes.
 */
export function carteLecture({ biomasse = 0, concentration = 0, stock = 0, calibre = -1, debit = 0, reste = null, cache = false } = {}) {
  const lignes = [ligneBiomasse(biomasse), ligneConcentration(concentration), ligneStock(stock), ligneCalibre(calibre, debit)];
  if (cache) lignes.push(LIGNE_CACHE);
  else if (reste !== null && reste !== undefined) lignes.push(ligneReste(reste));
  return lignes;
}
// Les lignes de la carte de lecture, une à une (hud.js les garde par la valeur qu'elles affichent : troisième contrôle du
// lot C, arbitrage 2 du 08/12 à 3 h 30).
/** « biomasse 63 % » (m, en part de la pleine biomasse). */
export const ligneBiomasse = m => `biomasse ${entier(100 * m)} %`;
/** « concentration 0,41 » (φ_S, deux décimales). */
export const ligneConcentration = c => `concentration ${(Math.round(c * 100) / 100).toFixed(2).replace('.', ',')}`;
/** « Stock 2,3 S » (res_S, une décimale). */
export const ligneStock = s => `Stock ${decimal(s)} S`;
/** « calibre veine · débit 0,7 S par pouls » (calibre : rang dans CALIBRES ; −1 : aucune arête). */
export const ligneCalibre = (calibre, debit) => (calibre >= 0 ? `${teteCalibre(calibre)}${queueCalibre(debit)}` : 'calibre — · débit —');
/** Le début de la ligne du calibre : « calibre veine · débit ». */
export const teteCalibre = calibre => `calibre ${CALIBRES[calibre]} · débit `;
/** La fin de la ligne du calibre : « 0,7 S par pouls ». */
export const queueCalibre = debit => `${decimal(debit)} S par pouls`;
/** « reste 299 S » (le reste d'un flocon révélé sous la cellule). */
export const ligneReste = r => `reste ${entier(r)} S`;
/** La ligne d'une tache : son reste est caché. */
export const LIGNE_CACHE = 'reste caché';

// (Lot U1d, U1-13 ; audit M2, maquettes) La carte de lecture sous la grammaire u1 : une ligne en mots d'abord (16 px), puis
// les chiffres (14 px), sans mot du moteur (« concentration », « calibre ») ; chaque chiffre est celui de la carte d'avant,
// lu dans la trame. Flocon : « Flocon moyen, tenu : 668 S restent », « 8 S par pouls », la distance ; tache : « Tache
// moyenne : son reste est caché », la distance ; cellule : « Veine de ton corps », son débit, son Stock, sa biomasse.
/** Les classes d'un flocon, au masculin (« Flocon moyen ») : CLASSES est au féminin (« de classe moyenne »). */
export const CLASSES_FLOCON = Object.freeze(['petit', 'moyen', 'riche']);
/**
 * Le début de la ligne en mots d'un flocon : « Flocon moyen, tenu : ». `autre` (décision 160 i) : le nom de la rivale dont une
 * cellule est dans son disque (« tenu par Azur », « tenu par toi et Azur ») ; avant, « pas tenu » pour le flocon qui la nourrit.
 */
export const teteMotsFlocon = (classe, tenu, autre = null) => `Flocon ${CLASSES_FLOCON[classe] ?? CLASSES_FLOCON[0]}, ${autre === null ? (tenu ? 'tenu' : 'pas tenu') : `tenu par ${tenu ? 'toi et ' : ''}${autre}`} : `;
/** La fin de la ligne en mots d'un flocon : « 668 S restent ». */
// (T3-6, décision 279 d) `lettre` : « P » sur une réserve à colonie, où l'on lisait « 120 S restent »
export const resteMots = (r, lettre = 'S') => `${entier(r)} ${lettre} restent`;
/** Le débit d'un flocon au dernier pouls : « 8 S par pouls ». */
export const debitFlocon = (d, lettre = 'S') => `${entier(d)} ${lettre} par pouls`;
/** La ligne en mots d'une tache, sur la carte de lecture : « Tache moyenne : l'odeur d'un flocon caché ». (219 d) Forme d'avant : « son reste est caché » ; huit lecteurs sur huit ne savaient pas ce qu'est une tache. Courte exprès : une ligne de plus, et la carte ne tient plus à côté du doigt (U1-12). */
export const motsTache = classe => `Tache ${CLASSES[classe] ?? CLASSES[0]} : l’odeur d’un flocon caché`;
/** La même, pour sa première phrase, qui a la place de tout dire. */
export const phraseTache = classe => `Tache ${CLASSES[classe] ?? CLASSES[0]} : ${ODEUR_CACHEE}`;
// la ligne en mots d'une cellule, d'après sa veine la plus forte (rang dans CALIBRES) ; sans veine, son tissu, ou rien
const MOTS_CELLULE = Object.freeze(['Capillaire de ton corps', 'Veine de ton corps', 'Tronc de ton corps', 'Artère de ton corps']);
/** La ligne en mots d'une cellule : « Veine de ton corps » ; « Tissu de ton corps » sans veine ; « Hors de ton corps ». */
// (sprint S1, lot S1-1d, § 3.4 ; S1-07) `autre` : le nom de la souche qui tient la cellule (« Capillaire d'Azur ») ; sans lui, la tienne
export const motsCellule = (calibre, biomasse, autre = null) => {
  if (autre !== null) return `${['Capillaire', 'Veine', 'Tronc', 'Artère'][calibre] ?? 'Tissu'} ${/^[AEIOUÉ]/.test(autre) ? 'd\'' : 'de '}${autre}`;
  return calibre >= 0 ? MOTS_CELLULE[calibre] ?? MOTS_CELLULE[0] : biomasse > 0 ? 'Tissu de ton corps' : 'Hors de ton corps';
};
/**
 * (U1-13) La carte de lecture sous u1 : les mêmes grandeurs que carteLecture (et le Vu et le Pourquoi d'un flocon ou d'une
 * tache), la ligne en mots d'abord ; `flocon` : `{ reste, resteInitial, debit, tenu, distance, autre }` ou null ; `tache` :
 * `{ classe, distance }` ou null.
 */
export function carteLectureU1({ biomasse = 0, stock = 0, calibre = -1, debit = 0, flocon = null, tache = null } = {}) {
  if (flocon) return [teteMotsFlocon(classeDe(flocon.resteInitial), flocon.tenu, flocon.autre ?? null) + resteMots(flocon.reste, flocon.lettre), debitFlocon(flocon.debit, flocon.lettre), phraseDistance(flocon.distance)];
  if (tache) return [motsTache(tache.classe), phraseDistance(tache.distance)];
  const l = [motsCellule(calibre, biomasse)];
  if (calibre >= 0) l.push(queueCalibre(debit));
  l.push(ligneStock(stock), ligneBiomasse(biomasse));
  return l;
}
/**
 * (U1-13) La phrase de cause d'une structure sous u1, sans « en amont » : « Le débit vient d'un flocon ; il ralentit
 * surtout à 12 cellules d'ici, côté flocon, dans un tronc. »
 */
export function phraseCauseU1(cause) {
  if (!cause) return phraseCause(null);
  const d = Math.max(0, Math.round(cause.pas)), cote = cause.source === 'flocon' ? 'flocon' : 'cœur';
  return `Le débit vient ${cause.source === 'flocon' ? 'd’un flocon' : 'de ton corps'} ; il ralentit surtout à ${d} cellule${d > 1 ? 's' : ''} d’ici, côté ${cote}, ${DANS[cause.calibre] ?? DANS[0]}.`;
}

/** L'étiquette du cœur qui a faim (§ 1, 4). En route (`vers`, le long de sa flèche), elle dit pourquoi il part (décision 172 c, point 6 ; formes
 * d'avant : « Ton cœur → flocon » et « → ce qui te nourrit », décision 157 e). Sans chemin, « Cœur affamé » d'un cœur qui a faim (`affame`, aFaim), et sinon
 * COEUR_CHERCHE (décision 163 k). (Décision 181 a) En route de même : « a faim » du seul cœur affamé ; forme d'avant : de tout cœur en route. */
export const COEUR_CHERCHE = 'Ton cœur cherche à manger';
export const etiquetteFaim = (vers, affame = true) => (vers ? (affame ? 'Ton cœur a faim : il part vers ce qui te nourrit' : 'Peu de sucre arrive ici : ton cœur part vers ce qui te nourrit') : affame ? ETIQUETTES.coeurAffame : COEUR_CHERCHE);
/** (Décision 172 c, point 6) La même, quand elle prendrait plus des deux tiers de la largeur de l'écran (au portrait d'un téléphone). */
export const COEUR_FAIM_COURT = 'Ton cœur a faim : il part manger', COEUR_PART_COURT = 'Ton cœur part manger';
/** (Décision 186 b) Un déplacement ordonné, `pas` pas devant lui : l'étiquette de sa flèche, et le mot court à l'étroit. (Décision 230 a, lot T3-1) `attend` : il est au bout de son corps, et son
 * ordre va plus loin. Forme d'avant : « 80 pas ou plus » (le champ 52 en portait 80 ; le champ 60 les compte tous). */
export const COEUR_ATTEND = 'Ton cœur attend que ton corps avance', COEUR_ATTEND_COURT = 'Ton cœur attend ton corps';
/** (T3-1, jugement 3 de 230) Le même, quand son morceau est coupé du reste : ton corps n'avancera pas jusqu'à lui. L'étiquette, et la phrase avec quoi faire ; `coupe` (vue-ecran.js, coeurCoupe) : 1, [Relier]
 * joint les deux ; 2, aucun passage assez court, et l'Appel qu'un toucher y pose la recoud. */
export const COEUR_COUPE = 'Ton cœur est coupé de ton corps', COEUR_COUPE_COURT = 'Ton cœur est coupé';
export const phraseCoupure = coupe => `${COEUR_COUPE}. ${coupe === 1 ? '[Relier] : touche les deux bords du trou.' : 'Touche l\'autre part pour la recoudre.'}`;
export const etiquetteOrdre = (pas, attend = false) => (attend ? COEUR_ATTEND : `Ton cœur va où tu l’envoies : ${entier(pas)} pas`), ordreCourt = pas => `Ton cœur y va : ${entier(pas)} pas`;
/** Une entrée de la planche datée : le nom de la structure et l'heure de sa première apparition (m:ss de jeu). */
export const lignePlanche = (nom, tic) => `${nom} · ${duree(tic)}`;

/** La carte de titre : la page Jour 1 et ses boutons ([Continuer] seulement s'il y a une sauvegarde). */
export const carteTitre = ({ sauvegarde = false } = {}) => ({ page: pageJour1(), boutons: sauvegarde ? [ETIQUETTES.continuer, ETIQUETTES.commencer] : [ETIQUETTES.commencer] });
// Les flocons tenus de la carte de fin : le progrès de l'objectif sur sa cible, « Flocons tenus 2/3 » (vue-ecran.js,
// floconsFin). Le progrès peut sauter la cible à une même évaluation (deux flocons tenus ensemble) : il est borné à elle,
// jamais « 4/3 ».
const flocons = (tenus, cible) => `Flocons tenus ${entier(Math.min(tenus, cible))}/${entier(cible)}`;
/** La carte de fin (§ 5.7) : `{ cause, tics, pic, tenus, cible }` → { titre, lignes, bouton }. */
export function carteFin({ cause = 'finDatee', tics = 0, pic = 0, tenus = 0, cible = 0 } = {}) {
  return {
    titre: ISSUES[cause] ?? ISSUES.finDatee,
    lignes: [`Durée ${duree(tics)}`, `Pic de cellules : ${entier(pic)}`, flocons(tenus, cible)],
    bouton: ETIQUETTES.rejouer,
  };
}
