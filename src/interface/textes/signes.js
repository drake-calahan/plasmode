// PLASMODE v2 — les mots des signes de la carte (lot T2b-4, décisions 204 et 206) : ce que dit la souris au repos, le doigt posé ou la feuille de ce qui est dessiné. Une phrase
// par état ; aucun ne s'écrit plus sur la carte. Tous les temps en secondes (206 b, 4).
import { combat, phraseArret, phraseAttente, suse, secondDans, secondSansFlocon, secondTropPetit, SECOND_FEUILLE, SECOND_RECOUSU } from './ressenti.js';
import { nomSouche, deSouche, epingleDans, signeEntier, vientManger, ACTIONS, COEUR_PAS_EN_VUE } from './acte1.js';
import { motParade, paradeAnnonce } from './parades.js';
import { etiquetteOrdre, phraseCoupure, phraseTache, phraseFaim } from './eveil.js';
import { insecable } from './typographie.js';
import { GENRES_INTENTION as G, TYPE_MORSURE } from '../lecteur-trame.js';

/** Un combat (ressenti.js, modele.combats) : qui perd, contre quoi, et en combien de temps au plus. */
export const phraseCombat = q => `${combat(q)}.`;
/** Deux corps se touchent, et personne n'y perd. */
export const frontCalme = souche => `Tu touches ${nomSouche(souche)} ici : personne n'y perd.`;

// ---------------------------------------------------------------- ce qu'Azur annonce
const COUPES = new Map();
/** La seule alerte écrite sur la carte : « Coupe d'Azur dans 6 s ». Une chaîne par seconde, gardée : un redessin n'en refait pas. */
export function motCoupe(souche, secondes) {
  const cle = 1000 * souche + secondes; let t = COUPES.get(cle);
  if (t === undefined) COUPES.set(cle, t = epingleDans(G.coupeEtrangere, souche, 10 * secondes));
  return t;
}
/**
 * (Décision 208 b, 1) Un nombre porte son mot : ce qui s'éteint, ton cœur qui part, et sa coupe là où la phrase n'a pas de place. Une chaîne par seconde, faite une fois ;
 * la carte ne les écrit que dans les dix dernières secondes.
 */
const comptes = nom => { const L = Array.from({ length: 31 }, (_, n) => insecable(`${nom} : ${n} s`)); return s => L[Math.max(0, Math.min(30, s))]; };
export const motExtinction = comptes('Appel s\'éteint'), motMorsure = comptes('Morsure s\'éteint'), motDepart = comptes('part'), motCoupeCourt = comptes('coupe'), motNait = comptes('naît');
const PERTES = new Map();
/** (228 a) Le mot d'un bras coupé de ton cœur, à sa croix : c'est la quatrième fois qu'un signe qui presse, sans mot, est mal lu. */
export const MOT_BRAS_COUPE = insecable('Bras coupé');
/** (225 a) Le mot d'un combat, au bout de sa flèche : `soi`, c'est toi qui y perds une cellule ; sinon la rivale de cette souche. Dans `secondes`, dès l'annonce : dix-huit au plus. */
export function motCombat(soi, souche, secondes) { const cle = soi ? 0 : souche; let t = PERTES.get(cle); if (t === undefined) PERTES.set(cle, t = comptes(soi ? 'Tu perds ici' : `${nomSouche(souche)} perd ici`)); return t(secondes); }
/**
 * Sa coupe, dans `tics`, et la parade du moment (textes/parades.js en dit plus, dans la feuille) ; `libre` : un Appel libre pour trancher. (Décision 215 d) `raison` : la réponse de la parade
 * (parer.js) quand une de ses cellules la porte et que tu la vois, ce que dit aussi la ligne du bas ; null sinon, et la parade d'avant.
 */
export const phraseCoupe = (souche, tics, libre, raison = null) => `${epingleDans(G.coupeEtrangere, souche, tics)}. ${raison === 0 ? `${motParade(0).texte}.` : raison !== null ? `${motParade(raison).texte} : ton corps se refermera seul.`
  : libre ? 'Pour la parer, tranche son bras près d\'ici.' : 'Aucun Appel libre pour trancher son bras : ton corps se refermera seul.'}`;
/** Le sort de ton cœur, dans `tics`. */
export const phraseSort = (souche, tics) => `${epingleDans(G.sort, souche, tics)}. Écarte-la de lui avant la fin du compte.`;

/**
 * Son épingle (une ligne d'epinglesRivales) : son geste, dans `tics` (− 1 : posé), ce qu'il fait et la parade du moment, les phrases de sa feuille ; `faim` : elle vient manger là ; `raison` : celle de phraseCoupe.
 */
export function phraseEpingle({ genre, souche, tics = -1, cible = 0, libres = 0, faim = false, raison = null }) {
  if (genre === G.coupeEtrangere) return phraseCoupe(souche, tics, libres > 0, raison);
  if (genre === G.sort) return cible === 1 ? phraseSort(souche, tics) : `${epingleDans(genre, souche, tics, cible)}.`;
  const [premiere, ...suite] = paradeAnnonce(genre, libres, faim);
  return [faim ? `${vientManger(souche)}.` : `${tics < 0 ? `${genre === G.morsure ? ACTIONS[genre] : 'Appel'} ${deSouche(nomSouche(souche))}` : epingleDans(genre, souche, tics)}. ${premiere}`, ...suite].join(' ');
}
/** (Décision 218 b) La première fois que son cœur est vu : le filet bleu paraît (filet-coeur.js), et la ligne dit ce qu'il montre. */
export const PHRASE_REPAS = 'Voilà d\'où son cœur mange : coupe là.';
/** Son cœur, ou elle seule tant que tu ne l'as pas vu, et son Humeur envers toi, quand elle en a une ; `perdu` : son cœur est sorti de ta vue, et c'est là que tu l'as vu il y a tant de secondes (216 b, 232 d ; 0, non) ; `cache` : tu ne vois pas son cœur (228 d). */
export const phraseAzur = (souche, humeur, coeur, perdu = 0, cache = false) => `${coeur || perdu > 0 ? 'Cœur ' + deSouche(nomSouche(souche)) : nomSouche(souche)}.${perdu > 0 ? ` Vu ici il y a ${perdu} s.` : cache ? ` ${COEUR_PAS_EN_VUE}` : ''}${Math.round(humeur) === 0 ? '' : ` Humeur ${signeEntier(humeur)} envers toi.`}`;

// ---------------------------------------------------------------- une part coupée de son cœur, et le second cœur qui y naît
/**
 * Une part (seconds.js) : `souche`, celle de la rivale, 0 pour la tienne. Promise : dans combien de temps, combien de cellules quand tu la vois entière, et quoi faire ; touchée par ton
 * corps, une part d'une rivale recommence son attente (210-3) ; finie : ce qui a eu lieu.
 */
export function phrasePart(souche, p) {
  const d = souche > 0 ? ` ${deSouche(nomSouche(souche))}` : '';
  if (p.touche) return `Part${d} coupée de son cœur. Tant que tu la touches, aucun second cœur n'y naît.`;
  if (p.fin === '') return souche > 0 ? `${secondDans(souche, p.secondes, p.n)}. Amène ton corps contre cette part : tant qu'il la touche, aucun n'y naît.` : `Cette part de ton corps est coupée : un second cœur y naît dans ${p.secondes} s. Touche-la pour la recoudre.`;
  if (p.fin === 'ne') return SECOND_FEUILLE(souche);
  if (p.fin === 'recousue') return souche > 0 ? `Cette part${d} est recousue : pas de second cœur.` : `${SECOND_RECOUSU}.`;
  return p.cause === 'flocon' ? `${secondSansFlocon(souche)}.` : p.cause === 'petite' ? `${secondTropPetit(souche)}.` : 'Quatre cœurs battent déjà : pas de second cœur ici.';
}

// ---------------------------------------------------------------- une odeur
/** (219 d) Une tache, la première fois : ce que la souris en dit, et quoi faire. */
export const phraseOdeur = (classe, prise = false) => `${phraseTache(classe)}.${prise ? '' : ' Pose un Appel ici pour le voir.'}`;   // (242 c) `prise` : ton Appel y est déjà, le conseil est suivi

// ---------------------------------------------------------------- tes bras
/** Un temps de la carte, en secondes : le chiffre de la feuille (« 0:14 ») est le même. */
export const secondesDe = tics => Math.max(1, Math.floor(tics / 10));
const enSecondes = tics => `${secondesDe(tics)} s`;
/**
 * Un bras, ou ta Morsure (un service de ressenti.js) : ce qui l'arrête et quoi faire (`arret`), dans combien il s'éteint (`dans`), ce que sa Poussée a fait (`faites` sur `n`), ce
 * qu'il tient déjà (`garde`), et, sans attendre, ce qui le retient (`fond`, une ligne de `causes` ; 208) si rien ne le sert (`attente`) ou si son compte court ; null quand il avance et qu'il n'y a rien à en dire. `numero` : celui des feuilles, 0 quand il n'y a qu'une épingle.
 */
export function phraseBras({ numero = 0, arret = null, fond = null, dans = null, type = 0, faites = 0, n = 0, garde = null, attente = false, tic = 0, souche = 0 }) {
  let dit = null;
  if (type === TYPE_MORSURE) dit = dans === null ? null : `${suse(dans, type, null, enSecondes)}. Elle ne mord que là où ton corps touche le sien.`;
  else if (arret !== null) dit = `${phraseArret(arret, tic, souche, enSecondes)}${dans === null ? '' : ` ${suse(dans, type, '', enSecondes)}.`}`;
  else if (dans !== null) dit = fond === null ? `${suse(dans, type, null, enSecondes)}.` : `${phraseArret(fond, tic, souche, enSecondes)} ${suse(dans, type, '', enSecondes)}.`;
  else if (n > 0) dit = `Ta Poussée a fait ${faites} cellule${faites > 1 ? 's' : ''} sur ${n}.`;
  else {
    const tenu = garde === null ? '' : `${garde[0].toUpperCase()}${garde.slice(1)}.`, retenu = fond !== null && (attente || fond.cause === 'seule') ? phraseAttente(fond, tic, souche, enSecondes) : attente && garde === null ? 'En attente : rien n\'y pousse pour l\'instant.' : '';
    dit = tenu !== '' && retenu !== '' ? `${tenu} ${retenu}` : tenu || retenu || null;
  }
  return dit === null || numero === 0 ? dit : `Épingle ${numero}. ${dit}`;
}

// ---------------------------------------------------------------- ton cœur
/** Un second cœur (décision 157 m) : ce qu'il est, et quoi faire. */
export const PHRASE_SECOND = 'Ton second cœur : cette part de ton corps est coupée, et vit seule. Touche-la pour la recoudre.';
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
/** Chaque signe : sa clé (premieres.js, SIGNES_DITS), son nom, qui est aussi le titre de sa première phrase, ce qu'il dit, et la notion qui l'ouvre dans un lieu : sans rivale, rien d'elle. */
export const LEGENDE_SIGNES = Object.freeze([
  { cle: 'forme', nom: 'Rond ou losange', dit: 'un rond parle de toi, un losange d\'une rivale.', notion: 'poussee' },
  { cle: 'anneau', nom: 'Anneau', dit: 'il se vide avec le temps qui reste.' },
  { cle: 'avance', nom: 'Flèche jaune', dit: 'ton corps avance ici, une rivale recule.', notion: 'poussee' },
  { cle: 'recule', nom: 'Flèche bleue, queue fendue', dit: 'une rivale avance ici, ton corps recule.', notion: 'poussee' },
  { cle: 'attend', nom: 'Goutte', dit: 'le sucre manque au bras, ou au cœur, qui la porte.' },
  { cle: 'passe', nom: 'Pause', dit: 'ce bras attend, un autre passe d\'abord.' },
  { cle: 'bloque', nom: 'Flèche contre une barre', dit: 'ce bras est bloqué. Touche-le : il dit par quoi.' },
  { cle: 'coupe', nom: 'Croix orange', dit: 'ton corps est coupé là. Le trait mène au bras qui ne pousse plus.' },
  { cle: 'ciseaux', nom: 'Ciseaux', dit: 'une rivale va couper ton corps près d\'ici.', notion: 'poussee' },
  { cle: 'mord', nom: 'Gueule dans un losange', dit: 'une rivale va mordre ici.', notion: 'poussee' },
  { cle: 'finit', nom: 'Gueule dans un rond', dit: 'ta Morsure ne prend rien, et va s\'éteindre.', notion: 'morsure' },
  { cle: 'coeurAzur', nom: 'Cœur dans un losange', dit: 'un cœur d\'une rivale. Touche-le, il dit lequel.', notion: 'poussee' },
  { cle: 'mange', nom: 'Goutte pleine', dit: 'une rivale vient manger ici.', notion: 'poussee' },
  { cle: 'nait', nom: 'Cœur creux dans un anneau', dit: 'un second cœur naît là quand l\'anneau est vide.', notion: 'poussee' },
  { cle: 'second', nom: 'Cœur creux dans un rond', dit: 'ton second cœur. Il ne nourrit que sa part.', notion: 'poussee' },
  { cle: 'presse', nom: 'Anneau en parts', dit: 'le cœur que tu presses. Plein, il est à ta merci.', notion: 'traiter' },
  { cle: 'ordreAzur', nom: 'Épingle bleue', dit: 'une rivale envoie son corps ici.', notion: 'poussee' },
  { cle: 'odeur', nom: 'Tache jaune floue', dit: 'l\'odeur d\'un flocon que tu ne vois pas encore.' },
  { cle: 'coeurPerdu', nom: 'Cœur creux dans un losange', dit: 'le cœur d\'une rivale, vu là plus tôt, et plus en vue.', notion: 'poussee' },
  { cle: 'repas', nom: 'Filet bleu', dit: 'par où mange le cœur d\'une rivale, quand tu le vois. La Lame y coupe.', notion: 'coupe' },
].map(Object.freeze));
/** Ceux du lieu, dont `notions` sont les notions : le premier lieu n'a pas de rivale, et la Poussée s'ouvre avec elle. */
export const legendeSignes = notions => LEGENDE_SIGNES.filter(s => s.notion === undefined || (Array.isArray(notions) && notions.includes(s.notion)));
