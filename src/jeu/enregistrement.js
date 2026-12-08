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
import { tailleEtat, copierEtat, journal, etatPartie } from './partie.js';
import { encoder, decoder, comprimer, decomprimer } from './sauvegarde.js';

/** Tics entre deux sauvegardes complètes. */
export const PERIODE = 100;
const GARDEES = 2;   // sauvegardes complètes gardées dans le stockage : la désignée et la précédente

const maintenant = () => (globalThis.performance ? globalThis.performance.now() : Date.now());

/**
 * L'enregistrement d'une partie du lieu `nom`. stockage : creerStockage(...) (ou null) ; memoire : un objet à la
 * getItem/setItem/removeItem (localStorage, ou null).
 */
export function creerEnregistrement({ stockage = null, memoire = null, nom, periode = PERIODE } = {}) {
  if (typeof nom !== 'string' || nom === '') throw new TypeError('enregistrement : le nom du lieu est un texte non vide');
  const CLE_DERNIERE = `plasmode.v2.sauvegarde.${nom}`, CLE_QUEUE = `plasmode.v2.queue.${nom}`;
  const lireMemoire = cle => { try { return memoire ? memoire.getItem(cle) : null; } catch { return null; } };
  const ecrireMemoire = (cle, v) => { try { if (!memoire) return false; memoire.setItem(cle, v); return true; } catch { return false; } };
  const lireJSON = cle => { try { const t = lireMemoire(cle); return t ? JSON.parse(t) : null; } catch { return null; } };

  let tampons = null, prochain = 0, enCours = null, enAttente = null;
  let derniere = lireJSON(CLE_DERNIERE);   // { cle, tic, n } de la dernière sauvegarde complète vérifiée
  const m = { copies: 0, ecritures: 0, refus: 0, somme: 0, pire: 0, octets: 0 };

  // l'écriture asynchrone d'un tampon rempli ; rend la promesse de la bascule (ou du refus)
  async function ecrire(tampon, n, tic, nJournal) {
    const cle = `${nom}.${String(tic).padStart(7, '0')}`;
    try {
      const plsm = encoder({ format: 'creux', nom, tic, octets: new Uint8Array(tampon, 0, n) });
      const comprime = await comprimer(plsm);
      await stockage.ecrire(cle, comprime);
      // relecture et somme vérifiée avant la bascule
      const relu = decoder(await decomprimer(await stockage.lire(cle)));
      if (relu.tic !== tic || relu.octets.length !== n) throw new Error('sauvegarde relue différente');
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
  function lancer(tampon, n, tic, nJournal) {
    enCours = ecrire(tampon, n, tic, nJournal).finally(() => {
      enCours = null;
      if (enAttente) { const a = enAttente; enAttente = null; lancer(a.tampon, a.n, a.tic, a.nJournal); }
    });
  }

  /** Copie l'état maintenant (au tic courant) et lance son écriture. Rend la promesse de la fin de l'écriture. */
  function sauver(P) {
    if (tampons === null) { const t = tailleEtat(P); tampons = [new ArrayBuffer(t), new ArrayBuffer(t)]; }
    const t0 = maintenant();
    const tampon = tampons[prochain], n = copierEtat(P, tampon);
    const duree = maintenant() - t0;
    m.copies++; m.somme += duree; if (duree > m.pire) m.pire = duree;
    prochain = 1 - prochain;
    if (!disponible()) return Promise.resolve();
    // la partie est opaque (§ 3.3) : le tic à reprendre (le prochain joué) et la longueur du journal passent par le contrat
    const tic = etatPartie(P).tic + 1, nJournal = journal(P).length;
    if (enCours) enAttente = { tampon, n, tic, nJournal };   // (le tampon en écriture n'est pas celui-ci : on alterne)
    else lancer(tampon, n, tic, nJournal);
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
    /** La dernière sauvegarde complète vérifiée et la queue qui la suit, ou null. */
    async charger() {
      const d = lireJSON(CLE_DERNIERE);
      if (!d || !stockage) return null;
      try {
        const octets = await stockage.lire(d.cle);
        if (!octets) return null;
        const relu = decoder(await decomprimer(octets));
        const sauvegarde = relu.octets.buffer.slice(relu.octets.byteOffset, relu.octets.byteOffset + relu.octets.byteLength);
        const q = lireJSON(CLE_QUEUE);
        return { sauvegarde, tic: relu.tic, queue: q && q.cle === d.cle && Array.isArray(q.queue) ? q.queue : [] };
      } catch { return null; }
    },
    /** Oublie la sauvegarde désignée et la queue (fin de partie, [Rejouer]) : plus de [Continuer]. */
    effacer() {
      derniere = null;
      try { if (memoire) { memoire.removeItem(CLE_DERNIERE); memoire.removeItem(CLE_QUEUE); } } catch { /* gardé */ }
    },
    disponible,
    /** Vrai s'il y a une sauvegarde à reprendre (et un stockage pour la lire) : la carte de titre montre [Continuer]. */
    aSauvegarde() { return disponible() && lireJSON(CLE_DERNIERE) !== null; },
    derniere: () => (derniere ? { ...derniere } : null),
    attendre,
    tampons: () => (tampons ? [...tampons] : []),
    mesures: () => ({ copies: m.copies, copie: { moy: m.copies ? m.somme / m.copies : 0, pire: m.pire }, ecritures: m.ecritures, refus: m.refus, octets: m.octets }),
  };
}
