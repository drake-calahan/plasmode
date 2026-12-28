// PLASMODE v2 — ce que la page du J2 décide, sans navigateur (cahier du jalon 2, § 7.10, tâche 2 ; § 4.6 ; § 6.3 ; § 3.9 ;
// § 0.6, décisions 23, 50 et 77 g ; critère J2-37, la page). principal.js le branche sur la toile, le HUD et la boucle des
// images ; tests/page-j2.test.mjs le joue sous Node.
//
// - lireAdresse : ?banc&lieu, &campagne, &automate, &fantome, &graine (§ 3.9). Hors banc, la page joue la campagne.
// - budgetImage : pendant une pause, le fantôme reçoit le temps de l'image moins le rendu, au moins 8 ms (D8 amendée).
// - creerSeance : la campagne jouée. Ses états : 'titre' (la carte de titre du lieu), 'jeu', 'finLieu' (la carte de fin
//   d'un lieu : [Continuer] et [Rejouer] à la victoire, [Rejouer] seul à la défaite), 'finActe' (la carte « Fin de l'acte
//   I », après la pioche : [Rejouer l'acte], creerCampagne({ graine : graine + 1, lieux }), décision 77 g). Ses pauses :
//   'fantome' (un acte à fantôme attend [Confirmer]) et 'pioche' (la pioche de fin de lieu est ouverte) ; pendant une
//   pause, ticsPermis rend 0 : la page ne calcule aucun tic ; image() passe le budget de l'image au fantôme (local ou
//   complet, fantome.js) ou au fantôme de carte (apercus-cartes.js, décision 23).
// - crochetsBanc : window.__v2.fantome, pioche, campagne, observer (en lecture).
// - creerConseil : la décision du Scripté du lieu sur la trame vue, sans la soumettre (le robot du banc la joue en gestes).
// - creerAutomateMonde : &automate=expert et novice (§ 2.2, § 3.9), qui lisent le monde et jouent par la séance.
//
// Un lieu suivant change la maille (104 × 104 à Éveil, 114 × 114 ensuite) : principal.js recharge alors la page avec le bloc
// de campagne (bloc()), que creerSeance({ bloc }) relit.
import { profilFin } from '../logique/evolution/marques.js';
import {
  LIEUX_ACTE_I, LIEUX_CAMPAGNE, creerCampagne, graineDuLieu, finirLieu, ecrireBlocCampagne, lireBlocCampagne, TAILLE_BLOC_CAMPAGNE,
  ecrireBlocCampagneII, lireBlocCampagneII, TAILLE_BLOC_CAMPAGNE_II, TAILLE_BLOC_CAMPAGNE_II_V1,
} from './campagne.js';
import { creerPartie, etatPartie, avancerPartie, soumettreJoueur, retirerJoueur, choisirCarte, creerJumelle, republierTrame, mondeDe } from './partie.js';
import { lancerFantome, avancerFantome, ecrireFantome, annulerFantome, refusPrevu } from './fantome.js';
import {
  lancerFantomeCarte, avancerFantomeCarte, annulerFantomeCarte, resultatFantomeCarte, progressionCarte, POULS_FANTOME,
} from '../logique/evolution/apercus-cartes.js';
import { CAMPAGNE, titreLieu, pageDuLieu } from '../interface/textes/campagne.js';
import { POUSSEE } from '../logique/poussee.js';
import { observer } from '../interface/observer.js';
import { distancesCorps } from '../interface/vue-ecran.js';
import { classeDe } from '../interface/textes/eveil.js';
import { decide } from '../interface/automates/scripte.js';
import { politiqueEveil } from '../interface/automates/politique-eveil.js';
import { politiqueDetour, creerMemoireDetour } from '../interface/automates/politique-detour.js';
import { politiqueContact, creerMemoireContact } from '../interface/automates/politique-contact.js';
import { politiqueLampe, creerMemoireLampe } from '../interface/automates/politique-lampe.js';
import { politiqueDedale, creerMemoireDedale } from '../interface/automates/politique-dedale.js';
import { politiqueCarmin, creerMemoireCarmin } from '../interface/automates/politique-carmin.js';
import { deciderExpert, CONSTANTES_EXPERT } from './automates/expert.js';

/** Les automates du banc (§ 3.9) ; eveil et joueur restent ceux du J1. */

// Les parts de fin du profil de la campagne (offertes 6, obtenues 6), en millièmes : ce que la carte « Fin de l'acte I »
// écrit par ligneProfil (textes/acte1.js). Une fois par acte : l'allocation est celle d'un événement.
function partsDeFin(profil) {
  const s = new Float64Array(6);
  profilFin(profil, s);
  return Array.from(s, v => Math.round(1000 * v));
}
export const AUTOMATES_PAGE = Object.freeze(['inerte', 'minimal', 'eveil', 'joueur', 'scripte', 'expert', 'novice', 'ecran']);
/**
 * (Lot U1e du J3, décision 138 a) Ce que l'écran d'un lieu sait de ses données dès le tic 0, que la trame ne porte pas
 * avant leur annonce : `{ menaces }`, les menaces datées, chacune `{ genre, annonce, effet }` (tics) — les scalpels du
 * Détour (observateur `scalpel` : ses tics d'annonce et de prélèvement). La lampe du laborantin n'est pas datée (elle
 * s'annonce à la fin d'une ronde selon la Vigilance) : aucune. La page la passe au modèle du HUD (`lieuEcran`), comme les
 * notions du lieu ; l'écran ne lit pas la logique. Gelé ; sans lieu, aucune menace.
 * (décision 138 b) Et `azur` : `{ x, y }`, la cellule de départ d'Azur (la rivale de souche 2 du lieu, `rivales[k].depart`),
 * où l'écran la montre et la nomme tant qu'aucune de ses cellules n'est révélée ; null sans elle.
 */
export function ecranDuLieu(lieu) {
  const o = lieu && lieu.observateur, menaces = [];
  if (o && o.type === 'scalpel' && Array.isArray(o.annonces) && Array.isArray(o.prelevements)) {
    for (let k = 0; k < o.annonces.length && k < o.prelevements.length; k++) menaces.push(Object.freeze({ genre: 'scalpel', annonce: o.annonces[k], effet: o.prelevements[k] }));
  }
  // (lot I5-carmin, décision 144 c) les raids d'une rivale permis dès la ronde `raids.desRonde` (Carmin : 3), soit dès la
  // fin de la ronde desRonde − 1 (une ronde : RONDE_ACTE_II tics) : une menace datée, `annonce` = `effet` = ce tic, et la
  // souche de la rivale qui raide (Carmin, souche 3 : la seule qui raide à l'acte II, partie 2 § 2.8)
  const raids = lieu && lieu.raids && Number.isInteger(lieu.raids.desRonde) ? lieu.raids.desRonde : 0;
  if (raids >= 1) {
    const t = (raids - 1) * RONDE_ACTE_II;
    menaces.push(Object.freeze({ genre: 'raid', annonce: t, effet: t, souche: 3 }));
  }
  // (lot T3-6) la rivale qui annonce ses coupes : la Menace dit ce qui vient d'elle
  const coupe = lieu && lieu.coupeAnnoncee === 1 && Array.isArray(lieu.rivales) ? lieu.rivales.find(v => v && Array.isArray(v.notions) && v.notions.includes('coupe')) : undefined;
  if (coupe !== undefined) menaces.push(Object.freeze({ genre: 'coupe', souche: coupe.souche }));
  const r = lieu && Array.isArray(lieu.rivales) ? lieu.rivales.find(v => v && v.souche === 2 && v.depart) : null;
  const azur = r ? Object.freeze({ x: r.depart.x, y: r.depart.y }) : null;
  // (lot I5-carmin, 144 c) l'objectif de stock du lieu, que la trame ne porte qu'en partie (champ 44 : seuil, progrès, fin) :
  // la lettre du nutriment, la quantité, le seuil des colonies et leur nombre (les gisements à colonie du lieu)
  const ob = lieu && lieu.objectif && lieu.objectif.type === 'stock' ? lieu.objectif : null;
  const objectif = ob ? Object.freeze({
    type: 'stock', lettre: LETTRES_STOCK[ob.k] ?? '', quantite: ob.quantite, colonies: ob.colonies ?? 0, ...(ob.ouvre === undefined ? null : { ouvre: ob.ouvre }),   // (267 d) le tic où sa dernière minute s'ouvre
    nombre: Array.isArray(lieu.gisements) ? lieu.gisements.filter(g => g && g.colonie).length : 0,
  }) : null;
  // (sprint S1, lot S1-1d, § 3.4) La lampe : le gisement caché à toucher d'abord (objectif `tenir`, `toucher`) ; la trame ne porte
  // pas l'étape : l'écran la suit au champ 7 et la coche (0 sans lui)
  const toucher = lieu && lieu.objectif && lieu.objectif.type === 'tenir' && Number.isInteger(lieu.objectif.toucher) ? lieu.objectif.toucher : 0;
  // (décision 230 e, lot T3-1) le disque dont ton premier cœur doit sortir (objectif `sortie`), que la trame ne porte pas : la flèche de la sortie, et les pas qui restent (reperes.js)
  const z = lieu && lieu.objectif && lieu.objectif.type === 'sortie' ? lieu.objectif.zone : null, sortie = z ? Object.freeze({ cx: z.cx, cy: z.cy, rayon: z.rayon }) : null;
  // (décision 245 b, lot T3-3) les flocons du lieu, révélés ou non : chacun garde le même nom toute la partie (gain.js) ; `riche` : la classe que la trame lui donnera ; `depart` : celui où ton cœur commence
  const d = lieu && lieu.depart, cases = r => { let n = 0; for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y <= r * r) n++; return n; };
  const flocons = lieu && Array.isArray(lieu.gisements) ? Object.freeze(lieu.gisements.map(g => Object.freeze({ numero: g.numero, x: g.x, y: g.y, riche: classeDe((g.parCellule ?? 0) * cases(g.rayon)) === 2, ...(g.colonie ? { colonie: true } : {}), depart: !!d && Math.hypot(g.x - d.x, g.y - d.y) <= g.rayon }))) : null;
  return Object.freeze({ menaces: Object.freeze(menaces), azur, objectif, toucher, sortie, flocons });
}
/** (Contre-s1-1d.md, m1) Le trésor S qu'il faut au joueur pour pousser dans ce lieu : sa donnée, sinon 1 S (la règle, poussee.js). */
export const seuilPoussee = lieu => (lieu && lieu.tresorMinJoueur !== undefined ? lieu.tresorMinJoueur : POUSSEE.tresorMin);
/** (Lot I5-carmin) La durée d'une ronde de l'acte II, en tics (1 800 : 3:00 ; partie 4 § 2.4). */
const RONDE_ACTE_II = 1800;
const LETTRES_STOCK = Object.freeze(['S', 'P', 'M']);
/** Les modes du fantôme (§ 6.3) ; complet par défaut (décision 50). */
export const MODES_FANTOME = Object.freeze(['local', 'complet']);
/** Le budget du fantôme par image, au moins (ms, D8 amendée). */
export const BUDGET_MIN = 8;

// ---------------------------------------------------------------- la pioche (décision 92 d ; 93 c du J2, contre-d92 défaut 5)

/**
 * Les chiffres d'arène des cartes de la pioche (assets/pioche/chiffres.json, tools/pioche-cartes.mjs) : des données hors
 * de src/logique/, lues par l'écran comme les planches ; null si la lecture échoue (les cartes s'écrivent sans).
 * `lire` : fetch (une fonction de même forme dans les essais).
 */
export async function chargerChiffresPioche(lire = globalThis.fetch) {
  try {
    const r = await lire(new URL('../../assets/pioche/chiffres.json', import.meta.url));
    return r && r.ok ? await r.json() : null;
  } catch { return null; }
}
/**
 * (Lot I4, décision 116 e) La table des contre-allèles de J3-26 (assets/arene/contres.json, écrite au lot E7) : null
 * tant qu'elle manque ou ne se lit pas ; principal.js la passe à creerSeance({ contres }).
 */
export async function chargerContres(lire = globalThis.fetch) {
  try {
    const r = await lire(new URL('../../assets/arene/contres.json', import.meta.url));
    return r && r.ok ? await r.json() : null;
  } catch { return null; }
}
/**
 * L'action [Fantôme 10 pouls] de la page : la carte `k` au focus sans l'ouvrir en grand (la carte, puis [Fermer]), puis
 * le fantôme de carte de la séance ; sa barre et son résultat s'écrivent sur la petite carte.
 */
export const fantomeCarteDe = (controle, seance) => k => { controle.bouton('carte', k); controle.bouton('fermer'); seance.lancerFantomeCarte(k); };

const maintenant = typeof performance !== 'undefined' && performance && typeof performance.now === 'function' ? () => performance.now() : () => Date.now();

// ---------------------------------------------------------------- l'adresse

/**
 * L'adresse de la page (§ 3.9) : `{ banc, mesure, lieu, campagne, automate, fantome, graine }`. `recherche` : la chaîne
 * de location.search ou un URLSearchParams. Une valeur inconnue de lieu, automate, fantome ou graine est refusée
 * (RangeError). Hors banc, campagne vaut vrai, sauf à un lieu de l'acte II nommé, joué seul ; au banc, elle se demande par &campagne=1.
 */
/**
 * (Lot I5-dédale, J3-99 pour Le dédale) Les lieux de l'acte II livrés à l'écran : l'adresse les admet (&lieu=), la séance
 * les joue seuls, et [Continuer] mène à l'un d'eux seulement. Chaque lot I5 y ajoute son lieu.
 */
export const LIEUX_ECRAN_ACTE_II = Object.freeze(['carmin', 'dedale']);
const LIEUX_ECRAN = Object.freeze([...LIEUX_ACTE_I, ...LIEUX_ECRAN_ACTE_II]);
/**
 * (Lot I5-carmin ; décision 144 d) Les lieux de l'acte II jouables seuls au banc (&banc&lieu=), pas encore livrés : la
 * campagne ne les joue pas, et hors banc l'adresse les refuse. Aucun aujourd'hui : Carmin, jugé (T3-6, § 20), est livré.
 */
export const LIEUX_BANC_ACTE_II = Object.freeze([]);
/**
 * (Lot I5-carmin ; décision 144 c) Les lieux joués à la grammaire d'U1 (panneaux Objectif et Menace, bulles, légendes) :
 * ceux de l'acte I, et Carmin ; Le dédale garde l'écran de son I5 (au directeur).
 */
export const LIEUX_U1 = Object.freeze([...LIEUX_ACTE_I, 'carmin', 'dedale']);
export const grammaireU1 = nom => LIEUX_U1.includes(nom);
/**
 * (Lot I5-carmin-b ; m2 de contre-i5-carmin) La règle de la page pour le lieu du rang `rang` (j2 : la page du J2) :
 * `{ acteII, u1, rencontres, lieuEcran, portraitU1 }` — un lieu de l'acte II ; la grammaire d'U1 (l'acte I, et Carmin :
 * grammaireU1) ; les bulles de première rencontre et les données du lieu à l'écran (ecranDuLieu), au J2 sous U1 ; (décision
 * 145 h, D8 d'I5-carmin) les panneaux Objectif et Menace d'U1 aussi en portrait, à l'acte II sous U1 (Carmin ; le portrait de
 * l'acte I garde sa disposition, décision 128). principal.js lit cette règle.
 */
export function reglesPage({ j2 = true, rang = 0 } = {}) {
  const acteII = j2 && rang >= LIEUX_ACTE_I.length;
  const u1 = !j2 || !acteII || grammaireU1(LIEUX_CAMPAGNE[rang]);
  return Object.freeze({ acteII, u1, rencontres: j2 && u1, lieuEcran: j2 && u1, portraitU1: acteII && u1 });
}
/**
 * (Lot I5-carmin) La porte de la page du carnet, lue de la porte de la campagne : le sort d'Azur (jour 5, pageJour5) et
 * lampeEvitee (jour 7, pageJour7) ; sans porte, Azur vivante et la lampe non évitée.
 */
export function portePageDe(porte) {
  const s = porte && porte.azur ? porte.azur.sort : null;
  return { sort: s, azurVivante: s !== 'devoree' && s !== 'eteinte', lampeEvitee: porte && porte.lampeEvitee ? 1 : 0 };
}
/**
 * Un lieu de l'acte II livré à l'écran, au rang r de la campagne ; (lot L3, tâche 4) `livres` : les lieux de l'acte II
 * livrés à l'écran (LIEUX_ECRAN_ACTE_II par défaut ; la séance le reçoit, les essais de la décision 144 d le posent).
 */
const acteIIEcran = (r, livres = LIEUX_ECRAN_ACTE_II) => r >= LIEUX_ACTE_I.length && livres.includes(LIEUX_CAMPAGNE[r]);
/**
 * (Lot I5-dédale, Choix C5 ; reprise après la contre-épreuve, m1) La page sauve-t-elle le lieu du rang r (périodiquement, à
 * l'entrée, à la page cachée) ? Un lieu de l'acte I, oui ; un lieu de l'acte II, non : la sauvegarde du J2 écrit le bloc du
 * J2, qui ne relit pas un rang de l'acte II ; le conteneur de l'acte II et la reprise sont de J3-99, avec I5-etau.
 * principal.js lit cette règle.
 */
export const sauvegardeLieu = r => r < LIEUX_ACTE_I.length;
/**
 * (Lot L2-5, décision 119 e) La raison pour laquelle le crochet de banc `sauver()` refuse, ou null s'il sauve : en mode
 * fil (lot C4) ; au J2, à un lieu que la page ne sauve pas (sauvegardeLieu : l'acte II, Choix C5) — au lieu d'écrire un
 * bloc du J2 qui ne relit pas ce rang.
 */
export function refusSauver({ fil = false, j2 = false, rang = 0 } = {}) {
  if (fil) return 'fil : pas de sauvegarde en mode fil (lot C4)';
  if (j2 && !sauvegardeLieu(rang)) return 'acte II : pas de sauvegarde (Choix C5, décision 119 e)';
  return null;
}

export function lireAdresse(recherche) {
  const q = recherche instanceof URLSearchParams ? recherche : new URLSearchParams(typeof recherche === 'string' ? recherche : '');
  const banc = q.has('banc'), mesure = q.has('mesure');
  const lieu = q.get('lieu') || null;
  if (lieu !== null && !LIEUX_ECRAN.includes(lieu) && !(banc && LIEUX_BANC_ACTE_II.includes(lieu))) throw new RangeError(`adresse : lieu « ${lieu} » inconnu (${LIEUX_ECRAN.join(', ')})`);
  const automate = q.get('automate') || 'inerte';
  if (!AUTOMATES_PAGE.includes(automate)) throw new RangeError(`adresse : automate « ${automate} » inconnu (${AUTOMATES_PAGE.join(', ')})`);
  const fantome = q.get('fantome') || 'complet';
  if (!MODES_FANTOME.includes(fantome)) throw new RangeError(`adresse : fantôme « ${fantome} » inconnu (local, complet)`);
  let graine = 1;
  if (q.has('graine') && q.get('graine') !== '') {
    graine = Number(q.get('graine'));
    if (!(Number.isInteger(graine) && graine >= 1 && graine <= 0xffffffff)) throw new RangeError(`adresse : graine « ${q.get('graine')} » (un entier ≥ 1)`);
  }
  // hors banc, un lieu de l'acte II nommé se joue seul : il ne se sauve pas (sauvegardeLieu), la partie gardée ne risque rien
  const campagne = banc ? q.has('campagne') && q.get('campagne') !== '0' : !LIEUX_ECRAN_ACTE_II.includes(lieu);
  return { banc, mesure, lieu, campagne, automate, fantome, graine };
}

/**
 * Le temps d'affichage de la page (s), que lisent le carnet, les bulles et les légendes : `image(rdt)` à chaque image, `tic(tic)`
 * à chaque trame lue ; chacune rend le temps. Celui des images, ou, `enTics` vrai (au banc, « &temps=tics » ; corrections de
 * S1-1f, m6), celui des tics joués, 0,1 s chacun : ce que montre un relevé ne dépend plus de la vitesse du rendu. Un tic qui
 * recule (un lieu neuf) ne le fait pas reculer.
 */
export function creerTempsAffiche(enTics = false) {
  let temps = 0, vu = -1;
  return {
    image(rdt) { if (!enTics) temps += rdt; return temps; },
    tic(tic) { if (enTics) { if (vu >= 0 && tic > vu) temps += (tic - vu) / 10; vu = tic; } return temps; },
  };
}

/** Le budget du fantôme pour une image : l'intervalle entre deux images moins le rendu, au moins 8 ms (§ 6.3). */
export function budgetImage(intervalle, rendu) {
  const i = Number.isFinite(intervalle) ? intervalle : 0, r = Number.isFinite(rendu) ? Math.max(0, rendu) : Infinity;
  const b = i - r;
  return b > BUDGET_MIN ? b : BUDGET_MIN;
}

// ---------------------------------------------------------------- la séance

/**
 * La campagne jouée par la page. Options : `lieux` (les données des quatre lieux, par nom) ; `graine` (de la campagne, ou
 * du lieu joué seul) ; `campagne` (vrai : du rang 0) ; `lieu` (le lieu joué seul au banc : sa graine est `graine`, sans
 * état porté ; les lieux suivants sont ceux de la campagne de cette graine) ; `bloc` (un bloc de campagne à relire, au
 * rechargement) ; `partie` (une partie restaurée, celle du rang du bloc) ; `titre` (vrai : la carte de titre d'abord) ;
 * `fantome` ('local' | 'complet') ; `journal(rang)` (un journal à rejouer au banc) ; `horloge` (ms) ; `poulsCarte` (10, ou
 * 5 au repli du fantôme de carte lent) ; `seul` (avec un bloc : la graine du lieu de son rang joué seul, après un
 * rechargement de [Rejouer] au banc) ; `contres` (lot I4, décision 116 e : la table des contre-allèles de J3-26, que
 * principal.js charge d'assets/arene/contres.json, null sans elle), donnée à la campagne et à la partie de chaque rang.
 * (Lot L3, tâche 4 ; décision 144 d) `livres` : les lieux de l'acte II livrés à l'écran (LIEUX_ECRAN_ACTE_II par défaut).
 * La campagne passe de La lampe au rang 4 (Carmin) seulement s'il est livré à l'écran et que ses données sont là : la
 * carte « Fin de l'acte I » offre alors [Continuer] avant [Rejouer l'acte]. Après un lieu de l'acte II gagné dans la
 * campagne, [Continuer] mène au rang suivant seulement s'il est livré (et ses données là) ; sinon la carte de fin porte
 * `aSuivre` (la carte « à suivre », [Rejouer] seul). Aucun rang ne saute un lieu non livré. Un lieu joué seul au banc
 * n'a pas de carte « à suivre » (`aSuivre` faux).
 */
export function creerSeance({
  lieux, graine = 1, campagne = false, lieu = null, bloc = null, partie = null, titre = false, fantome = 'complet',
  journal = null, horloge = maintenant, poulsCarte = POULS_FANTOME, seul: graineSeule = null, contres = null,
  livres = LIEUX_ECRAN_ACTE_II,
} = {}) {
  if (!lieux || typeof lieux !== 'object') throw new TypeError('séance : les données des lieux manquent');
  if (!MODES_FANTOME.includes(fantome)) throw new RangeError(`séance : fantôme « ${fantome} » inconnu`);
  if (!Array.isArray(livres)) throw new TypeError('séance : `livres`, une liste de lieux de l\'acte II');
  // (lot L3, tâche 4 ; décision 144 d) le rang r est-il un lieu de l'acte II livré à l'écran, ses données là ?
  const ecranII = r => acteIIEcran(r, livres), suivantLivre = r => ecranII(r) && !!lieux[LIEUX_CAMPAGNE[r]];
  let c, seul = -1;   // seul : le rang joué seul (graine donnée, sans état porté), −1 sinon
  if (bloc !== null) {
    const b = bloc instanceof Uint8Array ? bloc : new Uint8Array(bloc), v = new DataView(b.buffer, b.byteOffset, b.byteLength);
    // (lot I5-dédale) le bloc de l'acte II d'un lieu de l'acte II livré à l'écran ; sinon celui du J2. (lot E3, décision
    // 97 d) le bloc de l'acte II se reconnaît à sa taille : 79 octets (version 2) ou 72 (version 1, avant E3)
    const acteII = b.byteLength === TAILLE_BLOC_CAMPAGNE_II || b.byteLength === TAILLE_BLOC_CAMPAGNE_II_V1;
    c = acteII ? lireBlocCampagneII(v, 0, { lieux }) : lireBlocCampagne(v, 0, { lieux });
    c.contres = contres;   // (lot I4, décision 116 e) la table des contre-allèles, hors du bloc comme les lieux
    if (Number.isInteger(graineSeule) && graineSeule >= 1) { graine = graineSeule; seul = c.rang; }
  } else {
    c = creerCampagne({ graine, lieux, contres });
    if (lieu !== null && !campagne) {
      const r = LIEUX_ECRAN.includes(lieu) || LIEUX_BANC_ACTE_II.includes(lieu) ? LIEUX_CAMPAGNE.indexOf(lieu) : -1;
      if (r < 0) throw new RangeError(`séance : lieu « ${lieu} » inconnu`);
      c.rang = r; seul = r;
    }
  }
  let P = null, J = null, etat = titre ? 'titre' : 'jeu', carte = null;
  let F = null, H = null;   // poignées du fantôme et du fantôme de carte
  const resultat = { de: null, r: null, texte: null };   // le résultat du fantôme de carte H, et sa ligne
  const vu = { pioche: false, ticsPendantPioche: 0 };
  const stats = {
    fantome: { statut: 'aucun', mode: fantome, t0: 0, duree: 0, images: 0, budget: 0, somme: 0 },
    carte: { carte: -1, t0: 0, duree: 0, images: 0, budget: 0, somme: 0, fini: false, publie: false },
  };
  const bitsCarte = { bits: null };

  function nouvellePartie() {
    const nom = LIEUX_CAMPAGNE[c.rang], d = lieux[nom];
    if (!d) throw new TypeError(`séance : les données du lieu « ${nom} » manquent`);
    const j = journal !== null ? journal(c.rang) ?? [] : [];
    // (comme partieDuLieu de campagne.js, avec le journal du banc) ; un lieu joué seul : la graine donnée, sans porte
    // (lot I4, décision 116 e) la table des contre-allèles, comme partieDuLieu (J3-26)
    const options = c.rang === seul ? { graine, journal: j } : { graine: graineDuLieu(c.graine, c.rang), porte: c.porte, journal: j, contres: c.contres ?? null };
    P = creerPartie(d, options); J = null; F = null; H = null; carte = null;
    stats.fantome.statut = 'aucun'; stats.carte.carte = -1; stats.carte.fini = false;
  }
  if (partie !== null) P = partie; else nouvellePartie();

  const piocheOuverte = () => { const E = mondeDe(P).etatJ2; return !!E && !!E.pioche && E.pioche.etat === 1; };
  const portePage = () => portePageDe(c.porte);

  function finirCarteFantome() {
    if (H === null) return;
    annulerFantomeCarte(H); H = null; stats.carte.carte = -1; stats.carte.fini = false;
  }

  const S = {
    etat: () => etat,
    partie: () => P,
    campagne: () => c,
    rang: () => c.rang,
    /** La graine du lieu joué seul au rang courant (banc), sinon null. */
    graineSeule: () => (seul === c.rang ? graine : null),
    carte: () => carte,
    vu: () => vu,
    stats: () => stats,
    /**
     * La carte de titre du lieu courant (textes/campagne.js) ; (lot I5-dédale) `notions` : les notions et les aides du lieu
     * (ses données), que l'aide des gestes lit (textes/acte2.js, aideGestes) ; (lot U1d, U1-14) `pioche` : le lieu a une
     * pioche (son champ `pioche`), que l'aide lit aussi.
     */
    carteTitre() {
      const r = c.rang, d = lieux[LIEUX_CAMPAGNE[r]] ?? {};
      const notions = [...(Array.isArray(d.notions) ? d.notions : []), ...(Array.isArray(d.aides) ? d.aides : [])];
      return { rang: r, lieu: CAMPAGNE[r].lieu, titre: titreLieu(r), question: CAMPAGNE[r].question, page: pageDuLieu(r, portePage()), boutons: ['commencer'], notions, pioche: d.pioche === true };
    },
    commencer() { if (etat === 'titre') etat = 'jeu'; },
    /** 'fantome', 'pioche' ou null. */
    pause() { return F !== null ? 'fantome' : piocheOuverte() ? 'pioche' : null; },
    /** Les tics que la page peut jouer à cette image : n en jeu, 0 pendant une pause ou hors du jeu. */
    ticsPermis(n) { return etat !== 'jeu' || F !== null || piocheOuverte() ? 0 : n; },
    /**
     * Une image de pause (`e` : { intervalle, rendu }, ms) : le budget de l'image au fantôme, ou au fantôme de carte
     * pendant la pioche ; aucun tic. Rend le budget passé (0 hors pause).
     */
    image(e) {
      if (F !== null) {
        const b = budgetImage(e.intervalle, e.rendu), s = stats.fantome;
        const R = avancerFantome(F, b);
        s.budget = b; s.somme += b; s.images++;
        ecrireFantome(P, F);
        if (R.fini && s.statut === 'calcul') { s.statut = 'pret'; s.duree = horloge() - s.t0; }
        return b;
      }
      if (!piocheOuverte()) return 0;
      vu.pioche = true;
      const m = mondeDe(P), t0 = m.tic;
      avancerPartie(P, 0);   // un choix du journal à ce tic (rejeu du banc) ; aucun tic
      vu.ticsPendantPioche += m.tic - t0;
      if (H === null || !piocheOuverte()) return 0;
      const b = budgetImage(e.intervalle, e.rendu), s = stats.carte;
      if (!s.fini) {
        const R = avancerFantomeCarte(H, b, horloge);
        s.budget = b; s.somme += b; s.images++;
        if (R.fini) { s.fini = true; s.duree = horloge() - s.t0; }
      }
      if (s.fini && !s.publie) {
        // l'aperçu du fantôme fini : ses codes de ΔD aux bits 3 à 10 du champ 22
        const r = resultatFantomeCarte(H);
        bitsCarte.bits = r.bits; republierTrame(P, { carte: bitsCarte }); s.publie = true;
      } else if (!s.fini) republierTrame(P);   // la barre de progression (champ 30)
      return b;
    },
    /** La carte de fin, si la partie vient de finir (hors pause de pioche) ; sinon null. */
    issue() {
      if (etat !== 'jeu' || F !== null || piocheOuverte()) return null;
      const e = etatPartie(P);
      if (e.etat === 'enCours') return null;
      finirCarteFantome();
      if (e.etat === 'gagne' && c.rang === LIEUX_ACTE_I.length - 1) {
        finirLieu(c, P);
        const p = c.porte, x = p.expressionEnAttente;
        // (lot L3, tâche 4 ; décision 144 d) [Continuer] vers Carmin (rang 4) dès qu'il est livré à l'écran ; jamais au-delà
        const boutons = suivantLivre(LIEUX_ACTE_I.length) ? ['continuer', 'rejouerActe'] : ['rejouerActe'];
        carte = { genre: 'acte', sort: p.azur.sort ?? 'sans', profil: partsDeFin(p.profil), locus: x ? x.locus : null, allele: x ? x.allele : null, boutons };
        etat = 'finActe';
        return carte;
      }
      const victoire = e.etat === 'gagne';
      // (lot I5-dédale) après un lieu de l'acte II, [Continuer] seulement vers un lieu livré à l'écran dont les données sont
      // là (Choix : après Le dédale, L'étau ne l'est pas encore) ; l'acte I inchangé
      const suite = c.rang < LIEUX_ACTE_I.length || suivantLivre(c.rang + 1);
      // (lot L3, tâche 4 ; décision 144 d) la carte « à suivre » : un lieu de l'acte II gagné dans la campagne, le rang
      // suivant non livré à l'écran ; pas au banc (un lieu joué seul)
      const aSuivre = victoire && !suite && c.rang !== seul;
      carte = { genre: 'lieu', victoire, cause: e.cause, tic: e.tic, pic: e.pic, rang: c.rang, aSuivre, boutons: victoire && suite ? ['continuer', 'rejouer'] : ['rejouer'] };
      etat = 'finLieu';
      return carte;
    },
    /**
     * [Continuer] (victoire) : l'état porté passe, le lieu suivant attend sur sa carte de titre. (Lot L3, tâche 4 ;
     * décision 144 d) Depuis la carte « Fin de l'acte I » qui l'offre : Carmin (le rang 4, déjà atteint par finirLieu).
     */
    continuer() {
      if (etat === 'finActe' && carte && carte.boutons.includes('continuer')) { seul = -1; nouvellePartie(); etat = 'titre'; return; }
      if (etat !== 'finLieu' || !carte || !carte.victoire) throw new RangeError('séance : [Continuer] suit une victoire');
      if (!carte.boutons.includes('continuer')) throw new RangeError('séance : aucun lieu suivant livré à l\'écran');
      finirLieu(c, P); seul = -1;
      nouvellePartie(); etat = 'titre';
    },
    /** [Rejouer] : le lieu à son état d'entrée ; une défaite compte un essai. */
    rejouer() {
      if (etat !== 'finLieu') throw new RangeError('séance : [Rejouer] suit une carte de fin de lieu');
      if (!carte.victoire) finirLieu(c, P);
      nouvellePartie(); etat = 'jeu';
    },
    /** [Rejouer l'acte] : une campagne neuve, graine + 1 (décision 77 g), génome sauvage, sur la carte de titre d'Éveil. */
    rejouerActe() {
      c = creerCampagne({ graine: c.graine + 1 > 0xffffffff ? 1 : c.graine + 1, lieux, contres }); seul = -1;
      nouvellePartie(); etat = 'titre';
    },
    /**
     * Le bloc de campagne (TAILLE_BLOC_CAMPAGNE octets) ; (lot I5-dédale) au rang d'un lieu de l'acte II livré à l'écran, le
     * bloc de l'acte II (TAILLE_BLOC_CAMPAGNE_II octets), que creerSeance({ bloc }) relit par sa taille.
     */
    bloc() {
      if (ecranII(c.rang)) {
        const b = new Uint8Array(TAILLE_BLOC_CAMPAGNE_II);
        ecrireBlocCampagneII(c, new DataView(b.buffer), 0);
        return b;
      }
      const b = new Uint8Array(TAILLE_BLOC_CAMPAGNE);
      ecrireBlocCampagne(c, new DataView(b.buffer), 0);
      return b;
    },
    /** (Décision 254 b 4, lot T2b-20) La réponse de la règle à la commande `c`, avant qu'elle parte, comme si `sans`, encore en attente, était reprise : null, ou le refus `{ raison, detail }` (refusPrevu). Sans réponse pendant un aperçu, qui dit déjà le sien, ni hors du jeu. */
    juger: (c, sans = null) => (etat !== 'jeu' || F !== null || piocheOuverte() ? null : refusPrevu(P, c, sans)),
    /** Une commande du joueur ; le choix de la pioche ({ type : 'pioche', carte }) passe par choisirCarte. */
    soumettre(commande) {
      if (commande !== null && typeof commande === 'object' && commande.type === 'pioche') {
        finirCarteFantome();
        const { type, org, ...choix } = commande; void type; void org;
        return choisirCarte(P, choix);
      }
      soumettreJoueur(P, commande);
      return true;
    },
    /** Reprend une commande du joueur que son tic n'a pas encore jouée (partie.js) ; rend vrai si elle attendait. */
    retirer: commande => retirerJoueur(P, commande),
    /** Le focus de la pioche, ou un choix ({ focus } | { carte } | { passer }). */
    choisir(choix) { if (choix && (choix.carte !== undefined || choix.passer !== undefined)) finirCarteFantome(); return choisirCarte(P, choix); },
    lancerFantome(commande) {
      F = lancerFantome(P, commande, { mode: fantome });
      const s = stats.fantome;
      s.statut = 'calcul'; s.t0 = horloge(); s.duree = 0; s.images = 0; s.budget = 0; s.somme = 0;
      ecrireFantome(P, F);
    },
    annulerFantome() {
      if (F === null) return;
      annulerFantome(F); ecrireFantome(P, F); F = null; stats.fantome.statut = 'aucun';
    },
    /** [Confirmer] : la commande est soumise par le contrôle ; la pause se lève. */
    confirmerFantome() { F = null; stats.fantome.statut = 'aucun'; },
    /** [Fantôme 10 pouls] sur la carte k de la pioche ; rend false hors pioche ou pour une carte sans fantôme. */
    lancerFantomeCarte(k) {
      if (!piocheOuverte()) return false;
      finirCarteFantome();
      if (J === null) J = creerJumelle(P);
      const h = lancerFantomeCarte(J.monde, mondeDe(P), k, { pouls: poulsCarte });
      if (h === null) return false;
      H = h;
      const s = stats.carte;
      s.carte = k; s.t0 = horloge(); s.duree = 0; s.images = 0; s.budget = 0; s.somme = 0; s.fini = false; s.publie = false;
      republierTrame(P);
      return true;
    },
    /** Un toucher pendant le calcul : le fantôme de carte s'arrête, sans trace. */
    annulerFantomeCarte() { finirCarteFantome(); if (piocheOuverte()) republierTrame(P); },
    /**
     * Le résultat du fantôme de carte fini, sinon null. Fait une fois par fantôme (contre-épreuve du lot C2 : la page le
     * lit à chaque redessin, qui n'alloue rien).
     */
    resultatCarte() {
      if (H === null || !stats.carte.fini) return null;
      if (resultat.de !== H) { resultat.de = H; resultat.r = resultatFantomeCarte(H); resultat.texte = null; }
      return resultat.r;
    },
    /** La ligne du résultat sous la carte (« 60 s : + 1,2 S/pouls · + 3 cellules »), faite une fois, sinon null. */
    texteResultatCarte() {
      const r = S.resultatCarte();
      if (r === null) return null;
      if (resultat.texte === null) {
        resultat.texte = `${6 * r.pouls} s : ${r.surplus >= 0 ? '+' : '−'} ${Math.abs(r.surplus).toFixed(1).replace('.', ',')} S/pouls · ${r.cellules >= 0 ? '+' : '−'} ${Math.abs(r.cellules)} cellules`;
      }
      return resultat.texte;
    },
  };
  return S;
}

// ---------------------------------------------------------------- les crochets du banc

/**
 * window.__v2.fantome, pioche, campagne, observer (§ 3.9), en lecture. `vue()` : la vue de la dernière trame lue ;
 * `ecran()` : l'écran pour observer (caméra, états du contrôle).
 */
export function crochetsBanc({ seance, vue = () => null, ecran = () => ({}) }) {
  const S = seance;
  return {
    /** `{ statut ('aucun' | 'calcul' | 'pret'), mode, duree (ms, du lancement à la fin), images, budget, budgetMoyen }`. */
    fantome() {
      const s = S.stats().fantome;
      return { statut: s.statut, mode: s.mode, duree: s.duree, images: s.images, budget: s.budget, budgetMoyen: s.images ? s.somme / s.images : 0 };
    },
    /** `{ ouverte, cartes: [{ locus, allele }], focus, progression, carte, budget, budgetMoyen, duree, fantome }`. */
    pioche() {
      const m = mondeDe(S.partie()), Pi = m.etatJ2 && m.etatJ2.pioche ? m.etatJ2.pioche : null, s = S.stats().carte, r = S.resultatCarte();
      return {
        ouverte: !!Pi && Pi.etat === 1, cartes: Pi ? Pi.cartes.map(c => ({ locus: c.locus, allele: c.allele })) : [], focus: Pi ? Pi.focus : -1,
        progression: progressionCarte(m), carte: s.carte, budget: s.budget, budgetMoyen: s.images ? s.somme / s.images : 0, duree: s.duree, images: s.images,
        fantome: r ? { pouls: r.pouls, surplus: r.surplus, cellules: r.cellules } : null,
      };
    },
    /** `{ rang, lieu, graine, essais, porte, etat }`. */
    campagne() {
      const c = S.campagne();
      return { rang: c.rang, lieu: LIEUX_CAMPAGNE[c.rang] ?? null, graine: c.graine, essais: c.essais, porte: c.porte ? JSON.parse(JSON.stringify(c.porte)) : null, etat: S.etat() };
    },
    /** observer(vue, écran) : ce que l'écran montre (src/interface/observer.js). */
    observer() { const v = vue(); return v ? observer(v, { j2: true, ...ecran() }) : null; },
  };
}

// ---------------------------------------------------------------- le conseil du Scripté

function politiqueDe(nom, options) {
  switch (nom) {
    case 'eveil': return (vue, d, s) => (vue.tic % 60 === 59 ? politiqueEveil(vue, d, s) : (s.length = 0));
    case 'detour': { const m = creerMemoireDetour(); return (vue, d, s) => politiqueDetour(vue, d, s, m); }
    case 'contact': { const m = creerMemoireContact(options); return (vue, d, s) => politiqueContact(vue, d, s, m); }
    case 'lampe': { const m = creerMemoireLampe(options); return (vue, d, s) => politiqueLampe(vue, d, s, m); }
    // (lot I5-dédale) le Scripté du Dédale (lot L2 ; tools/automates/scriptes.mjs le joue de même)
    case 'dedale': { const m = creerMemoireDedale(options); return (vue, d, s) => politiqueDedale(vue, d, s, m); }
    // (lot I5-carmin) le Scripté de Carmin (lot L3 ; tools/automates/scriptes.mjs le joue de même), pour le banc
    case 'carmin': { const m = creerMemoireCarmin(options); return (vue, d, s) => politiqueCarmin(vue, d, s, m); }
    default: throw new RangeError(`conseil : Scripté inconnu « ${nom} »`);
  }
}

/**
 * Le Scripté du lieu `nom` sur la trame vue, sans rien soumettre (tools/automates/scriptes.mjs le joue à l'arène) :
 * `decider(vue, pioche)` rend ses commandes (copiées) au tic 0, aux fins de pouls et pioche ouverte, null aux autres tics.
 * À appeler une fois par trame lue, dans l'ordre des tics : la mémoire du Scripté suit ce qu'il a vu.
 */
/**
 * (Lot I5-carmin-b ; D1 d'I5-carmin, décision 145 h) Le Scripté décide-t-il au chargement de la page ? Oui sur la trame du
 * tic 0, comme l'arène (tools/automates/scriptes.mjs décide sur la trame du tic 0) ; une partie reprise plus tard est laissée
 * à la boucle (principal.js, jouerTic). principal.js l'appelle une fois, la trame du tic 0 prise.
 */
export const decideAuChargement = (conseil, vue) => conseil !== null && conseil !== undefined && vue !== null && vue !== undefined && vue.tic === 0;
export function creerConseil(nom, options = {}) {
  const decider = politiqueDe(nom, options), sortie = [];
  let distances = null;
  return {
    nom,
    decider(vue, pioche = false) {
      if (!decide(vue.tic) && !pioche) return null;
      if (distances === null || distances.length < vue.N) distances = new Int32Array(vue.N);
      distancesCorps(vue, distances);
      const n = decider(vue, distances, sortie);
      return sortie.slice(0, n).map(c => ({ ...c }));
    },
  };
}

// ---------------------------------------------------------------- l'expert et le novice (&automate=expert|novice)

/**
 * L'expert (horizon 10 pouls) ou le novice (horizon 1) du § 2.2, pour l'organisme 1, sur la page du banc ; null pour un
 * autre automate. `jouer(P, soumettre)`, appelé avant chaque tic : à la fin d'un pouls (monde.tic ≡ 0 mod 60, après le tic
 * ≡ 59 ; une fois par tic), partie en cours et pioche fermée, il décide sur le monde (deciderExpert) et passe sa commande à
 * `soumettre` — la séance, qui l'inscrit au journal de la partie comme une commande du joueur : la sauvegarde et le rejeu
 * la retrouvent. La pioche reste au joueur (l'expert ne la joue pas ; expert.js, en-tête). Rend la commande, ou null.
 */
export function creerAutomateMonde(nom) {
  if (nom !== 'expert' && nom !== 'novice') return null;
  const horizon = nom === 'novice' ? 1 : CONSTANTES_EXPERT.horizon, options = { horizon };
  let dernier = -1;
  return {
    nom, horizon,
    jouer(P, soumettre) {
      const m = mondeDe(P), tic = m.tic;
      if (tic === 0 || tic % 60 !== 0 || tic === dernier) return null;
      const e = etatPartie(P);
      if (e.etat !== 'enCours' || e.pioche) return null;
      dernier = tic;
      const c = deciderExpert(m, 1, options);
      if (c === null) return null;
      const { org, ...commande } = c; void org;
      soumettre(commande);
      return commande;
    },
  };
}
