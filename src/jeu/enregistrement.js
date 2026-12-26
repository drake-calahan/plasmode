// PLASMODE v2 — la sauvegarde de la page (cahier du J1, § 3.8, lot C).
// - Tous les PERIODE tics (apresTic, appelé par la boucle juste après chaque tic, avant toute entrée : aucune commande
//   n'attend alors), l'état part dans l'un de deux tampons préalloués de tailleEtat(partie) octets, par
//   copierEtat(partie, tampon) : sans allocation, sur le fil (son coût est mesuré, mesures().copie).
// - Puis, de façon asynchrone, sur le tampon rempli pendant que l'autre attend la copie suivante : mise au format PLSM
//   (sauvegarde.js, somme de contrôle), compression, écriture sous une nouvelle clé « <nom>.<tic> », relecture et
//   vérification de la somme, et alors seulement bascule : la mémoire locale désigne la nouvelle clé ; l'ancienne
//   sauvegarde complète est gardée, les plus vieilles retirées. Une copie qui tombe pendant l'écriture précédente attend
//   la suivante (la plus récente l'emporte).
// - Entre deux sauvegardes, seul le journal s'allonge : à la page cachée (cacher, sur pagehide et visibilitychange), la
//   queue du journal (les commandes d'après la dernière sauvegarde complète, au plus 100 tics) s'écrit de façon synchrone
//   dans la mémoire locale, avec la clé de cette sauvegarde.
// - charger() rend { sauvegarde (ArrayBuffer de copierEtat), queue, tic } pour restaurerPartie(source, sauvegarde,
//   { queue }), ou null.
// - Tout accès au stockage et à la mémoire locale est gardé par try/catch : sans eux, disponible() et aSauvegarde() sont
//   faux, et le jeu se joue sans [Continuer].
// (J2, cahier du jalon 2, § 3.8 ; lot C2) Le conteneur est celui de version 2 (encoderPartie : bloc de campagne, puis le
// tampon de copierEtat tel quel) ; le bloc est celui de la campagne en cours (`campagne()`), écrit au moment de la copie
// dans un petit tampon préalloué apparié au tampon de l'état (sans allocation). charger() relit aussi la version 1 du J1
// (campagne au rang 0, rien de porté). Pendant une pause de fantôme (suspendre(true), posé par la page) ou de pioche
// (etatPartie(P).pioche), aucune copie n'est faite : la sauvegarde garde l'état d'avant l'acte, un fantôme n'est jamais
// sauvé.
import { tailleEtat, copierEtat, journal, etatPartie } from './partie.js';
import { decoderPartie, encoderPartie, comprimer, decomprimer } from './sauvegarde.js';
import { ecrireBlocCampagne, lireBlocCampagne, TAILLE_BLOC_CAMPAGNE } from './campagne.js';

/** Tics entre deux sauvegardes complètes. */
export const PERIODE = 100;
const GARDEES = 2;   // sauvegardes complètes gardées dans le stockage : la désignée et la précédente

const maintenant = () => (globalThis.performance ? globalThis.performance.now() : Date.now());

/**
 * L'enregistrement d'une partie du lieu `nom`. stockage : creerStockage(...) (ou null) ; memoire : un objet à la
 * getItem/setItem/removeItem (localStorage, ou null).
 */
export function creerEnregistrement({ stockage = null, memoire = null, nom, periode = PERIODE, campagne = null } = {}) {
  if (typeof nom !== 'string' || nom === '') throw new TypeError('enregistrement : le nom du lieu est un texte non vide');
  const CLE_DERNIERE = `plasmode.v2.sauvegarde.${nom}`, CLE_QUEUE = `plasmode.v2.queue.${nom}`;
  // (lot U1c du J3, U1-9 ; décision 125 d) les bulles de première rencontre déjà vues dans la campagne (masque entier de
  // rencontres.js), gardées dans la mémoire locale à côté de la sauvegarde, effacées avec elle : le conteneur PLSM et sa
  // version ne changent pas ; une sauvegarde d'avant le lot n'a pas la clé (aucune bulle vue)
  const CLE_RENCONTRES = `plasmode.v2.rencontres.${nom}`;
  // (S1-2c3, décision 161 h) de même, les propositions déjà dites dans chaque lieu : { lieu: masque de propositions.js }
  const CLE_PROPOSITIONS = `plasmode.v2.propositions.${nom}`;
  // (T2b-4, décision 206 b, 5) de même, les signes dont la première phrase a été dite : le masque de premieres.js
  const CLE_SIGNES = `plasmode.v2.signes.${nom}`;
  const lireMemoire = cle => { try { return memoire ? memoire.getItem(cle) : null; } catch { return null; } };
  const ecrireMemoire = (cle, v) => { try { if (!memoire) return false; memoire.setItem(cle, v); return true; } catch { return false; } };
  const masque = cle => { const t = lireMemoire(cle); return t === null || !/^\d{1,9}$/.test(t) ? 0 : Number(t) | 0; };
  const lireJSON = cle => { try { const t = lireMemoire(cle); return t ? JSON.parse(t) : null; } catch { return null; } };

  let tampons = null, prochain = 0, enCours = null, enAttente = null, suspendu = false;
  // les blocs de campagne, un par tampon d'état, écrits au moment de la copie (la campagne d'une partie hors campagne :
  // rang 0, graine 1, rien de porté)
  const blocs = [new DataView(new ArrayBuffer(TAILLE_BLOC_CAMPAGNE)), new DataView(new ArrayBuffer(TAILLE_BLOC_CAMPAGNE))];
  const SANS_CAMPAGNE = Object.freeze({ rang: 0, graine: 1, porte: null, essais: 0 });
  let derniere = lireJSON(CLE_DERNIERE);   // { cle, tic, n } de la dernière sauvegarde complète vérifiée
  const m = { copies: 0, ecritures: 0, refus: 0, somme: 0, pire: 0, octets: 0 };

  // l'écriture asynchrone d'un tampon rempli ; rend la promesse de la bascule (ou du refus)
  async function ecrire(tampon, bloc, n, tic, nJournal) {
    const cle = `${nom}.${String(tic).padStart(7, '0')}`;
    try {
      const plsm = encoderPartie(lireBlocCampagne(bloc, 0), new Uint8Array(tampon, 0, n));
      const comprime = await comprimer(plsm);
      await stockage.ecrire(cle, comprime);
      // relecture et somme vérifiée avant la bascule
      const relu = decoderPartie(await decomprimer(await stockage.lire(cle)));
      if (relu.tic !== tic || relu.etat.byteLength !== n) throw new Error('sauvegarde relue différente');
      const d = { cle, tic, n: nJournal };
      if (!ecrireMemoire(CLE_DERNIERE, JSON.stringify(d))) throw new Error('mémoire locale indisponible');
      derniere = d; m.ecritures++; m.octets = comprime.length;
      try {
        const cles = (await stockage.lister()).filter(c => c.startsWith(`${nom}.`)).sort();
        for (const c of cles.slice(0, Math.max(0, cles.length - GARDEES))) if (c !== cle) await stockage.supprimer(c);
      } catch { /* le ménage attendra */ }
    } catch {
      m.refus++;
      try { if (!derniere || derniere.cle !== cle) await stockage.supprimer(cle); } catch { /* rien */ }
    }
  }
  function lancer(tampon, bloc, n, tic, nJournal) {
    enCours = ecrire(tampon, bloc, n, tic, nJournal).finally(() => {
      enCours = null;
      if (enAttente) { const a = enAttente; enAttente = null; lancer(a.tampon, a.bloc, a.n, a.tic, a.nJournal); }
    });
  }

  /**
   * Copie l'état maintenant (au tic courant) et lance son écriture. Rend la promesse de la fin de l'écriture. Rien pendant
   * une pause de fantôme (suspendre) ou de pioche : la sauvegarde garde l'état d'avant l'acte.
   */
  function sauver(P) {
    if (suspendu || etatPartie(P).pioche) return attendre();
    if (tampons === null) { const t = tailleEtat(P); tampons = [new ArrayBuffer(t), new ArrayBuffer(t)]; }
    const t0 = maintenant();
    const k = prochain, tampon = tampons[k], bloc = blocs[k], n = copierEtat(P, tampon);
    const c = campagne === null ? null : campagne();
    ecrireBlocCampagne(c === null || c === undefined ? SANS_CAMPAGNE : c, bloc, 0);
    const duree = maintenant() - t0;
    m.copies++; m.somme += duree; if (duree > m.pire) m.pire = duree;
    prochain = 1 - prochain;
    if (!disponible()) return Promise.resolve();
    // la partie est opaque (§ 3.3) : le tic à reprendre (le prochain joué) et la longueur du journal passent par le contrat
    const tic = etatPartie(P).tic + 1, nJournal = journal(P).length;
    if (enCours) enAttente = { tampon, bloc, n, tic, nJournal };   // (le tampon en écriture n'est pas celui-ci : on alterne)
    else lancer(tampon, bloc, n, tic, nJournal);
    return attendre();
  }

  function disponible() {
    if (!stockage || !memoire) return false;
    try { const k = `${CLE_DERNIERE}.essai`; memoire.setItem(k, '1'); memoire.removeItem(k); return true; } catch { return false; }
  }

  async function attendre() { while (enCours) { try { await enCours; } catch { /* gardé */ } } }

  return {
    /** Après chaque tic joué : une sauvegarde complète tous les `periode` tics. */
    apresTic(P) { if ((etatPartie(P).tic + 1) % periode === 0) sauver(P); },
    sauver,
    /** La page se cache : la queue du journal part de façon synchrone dans la mémoire locale. */
    cacher(P) {
      if (!derniere) return false;
      try {
        const q = journal(P).slice(derniere.n);
        return ecrireMemoire(CLE_QUEUE, JSON.stringify({ cle: derniere.cle, tic: etatPartie(P).tic + 1, queue: q }));
      } catch { return false; }
    },
    /**
     * La dernière sauvegarde complète vérifiée et la queue qui la suit, ou null : `{ sauvegarde (ArrayBuffer de copierEtat),
     * tic, queue, version, campagne, nom }` ; campagne relue du bloc (avec `lieux`), au rang 0 pour une sauvegarde du J1.
     */
    async charger({ lieux = null } = {}) {
      const d = lireJSON(CLE_DERNIERE);
      if (!d || !stockage) return null;
      try {
        const octets = await stockage.lire(d.cle);
        if (!octets) return null;
        const relu = decoderPartie(await decomprimer(octets), { lieux });
        const q = lireJSON(CLE_QUEUE);
        return { sauvegarde: relu.etat, tic: relu.tic, queue: q && q.cle === d.cle && Array.isArray(q.queue) ? q.queue : [], version: relu.version, campagne: relu.campagne, nom: relu.nom };
      } catch { return null; }
    },
    /** (J2) La pause du fantôme : tant qu'elle dure, aucune sauvegarde (l'état d'avant l'acte reste la dernière). */
    suspendre(oui) { suspendu = !!oui; },
    suspendu: () => suspendu,
    /** Oublie la sauvegarde désignée et la queue (fin de partie, [Rejouer]) : plus de [Continuer]. */
    effacer() {
      derniere = null;
      try { if (memoire) { memoire.removeItem(CLE_DERNIERE); memoire.removeItem(CLE_QUEUE); memoire.removeItem(CLE_RENCONTRES); memoire.removeItem(CLE_PROPOSITIONS); memoire.removeItem(CLE_SIGNES); } } catch { /* gardé */ }
    },
    /** (U1-9) Le masque des bulles de première rencontre vues dans la campagne (0 sans clé, ou si elle est illisible). */
    rencontres: () => masque(CLE_RENCONTRES),
    /** (U1-9) Garde le masque des bulles vues (à chaque bulle qui vient) ; rien sans mémoire locale. */
    noterRencontres(vues) { if (Number.isInteger(vues) && vues >= 0) ecrireMemoire(CLE_RENCONTRES, String(vues)); },
    /** (T2b-4) Le masque des signes déjà dits, et sa garde. */
    signes: () => masque(CLE_SIGNES),
    noterSignes(vus) { if (Number.isInteger(vus) && vus >= 0) ecrireMemoire(CLE_SIGNES, String(vus)); },
    /** (S1-2c3, 161 h) Le masque des propositions déjà dites dans ce lieu (0 sans clé, ou si elle est illisible), et sa garde. */
    propositions(lieu) { const v = lireJSON(CLE_PROPOSITIONS)?.[lieu]; return Number.isInteger(v) && v >= 0 ? v : 0; },
    noterPropositions(lieu, vues) { if (Number.isInteger(vues) && vues >= 0) ecrireMemoire(CLE_PROPOSITIONS, JSON.stringify({ ...lireJSON(CLE_PROPOSITIONS), [lieu]: vues })); },
    disponible,
    /** Vrai s'il y a une sauvegarde à reprendre (et un stockage pour la lire) : la carte de titre montre [Continuer]. */
    aSauvegarde() { return disponible() && lireJSON(CLE_DERNIERE) !== null; },
    derniere: () => (derniere ? { ...derniere } : null),
    attendre,
    tampons: () => (tampons ? [...tampons] : []),
    mesures: () => ({ copies: m.copies, copie: { moy: m.copies ? m.somme / m.copies : 0, pire: m.pire }, ecritures: m.ecritures, refus: m.refus, octets: m.octets }),
  };
}
