// PLASMODE v2 — les mots des signes de la carte (lot T2b-4, décisions 204 et 206) : ce que dit la souris au repos, le doigt posé ou la feuille de ce qui est dessiné. Une phrase
// par état ; aucun ne s'écrit plus sur la carte. Tous les temps en secondes (206 b, 4).
import { combat, phraseArret, phraseAttente, suse, secondDans, SECOND_TOUCHE, DUREE_PLAIE } from './ressenti.js';
import { nomSouche, deSouche, epingleDans, vientManger, ACTIONS, COEUR_PAS_EN_VUE, MOT_MERCI, signeEntier } from './acte1.js';
import { motParade, paradeAnnonce } from './parades.js';
import { etiquetteOrdre, phraseCoupure, phraseFaim } from './eveil.js';
import { insecable } from './typographie.js';
import { ligneDuBras, estDouce, phraseDouce } from './mots-bras.js';
import { GENRES_INTENTION as G, TYPE_MORSURE } from '../lecteur-trame.js';

/** Un combat (ressenti.js, modele.combats) : qui perd, contre quoi, et en combien de temps au plus. */
export const phraseCombat = q => `${combat(q)}.`;
/** Deux corps se touchent, et personne n'y perd. */
export const frontCalme = souche => `Tu touches ${nomSouche(souche)} ici : personne n'y perd.`;

// ---------------------------------------------------------------- ce qu'Azur annonce
const COUPES = new Map();
/** La seule alerte écrite sur la carte : « Azur te coupe dans 6 s » (244 ; forme d'avant : « Coupe d'Azur dans 6 s »). Une chaîne par seconde, gardée : un redessin n'en refait pas. */
export function motCoupe(souche, secondes) {
  const cle = 1000 * souche + secondes; let t = COUPES.get(cle);
  if (t === undefined) COUPES.set(cle, t = epingleDans(G.coupeEtrangere, souche, 10 * secondes));
  return t;
}
/**
 * (Décision 208 b, 1) Un nombre porte son mot : ce qui s'éteint, ton cœur qui part, et sa coupe là où la phrase n'a pas de place. Une chaîne par seconde, faite une fois ;
 * la carte ne les écrit que dans les dix dernières secondes.
 */
const comptes = (nom, max = 30) => { const L = Array.from({ length: max + 1 }, (_, n) => insecable(`${nom} : ${n} s`)); return s => L[Math.max(0, Math.min(max, s))]; };
export const motExtinction = comptes('Appel s\'éteint'), motMorsure = comptes('Morsure s\'éteint');
/** (Décision 241) Un compte à rebours dit ce qui vient, et dans combien : un seul tour de phrase. Formes d'avant : « naît : 8 s », « part : 5 s », et rien pour sa merci. */
const rebours = (nom, max = 30) => { const L = Array.from({ length: max + 1 }, (_, n) => insecable(`${nom} dans ${n} s`)); return s => L[Math.max(0, Math.min(max, s))]; };
export const motDepart = rebours('Ton cœur part'), MOT_SUCRE = insecable('Peu de sucre'), MOT_SECOND = insecable('Ton second cœur'), motMonSecond = rebours('Ton second cœur'), motSecondCourt = rebours('Second cœur'), motCoupeCourt = rebours('Te coupe');
const SECONDS = new Map();
/** (238 b) La part d'une rivale qui attend un second cœur, dans `secondes` ; tenue au contact, son attente recommence (210-3), et aucun compte ne court. */
export function motSecond(souche, secondes) { let t = SECONDS.get(souche); if (t === undefined) SECONDS.set(souche, t = rebours(`Second cœur ${deSouche(nomSouche(souche))}`)); return t(secondes); }
/** (relecture du 27/12, 249 c) Le titre de sa bulle, la première fois ; `souche` : 0, la tienne. Forme d'avant : « Cœur creux dans un anneau », le nom du dessin, que garde la légende : trois lecteurs sur quatre cherchaient l'anneau, et trouvaient l'enceinte. */
export const titreSecond = souche => (souche > 0 ? `Second cœur ${deSouche(nomSouche(souche))}` : 'Ton second cœur');
/** (249 a, 2) Tu touches cette part : son second cœur n'y naît pas. Sans la place du mot, pas de signe ; forme d'avant : un mot plus court, « Garde le contact ». */
export const MOT_CONTACT = insecable(SECOND_TOUCHE);
/** (Décision 260 d) La plaie d'une coupe, au milieu de son sol haché (plaies.js) : dans combien elle se ferme, à la seconde, tant qu'elle est ouverte ; à l'étroit, le nom et le nombre. Et la souris, ou le doigt, sur ce sol. */
export const motPlaie = rebours('Plaie fermée', DUREE_PLAIE / 10), motPlaieCourt = comptes('Plaie', DUREE_PLAIE / 10), TITRE_PLAIE = 'Une plaie';
export const phrasePlaie = secondes => `Une plaie : rien ne pousse ici avant ${secondes}\u00a0s, tes bras non plus.`;
const MANGES = new Map();
/** (249 a, 3) Un flocon dont mange le cœur de cette rivale, que tu vois ; ce qu'en dit la souris, et quoi faire. */
export function motMange(souche) { let t = MANGES.get(souche); if (t === undefined) MANGES.set(souche, t = insecable(`${nomSouche(souche)} mange ici`)); return t; }
export const phraseMange = souche => `Le cœur ${deSouche(nomSouche(souche))} mange ici. Coupe entre les deux pour lui ôter ce flocon.`;
const versMerci = rebours(MOT_MERCI), A_MERCI = insecable(MOT_MERCI), REDESCEND = insecable('Le compte redescend');
/** (241 c) Son cœur pressé (`p` : l'état de pression.js) : dans combien il est à ta merci, la plus proche des deux fins (260 d ; forme d'avant : toujours les pas qui manquent à six). Le compte redescend : aucun compte à rebours, il serait faux ; il attend un pas qui ne montera pas : null. */
export const motMerci = p => (p.compte >= p.pas ? A_MERCI : p.sens < 0 ? REDESCEND : p.sens > 0 ? versMerci(p.dans) : null);
const AGES = new Map();
/** (238 a) Son cœur vu plus tôt : son âge. Une chaîne par seconde, gardée. */
export function motAge(secondes) { let t = AGES.get(secondes); if (t === undefined) AGES.set(secondes, t = insecable(`Vu il y a ${secondes} s`)); return t; }
const PERTES = new Map();
/** (228 a) Le mot d'un bras coupé de ton cœur, à sa croix : c'est la quatrième fois qu'un signe qui presse, sans mot, est mal lu. */
export const MOT_BRAS_COUPE = insecable('Bras coupé');
/** (225 a) Le mot d'un combat, au bout de sa flèche : `soi`, c'est toi qui y perds une cellule ; sinon la rivale de cette souche. Dans `secondes`, dès l'annonce : dix-huit au plus. (251 c, 2) Une phrase, comme les autres comptes à rebours ; forme d'avant, qui reste celle d'une place étroite, motCombatCourt : « Azur perd ici : 1 s ». */
export const motCombat = (soi, souche, secondes) => perteDe(soi ? 0 : souche).long(secondes), motCombatCourt = (soi, souche, secondes) => perteDe(soi ? 0 : souche).court(secondes);
function perteDe(cle) { let t = PERTES.get(cle); if (t === undefined) { const qui = cle === 0 ? 'Tu perds ici' : `${nomSouche(cle)} perd ici`; PERTES.set(cle, t = { long: rebours(qui), court: comptes(qui) }); } return t; }
/**
 * Sa coupe, dans `tics`, et la parade du moment (textes/parades.js en dit plus, dans la feuille) ; `libre` : un Appel libre pour trancher. (Décision 215 d) `raison` : la réponse de la parade
 * (parer.js) quand une de ses cellules la porte et que tu la vois, ce que dit aussi la ligne du bas ; null sinon, et la parade d'avant. (249 c, 9) `trait` : la carte montre où elle coupera (trace-lame.js) ; deux
 * lecteurs sur quatre ne savaient pas ce que montrent ces deux traits bleus.
 */
export const phraseCoupe = (souche, tics, libre, raison = null, trait = false) => `${epingleDans(G.coupeEtrangere, souche, tics)}${trait ? ', le long des deux traits bleus' : ''}. ${raison === 0 ? `${motParade(0).texte}.` : raison !== null ? `${motParade(raison).texte} : ton corps se refermera seul.`
  : libre ? 'Pour la parer, tranche son bras près d\'ici.' : 'Aucun Appel libre pour trancher son bras : ton corps se refermera seul.'}`;
/** Le sort de ton cœur, dans `tics`. */
export const phraseSort = (souche, tics) => `${epingleDans(G.sort, souche, tics)}. Écarte-la de lui avant la fin du compte.`;

/**
 * Son épingle (une ligne d'epinglesRivales) : son geste, dans `tics` (− 1 : posé), ce qu'il fait et la parade du moment, les phrases de sa feuille ; `faim` : elle vient manger là ; `raison` : celle de phraseCoupe.
 */
export function phraseEpingle({ genre, souche, tics = -1, cible = 0, libres = 0, faim = false, raison = null, trait = false }) {
  if (genre === G.coupeEtrangere) return phraseCoupe(souche, tics, libres > 0, raison, trait);
  if (genre === G.sort) return cible === 1 ? phraseSort(souche, tics) : `${epingleDans(genre, souche, tics, cible)}.`;
  const [premiere, ...suite] = paradeAnnonce(genre, libres, faim);
  return [faim ? `${vientManger(souche)}.` : `${tics < 0 ? `${genre === G.morsure ? ACTIONS[genre] : 'Appel'} ${deSouche(nomSouche(souche))}` : epingleDans(genre, souche, tics)}. ${premiere}`, ...suite].join(' ');
}
/** (Décision 218 b) La première fois que son cœur est vu : le filet bleu paraît (filet-coeur.js), et la ligne dit ce qu'il montre. */
export const PHRASE_REPAS = 'Voilà d\'où son cœur mange : coupe là.';
/** Son cœur, ou elle seule tant que tu ne l'as pas vu (244 : son Humeur ne se dit plus que dans sa feuille ; forme d'avant : « Humeur − 3 envers toi. ») ; `perdu` : son cœur est sorti de ta vue, et c'est là que tu l'as vu il y a tant de secondes (216 b, 232 d ; 0, non) ; `cache` : tu ne vois pas son cœur (228 d) ; `humeur` : celle de Carmin (230 g), que l'acte II montre encore. */
export const phraseAzur = (souche, coeur, perdu = 0, cache = false, humeur = 0) => `${coeur || perdu > 0 ? 'Cœur ' + deSouche(nomSouche(souche)) : nomSouche(souche)}.${perdu > 0 ? ` Vu ici il y a ${perdu} s.` : cache ? ` ${COEUR_PAS_EN_VUE}` : ''}${humeur === 0 ? '' : ` Humeur ${signeEntier(humeur)} envers toi.`}`;

// ---------------------------------------------------------------- une part coupée de son cœur, et le second cœur qui y naît
/**
 * Une part (seconds.js) : `souche`, celle de la rivale, 0 pour la tienne. Promise : dans combien de temps, combien de cellules quand tu la vois entière, et quoi faire ; touchée par ton
 * corps, une part d'une rivale recommence son attente (210-3) ; finie, null : elle n'a plus de signe (241), et le carnet dit ce qui a eu lieu.
 */
export function phrasePart(souche, p) {
  const d = souche > 0 ? ` ${deSouche(nomSouche(souche))}` : '';
  if (p.fin !== '') return null;
  if (p.touche) return `Part${d} coupée de son cœur. Tant que tu la touches, aucun second cœur n'y naît.`;
  return souche > 0 ? `${secondDans(souche, p.secondes, p.n)}. Amène ton corps contre cette part : tant qu'il la touche, aucun n'y naît.` : `Cette part de ton corps est coupée : un second cœur y naît dans ${p.secondes} s. Touche-la pour la recoudre.`;
}

// ---------------------------------------------------------------- une odeur
/** (219 d) Une tache, la première fois : ce que c'est, et quoi faire. (251 c, 5) Un mot ; forme d'avant : « Tache moyenne : l'odeur d'un flocon que tu ne vois pas encore. » ; sa taille reste à la carte de lecture. */
export const PHRASE_ODEUR = 'Un flocon caché. Pose un Appel ici pour le voir.';
/** (242 c, T3-3) `prise` : ton Appel y est déjà, le conseil est suivi. */
export const phraseOdeur = (prise = false) => (prise ? 'Un flocon caché.' : PHRASE_ODEUR);

// ---------------------------------------------------------------- tes bras
/** Un temps de la carte, en secondes : le chiffre de la feuille (« 0:14 ») est le même. */
export const secondesDe = tics => Math.max(1, Math.floor(tics / 10));
const enSecondes = tics => `${secondesDe(tics)} s`;
/**
 * Un bras, ou ta Morsure (un service de ressenti.js) : ce qui l'arrête et quoi faire (`arret`), dans combien il s'éteint (`dans`), ce que sa Poussée a fait (`faites` sur `n`), ce
 * qu'il tient déjà (`garde`), et, sans attendre, ce qui le retient (`fond`, une ligne de `causes` ; 208) si rien ne le sert (`attente`) ou si son compte court ; passé un pouls sans avancer, la phrase du mot que la carte écrit (241 a, mots-bras.js) ; null quand il avance et qu'il n'y a rien à en dire. `numero` : celui des feuilles, 0 quand il n'y a qu'une épingle. `numeros` : les têtes des épingles montrent le leur (245 d) ; sinon, « une autre épingle ».
 */
export function phraseBras({ numero = 0, arret = null, fond = null, dans = null, type = 0, faites = 0, n = 0, garde = null, attente = false, tic = 0, souche = 0, numeros = true }) {
  const nu = l => (numeros || l.cause !== 'dabord' ? l : { ...l, rang: 0 });
  let dit = null; const ligne = ligneDuBras(arret, fond), douce = estDouce(ligne, fond) && dans === null;
  if (type === TYPE_MORSURE) dit = dans === null ? null : `${suse(dans, type, null, enSecondes)}. Elle ne mord que là où ton corps touche le sien.`;
  else if (ligne !== null && !douce) dit = `${phraseArret(nu(ligne), tic, souche, enSecondes)}${dans === null ? '' : ` ${suse(dans, type, '', enSecondes)}.`}`;
  else if (dans !== null) dit = fond === null ? `${suse(dans, type, null, enSecondes)}.` : `${phraseArret(nu(fond), tic, souche, enSecondes)} ${suse(dans, type, '', enSecondes)}.`;
  else if (n > 0) dit = `Ta Poussée a fait ${faites} cellule${faites > 1 ? 's' : ''} sur ${n}.`;
  else {
    const tenu = garde === null ? '' : `${garde[0].toUpperCase()}${garde.slice(1)}.`, retenu = douce ? phraseDouce(fond, numeros) : fond !== null && (attente || fond.cause === 'seule') ? phraseAttente(nu(fond), tic, souche, enSecondes) : attente && garde === null ? 'En attente : rien n\'y pousse pour l\'instant.' : '';
    dit = tenu !== '' && retenu !== '' ? `${tenu} ${retenu}` : tenu || retenu || null;
  }
  return dit === null || numero === 0 ? dit : `Épingle ${numero}. ${dit}`;
}

// ---------------------------------------------------------------- ton cœur
/** Un second cœur (décision 157 m) : ce qu'il est, et quoi faire. */
export const PHRASE_SECOND = 'Ton second cœur : cette part de ton corps est coupée, et vit seule. Touche-la pour la recoudre.';
/** (relecture du 27/12, 249 c) La même, sous son titre, « Ton second cœur » : la bulle ne le redit pas. */
export const BULLE_SECOND = 'Cette part de ton corps est coupée, et vit seule. Touche-la pour la recoudre.';
/**
 * Ton cœur : `ordre`, les pas qui lui restent où tu l'envoies, et `attend`, s'il est au bout de ton corps (décision 230 a), `coupe`, s'il en est coupé (phraseCoupure) ; `marche`, ce que sa faim va donner (vue-ecran.js, marcheDuCoeur), et `depart`, dans combien de tics il part ; null, rien
 * à en dire. `gain`, `affame`, `libres` : ce qu'en lit sa feuille.
 */
export function phraseCoeur({ ordre = 0, attend = false, coupe = 0, marche = null, depart = -1, gain = 0, affame = false, libres = 0 }) {
  if (ordre > 0) return coupe > 0 ? phraseCoupure(coupe) : `${etiquetteOrdre(ordre, attend)}.`;
  if (marche === null || marche < -1) return null;
  return marche > 0 && depart >= 0 ? `${affame ? 'Ton cœur a faim : il' : 'Peu de sucre arrive ici : ton cœur'} part dans ${Math.max(1, Math.ceil(depart / 10))} s, vers ce qui te nourrit.` : phraseFaim(marche, { gain, affame, libres });
}

// ---------------------------------------------------------------- « Les signes », à la page des gestes, et la première fois de chacun (206 b, 5)
export const SIGNES_TITRE = 'Les signes';
/** Chaque signe : sa clé (premieres.js, SIGNES_DITS), son nom, qui est aussi le titre de sa première phrase, ce qu'il dit, et la notion qui l'ouvre dans un lieu : sans rivale, rien d'elle. (241 a) Un bras n'en a plus : son mot se lit. */
export const LEGENDE_SIGNES = Object.freeze([
  { cle: 'forme', nom: 'Rond ou losange', dit: 'un rond parle de toi, un losange d\'une rivale.', notion: 'poussee' },
  { cle: 'anneau', nom: 'Anneau', dit: 'il se vide avec le temps qui reste.', notion: 'poussee' },
  { cle: 'avance', nom: 'Flèche jaune', dit: 'ton corps avance ici, une rivale recule.', notion: 'poussee' },
  { cle: 'recule', nom: 'Flèche bleue, queue fendue', dit: 'une rivale avance ici, ton corps recule.', notion: 'poussee' },
  { cle: 'coupe', nom: 'Croix orange', dit: 'ton corps est coupé là. Le trait mène au bras qui ne pousse plus.' },
  { cle: 'ciseaux', nom: 'Ciseaux', dit: 'une rivale va couper ton corps près d\'ici.', notion: 'poussee' },
  { cle: 'mord', nom: 'Gueule dans un losange', dit: 'une rivale va mordre ici.', notion: 'poussee' },
  { cle: 'finit', nom: 'Gueule dans un rond', dit: 'ta Morsure ne prend rien, et va s\'éteindre.', notion: 'morsure' },
  { cle: 'coeurAzur', nom: 'Cœur dans un losange', dit: 'un cœur d\'une rivale. Touche-le, il dit lequel.', notion: 'poussee' },
  { cle: 'nait', nom: 'Cœur creux dans un anneau', dit: 'un second cœur naît là quand l\'anneau est vide.', notion: 'poussee' },
  { cle: 'second', nom: 'Cœur creux dans un rond', dit: 'ton second cœur. Il ne nourrit que sa part.', notion: 'poussee' },
  { cle: 'presse', nom: 'Parts dorées', dit: 'le cœur que tu presses. À six, il est à ta merci.', notion: 'traiter' },
  { cle: 'ordreAzur', nom: 'Épingle bleue', dit: 'une rivale envoie son corps ici.', notion: 'poussee' },
  { cle: 'odeur', nom: 'Tache jaune floue', dit: 'l\'odeur d\'un flocon que tu ne vois pas encore.' },
  { cle: 'coeurPerdu', nom: 'Cœur creux dans un losange', dit: 'le cœur d\'une rivale, vu là plus tôt, et plus en vue.', notion: 'poussee' },
  { cle: 'repas', nom: 'Filet bleu', dit: 'par où mange le cœur d\'une rivale. La Lame y coupe. Le point, là où il mange.', notion: 'coupe' },
  { cle: 'mur', nom: 'Pierre grise', dit: 'un mur : aucun bras n\'y passe.' },
  { cle: 'grise', nom: 'Chair sombre', dit: 'un bras d\'une rivale, coupé de son cœur.', notion: 'poussee' },
  { cle: 'plaie', nom: 'Sol haché', dit: 'la plaie d\'une coupe : rien n\'y pousse tant qu\'elle est ouverte.' },
].map(Object.freeze));
/** Ceux du lieu, dont `notions` sont les notions : le premier lieu n'a pas de rivale, et la Poussée s'ouvre avec elle. */
export const legendeSignes = notions => LEGENDE_SIGNES.filter(s => s.notion === undefined || (Array.isArray(notions) && notions.includes(s.notion)));
