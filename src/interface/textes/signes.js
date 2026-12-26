// PLASMODE v2 — les mots des signes de la carte (lot T2b-4, décisions 204 et 206) : ce que dit la souris au repos, le doigt posé ou la feuille de ce qui est dessiné. Une phrase
// par état ; aucun ne s'écrit plus sur la carte. Tous les temps en secondes (206 b, 4).
import { combat, phraseArret, suse } from './ressenti.js';
import { nomSouche, deSouche, epingleDans, signeEntier, vientManger, ACTIONS } from './acte1.js';
import { paradeAnnonce } from './parades.js';
import { etiquetteOrdre, phraseFaim } from './eveil.js';
import { insecable } from './typographie.js';
import { GENRES_INTENTION as G, TYPE_MORSURE } from '../lecteur-trame.js';

/** Un combat (ressenti.js, modele.combats) : qui perd, contre quoi, et en combien de temps au plus. */
export const phraseCombat = q => `${combat(q)}.`;
/** Deux corps se touchent, et personne n'y perd. */
export const frontCalme = souche => `Tu touches ${nomSouche(souche)} ici : personne n'y perd.`;
/** La flèche d'un combat est encore là, et plus rien ne s'y touche. */
export const COMBAT_FINI = 'Le combat vient de finir ici.';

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
export const motExtinction = comptes('Appel s\'éteint'), motMorsure = comptes('Morsure s\'éteint'), motDepart = comptes('part'), motCoupeCourt = comptes('coupe');
/** Sa coupe, dans `tics`, et la parade du moment (textes/parades.js en dit plus, dans la feuille) ; `libre` : un Appel libre pour trancher. */
export const phraseCoupe = (souche, tics, libre) => `${epingleDans(G.coupeEtrangere, souche, tics)}. ${libre ? 'Pour la parer, tranche son bras près d\'ici.' : 'Aucun Appel libre pour trancher son bras : ton corps se refermera seul.'}`;
/** Le sort de ton cœur, dans `tics`. */
export const phraseSort = (souche, tics) => `${epingleDans(G.sort, souche, tics)}. Écarte-la de lui avant la fin du compte.`;

/**
 * Son épingle (une ligne d'epinglesRivales) : son geste, dans `tics` (− 1 : posé), ce qu'il fait et la parade du moment, les phrases de sa feuille ; `faim` : elle vient manger là.
 */
export function phraseEpingle({ genre, souche, tics = -1, cible = 0, libres = 0, faim = false }) {
  if (genre === G.coupeEtrangere) return phraseCoupe(souche, tics, libres > 0);
  if (genre === G.sort) return cible === 1 ? phraseSort(souche, tics) : `${epingleDans(genre, souche, tics, cible)}.`;
  const [premiere, ...suite] = paradeAnnonce(genre, libres, faim);
  return [faim ? `${vientManger(souche)}.` : `${tics < 0 ? `${genre === G.morsure ? ACTIONS[genre] : 'Appel'} ${deSouche(nomSouche(souche))}` : epingleDans(genre, souche, tics)}. ${premiere}`, ...suite].join(' ');
}
/** Son cœur, ou elle seule tant que tu ne l'as pas vu, et son Humeur envers toi, quand elle en a une. */
export const phraseAzur = (souche, humeur, coeur) => `${coeur ? 'Cœur ' + deSouche(nomSouche(souche)) : nomSouche(souche)}.${Math.round(humeur) === 0 ? '' : ` Humeur ${signeEntier(humeur)} envers toi.`}`;

// ---------------------------------------------------------------- tes bras
/** Un temps de la carte, en secondes : le chiffre de la feuille (« 0:14 ») est le même. */
export const secondesDe = tics => Math.max(1, Math.floor(tics / 10));
const enSecondes = tics => `${secondesDe(tics)} s`;
/**
 * Un bras, ou ta Morsure (un service de ressenti.js) : ce qui l'arrête et quoi faire (`arret`), dans combien il s'éteint (`dans`), ce que sa Poussée a fait (`faites` sur `n`), ce
 * qu'il tient déjà (`garde`) ; null quand il avance et qu'il n'y a rien à en dire. `numero` : celui des feuilles, 0 quand il n'y a qu'une épingle.
 */
export function phraseBras({ numero = 0, arret = null, dans = null, type = 0, faites = 0, n = 0, garde = null, attente = false, tic = 0, souche = 0 }) {
  let dit = null;
  if (type === TYPE_MORSURE) dit = dans === null ? null : `${suse(dans, type, null, enSecondes)}. Elle ne mord que là où ton corps touche le sien.`;
  else if (arret !== null) dit = `${phraseArret(arret, tic, souche, enSecondes)}${dans === null ? '' : ` ${suse(dans, type, '', enSecondes)}.`}`;
  else if (dans !== null) dit = `${suse(dans, type, null, enSecondes)}.`;
  else if (n > 0) dit = `Ta Poussée a fait ${faites} cellule${faites > 1 ? 's' : ''} sur ${n}.`;
  else if (garde !== null) dit = `${garde[0].toUpperCase()}${garde.slice(1)}.`;
  else if (attente) dit = 'En attente : rien n\'y pousse pour l\'instant.';
  return dit === null || numero === 0 ? dit : `Épingle ${numero}. ${dit}`;
}

// ---------------------------------------------------------------- ton cœur
/** Un second cœur (décision 157 m) : ce qu'il est, et quoi faire. */
export const PHRASE_SECOND = 'Ton second cœur : cette part de ton corps est coupée, et vit seule. Touche-la pour la recoudre.';
/**
 * Ton cœur : `ordre`, les pas qui lui restent où tu l'envoies ; `marche`, ce que sa faim va donner (vue-ecran.js, marcheDuCoeur), et `depart`, dans combien de tics il part ; null, rien
 * à en dire. `gain`, `affame`, `libres` : ce qu'en lit sa feuille.
 */
export function phraseCoeur({ ordre = 0, marche = null, depart = -1, gain = 0, affame = false, libres = 0 }) {
  if (ordre > 0) return `${etiquetteOrdre(ordre)}.`;
  if (marche === null || marche < -1) return null;
  return marche > 0 && depart >= 0 ? `${affame ? 'Ton cœur a faim : il' : 'Peu de sucre arrive ici : ton cœur'} part dans ${Math.max(1, Math.ceil(depart / 10))} s, vers ce qui te nourrit.` : phraseFaim(marche, { gain, affame, libres });
}
