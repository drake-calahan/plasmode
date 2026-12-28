// PLASMODE v2 — les textes du ressenti (sprint S1, lot S1-1d ; docs/v2/s1/SPEC.md § 3.2 à § 3.4 ; décisions 152 et 153 d, e).
// Chaque texte dit ce qui s'est passé, pourquoi, et comment réparer (audit A2 ; design:ux-copy), sans mot du code
// (critère S1-07). Données et fonctions pures ; aucun accès au navigateur. Voix : l'instinct (tu).
import { RAISONS, COMMANDES, GENRES_INTENTION, TYPES_EPINGLE, TYPE_MORSURE, PRIX_CELLULE, POUSSEE_CELLULES, POUSSEE_CELLULES_MIN } from '../lecteur-trame.js';
import { motParade } from './parades.js';
import { TEXTES_REFUS, annonceRefus } from './acte2.js';
import { duree } from './eveil.js';
import { bouton, nomSouche, deSouche, gesteDe, CRAN_EN_COURS, ilEnFaut } from './acte1.js';
import { texteJalon, ENVOYER, bulleRivale, texteRelierRefuse, texteCoutureRefusee, appelsMordent } from './ordres.js';
import { insecable as I } from './typographie.js';

const gele = o => {
  if (o && typeof o === 'object' && !Object.isFrozen(o)) { Object.freeze(o); for (const v of Object.values(o)) gele(v); }
  return o;
};

/** Combien de temps (ms) reste écrit ce qu'un geste raté dit. */
export const DUREE_MESSAGE = 3000;
/** (§ 3.2, règles de geste) Ce que dit un geste qui ne donne rien, par sa clé (controle.js, etat().message). */
export const MESSAGES_GESTE = gele({
  depart: 'Pars de ton corps pour appeler.',
  mur: 'Un mur : aucun bras n\'y passe.',   // (décision 241 d) la même phrase sous la souris ; forme d'avant : « Un mur : aucun chemin par là. »
  dehors: 'Hors du lieu : relâche sur le sol.',
  coeurFixe: 'Ton cœur est fixe dans ce lieu.',   // (décision 190 h)
  corps: 'C\'est ton corps : glisse d\'ici vers le sol ou un flocon pour appeler.',
  // (décision 155 b) ce qu'un état ouvert a pris d'un ordre : le toucher l'a fermé, il reste à refaire
  feuilleFermee: 'Feuille fermée : touche de nouveau pour appeler.',
  questionFermee: 'Ordre annulé : aucune épingle n\'a été remplacée.',
  apercuFerme: 'Aperçu fermé, rien n\'est fait : touche de nouveau pour appeler.',
  lameRangee: 'Lame rangée : touche de nouveau pour appeler.',
  // (260 a, 3) la même chose, là où le toucher d'après n'appellerait rien : Azur, ton corps, l'épingle dont la feuille se ferme. Forme d'avant : rien, et un ordre semblait perdu
  feuilleFermeeIci: 'Feuille fermée : touche de nouveau.',
  apercuFermeIci: 'Aperçu fermé, rien n\'est fait : touche de nouveau.',
  lameRangeeIci: 'Lame rangée : touche de nouveau.',
  piocheDabord: 'Choisis d\'abord une carte.',
  questionDabord: 'Choisis d\'abord l\'épingle à remplacer.',
  lecture: 'Doigt posé longtemps : tu lisais. Glisse sans attendre pour appeler.',
  ouverture: 'Un instant : le lieu s\'ouvre.',
  sansEpingle: 'Aucune épingle choisie : mets la souris dessus. Tab va aussi de l\'une à l\'autre.',
  // une Morsure sans Appel libre et sans épingle à lever : tous les jetons sont verrouillés
  // (décision 157 h) l'Appel donné juste après [Lever] : il attend le jeton qui revient
  appelDu: 'Appel noté : il part dès qu\'un Appel se libère, en 6 s au plus.',
  appelAbandonne: 'Appel annulé : aucun ne s\'est libéré à temps. Rappelle.',
  // (T2b-26, 271 c) tous les Appels en train de partir : rien à remplacer. Forme d'avant : la phrase de la Morsure, pour un Appel aussi
  sansJeton: 'Aucun Appel libre : attends qu\'un Appel se libère.',
  sansMorsure: 'Aucun Appel libre : attends qu\'un Appel se libère, puis mords.',
  // l'épingle choisie est levée pour une Morsure ; son jeton est verrouillé un pouls
  morsureDue: 'Épingle levée : l\'aperçu de la Morsure s\'ouvre dès que son Appel se libère, en 6 s au plus.',
  // (contre-s1-1d.md, m4 ; contre-s1-1d-b.md, n1) autre chose s'est ouvert avant que le jeton se libère, par le joueur ou par le jeu
  morsureQuittee: 'Morsure annulée : autre chose s\'est ouvert. Touche la rivale pour recommencer.',
  // la cible de cette Morsure n'est plus là quand le jeton se libère
  cibleMorsure: 'Morsure annulée : la cible n\'est plus là. Choisis-en une autre.',
  // (décision 211-4) [Remplacer] garde l'ordre de l'épingle : la Morsure qui change de place, la place qui ne la porte pas, l'ordre à plusieurs points qui se rearme
  morsureDeplacee: 'Ta Morsure change de place : elle repart là dès que son Appel se libère, en 6 s au plus.',
  mordreRien: 'Rien à mordre ici : touche une rivale. Ta Morsure reste où elle est.',
  dejaMordue: 'Ta Morsure est déjà ici : touche un autre endroit de la rivale.',
  routeRemplacee: I(`Touche les jalons de ta Route, puis ${ENVOYER} : l'ancienne reste jusque-là.`),
  relierRemplace: I('Touche tes deux bras : l\'ancien passage reste jusque-là.'),
  // le mot « Azur » touché avant qu'elle soit vue
  azurCachee: 'Azur est par là, pas encore vue : pousse vers elle pour la voir.',
  // (décision 161 g) la question se referme seule : un jeton s'est libéré avant la réponse
  ordreServi: I('Un Appel s\'est libéré : le tien est parti.'),
  morsureServie: I('Un Appel s\'est libéré : confirme ta Morsure.'),
  // (décision 161 b, c) un ordre armé dont la cible ne convient pas reste armé, et dit quoi viser ; la Route rangée le dit
  tenirCible: I('Tenir vise ton corps ou un flocon que tu tiens : touche l\'un d\'eux.'),
  dejaTenu: I('Déjà tenu : vise un autre bras ou un autre flocon.'),
  dabordCible: I('D\'abord vise une épingle ou une cible : touche l\'une d\'elles.'),
  // (contre-s1-2c1.md, D1) « d'abord » donné à l'épingle qui l'a déjà le lui ôte (docs/v2/s1/SPEC.md § 2.2) : l'écran le dit
  dabordOte: I('Cette épingle ne passe plus d\'abord.'),
  routeRangee: I('Route annulée : rien n\'est parti.'),
  // (décision 164 h) l'ordre dont la question était recouverte cède sa place au nouveau
  questionRemplacee: I('Ordre précédent annulé : celui-ci prend sa place.'),
  routeCourte: I('Une Route a 2 jalons au moins : touche le sol pour le jalon 2.'),
  routeComplete: I(`Route complète, 4 jalons au plus : touche ${ENVOYER}.`),
  routeGardee: I(`Aucune épingle remplacée : ta Route attend, touche ${ENVOYER}.`),
  // (S1-2c3 ; décisions 158 d, 161 b, g) Relier et Cœur : ce qu'ils visent, le premier bras rangé, gardé, perdu
  relierCorps: I('Relier vise ton corps : touche un de tes bras.'),
  relierRange: I('Relier annulé : rien n\'est parti.'),
  relierGarde: I('Aucune épingle remplacée : ton premier bras reste marqué, touche le second.'),
  relierPerdu: I('Ton premier bras n\'est plus là : touches-en un autre.'),
  // (décision 230 a : tout sol qu'un passage relie au corps se vise. Forme d'avant : « Trop loin : ton cœur n'atteint que les cellules éclairées. Touche l'une d'elles. »)
  coeurCorps: I('Ton cœur ne peut pas aller là : aucun passage n\'y mène.'),
  // (décision 161 e) Entrée sans rien de visé
  croixDabord: I('Rien n\'est visé. C pose la croix, les flèches la mènent.'),
});
/** (161 g ; D1) Ces réponses annoncent un ordre servi, pas un refus, ou (260 e) disent comment choisir : l'écran leur donne la couleur d'un état (154 c). */
export const NOUVELLES = Object.freeze(['ordreServi', 'morsureServie', 'dabordOte', 'acteDu', 'loupe']);
// (Décision 254 b 4) l'acte confirmé à l'arrêt, `type` : il est pris, et part quand le temps repart. Forme d'avant : rien
const DES_QUE = 'dès que le temps avance.', ACTES_DUS = gele({ deplacerCoeur: I(`Ton cœur part ${DES_QUE}`), arreter: I(`Ton cœur s'arrête ${DES_QUE}`), pousser: I(`Ta Poussée part ${DES_QUE}`), couper: I(`Ta Lame coupe ${DES_QUE}`), mordre: I(`Ta Morsure part ${DES_QUE}`), rendre: I(`Ton bras se rétracte ${DES_QUE}`), hater: I(`Ton Trésor paie ${DES_QUE}`), autre: I(`Ordre pris : il part ${DES_QUE}`) });
/** Le texte d'un message `{ cle }` du contrôle (un jalon refusé : `{ cle: 'jalon', rang, cause }` ; 166 b, un ordre armé donné
 * sur une rivale : `{ cle: 'rivale', ordre, souche }` ; 158 d, un Relier : `{ cle: 'relier', cause, cellules }`) ; null sans message. */
export const texteGeste = message => (!message ? null : message.cle === 'jalon' ? texteJalon(message.rang, message.cause) : message.cle === 'rivale' ? `${bulleRivale(message.ordre, message.souche)}.`
  : message.cle === 'acteDu' ? ACTES_DUS[message.type] ?? ACTES_DUS.autre : message.cle === 'lu' ? message.texte
  : message.cle === 'morsureRestee' ? `${DEFAUTS_QUESTION[message.defaut].replace(/\.?$/, '.')} Ta Morsure reste où elle est.`
  : message.cle === 'relier' ? `${texteRelierRefuse(message.cause, message.cellules)}.`
    : message.cle === 'mordent' ? `${appelsMordent(message.n)}.`   // (249 b)
    : message.cle === 'loupe' ? `Loupe : touche le sol pour appeler, ou ${message.souche > 0 ? nomSouche(message.souche) : 'l\'épingle'}.`   // (260 e)
    : message.cle === 'couture' ? texteCoutureRefusee(message.cause, message.cellules, message.part) : MESSAGES_GESTE[message.cle] ?? null);

// ---------------------------------------------------------------- les refus nommés (§ 2.15, § 3.4 ; 151 g, 153 d)

const C = COMMANDES, R = RAISONS;
/**
 * (Décision 163 b, e) Les refus que l'écran dit sans que la logique les connaisse : un ordre qui ne changerait rien. `seul` : [D'abord]
 * sur le seul Appel posé ; `couvert` + la souche de la rivale (2 à 4) : [Appel au flocon] sans une cellule libre. (Décision 172 c) `pasPrise` + les
 * secondes (1 à 6) : une coupe le long du bras qu'une Morsure posée n'a pas encore tracé (offre.js, pasEncorePrise).
 * (224 a) `courte` : la part du trait qui est à portée ne touche rien de la rivale ; la règle la prend et ne coupe rien.
 * (165) `plein` : la Poussée vers un passage ouvert dont aucune cellule ne repousse ; la règle la prend et ne pousse rien.
 */
export const REFUS_ECRAN = gele({ seul: 100, couvert: 110, plein: 130, pasPrise: 120, pareeJeton: 140, pareeLoin: 141, pareeCoeur: 142, courte: 150 });
/** Le refus `raison` est-il celui d'une Morsure qui n'a pas encore pris ? */
export const morsurePasPrise = raison => raison > REFUS_ECRAN.pasPrise && raison <= REFUS_ECRAN.pasPrise + 6;
// (Décision 172 c) le bras d'une Morsure n'est un conseil que si l'une d'elles a pris
const TROP_LOIN = 'Trop loin pour couper : passe à 2 cellules de ton corps', TROP_LOIN_DU_CORPS = `${TROP_LOIN}.`;
// (contre-s1-1d.md, m1) le seuil est celui du lieu : 5 S à l'acte I, 1 S à Carmin et au Dédale (poussee.js, tresorMinPoussee)
// (182 a, lot T2b-1a) et de quoi payer trois cellules partout : 3 S au Dédale et à Carmin
const tresorBas = seuil => `Trésor trop bas : il faut ${Math.ceil(Math.max(seuil, POUSSEE_CELLULES_MIN * PRIX_CELLULE))} S dans ce cœur pour pousser.`;
// (décision 154 f) un Appel dont la cible est déjà couverte
const DEJA_LA = 'Ton corps y est déjà : vise un endroit qu\'il n\'a pas atteint.';
const PASSAGE_PLEIN = I('Ce passage est déjà ouvert et plein, rien n\'y pousserait.');   // (165 ; 186 f) la Poussée et [D'abord] sur un Relier
/** (Décision 215 d) Le refus que l'écran donne pour la réponse `raison` de la parade (parer.js) ; celui d'une Morsure qui n'a pas encore pris reste le sien. */
export const refusParade = raison => (raison === R.aucunJeton ? REFUS_ECRAN.pareeJeton : raison === R.coeur ? REFUS_ECRAN.pareeCoeur : raison === R.horsTerritoire ? REFUS_ECRAN.pareeLoin : raison);
/** (Décision 245 c) Un réglage refusé sous son verrou : ce qu'il en reste, là où l'écran le dit. */
export function verrouRestant(secondes) { return `Réglage verrouillé : encore ${secondes} s.`; }
/** (Décisions 215 d et 219 f) La ligne du bas à l'annonce d'une coupe : le geste (`raison` 0), ou ce qui l'empêche. */
export const ligneParade = (raison, souche) => { const t = motParade(raison).texte; return raison === 0 || raison === R.aucunJeton ? `${t}.` : `${gesteDe(GENRES_INTENTION.coupeEtrangere, souche)} : ${t[0].toLowerCase()}${t.slice(1)}.`; };
// par commande, puis par raison ; `*` : la raison pour toute commande
const REMEDES = {
  '*': {
    [R.aucunJeton]: 'Aucun Appel libre : lève une épingle, son Appel revient en 6 s.',
    [R.epingleInconnue]: 'Cette épingle n\'est plus là : choisis-en une autre.',
    [R.horsDePortee]: 'Trop loin : pose d\'abord un Appel plus près.',
    [R.notionFermee]: 'Pas encore dans ce lieu : ce geste s\'ouvre plus loin.',
  },
  // (158 c, 161) les refus d'un Appel qui porte un ordre, si la trame a changé depuis l'aperçu : Tenir (34) et la Route (33)
  [C.appeler]: { [R.invalide]: 'Rien à appeler ici : vise le sol ou un flocon que tu sens.', [R.dejaLa]: DEJA_LA,
    [R.ordreInvalide]: MESSAGES_GESTE.tenirCible, [R.jalonHorsDePortee]: I('Route refusée : un jalon est à plus de 60 cellules du précédent, ou dans un mur. Repose-la.') },
  [C.prioriser]: { [R.epingleInconnue]: 'Rien à mettre d\'abord : choisis l\'épingle d\'un Appel.', [REFUS_ECRAN.seul]: 'Un seul Appel : tout y va déjà.', [REFUS_ECRAN.plein]: PASSAGE_PLEIN },
  [C.remplacer]: { [R.invalide]: 'Rien à appeler ici : vise le sol ou un flocon que tu sens.', [R.dejaLa]: DEJA_LA, [R.ordreInvalide]: 'Ton corps n\'est pas encore à cette épingle : attends qu\'il y arrive.' },
  [C.pousser]: { [R.verrou]: 'Une Poussée est déjà en route : attends sa fin, 6 s au plus.', [R.tresorVide]: tresorBas(5), [R.invalide]: 'Rien à pousser : cette épingle n\'attire aucune veine.',
    [REFUS_ECRAN.plein]: PASSAGE_PLEIN },
  [C.mordre]: { [R.invalide]: 'Rien à mordre ici : vise une cellule de la rivale que tu vois.' },
  [C.regler]: { [R.verrou]: verrouRestant(30) },   // (245 c) forme d'avant : « attends la fin du verrou, écrite au panneau Pouls », qui n'en disait rien
  [C.couper]: { [R.coeur]: 'Coupe arrêtée au cœur : trace-la plus loin de lui.', [R.invalide]: 'Rien à couper ici : traverse une veine.', [R.horsTerritoire]: `${TROP_LOIN}, ou le long du bras d'une Morsure.`,
    [REFUS_ECRAN.courte]: 'Ta Lame s\'arrête au bord de la lumière, avant elle : approche ton corps.',
    // (215 d) toucher les ciseaux d'une coupe annoncée, quand ta Lame ne peut pas
    [REFUS_ECRAN.pareeJeton]: `${motParade(R.aucunJeton).texte}.`, [REFUS_ECRAN.pareeLoin]: `${motParade(R.horsTerritoire).texte} : elle ne va pas jusqu'à ces ciseaux.`, [REFUS_ECRAN.pareeCoeur]: `${motParade(R.coeur).texte} ici.` },
  [C.rendre]: { [R.coeur]: 'Ton cœur est dans cette forme : choisis-en une autre à rétracter.', [R.structureInconnue]: 'Cette forme n\'est plus là : choisis-en une autre.', [R.cibleInvalide]: 'Rien à rétracter ici : ce bras te sert, ou il se rétracte déjà.' },
  [C.traiter]: {
    [R.pasAMerci]: 'Plus à ta merci : son cœur s\'est dégagé. Entoure-le encore.',
    [R.dejaEpargnee]: 'Déjà épargnée : elle ne se dévore plus.',
    [R.cibleInvalide]: 'Trop tard : elle n\'est plus là.',
  },
  [C.exprimer]: { [R.expressionEnAttente]: 'Une carte attend déjà : elle vient au prochain pouls.', [R.tresorVide]: 'Trésor trop bas : laisse-le monter, puis exprime.' },
  [C.deplacerCoeur]: { [R.cibleInvalide]: MESSAGES_GESTE.coeurCorps },
  // (décision 266 d) le bouton dit déjà ce qu'il prend ; ceux-ci, si le Trésor est vide, ou si le compte a fini pendant qu'on pressait
  [C.hater]: { [R.tresorVide]: 'Trésor vide : il faut 1 S au moins pour hâter.', [R.invalide]: 'Rien à hâter : ce compte est déjà fini.', [R.horsDePortee]: 'Trop loin pour hâter : ton corps ne touche pas cette plaie.' },
  [C.retenue]: { [R.invalide]: 'Rien à régler ici : cette colonie n\'est plus là.' },
};
for (let s = 2; s <= 4; s++) REMEDES[C.appeler][REFUS_ECRAN.couvert + s] = `Flocon couvert par ${nomSouche(s)} : [Morsure] d'abord.`;   // (relecture du 27/12, 249 c) sa feuille est ouverte, le bouton y est ; forme d'avant : « mords-la d'abord »
for (let s = 1; s <= 6; s++) REMEDES[C.couper][REFUS_ECRAN.pasPrise + s] = I(`Ta Morsure n'a pas encore pris : ${s} s`);
gele(REMEDES);
/**
 * Le refus `raison` de la commande `commande` (codes du champ 17), en mots : la cause et le remède. Sans texte écrit pour ce
 * couple, celui de textes/acte2.js (« Refus : … »). `seuilPoussee` : le trésor S qu'il faut pour pousser dans ce lieu (page.js) ; `bras` : une de tes
 * Morsures a pris (offre.js, brasDeMorsure), son bras est un second endroit où couper ; `relier` : la cause d'un Relier refusé ({ cause, cellules },
 * champ 17, a3), que ses deux raisons ne portent pas seules (158 d) ; `quoi` : `{ detail, tic, souche }` d'une Poussée dont le chemin est bouché (182 b).
 */
export const texteRefus = (commande, raison, seuilPoussee = 5, bras = true, relier = null, quoi = null) => relier !== null ? `${texteRelierRefuse(relier.cause, relier.cellules)}.`
  : commande === C.pousser && CHEMIN_BOUCHE[raison] !== undefined ? texteChemin(raison, quoi)
  : commande === C.pousser && raison === R.tresorVide ? tresorBas(seuilPoussee)
    : commande === C.regler && raison === R.verrou && quoi?.detail > 0 ? verrouRestant(Math.max(1, Math.ceil((quoi.detail - quoi.tic) / 10)))
    : commande === C.couper && raison === R.horsTerritoire && !bras ? TROP_LOIN_DU_CORPS : REMEDES[commande]?.[raison] ?? REMEDES['*'][raison] ?? annonceRefus(raison);
/** (décision 160 b) Ce que la ligne d'une coupe refusée ajoute quand la Lame est armée, et seulement alors (contrôle, `lame`). */
export const LAME_ARMEE = 'La Lame reste armée.';
export const texteCoupeRefusee = (raison, armee, bras = true) => { const t = texteRefus(C.couper, raison, 5, bras); return armee ? `${t}${/[.!]$/.test(t) ? '' : '.'} ${LAME_ARMEE}` : t; };

/** (décision 157 i) La cause d'un bouton grisé, sous son nom : « Poussée : aucun Appel libre, lève une épingle, son Appel revient en 6 s. » */
export const causeBouton = (bouton, cause) => `${bouton} : ${cause[0].toLowerCase()}${cause.slice(1).replace(' : ', ', ')}`;

/**
 * (Décisions 163 e et 182 a) Ce que coûte une Poussée, avant l'aperçu qui dit son chemin : le prix d'une cellule, et combien le Trésor du cœur en paie, `n` ; quinze, la
 * règle n'en fait pas plus. Forme d'avant : « Poussée : coûte 15 S, tout le Trésor de ton cœur. », quand elle versait jusqu'à 40 S au cœur.
 */
export const coutPoussee = n => `Poussée : ${String(PRIX_CELLULE).replace('.', ',')} S la cellule, ${n < POUSSEE_CELLULES ? `ton Trésor en paie ${n}` : `${n} cellules au plus`}.`;
/** (Décision 182 c) Au bout du chemin que l'aperçu dessine : ses cellules et leur prix. */
export const bullePoussee = (n, s) => I(`${n} cellules, ${Math.round(s)} S`);

/** Tous les textes de geste et de refus (essai S1-07). */
export function tousLesTextesDeGeste() {
  const t = [...Object.values(MESSAGES_GESTE), ...Object.values(ACTES_DUS), coutPoussee(6), coutPoussee(15), bullePoussee(8, 6)];
  for (const g of Object.values(REMEDES)) t.push(...Object.values(g));
  t.push(texteCoupeRefusee(R.invalide, true), texteCoupeRefusee(R.horsTerritoire, true), texteCoupeRefusee(R.horsTerritoire, true, false), texteCoupeRefusee(REFUS_ECRAN.pasPrise + 5, true), texteCoupeRefusee(R.coeur, true), TROP_LOIN_DU_CORPS, lireReglage('Fort', 'plus de chemins, cher'), lireBouton('Lentille'));
  for (const r of Object.keys(TEXTES_REFUS)) if (Number(r) >= 21) t.push(annonceRefus(Number(r)));
  return [...new Set(t)];
}

// ---------------------------------------------------------------- ce que la toile et le carnet disent (§ 3.3, § 3.4)

const N = '−';
const USURE = 7;
/** Les causes d'une rupture, par leur code (CAUSES_RUPTURE, a3 de l'événement `rupture`) ; '' pour une cause inconnue. */
/** (251 c, 4) Ce que l'écran nommait « un reste » : des cellules d'une rivale, sombres, coupées de son cœur. */
export const BRAS_COUPE = 'un bras coupé';
export const MOTS_RUPTURE = Object.freeze(['', 'capillaire trop fin', 'ta coupe', 'une rivale t\'a coupé', 'scalpel', 'Morsure', 'ton cœur est mort', 'usé au contact']);
/**
 * L'étiquette au lieu d'une rupture. (décision 163 g) L'usure nomme la rivale touchée (`souche`), ou « d'une rivale » si l'écran n'en montre
 * plus aucune autour ; forme d'avant : « Rompu ici : Morsure » pour toute mort au contact. (Décision 172 c, point 5) `reste` : elle ne touchait là que des
 * cellules coupées de leur cœur.
 */
export const etiquetteRupture = (cause, souche = 0, reste = false) => (cause === USURE && reste ? `Rompu ici : usé par ${BRAS_COUPE} ${souche > 0 ? deSouche(nomSouche(souche)) : 'd\'une rivale'}` : MOTS_RUPTURE[cause] ? `Rompu ici : ${MOTS_RUPTURE[cause]}${cause === USURE ? ` ${souche > 0 ? deSouche(nomSouche(souche)) : 'd\'une rivale'}` : ''}` : 'Rompu ici');
/**
 * La même au carnet, avec ce que cela veut dire ; et, pour un capillaire trop fin (décision 155 h), quoi faire : la logique recoud la
 * part déliée quand une épingle y est posée (décision 155 f, intention.js). Forme d'avant : la phrase sans la suite.
 */
export const ligneRupture = (cause, souche = 0, reste = false) => `${etiquetteRupture(cause, souche, reste)}. Ce qui est au-delà n'est plus relié à ton cœur.${cause === 1 ? ' Pose un Appel dessus : ton corps le recoud.' : ''}`;
/** (Décision 211-6) Une cellule meurt, et de deux chemins de ton corps il n'en reste qu'un : l'étiquette, et la ligne, avec la cause si la règle la donne (une cellule détachée au même tic) ; `plaie` : la croix est sur une plaie fraîche, rien n'y naît ; un Appel ne recoud plus à coup sûr, seulement s'il passe à côté. */
export const BOUCLE_PERDUE = 'Rompu ici : un chemin de moins';
export const ligneBoucle = (cause = 0, souche = 0, reste = false, plaie = false) => `${BOUCLE_PERDUE}${MOTS_RUPTURE[cause] ? ` (${etiquetteRupture(cause, souche, reste).slice('Rompu ici : '.length)})` : ''}. Ton corps se tient encore, mais par un chemin plus long. ${plaie ? 'Une plaie fraîche est là : rien n\'y repousse encore.' : 'Pose un Appel dessus : ton corps le recoud.'}`;

// les huit directions, de la droite dans le sens des aiguilles d'une montre (y vers le bas) : « vers … ». (Décision 186 e) Comme on les voit : « vers la droite » ;
// forme d'avant : « vers l'est », « vers le nord-ouest »
const DIRECTIONS = ['la droite', 'le bas à droite', 'le bas', 'le bas à gauche', 'la gauche', 'le haut à gauche', 'le haut', 'le haut à droite'];
/** La direction de (dx, dy), en cellules : « le haut à gauche » ; '' sans écart. */
export const direction = (dx, dy) => (dx === 0 && dy === 0 ? '' : DIRECTIONS[(Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) + 8) % 8]);
/**
 * (§ 2.4, § 3.4) Une épingle éteinte : laquelle (sa direction depuis le cœur) et pourquoi. (Décision 186 d et e) `arret` : la dernière cause que l'écran a écrite sur
 * elle (arret.js, derniereDite), sa `cause` à null si aucune ne l'a été ; `souche` : celle de la rivale en cause. Forme d'avant : « Ton Appel vers l'est s'est
 * épuisé : rien n'y mène. », toujours, même quand son étiquette disait une plaie ou Azur.
 */
export function ligneUsure(dx, dy, arret = null, souche = arret?.org ?? 0) {
  const d = direction(dx, dy), route = arret?.route === true;
  return `${route ? 'Ta Route' : 'Ton Appel'}${d ? ` vers ${d}` : ''} s'est ${route ? 'éteinte' : 'éteint'} : ${arret === null || arret.cause === null ? 'rien n\'y mène' : motArretPasse(arret, souche)}.`;
}

/** (décisions 154 e, 186 d) Une Morsure éteinte : ce que disait son étiquette, « elle ne prend rien ». Forme d'avant : « s'est épuisée : son bras n'avance plus ». */
export const ligneMorsureUsee = (dx, dy) => { const d = direction(dx, dy); return `Ta Morsure${d ? ` vers ${d}` : ''} s'est éteinte : elle ne prenait rien.`; };

/** (décision 155 f) Le trou de n cellules qui reste devant un bras arrivé : l'étiquette, et la ligne du carnet, qui dit quoi faire. */
export const trouReste = n => `il reste un trou ${n > 1 ? `de ${n} cellules` : 'd\'une cellule'}`;
// (décision 157 k) sans la taille : la ligne reste 12 s, le trou se comble pendant ce temps, et l'étiquette seule la suit
export const ligneTrou = n => `Ton bras est arrivé, mais il reste un trou devant lui. Pose un Appel ${n > 1 ? 'au milieu du' : 'dans ce'} trou.`;

/**
 * (décision 156 a) Le corps s'est rompu sans coupe et le cœur est passé sur le plus gros morceau : l'étiquette où il arrive, et la ligne du
 * carnet ; (dx, dy) : de son ancienne place à la neuve.
 */
export const COEUR_SAUTE = 'Ton cœur est passé ici, sur ton plus gros morceau';
export const ligneSaut = (dx, dy) => { const d = direction(dx, dy); return `Ton corps s'est rompu : ton cœur est passé sur le plus gros morceau${d ? `, vers ${d}` : ''}. Pose un Appel sur l'autre part : ton corps la recoud.`; };

/** (décision 157 m) Le second cœur, né seul dans une part coupée (coeur.js, cœur provisoire) : son nom, sa naissance, et ses deux fins.
 * (la réunion) Fondu dans un cœur plein, son sucre brûle, et la rangée du gain le compte (« Second cœur fondu ») : ces phrases ne promettent que ce qui tient. */
export const SECOND_COEUR = 'Second cœur';
export const SECOND_NE = 'Un second cœur bat dans la part coupée : elle vit seule. Touche-la pour la recoudre, elle te rendra ce que ton Trésor peut tenir.';
export const SECOND_FONDU = 'Ton corps est recousu : ton second cœur a fondu dans le premier.';
export const SECOND_PERDU = 'Ton second cœur est mort : cette part de ton corps ne se nourrit plus.';
/**
 * (Décision 203 d, 203-1) La part détachée à qui la règle promet un second cœur (seconds.js) : son compte à rebours, et à l'étroit ; `souche` : celle de la rivale, 0 pour la
 * tienne ; `n` : ses cellules, quand tu les vois toutes (0 sinon). Quinze au moins : le nombre que la règle demande (coeur.js, composerCorps). Puis ses fins.
 */
export const SECOND_MIN = 15;
const second = souche => `second cœur${souche > 0 ? ` ${deSouche(nomSouche(souche))}` : ''}`, unSecond = souche => second(souche).replace('s', 'S');
export const secondDans = (souche, s, n = 0) => `Un ${second(souche)} naît ici dans ${s} s${n > 0 ? ` : ${n} cellules, il en faut ${SECOND_MIN}` : ''}`;
/** (T3-3, décision 242 b) Le même, avant la coupe : ce que l'aperçu de la Lame annonce de la part qu'elle détache ; `touche` : ton corps la touche, et l'attente d'une rivale recommence tant qu'il y est ; les mots de la carte (249 a, SECOND_TOUCHE). */
export const secondPromis = (souche, s, touche = false) => (touche ? `Part coupée : tu bloques son ${second(0)} tant que tu la touches` : `Dans ${s} s, ${souche > 0 ? 'un' : 'ton'} ${second(souche)} naît dans la part coupée`);
export const secondDansCourt = (souche, s) => `${unSecond(souche)} : ${s} s`;
/** (Décisions 210-3, 212 c et 215 b) La part d'une rivale que tu touches recommence son attente à chaque seconde : tant que le contact tient, aucun second cœur n'y naît. La tienne garde son heure. */
// (249 a, 2) forme d'avant : « Garde le contact : pas de second cœur » ; avec quoi, pour quoi, conseil ou menace ?
export const SECOND_TOUCHE = `Tu bloques son ${second(0)}`;
export const SECOND_TOUCHE_FEUILLE = `Tant que tu la touches, aucun ${second(0)} n'y naît.`;
/** Né chez une rivale : ce que mange cette part reste à elle, le premier cœur n'en reçoit rien (traiter.js, coeurCompte). */
export const secondVivant = souche => `${unSecond(souche)} : il ne nourrit que cette part`;
export const secondVivantCourt = souche => unSecond(souche);
/** La feuille d'une part promise parle du cercle, pas de la cellule touchée : deux restes gris peuvent se toucher, et la trame ne dit pas de quelle part est chacune. */
export const secondFeuille = (souche, s, n = 0) => `Un ${second(souche)} naît dans ${s} s là où l'anneau se vide${n > 0 ? ` : ${n} cellules, il en faut ${SECOND_MIN}` : ''}.`;
/** Sur sa feuille : le vrai cœur seul compte pour la merci (traiter.js, coeurCompte). */
export const SECOND_FEUILLE = souche => `${secondVivant(souche)}. Le presser ne met pas ${nomSouche(souche)} à ta merci.`;
export const SECOND_RECOUSU = 'Ta part est recousue';
export const secondSansFlocon = souche => `Aucun flocon ici : pas de ${second(souche)}`;
export const secondTropPetit = souche => `Moins de ${SECOND_MIN} cellules ici : pas de ${second(souche)}`;
/** (T2b-4, réunion) Au carnet, ce que la carte n'écrit plus : la fin d'une part que tu as coupée (`souche` : celle de la rivale), ou de la tienne (0) ; `fin` et `cause` : seconds.js. Null : rien à en dire de plus que son signe. */
export function lignePart(souche, fin, cause) {
  const la = souche > 0 ? 'La part que tu as coupée' : 'Ta part coupée';
  if (fin === 'recousue') return souche > 0 ? null : `${la} est recousue.`;
  if (fin === 'ne') return souche > 0 ? `Un ${second(souche)} bat dans la part que tu as coupée : il ne nourrit qu'elle.` : null;
  return cause === 'flocon' ? `${la} n'a plus de flocon : pas de ${second(souche)}.` : cause === 'petite' ? `${la} a moins de ${SECOND_MIN} cellules : pas de ${second(souche)}.` : null;
}
/**
 * (Décision 203 d, 203-3) L'étiquette du cœur d'Azur, à la place de son Humeur (pression.js) : le compte des pas où il est pressé, ou sans flocon ; ta force contre sa tenue quand tes
 * cellules le touchent sans le presser, dans l'unité de sa feuille (ligneForce) ; et pourquoi un compte redescend ou vient de retomber. Avant : le compte partait sans un mot.
 */
const leCoeur = souche => `Cœur ${deSouche(nomSouche(souche))}`;
export const coeurPresse = (souche, k, n) => `${leCoeur(souche)} pressé : ${k}/${n}`;
export const coeurAffame = (souche, k, n) => `${leCoeur(souche)} sans flocon : ${k}/${n}`;
/** Il mange de nouveau, et le compte attend le pas suivant pour retomber ; ou il redescend (décision 210-1), et rien à l'écran n'en montre la cause. */
export const coeurCompte = (souche, k, n) => `${leCoeur(souche)} : ${k}/${n}`;
export const coeurAMerci = souche => `${leCoeur(souche)} à ta merci`;
/** (Décision 241 e) Un geste, un nombre, un but (ilEnFaut, acte1.js). Forme d'avant : « Cœur d'Azur : ta force 0, sa tenue 4 ». */
export const coeurTient = (souche, force, tenue) => `Entoure son cœur : ${ilEnFaut(force, tenue)}`;
/** La feuille d'Azur touchée sur son cœur : tes cellules contre lui, leur force et sa tenue, le compte s'il court (`k` > 0), et s'il redescend (`baisse`, décision 210-1) ; puis le geste qui presse, le meilleur des sept mesurés
 * (tools/sondes/geste-presser-203.mjs : un Appel et une Morsure ensemble ; une cellule à toi contre la sienne presse 28 fois sur 67, deux 41 sur 48, trois ou plus 42 sur 45). */
export const coeurIci = (cellules, force, tenue, k, n, baisse = false) => { const c = k > 0 ? ` : ${k} s sur ${n}${baisse ? ', le compte redescend' : ''}` : '';
  return cellules === 0 ? `${k > 0 && !baisse ? 'Son cœur' : 'Rien ne presse son cœur'}${c}.` : `À son cœur : ${cellules} cellule${cellules > 1 ? 's' : ''} à toi, ta force ${force} contre sa tenue ${tenue}${c}.`; };
export const coeurIciAffame = (k, n) => `Son cœur n'a plus de flocon : ${k} s sur ${n}.`;
/** (Décisions 210-1 et 212 a) Forme d'avant : « Presse-le 6 s de suite : un Appel contre lui et une Morsure, ensemble. » ; le compte repartait de zéro, et l'ordre restait à la case touchée. */
export const gestePresser = n => `Presse-le ${n} s : un Appel et une Morsure posés sur lui le suivent tant que tu le vois. Une seconde sans pression en retire une. D'ordinaire, il faut 2 ou 3 cellules à toi contre la même des siennes.`;
const CHUTES = Object.freeze({
  bouge: () => 'son cœur a bougé', mange: () => 'son cœur mange de nouveau', encore: () => 'son cœur a encore mangé', cedee: (souche, a, b, court) => { const c = `cellule ${deSouche(nomSouche(souche))}`; return court ? `${c} morte, vise son cœur` : `la ${c} que tu pressais est morte, avance vers son cœur`; }, coupe: souche => `${nomSouche(souche)} a coupé ton bras`,
  tombe: (souche, n) => (n > 1 ? `${n} cellules à toi sont tombées` : 'une cellule à toi est tombée'), force: (souche, f, t) => ilEnFaut(f, t),
});
/** `n` : ce qu'il reste du compte (décision 210-1). Forme d'avant : « Retour à 0 » à tout pas sans pression. (251 c, 3) Sa cellule est tombée et son cœur a passé à une autre : à qui elle était, et le geste ; forme d'avant : « la cellule pressée est tombée ». `court` : la barre du téléphone, deux lignes.
 * (relecture du 27/12, 249 c) De qui est la cellule, et où avancer : la suivante qui compte touche son cœur, ou c'est lui (traiter.js, evaluerMercis). Son début se raccourcit à la barre, où la phrase prenait trois lignes ; forme d'avant : « sa cellule que tu pressais est morte, avance ». */
export const compteRetombe = (cause, souche, a = 0, b = 0, n = 0, court = false) => (court && cause === 'cedee' ? `${n > 0 ? 'Il baisse' : 'À 0'} : ${CHUTES.cedee(souche, a, b, true)}`
  : `${n > 0 ? 'Il redescend' : 'Retour à 0'} : ${CHUTES[cause](souche, a, b, court)}`);
/** (T2b-4, réunion) La même cause, au carnet : sans le nombre, qui bouge à chaque seconde. `p` : l'état de pression.js pendant une chute. */
export const ligneChute = (souche, p) => `Le compte ${leCoeur(souche).replace('C', 'du c')} ${p.compte > 0 ? 'redescend' : 'est retombé à 0'} : ${p.texte.slice(p.texte.indexOf(' : ') + 3)}.`;
/** (T2b-4, réunion) Son cœur pressé, à la souris et la première fois : où en est le compte, et ce qu'il faut. `p` : l'état de pression.js. */
export const phrasePression = (souche, p) => (p.chute ? `${coeurCompte(souche, p.compte, p.pas)}. ${p.texte}.` : p.compte === 0 ? `${leCoeur(souche)}. ${p.texte}.` : `${p.texte}.${p.compte >= p.pas ? '' : p.dans > 0 && p.dans < p.pas - p.compte ? ` Il cède dans ${p.dans} s : à ta merci.` : ` À ${p.pas}, il est à ta merci.`}`);
/** (Décision 212 a) L'épingle qui suit le cœur d'une rivale, sur sa feuille ; et, hors de vue, à la dernière case vue et au carnet, une fois par ordre. */
export const COEUR_HORS_DE_VUE = 'Son cœur est sorti de ta vue', LIGNE_HORS_DE_VUE = `${COEUR_HORS_DE_VUE} : ton ordre reste là où tu l'as vu.`;
/** `souche` : 0, l'écran ne sait pas de qui (la case n'est plus à elle). */
export const suitSonCoeur = (vu, souche = 0) => (vu ? `Elle suit ${souche > 0 ? `le cœur ${deSouche(nomSouche(souche))}` : 'son cœur'} tant que tu le vois.` : `${COEUR_HORS_DE_VUE} : elle reste là où tu l'as vu.`);
/** (Décision 230 b, lot T3-1) Les deux fins d'un ordre de ton cœur : aucune ne se tait. */
export const COEUR_ARRIVE = 'Ton cœur est arrivé.', COEUR_ARRETE = 'Ton cœur s\'arrête : plus de chemin.';
/** (Décision 159 c) Une rivale allait dévorer ton cœur, et ne le presse plus. */
export const SORT_LEVE = 'Ton cœur est dégagé.';

// le relais du cœur : le côté du cœur mort par rapport à celui qui prend le relais, sur l'axe où ils s'écartent le plus
// (décision 186 e) comme DIRECTIONS ; forme d'avant : « de l'est », « du nord »
const COTES = { droite: ['de droite', 'de gauche'], gauche: ['de gauche', 'de droite'], haut: ['du haut', 'du bas'], bas: ['du bas', 'du haut'] };
/** (§ 3.4) Quel cœur est mort, de quoi, et lequel prend le relais ; (dx, dy) : du cœur qui prend le relais vers le mort. */
export function ligneRelais(dx, dy, faim) {
  const [mort, vif] = COTES[Math.abs(dx) >= Math.abs(dy) ? (dx >= 0 ? 'droite' : 'gauche') : dy >= 0 ? 'bas' : 'haut'];
  return `Ton cœur ${mort} est mort${faim ? ' de faim' : ''} ici. Celui ${vif} prend le relais.`;
}
/** Une séparation sans mort : une cellule d'une rivale a fermé le dernier passage (constat 1 du lot S1-1c) ; `souche`, la sienne (208 b, 5 : par quoi) ; 0, l'écran ne le voit pas. */
export const passageFerme = souche => `Passage fermé ${souche > 0 ? `par ${nomSouche(souche)}` : 'ici'}`, lignePassage = souche => `${passageFerme(souche)} : une part de ton corps n'est plus reliée à ton cœur.`;
/** (Lot T2b-15) La croix que montre « 1 bras coupé » au panneau, quand celle de sa rupture est partie : la part, et le geste. */
export const PART_COUPEE = 'Bras coupé ici', LIGNE_PART = 'Cette part de ton corps n\'est plus reliée à ton cœur. Touche-la pour la recoudre.';
/** Une rivale sans plus une cellule : l'étiquette au lieu de sa dernière cellule vue, et la ligne du carnet. */
const SOUCHE_LICHEN = 4;
export const rivaleMorte = souche => `${nomSouche(souche)} est ${souche === SOUCHE_LICHEN ? 'mort' : 'morte'} ici`;
export const ligneRivaleMorte = souche => `${rivaleMorte(souche)} : ${souche === SOUCHE_LICHEN ? 'il' : 'elle'} n'a plus une cellule.`;
/** L'étiquette au lieu d'un cœur mort. */
export const COEUR_MORT = 'Ton cœur est mort ici';

/** (§ 3.3, point 1) Le trait de service : ses mots. */
export const SERVICE_ATTENTE = 'en attente', SERVICE_DABORD = 'd\'abord';
/** Une épingle Prendre : les cellules de sa cible qu'elle tient, sur ce qu'il en faut. */
export const serviceTenues = (k, n) => `${k} cellule${k > 1 ? 's' : ''} sur ${n}`;
/** (décision 157 l) Le numéro que disent les feuilles, devant le mot de l'épingle ; seul quand elle n'en a pas. */
export const serviceNumero = (rang, texte) => (texte === null ? String(rang) : `${rang} · ${texte}`);
/**
 * (Décision 183) Ce qui arrête un Appel (`arret` : arret.js), en une proposition ; `tic` : l'instant, pour le temps d'une plaie. Le pronom est celui de l'Appel, « il »,
 * ou de la Route, « elle ». (184 c) Des cellules mortes surtout contre des grises : « un bras coupé d'Azur » (251 c, 4 ; forme d'avant : « un reste d'Azur »). (190 b) `rang` : le numéro, celui des feuilles, de l'épingle
 * qui passe d'abord. (206 b, 4) `temps` : comment se dit une durée ; sur la carte, en secondes.
 */
export function motArret({ cause, fin = 0, org = 0, rang = 0, reste = false, route = false }, tic = 0, souche = org, temps = duree) {
  const nom = souche > 0 ? nomSouche(souche) : 'une rivale';
  switch (cause) {
    case 'coupe': return 'ce bras est coupé de ton cœur';
    case 'plaie': return `une plaie l'arrête encore${fin - tic >= 10 ? ` ${temps(fin - tic)}` : ''}`;
    case 'rivale': return `${nom} lui barre le passage`;
    case 'mur': return 'un mur l\'arrête';
    case 'usure': return `ce bras s'use contre ${reste ? `${BRAS_COUPE} ${deSouche(nom)}` : nom}`;
    case 'dabord': return `${rang > 0 ? `l'épingle ${rang}` : 'une autre épingle'} passe d'abord`;   // (245 d) son numéro à cet instant ; sans lui quand la carte n'en montre pas
    case 'seule': return 'cette part de ton corps est coupée et vit seule : elle ne tient pas ce flocon pour toi';   // (208) reliée au seul second cœur
    default: return `${route ? 'elle' : 'il'} attend du sucre`;
  }
}
/** (Décision 186 e) La même, une fois l'Appel éteint : ce qui l'arrêtait. */
export function motArretPasse({ cause, org = 0, reste = false, route = false }, souche = org) {
  const nom = souche > 0 ? nomSouche(souche) : 'une rivale';
  switch (cause) {
    case 'coupe': return 'ce bras était coupé de ton cœur';
    case 'plaie': return 'une plaie l\'arrêtait';
    case 'rivale': return `${nom} lui barrait le passage`;
    case 'mur': return 'un mur l\'arrêtait';
    case 'usure': return `ce bras s'usait contre ${reste ? `${BRAS_COUPE} ${deSouche(nom)}` : nom}`;
    case 'dabord': return 'une autre épingle passait d\'abord';   // (245 d) forme d'avant : « l'épingle 2 passait d'abord » ; elles ont pu changer de rang depuis
    default: return `${route ? 'elle' : 'il'} attendait du sucre`;
  }
}
const POSE = 'Pose un Appel ';
/**
 * (T2b-4, décision 199 d) Le conseil `texte`, qu'il te reste `libres` Appels et que `poses` épingles sont posées : sans Appel libre, « Pose un Appel » ne se peut pas, et la phrase dit
 * d'abord d'où il viendra. (conseil.js la passe à qui l'écrit.)
 */
export const conseilLibre = (texte, libres, poses) => (libres > 0 || !texte.includes(POSE) ? texte : texte.replace(POSE, poses > 0 ? 'Lève une épingle, puis pose son Appel ' : 'Ton Appel revient, pose-le '));
/** Ce que la feuille de l'épingle dit d'y faire. (relecture du 27/12, 249 c) Mordre a le nom de son bouton, sur la feuille que le toucher ouvre ; forme d'avant : « Mords-la », et trois lecteurs sur quatre cherchaient un bouton Mordre. */
const MORDS = 'puis [Morsure]', COUPE = 'ou coupe-la avec [Lame].';
const REMEDES_ARRET = Object.freeze({
  coupe: 'Seul, il ne pousse plus. Pose un Appel dessus : ton corps le recoud.',
  plaie: 'Rien ne pousse sur une plaie fraîche. Attends, ou appelle d\'un autre côté.',
  rivale: `Touche-la ici, ${MORDS}, ${COUPE}`,
  mur: 'Appelle au coin du mur, puis derrière.',
  usure: `Touche-la, ${MORDS}, ou rappelle ton bras.`,
  dabord: 'Retire-lui [D\'abord], ou attends qu\'elle arrive.',
  seule: 'Touche-la pour la recoudre.',
  place: 'Attends qu\'elle arrive, ou garde moins d\'Appels à la fois.',   // (208) elle passe d'abord sans porter « d'abord »
  sucre: 'Ce bras a faim : garde moins d\'Appels à la fois, ou prends un flocon plus près.',   // (249 a, 1) forme d'avant : « Peu de sucre arrive au bout de ce bras. Garde… »
});
const majuscule = t => t[0].toUpperCase() + t.slice(1);
export const phraseArret = (arret, tic, souche, temps = duree) => `${majuscule(motArret(arret, tic, souche, temps))}. ${arret.cause === 'usure' && arret.reste ? `Touche-le, ${MORDS}, ou rappelle ton bras.` : REMEDES_ARRET[arret.cause === 'dabord' && arret.place ? 'place' : arret.cause]}`;
/**
 * (Décision 208, lot T2b-4) Ce qui retient un bras que rien ne sert (OR_SERVIE à 0), à la souris et dans sa feuille, sans attendre les délais de la carte (`cause` : une ligne de
 * `causes`, arret.js) ; « en attente », la forme d'avant, ne disait pas de quoi.
 */
export const phraseAttente = (cause, tic, souche, temps = duree) => (cause.cause === 'sucre' ? `${majuscule(motArret(cause))} : rien n'y pousse pour l'instant.` : phraseArret(cause, tic, souche, temps));
/** (Décision 237 a, lot T2b-15) Un bras à qui le sucre manque, passé un pouls sans avancer : à la souris, à la ligne du bas et dans sa feuille. Elle reste vraie s'il gagne une cellule ; « il attend du sucre », non. */
export const PHRASE_LENT = 'Ce bras a faim : il pousse lentement.';   // (249 a, 1) forme d'avant : « Peu de sucre arrive : ce bras pousse lentement. »
/**
 * (Décision 182 b, lot T2b-1a) Une Poussée dont le chemin est bouché ne part pas, et ne coûte rien : ce qui le bouche, dans les mots de 190 (d), puis quoi faire. `quoi` : le tic où
 * la plaie se referme, ou la souche de la rivale. Forme d'avant, à l'aperçu d'une Poussée qui partait quand même : « Elle n'y poussera rien » d'une plaie, « sans doute rien » du reste.
 */
const CHEMIN_BOUCHE = Object.freeze({
  [R.brasDejaLa]: { mot: () => 'ton bras y arrive', remede: 'Vise plus loin.' },   // (T2b-4, 199 d) deux cases avant, la règle refuse déjà ; forme d'avant : « ton bras y est déjà », à côté de « Ton corps n'est pas encore à cette épingle » sous [Tenir]
  [R.brasCoupe]: { cause: 'coupe', remede: 'Relie-le d\'abord.' },
  [R.plaieFraiche]: { cause: 'plaie', remede: 'Attends, ou appelle d\'un autre côté.' },
  // (la troisième réunion de T2b, 205) l'Appel, lui, contourne la rivale ; la Poussée vise au plus court, et se refuse (197 b). Forme d'avant : « Azur lui barre le passage »
  [R.rivaleDevant]: { mot: souche => `son chemin bute sur ${souche > 0 ? nomSouche(souche) : 'une rivale'}`, remede: `Touche-la, ${MORDS}, ${COUPE}` },
  [R.murDevant]: { cause: 'mur', remede: REMEDES_ARRET.mur },
  [R.brasSeRetracte]: { mot: () => 'le bras qui y mène se rétracte', remede: 'Attends qu\'il soit parti.' },
});
function texteChemin(raison, quoi) {
  const { mot, cause, remede } = CHEMIN_BOUCHE[raison];
  return `Elle n'y poussera rien : ${mot ? mot(quoi?.souche ?? 0) : motArret({ cause, fin: quoi?.detail ?? 0 }, quoi?.tic ?? 0)}. ${remede}`;
}
/** Au carnet, une fois par Appel : lequel, par son côté, et ce qui l'arrête. */
export function ligneArret(arret, tic, dx, dy, souche) { const d = direction(dx, dy); return `${arret.route ? 'Ta Route' : 'Ton Appel'}${d ? ` vers ${d}` : ''} n'avance plus : ${motArret(arret, tic, souche)}.`; }
/**
 * L'étiquette d'une épingle arrêtée ou qui s'éteint, du plus long au plus court : une seule par épingle (décision 183), donc le rang, « d'abord » et les cellules
 * tenues y entrent (`rang` : 0 sans lui ; `garde` : le mot de service à garder, ou null). `mot` : motArret, ou null ; `use` : les tics avant qu'elle s'éteigne, null
 * tant que rien ne presse. À l'étroit la cause reste, le temps part : la feuille et le liseré disent le reste.
 */
export function etiquettesArret({ rang = 0, garde = null, mot = null, use = null, type = TYPES_EPINGLE.etendue }) {
  const tete = rang > 0 ? `${rang} · ` : '', avec = garde === null ? tete : `${tete}${garde} · `, seul = mot === null ? null : `${tete}${tete === '' ? majuscule(mot) : mot}`;
  if (use === null) return garde === null ? [seul] : [`${avec}${mot}`, seul];
  const long = `${avec}${suse(use, type, mot)}`;
  return mot === null ? [long, `${tete}${suse(use, type, '')}`] : [long, `${tete}S'éteint${use >= 10 ? ` dans ${duree(use)}` : ''} : ${mot}`, seul];
}
/**
 * Une épingle qui ne progresse plus : ce qui s'éteint, le temps qu'il lui reste et pourquoi (`type` : TYPES_EPINGLE ou TYPE_MORSURE ; `cause` : motArret, décision 183,
 * null quand rien ne la dit ; '' : sans pourquoi). (Décision 172 c, point 3 ; forme d'avant : « s'use dans 0:12 », puis « s'use dans 0:00 », sans dire quoi.)
 * (Décision 186 d) Un bras s'use, une épingle s'éteint ; forme d'avant : « Ton Appel s'use dans 0:15 : ce bras s'use contre un reste d'Azur ».
 */
export function suse(tics, type = TYPES_EPINGLE.etendue, cause = null, temps = duree) {
  const [quoi, plainte] = type === TYPE_MORSURE ? ['Ta Morsure', 'elle ne prend rien'] : type === TYPES_EPINGLE.route ? ['Ta Route', 'elle n\'avance plus'] : ['Ton Appel', 'il n\'avance plus'];
  const pourquoi = cause ?? plainte;
  return `${quoi} s'éteint${tics >= 10 ? ` dans ${temps(tics)}` : ''}${pourquoi === '' ? '' : ` : ${pourquoi}`}`;
}
/**
 * (§ 3.3, point 5 ; décision 155 e) L'étiquette d'un combat, et la même à l'étroit (`court`). (Décision 172 c, point 3) Elle dit à qui est ce qui s'use et
 * contre quoi : `miennes` et `leurs` cellules y perdent, la première dans `n` pouls (à toi : `soi`) ; `souche`, la rivale qui les touche (0 : l'écran
 * n'en montre pas ; − 1 : plusieurs) ; `reste`, elles ne touchent que des restes coupés de son cœur ; `contreMoi`, les siennes touchent les tiennes ;
 * `parElle`, `parToi` : une Morsure posée là les mord (162 g : « mordues » ne se dit que d'elle). Formes d'avant : « 5 cellules usées au contact, dont 2 à
 * toi, la première tombe dans 1 pouls », « 5 usées, la première dans 1 pouls », « tombe dans 1 pouls » (206 b, 4 et 208 b, 5 : une durée se dit en secondes).
 */
// `n` pouls au plus : le champ 21 arrondit au-dessus
const enMoins = n => `en moins de ${6 * n} s`;
export function combat({ n, soi, miennes, leurs, souche = 0, reste = false, contreMoi = true, parElle = false, parToi = false }, court = false) {
  const nom = souche > 0 ? nomSouche(souche) : 'tes rivales', de = deSouche(nom);
  const contre = souche === 0 ? '' : reste ? ` contre ${BRAS_COUPE}${court && miennes === 1 ? '' : ` ${de}`}` : ` contre ${nom}`, mordue = parElle && souche !== 0 && !reste;
  const temps = enMoins(n), fin = court ? ` : ${6 * n} s` : `, la première tombe ${temps}`;
  if (leurs === 0) {
    if (miennes === 1) return court ? `Ta cellule${mordue ? ` mordue par ${nom}` : contre}${fin}` : mordue ? `Ta cellule mordue par ${nom} tombe ${temps}` : `Ta cellule tombe ${temps}${contre}`;
    return `${miennes}${court ? '' : ' cellules'} à toi${mordue ? ` mordues par ${nom}` : court && (reste || souche < 0) ? contre : ` s'usent${contre}`}${fin}`;
  }
  if (miennes > 0) return `${miennes}${court ? '' : miennes > 1 ? ' cellules' : ' cellule'} à toi${court ? ',' : ' et'} ${leurs} ${de} s'usent${court ? fin : `, une ${soi ? 'à toi' : de} tombe ${temps}`}`;
  if (leurs === 1) return court ? `Une ${de}${parToi ? ' mordue' : ''}${fin}` : parToi ? `Une cellule ${de} mordue par toi tombe ${temps}` : `Une cellule ${de} tombe ${temps}${contreMoi ? ' contre toi' : ''}`;
  return `${leurs}${court ? '' : ' cellules'} ${de} ${parToi ? 'mordues par toi' : `s'usent${contreMoi ? ' contre toi' : ''}`}${fin}`;
}
/**
 * (Décision 172 c, point 5) Un reste d'une rivale : des cellules coupées de son cœur, grises. `n` : les pouls avant que sa dernière cellule tombe, quand la trame
 * le sait (0 : elle ne le sait pas) ; `use` : une cellule à toi qui le touche perd (décision 184 f ; forme d'avant : « il use encore ce qui le touche » toujours).
 * (251 c, 4) Il se nomme par ce qu'il est ; formes d'avant : « Reste d'Azur : coupé de son cœur », « un reste d'Azur » : trois lecteurs sur quatre au moins ne savaient pas de quoi.
 */
export const resteDe = (souche, n = 0, use = true) => `Bras coupé ${deSouche(nomSouche(souche))}${use ? ` : il use encore ce qui le touche${n > 0 ? `, et tombe ${enMoins(n)}` : ''}` : n > 0 ? ` : il tombe ${enMoins(n)}` : ''}`;
/** Le même, à l'étroit. */
export const resteCourt = (souche, use = true) => `Bras coupé ${deSouche(nomSouche(souche))}${use ? ' : il use encore' : ''}`;
/** Le même, sur sa feuille. */
export const phraseReste = (souche, use = true) => `Bras coupé ${deSouche(nomSouche(souche))} : ${use ? 'il use encore ce qui le touche' : 'plus rien ne le relie à son cœur'}.`;
/**
 * (Décision 162 f) Une annonce d'une rivale qui n'a pas eu lieu. `genre` : celui de l'annonce (GENRES_INTENTION) ; `issue` (issues.js) : 'paree', le joueur l'a parée ; 'loin', elle n'est plus
 * à portée ; 'perdue' (215 d), la cellule qui la portait est morte ou coupée de son cœur, sans ta Lame ; '' : la trame ne dit pas pourquoi. (Décision 203 d, 203-4 ; forme d'avant : « Coupe d'Azur parée » toujours, faux 103 fois sur 106.) (Décision 244) « Tu as paré Azur » : qui, et contre qui.
 */
export const annonceTombee = (genre, souche, issue) => !ANNONCES[genre] ? null : issue === 'paree' ? `Tu as paré ${nomSouche(souche)}`
  : issue === 'perdue' ? `Pas de coupe : ${nomSouche(souche)} a perdu ce bout de bras` : issue === 'loin' && genre === GENRES_INTENTION.coupeEtrangere ? `Pas de coupe : ${nomSouche(souche)} n'est plus assez près` : `${nomSouche(souche)} n'a pas ${ANNONCES[genre]}`;
/** (T2b-4, 206) La même au carnet, seul endroit où elle se dit : ce qui n'a pas eu lieu. (T2b-9) « Pas de coupe : … » le dit déjà. */
export const ligneParee = (genre, texte, issue = '') => (issue === 'perdue' || issue === 'loin' ? `${texte}.` : `${texte} : elle n'a ${RIEN_FAIT[genre]}.`);
/**
 * (T2b-14) La même, moins de dix secondes après une vraie coupe d'elle : « Pas de coupe » s'y lisait le contraire de ce qui venait d'arriver. « Autre » dit de laquelle elle parle ; et pourquoi,
 * quand la trame le montre. Ce n'est pas un choix : elle n'y « renonce » pas.
 */
export const ligneSansSuite = (souche, issue) => `Pas d'autre coupe${issue === 'perdue' ? ` : ${nomSouche(souche)} a perdu ce bout de bras` : issue === 'loin' ? ` : ${nomSouche(souche)} n'est plus assez près` : ''}.`;
/** (Décision 215 d) La coupe d'une rivale est tombée, elle t'a pris `n` cellules, et rien de gros ne s'est détaché : « Rompu ici » le dirait. */
export const ligneCoupee = (souche, n) => `${nomSouche(souche)} a coupé : tu perds ${n} cellule${n > 1 ? 's' : ''}.`;
const RIEN_FAIT = Object.freeze({ [GENRES_INTENTION.morsure]: 'rien mordu', [GENRES_INTENTION.poussee]: 'pas poussé', [GENRES_INTENTION.coupeEtrangere]: 'rien tranché' });
const ANNONCES = Object.freeze({ [GENRES_INTENTION.morsure]: 'mordu', [GENRES_INTENTION.poussee]: 'poussé', [GENRES_INTENTION.coupeEtrangere]: 'coupé' });
/** (Décision 203 d, 203-4) Une Morsure du joueur dont la cible n'est plus là : elle a cédé sous ta force, ou elle est partie autrement. Son Appel est libre dans les deux cas. `n` : combien finissent ensemble. */
export const morsurePrise = n => (n > 1 ? `Tes ${n} Morsures ont pris : ${n} Appels rendus` : 'Ta Morsure a pris : ton Appel est rendu');
export const morsureSansCible = n => `Plus de cible ici : ${n > 1 ? `${n} Appels rendus` : 'ton Appel est rendu'}`;
/** (T2b-4, réunion) La même fin, au carnet, où « ici » ne montre rien. */
export const ligneMorsureFinie = (prise, n) => `${prise ? morsurePrise(n) : n > 1 ? `Tes ${n} Morsures n'ont plus de cible : ${n} Appels rendus` : 'Ta Morsure n\'a plus de cible : ton Appel est rendu'}.`;
/** (décision 161 k) L'Appel posé sur une odeur devient un Appel sur le flocon qui se révèle : l'étiquette, à ce flocon, et la ligne du carnet. */
export const ODEUR_SUIVIE = I('L\'odeur menait ici : ton Appel prend ce flocon');
export const LIGNE_ODEUR = I('L\'odeur que suivait ton Appel s\'est montrée : il va maintenant à ce flocon.');
/** (décision 199 b) L'Appel que sert maintenant un autre bras, d'où son trait part : la ligne du carnet, une fois par Appel. */
export const LIGNE_AUTRE_BRAS = I('Ton Appel repart de ce bras : il est plus près.');
/** (T2b-1b, décision 192 c) La fin d'une Route suit une odeur de même. */
export const ODEUR_SUIVIE_ROUTE = I('L\'odeur menait ici : ta Route finit à ce flocon');
export const LIGNE_ODEUR_ROUTE = I('L\'odeur que suivait ta Route s\'est montrée : elle finit maintenant à ce flocon.');
/** (T2b-11, le huitième joueur neuf, nº 6) Une Route qu'un autre bras a finie avant elle : ce qui manque au sien, `n` cellules, au bout du bras et au carnet ; n < 0 : ce bras n'est plus là, rien ne se
 * compte. Forme d'avant : l'épingle s'effaçait sans un mot. */
const courte = n => `${n} cellule${n > 1 ? 's' : ''} trop courte`;
export const routeCourte = n => `Route finie : ${courte(n)}`;
export const ligneRouteFinie = n => `Route finie : un autre bras est arrivé le premier.${n > 0 ? ` Celle-ci reste ${courte(n)}.` : ''}`;
/** (§ 3.3, point 7) Un site : sa maturité sur 10. */
export const siteMaturite = k => (k >= 10 ? 'mûr' : `${k} sur 10`);

/** (§ 3.4) La feuille d'une épingle qui ne reçoit rien : `premiere`, le rang de l'épingle servie avant elle (0 : aucune ; le sien : elle porte « d'abord », décision 157 l). */
export const ligneSansService = (rang, premiere) => (premiere === rang ? 'Cette épingle passe d\'abord, mais rien ne pousse encore vers elle.' : premiere > 0 ? `Rien ne pousse vers l'épingle ${rang} : l'épingle ${premiere} passe d'abord.` : 'Rien ne pousse encore vers cette épingle.');

/** (§ 3.3, point 4) Le bandeau économique. */
export const stockP = p => `P stocké ${p}`;
export const pourrisP = p => (p < 1 ? 'moins de 1 P pourri' : `${N} ${p} P pourri${p > 1 ? 's' : ''}`);
export const tresorPlein = gestes => I(`Trésor plein : ${DEPENSER[gestes[0]]()}`);
export const manqueP = (p, lettre) => `Manque ${p} ${lettre}`;
/** Les gestes qui dépensent le trésor, dans l'ordre de la ligne. */
export const GESTES_TRESOR = Object.freeze(['Poussée', 'Exprimer', 'Déplacer le cœur']);
/** (Décision 249 c, 7) Le geste, par le nom de son bouton ; le premier qui se fait, un seul. Forme d'avant : « Trésor plein : dépense-le (Poussée, Déplacer le cœur) » ; aucun bouton ne porte ces noms. */
const DEPENSER = Object.freeze({ Poussée: () => `touche une épingle, puis [${bouton('poussee')}]`, Exprimer: () => 'exprime une carte', 'Déplacer le cœur': () => 'déplace ton cœur, 2 S par pas' });
/** Un trésor au-dessus du plafond de son cœur : le Lobe gras garde le reste. */
export const LOBE_EN_PLUS = ' (+ Lobe)';
/** L'addition du portrait à deux nutriments : ce qui rentre, ce qui part, sur deux lignes (une seule sortait de sa case). */
export const additionPortrait = (revenu, depense) => `Revenu ${avecSigne(revenu)}\nDépensé ${avecSigne(depense)}`;
const avecSigne = x => (x > 0 ? `+ ${x}` : x < 0 ? `${N} ${-x}` : '± 0');

/** (§ 3.3, point 10) Le réglage : le choix que le prochain pouls prendra, puis son verrou. */
export const REGLAGE_ATTENDU = 'au prochain pouls';
/** (Décision 245 c) Ce que dit l'appui long sur un réglage, qu'il ne choisit pas ; sur un bouton qui n'a rien d'autre à dire, son nom. */
export const lireReglage = (nom, quoi) => `${nom} : ${quoi}. Pour choisir, un toucher bref.`;
export const lireBouton = nom => `${nom} : pour presser, un toucher bref.`;
/** (Décision 245 c) À l'arrêt, le choix attend la reprise, et se reprend jusque-là. */
export const REGLAGE_TENU = 'part à la reprise';
export const verrouille = secondes => `verrouillé · ${secondes} s`;
/** La même chose en une ligne, au-dessus d'une rangée du portrait : « Franc en cours · verrouillé · 24 s ». */
export const etatReglage = (nom, mot) => (mot === REGLAGE_TENU ? `${nom} · ${mot}` : `${nom} ${CRAN_EN_COURS}${mot ? ` · ${mot}` : ''}`);

/** (§ 3.3, point 5) L'aperçu d'un acte. */
export const fantomeEnCalcul = pour100 => `aperçu ${pour100} %`;
/** (Décision 190 h) Ce que laisse une coupe qui tue : aucune cellule ne naît sur la plaie, les tiennes non plus (coupe.js, COUPE.dureeCicatrice ; un essai compare). */
export const DUREE_PLAIE = 360;
export const PLAIE_DE_COUPE = `Rien ne pousse sur la plaie ${duree(DUREE_PLAIE)}, tes bras non plus`;
/**
 * Ce que l'acte entraîne : qui meurt (`morts` : [{ n, nom }], nom null : à toi ; sans propriétaire connu, `total`), ce qui tombe,
 * ce qu'il garde en vie (`sauves`, comme `morts` ; décision 194 f : « · en sauve 3 à toi »), l'Humeur, et ce qu'il prend à un jeton (`jeton` : 'morsure', ou des pouls ; 0 : rien). '' sans rien. `humeurVa` : l'Humeur d'avant et
 * d'après, « Humeur de − 10 à + 3 », quand la règle la pose au lieu de l'ajouter ([Épargner], décision 190 h). `rancune` : à l'acte I, ce que l'Humeur change, sans chiffre (244 ; textes/acte1.js, rancuneApres).
 */
export function consequencesFantome({ morts = [], sauves = [], total = 0, tombent = 0, humeur = 0, humeurVa = '', rancune = '', jeton = 0 } = {}) {
  const l = [];
  if (morts.length) l.push(`meurent : ${morts.map(m => `${m.n} à ${m.nom ?? 'toi'}`).join(' · ')}`);
  else if (total > 0) l.push(`meurent : ${total}`);
  // (181 d, 194 f) l'aperçu ôte ce qui mourrait sans l'acte (172 c) : il dit aussi ce que l'acte en garde. Forme d'avant : rien, et la coupe semblait ne faire que tuer
  if (sauves.length) { const [s, ...r] = sauves, a = m => `à ${m.nom ?? 'toi'}`; l.push(`${l.length ? `en sauve ${s.n}` : `sauve ${s.n} cellule${s.n > 1 ? 's' : ''}`} ${a(s)}${r.map(m => `, ${m.n} ${a(m)}`).join('')}`); }
  if (tombent > 0) l.push(`${tombent} tombent`);
  if (rancune) l.push(rancune);
  else if (humeurVa) l.push(`Humeur ${humeurVa}`);
  else if (humeur !== 0) l.push(`Humeur ${avecSigne(humeur)}`);
  if (jeton === 'morsure') l.push('Appel pris tant qu\'elle mord');
  else if (jeton > 0) l.push(`Appel bloqué ${6 * jeton} s`);
  return l.join(' · ');
}

// ---------------------------------------------------------------- le corps sans Appel (décision 154 c)

/**
 * Ce que fait le corps quand aucun Appel n'est actif, par la règle que porte la trame (champ 49, BP_SEUL) : 3, il ne pousse que sur le
 * flocon touché ; 2, il suit aussi l'odeur ; 1, il explore partout. Rien sous la règle d'avant (0).
 */
export const ETATS_CORPS = Object.freeze(['', 'explore partout', 'suit l\'odeur des flocons', 'attend']
  .map(quoi => (quoi ? `Aucun Appel : ton corps ${quoi}. Touche un endroit pour l'y envoyer.` : '')));
/** (S1-1e, décision 154 o.2) La même ligne quand des Morsures sont posées et aucun Appel : l'épingle ne le fait pas venir. */
export const ETAT_MORSURES = 'Aucun Appel : mordre n\'attire pas ton corps. Touche un endroit pour l\'y envoyer.';

/** (Décision 164 b) L'aperçu d'une Morsure, et la question qui la précède, quand le corps ne touche pas la rivale là où elle mordrait (portee-morsure.js). */
export const MORSURE_LOIN = 'Trop loin pour mordre : ton corps ne la touche pas ici';
/** (Décision 168 c) L'aperçu d'une Morsure qui ne prendra pas une cellule en 15 s, avant ses chiffres. */
// (lot T2b-1a) avant, « ajoute une Poussée », qui engraissait tout le corps ; elle fait maintenant son chemin, jamais contre une rivale. Un bras plus fin tient moins (contact.js)
export const MORSURE_TIENT = 'Elle tient ici : mords un bras plus fin';
/**
 * (Décision 168 b) La même, quand seule une part détachée la touche là. La décision écrivait « Ce bout est délié : il ne mord pas. Recouds-le
 * d'abord. » ; il mord tant qu'il a du S (D2 de docs/v2/s1/contre-164.md) : la phrase garde ce qui est vrai.
 */
export const MORSURE_DELIEE = 'Ce bout est coupé de ton cœur. Recouds-le d\'abord.';
/**
 * (Décision 170 h) La même, quand une seule cellule libre sépare ton corps d'elle : leurs peaux se touchent à l'image, « ne la touche pas ici » y
 * contredisait ce qu'on voit (une fois sur deux).
 */
export const MORSURE_PRESQUE = 'Presque : il manque une cellule pour la mordre';
/**
 * (Décision 186 c) La même, quand l'aperçu sait qu'elle prendra une cellule d'ici 15 s, ton corps poussant jusqu'à elle (dix-sept sur dix-neuf mordaient,
 * docs/v2/s1/lot-s1-2c3.md, § 7, 20). Forme d'avant : « Trop loin pour mordre », toujours.
 */
export const MORSURE_ARRIVE = 'Ton corps y arrive : elle mordra d\'ici 15 s';
/**
 * (Décision 189 a) La même, tant que l'aperçu n'a pas calculé si ton corps y arrivera : ce qu'on voit, et que le reste se calcule. Forme d'avant : « Trop loin
 * pour mordre » dès l'ouverture, remplacé un instant après par « Ton corps y arrive ». La question « Remplacer quelle épingle ? » vient avant tout aperçu :
 * elle ne dit que ce qu'on voit.
 */
export const MORSURE_PAS_ICI = 'Ton corps ne la touche pas ici', MORSURE_CALCUL = `${MORSURE_PAS_ICI} : portée en calcul`;
/** Le défaut de portée d'une Morsure (defautPortee : 'loin', 'presque' ou 'delie'), en mots ; et ce que la question en dit, avant tout aperçu. */
export const DEFAUTS_MORSURE = Object.freeze({ loin: MORSURE_LOIN, presque: MORSURE_PRESQUE, delie: MORSURE_DELIEE });
export const DEFAUTS_QUESTION = Object.freeze({ ...DEFAUTS_MORSURE, loin: MORSURE_PAS_ICI });

// ---------------------------------------------------------------- les marques de la carte de fin (§ 3.3 point 7, § 3.4)

// les catégories du champ `marque` (corps.js, CATEGORIES : les 6 du profil, puis Organes) et ce qui donne chaque fait
// (marques.js), dit comme un geste réussi ; (décision 163 j) le fait 11 disait « gagné sans couper ton corps » à qui avait coupé Azur
const CATEGORIES = Object.freeze(['Réseau', 'Prédation', 'Alliance', 'Exploration', 'Sobriété', 'Apprentissage', 'Organes']);
const FAITS = Object.freeze(['', 'Fourche gardée', 'chemins courts', 'cœur remplaçable', 'cœur très remplaçable', 'Azur dévorée', 'Morsure tenue', '', 'lieu presque tout révélé',
  'gisement trouvé en explorant', '3:00 au Calme', 'sans coupe dans ton propre corps', 'cœur repu, peu de pertes', 'chemin rouvert', 'Filet tenu', 'Harpon tenu', 'Bulbe tenu', 'Azur épargnée',
  'organe actif 3:00 de suite', 'trois vocations', 'habitude acquise', 'raid paré', 'dons à une rivale', 'fusion']);
/** « Prédation + 1 : Morsure tenue » ; sans fait connu, la catégorie seule. */
export const ligneMarque = (categorie, fait) => `${CATEGORIES[categorie] ?? 'Marque'} + 1${FAITS[fait] ? ` : ${FAITS[fait]}` : ''}`;
/** Le profil de la carte de fin, par ses lignes de catégorie déjà écrites. */
export const ligneProfilFin = lignes => `Profil : ${lignes.join(' · ')}`;
