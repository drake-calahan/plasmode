// PLASMODE v2 — la première fois de chaque signe (décision 206 b, 5 du cahier du J3, § 0.88 ; lot T2b-4) : le signe se montre sur la carte, et sa phrase s'écrit à la ligne du
// bas, ses quatre coins crème autour de lui (signes.js) ; une seule fois dans la campagne. C'est la phrase que dit la souris au repos : la même chose ne se dit pas de deux façons.
//   (254 b 7) Son titre nomme ce qui arrive au joueur, et la rivale (textes/titres.js) ; la phrase ne le redit pas dessous.
//   (241 a, b) L'état d'un bras, et celui d'un cœur sans sucre, est un mot : il est le titre de sa phrase.
//   Le signe est là depuis une seconde. Sa phrase prend la place de la ligne du carnet, qui attend (206 d) ; les bulles de première rencontre et les propositions passent devant elle, et
//   son temps s'arrête alors. Plusieurs signes neufs ensemble : ce qui menace ton corps se dit d'abord (URGENCE).
//   Son signe parti, la phrase s'en va avec lui, d'un coup : elle parlerait d'un signe absent (219 c ; à L13 du test de lecture, elle lui survivait une seconde, et quatre lecteurs sur
//   quatre ont cherché la flèche). Partie avant qu'on ait pu la lire, elle revient à la fois suivante.
// Rien n'est alloué à une trame : la bulle rendue est un objet repris.
import { DUREE_BULLE, DUREE_EFFACEMENT, LUE } from './rencontres.js';
import { phraseSousTitre, titreBulle } from './textes/titres.js';

/** Les signes qui ont une première fois ; le bit k du masque des vus est SIGNES_DITS[k] : un signe neuf va à la fin. */
export const SIGNES_DITS = Object.freeze(['avance', 'recule', 'attend', 'passe', 'bloque', 'coupe', 'ciseaux', 'mord', 'finit', 'coeurAzur', 'mange', 'nait', 'second', 'secondAzur', 'presse', 'ordreAzur', 'odeur', 'coeurPerdu', 'repas', 'mur', 'grise', 'plaie']);
/** Secondes d'une phrase, comme une bulle ; secondes au bout desquelles elle a été lue (rencontres.js) ; tics qu'un signe a passés à l'écran avant la sienne : un signe qui ne fait que passer n'en a pas. */
export const DUREE_PREMIERE = DUREE_BULLE, VU = 10;
export { LUE };
/** (Décision 218 b) « Voilà d'où son cœur mange : coupe là » : le filet qu'elle montre (filet-coeur.js) paraît seul, avec elle, trois secondes ; `SIGNE_REPAS`, son rang. */
export const SIGNE_REPAS = SIGNES_DITS.indexOf('repas'), DUREE_REPAS = 3;
const dureeDe = k => (k === SIGNE_REPAS ? DUREE_REPAS : DUREE_PREMIERE), lueDe = k => (k === SIGNE_REPAS ? DUREE_REPAS : LUE);
/** L'ordre où ils se disent quand plusieurs attendent. */
const URGENCE = ['ciseaux', 'mord', 'coupe', 'recule', 'bloque', 'attend', 'passe', 'finit', 'avance', 'presse', 'nait', 'second', 'mange', 'repas', 'coeurAzur', 'secondAzur', 'coeurPerdu', 'ordreAzur', 'plaie', 'grise', 'odeur', 'mur'].map(cle => SIGNES_DITS.indexOf(cle));
/** (219 d) Une odeur ne presse pas : elle attend que le carnet se taise. Les premières lignes de L'éveil montrent le premier geste, et une tache est là dès la première image. */
const ODEUR = SIGNES_DITS.indexOf('odeur'), MUR = SIGNES_DITS.indexOf('mur');   // (249 c, 6) l'enceinte non plus : elle est là toute la partie
const TOUS = (1 << SIGNES_DITS.length) - 1;

/**
 * Les premières fois d'une campagne ; `vus` : le masque des signes déjà dits (enregistrement.js, signes()).
 * `trame(tic, temps, signes, calme)` : une trame lue ; `signes` : ce que la carte montre (signes.js, premiers et phraseDuSigne) ; `calme` : le carnet n'a rien à dire.
 * `avancer(temps, cachee, signes)` à chaque image : cachée (un autre message, un ordre en cours, la pause), elle ne vieillit pas ; `signes`, ce que montre la dernière image, ou null. `bulle()` : comme celle de rencontres.js, et `signe`, son rang.
 */
export function creerPremieres({ vus = 0 } = {}) {
  const depuis = new Int32Array(SIGNES_DITS.length).fill(-1), sortie = { id: '', titre: '', texte: '', partante: false, signe: -1, ancre: { genre: 'monde', x: 0, y: 0, place: null } };
  let vu = (Number.isInteger(vus) ? vus : 0) & TOUS, courante = -1, age = 0, maintenant = 0, version = 0, efface = -1, retard = false;   // `retard` : la phrase s'est tue à la dernière trame, l'image n'y était pas encore
  const noter = () => { if (age >= lueDe(courante)) vu |= 1 << courante; };
  function partir() { noter(); if (efface < 0) { efface = 0; version++; } }
  // son signe n'est plus là : elle non plus
  function orpheline(signes) { if (courante < 0 || signes.premiers[courante] !== null) return false; noter(); finir(); return true; }
  function finir() { courante = -1; efface = -1; version++; }
  function suivre(o, signes) {
    // (254 b 7) le titre dit ce qui arrive, et à qui ; sa phrase, celle de la souris, ne le redit pas. Forme d'avant : le nom du dessin
    const cle = SIGNES_DITS[courante], souche = signes.soucheDuSigne?.(o) ?? 0, dit = phraseSousTitre(cle, souche, signes.phraseDuSigne(o)), titre = titreBulle(cle, souche) ?? (o.nom === 'mot' ? o.texte : null);   // (T2b-23) « Une plaie », dont le mot compte à rebours
    retard = dit === null; if (retard) return;
    if (dit !== sortie.texte || titre !== sortie.titre) version++;
    sortie.titre = titre;
    sortie.texte = dit; sortie.ancre.x = o.wx; sortie.ancre.y = o.wy;
  }
  return {
    trame(tic, temps, signes, calme = true) {
      const L = signes.premiers;
      for (let k = 0; k < L.length; k++) { if (L[k] === null) depuis[k] = -1; else if (depuis[k] < 0 || depuis[k] > tic) depuis[k] = tic; }
      if (orpheline(signes)) return; if (courante >= 0) { if (efface < 0) suivre(L[courante], signes); return; }
      for (let r = 0; r < URGENCE.length; r++) {
        const k = URGENCE[r];
        if ((vu & (1 << k)) !== 0 || depuis[k] < 0 || tic - depuis[k] < VU || ((k === ODEUR || k === MUR) && !calme) || signes.phraseDuSigne(L[k]) === null) continue;
        courante = k; age = 0; efface = -1; maintenant = temps; sortie.id = `signe-${SIGNES_DITS[k]}`; sortie.signe = k; version++; suivre(L[k], signes); return;
      }
    },
    avancer(temps, cachee = false, signes = null) {
      const passe = Math.max(0, temps - maintenant); maintenant = temps; if (courante < 0 || (signes !== null && orpheline(signes))) return;
      if (retard && signes !== null && efface < 0) suivre(signes.premiers[courante], signes);   // (245 d) le numéro qu'elle dit est celui de l'image
      if (efface >= 0) { efface += passe; if (cachee || efface >= DUREE_EFFACEMENT) finir(); return; }
      if (!cachee) age += passe;
      if (age >= dureeDe(courante)) partir();
    },
    /** La phrase montrée (un objet repris), ou null. */
    bulle() { if (courante < 0) return null; sortie.partante = efface >= 0; return sortie; },
    /** La croix : elle est dite. */
    fermer() { if (courante >= 0) { vu |= 1 << courante; finir(); } },
    /** Le masque des signes dits. */
    vus: () => vu,
    version: () => version,
  };
}
