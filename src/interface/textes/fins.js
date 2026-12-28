// PLASMODE v2 — les textes des cartes de fin des lieux de la campagne (lot V1 du J3, décision 148 c).
//
// Une défaite dit sa cause en clair (une ligne sous le titre, RAISONS_FIN) et ce qui aurait gagné (« Pour gagner : … »,
// POUR_GAGNER) ; une victoire dit ce qui l'a donnée (VICTOIRES). Le titre reste celui de la cause (ISSUES d'eveil.js, où
// la fin datée s'appelle désormais « Temps écoulé », puis ISSUES_J2 et ISSUES_ACTE_II). Le dédale et Carmin gardent leurs
// lignes de l'acte II (LIGNES_ISSUE d'acte2.js, décision 108 i) ; Premier contact dit, à la victoire, le choix fait sur
// Azur (CHOIX_AZUR d'acte1.js, décision 138 c). La victoire à La lampe passe par la carte « Fin de l'acte I » (VICTOIRE_LAMPE).
// Les chiffres cités sont ceux des données des lieux (eveil.json : n = 3 ; detour.json : duree = 900 tics, 2 prélèvements ;
// carmin.json : quantite = 75, colonies = 60, ouvre = 4 800, quand l'écran montre 1:00) ; tests/victoires-v1.test.mjs les relit.
import { duree } from './eveil.js';
import { causeFin } from './fin-stock.js';
import { CHOIX_AZUR, PRELEVEMENTS_DETOUR } from './acte1.js';
import { ligneIssue } from './acte2.js';
import { nomLieu, rangLieu } from './campagne.js';
import { SEUIL_DIT } from './gain.js';
import { deuxAllures, cequiManque, cequiTue } from '../compte-dedale.js';
import { ALLURES } from '../allure.js';
import { CJ_CEDE, CJ_MORD } from '../lecteur-trame.js';

const gele = o => Object.freeze(o);
// (T3-3, décision 250 b) En tête d'une ligne : un fait de plus, qui n'est ni la cause ni le geste ; la carte le dit sous eux. À l'écran seulement : lignesFin l'ôte.
const FAIT = '\u2063', MANQUE = 'Ce qui a manqué : ', GAGNER = 'Pour gagner : ';
// (T2b-4, décision 199 d) Une date de la carte est celle que l'écran montrait, le temps qui restait (`fin` : la fin datée du lieu, champ 14) ; sans fin datée, le temps écoulé. Forme
// d'avant : toujours le temps écoulé, « ta coupe de 9:06 », quand l'écran disait 5:54. « Durée 14:59 », en tête de la carte, est une durée : elle ne change pas.
const datee = fin => fin >= 0, reste = (tic, fin) => duree(Math.max(0, fin - tic));
/** ` de 9:06`, ou `, quand il restait 5:54` ; `suite` : la phrase continue, la virgule se ferme. */
const quandIl = (tic, fin, suite = false) => (datee(fin) ? `, quand il restait ${reste(tic, fin)}${suite ? ',' : ''}` : ` de ${duree(tic + 1)}`);
const FLOCONS_EVEIL = 3, DELAI_DETOUR = duree(900), STOCK_CARMIN = 75, SEUIL_COLONIE = 60;

/** Ce qui aurait gagné, par lieu, après « Pour gagner : ». */
export const POUR_GAGNER = gele({
  eveil: `tiens ${FLOCONS_EVEIL} flocons à la fois, hors le premier.`,
  detour: `garde le flocon riche relié ; s'il est coupé, relie-le en ${DELAI_DETOUR}.`,
  // (décision 162 g : les façons de faire, et non la seule condition ; avant, lot S1-1b, décision 153 a : « prive Azur de flocons,
  // 6 s de suite ; à ta merci, choisis. Ou tue toutes ses cellules. »)
  // (T3-3, retouche de la décision 250 : un seul geste, sans nombre ni nom de flocon ; avant, « trois façons. Prends ses flocons avant elle, tranche à la Lame le bras qui la nourrit, ou presse son cœur. Après 6 s, elle est à ta merci : choisis. »)
  contact: 'coupe ce qui nourrit Azur, ou presse son cœur, jusqu\'à ce qu\'elle soit à ta merci.',
  lampe: 'touche le flocon caché, puis tiens le riche après la lampe.',
  dedale: 'mène ton cœur de départ hors du dernier cercle de murs.',
  // (T3-6, décision 264 e : jugé à 0:00, et à 0:00 seulement ; le geste que toutes les parties gagnées du jugement ont fait. Forme d'avant : « garde 100 P en stock et tes 2 colonies au-dessus de 60 P jusqu'à la fin de la ronde 4 sur 4. »)
  // (décision 267 b : les deux ensemble, dès 1:00. Forme d'avant : « à 0:00, aie 90 P en stock et tes 2 colonies au-dessus de 60 P. [Piller] dans les 30 dernières secondes remplit ton stock. »)
  // (276 c : la phrase de l'ouverture. Forme d'avant : « dès 1:00, aie en même temps 75 P… »)
  carmin: `pendant la dernière minute, il te faut en même temps ${STOCK_CARMIN} P en stock et tes 2 colonies au-dessus de ${SEUIL_COLONIE} P. À 1:00, [Piller] remplit ton stock.`,
});

/**
 * La cause d'une défaite en clair, par lieu puis par cause ; `commun` pour les causes qu'aucun lieu ne dit à sa façon.
 * Le dédale et Carmin : leurs lignes de l'acte II (ligneIssue), avant `commun`.
 */
export const RAISONS_FIN = gele({
  eveil: gele({ finDatee: `Tu n'as pas tenu ${FLOCONS_EVEIL} flocons à la fois.` }),
  detour: gele({
    finDatee: 'Le flocon riche n\'était plus relié à la fin.',
    objectifManque: `Après un prélèvement, le flocon riche n'a pas été relié en ${DELAI_DETOUR}.`,
  }),
  contact: gele({ finDatee: 'Azur n\'a été ni épargnée ni dévorée.' }),
  // (décision 194 e) laquelle des deux choses a manqué : la carte le sait par la dernière évaluation de la règle (`tenu`, ecran-j2.js). Forme d'avant, gardée sans elle : les deux
  lampe: gele({ finDatee: 'Le flocon riche n\'était pas tenu après la lampe, ou le flocon caché n\'a pas été touché.' }),
  commun: gele({
    finDatee: 'Le temps du lieu est fini.',
    objectifManque: 'L\'objectif ne pouvait plus être tenu.',
    plusDeCellule: 'Ton organisme n\'a plus de cellule.',
    plusDeCoeur: 'Ton dernier cœur est mort.',
  }),
});

/**
 * Ce qui a donné la victoire, par lieu. Premier contact (lot S1-1b, décision 153 b) : le choix fait sur Azur (choixAzur),
 * sinon la seule voie qui reste, plus aucune cellule ; avant, « Azur est épargnée, ou n'a plus de cellule. »
 */
export const VICTOIRES = gele({
  eveil: `Tu as tenu ${FLOCONS_EVEIL} flocons à la fois.`,
  detour: `Le flocon riche est resté relié après les ${PRELEVEMENTS_DETOUR} prélèvements.`,
  contact: CHOIX_AZUR.aucune,
});
/** La ligne de la carte « Fin de l'acte I » : la victoire à La lampe, qui la donne (page.js, le dernier lieu de l'acte I). */
// (le nom du lieu vient de campagne.js, seul fichier qui écrit les noms des lieux de l'acte I)
export const VICTOIRE_LAMPE = `${nomLieu(rangLieu('lampe'))} : tu as touché le flocon caché, puis tenu le riche après la lampe.`;

/** (Décision 194 e) La lampe perdue au temps : `tenu`, le flocon riche était tenu à la dernière évaluation ; il ne manquait alors que le flocon caché (objectifs.js : 999 millièmes). */
export const finLampe = tenu => (tenu ? 'Tu tenais le flocon riche, mais tu n\'as pas touché le flocon caché.' : 'Le flocon riche n\'était pas tenu à la fin.');

/** « Pour gagner : … » du lieu, ou null (un lieu sans ce texte). */
export const pourGagner = lieu => (POUR_GAGNER[lieu] ? `${GAGNER}${POUR_GAGNER[lieu]}` : null);

/** La cause d'une défaite en clair, ou null. */
export const raisonFin = (lieu, cause) => RAISONS_FIN[lieu]?.[cause] ?? ligneIssue(lieu, cause) ?? RAISONS_FIN.commun[cause] ?? null;

/** (Décision 159 b) Azur a dévoré le joueur : le titre de la carte, à la place de « Plus de cellule » ou « Plus de cœur ». */
export const COEUR_DEVORE = 'Cœur dévoré';
/** (Décision 162 g) Azur n'a jamais manqué : `bits`, un par flocon qui a nourri son cœur (champ 51) ; 0 sans le champ. */
const compter = bits => { let n = 0; for (let b = bits; b !== 0; b &= b - 1) n++; return n; };
function repas(bits) {
  const n = compter(bits);
  return n === 0 ? 'Azur a toujours gardé un flocon.' : `Azur a mangé jusqu'au bout${n === 1 ? ', sur un seul flocon.' : ` : ${n} flocons de suite.`}`;
}
const secondes = n => `${n} s`;   // (un pas de merci par seconde : contact.js, un pas tous les 10 tics)
/**
 * (Décision 159 b) La vraie cause d'une défaite à Premier contact, d'après le suivi d'Azur, ou null (sans suivi, ou rien à en dire :
 * la ligne de RAISONS_FIN). Avant, « Ton organisme n'a plus de cellule. » disait qu'on avait perdu, pas qu'Azur avait dévoré le cœur,
 * et « Azur n'a été ni épargnée ni dévorée. » ne disait pas jusqu'où on était allé. (Décision 194 e) `fin` : où en était Azur au temps écoulé (fin-azur.js) ; la carte
 * dit alors ce qui a manqué et un geste (manqueContact). Forme d'avant, gardée sans lui : « Azur a mangé jusqu'au bout, sur un seul flocon. », la même pour 66 parties sur 106.
 */
export const causeContact = (...a) => phraseContact(...a)?.join(' ') ?? null;
/**
 * (T3-3, retouche de la décision 250) Ses lignes, comme au dédale : ce qui s'est passé, puis une cause (« Ce qui a manqué : … », sauf quand la première ligne la dit) et un geste (« Pour gagner : … »), sans nombre ni nom de
 * flocon. Formes d'avant : le geste sur la première ligne, puis un second conseil, « mets Azur à ta merci, 6 s de suite sans flocon, ou le cœur pressé 6 s. » (195 c), qui le disputait et répétait l'objectif.
 */
function phraseContact(cause, azur, fin = null) {
  if (azur === null || !(azur.pas > 0)) return null;
  if (cause === 'plusDeCellule' || cause === 'plusDeCoeur') {
    return azur.devore ? [`Azur a pressé ton cœur ${secondes(azur.pas)}, puis l'a dévoré, et ton corps avec.`, `${GAGNER}tranche à la Lame ce qui presse ton cœur, sans attendre.`] : null;
  }
  if (cause !== 'finDatee') return null;
  // (décision 262) retenue par ta merci à 0:00 (vue-ecran.js, suivreAzur), la fin est venue avec elle
  if (azur.merci !== null) return [azur.retenue === true ? `À 0:00, Azur était à ta merci, mais ${azur.merci === 'coeurMort' ? 'son cœur est mort avant ton choix' : 'la merci s\'est refermée avant ta réponse'}.`
    : `Azur a été à ta merci, mais ${azur.merci === 'coeurMort' ? 'son cœur est mort avant ton choix' : 'tu n\'as pas choisi à temps'}.`, `${GAGNER}choisis Dévorer ou Épargner tant que le temps est arrêté.`];
  if (fin !== null) { const [manque, geste] = manqueContact(azur, fin); return [jusquOu(azur, fin), `${MANQUE}${manque}`, `${GAGNER}${geste}`]; }
  return [azur.serie === 0 ? repas(azur.flocons ?? 0) : tropPeu(azur)];
}
// (décision 210-1) un compte pressé monte et redescend : il est allé jusqu'à là ; « de suite » reste au siège. Forme d'avant : « Tu as pressé le cœur d'Azur 4 s : il en faut 6 de suite. »
const tropPeu = azur => `${azur.melee ? 'Sans flocon ou le cœur pressé, le compte d\'Azur n\'est monté qu\'à' : azur.siege ? 'Azur n\'a été privée de flocons que' : 'Tu as pressé le cœur d\'Azur jusqu\'à'} ${secondes(azur.serie)} : il en faut ${azur.pas}${azur.siege && !azur.melee ? ' de suite' : ''}.`;

/** (Décision 194 e) À partir de quel tic prendre son flocon avant elle est un geste possible (3:00) : ton corps a eu le temps d'y aller ; et combien de pas de sa merci font un geste à refaire plus tôt. */
const A_PORTEE = 1800, ASSEZ = 3;
/** « , depuis 1:22 et 9:06 » : depuis quand ils la nourrissent ; '' sans dates sûres, une seule quand elles sont pareilles. */
function depuisQuand(dates, fin) {
  if (dates === null) return '';
  const l = [...new Set(dates.map(t => (t === 0 ? 'le début' : datee(fin) ? reste(t, fin) : duree(t + 1))))], premiere = l[0] === 'le début' ? 1 : 0;
  const tete = l.map((t, k) => (k < premiere ? t : `${premiere === 1 && (k === 1 || !datee(fin)) ? 'depuis ' : ''}${k === premiere && datee(fin) ? 'qu\'il restait ' : ''}${t}`));
  return `, depuis ${tete.length === 1 ? tete[0] : `${tete.slice(0, -1).join(', ')} et ${tete.at(-1)}`}`;
}
// (décision 194 e) la première ligne : le compte qui courait encore ; sinon le plus long ; sinon où elle mangeait, et depuis quand. (T3-3) Le plus long ne dit plus aussi où elle mangeait à la fin : une cause suffit
const courait = (azur, f) => f.compte > 0 && f.compte === azur.serie;
function jusquOu(azur, f) {
  // (210-1) un compte pressé peut redescendre à cet instant : où il en était, non depuis quand ; forme d'avant : « tu pressais le cœur d'Azur depuis 4 s »
  if (courait(azur, f)) return `Au temps écoulé, ${f.siege ? 'Azur n\'avait plus de flocon depuis' : 'le compte de son cœur était à'} ${secondes(f.compte)} : il en faut ${azur.pas}.`;
  if (azur.serie > 0) return tropPeu(azur);
  return f.n > 0 ? `Azur mangeait encore sur ${flocons(f.n)}${depuisQuand(f.depuis, f.fin)}.` : `Au temps écoulé, Azur venait de perdre son dernier flocon : elle doit en manquer ${secondes(azur.pas)} de suite.`;
}
/**
 * (Décision 194 e) Ce qui a manqué à cette partie-là, et le geste qui la changeait, [cause, geste], par façon de la perdre, mesuré dans le jeu même (tools/sondes/gestes-194.mjs ; docs/v2/s1/lot-t2b-3b.md) : un compte qui
 * courait encore, plus tôt ; un trait qui l'affame, s'il y en a un ; sinon son dernier flocon, gagné à 3:00 ou plus tard ; sinon son cœur, s'il est posé dessus ; sinon la voir. Jamais « un seul trait ne suffit pas » :
 * l'écran ne le voit pas toujours, et trois fois sur trois il y en avait un.
 */
function manqueContact(azur, f) {
  const presser = 'presser son cœur assez longtemps.', plus = azur.serie > 0 ? `${secondes(azur.pas - azur.serie)} de plus.` : presser, SON_COEUR = 'pose un Appel sur son cœur, et presse-le jusqu\'à ce qu\'elle soit à ta merci.', VERS_ELLE = 'pose un Appel vers elle, puis coupe ce qui la nourrit.';
  if (courait(azur, f)) { if (!f.siege && !f.melee) return [plus, 'presse son cœur plus tôt.']; if (f.compte >= ASSEZ) return [plus, 'fais la même chose plus tôt.']; }
  if (f.trait) return ['une coupe. Un seul trait l\'affamait à la fin.', 'tranche à la Lame le bras qui la nourrit.'];
  if (f.dernier >= A_PORTEE && !f.encore) {
    // (T3-3) tous ceux qui la nourrissaient : sans le dernier seul, elle mangeait encore aux autres
    const siens = `lui prendre ${f.n === 1 ? 'son dernier flocon' : `ses ${f.n} flocons`}.`; if (f.tenu < 0) return [siens, 'pose un Appel sur les flocons avant qu\'elle les prenne.'];
    return [`${siens} Tu ${f.n === 1 ? 'le tenais encore' : 'tenais encore le dernier'} ${datee(f.fin) ? `quand il restait ${reste(f.tenu, f.fin)}` : `à ${duree(f.tenu + 1)}`}.`, 'dès que tu perds un flocon, repose un Appel dessus.'];
  }
  if (f.dessus) return [`${presser} Il était posé sur un flocon.`, SON_COEUR];
  if (!f.vu) return ['tu ne voyais pas son cœur.', VERS_ELLE];
  return f.ombre && f.n > 0 ? ['tu ne voyais pas tout autour d\'elle.', VERS_ELLE] : [plus, SON_COEUR];
}

const CHOIX_FAIT = gele({ epargnee: 'tu l\'as épargnée.', devoree: 'tu l\'as dévorée.' });
// Azur a-t-elle été vue à la merci du joueur, le compte mené au bout, et un choix fait ?
const aMerci = (choix, azur) => azur !== null && azur.pas > 0 && azur.serie >= azur.pas && CHOIX_FAIT[choix] !== undefined;
/**
 * (Décision 160 j) La victoire à Premier contact dit la voie de la merci (le suivi d'Azur), puis le choix : « Azur est restée 6 s sans
 * flocon : à ta merci, tu l'as épargnée. » ; null sans suivi, sans compte mené au bout ou sans choix (la ligne de CHOIX_AZUR). (Décision 260 d) Pressé, ta Morsure se dit si elle l'a mené ; et un cœur qui s'est rendu avant
 * les six pas (traiter.js, seRend) a cédé : « 6 s » y serait faux.
 */
function voieContact(choix, azur) {
  if (!aMerci(choix, azur)) return null;
  const merci = azur.compte?.merci ?? 0, mord = (merci & CJ_MORD) !== 0; if ((merci & CJ_CEDE) !== 0) return `Le cœur d'Azur a cédé à ${mord ? 'la pression de ta Morsure' : 'ta pression'} : à ta merci, ${CHOIX_FAIT[choix]}`;
  return `${azur.siege || azur.melee ? `Azur est restée ${secondes(azur.pas)} sans flocon${azur.melee ? ' ou le cœur pressé' : ''}` : `Tu as pressé le cœur d'Azur ${secondes(azur.pas)}${mord ? ' avec ta Morsure' : ''}`} : à ta merci, ${CHOIX_FAIT[choix]}`;
}

/**
 * (Décision 163 j ; 194 d) Ce qui a compté à Premier contact, d'après le suivi `compte` (ce-qui-a-compte.js) : la coupe ou la Morsure qui a pris au cœur
 * d'Azur ses derniers S, avec son heure (comptée comme la durée de la carte) ; sans elle, les flocons tenus qu'elle
 * visait ; sans eux, les flocons que tu tenais à la fin de sa faim (décision 165 b, cahier § 0.47 : la carte se taisait 25 fois sur 40 ; au passé, 170 c ; et non plus ceux
 * qu'elle tenait, 194 point 4 : l'écran ne voit pas ses cellules dans l'ombre), jamais une
 * cause que la partie n'a pas eue. Une seule ligne, toujours : le quatrième joueur neuf a cru que ses quatre coupes avaient compté, une seule l'avait fait. Elle n'est dite que
 * de la « Victoire par la faim » (lignesFin) : son cœur pressé 6 s, une coupe d'avant n'y est pour rien (contre-163b.md, D2).
 */
export function ligneCompte(compte) {
  if (compte.baisse > 0) return `Ce qui a compté : ta ${compte.parMorsure ? 'Morsure' : compte.parParade ? 'parade' : 'coupe'}${quandIl(compte.quand, compte.fin)} (− ${Math.round(compte.baisse)} S pour Azur).`;
  const n = compter(compte.vises);
  if (n > 0) return `Ce qui a compté : tu tenais ${flocons(n)} qu'elle visait.`;
  if (compte.tiens <= compte.siens) return 'Ce qui a compté : Azur n\'a plus trouvé de quoi manger.';
  return `Ce qui a compté : tu tenais ${flocons(compte.tiens)}, et Azur ne mangeait plus sur aucun.`;
}
const flocons = n => (n === 1 ? 'un flocon' : `${n} flocons`);
/**
 * (Décision 172 d, 194 d) Ce que tes coupes ont tué chez Azur, combien lui ont ôté de quoi manger, et la plus forte, d'après le même suivi ; de la Morsure, seulement
 * qu'elle a pris plus que toute coupe, et SEUIL_DIT S au moins (195 b ; forme d'avant : dès 1 S) ; en dessous, la carte ne dit que celle qui a pris ses derniers S. Gagnée ou perdue ; null sans rien à en dire. `nommee` : la carte nomme déjà le coup qui a pris ses derniers S (ligneCompte),
 * qui ne se redit pas. (Décision 260 d) Puis ce que ta Morsure a tué, et tes parades, qui ne se comptent pas parmi tes coupes : deux joueurs neufs ont lu un compte faux. Un fait, jamais « ce qui a compté » : la plus forte n'est pas toujours celle sans qui la partie ne se gagnait pas.
 */
export function ligneCoupes(compte, nommee = false) {
  const { coupes: n, tuees, utiles: u } = compte, une = n === 1, dernier = nommee && compte.baisse > 0;
  const forte = compte.forte > 0 && !(dernier && compte.quand === compte.forteQuand), laCoupe = forte && !compte.forteMorsure && !compte.forteParade;
  const cellules = q => (q === 1 ? '1 cellule' : `${q} cellules`), M = compte.mordues ?? 0, mordu = `Ta Morsure a tué ${cellules(M)}${n > 0 ? '' : ' d\'Azur'}`, P = compte.parades ?? 0, pris = `(− ${Math.round(compte.forte)} S)`, heure = quandIl(compte.forteQuand, compte.fin, true), aL = t => (datee(compte.fin) ? `quand il restait ${reste(t, compte.fin)}` : `à ${duree(t + 1)}`), ici = aL(compte.forteQuand), OTE = 'ôté de quoi manger', ote = `lui a ${OTE}`, l = [];
  if (n < 0 && laCoupe) l.push(`Ta coupe${heure} ${ote} ${pris}.`);   // (une sauvegarde d'avant 194 d : le nombre de tes coupes n'est pas connu)
  if (n > 0) {
    const tue = `${tuees === 0 ? 'n\'' : ''}${une ? 'a' : 'ont'} tué ${tuees === 0 ? 'aucune cellule' : cellules(tuees)} d'Azur`;
    const tes = une ? `Ta coupe${laCoupe && u > 0 ? heure : ''} ${tue}` : `Tes ${n} coupes ${tue}`;
    if (u === 0) l.push(tuees === 0 ? `${tes}.` : `${tes}, sans rien lui ôter à manger.`);
    else if (une) l.push(dernier && !compte.parMorsure ? `${tes}.` : `${tes} et ${ote}${laCoupe ? ` ${pris}` : ''}.`);
    else if (u === 1) l.push(`${tes}. Une seule ${ote}${laCoupe ? `, ${ici} ${pris}` : ''}.`);
    else l.push(`${tes}. ${u === n ? 'Toutes' : u} lui ont ôté de quoi manger${laCoupe ? `, la plus forte ${ici} ${pris}` : ''}.`);
  }
  const dejaDit = l.length; if (forte && compte.forteMorsure) {
    if (compte.forte >= SEUIL_DIT) l.push(M > 0 ? `${mordu} et, ${ici}, lui a ${u > 0 ? 'aussi ' : ''}${OTE} ${pris}.` : `Ta Morsure${heure} ${u > 0 ? 'aussi' : ote} ${pris}.`);
    else if (!nommee && compte.baisse > 0 && compte.parMorsure) l.push(M > 0 ? `${mordu} et, ${aL(compte.quand)}, lui a ${u > 0 ? 'aussi ' : ''}${OTE} (− ${Math.round(compte.baisse)} S).` : `Ta Morsure${quandIl(compte.quand, compte.fin, true)} ${u > 0 ? 'aussi' : ote} (− ${Math.round(compte.baisse)} S).`);
  }
  if (M > 0 && l.length === dejaDit) l.push(`${mordu}.`);
  if (P > 0) l.push(`Tu as ${l.length > 0 ? 'aussi ' : ''}paré ${P === 1 ? 'une coupe' : `${P} coupes`} d'Azur${compte.paradesUtiles > 0 ? `, et lui as ${OTE}${forte && compte.forteParade ? `, ${ici} ${pris}` : ''}` : ''}.`);
  return l.length === 0 ? null : l.join(' ');
}

/**
 * (T2b-11, le huitième joueur neuf, nº 9) Le Détour : une ligne par coupe du scalpel dont il y a quelque chose à dire, d'après le suivi `compte` (compte-detour.js) : ton passage qui la contourne, l'autre
 * chemin qui a tenu, ou ce qui s'est détaché, le second chemin déjà rompu, et qui l'a recousu. Forme d'avant : « Le flocon riche est resté relié » seulement, la même carte pour toutes les parties.
 */
export function lignesDetour(compte) {
  const heure = t => duree(t + 1);
  return compte.coupes.map(c => {
    const tete = `À ${heure(c.t)}, le scalpel a`, une = c.n === 1;
    if (c.genre === 'second') return `${tete} coupé un de tes deux chemins : l'autre a tenu.`;
    if (c.genre === 'contourne') return `${tete} coupé ton bras : ton passage de ${heure(c.pose)} l'a contourné${c.entier ? ', et rien ne s\'est détaché' : ''}.`;
    const part = `${tete} détaché ${une ? '1 cellule' : `${c.n} cellules`}${c.flocon ? ', et le flocon riche avec' : ''}${c.rompu >= 0 ? ` : le second chemin qui ${une ? 'la' : 'les'} tenait s'était rompu à ${heure(c.rompu)}` : ''}.`;
    if (c.recousue < 0) return part;
    const qui = PAR[c.par] ?? null, toutes = c.reste >= c.n, restes = c.reste === 1 ? 'celle qui restait' : `les ${c.reste} qui restaient`;
    const fin = qui === null ? (toutes ? (une ? 'elle s\'est recousue' : 'elles se sont recousues') : `${restes} ${c.reste === 1 ? 's\'est recousue' : 'se sont recousues'}`) : toutes ? `${qui} ${une ? 'l\'a recousue' : 'les a recousues'}` : `${qui} a recousu ${restes}`;
    return `${part} À ${heure(c.recousue)}, ${fin}.`;
  });
}
/** (T2b-11) La victoire du Détour quand une coupe a détaché le flocon riche : « resté relié » serait faux, sa ligne le dit ; gagnée, il l'a été de nouveau avant la fin de la fenêtre. */
export const DETOUR_REPRIS = 'Détaché par le scalpel, le flocon riche a été relié de nouveau à temps.';
/** (T2b-12, décision 226 c) La même quand aucune coupe ne l'a détaché, mais qu'il a été délié depuis la première, ou relié après elle seulement. */
export const DETOUR_RELIE = 'Le flocon riche a été relié à temps.';
/** (T2b-12, décision 226 c) Et quand il ne l'est plus à la fin : une évaluation tenue après la dernière coupe suffit à gagner (décision 87 b). */
export const DETOUR_PERDU = 'Le flocon riche a tenu après le dernier prélèvement, puis il s\'est détaché.';
const victoireDetour = d => (d === null ? null : d.perdu === true ? DETOUR_PERDU : d.coupes.some(c => c.flocon) ? DETOUR_REPRIS : d.lache === true ? DETOUR_RELIE : null);
const PAR = gele({ poussee: 'ta Poussée', relier: 'ton passage', appel: 'ton Appel' });

/**
 * (Décision 245 b, lot T3-3) Le Dédale, d'après le suivi `compte` (compte-dedale.js) : l'avance ou les pas qui manquaient, puis ce qui a compté, l'allure de ton cœur, avec ce qui l'a changée ; perdue, ce qui lui
 * a coûté le plus de temps, et le geste qui le lui rendait. Forme d'avant : « Ton cœur de départ est sorti. », la même pour toutes les parties, et « Pour gagner : mène ton cœur de départ hors du dernier cercle de murs. »
 */
const RALENTI = gele({ [ALLURES.bras]: 'ton bras prenait le sucre', [ALLURES.vide]: 'ton Trésor était presque vide', [ALLURES.tenir]: 'Tenir prenait le sucre', [ALLURES.attend]: 'il attendait ton corps', [ALLURES.coupe]: 'il était coupé de ton corps', [ALLURES.loin]: 'il était coupé de ton corps' });
/** « 1 pas toutes les 6 s », « 1 pas par seconde », d'après ses pas par pouls. */
export function allureDite(parPouls) { const s = Math.round(6 / parPouls); return s <= 1 ? '1 pas par seconde' : `1 pas toutes les ${secondes(s)}`; }
/** Une ligne de la carte se coupe où elle veut, sauf entre un nombre et son mot, avant un deux-points, ou dans le nom d'un bouton. */
const sansCoupe = t => t.replace(/(\d) (s|pas)\b/g, '$1\u00a0$2').replaceAll(' :', '\u00a0:').replaceAll('Garde Forte', 'Garde\u00a0Forte');
export const lignesDedale = (cause, suivi) => dedaleEnMots(cause, suivi).map(sansCoupe);
function dedaleEnMots(cause, suivi) {
  const c = suivi.compte, gagne = cause === 'objectif', il = t => `quand il restait ${reste(t, c.fin)}`;
  if (gagne) {
    const d = deuxAllures(suivi), tete = `Ton cœur est sorti avec ${reste(c.tic, c.fin)} d'avance.`; if (d === null || !datee(c.fin)) return [datee(c.fin) ? tete : ligneIssue('dedale', 'objectif')];
    if (d.a < 0) return [tete, `Ce qui a compté : l'allure de ton cœur, ${allureDite(d.avant)} du départ à la sortie.`];
    const puis = d.par === 'garde' ? `Puis ${allureDite(d.apres)} : tu as choisi [Garde Forte] ${il(d.quand)}.` : d.par === 'bras' ? `Puis ${allureDite(d.apres)} : ton bras est arrivé ${il(d.quand)}.` : `Puis, ${il(d.quand)}, ${allureDite(d.apres)}.`;
    return [tete, "Ce qui a compté : l'allure de ton cœur.", `D'abord ${d.avant < ARRET ? 'presque à l\'arrêt' : allureDite(d.avant)}${RALENTI[d.cause] ? ` : ${RALENTI[d.cause]}` : ''}.`, puis];
  }
  if (cause === 'finDatee' || cause === 'objectifManque') {
    const m = cequiManque(c), pas = c.reste > 0 ? ` : il lui restait ${c.reste} pas` : '', lent = q => ["Ce qui a manqué : l'allure de ton cœur.", `${c.pasLents > 0 ? allureDite(POULS * c.pasLents / c.lent) : 'Presque aucun pas'} pendant ${duree(c.lent)} : ${RALENTI[q]}.`];
    const quoi = { jamais: 'un ordre. Tu ne l\'as pas envoyé, et il ne part jamais seul.', tard: `du temps. Tu l'as envoyé ${il(c.ordre)}.`, sans: `des ordres. Ton cœur est resté ${duree(c.sans)} sans but.`, attend: `ton bras. Ton cœur l'a attendu ${duree(c.attend)}.`, coupe: `ton corps. Ton cœur en est resté coupé ${duree(c.coupe)}.` }[m];
    return [`Ton cœur n'est pas sorti à temps${pas}.`, ...(m === 'bras' || m === 'vide' || m === 'tenir' ? lent(ALLURES[m]) : [`Ce qui a manqué : ${quoi}`]), `Pour gagner : ${GESTES_DEDALE[m]}`];
  }
  const q = cequiTue(c), tue = { faim: () => `du sucre. Aucun flocon ne nourrissait ton corps depuis ${duree(c.tic - c.faimDe)}.`, coupe: () => `ton corps. Ton cœur en était coupé depuis ${duree(c.tic - c.coupeDe)}.` }[q];
  return [PREMIER_MORT, ...(tue === undefined ? [] : [`Ce qui a manqué : ${tue()}`]), `Pour gagner : ${GESTES_DEDALE[q === 'coupe' ? 'coupe' : 'mort']}`];
}
const POULS = 60, ARRET = 0.5, PREMIER_MORT = 'Ton premier cœur est mort.', LENT = 'choisis [Garde Forte] quand ton cœur est lent.';   // ARRET : sous un pas toutes les douze secondes, il n'a pas d'allure
/** Le geste qui rendait ce temps, par ce qui a manqué (cequiManque) ; mesuré : tools/sondes/fin-t33.mjs. */
export const GESTES_DEDALE = gele({
  jamais: 'touche ton cœur, puis [Déplacer le cœur], et montre-lui la sortie.', tard: 'envoie ton cœur vers la sortie dès le début. Il attend ton bras tout seul.', sans: 'envoie ton cœur jusqu\'à la sortie, d\'un seul ordre.',
  attend: 'mène une Route jusqu\'à la sortie dès le début. Ton cœur la suit.', coupe: 'touche l\'autre part de ton corps pour la recoudre. Ton cœur repart tout seul.', bras: LENT, vide: LENT, tenir: 'touche une épingle Tenir, puis [Lever], quand ton cœur est lent.',
  mort: 'mène une Route jusqu\'à la sortie dès le début. Elle trouve d\'autres flocons en chemin.',
});

/** Ce qui a donné la victoire, ou null. */
export const victoireLieu = (lieu, choix = null, azur = null) => (lieu === 'contact' && (voieContact(choix, azur) ?? CHOIX_AZUR[choix])) || (VICTOIRES[lieu] ?? ligneIssue(lieu, 'objectif'));

/**
 * Les lignes de fin d'un lieu sous l'en-tête de sa carte : la victoire (`cause` 'objectif') dit ce qui l'a donnée ; une
 * défaite, sa cause puis « Pour gagner : … » (à Premier contact, ceux de cette partie : phraseContact). Un lieu inconnu de ces tables garde, au plus, sa ligne de l'acte II.
 * `azur` : ce que le suivi d'Azur a retenu (creerSuiviAzur, vue-ecran.js), à Premier contact (causeContact, voieContact, ligneCompte) ; `fin` : où elle en était au temps
 * écoulé (releverFin, fin-azur.js) ; à La lampe, { tenu } (finLampe). (T2b-11) `detour` : au Détour, ce que le suivi des coupes a retenu (lignesDetour) ; (T3-3) `dedale` : le suivi de ton cœur (creerCompteDedale).
 */
export const lignesFin = (...a) => phrasesFin(...a).map(sansMarque);
/** (T3-3, décision 250 b) Les mêmes, avec la marque que lit blocsFin. */
export function phrasesFin(lieu, cause, choix = null, azur = null, fin = null, detour = null, dedale = null) {
  if (lieu === 'dedale' && dedale !== null && dedale.compte.tic >= 0) return lignesDedale(cause, dedale);   // (T3-3)
  if (!POUR_GAGNER[lieu]) { const l = ligneIssue(lieu, cause); return l === null ? [] : [l]; }
  const coupes = lieu === 'detour' && detour !== null ? lignesDetour(detour) : [];
  if (cause === 'objectif') {
    const parLaFaim = lieu === 'contact' && azur !== null && azur.siege && (azur.compte.merci & CJ_CEDE) === 0 && (aMerci(choix, azur) || (choix === 'coeurMort' && azur.serie >= azur.pas));
    return [(lieu === 'detour' ? victoireDetour(detour) : null) ?? victoireLieu(lieu, choix, azur), parLaFaim ? ligneCompte(azur.compte) : null, lieu === 'contact' && azur !== null ? ligneCoupes(azur.compte, parLaFaim) : null, ...coupes].filter(l => l);
  }
  const dite = lieu === 'contact' ? phraseContact(cause, azur, fin) : null, raison = dite === null && lieu === 'lampe' && cause === 'finDatee' && fin !== null ? finLampe(fin.tenu) : raisonFin(lieu, cause);
  // (T3-6, 267 b) `fin`, à La moisson : ce qui manquait à 0:00 (fin-stock.js)
  const lignes = [...(dite ?? [(lieu === 'carmin' && fin !== null && JUGEES.has(cause) ? causeFin(fin, SEUIL_COLONIE) : '') || raison]), ...coupes]; if (!lignes.some(l => l?.startsWith(GAGNER))) lignes.push(pourGagner(lieu));
  const c = lieu === 'contact' && azur !== null ? ligneCoupes(azur.compte) : null; if (c !== null) lignes.push(FAIT + c);   // (T3-3) un fait, sous le geste ; forme d'avant : au-dessus de lui, blanc comme la cause
  return lignes.filter(l => l);
}

/** Une ligne de phrasesFin, sans sa marque. */
export const sansMarque = l => l.replace(FAIT, '');
/**
 * (T3-3, décision 250 b) Les phrases d'une carte de fin dans l'ordre où elles se lisent, [{ genre, texte }] : la 'premiere' (combien), les autres 'cause', le 'geste' (« Pour gagner : … »), puis les faits de plus, 'suite'.
 * Forme d'avant : toutes pareilles, dans l'ordre où elles venaient ; la cause se perdait au milieu de sept lignes.
 */
export function blocsFin(phrases) {
  const faits = phrases.filter(p => p.startsWith(FAIT)), gestes = phrases.filter(p => p.startsWith(GAGNER)), causes = phrases.filter(p => !faits.includes(p) && !gestes.includes(p));
  return [...causes.map((texte, k) => ({ genre: k === 0 ? 'premiere' : 'cause', texte })), ...gestes.map(texte => ({ genre: 'geste', texte })), ...faits.map(p => ({ genre: 'suite', texte: sansMarque(p) }))];
}
/** (Décision 250 b, 4) Le plus grand nombre de cellules de la partie. Forme d'avant : « Pic de cellules : 214 ». */
export const cellulesAuPlus = n => `${n} cellule${n > 1 ? 's' : ''} au plus`;
/** (Décision 250 c) Le mot qui plie les axes et le Profil d'une carte gagnée. */
export const TON_PROFIL = 'Ton profil';

/** (T3-6, 267 b) Les fins que l'objectif de stock a jugées : la carte y dit ce qui manquait à cet instant ; le P du dernier pouls, d'un autre nombre, ne s'y écrit plus. */
export const JUGEES = new Set(['objectif', 'stockInsuffisant', 'colonieSousSeuil']);
/** (Sprint S1, lot S1-1d, S1-06) Le P stocké au dernier pouls (champ 49), sur ce qu'il fallait : l'écran le montrait au bandeau. */
export const ligneStockFin = p => `P stocké ${Math.floor(p)} sur ${STOCK_CARMIN} à la fin.`;
